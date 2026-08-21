"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/services/supabase";
import { api } from "@/services/api";
import {
  LogOut,
  Truck,
  Compass,
  MapPin,
  Award,
  Star,
  User,
  Mail,
  Phone,
  ShieldCheck,
  CheckCircle2,
  Save,
  Scale,
  FileText,
  BadgeCheck,
  Settings
} from "lucide-react";
import Link from "next/link";

export default function DriverSettingsPage() {
  const { user, loading } = useAuth("driver");
  const router = useRouter();

  // Driver Settings Form State
  const [driverForm, setDriverForm] = useState({
    name: "",
    email: "",
    phone: "",
    vehicleType: "Tata Ace",
    vehicleNumber: "",
    loadCapacity: 1500,
    licenseNumber: ""
  });

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Populate driver profile
  useEffect(() => {
    if (user) {
      setDriverForm({
        name: user.name || "Kannan",
        email: user.email || `${(user.name || "kannan").toLowerCase().replace(/\s+/g, "")}@krishibundle.org`,
        phone: user.phone || "+91 98844 77882",
        vehicleType: user.vehicle_type || user.vehicleType || "Tata Ace",
        vehicleNumber: user.vehicle_number || user.vehicleNumber || "TN 11 AB 4472",
        loadCapacity: user.load_capacity || user.loadCapacity || 1500,
        licenseNumber: user.license_number || user.licenseNumber || "TN2021007711"
      });
    }
  }, [user]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);

    try {
      const targetId = user?.driverId || user?.id || "demo-driver-id";

      // Update Supabase user & driver profiles if Supabase connected
      if (supabase && user?.id) {
        await supabase
          .from("users")
          .update({
            name: driverForm.name,
            phone: driverForm.phone,
            email: driverForm.email
          })
          .eq("id", user.id);

        await supabase
          .from("drivers")
          .update({
            vehicle_type: driverForm.vehicleType,
            vehicle_number: driverForm.vehicleNumber,
            license_number: driverForm.licenseNumber,
            load_capacity: Number(driverForm.loadCapacity)
          })
          .eq("user_id", user.id);
      }

      // Also call API update
      await api.updateDriverProfile(targetId, {
        name: driverForm.name,
        phone: driverForm.phone,
        vehicle_number: driverForm.vehicleNumber,
        vehicle_type: driverForm.vehicleType,
        license_number: driverForm.licenseNumber
      });

      // Update local storage demo session if active
      if (typeof window !== "undefined") {
        const localSessionStr = localStorage.getItem("kb_demo_session");
        if (localSessionStr) {
          try {
            const parsed = JSON.parse(localSessionStr);
            if (parsed.user) {
              parsed.user.name = driverForm.name;
              parsed.user.email = driverForm.email;
              parsed.user.phone = driverForm.phone;
              parsed.user.vehicleType = driverForm.vehicleType;
              parsed.user.vehicleNumber = driverForm.vehicleNumber;
              parsed.user.licenseNumber = driverForm.licenseNumber;
              parsed.user.loadCapacity = driverForm.loadCapacity;
              localStorage.setItem("kb_demo_session", JSON.stringify(parsed));
            }
          } catch (err) {
            console.error("Session sync error", err);
          }
        }
      }

      setSaveMessage({ type: "success", text: "Driver Account Settings updated successfully!" });
    } catch (err) {
      console.error(err);
      setSaveMessage({ type: "error", text: "Failed to update driver settings. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem("kb_demo_session");
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f0df] flex items-center justify-center">
        <p className="text-[#6d685c] font-semibold animate-pulse font-mono text-xs">Authenticating Driver...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-[#f7f0df] flex flex-col md:flex-row pb-12">
      {/* Side Navigation Panel */}
      <aside className="w-full md:w-64 bg-[#fffdf8] border-b md:border-r border-[#ded7c7] p-5 flex flex-col justify-between">
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <img src="/logo-mark.png" alt="Harvo" className="w-8 h-8 object-contain" />
              <span className="text-lg font-black text-[#3f4b2d] tracking-wide">HARVO</span>
            </div>
            <p className="text-[10px] text-[#6d685c] font-bold uppercase mt-1">Driver Portal</p>
          </div>

          <nav className="space-y-2 text-sm font-bold text-[#6d685c]">
            <Link href="/driver/loads" className="flex items-center gap-2.5 hover:bg-stone-50 p-2.5 rounded-lg hover:text-[#3f4b2d] transition-all">
              <Compass size={17} /> Available Loads
            </Link>
            <Link href="/driver/trip" className="flex items-center gap-2.5 hover:bg-stone-50 p-2.5 rounded-lg hover:text-[#3f4b2d] transition-all">
              <MapPin size={17} /> Active Journey Map
            </Link>
            <Link href="/driver/settings" className="flex items-center gap-2.5 bg-[#3f4b2d]/5 text-[#3f4b2d] p-2.5 rounded-lg border border-[#3f4b2d]/10">
              <Settings size={17} /> Account Settings
            </Link>
          </nav>

          {/* Performance & Score panel */}
          <div id="performance-metrics" className="rounded-xl border border-[#ded7c7] p-4 bg-stone-50/50 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-[#6d685c] uppercase tracking-wider flex items-center gap-1">
                <Award size={14} className="text-harvest" />
                Reliability Score
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-[#3f4b2d]">{user.reliability_score || 94}</span>
              <span className="text-xs font-semibold text-[#6d685c]">/ 100</span>
            </div>
            <div className="flex items-center text-yellow-500 text-xs">
              <Star size={12} fill="currentColor" />
              <Star size={12} fill="currentColor" />
              <Star size={12} fill="currentColor" />
              <Star size={12} fill="currentColor" />
              <Star size={12} fill="currentColor" className="opacity-80" />
              <span className="ml-1 text-[10px] font-bold text-[#6d685c]">(4.8 Rating)</span>
            </div>
            <div className="pt-2 text-[10px] text-[#6d685c] border-t border-[#ded7c7]/50 grid grid-cols-2 gap-2">
              <div>
                <p className="font-bold">Completed Trips</p>
                <p className="font-black text-[#302d25]">{user.completed_trips || 24}</p>
              </div>
              <div>
                <p className="font-bold">Bid Success</p>
                <p className="font-black text-[#302d25]">82%</p>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="focus-ring mt-6 w-full flex items-center justify-center gap-2 rounded-lg border border-stone-300 bg-[#fffdf8] py-2 text-xs font-bold text-[#6d685c] hover:bg-stone-50 transition-colors"
        >
          <LogOut size={14} />
          Logout
        </button>
      </aside>

      {/* Main Workspace Area */}
      <section className="flex-1 p-6 md:p-8 space-y-6 max-w-4xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-black text-[#3f4b2d] uppercase tracking-wide">Driver Account Settings</h1>
            <p className="text-xs text-[#6d685c]">Manage your profile, vehicle specifications, load capacity & credentials.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#667449] bg-[#667449]/10 border border-[#667449]/20 px-3 py-1 rounded-full">
            <BadgeCheck size={14} /> Verified Transporter Profile
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          {/* SETTINGS FORM */}
          <form onSubmit={handleSaveSettings} className="rounded-xl border border-[#ded7c7] bg-[#fffdf8] p-6 shadow-panel space-y-5">
            <div className="border-b border-[#ded7c7] pb-3">
              <h2 className="text-base font-extrabold text-[#3f4b2d] flex items-center gap-2">
                <User size={18} className="text-[#667449]" /> Personal & Contact Details
              </h2>
              <p className="text-xs text-[#6d685c] mt-0.5">Your official driver name and contact information</p>
            </div>

            <div className="grid gap-4">
              {/* 1. User Name */}
              <div>
                <label className="text-xs font-bold text-[#302d25] mb-1 flex items-center gap-1.5">
                  <User size={14} className="text-[#969080]" /> Driver / User Name <span className="text-chilli">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={driverForm.name}
                  onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
                  placeholder="e.g. Kannan Logistics"
                  className="focus-ring w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm font-semibold text-stone-800 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 2. Mail ID */}
                <div>
                  <label className="text-xs font-bold text-[#302d25] mb-1 flex items-center gap-1.5">
                    <Mail size={14} className="text-[#969080]" /> Mail ID (Email) <span className="text-chilli">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={driverForm.email}
                    onChange={(e) => setDriverForm({ ...driverForm, email: e.target.value })}
                    placeholder="driver@krishibundle.org"
                    className="focus-ring w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-800 outline-none"
                  />
                </div>

                {/* 3. Phone Number */}
                <div>
                  <label className="text-xs font-bold text-[#302d25] mb-1 flex items-center gap-1.5">
                    <Phone size={14} className="text-[#969080]" /> Phone Number <span className="text-chilli">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={driverForm.phone}
                    onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value })}
                    placeholder="+91 98844 77882"
                    className="focus-ring w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-800 outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-[#ded7c7] pt-5 pb-3">
              <h2 className="text-base font-extrabold text-[#3f4b2d] flex items-center gap-2">
                <Truck size={18} className="text-river" /> Vehicle & Capacity Specifications
              </h2>
              <p className="text-xs text-[#6d685c] mt-0.5">Vehicle registration, model specs, and payload limit</p>
            </div>

            <div className="grid gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 4. Vehicle Name / Model */}
                <div>
                  <label className="text-xs font-bold text-[#302d25] mb-1 flex items-center gap-1.5">
                    <Truck size={14} className="text-[#969080]" /> Vehicle Name / Model <span className="text-chilli">*</span>
                  </label>
                  <select
                    value={driverForm.vehicleType}
                    onChange={(e) => setDriverForm({ ...driverForm, vehicleType: e.target.value })}
                    className="focus-ring w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800 bg-[#fffdf8] outline-none"
                  >
                    {["Tata Ace", "Mahindra Bolero Pickup", "Ashok Leyland Dost", "Eicher Pro Mini Truck", "Force Trump 150", "Other Pickup"].map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>

                {/* 5. Vehicle Registration Number */}
                <div>
                  <label className="text-xs font-bold text-[#302d25] mb-1 flex items-center gap-1.5">
                    <FileText size={14} className="text-[#969080]" /> Vehicle Registration Number <span className="text-chilli">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={driverForm.vehicleNumber}
                    onChange={(e) => setDriverForm({ ...driverForm, vehicleNumber: e.target.value.toUpperCase() })}
                    placeholder="TN 11 AB 4472"
                    className="focus-ring w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm font-extrabold text-[#3f4b2d] uppercase outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 6. Load Capacity */}
                <div>
                  <label className="text-xs font-bold text-[#302d25] mb-1 flex items-center gap-1.5">
                    <Scale size={14} className="text-[#969080]" /> Max Load Capacity / Storage (kg) <span className="text-chilli">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="100"
                      max="20000"
                      required
                      value={driverForm.loadCapacity}
                      onChange={(e) => setDriverForm({ ...driverForm, loadCapacity: Number(e.target.value) })}
                      placeholder="1500"
                      className="focus-ring w-full rounded-lg border border-stone-300 pl-3.5 pr-10 py-2 text-sm font-bold text-[#3f4b2d] outline-none"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-[#969080] font-bold">kg</span>
                  </div>
                </div>

                {/* 7. Driving License Number */}
                <div>
                  <label className="text-xs font-bold text-[#302d25] mb-1 flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-[#969080]" /> Driving License Number <span className="text-chilli">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={driverForm.licenseNumber}
                    onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: e.target.value.toUpperCase() })}
                    placeholder="TN2021007711"
                    className="focus-ring w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm font-bold text-stone-800 uppercase outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Notifications & Submit */}
            {saveMessage && (
              <div className={`p-3 rounded-lg text-xs font-bold flex items-center gap-2 ${
                saveMessage.type === "success" 
                  ? "bg-[#667449]/10 border border-[#667449]/30 text-[#667449]" 
                  : "bg-chilli/10 border border-chilli/30 text-chilli"
              }`}>
                <CheckCircle2 size={16} /> {saveMessage.text}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="focus-ring w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#3f4b2d] px-5 py-3 font-extrabold text-white hover:bg-[#3f4b2d]/90 transition-all text-sm shadow-md disabled:opacity-50"
            >
              <Save size={18} />
              {saving ? "Saving Account Settings..." : "Save Account Settings"}
            </button>
          </form>

          {/* ACCOUNT SUMMARY & VERIFICATION CARD */}
          <div className="space-y-5">
            <div className="rounded-xl border border-[#ded7c7] bg-[#fffdf8] p-5 shadow-panel space-y-4">
              <div className="text-center pb-4 border-b border-[#ded7c7]">
                <div className="h-16 w-16 mx-auto rounded-full bg-[#3f4b2d] text-white flex items-center justify-center font-black text-xl shadow-md">
                  {driverForm.name ? driverForm.name.slice(0, 2).toUpperCase() : "DR"}
                </div>
                <h3 className="mt-2 font-black text-[#3f4b2d] text-base">{driverForm.name || "Driver Name"}</h3>
                <p className="text-xs text-[#6d685c] font-mono">{driverForm.email || "driver@krishibundle.org"}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#667449] bg-[#667449]/10 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 size={12} /> Active & Verified
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <h4 className="font-extrabold text-[#969080] uppercase tracking-wider text-[10px]">Verified Credentials</h4>

                <div className="rounded-lg bg-stone-50 border border-[#ded7c7] p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#6d685c] font-semibold">Vehicle Model:</span>
                    <strong className="text-[#3f4b2d]">{driverForm.vehicleType}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6d685c] font-semibold">Registration No:</span>
                    <strong className="text-[#3f4b2d] font-mono uppercase">{driverForm.vehicleNumber}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6d685c] font-semibold">Storage / Max Capacity:</span>
                    <strong className="text-[#667449] font-extrabold">{driverForm.loadCapacity} kg</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6d685c] font-semibold">Driving License:</span>
                    <strong className="text-[#3f4b2d] font-mono uppercase">{driverForm.licenseNumber}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6d685c] font-semibold">Phone:</span>
                    <strong className="text-stone-800">{driverForm.phone}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

