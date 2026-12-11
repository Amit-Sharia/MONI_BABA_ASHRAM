import React from "react";
import { 
  Truck, ShieldCheck, Mail, Clock, Download, FileText, 
  CheckCircle2, ChevronRight, AlertCircle, Building2, Phone 
} from "lucide-react";
import { useSEO } from "../hooks/useSEO";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export const ShippingPolicyPage = () => {
  const { translateText } = useLanguage();
  useSEO({
    title: "Shipping & Delivery Policy | Sant Baba Moni Sahib Vriddh Anand Ashram",
    description: "Official Service Fulfillment and Digital Receipt Delivery Policy of Sant Baba Moni Sahib Vriddh Anand Ashram Trust. Instant 80G tax exemption receipt delivery via email and PDF download.",
    canonical: "/shipping-policy"
  });

  const tr = (text) => (translateText ? translateText(text) : text);

  return (
    <div className="min-h-screen pt-28 pb-20 bg-gradient-to-b from-orange-50/40 via-white to-gray-50 font-sans">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header Badge & Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-950 text-xs font-bold uppercase tracking-wider shadow-xs">
            <Truck className="w-3.5 h-3.5 text-emerald-700" />
            <span>{tr("Razorpay Standard Compliance • Digital Fulfillment Policy")}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {tr("Shipping & Delivery Policy")}
          </h1>
          <p className="text-xs sm:text-sm text-gray-700 max-w-2xl mx-auto leading-relaxed">
            {tr("Effective Date: October 2026 • Governing Public Charitable Trust: SANT BABA MONISAHEB VRIDDH ANAND ASHRAM (Reg. No: E-4442 Pune)")}
          </p>
        </div>

        {/* Quick Summary Credentials Banner */}
        <div className="p-5 rounded-2xl bg-white border border-emerald-200/80 shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs">
          <div className="border-r border-gray-100 last:border-0 pr-2">
            <span className="text-gray-600 block font-bold">{tr("Nature of Fulfillment")}</span>
            <span className="font-bold text-gray-900">{tr("100% Digital Delivery")}</span>
          </div>
          <div className="border-r border-gray-100 last:border-0 pr-2">
            <span className="text-gray-600 block font-bold">{tr("Delivery Timeline")}</span>
            <span className="font-bold text-emerald-800">{tr("Instant (0–10 mins)")}</span>
          </div>
          <div className="border-r border-gray-100 last:border-0 pr-2">
            <span className="text-gray-600 block font-bold">{tr("Delivery Channel")}</span>
            <span className="font-bold text-gray-900">{tr("Email & Instant PDF")}</span>
          </div>
          <div>
            <span className="text-gray-600 block font-bold">{tr("Physical Shipping Fee")}</span>
            <span className="font-bold text-gray-900">{tr("₹0 (No Physical Goods)")}</span>
          </div>
        </div>

        {/* Content Container */}
        <div className="bg-white p-6 sm:p-12 rounded-3xl shadow-sm border border-gray-200 text-gray-800 text-xs sm:text-sm leading-relaxed space-y-8">
          
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center font-mono text-xs font-extrabold">01</span>
              <span>{tr("Non-Commercial Charitable Operations")}</span>
            </h2>
            <p className="text-gray-700">
              {tr("Sant Baba Monisaheb Vriddh Anand Ashram is a non-profit Public Charitable Trust registered under the Maharashtra Public Trusts Act (Registration No: E-4442 Pune). We operate elderly sanctuaries in Akurdi, Pune and Kalhat, Maval, providing shelter, geriatric healthcare, nutritional meals, and dignified care to abandoned and destitute senior citizens.")}
            </p>
            <p className="font-medium text-gray-900 bg-orange-50/80 p-3.5 rounded-xl border border-orange-200">
              📌 <b>{tr("Important Clarification:")}</b> {tr("We do not sell, stock, or distribute tangible physical commercial products or merchandise. Consequently, no physical freight shipping or parcel delivery is involved.")}
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center font-mono text-xs font-extrabold">02</span>
              <span>{tr("Digital Service Fulfillment & Receipt Delivery")}</span>
            </h2>
            <p className="text-gray-700">
              {tr("When a donor makes a voluntary contribution through our secure Razorpay payment gateway, service delivery is fulfilled electronically as detailed below:")}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                <div className="flex items-center space-x-2 text-emerald-800 font-bold">
                  <Download className="w-4 h-4 text-emerald-700" />
                  <span>{tr("1. Instant On-Screen PDF Download")}</span>
                </div>
                <p className="text-xs text-gray-700">
                  {tr("Immediately upon transaction confirmation by Razorpay, the donor is shown an official verified receipt card with a one-click button to download the Section 80G Tax Exemption Receipt (PDF) with Trust stamp and digital signature.")}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                <div className="flex items-center space-x-2 text-orange-800 font-bold">
                  <Mail className="w-4 h-4 text-orange-700" />
                  <span>{tr("2. Electronic Email Dispatch")}</span>
                </div>
                <p className="text-xs text-gray-700">
                  {tr("An automated email containing the payment confirmation token, donor acknowledgement letter, and receipt number is transmitted to the donor's provided email address within")} <b>{tr("5 to 10 minutes")}</b> {tr("of payment completion.")}
                </p>
              </div>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center font-mono text-xs font-extrabold">03</span>
              <span>{tr("Delivery Timeline & Processing Window")}</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-gray-700">
              <li>
                <b>{tr("Digital Receipt Timeline:")}</b> {tr("Instantaneous upon payment authorization (maximum 24 hours in rare cases of inter-bank network delays).")}
              </li>
              <li>
                <b>{tr("Annual Form 10BE Certificate:")}</b> {tr("As mandated by the Income Tax Department of India, the consolidated annual Donation Certificate (Form 10BE) is generated and dispatched to all eligible donors via email following our annual CBDT filing (prior to May 31st of each assessment year).")}
              </li>
              <li>
                <b>{tr("Delivery Charges:")}</b> {tr("There are strictly zero shipping charges, courier fees, or fulfillment handling costs applicable to donors.")}
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center font-mono text-xs font-extrabold">04</span>
              <span>{tr("Non-Receipt of Digital Delivery & Resolution Desk")}</span>
            </h2>
            <p className="text-gray-700">
              {tr("In the unlikely event that a donor does not receive their digital donation receipt within 24 hours due to an email typographical error, spam filtering, or network timeout:")}
            </p>
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-950 space-y-2">
              <p className="font-bold flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700" />
                <span>{tr("Self-Service Digital Verification Tool:")}</span>
              </p>
              <p>
                {tr("Donors can visit our")} <Link to="/donate" className="text-orange-700 underline font-bold">{tr("Donate & Verification Portal")}</Link> {tr("and enter their payment reference ID or registered phone number to instantly retrieve and re-download their official stamped PDF receipt at any time.")}
              </p>
            </div>
          </section>

          {/* Section 5: Grievance Desk */}
          <section className="space-y-3 pt-2 border-t border-gray-200">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center font-mono text-xs font-extrabold">05</span>
              <span>{tr("Contact for Delivery & Fulfillment Assistance")}</span>
            </h2>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1.5 text-gray-800">
              <div><b>{tr("Grievance Officer:")}</b> {tr("Gautam Bhagwan Bhagat (Trust Administrator)")}</div>
              <div><b>{tr("Registered Entity:")}</b> {tr("Sant Baba Monisaheb Vriddh Anand Ashram Trust (Reg. No: E-4442 Pune)")}</div>
              <div><b>{tr("Trust Headquarters:")}</b> {tr("Shri Sai Society, Gurudwara Colony, Nigdi, Pimpri-Chinchwad, Pune - 411033, Maharashtra, India")}</div>
              <div><b>{tr("Official Support Email:")}</b> <a href="mailto:sbms2106@gmail.com" className="text-orange-700 font-bold hover:underline">sbms2106@gmail.com</a></div>
              <div><b>{tr("Helpline Numbers:")}</b> <span className="font-mono font-bold">+91 7745070544 / +91 9172412398</span> {tr("(Mon–Sun: 8:00 AM – 7:00 PM IST)")}</div>
            </div>
          </section>

        </div>

        {/* Bottom Navigation Links */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-gray-700 pt-2">
          <Link to="/terms" className="hover:text-orange-700 flex items-center space-x-1">
            <span>{tr("Terms of Service")}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/privacy" className="hover:text-orange-700 flex items-center space-x-1">
            <span>{tr("Privacy Policy")}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/refund-policy" className="hover:text-orange-700 flex items-center space-x-1">
            <span>{tr("Refund & Cancellation Policy")}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/compliance" className="hover:text-orange-700 flex items-center space-x-1">
            <span>{tr("80G Tax Exemption & Compliance")}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </div>
  );
};

export default ShippingPolicyPage;
