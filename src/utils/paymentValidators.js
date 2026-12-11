/**
 * Payment and Tax Identity Validators
 */

// 1. PAN Card Validation
export function validatePan(rawPan, isRequired = true) {
  if (!rawPan || !String(rawPan).trim()) {
    if (!isRequired) {
      return { isValid: true, error: null, cleanPan: "", length: 0 };
    }
    return {
      isValid: false,
      error: "PAN Card is required for Section 80G tax receipt (10 characters)",
      cleanPan: "",
      length: 0
    };
  }

  const cleanPan = String(rawPan).trim().toUpperCase();

  if (cleanPan.length < 10) {
    return {
      isValid: false,
      error: `PAN must be exactly 10 characters (${cleanPan.length}/10 entered)`,
      cleanPan,
      length: cleanPan.length
    };
  }

  if (cleanPan.length > 10) {
    return {
      isValid: false,
      error: `PAN cannot exceed 10 characters (${cleanPan.length}/10 entered)`,
      cleanPan: cleanPan.slice(0, 10),
      length: 10
    };
  }

  // Exact slot checks for specific guidance
  const first5 = cleanPan.slice(0, 5);
  const middle4 = cleanPan.slice(5, 9);
  const last1 = cleanPan.slice(9, 10);

  if (!/^[A-Z]{5}$/.test(first5)) {
    return {
      isValid: false,
      error: "First 5 characters of PAN must be uppercase letters (A-Z)",
      cleanPan,
      length: 10
    };
  }

  if (!/^[0-9]{4}$/.test(middle4)) {
    return {
      isValid: false,
      error: "Characters 6 to 9 of PAN must be numeric digits (0-9)",
      cleanPan,
      length: 10
    };
  }

  if (!/^[A-Z]{1}$/.test(last1)) {
    return {
      isValid: false,
      error: "10th character of PAN must be an uppercase letter (A-Z)",
      cleanPan,
      length: 10
    };
  }

  return { isValid: true, error: null, cleanPan, length: 10 };
}

// 2. UPI VPA Validation
export function validateUpiVpa(rawVpa) {
  if (!rawVpa || !String(rawVpa).trim()) {
    return { isValid: false, error: "UPI ID / VPA is required" };
  }
  const cleanVpa = String(rawVpa).trim().toLowerCase();
  const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
  if (!upiRegex.test(cleanVpa)) {
    return {
      isValid: false,
      error: "Enter a valid UPI ID (e.g. name@okhdfcbank or 9876543210@paytm)"
    };
  }
  return { isValid: true, error: null, cleanVpa };
}

// 3. Card Number Luhn Algorithm Validation
export function validateLuhn(cardNumber) {
  const digits = String(cardNumber).replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateCardDetails({ number, name, expiry, cvv }) {
  const errors = {};

  // Card Number
  const cleanNum = String(number || "").replace(/\s+/g, "");
  if (!cleanNum) {
    errors.number = "Card number is required";
  } else if (!/^\d{13,19}$/.test(cleanNum)) {
    errors.number = "Card number must be 13 to 19 digits";
  } else if (!validateLuhn(cleanNum)) {
    errors.number = "Invalid card number (failed checksum verification)";
  }

  // Cardholder Name
  const cleanName = String(name || "").trim();
  if (!cleanName) {
    errors.name = "Cardholder name is required";
  } else if (cleanName.length < 2) {
    errors.name = "Cardholder name must be at least 2 characters";
  }

  // Expiry MM/YY
  const cleanExp = String(expiry || "").trim();
  if (!cleanExp) {
    errors.expiry = "Expiry date is required (MM/YY)";
  } else {
    const match = cleanExp.match(/^(0[1-9]|1[0-2])\/([0-9]{2})$/);
    if (!match) {
      errors.expiry = "Use MM/YY format (e.g. 08/28)";
    } else {
      const month = parseInt(match[1], 10);
      const year = 2000 + parseInt(match[2], 10);
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;

      if (year < currentYear || (year === currentYear && month < currentMonth)) {
        errors.expiry = "Card has expired";
      } else if (year > currentYear + 25) {
        errors.expiry = "Invalid expiry year";
      }
    }
  }

  // CVV
  const cleanCvv = String(cvv || "").trim();
  if (!cleanCvv) {
    errors.cvv = "CVV is required";
  } else if (!/^\d{3,4}$/.test(cleanCvv)) {
    errors.cvv = "CVV must be 3 or 4 digits";
  }

  const isValid = Object.keys(errors).length === 0;
  return { isValid, errors };
}

// 4. Indian Netbanking Banks List
export const POPULAR_BANKS = [
  { id: "UTIB", name: "Axis Bank", isPopular: true },
  { id: "HDFC", name: "HDFC Bank", isPopular: true },
  { id: "ICIC", name: "ICICI Bank", isPopular: true },
  { id: "SBIN", name: "State Bank of India", isPopular: true },
  { id: "KKBK", name: "Kotak Mahindra Bank", isPopular: true },
  { id: "PUNB_R", name: "Punjab National Bank", isPopular: true },
  { id: "BARB_R", name: "Bank of Baroda", isPopular: false },
  { id: "CNRB", name: "Canara Bank", isPopular: false },
  { id: "UBIN", name: "Union Bank of India", isPopular: false },
  { id: "INDB", name: "IndusInd Bank", isPopular: false },
  { id: "YESB", name: "Yes Bank", isPopular: false },
  { id: "IDFB", name: "IDFC FIRST Bank", isPopular: false },
  { id: "FDRL", name: "Federal Bank", isPopular: false },
];

// 5. Digital Wallets List
export const POPULAR_WALLETS = [
  { id: "paytm", name: "Paytm Wallet", description: "Pay with Paytm Balance" },
  { id: "phonepe", name: "PhonePe", description: "PhonePe Wallet & UPI" },
  { id: "mobikwik", name: "MobiKwik", description: "MobiKwik Wallet & ZIP" },
  { id: "amazonpay", name: "Amazon Pay", description: "Amazon Pay Balance" },
  { id: "freecharge", name: "Freecharge", description: "Freecharge Wallet" },
  { id: "airtelmoney", name: "Airtel Money", description: "Airtel Payments Bank" },
];
