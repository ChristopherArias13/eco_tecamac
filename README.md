# 🌿 eco_tecamac

Plataforma web ambiental: mapa de México, asistente de IA y 3 web apps.
**Backend:** Node.js + Express + MySQL · **Frontend:** HTML + CSS + JS

## Estructura
```
eco_tecamac/
├── backend/
│   ├── server.js            # Servidor Express, sesiones y rutas protegidas
│   ├── seed.js              # Crea el usuario de prueba
│   ├── config/db.js         # Conexión MySQL y creación de tablas
│   ├── middleware/auth.js   # Protección de rutas privadas
│   └── routes/              # auth.js · apps.js · asistente.js
├── database/schema.sql      # Tablas (se crean solas al iniciar)
└── frontend/
    ├── public/              # Login/registro (HTML, CSS, JS)
    └── private/             # Panel, mapa, 3 apps y asistente (requieren sesión)
```

## Ejecutar en tu PC (XAMPP)
1. Abre XAMPP y **inicia MySQL** (no hace falta Apache).
2. En la carpeta del proyecto: `npm install`
3. Copia `.env.example` como `.env` (XAMPP: usuario `root`, sin contraseña).
4. `npm run seed`  -> crea el usuario de prueba **prueba@ecotecamac.mx / Prueba2026**
5. `npm start` -> abre http://localhost:3000

> Si ya importaste un `eco_tecamac.sql` anterior, cambia `DB_NAME` en `.env` (por ejemplo `eco_tecamac_web`) o borra esa base en phpMyAdmin para evitar choques de tablas.

## Asistente de IA (opcional)
Pon tu clave en `ANTHROPIC_API_KEY` dentro de `.env`. Sin clave, EcoBot responde con su base de conocimiento local, así que siempre funciona.

## Publicar en internet (rúbrica: hosting público)
1. Sube el proyecto a GitHub (el `.gitignore` ya excluye `.env` y `node_modules`).
2. Crea una base MySQL gratuita en la nube (Railway, Aiven, Clever Cloud...) y copia sus datos.
3. En **Render** -> New Web Service -> conecta tu repo:
   - Build: `npm install` · Start: `npm start`
   - Variables: `NODE_ENV=production`, `SESSION_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `ANTHROPIC_API_KEY` (opcional)
4. Render te da una URL pública con HTTPS. En su "Shell" ejecuta `npm run seed`.

El frontend se sirve desde el mismo servidor: **una sola URL**.

## Cumplimiento de la rúbrica
| Criterio | Dónde está |
|---|---|
| 1. Publicación y hosting | Sección "Publicar" (Render + MySQL en la nube, HTTPS) |
| 2. Login y seguridad | `routes/auth.js`: registro/login con BD, `bcrypt`, validación en front y back, límite de intentos |
| 3. Sesiones | `express-session`; `requireAuth` protege `/app`, `/privado/*` y toda la API; logout destruye la sesión |
| 4. Cookies (30-100 días) | `eco_recordar`, `eco_dias`, `eco_ultima_visita` (servidor) y `eco_tema` (cliente); el servidor fuerza 30-100 días |
| 5. 3 web apps | Huella de carbono, Consumo de agua, Clasificador de residuos (cálculos, CRUD, filtros, historial en BD) |
| 6. Diseño y navegación | Responsivo, tema claro/oscuro, pantalla de carga, menú claro |

## Checklist de entrega (10 de diciembre)
- [ ] URL pública funcional · [ ] 3 web apps dentro del sitio
- [ ] Credenciales de prueba: `prueba@ecotecamac.mx` / `Prueba2026`
- [ ] Código fuente (.zip) y `database/schema.sql`
- [ ] Portada / ficha técnica con integrantes, grupo y descripción de las 3 apps
