import {cerros} from './cerros.js';
import {nubes} from './nubes.js';
import {bogota} from './bogota.js';
import * as T from '../vendor/three.module.js';
const PI=Math.PI,tau=2*PI,{sin,cos}=Math;
export const fin=144, centro=-165, suelo=-2.6;
let seed=8505;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
export function textura(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;
 draw(el.getContext('2d'),w,h);
 const m=new T.CanvasTexture(el);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m
}
export function plano(parent,w,h,material,x,y,z,rx=0,ry=0){
 const obj=new T.Mesh(new T.PlaneGeometry(w,h),material);obj.position.set(x,y,z);obj.rotation.set(rx,ry,0);parent.add(obj);return obj
}
const basico=(color,opts)=>new T.MeshBasicMaterial({color,...opts});
function volumenes(parent){
 const buffers=new Map(),dummy=new T.Object3D();
 function caja(x,y,z,w,h,d,c,ang=0,rz=0){
  dummy.position.set(x,y,z);dummy.rotation.set(0,ang,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
  if(!buffers.has(c))buffers.set(c,[]);buffers.get(c).push(dummy.matrix.clone())
 }
 function terminar(){
  const geo=new T.BoxGeometry();
  for(const [c,lista] of buffers){
   const m=new T.InstancedMesh(geo,basico(c),lista.length);lista.forEach((mat,i)=>m.setMatrixAt(i,mat));parent.add(m)
  }
 }
 return {caja,terminar}
}
function halo(c,w,h){
 const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
 for(const [d,a] of [[0,1],[.08,.7],[.2,.24],[.5,.06],[1,0]])g.addColorStop(d,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,w,h)
}

// La ciudad se dibuja una vez en una esfera. Los cerros continúan al girar la mirada.
function noche(c,w,h){
 const cielo=c.createLinearGradient(0,0,0,h);
 for(const [k,color] of [[0,'#010412'],[.31,'#050916'],[.42,'#0c162e'],[.49,'#1c3352'],[.529,'#475775'],[.56,'#c08b77'],[.61,'#403549'],[1,'#020617']])cielo.addColorStop(k,color);
 c.fillStyle=cielo;c.fillRect(0,0,w,h);
 function nube(x,y,a,b,color){
  c.save();c.translate(x,y);c.scale(a,b);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 c.globalCompositeOperation='lighter';
 // Banco de bruma sobre los cerros, con una franja de polvo estelar en diagonal.
 const via=x=>h*(.411+.038*Math.sin(tau*x/w*4+.25)+.012*Math.cos(tau*x/w*9));
 for(let j=0;j<680;j++){
  const x=rand()*w,y=via(x)+(rand()+rand()-1)*95;
  nube(x,y,12+rand()*115,8+rand()*49,j%4?'#539cd70a':'#d092b20f')
 }
 for(let j=0;j<11400;j++){
  const x=rand()*w,y=j%3?rand()*h*.55:via(x)+(rand()+rand()-1)*80;
  const f=rand()**4,r=.3+f;
  c.globalAlpha=.28+f*.62;c.fillStyle=j%11?'#dceeff':'#ffdfad';
  c.fillRect(x,y,r,r);
  if(j%71===0)nube(x,y,5,5,'#b3d5ff70')
 }
 c.globalAlpha=1;
 for(let j=0;j<26;j++)nube(rand()*w,h*.555,80+rand()*130,35+rand()*75,'#ffa05528');
 c.globalCompositeOperation='source-over';
 // Crestas en tres planos. Las luces se agrupan en barrios, siguiendo las laderas.
 const perfil=(a,j)=>.54+.029*j+.016*Math.sin(6*a+j)+.012*cos(13*a-j)+.006*sin(38*a+j)+.002*cos(71*a)+.001*sin(211*a);
 for(let j=0;j<3;j++){
  c.fillStyle=['#2e3a54','#17213a','#080f22'][j];
  c.beginPath();c.moveTo(0,h);
  for(let x=0;x<=w;x++)c.lineTo(x,perfil(x/w*tau,j)*h);
  c.lineTo(w,h);c.fill();
  if(j===2)break;
  for(let i=0;i<185;i++){
   const x=rand()*w,y=perfil(x/w*tau,j)*h+4+rand()*46;
   nube(x,y,42,21,'#ff803214');
   for(let n=0;n<46;n++){
    const a=x+(rand()-.5)*68,b=y+(rand()-.5)*15;
    if(b<perfil(a/w*tau,j)*h+3)continue;
    c.fillStyle=n%8?'#ffd397':'#ccedf9';c.globalAlpha=.25+rand()*.7;
    c.fillRect(a,b,.8+rand()*1.9,1.15)
   }
   c.globalAlpha=1
  }
 }
 for(let x=0;x<w;){
  const ancho=5+rand()*13, y=(.617+.012*sin(x/w*tau*17))*h-rand()**3*68;
  c.fillStyle='#040a17';c.fillRect(x,y,ancho,h-y);
  for(let i=x+1;i<x+ancho-2;i+=4)for(let j=y+3;j<h*.648;j+=4){
   if(rand()>.23)continue;
   c.fillStyle=rand()>.28?'#ffbf73a0':'#c3d6ff80';c.fillRect(i,j,1.8,1.7)
  }
  x+=ancho
 }
}

// Las estrellas son trazos proyectados entre dos instantes de la misma trayectoria.
// Una sola llamada de dibujo para toda la bóveda móvil, sin texturas por fotograma.
function estrellas(){
 const g=new T.InstancedBufferGeometry(),datos=[];
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 g.setIndex([0,1,2,0,2,3]);
 for(let i=0;i<1030;i++)datos.push(rand()*tau,rand(),rand(),rand());
 g.setAttribute('semilla',new T.InstancedBufferAttribute(new Float32Array(datos),4));
 g.instanceCount=datos.length/4;
 const uni={viaje:{value:0},rapidez:{value:0},lado:{value:1},luz:{value:1},resolucion:{value:new T.Vector2(1,1)}};
 const mat=new T.ShaderMaterial({
  uniforms:uni,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   attribute vec4 semilla;
   uniform float viaje, rapidez, lado, luz;
   uniform vec2 resolucion;
   varying vec2 local;
   varying float cola;
   varying vec4 tinta;
   vec4 proyectar(vec2 dir, float d){
     return projectionMatrix*viewMatrix*vec4(dir*(.012+2.36*d*d),-1.,0.);
   }
   void main(){
     vec2 dir=vec2(cos(semilla.x),sin(semilla.x));
     float q=fract(semilla.y+viaje*(.67+.53*semilla.z));
     float inicio=clamp(q-lado*rapidez*(.07+.17*semilla.z),0.,1.);
     vec4 a=proyectar(dir,inicio),b=proyectar(dir,q);
     vec2 p=a.xy/max(.16,a.w)*.5*resolucion;
     vec2 fin=b.xy/max(.16,b.w)*.5*resolucion;
     vec2 delta=fin-p;
     float largo=length(delta);
     vec2 eje=largo>.001?delta/largo:dir;
     float fuerza=semilla.z*semilla.z;
     float ancho=(2.2+3.25*fuerza)*(1.+1.58*rapidez)*clamp(min(resolucion.x,resolucion.y)/640.,.77,1.55);
     cola=largo/ancho;
     local=vec2(mix(-1.,cola+1.,position.x*.5+.5),position.y);
     vec2 xy=p+ancho*(local.x*eje+local.y*vec2(-eje.y,eje.x));
     gl_Position=vec4(2.*xy/resolucion,.9984,1.);
     float intensidad=smoothstep(.04,.19,q)*(1.-smoothstep(.84,1.,q))*smoothstep(.16,.35,min(a.w,b.w));
     intensidad*=mix(smoothstep(-.19,-.025,dir.y*2.36*q*q),1.,rapidez);
     vec3 plata=mix(vec3(.48,.68,1.),vec3(.98,.985,1.),semilla.w);
     tinta=vec4(semilla.w<.125?vec3(1.,.69,.35):plata,luz*intensidad*(.28+.7*fuerza));
   }`,
  fragmentShader:`
   varying vec2 local;
   varying float cola;
   varying vec4 tinta;
   void main(){
     vec2 p=vec2(local.x-clamp(local.x,0.,cola),local.y);
     float r=dot(p,p);
     float difusion=smoothstep(1.,7.,cola);
     float brillo=mix(exp(-16.*r)+.12*exp(-4.*r),
        .28*exp(-18.*r)+.135*exp(-5.*r)+.028*exp(-2.*r),difusion);
     brillo*=1.-smoothstep(.65,1.,r);
     float punta=clamp((local.x+1.)/(cola+1.),0.,1.);
     float perfil=mix(1.,smoothstep(.0,.61,punta)*(1.-.48*smoothstep(.82,1.,punta)),difusion);
     gl_FragColor=vec4(tinta.rgb,tinta.a*perfil*brillo);
   }`
 });
 const obj=new T.Mesh(g,mat);obj.frustumCulled=false;obj.renderOrder=-60;
 return {obj,uni}
}

export function arquitectura(scene){
 const tunel=new T.Group(),plaza=new T.Group();scene.add(tunel,plaza);
 const brillo=textura(128,128,halo);
 const cielo=new T.Mesh(new T.SphereGeometry(74,80,48),basico(0xffffff,{
  map:textura(3072,1536,noche),side:T.BackSide,fog:false,transparent:true,depthWrite:false
 }));
 const {obj,uni}=estrellas();tunel.add(cielo,obj);
 const relieve=cerros(T,tunel),bruma=nubes(T,tunel);
 function vuelo(cam,pos,rapidez,lado,w,h){
  relieve(cam,pos,rapidez,lado);bruma(pos,rapidez);
  const t=Math.max(0,Math.min(1,(pos-138)/15));
  const noche=1-t*t*(3-2*t);
  cielo.position.copy(cam.position);cielo.material.opacity=noche;
  // Al dejar atrás la última sala, la madrugada de la plaza atraviesa el cielo nocturno.
  cielo.renderOrder=pos>=138?100:-100;cielo.material.depthTest=pos<138;
  uni.viaje.value=pos*.024;uni.rapidez.value=rapidez;uni.lado.value=lado;const apagar=Math.max(0,Math.min(1,(138-pos)/6));
  uni.luz.value=noche*apagar*apagar*(3-2*apagar);
  uni.resolucion.value.set(w,h)
 }
 function luz(parent,x,y,z,w,h,c,o){
  const mat=new T.SpriteMaterial({map:brillo,color:c,depthWrite:false,transparent:true,blending:T.AdditiveBlending,opacity:o});
  const sprite=new T.Sprite(mat);sprite.scale.set(w,h,1);sprite.position.set(x,y,z);parent.add(sprite);return sprite
 }
 crearPlaza(plaza,luz);
 const jardines=bogota(T,plaza);
 return {tunel,plaza,vuelo,luz,jardines}
}
function crearPlaza(plaza,luz){
 plaza.position.z=centro;
 const {caja,terminar}=volumenes(plaza);
 const cielo=textura(32,512,(ctx,w,h)=>{
  let g=ctx.createLinearGradient(0,0,0,h);
  for(const [k,c] of [[0,'#071124'],[.27,'#172954'],[.39,'#635887'],[.45,'#ec8466'],[.49,'#ffcf8f'],[.6,'#8d4362'],[1,'#1e223b']])g.addColorStop(k,c);
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 });
 const boveda=new T.Mesh(new T.SphereGeometry(114,48,48),basico(0xffffff,{map:cielo,side:T.BackSide,fog:false}));plaza.add(boveda);
 const pista=new T.Mesh(new T.CylinderGeometry(26,26,1,96),basico(0xcc8962));pista.position.y=suelo-1.2;plaza.add(pista);
 for(let n=0;n<15;n++){
  const r=16+n*.71;
  let f=new T.Mesh(new T.RingGeometry(r,r+.73,100,1,-PI/2+.21,tau-.42),basico(n%2?0x95738a:0xab8491));f.rotation.x=-PI/2;f.position.y=suelo-.6+n*.35;plaza.add(f);
  const b=new T.Mesh(new T.CylinderGeometry(r,r,.38,100,1,true,.21,tau-.42),basico(0x563e5b,{side:T.DoubleSide}));b.position.y=f.position.y-.19;plaza.add(b)
 }
 const arcos=textura(256,256,(ctx,w,h)=>{
  ctx.fillStyle='#aa5843';ctx.fillRect(0,0,w,h);
  for(let i=0;i<24;i++){ctx.fillStyle='#5d2c3260';ctx.fillRect(0,i*11,w,1.4);for(let j=0;j<7;j++)ctx.fillRect((i%2)*22+j*44,i*11,1,11)}
  const g=ctx.createLinearGradient(0,45,0,h);g.addColorStop(0,'#231d3a');g.addColorStop(.86,'#ffb460');g.addColorStop(1,'#ffd685');
  ctx.beginPath();ctx.arc(128,132,85,PI,2*PI);ctx.lineTo(213,233);ctx.lineTo(43,233);ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#ef9957';ctx.lineWidth=11;ctx.stroke();
  ctx.fillStyle='#52263a';ctx.fillRect(0,0,w,14);ctx.fillRect(0,228,w,30);for(let n=0;n<7;n++)ctx.fillRect(47+n*26,190,4,40);ctx.fillRect(38,188,180,5)
 });
 arcos.wrapS=T.RepeatWrapping;arcos.repeat.x=48;
 const fachada=new T.Mesh(new T.CylinderGeometry(26.3,26.3,3.8,144,1,true,.21,tau-.42),basico(0xffffff,{map:arcos,side:T.BackSide}));fachada.position.y=4;plaza.add(fachada);
 for(let i=0;i<48;i++){
  let t=tau*i/48;if(i<2||i>46)continue;
  caja(sin(t)*26,5.95,cos(t)*26,3.49,.16,1.43,0x662e32,t);
  caja(sin(t)*26,5.8,cos(t)*26,3.5,.07,1.5,0xffcd7c,t);
  if(i%3===0){
   caja(sin(t)*16.25,-1.9,cos(t)*16.25,1.75,2.55,.44,0x621e38,t);
   for(let j=0;j<15;j++)caja(sin(t)*(16.45+j*.71),suelo-.55+j*.35,cos(t)*(16.45+j*.71),.86,.08,.73,0xd9ad9e,t)
  }
  if(i%6===0)luz(plaza,sin(t)*24,5.9,cos(t)*24,7,7,0xffb455,.83)
 }
 for(let j=0;j<1560;j++){
  let t=rand()*tau,n=Math.floor(rand()*14),r=16.3+n*.71;
  if(Math.abs(sin(8*t))>.3&&cos(t)<.976)caja(sin(t)*r,suelo-.22+n*.35,cos(t)*r,.095,.12,.095,j%4?0xffd98a:0x8ae7ff,t)
 }
 for(let i=0;i<76;i++){
  let t=i*tau/76,r=42+rand()*14,h=8+rand()*6+sin(t*6)*2;
  caja(sin(t)*r,h/2-2,cos(t)*r,5,h,4,i%3?0x51435f:0x6d536e,t);
  for(let j=1;j<5;j++)caja(sin(t)*(r-2.1),h-2-j*.75,cos(t)*(r-2.1),2.8,.12,.08,0xc69584,t)
 }
 const luna=new T.Mesh(new T.SphereGeometry(3.3,40,24),basico(0xffefd1,{fog:false}));luna.position.set(-11,15,-42);plaza.add(luna);luz(plaza,-11,15,-42,24,24,0xffb978,.79);
 const tarima=new T.Mesh(new T.CylinderGeometry(5.4,5.4,1,72),basico(0x1c2940));tarima.position.y=suelo-.5;plaza.add(tarima);
 for(const [r,c] of [[5.25,0xffc067],[4.9,0x64e4ec],[2.6,0xffc067]]){
  const a=new T.Mesh(new T.RingGeometry(r-.06,r,96),basico(c));a.rotation.x=-PI/2;a.position.y=suelo+.025;plaza.add(a)
 }
 for(let i of [-1,1]){
  caja(10*i,suelo-.53,0,13,.95,3.3,0x24324b);
  caja(0,suelo-.53,10*i,4,.95,13,0x24324b);
  for(let s of [-1,1]){
   caja(i*10.8,suelo-.04,s*1.57,11.5,.055,.05,0xffbf76);
   caja(s*1.95,suelo-.04,i*10.8,.05,.055,11.5,0xffbf76)
  }
 }
 caja(0,suelo-.53,19,4,.95,6,0x24324b);terminar()
}
