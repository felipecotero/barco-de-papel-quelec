// Coda gráfica de la Bitácora. Cinco paños, dos hojas de bore y una luz.
// La apertura cuenta un gesto de la obra. No representa el mecanismo del taller.
const {PI, sin, cos, abs, pow, min, max, sqrt, exp} = Math;
const vuelta = 2*PI;
const limitar = x=>min(1,max(0,x));
const fundir = (a,b,t)=>a+(b-a)*t;
const paso = (a,b,t)=>{const u=limitar((t-a)/(b-a));return u*u*(3-2*u)};
const mezclar = (a,b,t)=>a.map((x,i)=>fundir(x,b[i],t));
const papel = [255,239,196];

// Tinta sobre papel. El moteado nace en el centro y se dispersa hacia las puntas.
// Se pinta una vez por material, sin imágenes suplementarias ni lienzo HTML.
function estampa(T, tipo, tono){
  const W=192,H=256, pixels=new Uint8Array(W*H*4);
  const bore=tipo==='bore', cobre=tipo==='cobre', labio=tipo==='labelo';
  const fondo=bore?[22,99,96]:cobre?mezclar([247,131,53],tono,.25):
    labio?mezclar([205,25,97],tono,.56):mezclar(tono,papel,.62);
  const tinta=bore?[11,29,65]:cobre?[101,28,25]:labio?[97,8,65]:mezclar(tono,[106,12,91],.63);
  let seed=1701;
  function ruido(){seed=seed*16807%2147483647;return seed/2147483647}
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=2*i/(W-1)-1, u=j/(H-1), d=abs(x), k=(j*W+i)*4;
    const a=7*x+12*u+.9*sin(11*x-2*u), b=13*x-7*u+.5*cos(16*u);
    const agua=sin(a)*cos(b)*.06+sin(a*3.12+b)*.035+sin(a*6.3)*sin(5.8*b)*.043;
    const linea=bore?u*6-.81*d+.32*d*d+.033*min(1,d*4)*sin(u*22+2*x):
      x*(5.1+1.75*u)+.127*sin(u*7-x*5.7)+.022*sin(x*30+u*23);
    const nervio=exp(-115*sin(PI*linea)**2);
    const pluma=exp(-55*sin(PI*linea*3.25+u)**2);
    const relieve=paso(.20,.90,u)*.14+agua+.087*(ruido()-.5);
    const luz=bore?.84*exp(-550*x*x)+.48*nervio+.11*pluma:
       .20*exp(-430*x*x)+.065*pluma+.68*paso(.969,1,d)+.28*paso(.98,1,u);
    const sombra=(1-u)**3*(labio?.67:.44)+.20*d**3+(!bore?.30*nervio:0);
    for(let c=0;c<3;c++){
      let base=fundir(fondo[c],tinta[c],sombra);
      if(!bore&&!cobre&&!labio) base=fundir(base,tono[c],.46*paso(.5,.94,u));
      pixels[k+c]=max(0,min(255,fundir(base,papel[c],min(1,luz))+relieve*160));
    }
    pixels[k+3]=255;
  }
  if(!bore && !cobre){
    const n=labio?6:12;
    for(let h=-n;h<=n;h++){
      const s=h/n;
      for(let u=.08+ruido()*.07;u<(labio?.61:.96);u+=.024+ruido()*.042){
        if(ruido() < .12 + .31*u)continue;
        const x0=W*(.5+.44*s*(.79+.18*u)+.018*sin(7*u+h)+.011*(ruido()-.5));
        const y0=H*u,r=(1.8+4*ruido())*(1.26-u)*(labio?.70:1),a=ruido()*7;
        for(let y=max(0,Math.floor(y0-2*r));y<=min(H-1,y0+2*r);y++)
          for(let x=max(0,Math.floor(x0-2*r));x<=min(W-1,x0+2*r);x++){
            const dy=(y-y0)/r,dx=(x-x0)/r-s*.19*dy;
            const d=sqrt(dx*dx+dy*dy*.72)+.06*sin(8*dy+a)*cos(3*dx)+.05*ruido();
            const fuerza=paso(1.29,.58,d)*(.89+.085*sin(7*dx));
            const k=(W*y+x)*4;
            for(let c=0;c<3;c++)pixels[k+c]=fundir(pixels[k+c],labio?papel[c]:tinta[c],fuerza);
          }
      }
    }
  }
  const map=new T.DataTexture(pixels,W,H);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return new T.MeshStandardMaterial({map,roughness:.87,emissiveMap:map,emissive:0xffffff,
    emissiveIntensity:bore?.13:.22,side:T.DoubleSide});
}

