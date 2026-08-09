import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const accounts = await db.businessAccount.findMany({
    orderBy: { estimatedMonthlySpend: "desc" },
    include: {
      quotes: true,
      purchaseOrders: true,
    },
  });

  const quotes = await db.quote.findMany({
    include: {
      items: true,
      businessAccount: true,
    },
  });

  // Calculate high-level BI metrics
  const totalB2BRevenue = quotes
    .filter((q) => q.status === "ACCEPTED" || q.status === "SENT")
    .reduce((sum, q) => sum + (q.totalAmount || 0), 0);

  const approvedAccounts = accounts.filter((a) => a.status === "APPROVED");
  const totalMonthlySpendSum = approvedAccounts.reduce(
    (sum, a) => sum + (a.estimatedMonthlySpend || 0),
    0
  );
  const avgMonthlySpend =
    approvedAccounts.length > 0
      ? totalMonthlySpendSum / approvedAccounts.length
      : 0;

  const totalQuotesCount = quotes.length;
  const acceptedQuotesCount = quotes.filter((q) => q.status === "ACCEPTED").length;
  const conversionRate =
    totalQuotesCount > 0 ? (acceptedQuotesCount / totalQuotesCount) * 100 : 0;

  // SKU demand aggregation
  const skuDemandMap = new Map<string, { sku: string; title: string; qty: number; revenue: number }>();

  quotes.forEach((q) => {
    q.items.forEach((item) => {
      const existing = skuDemandMap.get(item.sku) || {
        sku: item.sku,
        title: item.productTitle,
        qty: 0,
        revenue: 0,
      };
      existing.qty += item.quantity;
      existing.revenue += item.totalPrice;
      skuDemandMap.set(item.sku, existing);
    });
  });

  const topSkus = Array.from(skuDemandMap.values()).sort((a, b) => b.revenue - a.revenue);

  return {
    accounts,
    approvedAccounts,
    topSkus,
    stats: {
      totalB2BRevenue,
      approvedAccountsCount: approvedAccounts.length,
      avgMonthlySpend,
      totalQuotesCount,
      acceptedQuotesCount,
      conversionRate,
    },
  };
};

export default function AnalyticsAdmin() {
  const { approvedAccounts, topSkus, stats } = useLoaderData<typeof loader>();

  return (
    <s-page heading="B2B Business Intelligence & Analytics">
      {/* Executive Metrics Banner */}
      <s-section heading="Executive Revenue & Account Metrics">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Total B2B Quoted Volume</s-text>
            <s-heading>${stats.totalB2BRevenue.toLocaleString()}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Active Business Accounts</s-text>
            <s-heading>{stats.approvedAccountsCount}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Avg. Account Monthly Spend</s-text>
            <s-heading>${stats.avgMonthlySpend.toLocaleString(undefined, { maximumFractionDigits: 2 })}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Quote Conversion Rate</s-text>
            <s-heading>{stats.conversionRate.toFixed(1)}%</s-heading>
          </s-box>
        </s-stack>
      </s-section>

      {/* Top Business Clients by Spend */}
      <s-section heading="Top Business Clients by Monthly Volume">
        <div style={{ marginTop: "0.5rem" }}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            {approvedAccounts.length === 0 ? (
              <s-paragraph color="subdued">No active business accounts found.</s-paragraph>
            ) : (
              <s-stack direction="block" gap="base">
                {approvedAccounts.map((account, index) => (
                  <s-box key={account.id} padding="base" borderWidth="base" borderRadius="base">
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ fontWeight: 700, fontSize: "18px", color: "#6b7280", width: "30px" }}>
                        #{index + 1}
                      </div>

                      <div style={{ flex: 1 }}>
                        <s-heading>
                          {account.companyName} ({account.pricingTier} Tier)
                        </s-heading>
                        <s-paragraph>
                          FEIN: {account.fein || "N/A"} | Phone: {account.phone || "N/A"} | Industry:{" "}
                          {account.industry || "General Packaging"}
                        </s-paragraph>
                        <s-paragraph color="subdued">
                          Est. Monthly Volume:{" "}
                          <strong>${account.estimatedMonthlySpend?.toLocaleString() || "0"}</strong> | Member
                          Since: {new Date(account.createdAt).toLocaleDateString()}
                        </s-paragraph>
                      </div>

                      {/* Status Badges */}
                      <s-stack direction="inline" gap="small">
                        <div style={{ padding: "0.3rem 0.6rem", borderRadius: "4px", fontWeight: 600, fontSize: "12px", background: account.net30Status === "APPROVED" ? "#d1fae5" : "#fef3c7", color: account.net30Status === "APPROVED" ? "#065f46" : "#92400e" }}>
                          Net-30: {account.net30Status}
                        </div>
                        <div style={{ padding: "0.3rem 0.6rem", borderRadius: "4px", fontWeight: 600, fontSize: "12px", background: account.taxExemptStatus === "APPROVED" ? "#d1fae5" : "#f3f4f6", color: account.taxExemptStatus === "APPROVED" ? "#065f46" : "#374151" }}>
                          Tax Exempt: {account.taxExemptStatus}
                        </div>
                      </s-stack>
                    </div>
                  </s-box>
                ))}
              </s-stack>
            )}
          </s-box>
        </div>
      </s-section>

      {/* Top Demand SKUs */}
      <s-section heading="Highest Volume Products & SKUs">
        <div style={{ marginTop: "0.5rem" }}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            {topSkus.length === 0 ? (
              <s-paragraph color="subdued">No SKU demand data recorded yet.</s-paragraph>
            ) : (
              <s-stack direction="block" gap="base">
                {topSkus.map((skuData) => (
                  <s-box key={skuData.sku} padding="small" background="subdued" borderRadius="base">
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ flex: 1 }}>
                        <s-paragraph>
                          <strong>{skuData.title}</strong> (SKU: {skuData.sku})
                        </s-paragraph>
                      </div>
                      <s-paragraph>
                        Demand Qty: <strong>{skuData.qty} case(s)</strong> | Total Quoted Volume:{" "}
                        <strong>${skuData.revenue.toFixed(2)}</strong>
                      </s-paragraph>
                    </div>
                  </s-box>
                ))}
              </s-stack>
            )}
          </s-box>
        </div>
      </s-section>
    </s-page>
  );
}
