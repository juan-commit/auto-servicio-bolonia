import {addDemoReservation,whatsappNumber} from './demo-store.js';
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
const quoteButton = (id,name) => `<button class="outline" data-quote="${id}" aria-label="Cotizar ${name} por WhatsApp"><img class="wa-icon" src="./assets/whatsapp.svg" alt="" width="20" height="20">Cotizar por WhatsApp</button>`;
function renderCatalog(){
  document.querySelector('.filters').innerHTML = ['Todos', ...new Set(services.map(row=>row[2]))].map(name=>`<button data-filter="${name}" aria-pressed="${name===group}">${name}</button>`).join('');
  const catalog = document.querySelector('#catalogo');
  const isOverview = group === 'Todos';
  const featuredIds = ['vidrio', 'limpieza', 'retractil'];
  const visibleServices = isOverview
    ? [...featuredIds.map(id => services.find(row => row[0] === id)),
       ...services.filter(row => !featuredIds.includes(row[0]))]
    : services.filter(row => row[2] === group);
  catalog.classList.toggle('catalog-overview', isOverview);
  catalog.innerHTML = visibleServices.map(([id, name, , image, description]) => {
    const highlight = isOverview && featuredIds.includes(id);
    const classes = highlight ? (id === 'vidrio' ? ' catalog-highlight catalog-feature' : ' catalog-highlight') : '';
    const cover = highlight && id === 'vidrio' ? 'vehiculo' : image;
    return `<article class="card${classes}">${cover ? `<img data-service-image="${id}" loading="lazy" src="./assets/${cover}.jpg" alt="">` : '<div class="card-text-cover" aria-hidden="true"><span>Alfombras PVC<br>Forros de asiento</span></div>'}<div><h3>${name}</h3><p>${description}</p>${quoteButton(id,name)}</div></article>`;
  }).join('');
}
renderCatalog();
document.querySelector('#comparacion').innerHTML = combos.map(([id,name,wash,finish])=>`<tr><th scope="row">${name}</th><td>${wash}</td><td>${finish}</td><td>${quoteButton(id,name)}</td></tr>`).join('');
document.querySelector('#artes').innerHTML = ['combos','gold','ultimate','ceramic','m27'].map(id=>`<a href="./assets/${id}.jpg" target="_blank" rel="noopener"><img loading="lazy" src="./assets/${id}.jpg" alt="${options[id] || 'Resumen de combos'}"></a>`).join('');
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
submit.onclick=()=>{
  if(!consent.checked)return;
  saved=true;
  whatsapp.href='https://wa.me/50576020372?text='+encodeURIComponent(message({...draft,id:''}));
  review.hidden=true;
  whatsapp.hidden=false;
  notice.textContent='Tu mensaje está listo. Abrí WhatsApp para enviarlo.';
  location.assign(whatsapp.href);
};

const reservation=document.querySelector('#reserva');
if(reservation){
  const picker=reservation.elements.service;
  picker.append(new Option('Elegí un servicio o combo',''),...Object.entries(options).map(([id,name])=>new Option(name,id)));
  reservation.elements.date.min=date.min;
  reservation.onsubmit=event=>{
    event.preventDefault();
    const notice=document.querySelector('#reserva-estado');
    const {name,phone,service,date:preferredDate,time}=Object.fromEntries(new FormData(reservation));
    const contact=phone.trim();
    const number=whatsappNumber(contact);
    const validLocal=/^\d{8}$/.test(contact.replace(/\D/g,''));
    if(!name.trim()||!/^\+?[\d ()-]+$/.test(contact)||!(contact.startsWith('+')?/^[1-9]\d{7,14}$/.test(number):validLocal||/^505\d{8}$/.test(number))){
      notice.textContent='Escribí tu nombre y un WhatsApp de Nicaragua o un número con prefijo internacional (+).';
      return;
    }
    try{
      addDemoReservation({id:crypto.randomUUID(),name:name.trim(),phone:contact,service,date:preferredDate,time});
      reservation.reset();
      notice.textContent='Reserva pendiente. Podés verla en Administrador desde este navegador.';
    }catch{
      notice.textContent='No se pudo guardar en este navegador. Revisá si permite guardar datos de sitios.';
    }
  };
}

const hero = document.querySelector('.hero');
const header = document.querySelector('.site-header');
function sizeHero() {
  hero.style.setProperty('--landing-header-height', header.getBoundingClientRect().height + 'px');
}
sizeHero();
new ResizeObserver(sizeHero).observe(header);

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const heroImages = [...hero.querySelectorAll('.hero-media img')];
const heroControls = hero.querySelector('.hero-controls');
const photoButtons = [...heroControls.querySelectorAll('.hero-photo')];
const rotationButton = heroControls.querySelector('.hero-toggle');
let currentPhoto = 0;
let rotationTimer;
let rotationPaused = motionPreference.matches;
let heroVisible = false;

function showPhoto(index) {
  if (index === currentPhoto) return;
  heroImages.forEach((image, position) => {
    image.classList.toggle('is-leaving', position === currentPhoto && !motionPreference.matches);
    image.classList.toggle('is-current', position === index);
    photoButtons[position].setAttribute('aria-pressed', String(position === index));
  });
  currentPhoto = index;
}

function scheduleRotation() {
  clearTimeout(rotationTimer);
  if (rotationPaused || !heroVisible || document.hidden) return;
  rotationTimer = setTimeout(() => {
    showPhoto((currentPhoto + 1) % heroImages.length);
    scheduleRotation();
  }, 5600);
}

function setRotationPaused(paused) {
  rotationPaused = paused;
  rotationButton.setAttribute('aria-pressed', String(paused));
  scheduleRotation();
}

photoButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    showPhoto(index);
    setRotationPaused(true);
  });
});
rotationButton.addEventListener('click', () => setRotationPaused(!rotationPaused));
motionPreference.addEventListener('change', event => setRotationPaused(event.matches));
document.addEventListener('visibilitychange', scheduleRotation);
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  scheduleRotation();
}).observe(hero);
setRotationPaused(rotationPaused);
heroControls.hidden = false;

const revealSections = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    revealSections.unobserve(entry.target);
    if (motionPreference.matches) continue;
    entry.target.animate(
      [{ opacity: .4, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 570, easing: 'cubic-bezier(.2,.72,.26,1)' }
    );
  }
}, { threshold: .15 });
document.querySelectorAll('main .section h2, .filters, .table-wrap, .location-map').forEach(element => {
  revealSections.observe(element);
});
