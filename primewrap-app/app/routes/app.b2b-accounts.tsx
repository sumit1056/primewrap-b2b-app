import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const accounts = await db.businessAccount.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      internalNotes: {
        orderBy: { createdAt: "desc" },
      },
      customPricing: true,
    },
  });

  const stats = {
    total: accounts.length,
    pending: accounts.filter((a) => a.status === "PENDING").length,
    approved: accounts.filter((a) => a.status === "APPROVED").length,
    declined: accounts.filter((a) => a.status === "DECLINED").length,
    totalMonthlyVolume: accounts
      .filter((a) => a.status === "APPROVED")
      .reduce((sum, a) => sum + (a.estimatedMonthlySpend || 0), 0),
  };

  return { accounts, stats };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const accountId = String(formData.get("accountId"));

  const account = await db.businessAccount.findUnique({
    where: { id: accountId },
  });

  if (!account) {
    return Response.json({ error: "Account not found" }, { status: 404 });
  }

  if (intent === "approve") {
    const pricingTier = String(formData.get("pricingTier") || "BUSINESS") as
      | "BUSINESS"
      | "CONTRACT";
    const net30Status = String(formData.get("net30Status") || "NOT_APPLIED") as
      | "APPROVED"
      | "NOT_APPLIED";
    const taxExemptStatus = String(
      formData.get("taxExemptStatus") || "NOT_APPLIED"
    ) as "APPROVED" | "NOT_APPLIED";

    const updated = await db.businessAccount.update({
      where: { id: accountId },
      data: {
        status: "APPROVED",
        pricingTier,
        net30Status,
        taxExemptStatus,
      },
    });

    // Tag customer in Shopify Admin via GraphQL
    if (account.shopifyCustomerId) {
      const gid = account.shopifyCustomerId.startsWith("gid://")
        ? account.shopifyCustomerId
        : `gid://shopify/Customer/${account.shopifyCustomerId}`;

      await admin.graphql(
        `#graphql
        mutation b2bApproveCustomer($id: ID!, $tagsToAdd: [String!]!, $tagsToRemove: [String!]!) {
          tagsAdd(id: $id, tags: $tagsToAdd) {
            userErrors { field message }
          }
          tagsRemove(id: $id, tags: $tagsToRemove) {
            userErrors { field message }
          }
        }`,
        {
          variables: {
            id: gid,
            tagsToAdd: ["b2b-approved", `b2b-tier-${pricingTier.toLowerCase()}`],
            tagsToRemove: ["b2b-pending", "b2b-declined"],
          },
        }
      );
    }

    return Response.json({ success: true, account: updated });
  }

  if (intent === "decline") {
    const updated = await db.businessAccount.update({
      where: { id: accountId },
      data: {
        status: "DECLINED",
      },
    });

    if (account.shopifyCustomerId) {
      const gid = account.shopifyCustomerId.startsWith("gid://")
        ? account.shopifyCustomerId
        : `gid://shopify/Customer/${account.shopifyCustomerId}`;

      await admin.graphql(
        `#graphql
        mutation b2bDeclineCustomer($id: ID!, $tagsToAdd: [String!]!, $tagsToRemove: [String!]!) {
          tagsAdd(id: $id, tags: $tagsToAdd) {
            userErrors { field message }
          }
          tagsRemove(id: $id, tags: $tagsToRemove) {
            userErrors { field message }
          }
        }`,
        {
          variables: {
            id: gid,
            tagsToAdd: ["b2b-declined"],
            tagsToRemove: ["b2b-pending", "b2b-approved"],
          },
        }
      );
    }

    return Response.json({ success: true, account: updated });
  }

  if (intent === "add_note") {
    const authorName = String(formData.get("authorName") || "Staff");
    const content = String(formData.get("content"));

    if (!content.trim()) {
      return Response.json({ error: "Note content cannot be empty" }, { status: 400 });
    }

    const note = await db.internalNote.create({
      data: {
        businessAccountId: accountId,
        authorName,
        content,
      },
    });

    return Response.json({ success: true, note });
  }

  return Response.json({ error: "Invalid intent" }, { status: 400 });
};

