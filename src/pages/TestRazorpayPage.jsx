import React, { useState } from 'react';
import { ShieldCheck, CreditCard, CheckCircle2, ArrowRight, RefreshCw, AlertCircle } from 'lucide-react';
import { razorpayApi, donationsApi } from '../api/client.js';
import { useLanguage } from '../context/LanguageContext';

export function TestRazorpayPage({ showToast }) {
  const { translateText } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');

  const handleTestCheckout = async () => {
    setLoading(true);
    setError('');
    setStatus(null);

    try {
      // 1. Create order
      const orderData = await razorpayApi.createOrder({
        amount: 10000, // 100 INR in paise
        currency: 'INR',
        receipt: `test_checkout_${Date.now()}`,
        notes: { environment: 'test_mode', purpose: 'Razorpay Dashboard Verification' }
      });

      if (!orderData || !orderData.order_id) {
        throw new Error(orderData.error || 'Failed to generate order ID from backend');
      }

      // 2. Open Razorpay Checkout Modal
      const options = {
        key: orderData.key_id || orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '',
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Sant Baba Monisaheb Vriddh Anand Ashram',
        description: 'Test Verification Payment',
        order_id: orderData.order_id,
        prefill: {
          name: 'Test Donor',
          email: 'test@razorpay.com',
          contact: '9876543210'
        },
        theme: {
          color: '#ea580c'
        },
        handler: async function (response) {
          showToast?.('Verifying test payment signature...', 'info');
          try {
            const verifyRes = await razorpayApi.verifyPayment({
              order_id: response.razorpay_order_id,
              payment_id: response.razorpay_payment_id,
              signature: response.razorpay_signature
            });

            setStatus({
              order_id: response.razorpay_order_id,
              payment_id: response.razorpay_payment_id,
              verified: verifyRes.verified || verifyRes.success
            });
            showToast?.('🎉 Test transaction completed and verified!', 'success');
          } catch (vErr) {
            setError('Signature verification failed: ' + vErr.message);
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        setLoading(false);
        setError(resp.error?.description || 'Payment was cancelled or failed.');
        showToast?.('Payment failed', 'error');
      });
      rzp.open();
    } catch (err) {
      setLoading(false);
      setError(err.message || 'Failed to start test checkout');
      showToast?.(err.message || 'Error', 'error');
    }
  };

  return (
    <div className="min-h-[80vh] bg-gradient-to-b from-orange-50/50 via-white to-amber-50/30 py-12 px-4 sm:px-6">
      <div className="max-w-xl mx-auto space-y-6">
        
        <div className="bg-white rounded-3xl p-8 border border-orange-200 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <CreditCard className="w-8 h-8" />
          </div>

          <div>
            <span className="inline-block px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
              {translateText ? translateText("Razorpay Test Gateway Mode") : "Razorpay Test Gateway Mode"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-serif-display">
              {translateText ? translateText("Complete Test Transaction") : "Complete Test Transaction"}
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-2">
              {translateText ? translateText("Click the button below to open the Razorpay payment modal with test credentials and complete the onboarding step.") : "Click the button below to open the Razorpay payment modal with test credentials and complete the onboarding step."}
            </p>
          </div>

          {/* Test Credentials Helper Card */}
          <div className="p-4 bg-orange-50/80 rounded-2xl border border-orange-200 text-left text-xs text-gray-700 space-y-2">
            <div className="font-bold text-orange-950 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-orange-600" />
              <span>{translateText ? translateText("Razorpay Test Credentials to use:") : "Razorpay Test Credentials to use:"}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px] bg-white p-2.5 rounded-xl border border-orange-100">
              <div><span className="text-gray-400">Card:</span> 4100 2800 0000 1007</div>
              <div><span className="text-gray-400">CVV:</span> 123</div>
              <div><span className="text-gray-400">Expiry:</span> 12/26</div>
              <div><span className="text-gray-400">UPI:</span> test@razorpay</div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs text-left flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {status && (
            <div className="p-4 bg-emerald-50 text-emerald-900 border-2 border-emerald-300 rounded-2xl text-left space-y-2">
              <div className="flex items-center space-x-2 font-bold text-emerald-800 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{translateText ? translateText("Test Transaction Successful!") : "Test Transaction Successful!"}</span>
              </div>
              <div className="font-mono text-xs text-gray-700 space-y-1">
                <div>Payment ID: <span className="font-bold">{status.payment_id}</span></div>
                <div>Order ID: <span className="font-bold">{status.order_id}</span></div>
              </div>
              <p className="text-xs text-emerald-800 font-semibold pt-1">
                👉 You can now go back to your Razorpay Dashboard tab and click <b>"I have done the transaction"</b>.
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleTestCheckout}
            className="w-full py-4 px-6 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-50 text-white font-extrabold rounded-2xl text-base shadow-lg hover:shadow-xl transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            {loading ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>{translateText ? translateText("Launching Razorpay Modal...") : "Launching Razorpay Modal..."}</span>
              </>
            ) : (
              <>
                <span>{translateText ? translateText("Launch Test Checkout (₹100)") : "Launch Test Checkout (₹100)"}</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
