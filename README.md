# Auto Servicio Bolonia

Landing, cotizador y panel de seguimiento de citas. La agenda usa Cloudflare D1 y el acceso del dueño se verifica en el servidor.

## Archivos

- `index.html`, `style.css`, `catalog.js` y `app.js` contienen el catálogo, la comparación y el cotizador.
- `panel.html` y `panel.js` contienen la agenda del dueño.
- `assets/` contiene las imágenes utilizadas por el sitio.
- `worker.mjs` sirve la web y procesa las solicitudes.
- `drizzle/0000_solicitudes.sql` crea la tabla de citas.
- `.openai/hosting.json` conserva la configuración del proyecto de Sites.

## Verificación local

Desde esta carpeta, con Node.js 24, ejecutá:

```powershell
node build.mjs
node check.mjs
```

El primer comando genera `dist/server/index.js`. El segundo prueba la creación de solicitudes, los permisos del panel y la confirmación de citas con una base SQLite en memoria.

## Configuración del alojamiento

El despliegue requiere una base D1 enlazada como `DB`, la migración SQL aplicada y la variable de entorno `OWNER_EMAIL` con el correo de la cuenta autorizada. La autenticación utiliza la identidad que aporta Sites. Para alojarlo fuera de Sites, se necesita configurar una autenticación equivalente con identidad validada por el servidor antes de habilitar la agenda. GitHub Pages sirve contenido estático y por sí solo no ejecuta la API de citas.

Esta copia está preparada para revisión local previa a GitHub. La vista privada de Sites se publicó con la versión anterior del código, que tiene su propia configuración de acceso.
