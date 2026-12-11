import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User, Heart, LogOut, Download, Check, Clock, Plus, Shield,
  Award, ArrowRight, Camera, Users, Mail, Phone, Edit3, CheckCircle2,
  FileText, Calendar
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { donationsApi, authApi } from '../api/client.js';
import { download80GReceiptPDF } from '../utils/generate80GReceipt.js';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { formatINR, formatDate } from '../utils/format.js';
import { validatePan } from '../utils/paymentValidators.js';
import { validatePhoneNumber } from '../utils/phoneValidator.js';
import { GooglePlacesAddressInput } from '../components/donate/GooglePlacesAddressInput.jsx';

function generatePDF(d) {
  return download80GReceiptPDF(d);
}

export const UserDashboardPage = ({ showToast }) => {
  const { translateText } = useLanguage();
  useSEO('My Account', 'View your donation history, tax receipts, and member profile at Vriddhanand Ashram.');
  const navigate = useNavigate();
  const { user, logout, isAdmin, isAuthenticated, loading, updateUser } = useAuth();

  const [activeTab, setActiveTab] = useState('donations');
  const [donations, setDonations] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [applications, setApplications] = useState({ registrations: [], volunteers: [] });
  const [fetchingApps, setFetchingApps] = useState(false);

  // Edit Profile Form State
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [panNumber, setPanNumber] = useState(user?.pan_number || "");
  const [address, setAddress] = useState(user?.address || "");
  const [showPan, setShowPan] = useState(false);
  const [showPanHeader, setShowPanHeader] = useState(false);
  const [resendingId, setResendingId] = useState(null);
  const [exportingData, setExportingData] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/login');
    }
  }, [loading, isAuthenticated, navigate]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setPanNumber(user.pan_number || '');
      setAddress(user.address || '');
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated) {
      donationsApi.getMyDonations()
        .then(res => {
          setDonations(res.donations || []);
          setFetching(false);
        })
        .catch(() => setFetching(false));

      setFetchingApps(true);
      authApi.getMyApplications()
        .then(res => {
          setApplications({
            registrations: res.registrations || [],
            volunteers: res.volunteers || []
          });
          setFetchingApps(false);
        })
        .catch(() => setFetchingApps(false));
    }
  }, [isAuthenticated]);

  if (loading || !isAuthenticated) return null;

  const verifiedDonations = donations.filter(d => d.status === 'verified');
  const totalAmount = verifiedDonations.reduce((sum, d) => sum + Number(d.amount), 0);

    const handleResendReceipt = async (donationId) => {
    setResendingId(donationId);
    try {
      const res = await donationsApi.resendReceipt(donationId);
      showToast?.(res.message || "80G Tax Receipt resent successfully to your email.", "success");
    } catch (err) {
      showToast?.(err.message || "Failed to resend receipt.", "error");
    } finally {
      setResendingId(null);
    }
  };

  const handleExportData = async () => {
    setExportingData(true);
    try {
      const data = await authApi.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "vriddhanand_account_data_" + (user?.id || "export") + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast?.("Account data package exported successfully.", "success");
    } catch (err) {
      showToast?.(err.message || "Failed to export account data.", "error");
    } finally {
      setExportingData(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingProfile(true);
    try {
      let cleanPan = null;
      if (panNumber) {
        const panRes = validatePan(panNumber, true);
        cleanPan = panRes.cleanPan;
        if (!panRes.isValid) {
          showToast?.(panRes.error, "error");
          setSavingProfile(false);
          return;
        }
      }
      if (phone) {
        const phoneRes = validatePhoneNumber(phone, "IN");
        if (!phoneRes.isValid) {
          showToast?.(phoneRes.error, "error");
          setSavingProfile(false);
          return;
        }
      }
      const res = await authApi.updateProfile({ 
        name: name.trim(), 
        phone: phone.trim(),
        pan_number: cleanPan || null,
        address: address.trim() || null
      });
      if (res.user) {
        updateUser(res.user);
      }
      setEditMode(false);
      showToast?.('Profile updated successfully.', 'success');
    } catch (err) {
      showToast?.(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="pt-28 pb-16 min-h-screen bg-gradient-to-br from-orange-50/30 via-white to-amber-50/30 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* User Hero & Profile Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">{user?.name || 'Valued Member'}</h1>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  user?.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {user?.role === 'admin' ? 'Administrator' : 'Donor Member'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-1">
                <span className="flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5 text-orange-500" />
                  <span>{user?.email}</span>
                </span>
                {user?.phone && (
                  <span className="flex items-center space-x-1">
                    <Phone className="w-3.5 h-3.5 text-orange-500" />
                    <span>{user.phone}</span>
                  </span>
                )}
                <span className="flex items-center space-x-1.5 bg-amber-50 text-amber-800 px-2.5 py-1 rounded-lg border border-amber-200 font-mono font-bold text-[11px]">
                  <FileText className="w-3.5 h-3.5 text-amber-600" />
                  <span>{user?.pan_number ? `PAN: ${showPanHeader ? user.pan_number : `${user.pan_number.slice(0, 2)}••••••${user.pan_number.slice(-2)}`}` : 'PAN: Not Added'}</span>
                  {user?.pan_number && (
                    <button
                      type="button"
                      onClick={() => setShowPanHeader(!showPanHeader)}
                      className="ml-1 text-amber-600 hover:text-amber-800 cursor-pointer"
                      title={showPanHeader ? "Hide PAN" : "View PAN"}
                    >
                      {showPanHeader ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleExportData}
              disabled={exportingData}
              className="px-3.5 py-2 bg-gray-50 hover:bg-blue-50 text-gray-700 hover:text-blue-700 font-bold text-xs rounded-xl border border-gray-200 hover:border-blue-200 transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              title="Download full account and contribution history JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingData ? "Exporting..." : (translateText ? translateText("Export Data") : "Export Data")}</span>
            </button>
            <button
              onClick={() => setEditMode(!editMode)}
              className="px-4 py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs rounded-xl border border-orange-200 transition-all flex items-center space-x-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{editMode ? (translateText ? translateText('Close Edit') : 'Close Edit') : (translateText ? translateText('Edit Profile') : 'Edit Profile')}</span>
            </button>
            {isAdmin && (
              <Link
                to="/admin"
                className="px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs rounded-xl border border-purple-200 transition-all flex items-center space-x-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin CMS</span>
              </Link>
            )}
            <button
              onClick={() => { logout(); navigate('/'); showToast?.('Signed out cleanly.', 'info'); }}
              className="px-4 py-2 bg-gray-50 hover:bg-red-50 text-gray-700 hover:text-red-600 font-bold text-xs rounded-xl border border-gray-200 hover:border-red-200 transition-all flex items-center space-x-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{translateText ? translateText("Sign Out") : "Sign Out"}</span>
            </button>
          </div>
        </div>

        {/* Profile Edit Modal / Banner */}
        {editMode && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 rounded-3xl bg-white border border-orange-200 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between border-b border-orange-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900">{translateText ? translateText("Update Profile & Tax Details") : "Update Profile & Tax Details"}</h3>
                <p className="text-xs text-gray-500">Your PAN Card and phone number are securely encrypted with AES-256 for Section 80G tax exemptions.</p>
              </div>
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-lg text-[11px] font-bold border border-emerald-200 flex items-center space-x-1">
                <Lock className="w-3 h-3 text-emerald-600" />
                <span>AES-256 Encrypted</span>
              </span>
            </div>

            <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  placeholder="e.g. Ramesh Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:border-orange-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number (10 Digits)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onKeyDown={(e) => {
                    const isControl = ['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key) || e.ctrlKey || e.metaKey;
                    if (!isControl && !/^[0-9]$/.test(e.key)) e.preventDefault();
                    if (!isControl && String(phone || '').replace(/\D/g, '').length >= 10) e.preventDefault();
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const text = e.clipboardData.getData('text');
                    setPhone(text.replace(/\D/g, '').slice(0, 10));
                  }}
                  onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:border-orange-500 outline-none font-mono"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-gray-700">Donor PAN Card Number</label>
                  <span className="text-[10px] text-gray-400 font-normal">10 chars (e.g. ABCDE1234F)</span>
                </div>
                <div className="relative">
                  <input
                    type={showPan ? "text" : "password"}
                    maxLength={10}
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                    placeholder="e.g. ABCDE1234F"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-gray-200 text-xs font-mono uppercase tracking-wider focus:border-orange-500 outline-none font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPan(!showPan)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                    title={showPan ? "Hide PAN" : "Show PAN"}
                  >
                    {showPan ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-gray-400 mt-1">Required for Form 10BD/10BE & 80G Tax Exemption Certificate</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Postal Address (Optional)</label>
                <input
                  type="text"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="City, State, Pincode"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:border-orange-500 outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-[11px] text-gray-400">
                  {panNumber ? (
                    <span className="text-emerald-700 font-semibold flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>PAN will be encrypted and applied to all your 80G receipts</span>
                    </span>
                  ) : (
                    <span>Add PAN to ensure your donations qualify for Income Tax Form 10BE filing</span>
                  )}
                </span>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setEditMode(false)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-semibold rounded-xl cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50 transition-all flex items-center space-x-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{savingProfile ? (translateText ? translateText('Saving Encrypted...') : 'Saving Encrypted...') : (translateText ? translateText('Save Profile & PAN') : 'Save Profile & PAN')}</span>
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        )}

        {/* Impact Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-xl bg-orange-50 text-orange-600">
              <Heart className="w-6 h-6 fill-current" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Donated</span>
              <p className="text-xl font-extrabold text-gray-900 mt-0.5">₹{formatINR(totalAmount)}</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-xl bg-amber-50 text-amber-600">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Contributions</span>
              <p className="text-xl font-extrabold text-gray-900 mt-0.5">{donations.length} Records</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-gray-200/80 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Tax Benefit</span>
              <p className="text-xl font-extrabold text-gray-900 mt-0.5">80G Certified</p>
            </div>
          </div>
        </div>

        {/* Quick Actions Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/donate"
            className="p-5 rounded-2xl bg-white border border-gray-200/80 hover:border-orange-500 shadow-sm hover:shadow-md transition-all group flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-orange-100 text-orange-600 group-hover:scale-110 transition-transform">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-gray-900">{translateText ? translateText("Make New Donation") : "Make New Donation"}</h4>
                <p className="text-[11px] text-gray-500">Support meals, healthcare & shelter</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-orange-500 transition-colors" />
          </Link>

          <Link
            to="/admission"
            className="p-5 rounded-2xl bg-white border border-gray-200/80 hover:border-orange-500 shadow-sm hover:shadow-md transition-all group flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-amber-100 text-amber-600 group-hover:scale-110 transition-transform">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-gray-900">Elder Admission</h4>
                <p className="text-[11px] text-gray-500">Inquire or register a senior loved one</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-orange-500 transition-colors" />
          </Link>

          <Link
            to="/volunteer"
            className="p-5 rounded-2xl bg-white border border-gray-200/80 hover:border-orange-500 shadow-sm hover:shadow-md transition-all group flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-600 group-hover:scale-110 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-gray-900">Volunteer With Us</h4>
                <p className="text-[11px] text-gray-500">Join our community service network</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-orange-500 transition-colors" />
          </Link>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-2 border-b border-gray-200 pb-2">
          <button
            onClick={() => setActiveTab('donations')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'donations' ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {translateText ? translateText("My Donations & 80G Receipts") : "My Donations & 80G Receipts"} ({donations.length})
          </button>
          <button
            onClick={() => setActiveTab('tax-profile')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'tax-profile' ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Tax & Identity Profile (80G PAN)
          </button>
          <button
            onClick={() => setActiveTab('applications')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'applications' ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {translateText ? translateText("My Inquiries & Applications") : "My Inquiries & Applications"} ({applications.registrations.length + applications.volunteers.length})
          </button>
        </div>

        {/* TAB 1: My Donation History Table */}
        {activeTab === 'donations' && (
          <div className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-900">My Donation History & Tax Receipts</h3>
                <p className="text-xs text-gray-500">Official 80G tax exemption receipts generated directly for your email ({user?.email}).</p>
              </div>
              <span className="px-3 py-1 bg-orange-50 text-orange-700 font-bold text-xs rounded-xl border border-orange-200">
                {donations.length} Records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200/80 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">{translateText ? translateText("Receipt No") : "Receipt No"}</th>
                    <th className="py-3 px-4">{translateText ? translateText("Amount") : "Amount"}</th>
                    <th className="py-3 px-4">{translateText ? translateText("Date") : "Date"}</th>
                    <th className="py-3 px-4">{translateText ? translateText("Status") : "Status"}</th>
                    <th className="py-3 px-4 text-right">{translateText ? translateText("80G Receipt") : "80G Receipt"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {fetching ? (
                    <tr><td colSpan={5} className="py-10 text-center text-gray-400">Loading your contributions...</td></tr>
                  ) : donations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-gray-400 space-y-2">
                        <p className="font-semibold text-gray-600">No donation records found yet for {user?.email}.</p>
                        <p className="text-xs text-gray-400">Make your first contribution to receive an instant 80G receipt!</p>
                        <Link to="/donate" className="inline-block mt-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-xs font-bold shadow-md">
                          Donate Now
                        </Link>
                      </td>
                    </tr>
                  ) : (
                    donations.map((d) => (
                      <tr key={d.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-gray-700">{d.receipt_no || d.id}</td>
                        <td className="py-3.5 px-4 font-bold text-gray-900">₹{formatINR(d.amount)}</td>
                        <td className="py-3.5 px-4 text-gray-500">{formatDate(d.created_at)}</td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1
                            ${d.status === 'verified' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                            {d.status === 'verified' ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            <span>{d.status === 'verified' ? 'Verified ✓' : 'Pending Verification'}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {d.status === 'verified' ? (
                            <div className="flex items-center justify-end space-x-2">
                              <button
                                onClick={() => generatePDF(d)}
                                className="px-2.5 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs rounded-xl border border-orange-200 cursor-pointer inline-flex items-center space-x-1.5 transition-all"
                                title="Download 80G Tax Exemption PDF"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>PDF</span>
                              </button>
                              <button
                                onClick={() => handleResendReceipt(d.id)}
                                disabled={resendingId === d.id}
                                className="px-2.5 py-1.5 bg-gray-50 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 font-bold text-xs rounded-xl border border-gray-200 hover:border-emerald-200 cursor-pointer inline-flex items-center space-x-1.5 transition-all disabled:opacity-50"
                                title="Resend 80G Tax Receipt via Email"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                <span>{resendingId === d.id ? "Sending..." : (translateText ? translateText("Email Receipt") : "Email Receipt")}</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400 italic">Processing...</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

                {/* TAB 3: Tax & Identity Profile (PAN & Phone Encryption) */}
        {activeTab === 'tax-profile' && (
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-gray-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-4 border-b border-gray-100">
              <div>
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-lg font-bold text-gray-900 font-serif-display">
                    Tax & Identity Profile (Section 80G Verified)
                  </h3>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Your Phone Number and PAN Card are securely encrypted and automatically applied to all your donation tax receipts.
                </p>
              </div>
              <span className={`px-3 py-1 rounded-xl text-xs font-bold border flex items-center space-x-1 ${
                user?.pan_number 
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200" 
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}>
                <span>{user?.pan_number ? "80G Ready ✓" : "PAN Not Added"}</span>
              </span>
            </div>

            <form onSubmit={handleProfileSave} className="max-w-xl space-y-4">
              {/* PAN Card Field with Masking */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center justify-between">
                  <span>Donor PAN Card Number</span>
                  <span className="text-[10px] text-gray-400 font-normal">Required for 80G Form 10BE filing</span>
                </label>
                <div className="relative">
                  <input
                    type={showPan ? "text" : "password"}
                    maxLength={10}
                    autoComplete="off"
                    data-lpignore="true"
                    placeholder="e.g. ABCDE1234F"
                    value={panNumber}
                    onKeyDown={(e) => {
                      const isControl = ['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key) || e.ctrlKey || e.metaKey;
                      if (!isControl && !/^[a-zA-Z0-9]$/.test(e.key)) e.preventDefault();
                      if (!isControl && String(panNumber || '').length >= 10) e.preventDefault();
                    }}
                    onPaste={(e) => {
                      e.preventDefault();
                      const text = e.clipboardData.getData('text');
                      setPanNumber(text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10));
                    }}
                    onChange={(e) => setPanNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-orange-500 text-xs sm:text-sm font-mono uppercase font-bold tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPan(!showPan)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer p-1"
                    title={showPan ? "Hide PAN" : "Show PAN"}
                  >
                    {showPan ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-gray-500">
                  Must be in official Income Tax format: 5 letters, 4 digits, 1 letter.
                </p>
              </div>

              {/* Mobile Number */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
                  Registered Mobile Number
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={phone}
                  onKeyDown={(e) => {
                    const isControl = ['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key) || e.ctrlKey || e.metaKey;
                    if (!isControl && !/^[0-9]$/.test(e.key)) e.preventDefault();
                    if (!isControl && String(phone || '').replace(/\D/g, '').length >= 10) e.preventDefault();
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const text = e.clipboardData.getData('text');
                    setPhone(text.replace(/\D/g, '').slice(0, 10));
                  }}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:border-orange-500 text-xs sm:text-sm font-medium font-mono"
                />
              </div>

              {/* Full Address with Google Places Autocomplete */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
                  Donor Address / City (Printed on 80G Tax Certificates)
                </label>
                <GooglePlacesAddressInput
                  value={address}
                  onChange={(val) => setAddress(val)}
                  placeholder="e.g. Flat 301, Lake View, Pune, Maharashtra"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{savingProfile ? "Saving Encrypted Profile..." : "Save Tax & 80G Profile"}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: My Applications & Inquiries */}
        {activeTab === 'applications' && (
          <div className="space-y-6">
            {/* Elder Admission Inquiries */}
            <div className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <div>
                  <h3 className="text-base font-bold text-gray-900">Elder Admission Inquiries</h3>
                  <p className="text-xs text-gray-500">Inquiries submitted with email {user?.email}</p>
                </div>
                <span className="px-3 py-1 bg-amber-50 text-amber-700 font-bold text-xs rounded-xl border border-amber-200">
                  {applications.registrations.length} Inquiries
                </span>
              </div>

              {applications.registrations.length === 0 ? (
                <div className="py-8 text-center text-gray-400 space-y-2">
                  <p className="text-xs font-semibold text-gray-600">No elder admission inquiries found.</p>
                  <Link to="/admission" className="inline-block mt-1 text-xs text-orange-600 font-bold hover:underline">
                    Inquire for Elder Admission →
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {applications.registrations.map(r => (
                    <div key={r.id} className="py-3 flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-gray-900">Elder: {r.elder_name} (Age: {r.elder_age || '—'})</h4>
                        <p className="text-[11px] text-gray-500">Guardian: {r.guardian_name} · Phone: {r.guardian_phone}</p>
                        {r.medical_conditions && <p className="text-[11px] text-gray-400 italic">Medical: {r.medical_conditions}</p>}
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                        {r.status || 'Received'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Volunteer Applications */}
            <div className="p-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <div>
                  <h3 className="text-base font-bold text-gray-900">Volunteer Applications</h3>
                  <p className="text-xs text-gray-500">Volunteer applications submitted with email {user?.email}</p>
                </div>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-xl border border-emerald-200">
                  {applications.volunteers.length} Applications
                </span>
              </div>

              {applications.volunteers.length === 0 ? (
                <div className="py-8 text-center text-gray-400 space-y-2">
                  <p className="text-xs font-semibold text-gray-600">No volunteer applications submitted yet.</p>
                  <Link to="/volunteer" className="inline-block mt-1 text-xs text-orange-600 font-bold hover:underline">
                    Join as a Volunteer →
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {applications.volunteers.map(v => (
                    <div key={v.id} className="py-3 flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-gray-900">{v.name} · {v.occupation || 'Volunteer'}</h4>
                        <p className="text-[11px] text-gray-500">Skills: {v.skills || 'General Assistance'} · Availability: {v.availability || 'Weekends'}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                        Active
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
