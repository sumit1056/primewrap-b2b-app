# Shopify Admin Settings & Configuration Checklist

This document tracks all manual Shopify Admin settings, store configurations, and permissions required across all 10 phases of the **PrimeWrap Website 2.0** build. Each item is marked as `[ ] Pending Confirmation` until confirmed by the team.

---

## 📌 Phase-by-Phase Admin Settings

### 📦 Phase 1: App Foundation & API Scopes
- [ ] **Pending Confirmation** — **Link App Scopes**: Run `npx shopify app dev` in `s:\PrimeWrap\primewrap-app` to grant Admin API access scopes (`read_customers, write_customers, read_orders, write_orders, read_products, read_draft_orders, write_draft_orders, read_price_rules, write_price_rules`) on `primewrap-test-store`.

---

### 👤 Phase 2: Business Accounts & Customer Tagging
- [ ] **Pending Confirmation** — **Enable Customer Accounts**: Go to **Shopify Admin → Settings → Customer accounts**. Set to **Show login link in header and at checkout** (Classic or New Customer Accounts).
- [ ] **Pending Confirmation** — **Mandatory Registration at Checkout**: In **Shopify Admin → Settings → Checkout**, ensure **Require customer to log in before checkout** is enabled (Guest checkout disabled per Rule 1).

---

### 💰 Phase 3: Customer Pricing & Bulk Rate Rules
- [ ] **Pending Confirmation** — **SKU Standardization**: Ensure all products in **Shopify Admin → Products** have unique, standardized SKUs (e.g. `SF-181580`) so the Custom App pricing matrix can resolve custom rates.

---

### 📑 Phase 4: Net-30 Credit & PO Upload System
- [ ] **Pending Confirmation** — **Manual Payment Method for Net-30 / PO**: Go to **Shopify Admin → Settings → Payments → Manual payment methods**. Add a custom payment method named `Net-30 / Purchase Order` with instructions *"For approved PrimeWrap Business Accounts only"*.

---

### 📋 Phase 5: Quote Management & Native Emails
- [ ] **Pending Confirmation** — **Draft Order Invoice Email Template**: Go to **Shopify Admin → Settings → Notifications → Draft orders**. Verify **Draft order invoice** is active and customize branding/logo if needed.

---

### 📁 Phase 6: Tax Exemption & Multi-Address Manager
- [ ] **Pending Confirmation** — **State Tax Setup**: Go to **Shopify Admin → Settings → Taxes and duties**. Ensure default US tax (e.g. Michigan 6%) is configured and active.
- [ ] **Pending Confirmation** — **Customer Tax Exemption Settings**: Verify customer tax-exempt status field is accessible under **Shopify Admin → Customers → [Select Customer] → Tax exemptions**.
- [ ] **Pending Confirmation** — **Shipping Locations Setup**: Go to **Shopify Admin → Settings → Locations**. Add Primary Warehouse (*Taylor, Michigan*).

---

### 📊 Phase 7: Customer Portal & Business Intelligence
- [ ] **Pending Confirmation** — **Invoice & Order Access**: Ensure customer order history permissions allow logged-in customers to view past orders and download PDF invoices.

---

### 🚚 Phase 8: Order Fulfillment & Local Delivery Logistics
- [ ] **Pending Confirmation** — **Local Delivery Enablement**: Go to **Shopify Admin → Settings → Shipping and delivery → Local delivery**. Select Taylor warehouse and check **Offers local delivery** (define delivery radius/ZIP codes).
- [ ] **Pending Confirmation** — **Local Pickup Enablement**: Go to **Shopify Admin → Settings → Shipping and delivery → Local pickup**. Select Taylor warehouse and check **Offers local pickup** with pickup instructions.

---

### ⚙️ Phase 9: PrimeWrap Internal Admin & No-Code CMS
- [ ] **Pending Confirmation** — **Staff Account Permissions**: In **Shopify Admin → Settings → Users and permissions**, ensure staff accounts exist for Keli & Jendry with access to Apps and Orders.

---

### 🔗 Phase 10: Storefront Theme App Extensions
- [ ] **Pending Confirmation** — **Theme App Block Activation**: In **Shopify Admin → Online Store → Themes → Customize**, enable PrimeWrap App Blocks on Product Detail Page (PDP), Cart, and Customer Account templates.
