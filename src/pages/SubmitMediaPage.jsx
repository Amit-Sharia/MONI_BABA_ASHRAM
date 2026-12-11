import React, { useState, useRef, useEffect, useCallback } from 'react';
import { galleryApi, mediaSubmissionsApi } from '../api/client.js';
import { Link } from 'react-router-dom';
import { 
  Loader2,
  UploadCloud, Camera, Video, CheckCircle2, AlertCircle, 
  Sparkles, ArrowLeft, ShieldCheck, X, FileText, Check, Eye
} from 'lucide-react';
import { FormInput } from '../components/common/FormInput';
import ReCaptchaBadge from '../components/common/ReCaptchaBadge';
import { getRecaptchaToken } from '../services/recaptcha';
import { useSEO } from '../hooks/useSEO';
import FadeInWhenVisible from '../components/common/FadeInWhenVisible';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  'Ashram Life',
  'Daily Life',
  'Elder Activities',
  'Cultural Events',
  'Festivals',
  'Medical & Care',
  'Volunteers',
  'Lonavala Project'
];

export const SubmitMediaPage = ({ showToast }) => {
  const { t, translateText } = useLanguage();
  const { user } = useAuth();
  useSEO({
    title: 'Submit Photo or Video | SBMS Vriddh Anand Ashram',
    description: 'Submit your photos or videos of visits, seva, and celebrations to Sant Baba Moni Sahib Vriddh Anand Ashram for publication in the ashram gallery.'
  });

  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isVideo, setIsVideo] = useState(false);
  const [submitterName, setSubmitterName] = useState('');
  const [submitterEmail, setSubmitterEmail] = useState('');
  const [submitterPhone, setSubmitterPhone] = useState('');

  // Auto-fill logged-in user details
  useEffect(() => {
    const cleanPhone = (p) => {
      if (!p) return '';
      const digits = String(p).replace(/[^0-9]/g, '');
      return digits.length > 10 ? digits.slice(-10) : digits;
    };

    if (user) {
      if (user.name && !submitterName) setSubmitterName(user.name);
      if (user.email && !submitterEmail) setSubmitterEmail(user.email);
      if (user.phone && !submitterPhone) setSubmitterPhone(cleanPhone(user.phone));
    } else {
      try {
        const stored = localStorage.getItem('va_user');
        if (stored) {
          const u = JSON.parse(stored);
          if (u?.name && !submitterName) setSubmitterName(u.name);
          if (u?.email && !submitterEmail) setSubmitterEmail(u.email);
          if (u?.phone && !submitterPhone) setSubmitterPhone(cleanPhone(u.phone));
        }
      } catch {}
    }
  }, [user]);
  const [caption, setCaption] = useState('');
  const [description, setDescription] = useState('');
  const CORE_ALBUM_TITLES = [
    'Ashram Sanctuaries & Hill View Grounds',
    'Elder Care & Daily Living',
    'Spiritual Serenity & Meditation',
    'Recreation & Community Bonding',
    'Historic Milestone: Ghazal Bahaar'
  ];

  const [category, setCategory] = useState('Elder Care & Daily Living');
  const [existingAlbums, setExistingAlbums] = useState(CORE_ALBUM_TITLES);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');

  const reloadAlbums = useCallback(() => {
    galleryApi.getAll(true)
      .then(d => {
        const serverDeleted = (d?.deleted_albums || []).map(x => String(x.title || x.raw_id || "").toLowerCase());
        const localDeleted = (() => {
          try { return JSON.parse(localStorage.getItem("va_deleted_album_ids") || "[]"); } catch { return []; }
        })();
        const allDeleted = Array.from(new Set([...serverDeleted, ...localDeleted.map(s => String(s).toLowerCase())]));

        const fetched = (d?.albums || [])
          .filter(a => !allDeleted.includes(String(a.id).toLowerCase()) && !allDeleted.includes(String(a.title || "").toLowerCase()))
          .map(a => a.title)
          .filter(Boolean);

        const base = CORE_ALBUM_TITLES.filter(t => !allDeleted.includes(t.toLowerCase()));
        const uniqueAlbums = Array.from(new Set([...fetched, ...base]));
        setExistingAlbums(uniqueAlbums);
        if (uniqueAlbums.length > 0) {
          setCategory(prev => (prev && uniqueAlbums.includes(prev)) ? prev : uniqueAlbums[0]);
        }
      })
      .catch(() => {
        setExistingAlbums(CORE_ALBUM_TITLES);
      });
  }, []);

  useEffect(() => {
    reloadAlbums();
    window.addEventListener("gallery_updated", reloadAlbums);
    const handleStorage = (e) => {
      if (e.key === "va_gallery_sync_ts") reloadAlbums();
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("gallery_updated", reloadAlbums);
      window.removeEventListener("storage", handleStorage);
    };
  }, [reloadAlbums]);
  const [consent, setConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStep, setUploadStep] = useState(1);
  const [uploadProgressPct, setUploadProgressPct] = useState(15);

  useEffect(() => {
    if (!isSubmitting) {
      setUploadStep(1);
      setUploadProgressPct(15);
      return;
    }
    const t1 = setInterval(() => {
      setUploadProgressPct(prev => {
        if (prev >= 92) return prev;
        return prev + Math.floor(Math.random() * 8) + 3;
      });
    }, 300);

    const t2 = setTimeout(() => setUploadStep(2), 1200);
    const t3 = setTimeout(() => setUploadStep(3), 2600);

    return () => {
      clearInterval(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isSubmitting]);
  const [submittedData, setSubmittedData] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;
    setError(null);

    const ext = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();
    const validImageExts = ['.jpg', '.jpeg', '.png', '.webp'];
    const validVideoExts = ['.mp4', '.webm', '.mov'];

    const fileIsImage = validImageExts.includes(ext) || selectedFile.type.startsWith('image/');
    const fileIsVideo = validVideoExts.includes(ext) || selectedFile.type.startsWith('video/');

    if (!fileIsImage && !fileIsVideo) {
      setError('Please upload a supported format: JPG, PNG, WEBP (Images) or MP4, WEBM, MOV (Videos).');
      return;
    }

    // Size checks: 25MB for images, 100MB for videos
    const maxSizeBytes = fileIsVideo ? 100 * 1024 * 1024 : 25 * 1024 * 1024;
    if (selectedFile.size > maxSizeBytes) {
      setError(`File exceeds maximum size limit of ${fileIsVideo ? '100MB' : '25MB'}.`);
      return;
    }

    setFile(selectedFile);
    setIsVideo(fileIsVideo);

    const previewUrl = URL.createObjectURL(selectedFile);
    setFilePreview(previewUrl);
  };

  const clearFile = () => {
    if (filePreview) URL.revokeObjectURL(filePreview);
    setFile(null);
    setFilePreview(null);
    setIsVideo(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!file) {
      setError('Please choose a photo or video to upload.');
      return;
    }
    if (!submitterName.trim()) {
      setError('Please provide your full name.');
      return;
    }
    if (!submitterEmail.trim() || !submitterEmail.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }
    if (!caption.trim()) {
      setError('Please provide a short caption or title for this media.');
      return;
    }
    if (!consent) {
      setError('Please confirm the consent checkbox before submitting.');
      return;
    }

    setIsSubmitting(true);
    showToast?.('⚡ Uploading and queuing media in background (FIFO queue)...', 'info');
    try {
      const recaptchaToken = await getRecaptchaToken('media_submission');

      const formData = new FormData();
      formData.append('media', file);
      formData.append('submitter_name', submitterName.trim());
      formData.append('submitter_email', submitterEmail.trim());
      formData.append('submitter_phone', submitterPhone.trim());
      formData.append('caption', caption.trim());
      formData.append('description', description.trim());
      const finalCategory = (isCustomCategory ? customCategory.trim() : category) || 'Daily Life';
      formData.append('category', finalCategory);
      formData.append('consent', 'true');
      formData.append('recaptcha_token', recaptchaToken);

      const data = await mediaSubmissionsApi.submit(formData);

      const generatedNum = data.trackingNumber || data.referenceCode || data.submissionId;
      setSubmittedData({
        id: data.submissionId,
        trackingNumber: generatedNum,
        caption: caption.trim(),
        category: finalCategory,
        submitterName: submitterName.trim(),
        fileName: file.name
      });
      showToast?.('Photo/video submitted for review successfully!', 'success');
      clearFile();
    } catch (err) {
      setError(err.message || 'An error occurred during upload. Please try again.');
      showToast?.(err.message || 'Submission error', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedData(null);
    setSubmitterName('');
    setSubmitterEmail('');
    setSubmitterPhone('');
    setCaption('');
    setDescription('');
    setConsent(false);
    clearFile();
  };

  return (
    <div className="pt-28 pb-20 bg-cream min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/gallery"
            className="inline-flex items-center space-x-2 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{translateText ? translateText('Back to Public Gallery') : 'Back to Public Gallery'}</span>
          </Link>
          <span className="text-xs text-gray-500 font-medium">{translateText ? translateText('Community Media Intake') : 'Community Media Intake'}</span>
        </div>

        {/* Header Banner */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            <span>{translateText ? translateText('Community Gallery Contributions') : 'Community Gallery Contributions'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            {translateText ? translateText('Submit a Photo or Video') : 'Submit a Photo or Video'}
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            {translateText ? translateText('Have you captured meaningful moments, seva activities, or festivals at Sant Baba Moni Sahib Vriddh Anand Ashram? Share your media with our community.') : 'Have you captured meaningful moments, seva activities, or festivals at Sant Baba Moni Sahib Vriddh Anand Ashram? Share your media with our community.'}
          </p>
        </div>

        {/* Process Explanation Alert */}
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 text-xs sm:text-sm space-y-1.5">
          <div className="flex items-center space-x-2 font-bold text-amber-900">
            <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{translateText ? translateText('Administrator Review & Approval Notice') : 'Administrator Review & Approval Notice'}</span>
          </div>
          <p className="text-gray-700 leading-relaxed text-xs">
            {translateText ? translateText('To preserve the privacy, dignity, and safety of our senior residents, all submissions are securely reviewed by Ashram administrators before publishing to the live website gallery.') : 'To preserve the privacy, dignity, and safety of our senior residents, all submissions are securely reviewed by Ashram administrators before publishing to the live website gallery.'}
          </p>
        </div>

        {/* Main Card */}
        {submittedData ? (
          <FadeInWhenVisible>
            <div className="bg-white rounded-3xl p-8 sm:p-12 border border-green-200 shadow-xl text-center space-y-6 max-w-xl mx-auto">
              <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto text-green-600 shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div className="space-y-3">
                <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-orange-100 to-amber-100 border border-orange-200 text-orange-950 text-sm font-extrabold font-mono shadow-xs">
                  <span>Tracking Number:</span>
                  <span className="text-orange-700 bg-white px-2 py-0.5 rounded-md border border-orange-200">#{submittedData.trackingNumber || submittedData.id}</span>
                </div>
                <h2 className="text-2xl font-extrabold text-gray-900">{translateText ? translateText("Media Received for Review") : "Media Received for Review"}</h2>
                <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong>{submittedData.submitterName}</strong>. Your media file (<em>{submittedData.fileName}</em>) for "<strong>{submittedData.caption}</strong>" has been queued for administrator review.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-orange-50/60 border border-orange-200 text-xs text-gray-700 text-left space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-medium">Tracking Reference:</span>
                  <strong className="font-mono text-orange-700 text-sm">#{submittedData.trackingNumber || submittedData.id}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-medium">Approval Status:</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[11px]">⏳ PENDING REVIEW</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 font-medium">Target Album:</span>
                  <span className="font-semibold text-gray-800">{submittedData.category}</span>
                </div>
                <div className="pt-2 border-t border-orange-100 text-[11px] text-gray-500 leading-normal">
                  💡 <strong>How to verify:</strong> Keep this 6-digit tracking number (#{submittedData.trackingNumber || submittedData.id}). Once the administrator approves and assigns its gallery position, you will find it in the public gallery bearing this reference number and its position order badge.
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm transition-all shadow-md cursor-pointer"
                >
                  {translateText ? translateText("Submit Another Photo / Video") : "Submit Another Photo / Video"}
                </button>
                <Link
                  to="/gallery"
                  className="px-6 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold text-xs sm:text-sm transition-all text-center"
                >
                  {translateText ? translateText("View Current Gallery") : "View Current Gallery"}
                </Link>
              </div>
            </div>
          </FadeInWhenVisible>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200/80 shadow-lg space-y-8">
            
            {/* Error Banner */}
            {error && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* 1. File Upload Dropzone */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                {translateText ? translateText('Choose Photo or Video') : 'Choose Photo or Video'} <span className="text-red-500">*</span>
              </label>

              {!filePreview ? (
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all ${
                    dragActive
                      ? 'border-orange-500 bg-orange-50/50 scale-[1.01]'
                      : 'border-gray-200 hover:border-orange-400 hover:bg-orange-50/20'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => e.target.files && handleFile(e.target.files[0])}
                  />
                  <div className="w-16 h-16 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mx-auto mb-4">
                    <UploadCloud className="w-8 h-8" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-base mb-1">
                    {translateText ? translateText('Drag and drop your file here, or browse') : 'Drag and drop your file here, or browse'}
                  </h3>
                  <p className="text-xs text-gray-500 max-w-md mx-auto mb-4">
                    Supported Images: <strong>JPG, PNG, WEBP</strong> (up to 25 MB)<br />
                    Supported Videos: <strong>MP4, WEBM, MOV</strong> (up to 100 MB)
                  </p>
                  <button
                    type="button"
                    className="px-5 py-2.5 rounded-xl bg-gray-900 text-white font-bold text-xs hover:bg-black transition-all"
                  >
                    Select File from Device
                  </button>
                </div>
              ) : (
                <div className="rounded-3xl border border-gray-200 p-4 bg-gray-50 space-y-4">
                  <div className="relative rounded-2xl overflow-hidden bg-black max-h-72 flex items-center justify-center">
                    {isVideo ? (
                      <video src={filePreview} controls className="max-h-72 w-full object-contain" />
                    ) : (
                      <img loading="lazy" decoding="async" src={filePreview} alt="Upload preview" className="max-h-72 w-full object-contain" />
                    )}
                    <button
                      type="button"
                      onClick={clearFile}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center transition-all cursor-pointer"
                      title="Remove file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs px-2 text-gray-600">
                    <div className="truncate max-w-xs">
                      <strong>{file?.name}</strong> ({(file?.size / (1024 * 1024)).toFixed(2)} MB)
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-orange-600 hover:text-orange-700 font-bold cursor-pointer"
                    >
                      Change File
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      onChange={(e) => e.target.files && handleFile(e.target.files[0])}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 2. Submitter Details Grid */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100 pb-2">
                {translateText ? translateText('1. YOUR CONTACT INFORMATION') : '1. Your Contact Information'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormInput
                  label={translateText ? translateText('Submitter Full Name') : 'Submitter Full Name'}
                  name="submitterName"
                  required
                  value={submitterName}
                  onChange={setSubmitterName}
                  placeholder="e.g. Ramesh Kulkarni"
                />
                <FormInput
                  label={translateText ? translateText('Email Address') : 'Email Address'}
                  name="submitterEmail"
                  type="email"
                  required
                  value={submitterEmail}
                  onChange={setSubmitterEmail}
                  placeholder="your.email@example.com"
                />
                <FormInput
                  label={translateText ? translateText('Phone Number (Optional)') : 'Phone Number (Optional)'}
                  name="submitterPhone"
                  type="tel"
                  value={submitterPhone}
                  onChange={setSubmitterPhone}
                  placeholder="10-digit mobile"
                />
              </div>
            </div>

            {/* 3. Media Context Grid */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100 pb-2">
                {translateText ? translateText('2. CAPTION & ALBUM CATEGORIZATION') : '2. Caption & Album Categorization'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label={translateText ? translateText('Title / Caption') : 'Title / Caption'}
                  name="caption"
                  required
                  value={caption}
                  onChange={setCaption}
                  placeholder="e.g. Bhajan Evening / Diwali Feast"
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 flex items-center justify-between">
                    <span>{translateText ? translateText('Target Album / Theme') : 'Target Album / Theme'} <span className="text-red-500">*</span></span>
                    {existingAlbums.length > 0 && (
                      <span className="text-[10px] text-gray-400 font-normal">({existingAlbums.length} active albums)</span>
                    )}
                  </label>
                  <select
                    id="submit-media-album-select"
                    value={isCustomCategory ? '__NEW__' : category}
                    onChange={(e) => {
                      if (e.target.value === '__NEW__') {
                        setIsCustomCategory(true);
                        setCustomCategory('');
                      } else {
                        setIsCustomCategory(false);
                        setCategory(e.target.value);
                      }
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none bg-white font-semibold text-gray-800 cursor-pointer shadow-xs"
                  >
                    {(existingAlbums.length > 0 ? existingAlbums : CATEGORIES).map(cat => (
                      <option key={cat} value={cat}>📁 {cat}</option>
                    ))}
                    <option value="__NEW__">➕ Other / Suggest New Theme...</option>
                  </select>

                  {isCustomCategory && (
                    <div className="pt-2 animate-in fade-in duration-150 space-y-1">
                      <label className="block text-[11px] font-bold text-orange-700">New Album / Theme Name *</label>
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => {
                          setCustomCategory(e.target.value);
                          setCategory(e.target.value);
                        }}
                        placeholder="e.g. Health Camp 2026 or Special Seva Day"
                        className="w-full px-4 py-2.5 rounded-xl border border-orange-300 text-xs sm:text-sm focus:border-orange-500 outline-none font-medium bg-white"
                        autoFocus
                      />
                    </div>
                  )}
                </div>
              </div>

              <FormInput
                label={translateText ? translateText('Detailed Description / Story (Optional)') : 'Detailed Description / Story (Optional)'}
                name="description"
                multiline
                rows={3}
                value={description}
                onChange={setDescription}
                placeholder="Share any background details: date, participants, or seva context..."
              />
            </div>

            {/* 4. Consent Checkbox */}
            <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-100 space-y-2">
              <label className="flex items-start space-x-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded text-orange-600 focus:ring-orange-500 cursor-pointer"
                />
                <span className="text-xs text-gray-700 leading-relaxed font-medium">
                  {translateText ? translateText('I confirm and consent: I am the owner of this photo/video or have explicit permission to submit it. I understand this media will be reviewed by the Sant Baba Moni Sahib Vriddh Anand Ashram coordinator before any public display.') : 'I confirm and consent: I am the owner of this photo/video or have explicit permission to submit it. I understand this media will be reviewed by the Sant Baba Moni Sahib Vriddh Anand Ashram coordinator before any public display.'}
                </span>
              </label>
            </div>

            {/* reCAPTCHA badge */}
            <ReCaptchaBadge />

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-bold text-sm sm:text-base flex items-center justify-center space-x-2 transition-all shadow-lg hover:shadow-orange-500/25 cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-5 h-5" />
              <span>{isSubmitting ? (translateText ? translateText('Submitting media...') : 'Uploading & Processing Media...') : (translateText ? translateText('Submit Photo / Video for Review') : 'Submit Photo / Video for Review')}</span>
            </button>

          </form>
        )}

        {/* Cool High-Tech Devotional Upload Animation Overlay */}
        {isSubmitting && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 rounded-3xl max-w-md w-full p-8 text-center text-white border border-orange-500/30 shadow-2xl space-y-6 relative overflow-hidden">
              
              {/* Animated Background Aura Glowing Blobs */}
              <div className="absolute -top-24 -left-24 w-52 h-52 bg-orange-500/25 rounded-full blur-3xl pointer-events-none animate-pulse" />
              <div className="absolute -bottom-24 -right-24 w-52 h-52 bg-amber-500/25 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: "700ms" }} />
              
              {/* Multi-Ring Futuristic Glowing Spinner */}
              <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-orange-500/20 animate-ping" />
                <div className="absolute inset-1 rounded-full border-4 border-t-orange-500 border-r-amber-400 border-b-transparent border-l-transparent animate-spin" style={{ animationDuration: "2s" }} />
                <div className="absolute inset-3 rounded-full border-2 border-b-amber-300 border-l-orange-400 border-t-transparent border-r-transparent animate-spin" style={{ animationDuration: "1.5s", animationDirection: "reverse" }} />
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center shadow-xl shadow-orange-500/40 relative z-10 transform rotate-3">
                  <UploadCloud className="w-8 h-8 text-white animate-bounce" />
                </div>
              </div>

              {/* Dynamic Status Title & Subtitle */}
              <div className="space-y-2 relative z-10">
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-amber-300 text-xs font-mono font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                  <span>{translateText ? translateText("SECURE TRANSMISSION IN PROGRESS") : "SECURE TRANSMISSION IN PROGRESS"}</span>
                </div>
                <h3 className="text-xl font-extrabold text-white font-serif-display tracking-tight">
                  {translateText ? translateText("Uploading & Processing Media...") : "Uploading & Processing Media..."}
                </h3>
                <p className="text-xs text-orange-200/90 leading-relaxed font-medium min-h-[36px]">
                  {uploadStep === 1 && (translateText ? translateText("Analyzing file format, securing reCAPTCHA token & preparing encryption...") : "Analyzing file format, securing reCAPTCHA token & preparing encryption...")}
                  {uploadStep === 2 && (translateText ? translateText("Optimizing file resolution, generating high-res thumbnail & buffering...") : "Optimizing file resolution, generating high-res thumbnail & buffering...")}
                  {uploadStep === 3 && (translateText ? translateText("Transmitting to Sant Baba Moni Sahib Vriddh Anand Ashram Admin Queue...") : "Transmitting to Sant Baba Moni Sahib Vriddh Anand Ashram Admin Queue...")}
                </p>
              </div>

              {/* Flowing Shimmer Progress Bar */}
              <div className="space-y-1.5 relative z-10">
                <div className="flex items-center justify-between text-[11px] font-mono text-gray-400">
                  <span>{translateText ? translateText("Progress") : "Progress"}</span>
                  <span className="text-amber-400 font-bold">{uploadProgressPct}%</span>
                </div>
                <div className="w-full bg-gray-800/90 rounded-full h-3.5 overflow-hidden p-0.5 border border-white/10 shadow-inner">
                  <div
                    className="bg-gradient-to-r from-orange-600 via-amber-400 to-orange-500 h-full rounded-full transition-all duration-300 shadow-lg shadow-orange-500/50"
                    style={{ width: uploadProgressPct + "%" }}
                  />
                </div>
              </div>

              {/* 3 Step Pipeline Pills */}
              <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] font-bold text-center">
                <div className={"p-2 rounded-xl border transition-all " + (uploadStep >= 1 ? "bg-orange-500/20 border-orange-400/40 text-amber-300" : "bg-gray-800/40 border-gray-700/40 text-gray-500")}>
                  1. Encrypt
                </div>
                <div className={"p-2 rounded-xl border transition-all " + (uploadStep >= 2 ? "bg-orange-500/20 border-orange-400/40 text-amber-300" : "bg-gray-800/40 border-gray-700/40 text-gray-500")}>
                  2. Optimize
                </div>
                <div className={"p-2 rounded-xl border transition-all " + (uploadStep >= 3 ? "bg-orange-500/20 border-orange-400/40 text-amber-300" : "bg-gray-800/40 border-gray-700/40 text-gray-500")}>
                  3. Queue
                </div>
              </div>

              <div className="flex items-center justify-center space-x-1.5 text-[11px] text-gray-400 font-sans">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>{translateText ? translateText("Please do not refresh this page...") : "Please do not refresh this page..."}</span>
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubmitMediaPage;
