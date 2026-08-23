"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/services/supabase";
import { getDistanceInKm, api } from "@/services/api";
import {
  LogOut,
  Truck,
  Scale,
  Sprout,
  MapPin,
  IndianRupee,
  Compass,
  Clock,
  Award,
  Star,
  Bell,
  CheckCircle,
  X,
  Navigation,
  ChevronRight,
  Info,
  Package,
  ShieldCheck,
  Radio,
  LocateFixed,
  AlertCircle,
  Settings,
  Timer,
  Edit3,
  RefreshCw,
  Users
} from "lucide-react";
import Link from "next/link";

interface BidEvent {
  driverName: string;
  vehicle: string;
  amount: number;
  reliability: number;
  timestamp: string;
}

// Initial Competitor Bids for Live Bidding Transparency
const INITIAL_COMPETITOR_BIDS: BidEvent[] = [
  { driverName: "Driver Selvam", vehicle: "Bolero Pickup", amount: 4500, reliability: 95, timestamp: "10:14 AM" },
  { driverName: "Driver Kumar", vehicle: "Tata Ace", amount: 4300, reliability: 96, timestamp: "10:15 AM" }
];

export default function DriverLoadsPage() {
  const { user, loading } = useAuth("driver");
  const router = useRouter();

  // Active load state
  const [bundles, setBundles] = useState<any[]>([]);
  const [selectedBundle, setSelectedBundle] = useState<any>(null);
  
  // Real-Time GPS Tracking States
  const [gpsActive, setGpsActive] = useState<boolean>(false);
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationStatusMsg, setLocationStatusMsg] = useState<string>("GPS Off — Explicit opt-in required for driver privacy.");
  const [maxRadiusKm, setMaxRadiusKm] = useState<number>(50);
  const [locationPermissionDenied, setLocationPermissionDenied] = useState<boolean>(false);
  
  // 1-MINUTE LIVE AUCTION TIMER & RE-BIDDING STATES
  const [timeLeft, setTimeLeft] = useState<number>(60); // 60 seconds (1 minute) auction timer
  const [auctionClosed, setAuctionClosed] = useState<boolean>(false);
  const [driverBid, setDriverBid] = useState<string>("");
  const [hasBidBefore, setHasBidBefore] = useState<boolean>(false);
  const [bidsFeed, setBidsFeed] = useState<BidEvent[]>(INITIAL_COMPETITOR_BIDS);
  const [biddingActive, setBiddingActive] = useState(false);
  const [isLowest, setIsLowest] = useState(true);
  const [lowestBidValue, setLowestBidValue] = useState<number>(4300);
  const [bidUpdatedNotice, setBidUpdatedNotice] = useState<string>("");

  // Simulated competitor state
  const [compStep, setCompStep] = useState(0);
  const compTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Per-bundle state mapping
  const [bundleStates, setBundleStates] = useState<Record<string, {
    driverBid: string;
    hasBidBefore: boolean;
    bidsFeed: BidEvent[];
    biddingActive: boolean;
    isLowest: boolean;
    lowestBidValue: number;
    compStep: number;
    timeLeft: number;
    auctionClosed: boolean;
  }>>({});

  // 1-MINUTE TIMER TICKER EFFECT
  useEffect(() => {
    if (!selectedBundle || auctionClosed || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAuctionTimerExpiry();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [selectedBundle?.id, auctionClosed, timeLeft]);

  // Synchronize state per bundle
  useEffect(() => {
    if (!selectedBundle) return;
    setBundleStates(prev => {
      return {
        ...prev,
        [selectedBundle.id]: {
          driverBid,
          hasBidBefore,
          bidsFeed,
          biddingActive,
          isLowest,
          lowestBidValue,
          compStep,
          timeLeft,
          auctionClosed
        }
      };
    });
  }, [selectedBundle?.id, driverBid, hasBidBefore, bidsFeed, biddingActive, isLowest, lowestBidValue, compStep, timeLeft, auctionClosed]);

  // Format timer string MM:SS
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  // GPS TOGGLE HANDLER
  const toggleGpsTracking = () => {
    if (gpsActive) {
      setGpsActive(false);
      setDriverLocation(null);
      setLocationStatusMsg("GPS Off — Location tracking disabled for privacy.");
    } else {
      setLocationPermissionDenied(false);
      setLocationStatusMsg("Requesting browser GPS permission...");
      
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setDriverLocation({ lat: latitude, lon: longitude });
            setGpsActive(true);
            setLocationStatusMsg(`Live GPS Active — (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`);
            
            if (user?.id) {
              api.updateDriverLocation(user.id, latitude, longitude);
            }
          },
          (error) => {
            console.warn("GPS Permission error or unavailable, switching to location simulator fallback:", error);
            setLocationPermissionDenied(true);
            const fallbackLoc = { lat: 12.825, lon: 79.715 };
            setDriverLocation(fallbackLoc);
            setGpsActive(true);
            setLocationStatusMsg("Live Location Active (Melma Hub Base - 12.825, 79.715)");
          },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
        );
      } else {
        setLocationStatusMsg("Browser geolocation not supported on this device.");
      }
    }
  };

  const setSimulatedLocation = (lat: number, lon: number, label: string) => {
    setDriverLocation({ lat, lon });
    setGpsActive(true);
    setLocationStatusMsg(`Simulated GPS Active (${label}: ${lat.toFixed(3)}, ${lon.toFixed(3)})`);
  };

  const selectBundle = (bundle: any) => {
    if (selectedBundle?.id === bundle.id) return;

    if (compTimerRef.current) {
      clearTimeout(compTimerRef.current);
      compTimerRef.current = null;
    }

    const nextState = bundleStates[bundle.id] || {
      driverBid: "",
      hasBidBefore: false,
      bidsFeed: INITIAL_COMPETITOR_BIDS,
      biddingActive: false,
      isLowest: true,
      lowestBidValue: 4300,
      compStep: 0,
      timeLeft: 60,
      auctionClosed: false
    };

    setDriverBid(nextState.driverBid);
    setHasBidBefore(nextState.hasBidBefore);
    setBidsFeed(nextState.bidsFeed);
    setBiddingActive(nextState.biddingActive);
    setIsLowest(nextState.isLowest);
    setLowestBidValue(nextState.lowestBidValue);
    setCompStep(nextState.compStep);
    setTimeLeft(nextState.timeLeft);
    setAuctionClosed(nextState.auctionClosed);
    setSelectedBundle(bundle);
  };

  const handleCloseBid = () => {
    if (compTimerRef.current) {
      clearTimeout(compTimerRef.current);
      compTimerRef.current = null;
    }

    setSelectedBundle(null);
    setDriverBid("");
    setHasBidBefore(false);
    setBidsFeed(INITIAL_COMPETITOR_BIDS);
    setBiddingActive(false);
    setIsLowest(true);
    setLowestBidValue(4300);
    setCompStep(0);
    setTimeLeft(60);
    setAuctionClosed(false);
  };

  // Reset 1-Min Auction Timer for Testing
  const resetAuctionTimer = () => {
    if (compTimerRef.current) {
      clearTimeout(compTimerRef.current);
      compTimerRef.current = null;
    }
    setTimeLeft(60);
    setAuctionClosed(false);
    setCompStep(0);
    setBidsFeed(INITIAL_COMPETITOR_BIDS);
    setLowestBidValue(4300);
    setBiddingActive(false);
    setBidUpdatedNotice("1-Minute Auction Timer Reset to 60s!");
    setTimeout(() => setBidUpdatedNotice(""), 2000);
  };

  const [showWinModal, setShowWinModal] = useState(false);
  const [winContractValue, setWinContractValue] = useState(0);

  const [notifications, setNotifications] = useState<any[]>([
    {
      title: "1-Minute Live Auction Open",
      message: "Bundle #KB1024 ready! Inspect competitor bids & edit your quote anytime.",
      time: "Just Now",
      read: false,
      type: "new_load"
    }
  ]);

  const getNotificationStyle = (type: string) => {
    switch (type) {
      case "contract_won":
        return {
          containerClass: "border-l-4 border-l-field border-[#667449]/30 bg-[#f7fbf7] hover:bg-[#eff7ef] shadow-sm",
          titleClass: "text-[#667449] font-black",
          badgeColor: "bg-[#667449]",
          icon: "🎉"
        };
      case "bid":
        return {
          containerClass: "border-l-4 border-l-harvest border-harvest/30 bg-[#fffcf5] hover:bg-[#fff7e6] shadow-sm",
          titleClass: "text-[#d67d00] font-bold",
          badgeColor: "bg-harvest",
          icon: "⚡"
        };
      case "new_load":
        return {
          containerClass: "border-l-4 border-l-river border-river/30 bg-[#f4f8fc] hover:bg-[#e8f1f8] shadow-sm",
          titleClass: "text-river font-bold",
          badgeColor: "bg-river",
          icon: "📦"
        };
      default:
        return {
          containerClass: "border-l-4 border-l-stone-400 border-[#ded7c7] bg-stone-50 hover:bg-stone-100/85 shadow-sm",
          titleClass: "text-[#302d25] font-bold",
          badgeColor: "bg-stone-400",
          icon: "🔔"
        };
    }
  };

  const handleNotificationClick = (notif: any) => {
    setNotifications(prev =>
      prev.map(n => (n === notif ? { ...n, read: true } : n))
    );

    const msg = notif.message || "";
    const bundleMatch = msg.match(/KB-?\d+/i);
    
    if (notif.type === "contract_won" || notif.type === "trip_update" || msg.toLowerCase().includes("trip") || msg.toLowerCase().includes("journey") || msg.toLowerCase().includes("assigned")) {
      router.push("/driver/trip");
    } else if (bundleMatch) {
      const bId = bundleMatch[0].replace("-", "").toUpperCase();
      const target = bundles.find(b => b.id.toUpperCase().replace("-", "") === bId);
      if (target) {
        selectBundle(target);
      }
    } else if (msg.toLowerCase().includes("savings") || msg.toLowerCase().includes("analytics") || msg.toLowerCase().includes("payout")) {
      const targetEl = document.getElementById("performance-metrics");
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  // Load bundles & assign coordinates dynamically from live farmer bookings
  useEffect(() => {
    async function getBundles() {
      if (!user) return;
      try {
        const VILLAGE_COORDS: Record<string, { lat: number; lon: number }> = {
          "melma": { lat: 12.832, lon: 79.701 },
          "athur": { lat: 12.810, lon: 79.740 },
          "sevoor": { lat: 12.855, lon: 79.680 },
          "kilambakkam": { lat: 12.860, lon: 80.070 }
        };

        const allOrders = await api.getOrders();
        // Pick orders that are pending driver assignment or cluster forming
        const pendingOrders = allOrders.filter(
          o => o.status === "Pending" || o.status === "Cluster Forming"
        );

        if (pendingOrders.length === 0) {
          setBundles([]);
          return;
        }

        // Group orders by destination
        const groups: Record<string, typeof pendingOrders> = {};
        pendingOrders.forEach(o => {
          const dest = o.destination || "Koyambedu Mandi";
          groups[dest] = groups[dest] || [];
          groups[dest].push(o);
        });

        const computedBundles = Object.entries(groups).map(([dest, ordersInGroup]) => {
          const waypoints = ordersInGroup.map(o => {
            const cleanVillage = o.village.trim().toLowerCase();
            const coords = VILLAGE_COORDS[cleanVillage] || {
              lat: 12.832 + (Math.random() - 0.5) * 0.05,
              lon: 79.701 + (Math.random() - 0.5) * 0.05
            };
            return {
              village: `${o.village} Village Hub`,
              farmer: o.farmerName,
              crop: o.crop,
              weightKg: o.weightKg,
              phone: o.phone,
              time: o.pickupTime || "Today, 5:30 PM",
              lat: coords.lat,
              lon: coords.lon
            };
          });

          const totalWeight = waypoints.reduce((sum, wp) => sum + wp.weightKg, 0);
          const totalEarnings = ordersInGroup.reduce((sum, o) => sum + (o.sharedCost || o.weightKg * 3.6), 0);
          const firstWp = waypoints[0] || { lat: 12.832, lon: 79.701 };

          // Build dynamic crop details text
          const cropSummary: Record<string, number> = {};
          waypoints.forEach(wp => {
            cropSummary[wp.crop] = (cropSummary[wp.crop] || 0) + wp.weightKg;
          });
          const cropText = Object.entries(cropSummary)
            .map(([crop, w]) => `${crop} (${w}kg)`)
            .join(", ");

          return {
            id: ordersInGroup[0].id || `KB-${Date.now()}`,
            pickup: `${ordersInGroup[0].village} Cooperative Pool`,
            pickupLat: firstWp.lat,
            pickupLon: firstWp.lon,
            destination: dest,
            weight: totalWeight,
            crop: cropText || "Mixed Crops",
            earnings: Math.round(totalEarnings),
            distance: 54.2,
            fuel: Math.round(totalWeight * 0.48),
            waypoints
          };
        });

        setBundles(computedBundles);
      } catch (err) {
        console.error("Error loading active dynamic bundles:", err);
      }
    }
    getBundles();
  }, [user, gpsActive, driverLocation, maxRadiusKm]);

  // UNLIMITED RE-BIDDING SUBMISSION (CAN BE CALLED AS MANY TIMES AS DRIVER WANTS WHILE TIMER > 0)
  const submitOrUpdateBid = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (auctionClosed || timeLeft <= 0) {
      alert("This 1-minute auction is closed. No further bid updates are accepted.");
      return;
    }

    const amount = Number(driverBid);
    if (!amount || amount <= 0) return;

    const myName = user.name || "You";
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const newBidEvent: BidEvent = {
      driverName: `${myName} (Your Quote)`,
      vehicle: user.vehicleType || "Tata Ace",
      amount: amount,
      reliability: user.reliability_score || 96,
      timestamp: nowStr
    };

    // Filter out previous bid by driver if exists, then prepend new bid
    const filteredFeed = bidsFeed.filter(b => !b.driverName.includes("(Your Quote)") && b.driverName !== myName);
    const updatedFeed = [newBidEvent, ...filteredFeed];
    setBidsFeed(updatedFeed);

    try {
      const bidId = `BID-${Date.now()}`;
      await supabase.from("bids").insert({
        id: bidId,
        bundle_id: selectedBundle.id,
        driver_id: user.driverId || user.id,
        driver_name: user.name,
        vehicle: "Mini Truck",
        amount: amount,
        bid_amount: amount,
        reliability_score: user.reliability_score || 96,
        status: "Open"
      });
      await api.submitBid({
        id: bidId,
        bundle_id: selectedBundle.id,
        driver_id: user.driverId || user.id,
        driver_name: user.name,
        vehicle: user.vehicleType || "Mini Truck",
        amount: amount,
        reliability_score: user.reliability_score || 96,
        status: "Open"
      });
    } catch (err) {
      console.error("Error inserting bid:", err);
    }

    // Calculate current minimum bid across all active bids
    const allAmounts = updatedFeed.map(b => b.amount);
    const newLowest = Math.min(...allAmounts);
    setLowestBidValue(newLowest);
    const driverIsLeading = amount <= newLowest;
    setIsLowest(driverIsLeading);

    setHasBidBefore(true);
    setBiddingActive(true);

    if (!hasBidBefore && compStep === 0) {
      setCompStep(1);
    }

    setBidUpdatedNotice(`Bid updated to ₹${amount.toLocaleString("en-IN")}! (${driverIsLeading ? "You are leading 🟢" : "Outbid ❌"})`);
    setTimeout(() => setBidUpdatedNotice(""), 3500);
  };

  // HANDLE 1-MINUTE AUCTION TIMER EXPIRY (WHEN TIMER REACHES 0:00)
  const handleAuctionTimerExpiry = async () => {
    setAuctionClosed(true);
    setBiddingActive(false);

    const finalDriverBid = Number(driverBid);
    const won = hasBidBefore && finalDriverBid > 0 && finalDriverBid <= lowestBidValue;

    if (won) {
      setWinContractValue(finalDriverBid);
      setShowWinModal(true);

      try {
        await supabase.from("trip_assignments").insert({
          driver_id: user.driverId || user.id,
          bundle_id: selectedBundle.id,
          trip_status: "Assigned"
        });
        await supabase.from("notifications").insert({
          user_id: user.id,
          title: "Contract Awarded!",
          message: `Congratulations! You won the 1-minute auction for Bundle #${selectedBundle.id} at ₹${finalDriverBid}`,
          type: "contract"
        });
      } catch (e) {
        console.error("Error saving winner states:", e);
      }

      setNotifications(prev => [
        {
          title: "🎉 CONTRACT WON!",
          message: `1-Minute Auction closed! Cooperative bundle #${selectedBundle.id} awarded to you for ₹${finalDriverBid}.`,
          time: "Just Now",
          read: false,
          type: "contract_won"
        },
        ...prev
      ]);
    } else {
      setNotifications(prev => [
        {
          title: "⏱️ 1-Min Auction Closed",
          message: `Auction for Bundle #${selectedBundle.id} ended. Lowest winning bid was ₹${lowestBidValue === Infinity ? 4300 : lowestBidValue}.`,
          time: "Just Now",
          read: false,
          type: "bid"
        },
        ...prev
      ]);
    }
  };

  // Competitor auction loop simulation during 1-min timer
  useEffect(() => {
    if (!biddingActive || !selectedBundle || auctionClosed) return;

    const competitors = [
      { name: "Driver Mani", vehicle: "Pickup Van", amount: 4100, reliability: 91 },
      { name: "Driver Raj", vehicle: "Mini Truck", amount: 3900, reliability: 93 },
      { name: "Driver Velu", vehicle: "Ashok Leyland", amount: 3750, reliability: 94 }
    ];

    if (compStep > 0 && compStep <= competitors.length) {
      compTimerRef.current = setTimeout(() => {
        if (auctionClosed) return;
        const comp = competitors[compStep - 1];
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        const nextBid: BidEvent = {
          driverName: comp.name,
          vehicle: comp.vehicle,
          amount: comp.amount,
          reliability: comp.reliability,
          timestamp: nowStr
        };

        setBidsFeed(prev => [nextBid, ...prev]);

        setLowestBidValue(currentMin => {
          const newMin = Math.min(currentMin, comp.amount);
          const driverAmount = Number(driverBid);
          if (driverAmount > 0) {
            setIsLowest(driverAmount <= newMin);
          }
          return newMin;
        });

        setNotifications(prev => [
          {
            title: "Competitive Bid Placed",
            message: `${comp.name} (${comp.vehicle}) placed a bid of ₹${comp.amount} on Bundle #${selectedBundle.id}`,
            time: "Just Now",
            read: false,
            type: "bid"
          },
          ...prev
        ]);

        setCompStep(prev => prev + 1);
      }, 6000);
    }

    return () => {
      if (compTimerRef.current) clearTimeout(compTimerRef.current);
    };
  }, [biddingActive, compStep, selectedBundle, driverBid, lowestBidValue, auctionClosed]);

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

  // Filter bundles based on GPS distance if active
  const filteredBundles = bundles.filter(b => {
    if (!gpsActive || !driverLocation) return true;
    const dist = getDistanceInKm(driverLocation.lat, driverLocation.lon, b.pickupLat || 12.832, b.pickupLon || 79.701);
    return dist <= maxRadiusKm;
  });

  return (
    <main className="min-h-screen bg-[#f7f0df] flex flex-col md:flex-row pb-12">
      {/* Side Navigation panel */}
      <aside className="w-full md:w-64 bg-[#fffdf8] border-b md:border-r border-[#ded7c7] p-5 flex flex-col justify-between">
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <img src="/logo-mark.png" alt="Harvo" className="w-8 h-8 object-contain" />
              <span className="text-lg font-black text-[#3f4b2d] tracking-wide">HARVO</span>
            </div>
            <p className="text-[10px] text-[#6d685c] font-bold uppercase mt-1">Driver Bidding Portal</p>
          </div>

          <nav className="space-y-2 text-sm font-bold text-[#6d685c]">
            <Link href="/driver/loads" className="flex items-center gap-2.5 bg-[#3f4b2d]/5 text-[#3f4b2d] p-2.5 rounded-lg border border-[#3f4b2d]/10">
              <Compass size={17} /> Available Loads
            </Link>
            <Link href="/driver/trip" className="flex items-center gap-2.5 hover:bg-stone-50 p-2.5 rounded-lg hover:text-[#3f4b2d] transition-all">
              <MapPin size={17} /> Active Journey Map
            </Link>
            <Link href="/driver/settings" className="flex items-center gap-2.5 hover:bg-stone-50 p-2.5 rounded-lg hover:text-[#3f4b2d] transition-all">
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
      <section className="flex-1 p-6 md:p-8 space-y-6 max-w-5xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-black text-[#3f4b2d] uppercase tracking-wide">Available Loads (1-Min Live Auction)</h1>
            <p className="text-xs text-[#6d685c]">Edit & update your delivery bid as many times as you want before the 1-minute timer expires.</p>
          </div>
          <span className="text-xs font-semibold text-[#6d685c]">Welcome back, {user.name}</span>
        </div>

        {/* SECURE LIVE GPS TRACKING OPT-IN CONTROL CARD */}
        <section className={`rounded-xl border p-4 shadow-panel transition-all ${
          gpsActive ? "border-[#667449] bg-[#667449]/5" : "border-[#ded7c7] bg-[#fffdf8]"
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-full ${gpsActive ? "bg-[#667449] text-white animate-pulse" : "bg-stone-100 text-[#969080]"}`}>
                <Radio size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-[#3f4b2d]">📍 Live Driver GPS Dispatch</h3>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#667449] bg-[#667449]/10 px-2 py-0.5 rounded-full">
                    <ShieldCheck size={11} /> Opt-In & Privacy Protected
                  </span>
                </div>
                <p className="text-xs text-[#6d685c] mt-0.5">{locationStatusMsg}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleGpsTracking}
                className={`focus-ring inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors shadow-sm ${
                  gpsActive
                    ? "bg-chilli text-white hover:bg-chilli/90"
                    : "bg-[#667449] text-white hover:bg-[#667449]/90"
                }`}
              >
                <LocateFixed size={14} />
                {gpsActive ? "Disable Live GPS" : "Enable Live GPS Tracking"}
              </button>
            </div>
          </div>

          {/* RADIUS FILTER SLIDER */}
          {gpsActive && driverLocation && (
            <div className="mt-4 pt-3 border-t border-[#ded7c7] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#302d25]">
                <span className="font-bold">Dispatch Search Radius:</span>
                <div className="flex gap-1.5">
                  {[15, 30, 50, 100].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMaxRadiusKm(r)}
                      className={`px-2.5 py-1 rounded font-bold transition-all ${
                        maxRadiusKm === r
                          ? "bg-[#3f4b2d] text-white"
                          : "bg-[#fffdf8] border border-stone-300 text-[#6d685c] hover:bg-stone-50"
                      }`}
                    >
                      Within {r} km
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-[#6d685c]">
                <span className="font-semibold">Simulate GPS:</span>
                <button
                  type="button"
                  onClick={() => setSimulatedLocation(12.832, 79.701, "Near Melma")}
                  className="bg-[#fffdf8] border border-stone-300 px-2 py-0.5 rounded font-mono hover:bg-stone-50 text-[#3f4b2d]"
                >
                  Melma (0 km)
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedLocation(12.860, 80.070, "Kilambakkam")}
                  className="bg-[#fffdf8] border border-stone-300 px-2 py-0.5 rounded font-mono hover:bg-stone-50 text-[#3f4b2d]"
                >
                  Kilambakkam
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedLocation(13.082, 80.270, "Chennai City")}
                  className="bg-[#fffdf8] border border-stone-300 px-2 py-0.5 rounded font-mono hover:bg-stone-50 text-[#3f4b2d]"
                >
                  Chennai (54 km)
                </button>
              </div>
            </div>
          )}

          {locationPermissionDenied && (
            <div className="mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertCircle size={14} className="text-amber-600 flex-shrink-0" />
              <span>Browser location permission prompt was dismissed or unavailable. Switched to fallback regional location simulator.</span>
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Bundle Cards Container */}
          <div className="space-y-4">
            {filteredBundles.length === 0 ? (
              <div className="rounded-xl border border-[#ded7c7] bg-[#fffdf8] p-8 text-center space-y-2">
                <Compass className="mx-auto text-stone-300" size={36} />
                <p className="text-sm font-bold text-[#3f4b2d]">No loads found within {maxRadiusKm} km</p>
                <button
                  type="button"
                  onClick={() => setMaxRadiusKm(100)}
                  className="mt-2 text-xs font-bold text-river hover:underline"
                >
                  Expand search radius to 100 km →
                </button>
              </div>
            ) : (
              filteredBundles.map((bundle) => {
                const driverDistanceKm = (gpsActive && driverLocation)
                  ? getDistanceInKm(driverLocation.lat, driverLocation.lon, bundle.pickupLat || 12.832, bundle.pickupLon || 79.701)
                  : null;

                const currentBundleState = bundleStates[bundle.id];
                const cardTimeLeft = currentBundleState?.timeLeft ?? 60;
                const cardClosed = currentBundleState?.auctionClosed ?? false;

                return (
                  <div
                    key={bundle.id}
                    onClick={() => selectBundle(bundle)}
                    className={`rounded-xl border p-5 shadow-panel cursor-pointer transition-all bg-[#fffdf8] relative overflow-hidden group hover:border-river ${
                      selectedBundle?.id === bundle.id 
                        ? "border-river ring-2 ring-river/20 bg-river/5" 
                        : "border-[#ded7c7] hover:bg-stone-50/50"
                    }`}
                  >
                    <div className="flex flex-wrap justify-between items-center border-b border-[#ded7c7] pb-3 gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#3f4b2d] text-white font-extrabold text-xs px-2.5 py-1">
                          BUNDLE #{bundle.id}
                        </span>
                        
                        {/* 1-MINUTE LIVE AUCTION TIMER BADGE ON CARD */}
                        <span className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                          cardClosed
                            ? "bg-stone-200 text-[#6d685c] border-stone-300"
                            : cardTimeLeft <= 15
                            ? "bg-chilli/15 text-chilli border-chilli/30 animate-pulse"
                            : cardTimeLeft <= 35
                            ? "bg-harvest/20 text-[#a36200] border-harvest/40"
                            : "bg-[#667449]/15 text-[#667449] border-[#667449]/30"
                        }`}>
                          <Timer size={13} />
                          {cardClosed ? "Auction Closed" : `⏱️ Auction Closes: ${formatTimer(cardTimeLeft)}`}
                        </span>

                        {driverDistanceKm !== null && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#667449] bg-[#667449]/15 px-2.5 py-0.5 rounded-full border border-[#667449]/20">
                            📍 {driverDistanceKm} km
                          </span>
                        )}
                      </div>

                      <span className="text-xs font-extrabold text-[#3f4b2d]">
                        Expected Payout: <strong className="text-[#667449] text-sm font-black">₹{bundle.earnings}</strong>
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[#302d25]">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#969080] block">Pickup Route</span>
                        <p className="font-bold text-[#3f4b2d] flex items-center gap-1 mt-0.5">
                          <MapPin size={13} className="text-[#667449]" /> Melma ➔ Athur ➔ Sevoor
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#969080] block">Destination</span>
                        <p className="font-bold text-[#3f4b2d] flex items-center gap-1 mt-0.5">
                          <MapPin size={13} className="text-chilli" /> {bundle.destination}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#969080] block">Total Cargo Payload</span>
                        <p className="font-bold text-[#3f4b2d] flex items-center gap-1 mt-0.5">
                          <Scale size={13} className="text-harvest" /> {bundle.weight} kg (Tomato, Brinjal)
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#969080] block">Trip Route Length</span>
                        <p className="font-bold text-[#3f4b2d] flex items-center gap-1 mt-0.5">
                          <Navigation size={13} className="text-river" /> {bundle.distance} km
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 pt-2.5 border-t border-[#ded7c7] flex items-center justify-between text-xs font-bold text-river">
                      <span className="flex items-center gap-1">
                        <Edit3 size={13} /> Click to view details, live competitor bids & edit your quote
                      </span>
                      <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        Open 1-Min Bidding Modal <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                );
              })
            )}

            {/* DETAILED LOAD VIEW MODAL & UNLIMITED RE-BIDDING INTERFACE */}
            {selectedBundle && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
                <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#fffdf8] p-6 shadow-2xl border border-[#ded7c7] text-left space-y-6">
                  {/* Modal Header */}
                  <div className="flex items-center justify-between border-b border-[#ded7c7] pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-black text-[#3f4b2d] uppercase tracking-wide">
                          Load Manifest & 1-Min Auction
                        </h3>
                        <span className="rounded-md bg-[#3f4b2d] text-white font-extrabold text-xs px-2.5 py-1">
                          #{selectedBundle.id}
                        </span>

                        {/* PROMINENT 1-MINUTE AUCTION TIMER DISPLAY */}
                        <span className={`inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1 rounded-full border shadow-sm ${
                          auctionClosed
                            ? "bg-stone-200 text-[#6d685c] border-stone-300"
                            : timeLeft <= 15
                            ? "bg-chilli text-white border-chilli animate-pulse"
                            : timeLeft <= 35
                            ? "bg-harvest text-[#3f4b2d] border-harvest/50 font-black"
                            : "bg-[#667449]/15 text-[#667449] border-[#667449]/30"
                        }`}>
                          <Timer size={14} />
                          {auctionClosed ? "Auction Closed (0:00)" : `⏱️ Time Left: ${formatTimer(timeLeft)}`}
                        </span>

                        <button
                          type="button"
                          onClick={resetAuctionTimer}
                          className="p-1 rounded-lg border border-stone-300 bg-stone-50 text-[#6d685c] hover:bg-stone-100 transition-colors text-xs flex items-center gap-1 font-bold"
                          title="Reset 1-minute timer for testing"
                        >
                          <RefreshCw size={12} /> Reset 60s
                        </button>
                      </div>
                      <p className="text-xs text-[#6d685c] mt-1">
                        Inspect live competitor quotes, lower your bid as many times as you want before 1-min timer expires!
                      </p>
                    </div>
                    <button
                      onClick={handleCloseBid}
                      className="rounded-full p-2 text-[#969080] hover:bg-stone-100 hover:text-[#302d25] transition-colors"
                      title="Close"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* 1. INDIVIDUAL CROP DETAILS */}
                  <div className="rounded-xl border border-[#ded7c7] bg-stone-50/70 p-4">
                    <h4 className="text-xs font-black text-[#3f4b2d] uppercase tracking-wider flex items-center gap-2 mb-3">
                      <Package size={16} className="text-[#667449]" /> 1. Individual Crop Breakdown ({selectedBundle.weight} kg Total Cargo)
                    </h4>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {(selectedBundle.waypoints || [
                        { village: "Melma Village Hub", farmer: "Arumugam", crop: "Tomato", weightKg: 400, phone: "+91 90030 11224" },
                        { village: "Athur Village Hub", farmer: "Meena", crop: "Tomato", weightKg: 320, phone: "+91 94441 22009" },
                        { village: "Sevoor Village Hub", farmer: "Rafiq", crop: "Brinjal", weightKg: 250, phone: "+91 81221 47770" }
                      ]).map((item: any, idx: number) => (
                        <div key={idx} className="rounded-lg border border-[#ded7c7] bg-[#fffdf8] p-3 shadow-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#3f4b2d] text-sm">{item.crop}</span>
                            <span className="text-xs font-extrabold text-[#667449] bg-[#667449]/10 px-2 py-0.5 rounded">
                              {item.weightKg} kg
                            </span>
                          </div>
                          <p className="text-xs text-[#6d685c] mt-1.5">
                            <span className="text-[#969080] font-semibold">Farmer:</span> {item.farmer}
                          </p>
                          <p className="text-xs text-[#6d685c]">
                            <span className="text-[#969080] font-semibold">Village:</span> {item.village}
                          </p>
                          <p className="text-[11px] text-[#969080] mt-0.5 font-mono">{item.phone}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#ded7c7]/80 flex flex-wrap gap-2 items-center text-xs">
                      <span className="font-bold text-[#6d685c]">Aggregated Crop Totals:</span>
                      <span className="bg-[#3f4b2d] text-white px-2.5 py-1 rounded-md font-extrabold">
                        Tomato: 720 kg
                      </span>
                      <span className="bg-[#3f4b2d] text-white px-2.5 py-1 rounded-md font-extrabold">
                        Brinjal: 250 kg
                      </span>
                    </div>
                  </div>

                  {/* 2. EXACT CLEAR PATH / WAYPOINTS SEQUENCE */}
                  <div className="rounded-xl border border-[#ded7c7] bg-stone-50/70 p-4">
                    <h4 className="text-xs font-black text-[#3f4b2d] uppercase tracking-wider flex items-center gap-2 mb-3.5">
                      <Navigation size={16} className="text-river" /> 2. Exact Waypoint Path & Pickup Sequence
                    </h4>
                    
                    <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2.5 before:bottom-2.5 before:w-0.5 before:bg-stone-300">
                      {gpsActive && driverLocation && (
                        <div className="relative flex items-start gap-3">
                          <div className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-river text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                            📍
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-river">Driver Current GPS Position</p>
                            <p className="text-xs text-[#6d685c]">
                              Coordinates: ({driverLocation.lat.toFixed(3)}, {driverLocation.lon.toFixed(3)}) • {getDistanceInKm(driverLocation.lat, driverLocation.lon, 12.832, 79.701)} km to Stop 1
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Waypoint 1 */}
                      <div className="relative flex items-start gap-3">
                        <div className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-[#667449] text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                          1
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-[#3f4b2d]">Pickup Stop 1: Melma Village Hub</p>
                          <p className="text-xs text-[#6d685c]">Farmer Arumugam (+91 90030 11224) • Cargo: 400 kg Tomato</p>
                          <span className="text-[10px] text-[#969080] font-mono">Scheduled: Today, 5:30 PM</span>
                        </div>
                      </div>

                      {/* Waypoint 2 */}
                      <div className="relative flex items-start gap-3">
                        <div className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-[#667449] text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                          2
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-[#3f4b2d]">Pickup Stop 2: Athur Village Hub</p>
                          <p className="text-xs text-[#6d685c]">Farmer Meena (+91 94441 22009) • Cargo: 320 kg Tomato</p>
                          <span className="text-[10px] text-[#969080] font-mono">Scheduled: Today, 5:45 PM (+4.2 km from Stop 1)</span>
                        </div>
                      </div>

                      {/* Waypoint 3 */}
                      <div className="relative flex items-start gap-3">
                        <div className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-[#667449] text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                          3
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-[#3f4b2d]">Pickup Stop 3: Sevoor Village Hub</p>
                          <p className="text-xs text-[#6d685c]">Farmer Rafiq (+91 81221 47770) • Cargo: 250 kg Brinjal</p>
                          <span className="text-[10px] text-[#969080] font-mono">Scheduled: Today, 6:10 PM (+6.8 km from Stop 2)</span>
                        </div>
                      </div>

                      {/* Final Destination */}
                      <div className="relative flex items-start gap-3">
                        <div className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-chilli text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                          🏁
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-chilli">Final Destination: {selectedBundle.destination}</p>
                          <p className="text-xs text-[#6d685c]">Wholesale Mandi Unload Gate • Total Unload Cargo: {selectedBundle.weight} kg</p>
                          <span className="text-[10px] text-[#969080] font-mono">Est. Delivery: Today, 8:00 PM</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. TRAVEL METRICS & EXPECTED PAYOUT */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-stone-100 p-3.5 text-center border border-[#ded7c7]">
                      <span className="text-[11px] font-bold text-[#6d685c] block uppercase tracking-wider">Distance Covered</span>
                      <span className="text-base font-black text-[#3f4b2d] flex items-center justify-center gap-1 mt-0.5">
                        <Navigation size={16} className="text-river" /> {selectedBundle.distance} km
                      </span>
                    </div>
                    <div className="rounded-xl bg-stone-100 p-3.5 text-center border border-[#ded7c7]">
                      <span className="text-[11px] font-bold text-[#6d685c] block uppercase tracking-wider">Est. Drive Time</span>
                      <span className="text-base font-black text-[#3f4b2d] flex items-center justify-center gap-1 mt-0.5">
                        <Clock size={16} className="text-harvest" /> 1 hr 40 mins
                      </span>
                    </div>
                    <div className="rounded-xl bg-harvest/15 p-3.5 text-center border border-harvest/30">
                      <span className="text-[11px] font-bold text-[#3f4b2d] block uppercase tracking-wider">Expected Payout</span>
                      <span className="text-xl font-black text-[#3f4b2d] flex items-center justify-center gap-1 mt-0.5">
                        ₹{selectedBundle.earnings}
                      </span>
                    </div>
                  </div>

                  {/* FEATURE REQUEST: LIVE COMPETITOR BIDS TRANSPARENCY TABLE INSIDE MODAL */}
                  <div className="rounded-xl border border-[#ded7c7] bg-stone-50/80 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-[#3f4b2d] uppercase tracking-wider flex items-center gap-2">
                        <Users size={16} className="text-[#3f4b2d]" /> 3. Live Driver Bids Feed ({bidsFeed.length} Drivers Bidding)
                      </h4>
                      <span className="text-xs font-extrabold text-[#6d685c]">
                        Current Lowest Bid: <strong className="text-[#667449] text-sm font-black">₹{lowestBidValue === Infinity ? "—" : lowestBidValue.toLocaleString("en-IN")}</strong>
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-[#ded7c7] bg-[#fffdf8] shadow-xs">
                      <table className="w-full text-left text-xs">
                        <thead className="text-[#6d685c] uppercase text-[10px] tracking-wider bg-stone-100/70 border-b border-[#ded7c7]">
                          <tr>
                            <th className="py-2 px-3">Driver Name</th>
                            <th>Vehicle Model</th>
                            <th>Bid Amount Quote</th>
                            <th>Reliability Score</th>
                            <th className="pr-3">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-150">
                          {bidsFeed.map((bid, i) => {
                            const isUser = bid.driverName.includes("(Your Quote)");
                            return (
                              <tr key={i} className={`transition-colors ${isUser ? "bg-[#667449]/15 font-bold text-[#3f4b2d]" : "hover:bg-stone-50"}`}>
                                <td className="py-2.5 px-3 font-bold text-[#3f4b2d] flex items-center gap-1.5">
                                  {isUser ? "👤" : "🚚"}
                                  <span className={isUser ? "text-[#667449] font-extrabold" : "text-stone-800"}>{bid.driverName}</span>
                                </td>
                                <td className="text-[#6d685c]">{bid.vehicle}</td>
                                <td className="font-extrabold text-[#3f4b2d] text-sm">₹{bid.amount.toLocaleString("en-IN")}</td>
                                <td>
                                  <span className="bg-[#667449]/10 text-[#667449] px-2 py-0.5 rounded font-extrabold text-[10px]">
                                    {bid.reliability}%
                                  </span>
                                </td>
                                <td className="text-[10px] text-[#969080] font-mono pr-3">{bid.timestamp}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* UNLIMITED RE-BIDDING FORM */}
                  <form onSubmit={submitOrUpdateBid} className="rounded-xl border border-stone-300 bg-[#fffdf8] p-4 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-[#3f4b2d] uppercase tracking-wider flex items-center gap-1.5">
                        <Edit3 size={15} className="text-harvest" />
                        {hasBidBefore ? "Edit & Update Your Delivery Quote" : "Enter Your Delivery Bid Quote"}
                      </h4>
                      <span className="text-xs font-bold text-[#6d685c]">
                        {auctionClosed ? "Auction Closed" : `⏱️ Time Remaining: ${formatTimer(timeLeft)}`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative flex-1 min-w-[200px]">
                        <span className="absolute left-3 top-2.5 text-[#969080] font-bold text-sm">₹</span>
                        <input
                          type="number"
                          min="1000"
                          max="20000"
                          placeholder="Enter or edit bid amount"
                          value={driverBid}
                          disabled={auctionClosed || timeLeft <= 0}
                          onChange={(e) => setDriverBid(e.target.value)}
                          className="focus-ring w-full rounded-lg border border-stone-300 pl-7 pr-3 py-2 text-sm text-[#3f4b2d] font-extrabold outline-none"
                          required
                        />
                      </div>

                      {/* Preset quick bid buttons */}
                      <div className="flex gap-2">
                        {[3700, 3850, 4000, 4250].map((preset) => (
                          <button
                            type="button"
                            key={preset}
                            disabled={auctionClosed || timeLeft <= 0}
                            onClick={() => setDriverBid(String(preset))}
                            className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                              Number(driverBid) === preset
                                ? "bg-[#3f4b2d] text-white border-[#3f4b2d]"
                                : "bg-stone-50 border-stone-300 text-[#302d25] hover:bg-stone-100 disabled:opacity-40"
                            }`}
                          >
                            ₹{preset}
                          </button>
                        ))}
                      </div>

                      <button
                        type="submit"
                        disabled={auctionClosed || timeLeft <= 0 || !driverBid}
                        className="focus-ring bg-[#3f4b2d] text-white px-5 py-2 text-sm font-extrabold rounded-lg hover:bg-[#3f4b2d]/95 transition-all disabled:opacity-50 shadow-sm"
                      >
                        {hasBidBefore ? "Update Bid" : "Submit Bid"}
                      </button>
                    </div>

                    {/* Notice Banner */}
                    {bidUpdatedNotice && (
                      <div className="p-2.5 rounded-lg bg-[#667449]/10 border border-[#667449]/20 text-xs font-extrabold text-[#667449] flex items-center gap-2 animate-fadeIn">
                        <CheckCircle size={15} /> {bidUpdatedNotice}
                      </div>
                    )}

                    {/* Live Bid Status Indicator */}
                    {bidsFeed.length > 0 && (
                      <div className="mt-3 flex items-center justify-between p-3 rounded-lg border text-xs">
                        <span className="font-bold text-[#6d685c]">My Live Bid Status:</span>
                        {isLowest ? (
                          <span className="inline-flex items-center gap-1.5 font-black text-[#667449] bg-[#667449]/10 border border-[#667449]/20 px-3 py-1 rounded-full uppercase tracking-wider">
                            🟢 Lowest Bid - You are leading
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-black text-chilli bg-chilli/10 border border-chilli/20 px-3 py-1 rounded-full uppercase tracking-wider animate-pulse">
                            ❌ Outbid - Lower your quote!
                          </span>
                        )}
                      </div>
                    )}
                  </form>
                </div>
              </div>
            )}
          </div>

          {/* Live Bid Feed & Notifications sidebar */}
          <div className="space-y-4">
            {/* Live Bid Feed */}
            {selectedBundle && bidsFeed.length > 0 && (
              <section className="rounded-xl border border-[#ded7c7] bg-[#fffdf8] p-5 shadow-panel space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-black text-[#3f4b2d] uppercase tracking-wider flex items-center gap-1.5">
                    <Clock size={14} className="text-[#3f4b2d] animate-spin-slow" />
                    Live Bids Feed
                  </h3>
                  <span className="text-[10px] font-bold text-[#969080]">
                    {auctionClosed ? "Closed" : `Timer: ${formatTimer(timeLeft)}`}
                  </span>
                </div>
                
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {bidsFeed.map((bid, i) => (
                    <div key={i} className={`rounded-lg border p-2.5 flex justify-between items-center text-xs animate-fadeIn ${
                      bid.driverName.includes("(Your Quote)") 
                        ? "bg-[#667449]/10 border-[#667449]/30 font-bold" 
                        : "bg-stone-50 border-[#ded7c7]"
                    }`}>
                      <div>
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-stone-800">{bid.driverName}</span>
                          <span className="text-[10px] text-[#969080] font-mono">({bid.vehicle})</span>
                        </div>
                        <span className="text-[9px] text-[#969080]">{bid.timestamp}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-[#3f4b2d]">₹{bid.amount.toLocaleString("en-IN")}</p>
                        <p className="text-[9px] text-[#667449] font-bold">Rel: {bid.reliability}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Notification Center */}
            <section className="rounded-xl border border-[#ded7c7] bg-[#fffdf8] p-5 shadow-panel space-y-4">
              <h3 className="text-xs font-black text-[#3f4b2d] uppercase tracking-wider flex items-center gap-1.5">
                <Bell size={15} className="text-[#3f4b2d]" />
                Notification Center
              </h3>

              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1 text-left">
                {notifications.map((notif, index) => {
                  const style = getNotificationStyle(notif.type || "");
                  return (
                    <div 
                      key={index} 
                      onClick={() => handleNotificationClick(notif)}
                      className={`group rounded-lg p-3 cursor-pointer transition-all relative select-none active:scale-[0.98] ${style.containerClass} ${!notif.read ? "ring-1 ring-soil/15" : "opacity-80"}`}
                    >
                      <div className="flex justify-between items-start gap-1">
                        <strong className={`text-xs ${style.titleClass} flex items-center gap-1.5`}>
                          <span>{style.icon}</span>
                          {notif.title}
                          {!notif.read && (
                            <span className="relative flex h-1.5 w-1.5">
                              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${style.badgeColor} opacity-75`}></span>
                              <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${style.badgeColor}`}></span>
                            </span>
                          )}
                        </strong>
                        <span className="text-[9px] text-[#969080] font-mono flex-shrink-0">{notif.time}</span>
                      </div>
                      <p className="text-[11px] text-[#302d25] mt-1 leading-relaxed">{notif.message}</p>
                      <span className="text-[9px] text-[#969080] mt-1.5 block text-right font-semibold italic group-hover:text-[#3f4b2d] transition-colors">Click to view →</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </section>

      {/* Winner Celebration Modal */}
      {showWinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border-2 border-[#3f4b2d] bg-[#fffdf8] p-6 shadow-2xl relative overflow-hidden text-center animate-fadeIn">
            <div className="absolute inset-0 bg-gradient-to-b from-soil/5 to-white pointer-events-none" />
            
            <CheckCircle className="mx-auto text-[#667449] mb-3 animate-bounce" size={44} />
            <h3 className="text-xl font-black text-[#3f4b2d] uppercase tracking-wide">🎉 CONGRATULATIONS</h3>
            <p className="text-sm font-bold text-[#302d25] mt-1">You Won The 1-Minute Auction Contract</p>
            
            <div className="mt-5 rounded-xl bg-stone-50 border border-[#ded7c7] p-4 space-y-2 text-xs font-mono text-left max-w-xs mx-auto">
              <div className="flex justify-between">
                <span className="text-[#969080]">Bundle ID:</span>
                <strong className="text-stone-800">#{selectedBundle?.id}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#969080]">Final Contract Value:</span>
                <strong className="text-[#667449] font-black">₹{winContractValue}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#969080]">Pickup Time:</span>
                <strong className="text-stone-800">Tomorrow 7:00 AM</strong>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={() => {
                  setShowWinModal(false);
                  router.push("/driver/trip");
                }}
                className="w-full focus-ring bg-[#3f4b2d] text-white py-2.5 text-xs font-bold rounded-lg hover:bg-[#3f4b2d]/95 transition-all uppercase tracking-wider"
              >
                Go to Active Trip
              </button>
              <button
                onClick={() => setShowWinModal(false)}
                className="w-full focus-ring border border-stone-300 bg-[#fffdf8] text-[#6d685c] py-2.5 text-xs font-bold rounded-lg hover:bg-stone-50 transition-all uppercase tracking-wider"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

