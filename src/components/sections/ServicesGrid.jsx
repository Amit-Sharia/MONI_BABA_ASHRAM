import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Soup, Stethoscope, HeartHandshake, UserCheck, Sun, Smile, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion, useInView } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

const serviceIcons = {
  Home,
  Soup,
  Stethoscope,
  HeartHandshake,
  UserCheck,
  Sun,
  Smile,
  ShieldCheck,
};

const headerVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } },
};

const cardVariants = {
  hidden: (i) => ({
    opacity: 0,
    y: 16,
    x: i % 2 === 0 ? -8 : 8,
  }),
  visible: (i) => ({
    opacity: 1, y: 0, x: 0,
    transition: {
      duration: 0.5,
      delay: i * 0.08,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  }),
};

function ServiceCard({ service, index, t }) {
  const ref = React.useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-20px' });
  const Icon = serviceIcons[service.icon] || HeartHandshake;

  return (
    <motion.div
      ref={ref}
      custom={index}
      variants={cardVariants}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      className="card-lift bg-white rounded-xl sm:rounded-3xl p-2.5 xs:p-3 sm:p-7 border border-orange-100 hover:border-orange-300 shadow-xs sm:shadow-sm hover:shadow-xl transition-all flex flex-col justify-between group"
    >
      <div>
        <motion.div
          className={`w-7 h-7 xs:w-9 xs:h-9 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl bg-gradient-to-r ${service.color} text-white flex items-center justify-center shadow-xs sm:shadow-lg mb-2 sm:mb-5`}
          whileHover={{ scale: [1, 1.1, 1] }}
          transition={{ type: 'spring', stiffness: 350, damping: 15 }}
        >
          <Icon className="w-3.5 h-3.5 sm:w-7 sm:h-7" />
        </motion.div>
        <h3 className="text-[11px] xs:text-xs sm:text-xl font-bold text-gray-900 mb-1 sm:mb-2.5 font-serif-display truncate">
          {service.title}
        </h3>
        <p className="text-gray-600 text-[8px] xs:text-[9.5px] sm:text-sm leading-snug sm:leading-relaxed mb-2 sm:mb-5 line-clamp-2 sm:line-clamp-none">
          {service.description}
        </p>
        <ul className="space-y-1 sm:space-y-2 mb-2 sm:mb-6">
          {service.features.map((feat, idx) => (
            <motion.li
              key={idx}
              className="flex items-center text-[7.5px] xs:text-[8.5px] sm:text-xs font-semibold text-gray-700 space-x-1 sm:space-x-2"
              initial={{ opacity: 0, x: -6 }}
              animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -6 }}
              transition={{ duration: 0.25, delay: index * 0.06 + 0.15 + idx * 0.04 }}
            >
              <CheckCircle2 className="w-2.5 h-2.5 sm:w-4 sm:h-4 text-green-600 shrink-0" />
              <span>{feat}</span>
            </motion.li>
          ))}
        </ul>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.3, delay: index * 0.08 + 0.3 }}
      >
        <Link
          to="/admission"
          className="w-full py-1 xs:py-1.5 sm:py-3 bg-orange-50 hover:bg-orange-500 text-orange-700 hover:text-white rounded-md sm:rounded-xl font-bold text-[7.5px] xs:text-[9px] sm:text-sm transition-all flex items-center justify-center space-x-1 sm:space-x-2 group-hover:shadow-md cursor-pointer"
        >
          <span>{t('services', 'admitCta') || t('nav', 'admission') || 'Inquire for Admission'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.div>
    </motion.div>
  );
}

export const ServicesGrid = () => {
  const { t, getServices } = useLanguage();
  const services = getServices();

  return (
    <section className="py-8 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          className="text-center max-w-3xl mx-auto mb-6 sm:mb-16 space-y-1.5 sm:space-y-4"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-20px' }}
        >
          <motion.span
            className="px-4 py-1.5 rounded-full bg-orange-100 text-orange-700 text-xs font-bold uppercase inline-block"
            variants={headerVariants}
          >
            {t('nav', 'careFacilities') || 'Care & Facilities'}
          </motion.span>
          <motion.h2
            className="text-3xl sm:text-4xl font-extrabold text-gray-900 font-serif-display"
            variants={headerVariants}
          >
            {t('services', 'title') || t('servicesPage', 'title') || 'Care & Living Facilities'}
          </motion.h2>
          <motion.p
            className="text-gray-600 text-base sm:text-lg"
            variants={headerVariants}
          >
            {t('services', 'subtitle') || t('servicesPage', 'subtitle') || 'Providing care, nutrition, healthcare and dignified shelter for elderly people since 2005.'}
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 xs:gap-3 sm:gap-6">
          {services.map((service, i) => (
            <ServiceCard key={service.id} service={service} index={i} t={t} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServicesGrid;
