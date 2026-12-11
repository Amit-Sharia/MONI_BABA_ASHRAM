import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { isRecaptchaConfigured } from '../../services/recaptcha';

export const ReCaptchaBadge = () => {
  return (
    <div className="flex items-center space-x-1.5 text-[11px] text-gray-500 py-1">
      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
      <span>
        Protected by Google reCAPTCHA
        {!isRecaptchaConfigured && (
          <span className="ml-1 text-gray-400 font-normal">(Dev Bypass Active)</span>
        )}
      </span>
    </div>
  );
};

export default ReCaptchaBadge;
