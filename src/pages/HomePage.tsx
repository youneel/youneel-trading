import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { Language, translations, translateFreshness } from '../lib/i18n';
import { MarketQuote, SymbolQuoteError } from '../hooks/useLivePrices';
import { ALL_SUPPORTED_SYMBOLS, INSTRUMENT_SPECS, SupportedSymbol } from '../lib/tradingMath';
import { GiveawayStyledCard } from '../components/GiveawayStyledCard';
import { GiveawayItem } from '../lib/giveawayTemplates';
import { useAuth } from '../context/AuthContext';
import { useTimezone } from '../context/TimezoneContext';
import {
  APPLE_EASE,
  AppleInteractiveCard,
  AppleMagneticButton,
  AppleScrollReveal,
} from '../components/AppleMotion';

interface HomePageProps {
  lang: Language;
  onNavigate: (tab: string) => void;
  onSelectSymbol?: (sym: SupportedSymbol) => void;
  onOpenAuth?: () => void;
  quotes: Record<string, MarketQuote>;
  quoteErrors?: Record<string, SymbolQuoteError>;
}

interface HomeAnalysisSummary {
  symbol: SupportedSymbol;
  tradingDate: string;
  bias: 'Bullish' | 'Bearish' | 'Neutral' | string;
  directionalAlignmentPct?: number;
  referencePrice?: number;
  livePrice?: number;
}

interface HomeNewsHeadline {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
}

