"use client";

import {
  BadgeIndianRupee,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Info,
  MapPin,
  Navigation,
  Package,
  Scale,
  Send,
  Truck,
  X
} from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/services/api";
import type { Bid, Driver, FarmerOrder } from "@/types";
import { StatusPill } from "@/components/StatusPill";

export function DriverDashboard({ user }: { user?: { id?: string; name?: string; phone?: string } } = {}) {
  const [bids, setBids] = useState<Bid[]>([]);
  const [orders, setOrders] = useState<FarmerOrder[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingDriver, setSavingDriver] = useState(false);
  const [driverSavedMsg, setDriverSavedMsg] = useState("");

  // Modal State for Selected Load Details
  const [selectedLoadModal, setSelectedLoadModal] = useState<boolean>(false);
  const [bidAmount, setBidAmount] = useState<number>(4350);
  const [bidSubmittedSuccess, setBidSubmittedSuccess] = useState<string>("");

  const [driverForm, setDriverForm] = useState({
    name: user?.name || "",
    email: `${(user?.name || "kannan").toLowerCase().replace(/\s+/g, "")}@krishibundle.org`,
    phone: user?.phone || "",
    vehicleNumber: "",
    licenseNumber: "",
    vehicleType: "Tata Ace",
    loadCapacity: 1500
  });

  async function loadData() {
    try {
      const [fetchedBids, fetchedOrders, fetchedDrivers] = await Promise.all([
        api.getBids(),
        api.getOrders(),
        api.getDrivers()
      ]);
      setBids(fetchedBids);
      setOrders(fetchedOrders);
      setDrivers(fetchedDrivers);

      if (user?.name && fetchedDrivers.length > 0) {
        const found = fetchedDrivers.find(d => d.name === user.name || d.phone === user.phone);
        if (found) {
          setDriverForm({
            name: found.name,
            email: found.email || `${(found.name || "kannan").toLowerCase().replace(/\s+/g, "")}@krishibundle.org`,
            phone: found.phone,
            vehicleNumber: found.vehicleNumber || "",
            licenseNumber: found.licenseNumber || "",
            vehicleType: found.vehicleType || "Tata Ace",
            loadCapacity: found.loadCapacity || 1500
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSaveDriverProfile() {
    const targetUserId = user?.id || "demo-driver-id";
    setSavingDriver(true);
    setDriverSavedMsg("");
    try {
      const updated = await api.updateDriverProfile(targetUserId, driverForm);
      if (updated) {
        setDriverSavedMsg("Driver profile saved successfully!");
        loadData();
      }
    } catch (err) {
      console.error(err);
      setDriverSavedMsg("Failed to save driver profile.");
    } finally {
      setSavingDriver(false);
    }
  }

  async function handleStatusChange(bookingId: string, status: "In Transit" | "Completed") {
    try {
      const updated = await api.updateBookingStatus(bookingId, status);
      if (updated) {
        setOrders(orders.map(o => o.id === bookingId ? { ...o, status } : o));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function submitBidFromModal(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const payload = {
      driver_name: driverForm.name || user?.name || "Kannan",
      vehicle: driverForm.vehicleType || "Tata Ace",
      amount: Number(bidAmount) || 4350,
      reliability_score: 96
    };

    try {
      const newBid = await api.submitBid(payload);
      if (newBid) {
        setBids([newBid, ...bids]);
        setBidSubmittedSuccess("Bid submitted successfully!");
        setTimeout(() => {
          setBidSubmittedSuccess("");
          setSelectedLoadModal(false);
        }, 1200);
      }
    } catch (err) {
      console.error(err);
    }
  }

  const totalWeight = orders.reduce((sum, order) => sum + order.weightKg, 0);

  // Group crops by crop name
  const cropSummaryMap: Record<string, number> = {};
  orders.forEach((o) => {
    cropSummaryMap[o.crop] = (cropSummaryMap[o.crop] || 0) + o.weightKg;
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
      {/* DRIVER REGISTRATION / PROFILE */}
      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-panel h-fit">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-soil">Driver Registration</h2>
            <p className="text-xs text-stone-500 mt-0.5">Keep vehicle specs updated for auto-match</p>
          </div>
          <div className="p-2.5 rounded-full bg-field/10 text-field">
            <Truck size={22} />
          </div>
        </div>
        <div className="mt-4 grid gap-3">
          <div>
            <label className="text-xs font-semibold text-stone-600 mb-1 block">Full Name</label>
            <input
              className="focus-ring w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              placeholder="e.g. Kannan"
              value={driverForm.name}
              onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-600 mb-1 block">Phone Number</label>
            <input
              className="focus-ring w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              placeholder="+91 98000 00000"
              value={driverForm.phone}
              onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-stone-600 mb-1 block">Vehicle Number</label>
              <input
                className="focus-ring w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                placeholder="TN 11 AB 4472"
                value={driverForm.vehicleNumber}
                onChange={(e) => setDriverForm({ ...driverForm, vehicleNumber: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-stone-600 mb-1 block">License Number</label>
              <input
                className="focus-ring w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                placeholder="TN2021007711"
                value={driverForm.licenseNumber}
                onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-600 mb-1 block">Vehicle Model</label>
            <select
              className="focus-ring w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
              value={driverForm.vehicleType}
              onChange={(e) => setDriverForm({ ...driverForm, vehicleType: e.target.value })}
            >
              {["Tata Ace", "Mahindra Bolero Pickup", "Ashok Leyland Dost", "Mini Truck", "Other"].map((vehicle) => (
                <option key={vehicle} value={vehicle}>{vehicle}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleSaveDriverProfile}
            disabled={savingDriver}
            className="focus-ring mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-field px-4 py-2.5 font-semibold text-white hover:bg-field/90 transition-colors disabled:opacity-50 text-sm shadow-sm"
            type="button"
          >
            <ClipboardCheck size={18} />
            {savingDriver ? "Saving Profile..." : "Save Vehicle Profile"}
          </button>
          {driverSavedMsg && (
            <p className="text-xs font-bold text-field text-center mt-1 bg-field/10 py-1.5 rounded">{driverSavedMsg}</p>
          )}
        </div>
      </section>

      {/* AVAILABLE LOADS & BIDDING SECTION */}
      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-panel space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-soil">Available Loads for Bidding</h2>
            <p className="text-xs text-stone-500 mt-0.5">Click any load bundle to view full crop breakdown & route map</p>
          </div>
          <span className="text-xs font-bold bg-river/10 text-river px-2.5 py-1 rounded-full flex items-center gap-1">
            <Package size={14} /> 1 Consolidated Load
          </span>
        </div>

        {/* LOAD BUNDLE CARD */}
        <div
          onClick={() => setSelectedLoadModal(true)}
          className="group relative cursor-pointer rounded-xl border border-stone-200 bg-stone-50/70 p-4 transition-all hover:border-river hover:bg-white hover:shadow-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-soil text-white font-extrabold text-xs px-2 py-1">BUNDLE #KB-SOUTH</span>
              <span className="text-xs font-semibold text-river bg-river/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Navigation size={12} /> 54.2 km Total Distance
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-stone-500 block">Expected Payout</span>
              <span className="text-base font-extrabold text-soil">₹ 4,350</span>
            </div>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">Pickup Hubs</span>
              <p className="text-sm font-bold text-soil flex items-center gap-1">
                <MapPin size={14} className="text-field" /> Melma ➔ Athur ➔ Sevoor
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">Destination</span>
              <p className="text-sm font-bold text-soil flex items-center gap-1">
                <MapPin size={14} className="text-chilli" /> Koyambedu Mandi
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">Cargo Payload</span>
              <p className="text-sm font-bold text-soil flex items-center gap-1">
                <Scale size={14} className="text-harvest" /> {totalWeight} kg ({Object.keys(cropSummaryMap).join(", ")})
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between pt-2 border-t border-stone-200/60 text-xs text-river font-semibold">
            <span className="flex items-center gap-1">
              <Info size={14} /> Click load card to view individual farmer crops & pickup sequence path
            </span>
            <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              View Detailed Route & Bid <ChevronRight size={14} />
            </span>
          </div>
        </div>

        {/* RECENT BIDS HISTORY TABLE */}
        <div className="pt-2">
          <h3 className="text-sm font-bold text-soil mb-3 flex items-center gap-2">
            <BadgeIndianRupee size={16} className="text-harvest" /> Live Bids Overview
          </h3>
          <div className="overflow-x-auto">
            {loading ? (
              <p className="text-sm text-stone-500">Loading bids...</p>
            ) : (
              <table className="w-full min-w-[580px] text-left text-sm">
                <thead className="text-stone-500 border-b border-stone-200 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-2">Driver</th>
                    <th>Vehicle</th>
                    <th>Bid Amount</th>
                    <th>Reliability</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bids.map((bid) => (
                    <tr className="border-t border-stone-100 hover:bg-stone-50/50" key={bid.id}>
                      <td className="py-2.5 font-semibold text-stone-800">{bid.driverName}</td>
                      <td className="text-stone-600">{bid.vehicle}</td>
                      <td className="font-extrabold text-soil">₹ {bid.amount.toLocaleString("en-IN")}</td>
                      <td>
                        <span className="inline-block text-xs font-bold text-field bg-field/10 px-2 py-0.5 rounded">
                          {bid.reliabilityScore}%
                        </span>
                      </td>
                      <td>
                        <StatusPill status={bid.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      {/* ACTIVE TRIPS SECTION */}
      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-panel xl:col-span-2">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-soil">Active Journey & Assigned Trips</h2>
            <p className="text-xs text-stone-500 mt-0.5">Update status as you pick up from farmers and deliver to mandi</p>
          </div>
          <span className="text-xs font-semibold bg-stone-100 text-stone-600 px-2.5 py-1 rounded">
            {orders.length} Active Orders
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {orders.map((order) => (
            <div className="rounded-xl border border-stone-200 p-4 bg-white flex flex-col justify-between shadow-sm hover:border-river/50 transition-all" key={order.id}>
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                  <span className="font-extrabold text-soil">{order.id}</span>
                  <StatusPill status={order.status} />
                </div>
                <div className="mt-3 space-y-1 text-xs text-stone-600">
                  <p><span className="font-semibold text-stone-500">Farmer:</span> {order.farmerName}</p>
                  <p><span className="font-semibold text-stone-500">Phone:</span> {order.phone}</p>
                  <p><span className="font-semibold text-stone-500">Village Hub:</span> {order.village}</p>
                  <p><span className="font-semibold text-stone-500">Crop Cargo:</span> {order.crop} ({order.weightKg} kg)</p>
                  <p><span className="font-semibold text-stone-500">Destination:</span> {order.destination}</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100 flex gap-2">
                <button
                  onClick={() => handleStatusChange(order.id, "In Transit")}
                  className={`flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 transition-colors ${
                    order.status === "In Transit" ? "bg-river/10 border-river text-river font-bold" : ""
                  }`}
                >
                  Picked Up
                </button>
                <button
                  onClick={() => handleStatusChange(order.id, "Completed")}
                  className={`flex-1 rounded-lg bg-field px-3 py-1.5 text-xs font-semibold text-white hover:bg-field/90 transition-colors ${
                    order.status === "Completed" ? "opacity-50" : ""
                  }`}
                >
                  Delivered
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DETAILED LOAD & BID MODAL */}
      {selectedLoadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-stone-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-soil">Load Manifest & Route Details</h3>
                  <span className="rounded-md bg-field/15 text-field font-extrabold text-xs px-2.5 py-0.5">
                    BUNDLE #KB-SOUTH
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">Review crop quantities, pickup path, travel distance, and place your bid</p>
              </div>
              <button
                onClick={() => setSelectedLoadModal(false)}
                className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* FEATURE 1: INDIVIDUAL CROP DETAILS */}
              <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                <h4 className="text-sm font-bold text-soil flex items-center gap-2 mb-3">
                  <Package size={16} className="text-field" /> 1. Individual Crop Breakdown ({totalWeight} kg Total)
                </h4>
                <div className="grid gap-3 sm:grid-cols-3">
                  {orders.map((o) => (
                    <div key={o.id} className="rounded-lg border border-stone-200 bg-white p-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-soil text-sm">{o.crop}</span>
                        <span className="text-xs font-bold bg-field/10 text-field px-2 py-0.5 rounded">
                          {o.weightKg} kg
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 mt-1">
                        <span className="text-stone-400">Farmer:</span> {o.farmerName}
                      </p>
                      <p className="text-xs text-stone-600">
                        <span className="text-stone-400">Location:</span> {o.village}
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5">{o.phone}</p>
                    </div>
                  ))}
                </div>
                {/* Crop Summary Pills */}
                <div className="mt-3 pt-3 border-t border-stone-200 flex flex-wrap gap-2 items-center text-xs">
                  <span className="font-semibold text-stone-500">Crop Totals:</span>
                  {Object.entries(cropSummaryMap).map(([cropName, w]) => (
                    <span key={cropName} className="bg-soil text-white px-2.5 py-1 rounded-md font-bold">
                      {cropName}: {w} kg
                    </span>
                  ))}
                </div>
              </div>

              {/* FEATURE 2: EXACT CLEAR PATH / WAYPOINTS ROUTE */}
              <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-4">
                <h4 className="text-sm font-bold text-soil flex items-center gap-2 mb-3">
                  <Navigation size={16} className="text-river" /> 2. Pickup Sequence & Route Waypoints
                </h4>
                
                {/* Timeline Route Path */}
                <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-stone-300">
                  {/* Waypoint 1 */}
                  <div className="relative flex items-start gap-3">
                    <div className="absolute -left-6 top-1 h-5 w-5 rounded-full bg-field text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                      1
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-soil">Pickup Stop 1: Melma Village</p>
                      <p className="text-xs text-stone-600">Farmer: Arumugam (+91 90030 11224) • Cargo: 400 kg Tomato</p>
                      <span className="text-[10px] text-stone-400">Est. Pickup: Today, 5:30 PM</span>
                    </div>
                  </div>

                  {/* Waypoint 2 */}
                  <div className="relative flex items-start gap-3">
                    <div className="absolute -left-6 top-1 h-5 w-5 rounded-full bg-field text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                      2
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-soil">Pickup Stop 2: Athur Village</p>
                      <p className="text-xs text-stone-600">Farmer: Meena (+91 94441 22009) • Cargo: 320 kg Tomato</p>
                      <span className="text-[10px] text-stone-400">Est. Pickup: Today, 5:45 PM (+4.2 km from Stop 1)</span>
                    </div>
                  </div>

                  {/* Waypoint 3 */}
                  <div className="relative flex items-start gap-3">
                    <div className="absolute -left-6 top-1 h-5 w-5 rounded-full bg-field text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                      3
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-soil">Pickup Stop 3: Sevoor Village</p>
                      <p className="text-xs text-stone-600">Farmer: Rafiq (+91 81221 47770) • Cargo: 250 kg Brinjal</p>
                      <span className="text-[10px] text-stone-400">Est. Pickup: Today, 6:10 PM (+6.8 km from Stop 2)</span>
                    </div>
                  </div>

                  {/* Final Destination */}
                  <div className="relative flex items-start gap-3">
                    <div className="absolute -left-6 top-1 h-5 w-5 rounded-full bg-chilli text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                      🏁
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-chilli">Final Destination: Koyambedu Wholesale Market</p>
                      <p className="text-xs text-stone-600">Chennai Mandi Drop-off Terminal • Total Cargo Unload: {totalWeight} kg</p>
                      <span className="text-[10px] text-stone-400">Est. Arrival: Today, 8:00 PM</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* FEATURE 3: TRAVEL METRICS & EXPECTED PAYOUT */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-stone-100 p-3 text-center border border-stone-200">
                  <span className="text-xs text-stone-500 block">Total Travel Distance</span>
                  <span className="text-base font-extrabold text-soil flex items-center justify-center gap-1 mt-0.5">
                    <Navigation size={16} className="text-river" /> 54.2 km
                  </span>
                </div>
                <div className="rounded-lg bg-stone-100 p-3 text-center border border-stone-200">
                  <span className="text-xs text-stone-500 block">Est. Drive Time</span>
                  <span className="text-base font-extrabold text-soil flex items-center justify-center gap-1 mt-0.5">
                    <Clock size={16} className="text-harvest" /> 1 hr 40 mins
                  </span>
                </div>
                <div className="rounded-lg bg-harvest/15 p-3 text-center border border-harvest/30">
                  <span className="text-xs font-bold text-soil block">Expected Payout</span>
                  <span className="text-lg font-extrabold text-soil flex items-center justify-center gap-1 mt-0.5">
                    ₹ 4,350
                  </span>
                </div>
              </div>

              {/* BID SUBMISSION FORM */}
              <form onSubmit={submitBidFromModal} className="rounded-xl border border-stone-300 bg-white p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-soil flex items-center gap-2">
                    <BadgeIndianRupee size={16} className="text-harvest" /> Place Your Delivery Bid
                  </h4>
                  <span className="text-xs text-stone-500">Current Leading Bid: <strong className="text-soil">₹ 4,350</strong></span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <span className="absolute left-3 top-2.5 text-stone-400 font-bold">₹</span>
                    <input
                      type="number"
                      min="1000"
                      max="20000"
                      value={bidAmount}
                      onChange={(e) => setBidAmount(Number(e.target.value))}
                      className="focus-ring w-full rounded-lg border border-stone-300 pl-8 pr-3 py-2 font-bold text-soil outline-none"
                      placeholder="Enter bid amount"
                      required
                    />
                  </div>
                  
                  {/* Preset quick buttons */}
                  <div className="flex gap-2">
                    {[4200, 4350, 4500].map((preset) => (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => setBidAmount(preset)}
                        className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                          bidAmount === preset
                            ? "bg-soil text-white border-soil"
                            : "bg-stone-50 border-stone-300 text-stone-700 hover:bg-stone-100"
                        }`}
                      >
                        ₹ {preset}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="focus-ring inline-flex items-center gap-2 rounded-lg bg-soil px-5 py-2.5 font-bold text-white hover:bg-soil/90 transition-colors shadow-sm"
                  >
                    <Send size={16} /> Submit Bid
                  </button>
                </div>

                {bidSubmittedSuccess && (
                  <div className="flex items-center gap-2 text-xs font-bold text-field bg-field/10 p-2.5 rounded-lg border border-field/20">
                    <CheckCircle2 size={16} /> {bidSubmittedSuccess}
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
