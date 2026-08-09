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

    const { shopifyCustomerId, certificateNumber, fileUrl, expiresAt } = body;

    if (!shopifyCustomerId || !fileUrl) {
      return Response.json(
        { error: "shopifyCustomerId and fileUrl are required" },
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

    const certificate = await db.taxExemptionCertificate.create({
      data: {
        businessAccountId: account.id,
        certificateNumber: certificateNumber ? String(certificateNumber) : null,
        fileUrl: String(fileUrl),
        expiresAt: expiresAt ? new Date(String(expiresAt)) : null,
        status: "PENDING",
      },
    });

    await db.businessAccount.update({
      where: { id: account.id },
      data: {
        taxExemptStatus: "PENDING",
        internalNotes: {
          create: {
            authorName: "System",
            content: `Tax Exemption Certificate uploaded (${certificateNumber || "No cert #"}). Pending review.`,
          },
        },
      },
    });

    return Response.json({
      success: true,
      message: "Tax exemption certificate uploaded successfully",
      certificate: {
        id: certificate.id,
        certificateNumber: certificate.certificateNumber,
        status: certificate.status,
      },
    });
  } catch (error) {
    console.error("Error uploading tax exemption certificate:", error);
    return Response.json(
      { error: "Failed to upload tax exemption certificate" },
      { status: 500 }
    );
  }
};
