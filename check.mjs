import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import site from './dist/server/index.js';
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(await readFile('drizzle/0000_solicitudes.sql','utf8'));
const DB={prepare(sql){
  const query=sqlite.prepare(sql);
  return {all:()=>({results:query.all()}),bind:(...params)=>({run:()=>query.run(...params),first:()=>query.get(...params)})};
}};
const origin='https://bolonia.example';
const check=(path,init={})=>site.fetch(new Request(origin+path,init),{DB,OWNER_EMAIL:'owner@example.com'});
const ownerHeaders={'oai-authenticated-user-id':'test','oai-authenticated-user-email':'owner@example.com'};
const id='beeecafe-cafe-4eef-bace-cafebeefcafe';
const quote={id,service:'m27',name:'Cliente de prueba',phone:'8888 8888',vehicle:'Hilux 2022',date:'',time:'',notes:'',consent:true};
const payload={Origin:origin,'Content-Type':'application/json'};
assert.equal((await check('/')).status,200);
assert.equal((await check('/assets/vehiculo.jpg')).headers.get('content-type'),'image/jpeg');
assert.equal((await check('/panel')).status,302);
assert.equal((await check('/api/panel')).status,403);
assert.equal((await check('/panel',{headers:{...ownerHeaders,'oai-authenticated-user-email':'visitante@example.com'}})).status,403);
assert.equal((await check('/panel',{headers:ownerHeaders})).status,200);
for(let attempt=0;attempt<2;attempt++){
  assert.equal((await check('/api/solicitudes',{method:'POST',headers:payload,body:JSON.stringify(quote)})).status,201);
}
const records=await (await check('/api/panel',{headers:ownerHeaders})).json();
assert.equal(records.length,1);
assert.equal(records[0].status,'Pendiente');
const update=(fields,headers=ownerHeaders)=>check('/api/panel/'+id,{method:'PATCH',headers:{...payload,...headers},body:JSON.stringify({status:'Confirmada',confirmedDate:'2027-01-04',confirmedTime:'09:00',ownerNote:'Cliente confirmó',revision:0,...fields})});
assert.equal((await update({},{})).status,403);
assert.equal((await update({confirmedDate:''})).status,400);
assert.equal((await (await update({})).json()).status,'Confirmada');
assert.equal((await update({})).status,409);
console.log('Catálogo, imágenes, permisos, alta idempotente y confirmación verificados.');

