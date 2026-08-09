# Core Memories & Architecture Rules

## Critical Guidelines
- **Workspace Scope Boundary**: Stay STRICTLY within `s:/PrimeWrap`. Never read, list, or modify files outside `s:/PrimeWrap`.
- **Scope-Guard Protocol**: Always verify incoming requirements against `KNOWLEDGE/SPEC.md` prior to execution.
- **Audit Tracking**: Record major architectural choices and scope updates in `KNOWLEDGE/AUDIT_LOG.md`.

## Team Structure & Development Division
- **Design & Theme Team**: Responsible for the frontend Shopify Theme, visual design, storefront layouts, and CSS.
- **Our Focus (Custom App Development)**: Located in [primewrap-app](file:///s:/PrimeWrap/primewrap-app). Responsible for building the **Shopify Custom App** (backend logic, GraphQL APIs, database, and embedded admin/customer features) powering:

  1. Business Account Applications & Approval Workflow
  2. Customer-Specific & Contract Pricing Management
  3. Net-30 Credit Applications & Verification
  4. Purchase Order (PO) Uploads & Status Tracking
  5. Tax Exemption Certificate Uploads & Approval
  6. Quote Management System (Request -> Quote prep -> Acceptance -> Cart lock)
  7. Customer Portal & Dashboard Extensions (Business Snapshot, Order Templates, Quarterly Reports)
  8. PrimeWrap Internal Staff Admin Dashboard (For Keli & Jendry)
- **Integration Phase**: Connect the Custom App to the Shopify Theme via Theme App Extensions, App Blocks, and App Proxies once both components are built.
