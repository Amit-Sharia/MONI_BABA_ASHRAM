import OfflineSyncBanner from './components/common/OfflineSyncBanner';
import WhatsAppButton from './components/common/WhatsAppButton';
import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ScrollToTop } from './components/common/ScrollToTop';
import { Navbar } from './components/common/Navbar';
import { UploadProgressBar } from './components/common/UploadProgressBar';
import { Footer } from './components/common/Footer';
import { Toast } from './components/common/Toast';
import { CookieBanner } from './components/common/CookieBanner';
import { DonateFab } from './components/common/DonateFab';
import { StickyDonateBar } from './components/common/StickyDonateBar';
import { ScrollToTopButton } from './components/common/ScrollToTopButton';

// Lazy-loaded routes for code splitting & speed optimization
const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => import('./pages/ServicesPage').then(m => ({ default: m.ServicesPage })));
const GalleryPage = lazy(() => import('./pages/GalleryPage').then(m => ({ default: m.GalleryPage })));
const SubmitMediaPage = lazy(() => import('./pages/SubmitMediaPage').then(m => ({ default: m.SubmitMediaPage })));
const LocationsPage = lazy(() => import('./pages/LocationsPage').then(m => ({ default: m.LocationsPage })));
const FoundersPage = lazy(() => import('./pages/FoundersPage').then(m => ({ default: m.FoundersPage })));
const DonatePage = lazy(() => import('./pages/DonatePage').then(m => ({ default: m.DonatePage })));
const VolunteerPage = lazy(() => import('./pages/VolunteerPage').then(m => ({ default: m.VolunteerPage })));
const ElderAdmissionPage = lazy(() => import('./pages/ElderAdmissionPage').then(m => ({ default: m.ElderAdmissionPage })));
const EldersPage = lazy(() => import('./pages/EldersPage').then(m => ({ default: m.EldersPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then(m => ({ default: m.ContactPage })));
const CreatorsPage = lazy(() => import('./pages/CreatorsPage').then(m => ({ default: m.CreatorsPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })));
const UserDashboardPage = lazy(() => import('./pages/UserDashboardPage').then(m => ({ default: m.UserDashboardPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const EventsPage = lazy(() => import('./pages/EventsPage').then(m => ({ default: m.EventsPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then(m => ({ default: m.TermsPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const TestRazorpayPage = lazy(() => import('./pages/TestRazorpayPage').then(m => ({ default: m.TestRazorpayPage })));
const RefundPolicyPage = lazy(() => import('./pages/RefundPolicyPage').then(m => ({ default: m.RefundPolicyPage })));
const CompliancePage = lazy(() => import('./pages/CompliancePage').then(m => ({ default: m.CompliancePage })));
const ShippingPolicyPage = lazy(() => import('./pages/ShippingPolicyPage').then(m => ({ default: m.ShippingPolicyPage })));

function PageSpinner() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin"></div>
      <p className="text-xs font-semibold text-gray-500 animate-pulse">Loading Ashram Content...</p>
    </div>
  );
}

// Per-page error boundary wrapper with automatic stale-chunk recovery
function PageBoundary({ children }) {
  return (
    <ErrorBoundary
      fallback={({ error, reset }) => {
        const isChunkError =
          error?.message?.includes('dynamically imported module') ||
          error?.message?.includes('Loading chunk') ||
          error?.message?.includes('Failed to fetch');

        return (
          <div className="flex flex-col items-center justify-center min-h-[50vh] py-20 px-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mb-5">
              <svg className="w-7 h-7 text-orange-500" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              {isChunkError ? "Updated Version Available" : "Something went wrong"}
            </h3>
            <p className="text-sm text-gray-500 max-w-sm mb-4">
              {isChunkError
                ? "A fresh version was just deployed. Click below to load the latest update."
                : "This page encountered an unexpected error. Please try again."}
            </p>
            <button
              onClick={() => {
                if (isChunkError) {
                  window.location.reload();
                } else {
                  reset();
                }
              }}
              className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              {isChunkError ? "Reload Page" : "Try Again"}
            </button>
          </div>
        );
      }}
    >
      {children}
    </ErrorBoundary>
  );
}

// ── Dynamic Per-Page Random Token & Session Cookie Synchronizer ─────────────
function UrlSessionSecuritySync() {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    try {
      const url = new URL(window.location.href);

      // Only add dynamic URL token if user is logged in
      if (!isAuthenticated || !user) {
        // Non-logged-in user: default clean normal page without dynamic token in URL
        if (url.searchParams.has('_tk')) {
          url.searchParams.delete('_tk');
          const cleanQuery = url.searchParams.toString() ? `?${url.searchParams.toString()}` : '';
          window.history.replaceState(null, '', url.pathname + cleanQuery + url.hash);
        }
        sessionStorage.removeItem('_ashram_session_token');
        document.cookie = '_ashram_session_token=; path=/; max-age=0; SameSite=Lax';
        return;
      }

      // Logged-in user: dynamic token per load working & synced with session & server
      const randBytes = new Uint8Array(8);
      window.crypto.getRandomValues(randBytes);
      const dynamicToken = Array.from(randBytes, b => b.toString(16).padStart(2, '0')).join('');

      sessionStorage.setItem('_ashram_session_token', dynamicToken);
      document.cookie = `_ashram_session_token=${dynamicToken}; path=/; SameSite=Lax; max-age=86400`;

      url.searchParams.set('_tk', dynamicToken);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch {
      // Graceful fallback if storage or crypto is restricted
    }
  }, [location.pathname, isAuthenticated, user]);

  return null;
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  // Listen for auto-logout / session expiry notifications
  useEffect(() => {
    const handleSessionExpired = (e) => {
      const message = e.detail?.message || 'Your 24-hour login session has expired for security. Please sign in again.';
      showToast(message, 'info');
      if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/dashboard')) {
        navigate('/login');
      }
    };
    window.addEventListener('va_session_expired', handleSessionExpired);
    return () => window.removeEventListener('va_session_expired', handleSessionExpired);
  }, [location.pathname, navigate]);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
        <LanguageProvider>
          <ScrollToTop />
          <UrlSessionSecuritySync />
          <OfflineSyncBanner />
          <div className="min-h-screen bg-white text-gray-900 font-sans flex flex-col justify-between selection:bg-orange-500 selection:text-white">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-orange-600 focus:text-white focus:font-bold focus:rounded-xl focus:shadow-2xl focus:outline-none"
            >
              Skip to main content
            </a>
            <UploadProgressBar />
            <Navbar />

            <main id="main-content" className="flex-grow pb-16 md:pb-0">
              <Suspense fallback={<PageSpinner />}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={location.pathname}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                  >
                    <Routes location={location}>
                      <Route path="/" element={<PageBoundary><HomePage showToast={showToast} /></PageBoundary>} />
                      <Route path="/about" element={<PageBoundary><AboutPage /></PageBoundary>} />
                      <Route path="/services" element={<PageBoundary><ServicesPage /></PageBoundary>} />
                      <Route path="/care-facilities" element={<PageBoundary><ServicesPage /></PageBoundary>} />
                      <Route path="/gallery" element={<PageBoundary><GalleryPage /></PageBoundary>} />
                      <Route path="/submit-media" element={<PageBoundary><SubmitMediaPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/locations" element={<PageBoundary><LocationsPage /></PageBoundary>} />
                      <Route path="/ashrams" element={<PageBoundary><LocationsPage /></PageBoundary>} />
                      <Route path="/founders" element={<PageBoundary><FoundersPage /></PageBoundary>} />
                      <Route path="/donate" element={<PageBoundary><DonatePage showToast={showToast} /></PageBoundary>} />
                      <Route path="/test-razorpay" element={<PageBoundary><TestRazorpayPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/volunteer" element={<PageBoundary><VolunteerPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/admission" element={<PageBoundary><ElderAdmissionPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/elders" element={<PageBoundary><EldersPage /></PageBoundary>} />
                      <Route path="/register" element={<PageBoundary><ElderAdmissionPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/contact" element={<PageBoundary><ContactPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/creators" element={<PageBoundary><CreatorsPage /></PageBoundary>} />
                      <Route path="/credits" element={<PageBoundary><CreatorsPage /></PageBoundary>} />
                      <Route path="/events" element={<PageBoundary><EventsPage /></PageBoundary>} />
                      <Route path="/login" element={<PageBoundary><LoginPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/dashboard" element={<PageBoundary><UserDashboardPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/admin" element={<PageBoundary><DashboardPage showToast={showToast} /></PageBoundary>} />
                      <Route path="/admin/media-approvals" element={<PageBoundary><DashboardPage showToast={showToast} defaultTab="media-approvals" /></PageBoundary>} />
                      <Route path="/admin/donations/verification" element={<PageBoundary><DashboardPage showToast={showToast} defaultTab="donation-verification" /></PageBoundary>} />
                      <Route path="/privacy" element={<PageBoundary><PrivacyPolicyPage /></PageBoundary>} />
                      <Route path="/terms" element={<PageBoundary><TermsPage /></PageBoundary>} />
                      <Route path="/refund-policy" element={<PageBoundary><RefundPolicyPage /></PageBoundary>} />
                      <Route path="/refund" element={<PageBoundary><RefundPolicyPage /></PageBoundary>} />
                      <Route path="/cancellation-refund" element={<PageBoundary><RefundPolicyPage /></PageBoundary>} />
                      <Route path="/compliance" element={<PageBoundary><CompliancePage /></PageBoundary>} />
                      <Route path="/verification" element={<PageBoundary><CompliancePage /></PageBoundary>} />
                      <Route path="/trust-verification" element={<PageBoundary><CompliancePage /></PageBoundary>} />
                      <Route path="/shipping-policy" element={<PageBoundary><ShippingPolicyPage /></PageBoundary>} />
                      <Route path="/shipping-delivery" element={<PageBoundary><ShippingPolicyPage /></PageBoundary>} />
                      <Route path="/delivery-policy" element={<PageBoundary><ShippingPolicyPage /></PageBoundary>} />
                      <Route path="/legal" element={<PageBoundary><CompliancePage /></PageBoundary>} />
                      <Route path="/80g" element={<PageBoundary><CompliancePage /></PageBoundary>} />
                      <Route path="/reset-password" element={<PageBoundary><ResetPasswordPage showToast={showToast} /></PageBoundary>} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </motion.div>
                </AnimatePresence>
              </Suspense>
            </main>

            <Footer />
            <CookieBanner />
            <DonateFab />
            <StickyDonateBar />
            <ScrollToTopButton />
            <WhatsAppButton />

            {toast && (
              <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast(null)}
              />
            )}
          </div>
        </LanguageProvider>
      </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
