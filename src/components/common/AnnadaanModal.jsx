import React, { useState, useEffect } from 'react';
import { Heart, Calendar, User, Phone, Mail, FileText, CheckCircle2, X, Sparkles, AlertCircle, ShieldCheck, Download } from 'lucide-react';
import { mealApi } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import { download80GReceiptPDF } from '../../utils/generate80GReceipt';
import { useAuth } from '../../context/AuthContext';

export function AnnadaanModal({ isOpen, onClose }) {
  const { t, translateText } = useLanguage();
  const { user } = useAuth();

  const MEALS = [
    {
      id: 'breakfast',
      title: 'Morning Breakfast & Tea',
      amount: 2500,
      desc: 'Nutritious breakfast, milk & tea for 80+ elderly residents',
      icon: '🥣'
    },
    {
      id: 'lunch',
      title: 'Full Satvik Lunch',
      amount: 5000,
      desc: 'Complete wholesome thali (dal, sabzi, roti, rice, salad & sweet)',
      icon: '🍛',
      popular: true
    },
    {
      id: 'dinner',
      title: 'Evening Tea & Dinner',
      amount: 3500,
      desc: 'Nourishing dinner & digestive herbal tea before resting',
      icon: '🍵'
    },
    {
      id: 'full_day',
      title: 'Full Day Annadaan (All 3 Meals)',
      amount: 11000,
      desc: 'Complete meal sponsorship for all elders for the whole day',
      icon: '🌟'
    },
    {
      id: 'special_feast',
      title: 'Festival Feast & Fresh Fruits',
      amount: 15000,
      desc: 'Special celebratory feast with seasonal fresh fruits & sweets',
      icon: '🥭'
    }
  ];

  const [selectedMeal, setSelectedMeal] = useState(MEALS[1]); // Default to Lunch
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2); // Default to 2 days ahead
    return d.toISOString().slice(0, 10);
  });
  const [occasion, setOccasion] = useState('Birthday Celebration');
  const [inHonorOf, setInHonorOf] = useState('');
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorPan, setDonorPan] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [specialNotes, setSpecialNotes] = useState('');

  // Auto-fill donor details from authenticated user profile or localStorage
  useEffect(() => {
    const cleanPhone = (p) => {
      if (!p) return '';
      const digits = String(p).replace(/[^0-9]/g, '');
      return digits.length > 10 ? digits.slice(-10) : digits;
    };

    if (user) {
      if (user.name && !donorName) setDonorName(user.name);
      if (user.email && !donorEmail) setDonorEmail(user.email);
      if (user.phone && !donorPhone) setDonorPhone(cleanPhone(user.phone));
      if (user.pan_number && !donorPan) setDonorPan(String(user.pan_number).toUpperCase().trim());
    } else {
      try {
        const stored = localStorage.getItem('va_user');
        if (stored) {
          const u = JSON.parse(stored);
          if (u?.name && !donorName) setDonorName(u.name);
          if (u?.email && !donorEmail) setDonorEmail(u.email);
          if (u?.phone && !donorPhone) setDonorPhone(cleanPhone(u.phone));
          if (u?.pan_number && !donorPan) setDonorPan(String(u.pan_number).toUpperCase().trim());
        }
      } catch {}
    }
  }, [user]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);
  const [monthBookings, setMonthBookings] = useState([]);

  // Fetch month bookings to show already booked dates
  useEffect(() => {
    if (bookingDate) {
      const month = bookingDate.slice(0, 7);
      mealApi.getCalendar(month)
        .then(res => {
          if (res?.bookings) setMonthBookings(res.bookings);
        })
        .catch(() => {});
    }
  }, [bookingDate]);

  if (!isOpen) return null;

  const isCurrentMealBooked = monthBookings.some(
    b => b.booking_date === bookingDate && (b.meal_type === selectedMeal.id || b.meal_type === 'full_day')
  );

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!donorName.trim() || !donorEmail.trim() || !donorPhone.trim() || !bookingDate) {
      setError('Please fill in all mandatory donor and date fields.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      // 1. Create booking and Razorpay order
      const res = await mealApi.createBooking({
        donor_name: donorName,
        donor_email: donorEmail,
        donor_phone: donorPhone,
        donor_pan: donorPan,
        booking_date: bookingDate,
        meal_type: selectedMeal.id,
        custom_amount: selectedMeal.amount,
        occasion,
        in_honor_of: inHonorOf,
        special_notes: specialNotes,
        is_anonymous: isAnonymous
      });

      if (!res?.success) throw new Error(res?.error || 'Failed to initialize booking.');

      // 2. Open Razorpay Checkout
      if (typeof window.Razorpay === 'function' && res.orderId && !res.orderId.startsWith('order_offline_')) {
        const options = {
          key: res.key,
          amount: res.amount,
          currency: res.currency,
          name: 'Sant Baba Moni Sahib Ashram',
          description: `Annadaan Seva: ${res.mealLabel} on ${res.bookingDate}`,
          order_id: res.orderId,
          prefill: {
            name: donorName,
            email: donorEmail,
            contact: donorPhone
          },
          theme: { color: '#ea580c' },
          handler: async (response) => {
            try {
              const verifyRes = await mealApi.verifyPayment({
                bookingId: res.bookingId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              });
              setSuccessData({
                ...verifyRes.booking,
                receiptNumber: verifyRes.receiptNumber,
                donorName,
                donorEmail,
                donorPan,
                amount: selectedMeal.amount
              });
            } catch (vErr) {
              setError(vErr.message || 'Payment verification failed.');
            }
          },
          modal: {
            ondismiss: () => setLoading(false)
          }
        };
        const rzpInstance = new window.Razorpay(options);
        rzpInstance.open();
      } else {
        // Test / Direct verification fallback
        const verifyRes = await mealApi.verifyPayment({
          bookingId: res.bookingId,
          razorpay_order_id: res.orderId,
          razorpay_payment_id: `pay_test_${Date.now()}`
        });
        setSuccessData({
          ...verifyRes.booking,
          receiptNumber: verifyRes.receiptNumber,
          donorName,
          donorEmail,
          donorPan,
          amount: selectedMeal.amount
        });
      }
    } catch (err) {
      setError(err.message || 'Error processing Annadaan booking.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!successData) return;
    download80GReceiptPDF({
      donorName: successData.donorName,
      donorEmail: successData.donorEmail,
      donorPhone: donorPhone,
      donorPan: successData.donorPan,
      amount: successData.amount,
      paymentToken: successData.receiptNumber,
      paymentId: successData.receiptNumber,
      date: successData.booking_date,
      category: `Annadaan Seva — ${successData.meal_label}`
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-orange-100 my-8 relative">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {successData ? (
          /* Success Screen */
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h3 className="text-2xl font-extrabold text-gray-900 font-serif-display">
              Annadaan Seva Confirmed! 🙏
            </h3>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Your satvik meal sponsorship for <strong>{successData.booking_date}</strong> ({successData.meal_label}) has been booked. The elders and ashram residents send their deepest blessings.
            </p>
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl text-left max-w-md mx-auto text-xs space-y-1.5 font-medium text-orange-950">
              <div className="flex justify-between">
                <span>80G Receipt Number:</span>
                <span className="font-mono font-bold text-orange-700">{successData.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Occasion:</span>
                <span className="font-bold">{successData.occasion}</span>
              </div>
              {successData.in_honor_of && (
                <div className="flex justify-between">
                  <span>In Honor Of:</span>
                  <span className="font-bold">{successData.in_honor_of}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Amount Contributed:</span>
                <span className="font-bold text-emerald-700">₹{successData.amount?.toLocaleString('en-IN')} (Eligible for 80G 50% Tax Exemption)</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-3">
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="px-6 py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Official 80G Tax Receipt (PDF)</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          /* Booking Form */
          <form onSubmit={handleBooking} className="space-y-5">
            {/* Header */}
            <div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-extrabold uppercase mb-2">
                <Heart className="w-3.5 h-3.5 fill-current text-orange-600" />
                <span>Punya Seva · Tithi Daan</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-serif-display">
                Sponsor a Meal (Annadaan)
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-1">
                Feed 80+ elderly residents in memory of your ancestors or on birthdays and anniversaries. 100% of your donation is utilized for satvik grocery, milk, and vegetables.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Step 1: Select Meal Type */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                1. Choose Meal Seva Type:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MEALS.map((m) => {
                  const isSelected = selectedMeal.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMeal(m)}
                      className={`text-left p-3 rounded-2xl border transition-all cursor-pointer relative ${
                        isSelected
                          ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/30'
                          : 'border-gray-200 hover:border-orange-300 hover:bg-orange-50/20'
                      }`}
                    >
                      {m.popular && (
                        <span className="absolute -top-2 right-3 px-2 py-0.5 bg-orange-600 text-[10px] font-extrabold text-white rounded-full">
                          Most Chosen
                        </span>
                      )}
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xl">{m.icon}</span>
                        <span className="font-extrabold text-sm text-orange-950">₹{m.amount.toLocaleString('en-IN')}</span>
                      </div>
                      <h4 className="font-bold text-xs text-gray-900">{m.title}</h4>
                      <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{m.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Date & Occasion */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  2. Select Date for Annadaan *
                </label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:border-orange-500 outline-none"
                  />
                </div>
                {isCurrentMealBooked && (
                  <p className="text-[11px] text-amber-700 mt-1 flex items-center space-x-1">
                    <span>⚠️ A sponsor has already booked this meal on this date. You may choose another meal type or date.</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Occasion / Seva Reason *
                </label>
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:border-orange-500 outline-none"
                >
                  <option value="Birthday Celebration">🎂 Birthday Celebration</option>
                  <option value="Wedding Anniversary">💍 Wedding Anniversary</option>
                  <option value="Punya Tithi (In Loving Memory)">🕯️ Punya Tithi (In Loving Memory)</option>
                  <option value="Festival Seva">🪔 Festival Seva</option>
                  <option value="Gratitude & Prayers">🙏 Gratitude & Family Prayers</option>
                  <option value="General Seva">🌸 General Daily Annadaan</option>
                </select>
              </div>
            </div>

            {/* In Honor Of field */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                In Honor / Memory Of (Optional — will be read during morning prayer blessing):
              </label>
              <input
                type="text"
                value={inHonorOf}
                onChange={(e) => setInHonorOf(e.target.value)}
                placeholder="e.g. Late Shri Vasantrao Deshmukh / Baby Aarav Sharma"
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:border-orange-500 outline-none"
              />
            </div>

            {/* Step 3: Donor Details for 80G Tax Exemption */}
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-extrabold text-gray-800">3. Donor Details (for 80G Tax Exemption Receipt)</span>
                <div className="flex items-center space-x-1.5">
                  {user && (
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">✓ Profile Auto-filled</span>
                  )}
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded-full">50% Tax Free under 80G</span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Full Name *"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                />
                <input
                  type="tel"
                  required
                  placeholder="WhatsApp Mobile Number *"
                  value={donorPhone}
                  onChange={(e) => setDonorPhone(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="email"
                  required
                  placeholder="Email (for 80G receipt PDF) *"
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  placeholder="PAN Card No. (optional for 80G)"
                  value={donorPan}
                  onChange={(e) => setDonorPan(e.target.value.toUpperCase())}
                  maxLength={10}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500 uppercase"
                />
              </div>
              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="anonymous-check"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded text-orange-600 focus:ring-orange-500 cursor-pointer"
                />
                <label htmlFor="anonymous-check" className="text-xs text-gray-600 cursor-pointer">
                  Keep my name private on the public Annadaan Calendar (show as "A Devoted Well-Wisher")
                </label>
              </div>
            </div>

            {/* Submit CTA */}
            <div className="pt-2 space-y-2">
              <button
                type="submit"
                disabled={loading || isCurrentMealBooked}
                className="w-full py-3.5 px-6 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center space-x-2"
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>
                  {loading
                    ? 'Preparing Secure Payment...'
                    : `Sponsor ${selectedMeal.title} · ₹${selectedMeal.amount.toLocaleString('en-IN')}`}
                </span>
              </button>
              <div className="flex items-center justify-center space-x-2 text-[11px] text-gray-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Secured by Razorpay · 80G Certificate: AAATS9053PF20214 · Instant Tax Receipt</span>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
