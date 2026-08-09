import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const purchaseOrders = await db.purchaseOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      businessAccount: true,
    },
  });

  const net30Applications = await db.businessAccount.findMany({
    where: {
      net30Status: { in: ["PENDING", "APPROVED", "DECLINED"] },
    },
    orderBy: { updatedAt: "desc" },
    include: {
      internalNotes: {
        orderBy: { createdAt: "desc" },
        take: 3,
      },
    },
  });

  const stats = {
    totalPOs: purchaseOrders.length,
    pendingNet30: net30Applications.filter((a) => a.net30Status === "PENDING").length,
    approvedNet30: net30Applications.filter((a) => a.net30Status === "APPROVED").length,
    approvedPOs: purchaseOrders.filter((po) => po.status === "APPROVED").length,
  };

  return { purchaseOrders, net30Applications, stats };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "approve_net30") {
    const accountId = String(formData.get("accountId"));

    await db.businessAccount.update({
      where: { id: accountId },
      data: {
        net30Status: "APPROVED",
        internalNotes: {
          create: {
            authorName: "Staff",
            content: "Net-30 Credit terms APPROVED by staff.",
          },
        },
      },
    });

    return Response.json({ success: true });
  }

  if (intent === "decline_net30") {
    const accountId = String(formData.get("accountId"));

    await db.businessAccount.update({
      where: { id: accountId },
      data: {
        net30Status: "DECLINED",
        internalNotes: {
          create: {
            authorName: "Staff",
            content: "Net-30 Credit terms DECLINED by staff.",
          },
        },
      },
    });

    return Response.json({ success: true });
  }

  if (intent === "approve_po") {
    const poId = String(formData.get("poId"));

    await db.purchaseOrder.update({
      where: { id: poId },
      data: { status: "APPROVED" },
    });

    return Response.json({ success: true });
  }

  if (intent === "reject_po") {
    const poId = String(formData.get("poId"));

    await db.purchaseOrder.update({
      where: { id: poId },
      data: { status: "REJECTED" },
    });

    return Response.json({ success: true });
  }

  if (intent === "match_po") {
    const poId = String(formData.get("poId"));
    const shopifyOrderId = String(formData.get("shopifyOrderId"));

    await db.purchaseOrder.update({
      where: { id: poId },
      data: {
        shopifyOrderId,
        status: "MATCHED",
      },
    });

    return Response.json({ success: true });
  }

  return Response.json({ error: "Invalid intent" }, { status: 400 });
};

