"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLanguage } from "@/lib/language-context";

const languages = [
  {
    code: "en" as const,
    native: "English",
    english: "English",
  },
  {
    code: "ta" as const,
    native: "தமிழ்",
    english: "Tamil",
  },
  {
    code: "te" as const,
    native: "తెలుగు",
    english: "Telugu",
  },
  {
    code: "ml" as const,
    native: "മലയാളം",
    english: "Malayalam",
  },
  {
    code: "hi" as const,
    native: "हिन्दी",
    english: "Hindi",
  },
];

function LanguagePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const flow = searchParams.get("flow");
  const { setLanguage } = useLanguage();

  function chooseLanguage(
    code: (typeof languages)[number]["code"]
  ) {
    setLanguage(code);
    const queryString = flow ? `?flow=${flow}` : "";
    router.push(`/role${queryString}`);
  }

  return (
    <main className="language-page">
      <section className="language-card">

        {/* Back */}
        <button
          type="button"
          onClick={() => router.push("/")}
          className="back-button"
          aria-label="Back"
        >
          ←
        </button>

        {/* Logo */}
        <img
          src="/logo-mark.png"
          alt="Harvo"
          className="language-logo"
        />

        {/* Always English */}
        <p className="eyebrow">
          WELCOME TO HARVO
        </p>

        <h1>
          Choose your language
        </h1>

        <p className="language-subtitle">
          Choose the language you are most comfortable with.
        </p>

        {/* Languages */}
        <div className="language-list">
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              onClick={() =>
                chooseLanguage(language.code)
              }
              className="language-option"
            >
              <span className="language-native">
                {language.native}
              </span>

              <span className="language-english">
                {language.english}
              </span>

              <span className="language-arrow">
                →
              </span>
            </button>
          ))}
        </div>

      </section>
    </main>
  );
}

export default function LanguagePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f7f0df] flex items-center justify-center">
        <p className="text-stone-500 font-semibold animate-pulse">Loading...</p>
      </div>
    }>
      <LanguagePageContent />
    </Suspense>
  );
}
