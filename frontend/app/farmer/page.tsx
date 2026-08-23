"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/language-context";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/services/supabase";
import { api } from "@/services/api";
import { savingsTrend } from "@/services/demoData";
import { VoiceCallSimulator } from "@/components/VoiceCallSimulator";
import { SavingsPanel } from "@/components/SavingsPanel";
import { StatusPill } from "@/components/StatusPill";
import { Truck, Smartphone, LogOut, CheckCircle, Volume2, ShieldAlert, FileText, HelpCircle } from "lucide-react";

export default function FarmerPage() {
  const { user, loading: authLoading } = useAuth("farmer");
  const router = useRouter();
  const { t, language } = useLanguage();

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  
  // Form input states
  const [crop, setCrop] = useState("");
  const [weight, setWeight] = useState("");
  const [village, setVillage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadOrders() {
    try {
      const data = await api.getOrders();
      setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) {
      loadOrders();
      setVillage(user.village || "");
    }
  }, [user]);

  async function handleLogout() {
    localStorage.removeItem("kb_demo_session");
    await supabase.auth.signOut();
    router.push("/login");
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!crop || !weight || !village) return;
    
    setIsSubmitting(true);
    const payload = {
      farmer_name: user?.name || "Arumugam (Demo)",
      phone: user?.phone || "+91 90030 11224",
      village,
      crop,
      weight_kg: Number(weight),
      destination: "Koyambedu Mandi"
    };

    try {
      const newOrder = await api.createBooking(payload);
      if (newOrder) {
        setOrders(prev => [newOrder, ...prev]);
        setCrop("");
        setWeight("");
        // Notify SMS simulator
        handleNewNotification({
          id: newOrder.id,
          crop: newOrder.crop,
          weightKg: newOrder.weightKg,
          village: newOrder.village,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleNewNotification(notif: any) {
    setNotifications((prev) => [notif, ...prev]);
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f7f0df] flex items-center justify-center">
        <p className="text-stone-500 font-semibold animate-pulse font-mono text-xs">Verifying Session...</p>
      </div>
    );
  }

  if (!user) return null;

  // Filter orders to only show those matching current user's phone number
  const filteredOrders = orders.filter(o => {
    if (!user || !user.phone) return false;
    const cleanO = o.phone.replace(/\D/g, "");
    const cleanU = user.phone.replace(/\D/g, "");
    if (!cleanO || !cleanU) return false;
    return cleanO.slice(-10) === cleanU.slice(-10);
  });

  // Active or most recent order to show in "Current Shipment" tracking card
  const activeOrder = filteredOrders.find(o => o.status === "In Transit" || o.status === "Driver Assigned") || filteredOrders[0];

  return (
    <main className="farmer-dashboard pb-24">
      {/* TOP BAR */}
      <header className="dashboard-topbar px-6 py-4 flex justify-between items-center bg-[#fffdf8] border-b border-[#ded7c7]">
        <div className="brand-mini flex items-center gap-2">
          <img
            src="/logo-mark.png"
            alt="Harvo"
            className="w-8 h-8 object-contain"
          />
          <span className="font-extrabold text-[#3f4b2d] tracking-wider text-base">HARVO</span>
          <span className="text-[10px] uppercase font-bold text-[#667449] bg-[#667449]/10 px-2 py-0.5 rounded-full">Farmer Portal</span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs font-semibold text-[#6d685c]">Welcome, {user.name}</span>
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#ded7c7] bg-[#f7f0df] hover:bg-[#667449] hover:text-white transition-all text-xs font-bold text-[#3f4b2d]"
            onClick={handleLogout}
          >
            <LogOut size={13} />
            Logout
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        
        {/* LEFT COLUMN */}
        <div className="space-y-8">
          
          {/* HERO BANNER SECTION */}
          <section className="farmer-hero bg-gradient-to-br from-[#667449]/10 to-[#d99c1e]/15 p-6 rounded-3xl border border-[#ded7c7] flex justify-between items-center relative overflow-hidden">
            <div className="hero-copy max-w-md relative z-10">
              <p className="hero-greeting text-xs font-bold uppercase tracking-wider text-[#667449] mb-1">
                {t("goodMorning")} 👋
              </p>
              <h1 className="text-3xl font-black text-[#3f4b2d] leading-none mb-3">
                {t("readyToMoveHarvest")}
              </h1>
              <p className="hero-description text-sm text-[#6d685c] leading-relaxed mb-4">
                {t("transportDescription")}
              </p>
              <a
                href="#manual-booking"
                className="hero-button inline-flex items-center gap-2 bg-[#3f4b2d] text-white px-5 py-2.5 rounded-full text-xs font-bold shadow-md hover:bg-[#667449] transition-all"
              >
                <span>{t("createTransportRequest")}</span>
                <span className="hero-button-arrow">→</span>
              </a>
            </div>
            
            <div className="hero-art hidden md:flex items-center justify-center relative w-48 h-48">
              <div className="sun-glow absolute w-36 h-36 rounded-full bg-[#d99c1e]/20 filter blur-xl animate-pulse" />
              <div className="hero-vehicle text-6xl animate-bounce">🚚</div>
              <div className="hero-grain text-4xl absolute bottom-4 right-4">🌾</div>
            </div>
          </section>

          {/* VOICE BOOKING COMPANION CARD (KEY DEMO ELEMENT) */}
          <section className="bg-white border border-[#ded7c7] p-6 rounded-3xl shadow-panel">
            <VoiceCallSimulator onBookingCreated={loadOrders} onNewNotification={handleNewNotification} />
          </section>

          {/* MANUAL BOOKING FORM */}
          <section id="manual-booking" className="bg-[#fffdf8] border border-[#ded7c7] p-6 rounded-3xl shadow-panel">
            <div className="flex items-center justify-between gap-4 mb-4 border-b border-[#ded7c7] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#3f4b2d]">Create Manual Request</h2>
                <p className="text-xs text-[#6d685c]">Fill in the details directly if you don't wish to use voice helper.</p>
              </div>
              <span className="p-2 bg-[#667449]/10 text-[#667449] rounded-xl">✍️</span>
            </div>
            
            <form onSubmit={handleManualSubmit} className="grid gap-4 sm:grid-cols-4 items-end">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-[#6d685c]">Crop Type</label>
                <input
                  className="w-full bg-white border border-[#ded7c7] rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-[#667449] outline-none"
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  placeholder="e.g. Tomato, Paddy"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-[#6d685c]">Weight (kg)</label>
                <input
                  className="w-full bg-white border border-[#ded7c7] rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-[#667449] outline-none"
                  type="number"
                  min="1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="Weight in kg"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-[#6d685c]">Village / Location</label>
                <input
                  className="w-full bg-white border border-[#ded7c7] rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-[#667449] outline-none"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="Pickup village"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#3f4b2d] hover:bg-[#667449] text-white py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? "Submitting..." : "Book Load →"}
              </button>
            </form>
          </section>

          {/* RECENT REQUESTS TABLE */}
          <section className="bg-white border border-[#ded7c7] p-6 rounded-3xl shadow-panel">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-bold text-[#3f4b2d]">{t("recentRequests")}</h2>
              <span className="text-[10px] bg-[#667449]/10 text-[#667449] font-bold px-2 py-0.5 rounded">Real-Time Sync</span>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <p className="text-xs text-[#6d685c] py-4">Loading requests...</p>
              ) : filteredOrders.length === 0 ? (
                <p className="text-xs text-[#6d685c] py-4 italic text-center">No orders booked yet. Use Voice helper or form above to book crop transport.</p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#ded7c7] text-[#6d685c] font-bold">
                      <th className="py-2">Booking ID</th>
                      <th>Crop</th>
                      <th>Village</th>
                      <th>Weight</th>
                      <th>Status</th>
                      <th>Pickup Target</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr className="border-b border-[#f7f0df] hover:bg-[#f7f0df]/20 transition-all" key={order.id}>
                        <td className="py-3 font-bold text-[#3f4b2d]">{order.id}</td>
                        <td className="font-semibold">{order.crop}</td>
                        <td>{order.village}</td>
                        <td>{order.weightKg} kg</td>
                        <td>
                          <StatusPill status={order.status} />
                        </td>
                        <td className="text-[#6d685c]">{order.pickupTime}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-8">
          
          {/* ACTIVE SHIPMENT TRACKING CARD */}
          <section className="active-shipment bg-[#fffdf8] border border-[#ded7c7] p-6 rounded-3xl shadow-panel">
            <div className="shipment-heading flex justify-between items-start border-b border-[#ded7c7] pb-3 mb-4">
              <div>
                <p className="text-[10px] font-bold text-[#6d685c] uppercase tracking-wider">CURRENT ACTIVE SHIPMENT</p>
                {activeOrder ? (
                  <h2 className="text-sm font-bold text-[#3f4b2d] mt-1">
                    {activeOrder.crop} ➔ {activeOrder.destination || "Koyambedu Mandi"}
                  </h2>
                ) : (
                  <h2 className="text-sm font-bold text-[#3f4b2d] mt-1">No Active Bookings</h2>
                )}
              </div>
              {activeOrder && (
                <span className="shipment-status px-2 py-0.5 bg-[#d99c1e]/15 text-[#d99c1e] text-[10px] font-black uppercase rounded-full border border-[#d99c1e]/20">
                  {activeOrder.status}
                </span>
              )}
            </div>

            {activeOrder ? (
              <>
                {/* Route points progress indicator */}
                <div className="shipment-route space-y-4 my-6">
                  <div className="route-point active flex items-start gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#667449] border border-white mt-1 shadow-sm" />
                    <div>
                      <strong className="text-xs text-[#3f4b2d] block">{activeOrder.village} (Cooperative Hub)</strong>
                      <small className="text-[10px] text-[#6d685c]">Crops collected & verified</small>
                    </div>
                  </div>
                  
                  <div className="route-line ml-1.5 pl-3 border-l-2 border-[#ded7c7] py-2 space-y-1">
                    <p className="text-[10px] text-[#667449] font-bold">Route Efficiency: High-yield joint pooling</p>
                  </div>

                  <div className={`route-point flex items-start gap-3 ${activeOrder.status === "In Transit" ? "active" : "opacity-60"}`}>
                    <span className={`w-2.5 h-2.5 rounded-full mt-1 border border-white shadow-sm ${activeOrder.status === "In Transit" ? "bg-[#667449]" : "bg-stone-300"}`} />
                    <div>
                      <strong className="text-xs text-[#3f4b2d] block">{activeOrder.destination || "Koyambedu Mandi"}</strong>
                      <small className="text-[10px] text-[#6d685c]">
                        {activeOrder.status === "In Transit" ? "Truck is on the way" : "Pending driver pooling dispatch"}
                      </small>
                    </div>
                  </div>
                </div>

                {/* Assigned driver details */}
                <div className="rounded-2xl border border-[#ded7c7] bg-white p-4 space-y-2 text-xs">
                  <p className="flex items-center justify-between text-stone-500">
                    <span className="inline-flex items-center gap-1.5"><Truck size={14} /> Assigned Driver</span>
                    <strong className="text-[#3f4b2d]">{activeOrder.driverName || "Kannan (Auto)"}</strong>
                  </p>
                  <p className="flex items-center justify-between text-stone-500">
                    <span>Contact Number</span>
                    <strong className="text-[#3f4b2d]">{activeOrder.driverPhone || "+91 98844 77882"}</strong>
                  </p>
                  <p className="flex items-center justify-between text-stone-500">
                    <span>Vehicle Reg.</span>
                    <strong className="text-[#3f4b2d]">{activeOrder.vehicleNumber || "TN 11 AB 4472"}</strong>
                  </p>
                  <p className="flex items-center justify-between text-stone-500 pt-1.5 border-t border-[#f7f0df]">
                    <span>Expected Cost</span>
                    <strong className="text-[#667449] text-sm">₹{activeOrder.sharedCost.toLocaleString("en-IN")}</strong>
                  </p>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#6d685c] italic text-center py-6">Your active shipping itinerary will be loaded here once a crop booking is created.</p>
            )}
          </section>

          {/* SIMULATED SMS DELIVERY MODULE */}
          <section className="bg-white border border-[#ded7c7] p-6 rounded-3xl shadow-panel">
            <div className="flex items-center gap-2 mb-2">
              <Smartphone className="text-[#d99c1e]" size={18} />
              <h2 className="text-base font-bold text-[#3f4b2d]">Simulated SMS Logs</h2>
            </div>
            <p className="text-[11px] text-[#6d685c] mb-4">
              Real-time SMS notifications dispatched immediately after hotline helpline booking.
            </p>
            
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <p className="text-xs text-stone-400 italic text-center py-6 bg-stone-50 rounded-xl border border-dashed border-[#ded7c7]">
                  No SMS received yet. Run a Tamil/Hindi/English voice booking to simulate SMS.
                </p>
              ) : (
                notifications.map((notif, index) => (
                  <div key={index} className="rounded-xl border border-[#ded7c7] bg-[#fffdf8] p-3 relative shadow-sm border-l-4 border-l-[#d99c1e]">
                    <div className="flex items-center justify-between text-[9px] font-bold text-stone-400">
                      <span>FROM: 1800-KRISHI</span>
                      <span>{notif.timestamp}</span>
                    </div>
                    <div className="mt-1.5 text-xs text-stone-700 space-y-1 font-mono">
                      <p className="font-bold text-[#667449]">Booking Confirmed 🟢</p>
                      <p><span className="text-stone-400 font-bold">ID:</span> {notif.id}</p>
                      <p><span className="text-stone-400 font-bold">Crop:</span> {notif.crop}</p>
                      <p><span className="text-stone-400 font-bold">Weight:</span> {notif.weightKg} kg</p>
                      <p><span className="text-stone-400 font-bold">Village:</span> {notif.village}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* TELEMETRY SAVINGS & EFFICIENCY ANALYTICS */}
          <SavingsPanel orders={filteredOrders} trend={savingsTrend} />

        </div>
      </div>
    </main>
  );
}
