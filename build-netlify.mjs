import { cp, mkdir } from 'node:fs/promises';

const destination = 'dist/netlify';
await mkdir(destination, { recursive: true });
const publicFiles = ['index.html', 'style.css', 'app.js', 'catalog.js', 'assets', 'demo.html', 'demo.js', 'demo-store.js', 'propuesta-comercial-auto-servicio-bolonia.pdf'];
await Promise.all(
  publicFiles.map(file => cp(file, destination + '/' + file, { recursive: true }))
);
