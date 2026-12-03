# TechStore frontend

Interfaz React para DSY1104 Evaluación Parcial 3. Integrantes: Rosa Medina, Luna Bustamante, Andrea Huenumilla y Thiara Rojas.

## Ejecutar

1. Extrae el ZIP y abre PowerShell dentro de TechStore-frontend, donde está package.json.
2. Instala Node.js 22.12 o superior y ejecuta `npm ci`.
3. Copia la configuración: `Copy-Item .env.example .env`.
4. Inicia el backend del ZIP TechStore-backend. La dirección predeterminada de la API es http://localhost:8080/api/v1.
5. Ejecuta `npm run dev -- --port 5173 --strictPort` y abre http://localhost:5173. Mantén abierta la terminal.

Pruebas: `npm run build`, `npm run lint` y `npm test` (requiere Chrome). Las pruebas de interfaz simulan la API. El 29/11/2026 pasaron 50 casos.

El JWT y el perfil usan sessionStorage; el carrito usa localStorage. Los productos, usuarios y órdenes se consultan en el backend. Las cuentas demo son admin@duoc.cl, vendedor@duoc.cl y cliente@gmail.com; su contraseña es la definida en DEMO_PASSWORD al crear la base por primera vez.

## Publicar el código

Sube el contenido de esta carpeta a tu repositorio frontend, incluyendo src, public, package.json y package-lock.json. No subas el archivo ZIP como reemplazo del código. .env.example es una guía pública; .env y node_modules no se publican. El repositorio backend se crea por separado.

## Límites

La compra registra una orden Pendiente sin cobro real. No hay envío de correo ni recuperación de contraseña. Los artículos del blog y las regiones y comunas son estáticos.

## Repositorios públicos

- Frontend: https://github.com/ro25-wq/TechStore-frontend
- Backend: https://github.com/ro25-wq/TechStore-backend

Código 3.3 publicado y verificado en GitHub el 29/11/2026. El paquete final incluye el cierre documental de esa fecha.

## Revisión integrada 3.3

Mis compras está disponible para clientes. Dashboard incluye gráficos Chart.js para administradores. La compra tiene confirmación con confeti y recuperación del formulario ante fallo; revisar historial antes de reenviar.
Pruebas del 29/11/2026: 50 frontend y 8 backend correctas. El código de esta revisión está publicado y verificado en GitHub. El contrato REST mantiene 17 operaciones.


## Entrega con backend organizado por capas

[Descargar paquete actualizado](<TechStore Entrega Final backend organizado.zip>)

El paquete conserva los anexos 2, 3 y 4 y separa los proyectos en carpetas. El backend usa controllers, services, repositories y entities, junto con config, exceptions y bootstrap. Verificación del 03/12/2026: lint y build correctos, 50 pruebas frontend y 8 backend aprobadas; integración HTTP y MySQL comprobados. Las pruebas de escritura usan H2.
