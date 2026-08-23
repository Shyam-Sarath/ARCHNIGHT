# 🛡️ Admin & Dispatch Center Dashboard Screen Specification

## 1. Overview & Target Audience
The **Admin Dashboard** is the command center for mandi logistics coordinators, dispatch operators, and platform managers. It provides unified real-time oversight of AI voice order extractions, human-in-the-loop verification, vehicle pooling, reverse auction management, live tactical route maps, and operational event logs.

---

## 2. Key Features

| Feature Component | Description & Workflow |
| :--- | :--- |
| **System Key Performance Metrics** | Top summary grid displaying **Total Active Bookings**, **Assigned Vehicles**, **Total Logistics Revenue**, **AI Voice Confidence Score**, and **Pending Manual Reviews**. |
| **Tactical Logistics Map** | Interactive geospatial map visualizer (`TacticalMap`) displaying village origin clusters, route consolidation nodes, active driver positions, and mandi destinations. |
| **Human-in-the-Loop AI Order Verification** | Highlights voice orders requiring review (`review_required: true`), allowing admins to trigger an in-line editing modal to correct crop type, weight, or village before final confirmation. |
| **Reverse Auction & Driver Assignment Panel** | View driver bids for consolidated crop bundles, compare driver reliability ratings, and assign winning drivers to routes. |
| **Live Operations Timeline** | Real-time event log tracking system actions: IVR calls received, Gemini AI extraction completion, bundle generation, driver assignment, and booking verification. |
| **Cooperative Savings Analytics** | Aggregate system-wide savings panel tracking cumulative cost reductions and carbon emission savings. |

---

## 3. Design Principles & UX Strategy

* **High Information Density & Control:** Structured multi-column dashboard grid providing complete situational awareness at a glance without clutter.
* **Human-in-the-Loop Safety First:** Visual hierarchy uses high-visibility warning colors (`Chilli Red` and `Harvest Gold`) to bring immediate attention to items requiring admin intervention.
* **Real-Time Responsiveness:** Dynamic updates feed the operations timeline and update order statuses immediately upon administrative actions.

---

## 4. Color Palette & Design Tokens

```
Background:           #f7f4ee  (Warm Sand)
Primary Headers/Text: #312a24  (Dark Soil Brown)
Tech & Map Accent:    #2f7f8f  (River Teal - Tactical Operations & Data)
Verified / Success:   #4f7d5a  (Field Green - Confirmed Status)
Review Needed Alert:  #d44d3d  (Chilli Red - High Priority Action)
Auction & Highlights: #f6b44b  (Harvest Gold - Bidding & Revenue Metrics)
Panel Containers:     #ffffff  (White Panel Containers with Elevated Shadows)
```

---

## 5. UI Component Hierarchy

```
AdminDashboard (Root Grid)
 ├── Top Metrics Bar (MetricCard Grid: Bookings, Drivers, Revenue, AI Accuracy)
 ├── Main Operations Section
 │    ├── TacticalMap Component (Geospatial Clustering & Route Visualizer)
 │    └── Live Operations Timeline (Real-Time System Log Feed)
 ├── Logistics Management & AI Verification
 │    ├── Orders Table with In-Line Edit Modal (Human-in-the-Loop AI Correction)
 │    └── AuctionPanel Component (Reverse Bidding & Driver Assignment)
 └── System Analytics
      └── SavingsPanel Component (System-Wide Savings & Environmental Impact)
```
