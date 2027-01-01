# Album Digital 17 Meses

Album digital mobile-first para guardar recuerdos de pareja con fotos, descripcion breve, fecha y ubicacion.

## Stack

- Next.js App Router + TypeScript strict
- three.js para el album 3D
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

## Album 3D

El album que se ve cerrado, abriendose y debajo de las hojas es un modelo de Blender.

- `blender/album.py` lo modela y genera `album.glbz` (un .glb comprimido) junto a `src/features/album/album-scene.ts`, que lo dibuja con three.js.
- `blender/sprites.py` saca del modelo el ramito y la snitch que decoran las hojas (`public/flowers.webp` y `public/snitch.webp`).
- `blender/props.py` modela los ocho objetos que se mueven arriba de las hojas (`public/props`). Cada uno es una plancha de 36 cuadros que se anima con CSS.
- Sin WebGL, el libro usa perspectiva y giro en CSS. La textura `public/album-cover.webp` es una proyección frontal de `album.glbz` sin la foto ni los meses, que se agregan en pantalla.
- En la portada móvil, «Instalar app» abre la instalación si Chrome la ofrece o muestra los pasos manuales. El registro del service worker es independiente del permiso para notificaciones.
- Las animaciones se ven siempre, tambien con movimiento reducido en el sistema: es una decision, no un olvido.

```bash
blender -b --factory-startup -P blender/album.py -- --out src/features/album/album.glb --preview ./preview
blender -b --factory-startup -P blender/sprites.py -- src/features/album/album.glbz public
blender -b --factory-startup -P blender/props.py -- public/props
```

`--preview` es opcional y guarda cinco renders para revisar los cambios.

## Diseños de hojas

Hay dieciseis y se van turnando: `src/features/album/page-designs.ts` tiene la frase y la forma de acomodar las fotos de cada uno, `page-charms.tsx` y `page-drawings.tsx` lo que se mueve, y los dibujos de fondo estan en `public/pages`. Los colores y los marcos de las fotos van en `globals.css`, en las clases `design-*`.

## Reacciones

Cada persona deja un emoji por foto, desde la hoja (manteniendo apretada la foto) o con la foto abierta. La fila corta empieza por los ultimos usados en ese dispositivo y el `+` abre el catalogo completo.

Los nombres en español para buscar son de [Emojibase](https://emojibase.dev) 18 (`es-mx`) y estan copiados en `public/emojis`. Para sumar emojis nuevos hay que reemplazar esos archivos y correr los tests, que revisan que la app acepte todos.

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
- Libro abierto con cuatro espacios tipo polaroid por pagina: una pagina en celular y dos en pantallas anchas.
- Espacios vacios con boton `+` para agregar recuerdos.
- Crear recuerdos con una o mas fotos obligatorias.
- Confirmacion antes de guardar.
- Sin editar, borrar, filtros ni buscador en v1.
