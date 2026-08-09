import type { ActionFunctionArgs } from "react-router";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    let body: any;
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      body = await request.json();
    } else {
      const formData = await request.formData();
      body = Object.fromEntries(formData);
      if (typeof body.items === "string") {
        try {
          body.items = JSON.parse(body.items);
        } catch {
          body.items = [];
        }
      }
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      companyName,
      shopifyCustomerId,
      items = [],
    } = body;

    if (!customerName || !customerEmail) {
      return Response.json(
        { error: "customerName and customerEmail are required" },
        { status: 400 }
      );
    }

    const quoteNumber = `PWQ-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    let subtotal = 0;
    const parsedItems = Array.isArray(items) ? items : [];

    const quoteItemsData = parsedItems.map((item: any) => {
      const qty = parseInt(String(item.quantity || 1), 10);
      const price = parseFloat(String(item.unitPrice || 0));
      const total = qty * price;
      subtotal += total;

      return {
        sku: String(item.sku || "CUSTOM-SKU").toUpperCase(),
        productTitle: String(item.productTitle || "Custom Packaging Product"),
        variantTitle: item.variantTitle ? String(item.variantTitle) : null,
        quantity: qty,
        unitPrice: price,
        totalPrice: total,
      };
    });

    let businessAccountId: string | null = null;
    if (shopifyCustomerId) {
      const account = await db.businessAccount.findUnique({
        where: { shopifyCustomerId: String(shopifyCustomerId) },
      });
      if (account) {
        businessAccountId = account.id;
      }
    }

    const quote = await db.quote.create({
      data: {
        quoteNumber,
        businessAccountId,
        shopifyCustomerId: shopifyCustomerId ? String(shopifyCustomerId) : null,
        customerName: String(customerName),
        customerEmail: String(customerEmail),
        customerPhone: customerPhone ? String(customerPhone) : null,
        companyName: companyName ? String(companyName) : null,
        status: "REQUESTED",
        subtotal,
        totalAmount: subtotal,
        items: {
          create: quoteItemsData,
        },
      },
      include: {
        items: true,
      },
    });

    return Response.json({
      success: true,
      message: "Quote request submitted successfully",
      quote: {
        id: quote.id,
        quoteNumber: quote.quoteNumber,
        status: quote.status,
        itemCount: quote.items.length,
      },
    });
  } catch (error) {
    console.error("Error submitting quote request:", error);
    return Response.json(
      { error: "Failed to submit quote request" },
      { status: 500 }
    );
  }
};
