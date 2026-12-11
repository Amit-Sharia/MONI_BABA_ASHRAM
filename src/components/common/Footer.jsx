import { Link, useLocation } from 'react-router-dom';
import { Phone, Mail, MapPin, Heart, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import logo from '../../assets/logo.webp';

/* Brand icons */
const Facebook = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
);
const Instagram = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className}><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
);

/* ── Animation variants ───────────────────────────────────── */
const columnVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.08, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const linkItemVariants = {
  hidden: { opacity: 0, x: -6 },
  visible: (i) => ({
    opacity: 1, x: 0,
    transition: { duration: 0.2, delay: i * 0.02 },
  }),
};

export const Footer = () => {
  const { t, translateText } = useLanguage();
  const location = useLocation();

  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  const tr = (key, fallback) => (translateText ? translateText(fallback) : fallback);
  const footerLinks = [
    { label: tr('nav.home', 'Home'), path: '/' },
    { label: tr('nav.about', 'About Us'), path: '/about' },
    { label: tr('nav.locations', 'Our Ashrams'), path: '/locations' },
    { label: tr('nav.admission', 'Elder Admission'), path: '/admission' },
    { label: tr('nav.elders', 'Our Elders'), path: '/elders' },
    { label: tr('nav.careFacilities', 'Care & Facilities'), path: '/services' },
    { label: tr('nav.gallery', 'Gallery'), path: '/gallery' },
    { label: tr('nav.events', 'Events & Activities'), path: '/events' },
    { label: tr('nav.donate', 'Donate'), path: '/donate' },
    { label: tr('nav.volunteer', 'Volunteer'), path: '/volunteer' },
    { label: tr('nav.contact', 'Contact'), path: '/contact' },
    { label: tr('footer.shipping', 'Shipping & Delivery'), path: '/shipping-policy' },
    { label: tr('footer.refund', 'Refund & Cancellation'), path: '/refund-policy' },
  ];

  return (
    <footer className="bg-gray-900 text-white pt-16 pb-28 sm:pb-12 border-t border-gray-800 cv-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-40px' }}
        >
          {/* Column 1: Logo & About */}
          <motion.div className="space-y-4" custom={0} variants={columnVariants}>
            <Link to="/" className="bg-white p-2.5 rounded-2xl inline-block shadow-md">
              <img loading="lazy" decoding="async" src={logo} alt="Sant Baba Moni Sahib Vriddh Anand Ashram" width="40" height="40" className="h-10 w-10 object-contain" />
            </Link>
            <p className="text-gray-200 text-xs leading-relaxed font-normal">
              {t('footer', 'aboutText') || 'Providing care, support and a dignified living environment for 80+ elderly people in need since 2005 in Akurdi, Pune.'}
            </p>
            <div className="flex items-center space-x-2 text-orange-400 text-xs font-semibold">
              <Heart className="w-4 h-4 fill-current" />
              <span>{t('footer', 'servingTagline') || 'Serving humanity with dignity since 2005'}</span>
            </div>
            <div className="pt-1 flex items-center space-x-3 text-gray-200">
              <a href="https://www.facebook.com/people/Sant-Baba-Moni-Saheb-Vridha-Anand-Ashram/100082977512559/?rdid=C53FzcJMdG2DLdyc&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1EiCcHGT9z%2F" target="_blank" rel="noopener noreferrer" className="hover:text-orange-300 text-gray-100 transition-colors flex items-center space-x-1 text-xs font-semibold" aria-label="Facebook">
                <Facebook className="w-4 h-4" />
                <span>Facebook</span>
              </a>
              <a href="https://www.instagram.com/sbmsvriddhanandashram?igsh=MWs2azdycWpuc3IweA%3D%3D" target="_blank" rel="noopener noreferrer" className="hover:text-orange-300 text-gray-100 transition-colors flex items-center space-x-1 text-xs font-semibold" aria-label="Instagram">
                <Instagram className="w-4 h-4" />
                <span>Instagram</span>
              </a>
            </div>
          </motion.div>

          {/* Column 2: Quick Links */}
          <motion.div custom={1} variants={columnVariants}>
            <h3 className="font-bold text-sm uppercase tracking-wider mb-4 text-orange-400">{translateText ? translateText('Quick Navigation') : 'Quick Navigation'}</h3>
            <ul className="grid grid-cols-2 gap-x-2 gap-y-2 text-xs">
              {footerLinks.map((item, i) => (
                <motion.li key={item.path} custom={i} variants={linkItemVariants}>
                  <Link
                    to={item.path}
                    className="text-gray-100 hover:text-orange-300 font-medium transition-colors block py-0.5"
                  >
                    <span>{item.label}</span>
                  </Link>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* Column 3: Contact Details */}
          <motion.div custom={2} variants={columnVariants}>
            <h3 className="font-bold text-sm uppercase tracking-wider mb-4 text-orange-400">{t('footer', 'contactUs') || 'Reach Our Ashram'}</h3>
            <ul className="space-y-3 text-xs text-gray-200">
              <li className="flex items-start space-x-2.5">
                <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-gray-200 block">{t('footer', 'anandhamTitle') || 'Anandham Hill View Stay'}</strong>
                  <span className="text-gray-200 font-medium">{t('footer', 'anandhamAddr') || 'Kalat Gaon, Maval, Kalhat 412106 (VJ77+WFF)'}</span>
                </div>
              </li>
              <li className="flex items-start space-x-2.5">
                <MapPin className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-gray-200 block">{t('footer', 'moniTitle') || 'Moni Sahib Vridh Anand Ashram'}</strong>
                  <span className="text-gray-200 font-medium">{t('footer', 'moniAddr') || 'Gurudwara Colony, Nigdi, Pune 411033 (JQW7+8H8)'}</span>
                </div>
              </li>
              <li className="flex items-center space-x-2.5">
                <Phone className="w-4 h-4 text-orange-500 shrink-0" />
                <a href="tel:7745070544" className="hover:text-white transition-colors font-mono">7745070544 / 020-27657088</a>
              </li>
              <li className="flex items-center space-x-2.5">
                <Mail className="w-4 h-4 text-orange-500 shrink-0" />
                <a href="mailto:sbms2106@gmail.com" className="hover:text-white transition-colors font-mono">sbms2106@gmail.com</a>
              </li>
              <li className="flex items-center space-x-2.5 pt-1">
                <Clock className="w-4 h-4 text-orange-500 shrink-0" />
                <span>{t('footer', 'visitingHours') || 'Visiting Hours: 9:00 AM – 6:00 PM Daily'}</span>
              </li>
            </ul>
          </motion.div>

          {/* Column 4: Elder Admission & Care */}
          <motion.div custom={3} variants={columnVariants} className="space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider mb-2 text-orange-400">
              {t('footer', 'elderCareHeading') || 'Elder Admission & Care'}
            </h3>
            <p className="text-gray-200 text-xs leading-relaxed font-normal">
              {t('footer', 'elderCareDesc') || 'Providing holistic medical care, dignified shelter, and loving companionship for senior citizens in need.'}
            </p>

            <div className="p-3.5 bg-gray-800 rounded-2xl border border-gray-600 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-orange-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{t('footer', 'helplineTitle') || '24/7 Admission Helpline'}</span>
              </div>
              <p className="text-xs text-gray-100 font-medium">
                {t('footer', 'helplineSub') || 'Call for immediate bed availability or consultation.'}
              </p>
              <a
                href="tel:7745070544"
                className="inline-block font-mono text-sm font-bold text-white hover:text-orange-300 text-gray-100 transition-colors"
              >
                7745070544 / 020-27657088
              </a>
            </div>

            <div className="pt-1">
              <Link
                to="/admission"
                className="w-full py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center space-x-1.5 cursor-pointer block text-center"
              >
                <span>{t('footer', 'applyAdmission') || 'Apply for Elder Admission'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>
        </motion.div>

                {/* Bottom Bar */}
        <div className="pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-200 font-medium gap-4">
          <p>© {new Date().getFullYear()} {t('footer', 'rightsReserved') || 'Sant Baba Moni Sahib Vriddh Anand Ashram Trust. All rights reserved.'}</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-3 gap-y-1.5 text-center text-xs">
            <Link to="/privacy" className="hover:text-orange-300 text-gray-100 transition-colors">{t('footer', 'privacyPolicy') || 'Privacy Policy'}</Link>
            <span>•</span>
            <Link to="/terms" className="hover:text-orange-300 text-gray-100 transition-colors">{t('footer', 'termsOfService') || 'Terms & Conditions'}</Link>
            <span>•</span>
            <Link to="/refund-policy" className="hover:text-orange-300 text-gray-100 transition-colors">{translateText ? translateText('Refund & Cancellation') : 'Refund & Cancellation'}</Link>
            <span>•</span>
            <Link to="/shipping-policy" className="hover:text-orange-300 text-gray-100 text-amber-300 font-semibold transition-colors">{translateText ? translateText('Shipping & Delivery') : 'Shipping & Delivery'}</Link>
            <span>•</span>
            <Link to="/compliance" id="footer-80g-compliance-link" aria-label="80G Compliance" data-testid="80g-compliance" className="hover:text-orange-300 text-gray-100 font-semibold transition-colors">{translateText ? translateText('80G Compliance') : '80G Compliance'}</Link>
            <span>•</span>
            <Link to="/contact" className="hover:text-orange-300 text-gray-100 transition-colors">{translateText ? translateText('Contact & Grievance Desk') : 'Contact & Grievance Desk'}</Link>
            <span>•</span>
            <Link to="/credits" className="hover:text-orange-300 text-gray-100 transition-colors">{translateText ? translateText('Credits') : 'Credits'}</Link>
            <span>•</span>
            <Link to="/login" className="text-orange-400 hover:text-orange-300 transition-colors flex items-center space-x-1 font-semibold">
              <span>{t('footer', 'adminAccess') || 'Login / Admin Access'}</span>
            </Link>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-800/60 flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-200 gap-2">
          <span>{translateText ? translateText('Official Trust Regd. No. E-4442 (Pune) • 80G Certified Non-Profit') : 'Official Trust Regd. No. E-4442 (Pune) • 80G Certified Non-Profit'}</span>
          <span>{translateText ? translateText('Crafted with devotion by') : 'Crafted with devotion by'} <Link to="/credits" className="text-orange-400 hover:text-orange-300 font-medium underline underline-offset-2">Ishtiyaq &amp; Amit Sharia</Link></span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
