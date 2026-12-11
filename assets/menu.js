/* Menú principal de Beemo Air: seis pestañas con paneles desplegables (computador), acordeón (celular) y pie de página.
   Se carga antes de site.js para que los botones del club, de inicio de sesión y de "Mi reserva" queden conectados. */
(function(){
"use strict";
var S='soon';
var MENU=[
 {id:'reservar',t:'Reservar',cols:[
  {h:'Reservar vuelos',l:[['Buscar vuelos','/#reservar'],['Horarios de vuelos','/destinos/#horarios'],['Ofertas por temporada','/#ofertas'],['Buscador de las mejores tarifas',S],['Pase de temporada','/pase-de-temporada/'],['Carnaval de Barranquilla','/carnaval/']]},
  {h:'Grupos y empresas',l:[['Grupos, chárter y carga','/grupos-y-carga/'],['Calcula tu carga','/grupos-y-carga/#carga'],['Empresas y anunciantes','/empresas/']]},
  {h:'Tarifas y asientos',l:[['Qué incluye cada tarifa','/experiencia/#tarifas'],['Elige tu asiento','/experiencia/#asiento'],['La app de Beemo Air','/#app'],['Más sobre reservas en línea',S]]},
  {h:'Planifica tu viaje',l:[['Reserva un hotel',S],['Visitas y actividades',S],['Paquetes con estadía en el Eje Cafetero',S]]},
  {h:'Servicios de viaje',l:[['Servicios de bienvenida',S],['Traslados al aeropuerto',S],['Alquiler de carro',S],['Aerolíneas aliadas',S]]}],
  card:{k:'Directo a casa',t:'Miami–Armenia directo · 3 h 35 min',a:['Buscar vuelos','/#reservar']}},
 {id:'gestionar',t:'Gestionar',cols:[
  {h:'Tu reserva',l:[['Mi reserva y check-in','#mi-reserva'],['Cambios y cancelaciones','/gestionar/#cambios'],['Agregar equipaje','/gestionar/#equipaje'],['Mejora tu cabina',S],['Servicio de transporte privado',S],['Reserva un viaje accesible',S]]},
  {h:'Check-in y estado del vuelo',l:[['Check-in en línea','/gestionar/#check-in'],['Opciones de check-in',S],['Estado de tu vuelo','/gestionar/#estado'],['Si tu vuelo cambia','/gestionar/#cambio-de-vuelo'],['Avisos y actualizaciones',S]]},
  {h:'Antes de volar',l:[['Información de viaje',S],['Documentos y migración','/antes-de-volar/#documentos'],['Viajar con menores','/antes-de-volar/#menores'],['Mascotas','/antes-de-volar/#mascotas'],['Artículos prohibidos','/antes-de-volar/#prohibidos'],['Sustancias prohibidas en Colombia',S]]},
  {h:'Salud',l:[['Salud y viaje',S],['Formulario de información médica',S],['Información dietética',S]]},
  {h:'Aeropuertos',l:[['Aeropuertos','/antes-de-volar/#aeropuertos'],['Terminales y puertas',S],['Desde y hasta el aeropuerto',S],['Transporte al aeropuerto',S]]},
  {h:'Equipaje',l:[['Equipaje','/antes-de-volar/#equipaje'],['Compra más equipaje','/gestionar/#equipaje'],['Franquicias de equipaje adicionales',S],['Servicios de equipaje en Armenia',S],['Equipaje dañado o demorado','/antes-de-volar/#danos']]},
  {h:'Visa y pasaporte',l:[['Consulta los requisitos de visa',S],['Información sobre visa y pasaporte','/antes-de-volar/#documentos'],['Autorización de viaje a Estados Unidos',S],['Requisitos para entrar a Colombia','/antes-de-volar/#documentos']]}],
  card:{k:'Check-in',t:'El check-in en línea abre 72 horas antes del vuelo.',a:['Mi reserva y check-in','#mi-reserva']}},
 {id:'experiencia',t:'Experiencia',cols:[
  {h:'A bordo',l:[['¿Qué ofrece tu vuelo?',S],['Vuelo directo','/experiencia/#directo'],['Características de las cabinas',S],['Business de 12 asientos','/experiencia/#business'],['Clase Económica',S],['Comodidad a bordo',S],['Servicio a bordo','/experiencia/#servicio'],['Tu silla, desde la reserva','/experiencia/#asiento']]},
  {h:'Entretenimiento y comida',l:[['Entretenimiento a bordo',S],['Wi-Fi a bordo',S],['Entretenimiento para niños',S],['Menú a bordo',S],['Bebidas',S]]},
  {h:'Nuestra flota',l:[['Nuestro avión',S],['Mapa de asientos',S]]},
  {h:'La experiencia Beemo',l:[['El servicio Beemo',S],['Eventos de temporada',S],['Proceso sin contacto',S],['Salas VIP',S],['Acceso a salas VIP con pago',S],['Tienda a bordo',S],['Tienda oficial',S]]},
  {h:'Tarifas',l:[['Qué incluye cada tarifa','/experiencia/#tarifas'],['Cambios según tu tarifa','/gestionar/#cambios']]},
  {h:'Viajar en familia',l:[['Cómo planificar tu viaje en familia',S],['Viajar con menores','/antes-de-volar/#menores'],['Menores no acompañados',S],['Embarazo',S],['Tarifas para niños y bebés',S],['Bebés en brazos','/antes-de-volar/#menores'],['Asientos de carro y cunas',S],['Comidas para niños',S],['Diversión para niños',S],['Mascotas','/antes-de-volar/#mascotas']]},
  {h:'Sobre Beemo Air',l:[['Nuestra historia',S],['Sala de prensa',S],['Nos respaldan','/#respaldo'],['Seguridad',S],['Transparencia financiera',S],['Nuestro equipo',S],['Empleo',S],['Sostenibilidad',S],['Nuestra comunidad',S],['Patrocinios',S],['Información corporativa','/ayuda/#empresa']]}],
  card:{k:'A bordo',t:'Refrigerio y bebidas incluidos en todas las tarifas.',a:['Ver la experiencia','/experiencia/']}},
 {id:'destinos',t:'Destinos',cols:[
  {h:'Nuestra ruta',l:[['Miami','/destinos/#miami'],['Armenia, Quindío','/destinos/#armenia'],['Horarios de vuelos','/destinos/#horarios'],['Mapa de rutas',S]]},
  {h:'Nuestros destinos',l:[['Descubre el Quindío',S],['Descubre Miami',S],['Próximas rutas','/destinos/#proximas']]},
  {h:'Temporadas y eventos',l:[['Carnaval de Barranquilla','/carnaval/'],['Ofertas por temporada','/#ofertas']]},
  {h:'Ideas para tus vacaciones',l:[['Naturaleza y paisaje cafetero',S],['Historia y cultura',S],['Escapadas urbanas',S],['Para los amantes de la comida',S]]},
  {h:'Aliados de viaje',l:[['Aliados aéreos y terrestres',S],['Aliados del BEE CLUB',S]]}],
  card:{k:'Eje Cafetero',t:'Aterrizas en el aeropuerto El Edén, a minutos del Quindío.',a:['Ver destinos','/destinos/']}},
 {id:'club',t:'BEE CLUB',cols:[
  {h:'BEE CLUB',l:[['Únete gratis','club'],['Explora el club','/bee-club/#explora'],['Niveles','/bee-club/#explora'],['BEE CLUB Pro','/bee-club/#explora'],['Tarjeta digital de socio',S],['Programa familiar',S],['BEE CLUB para niños',S],['Inicia sesión','login']]},
  {h:'Puntos Miel',l:[['Usar puntos','/bee-club/#usar'],['Tabla de canje','/bee-club/#canje'],['Ganar puntos','/bee-club/#ganar'],['Calculadora de puntos','/bee-club/#ganar'],['Reclamar puntos que faltan','/ayuda/#pqrs'],['Comprar puntos',S],['Efectivo + Puntos',S]]},
  {h:'Beneficios',l:[['Exclusivos BEE CLUB',S],['Aliados del BEE CLUB',S],['Estilo de vida BEE CLUB',S]]},
  {h:'BEE CLUB Empresas',l:[['Inscribe tu empresa',S],['Beneficios para empresas',S],['Cómo funciona',S],['Preguntas frecuentes de empresas',S],['Inicio de sesión para empresas',S]]}],
  card:{k:'Sorteo mensual',t:'Cada mes, alguien de la colmena vuela gratis a casa.',a:['Quiero entrar al sorteo','club']}},
 {id:'ayuda',t:'Ayuda',cols:[
  {h:'Ayuda y contacto',l:[['Centro de ayuda','/ayuda/'],['Atención al cliente y PQRS','/ayuda/#pqrs'],['Escríbenos','mailto:management@beemoair.com']]},
  {h:'Cambios en nuestras operaciones',l:[['Actualizaciones recientes de viaje',S],['Comprobar el estado de un vuelo','/gestionar/#estado']]},
  {h:'Si algo cambia',l:[['Cambios y reembolsos','/reembolsos/'],['Derechos del pasajero','/ayuda/#derechos'],['Equipaje dañado o demorado','/antes-de-volar/#danos']]},
  {h:'Asistencia especial',l:[['Viajes accesibles con Beemo Air',S],['Asistencia y solicitudes especiales',S]]},
  {h:'Preguntas frecuentes',l:[['Preguntas frecuentes','/ayuda/#faq'],['Reservar con Beemo Air',S],['Equipaje y objetos perdidos',S],['Preparación del viaje',S],['En el aeropuerto',S],['Tu experiencia a bordo',S],['La app de Beemo Air','/#app'],['Alteraciones en los viajes',S]]},
  {h:'Legal',l:[['Términos y condiciones','/terminos/'],['Privacidad','/privacidad/'],['Cookies','/cookies/'],['Información corporativa','/ayuda/#empresa']]}],
  card:{k:'¿Necesitas una mano?',t:'Respondemos en un plazo máximo de 15 días hábiles.',a:['Atención al cliente y PQRS','/ayuda/#pqrs']}}
];
function slug(t){return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
MENU.forEach(function(m){m.cols.forEach(function(c){c.l.forEach(function(x){if(x[1]===S){x[1]='/proximamente/#'+slug(x[0]);x[2]=1}})})});
window.BeemoMenu=MENU;

var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
function item(x,extra){var t=esc(x[0])+(x[2]?' <span class="mm-soon">Próximamente</span>':''),u=x[1];
 if(u==='club')return '<button type="button" class="mm-a" data-club'+(extra||'')+'>'+t+'</button>';
 if(u==='login')return '<button type="button" class="mm-a" data-login'+(extra||'')+'>'+t+'</button>';
 return '<a class="mm-a" href="'+esc(u)+'"'+(extra||'')+'>'+t+'</a>'}
function cta(a,cls){var t=esc(a[0]),u=a[1];
 if(u==='club')return '<button type="button" class="'+cls+'" data-club>'+t+'</button>';
 return '<a class="'+cls+'" href="'+esc(u)+'">'+t+'</a>'}

/* ---- computador: pestañas y paneles ---- */
var nav=document.querySelector('.nav'),ul=nav&&nav.querySelector('ul');
if(nav&&ul){
 ul.className='mm-tabs';ul.setAttribute('role','list');
 ul.innerHTML=MENU.map(function(m){return '<li><button type="button" class="mm-tab" aria-expanded="false" aria-controls="mm-'+m.id+'" data-mm="'+m.id+'">'+esc(m.t)+'</button></li>'}).join('');
 var wrap=document.createElement('div');wrap.className='mm';wrap.hidden=true;
 wrap.innerHTML=MENU.map(function(m){return '<div class="mm-panel" id="mm-'+m.id+'" role="region" aria-label="'+esc(m.t)+'" hidden><div class="mm-in"><div class="mm-cols" style="--n:'+m.cols.length+'">'+
  m.cols.map(function(c){return '<div class="mm-col"><p class="mm-h">'+esc(c.h)+'</p><ul>'+c.l.map(function(x){return '<li>'+item(x)+'</li>'}).join('')+'</ul></div>'}).join('')+
  '</div><aside class="mm-card"><p class="mm-k">'+esc(m.card.k)+'</p><p class="mm-t">'+esc(m.card.t)+'</p>'+cta(m.card.a,'btn btn-lime mm-cta')+'</aside></div></div>'}).join('');
 nav.appendChild(wrap);
 var tabs=[].slice.call(ul.querySelectorAll('.mm-tab')),open=null,tOpen=0,tClose=0,fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
 function show(id,focus){clearTimeout(tClose);var was=open;open=id;
  tabs.forEach(function(b){b.setAttribute('aria-expanded',b.dataset.mm===id)});
  [].forEach.call(wrap.children,function(p){p.hidden=p.id!=='mm-'+id});
  if(!was){wrap.hidden=false;wrap.classList.remove('in');void wrap.offsetWidth;wrap.classList.add('in')}
  nav.classList.add('mm-on');
  if(focus){var f=document.querySelector('#mm-'+id+' .mm-a');if(f)f.focus()}}
 function hide(back){clearTimeout(tOpen);if(!open)return;var id=open;open=null;wrap.hidden=true;wrap.classList.remove('in');nav.classList.remove('mm-on');
  tabs.forEach(function(b){b.setAttribute('aria-expanded','false')});if(back){var b=ul.querySelector('[data-mm="'+id+'"]');if(b)b.focus()}}
 tabs.forEach(function(b){
  b.addEventListener('click',function(){open===b.dataset.mm?hide():show(b.dataset.mm)});
  b.addEventListener('keydown',function(e){if(e.key==='ArrowDown'){e.preventDefault();show(b.dataset.mm,true)}});
  if(fine){b.addEventListener('pointerenter',function(){clearTimeout(tOpen);clearTimeout(tClose);tOpen=setTimeout(function(){show(b.dataset.mm)},open?0:90)});
   b.addEventListener('pointerleave',function(){clearTimeout(tOpen)})}});
 if(fine){[ul,wrap].forEach(function(el){el.addEventListener('pointerleave',function(){clearTimeout(tClose);tClose=setTimeout(function(){hide()},180)});el.addEventListener('pointerenter',function(){clearTimeout(tClose)})})}
 wrap.addEventListener('click',function(e){if(e.target.closest('a,button'))hide()});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&open)hide(true)});
 document.addEventListener('pointerdown',function(e){if(open&&!e.target.closest('.nav'))hide()});
 nav.addEventListener('focusout',function(e){if(open&&!nav.contains(e.relatedTarget))hide()});
 addEventListener('scroll',function(){if(open&&!fine)hide()},{passive:true});
 /* marca la pestaña de la sección donde estás */
 var p=location.pathname,cur={'/gestionar/':'gestionar','/antes-de-volar/':'gestionar','/experiencia/':'experiencia','/destinos/':'destinos','/carnaval/':'reservar','/grupos-y-carga/':'reservar','/pase-de-temporada/':'reservar','/empresas/':'reservar','/bee-club/':'club','/ayuda/':'ayuda','/terminos/':'ayuda','/privacidad/':'ayuda','/reembolsos/':'ayuda','/cookies/':'ayuda'}[p];
 if(cur){var cb=ul.querySelector('[data-mm="'+cur+'"]');if(cb)cb.classList.add('cur')}
}

