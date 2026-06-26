# Album Digital 17 Meses

Album digital mobile-first para guardar recuerdos de pareja con fotos, descripcion breve, fecha y ubicacion.

## Stack

- Next.js App Router + TypeScript strict
- Firebase Firestore
- Cloudinary signed uploads
- Tailwind v4 + Motion
- Vercel-ready

## Setup

1. Copia `.env.example` a `.env.local`.
2. Completa:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY`
   - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
3. En Cloudinary no uses unsigned upload presets. La app firma cada upload desde `/api/cloudinary/signature`.
4. En Firestore no hace falta crear tablas: la app usa las colecciones `memories` y `pushSubscriptions`.

## Scripts

```bash
pnpm dev
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Alcance v1

- Album directo en `/album`, sin magic links.
- Libro abierto con dos paginas y cuatro espacios tipo polaroid por pagina.
- Espacios vacios con boton `+` para agregar recuerdos.
- Crear recuerdos con una o mas fotos obligatorias.
- Confirmacion antes de guardar.
- Sin editar, borrar, filtros ni buscador en v1.
