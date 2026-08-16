"use client";

import { BadgeIndianRupee, ClipboardCheck, Send, Truck } from "lucide-react";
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

  const [driverForm, setDriverForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    vehicleNumber: "",
    licenseNumber: "",
    vehicleType: "Tata Ace"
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
            phone: found.phone,
            vehicleNumber: found.vehicleNumber || "",
            licenseNumber: found.licenseNumber || "",
            vehicleType: found.vehicleType || "Tata Ace"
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

  async function submitBid(formData: FormData) {
    const amount = Number(formData.get("bid") || 4500);
    const payload = {
      driver_name: driverForm.name || user?.name || "Your Vehicle",
      vehicle: driverForm.vehicleType || "Mini Truck",
      amount,
      reliability_score: 90
    };

    try {
      const newBid = await api.submitBid(payload);
      if (newBid) {
        setBids([newBid, ...bids]);
      }
    } catch (err) {
      console.error(err);
    }
  }

  const totalWeight = orders.reduce((sum, order) => sum + order.weightKg, 0);

  return (
    <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-panel">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-soil">Driver Registration</h2>
          <Truck className="text-field" size={24} />
        </div>
        <div className="mt-4 grid gap-3">
          <input
            className="focus-ring rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="Name"
            value={driverForm.name}
            onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
          />
          <input
            className="focus-ring rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="Phone Number"
            value={driverForm.phone}
            onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value })}
          />
          <input
            className="focus-ring rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="Vehicle Number"
            value={driverForm.vehicleNumber}
            onChange={(e) => setDriverForm({ ...driverForm, vehicleNumber: e.target.value })}
          />
          <input
            className="focus-ring rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="Driving License Number"
            value={driverForm.licenseNumber}
            onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: e.target.value })}
          />
          <select
            className="focus-ring rounded-lg border border-stone-300 px-3 py-2 text-sm"
            value={driverForm.vehicleType}
            onChange={(e) => setDriverForm({ ...driverForm, vehicleType: e.target.value })}
          >
            {["Tata Ace", "Mahindra Bolero Pickup", "Ashok Leyland Dost", "Mini Truck", "Other"].map((vehicle) => (
              <option key={vehicle} value={vehicle}>{vehicle}</option>
            ))}
          </select>
          <button
            onClick={handleSaveDriverProfile}
            disabled={savingDriver}
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-lg bg-field px-4 py-2 font-semibold text-white hover:bg-field/90 transition-colors disabled:opacity-50"
            type="button"
          >
            <ClipboardCheck size={18} />
            {savingDriver ? "Saving..." : "Save Vehicle"}
          </button>
          {driverSavedMsg && (
            <p className="text-xs font-bold text-field text-center mt-1">{driverSavedMsg}</p>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-panel">
        <h2 className="text-lg font-bold text-soil">Available Load</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-5">
          <div className="rounded-lg bg-stone-50 p-3">
            <p className="text-xs text-stone-500">Pickup Villages</p>
            <p className="font-bold">Melma, Athur, Sevoor</p>
          </div>
          <div className="rounded-lg bg-stone-50 p-3">
            <p className="text-xs text-stone-500">Destination</p>
            <p className="font-bold">Koyambedu</p>
          </div>
          <div className="rounded-lg bg-stone-50 p-3">
            <p className="text-xs text-stone-500">Total Weight</p>
            <p className="font-bold">{totalWeight} kg</p>
          </div>
          <div className="rounded-lg bg-stone-50 p-3">
            <p className="text-xs text-stone-500">Expected Earnings</p>
            <p className="font-bold">Rs 4,350</p>
          </div>
          <div className="rounded-lg bg-stone-50 p-3">
            <p className="text-xs text-stone-500">Crops</p>
            <p className="font-bold">Tomato, Brinjal</p>
          </div>
        </div>

        <form action={submitBid} className="mt-4 flex flex-wrap gap-3">
          <label className="flex min-w-64 flex-1 items-center gap-2 rounded-lg border border-stone-300 px-3 py-2">
            <BadgeIndianRupee size={18} />
            <input className="w-full outline-none" min="1" name="bid" placeholder="Driver Bid" type="number" required />
          </label>
          <button className="focus-ring inline-flex items-center gap-2 rounded-lg bg-soil px-4 py-2 font-semibold text-white" type="submit">
            <Send size={18} />
            Submit Bid
          </button>
        </form>

        <div className="mt-4 overflow-x-auto">
          {loading ? (
            <p className="text-sm text-stone-500">Loading bids...</p>
          ) : (
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="text-stone-500">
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
                  <tr className="border-t border-stone-200" key={bid.id}>
                    <td className="py-3 font-semibold">{bid.driverName}</td>
                    <td>{bid.vehicle}</td>
                    <td>Rs {bid.amount.toLocaleString("en-IN")}</td>
                    <td>{bid.reliabilityScore}%</td>
                    <td>
                      <StatusPill status={bid.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-panel xl:col-span-2">
        <h2 className="text-lg font-bold text-soil">Active Trips</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {orders.map((order) => (
            <div className="rounded-lg border border-stone-200 p-4 flex flex-col justify-between" key={order.id}>
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-soil">{order.id}</span>
                  <StatusPill status={order.status} />
                </div>
                <p className="mt-1 text-sm text-stone-600">Farmer: {order.farmerName} ({order.village})</p>
                <p className="text-xs text-stone-500">Crop: {order.crop} - {order.weightKg} kg</p>
              </div>
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => handleStatusChange(order.id, "In Transit")}
                  className={`focus-ring rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-50 transition-colors ${order.status === "In Transit" ? "bg-river/10 border-river text-river" : ""}`}
                >
                  Picked Up
                </button>
                <button
                  onClick={() => handleStatusChange(order.id, "Completed")}
                  className={`focus-ring rounded-lg bg-field px-4 py-2 text-sm font-semibold text-white hover:bg-field/90 transition-colors ${order.status === "Completed" ? "opacity-50" : ""}`}
                >
                  Delivered
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

