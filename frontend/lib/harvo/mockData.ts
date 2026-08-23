import type { Bid, Driver, Order } from "./types";

export const mockOrders: Order[] = [
  {
    id: "HV-1024",
    crop: "Tomato",
    quantityKg: 250,
    pickup: "Village X",
    destination: "Koyambedu Market",
    dateLabel: "Tomorrow · 6:30 AM",
    status: "bidding",
    fare: 400
  },
  {
    id: "HV-1023",
    crop: "Paddy",
    quantityKg: 1200,
    pickup: "Village Y",
    destination: "Chengalpattu Market",
    dateLabel: "Today · 4:00 PM",
    status: "transit"
  }
];

export const mockDrivers: Driver[] = [
  { id: "D01", name: "Ravi", vehicle: "Mini Goods Truck", capacityKg: 1000, availableKg: 380, rating: 4.8 },
  { id: "D02", name: "Arun", vehicle: "Pickup", capacityKg: 750, availableKg: 420, rating: 4.7 }
];

export const mockBids: Bid[] = [
  { id: "B01", orderId: "HV-1024", driverId: "D01", amount: 380, status: "pending" },
  { id: "B02", orderId: "HV-1024", driverId: "D02", amount: 420, status: "pending" }
];
+