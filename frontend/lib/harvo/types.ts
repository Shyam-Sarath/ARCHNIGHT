export type LanguageCode = "en" | "ta" | "te" | "ml" | "hi";
export type UserRole = "farmer" | "driver" | "admin";

export type OrderStatus =
  | "placed" | "matching" | "bidding" | "assigned"
  | "pickup" | "transit" | "delivered";

export interface Order {
  id: string;
  crop: string;
  quantityKg: number;
  pickup: string;
  destination: string;
  dateLabel: string;
  status: OrderStatus;
  fare?: number;
}

export interface Driver {
  id: string;
  name: string;
  vehicle: string;
  capacityKg: number;
  availableKg: number;
  rating: number;
}

export interface Bid {
  id: string;
  orderId: string;
  driverId: string;
  amount: number;
  status: "pending" | "accepted" | "outbid";
}
