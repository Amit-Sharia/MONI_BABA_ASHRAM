import React from 'react';
import { 
  RotateCcw, ShieldCheck, Clock, CheckCircle2, 
  AlertCircle, ChevronRight, Mail, Phone, Building2 
} from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export const RefundPolicyPage = () => {
  const { translateText } = useLanguage();
  useSEO({
    title: 'Refund & Cancellation Policy | Sant Baba Moni Sahib Vriddh Anand Ashram',
    description: 'Official donation refund, dispute resolution, and payment cancellation policy of Sant Baba Moni Sahib Vriddh Anand Ashram Trust. 7-day review window for duplicate transactions.',
    canonical: '/refund-policy'
  });

  return (
    <div className="min-h-screen pt-28 pb-20 bg-gradient-to-b from-orange-50/40 via-white to-gray-50 font-sans">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header Badge & Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-blue-100/90 text-blue-900 text-xs font-bold uppercase tracking-wider shadow-xs">
            <RotateCcw className="w-3.5 h-3.5 text-blue-600" />
            <span>{translateText ? translateText('Razorpay Standard Compliance • Transparent Dispute Resolution') : 'Razorpay Standard Compliance • Transparent Dispute Resolution'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {translateText ? translateText('Donation Refund & Cancellation Policy') : 'Donation Refund & Cancellation Policy'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Effective Date: October 2026 • Governing Public Charitable Trust: <b>SANT BABA MONISAHEB VRIDDH ANAND ASHRAM</b> (Reg. No: E-4442 Pune)
          </p>
        </div>

        {/* 3 Steps Dispute Resolution Card */}
        <div className="p-6 rounded-3xl bg-white border border-blue-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center font-bold shrink-0">
              1
            </div>
            <div>
              <strong className="text-gray-900 block font-bold">{translateText ? translateText('Report within 7 Days') : 'Report within 7 Days'}</strong>
              <span className="text-gray-500">{translateText ? translateText('Email us transaction details at sbms2106@gmail.com in case of an accidental or duplicate deduction.') : 'Email us transaction details at sbms2106@gmail.com in case of an accidental or duplicate deduction.'}</span>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
              2
            </div>
            <div>
              <strong className="text-gray-900 block font-bold">{translateText ? translateText('Trust Audit Review') : 'Trust Audit Review'}</strong>
              <span className="text-gray-500">{translateText ? translateText('Our accounts desk verifies the duplicate payment token against Razorpay settlement records.') : 'Our accounts desk verifies the duplicate payment token against Razorpay settlement records.'}</span>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
              3
            </div>
            <div>
              <strong className="text-gray-900 block font-bold">{translateText ? translateText('Reversal in 5-7 Days') : 'Reversal in 5-7 Days'}</strong>
              <span className="text-gray-500">{translateText ? translateText('Approved refunds are credited directly back to the original bank account, card, or UPI VPA.') : 'Approved refunds are credited directly back to the original bank account, card, or UPI VPA.'}</span>
            </div>
          </div>
        </div>

        {/* Content Container */}
        <div className="bg-white p-6 sm:p-12 rounded-3xl shadow-sm border border-gray-200/90 text-gray-700 text-xs sm:text-sm leading-relaxed space-y-8">
          
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">01</span>
              <span>{translateText ? translateText('General Policy on Voluntary Donations') : 'General Policy on Voluntary Donations'}</span>
            </h2>
            <p>
              {translateText ? translateText('Sant Baba Monisaheb Vriddh Anand Ashram is a non-profit humanitarian institution. All donations made through this website are voluntary philanthropic contributions dedicated to elder welfare, nutrition, shelter, and medical seva.') : 'Sant Baba Monisaheb Vriddh Anand Ashram is a non-profit humanitarian institution. All donations made through this website are voluntary philanthropic contributions dedicated to elder welfare, nutrition, shelter, and medical seva.'} 
            </p>
            <p>
              {translateText ? translateText('Because contributions are immediately allocated to the daily food provisions and medical supplies of our 80+ elderly residents, donations are generally non-refundable once processed and receipted.') : 'Because contributions are immediately allocated to the daily food provisions and medical supplies of our 80+ elderly residents, donations are generally non-refundable once processed and receipted.'}
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">02</span>
              <span>{translateText ? translateText('Exceptions & Refund Eligibility') : 'Exceptions & Refund Eligibility'}</span>
            </h2>
            <p>
              {translateText ? translateText('The Trust recognizes that inadvertent banking or technical errors may occasionally occur. A full refund or correction will be processed in the following circumstances:') : 'The Trust recognizes that inadvertent banking or technical errors may occasionally occur. A full refund or correction will be processed in the following circumstances:'}
            </p>
            <ul className="list-disc pl-5 space-y-2 text-gray-600">
              <li>
                <b>{translateText ? translateText('Accidental Duplicate Deductions:') : 'Accidental Duplicate Deductions:'}</b> {translateText ? translateText('If a donor is debited multiple times for a single intended donation due to network lag, gateway timeout, or double-clicking.') : 'If a donor is debited multiple times for a single intended donation due to network lag, gateway timeout, or double-clicking.'}
              </li>
              <li>
                <b>{translateText ? translateText('Erroneous Amount Entry:') : 'Erroneous Amount Entry:'}</b> {translateText ? translateText('If an extra zero or incorrect amount was entered by mistake (e.g. ₹50,000 instead of ₹5,000), provided the discrepancy is reported before the funds have been deployed into monthly elder care rations.') : 'If an extra zero or incorrect amount was entered by mistake (e.g. ₹50,000 instead of ₹5,000), provided the discrepancy is reported before the funds have been deployed into monthly elder care rations.'}
              </li>
              <li>
                <b>{translateText ? translateText('Unauthorized / Fraudulent Card Usage:') : 'Unauthorized / Fraudulent Card Usage:'}</b> {translateText ? translateText('If a payment was made using a compromised card or account without the legitimate cardholder’s authorization, subject to standard bank verification.') : 'If a payment was made using a compromised card or account without the legitimate cardholder’s authorization, subject to standard bank verification.'}
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">03</span>
              <span>{translateText ? translateText('How to Request a Refund / Dispute Resolution') : 'How to Request a Refund / Dispute Resolution'}</span>
            </h2>
            <p>
              {translateText ? translateText('To initiate a refund request, please contact our accounts desk within 7 calendar days of the transaction date with the following details:') : 'To initiate a refund request, please contact our accounts desk within 7 calendar days of the transaction date with the following details:'}
            </p>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-800 space-y-1.5 font-sans">
              <div>1. <b>{translateText ? translateText('Donor Full Name:') : 'Donor Full Name:'}</b> ({translateText ? translateText('As entered during checkout') : 'As entered during checkout'})</div>
              <div>2. <b>{translateText ? translateText('Transaction Date & Exact Amount:') : 'Transaction Date & Exact Amount:'}</b> ({translateText ? translateText('in INR') : 'in INR'})</div>
              <div>3. <b>{translateText ? translateText('Razorpay Payment ID / Reference Number:') : 'Razorpay Payment ID / Reference Number:'}</b> ({translateText ? translateText('e.g. pay_... or Order ID from your bank SMS/receipt') : 'e.g. pay_... or Order ID from your bank SMS/receipt'})</div>
              <div>4. <b>{translateText ? translateText('Reason for Refund Request:') : 'Reason for Refund Request:'}</b> ({translateText ? translateText('Brief explanation') : 'Brief explanation'})</div>
            </div>
            <p className="text-gray-600 pt-1">
              {translateText ? translateText('Please email these details to') : 'Please email these details to'} <a href="mailto:sbms2106@gmail.com" className="text-orange-600 font-bold hover:underline">sbms2106@gmail.com</a> {translateText ? translateText('with the subject line') : 'with the subject line'} <code>"Donation Refund Request - [Payment ID]"</code>.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">04</span>
              <span>{translateText ? translateText('Processing Timeline & Method of Refund') : 'Processing Timeline & Method of Refund'}</span>
            </h2>
            <p>
              {translateText ? translateText('Upon receiving your request:') : 'Upon receiving your request:'}
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-gray-600">
              <li>{translateText ? translateText('Our verification team will review the transaction and respond within 48 business hours.') : 'Our verification team will review the transaction and respond within 48 business hours.'}</li>
              <li>{translateText ? translateText('Once approved, the refund will be initiated via the Razorpay Payment Gateway directly to the original payment source (same bank account, credit/debit card, or UPI app used).') : 'Once approved, the refund will be initiated via the Razorpay Payment Gateway directly to the original payment source (same bank account, credit/debit card, or UPI app used).'}</li>
              <li>{translateText ? translateText('Depending on your issuing bank, the funds typically reflect within 5 to 7 working days.') : 'Depending on your issuing bank, the funds typically reflect within 5 to 7 working days.'}</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">05</span>
              <span>{translateText ? translateText('Impact on Section 80G Tax Certificates') : 'Impact on Section 80G Tax Certificates'}</span>
            </h2>
            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 space-y-1.5">
              <div className="flex items-center space-x-1.5 font-bold">
                <AlertCircle className="w-4 h-4 text-amber-700" />
                <span>{translateText ? translateText('Important Tax Compliance Notice:') : 'Important Tax Compliance Notice:'}</span>
              </div>
              <p>
                {translateText ? translateText('If an 80G tax deduction receipt was issued for a refunded transaction, that specific receipt number will be automatically marked as VOID and CANCELLED in our official registry and excluded from our annual Form 10BD return to the Income Tax Department. The donor must not claim tax benefits against a refunded transaction.') : 'If an 80G tax deduction receipt was issued for a refunded transaction, that specific receipt number will be automatically marked as VOID and CANCELLED in our official registry and excluded from our annual Form 10BD return to the Income Tax Department. The donor must not claim tax benefits against a refunded transaction.'}
              </p>
            </div>
          </section>

          {/* Section 6 */}
          <section className="space-y-3 pt-2 border-t border-gray-100">
            <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center space-x-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-mono text-xs font-extrabold">06</span>
              <span>{translateText ? translateText('Accounts Desk & Helpline') : 'Accounts Desk & Helpline'}</span>
            </h2>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs space-y-1 font-sans">
              <div><b>{translateText ? translateText('Trust Name:') : 'Trust Name:'}</b> {translateText ? translateText('Sant Baba Monisaheb Vriddh Anand Ashram') : 'Sant Baba Monisaheb Vriddh Anand Ashram'}</div>
              <div><b>{translateText ? translateText('Registered Address:') : 'Registered Address:'}</b> {translateText ? translateText('Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi Station, Walhekarwadi, Chinchwad, Pune - 411033') : 'Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi Station, Walhekarwadi, Chinchwad, Pune - 411033'}</div>
              <div><b>{translateText ? translateText('Direct Email:') : 'Direct Email:'}</b> <a href="mailto:sbms2106@gmail.com" className="text-orange-600 font-medium hover:underline">sbms2106@gmail.com</a></div>
              <div><b>{translateText ? translateText('Helpline Phone:') : 'Helpline Phone:'}</b> +91 7745070544 / +91 9172412398 {translateText ? translateText('(9:00 AM to 6:00 PM IST)') : '(9:00 AM to 6:00 PM IST)'}</div>
            </div>
          </section>

        </div>

        {/* Bottom Navigation Links */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-gray-500 pt-2">
          <Link to="/terms" className="hover:text-orange-600 flex items-center space-x-1">
            <span>{translateText ? translateText('Terms & Conditions') : 'Terms & Conditions'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/privacy" className="hover:text-orange-600 flex items-center space-x-1">
            <span>{translateText ? translateText('Privacy Policy') : 'Privacy Policy'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/shipping-policy" className="hover:text-orange-600 flex items-center space-x-1">
            <span>{translateText ? translateText('Shipping & Delivery Policy') : 'Shipping & Delivery Policy'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <span>•</span>
          <Link to="/compliance" className="hover:text-orange-600 flex items-center space-x-1">
            <span>{translateText ? translateText('Trust Legal & 80G Disclosures') : 'Trust Legal & 80G Disclosures'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </div>
    </div>
  );
};

export default RefundPolicyPage;