export default function PurchaseOrdersAdmin() {
  const { purchaseOrders, net30Applications, stats } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const [poSearch, setPoSearch] = useState<string>("");

  const filteredPOs = purchaseOrders.filter(
    (po) =>
      po.poNumber.toLowerCase().includes(poSearch.toLowerCase()) ||
      po.businessAccount.companyName.toLowerCase().includes(poSearch.toLowerCase())
  );

  return (
    <s-page heading="Purchase Orders & Net-30 Management">
      {/* Metrics Banner */}
      <s-section heading="Credit & PO Overview">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Total Uploaded POs</s-text>
            <s-heading>{stats.totalPOs}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Pending Net-30 Applications</s-text>
            <s-heading>{stats.pendingNet30}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Approved Net-30 Accounts</s-text>
            <s-heading>{stats.approvedNet30}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Approved PO Orders</s-text>
            <s-heading>{stats.approvedPOs}</s-heading>
          </s-box>
        </s-stack>
      </s-section>

      {/* Net-30 Credit Applications Section */}
      <s-section heading="Net-30 Credit Applications">
        <div style={{ marginTop: "0.5rem" }}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            {net30Applications.length === 0 ? (
              <s-paragraph color="subdued">No Net-30 credit applications submitted yet.</s-paragraph>
            ) : (
              <s-stack direction="block" gap="base">
                {net30Applications.map((account) => (
                  <s-box
                    key={account.id}
                    padding="base"
                    borderWidth="base"
                    borderRadius="base"
                    {...(account.net30Status === "PENDING" ? { background: "subdued" } : {})}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ flex: 1 }}>
                        <s-heading>{account.companyName}</s-heading>
                        <s-paragraph>
                          FEIN/Tax ID: {account.fein || "N/A"} | Phone: {account.phone || "N/A"} | Industry:{" "}
                          {account.industry || "General Packaging"}
                        </s-paragraph>
                        <s-paragraph color="subdued">
                          Est. Monthly Volume: ${account.estimatedMonthlySpend?.toLocaleString() || "0"} | Updated:{" "}
                          {new Date(account.updatedAt).toLocaleDateString()}
                        </s-paragraph>

                        {/* Recent notes preview */}
                        {account.internalNotes.length > 0 && (
                          <div style={{ fontStyle: "italic", marginTop: "0.25rem" }}>
                            <s-paragraph color="subdued">
                              Latest Note: "{account.internalNotes[0]?.content}"
                            </s-paragraph>
                          </div>
                        )}

                      </div>

                      {/* Net-30 Status Badge */}
                      <div
                        style={{
                          padding: "0.4rem 0.8rem",
                          borderRadius: "4px",
                          fontWeight: 600,
                          background:
                            account.net30Status === "APPROVED"
                              ? "#d1fae5"
                              : account.net30Status === "DECLINED"
                              ? "#fee2e2"
                              : "#fef3c7",
                          color:
                            account.net30Status === "APPROVED"
                              ? "#065f46"
                              : account.net30Status === "DECLINED"
                              ? "#991b1b"
                              : "#92400e",
                        }}
                      >
                        Net-30: {account.net30Status}
                      </div>

                      {/* Net-30 Actions */}
                      <s-stack direction="inline" gap="small">
                        {account.net30Status !== "APPROVED" && (
                          <fetcher.Form method="post">
                            <input type="hidden" name="intent" value="approve_net30" />
                            <input type="hidden" name="accountId" value={account.id} />
                            <s-button type="submit" variant="primary">
                              Approve Net-30
                            </s-button>
                          </fetcher.Form>
                        )}

                        {account.net30Status !== "DECLINED" && (
                          <fetcher.Form method="post">
                            <input type="hidden" name="intent" value="decline_net30" />
                            <input type="hidden" name="accountId" value={account.id} />
                            <s-button type="submit" variant="tertiary">
                              Decline
                            </s-button>
                          </fetcher.Form>
                        )}
                      </s-stack>
                    </div>
                  </s-box>
                ))}
              </s-stack>
            )}
          </s-box>
        </div>
      </s-section>

      {/* Purchase Orders Management Section */}
      <s-section heading="Uploaded Purchase Orders (POs)">
        <div style={{ marginBottom: "1rem" }}>
          <input
            type="text"
            placeholder="Search POs by PO Number or Company Name..."
            value={poSearch}
            onChange={(e) => setPoSearch(e.target.value)}
            style={{ width: "100%", maxWidth: "400px", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>

        <s-box padding="base" borderWidth="base" borderRadius="base">
          {filteredPOs.length === 0 ? (
            <s-paragraph color="subdued">No Purchase Orders found.</s-paragraph>
          ) : (
            <s-stack direction="block" gap="base">
              {filteredPOs.map((po) => (
                <s-box key={po.id} padding="base" borderWidth="base" borderRadius="base">
                  <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    <div style={{ flex: 1 }}>
                      <s-heading>
                        PO #: {po.poNumber} — {po.businessAccount.companyName}
                      </s-heading>
                      <s-paragraph>
                        File:{" "}
                        <a
                          href={po.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: "#2563eb", textDecoration: "underline" }}
                        >
                          View PO Document (PDF/Word/Image)
                        </a>
                      </s-paragraph>
                      <s-paragraph color="subdued">
                        Order Match: {po.shopifyOrderId || "Unmatched"} | Amount:{" "}
                        {po.totalAmount ? `$${po.totalAmount.toFixed(2)}` : "Pending Quote"} | Date:{" "}
                        {new Date(po.createdAt).toLocaleDateString()}
                      </s-paragraph>
                    </div>

                    {/* PO Status Badge */}
                    <div
                      style={{
                        padding: "0.4rem 0.8rem",
                        borderRadius: "4px",
                        fontWeight: 600,
                        background:
                          po.status === "APPROVED" || po.status === "MATCHED"
                            ? "#d1fae5"
                            : po.status === "REJECTED"
                            ? "#fee2e2"
                            : "#fef3c7",
                        color:
                          po.status === "APPROVED" || po.status === "MATCHED"
                            ? "#065f46"
                            : po.status === "REJECTED"
                            ? "#991b1b"
                            : "#92400e",
                      }}
                    >
                      {po.status}
                    </div>

                    {/* PO Actions */}
                    <s-stack direction="inline" gap="small">
                      {po.status !== "APPROVED" && (
                        <fetcher.Form method="post">
                          <input type="hidden" name="intent" value="approve_po" />
                          <input type="hidden" name="poId" value={po.id} />
                          <s-button type="submit" variant="primary">
                            Approve PO
                          </s-button>
                        </fetcher.Form>
                      )}

                      {po.status !== "REJECTED" && (
                        <fetcher.Form method="post">
                          <input type="hidden" name="intent" value="reject_po" />
                          <input type="hidden" name="poId" value={po.id} />
                          <s-button type="submit" variant="tertiary">
                            Reject PO
                          </s-button>
                        </fetcher.Form>
                      )}
                    </s-stack>
                  </div>
                </s-box>
              ))}
            </s-stack>
          )}
        </s-box>
      </s-section>
    </s-page>
  );
}
