import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
import { decrypt } from './cryptoService.js';

// Read SMTP credentials from environment variables
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587', 10);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM = process.env.SMTP_FROM || '"Sant Baba Moni Sahib Vriddh Anand Ashram" <sbms2106@gmail.com>';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'sbms2106@gmail.com';

function escapeHtml(text) {
  if (!text) return '';
  return String(text).replace(/[&<>"']/g, function (m) {
    return {
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[m];
  });
}

// Warn once on startup in dev mode if SMTP is missing
let smtpWarningLogged = false;

function getTransporter() {
  if (!SMTP_USER || !SMTP_PASS) {
    if (!smtpWarningLogged) {
      console.warn('[EmailService] SMTP credentials (SMTP_USER / SMTP_PASS) not configured. Submissions are saved to database and email notifications are safely logged without external dispatch.');
      smtpWarningLogged = true;
    }
    return null;
  }
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

/**
 * Generate 80G Tax Receipt PDF buffer in memory using PDFKit
 */
function numberToWordsINR(amount) {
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

/**
 * Generate Official Legal 80G Tax Receipt PDF buffer in memory using PDFKit
 */
function generateReceiptPDFBuffer({ receiptNo, donorName, donorEmail, donorPhone, donorPan, donorAddress, amount, date, message, txnId, paymentMethod }) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 36, size: "A4" });
      const buffers = [];

      doc.on("data", chunk => buffers.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(buffers)));
      doc.on("error", err => reject(err));

      const w = 595.28;

      // Header Decorative Border
      doc.rect(20, 20, w - 40, 802).lineWidth(1.5).strokeColor("#7c2d12").stroke();
      doc.rect(24, 24, w - 48, 794).lineWidth(0.5).strokeColor("#d97706").stroke();

      // Top Header Banner
      doc.rect(24, 24, w - 48, 85).fill("#7c2d12");
      doc.fillColor("#FFFFFF").fontSize(18).font("Helvetica-Bold").text("SANT BABA MONISAHEB VRIDDH ANAND ASHRAM", 30, 36, { align: "center", width: w - 60 });
      doc.fontSize(9).font("Helvetica").fillColor("#fef3c7").text("Registered Public Charitable Trust No. E-4442 (Pune) dt. 28/10/2005", 30, 58, { align: "center", width: w - 60 });
      doc.text("Survey No. 133/1, Near Gurudwara Mansarovar, Akurdi Station, Walhekarwadi, Chinchwad, Pune - 411033", 30, 71, { align: "center", width: w - 60 });
      doc.text("Email: sbms2106@gmail.com | Phone: +91 7745070544 / 9172412398 | Website: monibabaashram.org", 30, 84, { align: "center", width: w - 60 });

      // Title Box
      doc.rect(24, 109, w - 48, 38).fill("#fef3c7");
      doc.fillColor("#9a3412").fontSize(13).font("Helvetica-Bold").text("DONATION ACKNOWLEDGMENT & RECEIPT (80G ELIGIBLE)", 30, 118, { align: "center", width: w - 60 });
      doc.fontSize(8.5).font("Helvetica").fillColor("#4b5563").text("Official Acknowledgment under Section 80G(5)(vi) of the Income Tax Act, 1961", 30, 133, { align: "center", width: w - 60 });

      // Statutory Trust Details Box
      const trustBoxY = 155;
      doc.rect(36, trustBoxY, w - 72, 54).lineWidth(0.8).strokeColor("#e5e7eb").fillAndStroke("#f9fafb", "#e5e7eb");
      doc.fillColor("#1f2937").fontSize(8.5).font("Helvetica-Bold");
      doc.text("Trust PAN: ", 46, trustBoxY + 10);
      doc.font("Helvetica").text("AAGTS6375Q", 120, trustBoxY + 10);

      doc.font("Helvetica-Bold").text("80G Registration URN: ", 270, trustBoxY + 10);
      doc.font("Helvetica").text("AAGTS6375Q25PN01", 400, trustBoxY + 10);

      doc.font("Helvetica-Bold").text("Approval Order No.: ", 46, trustBoxY + 25);
      doc.font("Helvetica").text("ITBA/EXM/F/EXM44/202526/1087793321(1)", 140, trustBoxY + 25);

      doc.font("Helvetica-Bold").text("Bank Account: ", 46, trustBoxY + 40);
      doc.font("Helvetica").text("Axis Bank (A/C: 103010100478557 | IFSC: UTIB0000103)", 120, trustBoxY + 40);

      // Receipt Metadata Row
      const metaY = 220;
      doc.rect(36, metaY, w - 72, 28).fill("#f3f4f6");
      doc.font("Helvetica-Bold").fontSize(9).fillColor("#111827");
      doc.text("Receipt No: " + (receiptNo || ("SBMS/80G/" + Date.now())), 46, metaY + 9);
      doc.text("Date: " + (date ? new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : new Date().toLocaleDateString("en-IN")), 380, metaY + 9);

      // Two Column Table: Donor & Payment Details
      const tableY = 258;
      const rows = [
        ["Donor Full Name:", donorName || "Generous Supporter"],
        ["Donor PAN Number:", donorPan || "Not Provided (PAN needed for ITR tax benefit)"],
        ["Donor Mobile No.:", donorPhone || "N/A"],
        ["Donor Email Address:", donorEmail || "N/A"],
        ["Donor Address / City:", donorAddress || "India"],
        ["Purpose / Seva Allocation:", message || "General Senior Care, Nutrition & Medical Welfare"],
        ["Payment Mode:", paymentMethod || "Razorpay Online (UPI/Cards/Netbanking)"],
        ["Transaction / Payment Ref:", txnId || "Direct Payment Verification"],
        ["Contribution Amount (Figures):", "INR ₹ " + Number(amount || 0).toLocaleString("en-IN") + " /-"],
        ["Contribution Amount (Words):", numberToWordsINR(amount || 0)],
      ];

      let currY = tableY;
      rows.forEach(([label, val], idx) => {
        const bg = (idx % 2 === 0) ? "#ffffff" : "#fcfcfd";
        doc.rect(36, currY, w - 72, 22).fill(bg);
        doc.rect(36, currY, w - 72, 22).lineWidth(0.5).strokeColor("#f3f4f6").stroke();

        doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#374151");
        doc.text(label, 46, currY + 6, { width: 170 });

        doc.font(label.includes("Amount") || label.includes("PAN") ? "Helvetica-Bold" : "Helvetica");
        doc.fillColor(label.includes("Amount") ? "#b45309" : "#111827");
        doc.text(String(val), 220, currY + 6, { width: w - 265 });

        currY += 22;
      });

      // 80G Statutory Exemption Declaration
      const declY = currY + 15;
      doc.rect(36, declY, w - 72, 65).lineWidth(0.8).strokeColor("#fed7aa").fillAndStroke("#fff7ed", "#fed7aa");
      doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#c2410c").text("DONATION ACKNOWLEDGMENT & TAX DEDUCTION NOTICE:", 46, declY + 8);
      doc.font("Helvetica").fontSize(7.5).fillColor("#431407").text(
        "1. This donation is eligible for 50% deduction from taxable income under Section 80G of the Income Tax Act, 1961 vide URN AAGTS6375Q25PN01 granted by the Commissioner of Income Tax (Exemption), Pune.\n" +
        "2. This document serves as an immediate digital transaction acknowledgment and payment receipt for your records.\n" +
        "3. Statutory Certificate Notice: In accordance with Income Tax Department guidelines, the statutory certificate of donation (Form 114 / Form 10BE) will be issued following the Trust's statutory statement filing (Form 113 / Form 10BD) and will reflect directly in the donor's Annual Information Statement (AIS) / Form 26AS.",
        46, declY + 22, { width: w - 92, lineGap: 3 }
      );

      // Signatures & Stamp
      const signY = declY + 95;
      doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#111827");
      doc.text("Sant Baba Monisaheb Vriddh Anand Ashram", 46, signY);
      doc.font("Helvetica").fontSize(8).fillColor("#4b5563");
      doc.text("Official Trust Seal Verified", 46, signY + 14);

      // Draw Official Stamp Badge
      doc.circle(110, signY + 45, 24).lineWidth(1).strokeColor("#b45309").stroke();
      doc.circle(110, signY + 45, 21).lineWidth(0.5).strokeColor("#d97706").stroke();
      doc.font("Helvetica-Bold").fontSize(5.5).fillColor("#b45309");
      doc.text("SBMS TRUST", 88, signY + 38);
      doc.text("PUNE • 80G", 88, signY + 48);

      // Signatory block
      doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#111827");
      doc.text("ASHOK KHOSLA", w - 210, signY + 35);
      doc.font("Helvetica").fontSize(8).fillColor("#4b5563");
      doc.text("Managing Trustee / Authorized Signatory", w - 210, signY + 47);
      doc.text("PAN: AACPK8276G", w - 210, signY + 58);

      // Bottom Note
      doc.font("Helvetica-Oblique").fontSize(7).fillColor("#9ca3af");
      doc.text("Thank you for your noble support in giving shelter, nourishment, and care to elderly citizens.", 30, 800, { align: "center", width: w - 60 });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

