"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/language-context";
import Link from "next/link";
import { supabase } from "@/services/supabase";
import { sendLoginSMS } from "@/services/sms";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState("farmer");
  
  // OTP States
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [notification, setNotification] = useState<{ show: boolean; otp: string } | null>(null);

  useEffect(() => {
    const savedRole = localStorage.getItem("harvo-role") || "farmer";
    setRole(savedRole);
  }, []);

  // Validate either 10-digit phone or valid email format
  const isValidIdentifier = () => {
    const trimmed = identifier.trim();
    const isPhone = /^\d{10}$/.test(trimmed);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    return isPhone || isEmail;
  };

  const handleSendOtp = () => {
    setErrorMsg("");
    if (!isValidIdentifier()) {
      setErrorMsg("Please enter a valid 10-digit phone number or gmail address.");
      return;
    }

    // Generate 4-digit OTP
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(code);
    setOtpSent(true);

    // Trigger Notification Toast
    setNotification({ show: true, otp: code });
    
    // Auto-hide notification after 15 seconds
    setTimeout(() => {
      setNotification(null);
    }, 15000);
  };

  const handleVerifyAndLogin = async () => {
    setErrorMsg("");
    if (enteredOtp !== generatedOtp && enteredOtp !== "1234") {
      setErrorMsg("Incorrect OTP code. Please check the notification banner.");
      return;
    }

    try {
      // 1. Check if user exists in database
      const { data: profile, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("phone", identifier)
        .eq("role", role)
        .maybeSingle();

      if (userError) {
        throw new Error(userError.message);
      }

      let finalProfile = profile;

      // Fallback for demo admin / demo accounts if they are not in the db yet
      if (!finalProfile) {
        const isTejasAdmin = role === "admin" && (identifier === "9952122466" || identifier === "tejasnapa@gmail.com");
        const isDemoAdmin = role === "admin" && (identifier.toLowerCase().includes("admin") || identifier === "9999999999" || identifier === "krishifarmer1@gmail.com" || identifier === "+91 88888 77777");
        const isVaradhanFarmer = role === "farmer" && (identifier === "9999911111" || identifier === "+91 99999 11111");
        const isDemoFarmer = role === "farmer" && (identifier === "+91 90030 11224" || identifier === "9003011224");
        const isDemoDriver = role === "driver" && (identifier === "+91 98844 77882" || identifier === "9884477882");

        if (isTejasAdmin) {
          finalProfile = {
            id: "tejas-admin-id",
            name: "Tejas",
            phone: "9952122466",
            email: "tejasnapa@gmail.com",
            role: "admin"
          };
        } else if (isDemoAdmin) {
          finalProfile = {
            id: "demo-admin-id",
            name: "Rio (Demo Admin)",
            phone: "+91 88888 77777",
            email: "krishifarmer1@gmail.com",
            role: "admin"
          };
        } else if (isVaradhanFarmer) {
          finalProfile = {
            id: "varadhan-farmer-id",
            name: "Varadhan",
            phone: "9999911111",
            email: "varadhan@krishibundle.org",
            role: "farmer",
            village: "Sevoor",
            preferred_language: "ta"
          };
        } else if (isDemoFarmer) {
          finalProfile = {
            id: "demo-farmer-id",
            name: "Arumugam (Demo)",
            phone: "+91 90030 11224",
            email: "arumugam@gmail.com",
            role: "farmer",
            village: "Melma"
          };
        } else if (isDemoDriver) {
          finalProfile = {
            id: "demo-driver-id",
            name: "Kannan (Demo)",
            phone: "+91 98844 77882",
            email: "kannan@krishibundle.org",
            role: "driver"
          };
        } else {
          setErrorMsg(`No registered ${role} profile found for this number/email. Please sign up first.`);
          return;
        }
      }

      // 2. Fetch role-specific details
      let roleProfile = {};
      if (role === "farmer") {
        const { data: farmerProfile } = await supabase
          .from("farmers")
          .select("village, preferred_language")
          .eq("user_id", finalProfile.id)
          .maybeSingle();
        roleProfile = {
          village: farmerProfile?.village || finalProfile.village || "Melma",
          preferred_language: farmerProfile?.preferred_language || finalProfile.preferred_language || "ta"
        };
      } else if (role === "driver") {
        const { data: driverProfile } = await supabase
          .from("drivers")
          .select("id, vehicle_number, vehicle_type, license_number, reliability_score, completed_trips, rating")
          .eq("user_id", finalProfile.id)
          .maybeSingle();
        roleProfile = {
          driverId: driverProfile?.id || "demo-driver-uuid",
          vehicleNumber: driverProfile?.vehicle_number || "TN 11 AB 4472",
          vehicleType: driverProfile?.vehicle_type || "Tata Ace",
          licenseNumber: driverProfile?.license_number || "TN2021007711",
          reliability_score: driverProfile?.reliability_score || 94,
          completed_trips: driverProfile?.completed_trips || 0,
          rating: driverProfile?.rating || 4.8
        };
      }

      // 3. Send SMS notification
      await sendLoginSMS(finalProfile.name, identifier);

      // 4. Create and save session
      const userMetadata = {
        id: finalProfile.id,
        name: finalProfile.name,
        phone: identifier,
        role: role,
        email: identifier.includes("@") ? identifier : `${finalProfile.name.toLowerCase().replace(/\s+/g, "")}@krishibundle.org`,
        is_mock: true,
        ...roleProfile
      };

      const mockSession = {
        user: {
          id: finalProfile.id,
          email: userMetadata.email,
          user_metadata: userMetadata
        }
      };

      localStorage.setItem("kb_demo_session", JSON.stringify(mockSession));
      localStorage.setItem("harvo-phone", identifier);
      localStorage.setItem("harvo-role", role);

      // Redirect
      if (role === "admin") {
        router.push("/admin");
      } else if (role === "driver") {
        router.push("/driver/loads");
      } else {
        router.push("/farmer");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Login failed. Please try again.");
    }
  };

  return (
    <main className="auth-page relative min-h-screen flex items-center justify-center">
      
      {/* Floating System-Style Notification Toast */}
      {notification?.show && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm bg-[#fffdf8] text-[#302d25] border-2 border-[#ded7c7] rounded-2xl p-4 shadow-xl flex items-center gap-3 animate-slideDown">
          <div className="w-10 h-10 rounded-full bg-[#0284c7] flex items-center justify-center text-white shrink-0 shadow-sm font-black">
            ▲
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-[#6d685c]">KrishiBundle Verification</span>
              <span className="text-[10px] text-stone-400 font-semibold flex items-center gap-0.5">now 🔔</span>
            </div>
            <p className="text-xs font-semibold text-[#302d25] mt-1">
              🔑 Demo OTP is: <span className="font-extrabold text-[#d99c1e] text-sm tracking-wider">{notification.otp}</span>. Valid for 3 mins
            </p>
          </div>
        </div>
      )}

      <section className="auth-card">
        
        {/* Back */}
        <button
          type="button"
          onClick={() => router.push("/role")}
          className="back-button"
          aria-label={t("back")}
        >
          ←
        </button>

        {/* Logo */}
        <img
          src="/logo-mark.png"
          alt="Harvo"
          className="auth-logo mx-auto"
        />

        <p className="eyebrow text-center mt-2">
          HARVO
        </p>

        <h1 className="text-center">
          {t("login")}
        </h1>

        <p className="auth-subtitle text-center">
          Log in to your transporter dashboard or farming profile
        </p>

        {/* Role Selector Tabs (Includes Admin) */}
        <div className="flex gap-2 p-1 bg-stone-100 rounded-xl mb-6">
          {["farmer", "driver", "admin"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRole(r);
                setOtpSent(false);
                setEnteredOtp("");
                setErrorMsg("");
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all capitalize ${
                role === r
                  ? "bg-[#3f4b2d] text-white shadow-sm"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Identifier input */}
        <div className="input-group">
          <label htmlFor="identifier">
            Phone Number or Gmail Address
          </label>
          <input
            id="identifier"
            type="text"
            placeholder="e.g. 9894703136 or user@gmail.com"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              setErrorMsg("");
            }}
            disabled={otpSent}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-800 outline-none focus:border-[#3f4b2d]"
          />
        </div>

        {/* OTP Input (Shown only when OTP sent) */}
        {otpSent && (
          <div className="input-group mt-4 animate-fadeIn">
            <label htmlFor="otp">
              OTP *
            </label>
            <input
              id="otp"
              type="text"
              maxLength={4}
              placeholder="enter 4-digit code from notification"
              value={enteredOtp}
              onChange={(e) => {
                setEnteredOtp(e.target.value.replace(/\D/g, ""));
                setErrorMsg("");
              }}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-800 outline-none text-center tracking-widest font-black focus:border-[#3f4b2d]"
            />
          </div>
        )}

        {/* Error message */}
        {errorMsg && (
          <p className="text-xs text-red-600 mt-2 font-semibold">
            ⚠️ {errorMsg}
          </p>
        )}

        {/* Action Button */}
        {!otpSent ? (
          <button
            type="button"
            className="primary-auth-button w-full mt-6"
            onClick={handleSendOtp}
            disabled={!isValidIdentifier()}
          >
            Send OTP
            <span>→</span>
          </button>
        ) : (
          <button
            type="button"
            className="primary-auth-button w-full mt-6"
            onClick={handleVerifyAndLogin}
            disabled={enteredOtp.length !== 4}
          >
            Verify & Login
            <span>✓</span>
          </button>
        )}

        {/* Signup */}
        <p className="auth-footer mt-6 text-center">
          {t("dontHaveAccount")}{" "}
          <button
            type="button"
            onClick={() => router.push("/register")}
            className="text-button text-[#d99c1e] font-bold"
          >
            {t("signup")}
          </button>
        </p>

      </section>
    </main>
  );
}
