import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Navigation, ArrowRight, Compass } from 'lucide-react';
import FadeInWhenVisible from '../common/FadeInWhenVisible';
import { useLanguage } from '../../context/LanguageContext';

export const RealCampusesSection = () => {
  const { t, getLocations } = useLanguage();
  const locations = getLocations();

  return (
    <section className="py-8 sm:py-20 bg-white border-t border-orange-100/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-orange-100 text-orange-900 text-xs font-bold uppercase tracking-wide">
            <Compass className="w-3.5 h-3.5 text-orange-600" />
            <span>{t('campuses', 'badge') || 'Our Real Campuses'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {t('campuses', 'title') || 'Two Real Sanctuaries Caring for Senior Citizens'}
          </h2>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            {t('campuses', 'subtitle') || 'We operate across two physical campuses in Maharashtra—one dedicated to peaceful rural hill living, and our main urban ashram providing daily healthcare and shelter.'}
          </p>
        </div>

        {/* Two Campus Cards (Dynamically Localized) */}
        <div className="grid grid-cols-2 gap-2 xs:gap-3 sm:gap-8">
          {locations.map((loc, idx) => (
            <FadeInWhenVisible key={loc.id} delay={idx * 0.15}>
              <div className="bg-[#faf8f5] rounded-xl sm:rounded-3xl p-2 xs:p-3 sm:p-7 border border-orange-100/80 shadow-xs sm:shadow-sm hover:shadow-md transition-all flex flex-col justify-between h-full space-y-2 sm:space-y-6">
                
                <div className="space-y-4">
                  <div className="relative h-24 xs:h-32 sm:h-60 rounded-lg sm:rounded-2xl overflow-hidden border border-gray-100 shadow-inner group">
                    <img
                      src={loc.image}
                      alt={loc.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950/85 via-gray-950/20 to-transparent" />
                    
                    <span className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 px-1.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-white/95 backdrop-blur text-orange-950 text-[7.5px] xs:text-[9px] sm:text-xs font-extrabold shadow-xs flex items-center space-x-0.5 sm:space-x-1.5">
                      <span>{loc.id === 'anandham-hill-view' ? '🏔️' : '🏛️'}</span>
                      <span>{loc.badge}</span>
                    </span>

                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <span className="text-[8px] xs:text-[9px] sm:text-xs text-orange-300 font-semibold font-mono hidden xs:block">Plus Code: {loc.plusCode}</span>
                      <h3 className="text-[11px] xs:text-xs sm:text-xl font-bold font-serif-display leading-tight drop-shadow-sm truncate">
                        {loc.name}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-gray-600 leading-relaxed flex items-start space-x-2 pt-1">
                    <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                    <span className="font-medium">{loc.address}</span>
                  </p>

                  <div className="space-y-1.5 pt-1">
                    {loc.highlights.slice(0, 3).map((hl, hIdx) => (
                      <div key={hIdx} className="text-xs text-gray-700 flex items-center space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                        <span>{hl}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 sm:pt-4 border-t border-orange-100 flex gap-1 sm:gap-3">
                  <a
                    href={loc.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Get GPS directions to ${loc.name || 'Ashram'}`}
                    className="flex-1 py-1 xs:py-1.5 sm:py-2.5 bg-orange-700 hover:bg-orange-800 text-white rounded-md sm:rounded-xl text-[7.5px] xs:text-[9px] sm:text-xs font-bold transition-all flex items-center justify-center space-x-0.5 sm:space-x-1.5 shadow-xs cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{t('campuses', 'getDirections') || 'Get Directions'}</span>
                  </a>
                  <Link
                    to="/locations"
                    className="py-1 px-1.5 xs:py-1.5 xs:px-2.5 sm:py-2.5 sm:px-4 bg-white hover:bg-orange-50 text-gray-700 hover:text-orange-700 rounded-md sm:rounded-xl text-[7.5px] xs:text-[9px] sm:text-xs font-bold border border-gray-200 transition-colors flex items-center justify-center space-x-0.5 sm:space-x-1 cursor-pointer"
                  >
                    <span>{t('campuses', 'viewDetails') || 'View Campus'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

              </div>
            </FadeInWhenVisible>
          ))}
        </div>

        {/* View Interactive Map Action */}
        <div className="text-center pt-2">
          <Link
            to="/locations"
            className="inline-flex items-center space-x-1.5 sm:space-x-2 px-3 py-1.5 sm:px-6 sm:py-3.5 rounded-xl sm:rounded-2xl bg-orange-500 hover:bg-orange-600 text-white text-[10px] sm:text-sm font-bold shadow-xs hover:shadow-md transition-all cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>{t('campuses', 'viewInteractiveMap') || 'Open Full Interactive Campus Map'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

      </div>
    </section>
  );
};

export default RealCampusesSection;
