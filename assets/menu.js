/* Menú principal de Beemo Air: seis pestañas con paneles desplegables (computador), acordeón (celular) y pie de página.
   Se carga antes de site.js para que los botones del club, de inicio de sesión y de "Mi reserva" queden conectados. */
(function(){
"use strict";
var S='soon';
var MENU=[
 {id:'reservar',t:'Reservar',cols:[
  {h:'Reservar vuelos',l:[['Buscar vuelos','/#reservar'],['Horarios de vuelos','/destinos/#horarios'],['Ofertas por temporada','/#ofertas'],['Buscador de las mejores tarifas',S],['Pase de temporada','/pase-de-temporada/'],['Carnaval de Barranquilla','/carnaval/']]},
  {h:'Grupos y empresas',l:[['Grupos, chárter y carga','/grupos-y-carga/'],['Beemo VIP: jet privado','/vip/'],['Calcula tu carga','/grupos-y-carga/#carga'],['Empresas y anunciantes','/empresas/']]},
  {h:'Tarifas y asientos',l:[['Qué incluye cada tarifa','/experiencia/#tarifas'],['Elige tu asiento','/experiencia/#asiento'],['La app de Beemo Air','/#app'],['Más sobre reservas en línea',S]]},
  {h:'Planifica tu viaje',l:[['Reserva un hotel',S],['Visitas y actividades',S],['Paquetes con estadía en el Eje Cafetero',S]]},
  {h:'Servicios de viaje',l:[['Servicios de bienvenida',S],['Traslados al aeropuerto',S],['Alquiler de carro',S],['Aerolíneas aliadas',S]]}],
  card:{k:'Directo a casa',t:'Miami–Armenia directo · 3 h 35 min',a:['Buscar vuelos','/#reservar']}},
 {id:'gestionar',t:'Gestionar',cols:[
  {h:'Tu reserva',l:[['Mi reserva y check-in','#mi-reserva'],['Bienvenida a casa: sigue el vuelo','/bienvenida/'],['Cambios y cancelaciones','/gestionar/#cambios'],['Agregar equipaje','/gestionar/#equipaje'],['Mejora tu cabina',S],['Transporte privado en Miami','/vip/#paquete'],['Reserva un viaje accesible',S]]},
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

/* ---- computador: pestañas con un panel flotante que se ancla bajo la pestaña y cambia de tamaño al pasar de una a otra ---- */
function links(c){var on=c.l.filter(function(x){return !x[2]}),soon=c.l.filter(function(x){return x[2]});
 return '<ul class="mm-list'+(on.length>5?' two':'')+'">'+on.map(function(x){return '<li>'+item(x)+'</li>'}).join('')+'</ul>'+
  (soon.length?'<div class="mm-later"><p class="mm-later-h">Próximamente</p><ul>'+soon.map(function(x){return '<li><a class="mm-chip" href="'+esc(x[1])+'">'+esc(x[0])+'</a></li>'}).join('')+'</ul></div>':'')}
var nav=document.querySelector('.nav'),ul=nav&&nav.querySelector('ul');
if(nav&&ul){
 var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
 ul.className='mm-tabs';ul.setAttribute('role','list');
 ul.innerHTML='<span class="mm-hl" aria-hidden="true"></span>'+MENU.map(function(m){return '<li><button type="button" class="mm-tab" aria-expanded="false" aria-controls="mm-box" data-mm="'+m.id+'">'+esc(m.t)+'</button></li>'}).join('');
 var wrap=document.createElement('div');wrap.className='mm';wrap.hidden=true;
 wrap.innerHTML='<span class="mm-caret" aria-hidden="true"></span><div class="mm-box" id="mm-box" role="region"><div class="mm-stage">'+MENU.map(function(m,mi){
  return '<section class="mm-view" data-view="'+m.id+'" aria-label="'+esc(m.t)+'" hidden><div class="mm-rail" role="tablist" aria-orientation="vertical">'+
   m.cols.map(function(c,ci){var n=c.l.filter(function(x){return !x[2]}).length;return '<button type="button" role="tab" class="mm-cat" id="mmc-'+mi+'-'+ci+'" aria-controls="mmp-'+mi+'-'+ci+'" aria-selected="'+(ci===0)+'" tabindex="'+(ci===0?0:-1)+'" data-ci="'+ci+'"><span>'+esc(c.h)+'</span><em>'+n+'</em></button>'}).join('')+
   '</div><div class="mm-pane">'+m.cols.map(function(c,ci){return '<div class="mm-links" role="tabpanel" id="mmp-'+mi+'-'+ci+'" aria-labelledby="mmc-'+mi+'-'+ci+'"'+(ci?' hidden':'')+'><p class="mm-h">'+esc(c.h)+'</p>'+links(c)+'</div>'}).join('')+
   '</div><aside class="mm-card"><p class="mm-k">'+esc(m.card.k)+'</p><p class="mm-t">'+esc(m.card.t)+'</p>'+cta(m.card.a,'btn btn-lime mm-cta')+'</aside></section>'}).join('')+'</div></div>';
 nav.appendChild(wrap);
 var box=wrap.querySelector('.mm-box'),stage=wrap.querySelector('.mm-stage'),caret=wrap.querySelector('.mm-caret'),hl=ul.querySelector('.mm-hl');
 var tabs=[].slice.call(ul.querySelectorAll('.mm-tab')),ids=tabs.map(function(b){return b.dataset.mm}),open=null,tOpen=0,tClose=0,tCat=0;
 function view(id){return stage.querySelector('[data-view="'+id+'"]')}
 function place(id,animate){var b=ul.querySelector('[data-mm="'+id+'"]'),v=view(id),nr=nav.getBoundingClientRect(),br=b.getBoundingClientRect();
  var W=Math.min(v.offsetWidth||900,innerWidth-32),x=br.left+br.width/2-W/2;x=Math.max(16,Math.min(x,innerWidth-W-16));
  box.style.width=W+'px';box.style.height=v.offsetHeight+'px';box.style.transform='translateX('+(x-nr.left)+'px)';
  caret.style.transform='translateX('+(br.left+br.width/2-nr.left-7)+'px) rotate(45deg)';
  wrap.classList.toggle('still',!animate)}
 function pill(b){if(!b){hl.style.opacity=0;return}var ur=ul.getBoundingClientRect(),r=b.getBoundingClientRect();hl.style.opacity=1;hl.style.width=r.width+'px';hl.style.transform='translateX('+(r.left-ur.left)+'px)'}
 function show(id,focus){clearTimeout(tClose);var was=open;if(was===id){if(focus)focusIn(id);return}open=id;
  tabs.forEach(function(b){b.setAttribute('aria-expanded',b.dataset.mm===id)});
  var nv=view(id),ov=was&&view(was),dir=was?(ids.indexOf(id)>ids.indexOf(was)?1:-1):0;
  [].forEach.call(stage.children,function(v){if(v!==nv&&v!==ov){v.hidden=true;v.className='mm-view'}});
  nv.hidden=false;
  if(!was){wrap.hidden=false;nav.classList.add('mm-on');place(id,false);wrap.classList.remove('in');void wrap.offsetWidth;wrap.classList.add('in');nv.className='mm-view'}
  else{place(id,true);if(reduce){ov.hidden=true;ov.className='mm-view';nv.className='mm-view'}else{
   ov.className='mm-view out '+(dir>0?'to-l':'to-r');nv.className='mm-view from-'+(dir>0?'r':'l');void nv.offsetWidth;nv.className='mm-view';
   setTimeout(function(){if(open!==was){ov.hidden=true;ov.className='mm-view'}},220)}}
  pill(ul.querySelector('[data-mm="'+id+'"]'));if(focus)focusIn(id)}
 function focusIn(id){var c=view(id).querySelector('.mm-cat[aria-selected="true"]');if(c)c.focus()}
 function hide(back){clearTimeout(tOpen);if(!open)return;var id=open;open=null;wrap.classList.remove('in');wrap.hidden=true;nav.classList.remove('mm-on');
  [].forEach.call(stage.children,function(v){v.hidden=true;v.className='mm-view'});
  tabs.forEach(function(b){b.setAttribute('aria-expanded','false')});pill(ul.querySelector('.mm-tab.cur'));if(back){var b=ul.querySelector('[data-mm="'+id+'"]');if(b)b.focus()}}
 function cat(btn,focus){var v=btn.closest('.mm-view'),cs=[].slice.call(v.querySelectorAll('.mm-cat'));if(btn.getAttribute('aria-selected')==='true'){if(focus)btn.focus();return}
  cs.forEach(function(c){var s=c===btn;c.setAttribute('aria-selected',s);c.tabIndex=s?0:-1;var p=document.getElementById(c.getAttribute('aria-controls'));p.hidden=!s;if(s&&!reduce){p.classList.remove('in');void p.offsetWidth;p.classList.add('in')}});
  if(focus)btn.focus();if(open)place(open,true)}
 tabs.forEach(function(b){
  b.addEventListener('click',function(){open===b.dataset.mm?hide():show(b.dataset.mm)});
  b.addEventListener('keydown',function(e){if(e.key==='ArrowDown'||(e.key==='Enter'&&open===b.dataset.mm)){e.preventDefault();show(b.dataset.mm,true)}});
  if(fine){b.addEventListener('pointerenter',function(){clearTimeout(tOpen);clearTimeout(tClose);if(!open)pill(b);tOpen=setTimeout(function(){show(b.dataset.mm)},open?40:110)});
   b.addEventListener('pointerleave',function(){clearTimeout(tOpen);if(!open)pill(ul.querySelector('.mm-tab.cur'))})}});
 [].forEach.call(stage.querySelectorAll('.mm-cat'),function(c){
  c.addEventListener('click',function(){cat(c)});
  if(fine){c.addEventListener('pointerenter',function(){clearTimeout(tCat);tCat=setTimeout(function(){cat(c)},70)});c.addEventListener('pointerleave',function(){clearTimeout(tCat)})}
  c.addEventListener('keydown',function(e){var cs=[].slice.call(c.parentNode.children),i=cs.indexOf(c),n=null;
   if(e.key==='ArrowDown')n=cs[(i+1)%cs.length];else if(e.key==='ArrowUp')n=cs[(i-1+cs.length)%cs.length];else if(e.key==='Home')n=cs[0];else if(e.key==='End')n=cs[cs.length-1];
   else if(e.key==='ArrowRight'){e.preventDefault();var f=document.getElementById(c.getAttribute('aria-controls')).querySelector('a,button');if(f)f.focus();return}
   if(n){e.preventDefault();cat(n,true)}})});
 if(fine){[ul,box].forEach(function(el){el.addEventListener('pointerleave',function(){clearTimeout(tClose);tClose=setTimeout(function(){hide()},200)});el.addEventListener('pointerenter',function(){clearTimeout(tClose)})})}
 box.addEventListener('click',function(e){if(e.target.closest('a,button:not(.mm-cat)'))hide()});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&open)hide(true)});
 document.addEventListener('pointerdown',function(e){if(open&&!e.target.closest('.nav'))hide()});
 nav.addEventListener('focusout',function(e){if(open&&e.relatedTarget&&!nav.contains(e.relatedTarget))hide()});
 addEventListener('resize',function(){if(open)place(open,false);pill(open?ul.querySelector('[data-mm="'+open+'"]'):ul.querySelector('.mm-tab.cur'))});
 var p=location.pathname,cur={'/gestionar/':'gestionar','/antes-de-volar/':'gestionar','/experiencia/':'experiencia','/destinos/':'destinos','/carnaval/':'reservar','/grupos-y-carga/':'reservar','/pase-de-temporada/':'reservar','/empresas/':'reservar','/bee-club/':'club','/ayuda/':'ayuda','/terminos/':'ayuda','/privacidad/':'ayuda','/reembolsos/':'ayuda','/cookies/':'ayuda'}[p];
 if(cur){var cb=ul.querySelector('[data-mm="'+cur+'"]');if(cb){cb.classList.add('cur');requestAnimationFrame(function(){ul.classList.add('still');pill(cb);requestAnimationFrame(function(){ul.classList.remove('still')})})}}
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(!open){ul.classList.add('still');pill(ul.querySelector('.mm-tab.cur'));requestAnimationFrame(function(){ul.classList.remove('still')})}});
}

