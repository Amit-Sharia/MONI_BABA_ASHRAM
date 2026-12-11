import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Globe, Heart, LogOut, User, UserCheck, ArrowRight, Sparkles, Search, Compass } from 'lucide-react';
import { SiteTourGuideModal } from './SiteTourGuideModal';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { ThemeToggle } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import logo from '../../assets/logo.webp';
import { prefetchRoute } from '../../utils/routePrefetch';

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, setLang, t, translateText } = useLanguage();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isDesktopMenuOpen, setIsDesktopMenuOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { isAuthenticated, user, logout } = useAuth();
  
  const desktopMenuRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setIsMobileDrawerOpen(false);
    setIsDesktopMenuOpen(false);
    setIsSearchOpen(false);
  }, [location.pathname]);

  // Click outside listener for desktop menu
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (desktopMenuRef.current && !desktopMenuRef.current.contains(e.target)) {
        setIsDesktopMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when modal opens
  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isSearchOpen]);

  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  // Primary visible links on desktop header according to UI design
  const primaryDesktopLinks = [
    { path: '/', label: t('nav', 'home') || 'Home' },
    { path: '/about', label: t('nav', 'about') || 'About' },

    { path: '/services', label: t('nav', 'ourWork') || 'Our Work' },
    { path: '/volunteer', label: t('nav', 'getInvolved') || 'Get Involved' },
    { path: '/gallery', label: t('nav', 'gallery') || 'Gallery' },
    { path: '/contact', label: t('nav', 'contact') || 'Contact' },
  ];

  // Search catalog items
  const searchablePages = [
    { title: 'Home', subtitle: 'Sant Baba Moni Sahib Vriddh Anand Ashram', path: '/', keywords: 'home main ashram welcome' },
    { title: 'About Us', subtitle: 'Our mission, heritage, history and trustees', path: '/about', keywords: 'about mission history sant baba moni sahib trust' },
    { title: 'Care & Facilities (Our Work)', subtitle: 'Healthcare, meals, medical rooms, daily routine', path: '/services', keywords: 'care facilities services food nutrition doctor medicine' },
    { title: 'Elder Admission', subtitle: 'Admission criteria, registration, procedure', path: '/admission', keywords: 'admission admit elder enroll registration' },
    { title: 'Donate & Support', subtitle: 'Section 80G tax exempt online donation via Razorpay', path: '/donate', keywords: 'donate tax 80g contribution contribution support fund' },
    { title: 'Ashram Campuses', subtitle: 'Akurdi, Kalhat (Maval), and Lonavala campuses', path: '/locations', keywords: 'locations campuses akurdi pune kalhat lonavala' },
    { title: 'Photo & Video Gallery', subtitle: 'Life at ashram, celebrations, facilities', path: '/gallery', keywords: 'gallery photos pictures videos life album' },
    { title: 'Events & Activities', subtitle: 'Festivals, satsang, kirtan, medical camps', path: '/events', keywords: 'events activities festivals satsang kirtan calendar' },
    { title: 'Volunteer With Us', subtitle: 'Offer your time and seva to elderly residents', path: '/volunteer', keywords: 'volunteer seva help participate join' },
    { title: 'Contact Us', subtitle: 'Phone numbers, address, helpline, directions', path: '/contact', keywords: 'contact phone helpline address directions email' },
  ];

  const filteredSearchPages = searchablePages.filter(p => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q) || p.keywords.includes(q);
  });

  // Explore links inside the 3-lines menu
  const exploreLinks = [
    { path: '/admission', label: t('nav', 'admission') || 'Elder Admission', desc: 'Admission criteria, procedure and care intake' },
    { path: '/locations', label: t('nav', 'ashrams') || 'Our Ashrams', desc: 'Campuses in Akurdi, Kalhat and Lonavala' },
    { path: '/events', label: t('nav', 'events') || 'Events & Activities', desc: t('nav', 'eventsDesc') || 'Festivals, satsang and cultural joy' },
    { path: '/founders', label: t('nav', 'founders') || 'Founders & Legacy', desc: t('nav', 'foundersDesc') || 'Spiritual roots, guidance and vision' },
    { path: '/compliance', label: '80G & Compliance', desc: 'Trust registration E-4442 & 80G certification' },
  ];

  // Complete list for mobile drawer
  const allMobileLinks = [
    { path: '/', label: t('nav', 'home') || 'Home' },
    { path: '/about', label: t('nav', 'about') || 'About' },
    { path: '/founders', label: t('nav', 'founders') || 'Founders & Legacy' },
    { path: '/services', label: t('nav', 'ourWork') || 'Our Work' },
    { path: '/volunteer', label: t('nav', 'getInvolved') || 'Get Involved' },
    { path: '/admission', label: t('nav', 'admission') || 'Elder Admission' },
    { path: '/locations', label: t('nav', 'ashrams') || 'Our Ashrams' },
    { path: '/gallery', label: t('nav', 'gallery') || 'Gallery' },
    { path: '/events', label: t('nav', 'events') || 'Events & Activities' },
    { path: '/contact', label: t('nav', 'contact') || 'Contact' },
  ];

  const toggleLanguage = (targetLang) => {
    setLang(targetLang);
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 py-2 sm:py-2.5 px-3 sm:px-6 lg:px-8 pointer-events-none transition-all duration-300">
        <div 
          className={`mx-auto max-w-7xl pointer-events-auto rounded-2xl sm:rounded-full px-3 sm:px-5 py-1.5 transition-all duration-300 navbar-capsule ${
            isScrolled 
              ? 'scrolled-elevation shadow-lg border border-orange-200/50 backdrop-blur-xl' 
              : 'shadow-xs border border-transparent backdrop-blur-md'
          }`}
        >
          <div className="relative flex items-center justify-between min-h-[42px] sm:min-h-[48px]">

            {/* Left: Ashram Logo + Clear Organisation Name */}
            <Link 
              to="/" 
              className="flex items-center space-x-2.5 sm:space-x-3 group shrink-0 py-0.5" 
              aria-label="Sant Baba Moni Sahib Vriddh Anand Ashram Home"
            >
              <img loading="lazy" decoding="async" 
                src={logo} 
                alt="Sant Baba Moni Sahib Vriddh Anand Ashram" 
                width="40" height="40" 
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-full object-contain shadow-xs border border-orange-200/90 bg-white p-0.5 transition-transform group-hover:scale-105 shrink-0"
              />
              <div className="flex flex-col text-left leading-tight">
                <span className="font-black text-[12px] sm:text-[13px] md:text-sm brand-heading-red font-serif-display whitespace-nowrap group-hover:text-red-700 transition-colors">
                  {t('nav', 'trustNameLine1') || 'Sant Baba Moni Sahib'}
                </span>
                <span className="font-extrabold text-[11px] sm:text-[11.5px] md:text-xs brand-heading-title whitespace-nowrap">
                  {t('nav', 'trustNameLine2') || 'Vriddh Anand Ashram'}
                </span>
                <span className="text-[9px] sm:text-[9.5px] brand-heading-sub font-bold whitespace-nowrap block">
                  {t('nav', 'trustLocation') || 'Akurdi, Pune'}
                </span>
              </div>
            </Link>

            {/* Desktop Center: Clean Navigation Menu */}
            <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2">
              {primaryDesktopLinks.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onMouseEnter={() => prefetchRoute(item.path)}
                    onTouchStart={() => prefetchRoute(item.path)}
                    className={`px-3 xl:px-3.5 py-1.5 rounded-xl text-xs xl:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isActive 
                        ? 'nav-link-active font-extrabold shadow-2xs' 
                        : 'nav-link-inactive hover:text-orange-600'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right Actions: Search Icon + Prominent Donate Button + 3-Lines Menu */}
            <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0 header-actions">
              
                          {/* Search Button */}
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="p-2 rounded-xl text-gray-700 dark:text-gray-200 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50/70 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-orange-300 transition-colors cursor-pointer shrink-0"
                aria-label="Search site"
                title="Search"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Prominent Donate Button */}
              <Link
                to="/donate"
                onMouseEnter={() => prefetchRoute("/donate")}
                onTouchStart={() => prefetchRoute("/donate")}
                className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 active:scale-95 text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-md transition-all flex items-center space-x-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Heart className="w-3.5 h-3.5 fill-current text-rose-200 shrink-0" />
                <span>{t('nav', 'donate') || 'Donate'}</span>
              </Link>

              {/* Desktop 3-Lines Dropdown Trigger */}
              <div className="relative hidden lg:block" ref={desktopMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsDesktopMenuOpen(!isDesktopMenuOpen)}
                  aria-expanded={isDesktopMenuOpen}
                  className={`flex items-center justify-center p-2 rounded-xl border transition-all cursor-pointer shrink-0 ${
                    isDesktopMenuOpen
                      ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                      : 'text-gray-700 dark:text-gray-200 bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-orange-300 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50/40 shadow-2xs'
                  }`}
                  title="Explore Menu & Language"
                  aria-label="3 Lines Menu"
                >
                  {isDesktopMenuOpen ? (
                    <X className="w-5 h-5 transition-transform" />
                  ) : (
                    <Menu className="w-5 h-5" />
                  )}
                </button>

                <AnimatePresence>
                  {isDesktopMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-80 menu-dropdown-card rounded-2xl shadow-2xl border p-3 z-50 overflow-hidden"
                    >


                      {/* Language Selection */}
                      <div className="p-2.5 menu-accent-box rounded-xl border mb-2.5">
                        <div className="flex items-center space-x-1.5 text-xs font-bold menu-box-title mb-1.5">
                          <Globe className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                          <span>Language / भाषा निवडा</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 menu-subtrack p-1 rounded-lg border shadow-2xs">
                          {[
                            { code: 'en', label: 'English' },
                            { code: 'hi', label: 'हिन्दी' },
                            { code: 'mr', label: 'मराठी' },
                          ].map((item) => (
                            <button
                              key={item.code}
                              type="button"
                              onClick={() => { toggleLanguage(item.code); setIsMobileDrawerOpen(false); }}
                              className={`py-1 text-xs font-bold rounded-md transition-all cursor-pointer text-center ${
                                lang === item.code
                                  ? 'bg-orange-600 text-white shadow-2xs'
                                  : 'text-gray-800 dark:text-gray-200 calm:text-[#251b14] font-bold hover:text-black hover:bg-orange-50/70'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* User Profile */}
                      {isAuthenticated ? (
                        <div className="px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 mb-2.5">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center space-x-2 min-w-0">
                              <div className="w-6 h-6 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                                {user?.name ? user.name[0].toUpperCase() : 'U'}
                              </div>
                              <span className="text-xs font-bold text-gray-900 truncate">
                                {user?.name || 'Ashram Member'}
                              </span>
                            </div>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-orange-200/80 text-orange-900">
                              {user?.role === 'admin' ? (t('nav', 'admin') || 'Admin') : 'Member'}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <Link
                              to={user?.role === 'admin' ? '/admin' : '/dashboard'}
                              onClick={() => setIsDesktopMenuOpen(false)}
                              className="flex-1 px-2 py-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-lg text-center transition-colors shadow-2xs"
                            >
                              {user?.role === 'admin' ? (t('nav', 'admin') || 'Admin CMS') : (t('nav', 'dashboard') || 'My Dashboard')}
                            </Link>
                            <button
                              type="button"
                              onClick={() => { logout(); navigate('/'); setIsDesktopMenuOpen(false); }}
                              className="px-2 py-1 bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                              title="Sign Out"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mb-2.5">
                          <Link
                            to="/login"
                            onClick={() => setIsDesktopMenuOpen(false)}
                            className="w-full flex items-center justify-center space-x-2 py-2 px-3 bg-gray-50 hover:bg-orange-50/70 text-gray-800 hover:text-orange-700 font-bold text-xs rounded-xl border border-gray-200 transition-colors"
                          >
                            <User className="w-3.5 h-3.5 text-orange-600" />
                            <span>Sign In / Member Portal</span>
                          </Link>
                        </div>
                      )}

                                            {/* Explore Ashram Sections */}
                      <div className="space-y-0.5">
                        <div className="px-2 py-1 text-[10px] font-black text-gray-700 uppercase tracking-wider">
                          {translateText ? translateText("Explore Ashram") : "Explore Ashram"}
                        </div>
                        {exploreLinks.map((item) => (
                          <Link
                            key={item.path}
                            to={item.path}
                            onMouseEnter={() => prefetchRoute(item.path)}
                            onTouchStart={() => prefetchRoute(item.path)}
                            onClick={() => setIsDesktopMenuOpen(false)}
                            className="flex flex-col px-3 py-2 rounded-xl hover:bg-orange-50/70 transition-colors group cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-gray-900 group-hover:text-orange-600">
                                {item.label}
                              </span>
                              <ArrowRight className="w-3 h-3 text-gray-500 group-hover:text-orange-600 transition-transform group-hover:translate-x-0.5" />
                            </div>
                            <span className="text-[11px] text-gray-700 font-semibold leading-tight">
                              {translateText ? translateText(item.desc) : item.desc}
                            </span>
                          </Link>
                        ))}
                      </div>

                      {/* Interactive Site Tour Button */}
                      <button
                        type="button"
                        onClick={() => { setIsGuideOpen(true); setIsDesktopMenuOpen(false); }}
                        style={{ cursor: "pointer", pointerEvents: "auto" }}
                        className="w-full mt-2.5 py-2 px-3 bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-orange-500/5 hover:from-orange-500/20 text-orange-900 calm:text-[#251b14] font-bold text-xs rounded-xl border border-orange-200/80 flex items-center justify-between transition-all cursor-pointer shadow-2xs"
                      >
                        <div className="flex items-center space-x-2">
                          <Compass className="w-4 h-4 text-orange-600 shrink-0" />
                          <span>{translateText ? translateText("Interactive Site Tour & Guide") : "Interactive Site Tour & Guide"}</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-orange-600" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Mobile 3-Lines Hamburger Button */}
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(!isMobileDrawerOpen)}
                aria-label={isMobileDrawerOpen ? 'Close menu' : 'Open 3 lines menu'}
                className="lg:hidden p-1.5 sm:p-2 rounded-xl text-gray-700 dark:text-gray-200 hover:bg-orange-50 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-orange-300 cursor-pointer transition-colors shrink-0"
              >
                {isMobileDrawerOpen ? (
                  <X className="w-5 h-5 text-gray-800 dark:text-gray-100 transition-transform rotate-90" />
                ) : (
                  <Menu className="w-5 h-5 text-gray-800 dark:text-gray-100" />
                )}
              </button>

            </div>

          </div>
        </div>
      </header>

      {/* Quick Search Modal */}
      <AnimatePresence>
        {isSearchOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSearchOpen(false)}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ duration: 0.2 }}
              className="fixed top-16 sm:top-24 inset-x-4 max-w-xl mx-auto z-50 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
            >
              <div className="p-3 sm:p-4 border-b border-gray-100 flex items-center space-x-2.5">
                <Search className="w-5 h-5 text-orange-600 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ashram admissions, donation, facilities, campuses..."
                  className="flex-1 text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none font-medium bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto p-2 divide-y divide-gray-50">
                {filteredSearchPages.length > 0 ? (
                  filteredSearchPages.map((page) => (
                    <Link
                      key={page.path}
                      to={page.path}
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-orange-50/70 transition-colors group"
                    >
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-orange-600">
                          {page.title}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          {page.subtitle}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-orange-600 group-hover:translate-x-1 transition-all" />
                    </Link>
                  ))
                ) : (
                  <div className="p-6 text-center text-xs text-gray-500">
                    No results found for "{searchQuery}". Try searching for "donate", "admission", or "care".
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileDrawerOpen(false)}
              className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-2xs"
            />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.25, ease: 'easeOut' }}
              className="lg:hidden fixed top-0 right-0 bottom-0 w-[82%] max-w-sm mobile-drawer-card z-50 shadow-2xl flex flex-col justify-between overflow-y-auto"
            >
              {/* Drawer Header */}
              <div>
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                  <div className="flex items-center space-x-2.5">
                    <img loading="lazy" decoding="async" src={logo} alt="Ashram Logo" width="32" height="32" className="h-8 w-8 rounded-full p-0.5 border border-orange-200 bg-white" />
                    <div className="flex flex-col text-left leading-tight">
                      <span className="font-black text-xs brand-heading-red">{t('nav', 'trustNameLine1') || 'Sant Baba Moni Sahib'}</span>
                      <span className="text-[10.5px] brand-heading-title font-extrabold">{t('nav', 'trustNameLine2') || 'Vriddh Anand Ashram'}</span>
                      <span className="text-[9px] brand-heading-sub font-bold">{t('nav', 'trustLocation') || 'Akurdi, Pune'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobileDrawerOpen(false)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>



                {/* Mobile Language Switcher & Quick Sign In/Up Inside Drawer */}
                <div className="p-4 pb-2 space-y-2">
                  <div className="p-2.5 menu-accent-box rounded-xl border">
                    <div className="flex items-center space-x-1.5 text-xs font-bold menu-box-title mb-1.5">
                      <Globe className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                      <span>Language / भाषा निवडा</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 menu-subtrack p-1 rounded-lg border shadow-2xs">
                      {[
                        { code: 'en', label: 'English' },
                        { code: 'hi', label: 'हिन्दी' },
                        { code: 'mr', label: 'मराठी' },
                      ].map((item) => (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => toggleLanguage(item.code)}
                          className={`py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer text-center ${
                            lang === item.code
                              ? 'bg-orange-600 text-white shadow-2xs'
                              : 'text-gray-800 dark:text-gray-200 calm:text-[#251b14] font-bold hover:text-black hover:bg-orange-50/70'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Upper Sign In / Sign Up Button */}
                  {isAuthenticated ? (
                    <div className="flex items-center space-x-2">
                      <Link
                        to={user?.role === 'admin' ? '/admin' : '/dashboard'}
                        onClick={() => setIsMobileDrawerOpen(false)}
                        className="flex-1 text-center py-2 bg-orange-50 border border-orange-200 text-orange-800 font-bold text-xs rounded-xl shadow-2xs"
                      >
                        {user?.role === 'admin' ? (translateText ? translateText('Admin Portal') : 'Admin Portal') : (translateText ? translateText('My Dashboard') : 'My Dashboard')}
                      </Link>
                      <button
                        type="button"
                        onClick={() => { logout(); setIsMobileDrawerOpen(false); navigate('/'); }}
                        className="px-3 py-2 bg-red-50 text-red-700 font-bold text-xs rounded-xl border border-red-200 cursor-pointer"
                      >
                        {translateText ? translateText('Sign Out') : 'Sign Out'}
                      </button>
                    </div>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className="w-full flex items-center justify-center space-x-1.5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{translateText ? translateText('Sign In / Member Portal') : 'Sign In / Member Portal'}</span>
                    </Link>
                  )}
                </div>

                                {/* Mobile Navigation List */}
                <nav className="px-4 py-2 space-y-1">
                  {allMobileLinks.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onMouseEnter={() => prefetchRoute(item.path)}
                        onTouchStart={() => prefetchRoute(item.path)}
                        onClick={() => setIsMobileDrawerOpen(false)}
                        className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-orange-600 text-white shadow-2xs'
                            : 'drawer-nav-item hover:bg-orange-500/10 hover:text-orange-600'
                        }`}
                      >
                        <span>{item.label}</span>
                        <ArrowRight className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-gray-600 dark:text-gray-300 calm:text-[#423427]'}`} />
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* Drawer Footer Actions */}
              <div className="p-4 border-t menu-drawer-footer space-y-3">
                {/* Interactive Site Tour Button */}
                <button
                  type="button"
                  onClick={() => { setIsGuideOpen(true); setIsMobileDrawerOpen(false); }}
                  style={{ cursor: "pointer", pointerEvents: "auto" }}
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-orange-500/10 to-amber-500/10 hover:from-orange-500/20 text-orange-900 font-bold text-xs rounded-xl border border-orange-200/80 flex items-center justify-between transition-all cursor-pointer shadow-2xs"
                >
                  <div className="flex items-center space-x-2">
                    <Compass className="w-4 h-4 text-orange-600 shrink-0" />
                    <span>{translateText ? translateText("Interactive Site Tour & Guide") : "Interactive Site Tour & Guide"}</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-orange-600" />
                </button>

                <div className="space-y-2">
                  <Link
                    to="/donate"
                    onClick={() => setIsMobileDrawerOpen(false)}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-all cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 fill-current text-rose-200" />
                    <span>{t('nav', 'donate') || 'Donate'}</span>
                  </Link>
                </div>
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>

      <SiteTourGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </>
  );
};

export default Navbar;
