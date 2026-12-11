import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, ArrowRight, AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { authApi } from '../api/client.js';
import logo from '../assets/logo.webp';
import { useLanguage } from '../context/LanguageContext';

export const ResetPasswordPage = ({ showToast }) => {
  const { translateText } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Invalid recovery link. The recovery token is missing.');
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!token) {
      setError('Cannot reset password: recovery token is missing.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword(token, password);
      setSuccess(true);
      showToast?.('Password successfully updated!', 'success');
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setError(err.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-16 sm:pt-28 pb-8 sm:pb-16 min-h-screen bg-gradient-to-br from-orange-50/50 via-white to-amber-50/50 flex items-center justify-center px-3 sm:px-4">
      <div className="max-w-md w-full bg-white p-4 sm:p-10 rounded-2xl sm:rounded-3xl shadow-lg sm:shadow-2xl border border-gray-100 space-y-3 sm:space-y-6">
        
        {/* Logo & Header */}
        <div className="text-center space-y-3">
          <img loading="lazy" decoding="async" src={logo} alt="Vriddhanand Ashram Logo" className="h-12 w-auto mx-auto" />
          <h2 className="text-2xl font-bold text-gray-900">{translateText ? translateText("Reset Your Password") : "Reset Your Password"}</h2>
          <p className="text-gray-500 text-xs px-2">
            {success ? 'Success! Redirecting you to login page...' : (translateText ? translateText('Enter your new password below.') : 'Enter your new password below.')}
          </p>
        </div>

        {success ? (
          <div className="p-6 bg-green-50 rounded-2xl border border-green-100 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
            <div className="space-y-1">
              <h3 className="font-bold text-green-950 text-base">{translateText ? translateText("Password Updated") : "Password Updated"}</h3>
              <p className="text-xs text-green-700">Your password has been successfully reset. You will be redirected to the sign-in page in a few seconds.</p>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
            >
              Sign In Now
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Password Field */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">{translateText ? translateText("New Password *") : "New Password *"}</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-9 sm:pl-10 pr-10 py-2 sm:py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password Field */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">{translateText ? translateText("Confirm New Password *") : "Confirm New Password *"}</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-9 sm:pl-10 pr-10 py-2 sm:py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                  title={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error display */}
            {error && (
              <div className="flex items-center space-x-2 text-red-600 bg-red-50 rounded-xl px-4 py-3 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !token}
              className="w-full py-2.5 sm:py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold rounded-xl shadow-md transition-all text-xs sm:text-sm flex items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? (translateText ? translateText('Updating...') : 'Updating...') : (translateText ? translateText('Update Password') : 'Update Password')}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

      </div>
    </div>
  );
};
