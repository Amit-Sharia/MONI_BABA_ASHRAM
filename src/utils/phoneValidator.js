import { parsePhoneNumberFromString, getCountryCallingCode } from "libphonenumber-js";

export const POPULAR_COUNTRIES = [
  { code: "IN", name: "India", dialCode: "+91", flag: "🇮🇳" },
  { code: "US", name: "United States", dialCode: "+1", flag: "🇺🇸" },
  { code: "GB", name: "United Kingdom", dialCode: "+44", flag: "🇬🇧" },
  { code: "AE", name: "United Arab Emirates", dialCode: "+971", flag: "🇦🇪" },
  { code: "CA", name: "Canada", dialCode: "+1", flag: "🇨🇦" },
  { code: "AU", name: "Australia", dialCode: "+61", flag: "🇦🇺" },
  { code: "SG", name: "Singapore", dialCode: "+65", flag: "🇸🇬" },
  { code: "DE", name: "Germany", dialCode: "+49", flag: "🇩🇪" },
  { code: "FR", name: "France", dialCode: "+33", flag: "🇫🇷" },
  { code: "NZ", name: "New Zealand", dialCode: "+64", flag: "🇳🇿" },
  { code: "MY", name: "Malaysia", dialCode: "+60", flag: "🇲🇾" },
  { code: "SA", name: "Saudi Arabia", dialCode: "+966", flag: "🇸🇦" },
  { code: "QA", name: "Qatar", dialCode: "+974", flag: "🇶🇦" },
  { code: "KW", name: "Kuwait", dialCode: "+965", flag: "🇰🇼" },
  { code: "OM", name: "Oman", dialCode: "+968", flag: "🇴🇲" },
  { code: "BH", name: "Bahrain", dialCode: "+973", flag: "🇧🇭" },
  { code: "NP", name: "Nepal", dialCode: "+977", flag: "🇳🇵" },
  { code: "BD", name: "Bangladesh", dialCode: "+880", flag: "🇧🇩" },
  { code: "LK", name: "Sri Lanka", dialCode: "+94", flag: "🇱🇰" },
  { code: "ZA", name: "South Africa", dialCode: "+27", flag: "🇿🇦" },
  { code: "JP", name: "Japan", dialCode: "+81", flag: "🇯🇵" },
];

/**
 * Validate phone number with libphonenumber-js and country-specific rules.
 * - Strips spaces/dashes/parentheses/dots on input before validating.
 * - Returns specific inline error messages.
 */
export function validatePhoneNumber(rawNumber, countryCode = "IN") {
  if (!rawNumber || !String(rawNumber).trim()) {
    return {
      isValid: false,
      error: "Phone number is required",
      cleanNumber: "",
      formatted: ""
    };
  }

  const trimmed = String(rawNumber).trim();
  // Strip spaces, dashes, parentheses, dots
  const stripped = trimmed.replace(/[\s().-]/g, "");

  // Check for non-digit characters (allow single leading '+' if international prefix was entered)
  const digitsOnly = stripped.startsWith("+") ? stripped.slice(1) : stripped;
  if (!/^\d+$/.test(digitsOnly)) {
    return {
      isValid: false,
      error: "Only digits allowed",
      cleanNumber: stripped,
      formatted: ""
    };
  }

  if (countryCode === "IN") {
    // For India specifically: exactly 10 digits, must start with 6-9
    let inDigits = digitsOnly;
    // Strip leading country code 91 if full 12 digits entered
    if (inDigits.startsWith("91") && inDigits.length === 12) {
      inDigits = inDigits.slice(2);
    }

    if (inDigits.length < 10) {
      return {
        isValid: false,
        error: `Mobile number must be exactly 10 digits (${inDigits.length}/10 entered)`,
        cleanNumber: inDigits,
        formatted: inDigits,
        length: inDigits.length
      };
    }

    if (inDigits.length > 10) {
      return {
        isValid: false,
        error: `Mobile number cannot exceed 10 digits (${inDigits.length}/10 entered)`,
        cleanNumber: inDigits.slice(0, 10),
        formatted: inDigits.slice(0, 10),
        length: 10
      };
    }

    if (!/^[6-9]/.test(inDigits)) {
      return {
        isValid: false,
        error: "Indian mobile numbers must start with 6, 7, 8, or 9",
        cleanNumber: inDigits,
        formatted: inDigits,
        length: 10
      };
    }

    const parsed = parsePhoneNumberFromString(inDigits, "IN");
    if (!parsed || !parsed.isValid()) {
      return {
        isValid: false,
        error: "Enter a valid 10-digit number",
        cleanNumber: inDigits,
        formatted: inDigits
      };
    }

    return {
      isValid: true,
      error: null,
      cleanNumber: inDigits,
      formatted: parsed.formatNational() || inDigits,
      international: parsed.format("E.164") || `+91${inDigits}`
    };
  } else {
    // For other countries: use libphonenumber-js
    let fullNumber = stripped;
    if (!fullNumber.startsWith("+")) {
      try {
        const callingCode = getCountryCallingCode(countryCode);
        fullNumber = `+${callingCode}${stripped}`;
      } catch {
        fullNumber = `+${stripped}`;
      }
    }

    const parsed = parsePhoneNumberFromString(fullNumber, countryCode);
    if (!parsed || !parsed.isValid()) {
      return {
        isValid: false,
        error: `Enter a valid phone number for ${countryCode}`,
        cleanNumber: stripped,
        formatted: stripped
      };
    }

    return {
      isValid: true,
      error: null,
      cleanNumber: parsed.nationalNumber,
      formatted: parsed.formatInternational(),
      international: parsed.format("E.164")
    };
  }
}
