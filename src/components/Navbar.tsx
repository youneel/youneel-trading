import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  TrendingUp,
  Compass,
  BookOpen,
  Newspaper,
  Gift,
  ShieldCheck,
  Instagram,
  Moon,
  Sun,
  Globe,
  LogOut,
  Trash2,
  Menu,
  X,
  AlertTriangle,
  Trophy,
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
      { id: 'home', label: t.navHome, icon: TrendingUp },
      { id: 'markets', label: t.navMarkets, icon: TrendingUp },
      { id: 'analysis', label: t.navAnalysis, icon: Compass },
      { id: 'journal', label: t.navJournal, icon: BookOpen },
      { id: 'news', label: t.navNews, icon: Newspaper },
      { id: 'giveaways', label: t.navGiveaways, icon: Gift },
      { id: 'competitions', label: t.navCompetitions, icon: Trophy },
      { id: 'brokers', label: t.navBrokers, icon: ShieldCheck },
      { id: 'contact', label: t.navContact, icon: Instagram },
    ],
    [t]
  );

  const headerRef = useRef<HTMLElement>(null);
  const tzMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click or Escape key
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
        className="sticky top-0 z-50 w-full backdrop-blur-xl bg-white/85 dark:bg-[#0c0c0e]/85 border-b border-black/5 dark:border-white/10 transition-colors"
      >
        <div className="w-full max-w-[1680px] mx-auto px-3 sm:px-5 lg:px-6 h-16 flex items-center justify-between gap-2 lg:gap-3 min-w-0">
          {/* Brand (Start) */}
          <button
            type="button"
            onClick={() => handleSelectNav('home')}
            className="flex items-center gap-2 group select-none text-start shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
          >
            <div className="w-8 h-8 rounded-xl bg-zinc-900 dark:bg-white flex items-center justify-center shadow-xs shrink-0">
              <span className="text-white dark:text-black font-extrabold text-base tracking-tighter">
                Y
              </span>
            </div>
            <div className="whitespace-nowrap flex items-baseline" dir="ltr">
              <span className="font-bold text-sm xl:text-base tracking-tight text-zinc-900 dark:text-zinc-100">
                YOUNEEL
              </span>
              <span className="text-[10px] xl:text-xs font-semibold tracking-wider text-emerald-600 dark:text-emerald-400 ms-1 uppercase">
                TRADING
              </span>
            </div>
          </button>

          {/* Full Header Navigation — ALL items directly visible without "More" */}
          <nav
            aria-label={t.navMenuLabel}
            className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-0.5 xl:gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = currentTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleSelectNav(link.id)}
                  className={`px-2 xl:px-2.5 py-1.5 rounded-lg text-[12px] xl:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 flex items-center gap-1 xl:gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 ${
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 opacity-80 shrink-0" />
                  <span>{link.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Icon Utilities & Account Controls (End) */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Clock Icon-Only Timezone Picker */}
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
                className={`p-2 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 ${
                  tzDropdownOpen
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
              </button>

              {tzDropdownOpen && (
                <div
                  role="menu"
                  aria-label={t.selectTimezoneAria}
                  className="animate-navPop absolute end-0 mt-2 w-64 rounded-xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-white/10 shadow-xl py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-black/5 dark:border-white/10 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-zinc-500 dark:text-zinc-400">
                      {t.timezoneLabel}
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400" dir="ltr">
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
                              ? 'bg-zinc-900/5 dark:bg-white/10 font-semibold text-zinc-950 dark:text-white'
                              : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5'
                          }`}
                        >
                          <span className="truncate">
                            <span className="font-mono text-[10px] text-zinc-400 me-1.5" dir="ltr">
                              {tz.shortCode}
                            </span>
                            {lang === 'ar' ? tz.arLabel : tz.enLabel}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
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
              className="p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex items-center gap-1 text-xs font-semibold shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
            >
              <Globe className="w-4 h-4 opacity-75 shrink-0" />
              <span className="uppercase">{lang === 'ar' ? 'EN' : 'AR'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={t.themeToggle}
              aria-label={t.themeToggle}
              className="p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Account Icon-Only Button */}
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
                  className={`p-1.5 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 ${
                    userDropdownOpen
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : 'border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-[11px] shrink-0">
                    {user.email ? user.email.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                  </div>
                </button>

                {userDropdownOpen && (
                  <div
                    role="menu"
                    className="animate-navPop absolute end-0 mt-2 w-60 rounded-xl bg-white dark:bg-[#18181b] border border-black/10 dark:border-white/10 shadow-xl py-2 z-50"
                  >
                    <div className="px-4 py-2 border-b border-black/5 dark:border-white/10">
                      <p className="text-[11px] text-zinc-400 font-medium">
                        {t.signedInLabel} {isAdmin ? `(${t.adminBadge})` : ''}
                      </p>
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate" dir="ltr">
                        {user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectNav('journal')}
                      className="w-full text-start px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span>{t.navJournal}</span>
                    </button>

                    {isOwnerAccount && (
                      <button
                        type="button"
                        onClick={() => handleSelectNav('owner')}
                        className="w-full text-start px-4 py-2 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 flex items-center gap-2"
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
                      className="w-full text-start px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span>{t.signOut}</span>
                    </button>

                    <div className="border-t border-black/5 dark:border-white/10 mt-1 pt-1">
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
                aria-label={t.signIn}
                title={t.signIn}
                className="p-2 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
              >
                <User className="w-4 h-4 shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={t.navMenuLabel}
              className="lg:hidden p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Collapsible Tablet & Mobile Menu (< 1024px) */}
        {mobileMenuOpen && (
          <div className="animate-navPop lg:hidden px-4 pt-2 pb-4 border-t border-black/5 dark:border-white/10 bg-white/95 dark:bg-[#0c0c0e]/95 backdrop-blur-xl max-h-[calc(100vh-4rem)] overflow-y-auto shadow-lg">
            <nav aria-label={t.navMenuLabel} className="flex flex-col gap-1 max-w-xl mx-auto">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = currentTab === link.id;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => handleSelectNav(link.id)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 text-start transition-colors ${
                      isActive
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-xs'
                        : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4 opacity-80 shrink-0" />
                    <span className="truncate">{link.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Mobile bottom tab bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-2xl bg-white/90 dark:bg-[#0c0c0e]/90 border-t border-black/10 dark:border-white/10">
        <div className="grid grid-cols-5 h-14 items-center">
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
                    ? 'text-zinc-950 dark:text-white font-semibold'
                    : 'text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
                <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[68px]">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* In-App Delete Account Confirmation Modal */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-white dark:bg-[#18181b] rounded-2xl p-6 shadow-2xl border border-black/10 dark:border-white/10 space-y-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold">{t.deleteAccount}</h3>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {t.deleteConfirm}
            </p>
            {deleteError && (
              <div className="p-3 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs">
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg bg-black/5 dark:bg-white/10 text-xs font-semibold"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAccount}
                disabled={deleting}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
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
