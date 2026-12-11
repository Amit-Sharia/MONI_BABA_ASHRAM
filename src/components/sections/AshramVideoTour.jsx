import React from 'react';
import { Sparkles, MapPin } from 'lucide-react';
import FadeInWhenVisible from '../common/FadeInWhenVisible';
import { useLanguage } from '../../context/LanguageContext';

export const AshramVideoTour = () => {
  const { t } = useLanguage();

  return (
    <section className="py-16 sm:py-20 bg-[#faf8f5] border-t border-orange-100/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold tracking-wide uppercase">
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            <span>{t('videoTour', 'badge') || 'Authentic Campus Tour'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {t('videoTour', 'title') || 'See Our Ashram — Life at Anandham Hill View Stay'}
          </h2>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            {t('videoTour', 'desc') || 'Experience the peaceful atmosphere, fresh mountain breezes, and clean surroundings where our elders reside with dignity, comfort, and loving care.'}
          </p>
        </div>

        {/* Video Player Card */}
        <FadeInWhenVisible>
          <div className="max-w-4xl mx-auto bg-white rounded-2xl sm:rounded-3xl p-2 sm:p-5 border border-orange-200/70 shadow-lg sm:shadow-xl space-y-2.5 sm:space-y-4">
            <div className="relative w-full aspect-video max-h-[180px] xs:max-h-[220px] sm:max-h-[340px] md:max-h-[440px] rounded-xl sm:rounded-2xl overflow-hidden bg-black shadow-inner">
              <video
                poster="/ashram-media/video-tour-poster.webp"
                src="/ashram-media/ashram-tour.mp4"
                preload="none"
                controls
                playsInline
                className="w-full h-full object-cover"
              >
                <track kind="captions" src="/ashram-media/captions.vtt" srcLang="en" label="English" default />
                Your browser does not support HTML5 video playback.
              </video>
            </div>

            {/* Video Context Footnote */}
            <div className="px-2 sm:px-3 pt-1 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-600">
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-orange-600 shrink-0" />
                <span className="font-medium text-gray-900">
                  {t('videoTour', 'locationLabel') || 'Anandham - Hill View Stay, Kalat Gaon, Maval, Kalhat 412106'}
                </span>
              </div>
              <div className="flex items-center space-x-4 text-gray-500 font-medium">
                <span>{t('videoTour', 'feature1') || 'Scenic Valley & Red Cottages'}</span>
                <span>•</span>
                <span>{t('videoTour', 'feature2') || 'Rooftop Terrace & Sunset View'}</span>
              </div>
            </div>
          </div>
        </FadeInWhenVisible>

      </div>
    </section>
  );
};

export default AshramVideoTour;