export async function sendReceiptEmail(donation) {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      console.log(`[EmailService] SMTP not configured. Skipping receipt email for ${donation.donor_email || donation.donor_name}`);
      return false;
    }

    if (!donation.donor_email) {
      console.log('[EmailService] Donor email missing. Skipping receipt delivery.');
      return false;
    }

    console.log(`[EmailService] Generating 80G PDF receipt for ${donation.donor_email}...`);
    const pdfBuffer = await generateReceiptPDFBuffer({
      donorName: donation.donor_name,
      donorEmail: donation.donor_email,
      amount: donation.amount,
      date: donation.created_at || new Date().toLocaleDateString('en-IN'),
      message: donation.message,
      txnId: donation.razorpay_payment_id || donation.payment_reference || donation.txn_id,
      receiptNo: donation.receipt_80g_no || donation.receipt_no,
      donorPhone: decrypt(donation.donor_phone),
      donorPan: decrypt(donation.donor_pan),
      donorAddress: donation.donor_address,
      paymentMethod: donation.payment_method || "Razorpay Gateway",
    });

    const mailOptions = {
      from: SMTP_FROM,
      to: donation.donor_email,
      subject: `Donation Receipt #${donation.receipt_no || 'REC'} — Vriddhanand Ashram Trust`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; rounded-lg: 12px;">
          <h2 style="color: #f97316;">Dear ${escapeHtml(donation.donor_name) || 'Donor'},</h2>
          <p style="font-size: 15px; color: #374151; line-height: 1.6;">
            Thank you for your generous contribution of <strong>INR ${Number(donation.amount).toLocaleString('en-IN')}</strong> to <strong>Vriddhanand Ashram</strong>.
          </p>
          <p style="font-size: 14px; color: #4b5563;">
            Your official 80G Tax Exemption Receipt is attached to this email as a PDF document.
          </p>
          <div style="background-color: #fff7ed; padding: 15px; border-left: 4px solid #f97316; margin: 20px 0;">
            <p style="margin: 0; font-weight: bold; color: #c2410c;">Receipt Summary:</p>
            <p style="margin: 5px 0 0 0; font-size: 13px; color: #7c2d12;">Receipt No: ${donation.receipt_no || 'REC-' + Date.now()}</p>
            <p style="margin: 5px 0 0 0; font-size: 13px; color: #7c2d12;">Amount Paid: ₹${Number(donation.amount).toLocaleString('en-IN')}</p>
          </div>
          <p style="font-size: 13px; color: #6b7280;">With warm regards,<br/><strong>Vriddhanand Ashram Care Team</strong></p>
        </div>
      `,
      attachments: [
        {
          filename: `Receipt_${donation.receipt_no || '80G'}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    };

    await transporter.sendMail(mailOptions);
    console.log(`[EmailService] ✅ Receipt email successfully sent to ${donation.donor_email}`);
    return true;
  } catch (err) {
    console.error('[EmailService Error] Failed to send receipt email:', err.message);
    return false; // Non-blocking failure
  }
}

