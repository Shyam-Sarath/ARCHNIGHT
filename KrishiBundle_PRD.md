# Product Requirements Document (PRD)

**Project:** KrishiBundle (Working Title)  
**Version:** 1.0  
**Type:** MVP PRD  
**Objective:** Build a software platform that enables multiple small farmers to share transportation by intelligently bundling compatible crop shipments, optimizing vehicle utilization, and providing transparent logistics pricing through a driver marketplace.

---

## 1. Problem Statement

Small-scale farmers often produce quantities that are insufficient to fill an entire transport vehicle. Consequently, they are forced to either:

* Pay disproportionately high transportation charges.
* Depend on larger farmers or intermediaries.
* Delay transportation, leading to post-harvest losses and reduced profits.

At the same time, many transport vehicles return from villages with unused capacity after delivering agricultural supplies, resulting in wasted logistics resources.

**KrishiBundle** aims to bridge this gap by creating a shared agricultural logistics platform that bundles compatible shipments from multiple farmers and matches them with suitable transport vehicles.

---

## 2. Product Vision

To become the digital logistics marketplace for small farmers by maximizing vehicle utilization, reducing logistics costs, minimizing post-harvest losses, and enabling transparent transportation through AI-assisted bundling and driver bidding.

---

## 3. Target Users

### Primary Users
* Small and marginal farmers
* Truck and mini-truck owners
* Agricultural transport providers

### Secondary Users
* Platform administrators
* Agricultural cooperatives
* Farmer Producer Organizations (FPOs)

---

## 4. Core Workflow

```text
Farmer
  ↓
Voice Call / Website
  ↓
Speech → Structured Request
  ↓
Admin Verification
  ↓
Bundle Engine
  ↓
Crop Compatibility Engine
  ↓
Route Optimization
  ↓
Eligible Drivers
  ↓
Driver Marketplace (Bidding)
  ↓
Farmer Notification (SMS)
  ↓
Accept / Reject
  ↓
Trip Confirmation
```

---

## MODULE 1 — FARMER PORTAL

### Objective
Allow farmers to create transportation requests, monitor shipment status, and receive transportation offers without requiring technical knowledge.

### Dashboard Displays
* Welcome message
* Current shipment status
* Active transport requests
* Previous shipments
* Estimated savings
* Notifications

### Features

#### 1. Register/Login
* **Fields:**
  * Name
  * Mobile Number
  * Village
  * District
  * State
  * Preferred Language

#### 2. Create Shipment Request
* **Farmer can submit:**
  * Crop Type
  * Quantity
  * Pickup Location
  * Destination Market
  * Pickup Date
  * Preferred Pickup Time
* **Submission methods:**
  * Voice Call (Primary)
  * Website (Secondary)

#### 3. Shipment Status
* **Possible Statuses:**
  * Pending Verification
  * Verified
  * Waiting for Bundle
  * Driver Bidding
  * Offer Available
  * Accepted
  * Rejected
  * Completed

#### 4. Transport Offers
* **Each offer displays:**
  * Driver Name
  * Driver Rating
  * Vehicle Type
  * Total Cost
  * Cost Per Farmer
  * Estimated Pickup Time
  * Estimated Delivery Time
* **Actions:**
  * Accept Offer
  * Reject Offer

#### 5. Notifications
* **Farmer receives:**
  * Order Created
  * Order Verified
  * Driver Assigned
  * New Bid Available
  * Shipment Started
  * Shipment Delivered

#### 6. Shipment History
* **Displays:**
  * Crop
  * Quantity
  * Driver
  * Transport Cost
  * Savings
  * Delivery Date

### Farmer Dashboard Components
* Sidebar
* Shipment Cards
* Timeline
* Notifications
* Map
* Recent Activity

---

## MODULE 2 — DRIVER PORTAL

### Objective
Enable transport providers to view suitable transport requests, bid for bundled shipments, and manage deliveries efficiently.

### Dashboard Displays
* Available Bundles
* Assigned Trips
* Vehicle Utilization
* Earnings
* Ratings
* Notifications

### Features

#### 1. Register/Login
* **Fields:**
  * Driver Name
  * Phone Number
  * Vehicle Number
  * License Number
  * Vehicle Type
  * Maximum Capacity
  * Operating Districts

#### 2. Vehicle Management
* **Driver can update:**
  * Capacity
  * Current Location
  * Vehicle Availability
  * Preferred Routes

#### 3. Available Bundle Requests
* **Each bundle displays:**
  * Pickup Locations
  * Number of Farmers
  * Crop Types
  * Total Weight
  * Destination
  * Estimated Distance
  * Route Map
* **Actions:**
  * View Details
  * Place Bid
  * Ignore Request

#### 4. Driver Bidding
* **Driver enters:**
  * Bid Amount
  * Estimated Pickup Time
  * Additional Notes
* **Platform displays:**
  * Suggested Fair Price
  * Estimated Fuel Cost
  * Route Deviation

#### 5. Active Trips
* **Displays:**
  * Pickup Sequence
  * Farmers List
  * Route Navigation
  * Delivery Status
* **Actions:**
  * Start Trip
  * Pickup Confirmed
  * Delivery Confirmed

#### 6. Earnings
* **Displays:**
  * Daily Earnings
  * Weekly Earnings
  * Completed Trips
  * Vehicle Utilization Percentage

### Driver Dashboard Components
* Earnings Cards
* Route Map
* Bundle List
* Trip Timeline
* Notifications

