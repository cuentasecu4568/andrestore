export default function CartPage() {
  return (
    <main className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-black text-slate-950">Tu carrito</h1>
      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
        <p className="text-lg font-bold text-slate-900">Tu carrito está vacío</p>
        <p className="mt-2 text-sm text-slate-500">Agrega productos desde el catálogo.</p>
      </div>
    </main>
  );
}
