import { CentralOneApiError, getCatalog, validatePlayer } from '@/app/lib/centralone';
import { createOrGetWompiOrder } from '@/app/lib/wompiOrders';
import { findRechargePackage } from '@/app/lib/products';
import { createWompiCheckoutUrl, getWompiConfig } from '@/app/lib/wompi';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const productIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const orderCodePattern = /^[0-9a-f]{32}$/i;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    return NextResponse.json(
      { error: { code: 'invalid_request', message: 'El cuerpo debe ser JSON válido.' } },
      { status: 400 },
    );
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('productKey' in body) ||
    typeof body.productKey !== 'string' ||
    !('playerId' in body) ||
    typeof body.playerId !== 'string' ||
    !/^[0-9]{5,20}$/.test(body.playerId.trim()) ||
    !('attemptId' in body) ||
    typeof body.attemptId !== 'string' ||
    !orderCodePattern.test(body.attemptId)
  ) {
    return NextResponse.json(
      { error: { code: 'invalid_request', message: 'Verifica el paquete, el ID de jugador y el intento de pago.' } },
      { status: 400 },
    );
  }

  const rechargePackage = findRechargePackage(body.productKey);
  if (!rechargePackage) {
    return NextResponse.json(
      { error: { code: 'package_not_found', message: 'El paquete seleccionado no está disponible.' } },
      { status: 404 },
    );
  }

  let wompiEnvironment: 'test' | 'prod';
  try {
    wompiEnvironment = getWompiConfig().environment;
  } catch (error) {
    console.error('Wompi checkout configuration is invalid.', error);
    return NextResponse.json(
      { error: { code: 'wompi_not_configured', message: 'La pasarela aún no está configurada.' } },
      { status: 503 },
    );
  }

  const dispatchEnabled = process.env.CENTRALONE_LIVE_ORDERS_ENABLED === 'true';
  if (wompiEnvironment === 'prod' && !dispatchEnabled) {
    return NextResponse.json(
      { error: { code: 'live_orders_disabled', message: 'Las compras en producción aún no están habilitadas.' } },
      { status: 503 },
    );
  }

  const supplierProductId = process.env[`CENTRALONE_FF_PRODUCT_${rechargePackage.productKey}`];
  if (!supplierProductId || !productIdPattern.test(supplierProductId)) {
    return NextResponse.json(
      { error: { code: 'supplier_product_not_configured', message: 'Este paquete aún no está conectado al catálogo del distribuidor.' } },
      { status: 503 },
    );
  }

  try {
    const catalog = await getCatalog();
    const product = catalog.items.find((item) => item.product_id === supplierProductId);
    if (!product || product.status !== 'active') {
      return NextResponse.json(
        { error: { code: 'supplier_product_unavailable', message: 'Este paquete no está habilitado con el distribuidor.' } },
        { status: 409 },
      );
    }

    if (!product.in_stock) {
      return NextResponse.json(
        { error: { code: 'supplier_out_of_stock', message: 'Este paquete está agotado temporalmente.' } },
        { status: 409 },
      );
    }

    if (
      product.currency !== 'USD' ||
      !product.requires_target ||
      product.target_schema.length !== 1 ||
      product.target_schema[0].key !== 'player_id'
    ) {
      return NextResponse.json(
        { error: { code: 'supplier_product_mismatch', message: 'El paquete no coincide con los datos requeridos para Free Fire.' } },
        { status: 409 },
      );
    }

    if (!/^[0-9]+\.[0-9]{4}$/.test(product.reseller_price)) {
      throw new Error('The distributor price does not use the documented four-decimal format.');
    }

    const playerValidation = await validatePlayer(supplierProductId, {
      player_id: body.playerId.trim(),
    });
    if (playerValidation.status !== 'valid') {
      return NextResponse.json(
        {
          error: {
            code: playerValidation.status === 'invalid' ? 'invalid_player' : 'player_unverified',
            message:
              playerValidation.status === 'invalid'
                ? 'El ID no corresponde a una cuenta válida para este producto.'
                : 'No se pudo verificar el ID. Revisa los datos e inténtalo más tarde.',
          },
        },
        { status: playerValidation.status === 'invalid' ? 400 : 422 },
      );
    }

    const orderCode = body.attemptId.toUpperCase();
    const order = await createOrGetWompiOrder({
      orderCode,
      diamonds: rechargePackage.diamonds,
      playerId: body.playerId.trim(),
      amountCop: rechargePackage.price,
      supplierProductId,
      supplierUnitPriceUsd: product.reseller_price,
    });

    if (order.payment_status !== 'PENDING' || order.wompi_transaction_id) {
      return NextResponse.json(
        { error: { code: 'checkout_already_used', message: 'Este intento de pago ya fue utilizado. Inicia un nuevo pedido.' } },
        { status: 409 },
      );
    }

    const checkoutUrl = createWompiCheckoutUrl(orderCode, rechargePackage.price);
    return NextResponse.json({ checkoutUrl, orderCode });
  } catch (error) {
    if (error instanceof CentralOneApiError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, request_id: error.requestId } },
        { status: error.status },
      );
    }

    console.error('Could not initialize the Wompi checkout.', error);
    return NextResponse.json(
      { error: { code: 'checkout_unavailable', message: 'No se pudo iniciar el pago. Inténtalo de nuevo.' } },
      { status: 502 },
    );
  }
}
