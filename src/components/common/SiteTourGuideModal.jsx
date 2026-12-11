import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { 
  X, 
  Heart, 
  UserPlus, 
  Users, 
  Calendar, 
  Image, 
  MapPin, 
  ArrowRight, 
  Compass, 
  ShieldCheck 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

export function SiteTourGuideModal({ isOpen, onClose }) {
  const { translateText } = useLanguage();

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const guideCards = [
    {
      title: 'Make a Donation (80G Tax Exemption)',
      desc: 'Donate via UPI QR, Cards, or Netbanking. Receive instant verified receipt with Trust Reg. E-4442 & 80G URN.',
      icon: Heart,
      iconBg: 'bg-rose-100 text-rose-600',
      borderHover: 'hover:border-rose-300 hover:bg-rose-50/40',
      path: '/donate',
      badge: '50% Tax Relief',
      badgeColor: 'bg-emerald-100 text-emerald-800'
    },
    {
      title: 'Admit an Elderly Resident',
      desc: 'Review admission guidelines, 24/7 medical & food care amenities, and submit the online application form.',
      icon: UserPlus,
      iconBg: 'bg-amber-100 text-amber-600',
      borderHover: 'hover:border-amber-300 hover:bg-amber-50/40',
      path: '/admission',
      badge: 'Sanctuary',
      badgeColor: 'bg-amber-100 text-amber-800'
    },
    {
      title: 'Meet Our Beloved Elders',
      desc: 'Read real stories, witness daily life, celebrations, and see how our senior citizens live in peace & dignity.',
      icon: Users,
      iconBg: 'bg-purple-100 text-purple-600',
      borderHover: 'hover:border-purple-300 hover:bg-purple-50/40',
      path: '/elders',
      badge: 'Real Stories',
      badgeColor: 'bg-purple-100 text-purple-800'
    },
    {
      title: 'Volunteer, Visit & Seva',
      desc: 'Spend quality time with our seniors, sponsor a festival meal, or sign up as a regular volunteer.',
      icon: Calendar,
      iconBg: 'bg-blue-100 text-blue-600',
      borderHover: 'hover:border-blue-300 hover:bg-blue-50/40',
      path: '/volunteer',
      badge: 'Join Seva',
      badgeColor: 'bg-blue-100 text-blue-800'
    },
    {
      title: 'Ashram Photo & Video Gallery',
      desc: 'Explore authentic photo albums, facility tours, health camps, and construction updates of the 3rd Ashram at Lonavala.',
      icon: Image,
      iconBg: 'bg-emerald-100 text-emerald-600',
      borderHover: 'hover:border-emerald-300 hover:bg-emerald-50/40',
      path: '/gallery',
      badge: 'Media Gallery',
      badgeColor: 'bg-gray-100 text-gray-700'
    },
    {
      title: 'Locations & Contact Details',
      desc: 'Directions to Akurdi, Chinchwad & Lonavala ashrams with interactive maps, helplines, and email contacts.',
      icon: MapPin,
      iconBg: 'bg-orange-100 text-orange-600',
      borderHover: 'hover:border-orange-300 hover:bg-orange-50/40',
      path: '/locations',
      badge: 'Free Visit',
      badgeColor: 'bg-orange-100 text-orange-800'
    }
  ];

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div 
          id="site-tour-guide-overlay"
          onClick={onClose}
          style={{ zIndex: 99999999, cursor: "pointer", pointerEvents: "auto" }}
          className="fixed inset-0 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs pointer-events-auto cursor-pointer"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            style={{ cursor: "default", pointerEvents: "auto" }}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-gray-100 relative max-h-[90vh] overflow-y-auto pointer-events-auto cursor-default"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 font-serif-display leading-tight">
                    {translateText ? translateText('Welcome to Vriddhanand Ashram') : 'Welcome to Vriddhanand Ashram'}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {translateText ? translateText("Select what you'd like to do — quick navigation guide for all visitors:") : "Select what you'd like to do — quick navigation guide for all visitors:"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                style={{ cursor: "pointer", pointerEvents: "auto" }}
                className="p-2.5 text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors cursor-pointer shrink-0"
                aria-label="Close Guide"
              >
                <X className="w-5 h-5 text-gray-700 pointer-events-none" />
              </button>
            </div>

            {/* Quick Navigation Cards Grid using standard Link tags */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4">
              {guideCards.map((card, idx) => {
                const IconComponent = card.icon;
                return (
                  <Link
                    key={idx}
                    to={card.path}
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                    }}
                    style={{ cursor: "pointer", pointerEvents: "auto" }}
                    className={`text-left p-3.5 rounded-2xl border border-gray-200/80 bg-white hover:border-orange-300 hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer pointer-events-auto block ${card.borderHover}`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className={`w-8 h-8 rounded-xl ${card.iconBg} flex items-center justify-center`}>
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${card.badgeColor}`}>
                          {card.badge}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-gray-900 group-hover:text-orange-600 transition-colors">
                        {translateText ? translateText(card.title) : card.title}
                      </h4>
                      <p className="text-[11px] text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                        {translateText ? translateText(card.desc) : card.desc}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] font-semibold text-orange-600 group-hover:text-orange-700">
                      <span>{translateText ? translateText('Explore this page') : 'Explore this page'}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Footer Trust Details */}
            <div className="bg-gray-50 rounded-2xl p-3.5 border border-gray-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between text-[11px] text-gray-500 gap-2">
              <div className="flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Govt. Regd. Public Charitable Trust (Regn. E-4442 Pune)</span>
              </div>
              <div className="text-gray-600">
                Helpline: <strong className="text-gray-900 font-mono">+91 7745070544</strong>
              </div>
            </div>

            {/* Explicit Close Button at Bottom */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              style={{ cursor: "pointer", pointerEvents: "auto" }}
              className="w-full mt-3 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition-colors cursor-pointer text-center"
            >
              {translateText ? translateText('Close Guide') : 'Close Guide'}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export default SiteTourGuideModal;
