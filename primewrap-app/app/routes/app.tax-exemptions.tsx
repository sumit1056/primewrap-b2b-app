import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const certificates = await db.taxExemptionCertificate.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      businessAccount: true,
    },
  });

  const stats = {
    total: certificates.length,
    pending: certificates.filter((c) => c.status === "PENDING").length,
    approved: certificates.filter((c) => c.status === "APPROVED").length,
    expired: certificates.filter((c) => c.status === "EXPIRED").length,
  };

  return { certificates, stats };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const certId = String(formData.get("certId"));

  const cert = await db.taxExemptionCertificate.findUnique({
    where: { id: certId },
    include: { businessAccount: true },
  });

  if (!cert) {
    return Response.json({ error: "Certificate not found" }, { status: 404 });
  }

  if (intent === "approve_tax") {
    // Update Prisma Status
    await db.taxExemptionCertificate.update({
      where: { id: certId },
      data: { status: "APPROVED" },
    });

    await db.businessAccount.update({
      where: { id: cert.businessAccountId },
      data: {
        taxExemptStatus: "APPROVED",
        internalNotes: {
          create: {
            authorName: "Staff",
            content: `Tax Exemption Certificate #${cert.certificateNumber || "N/A"} APPROVED.`,
          },
        },
      },
    });

    // Execute Shopify Admin GraphQL Customer Update to set taxExempt: true
    if (cert.businessAccount.shopifyCustomerId) {
      const gid = cert.businessAccount.shopifyCustomerId.startsWith("gid://")
        ? cert.businessAccount.shopifyCustomerId
        : `gid://shopify/Customer/${cert.businessAccount.shopifyCustomerId}`;

      await admin.graphql(
        `#graphql
        mutation b2bSetTaxExempt($input: CustomerInput!) {
          customerUpdate(input: $input) {
            customer { id taxExempt }
            userErrors { field message }
          }
        }`,
        {
          variables: {
            input: {
              id: gid,
              taxExempt: true,
            },
          },
        }
      );
    }

    return Response.json({ success: true });
  }

  if (intent === "reject_tax") {
    await db.taxExemptionCertificate.update({
      where: { id: certId },
      data: { status: "EXPIRED" },
    });

    await db.businessAccount.update({
      where: { id: cert.businessAccountId },
      data: {
        taxExemptStatus: "NOT_APPLIED",
        internalNotes: {
          create: {
            authorName: "Staff",
            content: `Tax Exemption Certificate #${cert.certificateNumber || "N/A"} REJECTED.`,
          },
        },
      },
    });

    if (cert.businessAccount.shopifyCustomerId) {
      const gid = cert.businessAccount.shopifyCustomerId.startsWith("gid://")
        ? cert.businessAccount.shopifyCustomerId
        : `gid://shopify/Customer/${cert.businessAccount.shopifyCustomerId}`;

      await admin.graphql(
        `#graphql
        mutation b2bRevokeTaxExempt($input: CustomerInput!) {
          customerUpdate(input: $input) {
            customer { id taxExempt }
            userErrors { field message }
          }
        }`,
        {
          variables: {
            input: {
              id: gid,
              taxExempt: false,
            },
          },
        }
      );
    }

    return Response.json({ success: true });
  }

  return Response.json({ error: "Invalid intent" }, { status: 400 });
};

export default function TaxExemptionsAdmin() {
  const { certificates, stats } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");

  const filteredCerts = certificates.filter((c) => {
    if (selectedFilter === "PENDING") return c.status === "PENDING";
    if (selectedFilter === "APPROVED") return c.status === "APPROVED";
    if (selectedFilter === "EXPIRED") return c.status === "EXPIRED";
    return true;
  });

  const now = new Date();

  return (
    <s-page heading="Tax Exemption Certificates & Approvals">
      {/* Metrics Banner */}
      <s-section heading="Tax Exemption Overview">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Total Certificates</s-text>
            <s-heading>{stats.total}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Pending Review</s-text>
            <s-heading>{stats.pending}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Approved Tax Exempt Accounts</s-text>
            <s-heading>{stats.approved}</s-heading>
          </s-box>

          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text color="subdued">Expired Certificates</s-text>
            <s-heading>{stats.expired}</s-heading>
          </s-box>
        </s-stack>
      </s-section>

      {/* Filter Tabs */}
      <s-section heading="Manage Tax Exemptions">
        <s-stack direction="inline" gap="small">
          <s-button
            variant={selectedFilter === "ALL" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("ALL")}
          >
            All ({stats.total})
          </s-button>
          <s-button
            variant={selectedFilter === "PENDING" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("PENDING")}
          >
            Pending ({stats.pending})
          </s-button>
          <s-button
            variant={selectedFilter === "APPROVED" ? "primary" : "secondary"}
            onClick={() => setSelectedFilter("APPROVED")}
          >
            Approved ({stats.approved})
          </s-button>
        </s-stack>

        {/* Certificates List */}
        <div style={{ marginTop: "1rem" }}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            {filteredCerts.length === 0 ? (
              <s-paragraph color="subdued">No tax exemption certificates found for this status.</s-paragraph>
            ) : (
              <s-stack direction="block" gap="base">
                {filteredCerts.map((cert) => {
                  const isExpired = cert.expiresAt && new Date(cert.expiresAt) < now;
                  return (
                    <s-box key={cert.id} padding="base" borderWidth="base" borderRadius="base">
                      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                        <div style={{ flex: 1 }}>
                          <s-heading>
                            {cert.businessAccount.companyName} — Cert #: {cert.certificateNumber || "N/A"}
                          </s-heading>
                          <s-paragraph>
                            Document:{" "}
                            <a
                              href={cert.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{ color: "#2563eb", textDecoration: "underline" }}
                            >
                              View Tax Exemption Document (PDF/Image)
                            </a>
                          </s-paragraph>
                          <s-paragraph color="subdued">
                            Expires:{" "}
                            {cert.expiresAt
                              ? new Date(cert.expiresAt).toLocaleDateString()
                              : "No Expiration Date"}{" "}
                            | Uploaded: {new Date(cert.createdAt).toLocaleDateString()}
                          </s-paragraph>
                        </div>

                        {/* Status Badge */}
                        <div
                          style={{
                            padding: "0.4rem 0.8rem",
                            borderRadius: "4px",
                            fontWeight: 600,
                            background:
                              cert.status === "APPROVED" && !isExpired
                                ? "#d1fae5"
                                : isExpired
                                ? "#fee2e2"
                                : "#fef3c7",
                            color:
                              cert.status === "APPROVED" && !isExpired
                                ? "#065f46"
                                : isExpired
                                ? "#991b1b"
                                : "#92400e",
                          }}
                        >
                          {isExpired ? "EXPIRED" : cert.status}
                        </div>

                        {/* Actions */}
                        <s-stack direction="inline" gap="small">
                          {cert.status !== "APPROVED" && (
                            <fetcher.Form method="post">
                              <input type="hidden" name="intent" value="approve_tax" />
                              <input type="hidden" name="certId" value={cert.id} />
                              <s-button type="submit" variant="primary">
                                Approve Tax Exempt
                              </s-button>
                            </fetcher.Form>
                          )}

                          {cert.status === "APPROVED" && (
                            <fetcher.Form method="post">
                              <input type="hidden" name="intent" value="reject_tax" />
                              <input type="hidden" name="certId" value={cert.id} />
                              <s-button type="submit" variant="tertiary">
                                Revoke Exemption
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
    </s-page>
  );
}
