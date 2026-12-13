// Cirros y bancos de niebla. Las mismas nubes vuelven a encontrarse al retroceder.
export function nubes(T,tunel){
 const {sin,cos,floor,exp,max,min,sqrt}=Math;
 let sem=7011;
 const azar=()=>((sem=sem*16807%2147483647)/2147483647);
 const tabla=Float32Array.from({length:65536},azar);
 const lerp=(a,b,t)=>a+(b-a)*t;
 const onda=t=>t*t*(3-2*t);
 const liso=t=>onda(min(1,max(t,0)));
 const muestra=(i,j)=>tabla[(i&255)+256*(j&255)];
 function ruido(x,y){
  const i=floor(x),j=floor(y),a=onda(x-i),b=onda(y-j);
  return lerp(lerp(muestra(i,j),muestra(i+1,j),a),lerp(muestra(i,j+1),muestra(i+1,j+1),a),b)
 }
 // Textura de densidad precalculada. Los pliegues de la superficie reciben luz de arriba.
 const n=256,datos=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=2*i/(n-1)-1,v=2*j/(n-1)-1;
  let x=6+u*3.3+ruido(7+u*2,12+v*2)*1.74,y=20+v*2.6+ruido(u*2,v*2)*1.3;
  let d=0,k=.515;
  for(let p=0;p<6;p++){
   d+=k*ruido(x,y);
   const q=x*1.82-y*.95;x=22+q;y=7+y*1.82+q*.52;k*=.53
  }
  const r=u*u+v*v;
  const b=liso((d-r*.35-.14)*1.95)*liso((1-r)*2.1);
  const tono=lerp(.66,1,liso(.19+v*.35+.74*d));
  const a=(j*n+i)*4;
  datos[a]=floor(164*tono);datos[a+1]=floor(190*tono);datos[a+2]=floor(239*tono);datos[a+3]=floor(239*b)
 }
 const mapa=new T.DataTexture(datos,n,n,T.RGBAFormat);
 mapa.generateMipmaps=true;mapa.minFilter=T.LinearMipmapLinearFilter;mapa.magFilter=T.LinearFilter;mapa.needsUpdate=true;
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 g.setIndex([0,1,2,0,2,3]);
 const sitios=[],forma=[];
 for(let i=0;i<218;i++){
  const z=-(i*.87-14),lado=i%2?1:-1,paso=i%11===4,alto=i%5===0;
  const x=lado*(paso?1+azar()*2:3.6+azar()*10);
  const y=paso?sin(z*.35)*1.3:alto?3.4+3*azar():-2.5+4*azar()+sin(.47*z);
  sitios.push(x,y,z,paso?.64:.48+.43*azar());
  forma.push(4.5+azar()*8,1.48+azar()*2.9,sin(.38*z)*.34,azar())
 }
 g.setAttribute('sitio',new T.InstancedBufferAttribute(new Float32Array(sitios),4));
 g.setAttribute('forma',new T.InstancedBufferAttribute(new Float32Array(forma),4));g.instanceCount=forma.length/4;
 const uniforms={nube:{value:mapa},impulso:{value:0},velo:{value:1}};
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 sitio,forma;
   varying vec2 uvN;
   varying float densidad;
   uniform float impulso,velo;
   void main(){
    vec4 centro=modelViewMatrix*vec4(sitio.xyz,1.);
    float d=-centro.z;
    vec2 v=position.xy*forma.xy;
    float c=cos(forma.z),s=sin(forma.z);
    centro.xy+=mat2(c,s,-s,c)*v;
    gl_Position=projectionMatrix*centro;
    uvN=position.xy*.5+.5;
    if(forma.w<.5) uvN.x=1.-uvN.x;
    float dif=smoothstep(1.2,5.6,d)*(1.-smoothstep(12.,30.,d));
    float cerca=smoothstep(.5,2.9,d)*(1.-smoothstep(4.,11.,d));
    densidad=velo*(1.-.36*impulso)*sitio.w*(dif*mix(.30,.62,impulso)+cerca*impulso*.62);
   }`,
  fragmentShader:`
   uniform sampler2D nube;
   uniform float impulso;
   varying vec2 uvN;
   varying float densidad;
   void main(){
    if(densidad<.002)discard;
    vec4 p=texture2D(nube,uvN);
    vec3 azul=mix(vec3(.22,.31,.52),vec3(.69,.84,1.),impulso*.81+.14*uvN.y);
    gl_FragColor=vec4(azul*p.rgb,p.a*densidad);
   }`
 });
 const bancos=new T.Mesh(g,m);bancos.frustumCulled=false;bancos.renderOrder=-44;
 bancos.name='Niebla entre los haces de luz';tunel.add(bancos);
 return function pasar(pos,rapidez){
  uniforms.impulso.value=rapidez;uniforms.velo.value=1-liso((pos-132)/6);
  bancos.visible=pos<146
 }
}
