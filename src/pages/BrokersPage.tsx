import React, { useState } from 'react';
import { ShieldCheck, ExternalLink, AlertTriangle, Building2, Award } from 'lucide-react';
import { Language, translations } from '../lib/i18n';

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
}

export const BrokersPage: React.FC<BrokersPageProps> = ({ lang }) => {
  const t = translations[lang];
  const [filter, setFilter] = useState<CategoryFilter>('all');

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
      logoBgClass: 'bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10',
      logoImgClass: 'w-full h-full object-contain p-1.5',
      category: 'propfirm',
    },
  ];

  const renderCard = (partner: PartnerPortal) => {
    const isProp = partner.category === 'propfirm';
    return (
      <div
        key={partner.id}
        className="flex flex-col justify-between rounded-3xl bg-white dark:bg-[#121214] border border-black/10 dark:border-white/10 shadow-sm p-6 sm:p-8 space-y-6 hover:shadow-md hover:border-black/20 dark:hover:border-white/20 transition-all duration-300"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl ${partner.logoBgClass} overflow-hidden flex items-center justify-center shadow-sm shrink-0`}
            >
              <img
                src={partner.logoSrc}
                alt={partner.name}
                className={partner.logoImgClass}
                loading="lazy"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-zinc-950 dark:text-white leading-tight truncate" dir="ltr">
                {partner.name}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{partner.tagline}</p>
            </div>
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {isProp ? t.propFirmVerifyDirectNote : t.brokerVerifyDirectNote}
          </p>
        </div>

        <a
          href={partner.link}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-3.5 px-4 rounded-2xl bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100 font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2"
        >
          <span>{isProp ? t.openPropFirmPortal : t.openLiveAccount}</span>
          <ExternalLink className="w-4 h-4 rtl:rotate-180" />
        </a>
      </div>
    );
  };

  const showPropFirms = filter === 'all' || filter === 'propfirms';
  const showBrokers = filter === 'all' || filter === 'brokers';

  const dirAttr = lang === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="border-b border-black/5 dark:border-white/10 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="text-center sm:text-start space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.verifiedBrokerBadge}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {t.brokersTitle}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-2xl">
            {t.brokersSubtitle}
          </p>
        </div>

        {/* Interactive Category Filter */}
        <div className="flex items-center justify-center gap-1 p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-900 border border-black/5 dark:border-white/10 self-center sm:self-end shrink-0">
          {(
            [
              { id: 'all', label: t.brokersFilterAll },
              { id: 'propfirms', label: t.brokersFilterPropFirms },
              { id: 'brokers', label: t.brokersFilterBrokers },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === item.id
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filter === 'all' ? (
        <div dir="ltr" className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Left Column: Prop Firms */}
          <section dir={dirAttr} className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Award className="w-4 h-4 text-emerald-500" />
              <h2>{t.propFirmsSectionTitle}</h2>
            </div>
            <div className="grid grid-cols-1 gap-6">
              {propFirms.map(renderCard)}
            </div>
          </section>

          {/* Right Column: Brokers (TMGM first, then HFM) */}
          <section dir={dirAttr} className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Building2 className="w-4 h-4 text-sky-500" />
              <h2>{t.brokersSectionTitle}</h2>
            </div>
            <div className="grid grid-cols-1 gap-6">
              {brokers.map(renderCard)}
            </div>
          </section>
        </div>
      ) : (
        <>
          {showPropFirms && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <Award className="w-4 h-4 text-emerald-500" />
                <h2>{t.propFirmsSectionTitle}</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {propFirms.map(renderCard)}
              </div>
            </section>
          )}

          {showBrokers && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <Building2 className="w-4 h-4 text-sky-500" />
                <h2>{t.brokersSectionTitle}</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {brokers.map(renderCard)}
              </div>
            </section>
          )}
        </>
      )}

      {/* Disclosures & Risk Warning */}
      <div className="space-y-3 pt-2">
        <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-black/5 dark:border-white/10 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
          {t.affiliateDisclosure}
        </div>

        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 leading-relaxed flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
          <span>{t.riskWarning}</span>
        </div>
      </div>
    </div>
  );
};
