import { getShopifyAccessToken } from "../utils/auth";
import { discoverCustomerAccountApi } from "../utils/shopifyAuth";

export interface CustomerOrder {
  id: string;
  name: string;
  processedAt: string;
  financialStatus: string | null;
  fulfillmentStatus: string;
  fulfillments: {
    nodes: Array<{ status: string | null }>;
  };
  totalPrice: {
    amount: string;
    currencyCode: string;
  };
  lineItems: {
    nodes: Array<{
      id: string;
      name: string;
      title: string;
      quantity: number;
      image: { url: string } | null;
      totalPrice: {
        amount: string;
        currencyCode: string;
      } | null;
    }>;
  };
}

export interface CustomerRefund {
  id: string;
  createdAt: string | null;
  returnName: string | null;
  totalRefunded: {
    amount: string;
    currencyCode: string;
  };
  order: {
    id: string;
    name: string;
    processedAt: string;
    financialStatus: string | null;
  };
}

interface CustomerOrdersResponse {
  data?: {
    customer?: {
      orders?: {
        nodes?: CustomerOrder[];
      };
    } | null;
  };
  errors?: Array<{ message: string }>;
}

interface CustomerRefundsResponse {
  data?: {
    customer?: {
      orders?: {
        nodes?: Array<{
          id: string;
          name: string;
          processedAt: string;
          financialStatus: string | null;
          refunds: Array<Omit<CustomerRefund, "order">>;
        }>;
        pageInfo?: {
          hasNextPage: boolean;
          endCursor: string | null;
        };
      } | null;
    } | null;
  };
  errors?: Array<{ message: string }>;
}

const CUSTOMER_ORDERS_QUERY = `
  query CustomerOrders {
    customer {
      orders(first: 10, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          financialStatus
          fulfillmentStatus
          fulfillments(first: 1) {
            nodes {
              status
            }
          }
          totalPrice {
            amount
            currencyCode
          }
          lineItems(first: 5) {
            nodes {
              id
              name
              title
              quantity
              image {
                url
              }
              totalPrice {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  }
`;

const CUSTOMER_REFUNDS_QUERY = `
  query CustomerRefunds($after: String) {
    customer {
      orders(first: 50, after: $after, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          financialStatus
          refunds {
            id
            createdAt
            returnName
            totalRefunded {
              amount
              currencyCode
            }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

export async function fetchCustomerOrders(
  signal?: AbortSignal,
): Promise<CustomerOrder[]> {
  const accessToken = getShopifyAccessToken();
  if (!accessToken) {
    throw new Error("Sign in with your Shopify account to view your orders.");
  }

  const { graphql_api: endpoint } = await discoverCustomerAccountApi();
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: CUSTOMER_ORDERS_QUERY }),
    signal,
  });
  const text = await response.text();

  if (!response.ok || !text.trim()) {
    throw new Error(
      `Unable to load your Shopify orders (HTTP ${response.status}).`,
    );
  }

  let payload: CustomerOrdersResponse;
  try {
    payload = JSON.parse(text) as CustomerOrdersResponse;
  } catch {
    throw new Error("Shopify returned an invalid order history response.");
  }
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join("; "));
  }
  if (!payload.data?.customer?.orders?.nodes) {
    throw new Error("Shopify did not return customer order history.");
  }

  return payload.data.customer.orders.nodes;
}

export async function fetchCustomerRefunds(
  signal?: AbortSignal,
): Promise<CustomerRefund[]> {
  const accessToken = getShopifyAccessToken();
  if (!accessToken) {
    throw new Error("Sign in with your Shopify account to view your refunds.");
  }

  const { graphql_api: endpoint } = await discoverCustomerAccountApi();
  const refunds: CustomerRefund[] = [];
  let after: string | null = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: CUSTOMER_REFUNDS_QUERY,
        variables: { after },
      }),
      signal,
    });
    const text = await response.text();

    if (!response.ok || !text.trim()) {
      throw new Error(
        `Unable to load your Shopify refunds (HTTP ${response.status}).`,
      );
    }

    let payload: CustomerRefundsResponse;
    try {
      payload = JSON.parse(text) as CustomerRefundsResponse;
    } catch {
      throw new Error("Shopify returned an invalid refund history response.");
    }
    if (payload.errors?.length) {
      throw new Error(payload.errors.map((error) => error.message).join("; "));
    }

    const orders = payload.data?.customer?.orders;
    if (!orders?.nodes || !orders.pageInfo) {
      throw new Error("Shopify did not return customer refund history.");
    }

    for (const order of orders.nodes) {
      for (const refund of order.refunds) {
        refunds.push({
          ...refund,
          order: {
            id: order.id,
            name: order.name,
            processedAt: order.processedAt,
            financialStatus: order.financialStatus,
          },
        });
      }
    }

    hasNextPage = orders.pageInfo.hasNextPage;
    const nextCursor = orders.pageInfo.endCursor;
    if (hasNextPage && (!nextCursor || nextCursor === after)) {
      throw new Error("Shopify returned an incomplete refund history page.");
    }
    after = nextCursor;
  }

  return refunds.sort((a, b) => {
    const dateA = Date.parse(a.createdAt ?? a.order.processedAt);
    const dateB = Date.parse(b.createdAt ?? b.order.processedAt);
    return dateB - dateA;
  });
}