const HomePageInner: React.FC<HomePageProps> = ({
  lang,
  onNavigate,
  onSelectSymbol,
  onOpenAuth,
  quotes,
  quoteErrors = {},
}) => {
  const t = translations[lang];
  const { user, accessToken } = useAuth();
  const { formatDate } = useTimezone();
  const reducedMotion = Boolean(useReducedMotion());

  const [analysisSummaries, setAnalysisSummaries] = useState<HomeAnalysisSummary[]>([]);
  const [activeGiveaways, setActiveGiveaways] = useState<GiveawayItem[]>([]);
  const [latestNews, setLatestNews] = useState<HomeNewsHeadline[]>([]);
  const [newsUnavailable, setNewsUnavailable] = useState(false);

  // Hero mouse-reactive spotlight & subtle 3D parallax + scroll choreography
  const heroRef = useRef<HTMLElement>(null);
  const heroMouseX = useMotionValue(50);
  const heroMouseY = useMotionValue(38);
  const smoothHeroX = useSpring(heroMouseX, { stiffness: 120, damping: 24, mass: 0.6 });
  const smoothHeroY = useSpring(heroMouseY, { stiffness: 120, damping: 24, mass: 0.6 });

  const heroRawRotX = useMotionValue(0);
  const heroRawRotY = useMotionValue(0);
  const heroRotX = useSpring(heroRawRotX, { stiffness: 140, damping: 24 });
  const heroRotY = useSpring(heroRawRotY, { stiffness: 140, damping: 24 });

  const darkHeroLight = useMotionTemplate`radial-gradient(640px circle at ${smoothHeroX}% ${smoothHeroY}%, rgba(255, 255, 255, 0.085), rgba(41, 151, 255, 0.045) 38%, transparent 72%)`;
  const lightHeroLight = useMotionTemplate`radial-gradient(640px circle at ${smoothHeroX}% ${smoothHeroY}%, rgba(0, 113, 227, 0.08), rgba(0, 0, 0, 0.02) 40%, transparent 72%)`;

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroScrollScale = useTransform(scrollYProgress, [0, 1], [1, 0.95]);
  const heroScrollY = useTransform(scrollYProgress, [0, 1], [0, 28]);
  const heroScrollOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);

  // Capabilities Bento mouse spotlight
  const bentoRef = useRef<HTMLDivElement>(null);
  const [bentoHovered, setBentoHovered] = useState(false);
  const bentoX = useMotionValue(-999);
  const bentoY = useMotionValue(-999);
  const bentoDarkGlow = useMotionTemplate`radial-gradient(360px circle at ${bentoX}px ${bentoY}px, rgba(255, 255, 255, 0.075), transparent 72%)`;
  const bentoLightGlow = useMotionTemplate`radial-gradient(360px circle at ${bentoX}px ${bentoY}px, rgba(0, 113, 227, 0.055), transparent 72%)`;

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/analysis/summaries', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.summaries) {
          const list = Array.isArray(data.summaries)
            ? data.summaries
            : Object.values(data.summaries);
          const normalized = list
            .filter((item: any) => item && item.symbol)
            .slice(0, 4)
            .map((item: any) => ({
              symbol: item.symbol,
              tradingDate: item.tradingDate,
              bias: item.dailyBias || item.bias || 'Neutral',
              directionalAlignmentPct:
                typeof item.directionalAlignmentScore === 'number'
                  ? item.directionalAlignmentScore
                  : item.directionalAlignmentPct,
              referencePrice: item.referencePrice,
              livePrice: item.livePrice,
            }));
          setAnalysisSummaries(normalized);
        }
      })
      .catch(() => {});

    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    fetch('/api/giveaways', { signal: controller.signal, headers, credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.giveaways)) {
          setActiveGiveaways(data.giveaways.filter((g: GiveawayItem) => g.status === 'active').slice(0, 3));
        }
      })
      .catch(() => {});

    fetch('/api/news', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          setNewsUnavailable(true);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data && Array.isArray(data.news) && data.news.length > 0) {
          setLatestNews(data.news.slice(0, 3));
          setNewsUnavailable(false);
        } else if (data) {
          setNewsUnavailable(true);
        }
      })
      .catch(() => setNewsUnavailable(true));

    return () => controller.abort();
  }, [accessToken]);

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse' || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    heroMouseX.set(px);
    heroMouseY.set(py);

    const nx = (px / 100 - 0.5) * 2;
    const ny = (py / 100 - 0.5) * 2;
    heroRawRotY.set(nx * 2.2);
    heroRawRotX.set(-ny * 1.8);
  };

  const handleHeroPointerLeave = () => {
    heroMouseX.set(50);
    heroMouseY.set(38);
    heroRawRotX.set(0);
    heroRawRotY.set(0);
  };

  const handleBentoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse' || !bentoRef.current) return;
    const rect = bentoRef.current.getBoundingClientRect();
    bentoX.set(e.clientX - rect.left);
    bentoY.set(e.clientY - rect.top);
  };

  const formatQuotePrice = (price: number, sym: SupportedSymbol) => {
    const dec = INSTRUMENT_SPECS[sym].decimals;
    if (dec >= 3) return price.toFixed(dec);
    return price.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };

  const capabilities = [
    { num: '01', title: t.liveFeedsFeature, desc: t.liveFeedsDesc },
    { num: '02', title: t.mt5JournalFeature, desc: t.mt5JournalDesc },
    { num: '03', title: t.aiNewsFeature, desc: t.aiNewsDesc },
    { num: '04', title: t.brokerPartnershipFeature, desc: t.brokerPartnershipDesc },
  ];

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      {/* Apple-Style Interactive Hero with Cursor-Reactive Lighting & Scroll Depth */}
      <section
        ref={heroRef}
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="relative overflow-hidden border-b border-black/[0.06] dark:border-white/[0.06]"
      >
        {!reducedMotion && (
          <>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden dark:block"
              style={{ background: darkHeroLight }}
            />
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 dark:hidden"
              style={{ background: lightHeroLight }}
            />
          </>
        )}

        <motion.div
          style={
            reducedMotion
              ? undefined
              : {
                  scale: heroScrollScale,
                  y: heroScrollY,
                  opacity: heroScrollOpacity,
                  transformPerspective: 1100,
                  rotateX: heroRotX,
                  rotateY: heroRotY,
                }
          }
          className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20 text-center space-y-6"
        >
          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: APPLE_EASE }}
            className="text-[13px] font-medium text-[#6e6e73] dark:text-[#86868b]"
          >
            {t.heroTag}
          </motion.p>

          <motion.h1
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.06, ease: APPLE_EASE }}
            className="text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-[-0.035em] leading-[1.05] text-[#1d1d1f] dark:text-[#f5f5f7] text-balance"
          >
            {t.heroTitle}
          </motion.h1>

          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.14, ease: APPLE_EASE }}
            className="text-lg sm:text-[21px] text-[#6e6e73] dark:text-[#a1a1a6] font-normal max-w-2xl mx-auto leading-relaxed text-balance"
          >
            {t.heroSubtitle}
          </motion.p>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22, ease: APPLE_EASE }}
            className="flex flex-wrap items-center justify-center gap-6 pt-2"
          >
            <AppleMagneticButton
              onClick={() => onNavigate('markets')}
              className="px-7 py-3 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white font-medium text-sm transition-colors shadow-sm whitespace-nowrap shrink-0"
            >
              {t.exploreMarkets}
            </AppleMagneticButton>

            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="group inline-flex items-center gap-1 text-[15px] font-medium text-[#0066cc] dark:text-[#2997ff] hover:underline whitespace-nowrap shrink-0"
            >
              <span>{t.navAnalysis}</span>
              <ChevronRight className="w-4 h-4 rtl:rotate-180 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="group inline-flex items-center gap-1 text-[15px] font-medium text-[#0066cc] dark:text-[#2997ff] hover:underline whitespace-nowrap shrink-0"
            >
              <span>{t.openJournal}</span>
              <ChevronRight className="w-4 h-4 rtl:rotate-180 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </button>
          </motion.div>
        </motion.div>
      </section>

      {/* Live 8-Instrument Watchlist with Tactile Cursor-Tilting Cards */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {ALL_SUPPORTED_SYMBOLS.map((sym, idx) => {
            const spec = INSTRUMENT_SPECS[sym];
            const quote = quotes[sym];
            const err = quoteErrors[sym];
            const price = quote?.price;
            const change = quote?.change24h;
            const isPositive = (change ?? 0) >= 0;

            return (
              <AppleScrollReveal key={sym} delay={Math.min(idx * 0.04, 0.24)} yOffset={16}>
                <AppleInteractiveCard
                  onClick={() => {
                    onSelectSymbol?.(sym);
                    onNavigate('markets');
                  }}
                  tiltStrength={4}
                  className="w-full h-full text-start p-5 rounded-2xl bg-white dark:bg-[#161618] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25 transition-colors"
                >
                  <div className="flex items-baseline justify-between gap-2 mb-2.5">
                    <span className="font-semibold text-sm text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight" dir="ltr">
                      {sym}
                    </span>
                    {err ? (
                      <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        {t.statusUnavailable}
                      </span>
                    ) : change !== undefined ? (
                      <span
                        dir="ltr"
                        className={`text-xs font-medium font-mono tabular-nums ${
                          isPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {change.toFixed(2)}%
                      </span>
                    ) : null}
                  </div>

                  <div
                    className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] font-mono tabular-nums"
                    dir="ltr"
                  >
                    {err ? t.notAvailableShort : price !== undefined ? formatQuotePrice(price, sym) : '---'}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#6e6e73] dark:text-[#86868b] mt-2.5">
                    <span className="truncate">{spec.displayName}</span>
                    <span className="shrink-0 ms-2">
                      {quote
                        ? translateFreshness(quote.freshness, quote.isLive, quote.fallbackUsed, lang)
                        : spec.marketType}
                    </span>
                  </div>
                </AppleInteractiveCard>
              </AppleScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Daily Institutional Bias Highlights */}
      {analysisSummaries.length > 0 && (
        <AppleScrollReveal className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.08] pb-3.5">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              {t.homeDailyBiasHeading}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="group text-xs sm:text-sm font-medium text-[#0066cc] dark:text-[#2997ff] hover:underline inline-flex items-center gap-0.5 shrink-0"
            >
              <span>{t.navAnalysis}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {analysisSummaries.map((item) => (
              <AppleInteractiveCard
                key={item.symbol}
                onClick={() => {
                  onSelectSymbol?.(item.symbol);
                  onNavigate('analysis');
                }}
                tiltStrength={3.5}
                className="w-full text-start p-5 rounded-2xl bg-white dark:bg-[#161618] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25 transition-colors space-y-2.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-sm text-[#1d1d1f] dark:text-[#f5f5f7]" dir="ltr">
                    {item.symbol}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      item.bias.includes('Bullish')
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : item.bias.includes('Bearish')
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-[#6e6e73] dark:text-[#86868b]'
                    }`}
                  >
                    {item.bias}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#6e6e73] dark:text-[#86868b] font-mono tabular-nums" dir="ltr">
                  <span>
                    {quotes[item.symbol]?.price
                      ? formatQuotePrice(quotes[item.symbol].price, item.symbol)
                      : item.livePrice
                      ? formatQuotePrice(item.livePrice, item.symbol)
                      : item.referencePrice
                      ? formatQuotePrice(item.referencePrice, item.symbol)
                      : '—'}
                  </span>
                  {typeof item.directionalAlignmentPct === 'number' && (
                    <span>{item.directionalAlignmentPct}%</span>
                  )}
                </div>
              </AppleInteractiveCard>
            ))}
          </div>
        </AppleScrollReveal>
      )}

      {/* Active Giveaways Preview */}
      {activeGiveaways.length > 0 && (
        <AppleScrollReveal className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.08] pb-3.5">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              {t.giveawaysGroupActive}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('giveaways')}
              className="group text-xs sm:text-sm font-medium text-[#0066cc] dark:text-[#2997ff] hover:underline inline-flex items-center gap-0.5 shrink-0"
            >
              <span>{t.viewAllGiveawaysBtn}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeGiveaways.map((g) => (
              <GiveawayStyledCard
                key={g.id}
                item={g}
                lang={lang}
                isSignedIn={Boolean(user)}
                onOpenAuth={onOpenAuth}
                onEnterClick={() => onNavigate('giveaways')}
              />
            ))}
          </div>
        </AppleScrollReveal>
      )}

      {/* Latest Verified News Highlights */}
      <AppleScrollReveal className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.08] pb-3.5">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
            {t.homeLatestNewsHeading}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="group text-xs sm:text-sm font-medium text-[#0066cc] dark:text-[#2997ff] hover:underline inline-flex items-center gap-0.5 shrink-0"
          >
            <span>{t.navNews}</span>
            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
          </button>
        </div>

        {latestNews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {latestNews.map((item) => (
              <AppleInteractiveCard
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                tiltStrength={2.8}
                className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25 transition-colors flex flex-col justify-between gap-4"
              >
                <h3 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] leading-snug line-clamp-3">
                  {item.title}
                </h3>
                <div className="flex items-center justify-between text-xs text-[#6e6e73] dark:text-[#86868b] mt-4">
                  <span>{item.source}</span>
                  <span className="font-mono tabular-nums" dir="ltr">
                    {formatDate(item.publishedAt, lang)}
                  </span>
                </div>
              </AppleInteractiveCard>
            ))}
          </div>
        ) : newsUnavailable ? (
          <div className="p-5 rounded-2xl bg-white dark:bg-[#161618] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#6e6e73] dark:text-[#86868b]">
            {t.homeNewsUnavailableNotice}
          </div>
        ) : null}
      </AppleScrollReveal>

      {/* Architectural Capabilities Surface with Live Cursor Specular Spotlight */}
      <AppleScrollReveal className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#1d1d1f] dark:text-[#f5f5f7] text-balance">
            {t.statsTitle}
          </h2>
        </div>

        <div
          ref={bentoRef}
          onPointerEnter={(e) => {
            if (!reducedMotion && e.pointerType === 'mouse') {
              setBentoHovered(true);
              handleBentoPointerMove(e);
            }
          }}
          onPointerMove={handleBentoPointerMove}
          onPointerLeave={() => setBentoHovered(false)}
          className="relative rounded-3xl bg-white dark:bg-[#161618] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden grid grid-cols-1 md:grid-cols-2"
        >
          {!reducedMotion && (
            <>
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden dark:block transition-opacity duration-200"
                style={{ background: bentoDarkGlow, opacity: bentoHovered ? 1 : 0 }}
              />
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 dark:hidden transition-opacity duration-200"
                style={{ background: bentoLightGlow, opacity: bentoHovered ? 1 : 0 }}
              />
            </>
          )}

          {capabilities.map((cap, idx) => (
            <div
              key={cap.num}
              className={`relative z-10 p-8 sm:p-10 space-y-3 border-black/[0.06] dark:border-white/[0.08] transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.02] ${
                idx >= 2 ? 'border-t' : idx === 1 ? 'border-t md:border-t-0' : ''
              } ${idx % 2 === 1 ? 'md:border-s' : ''}`}
            >
              <span className="text-xs font-mono text-[#86868b] tabular-nums block" dir="ltr">
                {cap.num}
              </span>
              <h3 className="text-lg font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
                {cap.title}
              </h3>
              <p className="text-sm text-[#6e6e73] dark:text-[#a1a1a6] leading-relaxed">
                {cap.desc}
              </p>
            </div>
          ))}
        </div>
      </AppleScrollReveal>

      {/* Quiet Educational Notice */}
      <AppleScrollReveal className="max-w-4xl mx-auto px-4 sm:px-6" yOffset={12}>
        <div className="p-5 rounded-2xl bg-[#f5f5f7] dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] text-xs text-[#6e6e73] dark:text-[#86868b] leading-relaxed">
          <span className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] me-1.5">
            {t.educationalNoticeLabel}
          </span>
          {t.educationalDisclaimer}
        </div>
      </AppleScrollReveal>
    </div>
  );
};

export const HomePage = React.memo(HomePageInner);
