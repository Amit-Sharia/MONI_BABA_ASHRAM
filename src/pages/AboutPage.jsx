import React from "react";
import { Link } from "react-router-dom";
import { Target, Heart, Award, ArrowRight, Building2, Users, ShieldCheck, MapPin, Sparkles } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useSEO } from "../hooks/useSEO";
import FadeInWhenVisible from "../components/common/FadeInWhenVisible";

export const AboutPage = () => {
  const { t } = useLanguage();
  useSEO(
    "About Us — Sant Baba Moni Sahib Vriddh Anand Ashram",
    "History and mission of SBMS Vriddh Anand Ashram. Caring for 80+ elderly souls since 2005 in Akurdi, Pune. Associated with Moni Baba Ashram Akurdi & Khalat."
  );

  const timeline = [
    {
      year: t("aboutPage.timeline1Year", "2005"),
      title: t("aboutPage.timeline1Title", "Sacred Foundation in Akurdi"),
      description: t("aboutPage.timeline1Desc", "Sant Baba Moni Sahib Vriddh Anand Ashram was established in Akurdi, Pune to provide shelter, care, and succour to vulnerable, neglected, and destitute senior citizens.")
    },
    {
      year: t("aboutPage.timeline2Year", "2005 – 2025"),
      title: t("aboutPage.timeline2Title", "Over Two Decades of Uninterrupted Seva"),
      description: t("aboutPage.timeline2Desc", "Continuously nurturing 80+ elderly people with freshly prepared satvik vegetarian meals, peaceful accommodation, daily medical monitoring, and affectionate companionship.")
    },
    {
      year: t("aboutPage.timeline3Year", "Present"),
      title: t("aboutPage.timeline3Title", "Third Old Age Home Under Construction at Lonavala"),
      description: t("aboutPage.timeline3Desc", "Recognizing that the number of needy and harassed elders is increasing, the Trust has started construction of a third sanctuary at Lonavala to extend compassionate care to more senior citizens.")
    }
  ];

  return (
    <div className="pt-28 pb-20 bg-cream min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            <span>{t("aboutPage.badge", "Serving with Dignity Since 2005")}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 leading-tight font-serif-display">
            {t("aboutPage.title", "About Sant Baba Moni Sahib Vriddh Anand Ashram")}
          </h1>
          <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
            {t("aboutPage.subtitle", "Also revered as SBMS Vriddh Anand Ashram, located in Akurdi, Pune – 411 033, Maharashtra. Associated with Moni Baba Ashram, Akurdi and an associated ashram in Khalat.")}
          </p>
        </div>

        {/* Core Heritage, Mission & Vision — 3-Strip Layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Strip 1: Heritage & Foundation */}
          <FadeInWhenVisible delay={0.05}>
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-orange-100 shadow-sm hover:shadow-md transition-all space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md">
                  <Award className="w-6 h-6" />
                </div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-bold uppercase tracking-wider">
                  {t("aboutPage.strip1Badge", "2005 – Present")}
                </span>
                <h3 className="text-xl font-bold text-gray-900 font-serif-display">{t("aboutPage.strip1Title", "Two Decades of Seva")}</h3>
                <p className="text-gray-700 text-sm font-semibold leading-relaxed">
                  {t("aboutPage.strip1Quote", "\"Serving destitute and vulnerable elders in Akurdi, Pune with pure devotion since 2005.\"")}
                </p>
                <p className="text-gray-600 text-xs leading-relaxed">
                  {t("aboutPage.strip1Desc", "Established as a beacon of shelter, Sant Baba Moni Sahib Vriddh Anand Ashram has provided unbroken, loving care, warm shelter, and family warmth to elders in need.")}
                </p>
              </div>
              <div className="pt-3 border-t border-gray-100 text-xs font-bold text-orange-600">
                ✦ {t("aboutPage.missionStats", "80+ elderly people actively supported in Akurdi, Pune")}
              </div>
            </div>
          </FadeInWhenVisible>

          {/* Strip 2: Core Mission & Care */}
          <FadeInWhenVisible delay={0.1}>
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-amber-100 shadow-sm hover:shadow-md transition-all space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md">
                  <Target className="w-6 h-6" />
                </div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                  {t("aboutPage.strip2Badge", "Our Sacred Mission")}
                </span>
                <h3 className="text-xl font-bold text-gray-900 font-serif-display">{t("aboutPage.missionTitle", "Dignity & Holistic Care")}</h3>
                <p className="text-gray-700 text-sm font-semibold leading-relaxed">
                  {t("aboutPage.missionQuote", "\"Providing care, support, nutritious satvik meals, and a dignified living environment.\"")}
                </p>
                <p className="text-gray-600 text-xs leading-relaxed">
                  {t("aboutPage.missionDesc", "Our trust ensures that destitute or abandoned seniors receive 4 freshly cooked meals daily, regular doctor checkups, medicines, and a peaceful community to spend their golden years.")}
                </p>
              </div>
              <div className="pt-3 border-t border-gray-100 text-xs font-bold text-amber-700">
                ✦ {t("aboutPage.strip2Highlight", "100% Free Shelter, Healthcare & Nutrition")}
              </div>
            </div>
          </FadeInWhenVisible>

          {/* Strip 3: Vision & Lonavala Expansion */}
          <FadeInWhenVisible delay={0.15}>
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-100 shadow-sm hover:shadow-md transition-all space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-md">
                  <Heart className="w-6 h-6" />
                </div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                  {t("aboutPage.strip3Badge", "Vision & Future")}
                </span>
                <h3 className="text-xl font-bold text-gray-900 font-serif-display">{t("aboutPage.visionTitle", '"Apna Ghar" — 3rd Ashram at Lonavala')}</h3>
                <p className="text-gray-700 text-sm font-semibold leading-relaxed">
                  {t("aboutPage.visionQuote", "\"Building sanctuaries of honour and succour where no elderly person ever feels abandoned.\"")}
                </p>
                <p className="text-gray-600 text-xs leading-relaxed">
                  {t("aboutPage.visionDesc", "Under the leadership of Chairman Mr. Ashok Khoslaji, our Trust is constructing a 2-acre hillside sanctuary with residential care units and a divine Shri Durga Mata Temple at Village Kurvande, Lonavala.")}
                </p>
              </div>
              <div className="pt-3 border-t border-gray-100 text-xs font-bold text-emerald-700">
                ✦ {t("aboutPage.visionStats", "Apna Ghar (2 Acres, Kurvande) & Durga Mata Mandir")} 
              </div>
            </div>
          </FadeInWhenVisible>

        </div>

        {/* Timeline Section */}
        <div className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-serif-display">
              {t("aboutPage.historyTitle", "Our Sacred Journey & Milestones")}
            </h2>
          </div>

          <div className="relative border-l-2 border-orange-200 ml-4 md:ml-32 space-y-10 pl-6 md:pl-10">
            {timeline.map((item, index) => (
              <div key={index} className="relative group">
                <div className="absolute -left-[31px] md:-left-[47px] top-1.5 w-4 h-4 rounded-full bg-orange-500 border-4 border-white shadow-xs group-hover:scale-125 transition-transform" />
                <div className="bg-white p-6 rounded-2xl border border-orange-100/80 shadow-xs space-y-2">
                  <span className="inline-block px-2.5 py-1 rounded-md bg-orange-50 text-orange-700 font-bold text-xs">
                    {item.year}
                  </span>
                  <h3 className="text-lg font-bold text-gray-900 font-serif-display">{item.title}</h3>
                  <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Three Core Pillars */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-orange-100 shadow-sm space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 font-serif-display">
              {t("aboutPage.coreValuesTitle", "Core Pillars of Our Seva")}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-orange-50/50 border border-orange-100 space-y-3 text-center">
              <div className="w-12 h-12 rounded-xl bg-orange-600 text-white flex items-center justify-center mx-auto shadow-xs">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-gray-900 text-base">{t("aboutPage.val1Title", "Satvik Nutrition")}</h4>
              <p className="text-gray-600 text-xs leading-relaxed">
                {t("aboutPage.val1Desc", "Four fresh meals a day tailored to senior dietary requirements.")}
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-orange-50/50 border border-orange-100 space-y-3 text-center">
              <div className="w-12 h-12 rounded-xl bg-orange-600 text-white flex items-center justify-center mx-auto shadow-xs">
                <Users className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-gray-900 text-base">{t("aboutPage.val2Title", "Medical Vigilance")}</h4>
              <p className="text-gray-600 text-xs leading-relaxed">
                {t("aboutPage.val2Desc", "Regular health checkups, daily vital tracking, and emergency tie-ups.")}
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-orange-50/50 border border-orange-100 space-y-3 text-center">
              <div className="w-12 h-12 rounded-xl bg-orange-600 text-white flex items-center justify-center mx-auto shadow-xs">
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-gray-900 text-base">{t("aboutPage.val3Title", "Spiritual Peace")}</h4>
              <p className="text-gray-600 text-xs leading-relaxed">
                {t("aboutPage.val3Desc", "Daily morning prayers, bhajans, satsang, and library of holy scriptures.")}
              </p>
            </div>
          </div>
        </div>

        {/* CTA Banner */}
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 rounded-3xl p-8 sm:p-12 text-white text-center space-y-6 shadow-xl">
          <div className="max-w-2xl mx-auto space-y-3">
            <h3 className="text-2xl sm:text-4xl font-extrabold font-serif-display">
              {t("hero.donateCta", "Support Our Elderly Family")}
            </h3>
            <p className="text-white/90 text-xs sm:text-sm leading-relaxed">
              {t("hero.subtitle", "Providing free shelter, nutritious food, daily healthcare, and a loving home to destitute elders in Pune since 2005.")}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/donate"
              className="px-8 py-3.5 bg-white text-orange-600 hover:bg-orange-50 font-bold rounded-xl text-sm shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>{t("nav.donate", "Contribute Seva")}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/locations"
              className="px-8 py-3.5 bg-orange-700/60 hover:bg-orange-700 text-white font-bold rounded-xl text-sm border border-white/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>{t("nav.ashrams", "Visit Our Campuses")}</span>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AboutPage;
