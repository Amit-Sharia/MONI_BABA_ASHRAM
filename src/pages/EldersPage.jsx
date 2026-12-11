import React from 'react';
import { Link } from 'react-router-dom';
import {
  Heart, Sun, Clock, Utensils, Activity, BookOpen, Music, Users,
  Sparkles, ShieldCheck, ArrowRight, Smile, Calendar, Gift
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useSEO } from '../hooks/useSEO';
import { useLanguage } from '../context/LanguageContext';

export const EldersPage = () => {
  const { t } = useLanguage();
  useSEO('Our Elders — Life & Stories at Vriddhanand Ashram', 'Meet the beloved senior citizens of Vriddhanand Ashram. Discover daily routines, uplifting stories, and ways to bring joy to elders.');

  const schedule = [
    {
      time: t('eldersPage.schedule1Time', '06:00 AM – 07:00 AM'),
      title: t('eldersPage.schedule1Title', 'Morning Yoga & Pranayama'),
      desc: t('eldersPage.schedule1Desc', 'Gentle stretching, breathing exercises, and meditation in the organic garden led by our certified yoga therapist.'),
      icon: Sun,
      color: 'bg-amber-100 text-amber-700'
    },
    {
      time: t('eldersPage.schedule2Time', '08:00 AM – 09:00 AM'),
      title: t('eldersPage.schedule2Title', 'Nutritious Satvik Breakfast & Health Vitals'),
      desc: t('eldersPage.schedule2Desc', 'Fresh porridge, seasonal fruits, warm milk, followed by daily blood pressure and sugar checkups by on-site nurses.'),
      icon: Utensils,
      color: 'bg-orange-100 text-orange-700'
    },
    {
      time: t('eldersPage.schedule3Time', '10:00 AM – 11:30 AM'),
      title: t('eldersPage.schedule3Title', 'Physiotherapy & Mobility Support'),
      desc: t('eldersPage.schedule3Desc', 'Guided joint flexibility exercises, walk assistance, and customized rehabilitation for post-surgery and arthritis care.'),
      icon: Activity,
      color: 'bg-emerald-100 text-emerald-700'
    },
    {
      time: t('eldersPage.schedule4Time', '12:30 PM – 01:30 PM'),
      title: t('eldersPage.schedule4Title', 'Community Lunch & Rest'),
      desc: t('eldersPage.schedule4Desc', 'Freshly prepared vegetarian meal planned by senior dietitians with low-sodium and diabetic customized options.'),
      icon: Utensils,
      color: 'bg-orange-100 text-orange-700'
    },
    {
      time: t('eldersPage.schedule5Time', '03:30 PM – 05:00 PM'),
      title: t('eldersPage.schedule5Title', 'Tea, Library & Creative Hobbies'),
      desc: t('eldersPage.schedule5Desc', 'Evening herbal tea with reading in our spiritual library, board games, vegetable gardening, and storytelling circles.'),
      icon: BookOpen,
      color: 'bg-blue-100 text-blue-700'
    },
    {
      time: t('eldersPage.schedule6Time', '06:00 PM – 07:00 PM'),
      title: t('eldersPage.schedule6Title', 'Evening Bhajan, Kirtan & Courtyard Walks'),
      desc: t('eldersPage.schedule6Desc', 'Devotional music, harmonium singing, light courtyard strolls with friends and visiting volunteers.'),
      icon: Music,
      color: 'bg-purple-100 text-purple-700'
    },
    {
      time: t('eldersPage.schedule7Time', '07:30 PM – 08:30 PM'),
      title: t('eldersPage.schedule7Title', 'Light Dinner & Medication'),
      desc: t('eldersPage.schedule7Desc', 'Nourishing soup, khichdi or rotis, nighttime medicine distribution by care staff, and peaceful bedtime.'),
      icon: Clock,
      color: 'bg-rose-100 text-rose-700'
    }
  ];

  const stories = [
    {
      name: 'Smt. Kamala-ji (Age 78)',
      years: 'Resident for 5 Years',
      quote: t('eldersPage.story1Quote', 'Before coming to Vriddhanand Ashram, loneliness was my biggest fear. Today, I have sisters, daughters, and sons who care for me every second.'),
      hobby: t('eldersPage.story1Hobby', 'Loves tending to the ashram rose garden and singing classical bhajans'),
      image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&auto=format&fit=crop&q=80'
    },
    {
      name: 'Shri Ramdas-ji (Age 82)',
      years: 'Resident for 4 Years',
      quote: t('eldersPage.story2Quote', 'The medical care here gave me back my strength after my knee surgery. The doctors and nurses treat us like their own parents.'),
      hobby: t('eldersPage.story2Hobby', 'Enjoys chess tournaments and guiding younger volunteers in mathematics'),
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&auto=format&fit=crop&q=80'
    },
    {
      name: 'Smt. Shanta-ji (Age 73)',
      years: 'Resident for 3 Years',
      quote: t('eldersPage.story3Quote', 'Here, nobody looks down on anyone. We celebrate Diwali, Holi, and every birthday together like one big joint family.'),
      hobby: t('eldersPage.story3Hobby', 'Master storyteller who loves sharing folk tales during evening tea'),
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&auto=format&fit=crop&q=80'
    }
  ];

  const waysToSupport = [
    {
      title: t('eldersPage.support1Title', 'Sponsor Daily Meals (Annadaan)'),
      desc: t('eldersPage.support1Desc', 'Sponsor a full day of nutritious, hygienic meals for 150 resident elders in honor of an anniversary or milestone.'),
      btn: t('eldersPage.support1Btn', 'Sponsor Meals'),
      link: '/donate',
      icon: Utensils
    },
    {
      title: t('eldersPage.support2Title', 'Celebrate with Our Elders'),
      desc: t('eldersPage.support2Desc', 'Visit on your birthday, anniversary, or festive day to distribute sweets, share smiles, and receive elder blessings.'),
      btn: t('eldersPage.support2Btn', 'Plan a Visit'),
      link: '/contact',
      icon: Gift
    },
    {
      title: t('eldersPage.support3Title', 'Sponsor Healthcare & Medicines'),
      desc: t('eldersPage.support3Desc', 'Support ongoing vital medication, physiotherapy sessions, and regular specialist doctor checkups.'),
      btn: t('eldersPage.support3Btn', 'Support Healthcare'),
      link: '/donate',
      icon: Heart
    },
    {
      title: t('eldersPage.support4Title', 'Volunteer Your Time'),
      desc: t('eldersPage.support4Desc', 'Read books to elders, assist in mobility walks, teach digital smartphone skills, or perform music.'),
      btn: t('eldersPage.support4Btn', 'Join as Volunteer'),
      link: '/volunteer',
      icon: Users
    }
  ];

  return (
    <div className="pt-28 pb-20 bg-gradient-to-b from-orange-50/40 via-white to-amber-50/30 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider">
            <Smile className="w-3.5 h-3.5 text-orange-500" />
            <span>{t("eldersPage.badge", "Our Beloved Senior Citizens")}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 leading-tight font-serif-display">
            {t("eldersPage.title", "Celebrating Wisdom, Dignity & Joy in Every Golden Year")}
          </h1>
          <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
            {t("eldersPage.subtitle", "At Vriddhanand Ashram, old age is not the sunset of life, but a season of peace, honor, and loving companionship. Meet our 150+ resident elders.")}
          </p>

          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <Link
              to="/admission"
              className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-sm rounded-2xl shadow-lg hover:shadow-orange-500/25 transition-all flex items-center space-x-2 cursor-pointer"
            >
              <span>{t("admissionPage.step1", "Elder Admission Info")}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/donate"
              className="px-6 py-3 bg-white border border-gray-200 hover:border-orange-500 text-gray-800 hover:text-orange-600 font-bold text-sm rounded-2xl shadow-sm transition-all flex items-center space-x-2 cursor-pointer"
            >
              <Heart className="w-4 h-4 text-orange-500 fill-current" />
              <span>{t("nav.donate", "Sponsor an Elder's Care")}</span>
            </Link>
          </div>
        </div>

        {/* Daily Life Timeline */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-gray-200/80 shadow-md space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider">{t("eldersPage.routineBadge", "A Healthy & Joyful Routine")}</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">{t("eldersPage.routineTitle", "A Day in the Life of Our Elders")}</h2>
            <p className="text-xs sm:text-sm text-gray-600">{t("eldersPage.routineSubtitle", "Structured daily care that nurtures physical health, mental sharpness, and spiritual peace.")}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schedule.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="p-5 rounded-2xl bg-orange-50/40 border border-orange-100 flex items-start space-x-4">
                  <div className={`p-3 rounded-xl ${item.color} shrink-0 mt-0.5`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-mono font-bold text-orange-600">{item.time}</span>
                    <h3 className="font-bold text-sm text-gray-900 mt-0.5">{item.title}</h3>
                    <p className="text-xs text-gray-600 leading-relaxed mt-1">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Resident Spotlights */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider">Heartwarming Voices</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Voices of Our Residents</h2>
            <p className="text-xs sm:text-sm text-gray-600">Read stories of rejuvenation, warmth, and lifelong friendships formed inside our ashram.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {stories.map((story, i) => (
              <div key={i} className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <img loading="lazy" decoding="async"
                      src={story.image}
                      alt={story.name}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-orange-200 shadow-sm"
                    />
                    <div>
                      <h3 className="font-bold text-sm text-gray-900">{story.name}</h3>
                      <span className="text-[11px] text-orange-600 font-semibold">{story.years}</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-700 italic leading-relaxed">
                    "{story.quote}"
                  </p>
                </div>
                <div className="pt-2 border-t border-gray-100 text-[11px] text-gray-500">
                  <strong className="text-gray-700">Joyful Routine:</strong> {story.hobby}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ways to Support Elders */}
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-3xl p-8 sm:p-12 text-white shadow-xl space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-orange-100 uppercase tracking-wider">Make a Difference</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Ways to Bring Smiles to Our Elders</h2>
            <p className="text-orange-100 text-xs sm:text-sm">Small acts of love create immense happiness for seniors who cherish your company and care.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {waysToSupport.map((way, idx) => {
              const Icon = way.icon;
              return (
                <div key={idx} className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex flex-col justify-between space-y-3 text-left">
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="font-bold text-sm">{way.title}</h3>
                    <p className="text-xs text-orange-100 leading-relaxed">{way.desc}</p>
                  </div>
                  <Link
                    to={way.link}
                    className="inline-flex items-center space-x-1.5 text-xs font-bold text-white hover:text-amber-200 transition-colors pt-2 cursor-pointer"
                  >
                    <span>{way.btn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default EldersPage;
