import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Users, Heart, Phone, Mail, MapPin, CheckCircle2, ShieldCheck, 
  FileText, ArrowRight, ArrowLeft, Clock, AlertCircle, HelpCircle, 
  Send, PhoneCall, Sparkles, UserCheck, Stethoscope, Lock, RotateCcw
} from "lucide-react";
import { FormInput } from "../components/common/FormInput";
import { Download, Printer } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { useSEO } from "../hooks/useSEO";
import { registrationsApi } from "../api/client";
import FadeInWhenVisible from "../components/common/FadeInWhenVisible";
import { getRecaptchaToken } from '../services/recaptcha';
import ReCaptchaBadge from '../components/common/ReCaptchaBadge';

const admissionSchema = z.object({
  // Step 1: Elder Basic Details
  elderName: z.string().min(2, "Elder name is required"),
  elderAge: z.string().min(1, "Age is required").refine(val => !isNaN(val) && Number(val) >= 50 && Number(val) <= 120, "Elder age must be a sensible number between 50 and 120 years"),
  elderGender: z.string().min(1, "Please select gender"),
  livingSituation: z.string().min(1, "Please select current living situation"),
  
  // Step 2: Family / Guardian Details
  guardianName: z.string().min(2, "Guardian name is required"),
  relationship: z.string().min(2, "Relationship to elder is required"),
  guardianPhone: z.string().regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"),
  guardianEmail: z.string().email("Valid email address is required"),
  guardianAddress: z.string().min(5, "Address is required"),

  // Step 3: Care Requirements
  mobilityLevel: z.string().min(1, "Please specify mobility level"),
  dietaryNeeds: z.string().optional(),
  medicalConditions: z.string().min(3, "Please describe any medical conditions or medications"),
  dailyAssistance: z.string().optional(),

  // Step 4: Emergency Contact
  emergencyName: z.string().min(2, "Emergency contact name is required"),
  emergencyPhone: z.string().regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit emergency contact mobile number starting with 6, 7, 8, or 9"),
  emergencyRelationship: z.string().min(2, "Relationship is required"),
  additionalNotes: z.string().optional()
});

// Dynamic step labels defined inside component


export async function generateAdmissionFormPDF(data = null, referenceId = null) {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const w = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(234, 88, 12);
  doc.rect(0, 0, w, 32, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("SANT BABA MONI SAHIB VRIDDH ANAND ASHRAM", w / 2, 11, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("Akurdi, Pune - 411 033, Maharashtra • Reg. Public Charitable Trust", w / 2, 17, { align: "center" });
  doc.text("Official Helpline: 7745070544 / 9172412398 • sbms2106@gmail.com", w / 2, 22, { align: "center" });

  if (referenceId) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(`Enquiry Ref: ${referenceId}`, w - 12, 28, { align: "right" });
  }

  // Title
  doc.setFillColor(255, 247, 237);
  doc.rect(0, 32, w, 10, "F");
  doc.setTextColor(194, 65, 12);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("OFFICIAL SENIOR CITIZEN ADMISSION INQUIRY APPLICATION", w / 2, 38.5, { align: "center" });

  // Form body
  doc.setTextColor(40, 40, 40);
  let y = 49;

  const drawSection = (title) => {
    doc.setFillColor(243, 244, 246);
    doc.rect(12, y, w - 24, 6.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(154, 52, 18);
    doc.text(title, 15, y + 4.5);
    y += 9.5;
  };

  const drawField = (label, val = "") => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(70, 70, 70);
    doc.text(label + ":", 15, y);
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.line(65, y + 1, w - 15, y + 1);

    if (val && String(val).trim()) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      const strVal = String(val).trim();
      const textToPrint = doc.splitTextToSize(strVal, w - 82)[0];
      doc.text(textToPrint || "", 67, y);
    }
    y += 7.2;
  };

  drawSection("1. SENIOR CITIZEN / RESIDENT DETAILS");
  drawField("Elder Full Name", data?.elderName);
  drawField("Age (50 to 120 years)", data?.elderAge ? `${data.elderAge} Years` : "");
  drawField("Gender (Male / Female)", data?.elderGender);
  drawField("Current Living Situation", data?.livingSituation);

  drawSection("2. GUARDIAN / FAMILY APPLICANT DETAILS");
  drawField("Guardian / Sponsor Name", data?.guardianName);
  drawField("Relationship to Elder", data?.relationship);
  drawField("Contact Phone (10 Digits)", data?.guardianPhone);
  drawField("Email Address", data?.guardianEmail);
  drawField("Permanent Residential Address", data?.guardianAddress);

  drawSection("3. HEALTH & DAILY CARE REQUIREMENTS");
  drawField("Mobility Level", data?.mobilityLevel);
  drawField("Dietary Preferences", data?.dietaryNeeds);
  drawField("Existing Medical Conditions", data?.medicalConditions);
  drawField("Daily Care Assistance Needed", data?.dailyAssistance || (data?.mobilityLevel ? `Support with ${data.mobilityLevel.toLowerCase()}` : ""));

  drawSection("4. 24x7 EMERGENCY CONTACT");
  drawField("Emergency Contact Name", data?.emergencyName);
  drawField("Emergency Relationship", data?.emergencyRelationship);
  drawField("Emergency Phone Number", data?.emergencyPhone);

  y += 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 60);
  doc.text("DECLARATION & VERIFICATION:", 15, y);
  y += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("I declare that the information provided above is true to the best of my knowledge.", 15, y);
  y += 14;

  doc.line(15, y, 70, y);
  doc.text("Signature of Guardian / Applicant", 15, y + 4);

  doc.line(w - 70, y, w - 15, y);
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  doc.text(`Date: ${dateStr}`, w - 70, y + 4);

  const safeElder = (data?.elderName || "application")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const filename = data?.elderName 
    ? `ashram-elder-admission-${safeElder}.pdf`
    : "ashram-elder-admission-application-form.pdf";
  doc.save(filename);
}

