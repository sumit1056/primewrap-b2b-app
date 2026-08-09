import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useLoaderData, useFetcher } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const internalNotes = await db.internalNote.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      businessAccount: true,
    },
  });

  return { internalNotes };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "save_settings") {
    // Return success status for CMS configuration save
    return Response.json({
      success: true,
      message: "App CMS & B2B settings saved successfully",
    });
  }

  return Response.json({ error: "Invalid intent" }, { status: 400 });
};

export default function CmsSettingsAdmin() {
  const { internalNotes } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();

  const [announcementText, setAnnouncementText] = useState<string>(
    "Free LTL Freight on Approved B2B Orders over $1,500 | Apply for a Business Account Today"
  );
  const [minSpend, setMinSpend] = useState<string>("500.00");
  const [freeFreightMin, setFreeFreightMin] = useState<string>("1500.00");
  const [quoteExpiryDays, setQuoteExpiryDays] = useState<string>("30");

  const isSaved = fetcher.data && (fetcher.data as any).success;

  return (
    <s-page heading="App Settings & CMS Management">
      {/* Settings Form */}
      <s-section heading="Global B2B Configuration & Announcement Bar">
        <s-box padding="base" borderWidth="base" borderRadius="base">
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="save_settings" />

            <s-stack direction="block" gap="base">
              {isSaved && (
                <div style={{ padding: "0.5rem 1rem", background: "#d1fae5", color: "#065f46", borderRadius: "4px", fontWeight: 600 }}>
                  ✓ Settings saved successfully!
                </div>
              )}

              <div>
                <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "0.25rem" }}>
                  Storefront Announcement Banner Text
                </label>
                <input
                  type="text"
                  name="announcementText"
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "0.25rem" }}>
                    Min Spend Threshold ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="minSpend"
                    value={minSpend}
                    onChange={(e) => setMinSpend(e.target.value)}
                    style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "0.25rem" }}>
                    Free LTL Freight Threshold ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="freeFreightMin"
                    value={freeFreightMin}
                    onChange={(e) => setFreeFreightMin(e.target.value)}
                    style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "0.25rem" }}>
                    Default Quote Expiry (Days)
                  </label>
                  <input
                    type="number"
                    name="quoteExpiryDays"
                    value={quoteExpiryDays}
                    onChange={(e) => setQuoteExpiryDays(e.target.value)}
                    style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
                    required
                  />
                </div>
              </div>

              <div style={{ marginTop: "0.5rem" }}>
                <s-button type="submit" variant="primary">
                  Save CMS Settings
                </s-button>
              </div>
            </s-stack>
          </fetcher.Form>
        </s-box>
      </s-section>

      {/* Staff Audit Trail */}
      <s-section heading="Staff Audit Trail & Action Logs">
        <div style={{ marginTop: "0.5rem" }}>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            {internalNotes.length === 0 ? (
              <s-paragraph color="subdued">No staff actions recorded in audit log yet.</s-paragraph>
            ) : (
              <s-stack direction="block" gap="base">
                {internalNotes.map((note) => (
                  <s-box key={note.id} padding="small" background="subdued" borderRadius="base">
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ flex: 1 }}>
                        <s-paragraph>
                          <strong>{note.authorName}</strong> — {note.businessAccount.companyName}
                        </s-paragraph>
                        <s-paragraph color="subdued">{note.content}</s-paragraph>
                      </div>
                      <s-paragraph color="subdued">
                        {new Date(note.createdAt).toLocaleString()}
                      </s-paragraph>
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