/* ---- celular: acordeón dentro del menú lateral ---- */
var mul=document.querySelector('.mnav-in ul');
if(mul){mul.className='mm-acc';
 mul.innerHTML=MENU.map(function(m){return '<li><details><summary>'+esc(m.t)+'</summary><div class="mm-acc-in">'+m.cols.map(function(c){return '<p class="mm-h">'+esc(c.h)+'</p>'+links(c)}).join('')+'</div></details></li>'}).join('');
 [].forEach.call(mul.querySelectorAll('details'),function(d){d.addEventListener('toggle',function(){if(d.open)[].forEach.call(mul.querySelectorAll('details'),function(o){if(o!==d)o.open=false})})});
 mul.addEventListener('click',function(e){var a=e.target.closest('a.mm-a,a.mm-chip,button[data-club]');if(!a)return;var mn=document.getElementById('mnav'),mb=document.getElementById('menuBtn');if(mn){mn.hidden=true;if(mb)mb.setAttribute('aria-expanded','false')}});
}

/* ---- pie de página con la misma estructura ---- */
var ft=document.querySelector('footer.ft .ft-top');
if(ft){[].forEach.call(ft.querySelectorAll('.ft-col'),function(c){c.remove()});ft.classList.add('ft-gen');
 var cols=MENU.map(function(m){var links=[];m.cols.forEach(function(c){c.l.forEach(function(x){if(links.length<6&&!x[2]&&x[1]!=='club'&&x[1]!=='login'&&!links.some(function(y){return y[1]===x[1]}))links.push(x)})});
  return '<nav class="ft-col" aria-label="'+esc(m.t)+'"><h3>'+esc(m.t)+'</h3><ul>'+links.map(function(x){return '<li><a href="'+esc(x[1])+'">'+esc(x[0])+'</a></li>'}).join('')+'</ul></nav>'}).join('');
 ft.insertAdjacentHTML('beforeend',cols);
}
})();
