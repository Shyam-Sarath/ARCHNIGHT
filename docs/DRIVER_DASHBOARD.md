# 🚚 Driver / Transporter Dashboard Screen Specification

## 1. Overview & Target Audience
The **Driver Dashboard** serves vehicle owners, individual drivers (e.g., Tata Ace, Pickup truck operators), and logistics transporters. It enables drivers to register their vehicle profiles, view bundled crop orders, submit competitive trip bids, and manage live transit statuses on the go.

---

## 2. Key Features

| Feature Component | Description & Workflow |
| :--- | :--- |
| **Driver Profile Setup** | Profile management allowing drivers to update name, phone, vehicle number, license number, and vehicle model (e.g., Tata Ace, Bolero Maxi Truck). |
| **Reverse Auction Bidding Panel** | Displays open transport bundles, total cargo weight (kg), and routes (e.g., Melma to Koyambedu Mandi). Allows drivers to submit price bids with calculated reliability scores. |
| **Active Bids & Win Status** | Real-time list showing submitted bids, status (`Pending`, `Accepted`, `Outbid`), and payout estimates. |
| **Assigned Trips & Status Control** | Interactive controls enabling drivers to update booking statuses (`In Transit`, `Completed`) as cargo is picked up and delivered. |
| **Payload & Route Insights** | Clear breakdown of total weight capacity utilization, pickup village nodes, and final mandi destination. |

---

## 3. Design Principles & UX Strategy

* **Mobile-First & High Contrast:** Tailored for outdoor conditions under daylight with large text, high contrast borders, and touch-friendly controls.
* **Action-Oriented Workflow:** Focused on fast decision-making—bidding on available loads and updating delivery status with single-tap actions.
* **Driver Empowerment & Reliability:** Provides clear feedback on driver reliability scores to reward punctual, dependable transporters.

---

## 4. Color Palette & Design Tokens

```
Background:         #f7f4ee  (Warm Sand)
Primary Action:     #f6b44b  (Harvest Gold - Highlights Bidding & Financials)
Secondary Accent:   #2f7f8f  (River Teal - Navigation & Routes)
Verified / Badge:   #4f7d5a  (Field Green - Completed Trips & Ratings)
Text & Labels:      #312a24  (Dark Soil Brown)
Alerts / Danger:    #d44d3d  (Chilli Red)
Card Surfaces:      #ffffff  (White Cards with Panel Shadows)
```

---

## 5. UI Component Hierarchy

```
DriverDashboard (Root Grid)
 ├── Top Bar: Driver Profile Summary & Quick Stats
 ├── Left Column (Active Bidding & Trip Operations)
 │    ├── Driver Profile Form Card
 │    ├── Place Bid Form (Target Route & Vehicle Specs)
 │    └── Active Trips & Delivery Status Toggles (In Transit / Completed)
 └── Right Column (Bidding History & Earnings)
      ├── Submitted Bids List (StatusPills & Reliability Indicators)
      └── Vehicle Capacity Utilization Card
```
