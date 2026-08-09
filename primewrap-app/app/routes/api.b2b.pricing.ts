import type { LoaderFunctionArgs } from "react-router";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const customerId = url.searchParams.get("customerId");
  const skusParam = url.searchParams.get("skus") || "";
  const quantityParam = url.searchParams.get("quantity");
  const quantity = quantityParam ? parseInt(quantityParam, 10) : 1;

  const skuList = skusParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (skuList.length === 0) {
    return Response.json(
      { error: "No SKUs provided for price resolution" },
      { status: 400 }
    );
  }

  // Check if bulk quantity threshold (e.g. 20+ cases = 1 pallet) requires quote
  const PALLET_THRESHOLD = 20;
  const isBulkQuantity = quantity >= PALLET_THRESHOLD;

  if (!customerId) {
    // Guest or public visitor pricing
    const resolvedPrices: Record<string, any> = {};
    skuList.forEach((sku) => {
      resolvedPrices[sku] = {
        sku,
        isCustomPrice: false,
        pricingTier: "STANDARD",
        quoteRequired: isBulkQuantity,
        quoteNotice: isBulkQuantity
          ? "Pallet and bulk quantities require a custom quote."
          : null,
      };
    });

    return Response.json({
      pricingTier: "STANDARD",
      customerApproved: false,
      prices: resolvedPrices,
    });
  }

  try {
    const account = await db.businessAccount.findUnique({
      where: { shopifyCustomerId: customerId },
      include: {
        customPricing: {
          where: {
            sku: { in: skuList },
          },
        },
      },
    });

    if (!account || account.status !== "APPROVED") {
      const resolvedPrices: Record<string, any> = {};
      skuList.forEach((sku) => {
        resolvedPrices[sku] = {
          sku,
          isCustomPrice: false,
          pricingTier: "STANDARD",
          quoteRequired: isBulkQuantity,
          quoteNotice: isBulkQuantity
            ? "Pallet and bulk quantities require a custom quote."
            : null,
        };
      });

      return Response.json({
        pricingTier: "STANDARD",
        customerApproved: false,
        prices: resolvedPrices,
      });
    }

    // Customer is APPROVED Business or Contract account
    const customPricingMap = new Map(
      account.customPricing.map((cp) => [cp.sku, cp])
    );

    const resolvedPrices: Record<string, any> = {};
    const now = new Date();

    skuList.forEach((sku) => {
      const customPriceRecord = customPricingMap.get(sku);
      const isExpired =
        customPriceRecord?.expiresAt &&
        new Date(customPriceRecord.expiresAt) < now;

      if (customPriceRecord && !isExpired) {
        resolvedPrices[sku] = {
          sku,
          isCustomPrice: true,
          customPrice: customPriceRecord.customPrice,
          tierQuantity: customPriceRecord.tierQuantity,
          pricingTier: account.pricingTier,
          quoteRequired: isBulkQuantity,
          expiresAt: customPriceRecord.expiresAt,
        };
      } else {
        resolvedPrices[sku] = {
          sku,
          isCustomPrice: false,
          pricingTier: account.pricingTier,
          quoteRequired: isBulkQuantity,
          quoteNotice: isBulkQuantity
            ? "Pallet and bulk quantities require a custom quote."
            : null,
        };
      }
    });

    return Response.json({
      pricingTier: account.pricingTier,
      customerApproved: true,
      companyName: account.companyName,
      prices: resolvedPrices,
    });
  } catch (error) {
    console.error("Error resolving B2B customer pricing:", error);
    return Response.json(
      { error: "Failed to resolve pricing" },
      { status: 500 }
    );
  }
};
