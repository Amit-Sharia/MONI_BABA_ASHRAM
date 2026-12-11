import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Heart, ShieldCheck, Search, Download, Printer, Copy, Check, 
  RefreshCw, AlertCircle, Sparkles, ArrowDown
} from 'lucide-react';
import { RazorpayCheckoutSection } from '../components/donate/RazorpayCheckoutSection.jsx';
import { WhyDonateSection } from '../components/donate/WhyDonateSection.jsx';
import { TaxBenefitGuide } from '../components/donate/TaxBenefitInfoModal.jsx';
import { download80GReceiptPDF } from '../utils/generate80GReceipt.js';
import { BENEFICIARY_NAME } from '../config/bankDetails.js';
import { useSEO } from '../hooks/useSEO';
import { useLanguage } from '../context/LanguageContext';
import { donationsApi } from '../api/client';
import { formatINR } from '../utils/format.js';
import logo from '../assets/logo.webp';
import { AnnadaanModal } from '../components/common/AnnadaanModal.jsx';
import { KindnessTicker } from '../components/common/KindnessTicker.jsx';
import { ArrowRight } from 'lucide-react';

export const DonatePage = ({ showToast }) => {
  const { t, translateText } = useLanguage();
  useSEO({
    title: 'Donate & 80G Tax Exemption | Sant Baba Moni Sahib Vriddh Anand Ashram',
    description: 'Support senior citizens with nutrition, medical care, and dignified shelter. 100% tax-deductible under Section 80G via Razorpay with instant Form 10BE PDF receipt.',
    canonical: '/donate',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const urlReceiptParam = searchParams.get('receipt');

  // Search & Verification State
  const [searchQuery, setSearchQuery] = useState(urlReceiptParam || '');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedResult, setVerifiedResult] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [showAnnadaanModal, setShowAnnadaanModal] = useState(false);

  const verifySectionRef = useRef(null);
  const donateSectionRef = useRef(null);

  const handleVerifyReceipt = async (queryToSearch) => {
    const q = (queryToSearch || searchQuery || '').trim();
    if (!q) {
      setVerifyError('Please enter a receipt number (e.g. VA-202609-49133 or SBMS/80G/...) or Bank Reference.');
      return;
    }

    setIsVerifying(true);
    setVerifyError('');
    setVerifiedResult(null);

    try {
      const res = await donationsApi.verifyReceipt(q);
      if (res && res.found && res.donation) {
        setVerifiedResult(res.donation);
        setSearchParams({ receipt: res.donation.receipt_no });
        verifySectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      } else {
        setVerifyError(`No donation record found for ${q}. Please check the number or contact the Ashram.`);
      }
    } catch (err) {
      const msg = err.message || '';
      if (msg.toLowerCase().includes('too many') || msg.includes('429')) {
        setVerifyError('Verification limit reached. Please wait a few moments before trying again.');
      } else {
        setVerifyError(msg || `No donation record found for ${q}. Please check the receipt number or contact the Ashram.`);
      }
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    if (urlReceiptParam) {
      handleVerifyReceipt(urlReceiptParam);
    }
  }, [urlReceiptParam]);

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    showToast?.(`${label} copied to clipboard!`, 'info');
    setTimeout(() => setCopiedKey(''), 3000);
  };

  const scrollToDonate = () => {
    donateSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToVerify = () => {
    verifySectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="pt-24 sm:pt-28 pb-16 bg-[#faf8f5] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">

        {/* 1. Header Banner */}
        <div className="text-center max-w-2xl mx-auto space-y-3.5">
          <div className="inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full bg-orange-100 text-orange-900 text-xs font-bold border border-orange-200 shadow-2xs">
            <Heart className="w-3.5 h-3.5 fill-current text-rose-500" />
            <span>Sant Baba Monisaheb Vriddh Anand Ashram Trust</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {t('donate', 'title') || 'Support Our Elders With Your Contribution'}
          </h1>
          <p className="text-gray-600 text-xs sm:text-sm leading-relaxed max-w-xl mx-auto">
            {t('donate', 'subtitle') || '100% of your voluntary contribution directly funds daily nutrition, doctor visits, medicines, and dignified shelter for 80+ elderly residents in Akurdi & Lonavala.'}
          </p>

          {/* Quick Jump Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={scrollToDonate}
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <Heart className="w-3.5 h-3.5 fill-current text-rose-200" />
              <span>{t('donate', 'makeContribution') || 'Make a Contribution'}</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={scrollToVerify}
              className="px-4 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-800 text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
            >
              <Search className="w-3.5 h-3.5 text-orange-600" />
              <span>{t('donate', 'verifyExisting') || 'Verify Existing Receipt / Token'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAnnadaanModal(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <span>{translateText ? translateText('🥣 Sponsor a Meal (Annadaan / Tithi Daan)') : '🥣 Sponsor a Meal (Annadaan / Tithi Daan)'}</span>
            </button>
          </div>
        </div>

        {/* Live Kindness Wall & Seva Marquee */}
        <KindnessTicker />

        {/* Annadaan / Tithi Daan Highlight Card */}
        <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 p-5 sm:p-6 rounded-3xl border border-orange-200/80 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-600 text-white flex items-center justify-center text-2xl shrink-0 shadow-md">
              🍛
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-base sm:text-lg text-gray-900 font-serif-display">
                  {translateText ? translateText('Sponsor a Meal (Annadaan / Tithi Daan Seva)') : 'Sponsor a Meal (Annadaan / Tithi Daan Seva)'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-extrabold uppercase">
                  {translateText ? translateText('Punya Seva') : 'Punya Seva'}
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1 max-w-xl">
                {translateText ? translateText('Feed 80+ elderly residents on birthdays, wedding anniversaries, or in loving remembrance of departed elders (Punya Tithi). Eligible for 50% 80G tax exemption.') : 'Feed 80+ elderly residents on birthdays, wedding anniversaries, or in loving remembrance of departed elders (Punya Tithi). Eligible for 50% 80G tax exemption.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAnnadaanModal(true)}
            className="w-full md:w-auto px-5 py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-md transition-all shrink-0 cursor-pointer flex items-center justify-center space-x-2"
          >
            <span>{translateText ? translateText('Book Annadaan Date') : 'Book Annadaan Date'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <TaxBenefitGuide />

        {/* 2. Unified Razorpay Online Contribution Form */}
        <div ref={donateSectionRef} className="scroll-mt-28">
          <RazorpayCheckoutSection 
            showToast={showToast} 
            onReceiptVerified={(don) => {
              setVerifiedResult(don);
              handleVerifyReceipt(don.receipt_80g_no || don.receipt_no);
            }} 
          />
        </div>

        {/* 3. Why Donate & Transparent Seva Breakdown */}
        <WhyDonateSection onDonateClick={scrollToDonate} />

        {/* 4. Public 80G Tax Receipt Verification & Lookup Box */}
        <div ref={verifySectionRef} className="bg-white rounded-3xl p-6 sm:p-8 border border-orange-200/80 shadow-md space-y-6 scroll-mt-28">
          <div className="border-b border-gray-100 pb-4">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base sm:text-lg font-bold text-gray-900 font-serif-display">
                {t('donate', 'quickVerifyTitle') || 'Check Contribution & Verify Receipt'}
              </h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {t('donate', 'quickVerifySub') || 'Enter your Receipt Number (e.g. VA-202609-49133 or SBMS/80G/...) or Payment Reference:'}
            </p>
          </div>

          {/* Search Bar Input */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleVerifyReceipt(); }}
            className="flex flex-col sm:flex-row gap-2.5 max-w-2xl"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("donate", "quickVerifyPlaceholder") || "Enter Receipt No. or Payment Reference"}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:outline-hidden focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-xs sm:text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={isVerifying}
              className="px-6 py-3 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center space-x-1.5 shadow-sm cursor-pointer shrink-0"
            >
              {isVerifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('donate', 'verifyReceiptBtn') || 'Verify Receipt'}</span>
                </>
              )}
            </button>
          </form>

          {/* Error Message */}
          {verifyError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center space-x-2 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{verifyError}</span>
            </div>
          )}

          {/* Verified Result Card */}
          {verifiedResult && (
            <div id="verified-receipt-section" className="printable-receipt-card border-2 border-emerald-300 rounded-3xl p-6 bg-[#fffdfa] shadow-md space-y-5 scroll-mt-24">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-orange-100">
                <div className="flex items-center space-x-3">
                  <img loading="lazy" decoding="async" src={logo} alt="Sant Baba Monisaheb Vriddh Anand Ashram" className="h-10 sm:h-12 w-auto" />
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm sm:text-base font-serif-display">
                      {verifiedResult.beneficiary_name || BENEFICIARY_NAME}
                    </h3>
                    <p className="text-[11px] text-gray-500">Official Trust Donation Acknowledgement & 80G Tax Exemption</p>
                  </div>
                </div>

                <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold uppercase">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified by Gateway</span>
                </div>
              </div>

              {/* Data Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-white rounded-xl border border-gray-100">
                  <span className="text-stone-700 text-[10px] uppercase font-bold tracking-wider block">Receipt No</span>
                  <span className="font-mono font-bold text-gray-900">{verifiedResult.receipt_no}</span>
                </div>

                {verifiedResult.receipt_80g_no && (
                  <div className="p-3 bg-white rounded-xl border border-gray-100">
                    <span className="text-stone-700 text-[10px] uppercase font-bold tracking-wider block">80G Receipt Number</span>
                    <span className="font-mono font-bold text-emerald-800">{verifiedResult.receipt_80g_no}</span>
                  </div>
                )}

                <div className="p-3 bg-white rounded-xl border border-gray-100">
                  <span className="text-stone-700 text-[10px] uppercase font-bold tracking-wider block">Contribution Amount</span>
                  <span className="font-extrabold text-orange-600 text-sm">₹{formatINR(verifiedResult.amount)}</span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-gray-100">
                  <span className="text-stone-700 text-[10px] uppercase font-bold tracking-wider block">Donor Name</span>
                  <span className="font-bold text-gray-800">{verifiedResult.donor_name}</span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-gray-100">
                  <span className="text-stone-700 text-[10px] uppercase font-bold tracking-wider block">Dedicated Purpose</span>
                  <span className="font-medium text-gray-700">{verifiedResult.category}</span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-gray-100">
                  <span className="text-stone-700 text-[10px] uppercase font-bold tracking-wider block">Tax Exemption URN</span>
                  <span className="font-mono font-bold text-emerald-700">AAGTS6375Q25PN02</span>
                </div>

                {verifiedResult.payment_reference && (
                  <div className="p-3 bg-white rounded-xl border border-gray-100 sm:col-span-2">
                    <span className="text-stone-700 text-[10px] uppercase font-bold tracking-wider block">Payment Reference ID</span>
                    <span className="font-mono font-semibold text-gray-800">{verifiedResult.payment_reference}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap gap-2.5 border-t border-orange-100">
                <button
                  type="button"
                  onClick={() => download80GReceiptPDF(verifiedResult)}
                  className="flex-1 py-3 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('donate', 'downloadPdf') || 'Download Official 80G Receipt (PDF)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-5 py-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>{t('donate', 'printReceipt') || 'Print'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => copyToClipboard(window.location.href, 'Verification Link')}
                  className="px-5 py-3 bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs"
                >
                  {copiedKey === 'Verification Link' ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  <span>{t('donate', 'shareLink') || 'Share Link'}</span>
                </button>
              </div>

            </div>
          )}
        </div>

      </div>
      <AnnadaanModal isOpen={showAnnadaanModal} onClose={() => setShowAnnadaanModal(false)} />
    </div>
  );
};

export default DonatePage;
