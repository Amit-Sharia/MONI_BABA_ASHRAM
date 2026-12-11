export function numberToWordsINR(amount) {
  const num = Math.floor(Number(amount) || 0);
  if (num === 0) return "Zero Rupees Only";
  const a = ["", "One ", "Two ", "Three ", "Four ", "Five ", "Six ", "Seven ", "Eight ", "Nine ", "Ten ", "Eleven ", "Twelve ", "Thirteen ", "Fourteen ", "Fifteen ", "Sixteen ", "Seventeen ", "Eighteen ", "Nineteen "];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  function inWords(n) {
    if ((n = n.toString()).length > 9) return "Overflow";
    const n_arr = ("000000000" + n).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n_arr) return "";
    let str = "";
    str += (n_arr[1] != 0) ? (a[Number(n_arr[1])] || b[n_arr[1][0]] + " " + a[n_arr[1][1]]) + "Crore " : "";
    str += (n_arr[2] != 0) ? (a[Number(n_arr[2])] || b[n_arr[2][0]] + " " + a[n_arr[2][1]]) + "Lakh " : "";
    str += (n_arr[3] != 0) ? (a[Number(n_arr[3])] || b[n_arr[3][0]] + " " + a[n_arr[3][1]]) + "Thousand " : "";
    str += (n_arr[4] != 0) ? (a[Number(n_arr[4])] || b[n_arr[4][0]] + " " + a[n_arr[4][1]]) + "Hundred " : "";
    str += (n_arr[5] != 0) ? ((str != "") ? "and " : "") + (a[Number(n_arr[5])] || b[n_arr[5][0]] + " " + a[n_arr[5][1]]) : "";
    return str.trim();
  }
  return "Rupees " + inWords(num) + " Only";
}

