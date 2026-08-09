import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const approvedAccounts = await db.businessAccount.findMany({
    where: { status: "APPROVED" },
    orderBy: { companyName: "asc" },
  });

  const pricingRules = await db.customerPricing.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      businessAccount: true,
    },
  });

  return { approvedAccounts, pricingRules };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "add_pricing") {
    const businessAccountId = String(formData.get("businessAccountId"));
    const sku = String(formData.get("sku")).trim().toUpperCase();
    const customPrice = parseFloat(String(formData.get("customPrice")));
    const tierQuantity = parseInt(String(formData.get("tierQuantity") || "1"), 10);
    const expiresAtRaw = formData.get("expiresAt");
    const expiresAt = expiresAtRaw ? new Date(String(expiresAtRaw)) : null;

    if (!businessAccountId || !sku || isNaN(customPrice)) {
      return Response.json(
        { error: "Business Account, SKU, and Custom Price are required." },
        { status: 400 }
      );
    }

    const created = await db.customerPricing.create({
      data: {
        businessAccountId,
        sku,
        customPrice,
        tierQuantity,
        expiresAt,
      },
    });

    return Response.json({ success: true, pricing: created });
  }

  if (intent === "delete_pricing") {
    const pricingId = String(formData.get("pricingId"));

    await db.customerPricing.delete({
      where: { id: pricingId },
    });

    return Response.json({ success: true });
  }

  return Response.json({ error: "Invalid intent" }, { status: 400 });
};

export default function PricingMatrixAdmin() {
  const { approvedAccounts, pricingRules } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const [searchTerm, setSearchTerm] = useState<string>("");

  const filteredRules = pricingRules.filter(
    (rule) =>
      rule.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.businessAccount.companyName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const now = new Date();

  return (
    <s-page heading="Customer & Contract Pricing Matrix">
      {/* Add Custom Price Form */}
      <s-section heading="Assign Custom SKU Price">
        <s-box padding="base" borderWidth="base" borderRadius="base">
          {approvedAccounts.length === 0 ? (
            <s-paragraph color="subdued">
              No approved Business Accounts found. Approve business applications in the{" "}
              <strong>Business Accounts</strong> tab first before setting custom prices.
            </s-paragraph>
          ) : (
            <fetcher.Form method="post">
              <input type="hidden" name="intent" value="add_pricing" />
              <s-stack direction="block" gap="base">
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
                  <div>
                    <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "14px", fontWeight: 600 }}>
                      Business Account
                    </label>
                    <select
                      name="businessAccountId"
                      required
                      style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    >
                      {approvedAccounts.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.companyName} ({account.pricingTier})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "14px", fontWeight: 600 }}>
                      Product SKU
                    </label>
                    <input
                      type="text"
                      name="sku"
                      placeholder="e.g. SF-181580"
                      required
                      style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "14px", fontWeight: 600 }}>
                      Custom Unit Price ($)
                    </label>
                    <input
                      type="number"
                      name="customPrice"
                      step="0.01"
                      placeholder="e.g. 48.50"
                      required
                      style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "14px", fontWeight: 600 }}>
                      Min Tier Quantity
                    </label>
                    <input
                      type="number"
                      name="tierQuantity"
                      defaultValue="1"
                      min="1"
                      style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", marginBottom: "0.25rem", fontSize: "14px", fontWeight: 600 }}>
                      Expiration Date (Optional)
                    </label>
                    <input
                      type="date"
                      name="expiresAt"
                      style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: "0.5rem" }}>
                  <s-button type="submit" variant="primary">
                    Assign Custom Price Rule
                  </s-button>
                </div>
              </s-stack>
            </fetcher.Form>
          )}
        </s-box>
      </s-section>

      {/* Pricing Matrix Table */}
      <s-section heading="Active Pricing Overrides">
        <div style={{ marginBottom: "1rem" }}>
          <input
            type="text"
            placeholder="Search custom pricing by SKU or Company Name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: "100%", maxWidth: "400px", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>

        <s-box padding="base" borderWidth="base" borderRadius="base">
          {filteredRules.length === 0 ? (
            <s-paragraph color="subdued">No custom pricing rules found.</s-paragraph>
          ) : (
            <s-stack direction="block" gap="base">
              {filteredRules.map((rule) => {
                const isExpired = rule.expiresAt && new Date(rule.expiresAt) < now;
                return (
                  <s-box key={rule.id} padding="base" borderWidth="base" borderRadius="base">
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ flex: 1 }}>
                        <s-heading>
                          {rule.businessAccount.companyName} — SKU: {rule.sku}
                        </s-heading>
                        <s-paragraph>
                          Custom Price: <strong>${rule.customPrice.toFixed(2)}</strong> / case | Min Qty:{" "}
                          {rule.tierQuantity} case(s)
                        </s-paragraph>
                        <s-paragraph color="subdued">
                          Expires:{" "}
                          {rule.expiresAt
                            ? new Date(rule.expiresAt).toLocaleDateString()
                            : "No Expiration"}
                        </s-paragraph>
                      </div>

                      {/* Status Badge */}
                      <div
                        style={{
                          padding: "0.3rem 0.7rem",
                          borderRadius: "4px",
                          fontWeight: 600,
                          background: isExpired ? "#fee2e2" : "#d1fae5",
                          color: isExpired ? "#991b1b" : "#065f46",
                        }}
                      >
                        {isExpired ? "EXPIRED" : "ACTIVE"}
                      </div>

                      {/* Actions */}
                      <fetcher.Form method="post">
                        <input type="hidden" name="intent" value="delete_pricing" />
                        <input type="hidden" name="pricingId" value={rule.id} />
                        <s-button type="submit" variant="tertiary">
                          Remove Rule
                        </s-button>
                      </fetcher.Form>
                    </div>
                  </s-box>
                );
              })}
            </s-stack>
          )}
        </s-box>
      </s-section>
    </s-page>
  );
}
