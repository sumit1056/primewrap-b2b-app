import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const quotes = await db.quote.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      businessAccount: true,
    },
  });

  const stats = {
    total: quotes.length,
    requested: quotes.filter((q) => q.status === "REQUESTED").length,
    sent: quotes.filter((q) => q.status === "SENT").length,
    accepted: quotes.filter((q) => q.status === "ACCEPTED").length,
    declined: quotes.filter((q) => q.status === "DECLINED").length,
    expired: quotes.filter((q) => q.status === "EXPIRED").length,
    totalQuotedVolume: quotes
      .filter((q) => q.status === "ACCEPTED" || q.status === "SENT")
      .reduce((sum, q) => sum + (q.totalAmount || 0), 0),
  };

  return { quotes, stats };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const quoteId = String(formData.get("quoteId"));

  const quote = await db.quote.findUnique({
    where: { id: quoteId },
    include: { items: true },
  });

  if (!quote) {
    return Response.json({ error: "Quote not found" }, { status: 404 });
  }

  if (intent === "send_quote") {
    const freightAmount = parseFloat(String(formData.get("freightAmount") || "0"));
    const validUntilRaw = formData.get("validUntil");
    const validUntil = validUntilRaw ? new Date(String(validUntilRaw)) : null;

    let subtotal = 0;
    const updatedItems = [];

    // Parse updated line item prices from form
    for (const item of quote.items) {
      const priceKey = `price_${item.id}`;
      const newPriceRaw = formData.get(priceKey);
      const newUnitPrice = newPriceRaw ? parseFloat(String(newPriceRaw)) : item.unitPrice;
      const totalPrice = newUnitPrice * item.quantity;
      subtotal += totalPrice;

      await db.quoteItem.update({
        where: { id: item.id },
        data: {
          unitPrice: newUnitPrice,
          totalPrice,
        },
      });

      updatedItems.push({
        title: item.productTitle,
        price: newUnitPrice.toFixed(2),
        quantity: item.quantity,
      });
    }

    const totalAmount = subtotal + freightAmount;

    // Step 1: Create Shopify Draft Order via Admin GraphQL API
    const draftOrderResponse = await admin.graphql(
      `#graphql
      mutation b2bDraftOrderCreate($input: DraftOrderInput!) {
        draftOrderCreate(input: $input) {
          draftOrder {
            id
            name
            invoiceUrl
          }
          userErrors { field message }
        }
      }`,
      {
        variables: {
          input: {
            email: quote.customerEmail,
            note: `PrimeWrap B2B Quote #${quote.quoteNumber}`,
            lineItems: updatedItems,
            shippingLine: freightAmount > 0 ? {
              title: "LTL Freight Delivery",
              price: freightAmount.toFixed(2),
            } : undefined,
          },
        },
      }
    );

    const draftOrderJson = await draftOrderResponse.json();
    const draftOrderData = draftOrderJson.data?.draftOrderCreate?.draftOrder;

    // Step 2: Trigger Native Shopify Invoice Email via GraphQL
    if (draftOrderData?.id) {
      await admin.graphql(
        `#graphql
        mutation b2bSendDraftInvoice($id: ID!) {
          draftOrderSendInvoice(id: $id, email: {}) {
            draftOrder { id }
            userErrors { field message }
          }
        }`,
        {
          variables: { id: draftOrderData.id },
        }
      );
    }

    // Step 3: Update Quote Status to SENT in Prisma
    const updatedQuote = await db.quote.update({
      where: { id: quoteId },
      data: {
        status: "SENT",
        subtotal,
        freightAmount,
        totalAmount,
        validUntil,
      },
    });

    return Response.json({
      success: true,
      quote: updatedQuote,
      draftOrder: draftOrderData,
    });
  }

  if (intent === "decline_quote") {
    const updated = await db.quote.update({
      where: { id: quoteId },
      data: { status: "DECLINED" },
    });

    return Response.json({ success: true, quote: updated });
  }

  return Response.json({ error: "Invalid intent" }, { status: 400 });
};

