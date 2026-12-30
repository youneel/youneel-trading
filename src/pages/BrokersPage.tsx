import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ExternalLink, AlertTriangle, Copy, Check } from 'lucide-react';
import { Language, translations } from '../lib/i18n';
import { AppleInteractiveCard, AppleScrollReveal } from '../components/AppleMotion';

interface BrokersPageProps {
  lang: Language;
}

type CategoryFilter = 'all' | 'brokers' | 'propfirms';

interface PartnerPortal {
  id: string;
  name: string;
  tagline: string;
  link: string;
  logoSrc: string;
  logoBgClass: string;
  logoImgClass: string;
  category: 'broker' | 'propfirm';
  couponCode?: string;
}

export const BrokersPage: React.FC<BrokersPageProps> = ({ lang }) => {
  const t = translations[lang];
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const reducedMotion = Boolean(useReducedMotion());

  const handleCopyCoupon = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback ignored if clipboard permission is unavailable
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const primaryBroker: PartnerPortal = {
    id: 'infinox',
    name: 'INFINOX',
    tagline: t.infinoxTagline,
    link: 'https://myaccount.infinox.com/links/go/9937030',
    logoSrc: '/assets/aistudio/image_47b8e21f.png',
    logoBgClass: 'bg-black',
    logoImgClass: 'w-full h-full object-cover',
    category: 'broker',
  };

  const brokers: PartnerPortal[] = [
    {
      id: 'tmgm',
      name: 'TMGM (TradeMax Global Markets)',
      tagline: t.tmgmTagline,
      link: 'https://portal.tmgm.com/register?r_code=IB1750358678A',
      logoSrc: '/assets/aistudio/image_656fb003.png',
      logoBgClass: 'bg-[#08249c]',
      logoImgClass: 'w-full h-full object-cover',
      category: 'broker',
    },
    {
      id: 'hfm',
      name: 'HFM (HF Markets)',
      tagline: t.hfmTagline,
      link: 'https://register.hfm.com/sv/en/new-live-account/?refid=30542499',
      logoSrc: '/assets/aistudio/image_4baa0b9e.png',
      logoBgClass: 'bg-black',
      logoImgClass: 'w-full h-full object-contain p-1',
      category: 'broker',
    },
  ];

  const propFirms: PartnerPortal[] = [
    {
      id: 'capitalmintmarkets',
      name: 'Capital Mint Markets',
      tagline: t.cmmTagline,
      link: 'https://capitalmintmarkets.com/?ref=YOUNEEL',
      logoSrc: '/assets/aistudio/image_afda4b8a.png',
      logoBgClass: 'bg-white dark:bg-[#1c1c1e] border border-black/[0.08] dark:border-white/[0.1]',
      logoImgClass: 'w-full h-full object-contain p-1.5',
      category: 'propfirm',
      couponCode: 'YOUNEEL',
    },
    {
      id: 'fundednext',
      name: 'FundedNext',
      tagline: t.fundedNextTagline,
      link: 'https://fundednext.com/?fpr=YOUNEEL',
      logoSrc: '/assets/aistudio/image_53f3d710.png',
      logoBgClass: 'bg-black',
      logoImgClass: 'w-full h-full object-contain p-1',
      category: 'propfirm',
      couponCode: 'YOUNEEL',
    },
  ];

  const renderPrimaryBrokerCard = (partner: PartnerPortal) => (
    <AppleScrollReveal key={partner.id} delay={0.04} yOffset={16}>
      <AppleInteractiveCard
        tiltStrength={1.8}
        className="rounded-3xl bg-white dark:bg-[#161618] border border-black/[0.12] dark:border-white/[0.14] hover:border-black/25 dark:hover:border-white/30 p-6 sm:p-8 transition-colors"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div
              className={`w-14 h-14 rounded-2xl ${partner.logoBgClass} overflow-hidden flex items-center justify-center shadow-xs shrink-0`}
            >
              <img
                src={partner.logoSrc}
                alt={partner.name}
                className={partner.logoImgClass}
                loading="lazy"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <p
                className="text-[11px] font-semibold uppercase tracking-wider text-[#0066cc] dark:text-[#2997ff]"
                dir="ltr"
              >
                Primary Broker
              </p>
              <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] leading-tight" dir="ltr">
                {partner.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#6e6e73] dark:text-[#a1a1a6]">
                {partner.tagline}
              </p>
              <p className="text-xs text-[#6e6e73] dark:text-[#86868b] leading-relaxed max-w-xl pt-1">
                {t.brokerVerifyDirectNote}
              </p>
            </div>
          </div>

          <a
            href={partner.link}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full md:w-auto md:min-w-[240px] py-3.5 px-6 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
          >
            <span>{t.openLiveAccount}</span>
            <ExternalLink className="w-3.5 h-3.5 rtl:rotate-180" />
          </a>
        </div>
      </AppleInteractiveCard>
    </AppleScrollReveal>
  );

  const renderCard = (partner: PartnerPortal, idx: number) => {
    const isProp = partner.category === 'propfirm';
    return (
      <AppleScrollReveal key={partner.id} delay={idx * 0.06} yOffset={16}>
        <AppleInteractiveCard
          tiltStrength={2.8}
          className="rounded-3xl bg-white dark:bg-[#161618] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25 p-6 sm:p-8 transition-colors"
        >
          <div className="flex flex-col justify-between space-y-6 h-full">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 rounded-2xl ${partner.logoBgClass} overflow-hidden flex items-center justify-center shadow-xs shrink-0`}
                >
                  <img
                    src={partner.logoSrc}
                    alt={partner.name}
                    className={partner.logoImgClass}
                    loading="lazy"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] leading-tight truncate" dir="ltr">
                    {partner.name}
                  </h3>
                  <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6] mt-0.5">{partner.tagline}</p>
                </div>
              </div>

              <p className="text-xs text-[#6e6e73] dark:text-[#86868b] leading-relaxed">
                {isProp ? t.propFirmVerifyDirectNote : t.brokerVerifyDirectNote}
              </p>
            </div>

            <div className="space-y-3">
              {partner.couponCode && (
                <div
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#f5f5f7] dark:bg-[#1c1c1e] border border-black/[0.06] dark:border-white/[0.08]"
                  dir="ltr"
                >
                  <span className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
                    Use coupon code:{' '}
                    <span className="font-mono font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-wide">
                      {partner.couponCode}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(partner.id, partner.couponCode!)}
                    aria-label={`Copy coupon code ${partner.couponCode}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0066cc] dark:text-[#2997ff] hover:opacity-80 transition-opacity shrink-0"
                  >
                    {copiedId === partner.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <a
                href={partner.link}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-5 rounded-full bg-[#1d1d1f] text-white hover:bg-[#333336] dark:bg-[#f5f5f7] dark:text-[#1d1d1f] dark:hover:bg-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
              >
                <span>{isProp ? t.openPropFirmPortal : t.openLiveAccount}</span>
                <ExternalLink className="w-3.5 h-3.5 rtl:rotate-180" />
              </a>
            </div>
          </div>
        </AppleInteractiveCard>
      </AppleScrollReveal>
    );
  };

  const showPropFirms = filter === 'all' || filter === 'propfirms';
  const showBrokers = filter === 'all' || filter === 'brokers';

  const dirAttr = lang === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className="space-y-10 max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="border-b border-black/[0.08] dark:border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="text-center sm:text-start space-y-1.5">
          <p className="text-xs font-medium text-[#6e6e73] dark:text-[#86868b]">
            {t.verifiedBrokerBadge}
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            {t.brokersTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#6e6e73] dark:text-[#a1a1a6] max-w-2xl">
            {t.brokersSubtitle}
          </p>
        </div>

        {/* Apple Sliding Segmented Control */}
        <div className="flex items-center justify-center gap-1 p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] self-center sm:self-end shrink-0">
          {(
            [
              { id: 'all', label: t.brokersFilterAll },
              { id: 'propfirms', label: t.brokersFilterPropFirms },
              { id: 'brokers', label: t.brokersFilterBrokers },
            ] as const
          ).map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#1d1d1f] dark:text-white'
                    : 'text-[#6e6e73] dark:text-[#a1a1a6] hover:text-[#1d1d1f] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : 'brokers-filter-pill'}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-white dark:bg-[#2c2c2e] shadow-xs"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Primary Broker (Alone at Top) */}
      {showBrokers && (
        <section className="space-y-4">
          {renderPrimaryBrokerCard(primaryBroker)}
        </section>
      )}

      {filter === 'all' ? (
        <div dir="ltr" className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Left Column: Prop Firms */}
          <section dir={dirAttr} className="space-y-4">
            <h2 className="text-sm font-semibold text-[#6e6e73] dark:text-[#86868b]">
              {t.propFirmsSectionTitle}
            </h2>
            <div className="grid grid-cols-1 gap-5">
              {propFirms.map((p, i) => renderCard(p, i))}
            </div>
          </section>

          {/* Right Column: Brokers (TMGM first, then HFM) */}
          <section dir={dirAttr} className="space-y-4">
            <h2 className="text-sm font-semibold text-[#6e6e73] dark:text-[#86868b]">
              {t.brokersSectionTitle}
            </h2>
            <div className="grid grid-cols-1 gap-5">
              {brokers.map((p, i) => renderCard(p, i))}
            </div>
          </section>
        </div>
      ) : (
        <>
          {showPropFirms && (
            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#6e6e73] dark:text-[#86868b]">
                {t.propFirmsSectionTitle}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {propFirms.map((p, i) => renderCard(p, i))}
              </div>
            </section>
          )}

          {showBrokers && (
            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#6e6e73] dark:text-[#86868b]">
                {t.brokersSectionTitle}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {brokers.map((p, i) => renderCard(p, i))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Disclosures & Risk Warning */}
      <AppleScrollReveal className="space-y-3 pt-2" yOffset={12}>
        <div className="p-4 rounded-2xl bg-[#f5f5f7] dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] text-xs text-[#6e6e73] dark:text-[#86868b] leading-relaxed">
          {t.affiliateDisclosure}
        </div>

        <div className="p-4 rounded-2xl bg-[#f5f5f7] dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] text-xs text-[#6e6e73] dark:text-[#86868b] leading-relaxed flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
          <span>{t.riskWarning}</span>
        </div>
      </AppleScrollReveal>
    </div>
  );
};
