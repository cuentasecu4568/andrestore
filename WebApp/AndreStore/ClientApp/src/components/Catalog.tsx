import * as React from 'react';

type Product = {
    id: number;
    name: string;
    category: string;
    description: string;
    price: number;
    accent: string;
    icon: string;
};

const products: Product[] = [
    { id: 1, name: 'AMD Ryzen 7 5800X', category: 'Procesadores', description: '8 núcleos y 16 hilos para trabajo y gaming.', price: 1299000, accent: 'from-red-500 to-orange-500', icon: 'R7' },
    { id: 2, name: 'Intel Core i7-12700K', category: 'Procesadores', description: 'Arquitectura híbrida de alto rendimiento.', price: 1499000, accent: 'from-sky-500 to-blue-700', icon: 'i7' },
    { id: 3, name: 'GeForce RTX 4060', category: 'Tarjetas gráficas', description: 'Ray tracing y rendimiento en 1080p.', price: 1899000, accent: 'from-emerald-500 to-teal-700', icon: 'RTX' },
    { id: 4, name: 'Logitech G502 X', category: 'Periféricos', description: 'Mouse gaming preciso con botones configurables.', price: 329000, accent: 'from-violet-500 to-fuchsia-600', icon: 'G502' },
    { id: 5, name: 'Samsung 980 1TB', category: 'Almacenamiento', description: 'SSD NVMe ultrarrápido para tus aplicaciones.', price: 389000, accent: 'from-amber-400 to-orange-600', icon: 'SSD' },
    { id: 6, name: 'Corsair Vengeance 32GB', category: 'Memoria RAM', description: 'DDR4 3200 MHz para una experiencia fluida.', price: 459000, accent: 'from-slate-600 to-slate-900', icon: '32' },
];

const categories = ['Todos', 'Procesadores', 'Tarjetas gráficas', 'Periféricos', 'Almacenamiento', 'Memoria RAM'];

const formatPrice = (price: number) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(price);

export default function Catalog() {
    const [category, setCategory] = React.useState('Todos');
    const [query, setQuery] = React.useState('');
    const [cartCount, setCartCount] = React.useState(0);

    const filteredProducts = products.filter((product) => {
        const matchesCategory = category === 'Todos' || product.category === category;
        const matchesQuery = `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(query.toLowerCase());
        return matchesCategory && matchesQuery;
    });

    return (
        <main className="mx-auto max-w-6xl pb-12">
            <section className="overflow-hidden rounded-3xl bg-slate-950 text-white shadow-xl">
                <div className="relative px-6 py-10 sm:px-10">
                    <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl" />
                    <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-300">AndreStore</p>
                    <h1 className="mt-3 max-w-xl text-3xl font-black tracking-tight sm:text-5xl">Potencia tu equipo</h1>
                    <p className="mt-4 max-w-xl text-slate-300">Componentes seleccionados para gaming, productividad y creación.</p>
                </div>
            </section>

            <section className="-mt-5 relative mx-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg sm:mx-6">
                <label className="flex items-center gap-3 rounded-xl bg-slate-100 px-4 py-3">
                    <span className="text-slate-400" aria-hidden="true">⌕</span>
                    <span className="sr-only">Buscar productos</span>
                    <input
                        value={query}
                        onChange={(event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
                        className="w-full border-0 bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
                        placeholder="Buscar componentes..."
                    />
                </label>
            </section>

            <div className="mt-8 flex items-center justify-between px-1">
                <div>
                    <p className="text-sm font-medium text-slate-500">Catálogo</p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900">{filteredProducts.length} productos</h2>
                </div>
                {cartCount > 0 && (
                    <span className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
                        Carrito: {cartCount}
                    </span>
                )}
            </div>

            <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
                {categories.map((item) => (
                    <button
                        key={item}
                        type="button"
                        onClick={() => setCategory(item)}
                        className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                            category === item
                                ? 'bg-slate-950 text-white'
                                : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                        }`}
                    >
                        {item}
                    </button>
                ))}
            </div>

            {filteredProducts.length > 0 ? (
                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredProducts.map((product) => (
                        <article key={product.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                            <div className={`flex h-44 items-center justify-center bg-gradient-to-br ${product.accent}`}>
                                <span className="rounded-2xl border border-white/30 bg-white/15 px-5 py-3 text-2xl font-black text-white backdrop-blur-sm">
                                    {product.icon}
                                </span>
                            </div>
                            <div className="p-5">
                                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">{product.category}</p>
                                <h3 className="mt-2 text-lg font-bold text-slate-900">{product.name}</h3>
                                <p className="mt-2 min-h-[48px] text-sm leading-6 text-slate-500">{product.description}</p>
                                <div className="mt-5 flex items-center justify-between gap-3">
                                    <strong className="text-lg text-slate-950">{formatPrice(product.price)}</strong>
                                    <button
                                        type="button"
                                        onClick={() => setCartCount((count) => count + 1)}
                                        className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                                    >
                                        Agregar
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-300 py-16 text-center">
                    <p className="text-lg font-bold text-slate-900">No encontramos productos</p>
                    <button type="button" onClick={() => { setCategory('Todos'); setQuery(''); }} className="mt-3 text-sm font-semibold text-indigo-600">
                        Limpiar filtros
                    </button>
                </div>
            )}
        </main>
    );
}