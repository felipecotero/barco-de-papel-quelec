// Los perfiles proceden de las pieles públicas R08 y G04 del Taller.
// El gesto intermedio del papel es una interpretación para la Bitácora.
const curva = (a,b,t) => {
  const x = Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
};

// Aguada y fibras sobre el papel. La textura queda fija al girar los pliegues.
function fibras(T){
  const n = 256, píxeles = new Uint8Array(n*n*4);
  let s = 7347;
  const azar = () => ((s = Math.imul(s,1664525)+1013904223 >>> 0) >>> 8)/16777216;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k = 4*(j*n+i), u=i*Math.PI/128, v=j*Math.PI/128;
    const tono = 240 + 4*Math.sin(4*u+3*v) + 3*Math.cos(2*v-u) + (azar()-.5)*14;
    píxeles[k] = tono+1;
    píxeles[k+1] = tono;
    píxeles[k+2] = tono-3;
    píxeles[k+3] = 255;
  }
  for(let r=0;r<1100;r++){
    const x=azar()*n, y=azar()*n, l=azar()*9, d=azar()-.5, a=azar()*24;
    for(let t=0;t<l;t++){
      const k = 4*(n*(Math.floor(y+t*d)&255)+(Math.floor(x+t)&255));
      for(let c=0;c<3;c++) píxeles[k+c]-=a;
    }
  }
  const tex = new T.DataTexture(píxeles,n,n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function pliegues(T,id){
  if(id!=='grulla' && id!=='barco') throw new RangeError('Se esperaba barco o grulla');
  const ave = id==='grulla', raíz = new T.Group();
  raíz.name = ave ? 'Grulla · G04' : 'Barco de papel · R08';

  // Una sola piel y dos pasadas de línea con coordenadas compartidas.
  const puntos = [], tintas = [], uv = [], caras = [], bordes = [], reflejos = [];
  const fijo = p=>p;
  function punto(p,mover){
    puntos.push({original:p, actual:new T.Vector3(), mover});
    return puntos.length-1;
  }
  function paño(P,tinta,mover=fijo,filo=-1){
    const ids = P.map(p=>punto(p,mover));
    const u = new T.Vector3().subVectors(P[1],P[0]).normalize();
    const v = new T.Vector3().subVectors(P[2],P[0]).cross(u).cross(u).normalize();
    for(let i=1;i+1<P.length;i++){
      for(const j of [0,i,i+1]){
        const p = P[j], c = new T.Color(Array.isArray(tinta)?tinta[j]:tinta);
        caras.push(ids[j]);
        tintas.push(c.r,c.g,c.b);
        const escala = ave ? .32 : .78;
        uv.push(p.dot(u)/escala,p.dot(v)/escala);
      }
    }
    for(let i=0;i<P.length;i++){
      const k = (i+1)%P.length;
      bordes.push(ids[i],ids[k]);
      if(i===filo){
        const a=P[i], b=P[k], c=P[(k+1)%P.length];
        const inicio = a.clone().lerp(b,.035).lerp(c,.046);
        const fin = a.clone().lerp(b,.94).lerp(c,.046);
        reflejos.push(punto(inicio,mover),punto(fin,mover));
      }
    }
  }
  const V = (x,y,z)=>new T.Vector3(x/1000,y/1000,z/1000);
  let corona;
  if(ave){
    corona = grulla(T,raíz,V,paño);
  } else {
    barco(V,paño);
  }
  function geometría(lista){
    const g = new T.BufferGeometry();
    const p = new T.BufferAttribute(new Float32Array(3*lista.length),3);
    p.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',p);
    return g;
  }
  const piel = geometría(caras);
  piel.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  piel.setAttribute('color',new T.Float32BufferAttribute(tintas,3));
  const papel = new T.MeshStandardMaterial({
    map:fibras(T),vertexColors:true,side:T.DoubleSide,roughness:.93,
    emissive:0x2f241b,emissiveIntensity:.47,
    polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1
  });
  const casco = new T.Mesh(piel,papel);
  casco.castShadow = casco.receiveShadow = true;
  raíz.add(casco);
  const trazo = geometría(bordes), hilo = geometría(reflejos);
  raíz.add(new T.LineSegments(trazo,new T.LineBasicMaterial({
    color:0x393f4a,opacity:.56,transparent:true,depthWrite:false
  })));
  raíz.add(new T.LineSegments(hilo,new T.LineBasicMaterial({
    color:0xd9954a,opacity:.9,transparent:true,depthWrite:false
  })));
  function copiar(g,lista){
    const p=g.attributes.position;
    for(let i=0;i<lista.length;i++){
      const a = puntos[lista[i]].actual;
      p.setXYZ(i,a.x,a.y,a.z);
    }
    p.needsUpdate = true;
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
  let antes;
  raíz.userData.actualizar = valor=>{
    const t = Math.min(1,Math.max(0,Number.isFinite(valor)?valor:1));
    if(antes===t)return;
    antes=t;
    for(const p of puntos)p.mover(p.actual.copy(p.original),t);
    copiar(piel,caras);
    piel.computeVertexNormals();
    copiar(trazo,bordes);
    copiar(hilo,reflejos);
    if(corona)corona(t);
  };
  raíz.userData.actualizar(1);
  return raíz;
}

function barco(V,paño){
  // Las seis caras del casco giran sobre sus respectivas aristas de base.
  function doblar(a,b,c,inicio,fin){
    const eje = b.clone().sub(a).normalize(), radio = c.clone().sub(a);
    const plano = Math.atan(-radio.y/eje.clone().cross(radio).y);
    return (p,t)=>p.sub(a).applyAxisAngle(eje,plano*(1-curva(inicio,fin,t))).add(a);
  }
  const base=98.38;
  const pie = (x,z)=>V(912.268*x,base,104.939*z);
  const quilla = x=>V(1166.826*x,base,0);
  paño([quilla(-1),pie(-1,-1),pie(1,-1),quilla(1),pie(1,1),pie(-1,1)],0xb1a596);
  for(const z of [-1,1]){
    const centro=V(0,750,800*z), a=pie(-1,z), b=pie(1,z);
    paño([a,b,centro],[0xbbccce,0x95b4c8,0xecdfc4],doblar(a,b,centro,.26,.91));
    for(const x of [-1,1]){
      const c=pie(x,z), d=quilla(x), punta=V(2000*x,800,0);
      const mover = doblar(c,d,punta,.33+.04*x*z,1);
      const bajo = V(1444.745*x,332.417,0), alto=V(613.703*x,311.641,332.417*z);
      const sombra = x*z>0 ? 0xb1ccd1 : 0xd4cac1;
      paño([punta,centro,alto,bajo],[0xfff9e2,0xeee8da,sombra,0xe0ddd4],mover,0);
      paño([bajo,alto,c,d],[0xd9d9d0,sombra,0x96adbb,0xcfbea2],mover);
    }
    // Vela de cuatro caras. La línea horizontal cambia de altura en el reverso.
    const moverVela=(p,t)=>{
      const abrir=curva(.04,.70,t), θ=(1-abrir)*Math.PI/2;
      const y=p.y-base/1000, h=p.z*(.015+.985*curva(.49,1,t));
      p.y=base/1000+y*Math.cos(θ)-h*Math.sin(θ)+.008*(1-abrir);
      p.z=y*Math.sin(θ)+h*Math.cos(θ);
    };
    const f=V(0,124.803,133.123*z), punta=V(0,2000,2*z);
    const pliegue=z>0?V(0,1000,71.925):V(0,1200,-57.94);
    for(const x of [-1,1]){
      const d=V(998.351*x,base,z*2), m=V((z>0?525:420)*x,z>0?1000:1200,z*2);
      const matiz=x*z>0 ? 0xe7dbbd : 0xc9d9de;
      paño([punta,pliegue,m],[0xfffbee,matiz,0xffecd1],moverVela,0);
      paño([m,pliegue,f,d],[0xf2eee5,matiz,0x918674,0xb8a88b],moverVela);
    }
  }
}

function grulla(T,raíz,V,paño){
  const pluma=0xfff8e7, sol=0xf3d8ab, blanco=0xefe6d4, cielo=0xc9d9e3, gris=0xb5c7cc;
  // La base aparece primero. Las alas se levantan y vuelven a abrirse.
  const altura = t=>.055+.945*curva(0,.65,t);
  function cuerpo(p,t){ p.y=.19+(p.y-.19)*altura(t); }
  function ala(p,t){
    const s=Math.sign(p.x), l=Math.abs(p.x)-.152;
    const a= .93*Math.sin(Math.PI*curva(.03,1,t));
    p.x=s*(.152+l*Math.cos(a));
    p.y=.19+(p.y-.19)*altura(t)+l*Math.sin(a);
  }
  function cuello(p,t){
    const a=curva(.14,.82,t), b=curva(.08,.8,t);
    p.z+=(1-b)*Math.max(0,p.y-.28)*.45;
    p.y=.19+(Math.min(p.y,.28)-.19)*altura(t)+Math.max(0,p.y-.28)*(.045+.955*a);
  }
  function cola(p,t){
    const a=curva(.08,.72,t);
    p.z-=(1-a)*Math.max(0,p.y-.34)*.45;
    p.y=.19+.09*altura(t)+(p.y-.28)*(.05+.95*a);
  }
  const bajo=(x,z)=>V(x*152,190,z*152), alto=(x,z)=>V(x*152,280,z*152);
  const base=[bajo(-1,-1),bajo(1,-1),bajo(1,1),bajo(-1,1)];
  const borde=[alto(-1,-1),alto(1,-1),alto(1,1),alto(-1,1)];
  paño(base,0xb6905e,cuerpo);
  for(let j=0;j<4;j++){
    const k=(j+1)%4;
    paño([base[j],base[k],borde[k],borde[j]],[gris,gris,sol,blanco],cuerpo);
    paño([base[j],base[k],V(0,0,80)],[blanco,j%2?gris:cielo,sol],cuerpo);
  }
  for(const s of [-1,1]){
    const a=alto(s,1), b=alto(s,-1), c=V(s*152,340,0), d=V(s*152,305,0);
    const e=V(s*152,245,152), f=V(s*152,245,-152), punta=V(700*s,380,0);
    paño([c,punta,a],[sol,pluma,cielo],ala,0);
    paño([b,punta,c],[gris,pluma,blanco],ala,1);
    paño([punta,d,e],[pluma,gris,blanco],ala);
    paño([punta,f,d],[blanco,cielo,gris],ala);
    paño([punta,e,a],[pluma,gris,cielo],ala,2);
    paño([punta,b,f],[blanco,cielo,gris],ala);
    paño([b,c,a],sol,ala);
  }
  const u=V(0,340,-160), v=V(0,880,-400), l=V(-75,280,-152), r=V(75,280,-152);
  paño([u,v,l],[sol,pluma,gris],cola,0);
  paño([r,v,u],[gris,pluma,sol],cola);
  paño([v,r,l],[pluma,gris,cielo],cola);
  paño([r,u,l],gris,cola);
  const h=V(0,650,450), pico=V(0,560,600), q=V(0,0,110);
  const sien=s=>V(s*7.297297,590,401.675676), a=s=>V(s*45,280,152), b=s=>V(s*45,190,152);
  for(const s of [-1,1]){
    paño([sien(s),a(s),b(s),h],[blanco,gris,cielo,pluma],cuello);
    paño([q,h,b(s)],[sol,pluma,s===1?cielo:blanco],cuello,0);
    paño([h,sien(s),pico],[pluma,gris,sol],cuello,2);
  }
  paño([sien(-1),sien(1),a(1),a(-1)],cielo,cuello);
  paño([b(1),q,b(-1)],gris,cuello);
  paño([sien(-1),sien(1),pico],[gris,gris,blanco],cuello);

  // Cuatro líneas de suspensión convergen en la argolla única.
  const metal = new T.MeshStandardMaterial({color:0xe0ad65,roughness:.53,metalness:.24});
  const anillo=new T.Mesh(new T.TorusGeometry(.016,.004,8,32),metal);
  raíz.add(anillo);
  const hilo = new T.MeshStandardMaterial({color:0xbe995c,roughness:.82});
  const cordón = new T.CylinderGeometry(.0015,.0015,1,6);
  const hilos = borde.map(p=>{
    const m=new T.Mesh(cordón,hilo);
    raíz.add(m);
    return {m,p:V(p.x*1000,300,p.z*1000)};
  });
  const vertical=V(0,1000,0), dif=new T.Vector3(), tope=new T.Vector3();
  return t=>{
    const elevación = curva(.58,1,t), largo=curva(.57,.78,t), aro=curva(.77,.93,t);
    tope.set(0,.30+.66*elevación,0);
    anillo.position.copy(tope).y+=.02;
    anillo.scale.setScalar(aro);
    anillo.visible=aro>0;
    for(const {m,p} of hilos){
      m.visible=largo>0;
      dif.subVectors(tope,p);
      m.position.copy(p).lerp(tope,.5*largo);
      m.scale.y=dif.length()*largo;
      m.quaternion.setFromUnitVectors(vertical,dif.normalize());
    }
  };
}
