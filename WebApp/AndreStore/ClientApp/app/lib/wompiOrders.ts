import { getDatabasePool } from '@/app/lib/database';
import type { QueryResultRow } from 'pg';

export type WompiOrderRow = QueryResultRow & {
  id: string;
  order_code: string;
  package_diamonds: string;
  player_id: string;
  amount_cop: number;
  supplier_product_id: string;
  supplier_unit_price_usd: string;
  payment_status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
  wompi_transaction_id: string | null;
  supplier_order_id: string | null;
  supplier_reference: string | null;
  supplier_status: string;
  supplier_error_code: string | null;
};

const orderColumns = `id, order_code, package_diamonds, player_id, amount_cop,
  supplier_product_id, supplier_unit_price_usd, payment_status, wompi_transaction_id,
  supplier_order_id, supplier_reference, supplier_status, supplier_error_code`;

export async function findWompiOrder(orderCode: string) {
  const result = await getDatabasePool().query<WompiOrderRow>(
    `SELECT ${orderColumns} FROM public.wompi_orders WHERE order_code = $1 LIMIT 1`,
    [orderCode],
  );
  return result.rows[0] ?? null;
}

export async function createOrGetWompiOrder(input: {
  orderCode: string;
  diamonds: string;
  playerId: string;
  amountCop: number;
  supplierProductId: string;
  supplierUnitPriceUsd: string;
}) {
  const pool = getDatabasePool();
  await pool.query(
    `INSERT INTO public.wompi_orders
      (order_code, package_diamonds, player_id, amount_cop, supplier_product_id, supplier_unit_price_usd)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (order_code) DO NOTHING`,
    [
      input.orderCode,
      input.diamonds,
      input.playerId,
      input.amountCop,
      input.supplierProductId,
      input.supplierUnitPriceUsd,
    ],
  );

  const order = await findWompiOrder(input.orderCode);
  if (!order) {
    throw new Error('The pending Wompi order could not be persisted.');
  }

  if (
    order.package_diamonds !== input.diamonds ||
    order.player_id !== input.playerId ||
    order.amount_cop !== input.amountCop ||
    order.supplier_product_id !== input.supplierProductId
  ) {
    throw new Error('This checkout reference was already used for a different order.');
  }

  return order;
}

export async function updateWompiPayment(input: {
  orderCode: string;
  transactionId: string;
  paymentStatus: WompiOrderRow['payment_status'];
}) {
  await getDatabasePool().query(
    `UPDATE public.wompi_orders
     SET payment_status = $1, wompi_transaction_id = $2, updated_at = CURRENT_TIMESTAMP
     WHERE order_code = $3 AND (wompi_transaction_id IS NULL OR wompi_transaction_id = $4)`,
    [input.paymentStatus, input.transactionId, input.orderCode, input.transactionId],
  );

  return findWompiOrder(input.orderCode);
}

export async function approveWompiOrderAndClaimSupplierDispatch(input: {
  orderCode: string;
  transactionId: string;
  dispatchEnabled: boolean;
}) {
  const connection = await getDatabasePool().connect();

  try {
    await connection.query('BEGIN');
    const result = await connection.query<WompiOrderRow>(
      `SELECT ${orderColumns} FROM public.wompi_orders WHERE order_code = $1 FOR UPDATE`,
      [input.orderCode],
    );
    const order = result.rows[0];
    if (!order) {
      throw new Error('The approved payment does not match a local order.');
    }

    if (order.wompi_transaction_id && order.wompi_transaction_id !== input.transactionId) {
      throw new Error('A different Wompi transaction is already linked to this order.');
    }

    await connection.query(
      `UPDATE public.wompi_orders
       SET payment_status = 'APPROVED', wompi_transaction_id = $1, updated_at = CURRENT_TIMESTAMP
       WHERE order_code = $2`,
      [input.transactionId, input.orderCode],
    );

    let shouldDispatch = false;
    if (!input.dispatchEnabled) {
      await connection.query(
        `UPDATE public.wompi_orders
         SET supplier_status = 'sandbox_no_delivery', updated_at = CURRENT_TIMESTAMP
         WHERE order_code = $1 AND supplier_status = 'not_sent'`,
        [input.orderCode],
      );
    } else if (order.supplier_status === 'not_sent' || order.supplier_status === 'retryable') {
      await connection.query(
        `UPDATE public.wompi_orders
         SET supplier_status = 'processing', supplier_error_code = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE order_code = $1`,
        [input.orderCode],
      );
      shouldDispatch = true;
    }

    await connection.query('COMMIT');
    return { order, shouldDispatch };
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    connection.release();
  }
}

export async function recordSupplierOrder(input: {
  orderCode: string;
  orderId: string;
  reference: string;
}) {
  await getDatabasePool().query(
    `UPDATE public.wompi_orders
     SET supplier_order_id = $1, supplier_reference = $2, supplier_status = 'submitted',
         supplier_error_code = NULL, updated_at = CURRENT_TIMESTAMP
     WHERE order_code = $3`,
    [input.orderId, input.reference, input.orderCode],
  );
}

export async function recordSupplierFailure(input: {
  orderCode: string;
  status: 'retryable' | 'action_required';
  errorCode: string;
}) {
  await getDatabasePool().query(
    `UPDATE public.wompi_orders
     SET supplier_status = $1, supplier_error_code = $2, updated_at = CURRENT_TIMESTAMP
     WHERE order_code = $3`,
    [input.status, input.errorCode.slice(0, 64), input.orderCode],
  );
}

export async function updateSupplierOrderStatus(input: {
  orderCode: string;
  status: string;
}) {
  await getDatabasePool().query(
    `UPDATE public.wompi_orders SET supplier_status = $1, updated_at = CURRENT_TIMESTAMP
     WHERE order_code = $2`,
    [input.status.slice(0, 40), input.orderCode],
  );
}
