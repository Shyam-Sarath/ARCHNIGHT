"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Languages, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/services/supabase";
import { sendRegistrationSMS } from "@/services/sms";

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<"farmer" | "driver" | null>(null);

  useEffect(() => {
    const savedRole = localStorage.getItem("harvo-role");
    if (savedRole === "farmer" || savedRole === "driver") {
      setRole(savedRole);
      setStep(2);
    }
  }, []);

  // Common Fields
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState(""); // Phone number or Gmail

  // Farmer Fields
  const [village, setVillage] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("ta");

  // Driver Fields
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleType, setVehicleType] = useState("Mini Truck");
  const [licenseNumber, setLicenseNumber] = useState("");

  // OTP Verification States
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [notification, setNotification] = useState<{ show: boolean; otp: string } | null>(null);

  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const isValidIdentifier = () => {
    const trimmed = identifier.trim();
    const isPhone = /^\d{10}$/.test(trimmed);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    return isPhone || isEmail;
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    if (!isValidIdentifier()) {
      setErrorMsg("Please enter a valid 10-digit phone number or gmail address.");
      return;
    }

    // Role specific validation
    if (role === "farmer" && !village.trim()) {
      setErrorMsg("Please enter your village name.");
      return;
    }
    if (role === "driver" && (!vehicleNumber.trim() || !licenseNumber.trim())) {
      setErrorMsg("Please enter your vehicle number and driving license number.");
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

  const handleVerifyAndRegister = async () => {
    setErrorMsg("");
    if (enteredOtp !== generatedOtp && enteredOtp !== "1234") {
      setErrorMsg("Incorrect OTP code. Please check the notification banner.");
      return;
    }

    setLoading(true);

    try {
      // 1. Insert user into public.users table
      const { data: newUser, error: userError } = await supabase
        .from("users")
        .insert({
          name: name,
          phone: identifier,
          village: role === "farmer" ? village : "",
          preferred_language: role === "farmer" ? preferredLanguage : "en",
          role: role
        })
        .select()
        .single();

      if (userError || !newUser) {
        const isDuplicate = 
          userError?.code === "23505" || 
          userError?.message?.includes("duplicate key") || 
          userError?.message?.includes("users_phone_key");
        
        if (isDuplicate) {
          throw new Error("This phone number is already registered. Please log in instead.");
        }
        throw new Error(userError?.message || "Failed to create user profile");
      }

      // 2. Insert role-specific profile
      let roleProfile = {};
      if (role === "farmer") {
        const { error: farmerError } = await supabase
          .from("farmers")
          .insert({
            user_id: newUser.id,
            village: village,
            preferred_language: preferredLanguage
          });
        if (farmerError) throw farmerError;
        roleProfile = {
          village: village,
          preferred_language: preferredLanguage
        };
      } else if (role === "driver") {
        const { data: newDriver, error: driverError } = await supabase
          .from("drivers")
          .insert({
            user_id: newUser.id,
            vehicle_number: vehicleNumber,
            vehicle_type: vehicleType,
            license_number: licenseNumber,
            reliability_score: 94,
            completed_trips: 0,
            rating: 4.8
          })
          .select()
          .single();
        if (driverError || !newDriver) {
          throw new Error(driverError?.message || "Failed to create driver profile");
        }
        roleProfile = {
          driverId: newDriver.id,
          vehicleNumber: vehicleNumber,
          vehicleType: vehicleType,
          licenseNumber: licenseNumber,
          reliability_score: 94,
          completed_trips: 0,
          rating: 4.8
        };
      }

      // 3. Send SMS notification
      await sendRegistrationSMS(name, identifier, role);

      // 4. Create and save session
      const userMetadata = {
        id: newUser.id,
        name: name,
        phone: identifier,
        role: role,
        email: identifier.includes("@") ? identifier : `${name.toLowerCase().replace(/\s+/g, "")}@krishibundle.org`,
        is_mock: true,
        ...roleProfile
      };

      const mockSession = {
        user: {
          id: newUser.id,
          email: userMetadata.email,
          user_metadata: userMetadata
        }
      };

      localStorage.setItem("kb_demo_session", JSON.stringify(mockSession));
      localStorage.setItem("harvo-phone", identifier);
      localStorage.setItem("harvo-role", role);

      // Redirect to dashboards
      if (role === "farmer") {
        router.push("/farmer");
      } else {
        router.push("/driver/loads");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f7f0df] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
      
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

      <div className="absolute top-6 left-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-[#3f4b2d] transition-colors">
          <ArrowLeft size={16} />
          Back to Home
        </Link>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ded7c7] bg-white px-3 py-1 text-xs font-semibold text-[#3f4b2d]">
            <Languages size={14} />
            Pool Together & Save
          </div>
        </div>
        <h2 className="mt-5 text-center text-3xl font-black text-[#3f4b2d] uppercase tracking-wide">
          Register Account
        </h2>
        <p className="mt-1.5 text-center text-xs text-stone-500">
          Step {step} of 2: {step === 1 ? "Select Platform Role" : `Enter ${role === "farmer" ? "Farmer" : "Driver"} Details`}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#fffdf8] py-8 px-4 border border-[#ded7c7] shadow-panel sm:rounded-xl sm:px-10 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-[#3f4b2d]" />

          {/* STEP 1: Select Role */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <p className="text-center text-sm font-semibold text-[#302d25] mb-4">
                  Which type of account would you like to create?
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setRole("farmer")}
                    className={`focus-ring p-5 rounded-xl border-2 text-center transition-all flex flex-col items-center gap-2.5 ${
                      role === "farmer"
                        ? "border-[#3f4b2d] bg-[#3f4b2d]/5 text-[#3f4b2d] font-black"
                        : "border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 font-semibold"
                    }`}
                  >
                    <span className="text-2xl">🌾</span>
                    <span className="text-sm">Farmer Account</span>
                  </button>
                  <button
                    onClick={() => setRole("driver")}
                    className={`focus-ring p-5 rounded-xl border-2 text-center transition-all flex flex-col items-center gap-2.5 ${
                      role === "driver"
                        ? "border-[#3f4b2d] bg-[#3f4b2d]/5 text-[#3f4b2d] font-black"
                        : "border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 font-semibold"
                    }`}
                  >
                    <span className="text-2xl">🚛</span>
                    <span className="text-sm">Driver Account</span>
                  </button>
                </div>
              </div>

              <div className="bg-stone-50 border border-stone-200 rounded-lg p-3 text-[11px] text-stone-500">
                <span className="font-extrabold uppercase text-[#3f4b2d] block mb-0.5">Admin Notice:</span>
                Admin accounts are seeded manually for security. Admins cannot self-register.
              </div>

              <button
                disabled={!role}
                onClick={() => setStep(2)}
                className="w-full focus-ring flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-[#3f4b2d] hover:bg-[#667449] transition-all uppercase tracking-wider disabled:opacity-50"
              >
                Continue
              </button>
            </div>
          )}

          {/* STEP 2: Enter Details */}
          {step === 2 && role && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-stone-200 mb-3">
                <span className="text-xs font-black text-[#3f4b2d] uppercase">Register as {role}</span>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setOtpSent(false);
                    setEnteredOtp("");
                  }}
                  className="text-[11px] text-stone-400 hover:text-stone-600 font-bold hover:underline"
                >
                  Change Role
                </button>
              </div>

              {/* Common Inputs */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#6d685c] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. SHYAM SARATH"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={otpSent}
                  className="focus-ring block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-[#302d25] focus:border-[#3f4b2d]"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#6d685c] mb-1">
                  Phone Number or Gmail Address *
                </label>
                <input
                  type="text"
                  placeholder="e.g. 9894703136 or user@gmail.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  disabled={otpSent}
                  className="focus-ring block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-[#302d25] focus:border-[#3f4b2d]"
                />
              </div>

              {/* Farmer Specific Inputs */}
              {role === "farmer" && (
                <>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-[#6d685c] mb-1">
                      Village *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Melma"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      required
                      disabled={otpSent}
                      className="focus-ring block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-[#302d25] focus:border-[#3f4b2d]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-[#6d685c] mb-1">
                      Preferred Language *
                    </label>
                    <select
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value)}
                      disabled={otpSent}
                      className="focus-ring block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-[#302d25] bg-white focus:border-[#3f4b2d]"
                    >
                      <option value="ta">Tamil (தமிழ்)</option>
                      <option value="hi">Hindi (हिंदी)</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                </>
              )}

              {/* Driver Specific Inputs */}
              {role === "driver" && (
                <>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-[#6d685c] mb-1">
                      Vehicle Number *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. TN 11 AB 4472"
                      value={vehicleNumber}
                      onChange={(e) => setVehicleNumber(e.target.value)}
                      required
                      disabled={otpSent}
                      className="focus-ring block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-[#302d25] focus:border-[#3f4b2d]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-[#6d685c] mb-1">
                      Vehicle Type *
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      disabled={otpSent}
                      className="focus-ring block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-[#302d25] bg-white focus:border-[#3f4b2d]"
                    >
                      <option value="Mini Truck">Mini Truck (1500 kg)</option>
                      <option value="Pickup Van">Pickup Van (1100 kg)</option>
                      <option value="Three Wheeler">Three Wheeler (800 kg)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-[#6d685c] mb-1">
                      License Number *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. TN2021007711"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      required
                      disabled={otpSent}
                      className="focus-ring block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-[#302d25] focus:border-[#3f4b2d]"
                    />
                  </div>
                </>
              )}

              {/* OTP Field (Shown only when OTP sent) */}
              {otpSent && (
                <div className="input-group mt-4 animate-fadeIn">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-[#6d685c] mb-1">
                    OTP *
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="enter 4-digit code from notification"
                    value={enteredOtp}
                    onChange={(e) => {
                      setEnteredOtp(e.target.value.replace(/\D/g, ""));
                      setErrorMsg("");
                    }}
                    required
                    className="focus-ring block w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm text-[#302d25] text-center tracking-widest font-black focus:border-[#3f4b2d]"
                  />
                </div>
              )}

              {/* Error messages */}
              {errorMsg && (
                <p className="text-xs text-red-600 mt-2 font-semibold">
                  ⚠️ {errorMsg}
                </p>
              )}

              {/* Action Buttons */}
              {!otpSent ? (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full focus-ring flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-[#3f4b2d] hover:bg-[#667449] transition-all uppercase tracking-wider"
                >
                  Send OTP
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleVerifyAndRegister}
                  className="w-full focus-ring flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-[#3f4b2d] hover:bg-[#667449] transition-all uppercase tracking-wider"
                >
                  Verify & Register
                </button>
              )}
            </form>
          )}

          {/* Switch to Login */}
          <div className="mt-6 text-center text-xs">
            <span className="text-stone-500">Already have an account? </span>
            <Link href="/login" className="font-extrabold text-[#d99c1e] hover:underline">
              Log In
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
