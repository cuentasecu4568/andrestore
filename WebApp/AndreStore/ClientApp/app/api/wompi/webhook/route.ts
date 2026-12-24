import { CentralOneApiError, createCentralOneOrder } from '@/app/lib/centralone';
import {
  approveWompiOrderAndClaimSupplierDispatch,
  findWompiOrder,
  recordSupplierFailure,
  recordSupplierOrder,
  updateWompiPayment,
} from '@/app/lib/wompiOrders';
import {
  getWompiConfig,
  getWompiTransaction,
  isWompiTransaction,
  verifyWompiEvent,
} from '@/app/lib/wompi';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let event: unknown;
  try {
    event = await request.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    return NextResponse.json(
      { error: { code: 'invalid_event', message: 'El evento debe ser JSON válido.' } },
      { status: 400 },
    );
  }

  if (!verifyWompiEvent(event)) {
    return NextResponse.json(
      { error: { code: 'invalid_signature', message: 'La firma del evento no es válida.' } },
      { status: 401 },
    );
  }

  if (event.event !== 'transaction.updated') {
    return NextResponse.json({ received: true });
  }

  if (!isWompiTransaction(event.data.transaction)) {
    return NextResponse.json(
      { error: { code: 'invalid_transaction_event', message: 'El evento no contiene una transacción válida.' } },
      { status: 400 },
    );
  }

  try {
    const config = getWompiConfig();
    if (event.environment !== config.environment) {
      return NextResponse.json(
        { error: { code: 'environment_mismatch', message: 'El evento pertenece a otro ambiente.' } },
        { status: 401 },
      );
    }

    const transaction = await getWompiTransaction(event.data.transaction.id);
    if (
      transaction.id !== event.data.transaction.id ||
      transaction.reference !== event.data.transaction.reference ||
      transaction.amount_in_cents !== event.data.transaction.amount_in_cents ||
      transaction.currency !== 'COP'
    ) {
      return NextResponse.json(
        { error: { code: 'transaction_mismatch', message: 'La transacción no coincide con el evento.' } },
        { status: 401 },
      );
    }

    const order = await findWompiOrder(transaction.reference);
    if (!order || order.amount_cop * 100 !== transaction.amount_in_cents) {
      console.error('Verified Wompi transaction has no matching local order.', {
        reference: transaction.reference,
        transactionId: transaction.id,
      });
      return NextResponse.json(
        { error: { code: 'order_not_found', message: 'No se encontró el pedido asociado.' } },
        { status: 404 },
      );
    }

    if (transaction.status !== 'APPROVED') {
      await updateWompiPayment({
        orderCode: order.order_code,
        transactionId: transaction.id,
        paymentStatus: transaction.status,
      });
      return NextResponse.json({ received: true });
    }

    const dispatchEnabled =
      config.environment === 'prod' && process.env.CENTRALONE_LIVE_ORDERS_ENABLED === 'true';
    const claim = await approveWompiOrderAndClaimSupplierDispatch({
      orderCode: order.order_code,
      transactionId: transaction.id,
      dispatchEnabled,
    });

    if (!claim.shouldDispatch) {
      return NextResponse.json({ received: true });
    }

    try {
      const result = await createCentralOneOrder({
        idempotencyKey: order.order_code,
        productId: order.supplier_product_id,
        playerId: order.player_id,
        expectedUnitPrice: order.supplier_unit_price_usd,
      });
      await recordSupplierOrder({
        orderCode: order.order_code,
        orderId: result.order.id,
        reference: result.order.reference_code,
      });
    } catch (error) {
      if (error instanceof CentralOneApiError) {
        const requiresManualAction =
          error.status < 500 &&
          error.status !== 429 &&
          error.code !== 'rate_limited' &&
          error.code !== 'service_unavailable';
        await recordSupplierFailure({
          orderCode: order.order_code,
          status: requiresManualAction ? 'action_required' : 'retryable',
          errorCode: error.code,
        });

        if (requiresManualAction) {
          console.error('Paid order requires manual supplier follow-up.', {
            orderCode: order.order_code,
            supplierError: error.code,
          });
          return NextResponse.json({ received: true });
        }
      } else {
        await recordSupplierFailure({
          orderCode: order.order_code,
          status: 'retryable',
          errorCode: 'supplier_request_failed',
        });
      }

      throw error;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Wompi webhook processing failed.', error);
    return NextResponse.json(
      { error: { code: 'webhook_processing_failed', message: 'No se pudo procesar el evento.' } },
      { status: 500 },
    );
  }
}
