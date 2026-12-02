import { options, statuses } from './catalog.js';
const filter = document.querySelector('#estado');
const result = document.querySelector('#resultado');
const requests = document.querySelector('#solicitudes');
const template = document.querySelector('#cita');
filter.append(...statuses.map(value=>new Option(value,value)));
let records=[];
function replyLink(record){
  const digits=record.phone.replace(/\D/g,'');
  const phone=digits.length===8?'505'+digits:digits;
  const url=new URL('https://wa.me/'+phone);
  if(record.status==='Confirmada'){
    const date=new Intl.DateTimeFormat('es-NI',{dateStyle:'long',timeZone:'UTC'}).format(new Date(record.confirmedDate+'T12:00:00Z'));
    const text='Hola, '+record.name+'. Auto Servicio Bolonia confirma tu reserva de '+options[record.service]+' para el '+date+' a las '+record.confirmedTime+'. Referencia: '+record.id+'.';
    url.searchParams.set('text',text);
  }
  return url.href;
}
function updateReply(card,record){
  const link=card.querySelector('.contacto');
  link.href=replyLink(record);
  link.textContent=record.status==='Confirmada'?'Preparar confirmación por WhatsApp':'Contactar por WhatsApp';
}

function render(){
  const visible=records.filter(record=>!filter.value||record.status===filter.value);
  result.textContent=visible.length ? `${visible.length} solicitudes` : 'No hay solicitudes para este estado.';
  requests.replaceChildren(...visible.map(record=>{
    const card=template.content.firstElementChild.cloneNode(true);
    card.querySelector('h3').textContent=options[record.service]+' · '+record.name;
    const created=new Intl.DateTimeFormat('es-NI',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Managua'}).format(new Date(record.created));
    card.querySelector('.detalle').textContent=[record.vehicle,record.phone,'Recibida '+created,record.id].join(' · ');
    card.querySelector('.preferencia').textContent=record.date ? 'Preferencia del cliente · '+[record.date,record.time].filter(Boolean).join(' a las ') : 'Sin fecha preferida';
    card.querySelector('.notas').textContent=record.notes;
    updateReply(card,record);
    const form=card.querySelector('form');
    form.elements.status.append(...statuses.map(value=>new Option(value,value)));
    for(const input of ['status','confirmedDate','confirmedTime','ownerNote']) form.elements[input].value=record[input]||'';
    form.onsubmit=async event=>{
      event.preventDefault();
      const button=form.querySelector('button');
      const response=form.querySelector('.response');
      button.disabled=true;
      try{
        const save=await fetch('/api/panel/'+record.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),revision:record.revision})});
        if(save.status===409){response.textContent='Otra sesión actualizó esta cita. Seleccioná Actualizar para ver los cambios.';return;}
        if(save.status===400){response.textContent='Para confirmar la cita, indicá fecha y hora acordadas.';return;}
        if(!save.ok)throw new Error();
        const previousStatus=record.status;
        Object.assign(record,await save.json());
        updateReply(card,record);
        if(previousStatus!=='Confirmada'&&record.status==='Confirmada')location.assign(replyLink(record));
        if(filter.value&&record.status!==filter.value)render();
        else response.textContent='Seguimiento guardado.';
      }catch{response.textContent='No se pudo guardar el seguimiento.';}
      finally{button.disabled=false;}
    };
    return card;
  }));
}
async function refresh(){
  result.textContent='Cargando solicitudes…';
  try{
    const response=await fetch('/api/panel');
    if(!response.ok)throw new Error();
    records=await response.json();
    render();
  }catch{result.textContent='No se pudieron cargar las solicitudes. Seleccioná Actualizar para reintentar.';}
}
filter.onchange=render;
document.querySelector('#actualizar').onclick=refresh;
refresh();