export function flor(T,color='#ff806a'){
  const raiz=new T.Group();
  raiz.name='La flor de Quelec';
  const tinta=new T.Color(color).convertLinearToSRGB();
  const tono=[tinta.r,tinta.g,tinta.b].map(x=>x*255);
  const anadir=(padre,obj,nombre)=>{obj.name=nombre;padre.add(obj);return obj};
  const rama=(padre,nombre)=>anadir(padre,new T.Group(),nombre);
  const malla=(padre,geo,mat,nombre)=>anadir(padre,new T.Mesh(geo,mat),nombre);
  const material=(color,emissive=0)=>new T.MeshStandardMaterial({color,emissive,roughness:.76,side:T.DoubleSide});
  const destello=new T.MeshBasicMaterial({color:0xfff5b1,side:T.DoubleSide});
  const miel=material(0xffb044,0xae4e0b);
  const oro=miel.clone();
  oro.vertexColors=true;
  const agua=material(0x26665b,0x041e1e);
  const hilo=material(0xbdd992,0x20270f);
  const uva=material(0x9b2753,0x340820);
  const esfera=new T.SphereGeometry(1,22,15);
  function gota(padre,nombre,mat,x,y,z,a,b,c){
    const obj=malla(padre,esfera,mat,nombre);
    obj.position.set(x,y,z);obj.scale.set(a,b,c);
    return obj;
  }
  // Todos los paños usan la misma cuadrícula de principio a fin.
  function tela(padre,nombre,mat,nx,ny){
    const geo=new T.PlaneGeometry(1,1,nx,ny);
    const {position,uv}=geo.attributes;
    position.setUsage(T.DynamicDrawUsage);
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)uv.setXY(j*(nx+1)+i,i/nx,j/ny);
    const obj=malla(padre,geo,mat,nombre);
    obj.frustumCulled=false;
    return {obj,xy:(i,j,x,y,z)=>position.setXYZ(j*(nx+1)+i,x,y,z),fin(){
      position.needsUpdate=true;
      geo.computeVertexNormals();
      geo.boundingSphere=geo.boundingBox=null;
    }};
  }

  // La luz queda en la raíz cuando se separan las cinco valvas de la semilla.
  const origen=rama(raiz,'La semilla en el presente');
  const corazon=gota(origen,'Luz de la semilla',destello,0,.53,0,.38,.48,.38);
  const caras=Array.from({length:5},(_,i)=>{
    const piel=tela(origen,'Valva de la semilla',oro,14,22);
    piel.obj.rotation.y=i*vuelta/5+.31;
    const col=new T.BufferAttribute(new Float32Array(15*23*3),3);
    for(let j=0;j<=22;j++)for(let k=0;k<=14;k++){
      const a=k/7-1,b=j/22,l=.15+.69*b-.14*cos(9*a+1.2*b)+.25*abs(a)**10;
      col.setXYZ(j*15+k,.53+l,.18+.88*l,.055+.63*l);
    }
    piel.obj.geometry.setAttribute('color',col);
    return piel;
  });
  function abrirSemilla(g){
    corazon.position.y=.53-.33*g;
    corazon.scale.set(.38-.18*g,.48-.32*g,.38-.18*g);
    for(const f of caras){
      for(let j=0;j<=22;j++){
        const v=j/22,r=.46*pow(max(.001,sin(PI*pow(v,.72))),.98)+.016;
        for(let i=0;i<=14;i++){
          const u=i/7-1,a=.58*u,h=.016*cos(8*u+v*5);
          const x=fundir(r*sin(a),u*(.02+.25*pow(max(0,sin(PI*v)),.7)),g);
          const y=fundir(v*1.19,.15+.25*v-.095*sin(v*PI)+.085*u*u,g);
          const z=fundir(r*(cos(a)+h),.07+.76*sin(1.55*v)+h,g);
          f.xy(i,j,x,y,z);
        }
      }
      f.fin();
    }
  }

  // Seis aros dibujan las secciones de una manga de fibras.
  const tronco=rama(raiz,'Tallo de fibras');
  const perfil=(u,a)=>{
    const r=.164+.105*(1-u)**5+.036*cos(vuelta*u*5)+.009*sin(15*a+u*3.1)+.006*sin(7*a-u*5);
    return new T.Vector3(.075*sin(vuelta*u)+r*sin(a),u,.046*sin(PI*u)+r*cos(a)*.89);
  };
  const tallo=tela(tronco,'Manga',agua,64,55);
  const verdes=new T.BufferAttribute(new Float32Array(65*56*3),3);
  for(let j=0;j<=55;j++)for(let i=0;i<=64;i++){
    const u=j/55,a=vuelta*i/64,p=perfil(u,a);
    tallo.xy(i,j,p.x,p.y,p.z);
    const k=.95+.24*sin(a*17+u*5)+.19*cos(a*11-u*7)+.3*sin(vuelta*u*5);
    verdes.setXYZ(j*65+i,k*1.5,k,k*.92);
  }
  tallo.obj.geometry.setAttribute('color',verdes);agua.vertexColors=true;
  tallo.fin();
  const aro=material(0x9dcc8f,0x122219);
  const punta=rama(raiz,'El primer brote');
  gota(punta,'Ápice',hilo,0,.10,0,.186,.27,.18);
  for(const lado of [-1,1]){
    const brizna=gota(punta,'Brote de hoja',aro,lado*.128,.13,0,.075,.31,.119);
    brizna.rotation.z=-lado*.49;
  }
  gota(punta,'Punto de luz',destello,0,.32,0,.065,.113,.065);
  for(let j=0;j<=5;j++){
    const pts=Array.from({length:48},(_,i)=>perfil(j/5,vuelta*i/48));
    const curva=new T.CatmullRomCurve3(pts,true);
    malla(tronco,new T.TubeGeometry(curva,64,.0055,5,true),aro,'Aro textil');
  }
  const bore=estampa(T,'bore',tono);
  const hojas=[-1,1].map((lado,k)=>{
    const obj=rama(raiz,k?'Hoja de bore menor':'Hoja de bore mayor');
    const hoja=tela(obj,'Bore',bore,24,36);
    const L=k?1.18:1.47;
    for(let j=0;j<=36;j++)for(let i=0;i<=24;i++){
      const s=j/36,u=i/12-1;
      const w=.38*pow(max(.0001,sin(PI*pow(s,.70))),.76);
      const a=.045*cos(8*u+7*s)*u*u*sin(PI*s);
      const x=L*(.80*s+.23*sin(s*2.2))-.05*u*u;
      const y=.29*sin(PI*s)-.56*s*s + u*w-.09*abs(u)**2+a;
      const z=.32*sin(PI*s*.8)+.19*s+.14*u*w-.14*abs(u)*sin(PI*s)+a;
      hoja.xy(i,j,x,y,z);
    }
    hoja.fin();
    obj.scale.x=lado;
    return obj;
  });

  // El eje acompaña el capullo hacia arriba. Al abrirse, la flor mira a la plaza.
  const flor=rama(raiz,'La flor se inclina hacia la plaza');
  const pintas=estampa(T,'pintas',tono), cobre=estampa(T,'cobre',tono), labio=estampa(T,'labelo',tono);
  const N=32,M=40;
  // Ángulo, largo, semiancho, profundidad y orden de apertura.
  const petalos=[
    [ 54,2.14,.94,.18,.12,pintas,'Pétalo moteado izquierdo'],
    [117,2.02,.62,-.12,0,cobre,'Sépalo cobrizo izquierdo'],
    [179,1.57,.76,.42,.20,labio,'Labelo'],
    [260,2.18,.96,.22,.09,pintas,'Pétalo moteado derecho'],
    [331,1.96,.62,-.10,.03,cobre,'Sépalo cobrizo derecho']
  ].map(([a,L,w,z,delay,mat,name],k)=>{
    const p=tela(flor,name,mat,N,M);
    const estria=new T.BufferAttribute(new Float32Array((N+1)*(M+1)*3),3);
    for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
      const s=j/M,x=2*i/N-1;
      const v=.70+.25*s+.06*sin(17*x+s*3.2)+.055*sin(9*x-s*3.7)+.13*(1-x*x);
      estria.setXYZ(j*(N+1)+i,v,v,v);
    }
    p.obj.geometry.setAttribute('color',estria);mat.vertexColors=true;
    return (t)=>{
      const u=paso(delay,1,t);
      p.obj.rotation.z=fundir(36+72*k,a,u)*PI/180;
      const largo=fundir(1.77,L,u);
      let r=.053, h=k*.009;
      for(let j=0;j<=M;j++){
        const s=j/M;
        if(j>0){
          const m=s-.5/M;
          // Primero se endereza la punta, después la raíz se abre hacia fuera.
          const cerrado=PI*(m+.046*sin(vuelta*m));
          const arriba=fundir(cerrado,PI*.484,paso(.0,.50,u+.08*m));
          const abierto=z+.28*cos(PI*m)+.19*sin(vuelta*m+.58*k)-.19*m*m;
          const phi=fundir(arriba,abierto,paso(.13,1,u-.075*m*(1-u)));
          r+=largo/M*cos(phi); h+=largo/M*sin(phi);
        }
        const sil=pow(max(.00001,sin(PI*pow(s,k===2?1.35:1.15))),k===2?.52:.68);
        const ancho=w*sil+.017;
        for(let i=0;i<=N;i++){
          const x=i*2/N-1,a=x*(.645+.035*(k%2)),b=x*x;
          const f=sin(PI*s);
          const pliegue=sin(13.5*x+3*s+.48*k)*.019+sin(23*x-7*s)*.009;
          const rizo=(sin(15*s+7*x+k)+.65*cos(22*s-11*x))*(k===2?.086:.049)*(b*b+.40*s*s)*f;
          const borde=.09*x*sin(5*s+k)*f+.042*b*cos(9*s+k)*f;
          const nervio=(.11*abs(x)+.098*b+.13*b*b)*f;
          const px=fundir(r*sin(a),ancho*x+.072*sin(PI*s)*sin(4*s+k),u);
          const py=fundir(r*cos(a),r+borde+.72*rizo,u);
          const pz=h+u*(nervio+pliegue*f+rizo+.074*x*sin(PI*s+k)*f+(k===2?.25*b*f:0));
          p.xy(i,j,px,py,pz);
        }
      }
      p.fin();
    };
  });

  // Una columna de luz entre dos pliegues de la garganta de la orquídea.
  const nucleo=rama(flor,'La luz en el centro');
  gota(nucleo,'Garganta',uva,0,0,.08,.41,.34,.22);
  gota(nucleo,'Cáliz de luz',miel,0,-.03,.24,.31,.27,.22);
  gota(nucleo,'Centro luminoso',destello,0,.02,.42,.175,.15,.086);
  for(const lado of [-1,1]){
    const c=new T.CatmullRomCurve3([[.02,-.09,.25],[.28,-.06,.34],[.31,-.18,.48],[.17,-.32,.54],[.10,-.29,.56]].map(
      ([x,y,z])=>new T.Vector3(lado*x,y,z)
    ));
    malla(nucleo,new T.TubeGeometry(c,24,.040,9),miel,'Pliegue de la garganta');
    const rama=new T.CatmullRomCurve3([[.02,.0,.32],[.05,.15,.45],[.105,.21,.46],[.14,.24,.43]].map(
      ([x,y,z])=>new T.Vector3(lado*x,y,z)
    ));
    malla(nucleo,new T.TubeGeometry(rama,15,.021,7),hilo,'Columna');
    gota(nucleo,'Polen',destello,.14*lado,.24,.43,.055,.084,.06);
  }
  const puntos=[];
  for(let i=0;i<11;i++){
    const punto=rama(flor,'Luz compartida');
    gota(punto,'Grano de luz',i%3?destello:miel,0,0,0,.028,.028,.028);
    if(i%3===0){
      gota(punto,'Brillo',destello,0,0,0,.008,.095,.008);
      gota(punto,'Brillo',destello,0,0,0,.065,.008,.008);
    }
    puntos.push(punto);
  }

  // Una sola luz acompaña la travesía desde la semilla hasta el centro de la flor.
  const pixels=new Uint8Array(128*128*4);
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const u=(i-63.5)/64,v=(j-63.5)/64,k=(j*128+i)*4;
    const r=sqrt(u*u+v*v);
    pixels[k]=255; pixels[k+1]=175; pixels[k+2]=54;
    pixels[k+3]=255*limitar((exp(-5*r*r)+.06*exp(-24*r*r))*paso(1,.65,r));
  }
  const halo=new T.DataTexture(pixels,128,128);
  halo.magFilter=halo.minFilter=T.LinearFilter;
  halo.colorSpace=T.SRGBColorSpace;
  halo.needsUpdate=true;
  const aura=malla(raiz,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    map:halo,blending:T.AdditiveBlending
  }),'Resplandor');

  let anterior=-1,estado=-1;
  raiz.userData.actualizar=t=>{
    const n=limitar(Number.isFinite(t)?t:0);
    if(n===anterior)return;
    const brote=paso(0,.25,n),brote2=paso(0,.39,n);
    const capullo=paso(.36,.65,n),abre=paso(2/3,1,n);
    const alto=1.75*brote2+.52*capullo+.48*abre;
    if(anterior<.25||n<.25)abrirSemilla(brote);
    tronco.visible=alto>.02;
    tronco.position.y=.10;
    tronco.scale.set(.6+.4*brote,alto+.001,.6+.4*brote);
    punta.position.y=.10+alto;
    punta.visible=alto>.02&&capullo<.55;
    punta.scale.setScalar(.001+brote*paso(.55,.26,capullo));
    hojas.forEach((hoja,k)=>{
      const a=paso(.10+.042*k,.32+.042*k,n),sitio=k?.27:.49;
      hoja.visible=a>.003;
      hoja.scale.set((k?1:-1)*(.001+a),.001+a,.001+a);
      hoja.rotation.z=(1-a)*1.55;
      hoja.position.set(.075*sin(vuelta*sitio),.1+alto*sitio,.05);
    });
    flor.position.y=.1+alto;
    flor.visible=capullo>.002;
    flor.rotation.x=-PI/2+.14+.99*paso(.06,.86,abre);
    flor.scale.setScalar(.002+.91*capullo+.088*abre);
    aura.position.set(0,.53+.04*brote+alto-.39*abre,.32*brote+.25*capullo+.07*abre);
    aura.scale.setScalar(2.16-1.17*brote+.90*capullo-.48*abre);
    aura.material.opacity=.55-.29*brote-.18*capullo+.23*abre;
    if(estado!==abre){petalos.forEach(p=>p(abre));estado=abre}
    nucleo.scale.setScalar(.46+.54*paso(.25,.95,abre));
    puntos.forEach((p,i)=>{
      const f=paso(.42+.022*i,.86+.014*i,abre);
      p.visible=f>.003;
      const a=i*vuelta/11-.8*(1-f)+.37;
      const r=.1+(.62+.68*(.5+.5*sin(i*5.1)))*f;
      p.position.set(r*cos(a),r*sin(a),.32+.72*f+.13*sin(i*4.45));
      p.scale.setScalar(f+.001);
    });
    anterior=n;
  };
  raiz.userData.actualizar(1);
  return raiz;
}
