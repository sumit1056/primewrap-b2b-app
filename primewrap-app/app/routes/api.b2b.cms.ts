import type { LoaderFunctionArgs } from "react-router";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  return Response.json({
    success: true,
    announcement: {
      text: "Free LTL Freight on Approved B2B Orders over $1,500 | Apply for a Business Account Today",
      active: true,
      backgroundColor: "#1e3a8a",
      textColor: "#ffffff",
    },
    rules: {
      minSpendThreshold: 500.0,
      freeFreightThreshold: 1500.0,
      defaultQuoteExpiryDays: 30,
      requireLoginAtCheckout: true,
      hideBulkPalletPricingPublicly: true,
    },
  });
};
