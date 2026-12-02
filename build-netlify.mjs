import { cp, mkdir } from 'node:fs/promises';
const destination = 'dist/netlify';
await mkdir(destination, { recursive: true });
await Promise.all(['index.html','style.css','app.js','catalog.js','panel.js','assets'].map(file =>
  cp(file, destination + '/' + file, { recursive: true })
));
