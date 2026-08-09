import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  // Fetch recent B2B orders via Shopify Admin GraphQL API
  const response = await admin.graphql(
    `#graphql
    query getB2BOrders {
      orders(first: 20, sortKey: CREATED_AT, reverse: true) {
        nodes {
          id
          name
          createdAt
          displayFulfillmentStatus
          totalPriceSet {
            shopMoney { amount currencyCode }
          }
          customer {
            displayName
            email
          }
          shippingAddress {
            address1
            address2
            city
            province
            zip
          }
        }
      }
    }`
  );

  const json = await response.json();
  const rawOrders = json.data?.orders?.nodes || [];

  // Cross-reference customer emails with Prisma Business Accounts
  const businessAccounts = await db.businessAccount.findMany({
    select: {
      companyName: true,
      shopifyCustomerId: true,
      status: true,
    },
  });

  const companyMap = new Map(businessAccounts.map((a) => [a.companyName, a]));

  const orders = rawOrders.map((order: any) => ({
    id: order.id,
    name: order.name,
    createdAt: order.createdAt,
    fulfillmentStatus: order.displayFulfillmentStatus || "UNFULFILLED",
    totalAmount: parseFloat(order.totalPriceSet?.shopMoney?.amount || "0"),
    customerName: order.customer?.displayName || "Guest",
    customerEmail: order.customer?.email || "",
    companyName: companyMap.get(order.customer?.displayName)?.companyName || "Business Client",
    address: order.shippingAddress
      ? `${order.shippingAddress.address1}, ${order.shippingAddress.city}, ${order.shippingAddress.province} ${order.shippingAddress.zip}`
      : "Warehouse Pickup (Taylor, MI)",
  }));

  const stats = {
    total: orders.length,
    unfulfilled: orders.filter((o: any) => o.fulfillmentStatus === "UNFULFILLED").length,
    fulfilled: orders.filter((o: any) => o.fulfillmentStatus === "FULFILLED").length,
  };

  return { orders, stats };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const orderId = String(formData.get("orderId"));
  const trackingNumber = String(formData.get("trackingNumber") || "PW-LOCAL-TRUCK");
  const shippingCarrier = String(formData.get("shippingCarrier") || "PrimeWrap Fleet");

  if (intent === "fulfill_order") {
    // Execute Shopify Admin GraphQL fulfillmentCreateV2
    const fulfillmentResponse = await admin.graphql(
      `#graphql
      mutation b2bCreateFulfillment($fulfillment: FulfillmentV2Input!) {
        fulfillmentCreateV2(fulfillment: $fulfillment) {
          fulfillment { id status }
          userErrors { field message }
        }
      }`,
      {
        variables: {
          fulfillment: {
            lineItemsByFulfillmentOrder: [
              {
                fulfillmentOrderId: orderId,
              },
            ],
            trackingInfo: {
              company: shippingCarrier,
              number: trackingNumber,
            },
          },
        },
      }
    );

    const result = await fulfillmentResponse.json();
    return Response.json({ success: true, result });
  }

  return Response.json({ error: "Invalid intent" }, { status: 400 });
};

export default function LogisticsAdmin() {
  const { orders, stats } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");

  const filteredOrders = orders.filter((o: any) => {
    if (selectedFilter === "UNFULFILLED") return o.fulfillmentStatus === "UNFULFILLED";
    if (selectedFilter === "FULFILLED") return o.fulfillmentStatus === "FULFILLED";
    return true;
  });

  return (
    <s-page heading="Logistics, Fulfillment & Dispatch">
      {/* Metrics Banner */}
      <s-section heading="Logistics Overview">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Total Orders</s-text>
            <s-heading>{stats.total}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Unfulfilled Orders</s-text>
            <s-heading>{stats.unfulfilled}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Fulfilled & Dispatched</s-text>
            <s-heading>{stats.fulfilled}</s-heading>
          </s-box>
        </s-stack>
      </s-section>

      {/* Filter Bar */}
      <s-section heading="Dispatch Management">
        <s-stack direction="inline" gap="small">
          <s-button
            variant={selectedFilter === "ALL" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("ALL")}
          >
            All ({stats.total})
          </s-button>
          <s-button
            variant={selectedFilter === "UNFULFILLED" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("UNFULFILLED")}
          >
            Unfulfilled ({stats.unfulfilled})
          </s-button>
          <s-button
            variant={selectedFilter === "FULFILLED" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("FULFILLED")}
          >
            Fulfilled ({stats.fulfilled})
          </s-button>
        </s-stack>

        {/* Orders List */}
        <div style={{ marginTop: "1rem" }}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            {filteredOrders.length === 0 ? (
              <s-paragraph color="subdued">No orders found for this status filter.</s-paragraph>
            ) : (
              <s-stack direction="block" gap="base">
                {filteredOrders.map((order: any) => (
                  <s-box key={order.id} padding="base" borderWidth="base" borderRadius="base">
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ flex: 1 }}>
                        <s-heading>
                          Order {order.name} — {order.customerName} ({order.companyName})
                        </s-heading>
                        <s-paragraph>
                          Destination: <strong>{order.address}</strong>
                        </s-paragraph>
                        <s-paragraph color="subdued">
                          Total: ${order.totalAmount.toFixed(2)} | Date:{" "}
                          {new Date(order.createdAt).toLocaleDateString()}
                        </s-paragraph>
                      </div>

                      {/* Fulfillment Status Badge */}
                      <div
                        style={{
                          padding: "0.4rem 0.8rem",
                          borderRadius: "4px",
                          fontWeight: 600,
                          background: order.fulfillmentStatus === "FULFILLED" ? "#d1fae5" : "#fef3c7",
                          color: order.fulfillmentStatus === "FULFILLED" ? "#065f46" : "#92400e",
                        }}
                      >
                        {order.fulfillmentStatus}
                      </div>

                      {/* Fulfill Action */}
                      {order.fulfillmentStatus !== "FULFILLED" && (
                        <fetcher.Form method="post">
                          <input type="hidden" name="intent" value="fulfill_order" />
                          <input type="hidden" name="orderId" value={order.id} />
                          <s-stack direction="inline" gap="small">
                            <input
                              type="text"
                              name="trackingNumber"
                              placeholder="Tracking # or Local Driver"
                              style={{ padding: "0.4rem", borderRadius: "4px", border: "1px solid #ccc", width: "160px" }}
                            />
                            <s-button type="submit" variant="primary">
                              Fulfill & Dispatch
                            </s-button>
                          </s-stack>
                        </fetcher.Form>
                      )}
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
