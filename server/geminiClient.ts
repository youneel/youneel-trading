import { GoogleGenAI } from '@google/genai';

export interface GeminiErrorClassification {
  status: number;
  code: 'QUOTA_EXHAUSTED' | 'API_KEY_INVALID' | 'MODEL_NOT_FOUND' | 'TIMEOUT' | 'UPSTREAM_ERROR';
  retryAfterSeconds: number;
  friendlyMessage: string;
}

const DEFAULT_QUOTA_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes minimum cooldown
const MAX_QUOTA_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour cap

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;
let quotaExhaustedUntilMs = 0;
let lastQuotaWarningLoggedAtMs = 0;

export function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

export function isGeminiConfigured(): boolean {
  return Boolean(getGeminiApiKey());
}

export function getGeminiClient(): GoogleGenAI | null {
  const key = getGeminiApiKey();
  if (!key) return null;
  if (!cachedClient || cachedApiKey !== key) {
    cachedApiKey = key;
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export function isGeminiQuotaCoolingDown(): { active: boolean; retryAfterSeconds: number } {
  const remainingMs = quotaExhaustedUntilMs - Date.now();
  if (remainingMs <= 0) {
    return { active: false, retryAfterSeconds: 0 };
  }
  return {
    active: true,
    retryAfterSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
  };
}

function parseRetryDelayMs(rawText: string): number {
  const match = rawText.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (match) {
    const secs = Number(match[1]);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(MAX_QUOTA_COOLDOWN_MS, Math.max(DEFAULT_QUOTA_COOLDOWN_MS, Math.ceil(secs * 1000)));
    }
  }
  return DEFAULT_QUOTA_COOLDOWN_MS;
}

export function classifyAndRecordGeminiError(err: any): GeminiErrorClassification {
  const raw = String(err?.message || err || '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota exceeded') ||
    lower.includes('rate limit')
  ) {
    const cooldownMs = parseRetryDelayMs(raw);
    quotaExhaustedUntilMs = Math.max(quotaExhaustedUntilMs, Date.now() + cooldownMs);
    const retryAfterSeconds = Math.ceil((quotaExhaustedUntilMs - Date.now()) / 1000);

    // Log a clean single warning at most once per 5 minutes (no raw JSON error dumps)
    if (Date.now() - lastQuotaWarningLoggedAtMs > 5 * 60 * 1000) {
      lastQuotaWarningLoggedAtMs = Date.now();
      console.warn(`[Gemini] Free-tier quota exhausted; pausing AI requests for ${retryAfterSeconds}s.`);
    }

    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      retryAfterSeconds,
      friendlyMessage:
        'AI analysis daily quota reached. Upgrade or select a billing-enabled API key in Settings > Secrets, or retry after quota resets.',
    };
  }

  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid')
  ) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      retryAfterSeconds: 300,
      friendlyMessage: 'Gemini API key invalid or unauthorized. Please check Settings > Secrets.',
    };
  }

  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 502,
      code: 'MODEL_NOT_FOUND',
      retryAfterSeconds: 60,
      friendlyMessage: 'Requested Gemini model unavailable upstream.',
    };
  }

  if (lower.includes('timed out') || lower.includes('timeout')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      retryAfterSeconds: 10,
      friendlyMessage: 'AI analysis request timed out. Please retry.',
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    retryAfterSeconds: 15,
    friendlyMessage: 'AI analysis service temporarily unavailable.',
  };
}
