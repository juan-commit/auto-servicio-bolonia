import {getStore} from '@netlify/blobs';
import {combos,statuses} from '../../catalog.js';
export const config={path:'/api/demo/:action'};
const headers={'Cache-Control':'private, no-store'};
const json=(body,status=200,extra={})=>Response.json(body,{status,headers:{...headers,...extra}});
const cookie='bolonia_demo';
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const known=id=>typeof id==='string'&&idPattern.test(id);
const settings='; Path=/api/demo; HttpOnly; Secure; SameSite=Strict; Max-Age=';
export default async function(request){
  const url=new URL(request.url);
  const action=url.pathname.split('/').pop();
  if(request.method==='POST'&&(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json')))return json({error:'Solicitud inválida'},403);
  try{
    const store=getStore({name:'agenda-bolonia-demo',consistency:'strong'});
    const token=request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1);
    const session=known(token)?await store.get('session/'+token,{type:'json'}):null;
    if(action==='login'&&request.method==='POST'){
      const {user,password}=await request.json();
      if(user!=='admin'||password!=='bolonia-demo')return json({error:'Acceso incorrecto'},401);
      const id=crypto.randomUUID();
      await store.setJSON('session/'+id,{expires:Date.now()+3600000});
      return json({ok:true},200,{'Set-Cookie':cookie+'='+id+settings+'3600'});
    }
    if(!session||session.expires<=Date.now())return json({error:'Ingresá al panel de demo'},401);
    if(action==='salir'&&request.method==='POST'){
      await store.delete('session/'+token);
      return json({ok:true},200,{'Set-Cookie':cookie+'='+settings+'0'});
    }
    const key='agenda/'+token;
    if(action==='cotizar'&&request.method==='POST'){
      const {id,service}=await request.json();
      if(!known(id)||!combos.some(([value])=>value===service))return json({error:'Combo inválido'},400);
      const row={id,service,status:'Pendiente',created:new Date().toISOString()};
      const updated=await store.setJSON(key+'/'+id,row,{onlyIfNew:true});
      return json({id},updated.modified?201:200);
    }
    if(action==='agenda'&&request.method==='GET'){
      const {blobs}=await store.list({prefix:key+'/'});
      const rows=await Promise.all(blobs.map(blob=>store.get(blob.key,{type:'json'})));
      return json(rows.filter(Boolean).sort((a,b)=>b.created.localeCompare(a.created)));
    }
    if(action==='estado'&&request.method==='POST'){
      const {id,status}=await request.json();
      if(!known(id)||!statuses.includes(status))return json({error:'Estado inválido'},400);
      const item=await store.getWithMetadata(key+'/'+id,{type:'json'});
      if(!item)return json({error:'Solicitud inexistente'},404);
      const updated=await store.setJSON(key+'/'+id,{...item.data,status},{onlyIfMatch:item.etag});
      return json({ok:updated.modified},updated.modified?200:409);
    }
    return json({error:'Ruta no disponible'},404);
  }catch(error){return json({error:'No se pudo procesar la solicitud'},error instanceof SyntaxError?400:500);}
}
