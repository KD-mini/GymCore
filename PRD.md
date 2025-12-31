# Product Requirements Document (PRD): GymFlow SaaS

| Metadata | Details |
| :--- | :--- |
| **Project Name** | GymFlow (SaaS Platform) |
| **Version** | 1.1 (Updated) |
| **Status** | 🟢 Approved / In Development |
| **Target Audience** | Small-to-Medium Gyms (200-500 members) |
| **Tech Stack** | Next.js, Capacitor, Supabase, Clerk |

---

## 1. Executive Summary
**GymFlow** is a multi-tenant SaaS platform designed to modernize gym management. It solves the problem of disjointed admin tools and poor member experiences by offering a unified ecosystem:
1.  **For Gym Owners (Web Portal):** A powerful, centralized dashboard to manage revenue, subscriptions, and live floor traffic.
2.  **For Members (Mobile App):** A dedicated mobile experience (via Capacitor) for seamless QR-based check-ins, payment tracking, and attendance visualization.

**Core Value Proposition:** "Run your gym from anywhere; allow members to check in with just their phone."

---

## 2. User Personas

### 👤 A. The Gym Owner (Admin)
* **Access Point:** Web Dashboard (Desktop/Tablet).
* **Goal:** Automate fee collection and get a "God Mode" view of the gym floor.
* **Key Feature:** Print a static QR code to stick on the front desk.

### 👤 B. The Member (End User)
* **Access Point:** Mobile App (iOS/Android).
* **Goal:** Fast entry (scan & go) and viewing consistency streaks.
* **Key Feature:** Scanning the desk QR to clock in and clock out.

---

## 3. Functional Requirements

### 3.1 Authentication & Separated Login Flows
The system will distinguish between users based on their entry point.

* **Gym Admin Login (Web):**
    * **URL:** `admin.gymflow.app/login`
    * **Method:** Email/Password or Social Login (Google).
    * **Post-Login:** Redirected to the **Admin Dashboard** containing financial data and member lists.
* **Member Login (Mobile App):**
    * **Interface:** A dedicated mobile login screen branded for the member.
    * **Method:** Mobile Number (OTP) or Email Magic Link (Passwordless for speed).
    * **Post-Login:** Redirected to the **Member Home Screen** (Scan button & Stats).
    * *Security Note:* Members cannot access Admin routes even if they try; Role-Based Access Control (RBAC) prevents this.

### 3.2 Gym Admin Dashboard (Web View)
* **Static QR Code Generator:**
    * Admin navigates to "Settings" -> "Access Control".
    * System generates a unique, static QR code (e.g., containing `gym_id` payload).
    * **Action:** "Print PDF" button to stick this code at the reception desk.
* **Live Metrics:** Real-time counter of "Members Currently in Gym" (calculated via Check-In minus Check-Out logs).
* **Revenue Hub:**
    * List of members with "Due Payments" (visualized with Red Flags).
    * Monthly Revenue Graph.
* **Member Management:**
    * CRUD (Create, Read, Update, Delete) Member profiles.
    * Quick Actions: "Freeze Membership", "Renew Subscription".

### 3.3 Member Mobile App (Capacitor Wrapper)
* **Smart QR Scanner (Entry/Exit Logic):**
    * **Action:** Member taps generic "Scan" button on Home Screen.
    * **Logic:**
        1.  App reads the Static Desk QR.
        2.  System checks: *Does this user have an active "Open" session?*
        3.  **If NO:** Log as **ENTRY** (Start Timer).
        4.  **If YES:** Log as **EXIT** (Stop Timer & Calculate Duration).
    * **Feedback:** Screen flashes GREEN (Entry) or BLUE (Exit).
* **Interactive Calendar UI:**
    * **View:** Monthly Calendar component (e.g., `react-calendar` or custom Shadcn UI).
    * **Visuals:**
        * 🟢 Green Dot: Attended.
        * ⚪ Grey Dot: Rest Day.
        * 🔴 Red Dot: Missed/Absent (optional).
    * **Details:** Tapping a date shows "Entry: 6:00 PM - Exit: 7:15 PM".
* **Home Screen Dashboard:**
    * **Subscription Health Bar:** Visual progress bar (Green/Orange/Red) indicating days remaining.

---

## 4. Technical Architecture



| Component | Tech Choice | Justification |
| :--- | :--- | :--- |
| **Frontend Framework** | **Next.js 14** | Best-in-class performance, SSR for Admin dashboard. |
| **Mobile Wrapper** | **Capacitor** | Converts Next.js member views into Native Android/iOS apps. |
| **Styling** | **Tailwind + Shadcn/UI** | Rapid development of "Interactive" components. |
| **Database** | **Supabase (PostgreSQL)** | Relational data integrity; Row Level Security (RLS) is mandatory for SaaS. |
| **Authentication** | **Clerk** | Handles multi-tenant organizations complexity out of the box. |

---

## 5. Database Schema (Updated for Logic)

### `access_logs`
*Tracks the specific timing of gym usage.*
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key |
| `profile_id` | UUID | Who scanned? |
| `tenant_id` | UUID | Which gym? |
| `entry_time` | Timestamp | Created when first scan happens. |
| `exit_time` | Timestamp | **Nullable.** Updated when second scan happens. |
| `status` | String | `open` (currently in gym) or `closed` (workout finished). |

---

## 6. Development Roadmap

* **Phase 1 (Setup):** Repository initialization, Supabase connection, Clerk Auth setup (configure separate login flows).
* **Phase 2 (Admin Core):** Dashboard development, Generate Printable QR Code feature.
* **Phase 3 (Mobile Core):** Capacitor setup, Calendar UI implementation, "Toggle" Logic for Entry/Exit scanning.
* **Phase 4 (Polish):** UI Interactions, Notifications, Deployment.