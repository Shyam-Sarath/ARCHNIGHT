import { bids, drivers, extraction, farmerOrders, recommendation, savingsTrend } from "@/services/demoData";
import type { FarmerOrder } from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

// ─── Data Persistence & LocalStorage Fallbacks ──────────────────────────────────
// Persistence keys for offline/demo operation
const BOOKINGS_STORAGE_KEY = "kb_persisted_bookings";
const DRIVERS_STORAGE_KEY = "kb_persisted_drivers";
const BIDS_STORAGE_KEY = "kb_persisted_bids";

/** Write the current farmerOrders array to localStorage (client only). */
function savePersisted(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(farmerOrders));
  } catch (e) {
    console.warn("Could not persist bookings to localStorage", e);
  }
}

/** Write the current drivers array to localStorage (client only). */
function savePersistedDrivers(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(drivers));
  } catch (e) {
    console.warn("Could not persist drivers to localStorage", e);
  }
}

/** Write the current bids array to localStorage (client only). */
function savePersistedBids(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(BIDS_STORAGE_KEY, JSON.stringify(bids));
  } catch (e) {
    console.warn("Could not persist bids to localStorage", e);
  }
}

/** On module init: hydrate bookings, drivers, and bids from localStorage to
 *  ensure offline updates are preserved and reflected across all role views. */
if (typeof window !== "undefined") {
  // Hydrate bookings
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (raw) {
      const saved: FarmerOrder[] = JSON.parse(raw);
      const seedIds = new Set(farmerOrders.map((o) => o.id));
      const fresh = saved.filter((o) => !seedIds.has(o.id));
      farmerOrders.unshift(...fresh);
    }
  } catch (e) {
    console.warn("Could not hydrate bookings from localStorage", e);
  }

  // Hydrate drivers
  try {
    const rawDrivers = localStorage.getItem(DRIVERS_STORAGE_KEY);
    if (rawDrivers) {
      const savedDrivers = JSON.parse(rawDrivers);
      const seedIds = new Set(drivers.map((d) => d.id));
      const fresh = savedDrivers.filter((d: any) => !seedIds.has(d.id));
      drivers.push(...fresh);
    }
  } catch (e) {
    console.warn("Could not hydrate drivers from localStorage", e);
  }

  // Hydrate bids
  try {
    const rawBids = localStorage.getItem(BIDS_STORAGE_KEY);
    if (rawBids) {
      const savedBids = JSON.parse(rawBids);
      const seedIds = new Set(bids.map((b) => b.id));
      const fresh = savedBids.filter((b: any) => !seedIds.has(b.id));
      bids.unshift(...fresh);
    }
  } catch (e) {
    console.warn("Could not hydrate bids from localStorage", e);
  }
}
// ─────────────────────────────────────────────────────────────────────────────

async function request<T>(path: string, fallback: T, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers
      },
      cache: "no-store"
    });

    if (!response.ok) {
      return fallback;
    }

    return (await response.json()) as T;
  } catch {
    return fallback;
  }
}

