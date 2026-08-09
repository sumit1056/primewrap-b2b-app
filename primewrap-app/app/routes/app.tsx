import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";

import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  // eslint-disable-next-line no-undef
  return { apiKey: process.env.SHOPIFY_API_KEY || "" };
};

export default function App() {
  const { apiKey } = useLoaderData<typeof loader>();

  return (
    <AppProvider embedded apiKey={apiKey}>
      <s-app-nav>
        <s-link href="/app">Home</s-link>
        <s-link href="/app/b2b-accounts">Business Accounts</s-link>
        <s-link href="/app/pricing-matrix">Pricing Matrix</s-link>
        <s-link href="/app/purchase-orders">Purchase Orders & Net-30</s-link>
        <s-link href="/app/quotes">Quotes</s-link>
        <s-link href="/app/tax-exemptions">Tax Exemptions</s-link>
        <s-link href="/app/analytics">Analytics & BI</s-link>
        <s-link href="/app/logistics">Logistics & Fulfillment</s-link>
        <s-link href="/app/cms-settings">App Settings & CMS</s-link>
        <s-link href="/app/additional">Additional page</s-link>
      </s-app-nav>








      <Outlet />
    </AppProvider>
  );
}

// Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
