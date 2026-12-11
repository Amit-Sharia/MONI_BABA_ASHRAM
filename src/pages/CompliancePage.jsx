import React from 'react';
import { 
  ShieldCheck, FileText, Landmark, Award, Lock, 
  CheckCircle2, AlertCircle, Building2, UserCheck, Phone, Mail, ChevronRight, Download
} from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { useLanguage } from '../context/LanguageContext';
import { Link } from 'react-router-dom';

export const CompliancePage = () => {
  const { t, translateText } = useLanguage();

  useSEO({
    title: 'Legal Compliance, 80G & Trust Governance | Sant Baba Moni Sahib Vriddh Anand Ashram',
    description: 'Official statutory disclosures, Section 80G URN, Public Trust Registration, NGO Darpan credentials, and audited legal governance framework of Sant Baba Moni Sahib Vriddh Anand Ashram Trust.',
    canonical: '/compliance'
  });

  return (
    <div className="min-h-screen pt-28 pb-20 bg-gradient-to-b from-orange-50/40 via-white to-gray-50 font-sans">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header Badge & Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-amber-100/90 text-amber-950 text-xs font-bold uppercase tracking-wider shadow-xs">
            <Landmark className="w-3.5 h-3.5 text-orange-700" />
            <span>{translateText("Public Trust Transparency & Statutory Governance")}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {translateText("Legal Compliance & 80G Disclosures")}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
            {translateText("Sant Baba Moni Sahib Vriddh Anand Ashram operates under the Maharashtra Public Trusts Act, 1950 and Section 12A/80G of the Indian Income Tax Act, 1961.")}
          </p>
        </div>

        {/* 4 Official Trust Certificates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-white rounded-3xl border-2 border-orange-200 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              {translateText("Public Trust Reg.")}
            </span>
            <div className="font-mono font-extrabold text-base text-gray-900">E-4442 (Pune)</div>
            <p className="text-[11px] text-gray-500 leading-snug">
              {translateText("Registered with Charity Commissioner Office, Pune Region since 2005.")}
            </p>
          </div>

          <div className="p-5 bg-white rounded-3xl border-2 border-emerald-200 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Award className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              {translateText("Income Tax 80G URN")}
            </span>
            <div className="font-mono font-extrabold text-sm sm:text-base text-emerald-800">AAGTS6375Q25PN02</div>
            <p className="text-[11px] text-gray-500 leading-snug">
              {translateText("50% tax exemption for donors under Section 80G(5)(vi) of IT Act, 1961.")}
            </p>
          </div>

          <div className="p-5 bg-white rounded-3xl border-2 border-blue-200 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              {translateText("Permanent Account No.")}
            </span>
            <div className="font-mono font-extrabold text-base text-blue-900">AAGTS6375Q</div>
            <p className="text-[11px] text-gray-500 leading-snug">
              {translateText("Official Permanent Account Number of Sant Baba Moni Sahib Trust.")}
            </p>
          </div>

          <div className="p-5 bg-white rounded-3xl border-2 border-purple-200 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              {translateText("Official 12A Registration")}
            </span>
            <div className="font-mono font-extrabold text-sm sm:text-base text-purple-900">AAGTS6375Q25PN01</div>
            <p className="text-[11px] text-gray-500 leading-snug">
              {translateText("Statutory certificate under Section 12A granting indefinite tax exemption status.")}
            </p>
          </div>
        </div>

        {/* Detailed Compliance Sections */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200/80 shadow-md space-y-8 text-xs sm:text-sm text-gray-700 leading-relaxed">
          
          {/* Section 1: Section 80G Tax Deductions */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">01</span>
              <span>{translateText("Section 80G Tax Exemption & Statutory Receipts")}</span>
            </h2>
            <p>
              {translateText("Sant Baba Monisaheb Vriddh Anand Ashram is recognized under Section 80G(5)(vi) and Section 12A of the Income Tax Act, 1961. Donors who contribute to the ashram are legally entitled to claim a 50% deduction from their taxable income.")}
            </p>
            <div className="p-4 bg-orange-50/70 rounded-2xl border border-orange-100 text-xs text-orange-950 space-y-1.5 font-sans">
              <div className="font-bold flex items-center space-x-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{translateText("Automatic Central Government Form 10BD Annual Filing")}</span>
              </div>
              <p className="text-gray-700">
                {translateText("In compliance with CBDT circulars, all donations received are filed annually with the Income Tax Department on Form 10BD. The official 80G receipt issued by our platform automatically reflects in the donor's Annual Information Statement (AIS) and Form 26AS.")}
              </p>
            </div>
          </section>

          {/* Section 2: Anti-Hacking & Data Protection Shield */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">02</span>
              <span>{translateText("Cyber Security & Anti-Leakage Technical Architecture")}</span>
            </h2>
            <p>
              {translateText("To ensure that non-profit personnel, donors, and resident elders are completely protected from cyber threats, hacking, identity theft, and extortion:")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs space-y-1">
                <strong className="text-gray-900 font-bold block">{translateText("Cryptographic Storage:")}</strong>
                <p className="text-gray-600">{translateText("Donor PAN numbers and telephone records are protected with authenticated AES-256-GCM encryption. Even with direct physical server access, encrypted fields remain indecipherable without the master key.")}</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs space-y-1">
                <strong className="text-gray-900 font-bold block">{translateText("Elder Privacy Air-Gap:")}</strong>
                <p className="text-gray-600">{translateText("Medical dossiers, previous addresses, and family contact details of ashram elders are managed in disconnected offline registries. No medical records exist on public web servers.")}</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs space-y-1">
                <strong className="text-gray-900 font-bold block">{translateText("Tokenized Gateway Only:")}</strong>
                <p className="text-gray-600">{translateText("No bank card, PIN, or CVV ever touches the ashram codebase. All transactions execute strictly through Razorpay PCI-DSS Level 1 servers with HMAC-SHA256 signature verification.")}</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs space-y-1">
                <strong className="text-gray-900 font-bold block">{translateText("Rate Throttling & Bot Defense:")}</strong>
                <p className="text-gray-600">{translateText("Payment endpoints employ IP-based token bucket rate limiting alongside Google reCAPTCHA v3 invisible scoring to repel automated scrapers and card-testing rings.")}</p>
              </div>
            </div>
          </section>

          {/* Section 3: Financial Transparency & Auditing */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">03</span>
              <span>{translateText("Financial Auditing & Annual Governance")}</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-gray-600">
              <li>
                <b>{translateText("Statutory Annual Audit:")}</b> {translateText("The books of accounts of the Trust are audited every financial year by independent certified Chartered Accountants.")}
              </li>
              <li>
                <b>{translateText("Charity Commissioner Filing:")}</b> {translateText("Annual audited balance sheets and income/expenditure statements are submitted to the Office of the Charity Commissioner, Pune Region.")}
              </li>
              <li>
                <b>{translateText("100% Fund Deployment:")}</b> {translateText("General and cause-specific contributions are channeled directly into elder meal rations, prescription geriatric medications, ashram utilities, and building the Lonavala 3rd Old Age Home.")}
              </li>
            </ul>
          </section>

          {/* Section 4: Official Address & Verification Desk */}
          <section className="space-y-3 pt-2 border-t border-gray-100">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">04</span>
              <span>{translateText("Official Registered Headquarters")}</span>
            </h2>
            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 text-xs space-y-2 font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">{translateText("Legal Registered Name")}</span>
                  <strong className="text-gray-900 text-sm">SANT BABA MONISAHEB VRIDDH ANAND ASHRAM</strong>
                </div>
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">{translateText("Public Trust Office")}</span>
                  <span className="text-gray-800">Charity Commissioner, Pune Region (Reg No: E-4442)</span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">{translateText("Physical Ashram Headquarters")}</span>
                  <span className="text-gray-800">Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi Station, Walhekarwadi, Chinchwad, Pune - 411033, Maharashtra, India</span>
                </div>
                <div>
                  <span className="text-gray-400 uppercase font-bold text-[10px] block">{translateText("Official Email & Phones")}</span>
                  <span className="text-gray-800 block">Email: <a href="mailto:sbms2106@gmail.com" className="text-orange-600 font-bold hover:underline">sbms2106@gmail.com</a></span>
                  <span className="font-mono text-gray-800">Phones: +91 7745070544 / 020-27657088</span>
                </div>
              </div>
            </div>
          </section>

        </div>

        {/* Bottom Navigation Links */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-gray-500 pt-2">
          <Link to="/terms" className="hover:text-orange-600 flex items-center space-x-1">
            <span>{t('footer', 'termsOfService') || 'Terms & Conditions'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/privacy" className="hover:text-orange-600 flex items-center space-x-1">
            <span>{t('footer', 'privacyPolicy') || 'Privacy Policy'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/refund-policy" className="hover:text-orange-600 flex items-center space-x-1">
            <span>{translateText("Refund & Cancellation Policy")}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/donate" className="hover:text-orange-600 flex items-center space-x-1">
            <span>{translateText("Donate Online (80G Tax Exemption)")}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </div>
  );
};

export default CompliancePage;
