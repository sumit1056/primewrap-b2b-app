import type { LoaderFunctionArgs } from "react-router";
import db from "../db.server";


export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const customerId = url.searchParams.get("customerId");

  if (!customerId) {
    return Response.json({
      isB2B: false,
      status: "GUEST",
      pricingTier: "STANDARD",
      net30Approved: false,
      taxExempt: false,
    });
  }

  try {
    const account = await db.businessAccount.findUnique({
      where: { shopifyCustomerId: customerId },
      include: {
        customPricing: true,
      },
    });

    if (!account) {
      return Response.json({
        isB2B: false,
        status: "STANDARD_CUSTOMER",
        pricingTier: "STANDARD",
        net30Approved: false,
        taxExempt: false,
      });
    }

    return Response.json({
      isB2B: account.status === "APPROVED",
      status: account.status,
      companyName: account.companyName,
      pricingTier: account.pricingTier,
      net30Approved: account.net30Status === "APPROVED",
      taxExempt: account.taxExemptStatus === "APPROVED",
      customPricing: account.customPricing,
    });
  } catch (error) {
    console.error("Error fetching B2B status:", error);
    return Response.json({ error: "Failed to fetch B2B status" }, { status: 500 });
  }

};
