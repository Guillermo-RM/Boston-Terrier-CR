# Boston Terrier CR

Boston Terrier CR es una plataforma web para presentar, gestionar y comercializar cachorros Boston Terrier en Costa Rica, incluyendo la variante de color conocida como Boston Blue cuando existe disponibilidad.

## Qué problema resuelve

Centraliza en una experiencia pública clara la disponibilidad de cachorros, sus fotografías, edad, género, color, precio y documentación. Al mismo tiempo, ofrece un panel privado para que el equipo administre el inventario y atienda consultas sin depender de contenido duplicado o procesos manuales.

## Funcionalidades

- Catálogo público de cachorros disponibles y cachorros que ya encontraron hogar.
- Fichas conectadas directamente con WhatsApp, con un mensaje ordenado que incluye los datos del cachorro.
- Panel administrativo protegido para crear, editar, publicar, marcar como vendido y eliminar cachorros.
- Gestión de fotografías con Cloudinary, incluyendo eliminación remota al borrar una imagen desde el panel.
- Bandeja de leads recibidos desde formularios públicos.
- Guía editorial en español sobre Boston Terrier, cuidados, convivencia, compra responsable y Boston Blue.
- SEO técnico con metadatos por ruta, sitemap, robots, JSON-LD y `public/llms.txt`.
- Google Analytics integrado para medir la navegación pública.

## Decisiones técnicas

- Next.js 16 con App Router y React 19 para renderizado híbrido, rutas estáticas de la guía y endpoints del panel.
- MongoDB con Mongoose para cachorros, estados de disponibilidad/venta y leads.
- Cloudinary como almacenamiento externo de imágenes, evitando depender del filesystem de Vercel.
- Autenticación administrativa con sesión JWT en cookie HttpOnly y contraseñas protegidas con bcrypt.
- Validación de entradas con Zod y separación entre repositorios, servicios de integración y componentes de interfaz.
- Diseño responsive en español, con navegación pública separada del panel administrativo.

## Calidad y verificación

El proyecto incluye controles de lint, comprobación estática de TypeScript y compilación de producción. También incorpora scripts de preparación de índices de MongoDB, carga controlada de cachorros de prueba y generación segura de credenciales administrativas para entornos locales.

## Demo

La versión pública está disponible en [bostonterriercr.com](https://www.bostonterriercr.com/).

## Estructura principal

- `app/`: páginas públicas, panel administrativo y rutas API.
- `components/`: navegación, catálogo, footer y piezas reutilizables.
- `lib/`: autenticación, base de datos, Cloudinary, validaciones, WhatsApp y contenido SEO.
- `models/`: modelos de MongoDB.
- `public/`: imágenes editoriales y recursos públicos.
- `scripts/`: tareas operativas y datos de prueba reproducibles.
