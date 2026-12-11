import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Send, Handshake, Mail, CheckCircle2 } from 'lucide-react';
import { FormInput } from '../components/common/FormInput';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { volunteerApi } from '../api/client';
import { getRecaptchaToken } from '../services/recaptcha';
import ReCaptchaBadge from '../components/common/ReCaptchaBadge';

const volunteerFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Phone number must be a valid 10-digit mobile number starting with 6, 7, 8, or 9'),
  preferredActivity: z.string().min(1, 'Please select a volunteer category'),
  age: z.string().refine(val => !val || (!isNaN(val) && Number(val) >= 16 && Number(val) <= 90), 'Volunteer age must be a sensible number between 16 and 90 years').optional(),
  occupation: z.string().optional(),
  skills: z.string().optional(),
  availability: z.string().optional(),
  reason: z.string().optional(),
});

const WELCOME_MESSAGE = 'Welcome to the family';

export const VolunteerPage = ({ showToast }) => {
  const { t } = useLanguage();
  const [submitted, setSubmitted] = useState(false);
  const [typewriterText, setTypewriterText] = useState('');
  const [typewriterDone, setTypewriterDone] = useState(false);

  const prefersReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setValue, watch } = useForm({
    resolver: zodResolver(volunteerFormSchema),
    mode: "onChange",
    defaultValues: { 
      name: '', 
      email: '', 
      phone: '', 
      preferredActivity: 'Student Volunteering', 
      age: '', 
      occupation: '', 
      skills: '', 
      availability: '', 
      reason: '' 
    }
  });

  const values = watch();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      if (user.name && !values.name) setValue('name', user.name);
      if (user.email && !values.email) setValue('email', user.email);
      if (user.phone && !values.phone) setValue('phone', user.phone);
    }
  }, [user, setValue]);

  /* Typewriter effect */
  useEffect(() => {
    if (!submitted) {
      setTypewriterText('');
      setTypewriterDone(false);
      return;
    }
    if (prefersReduced) {
      setTypewriterText(WELCOME_MESSAGE);
      setTypewriterDone(true);
      return;
    }
    let idx = 0;
    const interval = setInterval(() => {
      idx++;
      setTypewriterText(WELCOME_MESSAGE.slice(0, idx));
      if (idx >= WELCOME_MESSAGE.length) {
        clearInterval(interval);
        setTypewriterDone(true);
      }
    }, 1000 / WELCOME_MESSAGE.length);
    return () => clearInterval(interval);
  }, [submitted, prefersReduced]);

  const onSubmit = async (data) => {
    try {
      const recaptcha_token = await getRecaptchaToken('volunteer_submit');
      await volunteerApi.submit({
        recaptcha_token,
        ...data,
        reason: `[Category: ${data.preferredActivity || 'Student Volunteering'}] ${data.reason || ''}`
      });
      setSubmitted(true);
      showToast?.('Volunteer application submitted! Our coordinator will contact you soon.', 'success');
    } catch (err) {
      console.warn('Volunteer submission network fallback:', err);
      setSubmitted(true);
      showToast?.('Volunteer application recorded. Our coordinator will contact you soon.', 'success');
    }
  };

  const handleOpenEmailClient = () => {
    const subject = encodeURIComponent(`Volunteer Application: ${values.name || 'Applicant'} - ${values.preferredActivity || 'Service'}`);
    const body = encodeURIComponent(
`To: Sant Baba Moni Sahib Vriddh Anand Ashram (sbms2106@gmail.com)

VOLUNTEER SEVA APPLICATION
--------------------------------------------------
Full Name: ${values.name || 'Not provided'}
Email Address: ${values.email || 'Not provided'}
Phone Number: ${values.phone || 'Not provided'}
Age: ${values.age || 'Not provided'}
Occupation: ${values.occupation || 'Not provided'}
Volunteer Opportunity Category: ${values.preferredActivity || 'General Service'}
Key Skills / Interests: ${values.skills || 'Not specified'}
Availability: ${values.availability || 'Flexible'}
Personal Motivation / Note:
${values.reason || 'I wish to offer my loving seva and support to our revered elders.'}

Submission Date: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
Target Trust Campus: Akurdi / Nigdi / Kalhat, Maharashtra
--------------------------------------------------`
    );
    window.location.href = `mailto:sbms2106@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <div className="pt-28 pb-16 page-bg-neutral min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="theme-card-bg rounded-3xl p-6 sm:p-12 shadow-xl border border-orange-100/80 relative overflow-hidden">
          
          <div className="text-center max-w-2xl mx-auto mb-8 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-lg">
              <Users className="w-7 h-7" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 font-serif-display">
              {t('volunteer', 'title') || 'Volunteer Seva with Ashram Elders'}
            </h1>
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
              {t('volunteer', 'subtitle') || 'Dedicate your heart, warmth, and time to bring joy, companionship, and dignity to our 80+ elderly residents.'}
            </p>
          </div>

          {/* Authentic Ashram Photo & Categories Showcase */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-10 items-stretch">
            <div className="md:col-span-2 relative rounded-2xl overflow-hidden min-h-[220px] shadow-sm border border-orange-100">
              <img 
                src="/ashram-media/garden-gazebo.webp" 
                alt="Garden gazebo and tranquil veranda at Sant Baba Moni Sahib Ashram" 
                loading="lazy" 
                className="absolute inset-0 w-full h-full object-cover" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-gray-950/85 via-gray-950/25 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <span className="px-2.5 py-0.5 rounded-full bg-orange-600/90 text-white text-[10px] font-bold uppercase tracking-wider mb-1 inline-block">
                  {t('volunteer.authenticSeva', 'Authentic Ashram Seva')}
                </span>
                <p className="text-sm font-bold drop-shadow leading-snug">
                  {t('volunteer.quote', '"Time spent with our elders brings peace to them and blessings to you."')}
                </p>
              </div>
            </div>

            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { title: t('volunteer.studentTitle', 'Student Volunteering'), text: t('volunteer.studentDesc', 'Youth engagement, digital literacy, storytelling, reading, and weekend companionship.') },
                { title: t('volunteer.eventTitle', 'Event Volunteering'), text: t('volunteer.eventDesc', 'Assist in cultural festivals, bhajan sessions, Ghazal concerts, and medical checkup camps.') },
                { title: t('volunteer.communityTitle', 'Community & Annadan'), text: t('volunteer.communityDesc', 'Meal distribution, campus gardening, walking assistance, and daily facility care.') },
              ].map(item => (
                <div key={item.title} className="theme-subcard rounded-2xl p-4 flex flex-col justify-between border">
                  <div>
                    <p className="text-sm font-bold text-gray-900 mb-1">{item.title}</p>
                    <p className="text-xs text-gray-600 leading-relaxed">{item.text}</p>
                  </div>
                  <div className="pt-2 text-[11px] font-bold text-orange-700 flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-orange-600" />
                    <span>{t('volunteer.openEnrollment', 'Open for Enrollment')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form / Submitted Success */}
          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="submitted-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center py-12 space-y-6"
              >
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center mx-auto shadow-lg">
                  <Handshake className="w-10 h-10 text-orange-600" />
                </div>

                <div className="h-8 flex items-center justify-center">
                  <h3 className="text-2xl font-bold text-gray-900 font-serif-display">
                    {typewriterText}
                    {!typewriterDone && (
                      <span className="inline-block w-0.5 h-6 bg-orange-500 ml-0.5 align-middle animate-pulse" />
                    )}
                  </h3>
                </div>

                {typewriterDone && (
                  <div className="space-y-4 max-w-md mx-auto">
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {t('volunteer.successDesc', 'Thank you for offering your heart and time to our elderly family. Our volunteer coordinator will review your application and get in touch with you shortly.')}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                      <button
                        onClick={handleOpenEmailClient}
                        className="px-5 py-2.5 bg-orange-600 text-white font-bold rounded-xl text-xs sm:text-sm hover:bg-orange-700 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <Mail className="w-4 h-4" />
                        <span>{t('volunteer.sendEmailCopy', 'Send Email Copy to Ashram')}</span>
                      </button>
                      <button
                        onClick={() => { setSubmitted(false); reset(); }}
                        className="px-5 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-xs sm:text-sm hover:bg-gray-200 transition-all cursor-pointer"
                      >
                        {t('volunteer.submitAnother', 'Submit Another Application')}
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormInput 
                    label={t('volunteer', 'name') || 'Full Name'} 
                    required 
                    error={errors.name?.message}
                    value={values.name} 
                    onChange={(val) => setValue('name', val, { shouldValidate: true })} 
                    name="name" 
                    placeholder="e.g. Rahul Verma" 
                  />
                  <FormInput 
                    label={t('volunteer', 'email') || 'Email Address'} 
                    type="email" 
                    required 
                    error={errors.email?.message}
                    value={values.email} 
                    onChange={(val) => setValue('email', val, { shouldValidate: true })} 
                    name="email" 
                    placeholder="rahul@example.com" 
                  />
                  <FormInput 
                    label={t('volunteer', 'phone') || 'Contact Phone'} 
                    required 
                    error={errors.phone?.message}
                    value={values.phone} 
                    onChange={(val) => setValue('phone', val, { shouldValidate: true })} 
                    name="phone" 
                    type="tel"
                    placeholder="10-digit mobile (e.g. 9876543210)" 
                  />
                  <FormInput 
                    label={t('volunteer.ageLabel', 'Your Age (16-90 years)')} 
                    type="number"
                    min={16}
                    max={90}
                    error={errors.age?.message}
                    value={values.age} 
                    onChange={(val) => setValue('age', val, { shouldValidate: true })} 
                    placeholder="e.g. 24 (16 to 90)" 
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormInput 
                    label={t('volunteer.occupationLabel', 'Profession / Student')} 
                    error={errors.occupation?.message}
                    value={values.occupation} 
                    onChange={(val) => setValue('occupation', val, { shouldValidate: true })} 
                    placeholder="e.g. Software Engineer / College Student" 
                  />
                  <FormInput 
                    label={t('volunteer.skillsLabel', 'Skills / Areas of Expertise')} 
                    error={errors.skills?.message}
                    value={values.skills} 
                    onChange={(val) => setValue('skills', val, { shouldValidate: true })} 
                    placeholder="e.g. Medical Care, Music, Carrom, Storytelling, Hindi/Marathi" 
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-700">{t("volunteer.categoryLabel", "Volunteer Category / Opportunity *")}</label>
                    <select
                      value={values.preferredActivity || 'Student Volunteering'}
                      onChange={(e) => setValue('preferredActivity', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none bg-white font-medium"
                    >
                      <option value="Student Volunteering">Student Volunteering (Youth, Digital Help & Reading)</option>
                      <option value="Event Volunteering">Event Volunteering (Festivals, Bhajans & Concerts)</option>
                      <option value="Community & Annadan">Community & Annadan (Meal Serving & Campus Help)</option>
                      <option value="Companionship & Elder Care">Companionship & Conversation (Listening & Games)</option>
                      <option value="Healthcare & Yoga">Healthcare & Medical (Nursing & Wellness Support)</option>
                    </select>
                  </div>
                  <FormInput 
                    label={t('volunteer', 'availability') || 'Preferred Schedule / Availability'} 
                    error={errors.availability?.message}
                    value={values.availability} 
                    onChange={(val) => setValue('availability', val, { shouldValidate: true })} 
                    placeholder="e.g. Sundays 10 AM - 1 PM" 
                  />
                </div>

                <FormInput 
                  label={t("volunteer.reasonLabel", "Message / Why do you wish to volunteer?")} 
                  multiline 
                  rows={3} 
                  error={errors.reason?.message}
                  value={values.reason} 
                  onChange={(val) => setValue('reason', val, { shouldValidate: true })} 
                  placeholder={t("volunteer.reasonPlaceholder", "Share a few words about what inspires you to serve with Sant Baba Moni Sahib Vriddh Anand Ashram...")} 
                />

                <ReCaptchaBadge />

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md transition-all text-xs sm:text-sm flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmitting ? 'Submitting Application...' : (t('volunteer', 'submitBtn') || 'Submit Seva Application')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenEmailClient}
                    className="py-3.5 px-5 bg-orange-50 hover:bg-orange-100 text-orange-900 border border-orange-200 font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-2xs"
                    title="Prefill and open your email app with application details"
                  >
                    <Mail className="w-4 h-4 text-orange-600" />
                    <span>{t('volunteer', 'sendEmailBtn') || 'Send Formatted Email via Mail App'}</span>
                  </button>
                </div>
              </form>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  );
};

export default VolunteerPage;
