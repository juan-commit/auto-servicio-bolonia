import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { getStore } from '@netlify/blobs';
import { options, statuses } from '../../catalog.js';

export const config = { path: ['/api/solicitudes','/api/panel','/api/panel/:id','/panel','/panel.html'] };

const legacy = 'https://auto-servicio-bolonia.formalash5.chatgpt.site';
const privateHeaders = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json = (body,status=200)=>Response.json(body,{status,headers:privateHeaders});
const hash = value => createHash('sha256').update(value).digest();
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const validDate = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
const short = (value,max)=>typeof value==='string' && value.length<=max && value.trim()===value;

export default async function handler(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const password = process.env.BOLONIA_OWNER_PASSWORD ?? '';
  const ready = password.length >= 20;
  const ownerAuth = 'Basic ' + Buffer.from('admin:' + password).toString('base64');
  const isPanel = path === '/panel' || path === '/panel.html';
  const isIntake = path === '/api/solicitudes';

  if (!isIntake) {
    if (!ready) return json({error:'Panel pendiente de configuración'},503);
    const supplied = request.headers.get('Authorization') ?? '';
    if (!timingSafeEqual(hash(supplied),hash(ownerAuth))) {
      const headers = {...privateHeaders};
      if (isPanel) headers['WWW-Authenticate'] = 'Basic realm="Auto Servicio Bolonia", charset="UTF-8"';
      return new Response('Acceso reservado al dueño.',{status:401,headers});
    }
  }

  if (request.method !== 'GET' && request.method !== 'HEAD' &&
      (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json'))) {
    return json({error:'Solicitud inválida'},403);
  }

  try {
    if (isPanel && ['HEAD','GET'].includes(request.method)) {
      return new Response(request.method==='HEAD'?null:await readFile('panel.html'),{
        headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8'},
      });
    }
    if (isIntake && request.method === 'POST' && process.env.BOLONIA_USE_NETLIFY_AGENDA !== 'true') {
      const response = await fetch(legacy + path,{
        method:'POST',headers:{Origin:legacy,'Content-Type':'application/json'},
        body:await request.text(),redirect:'manual',signal:AbortSignal.timeout(8000),
      });
      return response.status===201 ? json(await response.json(),201) :
        json({error:'No se pudo registrar la solicitud'},response.status===400?400:502);
    }
    if (!ready) return json({error:'Agenda pendiente de configuración'},503);

    const store = getStore({name:'agenda-bolonia',consistency:'strong'});
    if (isIntake && request.method==='POST') {
      const {id,service,name,phone,vehicle,date,time,notes,consent}=await request.json();
      const digits=typeof phone==='string'?phone.replace(/\D/g,''):'';
      const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      if(!idPattern.test(id)||!Object.hasOwn(options,service)||!name||!short(name,80)||!vehicle||!short(vehicle,100)||!short(phone,22)||!/^\+?[\d ()-]+$/.test(phone)||digits.length<8||digits.length>15||!short(notes,500)||!(date===''||(validDate(date)&&date>=today))||!(time===''||(date&&timePattern.test(time)))||consent!==true) return json({error:'Datos inválidos'},400);
      await store.setJSON(id,{id,created:new Date().toISOString(),service,name,phone,vehicle,date,time,notes,status:'Pendiente',confirmedDate:'',confirmedTime:'',ownerNote:'',revision:0},{onlyIfNew:true});
      return json({id},201);
    }
    if(path==='/api/panel' && request.method==='GET'){
      const records=[];
      for await (const page of store.list({paginate:true})) {
        records.push(...await Promise.all(page.blobs.map(({key})=>store.get(key,{type:'json'}))));
      }
      return json(records.filter(Boolean).sort((a,b)=>b.created.localeCompare(a.created)));
    }
    if(path==='/api/panel' && request.method==='POST'){
      const records=await request.json();
      if(!Array.isArray(records)||records.length>25||records.some(row=>!row||!idPattern.test(row.id)||!Object.hasOwn(options,row.service)||!statuses.includes(row.status)||typeof row.created!=='string'||!Number.isSafeInteger(row.revision))) return json({error:'Lote inválido'},400);
      await Promise.all(records.map(row=>store.setJSON(row.id,row,{onlyIfNew:true})));
      return json({ids:records.map(row=>row.id)});
    }
    if(path.startsWith('/api/panel/') && request.method==='PATCH'){
      const id=path.slice('/api/panel/'.length);
      const {status,confirmedDate,confirmedTime,ownerNote,revision}=await request.json();
      if(!idPattern.test(id)||!statuses.includes(status)||!short(ownerNote,500)||!Number.isSafeInteger(revision)||revision<0||!(confirmedDate===''||validDate(confirmedDate))||!(confirmedTime===''||(confirmedDate&&timePattern.test(confirmedTime)))||(status==='Confirmada'&&(!confirmedDate||!confirmedTime))) return json({error:'Seguimiento inválido'},400);
      const current=await store.getWithMetadata(id,{type:'json'});
      if(!current||current.data.revision!==revision) return json({error:'Solicitud actualizada o inexistente'},409);
      const update={status,confirmedDate,confirmedTime,ownerNote,revision:revision+1};
      const write=await store.setJSON(id,{...current.data,...update},{onlyIfMatch:current.etag});
      return write.modified?json(update):json({error:'Solicitud actualizada'},409);
    }
    return json({error:'Ruta no disponible'},405);
  } catch(error) {
    return json({error:'No se pudo procesar la solicitud'},error instanceof SyntaxError?400:500);
  }
}
