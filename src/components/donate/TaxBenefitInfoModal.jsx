import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { HelpCircle, FileText, CheckCircle2, Calendar, ShieldCheck, X } from 'lucide-react';

export function TaxBenefitGuide() {
  const { t, translateText } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="w-full bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 sm:p-5 text-gray-800 shadow-2xs">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start space-x-3">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0 mt-0.5">
            <FileText className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
              {t('donate', 'taxGuideTitle') || 'How 80G Tax Exemption & Form 10BE Works'}
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full border border-emerald-200">{t('donate', 'deductionBadge') || '50% Deduction'}</span>
            </h3>
            <p className="text-xs text-gray-600 mt-0.5">
              {t('donate', 'taxGuideSub') || 'Instant donation receipt issued now. Government Form 10BE certificate issued during annual CBDT filing.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="text-xs font-semibold text-orange-700 hover:text-orange-800 bg-white hover:bg-orange-100/50 px-3 py-1.5 rounded-lg border border-orange-200 transition-colors inline-flex items-center space-x-1.5 shrink-0"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{t('donate', 'seeGuideBtn') || 'See Simple 3-Step Guide'}</span>
        </button>
      </div>

      {/* Interactive Modal Guide */}
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 relative space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-orange-600" />
                <h3 className="text-base font-bold text-gray-900 font-serif-display">
                  {translateText ? translateText('Tax Deduction Guide (Section 80G)') : 'Tax Deduction Guide (Section 80G)'}
                </h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3 Clear Steps */}
            <div className="space-y-3.5 text-xs text-gray-600 leading-relaxed">
              <div className="flex items-start space-x-3 p-3 rounded-xl bg-orange-50/60 border border-orange-100">
                <span className="w-6 h-6 rounded-full bg-orange-600 text-white font-bold text-xs flex items-center justify-center shrink-0">1</span>
                <div>
                  <h4 className="font-bold text-gray-900 text-xs">{translateText ? translateText('Step 1: Provide PAN & Donate') : 'Step 1: Provide PAN & Donate'}</h4>
                  <p className="mt-0.5">{translateText ? translateText('Under Government CBDT rules, providing your 10-character PAN card is required so the Income Tax Department can match your tax deduction.') : 'Under Government CBDT rules, providing your 10-character PAN card is required so the Income Tax Department can match your tax deduction.'}</p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0">2</span>
                <div>
                  <h4 className="font-bold text-gray-900 text-xs">{translateText ? translateText('Step 2: Instant Official Receipt') : 'Step 2: Instant Official Receipt'}</h4>
                  <p className="mt-0.5">{translateText ? translateText('As soon as payment succeeds, you receive an instant stamped PDF Donation Receipt containing the Trust Registration (E-4442), Trust PAN, and 80G URN.') : 'As soon as payment succeeds, you receive an instant stamped PDF Donation Receipt containing the Trust Registration (E-4442), Trust PAN, and 80G URN.'}</p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 rounded-xl bg-blue-50/60 border border-blue-100">
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">3</span>
                <div>
                  <h4 className="font-bold text-gray-900 text-xs">{translateText ? translateText('Step 3: Statutory Filing & Tax Certificate') : 'Step 3: Statutory Filing & Tax Certificate'}</h4>
                  <p className="mt-0.5">{translateText ? translateText('In accordance with Income Tax guidelines, the Ashram files the annual Statement of Donations (Form 113 / Form 10BD) with the Income Tax Department. The prescribed government donation certificate (Form 114 / Form 10BE) is then issued and automatically reflects in your ITR / AIS / Form 26AS.') : 'In accordance with Income Tax guidelines, the Ashram files the annual Statement of Donations (Form 113 / Form 10BD) with the Income Tax Department. The prescribed government donation certificate (Form 114 / Form 10BE) is then issued and automatically reflects in your ITR / AIS / Form 26AS.'}</p>
                </div>
              </div>
            </div>

            {/* Trust Assurance Card */}
            <div className="bg-gray-50 rounded-2xl p-3.5 text-[11px] text-gray-500 border border-gray-200/70 space-y-1">
              <p><strong className="text-gray-700">{translateText ? translateText('Trust 80G Regn No (URN):') : 'Trust 80G Regn No (URN):'}</strong> AAGTS6375Q25PN02</p><p><strong className="text-gray-700">{translateText ? translateText('Trust 12A Regn No:') : 'Trust 12A Regn No:'}</strong> AAGTS6375Q25PN01</p>
              <p><strong className="text-gray-700">{translateText ? translateText('Need help or query?') : 'Need help or query?'}</strong> {translateText ? translateText('Email us at') : 'Email us at'}: <span className="text-orange-600 font-semibold">sbms2106@gmail.com</span></p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md transition-all"
            >
              {translateText ? translateText('Understood, Continue to Donate') : 'Understood, Continue to Donate'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TaxBenefitGuide;
