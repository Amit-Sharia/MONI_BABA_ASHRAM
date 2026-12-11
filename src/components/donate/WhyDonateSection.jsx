import React from "react";
import { useLanguage } from "../../context/LanguageContext";
import { ShieldCheck, Heart, Stethoscope, Utensils, Home, FileText, CheckCircle2, ArrowRight } from "lucide-react";

export function WhyDonateSection({ onDonateClick }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-8 my-10">
      {/* Transparency & Seva Allocation Card */}
      <div className="bg-gradient-to-br from-amber-50/80 via-white to-orange-50/50 rounded-3xl p-6 sm:p-8 border border-orange-200/80 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-orange-100 pb-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full bg-orange-100 text-orange-900 text-[11px] font-extrabold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t("donate", "transparency") || "100% Seva Transparency"}</span>
            </div>
            <h3 className="text-xl font-extrabold text-gray-900 font-serif-display">
              {t("donate", "whereDonationGoes") || "Where Your Donation Goes"}
            </h3>
            <p className="text-xs text-gray-600">
              {t("donate", "transparencySub") || "Every rupee donated is directly deployed to give medical care, warm food, and shelter to 80+ elderly souls in Akurdi and Khalat."}
            </p>
          </div>
          <span className="px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 shrink-0">
            Regd. No. E-4442 (Pune)
          </span>
        </div>

        {/* 3 Pillars of Expenditure */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-white rounded-2xl border border-orange-100 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                <Stethoscope className="w-5 h-5" />
              </div>
              <span className="text-2xl font-black text-rose-600 font-serif-display">65%</span>
            </div>
            <h4 className="font-bold text-gray-900 text-sm">{t("donate", "pillarMedical") || "Medical & Geriatric Health"}</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              {t("donate", "pillarMedicalDesc") || "Daily prescription medicines, weekly doctor visits, physiotherapy, emergency ambulance, and specialized senior medical care."}
            </p>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-orange-100 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                <Utensils className="w-5 h-5" />
              </div>
              <span className="text-2xl font-black text-amber-600 font-serif-display">25%</span>
            </div>
            <h4 className="font-bold text-gray-900 text-sm">{t("donate", "pillarNutrition") || "Sattvic Fresh Nutrition"}</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              {t("donate", "pillarNutritionDesc") || "Freshly prepared wholesome breakfast, balanced vegetarian lunch, evening tea, and nutritious dinner tailored for diabetic and elder diets."}
            </p>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-orange-100 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
                <Home className="w-5 h-5" />
              </div>
              <span className="text-2xl font-black text-orange-600 font-serif-display">10%</span>
            </div>
            <h4 className="font-bold text-gray-900 text-sm">{t("donate", "pillarShelter") || "Warm Shelter & Hygiene"}</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              {t("donate", "pillarShelterDesc") || "Clean beddings, warm blankets, sanitization supplies, hot water facilities, electricity, and peaceful ashram maintenance."}
            </p>
          </div>
        </div>

        {/* 80G Tax Exemption Highlights Bar */}
        <div className="p-4 bg-orange-950 text-white rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start space-x-2">
              <FileText className="w-4 h-4 text-amber-400" />
              <h5 className="font-bold text-sm text-amber-300">{t("donate", "taxDeduction80GTitle") || "50% Income Tax Deduction under Section 80G"}</h5>
            </div>
            <p className="text-xs text-orange-200">
              80G URN: <span className="font-mono font-bold text-white">AAGTS6375Q25PN02</span> | 12A URN: <span className="font-mono font-bold text-white">AAGTS6375Q25PN01</span> | Trust PAN: <span className="font-mono font-bold text-white">AAGTS6375Q</span>
            </p>
          </div>
          {onDonateClick && (
            <button
              type="button"
              onClick={onDonateClick}
              className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5 shrink-0 cursor-pointer"
            >
              <span>{t("donate", "donateGet80GReceiptBtn") || "Donate & Get 80G Receipt"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
