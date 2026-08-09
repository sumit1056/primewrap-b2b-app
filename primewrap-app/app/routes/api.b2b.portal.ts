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
      include: {
        quotes: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        purchaseOrders: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        taxCertificates: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        orderTemplates: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!account) {
      return Response.json({ error: "Business Account not found" }, { status: 404 });
    }

    return Response.json({
      success: true,
      account: {
        id: account.id,
        companyName: account.companyName,
        status: account.status,
        pricingTier: account.pricingTier,
        net30Status: account.net30Status,
        taxExemptStatus: account.taxExemptStatus,
      },
      quotes: account.quotes,
      purchaseOrders: account.purchaseOrders,
      taxCertificate: account.taxCertificates[0] || null,
      orderTemplates: account.orderTemplates,
    });
  } catch (error) {
    console.error("Error loading B2B portal data:", error);
    return Response.json({ error: "Failed to load portal data" }, { status: 500 });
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

    const { intent, shopifyCustomerId, templateName, items } = body;

    if (!shopifyCustomerId) {
      return Response.json({ error: "shopifyCustomerId is required" }, { status: 400 });
    }

    const account = await db.businessAccount.findUnique({
      where: { shopifyCustomerId: String(shopifyCustomerId) },
    });

    if (!account) {
      return Response.json({ error: "Business Account not found" }, { status: 404 });
    }

    if (intent === "create_template") {
      if (!templateName) {
        return Response.json({ error: "templateName is required" }, { status: 400 });
      }

      const itemsJson = typeof items === "string" ? items : JSON.stringify(items || []);

      const template = await db.orderTemplate.create({
        data: {
          businessAccountId: account.id,
          templateName: String(templateName),
          itemsJson,
        },
      });


      return Response.json({ success: true, template });
    }

    if (intent === "delete_template") {
      const templateId = String(body.templateId);

      await db.orderTemplate.delete({
        where: { id: templateId },
      });

      return Response.json({ success: true });
    }

    return Response.json({ error: "Invalid intent" }, { status: 400 });
  } catch (error) {
    console.error("Error performing portal action:", error);
    return Response.json({ error: "Failed to process portal action" }, { status: 500 });
  }
};
