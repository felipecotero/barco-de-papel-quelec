// El suelo permanece en el mundo. Las ventanas y los caminos descansan sobre
// los mismos triángulos al ir y al volver, incluso si se cambia de rumbo.
export function cerros(T,tunel){
 const paisaje=new T.Object3D();
 paisaje.name='Cerros y barrios de Bogotá';tunel.add(paisaje);
 const {sin,cos,abs,floor,exp,min,max}=Math;
 const rampa=(a,b,v)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
 let estado=7307;
 const azar=()=>((estado=estado*16807%2147483647)/2147483647);
 function ruido(x,y){
  const i=floor(x),j=floor(y),a=rampa(0,1,x-i),b=rampa(0,1,y-j);
  function valor(k,l){
   const m=sin(k*127.1+l*311.7)*43758.5453;
   return m-floor(m)-.5
  }
  return (1-b)*((1-a)*valor(i,j)+a*valor(i+1,j))+b*((1-a)*valor(i,j+1)+a*valor(i+1,j+1))
 }
 function relieve(x,d){
  const s=x<0?-1:1,r=abs(x),q=d+24*s;
  const valle=4*sin(d*.103)+1.35*cos(.246*d);
  const loma=(cresta,ancho)=>exp(-(((r-cresta)/ancho)**2));
  const cerca=loma(10+2.9*cos(q*.204)+s*valle*.45,4.35);
  const media=loma(21+4*sin(.122*q),6.6);
  const alta=loma(38+3.7*cos(.14*q),7.5);
  const base=-5.55+.98*sin(.36*d+.23*x)+.66*cos(.178*d-.41*x);
  const ondula=ruido(.17*x,q*.145)*1.5+ruido(.39*x,.37*q)*.86+ruido(1.1*x,.83*q)*.41;
  const picos=cerca*(3.55+1.35*sin(q*.4))+media*(6.4+2.7*cos(q*.25))+alta*(10.8+3.5*sin(.16*q));
  const cota=base+ondula*(.69+.026*r)+picos;
  // Pasillo central de las maquetas y las dos fotografías de cada parada.
  return min(cota,-3.12+max(0,r-6)*.65)
 }
 const nx=144,nz=308,dx=.75,dz=.8,x0=-54,d0=-36;
 const alturas=new Float32Array((nx+1)*(nz+1)),puntos=[],caras=[];
 const indice=(i,j)=>j*(nx+1)+i;
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=x0+i*dx,d=d0+j*dz,k=indice(i,j);
  const y=alturas[k]=relieve(x,d);
  puntos.push(x,y,-d);
  if(i<nx&&j<nz)caras.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)
 }
 function suelo(x,d){
  const u=(x-x0)/dx,v=(d-d0)/dz,i=floor(u),j=floor(v);
  const k=indice(i,j),a=u-i,b=v-j;
  const p=alturas[k],q=alturas[k+1],r=alturas[k+nx+1],s=alturas[k+nx+2];
  return a+b<1?p+(q-p)*a+(r-p)*b:s+(r-s)*(1-a)+(q-s)*(1-b)
 }
 const niebla={value:1},brillo={value:1};
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(puntos,3));geo.setIndex(caras);
 const roca=new T.Mesh(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:true,side:T.FrontSide,uniforms:{niebla},
  vertexShader:`
   varying vec3 sitio;
   varying float distancia;
   void main(){
    sitio=position;
    vec4 vista=modelViewMatrix*vec4(position,1.);
    distancia=length(vista.xyz);
    gl_Position=projectionMatrix*vista;
   }`,
  fragmentShader:`
   varying vec3 sitio;
   varying float distancia;
   uniform float niebla;
   void main(){
    float opacidad=niebla*(1.-smoothstep(38.,57.,distancia));
    if(opacidad<.01)discard;
    vec3 normal=normalize(cross(dFdx(sitio),dFdy(sitio)));
    float vertiente=max(0.,dot(normal,normalize(vec3(-.81,.42,-.6))));
    float aire=smoothstep(3.,51.,distancia);
    float cumbre=smoothstep(-4.,6.,sitio.y);
    float nubes=.5+.5*sin(sitio.z*.38+sin(sitio.x*.4));
    vec3 tinta=mix(vec3(.016,.039,.088),vec3(.078,.143,.205),vertiente);
    tinta+=vec3(.065,.064,.083)*cumbre*(.45+.55*vertiente);
    vec3 bruma=mix(vec3(.172,.237,.334),vec3(.282,.289,.39),nubes);
    tinta=mix(tinta,bruma,.79*aire+.105*nubes*smoothstep(6.,21.,distancia));
    gl_FragColor=vec4(tinta,opacidad);
   }`
 }));
 roca.name='Laderas';roca.renderOrder=-80;paisaje.add(roca);
 const casas=[],tonos=[];
 function ventana(x,d,radio,tipo){
  const y=suelo(x,d);
  if(y>2.4&&tipo===0)return;
  casas.push(x,y+.056,-d);
  tonos.push(radio,tipo===1?.48:tipo===2?.96:azar(),.48+.52*azar())
 }
 // Manzanas en pequeños grupos. Entre barrios dejamos las quebradas a oscuras.
 for(let j=0;j<530;j++){
  const d=-18+azar()*205,x=(azar()-.5)*50;
  if(ruido(x*.19,d*.106)<-.22)continue;
  const rumbo=sin(d*.24+x*.1)*.56+.32*azar(),a=cos(rumbo),b=sin(rumbo);
  const filas=2+floor(azar()*5),ancho=4+floor(azar()*8);
  for(let u=0;u<filas;u++)for(let v=0;v<ancho;v++){
   if(azar()<.25)continue;
   const l=(u-filas/2)*.35+.045*azar(),m=(v-ancho/2)*.226+.04*azar();
   ventana(x+a*l+b*m,d+a*m-b*l,.05+.047*azar(),0)
  }
 }
 // Una vía de cornisa por ladera y las avenidas al fondo del valle.
 for(let s of [-1,1]){
  for(let i=0;i<940;i++){
   const d=-18+i*.221,q=d+s*19;
   const via=7.65+2.52*sin(q*.155)+1.44*cos(q*.427)+.42*sin(.71*q);
   ventana(s*via,d,.104,1);
   if(i%3===0)ventana(s*(via+.16),d,.069,2);
   const avenida=1.62+sin(d*.145+s)*1.47+.44*cos(d*.36);
   if(i%2||azar()>.48)ventana(s*avenida,d,.082,1);
   if(i%79===0)for(let j=1;j<28;j++)ventana(s*(avenida+j*.19),d+.44*sin(.18*j),.066,1)
  }
 }
 const luces=new T.BufferGeometry();
 luces.setAttribute('position',new T.Float32BufferAttribute(casas,3));
 luces.setAttribute('tinte',new T.Float32BufferAttribute(tonos,3));
 const barrios=new T.Points(luces,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{niebla,brillo},
  vertexShader:`
   attribute vec3 tinte;
   uniform float niebla,brillo;
   varying vec4 luz;
   void main(){
    vec4 vista=modelViewMatrix*vec4(position,1.);
    float distancia=length(vista.xyz);
    float farol=1.-smoothstep(18.,49.,distancia);
    float brilloLocal=tinte.z*niebla*brillo*farol;
    vec3 tono=tinte.y>.89?vec3(.62,.85,1.):mix(vec3(1.,.41,.098),vec3(1.,.86,.49),tinte.y);
    luz=vec4(tono,brilloLocal);
    gl_Position=projectionMatrix*vista;
    gl_PointSize=clamp(tinte.x*1080./max(1.,distancia),2.6,18.);
   }`,
  fragmentShader:`
   varying vec4 luz;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float rr=dot(uv,uv);
    float intensidad=exp(-20.*rr)+.26*exp(-4.8*rr);
    gl_FragColor=vec4(luz.rgb,intensidad*luz.a);
   }`
 }));
 barrios.name='Barrios y caminos';barrios.renderOrder=-79;paisaje.add(barrios);
 return function actualizar(cam,pos,rapidez,lado){
  paisaje.visible=pos<138;
  niebla.value=1-rampa(131,138,pos);
  brillo.value=.8+.24*rapidez
 }
}
