import * as T from '../vendor/three.module.js';
const PI=Math.PI,tau=2*PI,{sin,cos}=Math;
export const fin=144, centro=-165, suelo=-2.6;
const V=(...a)=>new T.Vector3(...a);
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
function trazos(parent){
 const p=[],c=[];
 function linea(a,b,color){
  const co=new T.Color(color);p.push(...a,...b);c.push(co.r,co.g,co.b,co.r,co.g,co.b)
 }
 function terminar(){
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  parent.add(new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true})))
 }
 return {linea,terminar}
}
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
function circuito(ctx,w,h){
 const fondo=ctx.createLinearGradient(0,0,w,0);
 for(const [k,c] of [[0,'#060e26'],[.14,'#103156'],[.25,'#04152d'],[.5,'#071e38'],[.75,'#04152d'],[.86,'#103156'],[1,'#060e26']])fondo.addColorStop(k,c);
 ctx.fillStyle=fondo;ctx.fillRect(0,0,w,h);
 function linea(x,y,x2,y2,col,ancho,brillo=0){
  ctx.shadowColor=col;ctx.shadowBlur=brillo;ctx.strokeStyle=col;ctx.lineWidth=ancho;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();ctx.shadowBlur=0
 }
 for(let x=0;x<=w;x+=64)linea(x,0,x,h,'#256081',1.2);
 for(let y=0;y<=h;y+=64)linea(0,y,w,y,'#235779',1);
 for(let sign of [-1,1]){
  for(let a of [175,183,367,452]){
   const x=w/2+sign*a;
   linea(x,0,x,h,'#159ddc',9,26);linea(x,0,x,h,'#6bf9ff',2.7,7)
  }
  linea(w/2+sign*66,0,w/2+sign*66,h,'#ff9449',2.5,12);
  for(let j=0;j<h;j+=32){
   linea(w/2+sign*188,j,w/2+sign*(j%128?199:216),j,'#7ee9ff',2);
   linea(w/2+sign*58,j,w/2+sign*62,j,'#ffe6a0',2)
  }
  for(let n=0;n<16;n++){
   let x=w/2+sign*(230+Math.floor(rand()*7)*16),y=Math.floor(rand()*h);
   linea(x,y,x,y+80,'#2685ab',1.7);linea(x,y+80,x+20*sign,y+100,'#2685ab',1.7);
   linea(x+20*sign,y+100,x+20*sign,y+113,'#2685ab',1.7)
  }
 }
 for(let j=0;j<4;j++){
  let y=88+j*256;for(let s of [-1,1])linea(w/2,y,w/2+s*28,y+21,'#83d4ff',3,8)
 }
 for(let j=0;j<5200;j++){ctx.fillStyle='rgba(72,173,219,'+rand()*.13+')';ctx.fillRect(rand()*w,rand()*h,rand()*16,1)}
}
function halo(c,w,h){
 const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
 for(const [d,a] of [[0,1],[.08,.7],[.2,.24],[.5,.06],[1,0]])g.addColorStop(d,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,w,h)
}
function arco(c,w,h){
 const r=w*.41;for(const [sw,b,col] of [[14,42,'#037eff'],[8,16,'#29caff'],[2,5,'#c3fcff']]){
 c.lineWidth=sw;c.strokeStyle=col;c.shadowBlur=b;c.shadowColor=col;c.beginPath();c.arc(w/2,h/2,r,0,tau);c.stroke()}
 c.shadowBlur=0;
 for(let i=0;i<120;i++){
  const t=i*tau/120;c.strokeStyle=i%5?'#4095ba':'#c6f7ff';c.lineWidth=i%5?1:3;c.beginPath();
  for(const rr of [r+13,r+(i%5?18:28)])c.lineTo(w/2+cos(t)*rr,h/2+sin(t)*rr);c.stroke()
 }
 c.strokeStyle='#ffb75d';c.lineWidth=5;
 for(let i=0;i<4;i++){c.beginPath();c.arc(w/2,h/2,r-14,i*PI/2+.19,i*PI/2+.61);c.stroke()}
}
export function arquitectura(scene){
 const tunel=new T.Group(),plaza=new T.Group();scene.add(tunel,plaza);
 const brillo=textura(128,128,halo),aro=textura(768,768,arco);
 const {linea,terminar}=trazos(tunel),{caja,terminar:listo}=volumenes(tunel);
 const largo=fin+10,zc=-fin/2+5;
 const tapiz=textura(1024,1024,circuito);tapiz.wrapT=T.RepeatWrapping;tapiz.repeat.y=largo/12;
 plano(tunel,12,largo,basico(0xffffff,{map:tapiz}),0,suelo,zc,-PI/2);
 plano(tunel,12,largo,basico(0x4f7ba3,{map:tapiz}),0,5.4,zc,PI/2);
 const muro=basico(0x061328,{side:T.DoubleSide});
 for(const s of [-1,1]){
  plano(tunel,largo,8,muro,6*s,1.4,zc,0,-s*PI/2);
  for(let y of [-2.4,-1.9,-1.8,-1.1,.2,1.2,2.8,3.1,4.3,4.4,5.1])linea([s*5.94,y,10],[s*5.94,y,-fin],0x25618b);
  for(let i=-3;i<fin/3;i++){
   const z=-i*3;
   caja(s*5.85,1.4,z,.28,8,.22,0x0c2e4c);
   caja(s*5.69,1.4,z,.03,8,.046,i%4===0?0xffb764:0x29729c);
   for(let y of [-1.65,3.5])caja(s*5.68,y,z,.04,.09,2.33,0x47dfff);
   for(let j=0;j<9;j++)linea([s*5.6,-.67+j*.215,z-.25],[s*5.6,-.67+j*.215,z-.44-rand()*.94],j%4?0x206c9c:0x3eb3c9)
  }
 }
 const ringMat=basico(0xffffff,{map:aro,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 for(let i=-1;i<12;i++){
  const z=-i*12-10;
  const poly=[[-3.45,suelo],[-5.25,-.85],[-5.25,2.65],[-2.7,5.24],[2.7,5.24],[5.25,2.65],[5.25,-.85],[3.45,suelo]];
  for(let j=1;j<poly.length;j++){
   const [x,y]=poly[j-1],[u,v]=poly[j],l=Math.hypot(x-u,y-v),a=Math.atan2(v-y,u-x);
   for(const [w,d,offset,c] of [[.3,.64,0,0x0e3459],[.083,.7,.14,0x20a5e9],[.024,.72,.19,0xb5faff]]){
    caja((x+u)/2+Math.sin(a)*offset,(y+v)/2-Math.cos(a)*offset,z,l,w,d,c,0,a)
   }
  }
  for(let s of [-1,1]){
   for(let n=0;n<6;n++)caja(s*(2.9+.28*n),4.78-.28*n,z+.35,.24,.09,.09,0xffb764,0,-s*.78);
   for(let j=0;j<10;j++)caja(s*5.08,.08+j*.19,z+.36,.13,.05,.05,0xa0f4ff)
  }
  plano(tunel,8.35,8.35,ringMat,0,.85,z+.42);
  for(let j=0;j<7;j++){
   const x=(j-3)*.3;
   caja(x,5.18,z+4.8,.063,.09,j===3?4.9:1.35,0x74efff)
  }
 }
 terminar();listo();
 function luz(parent,x,y,z,w,h,c,o){
  const mat=new T.SpriteMaterial({map:brillo,color:c,depthWrite:false,transparent:true,blending:T.AdditiveBlending,opacity:o});
  const sprite=new T.Sprite(mat);sprite.scale.set(w,h,1);sprite.position.set(x,y,z);parent.add(sprite);return sprite
 }
 for(let i=0;i<12;i++){
  const z=-i*12-9.5;
  for(const s of [-1,1]){luz(tunel,s*3.56,-2.44,z,3,3,0x24cfff,.85);luz(tunel,s*3.2,4.4,z,2,2,0x1abaff,.65)}
  luz(tunel,0,.58,z-2,7,7,0x0c9fff,.36)
 }
 const motas=[],colores=[];
 for(let i=0;i<1650;i++){
  const x=rand()*11-5.5; motas.push(x,rand()*7.2-2.4,-rand()*fin);
  const c=new T.Color(rand()>.72?0xffbe72:0x53c4ed);colores.push(c.r,c.g,c.b)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(motas,3));geo.setAttribute('color',new T.Float32BufferAttribute(colores,3));
 const polvo=new T.Points(geo,new T.PointsMaterial({size:.026,transparent:true,opacity:.77,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending}));tunel.add(polvo);
 crearPlaza(plaza,luz);
 return {tunel,plaza,polvo,luz}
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
