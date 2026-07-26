# LabAdmin Web

App web para **laboratorio dental**, lista para hostear en **Vercel**.

## Qué incluye

- Registro de cuenta + login
- Trabajos, doctores y tipos de trabajo (vos los cargás)
- Export a Excel
- Notificaciones in-app y **push** (PC/celular)
- PostgreSQL (Neon / Vercel Postgres)

## Deploy en Vercel (rápido)

1. Creá DB gratis en [neon.tech](https://neon.tech)
2. Subí este repo a GitHub
3. Importá en [vercel.com](https://vercel.com)
4. Configurá variables de entorno (ver abajo)
5. Deploy → abrí `/register` y creá tu cuenta

Guía detallada: **[DEPLOY.md](./DEPLOY.md)**

## Variables de entorno

| Variable | Descripción |
|----------|-------------|
| `DATABASE_URL` | Postgres pooled (Neon) |
| `DIRECT_URL` | Postgres direct (Neon) |
| `NEXTAUTH_SECRET` | Secret aleatorio largo |
| `NEXTAUTH_URL` | `https://tu-app.vercel.app` |
| `VAPID_PUBLIC_KEY` | Web Push public |
| `VAPID_PRIVATE_KEY` | Web Push private |
| `VAPID_SUBJECT` | `mailto:tu@email.com` |

Generar VAPID: `npm run vapid`

## Desarrollo local

1. Creá un proyecto en Neon y pegá las URLs en `.env` (copiá desde `.env.example`)
2. Instalá y migrá:

```bash
npm install
npm run db:setup
npm run dev
```

- Registro: http://localhost:3000/register  
- Login: http://localhost:3000/login  

## Stack

Next.js 15 · TypeScript · Tailwind 4 · Prisma · PostgreSQL · NextAuth · Web Push · xlsx
