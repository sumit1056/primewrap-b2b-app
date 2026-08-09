-- CreateTable
CREATE TABLE "BusinessAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopifyCustomerId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "fein" TEXT,
    "phone" TEXT,
    "website" TEXT,
    "industry" TEXT,
    "estimatedMonthlySpend" REAL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "pricingTier" TEXT NOT NULL DEFAULT 'STANDARD',
    "net30Status" TEXT NOT NULL DEFAULT 'NOT_APPLIED',
    "taxExemptStatus" TEXT NOT NULL DEFAULT 'NOT_APPLIED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CustomerPricing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessAccountId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "customPrice" REAL NOT NULL,
    "tierQuantity" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerPricing_businessAccountId_fkey" FOREIGN KEY ("businessAccountId") REFERENCES "BusinessAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Quote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quoteNumber" TEXT NOT NULL,
    "businessAccountId" TEXT,
    "shopifyCustomerId" TEXT,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT,
    "companyName" TEXT,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "subtotal" REAL NOT NULL DEFAULT 0.0,
    "freightAmount" REAL NOT NULL DEFAULT 0.0,
    "totalAmount" REAL NOT NULL DEFAULT 0.0,
    "validUntil" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Quote_businessAccountId_fkey" FOREIGN KEY ("businessAccountId") REFERENCES "BusinessAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "QuoteItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quoteId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "productTitle" TEXT NOT NULL,
    "variantTitle" TEXT,
    "quantity" INTEGER NOT NULL,
    "unitPrice" REAL NOT NULL,
    "totalPrice" REAL NOT NULL,
    CONSTRAINT "QuoteItem_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PurchaseOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "poNumber" TEXT NOT NULL,
    "businessAccountId" TEXT NOT NULL,
    "shopifyOrderId" TEXT,
    "fileUrl" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "totalAmount" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PurchaseOrder_businessAccountId_fkey" FOREIGN KEY ("businessAccountId") REFERENCES "BusinessAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TaxExemptionCertificate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessAccountId" TEXT NOT NULL,
    "certificateNumber" TEXT,
    "fileUrl" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expiresAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TaxExemptionCertificate_businessAccountId_fkey" FOREIGN KEY ("businessAccountId") REFERENCES "BusinessAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OrderTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessAccountId" TEXT NOT NULL,
    "templateName" TEXT NOT NULL,
    "itemsJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OrderTemplate_businessAccountId_fkey" FOREIGN KEY ("businessAccountId") REFERENCES "BusinessAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InternalNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessAccountId" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InternalNote_businessAccountId_fkey" FOREIGN KEY ("businessAccountId") REFERENCES "BusinessAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "BusinessAccount_shopifyCustomerId_key" ON "BusinessAccount"("shopifyCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Quote_quoteNumber_key" ON "Quote"("quoteNumber");
