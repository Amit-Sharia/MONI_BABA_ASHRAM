import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Building2, ShieldCheck, Sparkles, ArrowRight, Home, MapPin, Users, Layers, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

export const FundraisingSpotlight = () => {
  const { t } = useLanguage();
  const [activePhoto, setActivePhoto] = useState('site'); // 'site' | 'blueprints'

  return (
    <section className="py-8 sm:py-16 bg-gradient-to-b from-white via-orange-50/20 to-white" id="lonavala-project">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="relative rounded-xl sm:rounded-3xl overflow-hidden bg-gradient-to-br from-stone-900 via-gray-900 to-amber-950 text-white p-2.5 xs:p-4 sm:p-12 md:p-14 shadow-xl sm:shadow-2xl border border-amber-900/40">
          
          {/* Raising Background Image with Ambient Warm Glow */}
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-25 mix-blend-luminosity">
            <motion.img
              src="/ashram-media/lonavala-construction.webp"
              alt="Lonavala third old age home project construction"
              className="w-full h-full object-cover"
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-stone-950 via-stone-950/90 to-transparent" />
          </div>

          <div className="relative z-10 grid grid-cols-12 gap-2 xs:gap-4 sm:gap-8 lg:gap-10 items-center">
            
            {/* Left Column: Expansion Project Narrative */}
            <div className="col-span-6 lg:col-span-7 space-y-1.5 xs:space-y-2.5 sm:space-y-6 text-left">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-orange-500/20 border border-orange-400/40 text-orange-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                <span>{t('lonavala', 'badge') || 'Ashram Expansion Initiative'}</span>
              </div>

              <h2 className="text-xl sm:text-3xl lg:text-5xl font-extrabold leading-tight font-serif-display">
                {t('lonavala', 'title') || 'Extending Care to More Elders'}
              </h2>

              <p className="text-gray-200 text-xs sm:text-base leading-relaxed max-w-xl">
                {t('lonavala', 'subtitle') || 'The number of needy, neglected, and vulnerable senior citizens is continuously increasing. To answer this call of humanity, the Trust has started construction of a Third Old Age Home at Lonavala to extend loving care and support to more senior souls.'}
              </p>

              {/* Expansion Milestones */}
              <div className="grid grid-cols-3 gap-1 sm:gap-3 text-gray-300 pt-1 sm:pt-2">
                <div className="p-1 xs:p-1.5 sm:p-3.5 rounded-md sm:rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 space-y-0.5 sm:space-y-1">
                  <Building2 className="w-2.5 h-2.5 sm:w-5 sm:h-5 text-amber-400" />
                  <span className="font-bold text-white block text-xs sm:text-sm font-bold text-white block truncate">{t('lonavala', 'milestone1Title') || 'Lonavala Campus'}</span>
                  <span className="text-[6.5px] xs:text-[8px] sm:text-[11px] text-gray-400 line-clamp-1 hidden xs:block">{t('lonavala', 'milestone1Sub') || 'Tranquil hill climate ideal for senior health'}</span>
                </div>
                <div className="p-1 xs:p-1.5 sm:p-3.5 rounded-md sm:rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 space-y-0.5 sm:space-y-1">
                  <Users className="w-2.5 h-2.5 sm:w-5 sm:h-5 text-orange-400" />
                  <span className="font-bold text-white block text-xs sm:text-sm font-bold text-white block truncate">{t('lonavala', 'milestone2Title') || 'Expanded Capacity'}</span>
                  <span className="text-[6.5px] xs:text-[8px] sm:text-[11px] text-gray-400 line-clamp-1 hidden xs:block">{t('lonavala', 'milestone2Sub') || 'Extending shelter to more destitute elders'}</span>
                </div>
                <div className="p-1 xs:p-1.5 sm:p-3.5 rounded-md sm:rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 space-y-0.5 sm:space-y-1">
                  <Home className="w-2.5 h-2.5 sm:w-5 sm:h-5 text-emerald-400" />
                  <span className="font-bold text-white block text-xs sm:text-sm font-bold text-white block truncate">{t('lonavala', 'milestone3Title') || 'Holistic Sanctuary'}</span>
                  <span className="text-[6.5px] xs:text-[8px] sm:text-[11px] text-gray-400 line-clamp-1 hidden xs:block">{t('lonavala', 'milestone3Sub') || 'Safe, peaceful, and barrier-free living'}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1 xs:gap-1.5 sm:gap-4 pt-1 sm:pt-2">
                <Link
                  to="/donate?category=lonavala_project"
                  className="px-2 py-1 xs:px-2.5 xs:py-1.5 sm:px-8 sm:py-4 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 hover:from-orange-600 hover:to-amber-600 text-gray-900 font-extrabold text-[8px] xs:text-[9.5px] sm:text-base rounded-md sm:rounded-2xl shadow-sm transition-all flex items-center space-x-1 cursor-pointer"
                >
                  <Heart className="w-5 h-5 fill-current text-red-600" />
                  <span>{t('lonavala', 'supportBtn') || 'Support the Lonavala Project'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/locations"
                  className="px-1.5 py-1 xs:px-2 xs:py-1.5 sm:px-6 sm:py-4 bg-white/10 hover:bg-white/20 text-white font-bold text-[7.5px] xs:text-[9px] sm:text-sm rounded-md sm:rounded-2xl border border-white/20 backdrop-blur-sm transition-all flex items-center space-x-1"
                >
                  <MapPin className="w-4 h-4 text-orange-400" />
                  <span>{t('lonavala', 'locationsBtn') || 'View All 3 Ashram Locations'}</span>
                </Link>
              </div>

            </div>

            {/* Right Column: Visual Real Life Construction Card with Toggle */}
            <div className="col-span-6 lg:col-span-5 space-y-1.5 xs:space-y-2 sm:space-y-4">
              <motion.div
                className="relative rounded-3xl overflow-hidden border-2 border-amber-400/40 shadow-2xl group transition-all duration-300 hover:-translate-y-1 hover:shadow-orange-500/20 spotlight-card min-h-[260px]"
                whileHover={{ scale: 1.01 }}
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activePhoto}
                    src={activePhoto === 'site' ? '/ashram-media/lonavala-construction.webp' : '/ashram-media/lonavala-blueprints.webp'}
                    alt="Lonavala Old Age Home construction work on-site"
                    className="w-full h-72 sm:h-80 min-h-[260px] object-cover transition-transform duration-700 group-hover:scale-105 spotlight-card-image"
                    initial={{ opacity: 0.8 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0.8 }}
                  />
                </AnimatePresence>
                
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/40 to-transparent pointer-events-none" />
                
                {/* Photo Switcher Pill */}
                <div className="absolute top-3 right-3 z-20 flex bg-stone-900/85 backdrop-blur-md p-1 rounded-xl border border-white/20 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setActivePhoto('site')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${activePhoto === 'site' ? 'bg-orange-500 text-white shadow-xs' : 'text-gray-300 hover:text-white'}`}
                  >
                    Site Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePhoto('blueprints')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${activePhoto === 'blueprints' ? 'bg-orange-500 text-white shadow-xs' : 'text-gray-300 hover:text-white'}`}
                  >
                    Blueprints & Work
                  </button>
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-left space-y-1 z-20">
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-500/90 text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1">
                    <Building2 className="w-3 h-3" />
                    <span>{t('lonavala', 'cardBadge') || 'Project In Progress'}</span>
                  </span>
                  <h3 className="text-white font-bold text-base">{t('lonavala', 'cardTitle') || 'Lonavala Old Age Home Campus'}</h3>
                  <p className="text-gray-300 text-xs">{t('lonavala', 'cardDesc') || 'Your contribution directly supports cement, bricks, and rooms for abandoned elders.'}</p>
                </div>
              </motion.div>

              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-between text-xs text-gray-300">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-green-400 shrink-0" />
                  <span>{t('lonavala', 'verifiedBank') || 'Verified Organization Bank Accounts'}</span>
                </div>
                <Link to="/donate" className="text-amber-400 hover:text-amber-300 font-bold underline">
                  {t('lonavala', 'viewBankDetails') || 'View Bank Details →'}
                </Link>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};

export default FundraisingSpotlight;
