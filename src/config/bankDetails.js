/**
 * Official Trust Information & Razorpay Donation Configuration
 * Sant Baba Monisaheb Vriddh Anand Ashram (SBMS Vriddh Anand Ashram)
 * Location: Akurdi, Pune – 411033, Maharashtra, India
 * 100% of payments are handled securely through Razorpay.
 */

export const BENEFICIARY_NAME = 'Sant Baba Monisaheb Vriddh Anand Ashram';
export const OFFICIAL_EMAIL = 'sbms2106@gmail.com';
export const TRUST_REG_NO = 'E-4442 (Pune)';
export const OFFICIAL_PHONE = '+91 7745070544';
export const OFFICIAL_LANDLINE = '020-27657088';
export const TRUST_PAN = 'AAGTS6375Q';
export const SECTION_12A_URN = 'AAGTS6375Q25PN01';
export const SECTION_80G_URN = 'AAGTS6375Q25PN02';

export const PRESET_AMOUNTS = [
  { amount: 500, label: 'Day of Fresh Fruits', popular: false },
  { amount: 1000, label: 'Wholesome Meals', popular: false },
  { amount: 2500, label: 'Weekly Geriatric Medicines', popular: true },
  { amount: 5000, label: 'Monthly Essentials Care', popular: false },
  { amount: 10000, label: 'Sponsor Elder Sanctuary', popular: false },
  { amount: 25000, label: "Lonavala 'Apna Ghar' Seva", popular: false }
];

export const DONATION_CATEGORIES = [
  {
    id: 'sponsor_meals',
    label: 'Sponsor Meals',
    description: 'Provide freshly cooked, wholesome vegetarian breakfast, lunch, and dinner to our elders.',
    icon: 'Utensils'
  },
  {
    id: 'medical_care',
    label: 'Support Medical Care',
    description: 'Fund regular health monitoring, prescription medicines, and basic geriatric care supplies.',
    icon: 'Stethoscope'
  },
  {
    id: 'daily_essentials',
    label: 'Support Daily Essentials',
    description: 'Ensure clean bedding, hygiene kits, warm blankets, and personal care necessities.',
    icon: 'PackageCheck'
  },
  {
    id: 'elder_accommodation',
    label: 'Support Elder Accommodation',
    description: 'Maintain dignified, comfortable, clean living rooms and utilities at the ashram.',
    icon: 'Home'
  },
  {
    id: 'lonavala_project',
    label: "Support Lonavala 'Apna Ghar' & Shri Durga Mata Mandir",
    description: 'Contribute to building materials, residential cottages, and the divine Shri Durga Mata Temple under construction on our 2-acre campus at Kurvande, Lonavala.',
    icon: 'Building2',
    isSpecial: true
  },
  {
    id: 'general_donation',
    label: 'General Donation',
    description: 'Flexible funding allocated wherever the immediate need of our elders is highest.',
    icon: 'HeartHandshake'
  }
];

export default {
  beneficiaryName: BENEFICIARY_NAME,
  email: OFFICIAL_EMAIL,
  regNo: TRUST_REG_NO,
  pan: TRUST_PAN,
  phone: OFFICIAL_PHONE,
  landline: OFFICIAL_LANDLINE,
  urn12A: SECTION_12A_URN,
  urn80G: SECTION_80G_URN
};
