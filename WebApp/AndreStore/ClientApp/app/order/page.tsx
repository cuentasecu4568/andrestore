'use client';

import * as React from 'react';

type OrderStatus = {
  orderCode: string;
  diamonds: string;
  amountCop: number;
  paymentStatus: 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
  supplierStatus: string;
  supplierReference: string | null;
};

const formatMoney = (amount: number) =>
  '$' + new Intl.NumberFormat('es-CO').format(amount) + ' COP';

function statusMessage(order: OrderStatus) {
  if (order.paymentStatus === 'PENDING') return 'Estamos esperando la confirmación del pago de Wompi.';
  if (order.paymentStatus !== 'APPROVED') return 'El pago no fue aprobado. Puedes volver a la tienda e intentarlo otra vez.';
  if (order.supplierStatus === 'sandbox_no_delivery') return 'Pago de prueba aprobado. En modo de pruebas no se envió ninguna recarga.';
  if (order.supplierStatus === 'action_required') return 'El pago fue aprobado, pero el distribuidor requiere revisión. Contacta soporte con tu referencia.';
  if (order.supplierStatus === 'retryable' || order.supplierStatus === 'processing') return 'Pago aprobado. Estamos procesando la recarga.';
  if (order.supplierStatus === 'completed') return '¡Recarga entregada correctamente!';
  if (order.supplierStatus === 'partially_completed') return 'La entrega fue parcial. Contacta soporte para revisar tu pedido.';
  if (order.supplierStatus === 'failed' || order.supplierStatus === 'cancelled') return 'El distribuidor no pudo completar la recarga. Contacta soporte para gestionar el caso.';
  if (order.supplierStatus === 'submitted' || order.supplierStatus === 'confirmed' || order.supplierStatus === 'created') return 'Pago aprobado. Tu recarga está en cola con el distribuidor.';
  return 'Pago aprobado. Estamos preparando el pedido.';
}

export default function OrderPage() {
  const [order, setOrder] = React.useState<OrderStatus | null>(null);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const orderCode = new URLSearchParams(window.location.search).get('reference');
    if (!orderCode) {
      setError('No encontramos la referencia del pedido.');
      return;
    }

    let active = true;
    let attempts = 0;
    let timer: number | undefined;
    const loadStatus = async () => {
      try {
        const response = await fetch(`/api/orders/${encodeURIComponent(orderCode)}`, { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error?.message ?? 'No se pudo consultar el pedido.');
        }
        if (active) {
          const currentOrder = result as OrderStatus;
          setOrder(currentOrder);
          setError('');
          if (
            currentOrder.paymentStatus !== 'PENDING' &&
            [
              'completed',
              'partially_completed',
              'failed',
              'cancelled',
              'action_required',
              'sandbox_no_delivery',
            ].includes(currentOrder.supplierStatus)
          ) {
            window.clearInterval(timer);
          }
        }
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'No se pudo consultar el pedido.');
        }
      }
    };

    void loadStatus();
    timer = window.setInterval(() => {
      attempts += 1;
      if (attempts >= 10) {
        window.clearInterval(timer);
        return;
      }
      void loadStatus();
    }, 30_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Estado del pedido</p>
        <h1 className="mt-3 text-3xl font-black text-slate-950">Tu recarga Free Fire</h1>
        {error && <p className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-800" role="alert">{error}</p>}
        {!order && !error && <p className="mt-6 text-slate-600">Consultando el estado del pago...</p>}
        {order && (
          <>
            <p className="mt-6 text-slate-700">{statusMessage(order)}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-5 text-sm">
              <dt className="text-slate-500">Pedido</dt>
              <dd className="text-right font-mono font-semibold text-slate-900">{order.orderCode}</dd>
              <dt className="text-slate-500">Paquete</dt>
              <dd className="text-right font-semibold text-slate-900">{order.diamonds} diamantes</dd>
              <dt className="text-slate-500">Total</dt>
              <dd className="text-right font-semibold text-slate-900">{formatMoney(order.amountCop)}</dd>
              {order.supplierReference && (
                <>
                  <dt className="text-slate-500">Referencia distribuidor</dt>
                  <dd className="text-right font-mono text-slate-900">{order.supplierReference}</dd>
                </>
              )}
            </dl>
          </>
        )}
        <a href="/" className="mt-8 inline-flex rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800">
          Volver a la tienda
        </a>
      </section>
    </main>
  );
}