export default function BusinessAccountsAdmin() {
  const { accounts, stats } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null);

  const filteredAccounts = accounts.filter((acc) => {
    if (selectedFilter === "PENDING") return acc.status === "PENDING";
    if (selectedFilter === "APPROVED") return acc.status === "APPROVED";
    if (selectedFilter === "DECLINED") return acc.status === "DECLINED";
    return true;
  });

  const activeAccount = accounts.find((a) => a.id === activeAccountId);

  return (
    <s-page heading="Business Accounts & Approvals">
      {/* Metrics Banner */}
      <s-section heading="Overview & B2B Metrics">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Total Applications</s-text>
            <s-heading>{stats.total}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Pending Review</s-text>
            <s-heading>{stats.pending}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Approved Accounts</s-text>
            <s-heading>{stats.approved}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Active Monthly Volume</s-text>
            <s-heading>${stats.totalMonthlyVolume.toLocaleString()}</s-heading>
          </s-box>
        </s-stack>
      </s-section>

      {/* Filter Tabs */}
      <s-section heading="Manage Applications">
        <s-stack direction="inline" gap="small">
          <s-button
            variant={selectedFilter === "ALL" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("ALL")}
          >
            All ({stats.total})
          </s-button>
          <s-button
            variant={selectedFilter === "PENDING" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("PENDING")}
          >
            Pending ({stats.pending})
          </s-button>
          <s-button
            variant={selectedFilter === "APPROVED" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("APPROVED")}
          >
            Approved ({stats.approved})
          </s-button>
          <s-button
            variant={selectedFilter === "DECLINED" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("DECLINED")}
          >
            Declined ({stats.declined})
          </s-button>
        </s-stack>

        {/* Applications List */}
        <div style={{ marginTop: "1rem" }}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            {filteredAccounts.length === 0 ? (
              <s-paragraph>No business accounts found for this status.</s-paragraph>
            ) : (
              <s-stack direction="block" gap="base">
                {filteredAccounts.map((account) => (
                  <s-box
                    key={account.id}
                    padding="base"
                    borderWidth="base"
                    borderRadius="base"
                    {...(account.status === "PENDING" ? { background: "subdued" } : {})}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ flex: 1 }}>
                        <s-heading>{account.companyName}</s-heading>
                        <s-paragraph>
                          FEIN: {account.fein || "N/A"} | Phone: {account.phone || "N/A"} | Industry:{" "}
                          {account.industry || "General Packaging"}
                        </s-paragraph>
                        <s-paragraph color="subdued">
                          Est. Monthly Spend: ${account.estimatedMonthlySpend?.toLocaleString() || "0"}{" "}
                          | Tier: {account.pricingTier} | Applied:{" "}
                          {new Date(account.createdAt).toLocaleDateString()}
                        </s-paragraph>
                      </div>

                      {/* Status Badge */}
                      <div style={{ padding: "0.4rem 0.8rem", borderRadius: "4px", fontWeight: 600, background: account.status === "APPROVED" ? "#d1fae5" : account.status === "DECLINED" ? "#fee2e2" : "#fef3c7", color: account.status === "APPROVED" ? "#065f46" : account.status === "DECLINED" ? "#991b1b" : "#92400e" }}>
                        {account.status}
                      </div>

                      {/* Actions */}
                      <s-stack direction="inline" gap="small">
                        {account.status !== "APPROVED" && (
                          <fetcher.Form method="post">
                            <input type="hidden" name="intent" value="approve" />
                            <input type="hidden" name="accountId" value={account.id} />
                            <input type="hidden" name="pricingTier" value="BUSINESS" />
                            <s-button type="submit" variant="primary">
                              Approve
                            </s-button>
                          </fetcher.Form>
                        )}

                        {account.status !== "DECLINED" && (
                          <fetcher.Form method="post">
                            <input type="hidden" name="intent" value="decline" />
                            <input type="hidden" name="accountId" value={account.id} />
                            <s-button type="submit" variant="tertiary">
                              Decline
                            </s-button>
                          </fetcher.Form>
                        )}

                        <s-button
                          variant="secondary"
                          onClick={() => setActiveAccountId(account.id)}
                        >
                          Notes ({account.internalNotes.length})
                        </s-button>
                      </s-stack>
                    </div>
                  </s-box>
                ))}
              </s-stack>
            )}
          </s-box>
        </div>
      </s-section>

      {/* Internal Staff Notes Drawer / Section */}
      {activeAccount && (
        <s-section heading={`Internal Staff Notes - ${activeAccount.companyName}`}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-stack direction="block" gap="base">
              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="add_note" />
                <input type="hidden" name="accountId" value={activeAccount.id} />
                <s-stack direction="inline" gap="base">
                  <select
                    name="authorName"
                    style={{ padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                  >
                    <option value="Keli">Keli</option>
                    <option value="Jendry">Jendry</option>
                    <option value="Staff">PrimeWrap Staff</option>
                  </select>
                  <input
                    type="text"
                    name="content"
                    placeholder="Enter private staff note (e.g. Call before shipping, delivery after 10 AM)..."
                    style={{ flex: 1, padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    required
                  />
                  <s-button type="submit" variant="primary">
                    Add Note
                  </s-button>
                </s-stack>
              </fetcher.Form>

              <div style={{ marginTop: "1rem" }}>
                <s-heading>Note History</s-heading>
              </div>
              {activeAccount.internalNotes.length === 0 ? (
                <s-paragraph color="subdued">No internal notes added yet.</s-paragraph>
              ) : (
                activeAccount.internalNotes.map((note) => (
                  <s-box key={note.id} padding="small" background="subdued" borderRadius="base">
                    <s-paragraph>
                      <strong>{note.authorName}</strong> ({new Date(note.createdAt).toLocaleString()}):
                    </s-paragraph>
                    <s-paragraph>{note.content}</s-paragraph>
                  </s-box>
                ))
              )}

              <s-button variant="tertiary" onClick={() => setActiveAccountId(null)}>
                Close Notes
              </s-button>
            </s-stack>
          </s-box>
        </s-section>
      )}

    </s-page>
  );
}
