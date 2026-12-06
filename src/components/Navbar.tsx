import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  TrendingUp,
  Compass,
  BookOpen,
  Newspaper,
  Moon,
  Sun,
  Globe,
  LogOut,
  Trash2,
  Menu,
  X,
  AlertTriangle,
  KeyRound,
  Check,
  Clock,
  User,
} from 'lucide-react';
import { Language, translations, translateApiError } from '../lib/i18n';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_TIMEZONES, useTimezone } from '../context/TimezoneContext';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  onOpenAuthModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  lang,
  setLang,
  theme,
  setTheme,
  onOpenAuthModal,
}) => {
  const t = translations[lang];
  const reducedMotion = Boolean(useReducedMotion());
  const { user, isAdmin, isOwnerAccount, signOut, deleteAccountAndData } = useAuth();
  const { timezonePref, setTimezonePref, timezoneOffsetLabel } = useTimezone();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tzDropdownOpen, setTzDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const navLinks = useMemo(
    () => [
      { id: 'home', label: t.navHome },
      { id: 'markets', label: t.navMarkets },
      { id: 'analysis', label: t.navAnalysis },
      { id: 'journal', label: t.navJournal },
      { id: 'news', label: t.navNews },
      { id: 'giveaways', label: t.navGiveaways },
      { id: 'brokers', label: t.navBrokers },
      { id: 'contact', label: t.navContact },
    ],
    [t]
  );

  const headerRef = useRef<HTMLElement>(null);
  const tzMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (tzMenuRef.current && !tzMenuRef.current.contains(target)) {
        setTzDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserDropdownOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(target)) {
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTzDropdownOpen(false);
        setUserDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleLanguage = () => setLang(lang === 'en' ? 'ar' : 'en');
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  const handleSelectNav = (id: string) => {
    setCurrentTab(id);
    setTzDropdownOpen(false);
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleting(true);
    setDeleteError(null);
    const res = await deleteAccountAndData();
    setDeleting(false);
    if (res.success) {
      setConfirmDeleteOpen(false);
      setUserDropdownOpen(false);
    } else {
      setDeleteError(translateApiError(res.error, lang));
    }
  };

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-50 w-full backdrop-blur-xl bg-[#fbfbfd]/85 dark:bg-[#161617]/85 border-b border-black/[0.08] dark:border-white/[0.08] transition-colors"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-12 sm:h-14 flex items-center justify-between gap-6 min-w-0">
          {/* Clean Single-Line Apple Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectNav('home')}
            className="text-[15px] font-semibold tracking-[-0.02em] text-[#1d1d1f] dark:text-[#f5f5f7] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] rounded-md"
            dir="ltr"
          >
            Youneel Trading
          </button>

          {/* Clean Text-Only Apple Navigation */}
          <nav
            aria-label={t.navMenuLabel}
            className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {navLinks.map((link) => {
              const isActive = currentTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleSelectNav(link.id)}
                  className={`relative py-3.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] rounded-sm ${
                    isActive
                      ? 'text-[#1d1d1f] dark:text-[#f5f5f7]'
                      : 'text-[#6e6e73] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:text-[#f5f5f7]'
                  }`}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId={reducedMotion ? undefined : 'apple-nav-underline'}
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#1d1d1f] dark:bg-[#f5f5f7]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Minimalist Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div ref={tzMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setTzDropdownOpen((v) => !v);
                  setUserDropdownOpen(false);
                }}
                aria-expanded={tzDropdownOpen}
                aria-haspopup="menu"
                aria-label={t.selectTimezoneAria}
                title={`${t.timezoneLabel}: ${timezoneOffsetLabel}`}
                className={`p-2 rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
                  tzDropdownOpen
                    ? 'bg-black/[0.08] dark:bg-white/[0.14] text-[#1d1d1f] dark:text-white'
                    : 'text-[#6e6e73] dark:text-[#a1a1a6] hover:text-[#1d1d1f] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.08]'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
              </button>

              {tzDropdownOpen && (
                <div
                  role="menu"
                  aria-label={t.selectTimezoneAria}
                  className="animate-navPop absolute end-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#1c1c1e] border border-black/[0.08] dark:border-white/[0.1] shadow-xl py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#6e6e73] dark:text-[#86868b]">
                      {t.timezoneLabel}
                    </span>
                    <span className="font-mono font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]" dir="ltr">
                      {timezoneOffsetLabel}
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto py-1">
                    {SUPPORTED_TIMEZONES.map((tz) => {
                      const active = timezonePref === tz.id;
                      return (
                        <button
                          key={tz.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setTimezonePref(tz.id);
                            setTzDropdownOpen(false);
                          }}
                          className={`w-full text-start px-3.5 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-black/[0.05] dark:bg-white/[0.08] font-semibold text-[#1d1d1f] dark:text-white'
                              : 'text-[#424245] dark:text-[#d1d1d6] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                          }`}
                        >
                          <span className="truncate">
                            <span className="font-mono text-[10px] text-[#86868b] me-1.5" dir="ltr">
                              {tz.shortCode}
                            </span>
                            {lang === 'ar' ? tz.arLabel : tz.enLabel}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-[#0071e3] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleLanguage}
              title={t.langToggle}
              aria-label={t.langToggle}
              className="px-2.5 py-1.5 rounded-full text-[#6e6e73] dark:text-[#a1a1a6] hover:text-[#1d1d1f] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition-colors flex items-center gap-1 text-[11px] font-medium shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="uppercase">{lang === 'ar' ? 'EN' : 'AR'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={t.themeToggle}
              aria-label={t.themeToggle}
              className="p-2 rounded-full text-[#6e6e73] dark:text-[#a1a1a6] hover:text-[#1d1d1f] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <div ref={userMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setUserDropdownOpen((v) => !v);
                    setTzDropdownOpen(false);
                  }}
                  aria-expanded={userDropdownOpen}
                  aria-haspopup="menu"
                  aria-label={user.email || t.signedInLabel}
                  title={user.email || t.signedInLabel}
                  className={`w-7 h-7 rounded-full border flex items-center justify-center text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] ${
                    userDropdownOpen
                      ? 'border-[#0071e3] bg-[#0071e3]/10 text-[#0071e3]'
                      : 'border-black/[0.12] dark:border-white/[0.16] text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/[0.04] dark:hover:bg-white/[0.08]'
                  }`}
                >
                  {user.email ? user.email.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                </button>

                {userDropdownOpen && (
                  <div
                    role="menu"
                    className="animate-navPop absolute end-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#1c1c1e] border border-black/[0.08] dark:border-white/[0.1] shadow-xl py-2 z-50"
                  >
                    <div className="px-4 py-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                      <p className="text-[11px] text-[#86868b] font-medium">
                        {t.signedInLabel} {isAdmin ? `(${t.adminBadge})` : ''}
                      </p>
                      <p className="text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] truncate" dir="ltr">
                        {user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectNav('journal')}
                      className="w-full text-start px-4 py-2 text-xs font-medium text-[#1d1d1f] dark:text-[#e5e5ea] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#86868b] shrink-0" />
                      <span>{t.navJournal}</span>
                    </button>

                    {isOwnerAccount && (
                      <button
                        type="button"
                        onClick={() => handleSelectNav('owner')}
                        className="w-full text-start px-4 py-2 text-xs font-semibold text-[#0071e3] dark:text-[#2997ff] hover:bg-[#0071e3]/10 flex items-center gap-2"
                      >
                        <KeyRound className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.ownerStudioLabel}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        setUserDropdownOpen(false);
                      }}
                      className="w-full text-start px-4 py-2 text-xs font-medium text-[#1d1d1f] dark:text-[#e5e5ea] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5 text-[#86868b] shrink-0" />
                      <span>{t.signOut}</span>
                    </button>

                    <div className="border-t border-black/[0.06] dark:border-white/[0.08] mt-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setUserDropdownOpen(false);
                          setConfirmDeleteOpen(true);
                        }}
                        className="w-full text-start px-4 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.deleteAccount}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="px-3.5 py-1.5 rounded-full bg-[#1d1d1f] text-white hover:bg-[#333336] dark:bg-[#f5f5f7] dark:text-[#1d1d1f] dark:hover:bg-white text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
              >
                {t.signIn}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={t.navMenuLabel}
              className="lg:hidden p-2 rounded-full text-[#6e6e73] dark:text-[#a1a1a6] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Menu */}
        {mobileMenuOpen && (
          <div className="animate-navPop lg:hidden px-4 pt-2 pb-4 border-t border-black/[0.06] dark:border-white/[0.08] bg-[#fbfbfd]/95 dark:bg-[#161617]/95 backdrop-blur-xl max-h-[calc(100vh-3.5rem)] overflow-y-auto shadow-lg">
            <nav aria-label={t.navMenuLabel} className="flex flex-col gap-0.5 max-w-xl mx-auto">
              {navLinks.map((link) => {
                const isActive = currentTab === link.id;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => handleSelectNav(link.id)}
                    className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between text-start transition-colors ${
                      isActive
                        ? 'bg-black/[0.06] dark:bg-white/[0.1] text-[#1d1d1f] dark:text-white font-semibold'
                        : 'text-[#6e6e73] dark:text-[#a1a1a6] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="truncate">{link.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Slim Mobile Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-2xl bg-[#fbfbfd]/90 dark:bg-[#161617]/90 border-t border-black/[0.08] dark:border-white/[0.08]">
        <div className="grid grid-cols-5 h-12 items-center">
          {[
            { id: 'home', label: t.navHome, icon: TrendingUp },
            { id: 'markets', label: t.navMarkets, icon: TrendingUp },
            { id: 'analysis', label: t.navAnalysis, icon: Compass },
            { id: 'journal', label: t.navJournal, icon: BookOpen },
            { id: 'news', label: t.navNews, icon: Newspaper },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectNav(tab.id)}
                className={`flex flex-col items-center justify-center py-1 transition-colors min-w-0 ${
                  isActive
                    ? 'text-[#0071e3] dark:text-[#2997ff] font-medium'
                    : 'text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.7]'}`} />
                <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[68px]">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-white dark:bg-[#1c1c1e] rounded-3xl p-6 shadow-2xl border border-black/[0.08] dark:border-white/[0.1] space-y-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-semibold">{t.deleteAccount}</h3>
            </div>
            <p className="text-xs text-[#6e6e73] dark:text-[#a1a1a6] leading-relaxed">
              {t.deleteConfirm}
            </p>
            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs">
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-full bg-black/[0.05] dark:bg-white/[0.1] text-xs font-medium"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAccount}
                disabled={deleting}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium disabled:opacity-50"
              >
                {deleting ? t.deletingBtn : t.deleteAccount}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
