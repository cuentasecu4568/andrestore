import { createHash, timingSafeEqual } from 'node:crypto';

export type WompiEnvironment = 'test' | 'prod';

export type WompiTransaction = {
  id: string;
  reference: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
  amount_in_cents: number;
  currency: string;
};

type WompiEvent = {
  event: string;
  environment: string;
  timestamp: number;
  signature: { properties: string[]; checksum: string };
  data: Record<string, unknown>;
};

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not configured.`);
  }
  return value;
}

export function wompiEnvironment(): WompiEnvironment {
  const environment = process.env.WOMPI_ENV ?? 'test';
  if (environment !== 'test' && environment !== 'prod') {
    throw new Error('WOMPI_ENV must be "test" or "prod".');
  }
  return environment;
}

export function getWompiConfig() {
  const environment = wompiEnvironment();
  const publicKey = requiredEnv('WOMPI_PUBLIC_KEY');
  const privateKey = requiredEnv('WOMPI_PRIVATE_KEY');
  const integritySecret = requiredEnv('WOMPI_INTEGRITY_SECRET');
  const eventsSecret = requiredEnv('WOMPI_EVENTS_SECRET');
  const keyPrefix = environment === 'test' ? '_test_' : '_prod_';
  const secretPrefix = environment === 'test' ? 'test_' : 'prod_';

  if (
    !publicKey.startsWith(`pub${keyPrefix}`) ||
    !privateKey.startsWith(`prv${keyPrefix}`) ||
    !integritySecret.startsWith(secretPrefix) ||
    !eventsSecret.startsWith(secretPrefix)
  ) {
    throw new Error(`Wompi credentials do not match the ${environment} environment.`);
  }

  return { environment, publicKey, privateKey, integritySecret, eventsSecret };
}

export function createWompiCheckoutUrl(orderCode: string, amountCop: number) {
  const { publicKey, integritySecret } = getWompiConfig();
  const appBaseUrl = new URL(requiredEnv('APP_BASE_URL'));
  if (
    (appBaseUrl.protocol !== 'https:' &&
      !(appBaseUrl.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(appBaseUrl.hostname))) ||
    appBaseUrl.username ||
    appBaseUrl.password
  ) {
    throw new Error('APP_BASE_URL must use HTTPS, except for local development.');
  }
  const redirectUrl = new URL('/order', appBaseUrl);
  redirectUrl.searchParams.set('reference', orderCode);
  const amountInCents = amountCop * 100;
  const integritySignature = createHash('sha256')
    .update(`${orderCode}${amountInCents}COP${integritySecret}`)
    .digest('hex');
  const checkoutUrl = new URL('https://checkout.wompi.co/p/');

  checkoutUrl.searchParams.set('public-key', publicKey);
  checkoutUrl.searchParams.set('currency', 'COP');
  checkoutUrl.searchParams.set('amount-in-cents', String(amountInCents));
  checkoutUrl.searchParams.set('reference', orderCode);
  checkoutUrl.searchParams.set('signature:integrity', integritySignature);
  checkoutUrl.searchParams.set('redirect-url', redirectUrl.toString());

  return checkoutUrl.toString();
}

function resolveEventProperty(event: WompiEvent, path: string) {
  const parts = path.split('.');
  let value: unknown = event.data;
  for (const part of parts) {
    if (typeof value !== 'object' || value === null || !(part in value)) {
      throw new Error('Wompi event signature contains an unknown property.');
    }
    value = (value as Record<string, unknown>)[part];
  }
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error('Wompi event signature property has an invalid value.');
  }
  return String(value);
}

export function verifyWompiEvent(value: unknown): value is WompiEvent {
  if (!isRecord(value)) {
    return false;
  }

  const event = value;
  const signature = event.signature;
  const data = event.data;
  if (
    typeof event.timestamp !== 'number' ||
    typeof event.environment !== 'string' ||
    typeof event.event !== 'string' ||
    !isRecord(signature) ||
    !Array.isArray(signature.properties) ||
    !signature.properties.every((property) => typeof property === 'string') ||
    typeof signature.checksum !== 'string' ||
    !isRecord(data)
  ) {
    return false;
  }

  const { eventsSecret } = getWompiConfig();
  let signedValues: string;
  try {
    signedValues = signature.properties
      .map((property) => resolveEventProperty(event as unknown as WompiEvent, property))
      .join('');
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'Wompi event signature contains an unknown property.' ||
        error.message === 'Wompi event signature property has an invalid value.')
    ) {
      return false;
    }
    throw error;
  }
  const expectedChecksum = createHash('sha256')
    .update(`${signedValues}${event.timestamp}${eventsSecret}`)
    .digest('hex')
    .toUpperCase();

  const receivedChecksum = signature.checksum.toUpperCase();
  if (!/^[A-F0-9]{64}$/.test(receivedChecksum)) {
    return false;
  }

  const expected = Buffer.from(expectedChecksum, 'hex');
  const received = Buffer.from(receivedChecksum, 'hex');
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isWompiTransaction(value: unknown): value is WompiTransaction {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.reference === 'string' &&
    typeof value.status === 'string' &&
    ['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'].includes(value.status) &&
    typeof value.amount_in_cents === 'number' &&
    Number.isInteger(value.amount_in_cents) &&
    typeof value.currency === 'string'
  );
}

export async function getWompiTransaction(transactionId: string) {
  const { environment, privateKey } = getWompiConfig();
  const apiBase =
    environment === 'test' ? 'https://sandbox.wompi.co/v1' : 'https://production.wompi.co/v1';
  const response = await fetch(`${apiBase}/transactions/${encodeURIComponent(transactionId)}`, {
    headers: { Authorization: `Bearer ${privateKey}`, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });

  const body: unknown = await response.json();
  if (!response.ok || !isRecord(body) || !isWompiTransaction(body.data)) {
    throw new Error(`Could not verify the Wompi transaction (HTTP ${response.status}).`);
  }

  return body.data;
}
