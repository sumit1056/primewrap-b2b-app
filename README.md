# PrimeWrap B2B Custom Shopify Application & Knowledge Base

Official custom B2B application and enterprise packaging management suite for **PrimeWrap** (Metro Detroit, MI).

## 🚀 Overview

This repository contains both the full Shopify App source code (`primewrap-app`) and comprehensive project documentation (`KNOWLEDGE/`).

### 📦 Repository Structure

```
PrimeWrap/
├── KNOWLEDGE/                               # Documentation & Admin Setup Manuals
│   ├── SHOPIFY_ADMIN_SETTINGS_CHECKLIST.md  # Pending & Confirmed Admin Configurations
│   └── AUDIT_LOG.md                         # Roadmap Execution History (Phases 1-10)
└── primewrap-app/                           # Embedded Shopify App (React Router v7 + Prisma + GraphQL)
    ├── app/                                 # App Proxy endpoints & Embedded Admin Dashboard
    ├── prisma/                              # B2B Database Schema (Accounts, Quotes, POs, Tax, Analytics)
    └── shopify.app.toml                     # Shopify App Configuration
```

## ✨ Key Features (Phases 1 - 10)

1. **B2B Account Management**: Registration portal, Tax ID verification, and tiered approval workflow (Tier 1 Gold, Tier 2 Platinum, Tier 3 Diamond).
2. **Dynamic Wholesale Pricing**: SKU-level price overrides, bulk volume brackets, and public quote CTAs for pallet/bulk quantities.
3. **Net-30 Credit & Terms**: Credit application workflow, internal review notes, and trade reference logging.
4. **Custom Quote Builder**: Admin quote creation, native Shopify Draft Order generation, and 100% native Shopify invoice email dispatch.
5. **PO Upload & Verification**: Digital PO attachment, order pairing, and validation dashboard.
6. **Tax Exemption Management**: State resale certificate upload, expiration tracking, and $0 tax syncing with Shopify Customers.
7. **Wholesale Logistics & Fulfillment**: Metro Detroit local delivery zone check ($500+ free), LTL pallet freight ($1,500+ free), and native GraphQL `fulfillmentCreateV2` integration.
8. **Customer B2B Portal**: Re-order templates, quote approval interface, PO tracking, and address book management.
9. **CMS & Announcement Bar**: Storefront announcement bar and admin settings interface.
10. **B2B Executive Analytics**: B2B revenue tracking, wholesale order breakdown, quote conversion rates, and audit logs.

## 🛠️ Tech Stack

- **Framework**: Remix / React Router v7 (Shopify App Template)
- **Database**: SQLite with Prisma ORM
- **API Integration**: Shopify GraphQL Admin API & App Proxy REST API
- **Design System**: Tailored B2B Design Tokens & Polaris Layout Components

---
*Built with excellence for PrimeWrap.*
