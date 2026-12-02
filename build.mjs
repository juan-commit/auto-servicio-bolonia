import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
const files=['index.html','style.css','app.js','catalog.js','panel.html','panel.js',...(await readdir('assets')).map(name=>'assets/'+name)];
const data=Object.fromEntries(await Promise.all(files.map(async name=>[name,(await readFile(name)).toString('base64')])));
await mkdir('dist/server',{recursive:true});
const worker=(await readFile('worker.mjs','utf8')).replace("import { options, statuses } from './catalog.js';",(await readFile('catalog.js','utf8')).replaceAll('export const','const')).replace("import { assets } from './embedded.mjs';",'const assets = '+JSON.stringify(data)+';');
await writeFile('dist/server/index.js',worker);