export default function QuotesAdmin() {
  const { quotes, stats } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);

  const filteredQuotes = quotes.filter((q) => {
    if (selectedFilter === "REQUESTED") return q.status === "REQUESTED";
    if (selectedFilter === "SENT") return q.status === "SENT";
    if (selectedFilter === "ACCEPTED") return q.status === "ACCEPTED";
    if (selectedFilter === "DECLINED") return q.status === "DECLINED";
    if (selectedFilter === "EXPIRED") return q.status === "EXPIRED";
    return true;
  });

  const activeQuote = quotes.find((q) => q.id === activeQuoteId);
  const now = new Date();

  return (
    <s-page heading="Quote Management & Staff Builder">
      {/* Metrics Banner */}
      <s-section heading="Quotes Overview">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Total Quotes</s-text>
            <s-heading>{stats.total}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Requested (Pending)</s-text>
            <s-heading>{stats.requested}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Sent to Customer</s-text>
            <s-heading>{stats.sent}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Accepted Quotes</s-text>
            <s-heading>{stats.accepted}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Quoted Volume ($)</s-text>
            <s-heading>${stats.totalQuotedVolume.toLocaleString()}</s-heading>
          </s-box>
        </s-stack>
      </s-section>

      {/* Filter Bar */}
      <s-section heading="Manage Quotes">
        <s-stack direction="inline" gap="small">
          <s-button
            variant={selectedFilter === "ALL" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("ALL")}
          >
            All ({stats.total})
          </s-button>
          <s-button
            variant={selectedFilter === "REQUESTED" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("REQUESTED")}
          >
            Requested ({stats.requested})
          </s-button>
          <s-button
            variant={selectedFilter === "SENT" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("SENT")}
          >
            Sent ({stats.sent})
          </s-button>
          <s-button
            variant={selectedFilter === "ACCEPTED" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("ACCEPTED")}
          >
            Accepted ({stats.accepted})
          </s-button>
        </s-stack>

        {/* Quotes List */}
        <div style={{ marginTop: "1rem" }}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            {filteredQuotes.length === 0 ? (
              <s-paragraph color="subdued">No quotes found for this status filter.</s-paragraph>
            ) : (
              <s-stack direction="block" gap="base">
                {filteredQuotes.map((quote) => {
                  const isExpired = quote.validUntil && new Date(quote.validUntil) < now;
                  return (
                    <s-box key={quote.id} padding="base" borderWidth="base" borderRadius="base">
                      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                        <div style={{ flex: 1 }}>
                          <s-heading>
                            Quote #{quote.quoteNumber} — {quote.customerName} (
                            {quote.companyName || "Personal Account"})
                          </s-heading>
                          <s-paragraph>
                            Email: {quote.customerEmail} | Phone: {quote.customerPhone || "N/A"} | Items:{" "}
                            {quote.items.length} product(s)
                          </s-paragraph>
                          <s-paragraph color="subdued">
                            Subtotal: ${quote.subtotal.toFixed(2)} | Freight: ${quote.freightAmount.toFixed(2)}{" "}
                            | <strong>Total: ${quote.totalAmount.toFixed(2)}</strong> | Requested:{" "}
                            {new Date(quote.createdAt).toLocaleDateString()}
                          </s-paragraph>
                        </div>

                        {/* Status Badge */}
                        <div
                          style={{
                            padding: "0.4rem 0.8rem",
                            borderRadius: "4px",
                            fontWeight: 600,
                            background:
                              quote.status === "ACCEPTED"
                                ? "#d1fae5"
                                : quote.status === "SENT"
                                ? "#dbeafe"
                                : quote.status === "DECLINED" || isExpired
                                ? "#fee2e2"
                                : "#fef3c7",
                            color:
                              quote.status === "ACCEPTED"
                                ? "#065f46"
                                : quote.status === "SENT"
                                ? "#1e40af"
                                : quote.status === "DECLINED" || isExpired
                                ? "#991b1b"
                                : "#92400e",
                          }}
                        >
                          {isExpired && quote.status === "SENT" ? "EXPIRED" : quote.status}
                        </div>

                        {/* Actions */}
                        <s-stack direction="inline" gap="small">
                          <s-button
                            variant="primary"
                            onClick={() => setActiveQuoteId(quote.id)}
                          >
                            {quote.status === "REQUESTED" ? "Prepare & Send Quote" : "View / Edit Quote"}
                          </s-button>

                          {quote.status !== "DECLINED" && quote.status !== "ACCEPTED" && (
                            <fetcher.Form method="post">
                              <input type="hidden" name="intent" value="decline_quote" />
                              <input type="hidden" name="quoteId" value={quote.id} />
                              <s-button type="submit" variant="tertiary">
                                Decline
                              </s-button>
                            </fetcher.Form>
                          )}
                        </s-stack>
                      </div>
                    </s-box>
                  );
                })}
              </s-stack>
            )}
          </s-box>
        </div>
      </s-section>

      {/* Staff Quote Builder Modal / Section */}
      {activeQuote && (
        <s-section heading={`Prepare Quote #${activeQuote.quoteNumber} - ${activeQuote.customerName}`}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <fetcher.Form method="post">
              <input type="hidden" name="intent" value="send_quote" />
              <input type="hidden" name="quoteId" value={activeQuote.id} />

              <s-stack direction="block" gap="base">
                <s-paragraph>
                  <strong>Customer:</strong> {activeQuote.customerName} ({activeQuote.customerEmail}) |{" "}
                  <strong>Company:</strong> {activeQuote.companyName || "N/A"}
                </s-paragraph>

                <div style={{ marginTop: "0.5rem" }}>
                  <s-heading>Quoted Line Items</s-heading>
                </div>

                {activeQuote.items.map((item) => (
                  <s-box key={item.id} padding="small" background="subdued" borderRadius="base">
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ flex: 1 }}>
                        <s-paragraph>
                          <strong>{item.productTitle}</strong> (SKU: {item.sku})
                        </s-paragraph>
                        <s-paragraph color="subdued">
                          Requested Qty: {item.quantity} case(s)
                        </s-paragraph>
                      </div>

                      <div>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 600 }}>
                          Unit Price ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          name={`price_${item.id}`}
                          defaultValue={item.unitPrice}
                          style={{ padding: "0.4rem", borderRadius: "4px", border: "1px solid #ccc", width: "120px" }}
                          required
                        />
                      </div>
                    </div>
                  </s-box>
                ))}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "0.25rem" }}>
                      LTL Freight Shipping Amount ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="freightAmount"
                      defaultValue={activeQuote.freightAmount}
                      placeholder="e.g. 150.00"
                      style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "0.25rem" }}>
                      Valid Until (Expiration Date)
                    </label>
                    <input
                      type="date"
                      name="validUntil"
                      defaultValue={
                        activeQuote.validUntil
                          ? new Date(activeQuote.validUntil).toISOString().split("T")[0]
                          : ""
                      }
                      style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
                  <s-button type="submit" variant="primary">
                    Send Quote & Trigger Shopify Invoice Email
                  </s-button>
                  <s-button variant="tertiary" onClick={() => setActiveQuoteId(null)}>
                    Cancel / Close
                  </s-button>
                </div>
              </s-stack>
            </fetcher.Form>
          </s-box>
        </s-section>
      )}
    </s-page>
  );
}
