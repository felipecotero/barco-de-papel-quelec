'use strict';
(()=>{
const ruta=[{"id":"barco","title":"El barco de papel","pair":[{"etapa":"Cuaderno","titulo":"En la mano de la Abuela","frase":"En la obra, el barquito pasa de la Abuela al esquinero, la lámpara, el perchero y Quelec. En el dibujo ya creció.","k":"barco0","fecha":"26 sep 2026","credito":"Boceto de Andrés Lobo-Guerrero · Cuaderno de utilería","movie":false},{"etapa":"Taller","titulo":"La medida del brazo","frase":"Para seguir con cinta gris una sola línea del dibujo, hay que meter medio cuerpo en el barco.","k":"v2","fecha":"13 nov 2026","credito":"Video · Registro de producción de Quelec","movie":true}]},{"id":"barco","title":"El barco de papel","pair":[{"k":"v5","etapa":"Video","titulo":"La bandera abre paso","frase":"La flotilla rodea el barco grande. La bandera roja permite seguir el casco entre los intérpretes.","fecha":"2 dic 2026","credito":"Registro de producción · Quelec","movie":true},{"etapa":"Ensayo en la plaza","titulo":"Debajo del casco","frase":"En el papel había dos siluetas al lado del barco. Cuenta ahora cuántos pares de piernas lo llevan sobre la arena.","k":"321","fecha":"6 dic 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false}]},{"id":"grulla","title":"La grulla","pair":[{"etapa":"Cuaderno","titulo":"Un secreto entre las alas","frase":"En la obra, el Hermano le entrega al Viajero una semilla envuelta en un gran pájaro de origami.","k":"grulla0","fecha":"26 sep 2026","credito":"Boceto de Andrés Lobo-Guerrero · Cuaderno de utilería","movie":false},{"etapa":"Taller","titulo":"Un doblez a cuatro manos","frase":"Ella abre los dedos para sostener la lámina en la mesa. Él junta los bordes. El pliegue queda entre los dos.","k":"40","fecha":"21 nov 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false}]},{"id":"grulla","title":"La grulla","pair":[{"etapa":"Prueba en el taller","titulo":"En una sola mano","frase":"Hace un momento había cuatro manos ocupadas en un doblez. Ahora, al final de un brazo, cabe el pájaro entero.","k":"45","fecha":"21 nov 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false},{"k":"v52","etapa":"Video","titulo":"La grulla entre los intérpretes","frase":"La figura de papel entra a la altura de las manos, entre los músicos y el grupo.","fecha":"2 dic 2026","credito":"Registro de producción · Quelec","movie":true}]},{"id":"nave","title":"La nave","pair":[{"etapa":"Cuaderno","titulo":"Los pies del dibujo","frase":"Debajo de las ventanillas asoman cuatro pares de piernas. Una de las personas ya tiene el talón en el aire.","k":"nave0","fecha":"26 sep 2026","credito":"Boceto de Andrés Lobo-Guerrero · Cuaderno de utilería","movie":false},{"etapa":"Taller","titulo":"La nariz abierta","frase":"Dos personas sostienen la lámina que será la nariz de la nave. Entre punta y punta todavía se cuela el taller.","k":"303","fecha":"4 dic 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false}]},{"id":"nave","title":"La nave","pair":[{"etapa":"Taller","titulo":"Como los gajos de una fruta","frase":"Al día siguiente, las puntas se tocan. A la derecha, sobre la mesa, todavía está el dibujo de la nave.","k":"317","fecha":"5 dic 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false},{"etapa":"Ensayo en la plaza","titulo":"A un mismo paso","frase":"Sale la nariz y detrás van las ventanillas. Cada quien lleva una pieza. Por unos pasos, vemos una sola nave.","k":"v13","fecha":"6 dic 2026","credito":"Video · Registro de producción de Quelec","movie":true}]},{"id":"cama","title":"La cama de la Abuela","pair":[{"etapa":"Cuaderno","titulo":"Una cama debajo de otra","frase":"Junto a las ruedas se asoma una segunda cama, tan bajita que la almohada casi toca el piso.","k":"cama0","fecha":"26 sep 2026","credito":"Boceto de Andrés Lobo-Guerrero · Cuaderno de utilería","movie":false},{"etapa":"Ilustración","titulo":"Una conversación en el aire","frase":"La portada imagina a Quelec bajo la luna. En la obra, la Abuela sube con él y le cuenta dónde buscar la semilla.","k":"portada","fecha":"26 sep 2026","credito":"Portada del cuaderno de utilería de Quelec","movie":false}]},{"id":"cama","title":"La cama de la Abuela","pair":[{"k":"v21","etapa":"Video","titulo":"El paso junto a los pétalos","frase":"El equipo lleva la cama por la tarima superior junto a los pétalos de la flor central.","fecha":"9 dic 2026","credito":"Registro de producción · Quelec","movie":true},{"etapa":"Prueba de vuelo","titulo":"También vuelan las ruedas","frase":"Busca otra vez las ruedas. Entre ellas y el borde de la plaza cabe ahora un buen pedazo de cielo.","k":"424","fecha":"10 dic 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false}]},{"id":"colas","title":"Las colas de pavo","pair":[{"etapa":"Cuaderno","titulo":"Orquídeas de dos colores","frase":"Una flor lavanda y otra coral. Al pie de cada una, casi escondida entre los pétalos, hay una figura humana.","k":"colas","fecha":"26 sep 2026","credito":"Estudio textil · Cuaderno de utilería","movie":false},{"etapa":"Prueba en el patio","titulo":"El patio a través de la tela","frase":"En el patio, alguien abre los brazos. Entre las manchas de la orquídea se ven las copas de los árboles.","k":"401","fecha":"8 dic 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false}]},{"id":"colas","title":"Las colas de pavo","pair":[{"etapa":"Prueba de movimiento","titulo":"Un instante después","frase":"Mira primero los pies y después el borde de la tela. Cuando los pies terminan el giro, la tela sigue bailando.","k":"v19","fecha":"8 dic 2026","credito":"Video · Registro de producción de Quelec","movie":true},{"etapa":"Ensayo en la plaza","titulo":"Una flor entre cuatro","frase":"Las cuatro telas bajan casi hasta el suelo. Al abrirse juntas, por un instante parece que de la pasarela brotara una sola flor.","k":"v22","fecha":"10 dic 2026","credito":"Video · Registro de producción de Quelec","movie":true}]},{"id":"semilla","title":"La semilla del futuro","pair":[{"etapa":"Cuaderno","titulo":"Una rendija de azul","frase":"Entre las vueltas de la cáscara, el dibujo deja unas aberturas. Por todas se ve el mismo azul.","k":"semilla0","fecha":"26 sep 2026","credito":"Boceto de Andrés Lobo-Guerrero · Cuaderno de utilería","movie":false},{"etapa":"Prueba de luz","titulo":"De muy cerca","frase":"La luz atraviesa la cubierta. Estamos tan cerca que podemos distinguir las fibras, pero ya no sabemos dónde termina la semilla.","k":"55","fecha":"27 nov 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false}]},{"id":"semilla","title":"La semilla del futuro","pair":[{"etapa":"Prueba de luz","titulo":"A unos pasos","frase":"Al tomar distancia aparece una forma de uchuva. El azul del dibujo se volvió ámbar y ahora brilla toda la piel.","k":"60","fecha":"27 nov 2026","credito":"Fotografía · Registro de producción de Quelec","movie":false},{"etapa":"Escena prevista","titulo":"El relevo","frase":"La correa deja la lamparita en la palma. En la obra, la luz acompaña a un niño del público que lleva la semilla hasta Quelec.","k":"274","fecha":"29 nov 2026","credito":"Fotografía de la lamparita · Registro de producción de Quelec","movie":false}]},{"id":"flor","title":"La Santa María","pair":[{"k":"308","etapa":"Fotografía","titulo":"Desde lo alto de la rampa","frase":"La cámara mira en sentido contrario. Unas franjas de luz cruzan el piso antes de llegar a la pasarela.","fecha":"5 dic 2026","credito":"Registro de producción · Quelec","movie":false},{"k":"p57","etapa":"Fotografía","titulo":"Retrato al pie del portal","frase":"El domingo 6 de diciembre, el elenco y el equipo se reúnen para las fotografías de grupo.","fecha":"6 dic 2026","credito":"Registro de producción · Quelec","movie":false}]}], $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0'),media='del-taller-a-la-plaza/media/';
const frases=[
 'De la libreta a la mesa de trabajo. Un pliegue ya mide cuatro metros.',
 'Los brazos suben a destiempo y la flotilla hace una ola.',
 'Entre dos alas de papel queda un lugar para la semilla.',
 'Cuatro manos armaron la grulla. Ahora basta una para hacerla volar.',
 'Las líneas del dibujo se convierten en cortes en una lámina.',
 'Cinco intérpretes acuerdan el paso y la nave se vuelve una sola.',
 'La Abuela y Quelec imaginan que la cama sale por la ventana.',
 'Primero rueda por la rampa. Después despega con ruedas y todo.',
 'Las manchas de la orquídea pasan del papel a la tela.',
 'El cuerpo se detiene. La tela sigue bailando.',
 'La luz azul del dibujo se vuelve ámbar entre las fibras.',
 'La semilla vuelve antes que el Hermano. La luz pasa de mano en mano.',
 'El túnel desemboca en la plaza. La semilla está en tus manos.'
];
const artistas=['Del dibujo al taller','Del taller al ensayo','El primer pliegue','En manos del elenco','Del plano al volumen','Las piezas se reúnen','El vuelo imaginado','La prueba de vuelo','La orquídea en tela','El ensayo en la plaza','La prueba de luz','El relevo','Bogotá · La plaza'];
const final=ruta.length-1,canvas=$('espacio'),reader=$('reader'),body=$('body'),reducir=matchMedia('(prefers-reduced-motion: reduce)');
let actual=clave(),mundo,plana=false,florece=false,gesto=null,ultimo=0;
function clave(){const k=Number(location.hash.slice(1));return Number.isInteger(k)&&k>=1&&k<=ruta.length?k-1:0}
function cambiar(i){
 if(i<0||i>final||actual===i)return;
 cerrar();actual=i;florece=false;history.replaceState(null,'','#'+(actual+1));
 mostrar();mundo?.ir(i);$('center').hidden=true
}
function adelante(){
 if(actual<final)cambiar(actual+1);
 else if(!florece){florece=true;mundo?.flor();mostrar()}
 else cambiar(0)
}
function atras(){cambiar(actual-1)}
function fallback(){
 if(plana)return;plana=true;canvas.hidden=true;$('simple').hidden=false;$('loading').hidden=true;$('center').hidden=true;mostrar()
}
function mostrar(){
 const {id,title,pair}=ruta[actual],fin=actual===final;
 $('phase').textContent=pad(actual+1)+'  /  '+artistas[actual];
 $('title').textContent=title;
 $('desc').textContent=florece?'La flor se abre y el Hermano regresa por el portal.':frases[actual];
 $('index').textContent=pad(actual+1);
 $('back').disabled=actual===0;
 $('look').textContent=fin?'Ver la plaza':'Explorar';
 $('next').innerHTML=fin?(florece?'Volver al inicio':'Florecer'):(actual===final-1?'Ir a la plaza':'Avanzar')+' <svg viewBox="0 0 24 24"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>';
 $('hint').textContent=plana?'Vista ilustrada · Toca un registro':fin?'Arrastra para mirar alrededor de la plaza':'Arrastra para mirar · Toca una imagen para abrirla';
 $('arrow').hidden=fin||plana;
 $('steps').style.setProperty('--avance',100*actual/final+'%');
 [...$('steps').children].forEach((n,i)=>{n.classList.toggle('passed',i<=actual);if(i===actual)n.setAttribute('aria-current','step');else n.removeAttribute('aria-current')});
 if(plana){
  $('simple').innerHTML=(window.innerWidth<=720?figura(): '')+mini(0)+(window.innerWidth>720?figura():'')+mini(1);
  enlazar($('simple'))
 }
 function figura(){return '<img alt="'+title+'" src="bitacora-media/'+(fin&&!florece?'semilla':id)+'.webp">'}
}
function mini(j){
 const o=ruta[actual].pair[j];
 return '<button data-abrir="'+j+'"><img src="'+media+o.k+'.webp" alt=""><span>'+(o.movie?'▶ ':'')+o.titulo+'</span></button>'
}
function enlazar(el){el.querySelectorAll('[data-abrir]').forEach(b=>b.onclick=()=>abrir(+b.dataset.abrir))}
function ventana(t,k,contenido){
 body.innerHTML='<div class="eyebrow">'+k+'</div><h2 id="heading">'+t+'</h2>'+contenido;
 if(!reader.open)reader.showModal();reader.scrollTop=0;$('close').focus({preventScroll:true});enlazar(body)
}
function cerrar(){if(reader.open)reader.close();body.replaceChildren()}
reader.addEventListener('close',()=>{if(!reader.open)body.replaceChildren()});
reader.onclick=e=>{if(e.target===reader)cerrar()};
function abrir(j){
 if(j===2)return detalles();
 const o=ruta[actual].pair[j];
 const imagen='<img class="big" alt="'+o.titulo+'" src="'+media+o.k+'.webp">';
 const v='<video class="big" controls playsinline muted autoplay poster="'+media+o.k+'.webp" src="'+media+o.k+'.mp4"></video>';
 ventana(o.titulo,o.etapa+' · '+o.fecha,(o.movie?v:imagen)+'<p>'+o.frase+'</p><small>'+o.credito+(o.movie?' · Sin sonido':'')+'</small><div class="buttons"><button id="otro">Ver '+(j?'antes':'después')+'</button><a class="action" href="del-taller-a-la-plaza/#toma/'+o.k+'">Abrir en el álbum ↗</a></div>');
 $('otro').onclick=()=>abrir(1-j)
}
function detalles(){
 const {title,id}=ruta[actual],fin=actual===final;
 ventana(title,artistas[actual],'<div class="pair">'+mini(0)+mini(1)+'</div><p>'+frases[actual]+'</p><div class="buttons"><a class="action" href="bitacora.html#objeto/'+id+'">Ficha del objeto ↗</a><a class="action" href="bitacora.html#sembrar/'+(fin?'semilla/7':id+'/2')+'">'+(fin?'La siembra':'Girar la maqueta')+' ↗</a><button id="seguir">Seguir aquí</button></div>');
 $('seguir').onclick=cerrar
}
function mapa(){
 ventana('El túnel de la evolución de la utilería','Quelec · Mapa del recorrido','<div id="grid">'+ruta.map(({id,title},i)=>i%2?'':'<button data-ir="'+i+'" '+(Math.floor(actual/2)===i/2?'aria-current="step"':'')+'><img src="bitacora-media/'+id+'.webp" alt=""><span>'+pad(i+1)+' · '+title+'</span></button>').join('')+'</div><div class="buttons"><a class="action" href="bitacora.html#sembrar">La siembra ↗</a><a class="action" href="del-taller-a-la-plaza/">Álbum ↗</a></div>');
 body.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>{cerrar();cambiar(+b.dataset.ir)})
}
function ayuda(){
 ventana('El túnel de la evolución de la utilería','Cómo recorrerlo','<p>Hay dos paradas por objeto. A la izquierda está el primer registro y a la derecha, lo que vino después. Toca cualquiera para verlo de cerca.</p><p>Arrastra hacia los lados para mirar. Desliza hacia arriba para avanzar o hacia abajo para volver. También puedes usar la rueda del ratón y las flechas ↑ y ↓.</p><p>Toca la pieza para ver su historia. Con el mapa puedes saltar a cualquier objeto o ir a la plaza.</p><small>Las maquetas y la plaza son interpretaciones del proceso. Los bocetos, las fotos y los videos pertenecen al archivo de Quelec.</small><div class="buttons"><a class="action" href="bitacora.html#creditos">Créditos ↗</a><button id="ok">Entendido</button></div>');$('ok').onclick=cerrar
}
ruta.forEach((r,i)=>{let b=document.createElement('button');b.title=pad(i+1)+' · '+r.title+' · '+artistas[i];b.setAttribute('aria-label',b.title);b.onclick=()=>cambiar(i);$('steps').append(b)});
$('back').onclick=atras;$('next').onclick=adelante;$('arrow').onclick=adelante;$('help').onclick=ayuda;$('map').onclick=mapa;$('look').onclick=detalles;$('close').onclick=cerrar;
function centrar(){mundo?.centrar();$('center').hidden=true;$('arrow').hidden=actual===final||plana}
$('center').onclick=centrar;
window.onhashchange=()=>cambiar(clave());
window.addEventListener('keydown',e=>{
 if(reader.open||e.metaKey||e.altKey||e.ctrlKey)return;
 if(e.key==='ArrowUp'||e.key==='PageDown')adelante();
 else if(e.key==='ArrowDown'||e.key==='PageUp')atras();
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){mundo?.mirar(e.key==='ArrowLeft'?-0.38:.38);$('center').hidden=plana;$('arrow').hidden=true}
 else if(e.key==='Home')cambiar(0);else if(e.key==='End')cambiar(final);
 else if(e.key==='Escape')centrar();else return;e.preventDefault()
});
canvas.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;gesto={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,dir:''};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
 if(gesto?.id!==e.pointerId)return;
 const dx=e.clientX-gesto.x,dy=e.clientY-gesto.y;
 if(!gesto.dir&&Math.hypot(dx,dy)>7)gesto.dir=Math.abs(dy)>Math.abs(dx)*1.25?'v':'h';
 if(gesto.dir==='h'){
  mundo?.mirar((gesto.last-e.clientX)/canvas.clientWidth*(actual===final?3.3:2.2));gesto.last=e.clientX;$('center').hidden=false;$('arrow').hidden=true
 }
};
canvas.onpointerup=e=>{
 if(gesto?.id!==e.pointerId)return;
 const g=gesto;gesto=null;
 if(g.dir==='v'){const dy=g.y-e.clientY;if(Math.abs(dy)>40)dy>0?adelante():atras()}
 else if(!g.dir){let hit=mundo?.tocar(e.clientX,e.clientY);if(hit!=null)abrir(hit);else if(!$('center').hidden)centrar();else if(actual<final&&e.clientY>innerHeight*.48)adelante();else if(actual===final&&!florece)adelante()}
};
canvas.onpointercancel=canvas.onlostpointercapture=()=>{gesto=null};
canvas.addEventListener('wheel',e=>{
 if(e.ctrlKey||reader.open)return;e.preventDefault();
 if(Math.abs(e.deltaY)<5||performance.now()-ultimo<780)return;ultimo=performance.now();
 if(e.deltaY>0&&actual<final)adelante();else if(e.deltaY<0)atras()
},{passive:false});
mostrar();
import('./espacio.js').then(({crear})=>{
 mundo=crear(canvas,ruta,actual,reducir,fallback);
 $('loading').hidden=true
}).catch(err=>{console.error(err);fallback()});
})();
