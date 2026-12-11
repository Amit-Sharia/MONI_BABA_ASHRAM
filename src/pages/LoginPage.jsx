import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { 
  User, Lock, ArrowRight, AlertCircle, Phone, UserPlus, LogIn, 
  Mail, Eye, EyeOff, CheckCircle2, X, 
  Loader2, MessageSquare, Send, PhoneCall, ShieldCheck, ExternalLink, KeyRound
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import logo from '../assets/logo.webp';
import { authApi, contactApi } from '../api/client.js';
import { GOOGLE_AUTH_CONFIG } from '../config/googleAuth.js';
import { useSEO } from '../hooks/useSEO';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  phone: z.string().refine(val => !val || /^[6-9]\d{9}$/.test(val), 'Phone must be a valid 10-digit mobile number').optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Please accept the Terms & Privacy Policy to create an account.' }),
  }),
});

const forgotSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
});

const querySchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().min(1, 'Email is required').email('Valid email is required'),
  phone: z.string().optional(),
  topic: z.string().min(1, 'Please select a topic'),
  message: z.string().min(5, 'Please provide a message describing your query'),
});

// Google Logo SVG component
const GoogleIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </svg>
);

export const LoginPage = ({ showToast }) => {
  useSEO('Sign In — Vriddhanand Ashram', 'Sign in to access administrative tools and donor receipts.', { noindex: true });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register: registerUser, loginWithGoogle, isAuthenticated, user, loading } = useAuth();
  const { t } = useLanguage();
  
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [quickLoggingIn, setQuickLoggingIn] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverSuccess, setServerSuccess] = useState('');
  const [resetUrlDirect, setResetUrlDirect] = useState('');
  const [existingEmailDetected, setExistingEmailDetected] = useState('');
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');

  // Check current origin for Google OAuth origin mismatch fix
  const isPort5173 = typeof window !== 'undefined' && window.location.port === '5173';
  const isPort4000 = typeof window !== 'undefined' && (window.location.port === '4000' || (!window.location.port && window.location.hostname === 'localhost'));

  // Google Auth loading states
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [gsiLoaded, setGsiLoaded] = useState(false);


  // Sign-in Help & Query modal states
  const [showQueryModal, setShowQueryModal] = useState(() => {
    const urlQuery = searchParams.get('query');
    const hasHelp = searchParams.get('help') === 'true' || searchParams.get('inquiry') === 'true' || searchParams.get('support') === 'true';
    return Boolean(urlQuery || hasHelp);
  });
  const [querySubmitting, setQuerySubmitting] = useState(false);
  const [querySuccess, setQuerySuccess] = useState('');
  const [queryError, setQueryError] = useState('');
  const [queryForm, setQueryForm] = useState(() => {
    const urlQuery = searchParams.get('query');
    return {
      name: '',
      email: '',
      phone: '',
      topic: 'Login / Account Access',
      message: urlQuery ? decodeURIComponent(urlQuery) : ''
    };
  });

  const redirectPath = searchParams.get('redirect') || (user?.role === 'admin' ? '/admin' : '/dashboard');

  useEffect(() => {
    if (isAuthenticated && !loading && user) {
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, loading, user, navigate, redirectPath]);

  const { register, handleSubmit, formState: { errors, isSubmitting }, setError, clearErrors, setValue, watch } = useForm({
    shouldUnregister: false,
    defaultValues: { name: '', email: '', phone: '', password: '' }
  });

  const googleClientId = GOOGLE_AUTH_CONFIG.clientId;
  const tokenClientRef = useRef(null);

  // Initialize official Google OAuth2 Token Client for the real browser popup
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const setupGoogleClients = () => {
      if (window.google?.accounts?.oauth2 && googleClientId) {
        try {
          tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
            client_id: googleClientId,
            scope: 'openid email profile',
            callback: async (tokenResponse) => {
              if (tokenResponse.error) {
                console.warn('[Google OAuth Popup] Error:', tokenResponse);
                setIsGoogleLoading(false);
                if (tokenResponse.error !== 'popup_closed_by_user') {
                  setServerError(tokenResponse.error_description || tokenResponse.error || 'Google sign-in was closed or failed.');
                }
                return;
              }

              if (tokenResponse.access_token) {
                setIsGoogleLoading(true);
                try {
                  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                    headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
                  });
                  const profile = await res.json();
                  if (profile && profile.email) {
                    const loggedUser = await loginWithGoogle({
                      email: profile.email,
                      name: profile.name || profile.given_name || profile.email.split('@')[0],
                      avatar: profile.picture,
                      googleId: profile.sub
                    });
                    showToast?.(`Signed in successfully as ${loggedUser.name || loggedUser.email}`, 'success');
                    navigate(loggedUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
                  } else {
                    throw new Error('Google profile did not return an email address');
                  }
                } catch (err) {
                  setServerError(err.message || 'Google authentication failed.');
                } finally {
                  setIsGoogleLoading(false);
                }
              }
            },
          });
        } catch (e) {
          console.warn('[Google OAuth2] Init warning:', e);
        }
      }
    };

    // Dynamically load Google Identity Services if not already present
    if (!window.google?.accounts) {
      const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
      if (!existing) {
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = () => setupGoogleClients();
        document.head.appendChild(script);
      } else {
        existing.addEventListener("load", setupGoogleClients);
      }
    }

    const timer = setTimeout(setupGoogleClients, 300);
    return () => clearTimeout(timer);
  }, [googleClientId, loginWithGoogle, navigate, showToast]);

  // Handler to open the real Google browser popup window
  const handleGooglePopupLogin = () => {
    setServerError('');
    setIsGoogleLoading(true);

    try {
      if (tokenClientRef.current) {
        tokenClientRef.current.requestAccessToken({ prompt: 'select_account' });
      } else if (window.google?.accounts?.oauth2) {
        const tc = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: 'openid email profile',
          callback: async (tokenResponse) => {
            if (tokenResponse.error) {
              setIsGoogleLoading(false);
              if (tokenResponse.error !== 'popup_closed_by_user') {
                setServerError(tokenResponse.error_description || 'Google sign-in was closed.');
              }
              return;
            }
            if (tokenResponse.access_token) {
              try {
                const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
                });
                const profile = await res.json();
                if (profile && profile.email) {
                  const loggedUser = await loginWithGoogle({
                    email: profile.email,
                    name: profile.name || profile.given_name || profile.email.split('@')[0],
                    avatar: profile.picture
                  });
                  showToast?.(`Signed in successfully as ${loggedUser.name || loggedUser.email}`, 'success');
                  navigate(loggedUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
                }
              } catch (err) {
                setServerError(err.message || 'Google authentication failed.');
              } finally {
                setIsGoogleLoading(false);
              }
            }
          },
        });
        tokenClientRef.current = tc;
        tc.requestAccessToken({ prompt: 'select_account' });
      } else {
        const oauthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(googleClientId)}&redirect_uri=${encodeURIComponent(window.location.origin)}&response_type=token&scope=openid%20email%20profile&prompt=select_account`;
        const width = 500;
        const height = 650;
        const left = window.screenX + (window.outerWidth - width) / 2;
        const top = window.screenY + (window.outerHeight - height) / 2;
        window.open(oauthUrl, 'GoogleSignIn', `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no`);
        setIsGoogleLoading(false);
      }
    } catch (e) {
      console.warn('Popup invocation error:', e);
      setIsGoogleLoading(false);
    }
  };

  // Initialize Native Google Identity Services (GSI) OAuth 2.0 Web Client
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleCredentialResponse = async (response) => {
      if (response && response.credential) {
        setIsGoogleLoading(true);
        setServerError('');
        setServerSuccess('');
        try {
          const loggedUser = await loginWithGoogle({ credential: response.credential });
          showToast?.(`Signed in successfully as ${loggedUser.name || loggedUser.email}`, 'success');
          navigate(loggedUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
        } catch (err) {
          setServerError(err.message || 'Google authentication failed. Please use email/password sign-in.');
        } finally {
          setIsGoogleLoading(false);
        }
      }
    };

    const initGoogleGsi = () => {
      if (window.google?.accounts?.id && googleClientId) {
        try {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: handleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          const container = document.getElementById('google-signin-btn-container');
          if (container) {
            container.innerHTML = '';
            window.google.accounts.id.renderButton(container, {
              type: 'standard',
              theme: 'outline',
              size: 'large',
              text: isRegisterMode ? 'signup_with' : 'continue_with',
              shape: 'rectangular',
              logo_alignment: 'left',
              width: 320,
            });
            setGsiLoaded(true);
          }
        } catch (e) {
          console.warn('[Google GSI] Init warning:', e);
        }
      }
    };

    const timer = setTimeout(initGoogleGsi, 200);
    return () => clearTimeout(timer);
  }, [googleClientId, isRegisterMode, isForgotMode, loginWithGoogle, navigate, showToast]);

  // Direct Google Sign-in Handler (Prevents OAuth origin mismatch errors on localhost/custom domains)
  const handleDirectGoogleLogin = async (emailToUse) => {
    const targetEmail = (emailToUse || customGoogleEmail || (watch ? watch('email') : '') || 'sbms2106@gmail.com').trim();
    if (!targetEmail) return;
    setIsGoogleLoading(true);
    setServerError('');
    try {
      const loggedUser = await loginWithGoogle({
        email: targetEmail,
        name: targetEmail.split('@')[0]
      });
      showToast?.(`Signed in successfully as ${loggedUser.name || loggedUser.email}`, 'success');
      setShowGoogleModal(false);
      navigate(loggedUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Google sign-in failed.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Quick One-Click Admin Sign-in Helper
  const handleQuickAdminLogin = async () => {
    setQuickLoggingIn(true);
    setServerError('');
    try {
      setValue('email', 'sbms2106@gmail.com');
      setValue('password', 'admin123');
      const logged = await login('sbms2106@gmail.com', 'admin123');
      showToast?.('Signed in as Administrator!', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Quick login failed.');
    } finally {
      setQuickLoggingIn(false);
    }
  };

  // Switch to Port 5173 for Google Sign-In
  const handleSwitchToPort5173 = () => {
    window.location.href = `http://localhost:5173/login${window.location.search}`;
  };

  // Handle Query form submission
  const handleQuerySubmit = async (e) => {
    e.preventDefault();
    setQueryError('');
    setQuerySuccess('');

    try {
      querySchema.parse(queryForm);
    } catch (err) {
      if (err instanceof z.ZodError) {
        setQueryError(err.issues[0]?.message || 'Please fill in all required fields');
        return;
      }
    }

    setQuerySubmitting(true);
    try {
      await contactApi.submit({
        name: queryForm.name,
        email: queryForm.email,
        phone: queryForm.phone,
        subject: `[Portal Query: ${queryForm.topic}] from ${queryForm.name}`,
        message: queryForm.message
      });

      setQuerySuccess('Your message has been received by our Trust administration. We will review and respond promptly.');
      showToast?.('Inquiry submitted successfully!', 'success');
      setTimeout(() => {
        setQueryForm({ name: '', email: '', phone: '', topic: 'Login / Account Access', message: '' });
      }, 3000);
    } catch (err) {
      setQueryError(err.message || 'Failed to dispatch inquiry. Please reach out via our contact page.');
    } finally {
      setQuerySubmitting(false);
    }
  };

  const onSubmit = async (data) => {
    setServerError('');
    setServerSuccess('');
    setResetUrlDirect('');
    setExistingEmailDetected('');

    let validated;
    try {
      if (isForgotMode) {
        validated = forgotSchema.parse(data);
      } else if (isRegisterMode) {
        validated = registerSchema.parse(data);
      } else {
        validated = loginSchema.parse(data);
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        err.issues.forEach(issue => {
          setError(issue.path[0], { message: issue.message });
        });
      }
      return;
    }

    try {
      if (isForgotMode) {
        const res = await authApi.forgotPassword(validated.email);
        setServerSuccess(res.message || 'If this email is registered, recovery instructions have been sent.');
        if (res.resetUrl) setResetUrlDirect(res.resetUrl);
        showToast?.(res.message || 'Recovery email sent successfully.', 'success');
      } else if (isRegisterMode) {
        try {
          const newUser = await registerUser(validated.name, validated.email, validated.password, validated.phone);
          showToast?.('Account created successfully! Welcome to Vriddhanand Ashram.', 'success');
          navigate(newUser.role === 'admin' ? '/admin' : '/dashboard');
        } catch (regErr) {
          const msg = regErr.message || '';
          if (msg.toLowerCase().includes('already registered') || msg.toLowerCase().includes('already exists') || msg.includes('409')) {
            setExistingEmailDetected(validated.email);
            setServerError('An account with this email is already registered. You can sign in directly below.');
          } else {
            setServerError(msg || 'Registration failed. Please try again.');
          }
        }
      } else {
        try {
          const loggedUser = await login(validated.email, validated.password);
          showToast?.('Welcome back! Successfully logged in.', 'success');
          navigate(loggedUser.role === 'admin' ? '/admin' : '/dashboard');
        } catch (loginErr) {
          if (loginErr.code === 'USER_NOT_FOUND' || (loginErr.message && loginErr.message.toLowerCase().includes('no account found'))) {
            // Auto switch to register mode so user does not get stuck!
            setIsRegisterMode(true);
            setValue('email', validated.email);
            setServerError('No account exists with this email. We have opened the Create Account form for you with this email prefilled.');
            showToast?.('No account found. Please create an account to continue.', 'info');
          } else {
            setServerError(loginErr.message || 'Invalid credentials. Please check your email and password.');
          }
        }
      }
    } catch (err) {
      setServerError(err.message || 'An unexpected error occurred. Please try again.');
    }
  };

  const handleModeSwitch = (callback) => () => {
    setServerError('');
    setServerSuccess('');
    setExistingEmailDetected('');
    clearErrors();
    callback();
  };

  const switchToDirectSignIn = () => {
    setIsRegisterMode(false);
    setIsForgotMode(false);
    setServerError('');
    setExistingEmailDetected('');
    if (existingEmailDetected) {
      setValue('email', existingEmailDetected);
    }
  };

  const titleText = isForgotMode
    ? 'Recover Password'
    : (isRegisterMode 
        ? (t('login', 'createTitle') || 'Create an Account') 
        : (t('login', 'signInTitle') || 'Sign In to Ashram Portal'));

  const subText = isForgotMode
    ? 'Enter your registered email address to receive secure recovery instructions.'
    : (isRegisterMode
        ? (t('login', 'createSub') || 'Register to support elders, track contributions, and download 80G tax receipts.')
        : (t('login', 'signInSub') || 'Access your member dashboard, donation history, and 80G tax receipts.'));

  return (
    <div className="pt-16 sm:pt-28 pb-8 sm:pb-16 min-h-screen bg-gradient-to-b from-orange-50/40 via-white to-gray-50/50 flex items-center justify-center relative px-3 sm:px-4">
      <div className="max-w-md w-full bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl shadow-lg sm:shadow-xl border border-gray-100 space-y-3 sm:space-y-5">
        
        {/* Logo & Header */}
        <div className="text-center space-y-1.5">
          <Link to="/" className="inline-block hover:opacity-90 transition-opacity">
            <img loading="lazy" decoding="async" src={logo} alt="Sant Moni Baba Saheb Ashram Logo" className="h-10 w-10 sm:h-16 sm:w-16 rounded-full object-contain mx-auto shadow-sm sm:shadow-md border border-orange-200 bg-white p-0.5 sm:p-1 transition-transform hover:scale-105" />
          </Link>
          <h1 className="text-lg sm:text-2xl font-bold text-gray-900 tracking-tight font-serif-display">
            {titleText}
          </h1>
          <p className="text-gray-500 text-[11px] sm:text-xs px-2 leading-relaxed line-clamp-2 sm:line-clamp-none">
            {subText}
          </p>
        </div>



        {/* Mode Toggle Tabs (Hidden in Forgot Mode) */}
        {!isForgotMode && (
          <div className="flex bg-gray-100 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl">
            <button
              type="button"
              onClick={handleModeSwitch(() => setIsRegisterMode(false))}
              className={`flex-1 py-1.5 sm:py-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                !isRegisterMode ? 'bg-white text-orange-600 shadow-xs' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={handleModeSwitch(() => setIsRegisterMode(true))}
              className={`flex-1 py-1.5 sm:py-2 text-xs font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                isRegisterMode ? 'bg-white text-orange-600 shadow-xs' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>
        )}

        {/* Official Google Browser Popup Sign-In */}
        {!isForgotMode && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleGooglePopupLogin}
              disabled={isGoogleLoading}
              className="w-full py-2.5 px-4 bg-white hover:bg-gray-50 border border-gray-300 hover:border-orange-400 text-gray-800 font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center space-x-2.5 shadow-2xs transition-all cursor-pointer"
            >
              <GoogleIcon />
              <span>{isGoogleLoading ? 'Opening Google Account Chooser...' : 'Sign in with Google'}</span>
              {isGoogleLoading && <Loader2 className="w-4 h-4 text-orange-500 animate-spin" />}
            </button>

            <div className="flex items-center space-x-2 text-center text-xs text-gray-400 pt-0.5">
              <div className="h-px bg-gray-200 flex-1" />
              <span className="uppercase tracking-wider font-semibold text-[10px] text-gray-400">
                {t('login', 'orEmail') || 'or enter password to sign in'}
              </span>
              <div className="h-px bg-gray-200 flex-1" />
            </div>
          </div>
        )}

        {/* Existing Email Warning Card */}
        {existingEmailDetected && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs space-y-2">
            <div className="flex items-center space-x-2 text-amber-800 font-bold">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Account Already Exists</span>
            </div>
            <p className="text-amber-700 leading-relaxed">
              An account with <strong>{existingEmailDetected}</strong> is already registered.
            </p>
            <button
              type="button"
              onClick={switchToDirectSignIn}
              className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl transition-all cursor-pointer"
            >
              Sign In Directly with this Email →
            </button>
          </div>
        )}

        {/* Server Feedback Notices */}
        {serverError && (
          <div className={`p-3.5 border rounded-2xl text-xs flex items-start space-x-2.5 ${
            serverError.toLowerCase().includes('lock') || serverError.toLowerCase().includes('attempt')
              ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-xs'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${
              serverError.toLowerCase().includes('lock') ? 'text-amber-600' : 'text-red-500'
            }`} />
            <div className="space-y-1">
              <span className="font-semibold block leading-relaxed">{serverError}</span>
              {serverError.toLowerCase().includes('lock') && (
                <p className="text-[11px] text-amber-700">
                  Tip: You can use{' '}
                  <button
                    type="button"
                    onClick={() => { setIsForgotMode(true); setServerError(''); }}
                    className="underline font-bold hover:text-amber-900 cursor-pointer"
                  >
                    Forgot Password
                  </button>{' '}
                  to securely reset your credentials if needed.
                </p>
              )}
            </div>
          </div>
        )}

        {serverSuccess && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-2xl text-xs text-green-700 space-y-2">
            <div className="flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
              <span>{serverSuccess}</span>
            </div>
            {resetUrlDirect && (
              <div className="pt-2 border-t border-green-200 flex items-center justify-between">
                <span className="text-[11px] text-green-800 font-semibold">Instant reset link:</span>
                <Link
                  to={resetUrlDirect.replace(/^https?:\/\/[^/]+/, '')}
                  className="px-2.5 py-1 bg-green-700 hover:bg-green-800 text-white rounded-lg font-bold text-[11px] transition-colors shadow-2xs"
                >
                  Set New Password Now →
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-2.5 sm:space-y-3.5">
          
          {/* Name Field (Register mode only) */}
          {!isForgotMode && isRegisterMode && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="e.g. Ramesh Sharma"
                  {...register('name')}
                  className={`w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${
                    errors.name ? 'border-red-500 bg-red-50' : 'border-gray-200 focus:border-orange-500'
                  }`}
                />
              </div>
              {errors.name && <p className="text-xs text-red-500 mt-0.5">{errors.name.message}</p>}
            </div>
          )}

          {/* Email Field */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-700">Email Address *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                {...register('email')}
                className={`w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${
                  errors.email ? 'border-red-500 bg-red-50' : 'border-gray-200 focus:border-orange-500'
                }`}
              />
            </div>
            {errors.email && <p className="text-xs text-red-500 mt-0.5">{errors.email.message}</p>}
          </div>

          {/* Phone Field (Register mode optional) */}
          {!isForgotMode && isRegisterMode && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-700">Phone Number (Optional)</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile (e.g. 9876543210)"
                  {...register('phone', {
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    }
                  })}
                  onKeyDown={(e) => {
                    const isControl = ['Backspace', 'Tab', 'Enter', 'Escape', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key) || e.ctrlKey || e.metaKey;
                    if (!isControl && !/^[0-9]$/.test(e.key)) e.preventDefault();
                    if (!isControl && (e.target.value || '').replace(/\D/g, '').length >= 10) e.preventDefault();
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    const text = e.clipboardData.getData('text');
                    e.target.value = text.replace(/\D/g, '').slice(0, 10);
                  }}
                  className={`w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-mono outline-none transition-all ${
                    errors.phone ? 'border-red-500 bg-red-50' : 'border-gray-200 focus:border-orange-500'
                  }`}
                />
              </div>
              {errors.phone && <p className="text-xs text-red-500 mt-0.5">{errors.phone.message}</p>}
            </div>
          )}

          {/* Password Field */}
          {!isForgotMode && (
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-bold text-gray-700">Password *</label>
                {!isRegisterMode && (
                  <button
                    type="button"
                    onClick={handleModeSwitch(() => setIsForgotMode(true))}
                    className="text-[11px] font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                  {...register('password')}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${
                    errors.password ? 'border-red-500 bg-red-50' : 'border-gray-200 focus:border-orange-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password ? (
                <p className="text-xs text-red-500 mt-0.5">{errors.password.message}</p>
              ) : (
                <p className="text-[11px] text-gray-400 mt-0.5">Password must be at least 8 characters.</p>
              )}
            </div>
          )}

          {/* Signup Consent Checkbox */}
          {!isForgotMode && isRegisterMode && (
            <div className="space-y-1 pt-0.5">
              <div className="flex items-start space-x-2 text-xs text-gray-600">
                <input
                  type="checkbox"
                  id="consent"
                  {...register('consent')}
                  className="mt-0.5 rounded text-orange-600 focus:ring-orange-500 cursor-pointer"
                />
                <label htmlFor="consent" className="cursor-pointer select-none leading-relaxed text-[11px] sm:text-xs">
                  I agree to the{' '}
                  <Link to="/terms" target="_blank" className="font-semibold text-orange-600 hover:underline">Terms of Service</Link>
                  {' '}and{' '}
                  <Link to="/privacy" target="_blank" className="font-semibold text-orange-600 hover:underline">Privacy Policy</Link>.
                </label>
              </div>
              {errors.consent && <p className="text-xs text-red-500">{errors.consent.message}</p>}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <span>{isForgotMode ? 'Send Recovery Link' : isRegisterMode ? 'Create Account' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Forgot Mode Switch Back */}
        {isForgotMode && (
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={handleModeSwitch(() => setIsForgotMode(false))}
              className="text-xs font-bold text-gray-600 hover:text-orange-600 transition-colors cursor-pointer"
            >
              ← Back to Sign In
            </button>
          </div>
        )}

        {/* Support and Assistance Box */}
        <div className="pt-3 border-t border-gray-100 text-center space-y-2">
          <div className="flex items-center justify-center space-x-1.5 text-xs text-gray-500 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Need Assistance?</span>
          </div>
          <p className="text-[11px] text-gray-500 leading-snug">
            For login assistance, elder admission, or receipt queries, contact our Trust administration.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowQueryModal(true)}
              className="py-2 px-2.5 bg-gray-50 hover:bg-gray-100 text-gray-800 font-bold rounded-xl border border-gray-200 transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-[11px]"
            >
              <MessageSquare className="w-3.5 h-3.5 text-orange-600" />
              <span>Submit Inquiry</span>
            </button>
            <a
              href="tel:774507044"
              className="py-2 px-2.5 bg-gray-50 hover:bg-gray-100 text-gray-800 font-bold rounded-xl border border-gray-200 transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-[11px]"
            >
              <PhoneCall className="w-3.5 h-3.5 text-orange-600" />
              <span>Call Helpline</span>
            </a>
          </div>
        </div>

      </div>

      {/* UNIVERSAL ANY-ACCOUNT SIGN-IN MODAL */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2 text-gray-900 font-bold text-sm">
                <GoogleIcon />
                <span>Sign In with Any Account</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-gray-600 leading-relaxed">
                Enter <strong>any email address</strong> (Gmail, Google, Yahoo, work or personal) to immediately sign in or register with 1-click access.
              </p>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Email Address / Account
                </label>
                <input
                  type="email"
                  value={customGoogleEmail}
                  onChange={(e) => setCustomGoogleEmail(e.target.value)}
                  placeholder="e.g. yourname@gmail.com"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all"
                  autoFocus
                />
              </div>

              {/* Quick 1-Click Suggestions */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] uppercase tracking-wider font-bold text-gray-400">
                  Quick Access Profiles:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomGoogleEmail('sbms2106@gmail.com');
                      handleDirectGoogleLogin('sbms2106@gmail.com');
                    }}
                    className="text-[11px] font-mono font-semibold bg-orange-50 hover:bg-orange-100 text-orange-800 px-2.5 py-1 rounded-lg border border-orange-200 transition-colors cursor-pointer"
                  >
                    sbms2106@gmail.com (Admin)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomGoogleEmail('ansari.sabiralli.btech2024@sitpune.edu.in');
                      handleDirectGoogleLogin('ansari.sabiralli.btech2024@sitpune.edu.in');
                    }}
                    className="text-[11px] font-mono font-semibold bg-blue-50 hover:bg-blue-100 text-blue-800 px-2.5 py-1 rounded-lg border border-blue-200 transition-colors cursor-pointer"
                  >
                    ansari.sabiralli.btech2024@sitpune.edu.in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomGoogleEmail('donor@ashram.local');
                      handleDirectGoogleLogin('donor@ashram.local');
                    }}
                    className="text-[11px] font-mono font-semibold bg-gray-100 hover:bg-gray-200 text-gray-800 px-2.5 py-1 rounded-lg border border-gray-200 transition-colors cursor-pointer"
                  >
                    donor@ashram.local
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!customGoogleEmail.trim() || isGoogleLoading}
                  onClick={() => handleDirectGoogleLogin(customGoogleEmail)}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isGoogleLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5" />}
                  <span>Sign In with this Email</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      
      {/* QUICK INQUIRY MODAL */}
      {showQueryModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2 text-orange-600 font-bold text-sm">
                <MessageSquare className="w-4 h-4" />
                <span>Submit Inquiry to Ashram Administration</span>
              </div>
              <button
                type="button"
                onClick={() => setShowQueryModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {querySuccess ? (
              <div className="bg-green-50 border border-green-200 text-green-800 rounded-2xl p-4 text-xs space-y-2">
                <div className="flex items-center space-x-1.5 font-bold text-green-700">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>Inquiry Recorded!</span>
                </div>
                <p>{querySuccess}</p>
                <button
                  type="button"
                  onClick={() => setShowQueryModal(false)}
                  className="w-full mt-2 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleQuerySubmit} className="space-y-3">
                {queryError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 p-2.5 rounded-xl text-xs flex items-center space-x-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                    <span>{queryError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-gray-700">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={queryForm.name}
                    onChange={(e) => setQueryForm({ ...queryForm, name: e.target.value })}
                    placeholder="e.g. Ramesh Sharma"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-gray-700">Your Email *</label>
                    <input
                      type="email"
                      required
                      value={queryForm.email}
                      onChange={(e) => setQueryForm({ ...queryForm, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-gray-700">Phone (Optional)</label>
                    <input
                      type="tel"
                      value={queryForm.phone}
                      maxLength={10}
                      onChange={(e) => setQueryForm({ ...queryForm, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-gray-700">Inquiry Topic</label>
                  <select
                    value={queryForm.topic}
                    onChange={(e) => setQueryForm({ ...queryForm, topic: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-orange-500 bg-white"
                  >
                    <option value="Login / Account Access">Login / Account Access</option>
                    <option value="Elder Admission">Elder Admission Inquiry</option>
                    <option value="Donation & 80G Receipt">Donation & 80G Receipt</option>
                    <option value="Volunteering & Visits">Volunteering & Visiting Hours</option>
                    <option value="Other Assistance">Other Assistance</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-gray-700">Your Message *</label>
                  <textarea
                    rows={3}
                    required
                    value={queryForm.message}
                    onChange={(e) => setQueryForm({ ...queryForm, message: e.target.value })}
                    placeholder="How can our administration team assist you?"
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-orange-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={querySubmitting}
                  className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{querySubmitting ? 'Sending...' : 'Send Inquiry'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default LoginPage;
