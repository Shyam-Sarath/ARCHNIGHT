"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLanguage } from "@/lib/language-context";

function RolePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const flow = searchParams.get("flow");
  const { t } = useLanguage();

  function chooseRole(role: "farmer" | "driver" | "admin") {
    localStorage.setItem("harvo-role", role);
    if (flow === "signup") {
      router.push("/register");
    } else {
      router.push("/login");
    }
  }

  const backUrl = flow ? `/language?flow=${flow}` : "/language";

  return (
    <main className="role-page">
      <section className="role-card">

        <button
          type="button"
          onClick={() => router.push(backUrl)}
          className="back-button"
          aria-label={t("back")}
        >
          ←
        </button>

        <img
          src="/logo-mark.png"
          alt="Harvo"
          className="role-logo"
        />

        <p className="eyebrow">
          {t("roleEyebrow")}
        </p>

        <h1>
          {t("roleTitle")}
        </h1>

        <p className="role-subtitle">
          {t("roleSubtitle")}
        </p>

        <div className="role-list">

          <button
            type="button"
            onClick={() => chooseRole("farmer")}
            className="role-option"
          >
            <div className="role-icon farmer-icon">
              🌾
            </div>

            <div className="role-text">
              <span className="role-title">
                {t("farmer")}
              </span>

              <span className="role-description">
                {t("farmerDescription")}
              </span>
            </div>

            <span className="role-arrow">
              →
            </span>
          </button>

          <button
            type="button"
            onClick={() => chooseRole("driver")}
            className="role-option"
          >
            <div className="role-icon driver-icon">
              🚚
            </div>

            <div className="role-text">
              <span className="role-title">
                {t("driver")}
              </span>

              <span className="role-description">
                {t("driverDescription")}
              </span>
            </div>

            <span className="role-arrow">
              →
            </span>
          </button>

          {flow !== "signup" && (
            <button
              type="button"
              onClick={() => chooseRole("admin")}
              className="role-option"
            >
              <div className="role-icon admin-icon">
                🔑
              </div>

              <div className="role-text">
                <span className="role-title">
                  {t("admin")}
                </span>

                <span className="role-description">
                  {t("adminDescription")}
                </span>
              </div>

              <span className="role-arrow">
                →
              </span>
            </button>
          )}

        </div>

      </section>
    </main>
  );
}

export default function RolePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f7f0df] flex items-center justify-center">
        <p className="text-stone-500 font-semibold animate-pulse">Loading...</p>
      </div>
    }>
      <RolePageContent />
    </Suspense>
  );
}
