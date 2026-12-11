import React from "react";
import { Link } from "react-router-dom";
import { Heart, ArrowRight, Users, CheckCircle2 } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { AshramImageShowcase } from "../common/AshramImageShowcase";

export const Hero = () => {
  const { t } = useLanguage();

  return (
    <section 
      className="relative pt-24 sm:pt-28 md:pt-32 pb-6 sm:pb-14 md:pb-20 overflow-hidden hero-surface-bg"
      aria-label="Hero Introduction"
    >
      {/* Subtle warm ambient background glows */}
      <div className="absolute top-10 left-10 w-48 sm:w-96 h-48 sm:h-96 bg-orange-200/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-48 sm:w-96 h-48 sm:h-96 bg-amber-200/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 relative z-10">
        {/* Same side-by-side presentation across all devices (phone, tab, laptop) without cluttering */}
        <div className="grid grid-cols-12 gap-2 xs:gap-3 sm:gap-6 lg:gap-10 items-center">

          {/* Left Column (col-span-6 on all devices) */}
          <div className="col-span-6 space-y-1.5 xs:space-y-2 sm:space-y-4 md:space-y-6 text-left order-1">
            
            {/* Top Tagline Pill (Image 2 & 3 style) */}
            <div>
              <div className="inline-flex items-center space-x-1 px-2 py-0.5 xs:px-2.5 xs:py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-orange-100 dark:bg-orange-950/40 text-orange-950 dark:text-orange-200 border border-orange-200/70 dark:border-orange-800/60 text-[8px] xs:text-[9.5px] sm:text-xs font-bold border border-orange-200/70 shadow-2xs">
                <Heart className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-orange-500 text-orange-500 shrink-0" />
                <span className="truncate">{t("hero", "servingSincePill") || "Serving Elderly Since 2005"}</span>
              </div>
            </div>

            {/* Main Heading (Proportional fluid serif typography) */}
            <h1 className="text-[13.5px] xs:text-[15.5px] sm:text-2xl md:text-3xl lg:text-4xl xl:text-[40px] font-extrabold text-gray-900 leading-[1.18] sm:leading-[1.2] tracking-tight font-serif-display">
              {t("hero", "title") || "Providing Care, Support & a Dignified Living Environment for Elderly People"}
            </h1>

            {/* Mission Subtitle */}
            <p className="text-[8.5px] xs:text-[10px] sm:text-sm md:text-base text-gray-700 leading-snug sm:leading-relaxed font-normal line-clamp-3 sm:line-clamp-none max-w-xl">
              {t("hero", "subtitle") || "At Sant Baba Moni Sahib Vriddh Anand Ashram, we offer love, care, medical support and a peaceful home for senior citizens."}
            </p>

            {/* Call to Action Buttons (Side-by-side pills) */}
            <div className="flex flex-row flex-wrap items-center gap-1 xs:gap-1.5 sm:gap-3 pt-0.5 sm:pt-2">
              {/* Primary Admit Button */}
              <Link
                to="/admission"
                className="px-2.5 py-1 xs:px-3 xs:py-1.5 sm:px-6 sm:py-3.5 bg-orange-700 hover:bg-orange-800 text-white font-bold rounded-full shadow-xs hover:shadow-md transition-all flex items-center justify-center space-x-1 text-[9px] xs:text-[10.5px] sm:text-sm cursor-pointer whitespace-nowrap active:scale-95"
              >
                <Users className="w-2.5 h-2.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{t("hero", "admitCta") || "Admit an Elder"}</span>
                <ArrowRight className="w-2 h-2 sm:w-3.5 sm:h-3.5 shrink-0" />
              </Link>

              {/* Secondary Donate Button */}
              <Link
                to="/donate"
                className="hero-secondary-btn px-2.5 py-1 xs:px-3 xs:py-1.5 sm:px-6 sm:py-3.5 bg-white hover:bg-orange-50/70 text-orange-950 border border-orange-300 hover:border-orange-500 font-bold rounded-full shadow-xs transition-all flex items-center justify-center space-x-1 text-[9px] xs:text-[10.5px] sm:text-sm cursor-pointer whitespace-nowrap active:scale-95"
              >
                <Heart className="w-2.5 h-2.5 sm:w-4 sm:h-4 fill-rose-500 text-rose-500 shrink-0" />
                <span>{t("hero", "donateCta") || "Support With Donation"}</span>
              </Link>
            </div>

            {/* 3 Feature Pills (Clean inline badges) */}
            <div className="flex flex-wrap items-center gap-1 sm:gap-2 pt-1 sm:pt-2 border-t border-gray-100/80 dark:border-slate-800 text-[7.5px] xs:text-[9px] sm:text-xs font-semibold text-gray-800 dark:text-gray-200">
              <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 xs:px-2.5 xs:py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60 shadow-2xs">
                <CheckCircle2 className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{t("hero", "featSafeCampus") || "Safe Campus"}</span>
              </span>
              <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 xs:px-2.5 xs:py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60 shadow-2xs">
                <CheckCircle2 className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{t("hero", "featCare") || "Compassionate Care"}</span>
              </span>
              <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 xs:px-2.5 xs:py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60 shadow-2xs">
                <CheckCircle2 className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{t("hero", "featSpiritual") || "Spiritual Atmosphere"}</span>
              </span>
            </div>

          </div>

          {/* Right Column: Image Showcase Box (col-span-6 on all devices) */}
          <div className="col-span-6 relative order-2 w-full">
            <AshramImageShowcase />
          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
