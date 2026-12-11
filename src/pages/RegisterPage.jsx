import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Heart, Send, CheckCircle2 } from 'lucide-react';
import { FormInput } from '../components/common/FormInput';
import { useLanguage } from '../context/LanguageContext';
import { registrationsApi } from '../api/client';

const registrationFormSchema = z.object({
  guardian: z.string().min(2, 'Guardian name is required'),
  phone: z.string().min(10, 'Phone must be at least 10 digits'),
  email: z.string().email('Invalid email address'),
  relationship: z.string().min(1, 'Relationship is required'),
  seniorName: z.string().min(2, 'Senior name is required'),
  age: z.string().optional(),
  medical: z.string().optional(),
});

export const RegisterPage = ({ showToast }) => {
  const { t, translateText } = useLanguage();
  const [submitted, setSubmitted] = useState(false);

  const { handleSubmit, formState: { errors, isSubmitting }, reset, setValue, watch } = useForm({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      guardian: '', phone: '', email: '', relationship: '', seniorName: '', age: '', medical: ''
    }
  });

  const values = watch();

  const onSubmit = async (data) => {
    try {
      await registrationsApi.submit({
        guardian_name: data.guardian,
        guardian_phone: data.phone,
        guardian_email: data.email,
        elder_name: data.seniorName,
        elder_age: data.age,
        medical_conditions: data.medical
      });
      setSubmitted(true);
      showToast?.('Registration request submitted! Our medical team will reach out within 24 hours.', 'success');
    } catch (err) {
      showToast?.(err.message, 'error');
    }
  };

  return (
    <div className="pt-16 sm:pt-28 pb-8 sm:pb-16 bg-gradient-to-b from-amber-50/40 to-white min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-12 shadow-lg sm:shadow-xl border border-gray-100">
          
          <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-10 space-y-1.5 sm:space-y-3">
            <div className="w-9 h-9 sm:w-14 sm:h-14 mx-auto rounded-xl sm:rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md">
              <Heart className="w-4 h-4 sm:w-7 sm:h-7 fill-current" />
            </div>
            <h1 className="text-lg sm:text-3xl font-extrabold text-gray-900">{t('register', 'title')}</h1>
            <p className="text-gray-600 text-sm">{t('register', 'subtitle')}</p>
          </div>

          {submitted ? (
            <div className="text-center py-12 space-y-4">
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto" />
              <h3 className="text-2xl font-bold text-gray-900">Registration Inquiry Submitted</h3>
              <p className="text-gray-600 max-w-md mx-auto text-sm">
                We have received your registration inquiry for {values.seniorName || 'your loved one'}. Our healthcare coordinator will call you to schedule a consultation visit.
              </p>
              <button
                onClick={() => { setSubmitted(false); reset(); }}
                className="px-6 py-2.5 bg-amber-500 text-white font-semibold rounded-xl text-sm hover:bg-amber-600 cursor-pointer"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 sm:space-y-6">
              <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-orange-50/60 border border-orange-100 mb-2 sm:mb-6">
                <h3 className="font-bold text-orange-900 text-sm mb-1">Guardian / Contact Person Details</h3>
                <p className="text-xs text-orange-700">Please provide contact details of the primary family guardian.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label={t('register', 'guardian')} 
                  required 
                  error={errors.guardian?.message}
                  value={values.guardian} 
                  onChange={(val) => setValue('guardian', val, { shouldValidate: true })} 
                  placeholder="Guardian Name" 
                />
                <FormInput 
                  label={t('register', 'relationship')} 
                  required 
                  error={errors.relationship?.message}
                  value={values.relationship} 
                  onChange={(val) => setValue('relationship', val, { shouldValidate: true })} 
                  placeholder="e.g. Son / Daughter / Relative" 
                />
                <FormInput 
                  label={t('register', 'phone')} 
                  name="phone"
                  type="tel"
                  maxLength={10}
                  required 
                  error={errors.phone?.message}
                  value={values.phone} 
                  onChange={(val) => setValue('phone', val, { shouldValidate: true })} 
                  placeholder="10-digit mobile (e.g. 9876543210)" 
                />
                <FormInput 
                  label={t('register', 'email')} 
                  type="email" 
                  required 
                  error={errors.email?.message}
                  value={values.email} 
                  onChange={(val) => setValue('email', val, { shouldValidate: true })} 
                  placeholder="guardian@example.com" 
                />
              </div>

              <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-50/60 border border-amber-100 mb-2 sm:mb-6">
                <h3 className="font-bold text-amber-900 text-sm mb-1">Senior Citizen Details</h3>
                <p className="text-xs text-amber-700">Information regarding the elder needing care & shelter.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput 
                  label={t('register', 'seniorName')} 
                  required 
                  error={errors.seniorName?.message}
                  value={values.seniorName} 
                  onChange={(val) => setValue('seniorName', val, { shouldValidate: true })} 
                  placeholder="Elder's Name" 
                />
                <FormInput 
                  label={t('register', 'age')} 
                  required 
                  error={errors.age?.message}
                  value={values.age} 
                  onChange={(val) => setValue('age', val, { shouldValidate: true })} 
                  placeholder="e.g. 72" 
                />
              </div>

              <FormInput 
                label={t('register', 'medical')} 
                multiline 
                rows={3} 
                error={errors.medical?.message}
                value={values.medical} 
                onChange={(val) => setValue('medical', val, { shouldValidate: true })} 
                placeholder="Any existing medical conditions, mobility assistance needed, or daily medication?" 
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 sm:py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl sm:rounded-2xl shadow-md transition-all text-xs sm:text-base flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-5 h-5" />
                <span>{isSubmitting ? 'Submitting...' : t('register', 'submit')}</span>
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
