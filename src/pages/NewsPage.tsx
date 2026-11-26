import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  RefreshCw,
  AlertCircle,
  Cpu,
  Landmark,
  Filter,
  ArrowUpRight,
  Globe,
  Sparkles,
  X,
  ShieldAlert,
} from 'lucide-react';
import { Language, translations, translateApiError } from '../lib/i18n';
import { ALL_SUPPORTED_SYMBOLS, SupportedSymbol } from '../lib/tradingMath';
import { ProtectedContent } from '../components/ProtectedContent';
import {
  FundamentalAnalysisView,
  FundamentalOverviewResponse,
  FundamentalEventRecord,
  AssetMacroImpact,
  MacroEventType,
} from '../components/FundamentalAnalysisView';
import { useTimezone, SUPPORTED_TIMEZONES } from '../context/TimezoneContext';

export type MarketNewsCategory =
  | 'GOLD'
  | 'US_INDICES'
  | 'FOREX'
  | 'CRYPTO'
  | 'OIL_COMMODITIES'
  | 'US_MACRO';

interface RealNewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  category: string;
  marketCategory?: MarketNewsCategory;
  marketCategories?: MarketNewsCategory[];
  relatedInstruments?: SupportedSymbol[];
  impactLevel?: 'High' | 'Medium' | 'Low';
  macroEventLink?: MacroEventType;
  freshness?: 'live' | 'recent' | 'archive';
  ageHours?: number;
}

interface AnalystAssetBreakdown {
  impact: 'Bullish' | 'Bearish' | 'Neutral';
  reasoning: string;
  mechanism?: string;
  invalidation?: string;
  sourceType?: 'ai' | 'macro_model';
}

interface NewsPageProps {
  lang: Language;
}

const MACRO_CATS: MacroEventType[] = ['CPI', 'FOMC', 'PPI', 'NFP'];

function inferMacroTypeFromText(title: string, summary: string, explicit?: MacroEventType): MacroEventType | null {
  if (explicit) return explicit;
  const text = `${title} ${summary}`.toLowerCase();
  if (/\bcpi\b|consumer price|inflation data|core pce|pce inflation/.test(text)) return 'CPI';
  if (/\bfomc\b|fed rate|federal reserve|powell|rate cut|rate hike|interest rate/.test(text)) return 'FOMC';
  if (/\bppi\b|producer price/.test(text)) return 'PPI';
  if (/\bnfp\b|nonfarm|payrolls|unemployment rate|jobless claims|labor market/.test(text)) return 'NFP';
  return null;
}

function mapBiasToImpact(bias: AssetMacroImpact['bias']): 'Bullish' | 'Bearish' | 'Neutral' {
  if (bias === 'BULLISH') return 'Bullish';
  if (bias === 'BEARISH') return 'Bearish';
  return 'Neutral';
}

