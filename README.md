# AndreStore

Monorepositorio de AndreStore. Incluye la tienda Next.js en `WebApp/AndreStore/ClientApp`, servicios .NET y la configuración de base de datos.

## Publicar la tienda

La tienda está preparada para Vercel. Al importar este repositorio, selecciona `WebApp/AndreStore/ClientApp` como **Root Directory**. Consulta la [guía de despliegue de la tienda](WebApp/AndreStore/ClientApp/README.md) para configurar Supabase/PostgreSQL, Wompi y el webhook.

## Configuración sensible

No agregues llaves, contraseñas ni archivos `.env` al repositorio. Usa variables de entorno en Vercel y configuración local excluida por `.gitignore`.

IdentityServer requiere secretos locales para iniciar: `IdentityServer:ClientSecrets:WebClient`, `IdentityServer:ClientSecrets:IdentityClient`, `IdentityServer:ApiSecret`, `IdentityServer:TestUser:Username` e `IdentityServer:TestUser:Password`. Configúralos mediante `dotnet user-secrets` o variables de entorno; no uses valores de ejemplo en producción.