/* ---- celular: acordeón dentro del menú lateral ---- */
var mul=document.querySelector('.mnav-in ul');
if(mul){mul.className='mm-acc';
 mul.innerHTML=MENU.map(function(m){return '<li><details><summary>'+esc(m.t)+'</summary><div class="mm-acc-in">'+m.cols.map(function(c){return '<p class="mm-h">'+esc(c.h)+'</p><ul>'+c.l.map(function(x){return '<li>'+item(x)+'</li>'}).join('')+'</ul>'}).join('')+'</div></details></li>'}).join('');
 [].forEach.call(mul.querySelectorAll('details'),function(d){d.addEventListener('toggle',function(){if(d.open)[].forEach.call(mul.querySelectorAll('details'),function(o){if(o!==d)o.open=false})})});
 mul.addEventListener('click',function(e){var a=e.target.closest('a.mm-a,button[data-club]');if(!a)return;var mn=document.getElementById('mnav'),mb=document.getElementById('menuBtn');if(mn){mn.hidden=true;if(mb)mb.setAttribute('aria-expanded','false')}});
}

/* ---- pie de página con la misma estructura ---- */
var ft=document.querySelector('footer.ft .ft-top');
if(ft){[].forEach.call(ft.querySelectorAll('.ft-col'),function(c){c.remove()});ft.classList.add('ft-gen');
 var cols=MENU.map(function(m){var links=[];m.cols.forEach(function(c){c.l.forEach(function(x){if(links.length<6&&!x[2]&&x[1]!=='club'&&x[1]!=='login'&&!links.some(function(y){return y[1]===x[1]}))links.push(x)})});
  return '<nav class="ft-col" aria-label="'+esc(m.t)+'"><h3>'+esc(m.t)+'</h3><ul>'+links.map(function(x){return '<li><a href="'+esc(x[1])+'">'+esc(x[0])+'</a></li>'}).join('')+'</ul></nav>'}).join('');
 ft.insertAdjacentHTML('beforeend',cols);
}
})();