function buildDeterministicAnalystFallback(
  item: RealNewsItem,
  symbols: SupportedSymbol[],
  overview: FundamentalOverviewResponse | null
): Record<string, AnalystAssetBreakdown> {
  const result: Record<string, AnalystAssetBreakdown> = {};
  const text = `${item.title} ${item.summary}`.toLowerCase();
  const macroType = inferMacroTypeFromText(item.title, item.summary, item.macroEventLink);

  // Pull grounded macro model impacts if linked event exists
  let linkedEvent: FundamentalEventRecord | null = null;
  if (macroType && overview?.byCategory?.[macroType]) {
    linkedEvent =
      overview.byCategory[macroType].latestReleased ||
      overview.byCategory[macroType].nextUpcoming ||
      null;
  }
  const linkedImpacts =
    linkedEvent?.afterRelease?.assetImpacts || linkedEvent?.beforeRelease?.assetImpacts || null;

  const isHawkishOrHotInflation =
    /\b(hotter|sticky|surge|jumps|rises|hawkish|higher for longer|rate hike|stronger jobs|beats)\b/.test(text) &&
    /\b(inflation|cpi|ppi|yield|treasury|dollar|fed|rate|payrolls|jobs)\b/.test(text);
  const isDovishOrCooling =
    /\b(cools|easing|slows|softer|rate cut|dovish|misses|weak jobs|recession fears|disinflation)\b/.test(text) &&
    /\b(inflation|cpi|ppi|yield|treasury|dollar|fed|rate|payrolls|jobs)\b/.test(text);
  const isGeopoliticalRiskOff =
    /\b(war|strike|conflict|tariff|sanction|tension|escalation|safe haven|middle east|opec cut)\b/.test(text);
  const isTechOrRiskOn =
    /\b(ai|semiconductor|nvidia|apple|microsoft|earnings beat|rally|record high|etf inflow|approval)\b/.test(text);
  const isOilSupplyTight =
    /\b(opec|supply cut|crude draw|pipeline|hormuz|brent|wti)\b/.test(text);

  for (const sym of symbols) {
    const macroEntry = linkedImpacts?.[sym];
    if (macroEntry) {
      result[sym] = {
        impact: mapBiasToImpact(macroEntry.bias),
        reasoning: macroEntry.reasoning,
        mechanism: macroEntry.transmissionMechanism,
        invalidation: macroEntry.invalidationConditions?.[0],
        sourceType: 'macro_model',
      };
      continue;
    }

    let impact: 'Bullish' | 'Bearish' | 'Neutral' = 'Neutral';
    let reasoning = '';
    let mechanism = '';
    let invalidation = '';

    if (sym === 'XAUUSD') {
      if (isGeopoliticalRiskOff || isDovishOrCooling) {
        impact = 'Bullish';
        reasoning =
          'Lower real-yield expectations and defensive safe-haven hedging typically direct institutional flows into spot Gold (XAUUSD).';
        mechanism = 'US 10Y real yields / DXY softening + safe-haven allocation.';
        invalidation = 'Reversal above prior session USD highs or sharp rebound in Treasury yields.';
      } else if (isHawkishOrHotInflation) {
        impact = 'Bearish';
        reasoning =
          'Firmer US yields and higher-for-longer rate pricing raise the opportunity cost of holding non-yielding Gold.';
        mechanism = 'Real yield expansion + USD strength pressuring XAU/USD spot.';
        invalidation = 'Sustained reclaim above intraday PDH/BSL if geopolitical hedging overrides yields.';
      } else {
        reasoning =
          'Analysts monitor US 10Y real yields and DXY reaction around session liquidity before committing directional XAUUSD exposure.';
        mechanism = 'Cross-asset sensitivity to USD and sovereign bond yields.';
      }
    } else if (sym === 'NASDAQ' || sym === 'US30') {
      if (isDovishOrCooling || isTechOrRiskOn) {
        impact = 'Bullish';
        reasoning = `Lower discount rates and growth momentum directly support ${sym} equity multiples and institutional risk appetite.`;
        mechanism = 'Discount-rate compression + mega-cap earnings / liquidity expansion.';
        invalidation = 'Sudden spike in 2Y/10Y yields or loss of New York session opening low.';
      } else if (isHawkishOrHotInflation || isGeopoliticalRiskOff) {
        impact = 'Bearish';
        reasoning = `Elevated rate expectations or geopolitical risk-off rotation compress ${sym} forward valuations and trigger index de-risking.`;
        mechanism = 'Higher real discount rates + defensive rotation out of beta equities.';
        invalidation = 'Strong dip-buying defense above prior day equilibrium with VIX cooling.';
      } else {
        reasoning = `Analysts evaluate ${sym} breadth and Treasury yield stability to confirm whether the headline shifts equity risk premia.`;
        mechanism = 'US equity risk premium vs. short-end rate expectations.';
      }
    } else if (sym === 'BTCUSD') {
      if (isDovishOrCooling || isTechOrRiskOn) {
        impact = 'Bullish';
        reasoning =
          'Expanding dollar liquidity expectations and risk-on equity / ETF flows support upside continuation in BTCUSD.';
        mechanism = 'Global M2 liquidity sensitivity + spot ETF / NASDAQ beta correlation.';
        invalidation = 'Break below prior session SSL if DXY breaks higher.';
      } else if (isHawkishOrHotInflation || isGeopoliticalRiskOff) {
        impact = 'Bearish';
        reasoning =
          'Tighter liquidity expectations or acute risk-off liquidation typically weigh on high-beta crypto assets like BTCUSD.';
        mechanism = 'Real liquidity tightening + leveraged long unwinds.';
        invalidation = 'Spot bid absorption reclaiming key H4 order block.';
      } else {
        reasoning =
          'Analysts track spot ETF net inflows and NASDAQ risk correlation to gauge BTCUSD follow-through.';
        mechanism = 'Institutional risk-on liquidity & USD inverse sensitivity.';
      }
    } else if (sym === 'EURUSD' || sym === 'GBPUSD') {
      if (isHawkishOrHotInflation) {
        impact = 'Bearish';
        reasoning = `Stronger US rate/USD impulse pressures ${sym} downward via widening US–European rate differentials.`;
        mechanism = 'SOFR vs. EURIBOR/SONIA yield spread favoring USD.';
        invalidation = 'DXY rejection below NY session lows restoring EUR/GBP bid.';
      } else if (isDovishOrCooling) {
        impact = 'Bullish';
        reasoning = `Softer US rate pricing compresses the USD yield advantage, lifting ${sym} toward higher liquidity pools.`;
        mechanism = 'US yield compression weakening DXY against major European FX.';
        invalidation = 'Hotter domestic downside surprises or hawkish Fed repricing.';
      } else {
        reasoning = `Analysts focus on front-end Treasury vs. domestic yield spreads for ${sym} directional conviction.`;
        mechanism = 'Transatlantic 2-year interest rate differential.';
      }
    } else if (sym === 'USDJPY') {
      if (isHawkishOrHotInflation) {
        impact = 'Bullish';
        reasoning =
          'Rising US 10Y Treasury yields widen the US–Japan rate gap, attracting carry demand in USDJPY.';
        mechanism = 'US10Y–JGB spread expansion + USD carry trade inflows.';
        invalidation = 'BoJ verbal intervention warnings or sharp equity sell-off triggering JPY haven unwinds.';
      } else if (isDovishOrCooling || isGeopoliticalRiskOff) {
        impact = 'Bearish';
        reasoning =
          'Lower US yields or risk-off hedging compresses the carry spread and strengthens safe-haven JPY, pulling USDJPY lower.';
        mechanism = 'Yield differential compression + defensive Yen repatriation.';
        invalidation = 'Immediate US yield rebound holding prior session support.';
      } else {
        reasoning =
          'USDJPY remains tightly anchored to US 10Y Treasury yields and Bank of Japan policy rhetoric.';
        mechanism = 'Direct correlation with US10Y Treasury yield direction.';
      }
    } else if (sym === 'USOIL') {
      if (isOilSupplyTight) {
        impact = 'Bullish';
        reasoning =
          'Tighter physical supply expectations or inventory draws directly tighten prompt WTI balances and support USOIL.';
        mechanism = 'Physical crude balance tightening + geopolitical risk premium.';
        invalidation = 'Unexpected demand downgrades or coordinated supply release headlines.';
      } else if (isGeopoliticalRiskOff && !/opec|oil|crude|energy|hormuz/.test(text)) {
        impact = 'Bearish';
        reasoning =
          'Broad macro slowdown or demand-destruction headlines weigh on industrial energy demand projections for USOIL.';
        mechanism = 'Global growth / industrial demand expectations.';
        invalidation = 'Tight physical inventory data or OPEC+ supply restraint.';
      } else {
        reasoning =
          'Analysts weigh US crude inventories, OPEC+ guidance, and USD strength to assess USOIL directional follow-through.';
        mechanism = 'Global supply-demand balance vs. USD pricing effect.';
      }
    }

    result[sym] = {
      impact,
      reasoning,
      mechanism,
      invalidation,
      sourceType: 'macro_model',
    };
  }

  return result;
}

