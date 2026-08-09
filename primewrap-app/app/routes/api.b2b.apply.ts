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
      companyName,
      fein,
      phone,
      website,
      industry,
      estimatedMonthlySpend,
    } = body;

    if (!shopifyCustomerId || !companyName) {
      return Response.json(
        { error: "shopifyCustomerId and companyName are required" },
        { status: 400 }
      );
    }

    const spendAmount = estimatedMonthlySpend
      ? parseFloat(String(estimatedMonthlySpend))
      : null;

    const account = await db.businessAccount.upsert({
      where: { shopifyCustomerId: String(shopifyCustomerId) },
      update: {
        companyName: String(companyName),
        fein: fein ? String(fein) : null,
        phone: phone ? String(phone) : null,
        website: website ? String(website) : null,
        industry: industry ? String(industry) : null,
        estimatedMonthlySpend: spendAmount,
        status: "PENDING",
      },
      create: {
        shopifyCustomerId: String(shopifyCustomerId),
        companyName: String(companyName),
        fein: fein ? String(fein) : null,
        phone: phone ? String(phone) : null,
        website: website ? String(website) : null,
        industry: industry ? String(industry) : null,
        estimatedMonthlySpend: spendAmount,
        status: "PENDING",
      },
    });

    return Response.json({
      success: true,
      message: "Business account application submitted successfully",
      account: {
        id: account.id,
        companyName: account.companyName,
        status: account.status,
      },
    });
  } catch (error) {
    console.error("Error submitting business account application:", error);
    return Response.json(
      { error: "Failed to submit application" },
      { status: 500 }
    );
  }
};
