# Deploy LabAdmin en Vercel

## 1. Base de datos (Neon gratis)

1. Entrá a https://neon.tech y creá un proyecto `labadmin`
2. Copiá:
   - **Pooled connection string** → `DATABASE_URL`
   - **Direct connection string** → `DIRECT_URL`

Ejemplo:

```
DATABASE_URL="postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"
```

## 2. GitHub

Desde esta carpeta (`labadmin-web`):

```bash
git init
git add .
git commit -m "LabAdmin listo para Vercel"
# Creá el repo en GitHub y:
git remote add origin https://github.com/TU_USUARIO/labadmin-web.git
git branch -M main
git push -u origin main
```

## 3. Vercel

1. https://vercel.com → **Add New Project** → importá el repo
2. Framework: Next.js (automático)
3. **Environment Variables**:

| Name | Value |
|------|--------|
| `DATABASE_URL` | URL pooled Neon |
| `DIRECT_URL` | URL direct Neon |
| `NEXTAUTH_SECRET` | Generá con: `openssl rand -base64 32` |
| `NEXTAUTH_URL` | `https://TU-PROYECTO.vercel.app` |
| `VAPID_PUBLIC_KEY` | salida de `npm run vapid` |
| `VAPID_PRIVATE_KEY` | salida de `npm run vapid` |
| `VAPID_SUBJECT` | `mailto:tu@email.com` |

4. **Deploy**

El build ejecuta `prisma migrate deploy` y crea las tablas.

## 4. Primera cuenta

1. Abrí `https://tu-app.vercel.app/register`
2. Creá tu usuario (el primero es admin)
3. Listo: cargá tipos de trabajo, doctores y trabajos

## 5. Push en producción

En **Notificaciones → Activar en este dispositivo**.  
Con HTTPS de Vercel el push en celulares funciona bien.

## Si el deploy falla

- Revisá que `DATABASE_URL` y `DIRECT_URL` sean correctas
- `NEXTAUTH_URL` debe ser la URL real de Vercel (sin slash final)
- Regenerá VAPID si las dejaste vacías