export const downloadBlankAdmissionFormPDF = () => generateAdmissionFormPDF(null, null);

export const ElderAdmissionPage = ({ showToast }) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  useSEO(
    "Elder Admission — Sant Baba Moni Sahib Vriddh Anand Ashram",
    "Inquire for elderly care admission at SBMS Vriddh Anand Ashram, Akurdi, Pune. Safe living environment, medical support, and dignified care for senior citizens."
  );

  const stepLabels = [
    t("admissionPage.step1", "Elder Details"),
    t("admissionPage.step2", "Guardian Info"),
    t("admissionPage.step3", "Care Needs"),
    t("admissionPage.step4", "Emergency Contact"),
    t("admissionPage.step5", "Review & Submit")
  ];

  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submissionId, setSubmissionId] = useState(null);

  const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch, trigger, reset } = useForm({
    resolver: zodResolver(admissionSchema),
    mode: "onChange",
    defaultValues: {
      elderName: "",
      elderAge: "",
      elderGender: "Female",
      livingSituation: "Living Alone / Destitute",
      guardianName: "",
      relationship: "",
      guardianPhone: "",
      guardianEmail: "",
      guardianAddress: "",
      mobilityLevel: "Independent Walking",
      dietaryNeeds: "Standard Vegetarian",
      medicalConditions: "",
      dailyAssistance: "Independent with daily hygiene",
      emergencyName: "",
      emergencyPhone: "",
      emergencyRelationship: "",
      additionalNotes: ""
    }
  });

  const values = watch();

  // Auto-fill logged-in user profile details into guardian fields
  useEffect(() => {
    if (user) {
      if (user.name && !values.guardianName) setValue("guardianName", user.name);
      if (user.email && !values.guardianEmail) setValue("guardianEmail", user.email);
      if (user.phone && !values.guardianPhone) {
        const cleanPhone = String(user.phone).replace(/[^0-9]/g, "").slice(-10);
        setValue("guardianPhone", cleanPhone);
      }
      if (user.address && !values.guardianAddress) setValue("guardianAddress", user.address);
    }
  }, [user, setValue]);

  const scrollToForm = () => {
    try {
      const el = document.getElementById("admission-form-container");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 350, behavior: "smooth" });
      }
    } catch (_) {}
  };

  const handleNextStep = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    let fieldsToValidate = [];
    if (currentStep === 1) {
      fieldsToValidate = ["elderName", "elderAge", "elderGender", "livingSituation"];
    } else if (currentStep === 2) {
      fieldsToValidate = ["guardianName", "relationship", "guardianPhone", "guardianEmail", "guardianAddress"];
    } else if (currentStep === 3) {
      fieldsToValidate = ["mobilityLevel", "medicalConditions"];
    } else if (currentStep === 4) {
      fieldsToValidate = ["emergencyName", "emergencyPhone", "emergencyRelationship"];
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setCurrentStep(prev => Math.min(prev + 1, 5));
      scrollToForm();
    } else {
      showToast?.("Please resolve the highlighted field errors before proceeding to next step.", "error");
    }
  };

  const handlePrevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
    scrollToForm();
  };

  const handleReset = () => {
    if (window.confirm("Are you sure you want to reset this admission enquiry form?")) {
      reset();
      setCurrentStep(1);
      showToast?.("Form reset successfully.", "info");
    }
  };

  const onSubmit = async (data) => {
    try {
      showToast?.("⚡ Enqueuing admission enquiry in background...", "info");
      const recaptcha_token = await getRecaptchaToken('admission_submit');
      const payload = {
        recaptcha_token,
        guardian_name: data.guardianName,
        guardian_phone: data.guardianPhone,
        guardian_email: data.guardianEmail,
        elder_name: data.elderName,
        elder_age: parseInt(data.elderAge, 10),
        medical_conditions: `[Gender: ${data.elderGender}] [Mobility: ${data.mobilityLevel}] [Diet: ${data.dietaryNeeds || "Standard"}] [Conditions: ${data.medicalConditions}] [Emergency: ${data.emergencyName} (${data.emergencyRelationship}, ${data.emergencyPhone})] ${data.additionalNotes ? "[Notes: " + data.additionalNotes + "]" : ""}`
      };

      // Wrap with 8-second timeout for mobile networks to prevent hanging
      const submitPromise = registrationsApi.submit(payload);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Network timeout")), 8000)
      );

      const res = await Promise.race([submitPromise, timeoutPromise]);
      setSubmissionId(res?.referenceId || `SBMS-ADM-${String(res?.id || "00001").padStart(5, "0")}`);
      setIsSubmitted(true);
      showToast?.("Admission enquiry submitted successfully! Email alert sent to coordinator.", "success");
      scrollToForm();
    } catch (err) {
      console.error("Submission error:", err);
      showToast?.(err.message || "Could not reach server. Please call our 24/7 helpline at 77450 70544.", "error");
    }
  };

  return (
    <div className="pt-28 pb-20 bg-cream min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            <span>{t("admissionPage.heroBadge", "Loving Care & Dignified Living")}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 leading-tight font-serif-display">
            {t("admissionPage.heroTitle", "Elder Admission & Sanctuary")}
          </h1>
          <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
            {t("admissionPage.heroDesc", "Since 2005, Sant Baba Moni Sahib Vriddh Anand Ashram has been providing care, support and a dignified living environment for elderly people in need.")}
          </p>

          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <a
              href="tel:7745070544"
              className="px-5 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center space-x-2"
            >
              <PhoneCall className="w-4 h-4" />
              <span>{t("admissionPage.callHelpline", "Call Helpline: 7745070544")}</span>
            </a>
            <a
              href="tel:9172412398"
              className="px-5 py-3 rounded-2xl bg-white border border-gray-200 hover:border-orange-500 text-gray-800 hover:text-orange-600 font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center space-x-2"
            >
              <Phone className="w-4 h-4 text-orange-500" />
              <span>{t("admissionPage.altHelpline", "Alternate: 9172412398")}</span>
            </a>
            <a
              href="mailto:sbms2106@gmail.com"
              className="px-5 py-3 rounded-2xl bg-orange-50 border border-orange-200 hover:bg-orange-100 text-orange-900 font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center space-x-2"
            >
              <Mail className="w-4 h-4 text-orange-600" />
              <span>{t("admissionPage.emailHelpline", "Email: sbms2106@gmail.com")}</span>
            </a>
          </div>
        </div>

        {/* Strict Confidentiality Guarantee Banner */}
        <div className="p-6 rounded-3xl bg-amber-50/80 border border-amber-200/80 flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 shadow-sm">
          <div className="p-3 rounded-2xl bg-amber-500 text-white shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-gray-900 text-sm sm:text-base flex items-center space-x-2">
              <span>{t("admissionPage.privacyGuaranteeTitle", "Resident Privacy & Confidentiality Guarantee")}</span>
              <ShieldCheck className="w-4 h-4 text-green-600" />
            </h3>
            <p className="text-gray-700 text-xs sm:text-sm leading-relaxed">
              {t("admissionPage.privacyGuaranteeDesc", "We strictly protect private resident information. The public website only collects preliminary admission enquiries. All resident medical records, identity details, and family files remain strictly confidential inside our secure, authenticated administration system.")}
            </p>
          </div>
        </div>

        {/* 4 Informational Sections Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* 1. Admission Information */}
          <FadeInWhenVisible delay={0.05}>
            <div className="bg-white rounded-3xl p-7 border border-orange-100 shadow-sm space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
                  <Heart className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 font-serif-display">
                  {t("admissionPage.card1Title", "1. Admission Information & Values")}
                </h3>
                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
                  {t("admissionPage.card1Desc", "Our sanctuaries—Anandham Hill View Stay (Kalhat, Maval) and Moni Sahib Vridh Anand Ashram (Nigdi, Pimpri-Chinchwad)—provide loving refuge for senior citizens who lack family care, have been neglected, or require assistance in daily life. Every resident is treated as a revered elder of our own family with absolute dignity.")}
                </p>
              </div>
              <div className="p-3 bg-orange-50/60 rounded-2xl text-xs text-orange-900 font-semibold">
                {t("admissionPage.card1Badge", "✦ Daily vegetarian meals, clean accommodation, and continuous succour.")}
              </div>
            </div>
          </FadeInWhenVisible>

          {/* 2. Eligibility Criteria */}
          <FadeInWhenVisible delay={0.1}>
            <div className="bg-white rounded-3xl p-7 border border-orange-100 shadow-sm space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
                  <UserCheck className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 font-serif-display">
                  {t("admissionPage.card2Title", "2. Eligibility Criteria")}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-gray-600">
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>{t("admissionPage.card2Item1", "Senior citizens aged 50 years and above.")}</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>{t("admissionPage.card2Item2", "Elders in need of shelter, companionship, or daily living support.")}</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>{t("admissionPage.card2Item3", "Free from acute contagious diseases (for the safety of 80+ resident elders).")}</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>{t("admissionPage.card2Item4", "Mutual consent of the elder and/or guardian for community living.")}</span>
                  </li>
                </ul>
              </div>
              <div className="p-3 bg-amber-50/60 rounded-2xl text-xs text-amber-900 font-semibold">
                {t("admissionPage.card2Badge", "✦ Destitute elders without family support receive priority intake.")}
              </div>
            </div>
          </FadeInWhenVisible>

          {/* 3. Admission Process */}
          <FadeInWhenVisible delay={0.15}>
            <div className="bg-white rounded-3xl p-7 border border-orange-100 shadow-sm space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 font-serif-display">
                  {t("admissionPage.card3Title", "3. Admission Process")}
                </h3>
                <div className="space-y-2.5 text-xs sm:text-sm text-gray-600">
                  <div className="flex items-start space-x-3">
                    <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
                    <span><strong>{t("admissionPage.card3Step1Title", "Submit Enquiry")}:</strong> {t("admissionPage.card3Step1Desc", "Fill the online form below or call 7745070544.")}</span>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
                    <span><strong>{t("admissionPage.card3Step2Title", "Consultation")}:</strong> {t("admissionPage.card3Step2Desc", "Care coordinator reviews elder health and needs.")}</span>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
                    <span><strong>{t("admissionPage.card3Step3Title", "Campus Visit")}:</strong> {t("admissionPage.card3Step3Desc", "Family & elder visit either our Kalhat Hill View Stay or Nigdi Ashram for orientation.")}</span>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">4</span>
                    <span><strong>{t("admissionPage.card3Step4Title", "Welcome Home")}:</strong> {t("admissionPage.card3Step4Desc", "Room allotment and introduction to fellow elders.")}</span>
                  </div>
                </div>
              </div>
              <div className="p-3 bg-rose-50/60 rounded-2xl text-xs text-rose-900 font-semibold">
                {t("admissionPage.card3Badge", "✦ Simple, transparent, and empathetic procedure without delays.")}
              </div>
            </div>
          </FadeInWhenVisible>

          {/* 4. Required Information / Documents */}
          <FadeInWhenVisible delay={0.2}>
            <div className="bg-white rounded-3xl p-7 border border-orange-100 shadow-sm space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 font-serif-display">
                  {t("admissionPage.card4Title", "4. Required Information & Documents")}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-gray-600">
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>{t("admissionPage.card4Item1", "Aadhaar Card / Voter ID of elder and guardian.")}</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>{t("admissionPage.card4Item2", "Recent passport-size photographs (2 copies).")}</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>{t("admissionPage.card4Item3", "Medical summary & current prescription medicines.")}</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                    <span>{t("admissionPage.card4Item4", "Two emergency contact numbers (family or trusted guarantor).")}</span>
                  </li>
                </ul>
              </div>
              <div className="p-3 bg-emerald-50/60 rounded-2xl text-xs text-emerald-900 font-semibold">
                {t("admissionPage.card4Badge", "✦ In destitute cases without paperwork, trust trustees evaluate directly.")}
              </div>
            </div>
          </FadeInWhenVisible>
        </div>

        {/* Multi-Step Admission Enquiry Form */}
        <div id="admission-form-container" className="scroll-mt-28 bg-white rounded-3xl p-6 sm:p-12 shadow-xl border border-orange-100">
          
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 text-white flex items-center justify-center shadow-lg">
              <FileText className="w-7 h-7" />
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900 font-serif-display">
              {t("admissionPage.title", "Admission Enquiry Form")}
            </h2>
                        <p className="text-gray-600 text-xs sm:text-sm">
              Submit preliminary information below. Complete all 5 steps to submit the enquiry.
            </p>
            <div className="pt-2 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => generateAdmissionFormPDF(values?.elderName ? values : null, null)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-orange-600" />
                <span>{values?.elderName ? "Download Filled Admission Form (PDF)" : "Download Blank Application Form (PDF)"}</span>
              </button>
            </div>

            {/* Accessibility Announcement for screen readers */}
            <div className="sr-only" aria-live="polite">
              Step {currentStep} of 5: {stepLabels[currentStep - 1]}
            </div>

            {/* 5 Step Indicators */}
            {!isSubmitted && (
              <div className="grid grid-cols-5 gap-2 pt-6 max-w-2xl mx-auto">
                {stepLabels.map((label, idx) => {
                  const stepNum = idx + 1;
                  const isActive = stepNum === currentStep;
                  const isDone = stepNum < currentStep;
                  return (
                    <div key={label} className="text-center space-y-1">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${
                          stepNum <= currentStep ? "bg-orange-500" : "bg-gray-200"
                        }`}
                      />
                      <span className={`text-[10px] sm:text-xs font-bold block truncate ${
                        isActive ? "text-orange-600" : isDone ? "text-green-600" : "text-gray-400"
                      }`}>
                        {stepNum}. {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {isSubmitted ? (
            <div className="text-center py-12 space-y-6">
              <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <span className="px-3.5 py-1 rounded-full bg-green-50 text-green-700 text-xs font-mono font-bold border border-green-200">
                  Enquiry Ref: {submissionId || "SBMS-ADM-REC"}
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-serif-display">
                  {t("admissionPage.successTitle", "Admission Enquiry Successfully Received")}
                </h3>
              </div>
              <p className="text-gray-600 max-w-lg mx-auto text-sm leading-relaxed">
                Thank you. We have securely logged your admission enquiry for <strong>{values.elderName || "the senior citizen"}</strong>. Our ashram administrator will review the care details and contact guardian <strong>{values.guardianName}</strong> at <strong>{values.guardianPhone}</strong>.
              </p>
              <div className="p-4 bg-orange-50 rounded-2xl max-w-md mx-auto text-xs text-orange-900 border border-orange-200/80">
                For urgent beds, emergency admissions, or visits, please call our direct ashram helpline:
                <div className="text-sm font-bold text-orange-800 pt-1 font-mono">7745070544 / 9172412398</div>
              </div>
              <div className="pt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => generateAdmissionFormPDF(values, submissionId)}
                  className="px-6 py-3 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-bold rounded-xl text-sm transition-all shadow-lg hover:shadow-orange-500/25 cursor-pointer flex items-center space-x-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Completed Admission Form (PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setIsSubmitted(false); setCurrentStep(1); reset(); }}
                  className="px-6 py-3 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold rounded-xl text-sm transition-all shadow-sm cursor-pointer flex items-center space-x-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t("admissionPage.submitAnother", "Submit Another Admission Enquiry")}</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 max-w-3xl mx-auto">
              
              {/* STEP 1: Elder Basic Information */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="p-4 rounded-2xl bg-orange-50 border border-orange-100 flex items-center space-x-3">
                    <UserCheck className="w-5 h-5 text-orange-600 shrink-0" />
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">{t("admissionPage.step1Heading", "Step 1: Elder Basic Information")}</h4>
                      <p className="text-xs text-gray-600">{t("admissionPage.step1Desc", "Basic identity of the senior citizen requiring care and shelter.")}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      label={t("admissionPage.elderName", "Elder Full Name")}
                      name="elderName"
                      required
                      error={errors.elderName?.message}
                      value={values.elderName}
                      onChange={(val) => setValue("elderName", val, { shouldValidate: true })}
                      placeholder="e.g. Smt. Shanta Devi / Shri Mohanlal"
                    />
                    <FormInput
                      label={t("admissionPage.elderAge", "Age (in years, 50-120)")}
                      name="elderAge"
                      type="number"
                      min={50}
                      max={120}
                      required
                      error={errors.elderAge?.message}
                      value={values.elderAge}
                      onChange={(val) => setValue("elderAge", val, { shouldValidate: true })}
                      placeholder="e.g. 72"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-gray-700">{t("admissionPage.elderGender", "Gender *")}</label>
                      <select
                        value={values.elderGender}
                        onChange={(e) => setValue("elderGender", e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none bg-white"
                      >
                        <option value="Female">{t("admissionPage.optFemale", "Female")}</option>
                        <option value="Male">{t("admissionPage.optMale", "Male")}</option>
                        <option value="Other">{t("admissionPage.optOther", "Other")}</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-gray-700">{t("admissionPage.livingSituation", "Current Living Situation *")}</label>
                      <select
                        value={values.livingSituation}
                        onChange={(e) => setValue("livingSituation", e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none bg-white"
                      >
                        <option value="Living Alone / Destitute">{t("admissionPage.optLivingAlone", "Living Alone / Destitute")}</option>
                        <option value="Living with Family (Needs Support)">{t("admissionPage.optLivingWithFamily", "Living with Family (Needs Care Support)")}</option>
                        <option value="Recently Discharged from Hospital">{t("admissionPage.optDischargedHospital", "Recently Discharged from Hospital")}</option>
                        <option value="Currently in Rented Room">{t("admissionPage.optRentedRoom", "Currently in Rented Room")}</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Family / Guardian Details */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 flex items-center space-x-3">
                    <Users className="w-5 h-5 text-amber-600 shrink-0" />
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">{t("admissionPage.step2Heading", "Step 2: Family / Guardian Information")}</h4>
                      <p className="text-xs text-gray-600">{t("admissionPage.step2Desc", "Contact details of the relative or coordinator submitting enquiry.")}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      label={t("admissionPage.guardianName", "Guardian / Relative Name")}
                      name="guardianName"
                      required
                      error={errors.guardianName?.message}
                      value={values.guardianName}
                      onChange={(val) => setValue("guardianName", val, { shouldValidate: true })}
                      placeholder="e.g. Rajesh Sharma"
                    />
                    <FormInput
                      label={t("admissionPage.relationship", "Relationship to Elder")}
                      name="relationship"
                      required
                      error={errors.relationship?.message}
                      value={values.relationship}
                      onChange={(val) => setValue("relationship", val, { shouldValidate: true })}
                      placeholder="e.g. Son / Daughter / Nephew / Social Worker"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormInput
                      label={t("admissionPage.guardianPhone", "Contact Phone Number")}
                      name="guardianPhone"
                      type="tel"
                      required
                      error={errors.guardianPhone?.message}
                      value={values.guardianPhone}
                      onChange={(val) => setValue("guardianPhone", val, { shouldValidate: true })}
                      placeholder="e.g. 9876543210"
                    />
                    <FormInput
                      label={t("admissionPage.guardianEmail", "Email Address")}
                      name="guardianEmail"
                      type="email"
                      required
                      error={errors.guardianEmail?.message}
                      value={values.guardianEmail}
                      onChange={(val) => setValue("guardianEmail", val, { shouldValidate: true })}
                      placeholder="guardian@example.com"
                    />
                  </div>

                  <FormInput
                    label={t("admissionPage.guardianAddress", "Current Residential City / Address")}
                    name="guardianAddress"
                    required
                    error={errors.guardianAddress?.message}
                    value={values.guardianAddress}
                    onChange={(val) => setValue("guardianAddress", val, { shouldValidate: true })}
                    placeholder="e.g. Nigdi, Pune / Chinchwad, Maharashtra"
                  />
                </div>
              )}

              {/* STEP 3: Care Requirements */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-center space-x-3">
                    <Stethoscope className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">Step 3: Care Requirements</h4>
                      <p className="text-xs text-gray-600">Helps us evaluate assistance level, diet, and room allotment.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-gray-700">Elder Mobility Level *</label>
                      <select
                        value={values.mobilityLevel}
                        onChange={(e) => setValue("mobilityLevel", e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none bg-white"
                      >
                        <option value="Independent Walking">Independent Walking</option>
                        <option value="Walking with Cane / Stick">Walking with Cane / Walking Stick</option>
                        <option value="Walker / Assisted Mobility">Walker / Assisted Mobility</option>
                        <option value="Wheelchair Dependent">Wheelchair Dependent</option>
                        <option value="Bedridden / Semi-Bedridden">Bedridden / Semi-Bedridden</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-gray-700">Dietary Requirements</label>
                      <select
                        value={values.dietaryNeeds}
                        onChange={(e) => setValue("dietaryNeeds", e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-xs sm:text-sm focus:border-orange-500 outline-none bg-white"
                      >
                        <option value="Standard Vegetarian">Standard Vegetarian</option>
                        <option value="Diabetic Diet (Low Sugar)">Diabetic Diet (Low Sugar)</option>
                        <option value="Hypertension (Low Salt)">Hypertension (Low Salt)</option>
                        <option value="Soft / Mashed Food">Soft / Mashed Food</option>
                      </select>
                    </div>
                  </div>

                  <FormInput
                    label="Known Medical Conditions & Prescribed Medications"
                    name="medicalConditions"
                    multiline
                    rows={3}
                    required
                    error={errors.medicalConditions?.message}
                    value={values.medicalConditions}
                    onChange={(val) => setValue("medicalConditions", val, { shouldValidate: true })}
                    placeholder="Mention any conditions: Diabetes, Blood Pressure, Arthritis, Heart condition, Dementia / Memory loss, current medications..."
                  />
                </div>
              )}

              {/* STEP 4: Emergency Contact */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center space-x-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">Step 4: Emergency Contact</h4>
                      <p className="text-xs text-gray-600">Designate an emergency contact reachable 24/7.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormInput
                      label="Emergency Contact Name"
                      name="emergencyName"
                      required
                      error={errors.emergencyName?.message}
                      value={values.emergencyName}
                      onChange={(val) => setValue("emergencyName", val, { shouldValidate: true })}
                      placeholder="Contact Person Name"
                    />
                    <FormInput
                      label={t("admissionPage.emergencyPhone", "Emergency Phone Number")}
                      name="emergencyPhone"
                      type="tel"
                      required
                      error={errors.emergencyPhone?.message}
                      value={values.emergencyPhone}
                      onChange={(val) => setValue("emergencyPhone", val, { shouldValidate: true })}
                      placeholder="10-digit Phone"
                    />
                    <FormInput
                      label={t("admissionPage.emergencyRelationship", "Relationship")}
                      name="emergencyRelationship"
                      required
                      error={errors.emergencyRelationship?.message}
                      value={values.emergencyRelationship}
                      onChange={(val) => setValue("emergencyRelationship", val, { shouldValidate: true })}
                      placeholder="e.g. Brother / Daughter"
                    />
                  </div>

                  <FormInput
                    label="Any Additional Notes / Special Instructions"
                    name="additionalNotes"
                    multiline
                    rows={3}
                    value={values.additionalNotes}
                    onChange={(val) => setValue("additionalNotes", val)}
                    placeholder="Any specific preferences, spiritual habits, or details our team should know..."
                  />
                </div>
              )}

              {/* STEP 5: Review and Submit */}
              {currentStep === 5 && (
                <div className="space-y-6">
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-100 to-amber-100 border border-orange-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <FileText className="w-6 h-6 text-orange-700" />
                      <div>
                        <h4 className="font-bold text-gray-900 text-sm sm:text-base">Step 5: Review & Submit Enquiry</h4>
                        <p className="text-xs text-gray-600">Please review all submitted information before final transmission.</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <button
                        type="button"
                        onClick={() => generateAdmissionFormPDF(values, null)}
                        className="text-xs font-bold text-orange-800 hover:text-orange-950 bg-white/80 hover:bg-white px-3 py-1.5 rounded-xl border border-orange-300 shadow-2xs flex items-center space-x-1 cursor-pointer transition-all"
                      >
                        <Download className="w-3.5 h-3.5 text-orange-600" />
                        <span>Download PDF Copy</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="text-xs font-bold text-red-600 hover:text-red-700 underline flex items-center space-x-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t('admissionPage.resetForm') || 'Reset Form'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Summary Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {/* Elder Info Card */}
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-1.5">
                      <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                        <strong className="text-orange-800 font-bold">1. Elder Basic Information</strong>
                        <button type="button" onClick={() => setCurrentStep(1)} className="text-[11px] text-orange-600 hover:underline cursor-pointer">Edit</button>
                      </div>
                      <p><span className="text-gray-500">Name:</span> <strong>{values.elderName}</strong></p>
                      <p><span className="text-gray-500">Age:</span> {values.elderAge} years</p>
                      <p><span className="text-gray-500">Gender:</span> {values.elderGender}</p>
                      <p><span className="text-gray-500">Living:</span> {values.livingSituation}</p>
                    </div>

                    {/* Guardian Info Card */}
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-1.5">
                      <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                        <strong className="text-orange-800 font-bold">2. Guardian Information</strong>
                        <button type="button" onClick={() => setCurrentStep(2)} className="text-[11px] text-orange-600 hover:underline cursor-pointer">Edit</button>
                      </div>
                      <p><span className="text-gray-500">Name:</span> <strong>{values.guardianName}</strong> ({values.relationship})</p>
                      <p><span className="text-gray-500">Phone:</span> {values.guardianPhone}</p>
                      <p><span className="text-gray-500">Email:</span> {values.guardianEmail}</p>
                      <p><span className="text-gray-500">Address:</span> {values.guardianAddress}</p>
                    </div>

                    {/* Care Needs Card */}
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-1.5">
                      <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                        <strong className="text-orange-800 font-bold">3. Care & Medical Requirements</strong>
                        <button type="button" onClick={() => setCurrentStep(3)} className="text-[11px] text-orange-600 hover:underline cursor-pointer">Edit</button>
                      </div>
                      <p><span className="text-gray-500">Mobility:</span> {values.mobilityLevel}</p>
                      <p><span className="text-gray-500">Diet:</span> {values.dietaryNeeds || "Standard"}</p>
                      <p><span className="text-gray-500">Conditions:</span> {values.medicalConditions}</p>
                    </div>

                    {/* Emergency Contact Card */}
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-1.5">
                      <div className="flex justify-between items-center border-b border-gray-200 pb-1.5">
                        <strong className="text-orange-800 font-bold">4. Emergency Contact</strong>
                        <button type="button" onClick={() => setCurrentStep(4)} className="text-[11px] text-orange-600 hover:underline cursor-pointer">Edit</button>
                      </div>
                      <p><span className="text-gray-500">Contact:</span> <strong>{values.emergencyName}</strong> ({values.emergencyRelationship})</p>
                      <p><span className="text-gray-500">Phone:</span> {values.emergencyPhone}</p>
                      {values.additionalNotes && <p><span className="text-gray-500">Notes:</span> {values.additionalNotes}</p>}
                    </div>
                  </div>

                  {/* Declaration Checkbox */}
                  <label className="flex items-start space-x-3 p-4 bg-orange-50/70 rounded-2xl border border-orange-200 cursor-pointer">
                    <input type="checkbox" required defaultChecked className="mt-1 w-4 h-4 rounded text-orange-600 focus:ring-orange-500 cursor-pointer" />
                    <span className="text-xs text-gray-700 leading-relaxed">
                      I hereby declare that the information provided above is accurate and given with the consent of the elder and family. I understand that Sant Baba Moni Sahib Vriddh Anand Ashram provides non-profit elder care across its Kalhat and Nigdi campuses in Maharashtra.
                    </span>
                  </label>

                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-xs text-gray-600 space-y-1">
                    <div className="flex items-center space-x-2 font-bold text-gray-800">
                      <Lock className="w-4 h-4 text-orange-500" />
                      <span>Confidentiality Acknowledgment</span>
                    </div>
                    <p>
                      By submitting, you agree to preliminary evaluation by our ashram coordinator. Private resident files remain strictly protected and confidential.
                    </p>
                  </div>
                </div>
              )}

              {/* Step Navigation Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-100 gap-4">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="px-5 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold text-xs sm:text-sm flex items-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{t('admissionPage.prevStep') || 'Previous Step'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-4 py-2.5 text-xs font-semibold text-gray-500 hover:text-red-600 rounded-lg transition-colors cursor-pointer flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Form</span>
                  </button>
                )}

                {currentStep < 5 ? (
                  <button
                    key="step-next-button"
                    type="button"
                    onClick={(e) => handleNextStep(e)}
                    className="px-7 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all shadow-md cursor-pointer ml-auto"
                  >
                    <span>{t("admissionPage.continueStep", "Continue to Step")} {currentStep + 1}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    key="step-submit-button"
                    type="submit"
                    disabled={isSubmitting}
                    className="px-8 py-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-bold text-sm sm:text-base flex items-center space-x-2 transition-all shadow-lg hover:shadow-orange-500/25 cursor-pointer disabled:opacity-50 ml-auto"
                  >
                    <Send className="w-5 h-5" />
                    <span>{isSubmitting ? "Submitting Enquiry..." : (t('admissionPage.submitBtn') || "Confirm & Submit Admission Enquiry")}</span>
                  </button>
                )}
              </div>
              <div className="pt-2">
                <ReCaptchaBadge />
              </div>

            </form>
          )}

        </div>

      </div>
    </div>
  );
};

export default ElderAdmissionPage;
