"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/services/supabase";
import Link from "next/link";

export default function HomePage() {
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function checkUser() {
      let session: any = null;
      if (typeof window !== "undefined") {
        const localDemo = localStorage.getItem("kb_demo_session");
        if (localDemo) {
          try {
            session = JSON.parse(localDemo);
          } catch (e) {
            console.error("Failed to parse demo session", e);
          }
        }
      }

      if (session && session.user?.user_metadata) {
        const role = session.user.user_metadata.role;
        if (role === "farmer") {
          router.push("/farmer");
        } else if (role === "driver") {
          router.push("/driver/loads");
        } else if (role === "admin") {
          router.push("/admin");
        }
        return;
      }

      const { data: { session: sbSession } } = await supabase.auth.getSession();
      if (sbSession) {
        const { data: profile } = await supabase
          .from("users")
          .select("role")
          .eq("id", sbSession.user.id)
          .single();

        if (profile) {
          if (profile.role === "farmer") {
            router.push("/farmer");
          } else if (profile.role === "driver") {
            router.push("/driver/loads");
          } else if (profile.role === "admin") {
            router.push("/admin");
          }
          return;
        }
      }
      setChecking(false);
    }
    checkUser();
  }, [router]);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#f7f0df] flex items-center justify-center">
        <p className="text-stone-500 font-semibold animate-pulse">Loading Harvo...</p>
      </div>
    );
  }

  return (
    <main className="onboarding">
      <div className="onboarding__glow onboarding__glow--one" />
      <div className="onboarding__glow onboarding__glow--two" />

      <section className="onboarding__content">
        <div className="logo-wrap">
          <img
            src="/logo-mark.png"
            alt="Harvo"
            className="logo"
          />
        </div>

        <p className="eyebrow">HARVO</p>

        <h1>
          Your harvest
          <br />
          deserves a good journey.
        </h1>

        <p className="subtitle">
          Move your agricultural goods simply,
          safely and reliably.
        </p>

        <Link
          href="/language?flow=signup"
          className="primary-button"
        >
          Get Started
          <span>→</span>
        </Link>

        <p className="login-text">
          Already have an account?{" "}
          <Link
            href="/language?flow=login"
            className="login-link"
          >
            Log in
          </Link>
        </p>
      </section>

      <div className="bottom-decoration">
        <span />
        <span />
        <span />
      </div>
    </main>
  );
}
