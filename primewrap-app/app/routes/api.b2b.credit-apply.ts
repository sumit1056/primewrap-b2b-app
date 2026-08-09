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
      taxId,
      tradeReferences,
      bankReference,
      estimatedMonthlyVolume,
    } = body;

    if (!shopifyCustomerId) {
      return Response.json(
        { error: "shopifyCustomerId is required" },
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

    const updatedAccount = await db.businessAccount.update({
      where: { id: account.id },
      data: {
        net30Status: "PENDING",
        fein: taxId ? String(taxId) : account.fein,
        estimatedMonthlySpend: estimatedMonthlyVolume
          ? parseFloat(String(estimatedMonthlyVolume))
          : account.estimatedMonthlySpend,
        internalNotes: {
          create: {
            authorName: "System",
            content: `Net-30 Credit Application submitted. Tax ID: ${taxId || "N/A"}, Trade Refs: ${tradeReferences || "N/A"}, Bank Ref: ${bankReference || "N/A"}`,
          },
        },
      },
    });

    return Response.json({
      success: true,
      message: "Net-30 Credit Application submitted for review",
      net30Status: updatedAccount.net30Status,
    });
  } catch (error) {
    console.error("Error submitting Net-30 credit application:", error);
    return Response.json(
      { error: "Failed to submit Net-30 credit application" },
      { status: 500 }
    );
  }
};
