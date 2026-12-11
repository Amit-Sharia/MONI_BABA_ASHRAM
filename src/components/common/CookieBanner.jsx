import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

/* ── Animation variants ───────────────────────────────────── */
const bannerVariants = {
  hidden: { opacity: 0, y: 60, scale: 0.9 },
  visible: {
    opacity: 1, y: 0, scale: 1,
    transition: { type: 'spring', stiffness: 300, damping: 24, delay: 0.1 },
  },
  exit: {
    opacity: 0, y: 60, scale: 0.9,
    transition: { duration: 0.3, ease: 'easeIn' },
  },
};

export const CookieBanner = () => {
  const { translateText } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cookie_consent');
    if (!consent) {
      setVisible(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('cookie_consent', 'accepted');
    setVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem('cookie_consent', 'declined');
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          id="cookie-consent-banner" role="region" aria-label="Cookie and Privacy Consent" className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50"
          variants={bannerVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          <div className="bg-gray-900/95 backdrop-blur-md text-white rounded-3xl p-6 shadow-2xl border border-gray-800 space-y-4">
            <div className="flex items-start justify-between space-x-3">
              <div className="flex items-center space-x-3">
                <motion.div
                  className="w-10 h-10 rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0"
                  animate={{ rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3, ease: 'easeInOut' }}
                >
                  <Cookie className="w-5 h-5" />
                </motion.div>
                <div>
                  <h4 className="font-bold text-sm text-white">{translateText ? translateText("We Value Your Privacy") : "We Value Your Privacy"}</h4>
                  <p className="text-xs text-stone-200 font-medium">{translateText ? translateText("Cookie & Data Consent") : "Cookie & Data Consent"}</p>
                </div>
              </div>
              <motion.button
                onClick={handleDecline}
                className="text-gray-500 hover:text-white transition-colors p-1 cursor-pointer"
                title="Close"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed">
              We use essential cookies to provide secure authentication, process donations, and enhance your navigation experience. Read our{' '}
              <Link to="/privacy" className="text-orange-400 underline hover:text-orange-300">
                Privacy Policy
              </Link>.
            </p>

            <div className="flex gap-2 pt-1">
              <motion.button
                onClick={handleAccept}
                className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{translateText ? translateText("Accept All") : "Accept All"}</span>
              </motion.button>
              <motion.button
                onClick={handleDecline}
                className="py-2.5 px-4 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                Essential Only
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
