import {combos,options,statuses} from './catalog.js';
const find=id=>document.getElementById(id);
const notice=find('aviso');
const login=find('login');
const test=find('prueba');
test.elements.service.append(...combos.map(([id,name])=>new Option(name,id)));
async function request(action,data,method=data?'POST':'GET'){
  const result=await fetch('/api/demo/'+action,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
  if(!result.ok)throw new Error(String(result.status));
  return result.json();
}
function show(signedIn){find('acceso').hidden=signedIn;find('agenda').hidden=!signedIn;test.hidden=!signedIn;if(!signedIn)find('citas').replaceChildren();}
async function refresh(){
  const rows=await request('agenda');
  show(true);
  find('citas').replaceChildren(...rows.map(row=>{
    const card=document.createElement('article');card.className='appointment';
    const heading=document.createElement('h3');heading.textContent=options[row.service]+' · Cliente de muestra';
    const detail=document.createElement('p');detail.textContent='Toyota Hilux 2022 (ficticio) · '+row.id;
    const label=document.createElement('label');label.textContent='Estado';
    const select=document.createElement('select');select.append(...statuses.map(s=>new Option(s,s)));select.value=row.status;label.append(select);
    const save=document.createElement('button');save.textContent='Guardar seguimiento';save.onclick=()=>run(async()=>{await request('estado',{id:row.id,status:select.value});await refresh();notice.textContent='Seguimiento guardado.';});
    card.append(heading,detail,label,save);return card;
  }));
}
async function run(task){try{notice.textContent='';await task();}catch(error){notice.textContent=error.message==='401'?'Revisá el usuario y la contraseña.':'No se pudo completar la acción. Intentá de nuevo.';}}
find('ejemplo').onclick=()=>{login.elements.user.value='admin';login.elements.password.value='bolonia-demo';};
login.onsubmit=event=>{event.preventDefault();run(async()=>{await request('login',Object.fromEntries(new FormData(login)));login.reset();await refresh();});};
find('salir').onclick=()=>run(async()=>{await request('salir',{});show(false);});
find('actualizar').onclick=()=>run(refresh);
test.onsubmit=event=>{event.preventDefault();const button=test.querySelector('button');button.disabled=true;run(async()=>{try{const row=await request('cotizar',{id:crypto.randomUUID(),service:test.elements.service.value});if(!find('agenda').hidden)await refresh();notice.textContent='Cotización de prueba registrada. Referencia '+row.id;}finally{button.disabled=false;}});};
refresh().catch(()=>show(false));