/**
 * Send Plain-Text Notification to Admin for New Request / Alert
 */
export async function sendAdminNotification({ subject, text }) {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      console.log(`[EmailService] SMTP not configured. Logging admin notification: ${subject}`);
      return false;
    }

    const mailOptions = {
      from: SMTP_FROM,
      to: ADMIN_EMAIL,
      subject: `[Ashram Alert] ${subject}`,
      text: `${text}\n\nTimestamp: ${new Date().toISOString()}`,
    };

    await transporter.sendMail(mailOptions);
    console.log(`[EmailService] ✅ Admin alert email sent to ${ADMIN_EMAIL}`);
    return true;
  } catch (err) {
    console.error('[EmailService Error] Failed to send admin notification:', err.message);
    return false; // Non-blocking failure
  }
}

/**
 * Send Password Reset link to user email
 */
export async function sendPasswordResetEmail(email, name, resetUrl) {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[EmailService] 🔑 Reset Link for ${email}: ${resetUrl}`);
      } else {
        console.warn(`[EmailService] ⚠️ SMTP not configured. Password reset link generated but not emailed.`);
      }
      return false;
    }

    const mailOptions = {
      from: SMTP_FROM,
      to: email,
      subject: 'Password Reset Request — Vriddhanand Ashram',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #f97316;">Reset Your Password</h2>
          <p style="font-size: 15px; color: #374151; line-height: 1.6;">
            Hello ${escapeHtml(name)},
          </p>
          <p style="font-size: 14px; color: #4b5563;">
            We received a request to reset your password for your Vriddhanand Ashram account. Click the button below to choose a new password. This link is valid for 1 hour.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 8px; display: inline-block;">Reset Password</a>
          </div>
          <p style="font-size: 12px; color: #9ca3af;">
            If you did not request a password reset, please ignore this email.
          </p>
          <p style="font-size: 13px; color: #6b7280; margin-top: 20px;">With warm regards,<br/><strong>Vriddhanand Ashram Team</strong></p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`[EmailService] ✅ Password reset email sent to ${email}`);
    return true;
  } catch (err) {
    console.error('[EmailService Error] Failed to send password reset email:', err.message);
    return false;
  }
}


/**
 * Send Administrative Reply to Contact Inquirer
 */
export async function sendReplyEmail({ to, toName, subject, replyText, originalMessage }) {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      console.log(`[EmailService] SMTP not configured. Simulating reply to ${to}: ${subject}`);
      return false;
    }

    const mailOptions = {
      from: SMTP_FROM,
      to: to,
      subject: subject || 'Response from Sant Baba Moni Sahib Vriddh Anand Ashram',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #fed7aa; border-radius: 12px; background-color: #fffdfa;">
          <h2 style="color: #ea580c; margin-top: 0;">Sant Baba Moni Sahib Vriddh Anand Ashram</h2>
          <p style="font-size: 15px; color: #1f2937; line-height: 1.6;">
            Dear ${escapeHtml(toName || 'Friend')},
          </p>
          <div style="font-size: 14px; color: #374151; line-height: 1.6; white-space: pre-wrap; padding: 15px 0;">
            ${escapeHtml(replyText)}
          </div>
          ${originalMessage ? `
            <div style="margin-top: 20px; padding: 12px; background-color: #f3f4f6; border-left: 3px solid #9ca3af; font-size: 12px; color: #6b7280;">
              <strong>Your original message:</strong><br/>
              ${escapeHtml(originalMessage)}
            </div>
          ` : ''}
          <div style="margin-top: 25px; padding-top: 15px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280;">
            <p style="margin: 0;"><strong>Sant Baba Moni Sahib Vriddh Anand Ashram Trust</strong></p>
            <p style="margin: 3px 0;">Akurdi, Pune – 411033, Maharashtra, India</p>
            <p style="margin: 3px 0;">Phone: 774507044 / 9172412398 • Email: sbms2106@gmail.com</p>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`[EmailService] ✅ Reply sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[EmailService Error] Failed to send reply email:', err.message);
    return false;
  }
}

export default {
  sendReceiptEmail,
  sendAdminNotification,
  sendPasswordResetEmail,
  sendReplyEmail,
};
