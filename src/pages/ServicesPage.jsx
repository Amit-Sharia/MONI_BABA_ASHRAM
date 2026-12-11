import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Home, Soup, Stethoscope, HeartHandshake, UserCheck, 
  Sun, Smile, ShieldCheck, CheckCircle2, ArrowRight, 
  Phone, PhoneCall, ChevronDown, HelpCircle, Sparkles 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSEO } from '../hooks/useSEO';
import FadeInWhenVisible from '../components/common/FadeInWhenVisible';

const iconMap = {
  Home,
  Soup,
  Stethoscope,
  HeartHandshake,
  UserCheck,
  Sun,
  Smile,
  ShieldCheck,
};

export const ServicesPage = () => {
  const { t, getServices, getFaqs } = useLanguage();
  const services = getServices();
  const faqs = getFaqs();

  useSEO(
    'Care & Living Facilities — Sant Baba Moni Sahib Vriddh Anand Ashram',
    'Comprehensive elder care services: 24/7 assisted living, pure satvik vegetarian food, regular geriatric healthcare, companionship, and dignified shelter in Akurdi, Pune.'
  );

  const [openFaq, setOpenFaq] = useState(null);

  return (
    <div className="pt-28 pb-20 bg-cream min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            <span>{t('servicesPage', 'badge') || 'Holistic Elder Welfare'}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 leading-tight font-serif-display">
            {t('servicesPage', 'title') || 'Care & Living Facilities'}
          </h1>
          <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
            {t('servicesPage', 'subtitle') || 'Since 2005, Sant Baba Moni Sahib Vriddh Anand Ashram provides compassionate care, nutritious food, daily medical support, and a peaceful sanctuary for 80+ elderly souls in Akurdi, Pune.'}
          </p>
        </div>

        {/* The 8 Primary Care & Facility Cards (Dynamically Allocated by Selected Language) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((s, idx) => {
            const Icon = iconMap[s.icon] || HeartHandshake;
            return (
              <FadeInWhenVisible key={s.id} delay={idx * 0.06}>
                <div className="bg-white rounded-3xl p-6 sm:p-7 border border-orange-100 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between h-full space-y-5">
                  <div className="space-y-4">
                    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-r ${s.color} text-white flex items-center justify-center shadow-md`}>
                      <Icon className="w-7 h-7" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-gray-900 font-serif-display">
                      {s.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                      {s.description}
                    </p>
                    <ul className="space-y-2 pt-1 border-t border-gray-100">
                      {s.features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-start space-x-2 text-xs font-semibold text-gray-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to="/admission"
                    className="w-full py-2.5 bg-orange-50 hover:bg-orange-500 text-orange-700 hover:text-white rounded-xl text-xs font-bold transition-all text-center flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <span>{t('services', 'admitCta') || t('nav', 'admission') || 'Inquire for Admission'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </FadeInWhenVisible>
            );
          })}
        </div>

        {/* Admission Assistance & Helpline Banner */}
        <div className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 text-white rounded-3xl p-8 sm:p-12 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center lg:text-left">
            <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase inline-flex items-center space-x-1">
              <PhoneCall className="w-3.5 h-3.5" />
              <span>{t('footer', 'helplineTitle') || 'Direct Elder Admission Inquiries'}</span>
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold font-serif-display">
              {t('contactPage', 'title') || 'Have Questions About Elder Admission or Care?'}
            </h3>
            <p className="text-orange-100 text-xs sm:text-sm max-w-2xl leading-relaxed">
              {t('footer', 'helplineSub') || 'Speak directly with our ashram coordinator in Akurdi for admission guidance, bed availability, or to schedule a campus visit.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0 justify-center">
            <a
              href="tel:7745070544"
              className="px-6 py-3.5 bg-white text-orange-700 hover:bg-orange-50 font-bold text-sm rounded-2xl shadow-md transition-all flex items-center space-x-2"
            >
              <Phone className="w-4 h-4 text-orange-600" />
              <span>{t('homeCta', 'callBtn') || 'Call: 7745070544'}</span>
            </a>
            <Link
              to="/admission"
              className="px-6 py-3.5 bg-orange-950/40 hover:bg-orange-950/60 text-white font-bold text-sm rounded-2xl border border-white/30 backdrop-blur-sm transition-all flex items-center space-x-2"
            >
              <span>{t('footer', 'applyAdmission') || 'Submit Admission Form'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* FAQ Accordion Section (Dynamically Localized) */}
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 font-serif-display">
              {t('servicesPage', 'faqTitle') || 'Frequently Asked Questions'}
            </h3>
            <p className="text-xs sm:text-sm text-gray-600">
              {t('contactPage', 'subtitle') || 'Common questions from family members regarding elder admission and ashram care.'}
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex justify-between items-center space-x-4 cursor-pointer hover:bg-orange-50/40 transition-colors"
                  >
                    <span className="font-bold text-gray-900 text-sm sm:text-base flex items-center space-x-2">
                      <HelpCircle className="w-4 h-4 text-orange-500 shrink-0" />
                      <span>{faq.q}</span>
                    </span>
                    <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180 text-orange-500' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-gray-600 text-xs sm:text-sm leading-relaxed border-t border-gray-100 bg-gray-50/50">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default ServicesPage;
