"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/language-context";

const otpText = {
  en: {
    eyebrow: "SECURE ACCESS",
    title: "Verify your number",
    subtitle:
      "Enter the 6-digit code sent to your mobile number.",
    label: "Verification code",
    placeholder: "Enter 6-digit code",
    verify: "Verify",
    resend: "Resend code",
    invalid: "Please enter a valid 6-digit code.",
  },

  ta: {
    eyebrow: "பாதுகாப்பான அணுகல்",
    title: "உங்கள் எண்ணை சரிபார்க்கவும்",
    subtitle:
      "உங்கள் மொபைல் எண்ணிற்கு அனுப்பப்பட்ட 6 இலக்க குறியீட்டை உள்ளிடவும்.",
    label: "சரிபார்ப்பு குறியீடு",
    placeholder: "6 இலக்க குறியீட்டை உள்ளிடவும்",
    verify: "சரிபார்க்கவும்",
    resend: "குறியீட்டை மீண்டும் அனுப்பவும்",
    invalid: "சரியான 6 இலக்க குறியீட்டை உள்ளிடவும்.",
  },

  te: {
    eyebrow: "సురక్షిత ప్రాప్యత",
    title: "మీ నంబర్‌ను ధృవీకరించండి",
    subtitle:
      "మీ మొబైల్ నంబర్‌కు పంపిన 6 అంకెల కోడ్‌ను నమోదు చేయండి.",
    label: "ధృవీకరణ కోడ్",
    placeholder: "6 అంకెల కోడ్‌ను నమోదు చేయండి",
    verify: "ధృవీకరించండి",
    resend: "కోడ్‌ను మళ్లీ పంపండి",
    invalid: "దయచేసి సరైన 6 అంకెల కోడ్‌ను నమోదు చేయండి.",
  },

  ml: {
    eyebrow: "സുരക്ഷിത പ്രവേശനം",
    title: "നിങ്ങളുടെ നമ്പർ സ്ഥിരീകരിക്കുക",
    subtitle:
      "നിങ്ങളുടെ മൊബൈൽ നമ്പറിലേക്ക് അയച്ച 6 അക്ക കോഡ് നൽകുക.",
    label: "സ്ഥിരീകരണ കോഡ്",
    placeholder: "6 അക്ക കോഡ് നൽകുക",
    verify: "സ്ഥിരീകരിക്കുക",
    resend: "കോഡ് വീണ്ടും അയയ്ക്കുക",
    invalid: "ദയവായി സാധുവായ 6 അക്ക കോഡ് നൽകുക.",
  },

  hi: {
    eyebrow: "सुरक्षित प्रवेश",
    title: "अपना नंबर सत्यापित करें",
    subtitle:
      "आपके मोबाइल नंबर पर भेजा गया 6 अंकों का कोड दर्ज करें।",
    label: "सत्यापन कोड",
    placeholder: "6 अंकों का कोड दर्ज करें",
    verify: "सत्यापित करें",
    resend: "कोड दोबारा भेजें",
    invalid: "कृपया सही 6 अंकों का कोड दर्ज करें।",
  },
} as const;

export default function OtpPage() {
  const router = useRouter();
  const { language } = useLanguage();

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");

  const text = otpText[language] || otpText.en;

  function handleVerify() {
    if (otp.length !== 6) {
      setError(text.invalid);
      return;
    }

    const role = localStorage.getItem("harvo-role") || "farmer";
    const phone = localStorage.getItem("harvo-phone") || "9003011224";

    let mockUser: any = {};
    if (phone === "9999999999" || role === "admin") {
      mockUser = {
        id: "demo-admin-id",
        name: "Admin (Demo)",
        phone: phone,
        role: "admin",
        is_mock: true
      };
    } else if (role === "farmer") {
      mockUser = {
        id: "demo-farmer-id",
        name: "Arumugam (Demo)",
        phone: phone,
        role: "farmer",
        village: "Melma",
        preferred_language: language,
        is_mock: true
      };
    } else {
      mockUser = {
        id: "demo-driver-id",
        name: "Shyam (Demo)",
        phone: phone,
        role: "driver",
        driverId: "demo-driver-uuid",
        reliability_score: 98,
        completed_trips: 42,
        rating: 4.9,
        is_mock: true
      };
    }

    const mockSession = {
      user: {
        id: mockUser.id,
        email: `kb${mockUser.phone}@gmail.com`,
        user_metadata: mockUser
      }
    };

    localStorage.setItem("kb_demo_session", JSON.stringify(mockSession));

    if (phone === "9999999999" || mockUser.role === "admin") {
      router.push("/admin");
    } else if (mockUser.role === "driver") {
      router.push("/driver/loads");
    } else {
      router.push("/farmer");
    }
  }

  return (
    <main className="otp-page">

      <section className="otp-card">

        <button
          type="button"
          className="otp-back"
          onClick={() => router.push("/login")}
          aria-label="Back"
        >
          ←
        </button>

        <div className="otp-brand">
          <img
            src="/logo-mark.png"
            alt="Harvo"
          />
        </div>

        <p className="otp-eyebrow">
          {text.eyebrow}
        </p>

        <h1>
          {text.title}
        </h1>

        <p className="otp-subtitle">
          {text.subtitle}
        </p>

        <div className="otp-form">

          <label htmlFor="otp">
            {text.label}
          </label>

          <input
            id="otp"
            type="tel"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            placeholder={text.placeholder}
            onChange={(event) => {
              setError("");

              setOtp(
                event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 6)
              );
            }}
            className="otp-field"
          />

          {error && (
            <p className="otp-error">
              {error}
            </p>
          )}

          <button
            type="button"
            className="otp-verify"
            onClick={handleVerify}
            disabled={otp.length !== 6}
          >
            {text.verify}
            <span>→</span>
          </button>

          <button
            type="button"
            className="otp-resend"
          >
            {text.resend}
          </button>

        </div>

      </section>

    </main>
  );
}
