import 'server-only';

const apiBaseUrl = 'https://portal.centraloneglobal.com/api/v1';

type ApiErrorResponse = {
  error?: {
    code?: string;
    message?: string;
    request_id?: string;
  };
};

export type CatalogProduct = {
  product_id: string;
  display_name: string;
  category: string;
  product_type: string;
  region: string;
  currency: string;
  reseller_price: string;
  status: string;
  requires_target: boolean;
  target_schema: Array<{
    key: string;
    label: string;
    type: 'text' | 'select';
    options: Array<{ value: string; label: string }> | null;
  }>;
  in_stock: boolean;
  available_stock: number | null;
};

export type PlayerValidation = {
  success: true;
  status: 'valid' | 'invalid' | 'unverified';
  product_id: string;
  player?: { name?: string };
  reason?: string;
};

export type CentralOneOrder = {
  id: string;
  reference_code: string;
  status: string;
  total_sale_amount: string;
  currency: string;
};

export class CentralOneApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'CentralOneApiError';
  }
}

async function request<T>(
  path: string,
  init?: RequestInit & { revalidate?: number },
): Promise<T> {
  const apiKey = process.env.CENTRALONE_API_KEY;
  if (!apiKey) {
    throw new CentralOneApiError(
      'Central One API key is not configured on the server.',
      503,
      'centralone_not_configured',
    );
  }

  const { revalidate, ...requestInit } = init ?? {};
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...requestInit,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...requestInit.headers,
    },
    ...(revalidate === undefined ? { cache: 'no-store' as const } : { next: { revalidate } }),
    signal: AbortSignal.timeout(10_000),
  });

  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    throw new CentralOneApiError(
      'Central One returned an invalid JSON response.',
      502,
      'centralone_invalid_response',
    );
  }

  if (!response.ok) {
    const apiError = body as ApiErrorResponse;
    throw new CentralOneApiError(
      apiError.error?.message ?? 'Central One rejected the request.',
      response.status,
      apiError.error?.code ?? 'centralone_request_failed',
      apiError.error?.request_id,
    );
  }

  return body as T;
}

export function getCatalog() {
  return request<{ items: CatalogProduct[] }>('/catalog', { revalidate: 60 });
}

export function validatePlayer(productId: string, targetPayload: Record<string, string>) {
  return request<PlayerValidation>('/player/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product_id: productId, target_payload: targetPayload }),
  });
}

export function createCentralOneOrder(input: {
  idempotencyKey: string;
  productId: string;
  playerId: string;
  expectedUnitPrice: string;
}) {
  return request<{ order: CentralOneOrder; price_changes: unknown[] }>('/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': input.idempotencyKey,
    },
    body: JSON.stringify({
      items: [
        {
          catalog_item_id: input.productId,
          quantity: 1,
          target_payload: { player_id: input.playerId },
          expected_unit_price: Number(input.expectedUnitPrice),
        },
      ],
    }),
  });
}

export function getCentralOneOrder(orderId: string) {
  return request<{ order: CentralOneOrder & { failure?: { code: string } } }>(
    `/orders/${encodeURIComponent(orderId)}`,
  );
}
