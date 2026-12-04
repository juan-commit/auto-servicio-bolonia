import { options, statuses } from './catalog.js';
import { assets } from './embedded.mjs';

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const types = {'html':'text/html; charset=utf-8','jpg':'image/jpeg','png':'image/png','css':'text/css; charset=utf-8','js':'text/javascript; charset=utf-8'};
const privateHeaders = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json = (body,status=200)=>Response.json(body,{status,headers:privateHeaders});
const validDate = value => datePattern.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
const short = (value,max)=>typeof value==='string' && value.length<=max && value.trim()===value;

async function create(request,env){
  const data = await request.json();
  const {id,service,name,phone,vehicle,date,time,notes,consent}=data;
  const digits=typeof phone==='string' ? phone.replace(/\D/g,'') : '';
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  if(!idPattern.test(id)||!Object.hasOwn(options,service)||!name||!short(name,80)||!vehicle||!short(vehicle,100)||!short(phone,22)||!/^\+?[\d ()-]+$/.test(phone)||digits.length<8||digits.length>15||!short(notes,500)||!(date===''||(validDate(date)&&date>=today))||!(time===''||(date&&timePattern.test(time)))||consent!==true) return json({error:'Datos de solicitud inválidos'},400);
  await env.DB.prepare('INSERT INTO solicitudes (id,created,service,name,phone,vehicle,date,time,notes) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,new Date().toISOString(),service,name,phone,vehicle,date,time,notes).run();
  return json({id},201);
}
async function update(request,env,id){
  const {status,confirmedDate,confirmedTime,ownerNote,revision}=await request.json();
  if(!idPattern.test(id)||!statuses.includes(status)||!short(ownerNote,500)||!Number.isSafeInteger(revision)||revision<0||!(confirmedDate===''||validDate(confirmedDate))||!(confirmedTime===''||(confirmedDate&&timePattern.test(confirmedTime)))||(status==='Confirmada'&&(!confirmedDate||!confirmedTime))) return json({error:'Seguimiento inválido'},400);
  const record=await env.DB.prepare('UPDATE solicitudes SET status=?,confirmedDate=?,confirmedTime=?,ownerNote=?,revision=revision+1 WHERE id=? AND revision=? RETURNING status,confirmedDate,confirmedTime,ownerNote,revision').bind(status,confirmedDate,confirmedTime,ownerNote,id,revision).first();
  return record ? json(record) : json({error:'Solicitud actualizada o inexistente'},409);
}
export default {async fetch(request,env){
  const url=new URL(request.url);
  const {pathname}=url;
  const isOwner=Boolean(request.headers.get('oai-authenticated-user-id')) && request.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.OWNER_EMAIL?.trim().toLowerCase();
  if(pathname==='/panel'||pathname==='/panel.html'){
    if(!request.headers.get('oai-authenticated-user-id'))return Response.redirect(new URL('/signin-with-chatgpt?return_to=%2Fpanel',url),302);
    if(!isOwner)return new Response('Acceso reservado al dueño.',{status:403,headers:privateHeaders});
  }
  if(pathname.startsWith('/api/')){
    if(pathname.startsWith('/api/panel')&&!isOwner)return json({error:'Acceso reservado'},403);
    if(request.method!=='GET'&&(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json')))return json({error:'Solicitud inválida'},403);
    try{
      if(pathname==='/api/solicitudes'&&request.method==='POST')return await create(request,env);
      if(pathname==='/api/panel'&&request.method==='GET')return json((await env.DB.prepare('SELECT * FROM solicitudes ORDER BY created DESC').all()).results);
      if(pathname.startsWith('/api/panel/')&&request.method==='PATCH')return await update(request,env,pathname.slice('/api/panel/'.length));
    }catch(error){
      if(error instanceof SyntaxError||error instanceof TypeError && !env.DB)return json({error:'Error al procesar la solicitud'},error instanceof SyntaxError?400:503);
      console.error('Error procesando solicitudes',error.message);
      return json({error:'Error al procesar la solicitud'},500);
    }
    return json({error:'Ruta no encontrada'},404);
  }
  const file=pathname==='/'?'index.html':pathname==='/panel'?'panel.html':pathname.slice(1);
  if(!Object.hasOwn(assets,file)||!['GET','HEAD'].includes(request.method))return new Response('Página no encontrada',{status:404});
  const bytes=request.method==='HEAD'?null:Uint8Array.from(atob(assets[file]),value=>value.charCodeAt(0));
  return new Response(bytes,{headers:{...privateHeaders,'Content-Type':types[file.split('.').pop()],'Referrer-Policy':'strict-origin-when-cross-origin'}});
}};

