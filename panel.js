import { options, statuses } from './catalog.js';
const filter = document.querySelector('#estado');
const result = document.querySelector('#resultado');
const requests = document.querySelector('#solicitudes');
const template = document.querySelector('#cita');
filter.append(...statuses.map(value=>new Option(value,value)));
let records=[];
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
    const digits=record.phone.replace(/\D/g,'');
    card.querySelector('.contacto').href='https://wa.me/'+(digits.length===8?'505'+digits:digits);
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
        Object.assign(record,await save.json());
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

if(location.hostname==='auto-servicio-bolonia.netlify.app' || location.hostname.endsWith('--auto-servicio-bolonia.netlify.app')){
  document.querySelector('#migracion').hidden=false;
  document.querySelector('#importar').onclick=async event=>{
    const button=event.currentTarget;
    const message=document.querySelector('#estado-importacion');
    const file=document.querySelector('#respaldo').files[0];
    if(!file){message.textContent='Seleccioná el respaldo JSON.';return;}
    button.disabled=true;
    try{
      const rows=JSON.parse(await file.text());
      if(!Array.isArray(rows))throw new Error();
      for(let offset=0;offset<rows.length;offset+=25){
        const result=await fetch('/api/panel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(rows.slice(offset,offset+25))});
        if(!result.ok)throw new Error();
      }
      await refresh();
      const imported=rows.filter(row=>records.some(record=>record.id===row.id)).length;
      message.textContent=imported+' de '+rows.length+' citas verificadas en la agenda.';
    }catch{message.textContent='No se pudo completar la importación. Podés volver a intentarlo.';}
    finally{button.disabled=false;}
  };
}
