import {options} from './catalog.js';
import {demoReservations,updateDemoReservation,whatsappNumber} from './demo-store.js';

const find=id=>document.getElementById(id);
const notice=find('aviso');
const login=find('login');
const session='bolonia.demo.admin';
const dateLabel=date=>new Intl.DateTimeFormat('es-NI',{dateStyle:'full',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));

function node(tag,text,classes){
  const element=document.createElement(tag);
  element.textContent=text;
  if(classes)element.className=classes;
  return element;
}
function isSignedIn(){return sessionStorage.getItem(session)==='1';}
function render(row){
  const service=options[row.service];
  const card=node('article','','appointment demo-appointment');
  const top=node('div','','appointment-top');
  top.append(node('h3',row.name),node('span',row.status,'appointment-status'));
  const date=dateLabel(row.date);
  card.append(top,node('p',date+' · '+row.time+' · '+service),node('p',row.phone+' · Solicitud '+row.id.slice(0,8).toUpperCase()));
  const actions=node('div','','actions');
  if(row.status==='Pendiente'){
    for(const [label,status] of [['Aprobar reserva','Confirmada'],['Cancelar reserva','Cancelada']]){
      const button=node('button',label,status==='Cancelada'?'outline':undefined);
      button.onclick=()=>{
        if(isSignedIn())updateDemoReservation(row.id,status);
        refresh();
      };
      actions.append(button);
    }
  }
  if(row.status==='Confirmada'){
    const reply=node('a','Preparar WhatsApp','outline');
    const message='Hola, '+row.name+'. Auto Servicio Bolonia confirma tu reserva de '+service+' para el '+date+' a las '+row.time+'.';
    reply.href='https://wa.me/'+whatsappNumber(row.phone)+'?text='+encodeURIComponent(message);
    reply.target='_blank';
    reply.rel='noopener';
    actions.append(reply);
  }
  card.append(actions);
  return card;
}
function refresh(){
  const signedIn=isSignedIn();
  find('acceso').hidden=signedIn;
  find('agenda').hidden=!signedIn;
  const cards=find('citas');
  cards.replaceChildren();
  if(!signedIn)return;
  try{
    const rows=demoReservations();
    cards.replaceChildren(...rows.map(render));
    if(!rows.length)cards.textContent='Todavía no hay reservas. Podés solicitar una desde la landing.';
  }catch{notice.textContent='No se pudo leer la agenda de este navegador.';}
}
find('ejemplo').onclick=()=>{login.elements.user.value='admin';login.elements.password.value='bolonia-demo';};
login.onsubmit=event=>{
  event.preventDefault();
  if(login.elements.user.value.trim()!=='admin'||login.elements.password.value!=='bolonia-demo'){
    notice.textContent='Revisá el usuario y la contraseña de la demo.';
    return;
  }
  notice.textContent='';
  sessionStorage.setItem(session,'1');
  login.reset();
  refresh();
};
find('salir').onclick=()=>{sessionStorage.removeItem(session);notice.textContent='';refresh();};
find('actualizar').onclick=refresh;
window.addEventListener('storage',refresh);
refresh();
