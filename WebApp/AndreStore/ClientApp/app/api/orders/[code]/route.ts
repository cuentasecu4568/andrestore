import { CentralOneApiError, getCentralOneOrder } from '@/app/lib/centralone';
import {
  findWompiOrder,
  updateSupplierOrderStatus,
} from '@/app/lib/wompiOrders';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const orderCodePattern = /^[0-9A-F]{32}$/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  if (!orderCodePattern.test(code)) {
    return NextResponse.json(
      { error: { code: 'order_not_found', message: 'No se encontró el pedido.' } },
      { status: 404 },
    );
  }

  try {
    const order = await findWompiOrder(code);
    if (!order) {
      return NextResponse.json(
        { error: { code: 'order_not_found', message: 'No se encontró el pedido.' } },
        { status: 404 },
      );
    }

    let supplierStatus = order.supplier_status;
    if (order.supplier_order_id) {
      const supplierOrder = await getCentralOneOrder(order.supplier_order_id);
      supplierStatus = supplierOrder.order.status;
      await updateSupplierOrderStatus({ orderCode: code, status: supplierStatus });
    }

    return NextResponse.json({
      orderCode: order.order_code,
      diamonds: order.package_diamonds,
      amountCop: order.amount_cop,
      paymentStatus: order.payment_status,
      supplierStatus,
      supplierReference: order.supplier_reference,
    });
  } catch (error) {
    if (error instanceof CentralOneApiError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, request_id: error.requestId } },
        { status: error.status },
      );
    }

    console.error('Could not read the order status.', error);
    return NextResponse.json(
      { error: { code: 'order_status_unavailable', message: 'No se pudo consultar el estado del pedido.' } },
      { status: 502 },
    );
  }
}
