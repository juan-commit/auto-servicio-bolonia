import {options} from './catalog.js';

const find=id=>document.getElementById(id);
const notice=find('aviso');
const login=find('login');

async function request(action,data){
  const result=await fetch('/api/demo/'+action,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
  if(!result.ok)throw new Error(String(result.status));
  return result.json();
}
function show(signedIn){
  find('acceso').hidden=signedIn;
  find('agenda').hidden=!signedIn;
  if(!signedIn)find('citas').replaceChildren();
}
async function run(task){
  try{notice.textContent='';await task();}
  catch(error){notice.textContent=error.message==='401'?'Revisá tu sesión o tus credenciales.':'No se pudo completar la acción. Actualizá la agenda e intentá de nuevo.';}
}
function render(row){
  const card=document.createElement('article');
  card.className='appointment';
  const heading=document.createElement('h3');
  heading.textContent=options[row.service]+' · Cliente de muestra';
  const detail=document.createElement('p');
  detail.textContent=[row.date,row.time,row.status,row.id].join(' · ');
  const actions=document.createElement('div');
  actions.className='actions';
  if(row.status==='Pendiente'){
    for(const [label,status] of [['Aprobar reserva','Confirmada'],['Cancelar reserva','Cancelada']]){
      const button=document.createElement('button');
      button.textContent=label;
      if(status==='Cancelada')button.className='outline';
      button.onclick=()=>run(async()=>{
        button.disabled=true;
        try{await request('estado',{id:row.id,status});await refresh();notice.textContent='Reserva '+status.toLowerCase()+'.';}
        finally{button.disabled=false;}
      });
      actions.append(button);
    }
  }
  if(row.status==='Confirmada'){
    const reply=document.createElement('a');
    reply.className='outline';
    reply.target='_blank';
    reply.rel='noopener';
    reply.textContent='Preparar mensaje en WhatsApp';
    const copyButton=document.createElement('button');
    copyButton.className='outline';
    copyButton.textContent='Copiar mensaje';
    const message='Hola. Auto Servicio Bolonia confirma tu reserva de '+options[row.service]+' para el '+row.date+' a las '+row.time+'. Referencia: '+row.id+'.';
    reply.href='https://wa.me/?text='+encodeURIComponent(message);
    copyButton.onclick=()=>run(async()=>{await navigator.clipboard.writeText(message);notice.textContent='Mensaje copiado.';});
    actions.append(reply,copyButton);
  }
  card.append(heading,detail,actions);
  return card;
}
async function refresh(){
  const rows=await request('agenda');
  show(true);
  find('citas').replaceChildren(...rows.map(render));
  if(!rows.length)find('citas').textContent='Todavía no hay reservas.';
}
find('ejemplo').onclick=()=>{login.elements.user.value='admin';login.elements.password.value='bolonia-demo';};
login.onsubmit=event=>{event.preventDefault();run(async()=>{await request('login',Object.fromEntries(new FormData(login)));login.reset();await refresh();});};
find('salir').onclick=()=>run(async()=>{await request('salir',{});show(false);});
find('actualizar').onclick=()=>run(refresh);
refresh().catch(()=>show(false));
