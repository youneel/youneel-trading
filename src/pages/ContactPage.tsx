import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Instagram, Linkedin, ChevronRight } from 'lucide-react';
import {
  TelegramIcon,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_TELEGRAM_URL,
  OFFICIAL_LINKEDIN_URL,
} from '../components/TelegramIcon';
import { Language, translations } from '../lib/i18n';
import { APPLE_EASE, AppleInteractiveCard } from '../components/AppleMotion';

interface ContactPageProps {
  lang: Language;
}

export const ContactPage: React.FC<ContactPageProps> = ({ lang }) => {
  const t = translations[lang];
  const reducedMotion = Boolean(useReducedMotion());

  const channels = [
    {
      id: 'instagram',
      testId: 'social-card-instagram',
      href: OFFICIAL_INSTAGRAM_URL,
      ariaLabel: t.followHandleAria,
      handle: '@_youneel.i',
      title: t.instagramChannelTitle,
      desc: t.instagramChannelDesc,
      cta: t.openInstagramBtn,
      iconClass:
        'bg-[#f5f5f7] dark:bg-white/[0.06] text-[#1d1d1f] dark:text-[#f5f5f7] group-hover:bg-[#E1306C]/12 group-hover:text-[#E1306C] dark:group-hover:text-[#ff5c93]',
      icon: <Instagram className="w-5 h-5" />,
    },
    {
      id: 'telegram',
      testId: 'social-card-telegram',
      href: OFFICIAL_TELEGRAM_URL,
      ariaLabel: t.telegramHandleAria,
      handle: '@youne_el_i',
      title: t.telegramChannelTitle,
      desc: t.telegramChannelDesc,
      cta: t.openTelegramBtn,
      iconClass:
        'bg-[#f5f5f7] dark:bg-white/[0.06] text-[#1d1d1f] dark:text-[#f5f5f7] group-hover:bg-[#229ED9]/12 group-hover:text-[#0088cc] dark:group-hover:text-[#38bdf8]',
      icon: <TelegramIcon className="w-5 h-5" />,
    },
    {
      id: 'linkedin',
      testId: 'social-card-linkedin',
      href: OFFICIAL_LINKEDIN_URL,
      ariaLabel: t.linkedinHandleAria,
      handle: 'in/youneel6',
      title: t.linkedinChannelTitle,
      desc: t.linkedinChannelDesc,
      cta: t.openLinkedinBtn,
      iconClass:
        'bg-[#f5f5f7] dark:bg-white/[0.06] text-[#1d1d1f] dark:text-[#f5f5f7] group-hover:bg-[#0A66C2]/12 group-hover:text-[#0A66C2] dark:group-hover:text-[#60a5fa]',
      icon: <Linkedin className="w-5 h-5" />,
    },
  ];

  return (
    <div className="space-y-10 max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: APPLE_EASE }}
        className="border-b border-black/[0.08] dark:border-white/[0.08] pb-6 text-center sm:text-start"
      >
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#1d1d1f] dark:text-[#f5f5f7]">
          {t.contactTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#6e6e73] dark:text-[#a1a1a6] mt-2 max-w-2xl">
          {t.contactSubtitle}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {channels.map((ch, idx) => (
          <motion.div
            key={ch.id}
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: idx * 0.06, ease: APPLE_EASE }}
            className="flex"
          >
            <AppleInteractiveCard
              href={ch.href}
              target="_blank"
              rel="noopener noreferrer"
              testId={ch.testId}
              ariaLabel={ch.ariaLabel}
              title={ch.ariaLabel}
              tiltStrength={3.5}
              className="group flex flex-col justify-between h-full rounded-3xl bg-white dark:bg-[#161618] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/25 p-7 sm:p-8 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-105 ${ch.iconClass}`}
                  >
                    {ch.icon}
                  </div>
                  <span
                    dir="ltr"
                    className="text-xs font-mono text-[#6e6e73] dark:text-[#86868b]"
                  >
                    {ch.handle}
                  </span>
                </div>

                <div className="space-y-1.5 text-start">
                  <h2 className="text-lg font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
                    {ch.title}
                  </h2>
                  <p className="text-sm text-[#6e6e73] dark:text-[#a1a1a6] leading-relaxed">
                    {ch.desc}
                  </p>
                </div>
              </div>

              <div className="pt-5 mt-6 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-sm font-medium text-[#0066cc] dark:text-[#2997ff]">
                <span className="group-hover:underline">{ch.cta}</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
              </div>
            </AppleInteractiveCard>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
