import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Sparkles, Quote, Heart, ExternalLink, BookOpen, CheckCircle2, ShieldCheck } from 'lucide-react';
import { foundersData } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';
import { useSEO } from '../hooks/useSEO';
import FadeInWhenVisible from '../components/common/FadeInWhenVisible';

export const FoundersPage = () => {
  const { t, getFounders } = useLanguage();
  const [imgError, setImgError] = useState(false);

  const pageTitle = t('founders.title', 'Dr. Ashok Khosla') || 'Dr. Ashok Khosla';
  const pageSubtitle = t('founders.subtitle', 'Pioneer of Sustainable Development, Former President of IUCN & Club of Rome, Humanitarian Visionary') || 'Pioneer of Sustainable Development, Former President of IUCN & Club of Rome, Humanitarian Visionary';

  useSEO({
    title: `${pageTitle} | Founder | Sant Baba Moni Sahib Vriddh Anand Ashram`,
    description: pageSubtitle
  });

  const founders = (getFounders && getFounders().length > 0) ? getFounders() : foundersData;
  const founder = founders[0] || foundersData[0];

  return (
    <div className="pt-24 sm:pt-28 pb-16 sm:pb-24 bg-cream min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>{t('founders.badge', 'Founder & Visionary')}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight font-serif-display tracking-tight">
            {pageTitle}
          </h1>

          <p className="text-gray-600 text-sm sm:text-base md:text-lg leading-relaxed max-w-2xl mx-auto">
            {pageSubtitle}
          </p>
        </div>

        {/* Featured Founder Showcase Card */}
        <FadeInWhenVisible>
          <div className="bg-white border border-orange-100/90 rounded-2xl sm:rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
            
            {/* Top Profile Section: Responsive Flex / Grid */}
            <div className="p-6 sm:p-8 md:p-10 border-b border-gray-100">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8 lg:gap-10">
                
                {/* Portrait Photo Container */}
                <div className="shrink-0 w-48 sm:w-56 md:w-64 lg:w-72 aspect-[3/4] relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-md border-2 border-orange-200/80 bg-gradient-to-br from-amber-50 to-orange-100">
                  {!imgError && founder.image ? (
                    <img
                      loading="lazy"
                      decoding="async"
                      src={founder.image}
                      alt={founder.name}
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover object-top hover:scale-103 transition-transform duration-500 ease-out"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                      <div className="w-20 h-20 rounded-full bg-white/90 border-2 border-orange-300 flex items-center justify-center shadow-sm">
                        <Heart className="w-10 h-10 text-orange-600 fill-orange-50" />
                      </div>
                      <span className="text-xs font-bold text-orange-800 uppercase tracking-wider block">
                        {founder.name}
                      </span>
                    </div>
                  )}
                  {/* Subtle Badge Tag on Photo */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-gray-950/75 backdrop-blur-xs text-white text-[11px] font-medium py-1 px-2.5 rounded-lg text-center truncate">
                    {founder.role}
                  </div>
                </div>

                {/* Profile Details & Quote */}
                <div className="flex-1 space-y-4 sm:space-y-5 text-center md:text-left w-full">
                  <div>
                    <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-orange-700 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/80 mb-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
                      <span>{t('founders.badge', 'Founder & Visionary')}</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 font-serif-display">
                      {founder.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-600 font-medium mt-1">
                      {founder.role}
                    </p>
                  </div>

                  {/* Quote Block */}
                  {founder.quote && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 relative text-left">
                      <Quote className="w-6 h-6 text-amber-400 absolute -top-2.5 -left-1.5 fill-amber-100" />
                      <p className="text-gray-800 italic text-xs sm:text-sm md:text-base font-medium pl-3 leading-relaxed font-serif-display">
                        "{founder.quote}"
                      </p>
                    </div>
                  )}

                  {/* Action Buttons (Top Placement for Quick Access) */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                    {founder.wikipedia && (
                      <a
                        href={founder.wikipedia}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center space-x-2 text-xs font-bold text-amber-900 bg-amber-100/90 hover:bg-amber-200 px-4 py-2.5 rounded-xl border border-amber-300 transition-colors shadow-2xs group/btn cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-amber-800" />
                        <span>{t('founders.wikiBtn', 'Read Full Biography on Wikipedia')}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-amber-700 opacity-70 group-hover/btn:translate-x-0.5 transition-transform" />
                      </a>
                    )}

                    <Link
                      to="/donate"
                      className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs hover:shadow-md cursor-pointer text-center"
                    >
                      {t('founders.donateBtn', 'Support Vision with Donation')}
                    </Link>
                  </div>

                </div>

              </div>
            </div>

            {/* Middle Section: Comprehensive Biography */}
            <div className="p-6 sm:p-8 md:p-10 space-y-6 bg-white">
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                  {t('founders.title', 'Dr. Ashok Khosla')} — Biography
                </h3>
                <p className="text-gray-700 text-sm sm:text-base leading-relaxed text-left">
                  {founder.bio}
                </p>
              </div>

              {/* Key Milestones & Global Achievements */}
              {founder.credentials && founder.credentials.length > 0 && (
                <div className="pt-6 border-t border-gray-100 space-y-4">
                  <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center space-x-2">
                    <Award className="w-4 h-4 text-orange-600" />
                    <span>{t('founders.credentialsTitle', 'Distinguished Leadership & Global Milestones')}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {founder.credentials.map((cred, cIdx) => (
                      <div
                        key={cIdx}
                        className="flex items-start space-x-2.5 p-3 rounded-xl bg-orange-50/40 border border-orange-100/70 text-xs text-gray-700 hover:bg-orange-50/70 transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span className="leading-snug font-medium">{cred}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Card Bottom Bar */}
            <div className="p-4 sm:p-6 bg-gray-50/80 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 font-medium">
              <span>Sant Baba Moni Sahib Vriddh Anand Ashram Trust (Regd. No. E-4442)</span>
              <span>Serving the elderly with unconditional compassion since 2005</span>
            </div>

          </div>
        </FadeInWhenVisible>

      </div>
    </div>
  );
};

export default FoundersPage;
