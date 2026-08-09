# PrimeWrap Custom App - Development Phases & Roadmap

This document breaks down the implementation of the PrimeWrap Shopify Custom App into 10 modular phases. Each phase is self-contained, testable, and directly maps to the client requirements outlined in [SPEC.md](file:///s:/PrimeWrap/KNOWLEDGE/SPEC.md) and [Primewrap Website.pdf](file:///s:/PrimeWrap/KNOWLEDGE/Primewrap%20Website.pdf).

---

## 🗺️ Phase Overview

```mermaid
graph TD
    P1[Phase 1: App Foundation & Architecture Setup] --> P2[Phase 2: Business Account & Staff Approval System]
    P2 --> P3[Phase 3: Customer-Specific & Contract Pricing Engine]
    P3 --> P4[Phase 4: Net-30 Credit & PO Upload System]
    P4 --> P5[Phase 5: Quote Management System]
    P5 --> P6[Phase 6: Tax Exemption & Multi-Address Manager]
    P6 --> P7[Phase 7: Customer Portal & Business Intelligence]
    P7 --> P8[Phase 8: Order Fulfillment & Local Delivery Operations]
    P8 --> P9[Phase 9: PrimeWrap Internal Admin & No-Code CMS]
    P9 --> P10[Phase 10: Theme App Extensions & E2E Verification]
```

---

### 📦 Phase 1: App Foundation & Architecture Setup
* **Goal**: Establish the base Shopify Custom App structure, database schemas, authentication, and API bridges.
* **Key Tasks**:
  - Initialize Shopify App CLI template (Node.js/Remix or Next.js embedded app).
  - Configure Prisma / PostgreSQL database for custom B2B models (Accounts, Quotes, POs, Contracts, Reports).
  - Setup Shopify GraphQL Admin API client & session storage.
  - Configure App Proxies for customer-facing storefront extensions.

---

### 👤 Phase 2: Business Account & Staff Approval Workflow
* **Goal**: Enable guest visitors to apply for a Business Account and provide PrimeWrap staff with an approval workflow.
* **Key Tasks**:
  - Storefront Business Account application form (Company name, FEIN, address, contacts, spend).
  - Admin Approval Dashboard: Pending applications, Approve / Decline actions, internal notes.
  - Webhooks & Transactional Email notifications (Welcome & Approval/Decline updates).
  - Customer account tag sync with Shopify (`b2b-approved`, `b2b-pending`).

---

### 💰 Phase 3: Customer-Specific & Contract Pricing Engine
* **Goal**: Dynamic pricing engine that hides bulk rates publicly and displays custom pricing upon login.
* **Key Tasks**:
  - DB Pricing Matrix: SKU-level custom pricing, tier discounts, contract expiration dates.
  - App Proxy / Theme App Block price resolver (overrides PDP and cart pricing for approved accounts).
  - Public hide logic: Pallet, truckload, and inventory quantities hidden behind "Request a Quote" CTAs.

---

### 📑 Phase 4: Net-30 Credit & PO Upload System
* **Goal**: Support business purchasing via Purchase Orders and Net-30 credit terms.
* **Key Tasks**:
  - Net-30 online credit application (trade references, bank references, monthly volume).
  - Secure PO file upload at checkout (PDF/Word/Image) linked to order records.
  - Checkout validation: Net-30 payment option available *only* for staff-approved accounts.

---

### 📋 Phase 5: Quote Management System
* **Goal**: Complete end-to-end quote lifecycle for bulk/pallet/custom inquiries.
* **Key Tasks**:
  - Multi-location Quote Requests (PDP button, Cart-to-Quote conversion, Portal form).
  - Internal Admin Quote Builder: Staff price quotes, LTL freight additions, valid-until expiration dates.
  - Customer Acceptance: 1-click "Accept Quote" button that moves items to cart with locked pricing.

---

### 📁 Phase 6: Tax Exemption & Multi-Address Manager
* **Goal**: Automate tax-exempt purchasing and multi-location shipping for corporate buyers.
* **Key Tasks**:
  - Tax exemption certificate upload & verification workflow.
  - Automatic sales tax removal on checkout for verified accounts.
  - Multi-location address manager with warehouse nicknames (e.g., *Detroit Warehouse*, *Chicago DC*).

---

### 📊 Phase 7: Customer Portal & Business Intelligence
* **Goal**: Deliver a high-value customer dashboard that drives repeat ordering.
* **Key Tasks**:
  - **"Your Business Snapshot"**: Monthly spend metrics, orders placed/delivered, top product, 1-click reorder.
  - **Saved Order Templates**: Custom reorder bundles (e.g., *Warehouse Monthly Order*).
  - **Quarterly Business Reports**: Q1–Q4 consolidated spend dashboards and downloadable PDF reports.
  - **Invoice Center**: Downloadable PDF invoices and payment status tracking.

---

### 🚚 Phase 8: Order Fulfillment & Local Delivery Operations
* **Goal**: Streamline internal warehouse fulfillment and local delivery logistics.
* **Key Tasks**:
  - Operational Order Lifecycle tracking (Pending, Picking, Packing, Ready to Ship, Shipped, Delivered).
  - Local Delivery Scheduling: Date picker, delivery instructions, and driver photo upload upon delivery.
  - Warehouse Pickup notifications and instructions.

---

### ⚙️ Phase 9: PrimeWrap Internal Admin & No-Code CMS
* **Goal**: Provide Keli & Jendry with an operational control center and no-code site manager.
* **Key Tasks**:
  - Daily Snapshot Widgets: Orders today, pending approvals, quote requests, revenue.
  - Customer Internal Notes & Task Follow-ups (reminders for quote follow-ups or contract renewals).
  - No-Code CMS: Editable homepage text, hero banners, featured categories without code changes.

---

### 🔗 Phase 10: Theme App Extensions & E2E Verification
* **Goal**: Connect all Custom App blocks to the main Shopify Theme and verify all business rules.
* **Key Tasks**:
  - Build Liquid Theme App Extensions and App Blocks for PDP, Cart, Header, and Account pages.
  - End-to-end user role testing (Guest vs Standard vs Business vs Contract).
  - Security audit, load testing, and production deployment.
