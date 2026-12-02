import {getStore} from '@netlify/blobs';
import {options} from '../../catalog.js';
export const config={path:'/api/demo/:action'};
const headers={'Cache-Control':'private, no-store'};
const json=(body,status=200,extra={})=>Response.json(body,{status,headers:{...headers,...extra}});
const cookie='bolonia_demo';
const prefix='reservas/';
const localDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateValid=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value&&value>=localDate();
const timeValid=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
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
    if(action==='cotizar'&&request.method==='POST'){
      const {id,service,date,time}=await request.json();
      if(!known(id)||!Object.hasOwn(options,service)||!dateValid(date)||!timeValid(time))return json({error:'Reserva inválida'},400);
      const row={id,service,date,time,status:'Pendiente',created:new Date().toISOString()};
      const updated=await store.setJSON(prefix+id,row,{onlyIfNew:true});
      return json({id},updated.modified?201:200);
    }
    if(!session||session.expires<=Date.now())return json({error:'Ingresá al panel de demo'},401);
    if(action==='salir'&&request.method==='POST'){
      await store.delete('session/'+token);
      return json({ok:true},200,{'Set-Cookie':cookie+'='+settings+'0'});
    }
    if(action==='agenda'&&request.method==='GET'){
      const rows=[];
      for await(const page of store.list({prefix,paginate:true})){
        rows.push(...await Promise.all(page.blobs.map(blob=>store.get(blob.key,{type:'json'}))));
      }
      return json(rows.filter(Boolean).sort((a,b)=>b.created.localeCompare(a.created)));
    }
    if(action==='estado'&&request.method==='POST'){
      const {id,status}=await request.json();
      if(!known(id)||!['Confirmada','Cancelada'].includes(status))return json({error:'Estado inválido'},400);
      const item=await store.getWithMetadata(prefix+id,{type:'json'});
      if(!item)return json({error:'Solicitud inexistente'},404);
      if(item.data.status!=='Pendiente')return json({error:'Reserva ya procesada'},409);
      const updated=await store.setJSON(prefix+id,{...item.data,status},{onlyIfMatch:item.etag});
      return json({ok:updated.modified},updated.modified?200:409);
    }
    return json({error:'Ruta no disponible'},404);
  }catch(error){return json({error:'No se pudo procesar la solicitud'},error instanceof SyntaxError?400:500);}
}
