# AndreStore

Tienda Next.js para recargas de Free Fire. El checkout usa Wompi y Supabase/PostgreSQL; el servidor confirma cada pago antes de enviar una recarga a Central One.

## Desarrollo local

Requisitos: Node.js 20.9 o posterior y una base Supabase/PostgreSQL accesible.

```powershell
npm ci
Copy-Item .env.local.example .env.local
npm run dev
```

Completa `.env.local` con la URL del pooler de PostgreSQL de Supabase en modo transacción. Para habilitar pedidos, ejecuta `../../../database/migrations/20261224_wompi_orders.sql` en el SQL Editor de Supabase y configura los IDs de producto de Central One. No subas `.env.local` ni compartas llaves en el chat.
La conexión valida TLS usando el certificado raíz público de Supabase incluido en `app/lib/supabase-root-ca.crt`.

Verificaciones antes de desplegar:

```powershell
npm run lint
npm run build
```

## Desplegar en Vercel

1. Importa el repositorio de GitHub en Vercel. Si subes el repositorio completo de AndreStore, selecciona `WebApp/AndreStore/ClientApp` como **Root Directory**. Vercel detecta Next.js automáticamente.
2. Conecta el proyecto Supabase en **Storage** de Vercel y configura `POSTGRES_URL` en Production con la URL del pooler en modo transacción. Ejecuta la migración indicada arriba en Supabase antes de probar el checkout.
3. En **Settings → Environment Variables**, configura las variables de `.env.local.example` para los entornos que vayas a usar. Mantén las llaves privadas únicamente en Vercel; no uses variables `NEXT_PUBLIC_` para secretos.
4. Para la primera publicación, configura las credenciales de Wompi **Sandbox**, `WOMPI_ENV=test`, `CENTRALONE_LIVE_ORDERS_ENABLED=false` y `APP_BASE_URL` con la URL HTTPS asignada al sitio en Vercel.
5. Registra en el dashboard de Wompi el webhook Sandbox `https://<dominio-vercel>/api/wompi/webhook`. Configura los IDs de producto correspondientes en `CENTRALONE_FF_PRODUCT_<cantidad>`.
6. Despliega y prueba el recorrido con Sandbox. Las aprobaciones de Sandbox nunca crean pedidos reales en Central One.
7. Habilita pagos y pedidos reales únicamente después de configurar las credenciales Wompi de producción, el webhook de producción, los IDs de producto, la base de datos y el saldo prepago de Central One. Entonces configura `WOMPI_ENV=prod` y `CENTRALONE_LIVE_ORDERS_ENABLED=true`.

Los pedidos conservan los precios publicados en COP. Si Central One rechaza una recarga después de un pago aprobado, el pedido queda marcado para revisión; no se genera otro pedido automáticamente.
