import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const customerId = url.searchParams.get("customerId");
  const zipCode = url.searchParams.get("zipCode") || "";
  const cartTotalParam = url.searchParams.get("cartTotal");
  const cartTotal = cartTotalParam ? parseFloat(cartTotalParam) : 0;

  try {
    const isLocalDeliveryZone =
      zipCode.startsWith("481") ||
      zipCode.startsWith("482") ||
      zipCode.startsWith("480") ||
      zipCode.startsWith("483");

    let isB2BApproved = false;
    let pricingTier = "STANDARD";

    if (customerId) {
      const account = await db.businessAccount.findUnique({
        where: { shopifyCustomerId: customerId },
      });
      if (account && account.status === "APPROVED") {
        isB2BApproved = true;
        pricingTier = account.pricingTier;
      }
    }

    const shippingRates = [
      {
        id: "pw-warehouse-pickup",
        title: "Warehouse Pickup (Taylor, MI)",
        description: "Pick up directly at PrimeWrap Warehouse: 25800 Eureka Rd, Taylor, MI 48180",
        price: 0,
        available: true,
      },
    ];

    if (isLocalDeliveryZone) {
      const localFee = cartTotal >= 500 ? 0 : 45.0;
      shippingRates.push({
        id: "pw-local-delivery",
        title: "PrimeWrap Local Delivery Truck (Metro Detroit)",
        description:
          localFee === 0
            ? "FREE Local Delivery on orders over $500"
            : "Direct local truck delivery to your facility",
        price: localFee,
        available: true,
      });
    }

    const ltlFreightFee =
      isB2BApproved && cartTotal >= 1500 ? 0 : 150.0;

    shippingRates.push({
      id: "pw-ltl-freight",
      title: "LTL Carrier Freight (Pallet & Bulk)",
      description:
        ltlFreightFee === 0
          ? "FREE LTL Freight on approved business orders over $1,500"
          : "Standard LTL Pallet Carrier Freight",
      price: ltlFreightFee,
      available: true,
    });

    return Response.json({
      success: true,
      zipCode,
      isLocalDeliveryZone,
      isB2BApproved,
      pricingTier,
      rates: shippingRates,
    });
  } catch (error) {
    console.error("Error resolving B2B shipping rates:", error);
    return Response.json({ error: "Failed to resolve shipping rates" }, { status: 500 });
  }
};

export const action = async (args: ActionFunctionArgs) => {
  return loader(args);
};
