import * as T from '../vendor/three.module.js';
const angulos={barco:[.36,.37],grulla:[1.044,.482],nave:[-.39,.22],cama:[.58,.34],semilla:[.23,.13],colas:[.16,.12],flor:[0,.1]};
async function hacer(id,tinta){
 if(id==='flor')return (await import('./flor.js')).flor(T,tinta);
 if(id==='barco'||id==='grulla')return (await import('./pliegues.js')).pliegues(T,id);
 if(id==='cama'||id==='nave')return (await import('./cuerpos.js')).cuerpos(T,id);
 return (await import('./luz.js')).luz(T,id);
}
export function marco(obj,id){
 const caja=new T.Box3().setFromObject(obj,true),centro=caja.getCenter(new T.Vector3()),dim=caja.getSize(new T.Vector3());
 if(!Number.isFinite(dim.length())||dim.length()<=1e-6)throw Error('Volumen inválido');
 const [a,b]=angulos[id],radio=dim.length()/2;
 return {centro,dim,radio,a,b};
}
function liberar(obj){
 const unicos=new Set();
 obj.traverse(h=>{if(h.geometry)unicos.add(h.geometry);
  for(const m of [h.material].flat().filter(Boolean)){unicos.add(m);for(const x of Object.values(m))if(x?.isTexture)unicos.add(x)}
 });
 unicos.forEach(g=>g.dispose());
}
export async function montar(host,id,tinta,quiet,fallar){
 const flor=id==='flor',obj=await hacer(id,tinta);
 if(!host.isConnected){liberar(obj);return}
 let gl,obs,raf=0,roto=false,canvas=host.querySelector('canvas'),control=host.querySelector('input'),nivel=flor?0:1;
 const escuchas=new AbortController();
 const on=(el,k,fn,opt={})=>el.addEventListener(k,fn,{...opt,signal:escuchas.signal});
 function limpiar(){
   if(roto)return;
   roto=true;escuchas.abort();obs?.disconnect();cancelAnimationFrame(raf);
   obj.userData.invalidar=null;liberar(obj);gl?.dispose();gl?.forceContextLoss();
 }
 try{
 const mundo=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.01,1000);
 const {centro,radio,a,b}=marco(obj,id);
 let ac=a,al=b,z=1,ancho=0,alto=0,origen=0,movimiento=null,giro=null,activo=null;
 gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 gl.setClearColor(0x061126,0);gl.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
 gl.outputColorSpace=T.SRGBColorSpace;
 mundo.add(obj,new T.HemisphereLight(0xfff6e0,0x8db3e7,1.58));
 function foco(c,x,y,z,i){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);mundo.add(l)}
 foco(0xffe4c6,3,5,4,1.68);foco(0xaeefff,-3,1,-3,2.05);foco(0xffd698,1,-2,3,.43);
 function colocar(){
   const ap=Math.atan(Math.tan(Math.PI/12)*Math.min(1,cam.aspect));
   const ajuste=({grulla:1.19,cama:1.065,semilla:1.09,colas:1.1,barco:.99+.055*nivel,nave:.95+.08*nivel,flor:1.15})[id];
   const d=radio/(Math.sin(ap)*z*ajuste)*1.035;
   cam.position.set(d*Math.sin(ac)*Math.cos(al),d*Math.sin(al),d*Math.cos(ac)*Math.cos(al)).add(centro);
   cam.near=radio*.02;cam.far=d+radio*6;cam.lookAt(centro);cam.updateProjectionMatrix();
 }
 function dibujar(){
  if(roto||!host.isConnected)return;
  colocar();gl.render(mundo,cam);
 }
 function ajustar(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h||(w===ancho&&h===alto))return;
  ancho=w;alto=h;cam.aspect=w/h;
  gl.setSize(w,h,false);dibujar();
 }
 function actualizar(t){
   nivel=t;obj.userData.actualizar?.(t);
   if(control)control.value=Math.round(t*100);
 }
 function animar(ms){
  raf=0;
  if(roto||!host.isConnected)return;
  if(movimiento){
   const {de,a,desde,dur}=movimiento;
   const p=Math.max(0,Math.min(1,(ms-desde)/dur)),u=p*p*(3-2*p);
   actualizar(de+(a-de)*u);
   if(p>=1)movimiento=null;
  }
  if(giro){const p=Math.max(0,Math.min(1,(ms-giro.desde)/giro.dur));ac=giro.de+(giro.a-giro.de)*(1-(1-p)**3);if(p>=1)giro=null}
  dibujar();
  if(giro||movimiento)invalidar();
 }
 function invalidar(){if(!roto&&!raf)raf=requestAnimationFrame(animar)}
 function crecer(v,dur=940){
   if(quiet||!dur){movimiento=null;actualizar(v);invalidar();return}
   movimiento={de:nivel,a:v,desde:performance.now(),dur};invalidar();
 }
 function rotar(delta){
   if(quiet){ac+=delta;invalidar();return}
   giro={de:ac,a:(giro?.a??ac)+delta,desde:performance.now(),dur:390};invalidar();
 }
 function cambiar(m){
  if(m==='izq'||m==='der')rotar(m==='der'?.52:-.52);
  if(m==='centro'){ac=a;al=b;z=1;giro=null;if(!flor)crecer(1,420)}
  if(m==='cerca'||m==='lejos')z=T.MathUtils.clamp(z*(m==='cerca'?1.21:.826),.68,2);
  if(m==='gesto'){movimiento=null;actualizar(0);if(quiet)actualizar(1);else crecer(1,1750)}
  invalidar();
 }
 obj.userData.invalidar=invalidar;
 if(flor)actualizar(0);
 on(canvas,'webglcontextlost',e=>{e.preventDefault();limpiar();fallar()});
 on(canvas,'pointerdown',e=>{
   if(e.button!==0||e.isPrimary===false||activo)return;
   activo={x:e.clientX,y:e.clientY,a:ac,b:al,id:e.pointerId};giro=null;
   canvas.setPointerCapture(e.pointerId);
 });
 on(canvas,'pointermove',e=>{
  if(e.pointerId!==activo?.id)return;
  ac=activo.a-(e.clientX-activo.x)*5/ancho;al=T.MathUtils.clamp(activo.b+(e.clientY-activo.y)*4/alto,-1.4,1.4);invalidar();
 });
 for(const k of ['lostpointercapture','pointercancel','pointerup'])on(canvas,k,e=>{if(!e||e.pointerId===activo?.id)activo=null});
 on(canvas,'keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotar(e.key==='ArrowRight'?.35:-.35);
   else if(e.key==='ArrowUp'||e.key==='ArrowDown')al=T.MathUtils.clamp(al+(e.key==='ArrowUp'?.2:-.2),-1.4,1.4);
   else if(e.key==='Home')cambiar('centro');
   else if(['+','-','='].includes(e.key))cambiar(e.key==='-'?'lejos':'cerca');
   else return;
   e.preventDefault();e.stopPropagation();invalidar()
 });
 for(const k of host.querySelectorAll('[data-giro]'))on(k,'click',()=>cambiar(k.dataset.giro));
 if(control)on(control,'input',()=>crecer(+control.value/100,0));
 obs=new ResizeObserver(ajustar);obs.observe(canvas);ajustar();
 host.classList.add('hay3d');
 ajustar();invalidar();
 if(!quiet&&!flor){
   if(control){actualizar(.025);crecer(1,1700)}
   giro={de:a-.54,a,desde:performance.now(),dur:1780};ac=giro.de;invalidar()
 }
 return {limpiar,crecer,cambiar};
 }catch(e){limpiar();throw e}
}