export const api = {
  getOrders: async () => {
    const raw = await request<any[]>("/api/bookings", farmerOrders);
    return raw.map(o => ({
      id: o.id,
      farmerName: o.farmer_name || o.farmerName,
      phone: o.phone,
      village: o.village,
      crop: o.crop,
      weightKg: o.weight_kg || o.weightKg,
      status: o.status,
      destination: o.destination,
      individualCost: o.individual_cost || o.individualCost,
      sharedCost: o.shared_cost || o.sharedCost,
      pickupTime: o.pickup_time || o.pickupTime || "Awaiting cluster",
      source: o.source || "Web Dashboard",
      language: o.language || "en",
      transcript: o.transcript,
      confidence: o.confidence || null,
      reviewRequired: o.review_required || o.reviewRequired || false,
      driverName: o.driver_name || o.driverName || null,
      driverPhone: o.driver_phone || o.driverPhone || null,
      vehicleNumber: o.vehicle_number || o.vehicleNumber || null
    }));
  },
  getDrivers: async () => {
    const raw = await request<any[]>("/api/drivers", drivers);
    return raw.map(d => ({
      id: d.id,
      name: d.name,
      email: d.email || `${(d.name || "driver").toLowerCase().replace(/\s+/g, "")}@krishibundle.org`,
      phone: d.phone,
      vehicleNumber: d.vehicle_number || d.vehicleNumber,
      vehicleType: d.vehicle_type || d.vehicleType,
      loadCapacity: d.load_capacity || d.loadCapacity || 1500,
      licenseNumber: d.license_number || d.licenseNumber,
      reliabilityScore: d.reliability_score || d.reliabilityScore
    }));
  },
  getBids: async () => {
    const raw = await request<any[]>("/api/auction/bids", bids);
    return raw.map(b => ({
      id: b.id,
      driverName: b.driver_name || b.driverName,
      vehicle: b.vehicle,
      amount: b.amount,
      reliabilityScore: b.reliability_score || b.reliabilityScore,
      status: b.status
    }));
  },
  getAdminSnapshot: async () => {
    const raw = await request<any>("/api/admin/snapshot", {
      extraction,
      recommendation,
      savingsTrend,
      orders: farmerOrders,
      bids: bids
    });
    return {
      extraction: raw.extraction,
      recommendation: {
        farmers: raw.recommendation.farmers,
        totalWeightKg: raw.recommendation.total_weight_kg || raw.recommendation.totalWeightKg,
        truckUtilization: raw.recommendation.truck_utilization || raw.recommendation.truckUtilization,
        estimatedSavings: raw.recommendation.estimated_savings || raw.recommendation.estimatedSavings,
        spoilageRisk: raw.recommendation.spoilage_risk || raw.recommendation.spoilageRisk,
        departureTime: raw.recommendation.departure_time || raw.recommendation.departureTime
      },
      savingsTrend: raw.savingsTrend,
      orders: (raw.orders || []).map((o: any) => ({
        id: o.id,
        farmerName: o.farmer_name || o.farmerName,
        phone: o.phone,
        village: o.village,
        crop: o.crop,
        weightKg: o.weight_kg || o.weightKg,
        status: o.status,
        destination: o.destination,
        individualCost: o.individual_cost || o.individualCost,
        sharedCost: o.shared_cost || o.sharedCost,
        pickupTime: o.pickup_time || o.pickupTime || "Awaiting cluster",
        source: o.source || "Web Dashboard",
        language: o.language || "en",
        transcript: o.transcript,
        confidence: o.confidence || null,
        reviewRequired: o.review_required || o.reviewRequired || false,
        driverName: o.driver_name || o.driverName || null,
        driverPhone: o.driver_phone || o.driverPhone || null,
        vehicleNumber: o.vehicle_number || o.vehicleNumber || null
      })),
      bids: (raw.bids || []).map((b: any) => ({
        id: b.id,
        driverName: b.driver_name || b.driverName,
        vehicle: b.vehicle,
        amount: b.amount,
        reliabilityScore: b.reliability_score || b.reliabilityScore,
        status: b.status
      }))
    };
  },
  createBooking: async (payload: any) => {
    const o = await request<any>("/api/bookings", null, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    const isMock = !o;
    const actualOrder = o || {
      id: `KB${Math.floor(1000 + Math.random() * 9000)}`,
      farmer_name: payload.farmer_name || payload.farmerName,
      phone: payload.phone,
      village: payload.village,
      crop: payload.crop,
      weight_kg: Number(payload.weight_kg || payload.weightKg),
      status: "Cluster Forming",
      destination: payload.destination || "Koyambedu Mandi",
      individual_cost: Number(payload.weight_kg || payload.weightKg) * 8.5,
      shared_cost: Number(payload.weight_kg || payload.weightKg) * 3.6,
      pickup_time: "Today, 5:30 PM",
      source: payload.source || "Web Dashboard",
      language: payload.language || "en",
      confidence: null,
      review_required: false
    };
    const normalized: FarmerOrder = {
      id: actualOrder.id,
      farmerName: actualOrder.farmer_name || actualOrder.farmerName,
      phone: actualOrder.phone,
      village: actualOrder.village,
      crop: actualOrder.crop,
      weightKg: actualOrder.weight_kg || actualOrder.weightKg,
      status: actualOrder.status,
      destination: actualOrder.destination,
      individualCost: actualOrder.individual_cost || actualOrder.individualCost,
      sharedCost: actualOrder.shared_cost || actualOrder.sharedCost,
      pickupTime: actualOrder.pickup_time || actualOrder.pickupTime || "Awaiting cluster",
      source: actualOrder.source || "Web Dashboard",
      language: actualOrder.language || "en",
      confidence: actualOrder.confidence || null,
      reviewRequired: actualOrder.review_required || actualOrder.reviewRequired || false,
      driverName: actualOrder.driver_name || actualOrder.driverName || null,
      driverPhone: actualOrder.driver_phone || actualOrder.driverPhone || null,
      vehicleNumber: actualOrder.vehicle_number || actualOrder.vehicleNumber || null
    };
    // When backend is offline, persist to the in-memory mock array so
    // subsequent getOrders() / getAdminSnapshot() calls reflect this booking.
    if (isMock) {
      farmerOrders.unshift(normalized);
    }
    // Always save the updated array to localStorage so it survives refreshes.
    savePersisted();
    return normalized;
  },
  submitBid: async (payload: any) => {
    const b = await request<any>("/api/auction/bids", null, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    const actualBid = b || {
      id: payload.id || `BID-${Date.now()}`,
      driver_name: payload.driver_name || payload.driverName || "You",
      vehicle: payload.vehicle || "Mini Truck",
      amount: payload.amount,
      reliability_score: payload.reliability_score || payload.reliabilityScore || 94,
      status: "Open"
    };
    const normalized = {
      id: actualBid.id,
      driverName: actualBid.driver_name || actualBid.driverName,
      vehicle: actualBid.vehicle,
      amount: actualBid.amount,
      reliabilityScore: actualBid.reliability_score || actualBid.reliabilityScore,
      status: actualBid.status
    };

    // Keep local bids array in sync
    const idx = bids.findIndex(bid => bid.id === normalized.id);
    if (idx !== -1) {
      bids[idx] = normalized;
    } else {
      bids.unshift(normalized);
    }
    savePersistedBids();

    return normalized;
  },
  updateBooking: async (id: string, payload: any) => {
    const body = {
      farmer_name: payload.farmerName,
      phone: payload.phone,
      village: payload.village,
      crop: payload.crop,
      weight_kg: Number(payload.weightKg),
      destination: payload.destination || "Koyambedu Mandi"
    };
    const o = await request<any>(`/api/bookings/${id}`, null, {
      method: "PUT",
      body: JSON.stringify(body)
    });
    
    // Update local mock data
    const idx = farmerOrders.findIndex(order => order.id === id);
    if (idx !== -1) {
      farmerOrders[idx] = {
        ...farmerOrders[idx],
        farmerName: payload.farmerName,
        phone: payload.phone,
        village: payload.village,
        crop: payload.crop,
        weightKg: Number(payload.weightKg),
        destination: payload.destination || "Koyambedu Mandi"
      };
    }
    savePersisted();

    const actualOrder = o || {
      id: id,
      farmer_name: payload.farmerName,
      phone: payload.phone,
      village: payload.village,
      crop: payload.crop,
      weight_kg: Number(payload.weightKg),
      status: farmerOrders[idx]?.status || "Pending",
      destination: payload.destination || "Koyambedu Mandi",
      individual_cost: Number(payload.weightKg) * 8.5,
      shared_cost: Number(payload.weightKg) * 3.6,
      pickup_time: "Today, 5:30 PM",
      source: "Web Dashboard",
      language: "en",
      confidence: null,
      review_required: false
    };
    return {
      id: actualOrder.id,
      farmerName: actualOrder.farmer_name || actualOrder.farmerName,
      phone: actualOrder.phone,
      village: actualOrder.village,
      crop: actualOrder.crop,
      weightKg: actualOrder.weight_kg || actualOrder.weightKg,
      status: actualOrder.status,
      destination: actualOrder.destination,
      individualCost: actualOrder.individual_cost || actualOrder.individualCost,
      sharedCost: actualOrder.shared_cost || actualOrder.sharedCost,
      pickupTime: actualOrder.pickup_time || actualOrder.pickupTime || "Awaiting cluster",
      source: actualOrder.source || "Web Dashboard",
      language: actualOrder.language || "en",
      confidence: actualOrder.confidence || null,
      reviewRequired: actualOrder.review_required || actualOrder.reviewRequired || false,
      driverName: actualOrder.driver_name || actualOrder.driverName || null,
      driverPhone: actualOrder.driver_phone || actualOrder.driverPhone || null,
      vehicleNumber: actualOrder.vehicle_number || actualOrder.vehicleNumber || null
    };
  },
  updateDriverProfile: async (userId: string, payload: any) => {
    const body = {
      name: payload.name,
      phone: payload.phone,
      vehicle_number: payload.vehicleNumber,
      vehicle_type: payload.vehicleType,
      license_number: payload.licenseNumber
    };
    const d = await request<any>(`/api/drivers/${userId}`, null, {
      method: "PUT",
      body: JSON.stringify(body)
    });
    const actualDriver = d || {
      id: userId,
      name: payload.name,
      phone: payload.phone,
      vehicle_number: payload.vehicleNumber,
      vehicle_type: payload.vehicleType,
      license_number: payload.licenseNumber,
      reliability_score: 90
    };
    const normalized = {
      id: actualDriver.id,
      name: actualDriver.name,
      phone: actualDriver.phone,
      vehicleNumber: actualDriver.vehicle_number || actualDriver.vehicleNumber,
      vehicleType: actualDriver.vehicle_type || actualDriver.vehicleType,
      licenseNumber: actualDriver.license_number || actualDriver.licenseNumber,
      reliabilityScore: actualDriver.reliability_score || actualDriver.reliabilityScore || 90
    };

    // Update in-memory drivers list
    const idx = drivers.findIndex(drv => drv.id === userId);
    if (idx !== -1) {
      drivers[idx] = {
        ...drivers[idx],
        ...normalized,
        vehicleNumber: normalized.vehicleNumber,
        vehicleType: normalized.vehicleType,
        licenseNumber: normalized.licenseNumber
      };
    } else {
      drivers.push({
        id: userId,
        name: normalized.name,
        phone: normalized.phone,
        vehicleNumber: normalized.vehicleNumber,
        vehicleType: normalized.vehicleType,
        licenseNumber: normalized.licenseNumber,
        reliabilityScore: normalized.reliabilityScore
      });
    }
    savePersistedDrivers();

    return normalized;
  },
  syncDriver: (user: any) => {
    if (!user || user.role !== "driver") return;
    const driverId = user.driverId || user.id || `D-${Date.now()}`;
    const idx = drivers.findIndex(d => d.id === driverId || d.phone === user.phone);
    const normalized = {
      id: driverId,
      name: user.name || "Driver",
      phone: user.phone || "",
      vehicleNumber: user.vehicleNumber || user.vehicle_number || "TN 11 AB 4472",
      vehicleType: user.vehicleType || user.vehicle_type || "Tata Ace",
      licenseNumber: user.licenseNumber || user.license_number || "TN2021007711",
      reliabilityScore: user.reliability_score || user.reliabilityScore || 94
    };
    if (idx !== -1) {
      drivers[idx] = {
        ...drivers[idx],
        ...normalized
      };
    } else {
      drivers.push(normalized);
    }
    savePersistedDrivers();
  },
  updateBookingStatus: async (bookingId: string, status: string) => {
    const o = await request<any>(`/api/bookings/${bookingId}/status`, null, {
      method: "PUT",
      body: JSON.stringify({ status })
    });
    
    // Update local mock array
    const idx = farmerOrders.findIndex(order => order.id === bookingId);
    if (idx !== -1) {
      farmerOrders[idx] = {
        ...farmerOrders[idx],
        status: status as any
      };
    }
    savePersisted();

    const actualOrder = o || {
      id: bookingId,
      farmer_name: farmerOrders[idx]?.farmerName || "Farmer",
      phone: farmerOrders[idx]?.phone || "",
      village: farmerOrders[idx]?.village || "",
      crop: farmerOrders[idx]?.crop || "",
      weight_kg: Number(farmerOrders[idx]?.weightKg || 400),
      status: status,
      destination: farmerOrders[idx]?.destination || "Koyambedu Mandi",
      individual_cost: Number(farmerOrders[idx]?.weightKg || 400) * 8.5,
      shared_cost: Number(farmerOrders[idx]?.weightKg || 400) * 3.6,
      pickup_time: "Today, 5:30 PM",
      source: "Web Dashboard",
      language: "en",
      confidence: null,
      review_required: false
    };

    return {
      id: actualOrder.id,
      farmerName: actualOrder.farmer_name || actualOrder.farmerName,
      phone: actualOrder.phone,
      village: actualOrder.village,
      crop: actualOrder.crop,
      weightKg: actualOrder.weight_kg || actualOrder.weightKg,
      status: actualOrder.status,
      destination: actualOrder.destination,
      individualCost: actualOrder.individual_cost || actualOrder.individualCost,
      sharedCost: actualOrder.shared_cost || actualOrder.sharedCost,
      pickupTime: actualOrder.pickup_time || actualOrder.pickupTime || "Awaiting cluster",
      source: actualOrder.source || "Web Dashboard",
      language: actualOrder.language || "en",
      confidence: actualOrder.confidence || null,
      reviewRequired: actualOrder.review_required || actualOrder.reviewRequired || false,
      driverName: actualOrder.driver_name || actualOrder.driverName || null,
      driverPhone: actualOrder.driver_phone || actualOrder.driverPhone || null,
      vehicleNumber: actualOrder.vehicle_number || actualOrder.vehicleNumber || null
    };
  },
  acceptBid: async (bidId: string) => {
    const b = await request<any>(`/api/auction/bids/${bidId}/accept`, null, {
      method: "POST"
    });
    
    // Update local bid status
    const idx = bids.findIndex(bid => bid.id === bidId);
    if (idx !== -1) {
      bids[idx] = {
        ...bids[idx],
        status: "Accepted"
      };
      savePersistedBids();
    }

    if (!b) {
      const localBid = bids[idx];
      if (localBid) {
        return {
          id: localBid.id,
          driverName: localBid.driverName,
          vehicle: localBid.vehicle,
          amount: localBid.amount,
          reliabilityScore: localBid.reliabilityScore,
          status: "Accepted"
        };
      }
      return null;
    }
    return {
      id: b.id,
      driverName: b.driver_name || b.driverName,
      vehicle: b.vehicle,
      amount: b.amount,
      reliabilityScore: b.reliability_score || b.reliabilityScore,
      status: b.status
    };
  },
  uploadVoice: async (formData: FormData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/voice/upload`, {
        method: "POST",
        body: formData
      });
      if (!response.ok) throw new Error("API fail");
      const data = await response.json();
      return {
        id: data.id,
        transcript: data.transcript,
        extracted: data.extracted,
        confidence: data.confidence,
        reviewRequired: data.review_required,
        booking: data.booking ? {
          id: data.booking.id,
          farmerName: data.booking.farmer_name,
          phone: data.booking.phone,
          village: data.booking.village,
          crop: data.booking.crop,
          weightKg: data.booking.weight_kg,
          status: data.booking.status,
          destination: data.booking.destination,
          individualCost: data.booking.individual_cost,
          sharedCost: data.booking.shared_cost,
          pickupTime: data.booking.pickup_time || "Awaiting cluster",
          source: data.booking.source || "Voice Call",
          language: data.booking.language || "en",
          confidence: data.booking.confidence || null,
          reviewRequired: data.booking.review_required || false,
          driverName: data.booking.driver_name || data.booking.driverName || null,
          driverPhone: data.booking.driver_phone || data.booking.driverPhone || null,
          vehicleNumber: data.booking.vehicle_number || data.booking.vehicleNumber || null
        } : null
      };
    } catch (err) {
      console.warn("Helpline API offline, using local mock extraction...", err);
      const language = (formData.get("language") as string) || "English";
      const transcript = (formData.get("transcript_text") as string) || "Hello from Athur";

      let extracted = { farmer_name: "Suresh", village: "Athur", crop: "Tomato", weight: 350 };
      let confidence = { farmer_name: 94, village: 92, crop: 96, weight: 97 };
      let reviewRequired = false;

      if (language === "Tamil") {
        extracted = { farmer_name: "Arumugam", village: "Melma", crop: "Tomato", weight: 400 };
        confidence = { farmer_name: 94, village: 92, crop: 96, weight: 97 };
      } else if (language === "Hindi") {
        extracted = { farmer_name: "Ramesh", village: "Sevoor", crop: "Eggplant", weight: 200 };
        confidence = { farmer_name: 65, village: 88, crop: 90, weight: 58 };
        reviewRequired = true;
      }

      const bookingId = `KB${Math.floor(1000 + Math.random() * 9000)}`;
      const phone = language === "Tamil" ? "+91 90030 11224" : (language === "Hindi" ? "+91 81221 47770" : "+91 94441 22009");
      const langCode = language === "Tamil" ? "ta" : language === "Hindi" ? "hi" : "en";

      const mockBooking: FarmerOrder = {
        id: bookingId,
        farmerName: extracted.farmer_name,
        phone,
        village: extracted.village,
        crop: extracted.crop,
        weightKg: extracted.weight,
        status: "Cluster Forming",
        destination: "Koyambedu Mandi",
        individualCost: extracted.weight * 8.5,
        sharedCost: extracted.weight * 3.6,
        pickupTime: "Today, 5:30 PM",
        source: "Voice Call",
        language: langCode,
        transcript: transcript,
        confidence: confidence,
        reviewRequired: reviewRequired,
        driverName: null,
        driverPhone: null,
        vehicleNumber: null
      };

      // Persist to in-memory mock array so getOrders() and getAdminSnapshot()
      // calls immediately reflect this new voice booking.
      farmerOrders.unshift(mockBooking);
      savePersisted();

      return {
        id: bookingId,
        transcript: transcript,
        extracted: extracted,
        confidence: confidence,
        reviewRequired: reviewRequired,
        booking: mockBooking
      };
    }
  },
  updateDriverLocation: async (driverId: string, lat: number, lon: number) => {
    return request<any>(`/api/drivers/${driverId}/location`, { success: true }, {
      method: "POST",
      body: JSON.stringify({ latitude: lat, longitude: lon })
    });
  },
  sendReorderRequest: async (orderId: string, farmerName: string, phone: string) => {
    const query = new URLSearchParams({
      farmer_name: farmerName,
      phone: phone
    }).toString();
    return request<any>(`/api/bookings/${orderId}/reorder?${query}`, { success: false }, {
      method: "POST"
    });
  }
};

export function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // Round to 1 decimal place
}


