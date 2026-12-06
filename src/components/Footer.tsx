import React, { useState } from 'react';
import { Shield, FileText, X, Instagram, Linkedin } from 'lucide-react';
import {
  TelegramIcon,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_TELEGRAM_URL,
  OFFICIAL_LINKEDIN_URL,
} from './TelegramIcon';
import { Language, translations } from '../lib/i18n';

interface FooterProps {
  lang: Language;
}

export const Footer: React.FC<FooterProps> = ({ lang }) => {
  const t = translations[lang];
  const [modalType, setModalType] = useState<'privacy' | 'terms' | null>(null);

  return (
    <>
      <footer className="w-full border-t border-black/[0.08] dark:border-white/[0.08] bg-[#f5f5f7] dark:bg-[#0b0b0d] py-10 transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-start">
            <div className="space-y-1">
              <span className="font-semibold text-sm tracking-[-0.015em] text-[#1d1d1f] dark:text-[#f5f5f7] block" dir="ltr">
                Youneel Trading
              </span>
              <p className="text-xs text-[#6e6e73] dark:text-[#86868b] max-w-md">
                {t.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#6e6e73] dark:text-[#86868b]">
              <button
                type="button"
                onClick={() => setModalType('privacy')}
                className="hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors"
              >
                {t.privacyPolicy}
              </button>
              <button
                type="button"
                onClick={() => setModalType('terms')}
                className="hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors"
              >
                {t.termsOfService}
              </button>
              <a
                href={OFFICIAL_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label={t.followHandleAria}
                title={t.followHandleAria}
                className="inline-flex items-center gap-1.5 hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>@_youneel.i</span>
              </a>
              <a
                href={OFFICIAL_TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label="Contact us on Telegram"
                title="Contact us on Telegram"
                className="inline-flex items-center gap-1.5 hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors"
              >
                <TelegramIcon className="w-3.5 h-3.5" />
                <span>@youne_el_i</span>
              </a>
              <a
                href={OFFICIAL_LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label={t.linkedinHandleAria}
                title={t.linkedinHandleAria}
                className="inline-flex items-center gap-1.5 hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors"
              >
                <Linkedin className="w-3.5 h-3.5" />
                <span>in/youneel6</span>
              </a>
            </div>
          </div>

          <div className="pt-5 border-t border-black/[0.06] dark:border-white/[0.06] text-[11px] text-[#86868b] flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-start">
            <p>{t.paperTradingNote}</p>
            <p className="shrink-0">© {new Date().getFullYear()} {t.allRightsReserved}</p>
          </div>
        </div>
      </footer>

      {/* Legal Policy Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-white dark:bg-[#1c1c1e] rounded-3xl p-6 sm:p-8 shadow-2xl border border-black/[0.08] dark:border-white/[0.1] text-[#1d1d1f] dark:text-[#f5f5f7] max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setModalType(null)}
              aria-label={t.closeBtn}
              className="absolute top-5 end-5 p-2 rounded-full text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <X className="w-4 h-4" />
            </button>

            {modalType === 'privacy' ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#1d1d1f] dark:text-[#f5f5f7]" />
                  <h2 className="text-xl font-semibold tracking-tight">{t.privacyPolicy}</h2>
                </div>

                <div className="text-xs text-[#6e6e73] dark:text-[#a1a1a6] space-y-3 leading-relaxed">
                  <p>
                    <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t.privacyClause1Title}</strong> {t.privacyClause1Body}
                  </p>
                  <p>
                    <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t.privacyClause2Title}</strong> {t.privacyClause2Body}
                  </p>
                  <p>
                    <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t.privacyClause3Title}</strong> {t.privacyClause3Body}
                  </p>
                  <p>
                    <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t.privacyClause4Title}</strong> {t.privacyClause4Body}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#1d1d1f] dark:text-[#f5f5f7]" />
                  <h2 className="text-xl font-semibold tracking-tight">{t.termsOfService}</h2>
                </div>

                <div className="text-xs text-[#6e6e73] dark:text-[#a1a1a6] space-y-3 leading-relaxed">
                  <p>
                    <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t.termsClause1Title}</strong> {t.termsClause1Body}
                  </p>
                  <p>
                    <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t.termsClause2Title}</strong> {t.termsClause2Body}
                  </p>
                  <p>
                    <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t.termsClause3Title}</strong> {t.termsClause3Body}
                  </p>
                  <p>
                    <strong className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t.termsClause4Title}</strong> {t.termsClause4Body}
                  </p>
                </div>
              </div>
            )}

            <div className="pt-4 mt-6 border-t border-black/[0.06] dark:border-white/[0.08] text-end">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="px-5 py-2 rounded-full bg-[#1d1d1f] text-white dark:bg-[#f5f5f7] dark:text-[#1d1d1f] font-medium text-xs"
              >
                {t.closeBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