---

## MODULE 3 — ADMIN PORTAL

### Objective
Provide complete operational control over farmer requests, AI allocation, driver management, and platform analytics.

### Dashboard Displays
* Total Farmers
* Total Drivers
* Active Bundles
* Pending Requests
* Active Trips
* Daily Revenue
* Platform Analytics

### Features

#### 1. Farmer Request Review
* **Incoming requests display:**
  * Farmer Details
  * Crop Type
  * Quantity
  * Pickup Location
  * Destination
* **Actions:**
  * Approve
  * Edit
  * Reject
* **Purpose:** Prevent incorrect AI interpretation or farmer input mistakes.

#### 2. Bundle Engine
* **Admin can:**
  * View Suggested Bundles
  * Modify Bundle
  * Merge Bundles
  * Split Bundles
* **Bundle Factors:**
  * Crop Compatibility
  * Quantity
  * Distance
  * Destination
  * Vehicle Capacity

#### 3. Crop Compatibility Engine
* **Displays:**
  * **Compatible:** Example: Tomato + Brinjal
  * **Moderately Compatible:** Example: Tomato + Onion
  * **Not Compatible:** Example: Banana + Ethylene Sensitive Crops
* **Risk Score:**
  * Low
  * Medium
  * High
* *Admin can override recommendations.*

#### 4. Driver Allocation
* **Displays:** Eligible Drivers sorted by:
  * Capacity
  * Distance
  * Rating
  * Route Similarity
* **Actions:**
  * Notify Drivers
  * Assign Driver
  * Cancel Assignment

#### 5. Driver Bidding Panel
* **Displays:**
  * Driver List
  * Bid Amount
  * Rating
  * Estimated Pickup
  * Estimated Route
* **Admin can:**
  * Approve Bid
  * Reject Bid
  * Recommend Best Driver

#### 6. SMS Management
* **Send:**
  * Order Confirmation
  * Driver Details
  * Pickup Reminder
  * Delivery Confirmation

#### 7. Voice Bot Management
* **Configure Supported Languages:**
  * Tamil
  * Telugu
  * Malayalam
  * Hindi
* **Future Languages:**
  * Kannada
  * Marathi

#### 8. User Management
* **Manage:**
  * Farmers
  * Drivers
  * Admins
* **Actions:**
  * Edit
  * Suspend
  * Verify

#### 9. Analytics
* **Charts:**
  * Daily Shipments
  * Bundled Shipments
  * Transport Savings
  * Vehicle Utilization
  * Driver Performance
  * Farmer Growth

### Admin Dashboard Components
* Analytics Charts
* Maps
* Tables
* Bundle Review Panel
* Driver Marketplace
* Notification Center

---

## AI COMPONENTS

### Voice Processing
* **Input:** Farmer Voice
* **Output:** Structured Request

### Bundle Engine
* **Groups farmers using:**
  * Crop Type
  * Destination
  * Pickup Radius
  * Quantity
  * Pickup Date
* **Output:** Bundle Proposal

### Crop Compatibility Engine
* **Factors:**
  * Temperature
  * Humidity
  * Ethylene Sensitivity
  * Physical Damage Risk
  * Packaging
* **Output:** Compatibility Score

### Route Optimization Engine
* **Inputs:**
  * Pickup Locations
  * Destination
  * Vehicle Capacity
* **Outputs:**
  * Pickup Order
  * Distance
  * Estimated Time
  * Suggested Cost

### Driver Marketplace
* **Calculates:**
  * Fair Price Range
  * Route Deviation
  * Fuel Cost
  * Driver Rating
* *Allows eligible drivers to bid.*

### SMS Notifications
* **Farmer receives:**
  * Request Submitted
  * Request Verified
  * Driver Assigned
  * Bid Available
  * Shipment Started
  * Shipment Delivered
* **Driver receives:**
  * New Bundle Available
  * Bid Accepted
  * Pickup Reminder

---

## Scope & Metrics

### MVP Scope (Included)
* Farmer Dashboard
* Driver Dashboard
* Admin Dashboard
* Voice Request Integration
* Admin Verification
* Bundle Engine
* Driver Marketplace
* SMS Notifications
* Route Visualization
* Crop Compatibility Rules

### Future Scope
* GPS Live Tracking
* IoT Temperature Monitoring
* AI Route Prediction
* Digital Payments
* Cold Storage Integration
* Government Scheme Integration
* FPO Collaboration
* Carbon Footprint Analytics
* Predictive Demand Forecasting

### Success Metrics
* Reduction in transportation cost per farmer.
* Increase in average vehicle utilization.
* Number of successful bundled shipments.
* Reduction in empty return trips.
* Farmer adoption and repeat usage.
* Driver participation rate.
* Average shipment confirmation time.

### MVP Deliverables
* Farmer Portal
* Driver Portal
* Admin Portal
* Voice-based Request System
* Bundle Recommendation Engine
* Driver Bidding System
* SMS Notification Service
* Route Optimization Dashboard

---

## Product Summary

**KrishiBundle** is an AI-assisted agricultural logistics marketplace that enables multiple small farmers to share transportation by intelligently bundling compatible shipments, optimizing unused vehicle capacity, and connecting eligible drivers through a transparent bidding system. 

By combining multilingual voice interactions, human-assisted verification, route optimization, crop compatibility analysis, and a driver marketplace, the platform aims to reduce logistics costs, minimize post-harvest losses, and improve transportation accessibility for small-scale farmers.
