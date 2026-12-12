/*
 * Dos maquetas de lectura. El perfil parte de SE01 y el abanico de CP03.
 * La trama, el gesto de la figura y el paso entre estados son interpretaciones
 * de la bitácora. Las revisiones de taller conservan sus propias advertencias.
 */
const PI = Math.PI, TAU = 2*PI, {sin, cos, pow, abs, exp} = Math;
const saturar = x => Math.min(1, Math.max(0,x));

export function luz(T,id) {
  const raiz = new T.Group();
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const mate = (color,props) => new T.MeshStandardMaterial({color,roughness:.81,...props});
  function pieza(padre,nombre,geo,mat,x=0,y=0,z=0) {
    const m = new T.Mesh(geo,mat);
    m.name = nombre;
    m.position.set(x,y,z);
    padre.add(m);
    return m;
  }
  function paño(nx,ny) {
    const geo = new T.PlaneGeometry(1,1,nx,ny);
    // Una misma malla para todos los estados, de abajo hacia arriba.
    const {uv} = geo.attributes;
    for (let j=0; j<=ny; j++) for (let i=0; i<=nx; i++) uv.setXY(j*(nx+1)+i,i/nx,j/ny);
    const indice = geo.index.array;
    for(let k=0;k<indice.length;k+=3) {
      const b=indice[k+1]; indice[k+1]=indice[k+2]; indice[k+2]=b;
    }
    return geo;
  }
  // Los nudos y las motas se dibujan en un lote por material, también en móvil.
  // Se mantienen separadas todas las piezas que se mueven independientemente.
  function agrupar(padre,material) {
    const lista=padre.children.filter(h=>h.material===material);
    if(lista.length<2)return;
    const g=new T.BufferGeometry();
    const vertices=lista.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
    const indices=lista.reduce((n,o)=>n+(o.geometry.index||o.geometry.attributes.position).count,0);
    const p=new Float32Array(vertices*3),norm=new Float32Array(vertices*3);
    const ix=new Uint16Array(indices),q=V(0,0,0),matriz=new T.Matrix3();
    let base=0,k=0;
    const antiguas=new Set();
    for(const objeto of lista){
      objeto.updateMatrix();
      matriz.getNormalMatrix(objeto.matrix);
      const {index,attributes:{position,normal}}=objeto.geometry;
      for(let i=0;i<position.count;i++){
        q.fromBufferAttribute(position,i).applyMatrix4(objeto.matrix).toArray(p,3*(i+base));
        q.fromBufferAttribute(normal,i).applyNormalMatrix(matriz).toArray(norm,3*(i+base));
      }
      for(let i=0;i<(index||position).count;i++)ix[k++]=base+(index?index.getX(i):i);
      base+=position.count;
      antiguas.add(objeto.geometry);
      padre.remove(objeto);
    }
    for(const vieja of antiguas)vieja.dispose();
    g.setIndex(new T.BufferAttribute(ix,1));
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('normal',new T.BufferAttribute(norm,3));
    pieza(padre,lista[0].name,g,material).renderOrder=lista[0].renderOrder;
  }
  if(id==='semilla') uchuva();
  else if(id==='colas') abanico();
  else throw new RangeError('Esta maqueta corresponde a la semilla o a las colas de pavo.');
  raiz.userData.actualizar(1);
  return raiz;

  function uchuva() {
    raiz.name='Semilla · de la armadura a la luz';
    // Coordenadas del estudio de perfil SE01, llevadas a metros.
    const perfil = new T.CatmullRomCurve3([
      [0,60],[1.2,57],[4,50.5],[7.5,43.5],[11.3,36.5],[14.3,29],[16.5,21],
      [17.5,13],[16.8,7],[14,2.8],[10,.6],[6.5,.3],[4,1],[2,2.5]
    ].reverse().map(([r,y])=>V(r*.01,y*.01,0)));
    const nx=160, ny=76, perfiles=perfil.getSpacedPoints(ny);
    const armazon = mate(0xffcd83,{metalness:.27,roughness:.5,emissive:0x542208});
    const juntas = mate(0xc2824d,{metalness:.3,emissive:0x401800});
    const aros = mate(0xf2bf8e,{transparent:true,depthWrite:false,emissive:0x442312});
    function punto(p,a,piel) {
      const pliegue = piel ? pow(cos(5*a),2) : 0;
      const irregular = sin(a*37+p.y*53)*.004 + sin(21*a-32*p.y)*.005 + sin(12*a+29*p.y)*.015;
      const r = p.x * (1+irregular*pliegue-.045*pliegue+.008*cos(5*a+p.y*9));
      const theta = a+.083*sin(10*p.y)+.014*cos(37*p.y+2*a);
      return V(r*sin(theta),p.y-.0026*pliegue*sin(PI*p.y/.6),r*cos(theta));
    }
    const eslabon = new T.SphereGeometry(1,10,7);
    for(let i=0; i<10; i++) {
      const a=TAU*(i+.5)/10;
      const costilla = new T.CatmullRomCurve3(perfiles.map(p=>punto(p,a,false)));
      pieza(raiz,'Nervadura',new T.TubeGeometry(costilla,64,.0019,6,false),armazon);
      // Nudos de la costura bajo el recubrimiento.
      for(const k of [5,24,42,55]) {
        const q=punto(perfiles[k],a,false);
        const b=pieza(raiz,'Atadura',eslabon,juntas,q.x,q.y,q.z);
        b.scale.set(.00285,.0063,.00285);
        b.quaternion.setFromUnitVectors(V(0,1,0),costilla.getTangentAt(k/ny));
      }
    }
    for(const [h,r] of [[.025,.020],[.365,.113]]) {
      const aro=pieza(raiz,'Aro interior',new T.TorusGeometry(r,.00165,7,84),aros,0,h,0);
      aro.rotation.x=PI/2;
    }
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      const pliegue = [[.02,.025],[.036,.048],[.056,.084],[.072,.094],[.076,.084],[.07,.076]];
      const pts=pliegue.map(([r,y])=>V(r*sin(a),y,r*cos(a)));
      pieza(raiz,'Raíz interior',new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.0016,6),aros);
    }
    // Una luz contenida. La esfera no ilumina otras piezas de la escena.
    const interior=mate(0xfcdd97,{emissive:0xffaa41,roughness:.96});
    pieza(raiz,'Orbe',new T.SphereGeometry(.1,40,24),interior,0,.185,0);
    const fibra=papel();
    const membrana = new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,map:fibra
    });
    const geo = paño(nx,ny);
    const tintas = new T.BufferAttribute(new Float32Array((nx+1)*(ny+1)*3),3);
    geo.setAttribute('color',tintas);
    const sombras=new T.Color(0x77462b), medios=new T.Color(0xe89446), llama=new T.Color(0xffdf89);
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
      const a=TAU*i/nx,k=j*(nx+1)+i,p=perfiles[j],q=punto(p,a,true);
      geo.attributes.position.setXYZ(k,q.x,q.y,q.z);
      const altura = (p.y-.189)/.205;
      const luz = exp(-altura*altura)*(1-.14*pow(cos(3*a+19*p.y),2));
      const tinta = sombras.clone().lerp(medios,Math.sqrt(luz)).lerp(llama,pow(luz,2.1));
      const nervio = pow(abs(sin(5*a)),9);
      const veta = 1-.52*nervio+.037*sin(17*a+p.y*19)+.026*cos(40*a-29*p.y);
      tinta.multiplyScalar(veta);
      tintas.setXYZ(k,tinta.r,tinta.g,tinta.b);
    }
    geo.computeVertexNormals();
    const piel = pieza(raiz,'Velo de fibra',geo,membrana);
    piel.renderOrder=2;
    // Los pequeños puntos de luz siguen la superficie en vez de flotar en pantalla.
    const chispa = new T.MeshBasicMaterial({color:0xfffac0,transparent:true,depthWrite:false});
    const granos = new T.IcosahedronGeometry(1,0);
    for(let i=0;i<42;i++){
      const a=i*2.39996323, j=18+(i*19)%24;
      const q=punto(perfiles[j],a,true);
      q.x*=1.005; q.z*=1.005;
      const b=pieza(raiz,'Luz entre las fibras',granos,chispa,q.x,q.y,q.z);
      const r=.00054+.00115*pow(.5+.5*cos(i*17),4);
      b.scale.set(r,r*1.5,r);
      // Las chispas del reverso se atenúan detrás de la piel.
      b.renderOrder=1;
    }
    for(const mat of [armazon,juntas,aros,chispa])agrupar(raiz,mat);
    const hilo=new T.Color(0xd9ecfd), quemado=new T.Color(0x5a2922);
    raiz.userData.actualizar = t => {
      t=saturar(t);
      membrana.opacity=.87*t;
      piel.visible = t>.001;
      aros.opacity=1-.92*t;
      interior.emissiveIntensity=.05+1.64*t;
      armazon.color.copy(hilo).lerp(quemado,Math.sqrt(t));
      armazon.emissiveIntensity=.5-.29*t;
      juntas.color.copy(hilo).lerp(quemado,t);
      chispa.opacity=t*t;
    };
  }

  // Fibras cortas, motas y filamentos en una textura repetible sin descargas.
  function papel() {
    const w=512,h=384, datos=new Uint8Array(w*h*4);
    let semilla=27;
    const azar=()=>((semilla=Math.imul(1664525,semilla)+1013904223>>>0)/4294967296);
    for(let k=0;k<datos.length;k+=4){
      const v=azar()<.006 ? 73 : 200+55*azar();
      datos[k]=datos[k+1]=datos[k+2]=v;
      datos[k+3]=255;
    }
    for(let i=0;i<4200;i++){
      let x=azar()*w,y=azar()*h,a=azar()*PI;
      const n=4+azar()*21, s=.7+azar()*.28;
      for(let j=0;j<n;j++){
        const k=(Math.floor(y+h)%h*w + Math.floor(x+w)%w)*4;
        datos[k]=datos[k+1]=datos[k+2]=Math.round(datos[k]*s);
        x+=cos(a); y+=sin(a); a+=(azar()-.5)*.57;
      }
    }
    const mapa=new T.DataTexture(datos,w,h);
    mapa.wrapS=T.RepeatWrapping;
    mapa.generateMipmaps=true;
    mapa.magFilter=T.LinearFilter;
    mapa.minFilter=T.LinearMipmapLinearFilter;
    mapa.needsUpdate=true;
    return mapa;
  }

  function abanico() {
    raiz.name='Colas de pavo · orquídea lavanda';
    const elevar = interprete();
    const nx=108,ny=36;
    const tela=paño(nx,ny), pos=tela.attributes.position;
    const {uv}=tela.attributes;
    const tono = new T.BufferAttribute(new Float32Array(pos.count*3),3);
    tela.setAttribute('color',tono);
    const gasa = mate(0xe9a5fc,{
      vertexColors:true,side:T.DoubleSide,roughness:1,transparent:true,
      opacity:.90,depthWrite:false,emissive:0x702887,emissiveIntensity:.18
    });
    const ala=pieza(raiz,'Gasa de orquídea · CP01',tela,gasa);
    ala.renderOrder=1;
    if(typeof document!=='undefined') {
      // Miniatura de la sublimación, ya presente en el Taller de Objetos.
      let activa=true;
      gasa.addEventListener('dispose',()=>{activa=false});
      new T.TextureLoader().load('colas-de-pavo/artes-preview/CP01.webp',mapa=>{
        if(!activa){mapa.dispose();return}
        mapa.colorSpace=T.SRGBColorSpace;
        mapa.anisotropy=4;
        gasa.color.set(0xffffff);
        gasa.emissive.set(0xffffff);
        gasa.emissiveIntensity=.28;
        gasa.map=gasa.emissiveMap=mapa;
        gasa.needsUpdate=true;
        raiz.userData.invalidar?.();
      },undefined,()=>raiz.userData.invalidar?.());
    }
    // Apertura CP03, con seis varas curvas y dos bordes libres.
    // La envolvente angular del estudio de reposo se conserva en el paso final.
    const origen=1.05, espalda=-.177, radio=4.75, ancho=2.4;
    const eje=1/(ancho*ancho)-1/(radio*radio);
    const venas=[];
    const sombra=mate(0x673758,{emissive:0x36142f,roughness:.67});
    const borde=mate(0xcc8db5,{emissive:0x70245c,roughness:.76});
    const perfiles=[];
    for(let i=0;i<=nx;i++){
      const u=i/nx,a=(u-.5)*PI*.5, ca=cos(a),sa=sin(a);
      const r=1/Math.sqrt(sa*sa*eje+ca*ca/(radio*radio));
      const libre=pow(cos(6*PI*u),2);
      const punta=.25*pow(Math.max(0,1-abs(a)*24/PI),1.3);
      const fila={u,a,r,libre,punta};
      perfiles.push(fila);
      const vara=(i-9)%18===0;
      if(vara||i===0||i===nx){
        const m=pieza(raiz,vara?'Vena curva':'Dobladillo',
           new T.CylinderGeometry(1,1,1,6,ny,true),vara?sombra:borde);
        m.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
        venas.push({m,i,grosor:vara?.012:.008});
      }
      for(let j=0;j<=ny;j++){
        const v=j/ny,k=j*(nx+1)+i;
        // La sublimación nace en la cintura. No se repite entre las varas.
        uv.setXY(k,.5+sa*r*v/(ancho*2), (ca*r+punta)*v/5);
        const s=.66+.32*libre+.06*sin(33*a+5*v)*libre;
        tono.setXYZ(k,s*.99,s*.94,s);
      }
    }
    pos.setUsage(T.DynamicDrawUsage);
    // Modelar los tubos sobre las mismas coordenadas que sostienen la gasa.
    function curvar({m,i,grosor}) {
      const g=m.geometry, puntos=g.attributes.position;
      for(let j=0;j<=ny;j++){
        const k=j*(nx+1)+i, x=pos.getX(k), y=pos.getY(k), z=pos.getZ(k);
        const l=j===ny?k:k+nx+1, h=j===0?k:k-nx-1;
        const ang=Math.atan2(pos.getX(l)-pos.getX(h),pos.getY(l)-pos.getY(h));
        const c=cos(ang),s=sin(ang);
        for(let m=0;m<=6;m++){
          const a=m*TAU/6,q=(ny-j)*7+m;
          const dx=sin(a)*grosor,dz=cos(a)*grosor;
          puntos.setXYZ(q,x+dx*c,y-dx*s,z+dz);
        }
      }
      puntos.needsUpdate=true;
      g.computeVertexNormals();
      g.computeBoundingBox();
      g.computeBoundingSphere();
    }
    let anterior=-1;
    raiz.userData.actualizar=t=>{
      t=saturar(t);
      if(t===anterior)return;
      anterior=t;
      elevar(t);
      const ang=.035+.965*t, contra=Math.sqrt(1-t*t);
      for(let i=0;i<=nx;i++){
        const {u,a,r,libre,punta}=perfiles[i];
        const c=cos(a*ang), s=sin(a*ang),fase=TAU*u*6;
        const peso=libre*sin(PI*u)*abs(sin(TAU*u));
        for(let j=0;j<=ny;j++){
          const v=j/ny, v2=v*v;
          const mod=libre*v2;
          // El paño suelto se levanta entre nervaduras. En reposo conserva
          // pequeños pliegues irregulares y una caída hacia la espalda.
          const arruga=sin(fase*2+3.1*v+1.4*t)+.36*sin(fase*4+v*8);
          const vuelo=mod*t*(.16+.11*sin(4*a+2*v+1.1)+.072*arruga);
          const pliegue=contra*v*(.23*libre+.096*sin(fase*2));
          const largo=v*(r+punta)-.063*peso*v2*t*(1+sin(5*a+3*v));
          const x=s*largo-.083*peso*v2*t*sin(5*v+3*u);
          const y=origen+c*largo+.035*peso*v2*t*arruga;
          const z=espalda-.35*v2-vuelo-pliegue+.031*(u-.5);
          pos.setXYZ(j*(nx+1)+i,x,y,z);
        }
      }
      pos.needsUpdate=true;
      tela.computeVertexNormals();
      tela.computeBoundingBox();
      tela.computeBoundingSphere();
      for(const v of venas)curvar(v);
    };
  }

  function interprete() {
    const cuerpo = new T.Group();
    cuerpo.name='Intérprete en ensayo';
    raiz.add(cuerpo);
    const piel=mate(0xc07955,{emissive:0x361708});
    const pelo=mate(0x32202b,{emissive:0x1b1012});
    const blusa=mate(0x46556e,{emissive:0x202334});
    const pantalon=mate(0x364264,{emissive:0x20263f});
    const zapato=mate(0x343049,{emissive:0x19192a});
    const cinta=mate(0x955379,{emissive:0x3f1834});
    const metal=mate(0xd4ac79,{metalness:.28,emissive:0x442411});
    const unidad=new T.SphereGeometry(1,16,12);
    function ovoide(padre,mat,nombre,x,y,z,sx,sy,sz){
      const q=pieza(padre,nombre,unidad,mat,x,y,z);
      q.scale.set(sx,sy,sz);
      return q;
    }
    // Secciones elípticas a lo largo de cada segmento de la silueta.
    function volumen(padre,mat,nombre,centros) {
      const n=14, pts=centros.map(([x,y,z])=>V(x,y,z));
      const g=new T.BufferGeometry(),p=[],idx=[];
      for(let j=0;j<pts.length;j++){
        const tang=pts[Math.min(pts.length-1,j+1)].clone().sub(pts[Math.max(j-1,0)]).normalize();
        const a=tang.clone().cross(V(0,0,1)).normalize();
        const b=tang.clone().cross(a);
        for(let i=0;i<n;i++){
          const ang=TAU*i/n;
          const pos=pts[j].clone().addScaledVector(a,centros[j][3]*cos(ang))
                                .addScaledVector(b,centros[j][4]*sin(ang));
          p.push(pos.x,pos.y,pos.z);
          if(j){
            const k=(j-1)*n+i, l=(j-1)*n+(i+1)%n;
            idx.push(k,l,k+n,l,l+n,k+n);
          }
        }
      }
      const fin=(pts.length-1)*n;
      for(let i=1;i<n-1;i++)idx.push(0,i+1,i,fin,fin+i,fin+i+1);
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return pieza(padre,nombre,g,mat);
    }
    // Una pierna sostiene el peso. La otra apunta al costado, sobre la punta.
    volumen(cuerpo,pantalon,'Pierna de apoyo',[
      [-.093,.943,0,.1,.111],[-.106,.812,.006,.098,.099],
      [-.112,.646,.009,.082,.088],[-.14,.491,.063,.073,.076],
      [-.148,.421,.054,.081,.087],[-.155,.236,.021,.067,.071],
      [-.17,.112,.011,.076,.076],[-.17,.079,.011,.069,.069]]);
    volumen(cuerpo,pantalon,'Pierna en movimiento',[
      [.083,.946,0,.097,.112],[.147,.815,.02,.101,.097],
      [.238,.665,.044,.082,.086],[.333,.517,.078,.073,.078],
      [.378,.416,.051,.078,.082],[.466,.265,.012,.071,.071],
      [.50,.201,.002,.078,.076],[.53,.161,-.01,.063,.065]]);
    const apoyo=ovoide(cuerpo,zapato,'Pie de apoyo',-.193,.052,.06,.061,.05,.128);
    apoyo.rotation.y=-.56;
    const punta=ovoide(cuerpo,zapato,'Media punta',.569,.108,.018,.052,.134,.053);
    punta.rotation.z=.67;
    punta.rotation.x=-.19;
    volumen(cuerpo,blusa,'Tronco',[
      [0,.85,-.012,.162,.108],[0,.94,-.01,.179,.121],[.004,1.05,-.013,.138,.109],
      [.035,1.197,-.005,.153,.11],[.049,1.312,0,.184,.119],
      [.048,1.38,-.009,.201,.094],[.055,1.42,-.011,.151,.081],
      [.06,1.445,-.008,.073,.059]]);
    volumen(cuerpo,cinta,'Faja',[[.001,1.016,-.012,.156,.116],[.004,1.075,-.011,.147,.114]]);
    ovoide(cuerpo,metal,'Anclaje',0,1.05,-.15,.069,.073,.058);
    ovoide(cuerpo,pelo,'Cierre',0,1.05,-.196,.033,.033,.016);
    volumen(cuerpo,piel,'Cuello',[[.055,1.407,-.012,.056,.055],[.067,1.532,.001,.046,.049]]);
    const cabeza=new T.Group();
    cabeza.position.set(.07,1.583,.006);
    cabeza.rotation.set(-.31,.55,-.1);
    cuerpo.add(cabeza);
    ovoide(cabeza,piel,'Rostro',0,0,.007,.088,.118,.093);
    ovoide(cabeza,piel,'Mentón',0,-.064,.043,.058,.051,.051);
    ovoide(cabeza,piel,'Nariz',0,-.011,.096,.016,.023,.017);
    ovoide(cabeza,pelo,'Cabello',0,.039,-.027,.097,.098,.103);
    ovoide(cabeza,pelo,'Recogido',0,.107,-.106,.055,.05,.051);
    const brazos=[];
    for(const s of [-1,1]){
      ovoide(cabeza,piel,'Oreja',s*.083,-.015,-.003,.017,.028,.018);
      const ceja=ovoide(cabeza,pelo,'Ceja',s*.038,.017,.088,.02,.003,.005);
      ceja.rotation.y=s*.42;
      const ojo=ovoide(cabeza,pelo,'Párpado',s*.036,.002,.092,.014,.003,.004);
      ojo.rotation.y=s*.39;
      ojo.rotation.z=s*.1;
      const brazo=new T.Group();
      cuerpo.add(brazo);
      brazo.position.set(.048+s*.166,1.361+s*.026,-.007);
      brazos.push(brazo);
      volumen(brazo,blusa,'Manga',[
        [-s*.048,0,0,.055,.062],[.024*s,0,0,.074,.074],
        [.144*s,-.023,.013,.059,.063],[s*.209,-.039,.019,.062,.064]]);
      volumen(brazo,piel,'Brazo',[
        [.188*s,-.035,.018,.049,.05],[.299*s,-.053,.034,.042,.042],
        [.334*s,-.051,.043,.045,.042],[.415*s,-.018,.069,.039,.041],
        [.544*s,.061,.105,.023,.026]]);
      const mano=ovoide(brazo,piel,'Mano',.585*s,.08,.107,.066,.028,.033);
      mano.rotation.z=.41*s;
      for(let d=0;d<4;d++){
        const dedo=ovoide(brazo,piel,'Dedos',s*(.645-.005*abs(2-d)),.112+.009*(2-d),.089+d*.013,
          .031-.004*abs(2-d),.007,.007);
        dedo.rotation.z=s*(.44+(2-d)*.11);
      }
      const pulgar=ovoide(brazo,piel,'Pulgar',s*.591,.116,.126,.011,.027,.012);
      pulgar.rotation.z=-s*.24;
    }
    return t=>{
      brazos[0].rotation.z=1.18-1.24*t;
      brazos[1].rotation.z=-1.11+1.71*t;
      cabeza.rotation.x=-.09-.24*t;
      cabeza.rotation.y=.18+.4*t;
    };
  }
}

