import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const customerId = url.searchParams.get("customerId");

  if (!customerId) {
    return Response.json({ error: "customerId parameter is required" }, { status: 400 });
  }

  try {
    const account = await db.businessAccount.findUnique({
      where: { shopifyCustomerId: customerId },
    });

    if (!account) {
      return Response.json({ error: "Business Account not found" }, { status: 404 });
    }

    return Response.json({
      success: true,
      companyName: account.companyName,
      shopifyCustomerId: account.shopifyCustomerId,
      isB2BApproved: account.status === "APPROVED",
    });
  } catch (error) {
    console.error("Error loading B2B addresses:", error);
    return Response.json({ error: "Failed to load addresses" }, { status: 500 });
  }
};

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
    }

    const {
      shopifyCustomerId,
      nickname,
      address1,
      address2,
      city,
      province,
      zip,
      country = "United States",
      phone,
    } = body;

    if (!shopifyCustomerId || !address1 || !city || !province || !zip) {
      return Response.json(
        { error: "shopifyCustomerId, address1, city, province, and zip are required" },
        { status: 400 }
      );
    }

    const account = await db.businessAccount.findUnique({
      where: { shopifyCustomerId: String(shopifyCustomerId) },
    });

    if (!account) {
      return Response.json({ error: "Business Account not found" }, { status: 404 });
    }

    // Append internal system note logging new warehouse address nickname
    await db.internalNote.create({
      data: {
        businessAccountId: account.id,
        authorName: "System",
        content: `New Warehouse Shipping Location added: "${nickname || "Warehouse"}" - ${address1}, ${city}, ${province} ${zip}`,
      },
    });

    return Response.json({
      success: true,
      message: "Warehouse shipping location saved successfully",
      location: {
        nickname: nickname || "Warehouse Location",
        address1,
        address2,
        city,
        province,
        zip,
        country,
        phone,
      },
    });
  } catch (error) {
    console.error("Error saving B2B address location:", error);
    return Response.json({ error: "Failed to save shipping location" }, { status: 500 });
  }
};
