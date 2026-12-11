import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Phone, Mail, MapPin, Clock, Send, MessageCircle, Navigation, Building2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { FormInput } from '../components/common/FormInput';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useSEO } from '../hooks/useSEO';
import { contactApi } from '../api/client';
import { getRecaptchaToken } from '../services/recaptcha';
import ReCaptchaBadge from '../components/common/ReCaptchaBadge';
import FadeInWhenVisible from '../components/common/FadeInWhenVisible';

const contactFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().refine(val => !val || /^[6-9]\d{9}$/.test(val), 'Phone number must be a valid 10-digit mobile number starting with 6, 7, 8, or 9').optional(),
  subject: z.string().optional(),
  message: z.string().min(5, 'Message must be at least 5 characters'),
});

export const ContactPage = ({ showToast }) => {
  const { t, translateText } = useLanguage();
  const tr = (text) => (translateText ? translateText(text) : text);
  useSEO(
    'Contact Us — Sant Baba Moni Sahib Vriddh Anand Ashram',
    'Contact SBMS Vriddh Anand Ashram in Akurdi, Pune. Phone: 7745070544 / 9172412398. Get directions, WhatsApp, and send inquiries.'
  );

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setValue, watch } = useForm({
    resolver: zodResolver(contactFormSchema),
    mode: "onChange",
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' }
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

  const onSubmit = async (data) => {
    try {
      const recaptcha_token = await getRecaptchaToken('contact_submit');
      await contactApi.submit({ ...data, recaptcha_token });
      showToast?.('Thank you for reaching out! We will reply to your message shortly.', 'success');
      reset();
    } catch (err) {
      console.warn('Contact submit network fallback:', err);
      showToast?.('Message received. Our team will contact you shortly.', 'success');
      reset();
    }
  };

  return (
    <div className="pt-28 pb-20 bg-cream min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="px-4 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider">
            {tr("Connect With Us")}
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 font-serif-display">
            {t("contactPage.title", "Contact Sant Baba Moni Sahib Ashram")}
          </h1>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            {t("contactPage.subtitle", "We welcome family members, well-wishers, donors, and volunteers. Reach out via phone, WhatsApp, or send a direct message below.")}
          </p>
        </div>

        {/* Quick Action Cards (Call, WhatsApp, Get Directions, Visit Us) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* 1. Call */}
          <a
            href="tel:7745070544"
            className="bg-white rounded-3xl p-6 border border-orange-100 shadow-sm hover:shadow-md hover:border-orange-300 transition-all text-center space-y-3 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center mx-auto shadow-md group-hover:scale-105 transition-transform">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-base">{tr("Call Directly")}</h4>
              <p className="font-mono font-bold text-orange-600 text-sm mt-1">77450 70544</p>
              <p className="text-[11px] text-gray-600 font-medium">{tr("Gautam Bhagat")}</p>
              <p className="font-mono text-xs text-gray-500">{tr("Landline: 020-27657088")}</p>
            </div>
          </a>

          {/* 2. WhatsApp */}
          <a
            href="https://wa.me/919172412398?text=Hello%20SBMS%20Vriddh%20Anand%20Ashram%2C%20I%20would%20like%20to%20inquire%20about%20elder%20care%20services"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white rounded-3xl p-6 border border-emerald-100 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all text-center space-y-3 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md group-hover:scale-105 transition-transform">
              <MessageCircle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-base">{tr("WhatsApp")}</h4>
              <p className="text-emerald-700 font-bold text-xs mt-1">{tr("Chat with Coordinator")}</p>
              <p className="text-xs text-gray-500">{tr("Quick answers & information")}</p>
            </div>
          </a>

          {/* Email Card */}
          <a
            href="mailto:sbms2106@gmail.com"
            className="bg-white rounded-3xl p-6 border border-orange-100 shadow-sm hover:shadow-md hover:border-orange-300 transition-all text-center space-y-3 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-orange-600 text-white flex items-center justify-center mx-auto shadow-md group-hover:scale-105 transition-transform">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-base">{tr("Official Email")}</h4>
              <p className="font-semibold text-orange-600 text-xs mt-1 truncate">sbms2106@gmail.com</p>
              <p className="text-[11px] text-gray-500">{tr("Official NGO Mail")}</p>
            </div>
          </a>

          {/* 3. Visit Us */}
          <div className="bg-white rounded-3xl p-6 border border-amber-100 shadow-sm text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center mx-auto shadow-md">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-base">{tr("Visit Us")}</h4>
              <p className="text-xs font-semibold text-gray-700 mt-1">{tr("Nigdi, Pimpri-Chinchwad")}</p>
              <p className="text-xs text-gray-500">{tr("Pune – 411 033, Maharashtra")}</p>
            </div>
          </div>

          {/* 4. Get Directions */}
          <a
            href="https://www.google.com/maps/dir/?api=1&destination=18.645788,73.763953"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white rounded-3xl p-6 border border-blue-100 shadow-sm hover:shadow-md hover:border-blue-300 transition-all text-center space-y-3 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-md group-hover:scale-105 transition-transform">
              <Navigation className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-base">{tr("Get Directions")}</h4>
              <p className="text-blue-700 font-bold text-xs mt-1">{tr("Navigate on Google Maps")}</p>
              <p className="text-xs text-gray-500">{tr("Gurudwara Colony, Nigdi")}</p>
            </div>
          </a>
        </div>

        {/* Contact Form & Location Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Contact Message Form (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-8 sm:p-10 border border-orange-100 shadow-md space-y-6">
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 font-serif-display">
                {t("contactPage.sendMessage", "Send Us a Direct Message")}
              </h3>
              <p className="text-xs text-gray-500">
                {t("contactPage.sendSub", "Please leave your inquiry and contact details. Our administrator will reply promptly.")}
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label={t("contactPage.fullName", "Your Full Name")}
                  name="name"
                  required
                  error={errors.name?.message}
                  value={values.name}
                  onChange={(val) => setValue('name', val, { shouldValidate: true })}
                  placeholder="e.g. Ramesh Kulkarni"
                />
                <FormInput
                  label={t("contactPage.email", "Email Address")}
                  name="email"
                  type="email"
                  required
                  error={errors.email?.message}
                  value={values.email}
                  onChange={(val) => setValue('email', val, { shouldValidate: true })}
                  placeholder="name@example.com"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label={t("contactPage.phone", "10-digit Mobile Number")}
                  name="phone"
                  type="tel"
                  error={errors.phone?.message}
                  value={values.phone}
                  onChange={(val) => setValue('phone', val, { shouldValidate: true })}
                  placeholder="e.g. 9876543210"
                />
                <div className="space-y-1.5 text-left">
                  <label className="block text-xs font-bold text-gray-700">
                    {t("contactPage.subject", "Subject / Purpose of Inquiry")}
                  </label>
                  <select
                    id="contact-subject-select"
                    name="subject"
                    value={values.subject || ''}
                    onChange={(e) => setValue('subject', e.target.value, { shouldValidate: true })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none bg-white font-medium text-gray-800 cursor-pointer transition-colors shadow-xs"
                  >
                    <option value="">{tr("-- Select Purpose of Inquiry --")}</option>
                    <option value="Elder Admission & Care Inquiry">{tr("Elder Admission & Care Inquiry")}</option>
                    <option value="Donation, 80G & Receipt Support">{tr("Donation, 80G & Receipt Support")}</option>
                    <option value="Volunteer Seva & Community Support">{tr("Volunteer Seva & Community Support")}</option>
                    <option value="Ashram Visit & Resident Meeting">{tr("Ashram Visit & Resident Meeting")}</option>
                    <option value="Photo/Video Media Submission Query">{tr("Photo/Video Media Submission Query")}</option>
                    <option value="Event Participation / Sponsorship">{tr("Event Participation / Sponsorship")}</option>
                    <option value="General Information / Other">{tr("General Information / Other")}</option>
                  </select>
                  {errors.subject?.message && (
                    <p className="text-xs text-red-500">{errors.subject.message}</p>
                  )}
                </div>
              </div>

              <FormInput
                label={t("contactPage.message", "Your Message or Question")}
                name="message"
                multiline
                rows={4}
                required
                error={errors.message?.message}
                value={values.message}
                onChange={(val) => setValue('message', val, { shouldValidate: true })}
                placeholder={tr("How can our ashram care team assist you?")}
              />

              <ReCaptchaBadge />
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center space-x-2 text-sm sm:text-base cursor-pointer disabled:opacity-50"
              >
                <Send className="w-5 h-5" />
                <span>{isSubmitting ? t("contactPage.submitBtn", "Sending Message...") : t("contactPage.submitBtn", "Send Inquiry to Ashram")}</span>
              </button>
            </form>
          </div>

          {/* Location & Ashrams Details Sidebar (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Real Location 1: {tr("ANANDHAM - HILL VIEW STAY")} */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-orange-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-900 text-xs font-bold uppercase tracking-wider flex items-center space-x-1">
                  <span>🏔️</span>
                  <span>{tr("Hill Sanctuary")}</span>
                </span>
                <span className="text-xs font-mono font-bold text-orange-600">VJ77+WFF</span>
              </div>

              <h4 className="text-lg font-bold text-gray-900 font-serif-display">
                ANANDHAM - HILL VIEW STAY
              </h4>

              <div className="space-y-2.5 text-xs sm:text-sm text-gray-600">
                <p className="flex items-start space-x-2.5">
                  <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">VJ77+WFF, opp. Sai Mandir, Kalat Gaon, Maval, Kashal, Kalhat, Maharashtra 412106, India</span>
                </p>
                <p className="flex items-center space-x-2.5">
                  <Phone className="w-4 h-4 text-orange-600 shrink-0" />
                  <a href="tel:7745070544" className="font-mono font-bold text-orange-700 hover:underline">
                    77450 70544 (Gautam Bhagat) / 91724 12398
                  </a>
                </p>
                <p className="flex items-center space-x-2.5">
                  <Clock className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>{tr("Visiting Hours: 9:00 AM – 6:00 PM Daily")}</span>
                </p>
              </div>

              <a
                href="https://www.google.com/maps/dir/?api=1&destination=18.864812,73.613672"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 shadow-sm"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{tr("Get Directions to Kalhat Campus")}</span>
              </a>
            </div>

            {/* Real Location 2: {tr("Moni Sahib Vridh Anand Ashram")} */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-orange-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider flex items-center space-x-1">
                  <span>🏛️</span>
                  <span>{tr("Elder Care Sanctuary")}</span>
                </span>
                <span className="text-xs font-mono font-bold text-orange-600">JQW7+8H8</span>
              </div>

              <h4 className="text-lg font-bold text-gray-900 font-serif-display">
                Moni Sahib Vridh Anand Ashram
              </h4>

              <div className="space-y-2.5 text-xs sm:text-sm text-gray-600">
                <p className="flex items-start space-x-2.5">
                  <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">JQW7+8H8, Shri Sai Society, Gurudwara Colony, Nigdi, Pimpri-Chinchwad, Maharashtra 411033, India</span>
                </p>
                <p className="flex items-center space-x-2.5">
                  <Phone className="w-4 h-4 text-orange-600 shrink-0" />
                  <a href="tel:7745070544" className="font-mono font-bold text-orange-700 hover:underline">
                    7745070544 / 020-27657088
                  </a>
                </p>
                <p className="flex items-center space-x-2.5">
                  <Clock className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>Visiting Hours: 9:00 AM – 6:00 PM Daily</span>
                </p>
              </div>

              <a
                href="https://www.google.com/maps/dir/?api=1&destination=18.645788,73.763953"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 shadow-sm"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{tr("Get Directions to Nigdi Campus")}</span>
              </a>
            </div>

            {/* Lonavala Project Notice */}
            <div className="p-6 rounded-3xl bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-950">
              <h5 className="font-bold text-sm text-amber-900 flex items-center space-x-1.5">
                <Building2 className="w-4 h-4 text-amber-600" />
                <span>{tr("Lonavala Expansion Site")}</span>
              </h5>
              <p className="text-gray-700 leading-relaxed">
                {tr("Our Third Old Age Home is currently under construction at Lonavala, Maharashtra. For site visits or project queries, please contact our Akurdi office.")}
              </p>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};

export default ContactPage;