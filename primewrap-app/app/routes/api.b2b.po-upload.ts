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
    }

    const {
      shopifyCustomerId,
      poNumber,
      fileUrl,
      shopifyOrderId,
      totalAmount,
    } = body;

    if (!shopifyCustomerId || !poNumber || !fileUrl) {
      return Response.json(
        { error: "shopifyCustomerId, poNumber, and fileUrl are required" },
        { status: 400 }
      );
    }

    const account = await db.businessAccount.findUnique({
      where: { shopifyCustomerId: String(shopifyCustomerId) },
    });

    if (!account) {
      return Response.json(
        { error: "No Business Account found. Apply for a Business Account first." },
        { status: 404 }
      );
    }

    if (account.status !== "APPROVED") {
      return Response.json(
        { error: "PO Upload is available only for approved Business Accounts." },
        { status: 403 }
      );
    }

    const purchaseOrder = await db.purchaseOrder.create({
      data: {
        businessAccountId: account.id,
        poNumber: String(poNumber).trim(),
        fileUrl: String(fileUrl),
        shopifyOrderId: shopifyOrderId ? String(shopifyOrderId) : null,
        totalAmount: totalAmount ? parseFloat(String(totalAmount)) : null,
        status: "SUBMITTED",
      },
    });

    return Response.json({
      success: true,
      message: "Purchase Order uploaded successfully",
      purchaseOrder: {
        id: purchaseOrder.id,
        poNumber: purchaseOrder.poNumber,
        status: purchaseOrder.status,
      },
    });
  } catch (error) {
    console.error("Error uploading Purchase Order:", error);
    return Response.json(
      { error: "Failed to upload Purchase Order" },
      { status: 500 }
    );
  }
};