let cachedLogoBase64 = null;
async function getLogoBase64() {
  if (cachedLogoBase64) return cachedLogoBase64;
  try {
    const res = await fetch("/logo.png");
    if (!res.ok) return null;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        cachedLogoBase64 = reader.result;
        resolve(cachedLogoBase64);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
}

let cachedStampBase64 = null;
async function getTrustStampBase64() {
  if (cachedStampBase64) return cachedStampBase64;
  try {
    const res = await fetch("/ashram-media/trust-stamp-clear.png");
    if (!res.ok) return null;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        cachedStampBase64 = reader.result;
        resolve(cachedStampBase64);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
}

/**
 * Generate and download the official 80G Tax Exemption Certificate PDF
 */
export async function download80GReceiptPDF(donation = {}) {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  // 1. Elegant Double Outer Border
  doc.setDrawColor(154, 52, 18); // Deep Rust Amber
  doc.setLineWidth(1.0);
  doc.rect(10, 10, W - 20, H - 20);

  doc.setDrawColor(217, 119, 6); // Warm Amber Inner border
  doc.setLineWidth(0.35);
  doc.rect(12, 12, W - 24, H - 24);

  // 2. Official Ashram Emblem/Logo
  try {
    const logoDataUrl = await getLogoBase64();
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, "PNG", 16, 15, 22, 22);
    }
  } catch (e) {
    console.debug("Logo rendering skipped:", e);
  }

  // 3. Header Typography
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  doc.setTextColor(154, 52, 18);
  doc.text("SANT BABA MONI SAHIB VRIDDH ANAND ASHRAM", W / 2 + 10, 20, { align: "center" });

  doc.setFontSize(7.8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(55, 65, 81);
  doc.text("Registered Public Charitable Trust Regn. No. E-4442 (Pune) dt. 28/10/2005", W / 2 + 10, 25.5, { align: "center" });

  doc.setFontSize(7.0);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(75, 85, 99);
  doc.text("Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi, Pune - 411033, Maharashtra", W / 2 + 10, 30.5, { align: "center" });
  doc.text("Email: sbms2106@gmail.com | Helpline: +91 7745070544 / 020-27657088 | Web: monibabaashram.org", W / 2 + 10, 35, { align: "center" });

  // 4. Official 80G Receipt Banner
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(251, 191, 36);
  doc.setLineWidth(0.4);
  doc.rect(14, 41.5, W - 28, 11.5, "FD");

  doc.setTextColor(154, 52, 18);
  doc.setFontSize(10.2);
  doc.setFont("helvetica", "bold");
  doc.text("OFFICIAL DONATION RECEIPT (ELIGIBLE UNDER SECTION 80G)", W / 2, 47.5, { align: "center" });

  doc.setFontSize(6.8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(75, 85, 99);
  doc.text("Official Acknowledgement of Contribution under Section 80G(5)(vi) of the Income Tax Act, 1961", W / 2, 51.5, { align: "center" });

  // 5. Government Statutory Box (PAN, URN, Approval Order)
  const govY = 56.5;
  doc.setFillColor(249, 250, 251);
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.4);
  doc.rect(14, govY, W - 28, 15, "FD");

  doc.setFontSize(7.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(31, 41, 55);
  doc.text("Trust PAN: ", 18, govY + 5.2);
  doc.setFont("helvetica", "normal");
  doc.text("AAGTS6375Q", 35, govY + 5.2);

  doc.setFont("helvetica", "bold");
  doc.text("80G Unique Regn. No. (URN): ", 82, govY + 5.2);
  doc.setFont("helvetica", "normal");
  doc.text("AAGTS6375Q25PN02", 128, govY + 5.2);

  doc.setFont("helvetica", "bold");
  doc.text("Income Tax Approval Order No.: ", 18, govY + 11);
  doc.setFont("helvetica", "normal");
  doc.text("ITBA/EXM/F/EXM44/202526/1087793321(1) (CIT Exemption, Pune)", 62, govY + 11);

  // 6. Metadata Bar (Receipt No & Date)
  const metaY = 74.5;
  doc.setFillColor(243, 244, 246);
  doc.rect(14, metaY, W - 28, 8.5, "F");

  doc.setFontSize(8.2);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(17, 24, 39);
  const receiptNo = donation.receipt_80g_no || donation.receipt_no || ("SBMS/80G/" + Date.now().toString().slice(-6));
  doc.text(`Receipt No: ${receiptNo}`, 18, metaY + 5.8);

  const dateStr = donation.created_at ? new Date(donation.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  doc.text(`Date of Realisation: ${dateStr}`, W - 18, metaY + 5.8, { align: "right" });

  // 7. Details Table (incorporating Location and Trust Regn. inside table)
  const tableY = 86;
  const numAmount = Number(donation.amount || 0);
  const rows = [
    ["Donor Full Name", donation.donor_name || "Generous Supporter"],
    ["Donor PAN Card No.", donation.donor_pan || "Not Provided (Required for ITR Section 80G Claim)"],
    ["Donor Mobile Number", donation.donor_phone || "Not Provided"],
    ["Donor Email Address", donation.donor_email || "N/A"],
    ["Donor Residential Address", donation.donor_address || "India"],
    ["Seva Allocation / Purpose", donation.message || donation.category || "General Senior Care, Nutrition & Medical Welfare"],
    ["Mode of Payment", donation.payment_method === "razorpay" ? "Razorpay Online Gateway (Instant System Verified)" : (donation.payment_method || "Online Bank Transfer")],
    ["Razorpay Payment ID / UTR", donation.razorpay_payment_id || donation.payment_reference || donation.txn_id || "Direct Gateway Confirmation"],
    ["Razorpay Order ID", donation.razorpay_order_id || donation.order_id || "—"],
    ["Donation Amount (in Figures)", `INR \u20B9 ${numAmount.toLocaleString("en-IN")} /-`],
    ["Donation Amount (in Words)", numberToWordsINR(numAmount)],
    ["Place / Location of Issue", "Pune, Maharashtra (Survey No. 133/1, Akurdi, Pune - 411033)"],
    ["Trust Registration No.", "Regd. No. E-4442 (Pune) dt. 28/10/2005"],
  ];

  let currentY = tableY;
  const rowHeight = 7.4;
  rows.forEach(([label, value], idx) => {
    const isEven = idx % 2 === 0;
    doc.setFillColor(isEven ? 255 : 250, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(14, currentY, W - 28, rowHeight, "F");
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.2);
    doc.rect(14, currentY, W - 28, rowHeight, "S");

    doc.setFontSize(7.4);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(55, 65, 81);
    doc.text(label, 18, currentY + 5.0);

    const isHighlight = label.includes("Amount") || label.includes("PAN");
    doc.setFont("helvetica", isHighlight ? "bold" : "normal");
    doc.setTextColor(isHighlight ? 180 : 17, isHighlight ? 83 : 24, isHighlight ? 9 : 39);
    doc.text(String(value), 72, currentY + 5.0);

    currentY += rowHeight;
  });

  // 8. Statutory 80G Tax Deduction Notice Box
  const declY = currentY + 4;
  const declH = 24;
  doc.setFillColor(255, 247, 237);
  doc.setDrawColor(254, 215, 170);
  doc.setLineWidth(0.4);
  doc.rect(14, declY, W - 28, declH, "FD");

  doc.setFontSize(7.4);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(194, 65, 12);
  doc.text("DONATION ACKNOWLEDGMENT & TAX DEDUCTION NOTICE:", 18, declY + 5);

  doc.setFontSize(6.6);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(67, 20, 7);
  const declarationText = 
    "1. This contribution is eligible for 50% deduction from donor taxable income under Section 80G(5)(vi) of the Income Tax Act, 1961 vide Unique Registration Number (URN) AAGTS6375Q25PN02.\n" +
    "2. This document serves as an immediate digital transaction acknowledgment and payment receipt for your records.\n" +
    "3. Statutory Certificate Notice: In accordance with Income Tax Department guidelines, the statutory certificate of donation (Form 10BE) will be issued following the Trust's statutory statement filing (Form 10BD) and will reflect directly in the donor's Annual Information Statement (AIS) / Form 26AS.";
  
  doc.text(declarationText, 18, declY + 9.2, { maxWidth: W - 36, lineGap: 1.25 });

  // 9. Bottom Section:
  // Bottom-Left (from Image 1):
  // • Computer-generated digital receipt authenticated under CBDT & ITBA rules.
  // • Valid acknowledgment for claiming tax benefits under Section 80G.
  const bottomY = declY + declH + 8;

  doc.setFontSize(7.0);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(75, 85, 99);
  doc.text("\u2022 Computer-generated digital receipt authenticated under CBDT & ITBA rules.", 18, bottomY + 4);
  doc.text("\u2022 Valid acknowledgment for claiming tax benefits under Section 80G.", 18, bottomY + 9.5);

  // Bottom-Right (from Image 3):
  // Pure clean stamp, no surrounding text, no box borders
  const stampW = 58;
  const stampH = 11.5;
  const stampX = W - 18 - stampW;
  const stampY = bottomY;

  try {
    const stampDataUrl = await getTrustStampBase64();
    if (stampDataUrl) {
      doc.addImage(stampDataUrl, "PNG", stampX, stampY, stampW, stampH);
    } else {
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(20, 50, 125);
      doc.text("SANT BABA MONI SAHEB VRIDDHA", stampX + stampW / 2, stampY + 4.5, { align: "center" });
      doc.text("ANAND ASHARAM TRUST", stampX + stampW / 2, stampY + 9.5, { align: "center" });
    }
  } catch (stampErr) {
    console.debug("Stamp render error:", stampErr);
  }

  // 10. Bottom Footer Line & Helpline
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.3);
  doc.line(14, H - 17, W - 14, H - 17);

  doc.setFontSize(6.8);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(107, 114, 128);
  doc.text("Thank you for your noble seva. Your contribution brings light, comfort, and healthcare to our elders.", W / 2, H - 13, { align: "center" });

  doc.setFontSize(6.0);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(156, 163, 175);
  doc.text("Sant Baba Moni Sahib Vriddh Anand Ashram • Survey No. 133/1, Akurdi, Pune - 411033 • www.monibabaashram.org", W / 2, H - 9.5, { align: "center" });

  const safeFilename = "80G_Receipt_" + String(receiptNo).replace(/[^a-zA-Z0-9_-]/g, "_") + ".pdf";
  doc.save(safeFilename);
}
