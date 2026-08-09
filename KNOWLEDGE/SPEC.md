# PrimeWrap Website Requirements & Functional Specification (SOW 1.0)

**Client:** PrimeWrap Supply LLC  
**Platform:** Shopify / B2B Web App  
**Project:** PrimeWrap Website 2.0  
**Prepared by:** PrimeWrap Supply  

---

## 1. Executive Summary & Vision

### About PrimeWrap
PrimeWrap Supply is a packaging distribution company based in Taylor, Michigan, supplying industrial packaging and warehouse supplies across the United States.
- Customers include: warehouses, manufacturers, moving companies, distribution centers, recyclers, government agencies.
- Goal: Build the next generation digital presence – a professional B2B digital headquarters.

### Key Capabilities Required:
- Browse products & purchase online
- Customer accounts & Business account approval
- Request quotes & upload purchase orders (POs)
- Apply for Net-30 credit & Tax-exempt purchasing
- Quick reordering, order tracking, invoice access, multiple shipping locations

### Core Principles:
1. **Simplicity** - Effortless buying experience.
2. **Trust** - Dependable, professional, organized visual identity.
3. **Partnership** - Long-term packaging partner.
4. **Efficiency** - Features that save time (quick reorder, PO uploads, saved addresses).
5. **Scalability** - Built to scale catalog to 20,000+ SKUs without redesign.

---

## 2. Customer Roles & Business Rules

### User Roles:
1. **Guest Visitor**: Browse products, view standard pricing, add to cart, request quotes. *Cannot checkout without creating an account.*
2. **Standard Customer**: Registered account. Order history, faster checkout, saved addresses, tracking, invoice history, reorder.
3. **Business Customer (Approved)**: Requires manual review/approval. Unlocks business pricing, Net-30 credit, PO upload, tax exemption, freight quotes, multiple shipping locations, quarterly reports.
4. **Contract Customer**: Negotiated agreements (Government, large enterprise). Custom SKU pricing, special terms, custom product lists.

### Business Rules:
- **Rule 1**: Mandatory account creation for checkout (No guest checkout).
- **Rule 2**: Public users see standard pricing only. Business/contract pricing is private to approved accounts.
- **Rule 3**: Pallet, truckload, and inventory quantities are never displayed publicly (quote required).
- **Rule 4**: Estimated lead times displayed whenever available.
- **Rule 5**: Saved order templates & 1-click reordering from dashboard.
- **Rule 6**: Business accounts require manual staff review & approval.

---

## 3. Site Architecture & Features

### Homepage:
- Sticky header with Logo, prominent Search Bar (SKU/name/dimension), Phone, Business Account link, Quote request link, Cart.
- Hero Banner: "Packaging Supplies You Can Count On" + Shop / Open Account / Request Quote buttons.
- Trust Bar, Shop by Category, Shop by Industry (Moving, Manufacturing, Warehousing, Furniture, Government, etc.).
- Featured Products, Why PrimeWrap section, Business Account CTA, Government Sales section, Brands We Carry, Footer.

### Navigation & Catalog:
- **Mega Menu** under Products.
- **Shop by Industry**: Moving, Warehousing, Manufacturing, Food & Beverage, Automotive, Medical, Government, Retail, etc.
- **Primary Categories**: Stretch Film, Packaging Tape, Corrugated Boxes, Poly Bags, Strapping, Labels, PPE & Safety, Warehouse Supplies, Janitorial, Custom Packaging.
- **Category Filters**: Brand, Width, Length, Gauge, Thickness, Material, Color, Case Qty, Price.
- **Smart Product Finder**: Guided Q&A wizard (Packaging target, Application method, Load weight, Performance tier).

### Product Detail Page (PDP):
- High-res images, zoom capability, SKU, Brand, Category, Short Description.
- Standard Pricing ($/case), "Business Pricing Available" badge, Quote button for pallet pricing.
- Quantity Selector with Pallet equivalent note (e.g. 20 Cases = 1 Pallet).
- Specification table (Width, Length, Gauge, Thickness, Core Size, Material, Case/Pallet Qty).
- Recommended applications, Related products, Frequently purchased together, Lead times & spec PDF downloads.

### Shopping Cart & Checkout:
- Cart line items with case qty, lead times, order summary, notes (PO #, special delivery instructions).
- Save for Later & Cross-selling recommendations.
- Multi-step checkout: Login/Account creation mandatory -> Saved/New Shipping Address -> Method (Parcel / LTL / Local Delivery / Pickup) -> Payment (Credit card, Net-30 for approved) -> PO upload / Tax exempt check -> Order confirmation & email.

### Customer Portal (Dashboard):
- **Business Snapshot**: Monthly spend, orders placed/delivered, top product, 1-click reorder last order.
- Orders & Order Tracking (Status: Pending, Processing, Picking, Packing, Ready to Ship, Shipped, Delivered).
- Saved Order Templates (e.g. "Warehouse Monthly Order").
- Invoice center & Download PDF invoices.
- Purchase Order upload & tracking.
- Multiple shipping locations management.
- Quarterly Business Reports (Spend, total orders, top products, category breakdown).
- Credit Application (Net-30) & Tax Exemption certificate uploads.

### Admin Dashboard (PrimeWrap Internal Management):
- Snapshot of daily orders, quote requests, new business account applications.
- Customer management, account approvals, pricing matrix assignment (customer-specific / contract rates).
- Product catalog management & CMS for website content.
- Quote management workflow (Receive -> Review -> Prepare -> Send -> Convert to Order).
- Internal customer notes & task follow-ups.

---

## 4. Technical Requirements & Integrations
- Platform: Shopify / Modern B2B Web App
- Integrations: QuickBooks, UPS/FedEx API, LTL Carriers, Email/SMS notifications.
- Responsive mobile-first design, high performance, SSL security, 2FA for admin.
