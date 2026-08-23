# 🌾 Farmer Dashboard Screen Specification

## 1. Overview & Target Audience
The **Farmer Dashboard** is designed specifically for smallholder farmers and rural agricultural producers. Its main objective is to provide an accessible, low-friction interface for booking crop transportation, tracking shared logistics, viewing transparent cost savings, and interacting via voice notes in regional languages.

---

## 2. Key Features

| Feature Component | Description & Workflow |
| :--- | :--- |
| **Create Booking Form** | Direct input form allowing farmers to submit crop type (e.g., Tomato, Paddy), total weight in kg, and village location for transport scheduling. |
| **Voice Call AI Helpline Simulator** | Interactive simulator replicating a regional language IVR phone call. Automatically transcribes audio and uses **Gemini AI** to extract structured order payload (Crop, Weight, Village). |
| **My Orders Table** | Real-time table displaying current bookings, crop details, village origin, weight, driver assignment status, pickup time window, and estimated earnings. |
| **Logistics Savings Analytics Panel** | Visual comparison chart contrasting solo transport costs vs. **KrishiBundle** shared pooling, highlighting savings percentage (~45%) and CO₂ emissions reduced. |
| **Active Trip Tracking Card** | Status tracking card displaying step-by-step progress for assigned drivers and active transport dispatches. |

---

## 3. Design Principles & UX Strategy

* **High Accessibility & Low Friction:** Minimal text entry required. Direct inputs are backed by an automated voice-first helpline for low-tech literacy users.
* **Earthy Reassurance & Trust:** Built with warm, familiar color tones to create an organic, reliable feeling for agricultural users.
* **Immediate Financial Transparency:** Clear visual callouts of cost savings and earnings build immediate trust in shared pooling.
* **Responsive Grid Layout:** Adapts seamlessly from mobile screens used in the field to desktop screens.

---

## 4. Color Palette & Design Tokens

```
Background:         #f7f4ee  (Warm Sand / Off-White)
Text & Headers:     #312a24  (Dark Soil Brown)
Primary Accent:     #4f7d5a  (Field Green - Agriculture & Growth)
Secondary Highlight:#2f7f8f  (River Teal - Logistics & Focus)
Warning / Pending:  #f6b44b  (Harvest Gold)
Error / Alerts:     #d44d3d  (Chilli Red)
Card Containers:    #ffffff  (Pure White with 0 18px 55px rgba(49, 42, 36, 0.10) panel shadow)
```

---

## 5. UI Component Hierarchy

```
FarmerDashboard (Root Grid)
 ├── Left Column (Main Workflows)
 │    ├── Create Booking Form Section
 │    ├── VoiceCallSimulator Component (Gemini AI Speech-to-Order)
 │    └── My Orders Table (StatusPill Integration)
 └── Right Column (Insights & Active Status)
      ├── Active Driver & Trip Status Card
      └── SavingsPanel Component (Cost & CO2 Reduction Metrics)
```
