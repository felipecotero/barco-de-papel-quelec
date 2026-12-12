// Maquetas narrativas de Quelec. El gesto reúne cinco intérpretes o viste la cama.
// Se conservan las proporciones de la Nave N20-5 y de la cama-carriola del Taller.
export function cuerpos(T, id) {
  const root = new T.Group();
  const { sin, cos, PI, sqrt, abs, min, max } = Math;
  const tau = PI * 2, sides = [-1, 1];
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const coord = p => p.isVector3 ? p : v(...p);
  const smooth = t => (t=Math.max(0,Math.min(1,t)), t*t*(3-2*t));
  const grupo = (padre,nombre) => { const g = new T.Group(); g.name=nombre; padre.add(g); return g; };
  const color = c => new T.Color(c);
  const mate = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.83});
  const brillo = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.35, metalness:.36});
  const oro = '#efb354', bronce = '#c48038', cobre = '#895027', hierro = '#2c3343';
  const metal = [oro,bronce,cobre,hierro,'#779da6','#526b7d','#f7d386'];
  // Unir las piezas del mismo acabado por grupo mantiene bajo el coste al girar en móvil.
  const lotes = new Map();
  function unir(padre, geo, tono, punto, q, escala, acabado) {
    const mat = acabado || (metal.includes(tono) ? brillo : mate);
    if (!lotes.has(padre)) lotes.set(padre,new Map());
    const partes = lotes.get(padre);
    if (!partes.has(mat)) partes.set(mat,{p:[],n:[],c:[],i:[]});
    const {p,n,c,i} = partes.get(mat), off=p.length/3;
    if (escala) geo.scale(...escala);
    if (q) geo.applyQuaternion(q);
    if (punto) { const d=coord(punto); geo.translate(d.x,d.y,d.z); }
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const pos=geo.attributes.position, norm=geo.attributes.normal, rgb=geo.attributes.color;
    const co=color(tono);
    for(let j=0;j<pos.count;j++){
      p.push(pos.getX(j),pos.getY(j),pos.getZ(j));
      n.push(norm.getX(j),norm.getY(j),norm.getZ(j));
      if(rgb) c.push(rgb.getX(j),rgb.getY(j),rgb.getZ(j));
      else c.push(co.r,co.g,co.b);
    }
    if (geo.index) for(const index of geo.index.array) i.push(off+index);
    else for(let j=0;j<pos.count;j++) i.push(off+j);
    geo.dispose();
  }
  function cerrar(){
    for (const [padre,partes] of lotes) for (const [material,{p,n,c,i}] of partes) {
      const g = new T.BufferGeometry();
      for (const [name,data] of [['position',p],['normal',n],['color',c]]) g.setAttribute(name,new T.Float32BufferAttribute(data,3));
      g.setIndex(i);
      const m = new T.Mesh(g,material);
      m.name=padre.name; m.castShadow=m.receiveShadow=true;
      padre.add(m);
    }
    lotes.clear();
  }
  const rot = (x,y,z) => new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
  function bola(g,p,r,c,q) {
    const s = Array.isArray(r)? r : [r,r,r];
    const n = max(...s)>.06 ? 14 : 9;
    unir(g,new T.SphereGeometry(1,n,n-3),c,p,q,s);
  }
  function palo(g,a,b,r,c,r2=r,seg=9){
    const i=coord(a), f=coord(b), ab=f.clone().sub(i);
    const geo=new T.CylinderGeometry(r2,r,ab.length(),seg);
    unir(g,geo,c,i.clone().lerp(f,.5),new T.Quaternion().setFromUnitVectors(v(0,1,0),ab.normalize()));
  }
  function curva(g,ps,r,c,cerrada=false){
    const camino=new T.CatmullRomCurve3(ps.map(coord),cerrada);
    unir(g,new T.TubeGeometry(camino,max(10,ps.length*3),r,7,cerrada),c);
  }
  function aro(g,p,r,w,c,q) {
    unir(g,new T.TorusGeometry(r,w,8,r>.2 ? 48:28),c,p,q);
  }
  function caja(g,p,s,c,r=0,q){
    const geo=new T.BoxGeometry(...s,...(r?[8,8,8]:[1,1,1]));
    if(r) {
      const a=geo.attributes.position,n=geo.attributes.normal;
      const limite=v(...s).multiplyScalar(.5).subScalar(r), izq=limite.clone().negate();
      for(let j=0;j<a.count;j++){
        const pos=v().fromBufferAttribute(a,j),centro=pos.clone().clamp(izq,limite);
        const dir=pos.sub(centro).normalize(), pt=centro.addScaledVector(dir,r);
        a.setXYZ(j,pt.x,pt.y,pt.z); n.setXYZ(j,dir.x,dir.y,dir.z);
      }
    }
    unir(g,geo,c,p,q);
  }
  const serie = (n,fn) => Array.from({length:n+1},(_,j)=>fn(j/n));
  // Superficies de doble cara. Las costuras son parte de la geometría.
  function tela(g,nu,nv,fn,c,acabado) {
    const p=[],i=[];
    for(let b=0;b<=nv;b++) for(let a=0;a<=nu;a++) {
      p.push(...fn(a/nu,b/nv));
      if(a<nu && b<nv){ const j=a+(nu+1)*b,l=j+nu+1; i.push(j,j+1,l,l,j+1,l+1); }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(i);
    unir(g,geo,c,null,null,null,acabado);
  }

  function cama(){
    root.name='La cama de la Abuela';
    const carro=grupo(root,'Carriola');
    carro.rotation.y=PI/2; carro.position.x=-.34;
    const armazon=grupo(carro,'Ruedas, cabecero y volante'), colchon=grupo(carro,'Colchón');
    const manta=grupo(carro,'Bloques del cuaderno'), cojines=grupo(carro,'Almohadas');
    const h=-1.05, f=1.115, a=armazon;
    for(const z of [h,1.05]) caja(a,[0,.7,z],[1.5,.065,.047],bronce);
    for(let j=0;j<13;j++) caja(a,[0,.727,-.96+.16*j],[1.46,.024,.047],cobre);
    for(const s of sides){
      const x=.725*s;
      caja(a,[x,.704,0],[.046,.068,2.1],bronce);
      for(const [z,y] of [[h,1.715],[1.06,1.053]]) {
        palo(a,[x,.388,z],[x,y,z],.029,bronce);
        for(const k of [.65,.738,y-.055]) palo(a,[x,k,z],[x,k+.025,z],.037,cobre);
        bola(a,[x,y,z],.041,oro);
      }
      for(const [z,end] of [[-.83,-.848],[.9,1.342]]){
        curva(a,[[x,.68,z],[x,.52,z],[s*.79,.35,end]],.024,hierro);
        palo(a,[x*.95,.61,z+(z<0?.15:-.18)],[x,.41,end],.012,hierro);
      }
      const perfil=(p,z,r=.02,c=oro)=>curva(a,p.map(([l,y])=>[s*l,y,z]),r,c);
      perfil([[.03,1.10],[.08,1.23],[.17,1.39],[.268,1.54],[.24,1.68],[.147,1.724],[.067,1.676],[.042,1.57],[.084,1.529],[.126,1.56],[.111,1.602]],h);
      perfil([[.105,1.117],[.18,1.19],[.295,1.278],[.48,1.337],[.582,1.421],[.578,1.518],[.503,1.574],[.435,1.552],[.42,1.485],[.469,1.454],[.503,1.488],[.484,1.512]],h,.02,bronce);
      perfil([[.115,1.105],[.237,1.13],[.43,1.15],[.595,1.112],[.681,1.17],[.686,1.255],[.633,1.312],[.565,1.292],[.551,1.231],[.592,1.203],[.623,1.235]],h);
      perfil([[.108,1.114],[.15,1.16],[.12,1.2],[.08,1.171]],h,.014,cobre);
      for(const d of [.22,.43,.61]) palo(a,[d*s,.745,h],[d*s,1.12,h],.013,bronce);
      perfil([[.35,.73],[.35,1.21],[.332,1.38],[.284,1.435],[.221,1.413],[.216,1.35],[.254,1.322],[.277,1.349]],f,.022);
      perfil([[.013,.76],[.095,1.02],[.22,1.19],[.29,1.20],[.351,1.267]],f,.019,bronce);
      perfil([[.35,1.16],[.47,1.14],[.56,1.045],[.541,.947],[.476,.918],[.423,.953],[.43,1.017],[.477,1.041],[.504,1.002],[.476,.981]],f,.018);
      palo(a,[s*.35,.748,f],[s*.35,.70,1.05],.021,bronce);
    }
    curva(a,serie(16,t=>[.725*(2*t-1),1.86-.58*abs(2*t-1)**1.62,h]),.026,oro);
    curva(a,[[-.725,1.104,h],[-.34,1.12,h],[0,1.087,h],[.34,1.12,h],[.725,1.104,h]],.022,bronce);
    palo(a,[0,.735,h],[0,1.91,h],.017,bronce);
    bola(a,[0,1.95,h],.046,oro);aro(a,[0,1.405,h],.065,.013,oro);
    curva(a,[[-.35,1.269,f],[-.21,1.18,f],[0,1.19,f],[.21,1.18,f],[.35,1.269,f]],.017,bronce);
    palo(a,[0,.735,f],[0,1.186,f],.019,cobre);
    for(const z of [-.848,1.342]){
      palo(a,[-.93,.34,z],[.93,.34,z],.032,hierro);
      for(const s of sides){
        const x=s*.825;
        for(const [r,w,c,d] of [[.316,.024,bronce,0],[.289,.013,cobre,0],[.315,.011,oro,s*.017]]){
          aro(a,[x+d,.34,z],r,w,c,rot(0,PI/2,0));
        }
        for(let j=0;j<10;j++) {
          const u=j*PI/5;
          palo(a,[x,.34,z],[x,.34+.298*sin(u),z+.298*cos(u)],.014,hierro,.009,6);
        }
        palo(a,[x-.054,.34,z],[x+.054,.34,z],.06,hierro);
        palo(a,[x+s*.039,.34,z],[x+s*.088,.34,z],.037,oro);
        bola(a,[x+s*.089,.34,z],.025,cobre);
      }
    }
    caja(a,[0,.661,1.27],[.58,.039,.40],hierro);
    for(const s of sides){
      caja(a,[s*.285,.672,1.27],[.029,.038,.42],oro);
      palo(a,[s*.27,.661,1.06],[s*.62,.42,1.36],.023,hierro);
      palo(a,[s*.25,.407,1.485],[s*.65,.407,1.36],.021,bronce);
      palo(a,[s*.09,.365,1.50],[s*.215,.485,1.49],.012,hierro);
      caja(a,[s*.225,.488,1.49],[.18,.024,.089],cobre);
    }
    for(const z of [1.064,1.466]) caja(a,[0,.672,z],[.58,.038,.029],bronce);
    for(let j=-2;j<=2;j++) curva(a,[[j*.10-.025,.684,1.19],[j*.10+.025,.684,1.26],[j*.10-.025,.684,1.35]],.01,cobre);
    const centro=v(-.21,1.107,1.56);
    palo(a,[-.21,.396,1.498],centro,.026,bronce);
    palo(a,[-.21,.61,1.516],[-.21,.875,1.54],.039,hierro);
    aro(a,centro,.215,.022,oro,rot(-1.196,0,0));
    for(let j=0;j<5;j++){
      const u=tau*j/5;
      palo(a,centro,centro.clone().add(v(.2*cos(u),.073*sin(u),-.186*sin(u))),.012,hierro);
    }
    bola(a,centro,.036,cobre);
    caja(colchon,[0,.15,0],[1.4,.30,2], '#e6dfd1',.064);
    colchon.position.y=.74;
    for(const s of sides){
      caja(cojines,[s*.337,.072,-.74],[.65,.167,.46],'#fff6df',.074,rot(-.06,s*.044,0));
      const pow=x=>Math.sign(x)*abs(x)**.43;
      curva(cojines,serie(30,t=>[s*.337+.328*pow(cos(t*tau)),.069+.012*sin(t*tau),-.74+.233*pow(sin(t*tau))]).slice(0,-1),.004,'#dec9ac',true);
    }

    // Patchwork vectorial del cubrelecho 01. La trama sigue la caída del paño.
    const az='#8ca3b9', vi='#776477', cr='#f0e3cc', oc='#be703f';
    const zonas=[
      [az,[[1,6.5],[7,6.5],[10,3.5],[13,3.5],[13,6.5],[16,9.5],[16,15.5],[13,18.5],[4,18.5],[4,15.5],[1,12.5]]],
      [vi,[[13,.5],[19,.5],[19,15.5],[16,15.5],[16,9.5],[13,6.5]]],
      [cr,[[1,3.5],[7,3.5],[16,12.5],[19,12.5],[19,15.5],[16,15.5],[7,6.5],[1,6.5]]],
      [vi,[[1,15.5],[4,15.5],[7,18.5],[7,21.5],[1,21.5]]]
    ].reverse();
    function tinte(x,y){
      for(const [c,ps] of zonas){
        let dentro=false,p=ps.at(-1);
        for(const q of ps){
          if((q[1]>y)!=(p[1]>y) && x<(p[0]-q[0])*(y-q[1])/(p[1]-q[1])+q[0]) dentro=!dentro;
          p=q;
        }
        if(dentro) return c;
      }
      return oc;
    }
    const pliegue=(a,r)=>{
      if (a<0) return [a,0];
      const q=min(a/r,PI/2);
      return [r*sin(q),r*(1-cos(q))+max(0,a-r*q)];
    };
    function paño(u,t){
      const x=2*u-1,z=2.2*t;
      const [dx,dy]=pliegue(abs(x)-.66,.08), [dz,fy]=pliegue(z-1.922,.083);
      const caida=max(dy,fy), esquina=min(dy,fy);
      return [Math.sign(x)*(.66+dx+.018*sin(t*38.7+sin(t*14))*smooth(dy/.21)+.54*esquina),
        .014-caida-.19*esquina+.005*sin(x*12+t*5)*sin(t*13)+.004*sin(51*t+31*u)*smooth(caida/.1),
        1.922+dz+.021*sin(29*u+cos(10*u))*smooth(fy/.2)+esquina*.54];
    }
    const pos=[],idx=[],col=[],nx=80,ny=88;
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
      pos.push(...paño(i/nx,j/ny));
      if(i===nx||j===ny) continue;
      const a=i+j*(nx+1), b=a+nx+1, x=(i+.5)*.25, y=(j+.5)*.25;
      const arriba=tinte(x,y-.08), abajo=tinte(x,y+.08);
      if(arriba!==abajo && arriba===tinte(x-.08,y)) idx.push(a,b,a+1,b,b+1,a+1);
      else idx.push(a,b+1,a+1,a,b,b+1);
      for(const k of [arriba,abajo]){
        const co=color(k);
        for(let h=0;h<3;h++) col.push(co.r,co.g,co.b);
      }
    }
    const base=new T.BufferGeometry();
    base.setAttribute('position',new T.Float32BufferAttribute(pos,3)); base.setIndex(idx);
    base.computeVertexNormals();
    const tejido=base.toNonIndexed();
    tejido.setAttribute('color',new T.Float32BufferAttribute(col,3));
    base.dispose(); unir(manta,tejido,oc);
    const borde=[];
    for(const fn of [t=>paño(t,0),t=>paño(1,t),t=>paño(1-t,1),t=>paño(0,1-t)])
      borde.push(...serie(28,fn).slice(0,-1));
    curva(manta,borde,.004,oc,true);
    root.userData.actualizar=t=>{
      const m=smooth(t/.46),c=smooth((t-.35)/.65),p=smooth((t-.68)/.32);
      colchon.visible=m>.001; colchon.scale.y=max(.001,m);
      manta.visible=c>.001; manta.scale.z=max(.001,c); manta.scale.y=max(.001,c);
      manta.position.set(0,.74+.30*m,-.97);
      cojines.visible=p>.001;cojines.position.y=1.04;cojines.scale.y=max(.001,p);
    };
  }

  // Cada pie se apoya en el espacio de la plaza mientras el otro se desplaza.
  // Resolver la flexión desde la cadera conserva la postura al recorrer el gesto al revés.
  function articular(cuerpo, lado, pieza, partes, pelvis, rodilla, talon){
    const {s,k,pose}=pieza, n=k===0?2:4, inicio=lado===(s===0?1:-s)?0:1;
    const [femur,tibia,zapato]=partes, a=coord(pelvis), b=coord(rodilla), c=coord(talon);
    const la=a.distanceTo(b),lb=b.distanceTo(c), v0=c.clone().sub(a).normalize();
    const eje=b.clone().sub(a);eje.addScaledVector(v0,-eje.dot(v0)).normalize();
    const marco=(p,q)=>{
      const y=q.clone().sub(p), x=v(0,0,1).cross(y).normalize(), z=x.clone().cross(y).normalize();
      return new T.Matrix4().makeBasis(x,y,z).setPosition(p);
    };
    const m1=marco(a,b).invert(),m2=marco(b,c).invert(),m3=new T.Matrix4().makeTranslation(-c.x,-c.y,-c.z);
    const absPie=u=>{
      const {ang,pos}=pose(u);
      return {ang,pos:c.clone().add(cuerpo.position).applyAxisAngle(v(0,1,0),ang).add(pos)};
    };
    const pasos=[];
    for(let j=inicio;j<n;j+=2){
      pasos.push({j,de:absPie(max(0,(j-.5)/n)),a:absPie(min(1,(j+1.5)/n))});
    }
    for(const parte of partes) parte.matrixAutoUpdate=false;
    const alcance=sqrt(la*la-.0012)+sqrt(lb*lb-.0012);
    let pie, giro;
    pieza.apoyos.push((u,{pos,ang})=>{
      const paso=pasos.find(({j})=>u*n<=j+1)||pasos.at(-1);
      const t=smooth(u*n-paso.j), subida=.081*sin(PI*t);
      pie=paso.de.pos.clone().lerp(paso.a.pos,t).sub(pos).applyAxisAngle(v(0,1,0),-ang).sub(cuerpo.position);
      giro=paso.de.ang+(paso.a.ang-paso.de.ang)*t-ang;
      pie.y+=subida;
      const dy=sqrt(max(0,alcance*alcance-(pie.x-a.x)**2-(pie.z-a.z)**2));
      return max(0,a.y-pie.y-dy);
    });
    pieza.andar.push(descenso=>{
      pie.y+=descenso;
      const delta=pie.clone().sub(a), d=delta.length();
      delta.normalize();
      const x=(d*d+la*la-lb*lb)/(2*d);
      const avance=eje.clone().addScaledVector(delta,-eje.dot(delta)).normalize();
      const k2=a.clone().addScaledVector(delta,x).addScaledVector(avance,sqrt(max(.0012,la*la-x*x)));
      femur.matrix.multiplyMatrices(marco(a,k2),m1);
      tibia.matrix.multiplyMatrices(marco(k2,pie),m2);
      zapato.matrix.makeRotationY(giro).setPosition(pie).multiply(m3);
      for(const parte of partes) parte.matrixWorldNeedsUpdate=true;
    });
  }

  // Las cinco siluetas siguen posturas de ensayo. Son figuras de estudio, sin retratos.
  function interprete(g,pieza){
    const {s,k}=pieza;
    const piel=['#d18b67','#95573e','#bc7554','#ad6640','#e9ad7c'][k];
    const pelo=['#34252a','#241e29','#2a2224','#493027','#30232b'][k];
    const pantalon=['#364560','#4a4057','#354c62','#414f6d','#404057'][k];
    const buzo=['#3e5175','#433d64','#2e415b','#42506d','#383f58'][k];
    const vivo=['#68a6c2','#e59169','#dcad74','#8fb399','#a4a6cc'][k];
    const h=[1.65,1.63,1.74,1.7,1.66][k], cadera=.52*h, hombros=.805*h;
    const paso=[.20,-.19,.23,.18,-.24][k];
    bola(g,[0,cadera,0],[.109,.113,.17],pantalon);
    for(const l of sides){
      const atras=paso*l>0;
      const talon=[l*paso,atras?.11921:.093,l*.099], muslo=[0,cadera+.012,l*.086];
      const rodilla=[l*paso*.5-(atras?.112:.049),.282*h,l*.103];
      const sup=grupo(g,'Muslo'), inf=grupo(g,'Pantorrilla'), calzado=grupo(g,'Pie');
      articular(g,l,pieza,[sup,inf,calzado],muslo,rodilla,talon);
      palo(sup,muslo,rodilla,.094,pantalon,.064,12);
      bola(sup,rodilla,[.071,.079,.064],pantalon);
      const pantorrilla=coord(rodilla).lerp(coord(talon),.36);
      pantorrilla.x+=.011;
      palo(inf,rodilla,pantorrilla,.061,pantalon,.065);
      palo(inf,pantorrilla,talon,.065,pantalon,.044);
      const dobladillo=coord(talon).lerp(pantorrilla,.14);
      palo(inf,talon,dobladillo,.048,'#171e30');
      const giro=atras?.36:.015;
      const suela=coord(talon).add(v(-.046,-.063,.004*l));
      const pie=rot(0,l*.09,giro);
      bola(calzado,coord(talon).add(v(-.033,-.025,0)),[.133,.06,.055],hierro,pie);
      bola(calzado,suela,[.139,.03,.057],k===2?'#967869':'#d2ba9b',pie);
      for(let j=0;j<2;j++){
        const x=-.071+.027*j,y=.018+x*giro;
        palo(calzado,coord(talon).add(v(x,y,-.037)),coord(talon).add(v(x-.009,y,.037)),.006,vivo);
      }
    }
    const tronco=[
      [0,cadera-.019,.121,.178],[.008,cadera+.028,.129,.18],
      [0,cadera+.096,.12,.154],[-.021,hombros-.13,.127,.192],
      [-.027,hombros-.042,.116,.212],[-.036,hombros+.006,.096,.183],[-.046,hombros+.05,.069,.082]
    ];
    tela(g,18,tronco.length-1,(u,t)=>{
      const [x,y,rx,rz]=tronco[Math.round(t*(tronco.length-1))];
      return [x+rx*cos(u*tau),y,rz*sin(u*tau)];
    },buzo);
    palo(g,[-.034,hombros-.01,0],[-.068,h-.153,0],.067,piel,.056);
    palo(g,[-.047,hombros+.021,0],[-.052,hombros+.052,0],.091,pantalon,.076);
    for(const l of sides){
      const hombro=[-.027,hombros-.021,l*.172], asa=!s || s===l;
      const codo=asa?[.067,1.097,l*(s?.224:.241)]:[paso*l<0?.153:-.128,hombros-.275,l*.185];
      const mano=asa?[-.202,1.05,l*(s?.254:.272)]:[paso*l<0?.121:-.325,hombros-(paso*l<0?.543:.428),l*.178];
      const muñeca=coord(codo).lerp(coord(mano),.83);
      bola(g,hombro,.076,buzo);
      palo(g,hombro,codo,.075,buzo,.055,12);
      bola(g,codo,.057,buzo);palo(g,codo,muñeca,.057,buzo,.038);
      palo(g,muñeca,coord(codo).lerp(muñeca,.79),.04,pantalon,.046);
      palo(g,muñeca,coord(codo).lerp(muñeca,.935),.041,vivo,.042);
      palo(g,muñeca,mano,.032,piel);
      bola(g,mano,asa?[.049,.052,.039]:[.036,.063,.034],piel,rot(0,0,-.32));
      bola(g,coord(mano).add(v(-.029,.02,-.019*l)),[.027,.019,.017],piel);
      if(asa) for(let j=-1;j<=1;j++) bola(g,coord(mano).add(v(-.039,j*.019,l*.005)),[.014,.013,.026],piel);
    }
    const y=h-.112,z=s*.014;
    bola(g,[-.085,y,z],[.103,.127,.092],piel,rot(0,s*.14,-.09));
    bola(g,[-.13,y-.058,z],[.067,.063,.071],piel);
    bola(g,[-.184,y-.024,z+s*.008],[.025,.027,.023],piel);
    for(const l of sides) {
      bola(g,[-.063,y-.017,z+l*.089],[.016,.027,.012],piel);
      bola(g,[-.173,y+.003,z+l*.049],[.009,.007,.007],pelo);
    }
    bola(g,[-.068,y+.058,z],[.115,.088,.10],pelo);
    bola(g,[-.002,y+.016,z],[.062,.09,.081],pelo);
    if(!s){
      bola(g,[-.08,y+.078,0],[.124,.08,.109],'#315698');
      bola(g,[-.187,y+.052,.005],[.091,.01,.102],'#2f4d83',rot(0,0,.09));
    } else if(k===1||k===4){
      bola(g,[.048,y+.078,z],[.069,.068,.069],pelo);
      aro(g,[.027,y+.063,z],.05,.009,vivo,rot(0,PI/2,0));
      if(k===1) curva(g,[[.066,y+.084,z],[.123,y-.002,z],[.13,y-.175,z-.04]],.033,pelo);
    } else if(k===3){
      for(let j=-2;j<=2;j++) bola(g,[-.127,y+.103,z+j*.036],[.055,.052,.032],pelo);
    }
  }

  function nave(){
    root.name='Una nave a cinco pasos';
    const piezas=[], papel='#fff4dd', borde='#779da6', franja='#526b7d';
    const carmin = new T.MeshStandardMaterial({color:'#da423c',roughness:.64,side:T.DoubleSide});
    function panel(g,s,nariz,cola){
      const rad=nariz?.5:1.1,medio=nariz?.4:.55;
      const p=(x,y,d=0)=>{
        const r=rad+d;
        return [x, y*(r/rad),s*(r*sqrt(max(0,1-(y/rad)**2))-(nariz?0:rad))];
      };
      // Filas a la altura de los extremos de cada abertura para que se vea a través.
      const redondo=(w,h,r,y)=>w-r+sqrt(max(0,r*r-max(0,abs(y)-h+r)**2));
      const exterior=y=>redondo(.35,medio,nariz?.13:.103,y);
      const cy=nariz?.04:.36,hy=nariz?.185:.13;
      const interior=y=>nariz?sqrt(max(0,hy*hy-(y-cy)**2)):redondo(.215,.13,.065,y-cy);
      const cortes=cola?[-medio,medio]:[-medio,cy-hy,cy+hy,medio];
      for(let j=0;j<cortes.length-1;j++){
        const h=t=>cortes[j]+(cortes[j+1]-cortes[j])*(1-cos(t*PI))/2;
        const n=cola?32:20;
        for(const d of [0,-.035]){
          if(j===1){
            for(const l of sides) tela(g,1,n,(u,t)=>{
              const y=h(t);
              return p(l*(interior(y)*(1-u)+exterior(y)*u),y,d);
            },papel);
          } else tela(g,1,n,(u,t)=>p(exterior(h(t))*(2*u-1),h(t),d),papel);
        }
        for(const l of sides){
          tela(g,1,n,(u,t)=>p(l*exterior(h(t)),h(t),-.035*u),'#d6c7ab');
          if(j===1) tela(g,1,n,(u,t)=>p(l*interior(h(t)),h(t),-.035*u),franja);
        }
      }
      for(const l of sides) tela(g,1,1,(u,t)=>p((2*u-1)*exterior(l*medio),l*medio,t*-.035),'#d6c7ab');
      if(!cola){
        const marco=[];
        for(const l of sides){
          const ps=serie(20,t=>{
            const y=cy-hy*cos(t*PI);
            return p(l*interior(y),y,.002);
          });
          if(l<0) ps.reverse();
          if(nariz) ps.pop();
          marco.push(...ps);
        }
        curva(g,marco,.015,borde,true);
        if(!nariz) for(const l of sides) tela(g,1,1,(u,t)=>p((2*u-1)*.15,cy+l*hy,-.035*t),franja);
      }
      for(const l of sides){
        curva(g,serie(19,t=>p(l*.286,medio*(2*t-1)*.86,-.046)),.011,bronce);
        for(const y of [-.21,.2]) bola(g,p(l*.293,y,.001),.012,oro);
      }
      for(const y of [-.26,nariz?.297:.155]) palo(g,p(-.285,y,-.047),p(.285,y,-.047),.01,bronce);
      if(!nariz){
        for(let j=0;j<3;j++) palo(g,p(-.22+j*.104,-.37,.003),p(-.154+j*.104,-.37,.003),.014,borde);
      }
    }
    function pieza(s,k,x){
      const g=grupo(root,k===0?'La nariz':k<3?'La ventanilla':'El alerón');
      const z=s*.327;
      const pose=u=>({
        pos:v(x+(1-u)*(k===0?-.25:k>2?.24:0),0,z+s*(1-u)*(k>2?.79:.49)),
        ang:s*(1-u)*(k>2?-.73:.56)
      });
      const seccion={g,s,k,pose,andar:[],apoyos:[]}; piezas.push(seccion);
      const cuerpo=grupo(g,'Intérprete');
      cuerpo.position.x=s?0:.139;
      cuerpo.position.z=-s*.03;
      interprete(cuerpo,seccion);
      for(const l of s?[s]:sides){
        const alto=s?.95:1.36, lado=s?.343:0;
        const pared=grupo(g,'Fuselaje');
        pared.position.set(0,alto,l*lado);
        panel(pared,l,!s,k>2);
        const zAsa=l*(s?.224:.272), xAsa=-.202+cuerpo.position.x;
        palo(g,[xAsa,.99,zAsa],[xAsa,1.15,zAsa],.014,hierro);
        for(const y of [.99,1.15]){
          const r=s?1.10:.5;
          const zSoporte=l*(lado+(r-.046)*sqrt(1-((y-alto)/r)**2)-(s?r:0));
          palo(g,[xAsa,y,zAsa],[xAsa,y,zSoporte],.012,bronce);
          palo(g,[xAsa,y,zSoporte],[-.286,y,zSoporte],.011,bronce);
        }
        if(k>2){
          const ala=grupo(pared,'Alerón');
          ala.position.z=l*.002;
          const p=(u,t,b)=>[-.3+.3*t+(.6-.3*t)*u,b*(.026*(1-t)+.001),.45*t*l];
          for(const b of sides){
            tela(ala,1,1,(u,t)=>p(u,t,b),'#ffffff',carmin);
            tela(ala,1,1,(u,t)=>p(b<0?0:1,t,2*u-1),'#a02c35');
            tela(ala,1,1,(u,t)=>p(u,b<0?0:1,2*t-1),'#a02c35');
          }
        }
      }
      if(!s){
        const nariz=grupo(g,'Gajos');
        nariz.position.set(-.35,1.36,0);
        const p=(t,a,r0=.5)=>{
          const r=r0*sin(t*PI/2)**.82;
          return [-1+t,r*cos(a),r*sin(a)];
        };
        const ang=t=>(2*t-1)*.74*PI;
        for(let i=0;i<6;i++){
          tela(nariz,20,6,(t,u)=>p(t,ang((i+u)/6)),'#ffffff',carmin);
          if(i>0) curva(nariz,serie(18,t=>p(.015+.985*t,ang(i/6))),.005,'#a32d38');
        }
        for(const t of [.35,.68,.993]) curva(nariz,serie(30,u=>p(t,ang(u),.481)),.009,bronce);
        for(const l of sides) curva(nariz,serie(16,t=>p(t,ang(l<0?0:1))),.01,'#9d3439');
      }
    }
    pieza(0,0,-.65);
    pieza(1,1,.48); pieza(-1,2,.48);
    pieza(1,3,1.58); pieza(-1,4,1.58);
    root.userData.actualizar=t=>{
      const u=min(1,max(0,t));
      for(const {g,pose,andar,apoyos} of piezas){
        const p=pose(u);
        g.position.copy(p.pos);
        g.rotation.y=p.ang;
        const descenso=max(...apoyos.map(apoyo=>apoyo(u,p)));
        g.position.y-=descenso;
        for(const paso of andar) paso(descenso);
      }
    };
  }
  if(id==='cama') cama();
  else if (id==='nave') nave();
  else throw new RangeError('Maqueta desconocida');
  cerrar(); root.userData.actualizar(1);
  return root;
}
