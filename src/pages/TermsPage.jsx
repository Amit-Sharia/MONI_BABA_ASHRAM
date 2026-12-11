import React from 'react';
import { 
  Scale, FileText, ShieldCheck, AlertCircle, Heart, 
  HelpCircle, Lock, Building2, CheckCircle2, ChevronRight 
} from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export const TermsPage = () => {
  const { translateText } = useLanguage();
  useSEO({
    title: 'Terms & Conditions | Sant Baba Moni Sahib Vriddh Anand Ashram',
    description: 'Official Terms and Conditions governing website usage, charitable donations, 80G tax deductions, and legal governance of Sant Baba Moni Sahib Vriddh Anand Ashram Trust.',
    canonical: '/terms'
  });

  return (
    <div className="min-h-screen pt-28 pb-20 bg-gradient-to-b from-orange-50/40 via-white to-gray-50 font-sans">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header Badge & Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-orange-100/90 text-orange-900 text-xs font-bold uppercase tracking-wider shadow-xs">
            <Scale className="w-3.5 h-3.5 text-orange-600" />
            <span>{translateText ? translateText('Official Legal Governance & Trust Framework') : 'Official Legal Governance & Trust Framework'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {translateText ? translateText('Terms & Conditions of Service') : 'Terms & Conditions of Service'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
            {translateText ? translateText("Effective Date: October 2026 • Governing Public Charitable Trust: SANT BABA MONISAHEB VRIDDH ANAND ASHRAM (Reg. No: E-4442 Pune)") : "Effective Date: October 2026 • Governing Public Charitable Trust: SANT BABA MONISAHEB VRIDDH ANAND ASHRAM (Reg. No: E-4442 Pune)"}
          </p>
        </div>

        {/* Quick Trust Credentials Banner */}
        <div className="p-5 rounded-2xl bg-white border border-orange-200/80 shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs">
          <div className="border-r border-gray-100 last:border-0 pr-2">
            <span className="text-stone-700 block font-bold text-[11px] uppercase tracking-wider">{translateText ? translateText("TRUST REGISTRATION") : "TRUST REGISTRATION"}</span>
            <span className="font-mono font-bold text-gray-900">E-4442 (Pune)</span>
          </div>
          <div className="border-r border-gray-100 last:border-0 pr-2">
            <span className="text-stone-700 block font-bold text-[11px] uppercase tracking-wider">{translateText ? translateText("TRUST PAN") : "TRUST PAN"}</span>
            <span className="font-mono font-bold text-gray-900">AAGTS6375Q</span>
          </div>
          <div className="border-r border-gray-100 last:border-0 pr-2">
            <span className="text-stone-700 block font-bold text-[11px] uppercase tracking-wider">{translateText ? translateText("80G APPROVAL URN") : "80G APPROVAL URN"}</span>
            <span className="font-mono font-bold text-gray-900">AAGTS6375Q25PN02</span>
          </div>
          <div>
            <span className="text-stone-700 block font-bold text-[11px] uppercase tracking-wider">{translateText ? translateText("PAYMENT GATEWAY") : "PAYMENT GATEWAY"}</span>
            <span className="font-bold text-emerald-700">{translateText ? translateText("Razorpay Verified") : "Razorpay Verified"}</span>
          </div>
        </div>

        {/* Content Container */}
        <div className="bg-white p-6 sm:p-12 rounded-3xl shadow-sm border border-gray-200/90 text-gray-700 text-xs sm:text-sm leading-relaxed space-y-8">
          
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">01</span>
              <span>{translateText ? translateText("Acceptance of Terms & Trust Identity") : "Acceptance of Terms & Trust Identity"}</span>
            </h2>
            <p>
              {translateText ? translateText("By accessing, browsing, or utilizing the web portal at https://monibabaashram.org (the \"Platform\") or making voluntary contributions, you agree to be bound unconditionally by these Terms and Conditions and our associated policies (including our Privacy Policy and Refund Policy).") : "By accessing, browsing, or utilizing the web portal at https://monibabaashram.org (the \"Platform\") or making voluntary contributions, you agree to be bound unconditionally by these Terms and Conditions and our associated policies (including our Privacy Policy and Refund Policy)."}
            </p>
            <p>
              {translateText ? translateText("The Platform is operated by Sant Baba Monisaheb Vriddh Anand Ashram, a registered Public Charitable Trust headquartered in Akurdi, Pune, Maharashtra, established to provide shelter, geriatric healthcare, nutritional meals, and dignified end-of-life care for destitute senior citizens.") : "The Platform is operated by Sant Baba Monisaheb Vriddh Anand Ashram, a registered Public Charitable Trust headquartered in Akurdi, Pune, Maharashtra, established to provide shelter, geriatric healthcare, nutritional meals, and dignified end-of-life care for destitute senior citizens."}
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">02</span>
              <span>{translateText ? translateText("Voluntary Donations & Section 80G Tax Deductions") : "Voluntary Donations & Section 80G Tax Deductions"}</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-gray-600">
              <li>
                <b>{translateText ? translateText("Nature of Contributions:") : "Nature of Contributions:"}</b> {translateText ? translateText("All payments made through the Platform are non-commercial, voluntary donations dedicated to charitable elder welfare programs, ashram maintenance, geriatric medicine funds, and construction of our 3rd Old Age Home in Lonavala.") : "All payments made through the Platform are non-commercial, voluntary donations dedicated to charitable elder welfare programs, ashram maintenance, geriatric medicine funds, and construction of our 3rd Old Age Home in Lonavala."}
              </li>
              <li>
                <b>{translateText ? translateText("50% Tax Exemption:") : "50% Tax Exemption:"}</b> {translateText ? translateText("Contributions made by Indian tax residents qualify for 50% tax exemption under Section 80G of the Indian Income Tax Act, 1961 (80G URN: AAGTS6375Q25PN02 | 12A: AAGTS6375Q25PN01).") : "Contributions made by Indian tax residents qualify for 50% tax exemption under Section 80G of the Indian Income Tax Act, 1961 (80G URN: AAGTS6375Q25PN02 | 12A: AAGTS6375Q25PN01)."}
              </li>
              <li>
                <b>{translateText ? translateText("Mandatory Donor Details for 80G:") : "Mandatory Donor Details for 80G:"}</b> {translateText ? translateText("In compliance with CBDT regulations and Income Tax Department Form 10BD/10BE filing norms, donors claiming 80G certificates must furnish their valid 10-character Permanent Account Number (PAN), full legal name, phone number, and postal address.") : "In compliance with CBDT regulations and Income Tax Department Form 10BD/10BE filing norms, donors claiming 80G certificates must furnish their valid 10-character Permanent Account Number (PAN), full legal name, phone number, and postal address."}
              </li>
              <li>
                <b>{translateText ? translateText("Instant Official Receipt:") : "Instant Official Receipt:"}</b> {translateText ? translateText("A digitally signed Form 10BE compliant receipt bearing a unique verification reference is generated immediately upon transaction confirmation and delivered via email.") : "A digitally signed Form 10BE compliant receipt bearing a unique verification reference is generated immediately upon transaction confirmation and delivered via email."}
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">03</span>
              <span>{translateText ? translateText("Payment Gateway Processing & Security") : "Payment Gateway Processing & Security"}</span>
            </h2>
            <p>
              {translateText ? translateText("Online contributions are processed securely through Razorpay Software Private Limited, an RBI-authorized payment aggregator conforming to PCI-DSS Level 1 compliance standards.") : "Online contributions are processed securely through Razorpay Software Private Limited, an RBI-authorized payment aggregator conforming to PCI-DSS Level 1 compliance standards."}
            </p>
            <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-200 text-xs text-orange-950 space-y-1">
              <span className="font-bold block">{translateText ? translateText("🔒 Zero Financial Credential Storage:") : "🔒 Zero Financial Credential Storage:"}</span>
              <span>{translateText ? translateText("Sant Baba Monisaheb Vriddh Anand Ashram Trust does not store, process, or view credit/debit card numbers, CVVs, netbanking passwords, or UPI PINs. All payments are tokenized and encrypted in transit using 256-bit SSL encryption.") : "Sant Baba Monisaheb Vriddh Anand Ashram Trust does not store, process, or view credit/debit card numbers, CVVs, netbanking passwords, or UPI PINs. All payments are tokenized and encrypted in transit using 256-bit SSL encryption."}</span>
            </div>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">04</span>
              <span>{translateText ? translateText("Elder Privacy & Safeguard Policy") : "Elder Privacy & Safeguard Policy"}</span>
            </h2>
            <p>
              {translateText ? translateText("To protect vulnerable senior residents from identity theft, unauthorized solicitation, or exploitation:") : "To protect vulnerable senior residents from identity theft, unauthorized solicitation, or exploitation:"}
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-gray-600">
              <li>{translateText ? translateText("Photographs and testimonials of ashram residents are shared solely with informed consent for awareness and accountability.") : "Photographs and testimonials of ashram residents are shared solely with informed consent for awareness and accountability."}</li>
              <li>{translateText ? translateText("Personal contact numbers, family background details, and medical records of elders are strictly confidential, air-gapped from public databases, and never disclosed to third parties.") : "Personal contact numbers, family background details, and medical records of elders are strictly confidential, air-gapped from public databases, and never disclosed to third parties."}</li>
              <li>{translateText ? translateText("Unauthorized commercial photography, filming, or unauthorized visits without prior trust permission are strictly prohibited.") : "Unauthorized commercial photography, filming, or unauthorized visits without prior trust permission are strictly prohibited."}</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">05</span>
              <span>{translateText ? translateText("Intellectual Property & Website Misuse") : "Intellectual Property & Website Misuse"}</span>
            </h2>
            <p>
              {translateText ? translateText("All trademarks, logos, audio-visual media, and editorial content published on this Platform are the exclusive intellectual property of Sant Baba Monisaheb Vriddh Anand Ashram Trust. Any unauthorized scraping, mirroring, reverse-engineering, or fraudulent impersonation of the Trust is subject to legal prosecution under the Indian Information Technology Act, 2000 and the Indian Penal Code.") : "All trademarks, logos, audio-visual media, and editorial content published on this Platform are the exclusive intellectual property of Sant Baba Monisaheb Vriddh Anand Ashram Trust. Any unauthorized scraping, mirroring, reverse-engineering, or fraudulent impersonation of the Trust is subject to legal prosecution under the Indian Information Technology Act, 2000 and the Indian Penal Code."}
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">06</span>
              <span>{translateText ? translateText("Governing Law & Legal Jurisdiction") : "Governing Law & Legal Jurisdiction"}</span>
            </h2>
            <p>
              {translateText ? translateText("These Terms shall be interpreted in accordance with the laws of the Republic of India. Any legal dispute, arbitration, or statutory claim arising from the use of this Platform or payments shall fall exclusively under the judicial jurisdiction of the competent courts in Pune, Maharashtra, India.") : "These Terms shall be interpreted in accordance with the laws of the Republic of India. Any legal dispute, arbitration, or statutory claim arising from the use of this Platform or payments shall fall exclusively under the judicial jurisdiction of the competent courts in Pune, Maharashtra, India."}
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-3 pt-2 border-t border-gray-100">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">07</span>
              <span>{translateText ? translateText("Official Trust Contact & Grievance Redressal") : "Official Trust Contact & Grievance Redressal"}</span>
            </h2>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1.5 font-sans">
              <div><b>{translateText ? translateText("Grievance Officer:") : "Grievance Officer:"}</b> Gautam Bhagwan Bhagat ({translateText ? translateText("Trust Administrator") : "Trust Administrator"})</div>
              <div><b>{translateText ? translateText("Registered Trust Address:") : "Registered Trust Address:"}</b> {translateText ? translateText("Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi Station, Walhekarwadi, Chinchwad, Pune - 411033, Maharashtra, India") : "Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi Station, Walhekarwadi, Chinchwad, Pune - 411033, Maharashtra, India"}</div>
              <div><b>{translateText ? translateText("Official Email:") : "Official Email:"}</b> <a href="mailto:sbms2106@gmail.com" className="text-orange-600 font-medium hover:underline">sbms2106@gmail.com</a></div>
              <div><b>{translateText ? translateText("Helpline:") : "Helpline:"}</b> <span className="font-mono">+91 7745070544 / +91 9172412398</span></div>
            </div>
          </section>

        </div>

        {/* Bottom Navigation Links */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-gray-500 pt-2">
          <Link to="/privacy" className="hover:text-orange-600 flex items-center space-x-1">
            <span>Privacy Policy</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/refund-policy" className="hover:text-orange-600 flex items-center space-x-1">
            <span>Refund & Cancellation Policy</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/shipping-policy" className="hover:text-orange-600 flex items-center space-x-1">
            <span>Shipping & Delivery Policy</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/compliance" className="hover:text-orange-600 flex items-center space-x-1">
            <span>Trust Legal & 80G Disclosures</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </div>
  );
};

export default TermsPage;
