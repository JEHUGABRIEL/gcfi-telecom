'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home, GraduationCap, ShoppingBag, Phone, Wrench, BookOpen,
  User, Bell, Search, ShieldCheck, Menu, X, Moon, Sun
} from 'lucide-react';
import { useAuth } from '@/shared/context/AuthContext';
import { useTheme } from '@/shared/context/ThemeContext';
import { useLang } from '@/shared/context/LanguageContext';
import { cn } from '@/shared/lib/utils';
import GcfiLogo from './GcfiLogo';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationCenter from './NotificationCenter';
import GlobalSearch from './GlobalSearch';
import { useNotifications } from '@/shared/context/NotificationContext';

interface HeaderProps { onContactOpen: () => void; }

export default function Header({ onContactOpen }: HeaderProps) {
  const { user, profile, isAdmin, setShowAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, lang, setLang } = useLang();
  const { notifications, unreadCount, markAsRead, clearAll, requestPermission } = useNotifications();
  const [isMenuOpen,   setIsMenuOpen]   = React.useState(false);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [isNotifOpen,  setIsNotifOpen]  = React.useState(false);
  const pathname = usePathname();
  const mobileMenuButtonRef = React.useRef<HTMLButtonElement>(null);

  const closeMenu = () => setIsMenuOpen(false);

  React.useEffect(() => { setIsMenuOpen(false); }, [pathname]);
  React.useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isMenuOpen]);

  const displayName = React.useMemo(() => {
    if (profile?.full_name) return profile.full_name.split(' ')[0];
    if (user?.email) return user.email.split('@')[0];
    return null;
  }, [profile, user]);

  const isActive = (to: string) => to === '/' ? pathname === '/' : pathname.startsWith(to);

  const navItems = [
    { to: '/',          label: t.nav.home,       icon: Home },
    { to: '/services',  label: t.nav.services,   icon: Wrench },
    { to: '/formation', label: t.nav.formations, icon: GraduationCap },
    { to: '/boutique',  label: t.nav.boutique,   icon: ShoppingBag },
    { to: '/blog',      label: t.nav.blog,       icon: BookOpen },
    ...(isAdmin ? [{ to: '/admin', label: t.nav.admin, icon: ShieldCheck }] : []),
  ];

  return (
    <>
      <header
        className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* ── 3-column grid: logo | nav | actions ── */}
          <div className="grid grid-cols-[auto_1fr_auto] items-center h-[68px] gap-4">

            {/* Logo */}
            <Link href="/" className="shrink-0">
              <GcfiLogo />
            </Link>

            <nav className="hidden items-center justify-center gap-1 lg:flex">
              {navItems.map(({ to, label, icon: Icon }) => (
                <Link key={to} href={to} aria-current={isActive(to) ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-1 whitespace-nowrap px-3 py-2 text-sm font-semibold underline-offset-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C1272D]',
                    isActive(to)
                      ? 'text-[#a32328] underline decoration-2 dark:text-red-300'
                      : 'text-slate-700 hover:text-[#a32328] dark:text-slate-300 dark:hover:text-red-300',
                  )}>
                  {to === '/admin' && <Icon aria-hidden="true" className="size-3.5" />}
                  {label}
                </Link>
              ))}
            </nav>

            {/* Actions droite */}
            <div className="flex items-center gap-1 justify-end">

              <button onClick={() => setIsSearchOpen(true)}
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                <Search className="w-5 h-5" />
              </button>

              <button onClick={toggleTheme}
                className="hidden lg:inline-flex p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {user && (
                <>
                  <button onClick={() => setIsNotifOpen(v => !v)}
                    className="relative p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-[#C1272D] text-white text-[9px] font-black rounded-full flex items-center justify-center px-0.5">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                  <NotificationCenter isOpen={isNotifOpen} notifications={notifications}
                    onMarkAsRead={markAsRead} onClearAll={clearAll}
                    onRequestPermission={requestPermission} onClose={() => setIsNotifOpen(false)} />
                </>
              )}

              <div className="hidden lg:block">
                <LanguageSwitcher />
              </div>
              <div className="hidden lg:block w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

              {user ? (
                <Link href="/profil"
                  className="hidden lg:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-700">
                  {profile?.avatar_url ? (
                    <Image src={profile.avatar_url} alt={displayName ?? ''} width={26} height={26} className="rounded-lg object-cover" />
                  ) : (
                    <div className="w-6 h-6 bg-[#C1272D] rounded-lg flex items-center justify-center shrink-0">
                      <span className="text-white text-[10px] font-black">{displayName?.charAt(0).toUpperCase()}</span>
                    </div>
                  )}
                  <span className="max-w-[72px] truncate">{displayName}</span>
                </Link>
              ) : (
                <button onClick={() => setShowAuthModal(true)}
                  className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <User className="w-4 h-4" /> {t.nav.connexion}
                </button>
              )}

              <button onClick={onContactOpen}
                className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#C1272D] hover:bg-red-700 transition-colors shadow-sm">
                <Phone className="w-4 h-4" /> {t.nav.contact}
              </button>

              <button ref={mobileMenuButtonRef} onClick={() => setIsMenuOpen(v => !v)}
                className="lg:hidden p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
              onClick={closeMenu} />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-72 bg-white dark:bg-slate-900 shadow-2xl flex flex-col lg:hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <GcfiLogo />
                <button onClick={closeMenu} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {user ? (
                <Link href="/profil" onClick={closeMenu}
                  className="flex items-center gap-3 mx-4 mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all">
                  <div className="w-10 h-10 bg-[#C1272D] rounded-xl flex items-center justify-center shrink-0">
                    <span className="text-white text-sm font-black">{displayName?.charAt(0).toUpperCase()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{displayName}</p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                  </div>
                </Link>
              ) : (
                <button onClick={() => {
                  mobileMenuButtonRef.current?.focus();
                  closeMenu();
                  setShowAuthModal(true);
                }}
                  className="flex items-center gap-3 mx-4 mt-4 p-3 rounded-xl bg-[#C1272D] text-white font-bold text-sm hover:bg-red-700 transition-all">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  {t.header.login_mobile}
                </button>
              )}
              <nav className="flex-1 px-4 py-4 space-y-0.5 overflow-y-auto">
                {navItems.map((item, idx) => (
                  <motion.div key={item.to} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04 }}>
                    <Link href={item.to} onClick={closeMenu}
                      className={cn('flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all',
                        isActive(item.to) ? 'bg-red-50 dark:bg-red-900/20 text-[#C1272D]' : 'text-slate-700 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800')}>
                      <span className={cn('p-1.5 rounded-lg shrink-0',
                        isActive(item.to) ? 'bg-[#C1272D] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500')}>
                        <item.icon className="w-4 h-4" />
                      </span>
                      {item.label}
                    </Link>
                  </motion.div>
                ))}
              </nav>
              <div className="px-4 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-center gap-4">
                  <button onClick={toggleTheme}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
                    {theme === 'dark' ? <><Sun className="w-4 h-4" /> Clair</> : <><Moon className="w-4 h-4" /> Sombre</>}
                  </button>
                  {[{ code: 'fr' as const, label: 'FR', flag: '🇫🇷' }, { code: 'en' as const, label: 'EN', flag: '🇬🇧' }].map(l => (
                    <button
                      key={l.code}
                      onClick={() => setLang(l.code)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
                        lang === l.code
                          ? 'bg-[#C1272D] text-white'
                          : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span>{l.flag}</span>
                      <span>{l.label}</span>
                    </button>
                  ))}
                </div>
                <button onClick={() => {
                  mobileMenuButtonRef.current?.focus();
                  closeMenu();
                  onContactOpen();
                }}
                  className="flex items-center justify-center gap-2 w-full px-4 py-3.5 rounded-xl text-sm font-bold text-white bg-[#C1272D] hover:bg-red-700 transition-all shadow-lg">
                  <Phone className="w-4 h-4" /> {t.header.contact_us}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSearchOpen && <GlobalSearch isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />}
      </AnimatePresence>
    </>
  );
}
