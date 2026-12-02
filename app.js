import { services, combos, options } from './catalog.js';
const dialog = document.querySelector('#cotizador');
const form = document.querySelector('#cotizacion');
const fields = document.querySelector('#campos');
const review = document.querySelector('#revision');
const notice = document.querySelector('#aviso');
const whatsapp = document.querySelector('#whatsapp');
const submit = document.querySelector('#enviar');
const consent = document.querySelector('#consentir');
const service = form.elements.service;
const date = form.elements.date;
let group = 'Todos';
let draft;
let saved = false;
date.min = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
service.append(new Option('Elegí un servicio',''),...Object.entries(options).map(([id,name])=>new Option(name,id)));
const quoteButton = (id,name) => `<button class="outline" data-quote="${id}" aria-label="Cotizar ${name} por WhatsApp"><img class="wa-icon" src="/assets/whatsapp.svg" alt="" width="20" height="20">Cotizar por WhatsApp</button>`;
function renderCatalog(){
  document.querySelector('.filters').innerHTML = ['Todos', ...new Set(services.map(row=>row[2]))].map(name=>`<button data-filter="${name}" aria-pressed="${name===group}">${name}</button>`).join('');
  document.querySelector('#catalogo').innerHTML = services.filter(row=>group==='Todos'||row[2]===group).map(([id,name,,image,description])=>`<article class="card">${image ? `<img data-service-image="${id}" loading="lazy" src="/assets/${image}.jpg" alt="">` : `<div class="card-text-cover" aria-hidden="true"><span>Alfombras PVC<br>Forros de asiento</span></div>`}<div><h3>${name}</h3><p>${description}</p>${quoteButton(id,name)}</div></article>`).join('');
}
renderCatalog();
document.querySelector('#comparacion').innerHTML = combos.map(([id,name,wash,finish])=>`<tr><th scope="row">${name}</th><td>${wash}</td><td>${finish}</td><td>${quoteButton(id,name)}</td></tr>`).join('');
document.querySelector('#artes').innerHTML = ['combos','gold','ultimate','ceramic','m27'].map(id=>`<a href="/assets/${id}.jpg" target="_blank" rel="noopener"><img loading="lazy" src="/assets/${id}.jpg" alt="${options[id] || 'Resumen de combos'}"></a>`).join('');
function edit(){
  fields.hidden=false;
  review.hidden=true;
  notice.textContent='';
}
document.addEventListener('click', event=>{
  const filter = event.target.closest('[data-filter]');
  if(filter){group=filter.dataset.filter;renderCatalog();document.querySelector('[aria-pressed=true]').focus();}
  const quote = event.target.closest('[data-quote]');
  if(!quote) return;
  if(saved){form.reset();saved=false;}
  service.value=quote.dataset.quote;
  whatsapp.hidden=true;
  edit();
  dialog.showModal();
});
document.querySelector('#cerrar').onclick=()=>dialog.close();
document.querySelector('#editar').onclick=edit;
consent.onchange=()=>{submit.disabled=!consent.checked;};
function message(data){
  return [`Hola, quisiera cotizar ${options[data.service]}.`,`Nombre: ${data.name}`,`WhatsApp: ${data.phone}`,`Vehículo: ${data.vehicle}`,data.date&&`Fecha preferida: ${data.date}`,data.time&&`Hora preferida: ${data.time}`,data.notes&&`Detalles: ${data.notes}`,data.id&&`Referencia: ${data.id}`].filter(Boolean).join('\n');
}
form.addEventListener('submit', event=>{
  event.preventDefault();
  const values=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
  if(!values.name||!values.vehicle||values.phone.replace(/\D/g,'').length<8 || (values.time&&!values.date)){
    notice.textContent='Revisá el nombre, el vehículo y el número de WhatsApp. Si elegís una hora, indicá también la fecha.';
    return;
  }
  draft={...values,id:crypto.randomUUID()};
  document.querySelector('#resumen').textContent=message({...draft,id:''});
  consent.checked=false;
  submit.disabled=true;
  fields.hidden=true;
  review.hidden=false;
  notice.textContent='';
  consent.focus();
});
submit.onclick=async()=>{
  if(!consent.checked) return;
  submit.disabled=true;
  notice.textContent='Registrando tu solicitud…';
  try{
    const response=await fetch('/api/solicitudes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...draft,consent:true})});
    if(!response.ok) throw new Error();
    saved=true;
    whatsapp.href='https://wa.me/50576020372?text='+encodeURIComponent(message(draft));
    review.hidden=true;
    whatsapp.hidden=false;
    notice.textContent='Solicitud registrada en la agenda del negocio. Enviá el mensaje por WhatsApp para que el equipo pueda responderte y confirmar la cita.';
    whatsapp.focus();
    location.href=whatsapp.href;
  }catch{
    notice.textContent='No se pudo registrar la solicitud. Podés volver a intentarlo.';
    submit.disabled=false;
  }
};

const reservation=document.querySelector('#reserva');
if(reservation){
  const picker=reservation.elements.service;
  picker.append(new Option('Elegí un servicio o combo',''),...Object.entries(options).map(([id,name])=>new Option(name,id)));
  reservation.elements.date.min=date.min;
  let pending;
  reservation.onsubmit=async event=>{
    event.preventDefault();
    const button=reservation.querySelector('button');
    const notice=document.querySelector('#reserva-estado');
    const values=Object.fromEntries(new FormData(reservation));
    values.name=values.name.trim();
    values.phone=values.phone.trim();
    if(!values.name||!/^\+?[\d ()-]+$/.test(values.phone)||values.phone.replace(/\D/g,'').length<8||values.phone.replace(/\D/g,'').length>15){notice.textContent='Escribí tu nombre y un número de WhatsApp válido.';return;}
    const signature=JSON.stringify(values);
    if(pending?.signature!==signature)pending={signature,id:crypto.randomUUID()};
    button.disabled=true;
    notice.textContent='Registrando tu reserva…';
    try{
      const response=await fetch('/api/solicitudes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...values,id:pending.id,consent:true,vehicle:'Por indicar',notes:'Reserva solicitada desde la landing.'})});
      if(!response.ok)throw new Error();
      notice.textContent='Solicitud recibida. Pendiente de aprobación. Referencia: '+pending.id;
      reservation.reset();
      pending=null;
    }catch{notice.textContent='No se pudo registrar la reserva. Podés intentarlo de nuevo.';}
    finally{button.disabled=false;}
  };
}
