import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle } from "lucide-react";

export const FormInput = ({ 
  label, 
  name,
  type = "text", 
  value, 
  onChange, 
  placeholder, 
  required, 
  error, 
  multiline, 
  rows = 4,
  min,
  max,
  onKeyDown,
  ...props
}) => {
  const isPhone = type === "tel" || 
    name?.toLowerCase()?.includes("phone") || 
    name?.toLowerCase()?.includes("mobile") ||
    label?.toLowerCase()?.includes("phone") ||
    label?.toLowerCase()?.includes("mobile");

  const isPan = type === "pan" || 
    name?.toLowerCase()?.includes("pan") || 
    label?.toLowerCase()?.includes("pan");

  const handleKeyDown = (e) => {
    // Navigation and control keys allowed
    const isControlKey = [
      "Backspace", "Tab", "Enter", "Escape", "ArrowLeft", 
      "ArrowRight", "ArrowUp", "ArrowDown", "Delete"
    ].includes(e.key) || (e.ctrlKey || e.metaKey);

    if (type === "number") {
      // Disallow negative sign, plus sign, scientific notation, and decimals
      if (["-", "+", "e", "E", "."].includes(e.key)) {
        e.preventDefault();
        return;
      }
    }

    if (isPhone) {
      // Disallow non-numeric characters for phone numbers
      if (!isControlKey && !/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        return;
      }
      // Strict 10 digits limit
      if (!isControlKey && String(value ?? "").replace(/\D/g, "").length >= 10) {
        e.preventDefault();
        return;
      }
    }

    if (isPan) {
      // Disallow non-alphanumeric characters for PAN
      if (!isControlKey && !/^[a-zA-Z0-9]$/.test(e.key)) {
        e.preventDefault();
        return;
      }
      // Strict 10 characters limit
      if (!isControlKey && String(value ?? "").length >= 10) {
        e.preventDefault();
        return;
      }
    }

    if (onKeyDown) onKeyDown(e);
  };

  const handlePaste = (e) => {
    const pasteData = e.clipboardData.getData("text");
    if (type === "number") {
      if (pasteData.includes("-") || pasteData.includes("+") || isNaN(Number(pasteData))) {
        e.preventDefault();
      }
    } else if (isPhone) {
      e.preventDefault();
      const cleaned = pasteData.replace(/\D/g, "").slice(0, 10);
      onChange?.(cleaned);
    } else if (isPan) {
      e.preventDefault();
      const cleaned = pasteData.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10);
      onChange?.(cleaned);
    }
  };

  const handleChange = (e) => {
    let val = e.target.value;
    if (type === "number") {
      val = val.replace(/[^0-9]/g, "");
      onChange?.(val);
    } else if (isPhone) {
      val = val.replace(/\D/g, "").slice(0, 10);
      onChange?.(val);
    } else if (isPan) {
      val = val.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10);
      onChange?.(val);
    } else {
      onChange?.(val);
    }
  };

  return (
    <div className="space-y-1.5 text-left">
      {label && (
        <label htmlFor={name} className="block text-xs sm:text-sm font-bold text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {multiline ? (
        <textarea
          name={name}
          id={name}
          rows={rows}
          value={value ?? ""}
          onChange={handleChange}
          placeholder={placeholder}
          required={required}
          aria-invalid={!!error}
          className={`w-full px-4 py-2.5 sm:py-3 rounded-xl border transition-all text-xs sm:text-sm outline-none ${
            error
              ? "border-red-500 bg-red-50/50 focus:ring-2 focus:ring-red-200 focus:border-red-500"
              : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
          }`}
          {...props}
        />
      ) : (
        <div className="relative">
          <input
            name={name}
            id={name}
            type={type === "number" ? "text" : (isPan ? "text" : (isPhone ? "tel" : type))}
            inputMode={type === "number" || isPhone ? "numeric" : undefined}
            maxLength={isPhone || isPan ? 10 : props.maxLength}
            value={value ?? ""}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onChange={handleChange}
            placeholder={placeholder}
            required={required}
            aria-invalid={!!error}
            className={`w-full px-4 py-2.5 sm:py-3 rounded-xl border transition-all text-xs sm:text-sm outline-none font-medium ${
              isPan ? "uppercase font-mono tracking-wider" : ""
            } ${
              error
                ? "border-red-500 bg-red-50/50 focus:ring-2 focus:ring-red-200 focus:border-red-500 pr-9"
                : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            }`}
            {...props}
          />
          {error && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-red-500">
              <AlertCircle className="w-4 h-4" />
            </div>
          )}
        </div>
      )}
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.15 }}
            className="text-[11px] sm:text-xs font-semibold text-red-600 flex items-center space-x-1 mt-1 overflow-hidden"
          >
            <span>{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FormInput;
