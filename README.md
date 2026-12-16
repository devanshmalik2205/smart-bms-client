# Smart BMS — Smart Building Management System (Client)

A unified, multi-branch **Smart Building Management System** frontend built with **React 19**, **Vite**, and **Tailwind CSS v4**. Smart BMS consolidates facility operations, room booking, asset lifecycle tracking, utility analytics, smart parking, workforce management, security, AI-assisted ticketing, and real-time internal communication into a single role-based platform with full **Light & Dark Mode** support.

---

## Table of Contents

- [Project Background & Objectives](#project-background--objectives)
- [Core Modules](#core-modules)
- [Module Showcase](#module-showcase)
  - [1. Sign-In Portal](#1-sign-in-portal)
  - [2. Main Dashboard & Personalized Workspace](#2-main-dashboard--personalized-workspace)
  - [3. Organization & Branch Management](#3-organization--branch-management)
  - [4. Building & Room Management](#4-building--room-management)
  - [5. Asset Management](#5-asset-management)
  - [6. Utility Consumption Monitoring](#6-utility-consumption-monitoring)
  - [7. Operations & Support (Ticket Management System)](#7-operations--support-ticket-management-system)
  - [8. Organization Galaxy (Global Network Matrix)](#8-organization-galaxy-global-network-matrix)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)

---

## Project Background & Objectives

Managing buildings, assets, parking, maintenance, security, and workforce across multiple standalone systems leads to fragmented operations, siloed communication, and inefficient resource utilization.

**Smart BMS** addresses this by providing:
- **Centralized Multi-Branch Management** — Manage multiple organizations, regional branches, buildings, floors, and rooms from one unified interface.
- **Digitized Facility Operations** — QR-code room booking, barcode-tracked asset lifecycles, automated utility tracking, and smart parking reservations.
- **AI-Assisted Operations & Support** — Automatic ticket categorization, diagnostics, and live support team availability queues.
- **Role-Based Access Control (RBAC)** — Fine-grained module and feature visibility tailored to organizational roles (`PA`, `SA`, `CEO`, `HR`, `BM`, `MM`, `IT`, `DM`, `SM`, `SS`, `MS`, `EMP`).
- **Real-Time Analytics & Visualization** — Widget-based workspace, interactive charts, and an orbital Organization Galaxy hierarchy explorer.

---

## Core Modules

| Module | Key Capabilities |
| :--- | :--- |
| **Dashboard & Workspace** | Customizable pinned telemetry widgets, quick room scan, contacts directory, executive dashboards, and Organization Galaxy. |
| **Building & Facility** | Organization & branch hierarchy, building/floor/room management, QR-code room booking, barcode asset management, and utility consumption monitoring. |
| **Security & Access** | Access permission management, entry/exit access logging, and security incident management. |
| **Smart Parking** | Parking slot management, real-time slot availability, parking reservation system, and parking utilization analytics. |
| **Workforce Management** | Employee directory, attendance tracking, leave management, payroll management, and Role-Based Access Control (RBAC). |
| **Operations & Support** | Facility issue tracking, maintenance work orders, AI ticket classification & diagnostics, and live support availability queues. |
| **Communication & Knowledge Base** | Real-time internal & personal messaging (Socket.IO), notification center, and searchable knowledge base. |

---

## Module Showcase

### 1. Sign-In Portal

Secure authentication portal with JWT session handling, multi-tenant context initialization, and seamless Light & Dark Mode switching.

| Light Mode | Dark Mode |
| :---: | :---: |
| <img src="public/desciption/Smart_BMS_Devansh_Malik.png" alt="Sign-In Portal - Light Mode" width="100%" /> | <img src="public/desciption/Smart_BMS_Devansh_Malik%20(1).png" alt="Sign-In Portal - Dark Mode" width="100%" /> |

---

### 2. Main Dashboard & Personalized Workspace

Customizable widget-style workspace offering quick shortcuts to Organization Galaxy, Contacts, Quick Room Scan, Organization Overview, Active Departments, and Asset Summary.

| Light Mode | Dark Mode |
| :---: | :---: |
| <img src="public/desciption/Smart_BMS_Devansh_Malik%20(2).png" alt="Main Dashboard - Light Mode" width="100%" /> | <img src="public/desciption/Smart_BMS_Devansh_Malik%20(3).png" alt="Main Dashboard - Dark Mode" width="100%" /> |

---

### 3. Organization & Branch Management

Manage all registered organizations, map locations, and associated branch networks from a single centralized directory.

| Organization Hierarchy | Branch Network View |
| :---: | :---: |
| <img src="public/desciption/Smart_BMS_Devansh_Malik%20(4).png" alt="Organization Hierarchy - Light Mode" width="100%" /> | <img src="public/desciption/Smart_BMS_Devansh_Malik%20(5).png" alt="Branch Network View - Light Mode" width="100%" /> |

---

### 4. Building & Room Management

Navigate regional branches in the Operations Center and manage buildings, floors, and rooms with live availability schedules, instant room booking, and integrated QR code generation & camera scanning.

| Operations Center (Dark Mode) | Live Schedule & QR Room Booking (Light Mode) |
| :---: | :---: |
| <img src="public/desciption/Smart_BMS_Devansh_Malik%20(6).png" alt="Building Operations Center - Dark Mode" width="100%" /> | <img src="public/desciption/Smart_BMS_Devansh_Malik%20(7).png" alt="Room Schedule and QR Booking - Light Mode" width="100%" /> |

---

### 5. Asset Management

Track organizational equipment and employee-assigned assets using barcode tags, lifecycle statuses (*Active*, *Under Maintenance*, *Inactive/Disposed*), and activity logs.

| Asset Intelligence Overview (Light Mode) | Master Directory with Barcode Tags (Dark Mode) |
| :---: | :---: |
| <img src="public/desciption/Smart_BMS_Devansh_Malik%20(8).png" alt="Asset Intelligence - Light Mode" width="100%" /> | <img src="public/desciption/Smart_BMS_Devansh_Malik%20(9).png" alt="Asset Master Directory - Dark Mode" width="100%" /> |

---

### 6. Utility Consumption Monitoring

Monitor monthly electricity, water, gas, renewable energy, and CO2 emissions with sustainability scoring, historical consumption trends, and branch-by-branch expenditure rankings.

| Utility Intelligence Overview (Light Mode) | Historical Trend & Location Analytics (Dark Mode) |
| :---: | :---: |
| <img src="public/desciption/Smart_BMS_Devansh_Malik%20(10).png" alt="Utility Intelligence - Light Mode" width="100%" /> | <img src="public/desciption/Smart_BMS_Devansh_Malik%20(11).png" alt="Utility Historical Trend and Location Analytics - Dark Mode" width="100%" /> |

---

### 7. Operations & Support (Ticket Management System)

Raise, categorize, assign, and resolve facility and IT tickets through a Kanban workflow featuring AI ticket classification, AI diagnostics, and a dynamic Live Availability Queue for support teams.

| Maintenance Operations & Live Queue (Light Mode) | AI-Categorized Queue & Diagnostics (Dark Mode) |
| :---: | :---: |
| <img src="public/desciption/Smart_BMS_Devansh_Malik%20(12).png" alt="Ticket Management System - Light Mode" width="100%" /> | <img src="public/desciption/Smart_BMS_Devansh_Malik%20(13).png" alt="Ticket Management AI Diagnostics - Dark Mode" width="100%" /> |

---

### 8. Organization Galaxy (Global Network Matrix)

Explore your entire organization in an interactive orbital hierarchy view with zoom/pan controls and instant Personnel Telemetry cards for direct contact routing and messaging.

| Global Network Matrix (Light Mode) | Orbital View & Personnel Telemetry (Dark Mode) |
| :---: | :---: |
| <img src="public/desciption/Smart_BMS_Devansh_Malik%20(14).png" alt="Organization Galaxy - Light Mode" width="100%" /> | <img src="public/desciption/Smart_BMS_Devansh_Malik%20(15).png" alt="Organization Galaxy Personnel Telemetry - Dark Mode" width="100%" /> |

---

## Tech Stack

- **Framework:** [React 19](https://react.dev/) + [Vite 8](https://vite.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`)
- **Animations & 3D:** [Framer Motion](https://www.framer.com/motion/), [Three.js](https://threejs.org/), `@react-three/fiber`, `@react-three/drei`
- **Data Visualization:** [Recharts](https://recharts.org/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Networking & Real-Time:** [Axios](https://axios-http.com/) (with JWT & multi-tenancy interceptors), [Socket.IO Client](https://socket.io/)

---

## Project Structure

```text
smart-bms-client/
├── public/
│   └── desciption/                 # Application showcase screenshots
├── src/
│   ├── assets/                     # SVGs and static UI graphics
│   ├── components/
│   │   ├── common/                 # Shared UI controls (GlassDatePicker, GlassTimePicker)
│   │   ├── AccessLogging.jsx
│   │   ├── AccessPermissionManagement.jsx
│   │   ├── AssetManagement.jsx
│   │   ├── AttendanceManagement.jsx
│   │   ├── BuildingManagement.jsx
│   │   ├── EmployeeManagement.jsx
│   │   ├── KnowledgeBase.jsx
│   │   ├── LeaveManagement.jsx
│   │   ├── MessagingSystem.jsx
│   │   ├── NotificationCenter.jsx
│   │   ├── OrganizationGalaxy.jsx
│   │   ├── OrganizationManagement.jsx
│   │   ├── ParkingUtilizationAnalytics.jsx
│   │   ├── PayrollManagement.jsx
│   │   ├── RoleBasedAccessControl.jsx
│   │   ├── SecurityIncidentManagement.jsx
│   │   ├── SmartParkingManagement.jsx
│   │   ├── TicketManagement.jsx
│   │   └── UtilityConsumption.jsx
│   ├── config/
│   │   └── workforceConfig.js      # Dynamic workforce RBAC permissions
│   ├── context/
│   │   └── BranchContext.jsx       # Multi-branch selection context
│   ├── services/
│   │   ├── api.js                  # API service helpers
│   │   └── apiClient.js            # Axios client with JWT & tenant headers
│   ├── App.jsx                     # Main application shell, routing & dashboard
│   ├── index.css                   # Global styles & Tailwind entry
│   └── main.jsx                    # React root entry point
├── index.html
├── package.json
└── vite.config.js
```

---

## Getting Started

### Prerequisites

- **Node.js** `v18+` (recommended `v20+`)
- **npm** `v9+`
- Running instance of the **Smart BMS Backend API**

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd smart-bms-client
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env` file in the project root (or update the existing one) and point `VITE_API_BASE_URL` to your Smart BMS API server:
   ```env
   VITE_API_BASE_URL=http://localhost:5000
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server with Hot Module Replacement (HMR). |
| `npm run build` | Builds the production bundle into `dist/`. |
| `npm run preview` | Locally previews the production build. |
| `npm run lint` | Runs ESLint across the codebase. |
