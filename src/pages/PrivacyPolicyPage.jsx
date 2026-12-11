import React from 'react';
import { 
  ShieldCheck, Lock, Eye, Server, Database, CheckCircle2, 
  AlertCircle, ChevronRight, FileText, UserCheck, ShieldAlert 
} from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export const PrivacyPolicyPage = () => {
  const { translateText } = useLanguage();
  useSEO({
    title: 'Privacy Policy & Data Protection | Sant Baba Moni Sahib Vriddh Anand Ashram',
    description: 'Privacy Policy and donor data protection commitment of Sant Baba Moni Sahib Vriddh Anand Ashram Trust. Bank-grade AES-256 encryption, zero data selling, and strict elder privacy safeguards.',
    canonical: '/privacy'
  });

  return (
    <div className="min-h-screen pt-28 pb-20 bg-gradient-to-b from-orange-50/40 via-white to-gray-50 font-sans">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header Badge & Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-100/90 text-emerald-900 text-xs font-bold uppercase tracking-wider shadow-xs">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>{translateText ? translateText('DPDP Act 2023 Compliant • Bank-Grade 256-Bit Encryption') : 'DPDP Act 2023 Compliant • Bank-Grade 256-Bit Encryption'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {translateText ? translateText('Privacy Policy & Data Security') : 'Privacy Policy & Data Security'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Last Updated: October 2026 • Official Trust: <b>SANT BABA MONISAHEB VRIDDH ANAND ASHRAM</b> (PAN: AAGTS6375Q)
          </p>
        </div>

        {/* Security Highlights Banner */}
        <div className="p-6 rounded-3xl bg-white border border-emerald-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="flex items-start space-x-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-gray-900 block font-bold">{translateText ? translateText("AES-256 Encryption") : "AES-256 Encryption"}</strong>
              <span className="text-gray-500">{translateText ? translateText("All donor PANs and sensitive identifiers are encrypted at rest with military-grade AES-256-GCM.") : "All donor PANs and sensitive identifiers are encrypted at rest with military-grade AES-256-GCM."}</span>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-gray-900 block font-bold">{translateText ? translateText("Elder Data Air-Gapping") : "Elder Data Air-Gapping"}</strong>
              <span className="text-gray-500">{translateText ? translateText("Senior residents' personal files and medical records are stored strictly offline and never exposed on the web.") : "Senior residents' personal files and medical records are stored strictly offline and never exposed on the web."}</span>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-gray-900 block font-bold">{translateText ? translateText("Zero Data Selling") : "Zero Data Selling"}</strong>
              <span className="text-gray-500">{translateText ? translateText("We never sell, rent, monetize, or trade your personal information to any third party under any circumstances.") : "We never sell, rent, monetize, or trade your personal information to any third party under any circumstances."}</span>
            </div>
          </div>
        </div>

        {/* Content Container */}
        <div className="bg-white p-6 sm:p-12 rounded-3xl shadow-sm border border-gray-200/90 text-gray-700 text-xs sm:text-sm leading-relaxed space-y-8">
          
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">01</span>
              <span>{translateText ? translateText("Information We Collect & Statutory Purpose") : "Information We Collect & Statutory Purpose"}</span>
            </h2>
            <p>
              {translateText ? translateText("When you interact with our platform (making a donation, applying for elder admission, submitting volunteer applications, or contacting the ashram), we collect only the necessary information required by law and for operational care:") : "When you interact with our platform (making a donation, applying for elder admission, submitting volunteer applications, or contacting the ashram), we collect only the necessary information required by law and for operational care:"}
            </p>
            <div className="space-y-2.5 pt-1">
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <span className="font-bold text-gray-900 block">{translateText ? translateText("A. Mandatory 80G Donor Details:") : "A. Mandatory 80G Donor Details:"}</span>
                <p className="text-gray-600">
                  {translateText ? translateText("Full Name, Email Address, 10-digit Mobile Number, Permanent Account Number (PAN), and Residential/Postal Address. (Required by the Central Board of Direct Taxes (CBDT) under Section 80G and Rule 18AB for generating official Form 10BE tax certificates).") : "Full Name, Email Address, 10-digit Mobile Number, Permanent Account Number (PAN), and Residential/Postal Address. (Required by the Central Board of Direct Taxes (CBDT) under Section 80G and Rule 18AB for generating official Form 10BE tax certificates)."}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <span className="font-bold text-gray-900 block">{translateText ? translateText("B. Elder Admission & Volunteer Inquiries:") : "B. Elder Admission & Volunteer Inquiries:"}</span>
                <p className="text-gray-600">
                  {translateText ? translateText("Applicant contact details, medical summary, emergency contacts, and volunteer preferences.") : "Applicant contact details, medical summary, emergency contacts, and volunteer preferences."}
                </p>
              </div>
            </div>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">02</span>
              <span>{translateText ? translateText("How We Protect Against Data Leaks & Hacking") : "How We Protect Against Data Leaks & Hacking"}</span>
            </h2>
            <p>
              {translateText ? translateText("We implement comprehensive technical and organizational controls to safeguard every piece of data:") : "We implement comprehensive technical and organizational controls to safeguard every piece of data:"}
            </p>
            <ul className="list-disc pl-5 space-y-2 text-gray-600">
              <li>
                <b>{translateText ? translateText("Cryptographic Encryption:") : "Cryptographic Encryption:"}</b> {translateText ? translateText("Sensitive data elements (including PAN card numbers and phone numbers) are encrypted in our SQLite database using AES-256-GCM authenticated encryption before being saved to persistent storage.") : "Sensitive data elements (including PAN card numbers and phone numbers) are encrypted in our SQLite database using AES-256-GCM authenticated encryption before being saved to persistent storage."}
              </li>
              <li>
                <b>{translateText ? translateText("Masked Public Disclosures:") : "Masked Public Disclosures:"}</b> {translateText ? translateText("Any public recognition or donor wall only displays anonymized / masked identifiers (e.g. Ramesh S.) to prevent phishing or identity impersonation.") : "Any public recognition or donor wall only displays anonymized / masked identifiers (e.g. Ramesh S.) to prevent phishing or identity impersonation."}
              </li>
              <li>
                <b>{translateText ? translateText("PCI-DSS Compliant Payment Tokenization:") : "PCI-DSS Compliant Payment Tokenization:"}</b> {translateText ? translateText("All card and netbanking transactions are handled directly within Razorpay's isolated secure sandbox. Our servers never touch, view, or record your financial credentials.") : "All card and netbanking transactions are handled directly within Razorpay's isolated secure sandbox. Our servers never touch, view, or record your financial credentials."}
              </li>
              <li>
                <b>{translateText ? translateText("Rate Limiting & Anti-Scraping Protection:") : "Rate Limiting & Anti-Scraping Protection:"}</b> {translateText ? translateText("Server endpoints enforce strict request throttling, reCAPTCHA v3 bot protection, and automated intrusion monitoring to prevent denial-of-service and unauthorized automated scraping.") : "Server endpoints enforce strict request throttling, reCAPTCHA v3 bot protection, and automated intrusion monitoring to prevent denial-of-service and unauthorized automated scraping."}
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">03</span>
              <span>{translateText ? translateText("Strict Resident Elder Confidentiality") : "Strict Resident Elder Confidentiality"}</span>
            </h2>
            <p>
              {translateText ? translateText("Sant Baba Monisaheb Vriddh Anand Ashram adheres to a zero-compromise dignity standard for its 80+ elderly residents. Personal background histories, previous distress records, family dispute details, and medical charts are strictly classified as confidential. These records are never uploaded to public servers or shared with marketing partners.") : "Sant Baba Monisaheb Vriddh Anand Ashram adheres to a zero-compromise dignity standard for its 80+ elderly residents. Personal background histories, previous distress records, family dispute details, and medical charts are strictly classified as confidential. These records are never uploaded to public servers or shared with marketing partners."}
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">04</span>
              <span>{translateText ? translateText("Data Retention & Statutory Audits") : "Data Retention & Statutory Audits"}</span>
            </h2>
            <p>
              {translateText ? translateText("Donation records and Section 80G tax receipts are retained for a minimum of 7 statutory financial years in accordance with Section 44AA of the Indian Income Tax Act, 1961 for annual audit by registered Chartered Accountants and regulatory submission to the Charity Commissioner, Pune.") : "Donation records and Section 80G tax receipts are retained for a minimum of 7 statutory financial years in accordance with Section 44AA of the Indian Income Tax Act, 1961 for annual audit by registered Chartered Accountants and regulatory submission to the Charity Commissioner, Pune."}
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">05</span>
              <span>{translateText ? translateText("Your Rights under Digital Personal Data Protection (DPDP)") : "Your Rights under Digital Personal Data Protection (DPDP)"}</span>
            </h2>
            <p>
              {translateText ? translateText("Donors and platform users maintain the right to:") : "Donors and platform users maintain the right to:"}
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-gray-600">
              <li>{translateText ? translateText("Request an electronic copy of all 80G donation receipts issued under their PAN.") : "Request an electronic copy of all 80G donation receipts issued under their PAN."}</li>
              <li>{translateText ? translateText("Request correction or updating of postal address or communication preferences.") : "Request correction or updating of postal address or communication preferences."}</li>
              <li>{translateText ? translateText("Opt out of non-transactional email newsletters or annual reports at any time.") : "Opt out of non-transactional email newsletters or annual reports at any time."}</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3 pt-2 border-t border-gray-100">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">06</span>
              <span>{translateText ? translateText("Data Protection Officer & Privacy Inquiries") : "Data Protection Officer & Privacy Inquiries"}</span>
            </h2>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1 font-sans">
              <div><b>{translateText ? translateText("Trust Administrator & Data Custodian:") : "Trust Administrator & Data Custodian:"}</b> Gautam Bhagwan Bhagat</div>
              <div><b>{translateText ? translateText("Registered Office:") : "Registered Office:"}</b> {translateText ? translateText("Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi Station, Walhekarwadi, Chinchwad, Pune - 411033") : "Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi Station, Walhekarwadi, Chinchwad, Pune - 411033"}</div>
              <div><b>{translateText ? translateText("Privacy Grievance Email:") : "Privacy Grievance Email:"}</b> <a href="mailto:sbms2106@gmail.com" className="text-orange-600 font-medium hover:underline">sbms2106@gmail.com</a></div>
              <div><b>{translateText ? translateText("Helpline:") : "Helpline:"}</b> +91 7745070544 / +91 9172412398</div>
            </div>
          </section>

        </div>

        {/* Bottom Navigation Links */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-gray-500 pt-2">
          <Link to="/terms" className="hover:text-orange-600 flex items-center space-x-1">
            <span>Terms & Conditions</span>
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

export default PrivacyPolicyPage;
