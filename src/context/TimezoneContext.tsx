import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import type { Language } from '../lib/i18n';

export interface TimezoneOption {
  id: string; // 'auto' or IANA tz
  enLabel: string;
  arLabel: string;
  shortCode: string;
}

export const SUPPORTED_TIMEZONES: TimezoneOption[] = [
  { id: 'auto', enLabel: 'Local Time (Auto)', arLabel: 'التوقيت المحلي (تلقائي)', shortCode: 'AUTO' },
  { id: 'Africa/Casablanca', enLabel: 'Casablanca (Morocco)', arLabel: 'الدار البيضاء (المغرب)', shortCode: 'MA' },
  { id: 'America/New_York', enLabel: 'New York (NY Session)', arLabel: 'نيويورك (جلسة NY)', shortCode: 'NY' },
  { id: 'Europe/London', enLabel: 'London (LDN Session)', arLabel: 'لندن (جلسة لندن)', shortCode: 'LDN' },
  { id: 'Europe/Paris', enLabel: 'Paris / Frankfurt (CET)', arLabel: 'باريس / فرانكفورت', shortCode: 'CET' },
  { id: 'Asia/Dubai', enLabel: 'Dubai (UAE)', arLabel: 'دبي (الإمارات)', shortCode: 'DXB' },
  { id: 'Asia/Riyadh', enLabel: 'Riyadh (KSA)', arLabel: 'الرياض (السعودية)', shortCode: 'KSA' },
  { id: 'Asia/Tokyo', enLabel: 'Tokyo (Asian Session)', arLabel: 'طوكيو (جلسة آسيا)', shortCode: 'TYO' },
  { id: 'UTC', enLabel: 'UTC (Universal)', arLabel: 'التوقيت العالمي UTC', shortCode: 'UTC' },
];

const STORAGE_KEY = 'youneel_timezone_pref';

function detectBrowserTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) return tz;
  } catch {
    // ignore
  }
  return 'UTC';
}

function getTimezoneShortOffset(tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(new Date());
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
    if (tzPart) return tzPart;
  } catch {
    // ignore
  }
  return tz;
}

interface TimezoneContextValue {
  timezonePref: string;
  resolvedTimezone: string;
  timezoneOffsetLabel: string;
  setTimezonePref: (tz: string) => void;
  formatTime: (value: string | number | Date, lang?: Language, withSeconds?: boolean) => string;
  formatDate: (value: string | number | Date, lang?: Language) => string;
  formatDateTime: (value: string | number | Date, lang?: Language) => string;
  formatTimezoneShort: (tz?: string) => string;
}

const TimezoneContext = createContext<TimezoneContextValue | null>(null);

export const TimezoneProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [timezonePref, setTimezonePrefState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_TIMEZONES.some((t) => t.id === saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'auto';
  });

  const resolvedTimezone = useMemo(() => {
    if (timezonePref === 'auto') {
      return detectBrowserTimezone();
    }
    return timezonePref;
  }, [timezonePref]);

  const timezoneOffsetLabel = useMemo(() => getTimezoneShortOffset(resolvedTimezone), [resolvedTimezone]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, timezonePref);
    } catch {
      // ignore
    }
  }, [timezonePref]);

  const setTimezonePref = useCallback((tz: string) => {
    setTimezonePrefState(tz);
  }, []);

  const toValidDate = (value: string | number | Date): Date | null => {
    const d = value instanceof Date ? value : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const formatTime = useCallback(
    (value: string | number | Date, lang: Language = 'en', withSeconds = false) => {
      const d = toValidDate(value);
      if (!d) return '—';
      const locale = lang === 'ar' ? 'ar-MA-u-nu-latn' : 'en-US';
      try {
        return new Intl.DateTimeFormat(locale, {
          timeZone: resolvedTimezone,
          hour: '2-digit',
          minute: '2-digit',
          ...(withSeconds ? { second: '2-digit' } : {}),
          hour12: false,
        }).format(d);
      } catch {
        return d.toISOString().slice(11, withSeconds ? 19 : 16);
      }
    },
    [resolvedTimezone]
  );

  const formatDate = useCallback(
    (value: string | number | Date, lang: Language = 'en') => {
      const d = toValidDate(value);
      if (!d) return '—';
      const locale = lang === 'ar' ? 'ar-MA-u-nu-latn' : 'en-US';
      try {
        return new Intl.DateTimeFormat(locale, {
          timeZone: resolvedTimezone,
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(d);
      } catch {
        return d.toISOString().slice(0, 10);
      }
    },
    [resolvedTimezone]
  );

  const formatDateTime = useCallback(
    (value: string | number | Date, lang: Language = 'en') => {
      const d = toValidDate(value);
      if (!d) return '—';
      const locale = lang === 'ar' ? 'ar-MA-u-nu-latn' : 'en-US';
      try {
        return new Intl.DateTimeFormat(locale, {
          timeZone: resolvedTimezone,
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(d);
      } catch {
        return d.toISOString().slice(0, 16).replace('T', ' ');
      }
    },
    [resolvedTimezone]
  );

  const value = useMemo<TimezoneContextValue>(
    () => ({
      timezonePref,
      resolvedTimezone,
      timezoneOffsetLabel,
      setTimezonePref,
      formatTime,
      formatDate,
      formatDateTime,
      formatTimezoneShort: (tz?: string) => getTimezoneShortOffset(tz || resolvedTimezone),
    }),
    [timezonePref, resolvedTimezone, timezoneOffsetLabel, setTimezonePref, formatTime, formatDate, formatDateTime]
  );

  return <TimezoneContext.Provider value={value}>{children}</TimezoneContext.Provider>;
};

export function useTimezone(): TimezoneContextValue {
  const ctx = useContext(TimezoneContext);
  if (!ctx) {
    const fallbackTz = detectBrowserTimezone();
    return {
      timezonePref: 'auto',
      resolvedTimezone: fallbackTz,
      timezoneOffsetLabel: getTimezoneShortOffset(fallbackTz),
      setTimezonePref: () => {},
      formatTime: (v) => new Date(v).toLocaleTimeString(),
      formatDate: (v) => new Date(v).toLocaleDateString(),
      formatDateTime: (v) => new Date(v).toLocaleString(),
      formatTimezoneShort: (tz?: string) => getTimezoneShortOffset(tz || fallbackTz),
    };
  }
  return ctx;
}
