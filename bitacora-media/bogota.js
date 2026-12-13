// La flor del centro conserva su propio movimiento. Esta es su resonancia en la ciudad.
export function bogota(T, plaza) {
 const {sin,cos,PI,exp,abs,min,max,pow}=Math, vuelta=2*PI;
 let semilla=121226;
 const azar=()=> (semilla=semilla*16807%2147483647)/2147483647;
 const suave=n=>{const u=min(1,max(0,n));return u*u*(3-2*u)};
 const punto=new T.Object3D(),matriz=new T.Matrix4(),color=new T.Color();
 const cielo=new T.Group();
 cielo.name='Bogotá al amanecer';
 const jardines=[],luces=[],detalles=[];
 const plantio=(x,y,z,s,giro,demora)=>{
  const tono=[0xff8098,0xf67ba0,0xffb65d,0xfff4cb,0xd999ff,0xff6951,0xffceb1][Math.floor(azar()*7)];
  const inicio=azar()<.11 ? -.26 : demora+.096*azar();
  jardines.push({x,y,z,s,giro,tono,inicio,inclina:.07+.43*azar(),ladea:azar()-.5,ultimo:-1})
 };
 // Los jardines de los tejados se apoyan en los bloques reales de la plaza.
 for(const m of plaza.children){
  if(!m.isInstancedMesh||m.geometry.type!=='BoxGeometry')continue;
  for(let i=0;i<m.count;i++){
   m.getMatrixAt(i,matriz);
   matriz.decompose(punto.position,punto.quaternion,punto.scale);
   if(abs(punto.scale.x-5)>.01||abs(punto.scale.z-4)>.01)continue;
   const {x,y,z}=punto.position,alto=y+punto.scale.y/2, a=Math.atan2(x,z);
   for(let k=-1;k<=1;k++){
    const u=k*1.47+.38*(azar()-.5);
    plantio(x+u*cos(a),alto,z-u*sin(a),.64+azar()*.68,a+PI+.57*(azar()-.5),.62+.08*cos(a*4))
   }
   for(let fila=0;fila<8;fila++)for(let j=-3;j<=3;j++){
    if(azar()<.5)continue;
    luces.push([x-2.03*sin(a)+j*.61*cos(a),alto-.37-.64*fila,z-2.03*cos(a)-j*.61*sin(a),azar()<.27?0xffeffc:0xffc883])
   }
  }
 }
 plaza.add(cielo);
 const caja=(x,y,z,w,h,d,tinta,angulo=0)=>detalles.push([x,y,z,w,h,d,tinta,angulo]);
 // Tres crestas cerradas rodean la plaza. El santuario queda sobre el filo más cercano.
 const cima=.144;
 const perfil=(a,k)=>{
  const colina=(b,s)=>exp((cos(a-b)-1)/(s*s));
  return 10.8+2.9*k+sin(5*a+k)*1.6+cos(11*a-2*k)*.78+sin(28*a+k)*.52+
   .21*sin(63*a)+.11*cos(112*a)+.08*sin(183*a)+
   (k===0?7.3*colina(cima,.119)+5*colina(.53,.092):3*colina(-.56,.23))
 };
 for(let k=0;k<3;k++){
  const r=73+14*k,vertices=[],colores=[],indices=[];
  const base=new T.Color([0x392e4a,0x6e4863,0xb3666c][k]);
  const filo=new T.Color([0x72506a,0xb86b72,0xf79c74][k]);
  for(let i=0;i<=1024;i++){
   const a=vuelta*i/1024,h=perfil(a,k);
   for(let j=0;j<3;j++){
    const q=r-[8,2.1,0][j],y=[-5,h-3.8,h][j];
    vertices.push(q*sin(a),y,-q*cos(a));
    color.copy(base).lerp(filo,[0,.28,.79][j]).multiplyScalar(1+.055*cos(a*109)+.079*sin(a*19));
    colores.push(color.r,color.g,color.b);
    const u=i*3+j;
    if(i<1024&&j<2)indices.push(u,u+1,u+3,u+1,u+4,u+3)
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colores,3));g.setIndex(indices);
  cielo.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})))
 }
 const sx=73*sin(cima),sy=perfil(cima,0),sz=-73*cos(cima);
 caja(sx,sy+.23,sz,3.6,1.1,1.5,0xffdec2);
 caja(sx,sy+.88,sz,3.75,.24,1.6,0x7e4145);
 caja(sx-.62,sy+1.25,sz+.46,.87,1.47,.79,0xffedcf);
 caja(sx-.62,sy+1.37,sz+.88,.36,.68,.1,0x954a4b);
 caja(sx-.62,sy+2.42,sz+.46,.105,1.09,.13,0xfff8b9);
 caja(sx-.62,sy+2.56,sz+.46,.63,.108,.12,0xfff8b9);
 for(let i=0;i<790;i++){
  const a=vuelta*azar(),h=perfil(a,0),y=h-1-6*azar();
  luces.push([69*sin(a),y,-69*cos(a),i%4?0xffb37d:0xffedb5])
 }
 // Remate iluminado del centro de la ciudad, al otro lado del valle.
 const torre=(x,z,h,w)=>{
  caja(x,h/2-2,z,w,h+4,w,0x382b49);
  caja(x,h+.22,z,w+.19,.42,w+.19,0xff9659);
  caja(x,h+1,z,w*.64,1.3,w*.66,0x6b425c);
  caja(x,h+2.4,z,.1,2.6,.1,0xe8b490);
  for(let i=0;i<9;i++){
   const u=w*(i/9-.445);
   caja(x+u,h/2,z+w*.5+.04,.072,h,.08,[0xffbb73,0xe86868,0xc76787][i%3]);
   caja(x+w*.5+.04,h/2,z+u,.08,h,.072,0xf88b67)
  }
 };
 torre(-22,-55,16.1,4.2);
 const ciudad=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),detalles.length);
 detalles.forEach(([x,y,z,w,h,d,c,a],i)=>{
  punto.position.set(x,y,z);punto.rotation.set(0,a,0);punto.scale.set(w,h,d);punto.updateMatrix();
  ciudad.setMatrixAt(i,punto.matrix);ciudad.setColorAt(i,color.set(c))
 });
 cielo.add(ciudad);
 const destellos=new T.BufferGeometry(),puntos=[],tintas=[];
 for(const [x,y,z,c] of luces){puntos.push(x,y,z);color.set(c);tintas.push(color.r,color.g,color.b)}
 destellos.setAttribute('position',new T.Float32BufferAttribute(puntos,3));
 destellos.setAttribute('color',new T.Float32BufferAttribute(tintas,3));
 const ventanas=new T.Points(destellos,new T.PointsMaterial({vertexColors:true,size:.26,transparent:true,depthWrite:false,fog:false}));
 cielo.add(ventanas);
 // Dejamos libres los accesos de la pasarela y la línea de visión de la flor central.
 for(let i=0;i<140;i++){
  const a=vuelta*(i+azar()*.37)/140,r=6.7+7.6*azar(),x=sin(a)*r,z=cos(a)*r;
  if(abs(x)<2.7||abs(z)<2.2||z>4&&abs(x)<4.1)continue;
  plantio(x,-3.29,z,.46+.46*azar(),z>0?-.13*x:PI+a,(r-6)*.033+.12)
 }
 for(let i=2;i<47;i++){
  const a=vuelta*i/48;
  for(let j=-1;j<=1;j++){
   const b=a+.041*j;
   plantio(26*sin(b),6.02,26*cos(b),.34+.43*azar(),PI+b+.45*(azar()-.5),.42+.078*cos(5*a))
  }
 }
 // Dos mallas compartidas por todas las plantas: tallo con hojas, y corola de cinco paños.
 function molde(corola){
  const v=[],c=[],idx=[];
  function paño(filas,columnas,punto){
   const n=v.length/3;
   for(let j=0;j<=filas;j++)for(let i=0;i<=columnas;i++){
    const [x,y,z,t,luz]=punto(j/filas,i/columnas*2-1);
    v.push(x,y,z);color.set(t).multiplyScalar(luz);c.push(color.r,color.g,color.b);
    const q=n+j*(columnas+1)+i;
    if(j<filas&&i<columnas)idx.push(q,q+1,q+columnas+1,q+1,q+columnas+2,q+columnas+1)
   }
  }
  if(corola){
   for(const [a,l,w,z] of [[0,.84,.29,0],[1.24,1,.48,.14],[-1.24,1,.48,.14],[2.35,.8,.31,0],[-2.35,.8,.31,0]]){
    paño(6,4,(s,u)=>{
     const f=pow(max(0,sin(PI*s**1.3)),.63),x=u*w*f,y=s*l;
     return [x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z*s+.17*f*(u*u-.5)+.16*s*s,
      s<.31?0x97255a:0xffffff,(.51+.75*s)*(1-.33*abs(u))]
    })
   }
  }else{
   paño(4,6,(s,u)=>[.041*cos(PI*u)+.12*sin(PI*s),s*1.69,.041*sin(PI*u),0x408674,.76+.24*cos(PI*u)]);
   for(const lado of [-1,1])paño(5,2,(s,u)=>[.1+lado*s*.86,.49+.14*lado+.45*sin(s*2.1)+u*.24*sin(PI*s),.19*s+.19*abs(u)*sin(PI*s),u===0?0x9db87b:0x277669,1-.19*s]);
   paño(5,8,(s,u)=>[.225*cos(PI*u)*sin(PI*s),1.69+.19*cos(PI*s),.16+.19*sin(PI*u)*sin(PI*s),s<.46?0xfff194:0xff9420,1])
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),jardines.length);
  m.name=corola?'Las orquídeas del barrio':'Los brotes del barrio';m.frustumCulled=false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);cielo.add(m);return m
 }
 const verde=molde(false),petalos=molde(true);
 jardines.forEach((p,i)=>petalos.setColorAt(i,color.set(p.tono)));
 let anterior=-1;
 function actualizar(t){
  if(t===anterior)return;
  anterior=t;ventanas.material.opacity=.45+.52*suave(t);
  let cambio=false;
  jardines.forEach((p,i)=>{
   const f=suave((t-p.inicio)/.20);
   if(f===p.ultimo)return;
   cambio=true;p.ultimo=f;
   const s=.0001+p.s*f;
   punto.position.set(p.x,p.y,p.z);punto.rotation.set(0,p.giro,0);
   punto.scale.setScalar(s);punto.updateMatrix();verde.setMatrixAt(i,punto.matrix);
   punto.position.y+=1.69*s;punto.rotation.set(-p.inclina-.95*(1-f),p.giro,p.ladea,'YXZ');
   punto.scale.setScalar(s*(.2+.8*suave((f-.4)/.6)));punto.updateMatrix();petalos.setMatrixAt(i,punto.matrix)
  });
  if(cambio)verde.instanceMatrix.needsUpdate=petalos.instanceMatrix.needsUpdate=true
 }
 actualizar(0);
 return actualizar
}
