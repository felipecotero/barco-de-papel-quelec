import * as T from '../vendor/three.module.js';
import {arquitectura,plano,textura,suelo} from './arquitectura.js';
import {pliegues} from './pliegues.js';
import {cuerpos} from './cuerpos.js';
import {luz} from './luz.js';
import {flor} from './flor.js';
const {sin,PI,min,max}=Math,clamp=(n,a=0,b=1)=>max(a,min(n,b)),suave=n=>clamp(n)**2*(3-2*clamp(n)),mix=(a,b,t)=>a+(b-a)*t;
const V=(...p)=>new T.Vector3(...p),dist=i=>i===12?154:i*12;
const forma={barco:pliegues,grulla:pliegues,nave:cuerpos,cama:cuerpos,semilla:luz,colas:luz};
const angulo={barco:[.25,-.35],grulla:[.39,-.83],cama:[.31,-.6],nave:[.15,.42],colas:[.09,-.1],semilla:[.06,-.3]};
const tono=[0xf6e9cf,0xffc375];
function etiqueta(o,sign){
 const map=textura(768,112,(ctx,w,h)=>{
  ctx.fillStyle='#0b1020';ctx.fillRect(0,0,w,h);
  ctx.fillStyle=sign>0?'#ffc375':'#f6e9cf';
  ctx.font='bold 38px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  const str=(o.movie?'▶  ':'')+o.etapa.toUpperCase()+'   /   '+o.fecha.replace(' 2026','').toUpperCase();
  ctx.fillText(str,w/2,h/2,w-48)
 });
 return new T.MeshBasicMaterial({map})
}
function hacerPanel(parent,o,lado){
 const panel=new T.Group(),s=lado?1:-1;
 parent.add(panel);
 const marco=new T.MeshBasicMaterial({color:tono[lado]}),fondo=new T.MeshBasicMaterial({color:0x0b1020,side:T.DoubleSide});
 plano(panel,1.008,.871,marco,0,0,-.013);
 plano(panel,1,.863,fondo,0,0,-.006);
 plano(panel,1,.146,etiqueta(o,s),0,-.35,.002);
 const media=new T.MeshBasicMaterial({color:0x2b3748});
 const foto=plano(panel,.98,.69,media,0,.073,.003);
 let activa=false;
 function cargar(){
  if(activa)return;activa=true;
  const img=new Image();img.decoding='async';
  img.onload=()=>{
   if(!activa)return;
   const map=textura(768,540,(ctx,w,h)=>{
    ctx.fillStyle='#020c1b';ctx.fillRect(0,0,w,h);
    let m=min(w/img.width,h/img.height);
    ctx.drawImage(img,(w-img.width*m)/2,(h-img.height*m)/2,img.width*m,img.height*m);
    if(o.movie){
     ctx.beginPath();ctx.arc(w/2,h/2,52,0,2*PI);ctx.fillStyle='#031321ae';ctx.fill();
     ctx.lineWidth=3;ctx.strokeStyle='#ffe4ac';ctx.stroke();
     ctx.beginPath();ctx.moveTo(w/2-12,h/2-20);ctx.lineTo(w/2+20,h/2);ctx.lineTo(w/2-12,h/2+20);ctx.fillStyle='#fff5ce';ctx.fill()
    }
   });
   media.map=map;media.color.set(0xffffff);media.needsUpdate=true
  };
  img.onerror=()=>{if(!img.src.includes('/t-'))img.src='del-taller-a-la-plaza/media/t-'+o.k+'.webp'};
  img.src='del-taller-a-la-plaza/media/'+o.k+'.webp'
 }
 function reposo(){if(!activa)return;activa=false;media.map?.dispose();media.map=null;media.needsUpdate=true}
 function colocar(layout){
  const {ancho,alto,movil}=layout;
  const w=movil?min(ancho*.838,2.58):min(2.9,ancho*.47);
  const x=movil?min(ancho*.48,1.52):min(3.65,ancho*.616);
  panel.scale.setScalar(w);panel.position.set(s*x,movil?-.16*alto:.115*alto,0);
  panel.rotation.y=-s*(movil?.13:.43)
 }
 return {panel,colocar,cargar,reposo,foto}
}
function maqueta(id){
 let obj=forma[id](T,id);const caja=new T.Box3().setFromObject(obj,true),dim=caja.getSize(V());
 const pivot=new T.Group();pivot.add(obj);obj.position.sub(caja.getCenter(V()));
 const medidas={dim,obj,pivot};
 return medidas
}
export function formato(w,h){
 const a=w/h,movil=a<.88,alto=movil?max(4.92,1.95/a):max(3.28,4.1/a);
 return {alto,ancho:alto*a,movil,fov:2*Math.atan(alto/6)*180/PI}
}
export function crear(canvas,ruta,actual,reducir,fallar){
 const gl=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
 gl.outputColorSpace=T.SRGBColorSpace;gl.setClearColor(0x071737);
 const mundo=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.06,180),niebla=new T.FogExp2(0x071935,.046);
 mundo.fog=niebla;
 const {tunel,plaza,vuelo,jardines,luz:halo}=arquitectura(mundo);
 const luzGeneral=new T.HemisphereLight(0xfff7ec,0x91c3ef,1.4);mundo.add(luzGeneral);
 function foco(x,y,z,c,f){const l=new T.DirectionalLight(c,f);l.position.set(x,y,z);mundo.add(l)}
 foco(4,6,4,0xffe4bf,1.7);foco(-5,2,-3,0xbbdaff,1.9);foco(1,-2,3,0xffca81,.4);
 const cache=new Map(),salas=[],ray=new T.Raycaster();
 for(let i=0;i<12;i++){
  const r=ruta[i],sala=new T.Group();tunel.add(sala);sala.position.z=-dist(i)-6;
  let paneles=r.pair.map((o,l)=>hacerPanel(sala,o,l));
  const reflejo=halo(sala,0,suelo+.52,-.54,4.8,1.1,0xf3b875,.34);
  const luces=halo(sala,0,-.2,-.8,6,5,0xbdcdf6,.38);
  salas.push({sala,paneles,id:r.id,luces,reflejo})
 }
 let inicio=performance.now(),pos=dist(actual),objetivo=actual,tramo=null,az=0,rot=0,diseno,prev=-100,ultimo=-100,raf=0,perdido=false,brota=null;
 let planta=null,crecimiento=0;
 function llegada(){
  if(planta)return;
  planta=flor(T,'#ff7790');planta.position.set(0,suelo+.065,0);planta.scale.setScalar(1.32);plaza.add(planta);
  planta.userData.actualizar(.18)
 }
 function ajustar(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  diseno=formato(w,h);cam.aspect=w/h;cam.fov=diseno.fov;cam.updateProjectionMatrix();
  gl.setPixelRatio(min(devicePixelRatio||1,1.8,Math.sqrt(2350000/(w*h))));gl.setSize(w,h,false);
  for(let {paneles} of salas)paneles.forEach(p=>p.colocar(diseno));
 }
 function modelos(i){
  if(!cache.has(i))cache.set(i,maqueta(salas[i].id));return cache.get(i)
 }
 function avanzar(ms){
  let rapidez=0,lado=1;
  if(tramo&&reducir.matches){tramo=null;pos=dist(objetivo)}
  if(tramo){
   const t=clamp((ms-tramo.ms)/tramo.dur);
   lado=Math.sign(tramo.b-tramo.a)||1;
   rapidez=4*t*(1-t)*suave(Math.abs(tramo.b-tramo.a)/6);
   pos=mix(tramo.a,tramo.b,suave(t));
   if(t>=1){tramo=null;pos=dist(objetivo)}
  }
  const quiet=reducir.matches,t=quiet?0:(ms-inicio)*.001;
  const u=suave((pos-133)/21);
  rot=quiet?az:mix(rot,az,1-Math.exp(-min(100,ms-ultimo)/93));
  const movil=diseno.movil;
  // Se sobrevuela el valle. Al sembrar, la cámara se eleva para incluir los barrios.
  crecimiento=brota==null?(tramo?.salida||0)*suave((pos-146)/8):quiet?1:clamp((ms-brota)/5300);
  const germina=crecimiento;
  const abrir=suave((germina-.25)/.75), cruzar=rapidez*(1-u);
  const cima=sin(PI*u),eje=sin(pos*.27);
  cam.position.set(.32*eje*cruzar,.44*cruzar+u*1.06+8.7*cima+4.74*abrir,-pos+4*abrir);
  cam.rotation.order='YXZ';cam.rotation.y=-rot;
  cam.rotation.x=mix(movil?-.093:-.047,movil?-.30:-.25,u)-.107*cruzar-.312*cima-.035*abrir;
  cam.rotation.z=.018*cruzar*eje;
  cam.far=180;
  niebla.density=mix(.049,.009,u);
  niebla.color.setRGB(.002+.1*u,.009+.042*u,.032+.065*u);
  plaza.visible=pos>=138;tunel.visible=pos<153;
  vuelo(cam,pos,rapidez,lado,canvas.clientWidth,canvas.clientHeight);
  if(plaza.visible){
   llegada();
   planta.userData.actualizar(mix(.18,1,suave(germina*1.52)));
   jardines(suave((germina-.13)/.87))
  }
  for(let i=0;i<salas.length;i++){
   const {paneles,sala,id,luces,reflejo}=salas[i],d=pos-dist(i);
   sala.visible=d<6&&d> -12;
   if(!sala.visible){
    // Mantén listas las fotos de ambas paradas contiguas para conexiones móviles.
    if(Math.abs(d)<=12)paneles.forEach(p=>p.cargar());
    else if(Math.abs(d)>24)paneles.forEach(p=>p.reposo());
    continue
   }
   paneles.forEach(p=>p.cargar());
   // El siguiente objeto emerge desde el punto de fuga. La lectura se despeja al parar.
   const aparece=suave((d+12)/9);
   sala.scale.setScalar(.001+.999*aparece);
   luces.material.opacity=.38*aparece;reflejo.material.opacity=.34*aparece;
   const {obj,pivot,dim}=modelos(i);
   if(!pivot.parent)sala.add(pivot);
   pivot.visible=d<5.6;
   if(!pivot.visible)continue;
   const [a,b]=angulo[id],sube=suave((d-.15)/4.56);
   const altura=movil?diseno.alto*.265:.114*diseno.alto;
   const ancho=movil?min(3,diseno.ancho*1.26):min(3.42,diseno.ancho*.635);
   const escalaObj=min(ancho/dim.x,(movil?diseno.alto*.395:2.39)/dim.y,ancho/dim.z);
   let entrada=quiet?1:suave((ms-inicio-80)/1250);
   let armar=quiet?1:suave((d+9)/9)*entrada;
   if(i%2)armar=.48+.52*armar;
   obj.userData.actualizar(armar);
   pivot.position.set(0,altura+.044*sin(t*1.4+i)+sube*3.15,0);
   luces.position.y=altura+sube*3;
   pivot.scale.setScalar(escalaObj*(1-.68*sube)*(.74+.26*armar));
   pivot.rotation.set(a,b+.13*sin(t*.59+i)+sube*.7+(1-armar)*.55+(i%2?.2:0),.023*sin(t*1.1),'YXZ')
  }
  gl.render(mundo,cam);ultimo=ms
 }
 function tick(ms){
  raf=0;if(perdido||document.hidden)return;
  const accion=tramo||Math.abs(rot-az)>.001||ms-inicio<1700||(brota!=null&&ms-brota<5550);
  if(ms-prev>=(accion?0:reducir.matches?250:40)){avanzar(ms);prev=ms}
  raf=requestAnimationFrame(tick)
 }
 function despertar(){if(!raf&&!perdido&&!document.hidden)raf=requestAnimationFrame(tick)}
 const observer=new ResizeObserver(ajustar);observer.observe(canvas);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();perdido=true;cancelAnimationFrame(raf);observer.disconnect();fallar()});
 document.addEventListener('visibilitychange',despertar);
 ajustar();avanzar(inicio);despertar();
 return {
  ir(i){
   const yaAbierta=crecimiento;objetivo=i;az=0;rot%=2*PI;if(rot>PI)rot-=2*PI;if(rot< -PI)rot+=2*PI;brota=null;
   const b=dist(i);
   if(reducir.matches){tramo=null;pos=b;rot=0}
   else tramo={a:pos,b,salida:yaAbierta,ms:performance.now(),dur:i===12||pos>133?3550:min(3200,1190+Math.abs(pos-b)*39)};
   despertar()
  },
  centrar(){rot%=PI*2;if(rot>PI)rot-=2*PI;if(rot< -PI)rot+=2*PI;az=0;despertar()},
  mirar(d){az=objetivo===12?az+d:clamp(az+d,-1.29,1.29);despertar()},
  flor(){
   if(objetivo!==12)return;
   brota=tramo?tramo.ms+tramo.dur:performance.now();despertar()
  },
  tocar(x,y){
   if(tramo)return null;
   const r=canvas.getBoundingClientRect();
   ray.setFromCamera(new T.Vector2((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),cam);
   if(objetivo===12)return null;
   const sala=salas[objetivo];
   for(let k=0;k<2;k++)if(ray.intersectObject(sala.paneles[k].panel,true).length)return k;
   const obj=cache.get(objetivo)?.pivot;
   if(obj&&ray.intersectObject(obj,true).length)return 2;
   return null
  }
 }
}