export const NewsPage: React.FC<NewsPageProps> = ({ lang }) => {
  const t = translations[lang];
  const {
    timezonePref,
    setTimezonePref,
    timezoneOffsetLabel,
    formatDate,
    formatTime,
    formatDateTime,
  } = useTimezone();

  const allSymbols: SupportedSymbol[] = [...ALL_SUPPORTED_SYMBOLS];
  const [selectedAsset, setSelectedAsset] = useState<'ALL' | SupportedSymbol>('ALL');
  const [activeTab, setActiveTab] = useState<'today' | 'old' | 'macro'>('today');

  // Today's Verified Wire State (<72h only)
  const [news, setNews] = useState<RealNewsItem[]>([]);
  const [newsSources, setNewsSources] = useState<string[]>([]);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [loadingNews, setLoadingNews] = useState(true);

  // Macro release overview (CPI, FOMC, PPI, NFP)
  const [fundamentalOverview, setFundamentalOverview] = useState<FundamentalOverviewResponse | null>(null);

  // Historical Official Archive State
  const [historicalArchive, setHistoricalArchive] = useState<RealNewsItem[]>([]);
  const [archiveSources, setArchiveSources] = useState<string[]>([]);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [loadingArchive, setLoadingArchive] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // In-site Analyst Modal Window state
  const [modalItem, setModalItem] = useState<RealNewsItem | null>(null);

  // On-demand & Grounded Analyst Impact State
  const [aiStatus, setAiStatus] = useState<{ available: boolean; message?: string }>({
    available: true,
  });
  const [aiNoticeMap, setAiNoticeMap] = useState<Record<string, string>>({});
  const [analyzingMap, setAnalyzingMap] = useState<Record<string, boolean>>({});
  const [analysisResults, setAnalysisResults] = useState<
    Record<string, Record<string, AnalystAssetBreakdown>>
  >({});

  const fetchTodayNews = useCallback(async () => {
    setLoadingNews(true);
    setNewsError(null);
    try {
      const res = await fetch('/api/news');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setNews(Array.isArray(data.news) ? data.news : []);
      setNewsSources(Array.isArray(data.sourcesActive) ? data.sourcesActive : []);
      setLastFetchedAt(data.lastFetched || new Date().toISOString());
    } catch (err: any) {
      setNews([]);
      setNewsError(translateApiError(err?.message, lang));
    } finally {
      setLoadingNews(false);
    }
  }, [lang]);

  const fetchFundamentalOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/fundamental/overview');
      if (res.ok) {
        setFundamentalOverview(await res.json());
      }
    } catch {
      // ignore non-blocking macro strip fetch errors
    }
  }, []);

  const fetchHistoricalArchive = useCallback(async () => {
    setLoadingArchive(true);
    setArchiveError(null);
    try {
      const res = await fetch('/api/historical-news');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setHistoricalArchive(Array.isArray(data.archive) ? data.archive : []);
      setArchiveSources(Array.isArray(data.sourcesActive) ? data.sourcesActive : []);
    } catch (err: any) {
      setHistoricalArchive([]);
      setArchiveError(translateApiError(err?.message, lang));
    } finally {
      setLoadingArchive(false);
    }
  }, [lang]);

  const fetchAiStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/news-analysis/status');
      if (res.ok) {
        const st = await res.json();
        setAiStatus({ available: Boolean(st.available), message: st.message });
      }
    } catch {
      // ignore status precheck errors
    }
  }, []);

  useEffect(() => {
    fetchTodayNews();
    fetchFundamentalOverview();
    fetchAiStatus();
  }, [fetchTodayNews, fetchFundamentalOverview, fetchAiStatus]);

  useEffect(() => {
    if (activeTab !== 'today') return;
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        fetchTodayNews();
        fetchFundamentalOverview();
      }
    }, 3 * 60 * 1000);
    return () => clearInterval(timer);
  }, [activeTab, fetchTodayNews, fetchFundamentalOverview]);

  useEffect(() => {
    if (activeTab === 'old' && historicalArchive.length === 0 && !archiveError) {
      fetchHistoricalArchive();
    }
  }, [activeTab, historicalArchive.length, archiveError, fetchHistoricalArchive]);

  // Escape key closes Analyst Modal cleanly
  useEffect(() => {
    if (!modalItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalItem]);

  const matchesAssetFilter = useCallback(
    (item: RealNewsItem, asset: 'ALL' | SupportedSymbol): boolean => {
      if (asset === 'ALL') return true;
      return Array.isArray(item.relatedInstruments) && item.relatedInstruments.includes(asset);
    },
    []
  );

  const activeItemsSource = activeTab === 'old' ? historicalArchive : news;

  // Live counts strictly per tradable market
  const assetCounts = useMemo(() => {
    const counts: Record<'ALL' | SupportedSymbol, number> = {
      ALL: activeItemsSource.length,
      XAUUSD: 0,
      NASDAQ: 0,
      BTCUSD: 0,
      EURUSD: 0,
      GBPUSD: 0,
      USDJPY: 0,
      US30: 0,
      USOIL: 0,
    };
    for (const item of activeItemsSource) {
      for (const sym of allSymbols) {
        if (matchesAssetFilter(item, sym)) {
          counts[sym] += 1;
        }
      }
    }
    return counts;
  }, [activeItemsSource, allSymbols, matchesAssetFilter]);

  const visibleNews = useMemo(
    () => news.filter((item) => matchesAssetFilter(item, selectedAsset)),
    [news, selectedAsset, matchesAssetFilter]
  );

  const { presentNews, earlierNews } = useMemo(() => {
    const isPresentItem = (item: RealNewsItem) => {
      if (typeof item.ageHours === 'number') return item.ageHours <= 24;
      const ageMs = Date.now() - new Date(item.publishedAt).getTime();
      return Number.isFinite(ageMs) && ageMs <= 24 * 60 * 60 * 1000;
    };
    const byNewest = (a: RealNewsItem, b: RealNewsItem) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();

    const present = visibleNews.filter(isPresentItem).sort(byNewest);
    const earlier = visibleNews.filter((item) => !isPresentItem(item)).sort(byNewest);
    return { presentNews: present, earlierNews: earlier };
  }, [visibleNews]);

  // Animated top news of the day impacting user's selected market
  const topSpotlightNews = useMemo(() => {
    const pool = presentNews.length > 0 ? presentNews : visibleNews;
    if (pool.length === 0) return null;

    const scoreItem = (item: RealNewsItem) => {
      let score = 0;
      if (item.macroEventLink) score += 40;
      if (item.impactLevel === 'High') score += 30;
      else if (item.impactLevel === 'Medium') score += 12;
      if (typeof item.ageHours === 'number' && item.ageHours <= 6) score += 20;
      else if (typeof item.ageHours === 'number' && item.ageHours <= 24) score += 10;
      if (selectedAsset !== 'ALL' && item.relatedInstruments?.[0] === selectedAsset) score += 15;
      return score;
    };

    return [...pool].sort((a, b) => {
      const diff = scoreItem(b) - scoreItem(a);
      if (diff !== 0) return diff;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    })[0];
  }, [presentNews, visibleNews, selectedAsset]);

  const visibleArchive = useMemo(
    () => historicalArchive.filter((item) => matchesAssetFilter(item, selectedAsset)),
    [historicalArchive, selectedAsset, matchesAssetFilter]
  );

  const analyzeItemImpact = useCallback(
    async (item: RealNewsItem, forceSymbols?: SupportedSymbol[]) => {
      setAnalyzingMap((prev) => ({ ...prev, [item.id]: true }));

      const targetSymbols =
        forceSymbols && forceSymbols.length > 0
          ? forceSymbols
          : item.relatedInstruments && item.relatedInstruments.length > 0
          ? item.relatedInstruments
          : allSymbols;

      const deterministicBase = buildDeterministicAnalystFallback(
        item,
        targetSymbols,
        fundamentalOverview
      );

      if (!aiStatus.available) {
        setAnalysisResults((prev) => ({
          ...prev,
          [item.id]: deterministicBase,
        }));
        if (aiStatus.message) {
          setAiNoticeMap((prev) => ({ ...prev, [item.id]: aiStatus.message! }));
        }
        setAnalyzingMap((prev) => ({ ...prev, [item.id]: false }));
        return;
      }

      try {
        const res = await fetch('/api/news-analysis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            headline: item.title,
            summary: item.summary,
            symbols: targetSymbols,
          }),
        });
        const data = await res.json();
        if (res.ok && data.analysis) {
          const merged: Record<string, AnalystAssetBreakdown> = { ...deterministicBase };
          for (const sym of targetSymbols) {
            if (data.analysis[sym]) {
              merged[sym] = {
                ...deterministicBase[sym],
                impact: data.analysis[sym].impact,
                reasoning: data.analysis[sym].reasoning,
                sourceType: 'ai',
              };
            }
          }
          setAnalysisResults((prev) => ({
            ...prev,
            [item.id]: merged,
          }));
          setAiNoticeMap((prev) => {
            const next = { ...prev };
            delete next[item.id];
            return next;
          });
        } else {
          const msg = translateApiError(data?.error || `HTTP ${res.status}`, lang);
          if (res.status === 429 || res.status === 503 || res.status === 403) {
            setAiStatus({ available: false, message: data?.error || msg });
          }
          setAiNoticeMap((prev) => ({ ...prev, [item.id]: data?.error || msg }));
          setAnalysisResults((prev) => ({
            ...prev,
            [item.id]: deterministicBase,
          }));
        }
      } catch (err: any) {
        setAiNoticeMap((prev) => ({
          ...prev,
          [item.id]: translateApiError(err?.message, lang),
        }));
        setAnalysisResults((prev) => ({
          ...prev,
          [item.id]: deterministicBase,
        }));
      } finally {
        setAnalyzingMap((prev) => ({ ...prev, [item.id]: false }));
      }
    },
    [allSymbols, fundamentalOverview, aiStatus, lang]
  );

  const openAnalystModal = (item: RealNewsItem) => {
    setModalItem(item);
    const targetSyms =
      item.relatedInstruments && item.relatedInstruments.length > 0
        ? Array.from(
            new Set([
              ...(selectedAsset !== 'ALL' ? [selectedAsset] : []),
              ...item.relatedInstruments,
            ])
          )
        : allSymbols;
    if (!analysisResults[item.id] && !analyzingMap[item.id]) {
      analyzeItemImpact(item, targetSyms);
    }
  };

  const renderImpactBadge = (impact: 'Bullish' | 'Bearish' | 'Neutral') => {
    if (impact === 'Bullish') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
          <TrendingUp className="w-3 h-3" />
          <span>{t.bullish}</span>
        </span>
      );
    } else if (impact === 'Bearish') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-400">
          <TrendingDown className="w-3 h-3" />
          <span>{t.bearish}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
        <Minus className="w-3 h-3" />
        <span>{t.neutral}</span>
      </span>
    );
  };

  const getFreshnessLabel = (item: RealNewsItem) => {
    const f = item.freshness || 'recent';
    if (f === 'live') return t.freshLiveBadge;
    if (f === 'recent') return t.freshRecentBadge;
    return t.freshArchiveBadge;
  };

  const getImpactLevelLabel = (level?: RealNewsItem['impactLevel']) => {
    if (level === 'High') return t.impactHigh;
    if (level === 'Low') return t.impactLow;
    return t.impactMedium;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto px-4 sm:px-6 py-6">
      {/* Page Header */}
      <div className="border-b border-black/5 dark:border-white/10 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
              {t.newsTitle}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{t.newsSubtitle}</p>
          </div>

          {/* Explicit Timezone Picker */}
          <div className="flex items-center gap-2 self-start sm:self-center">
            <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-zinc-400" />
              <span>{t.timezoneLabel}:</span>
            </label>
            <select
              aria-label={t.selectTimezoneAria}
              value={timezonePref}
              onChange={(e) => setTimezonePref(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#121214] text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
            >
              {SUPPORTED_TIMEZONES.map((tz) => (
                <option key={tz.id} value={tz.id} className="bg-white dark:bg-zinc-900">
                  {lang === 'ar' ? tz.arLabel : tz.enLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Primary View Tabs */}
        <div className="flex flex-wrap items-center gap-2 mt-5">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'today'
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                : 'bg-black/5 dark:bg-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {t.tabToday}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('old')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'old'
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                : 'bg-black/5 dark:bg-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {t.tabOldNews}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('macro')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'macro'
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                : 'bg-black/5 dark:bg-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>{t.tabMacroEvents}</span>
          </button>
        </div>
      </div>

      {/* Market-Only Target Selector (ONLY ALL MARKETS + 8 Real Tradable Markets) */}
      {activeTab !== 'macro' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121214] border border-black/10 dark:border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              <Filter className="w-3.5 h-3.5 text-zinc-500" />
              <span>{t.selectTargetMarketLabel}</span>
            </div>
            <span className="text-[11px] font-mono text-zinc-400" dir="ltr">
              {timezoneOffsetLabel}
            </span>
          </div>

          <div
            role="tablist"
            aria-label={t.selectTargetMarketLabel}
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedAsset === 'ALL'}
              data-asset-filter="ALL"
              onClick={() => setSelectedAsset('ALL')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${
                selectedAsset === 'ALL'
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-black/5 dark:border-white/5'
              }`}
            >
              <span>{t.allMarketsOption}</span>
              <span
                dir="ltr"
                className={`font-mono text-[11px] tabular-nums ${
                  selectedAsset === 'ALL' ? 'opacity-80' : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {assetCounts.ALL}
              </span>
            </button>

            {allSymbols.map((sym) => {
              const isActive = selectedAsset === sym;
              const count = assetCounts[sym] ?? 0;
              return (
                <button
                  key={sym}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-asset-filter={sym}
                  onClick={() => setSelectedAsset(isActive ? 'ALL' : sym)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                      : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-black/5 dark:border-white/5'
                  }`}
                >
                  <span dir="ltr">{sym}</span>
                  <span
                    dir="ltr"
                    className={`text-[11px] tabular-nums ${
                      isActive ? 'opacity-80' : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 1: Animated Spotlight + Macro Schedule + Present Session Wire */}
      {activeTab === 'today' && (() => {
        const renderNewsArticle = (item: RealNewsItem) => {
          const itemAnalysis = analysisResults[item.id];
          const isAnalyzing = analyzingMap[item.id];
          const analysisSymbols =
            selectedAsset !== 'ALL'
              ? [selectedAsset]
              : item.relatedInstruments && item.relatedInstruments.length > 0
              ? item.relatedInstruments
              : allSymbols;

          return (
            <article
              key={item.id}
              data-market-category={item.marketCategory}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#121214] border border-black/10 dark:border-white/10 space-y-3.5"
            >
              {/* Clean editorial metadata strip */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-bold ${
                      item.freshness === 'live'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-sky-600 dark:text-sky-400'
                    }`}
                  >
                    {getFreshnessLabel(item)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200" dir="ltr">
                    {item.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-medium text-zinc-600 dark:text-zinc-300">
                    {item.source}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${
                      item.impactLevel === 'High'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {getImpactLevelLabel(item.impactLevel)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums" dir="ltr">
                  <Clock className="w-3 h-3" />
                  <span>{formatDateTime(item.publishedAt, lang)}</span>
                  <span className="text-zinc-400">({timezoneOffsetLabel})</span>
                </div>
              </div>

              {/* Headline & Short Summary */}
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white leading-snug" dir="ltr">
                  {item.title}
                </h3>
                {item.summary && (
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed" dir="ltr">
                    {item.summary}
                  </p>
                )}
              </div>

              {/* Related Instruments & Source / Macro Connection Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {item.relatedInstruments && item.relatedInstruments.length > 0 && (
                    <>
                      <span className="text-zinc-400 dark:text-zinc-500 font-medium">
                        {t.relatedInstrumentsLabel}:
                      </span>
                      <span dir="ltr" className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                        {item.relatedInstruments.join(' · ')}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  {item.macroEventLink && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('macro')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white underline underline-offset-4"
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      <span>
                        {t.macroReleaseConnectedLabel} ({item.macroEventLink})
                      </span>
                    </button>
                  )}

                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      <span>{t.readSource}</span>
                      <ExternalLink className="w-3 h-3 rtl:rotate-[-90deg]" />
                    </a>
                  )}
                </div>
              </div>

              {/* On-demand Proprietary Macro Impact Assessment + Modal Trigger */}
              <div className="pt-3 border-t border-black/5 dark:border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <Cpu className="w-3.5 h-3.5 text-zinc-500" />
                    <span>{t.macroAssetImpactTitle}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAnalystModal(item)}
                      className="px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/15 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:bg-black/5 dark:hover:bg-white/10 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      {t.openAnalystWindowBtn}
                    </button>

                    <button
                      type="button"
                      onClick={() => analyzeItemImpact(item)}
                      disabled={isAnalyzing}
                      className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 text-[11px] font-semibold transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {isAnalyzing
                        ? t.analyzingBtn
                        : itemAnalysis
                        ? t.reanalyzeSelectedBtn
                        : t.analyzeWithGeminiBtn}
                    </button>
                  </div>
                </div>

                {aiNoticeMap[item.id] && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
                    {aiNoticeMap[item.id]}
                  </div>
                )}

                {itemAnalysis && (
                  <ProtectedContent lang={lang}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {analysisSymbols.map((sym) => {
                        const symData = itemAnalysis[sym];
                        if (!symData) return null;
                        return (
                          <div
                            key={sym}
                            className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-black/5 dark:border-white/5 space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100 font-mono" dir="ltr">
                                {sym}
                              </span>
                              {renderImpactBadge(symData.impact)}
                            </div>
                            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-normal" dir="ltr">
                              {symData.reasoning}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </ProtectedContent>
                )}
              </div>
            </article>
          );
        };

        return (
          <div className="space-y-6">
            {/* Sync Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  {newsSources.length > 0
                    ? `${t.verifiedProvidersPrefix} ${newsSources.join(' · ')}`
                    : t.verifiedFinancialWire}
                </span>
                {lastFetchedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[11px] tabular-nums" dir="ltr">
                      {t.lastSyncedLabel} {formatTime(lastFetchedAt, lang)} ({timezoneOffsetLabel})
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={fetchTodayNews}
                disabled={loadingNews}
                className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingNews ? 'animate-spin' : ''}`} />
                <span>{t.retry}</span>
              </button>
            </div>

            {newsError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{newsError}</span>
              </div>
            )}

            {/* ANIMATED SPOTLIGHT: Top Market Driver of the Day (Click to Open In-Site Analyst Window) */}
            {!loadingNews && topSpotlightNews && (
              <div className="animate-spotlight-glow rounded-2xl border bg-white dark:bg-[#121214] transition-all duration-200 hover:-translate-y-0.5">
                <button
                  type="button"
                  onClick={() => openAnalystModal(topSpotlightNews)}
                  className="w-full text-start rounded-2xl p-5 sm:p-6 space-y-3 focus:outline-hidden group"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        {selectedAsset === 'ALL'
                          ? t.topNewsSpotlightLabel
                          : `${t.topNewsForMarketPrefix} ${selectedAsset}`}
                      </span>
                      {topSpotlightNews.macroEventLink && (
                        <>
                          <span aria-hidden="true" className="text-zinc-400">·</span>
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400" dir="ltr">
                            {topSpotlightNews.macroEventLink}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-zinc-400">·</span>
                      <span className="text-zinc-500 dark:text-zinc-400 font-medium" dir="ltr">
                        {topSpotlightNews.source}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums" dir="ltr">
                      <Clock className="w-3 h-3" />
                      <span>{formatDateTime(topSpotlightNews.publishedAt, lang)}</span>
                      <span>({timezoneOffsetLabel})</span>
                    </div>
                  </div>

                  <h2
                    className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug"
                    dir="ltr"
                  >
                    {topSpotlightNews.title}
                  </h2>

                  {topSpotlightNews.summary && (
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed" dir="ltr">
                      {topSpotlightNews.summary}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-black/5 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300" dir="ltr">
                      {(topSpotlightNews.relatedInstruments || []).join(' · ')}
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <span>{t.clickForAnalystView}</span>
                      <ArrowUpRight className="w-4 h-4 rtl:rotate-[-90deg] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </button>
              </div>
            )}

            {/* Key US Macro Schedule Strip (CPI, FOMC, PPI, NFP) in User's Selected Timezone + Effect on Selected Market */}
            {fundamentalOverview && (
              <section className="rounded-2xl bg-white dark:bg-[#121214] border border-black/10 dark:border-white/10 p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/5 dark:border-white/10 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-2">
                      <Landmark className="w-4 h-4 text-zinc-500" />
                      <span>{t.macroScheduleTitle}</span>
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {t.macroScheduleSubtitle}{' '}
                      <strong className="font-mono text-zinc-800 dark:text-zinc-200" dir="ltr">
                        {selectedAsset === 'ALL' ? 'XAUUSD / NASDAQ / FX' : selectedAsset}
                      </strong>{' '}
                      <span className="font-mono text-[11px]">({timezoneOffsetLabel})</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('macro')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>{t.viewFullMacroDetails}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 rtl:rotate-[-90deg]" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {MACRO_CATS.map((cat) => {
                    const bucket = fundamentalOverview.byCategory[cat];
                    const nextEv = bucket?.nextUpcoming;
                    const releasedEv = bucket?.latestReleased;
                    const displayEv = nextEv || releasedEv;
                    if (!displayEv) return null;

                    const targetSym: SupportedSymbol =
                      selectedAsset === 'ALL'
                        ? cat === 'CPI' || cat === 'PPI'
                          ? 'XAUUSD'
                          : 'NASDAQ'
                        : selectedAsset;

                    const stageForImpact = releasedEv?.afterRelease || nextEv?.beforeRelease || displayEv.beforeRelease;
                    const symImpact = stageForImpact?.assetImpacts?.[targetSym];

                    return (
                      <div
                        key={cat}
                        className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-black/5 dark:border-white/5 flex flex-col justify-between space-y-2.5 text-xs"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-extrabold text-zinc-950 dark:text-white" dir="ltr">
                              {cat}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase ${
                                displayEv.status === 'UPCOMING'
                                  ? 'text-sky-600 dark:text-sky-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {displayEv.status === 'UPCOMING' ? t.nextReleaseLabel : t.latestReleaseLabel}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums" dir="ltr">
                            <Clock className="w-3 h-3 text-zinc-400 shrink-0" />
                            <span>{formatDateTime(displayEv.scheduledAt, lang)}</span>
                          </div>

                          {(displayEv.actualSummary || displayEv.forecastSummary || displayEv.previousSummary) && (
                            <div className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums" dir="ltr">
                              {displayEv.actualSummary
                                ? `${t.actualLabel}: ${displayEv.actualSummary}`
                                : displayEv.forecastSummary
                                ? `${t.forecastLabel}: ${displayEv.forecastSummary}`
                                : `${t.previousLabel}: ${displayEv.previousSummary}`}
                            </div>
                          )}
                        </div>

                        {symImpact && (
                          <div className="pt-2 border-t border-black/5 dark:border-white/10 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-bold text-[11px] text-zinc-800 dark:text-zinc-200" dir="ltr">
                                {targetSym}
                              </span>
                              {renderImpactBadge(mapBiasToImpact(symImpact.bias))}
                            </div>
                            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-snug" dir="ltr">
                              {symImpact.reasoning}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {loadingNews ? (
              <div className="py-16 text-center text-zinc-400 text-xs">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />
                <span>{t.loadingVerifiedWire}</span>
              </div>
            ) : visibleNews.length === 0 ? (
              <div
                data-testid="news-empty-state"
                className="py-14 px-6 text-center rounded-2xl bg-white dark:bg-[#121214] border border-black/10 dark:border-white/10 space-y-3"
              >
                <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                  {t.noMarketNewsTitle}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                  {t.noMarketNewsDesc}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedAsset('ALL')}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  {t.resetMarketFiltersBtn}
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Dedicated Session 1: News of the Present (Today / Last 24h) */}
                <section
                  data-testid="present-news-session"
                  className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.03] dark:bg-emerald-500/[0.04] p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-500/15 pb-3.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-zinc-950 dark:text-white">
                          {t.presentNewsSectionTitle}
                        </h2>
                        <span
                          dir="ltr"
                          className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums"
                        >
                          · {presentNews.length} {t.presentNewsCountSuffix}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {t.presentNewsSectionDesc}
                      </p>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0 tabular-nums" dir="ltr">
                      {formatDate(new Date(), lang)} · {timezoneOffsetLabel}
                    </div>
                  </div>

                  {presentNews.length === 0 ? (
                    <div className="py-8 px-4 text-center rounded-xl bg-white/80 dark:bg-[#121214]/80 border border-black/5 dark:border-white/5 text-xs text-zinc-500 dark:text-zinc-400">
                      {t.noPresentNewsForFilter}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {presentNews.map(renderNewsArticle)}
                    </div>
                  )}
                </section>

                {/* Dedicated Session 2: Earlier Session Wire (24h – 72h) */}
                {earlierNews.length > 0 && (
                  <section
                    data-testid="earlier-news-session"
                    className="space-y-4 pt-2"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-black/10 dark:border-white/10 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-zinc-400" />
                        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                          {t.earlierWireSectionTitle}
                        </h2>
                      </div>
                      <span className="font-mono text-xs text-zinc-400 tabular-nums" dir="ltr">
                        {earlierNews.length}
                      </span>
                    </div>
                    <div className="space-y-4 opacity-95">
                      {earlierNews.map(renderNewsArticle)}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Tab 2: Official Central Bank & Statistical Archives */}
      {activeTab === 'old' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>
              {archiveSources.length > 0
                ? `${t.officialArchivesPrefix} ${archiveSources.join(' · ')}`
                : `${t.headlineArchive} — Federal Reserve, ECB, BLS`}
            </span>
            <button
              type="button"
              onClick={fetchHistoricalArchive}
              disabled={loadingArchive}
              className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingArchive ? 'animate-spin' : ''}`} />
              <span>{t.retry}</span>
            </button>
          </div>

          {archiveError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{archiveError}</span>
            </div>
          )}

          {loadingArchive ? (
            <div className="py-16 text-center text-zinc-400 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />
              <span>{t.loadingArchivesMsg}</span>
            </div>
          ) : visibleArchive.length === 0 ? (
            <div className="py-14 px-6 text-center rounded-2xl bg-white dark:bg-[#121214] border border-black/10 dark:border-white/10 space-y-3">
              <p className="text-sm text-zinc-500">{t.noArchiveMsg}</p>
              {selectedAsset !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedAsset('ALL')}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold"
                >
                  {t.resetMarketFiltersBtn}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleArchive.map((hist) => {
                const isExpanded = expandedId === hist.id;
                const itemAnalysis = analysisResults[hist.id];
                const isAnalyzing = analyzingMap[hist.id];
                const analysisSymbols =
                  selectedAsset !== 'ALL'
                    ? [selectedAsset]
                    : hist.relatedInstruments && hist.relatedInstruments.length > 0
                    ? hist.relatedInstruments
                    : allSymbols;

                return (
                  <div
                    key={hist.id}
                    className="rounded-2xl bg-white dark:bg-[#121214] border border-black/10 dark:border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : hist.id)}
                      className="w-full text-start p-5 flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      <div className="space-y-1 pe-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                          <Landmark className="w-3.5 h-3.5" />
                          <span className="font-semibold text-zinc-600 dark:text-zinc-300" dir="ltr">
                            {hist.source}
                          </span>
                          <span aria-hidden="true">·</span>
                          <Calendar className="w-3.5 h-3.5" />
                          <span className="font-mono tabular-nums" dir="ltr">
                            {formatDate(hist.publishedAt, lang)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span dir="ltr" className="text-zinc-500 dark:text-zinc-400">
                            {hist.category}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white leading-snug" dir="ltr">
                          {hist.title}
                        </h3>
                      </div>

                      <div className="p-2 rounded-lg bg-black/5 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 shrink-0">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-5 sm:p-6 bg-zinc-50/50 dark:bg-zinc-900/30 border-t border-black/5 dark:border-white/10 space-y-4">
                        {hist.summary && (
                          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed" dir="ltr">
                            {hist.summary}
                          </p>
                        )}

                        {hist.relatedInstruments && hist.relatedInstruments.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-zinc-400">{t.relatedInstrumentsLabel}:</span>
                            <span dir="ltr" className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                              {hist.relatedInstruments.join(' · ')}
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          {hist.url && (
                            <a
                              href={hist.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                            >
                              <span>{t.readSource}</span>
                              <ExternalLink className="w-3.5 h-3.5 rtl:rotate-[-90deg]" />
                            </a>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openAnalystModal(hist)}
                              className="px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/15 bg-white dark:bg-zinc-900 text-xs font-semibold"
                            >
                              {t.openAnalystWindowBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => analyzeItemImpact(hist)}
                              disabled={isAnalyzing}
                              className="px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold disabled:opacity-50"
                            >
                              {isAnalyzing ? t.analyzingBtn : t.analyzeWithGeminiBtn}
                            </button>
                          </div>
                        </div>

                        {aiNoticeMap[hist.id] && (
                          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
                            {aiNoticeMap[hist.id]}
                          </div>
                        )}

                        {itemAnalysis && (
                          <ProtectedContent lang={lang}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {analysisSymbols.map((sym) => {
                                const symImpact = itemAnalysis[sym];
                                if (!symImpact) return null;
                                return (
                                  <div
                                    key={sym}
                                    className="p-3.5 rounded-xl bg-white dark:bg-[#18181b] border border-black/5 dark:border-white/5 space-y-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-xs text-zinc-950 dark:text-white font-mono" dir="ltr">
                                        {sym}
                                      </span>
                                      {renderImpactBadge(symImpact.impact)}
                                    </div>
                                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed" dir="ltr">
                                      {symImpact.reasoning}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </ProtectedContent>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: US Macro Fundamental Events (CPI, FOMC, PPI, NFP) */}
      {activeTab === 'macro' && (
        <FundamentalAnalysisView
          lang={lang}
          focusSymbol={selectedAsset === 'ALL' ? 'XAUUSD' : selectedAsset}
        />
      )}

      {/* IN-SITE ANALYST BREAKDOWN MODAL WINDOW */}
      {modalItem && (() => {
        const modalAnalysis =
          analysisResults[modalItem.id] ||
          buildDeterministicAnalystFallback(
            modalItem,
            modalItem.relatedInstruments && modalItem.relatedInstruments.length > 0
              ? Array.from(
                  new Set([
                    ...(selectedAsset !== 'ALL' ? [selectedAsset] : []),
                    ...modalItem.relatedInstruments,
                  ])
                )
              : allSymbols,
            fundamentalOverview
          );
        const isModalLoading = Boolean(analyzingMap[modalItem.id]);
        const focusMarket: SupportedSymbol =
          selectedAsset !== 'ALL'
            ? selectedAsset
            : modalItem.relatedInstruments?.[0] || 'XAUUSD';
        const focusData = modalAnalysis[focusMarket];
        const otherMarkets = (
          modalItem.relatedInstruments && modalItem.relatedInstruments.length > 0
            ? modalItem.relatedInstruments
            : allSymbols
        ).filter((s) => s !== focusMarket);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.analystModalTitle}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setModalItem(null)}
          >
            <div
              className="animate-fadeIn w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121214] border border-black/15 dark:border-white/15 shadow-2xl p-5 sm:p-6 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="flex items-start justify-between gap-4 border-b border-black/10 dark:border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-bold">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{t.analystModalTitle}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-500 dark:text-zinc-400" dir="ltr">
                    <span>{modalItem.source}</span>
                    <span>·</span>
                    <span>
                      {formatDateTime(modalItem.publishedAt, lang)} ({timezoneOffsetLabel})
                    </span>
                    {modalItem.macroEventLink && (
                      <>
                        <span>·</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          {modalItem.macroEventLink}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setModalItem(null)}
                  aria-label={t.closeBtn}
                  className="p-2 rounded-lg bg-black/5 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Headline & Wire Summary */}
              <div className="space-y-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-zinc-950 dark:text-white leading-snug" dir="ltr">
                  {modalItem.title}
                </h2>
                {modalItem.summary && (
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed" dir="ltr">
                    {modalItem.summary}
                  </p>
                )}
              </div>

              {isModalLoading && (
                <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{t.analyzingBtn}</span>
                </div>
              )}

              {(aiNoticeMap[modalItem.id] || (!aiStatus.available && aiStatus.message)) && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
                  {aiNoticeMap[modalItem.id] || aiStatus.message}
                </div>
              )}

              {/* Focused Market Deep Breakdown */}
              {focusData && (
                <ProtectedContent lang={lang} className="space-y-4">
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-black/10 dark:border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                          {t.analystFocusMarketLabel}:
                        </span>
                        <span className="font-mono font-extrabold text-sm text-zinc-950 dark:text-white" dir="ltr">
                          {focusMarket}
                        </span>
                      </div>
                      {renderImpactBadge(focusData.impact)}
                    </div>

                    <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed" dir="ltr">
                      {focusData.reasoning}
                    </p>

                    {focusData.mechanism && (
                      <div className="pt-2 border-t border-black/5 dark:border-white/10 text-xs">
                        <span className="font-bold text-zinc-600 dark:text-zinc-300 me-1.5">
                          {t.analystMechanismLabel}:
                        </span>
                        <span className="text-zinc-600 dark:text-zinc-400" dir="ltr">
                          {focusData.mechanism}
                        </span>
                      </div>
                    )}

                    {focusData.invalidation && (
                      <div className="flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-400">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span dir="ltr">
                          <strong>{t.invalidationLabel}:</strong> {focusData.invalidation}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Multi-Market Breakdown Grid */}
                  {otherMarkets.length > 0 && (
                    <div className="space-y-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
                        {t.analystAllMarketsLabel}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {otherMarkets.map((sym) => {
                          const entry = modalAnalysis[sym];
                          if (!entry) return null;
                          return (
                            <div
                              key={sym}
                              className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-black/5 dark:border-white/10 space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono font-bold text-xs text-zinc-950 dark:text-white" dir="ltr">
                                  {sym}
                                </span>
                                {renderImpactBadge(entry.impact)}
                              </div>
                              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed" dir="ltr">
                                {entry.reasoning}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </ProtectedContent>
              )}

              {/* Modal Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/10 dark:border-white/10 text-xs">
                <span className="text-[11px] text-zinc-400">{t.analystConsensusNote}</span>

                <div className="flex flex-wrap items-center gap-3">
                  {modalItem.macroEventLink && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalItem(null);
                        setActiveTab('macro');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-semibold hover:opacity-90"
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      <span>{t.viewFullMacroDetails}</span>
                    </button>
                  )}
                  {modalItem.url && (
                    <a
                      href={modalItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold hover:underline"
                    >
                      <span>{t.readSource}</span>
                      <ExternalLink className="w-3.5 h-3.5 rtl:rotate-[-90deg]" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setModalItem(null)}
                    className="px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-semibold"
                  >
                    {t.closeBtn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
