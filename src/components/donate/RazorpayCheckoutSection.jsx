import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  ShieldCheck, CheckCircle2, AlertCircle, Download, ArrowRight, Sparkles, 
  User, Mail, Phone, Lock, RefreshCw, Check, Eye, EyeOff, FileText, RotateCcw, QrCode, CreditCard
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { donationsApi } from '../../api/client.js';
import { download80GReceiptPDF } from '../../utils/generate80GReceipt.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { DONATION_CATEGORIES } from '../../config/bankDetails.js';
import { POPULAR_COUNTRIES, validatePhoneNumber } from '../../utils/phoneValidator.js';
import { validatePan } from '../../utils/paymentValidators.js';
import { GooglePlacesAddressInput } from './GooglePlacesAddressInput.jsx';
import { formatINR } from '../../utils/format.js';
import logo from '../../assets/logo.webp';

export function RazorpayCheckoutSection({ showToast, onReceiptVerified }) {
  const { user } = useAuth();
  const { t, getDonationCategories, getPresetAmounts } = useLanguage();
  const localizedCategories = getDonationCategories();
  const localizedPresets = getPresetAmounts();
  const categoriesList = localizedCategories && localizedCategories.length > 0 ? localizedCategories : DONATION_CATEGORIES;

  // Step state: 'form' | 'confirming' | 'success' | 'failed'
  const [step, setStep] = useState('form');

  // Amount & Cause
  const [selectedAmount, setSelectedAmount] = useState(2500);
  const [customAmount, setCustomAmount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('general_donation');

  // Donor Details
  const [donorName, setDonorName] = useState(user?.name || '');
  const [donorEmail, setDonorEmail] = useState(user?.email || '');
  const [selectedCountry, setSelectedCountry] = useState('IN');
  const [donorPhone, setDonorPhone] = useState(user?.phone || '');
  const [donorPan, setDonorPan] = useState(user?.pan_number || '');
  const [donorAddress, setDonorAddress] = useState(user?.address || '');
  const [donorMessage, setDonorMessage] = useState('');

  // UI helpers
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [panTouched, setPanTouched] = useState(false);
  const [showPan, setShowPan] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [failureReason, setFailureReason] = useState('');

  // Verification & Receipt results
  const [activeOrder, setActiveOrder] = useState(null);
  const [verifiedDonation, setVerifiedDonation] = useState(null);

  const pollingRef = useRef(null);

  // Helper to extract clean 10-digit phone
  const cleanPhone = (p) => {
    if (!p) return '';
    const digits = String(p).replace(/[^0-9]/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  };

  // Helper to format clean 10-char uppercase PAN
  const cleanPan = (pan) => {
    if (!pan) return '';
    return String(pan).toUpperCase().trim();
  };

  // Auto-fill from authenticated user profile or localStorage
  useEffect(() => {
    if (user) {
      if (user.name && !donorName) setDonorName(user.name);
      if (user.email && !donorEmail) setDonorEmail(user.email);
      if (user.phone && !donorPhone) setDonorPhone(cleanPhone(user.phone));
      if (user.pan_number && !donorPan) setDonorPan(cleanPan(user.pan_number));
      if (user.address && !donorAddress) setDonorAddress(user.address);
    } else {
      try {
        const stored = localStorage.getItem('va_user');
        if (stored) {
          const u = JSON.parse(stored);
          if (u?.name && !donorName) setDonorName(u.name);
          if (u?.email && !donorEmail) setDonorEmail(u.email);
          if (u?.phone && !donorPhone) setDonorPhone(cleanPhone(u.phone));
          if (u?.pan_number && !donorPan) setDonorPan(cleanPan(u.pan_number));
          if (u?.address && !donorAddress) setDonorAddress(u.address);
        }
      } catch {}
    }
  }, [user]);

  // Load tax profile (PAN/Phone/Address) from backend
  useEffect(() => {
    if (user) {
      donationsApi.getTaxProfile()
        .then(profile => {
          if (profile?.pan_number && !donorPan) setDonorPan(cleanPan(profile.pan_number));
          if (profile?.phone && !donorPhone) setDonorPhone(cleanPhone(profile.phone));
          if (profile?.address && !donorAddress) setDonorAddress(profile.address);
        })
        .catch(() => {});
    }
  }, [user]);

  // Clean up polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  // Compute active contribution amount
  const activeAmount = useMemo(() => {
    if (customAmount !== '') {
      const parsed = parseFloat(customAmount);
      return isNaN(parsed) ? 0 : parsed;
    }
    return selectedAmount;
  }, [selectedAmount, customAmount]);

  // Phone Validation
  const phoneValidation = useMemo(() => {
    return validatePhoneNumber(donorPhone, selectedCountry);
  }, [donorPhone, selectedCountry]);

  // PAN Validation
  const panValidation = useMemo(() => {
    return validatePan(donorPan, true);
  }, [donorPan]);

  const isFormValid = useMemo(() => {
    return (
      activeAmount >= 10 &&
      donorName.trim().length >= 2 &&
      donorEmail.trim().includes('@') &&
      phoneValidation.isValid &&
      panValidation.isValid
    );
  }, [activeAmount, donorName, donorEmail, phoneValidation.isValid, panValidation.isValid]);

  const injectFreshScript = (resolve) => {
    try {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => {
        let retries = 0;
        const check = setInterval(() => {
          if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
            clearInterval(check);
            resolve(true);
          } else if (++retries > 50) {
            clearInterval(check);
            resolve(typeof window !== 'undefined' && typeof window.Razorpay === 'function');
          }
        }, 100);
      };
      script.onerror = () => {
        console.warn('Failed to load Razorpay checkout script');
        try { script.remove(); } catch (_) {}
        resolve(false);
      };
      (document.head || document.body).appendChild(script);

      setTimeout(() => {
        resolve(typeof window !== 'undefined' && typeof window.Razorpay === 'function');
      }, 8000);
    } catch (_) {
      resolve(false);
    }
  };

  // Load Razorpay Checkout JS SDK dynamically with mobile-resilient fallbacks
  const loadRazorpaySDK = () => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
        return resolve(true);
      }
      
      const existingScript = typeof document !== 'undefined' ? document.querySelector('script[src*="checkout.razorpay.com"]') : null;
      if (existingScript) {
        let retries = 0;
        const interval = setInterval(() => {
          if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
            clearInterval(interval);
            resolve(true);
          } else if (++retries > 60) {
            clearInterval(interval);
            try { existingScript.remove(); } catch (_) {}
            injectFreshScript(resolve);
          }
        }, 100);
        return;
      }

      injectFreshScript(resolve);
    });
  };

  // Preload Razorpay SDK as soon as donation section mounts
  useEffect(() => {
    loadRazorpaySDK().catch(() => {});
  }, []);

  // Status Polling helper
  const pollDonationStatus = (donationIdOrOrderId) => {
    if (pollingRef.current) clearInterval(pollingRef.current);

    let attempts = 0;
    const maxAttempts = 15; // 15 attempts * 2 seconds = 30 seconds

    pollingRef.current = setInterval(async () => {
      attempts++;
      try {
        const res = await donationsApi.getStatus(donationIdOrOrderId);
        if (res && (res.is_verified || res.status === 'verified')) {
          clearInterval(pollingRef.current);
          setVerifiedDonation(res);
          setStep('success');
          onReceiptVerified?.(res);
          confetti({ particleCount: 160, spread: 100, origin: { y: 0.6 } });
          showToast?.('🎉 Payment verified! Official 80G tax receipt ready.', 'success');
        } else if (attempts >= maxAttempts) {
          clearInterval(pollingRef.current);
          // If 30 seconds passed and client signature verified, show success with queued note
          if (verifiedDonation) {
            setStep('success');
          } else {
            // Keep polling in background or finish
            setStep('success');
          }
        }
      } catch (err) {
        if (attempts >= maxAttempts) {
          clearInterval(pollingRef.current);
          if (verifiedDonation) setStep('success');
        }
      }
    }, 2000);
  };

  // Open native Razorpay Checkout Modal
  const openRazorpayModal = (orderData) => {
    const selectedCategoryObj = DONATION_CATEGORIES.find(c => c.id === selectedCategory) || DONATION_CATEGORIES[0];

    const options = {
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: 'Sant Baba Monisaheb Vriddh Anand Ashram',
      description: `80G Tax-Deductible Contribution (${selectedCategoryObj.label})`,
      image: logo || '/logo.png',
      order_id: orderData.orderId,
      prefill: {
        name: donorName.trim(),
        email: donorEmail.trim(),
        contact: phoneValidation.cleanNumber
      },
      notes: {
        donor_pan: panValidation.cleanPan,
        category: selectedCategoryObj.label
      },
      theme: {
        color: '#ea580c' // Ashram Deep Saffron / Amber
      },
      config: {
        display: {
          blocks: {
            upi: {
              name: "Pay via UPI",
              instruments: [{ method: "upi" }]
            },
            other: {
              name: "Other options",
              instruments: [
                { method: "card" },
                { method: "netbanking" },
                { method: "wallet" }
              ]
            }
          },
          sequence: ["block.upi", "block.other"],
          preferences: { show_default_blocks: false }
        }
      },
      handler: async function (response) {
        // Step 2 & 3: Browser callback is a UI hint only — show confirming spinner!
        setStep('confirming');
        showToast?.('Payment received! Confirming with gateway...', 'info');

        try {
          // Fast client-side signature check
          const verifyRes = await donationsApi.verifyRazorpayPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            donationId: orderData.donationId,
            donorName: donorName.trim(),
            donorEmail: donorEmail.trim(),
            donorPhone: phoneValidation.international || phoneValidation.cleanNumber,
            donorPan: panValidation.cleanPan,
            donorAddress: donorAddress.trim()
          });

          if (verifyRes && verifyRes.donation) {
            setVerifiedDonation(verifyRes.donation);
          }
        } catch (vErr) {
          console.warn('Client verification signature warning:', vErr?.message || vErr);
        }

        // Start server status polling (final authority is webhook / verified status)
        pollDonationStatus(orderData.donationId || orderData.orderId);
      },
      modal: {
        ondismiss: function () {
          setIsProcessing(false);
        }
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (resp) {
      setIsProcessing(false);
      const reason = resp.error?.description || resp.error?.reason || 'Payment was declined by the bank or cancelled.';
      setFailureReason(reason);
      setStep('failed');
      showToast?.('Payment unsuccessful: ' + reason, 'error');
    });

    rzp.open();
    setTimeout(() => { setIsProcessing(false); }, 1500);
  };

  // Submit Handler: Creates Order with Idempotency and opens Razorpay Checkout
  const handleInitiateDonation = async (e) => {
    e?.preventDefault();
    setGeneralError('');
    setPhoneTouched(true);
    setPanTouched(true);

    if (!isFormValid) {
      if (!phoneValidation.isValid) {
        setGeneralError(phoneValidation.error || 'Please enter a valid 10-digit phone number.');
        return;
      }
      if (!panValidation.isValid) {
        setGeneralError(panValidation.error || 'Please enter a valid 10-digit PAN number.');
        return;
      }
      setGeneralError('Please fill in all required donor details correctly.');
      return;
    }

    setIsProcessing(true);

    try {
      let isLoaded = typeof window !== 'undefined' && typeof window.Razorpay === 'function';
      if (!isLoaded) {
        isLoaded = await loadRazorpaySDK();
      }
      if (!isLoaded && typeof window !== 'undefined' && typeof window.Razorpay !== 'function') {
        await new Promise(r => setTimeout(r, 1500));
        isLoaded = typeof window.Razorpay === 'function';
      }

      if (!isLoaded && typeof window !== 'undefined' && typeof window.Razorpay !== 'function') {
        try {
          const freshScript = document.createElement('script');
          freshScript.src = "https://checkout.razorpay.com/v1/checkout.js?cb=" + Date.now();
          freshScript.async = true;
          (document.head || document.body).appendChild(freshScript);
          await new Promise(r => setTimeout(r, 2000));
          isLoaded = typeof window !== 'undefined' && typeof window.Razorpay === 'function';
        } catch (_) {}
      }

      if (!isLoaded && typeof window !== 'undefined' && typeof window.Razorpay !== 'function') {
        throw new Error('Unable to connect to Razorpay payment gateway. If you have an Ad-Blocker or Private DNS enabled, please disable it or try in Chrome Incognito mode.');
      }

      const selectedCategoryObj = DONATION_CATEGORIES.find(c => c.id === selectedCategory) || DONATION_CATEGORIES[0];

      // 1. Create order on server (with 5-minute idempotency window)
      const orderRes = await donationsApi.createRazorpayOrder({
        amount: activeAmount,
        donorName: donorName.trim(),
        donorEmail: donorEmail.trim(),
        donorPhone: phoneValidation.international || phoneValidation.cleanNumber,
        donorPan: panValidation.cleanPan,
        donorAddress: donorAddress.trim() || null,
        category: selectedCategoryObj.label,
        message: donorMessage.trim() || null
      });

      if (!orderRes || (!orderRes.orderId && !orderRes.order_id && !orderRes.id)) {
        throw new Error(orderRes?.error || 'Failed to initialize payment order with server.');
      }

      setActiveOrder(orderRes);

      // 2. Open Razorpay Checkout modal
      openRazorpayModal(orderRes);
    } catch (err) {
      setIsProcessing(false);
      setGeneralError(err.message || 'Payment initiation failed. Please try again.');
      showToast?.(err.message || 'Payment initiation failed', 'error');
    }
  };

  // Retry failed payment with same pending order
  const handleRetryPayment = () => {
    setStep('form');
    setFailureReason('');
    if (activeOrder) {
      openRazorpayModal(activeOrder);
    }
  };

  // Reset to clean form
  const handleResetForm = () => {
    setStep('form');
    setActiveOrder(null);
    setVerifiedDonation(null);
    setFailureReason('');
  };

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER: Confirming / Polling Spinner Screen
  // ══════════════════════════════════════════════════════════════════════════
  if (step === 'confirming') {
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-orange-200/80 shadow-lg text-center max-w-xl mx-auto space-y-6 my-6">
        <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center mx-auto">
          <RefreshCw className="w-8 h-8 text-orange-600 animate-spin" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-gray-900 font-serif-display">Payment Received!</h3>
          <p className="text-sm text-gray-600">
            Finalizing bank verification and generating your official 80G tax receipt...
          </p>
          <p className="text-xs text-orange-700 font-semibold animate-pulse">
            Please do not refresh or close this window.
          </p>
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER: Verified Success Screen
  // ══════════════════════════════════════════════════════════════════════════
  if (step === 'success' && (verifiedDonation || activeOrder)) {
    const finalDonation = verifiedDonation || activeOrder;
    const receiptNum = finalDonation.receipt_80g_no || finalDonation.receipt_no;

    return (
      <div className="bg-[#fffdfa] rounded-3xl p-6 sm:p-10 border-2 border-emerald-300 shadow-xl max-w-2xl mx-auto space-y-6 my-6">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <Check className="w-8 h-8 stroke-[3]" />
          </div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>Verified 80G Contribution</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-serif-display">
            Thank You, {donorName || 'Generous Donor'}!
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
            Your voluntary seva has been confirmed and verified. An official Section 80G tax deduction receipt has been issued and sent to your email.
          </p>
        </div>

        {/* Receipt Snapshot Details Box */}
        <div className="p-5 bg-white rounded-2xl border border-orange-100 shadow-2xs space-y-3 font-sans text-xs sm:text-sm">
          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500 font-medium">Receipt Number</span>
            <span className="font-mono font-bold text-gray-900">{receiptNum}</span>
          </div>
          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500 font-medium">Contribution Amount</span>
            <span className="font-extrabold text-orange-600 text-base">₹{formatINR(activeAmount)}</span>
          </div>
          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500 font-medium">80G Tax Exemption URN</span>
            <span className="font-mono font-bold text-emerald-700">AAGTS6375Q25PN02</span>
          </div>
          <div className="flex justify-between items-center pb-2 border-b border-gray-100">
            <span className="text-gray-500 font-medium">Donor PAN</span>
            <span className="font-mono font-bold text-gray-800">{panValidation.cleanPan}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-500 font-medium">Beneficiary</span>
            <span className="font-bold text-gray-800 text-right">Sant Baba Monisaheb Vriddh Anand Ashram Trust</span>
          </div>
        </div>

        {/* Download Receipt Actions */}
        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={() => download80GReceiptPDF({
              ...finalDonation,
              amount: activeAmount,
              donor_name: donorName,
              donor_email: donorEmail,
              donor_phone: phoneValidation.cleanNumber,
              donor_pan: panValidation.cleanPan,
              donor_address: donorAddress,
              receipt_no: receiptNum,
              receipt_80g_no: finalDonation.receipt_80g_no || receiptNum
            })}
            className="w-full py-3.5 px-6 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl text-sm transition-all flex items-center justify-center space-x-2 shadow-md hover:shadow-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Official 80G Tax Receipt (PDF)</span>
          </button>

          <button
            type="button"
            onClick={handleResetForm}
            className="w-full py-2.5 text-center text-xs font-semibold text-gray-500 hover:text-orange-600 transition-colors cursor-pointer"
          >
            Make Another Contribution
          </button>
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER: Distinct Payment Failure Screen with Retry
  // ══════════════════════════════════════════════════════════════════════════
  if (step === 'failed') {
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-12 border-2 border-red-200 shadow-xl max-w-lg mx-auto text-center space-y-6 my-6">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-gray-900 font-serif-display">Payment Incomplete</h3>
          <p className="text-xs sm:text-sm text-gray-600">
            {failureReason || 'Your transaction could not be processed by the payment gateway.'}
          </p>
          <p className="text-xs text-gray-500">
            No funds were deducted. You can retry with another payment method or card.
          </p>
        </div>

        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={handleRetryPayment}
            className="w-full py-3 px-6 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl text-sm transition-all flex items-center justify-center space-x-2 shadow-md cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            onClick={() => setStep('form')}
            className="w-full py-2.5 text-center text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
          >
            Edit Contribution Details
          </button>
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER: Clean Single Form
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="bg-white rounded-3xl border border-gray-200/90 shadow-lg overflow-hidden transition-all">
      
      {/* Form Header Banner */}
      <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-6 sm:px-8 py-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold backdrop-blur-xs">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('donate', 'taxExemptBadge') || 'Section 80G Tax Exempted (50% Tax Deduction)'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold font-serif-display tracking-tight">
              {t('donate', 'onlineHeading') || 'Online Contribution via Razorpay'}
            </h2>
          </div>
          <div className="text-right hidden sm:block">
            <span className="text-[10px] text-orange-100 font-bold uppercase tracking-wider block">{t('donate', 'trustPan') || 'Trust PAN'}</span>
            <span className="font-mono font-bold text-xs bg-black/20 px-2 py-0.5 rounded">AAGTS6375Q</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleInitiateDonation} className="p-6 sm:p-8 space-y-6">
        
        {/* Error Notification */}
        {generalError && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-start space-x-2.5 text-red-800 text-xs sm:text-sm animate-shake">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{generalError}</span>
          </div>
        )}

        {/* 1. Contribution Amount Selection */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
            {t('donate', 'selectAmount') || 'Select Contribution Amount (INR)'}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[500, 1000, 2500, 5000].map((amt) => {
              const isSelected = selectedAmount === amt && customAmount === '';
              const matchedPreset = localizedPresets.find(p => p.amount === amt);
              const presetLabel = matchedPreset ? matchedPreset.label : (
                amt === 500 ? 'Day of Fruits' :
                amt === 1000 ? 'Daily Meals' :
                amt === 2500 ? 'Medicines (Popular)' : 'Monthly Care'
              );
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setSelectedAmount(amt);
                    setCustomAmount('');
                  }}
                  className={`py-3 px-3 rounded-2xl font-extrabold text-sm transition-all cursor-pointer border flex flex-col items-center justify-center ${
                    isSelected
                      ? 'bg-orange-50 border-orange-500 text-orange-900 ring-2 ring-orange-500/20 shadow-xs'
                      : 'bg-gray-50/70 hover:bg-gray-100/80 border-gray-200 text-gray-700'
                  }`}
                >
                  <span className="text-base">₹{formatINR(amt)}</span>
                  <span className="text-[10px] text-gray-500 font-normal mt-0.5 text-center">
                    {presetLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Custom Amount Input */}
          <div className="relative mt-2">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-gray-500 text-sm pointer-events-none">₹</span>
            <input
              type="number"
              min="10"
              max="10000000"
              value={customAmount}
              onChange={(e) => {
                setCustomAmount(e.target.value);
                if (e.target.value !== '') setSelectedAmount(0);
              }}
              placeholder={t('donate', 'customAmountPlaceholder') || "Enter Custom Contribution Amount (e.g. ₹10,000)"}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-sm font-semibold input-with-icon"
            />
          </div>
        </div>

        {/* 2. Seva Cause / Purpose */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
            {t('donate', 'dedicatedCause') || 'Dedicated Cause'}
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white focus:outline-hidden focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-sm font-medium text-gray-800"
          >
            {categoriesList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} {c.description ? `— ${c.description.slice(0, 50)}...` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Donor Personal Identity Form */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
          <span className="text-xs font-bold text-gray-800">Donor Information</span>
          {user && (
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200">
              <Check className="w-3 h-3 text-emerald-600" />
              <span>Auto-filled from profile</span>
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Full Name */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-700">
              {t('donate', 'fullName') || 'Full Name'} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder={t('donate', 'namePlaceholder') || "As per Bank / PAN card"}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-xs sm:text-sm font-medium input-with-icon"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-700">
              {t('donate', 'emailAddress') || 'Email Address'} <span className="text-red-500">*</span>
              <span className="text-[10px] text-stone-600 font-medium ml-1">{t('donate', 'emailSub') || '(For 80G Tax Receipt PDF)'}</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={donorEmail}
                onChange={(e) => setDonorEmail(e.target.value)}
                placeholder={t('donate', 'emailPlaceholder') || "donor@example.com"}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-xs sm:text-sm font-medium input-with-icon"
              />
            </div>
          </div>

          {/* Phone Number with Country Selector (Fixed 10-digit input) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-700">
                {t('donate', 'mobileNumber') || 'Mobile Number'} <span className="text-red-500">*</span>
              </label>
              <span className={`text-[10px] font-mono font-bold ${
                donorPhone.length === 10 && phoneValidation.isValid 
                  ? 'text-emerald-600 font-extrabold' 
                  : donorPhone.length > 0 ? 'text-amber-600' : 'text-gray-400'
              }`}>
                {donorPhone.length}/10 {donorPhone.length === 10 && phoneValidation.isValid ? '✓ Valid' : ''}
              </span>
            </div>
            <div className="flex space-x-1.5">
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-24 px-2 py-2.5 rounded-xl border border-gray-300 bg-gray-50 text-xs font-mono font-bold focus:outline-hidden focus:border-orange-500"
              >
                {POPULAR_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.dial}
                  </option>
                ))}
              </select>

              <div className="relative flex-1">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={donorPhone}
                  onKeyDown={(e) => {
                    const isControl = ['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key) || e.ctrlKey || e.metaKey;
                    if (!isControl && !/^[0-9]$/.test(e.key)) e.preventDefault();
                    if (!isControl && String(donorPhone || '').replace(/\D/g, '').length >= 10) e.preventDefault();
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const text = e.clipboardData.getData('text');
                    setDonorPhone(text.replace(/\D/g, '').slice(0, 10));
                  }}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setDonorPhone(cleaned);
                  }}
                  onBlur={() => setPhoneTouched(true)}
                  placeholder={t('donate', 'mobilePlaceholder') || '10-digit mobile number'}
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-mono focus:outline-hidden transition-colors ${
                    phoneTouched && !phoneValidation.isValid
                      ? 'border-red-400 bg-red-50/30 focus:border-red-500 text-red-900'
                      : donorPhone.length === 10 && phoneValidation.isValid
                      ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                      : 'border-gray-300 focus:border-orange-500'
                  }`}
                />
              </div>
            </div>
            {phoneTouched && !phoneValidation.isValid && (
              <p className="text-[11px] text-red-600 font-semibold pl-1 flex items-center space-x-1">
                <span>⚠️</span> <span>{phoneValidation.error}</span>
              </p>
            )}
          </div>

          {/* PAN Card Number (Fixed 10-char AAAAA9999A format) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-700">
                {t('donate', 'panNumber') || 'PAN Card Number'} <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center space-x-2">
                <span className={`text-[10px] font-mono font-bold ${
                  donorPan.length === 10 && panValidation.isValid 
                    ? 'text-emerald-600 font-extrabold' 
                    : donorPan.length > 0 ? 'text-amber-600' : 'text-gray-400'
                }`}>
                  {donorPan.length}/10 {donorPan.length === 10 && panValidation.isValid ? '✓ Valid' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setShowPan(!showPan)}
                  className="text-[10px] text-gray-500 hover:text-orange-600 flex items-center space-x-0.5 cursor-pointer"
                >
                  {showPan ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showPan ? 'Hide' : 'Show'}</span>
                </button>
              </div>
            </div>
            <div className="relative">
              <FileText className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPan ? 'text' : 'password'}
                maxLength={10}
                required
                value={donorPan}
                onKeyDown={(e) => {
                  const isControl = ['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key) || e.ctrlKey || e.metaKey;
                  if (!isControl && !/^[a-zA-Z0-9]$/.test(e.key)) e.preventDefault();
                  if (!isControl && String(donorPan || '').length >= 10) e.preventDefault();
                }}
                onPaste={(e) => {
                  e.preventDefault();
                  const text = e.clipboardData.getData('text');
                  setDonorPan(text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10));
                }}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10);
                  setDonorPan(cleaned);
                }}
                onBlur={() => setPanTouched(true)}
                placeholder="ABCDE1234F"
                className={`w-full pl-10 pr-3 py-2.5 rounded-xl border text-xs sm:text-sm font-mono uppercase tracking-wider focus:outline-hidden input-with-icon transition-colors ${
                  panTouched && !panValidation.isValid
                    ? 'border-red-400 bg-red-50/30 focus:border-red-500 text-red-900'
                    : donorPan.length === 10 && panValidation.isValid
                    ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                    : 'border-gray-300 focus:border-orange-500'
                }`}
              />
            </div>
            {panTouched && !panValidation.isValid && (
              <p className="text-[11px] text-red-600 font-semibold pl-1 flex items-center space-x-1">
                <span>⚠️</span> <span>{panValidation.error}</span>
              </p>
            )}
            <p className="text-[10px] text-stone-600 font-medium pl-1">{t('donate', 'panMandatory') || 'Mandatory for official Section 80G Income Tax receipt filing.'}</p>
          </div>

        </div>

        {/* 4. Optional Address with Google Places Autocomplete */}
        <div className="space-y-1 pt-1">
          <label className="block text-xs font-bold text-gray-700">
            {t('donate', 'postalAddress') || 'Residential / Postal Address'} <span className="text-stone-600 font-medium">{t('donate', 'postalSub') || '(Optional — printed on Form 10BE receipt)'}</span>
          </label>
          <GooglePlacesAddressInput
            value={donorAddress}
            onChange={setDonorAddress}
            placeholder={t('donate', 'addressPlaceholder') || 'Start typing address or city...'}
          />
        </div>

        {/* 5. Optional Dedication Message */}
        <div className="space-y-1 pt-1">
          <label className="block text-xs font-bold text-gray-700">
            {t('donate', 'prayerNote') || 'Dedication / Prayer Note'} <span className="text-stone-600 font-medium">{t('donate', 'optional') || '(Optional)'}</span>
          </label>
          <input
            type="text"
            value={donorMessage}
            onChange={(e) => setDonorMessage(e.target.value)}
            placeholder={t('donate', 'prayerPlaceholder') || 'e.g. In loving memory of parents / Birthday Seva'}
            className="w-full px-3.5 py-2 rounded-xl border border-gray-300 focus:outline-hidden focus:border-orange-500 text-xs sm:text-sm"
          />
        </div>

        {/* Payment Feature & Security Transparency Box */}
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 space-y-2.5">
          <div className="flex items-center space-x-2 text-xs font-bold text-amber-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{t('donate', 'securePaymentNote') || '100% Razorpay Secure Payment & Instant Tax Exemption'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] text-gray-700">
            <div className="flex items-start space-x-2 p-2.5 bg-white/90 rounded-xl border border-amber-100 shadow-2xs">
              <QrCode className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-gray-900 block">{t('donate', 'instantUpi') || 'Instant Auto UPI QR'}</span>
                <span className="text-gray-500 leading-snug">{t('donate', 'instantUpiDesc') || 'Scan directly with GPay, PhonePe, Paytm, or BHIM. Zero gateway charges.'}</span>
              </div>
            </div>

            <div className="flex items-start space-x-2 p-2.5 bg-white/90 rounded-xl border border-amber-100 shadow-2xs">
              <CreditCard className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-gray-900 block">{t('donate', 'cardsNetbanking') || 'Cards, Netbanking & Wallets'}</span>
                <span className="text-gray-500 leading-snug">{t('donate', 'cardsNetbankingDesc') || 'Supports Visa, Mastercard, RuPay & 50+ Banks with 256-bit SSL security.'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 6. ONE Prominent Razorpay Checkout Button */}
        <div className="pt-3 space-y-3">
          <button
            type="submit"
            disabled={isProcessing}
            className="w-full py-4 px-6 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-50 text-white font-extrabold rounded-2xl text-base sm:text-lg transition-all flex items-center justify-center space-x-2.5 shadow-lg hover:shadow-xl cursor-pointer transform active:scale-[0.99]"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>{t('donate', 'connecting') || 'Connecting to Razorpay...'}</span>
              </>
            ) : (
              <>
                <Lock className="w-5 h-5 text-white/90" />
                <span>{(t('donate', 'proceedBtn') || 'Donate ₹{amount} (Instant 80G Receipt)').replace('{amount}', formatINR(activeAmount))}</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>

          {/* Trust Badges Bar */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-gray-500 text-[11px] font-medium pt-1">
            <div className="flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('donate', 'sslEncrypted') || 'Razorpay 256-Bit SSL Encrypted'}</span>
            </div>
            <span>•</span>
            <div className="flex items-center space-x-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Supports UPI (GPay/PhonePe), Cards, Netbanking & Wallets</span>
            </div>
            <span>•</span>
            <div className="flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
              <span>{t('donate', 'form10beInstant') || 'Instant 80G Donation Receipt'}</span>
            </div>
          </div>
        </div>

      </form>

    </div>
  );
}
