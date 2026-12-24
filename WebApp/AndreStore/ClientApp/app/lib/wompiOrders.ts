import { getDatabasePool } from '@/app/lib/database';
import type { RowDataPacket } from 'mysql2/promise';

export type WompiOrderRow = RowDataPacket & {
  id: number;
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
  const [rows] = await getDatabasePool().execute<WompiOrderRow[]>(
    `SELECT ${orderColumns} FROM wompi_orders WHERE order_code = ? LIMIT 1`,
    [orderCode],
  );
  return rows[0] ?? null;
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
  await pool.execute(
    `INSERT INTO wompi_orders
      (order_code, package_diamonds, player_id, amount_cop, supplier_product_id, supplier_unit_price_usd)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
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
  await getDatabasePool().execute(
    `UPDATE wompi_orders
     SET payment_status = ?, wompi_transaction_id = ?, updated_at = CURRENT_TIMESTAMP
     WHERE order_code = ? AND (wompi_transaction_id IS NULL OR wompi_transaction_id = ?)`,
    [input.paymentStatus, input.transactionId, input.orderCode, input.transactionId],
  );

  return findWompiOrder(input.orderCode);
}

export async function approveWompiOrderAndClaimSupplierDispatch(input: {
  orderCode: string;
  transactionId: string;
  dispatchEnabled: boolean;
}) {
  const connection = await getDatabasePool().getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<WompiOrderRow[]>(
      `SELECT ${orderColumns} FROM wompi_orders WHERE order_code = ? FOR UPDATE`,
      [input.orderCode],
    );
    const order = rows[0];
    if (!order) {
      throw new Error('The approved payment does not match a local order.');
    }

    if (order.wompi_transaction_id && order.wompi_transaction_id !== input.transactionId) {
      throw new Error('A different Wompi transaction is already linked to this order.');
    }

    await connection.execute(
      `UPDATE wompi_orders
       SET payment_status = 'APPROVED', wompi_transaction_id = ?, updated_at = CURRENT_TIMESTAMP
       WHERE order_code = ?`,
      [input.transactionId, input.orderCode],
    );

    let shouldDispatch = false;
    if (!input.dispatchEnabled) {
      await connection.execute(
        `UPDATE wompi_orders SET supplier_status = 'sandbox_no_delivery'
         WHERE order_code = ? AND supplier_status = 'not_sent'`,
        [input.orderCode],
      );
    } else if (order.supplier_status === 'not_sent' || order.supplier_status === 'retryable') {
      await connection.execute(
        `UPDATE wompi_orders SET supplier_status = 'processing', supplier_error_code = NULL
         WHERE order_code = ?`,
        [input.orderCode],
      );
      shouldDispatch = true;
    }

    await connection.commit();
    return { order, shouldDispatch };
  } catch (error) {
    await connection.rollback();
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
  await getDatabasePool().execute(
    `UPDATE wompi_orders
     SET supplier_order_id = ?, supplier_reference = ?, supplier_status = 'submitted',
         supplier_error_code = NULL, updated_at = CURRENT_TIMESTAMP
     WHERE order_code = ?`,
    [input.orderId, input.reference, input.orderCode],
  );
}

export async function recordSupplierFailure(input: {
  orderCode: string;
  status: 'retryable' | 'action_required';
  errorCode: string;
}) {
  await getDatabasePool().execute(
    `UPDATE wompi_orders
     SET supplier_status = ?, supplier_error_code = ?, updated_at = CURRENT_TIMESTAMP
     WHERE order_code = ?`,
    [input.status, input.errorCode.slice(0, 64), input.orderCode],
  );
}

export async function updateSupplierOrderStatus(input: {
  orderCode: string;
  status: string;
}) {
  await getDatabasePool().execute(
    `UPDATE wompi_orders SET supplier_status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE order_code = ?`,
    [input.status.slice(0, 40), input.orderCode],
  );
}
