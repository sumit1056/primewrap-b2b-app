import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import db from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const quoteNumber = url.searchParams.get("quoteNumber");
  const quoteId = url.searchParams.get("quoteId");

  if (!quoteNumber && !quoteId) {
    return Response.json(
      { error: "quoteNumber or quoteId is required" },
      { status: 400 }
    );
  }

  try {
    const quote = await db.quote.findFirst({
      where: {
        OR: [
          { quoteNumber: quoteNumber || undefined },
          { id: quoteId || undefined },
        ],
      },
    });

    if (!quote) {
      return Response.json({ error: "Quote not found" }, { status: 404 });
    }

    if (quote.status !== "SENT") {
      return Response.json(
        { error: `Quote cannot be accepted. Current status: ${quote.status}` },
        { status: 400 }
      );
    }

    const updated = await db.quote.update({
      where: { id: quote.id },
      data: { status: "ACCEPTED" },
    });

    return Response.json({
      success: true,
      message: "Quote accepted successfully",
      quote: {
        quoteNumber: updated.quoteNumber,
        status: updated.status,
      },
    });
  } catch (error) {
    console.error("Error accepting quote:", error);
    return Response.json({ error: "Failed to accept quote" }, { status: 500 });
  }
};

export const action = async (args: ActionFunctionArgs) => {
  return loader(args);
};
