/* ============================================================
 * Mundo Vivo 3D · 27 · Naves invasoras con detalle y animación
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20): «las naves deben estar muy bien
 * diseñadas con máximos detalles y animaciones, como disparos
 * rayos láser, abducciones, encarcelamientos, etc».
 * Y después: «Mejora aún más el destructor, que sea semi
 * realista». La flota dejó de ser de juguete (Lambert plano):
 * ahora usa materiales físicos (metal/aspereza) con un mapa de
 * entorno procedural —sol, resplandor del planeta y nebulosa—
 * para que el casco refleje como metal de verdad, textura de
 * paneles blindados generada por código (placas, juntas,
 * remaches, rejillas, franjas de peligro, chorretones y
 * desgaste, con su mapa de relieve y ventanillas encendidas)
 * y una nave nodriza / Destructor de capital semi-realista:
 * casco-daga en terrazas, trincheras con hangares,
 * torretas que barren buscando blanco, anillo de atraque segmentado con luces perseguidoras, bloque
 * de motores con campanas incandescentes y resplandor, torre
 * de mando con banda de ventanillas, radar giratorio, radiadores
 * al rojo, estrobos de navegación, nombre pintado en el casco
 * y luz roja del núcleo derramándose sobre tu planeta.
 * Y después: «las naves que las acompañan también necesitan
 * ser semirrealistas». Los platillos llevan blindaje
 * segmentado instanciado, torretas ventrales, campanas de
 * motor, radiadores y mástil sensor; los cazas, fuselaje
 * torneado con paneles, cabina con marco, tomas de aire,
 * alas en flecha con misiles, doble deriva y doble motor.
 * El enjambre de cientos (mv-28) comparte el mismo metal.
 *
 * Cuando una flota viene (alerta de mv-26), la invasión SE VE
 * sobre el planeta:
 *  - Platillos con casco torneado metálico, cúpula de cristal,
 *    anillo giratorio, luces de borde que parpadean en secuencia,
 *    núcleo inferior brillante con resplandor, aletas y antena.
 *  - Cazas escolta con alas en flecha y motor incandescente.
 *  - Animación viva: la flota desciende desde órbita alta,
 *    rodea tus ciudades balanceándose, dispara rayos láser
 *    (núcleo rojo + halo, parpadeo e impactos con chispas) y
 *    abduce ciudadanos con un cono tractor cian por el que la
 *    gente sube en espiral hasta la nave. Los abducidos son
 *    prisioneros de verdad: salen de la población de su ciudad
 *    y vuelven si repeles la flota en la batalla de 5 minutos.
 *  - Al terminar, la flota asciende y se pierde en el cielo.
 *  Sin ciudades el Destructor coloniza (mv-30): aquí no hay
 *  modo de ocupación ni cúpulas-prisión.
 *
 * Si la llegada es por el portal del Destructor (mv-28), la
 * nave insignia y los cientos de cazas los pone mv-28; aquí
 * quedan los platillos que descienden, disparan y abducen.
 *
 * Todo procedural con geometrías y materiales compartidos,
 * solo existe mientras hay invasión (cero coste
 * el resto del tiempo) y se reduce en niveles gráficos bajos.
 * Se engancha envolviendo renderThree (mv-09).
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

var _fleet=null;          /* {group,ships:[],beams:[],key,retreat:0} */
var _fleetMats=null;
var _fleetTime=0;
var _fleetEnv=null,_fleetEnvTried=false,_fleetMaps=null,_fleetGlowTex=null;

/* Aleatorio con semilla: el Destructor se ve igual en cada
   partida, como una nave de verdad y no un borrón nuevo. */
function fleetRng(seed){
  var a=seed>>>0;
  return function(){
    a|=0; a=a+0x6D2B79F5|0;
    var t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
function fleetCanvas(w,h){
  var c=document.createElement("canvas");
  c.width=w; c.height=h;
  return c;
}

/* Mapa de entorno procedural: sin él, el metal PBR se ve negro.
   Cielo espacial con el sol a un lado, el resplandor azul de tu
   planeta en el horizonte y una nebulosa roja lejana; el casco
   lo refleja y gana el brillo semi-realista. Solo lo usan los
   materiales de la flota: el resto del juego no cambia. */
function fleetEnvMap(){
  if(_fleetEnv||_fleetEnvTried) return _fleetEnv;
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.renderer) return null;
  _fleetEnvTried=true;
  try{
    var c=fleetCanvas(1024,512),x=c.getContext("2d");
    var sky=x.createLinearGradient(0,0,0,512);
    sky.addColorStop(0,"#02040a"); sky.addColorStop(0.40,"#0a1830");
    sky.addColorStop(0.52,"#2c537e"); sky.addColorStop(0.60,"#12233d");
    sky.addColorStop(1,"#04060c");
    x.fillStyle=sky; x.fillRect(0,0,1024,512);
    var rnd=fleetRng(777);
    for(var i=0;i<420;i++){
      x.fillStyle="rgba(220,232,255,"+(0.25+rnd()*0.75)+")";
      var sy=rnd()*250;
      x.fillRect(rnd()*1024,sy,rnd()<0.08?2:1,rnd()<0.08?2:1);
    }
    /* Nebulosa roja del Destructor, lejos */
    var neb=x.createRadialGradient(130,150,8,130,150,190);
    neb.addColorStop(0,"rgba(255,70,90,0.34)");
    neb.addColorStop(0.55,"rgba(150,40,110,0.14)");
    neb.addColorStop(1,"rgba(0,0,0,0)");
    x.fillStyle=neb; x.fillRect(0,0,1024,512);
    /* Tu planeta brillando en el horizonte */
    var planet=x.createRadialGradient(300,330,20,300,330,340);
    planet.addColorStop(0,"rgba(150,210,255,0.95)");
    planet.addColorStop(0.35,"rgba(80,150,235,0.55)");
    planet.addColorStop(1,"rgba(0,0,0,0)");
    x.fillStyle=planet; x.fillRect(0,0,1024,512);
    /* El sol: núcleo duro y halo cálido, el brillo especular */
    var sun=x.createRadialGradient(768,185,4,768,185,210);
    sun.addColorStop(0,"rgba(255,255,255,1)");
    sun.addColorStop(0.10,"rgba(255,244,214,0.95)");
    sun.addColorStop(0.38,"rgba(255,205,140,0.30)");
    sun.addColorStop(1,"rgba(0,0,0,0)");
    x.fillStyle=sun; x.fillRect(0,0,1024,512);
    var tex=new THREE.CanvasTexture(c);
    tex.mapping=THREE.EquirectangularReflectionMapping;
    tex.encoding=THREE.sRGBEncoding;
    var pmrem=new THREE.PMREMGenerator(three.renderer);
    _fleetEnv=pmrem.fromEquirectangular(tex).texture;
    tex.dispose(); pmrem.dispose();
  }catch(e){ _fleetEnv=null; }
  return _fleetEnv;
}

/* Texturas del casco generadas por código: placas blindadas con
   juntas, remaches, rejillas, escotillas, franjas de peligro y
   desgaste (color + relieve + aspereza) y ventanillas encendidas
   (emisivo). Una sola vez, compartidas por toda la flota. */
function fleetHullMaps(){
  if(_fleetMaps) return _fleetMaps;
  var W=1024,H=512,rnd=fleetRng(20261220);
  var colC=fleetCanvas(W,H),bmpC=fleetCanvas(W,H),emiC=fleetCanvas(W,H);
  var x=colC.getContext("2d"),b=bmpC.getContext("2d"),
      e=emiC.getContext("2d");
  x.fillStyle="#767f8d"; x.fillRect(0,0,W,H);
  b.fillStyle="#8a8a8a"; b.fillRect(0,0,W,H);
  e.fillStyle="#000000"; e.fillRect(0,0,W,H);
  /* Placas: rejilla irregular de blindaje gris azulado */
  var cols=15,rows=8,plates=[];
  for(var r=0;r<rows;r++){
    var py=r*H/rows;
    for(var q=0;q<cols;q++){
      var px=q*W/cols+((r%2)?W/cols/2:0);
      if(px>=W) px-=W;
      var pw=W/cols*(0.86+rnd()*0.26),ph=H/rows*(0.88+rnd()*0.20);
      var shade=96+Math.floor(rnd()*58);
      var warm=rnd()<0.16;
      plates.push({x:px,y:py,w:pw,h:ph});
      x.fillStyle="rgb("+(shade+(warm?10:0))+","+(shade+6)+","+
        (shade+(warm?-2:16))+")";
      x.fillRect(px,py,pw,ph);
      if(px+pw>W){ x.fillRect(px-W,py,pw,ph); }
      var bs=104+Math.floor(rnd()*52);
      b.fillStyle="rgb("+bs+","+bs+","+bs+")";
      b.fillRect(px,py,pw,ph);
      if(px+pw>W) b.fillRect(px-W,py,pw,ph);
    }
  }
  /* Juntas oscuras, filo de luz y remaches */
  plates.forEach(function(p){
    [0,-W].forEach(function(off){
      if(p.x+off+p.w<0||p.x+off>W) return;
      x.strokeStyle="rgba(16,21,29,0.88)"; x.lineWidth=2.4;
      x.strokeRect(p.x+off+1,p.y+1,p.w-2,p.h-2);
      x.strokeStyle="rgba(225,235,248,0.20)"; x.lineWidth=1;
      x.beginPath();
      x.moveTo(p.x+off+2.5,p.y+p.h-2.5);
      x.lineTo(p.x+off+2.5,p.y+2.5);
      x.lineTo(p.x+off+p.w-2.5,p.y+2.5);
      x.stroke();
      b.strokeStyle="#1c1c1c"; b.lineWidth=3;
      b.strokeRect(p.x+off+1,p.y+1,p.w-2,p.h-2);
      x.fillStyle="rgba(28,34,44,0.85)";
      b.fillStyle="#e8e8e8";
      var nx=Math.max(2,Math.floor(p.w/26)),ny=Math.max(2,Math.floor(p.h/26));
      for(var i=0;i<nx;i++)for(var j=0;j<ny;j++){
        if(i>0&&i<nx-1&&j>0&&j<ny-1) continue;
        var rx=p.x+off+6+i*(p.w-12)/(nx-1),ry=p.y+6+j*(p.h-12)/(ny-1);
        x.beginPath(); x.arc(rx,ry,1.7,0,6.29); x.fill();
        b.beginPath(); b.arc(rx,ry,1.9,0,6.29); b.fill();
      }
    });
  });
  /* Rejillas de ventilación y escotillas */
  for(var v=0;v<30;v++){
    var vx=rnd()*W,vy=rnd()*H,vw=34+rnd()*70,vh=16+rnd()*26;
    x.fillStyle="rgba(22,28,38,0.92)"; x.fillRect(vx,vy,vw,vh);
    b.fillStyle="#101010"; b.fillRect(vx,vy,vw,vh);
    x.fillStyle="rgba(170,185,205,0.55)";
    for(var s=0;s<vh;s+=5) x.fillRect(vx+2,vy+s,vw-4,1.6);
  }
  for(var hI=0;hI<22;hI++){
    var hx=rnd()*W,hy=rnd()*H,hw=26+rnd()*44,hh=20+rnd()*34;
    x.strokeStyle="rgba(20,26,36,0.9)"; x.lineWidth=2;
    x.strokeRect(hx,hy,hw,hh);
    x.strokeStyle="rgba(210,222,238,0.35)"; x.lineWidth=1;
    x.strokeRect(hx+3,hy+3,hw-6,hh-6);
    x.fillStyle="rgba(24,30,40,0.9)";
    x.fillRect(hx+hw/2-7,hy+hh/2-1.5,14,3);
    b.strokeStyle="#2a2a2a"; b.lineWidth=2.4;
    b.strokeRect(hx,hy,hw,hh);
  }
  /* Franjas de peligro y marcas de servicio */
  for(var d=0;d<9;d++){
    var dx=rnd()*W,dy=rnd()*H;
    x.save(); x.beginPath(); x.rect(dx,dy,74,15); x.clip();
    for(var k=-2;k<9;k++){
      x.fillStyle=k%2?"#a52a3c":"#d8dde5";
      x.beginPath();
      x.moveTo(dx+k*13,dy+15); x.lineTo(dx+k*13+8,dy);
      x.lineTo(dx+k*13+15,dy); x.lineTo(dx+k*13+7,dy+15);
      x.fill();
    }
    x.restore();
  }
  x.fillStyle="rgba(235,240,248,0.75)";
  for(var m=0;m<46;m++){
    var mx=rnd()*W,my=rnd()*H;
    x.fillRect(mx,my,10+rnd()*26,3);
    if(rnd()<0.6) x.fillRect(mx,my+6,6+rnd()*16,2.4);
  }
  /* Desgaste: chorretones, manchas y arañazos de batalla */
  for(var wI=0;wI<110;wI++){
    var wx=rnd()*W,wy=rnd()*H,wl=26+rnd()*130;
    var grad=x.createLinearGradient(0,wy,0,wy+wl);
    grad.addColorStop(0,"rgba(18,22,30,"+(0.10+rnd()*0.22)+")");
    grad.addColorStop(1,"rgba(18,22,30,0)");
    x.fillStyle=grad;
    x.fillRect(wx,wy,2+rnd()*7,wl);
  }
  for(var gI=0;gI<42;gI++){
    var gx=rnd()*W,gy=rnd()*H,gr=18+rnd()*66;
    var blot=x.createRadialGradient(gx,gy,2,gx,gy,gr);
    blot.addColorStop(0,"rgba(24,28,36,"+(0.10+rnd()*0.20)+")");
    blot.addColorStop(1,"rgba(24,28,36,0)");
    x.fillStyle=blot;
    x.beginPath(); x.arc(gx,gy,gr,0,6.29); x.fill();
  }
  x.strokeStyle="rgba(228,236,248,0.4)"; x.lineWidth=1;
  for(var sc=0;sc<70;sc++){
    var sx=rnd()*W,sy2=rnd()*H,sa=rnd()*6.29,sl=8+rnd()*44;
    x.beginPath(); x.moveTo(sx,sy2);
    x.lineTo(sx+Math.cos(sa)*sl,sy2+Math.sin(sa)*sl); x.stroke();
  }
  /* Ventanillas encendidas: racimos cálidos y fríos */
  for(var cI=0;cI<64;cI++){
    var cx=rnd()*W,cy=rnd()*H,n=3+Math.floor(rnd()*9);
    for(var wi=0;wi<n;wi++){
      if(rnd()<0.22) continue;
      e.fillStyle=rnd()<0.72?"#ffd9a0":"#bfe8ff";
      e.fillRect(cx+wi*11,cy+(rnd()<0.3?8:0),6.5,3.6);
    }
  }
  for(var rd=0;rd<26;rd++){
    e.fillStyle="#ff5566";
    e.fillRect(rnd()*W,rnd()*H,3.4,3.4);
  }
  function tex(canvas,srgb,rx,ry){
    var t=new THREE.CanvasTexture(canvas);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.repeat.set(rx||2,ry||1);
    t.anisotropy=4;
    if(srgb) t.encoding=THREE.sRGBEncoding;
    return t;
  }
  _fleetMaps={
    map:tex(colC,true),bump:tex(bmpC,false),rough:tex(bmpC,false),
    emissive:tex(emiC,true),
    /* El casco extruido trae UV en unidades del modelo: otra
       escala de repetición para que la placa mida lo mismo. */
    mapBig:tex(colC,true,0.30,0.30),bumpBig:tex(bmpC,false,0.30,0.30),
    roughBig:tex(bmpC,false,0.30,0.30),
    emissiveBig:tex(emiC,true,0.30,0.30)
  };
  return _fleetMaps;
}

/* Resplandor radial para motores, núcleo y balizas */
function fleetGlowTexture(){
  if(_fleetGlowTex) return _fleetGlowTex;
  var c=fleetCanvas(128,128),x=c.getContext("2d");
  var g=x.createRadialGradient(64,64,2,64,64,64);
  g.addColorStop(0,"rgba(255,255,255,1)");
  g.addColorStop(0.22,"rgba(255,255,255,0.55)");
  g.addColorStop(0.55,"rgba(255,255,255,0.16)");
  g.addColorStop(1,"rgba(255,255,255,0)");
  x.fillStyle=g; x.fillRect(0,0,128,128);
  _fleetGlowTex=new THREE.CanvasTexture(c);
  return _fleetGlowTex;
}
function fleetGlow(color,size,opacity){
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({
    map:fleetGlowTexture(),color:color,transparent:true,
    opacity:opacity===undefined?0.85:opacity,
    blending:THREE.AdditiveBlending,depthWrite:false}));
  sp.scale.set(size,size,1);
  sp.renderOrder=6;
  sp.frustumCulled=false;
  return sp;
}

function fleetMats(){
  if(_fleetMats) return _fleetMats;
  var env=fleetEnvMap(),maps=fleetHullMaps();
  function std(opts){
    var m=new THREE.MeshStandardMaterial(opts);
    if(env){ m.envMap=env; m.envMapIntensity=opts.envMapIntensity||1; }
    return m;
  }
  function hullMat(tint,big,lit){
    return std({color:tint,
      map:big?maps.mapBig:maps.map,
      bumpMap:big?maps.bumpBig:maps.bump,bumpScale:0.16,
      roughnessMap:big?maps.roughBig:maps.rough,
      metalness:0.78,roughness:1.0,envMapIntensity:1.05,
      emissive:lit?new THREE.Color(0xffffff):new THREE.Color(0x000000),
      emissiveMap:lit?(big?maps.emissiveBig:maps.emissive):null,
      emissiveIntensity:lit?1.15:1});
  }
  function glow(color){
    return new THREE.MeshBasicMaterial({color:color});
  }
  _fleetMats={
    hull:hullMat(0xd9dfe9,false,false),
    hullDark:hullMat(0x6d7688,false,false),
    hullPale:hullMat(0xf4f7fc,false,false),
    hullBig:hullMat(0xcdd5e2,true,false),
    hullBigDark:hullMat(0x626c7e,true,false),
    hullLit:hullMat(0xd9dfe9,false,true),
    hullBigLit:hullMat(0xcdd5e2,true,true),
    accent:std({color:0xb04055,map:maps.map,bumpMap:maps.bump,
      bumpScale:0.12,metalness:0.55,roughness:0.46,envMapIntensity:0.85}),
    gold:std({color:0xc9a227,metalness:1.0,roughness:0.32,
      envMapIntensity:1.25}),
    darkMetal:std({color:0x272f3a,metalness:0.85,roughness:0.5,
      bumpMap:maps.bump,bumpScale:0.10,envMapIntensity:0.7}),
    engineMetal:std({color:0x454e5c,metalness:0.92,roughness:0.34,
      envMapIntensity:1.1,side:THREE.DoubleSide}),
    greeble:std({color:0xffffff,metalness:0.72,roughness:0.52,
      envMapIntensity:0.85}),
    radiator:std({color:0x241417,metalness:0.6,roughness:0.62,
      emissive:new THREE.Color(0xff3b1f),emissiveIntensity:0.5,
      envMapIntensity:0.5}),
    glass:std({color:0x0d2f45,metalness:0.9,roughness:0.07,
      emissive:new THREE.Color(0x0a2e44),emissiveIntensity:0.7,
      envMapIntensity:1.8}),
    windowWarm:glow(0xffd9a0),windowCool:glow(0xbfe8ff),
    windowInst:glow(0xffffff),
    hangarGlow:glow(0xffb45c),
    lightAmber:glow(0xffc65c),lightCyan:glow(0x6ff3ff),
    lightRed:glow(0xff4d5e),lightWhite:glow(0xffffff),
    engine:glow(0xd8f4ff),engineWarm:glow(0xff9a3c),
    core:glow(0xff3355),
    laser:new THREE.MeshBasicMaterial({color:0xff2233,transparent:true,
      opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false}),
    laserHalo:new THREE.MeshBasicMaterial({color:0xff6677,transparent:true,
      opacity:0.28,blending:THREE.AdditiveBlending,depthWrite:false}),
    tractor:new THREE.MeshBasicMaterial({color:0x53e6ff,transparent:true,
      opacity:0.16,blending:THREE.AdditiveBlending,depthWrite:false,
      side:THREE.DoubleSide})
  };
  return _fleetMats;
}
function fleetMesh(geo,mat,x,y,z,sx,sy,sz){
  var m=new THREE.Mesh(geo,mat);
  m.position.set(x||0,y||0,z||0);
  if(sx!==undefined) m.scale.set(sx,sy,sz);
  m.frustumCulled=false;
  return m;
}
function fleetBox(mat,w,h,d,x,y,z,rx,ry,rz){
  var m=fleetMesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  if(rx||ry||rz) m.rotation.set(rx||0,ry||0,rz||0);
  return m;
}
function fleetCyl(mat,r1,r2,len,x,y,z,rx,ry,rz,seg){
  var m=fleetMesh(new THREE.CylinderGeometry(r1,r2,len,seg||12),
    mat,x,y,z);
  if(rx||ry||rz) m.rotation.set(rx||0,ry||0,rz||0);
  return m;
}
/* Detalle menudo instanciado: cajas de maquinaria, depósitos y
   conductos con tonos de gris por instancia. Un solo draw call. */
function fleetGreebles(list,rnd){
  var M=fleetMats();
  var inst=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
    M.greeble,list.length);
  inst.frustumCulled=false;
  var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),
      e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3(),
      col=new THREE.Color();
  list.forEach(function(it,i){
    e.set(it.rx||0,it.ry||0,it.rz||0); q.setFromEuler(e);
    p.set(it.x,it.y,it.z); s.set(it.w,it.h,it.d);
    m4.compose(p,q,s);
    inst.setMatrixAt(i,m4);
    var shade=it.shade!==undefined?it.shade:0.34+rnd()*0.4;
    col.setRGB(shade*0.92,shade*0.98,shade*1.1);
    if(it.red) col.setRGB(shade*1.5,shade*0.42,shade*0.5);
    inst.setColorAt(i,col);
  });
  if(inst.instanceColor) inst.instanceColor.needsUpdate=true;
  return inst;
}
/* Ventanillas instanciadas: puntitos cálidos/fríos de verdad,
   no una textura borrosa. */
function fleetWindows(list){
  var M=fleetMats();
  var inst=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
    M.windowInst,list.length);
  inst.frustumCulled=false;
  var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),
      e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3(),
      col=new THREE.Color();
  list.forEach(function(it,i){
    e.set(0,it.ry||0,0); q.setFromEuler(e);
    p.set(it.x,it.y,it.z);
    s.set(it.w||0.055,it.h||0.032,it.d||0.02);
    m4.compose(p,q,s);
    inst.setMatrixAt(i,m4);
    col.set(it.cool?0xbfe8ff:0xffd9a0);
    inst.setColorAt(i,col);
  });
  if(inst.instanceColor) inst.instanceColor.needsUpdate=true;
  return inst;
}

/* Platillo semi-realista: casco torneado con paneles
   blindados y desgaste, anillo de blindaje segmentado,
   cúpula de cristal oscuro con interior encendido, dos filas
   de ventanillas, torretas ventrales que buscan blanco,
   campanas de motor incandescentes, radiadores, mástil
   sensor con plato, abrazaderas de atraque y luces de borde
   en secuencia perseguidora. Radio ~1 en unidades locales. */
function buildSaucer(destroyer){
  var M=fleetMats(), g=new THREE.Group(), lights=[], chase=[],
      turrets=[];
  var rnd=fleetRng(destroyer?99173:51739);
  var pts=[];
  [[0.02,-0.30],[0.42,-0.26],[0.78,-0.14],[1.0,0.02],[0.92,0.14],
   [0.62,0.26],[0.34,0.34],[0.05,0.38]].forEach(function(p){
    pts.push(new THREE.Vector2(p[0],p[1]));
  });
  var hull=fleetMesh(new THREE.LatheGeometry(pts,44),
    destroyer?M.hullDark:M.hullLit);
  hull.castShadow=true; hull.receiveShadow=true;
  g.add(hull);
  /* Blindaje segmentado del borde: placas instanciadas con
     tonos propios, como el anillo de una nave de guerra */
  var segList=[];
  for(var sg=0;sg<28;sg++){
    var sa=sg/28*Math.PI*2;
    segList.push({x:Math.cos(sa)*0.985,y:0.0,z:Math.sin(sa)*0.985,
      w:0.20,h:0.15,d:0.055,ry:-sa+Math.PI/2,rz:0.10,
      red:sg%7===0,shade:0.40+rnd()*0.34});
  }
  g.add(fleetGreebles(segList,rnd));
  /* Maquinaria sobre el casco superior */
  var topList=[];
  for(var ti=0;ti<34;ti++){
    var ta=rnd()*Math.PI*2,tr=0.40+rnd()*0.42;
    topList.push({x:Math.cos(ta)*tr,y:0.30-tr*0.16,z:Math.sin(ta)*tr,
      w:0.05+rnd()*0.13,h:0.03+rnd()*0.06,d:0.05+rnd()*0.11,
      ry:-ta,red:rnd()<0.06});
  }
  g.add(fleetGreebles(topList,rnd));
  var dome=fleetMesh(new THREE.SphereGeometry(0.34,26,18),M.glass,
    0,0.34,0,1,0.72,1);
  g.add(dome);
  /* Marco de la cúpula y interior tenue tras el cristal */
  var domeFrame=fleetMesh(new THREE.TorusGeometry(0.335,0.022,8,36),
    M.darkMetal,0,0.36,0);
  domeFrame.rotation.x=Math.PI/2;
  g.add(domeFrame);
  for(var df=0;df<4;df++){
    var dfa=df/4*Math.PI*2+0.4;
    var rib=fleetBox(M.darkMetal,0.03,0.20,0.03,
      Math.cos(dfa)*0.27,0.47,Math.sin(dfa)*0.27,0,0,0);
    rib.rotation.z=Math.cos(dfa)*0.65;
    rib.rotation.x=-Math.sin(dfa)*0.65;
    g.add(rib);
  }
  g.add(fleetMesh(new THREE.SphereGeometry(0.20,14,10),
    destroyer?M.lightRed:M.lightAmber,0,0.36,0,1,0.6,1));
  var ring=fleetMesh(new THREE.TorusGeometry(0.97,0.045,10,52),
    destroyer?M.accent:M.gold,0,0.10,0);
  ring.rotation.x=Math.PI/2;
  g.add(ring);
  var trim=fleetMesh(new THREE.TorusGeometry(0.66,0.02,8,44),M.darkMetal,
    0,0.27,0);
  trim.rotation.x=Math.PI/2;
  g.add(trim);
  var lightGeo=new THREE.SphereGeometry(0.052,10,8);
  for(var i=0;i<14;i++){
    var a=i/14*Math.PI*2;
    var li=fleetMesh(lightGeo,i%2?M.lightAmber:M.lightCyan,
      Math.cos(a)*0.99,-0.09,Math.sin(a)*0.99);
    chase.push(li); g.add(li);
  }
  /* Dos filas de ventanillas encendidas */
  var wins=[];
  for(var wi=0;wi<20;wi++){
    var wa=wi/20*Math.PI*2;
    if(wi%5!==4)
      wins.push({x:Math.cos(wa)*0.81,y:0.18,z:Math.sin(wa)*0.81,
        ry:-wa+Math.PI/2,w:0.065,h:0.032,d:0.02,cool:wi%3===0});
    if(wi%2===0)
      wins.push({x:Math.cos(wa+0.16)*0.88,y:-0.02,
        z:Math.sin(wa+0.16)*0.88,ry:-wa-0.16+Math.PI/2,
        w:0.05,h:0.026,d:0.02,cool:wi%4===0});
  }
  g.add(fleetWindows(wins));
  /* Torretas ventrales que barren buscando blanco */
  [0.55,-0.55].forEach(function(z){
    var pod=fleetBox(M.hullDark,0.34,0.12,0.30,0.30,-0.24,z);
    g.add(pod);
    var tur=buildTurret(0.34,false);
    tur.position.set(0.34,-0.30,z);
    tur.rotation.x=Math.PI;
    tur.userData.baseYaw=z>0?-0.5:0.5;
    tur.rotation.y=tur.userData.baseYaw;
    turrets.push(tur); g.add(tur);
  });
  var core=fleetMesh(new THREE.SphereGeometry(0.20,20,14),
    destroyer?M.core:M.lightCyan,0,-0.30,0,1,0.6,1);
  g.add(core);
  var coreRing=fleetMesh(new THREE.TorusGeometry(0.24,0.032,8,30),
    M.accent,0,-0.31,0);
  coreRing.rotation.x=Math.PI/2;
  g.add(coreRing);
  var coreGlow=fleetGlow(destroyer?0xff3355:0x53e6ff,0.95,0.75);
  coreGlow.position.set(0,-0.36,0);
  g.add(coreGlow);
  /* Campanas de motor ventrales incandescentes */
  var engineGlows=[];
  for(var nz=0;nz<6;nz++){
    var na=nz/6*Math.PI*2+0.4;
    var bell=buildEngineBell(0.085);
    bell.position.set(Math.cos(na)*0.54,-0.20,Math.sin(na)*0.54);
    bell.rotation.z=Math.PI/2; /* la boca mira hacia abajo */
    engineGlows.push(bell.userData);
    g.add(bell);
  }
  /* Radiadores y aletas */
  var finGeo=new THREE.BoxGeometry(0.05,0.30,0.42);
  for(var f=0;f<3;f++){
    var fa=f/3*Math.PI*2+0.5;
    var fin=fleetMesh(finGeo,destroyer?M.accent:M.hullDark,
      Math.cos(fa)*0.55,0.34,Math.sin(fa)*0.55);
    fin.rotation.y=-fa; fin.rotation.z=0.5;
    fin.castShadow=true;
    g.add(fin);
    var rad=fleetBox(M.radiator,0.30,0.16,0.025,
      Math.cos(fa+1.05)*0.72,0.20,Math.sin(fa+1.05)*0.72);
    rad.rotation.y=-(fa+1.05)+Math.PI/2;
    rad.rotation.x=0.35;
    g.add(rad);
  }
  /* Abrazaderas de atraque bajo el borde */
  for(var dc=0;dc<4;dc++){
    var dca=dc/4*Math.PI*2+0.78;
    g.add(fleetBox(M.darkMetal,0.16,0.14,0.10,
      Math.cos(dca)*0.80,-0.20,Math.sin(dca)*0.80,0,-dca,0));
  }
  /* Mástil sensor con plato y antenas látigo */
  g.add(fleetMesh(new THREE.CylinderGeometry(0.016,0.024,0.40,8),
    M.engineMetal,0,0.74,0));
  var dish=fleetMesh(
    new THREE.SphereGeometry(0.13,16,8,0,Math.PI*2,0,1.05),
    M.hullPale,0.05,0.92,0);
  dish.rotation.z=2.2;
  dish.material=M.hullPale.clone();
  dish.material.side=THREE.DoubleSide;
  g.add(dish);
  [0.30,-0.30].forEach(function(z){
    g.add(fleetCyl(M.darkMetal,0.007,0.010,0.34,0.22,0.62,z,
      z>0?0.3:-0.3,0,-0.25,6));
  });
  var tip=fleetMesh(new THREE.SphereGeometry(0.05,10,8),M.lightRed,0,0.97,0);
  lights.push(tip); g.add(tip);
  g.userData={ring:ring,lights:lights,core:core,kind:"saucer",
    tick:function(t){
      var s=0.9+Math.sin(t*4.4)*0.14;
      coreGlow.scale.set(s,s,1);
      chase.forEach(function(li,k){
        var pulse=Math.pow(Math.max(0,Math.sin(t*4.6-k*0.62)),3);
        var sc=0.35+pulse*1.45;
        li.scale.set(sc,sc,sc);
      });
      turrets.forEach(function(tr,k){
        tr.rotation.y=tr.userData.baseYaw+
          Math.sin(t*0.5+tr.userData.phase+k*2.1)*0.55;
      });
      engineGlows.forEach(function(eg,k){
        var es=eg.baseGlow*(0.9+0.14*Math.sin(t*24+k*2.9));
        eg.glow.scale.set(es,es,1);
      });
      dish.rotation.y=t*1.3;
    }};
  return g;
}

/* Torreta doble semi-realista: base giratoria, casamata con
   frente inclinado, dos cañones con freno de boca y sensor.
   Barre en guiñada buscando blanco (tick de la nave). */
function buildTurret(s,heavy){
  var M=fleetMats(),g=new THREE.Group();
  g.add(fleetCyl(M.darkMetal,0.17,0.20,0.10,0,0.05,0,0,0,0,14));
  var house=fleetBox(M.hull,0.38,0.17,0.34,0,0.17,0);
  house.castShadow=true;
  g.add(house);
  var face=fleetBox(M.hullDark,0.20,0.15,0.32,0.20,0.15,0,0,0,-0.5);
  g.add(face);
  g.add(fleetBox(M.accent,0.30,0.035,0.36,-0.02,0.27,0));
  var barrelLen=heavy?0.78:0.56;
  [-0.085,0.085].forEach(function(z){
    var barrel=fleetCyl(M.engineMetal,0.026,0.034,barrelLen,
      0.28+barrelLen/2,0.20,z,0,0,-Math.PI/2+0.10,10);
    g.add(barrel);
    g.add(fleetCyl(M.darkMetal,0.048,0.048,0.10,
      0.30+barrelLen,0.20+barrelLen*0.10,z,0,0,-Math.PI/2+0.10,10));
  });
  g.add(fleetMesh(new THREE.SphereGeometry(0.055,12,9),M.glass,
    -0.10,0.30,0.10));
  g.scale.setScalar(s||1);
  g.userData.phase=Math.random()*6.28;
  g.userData.baseYaw=0;
  return g;
}

/* Campana de motor: tobera torneada, garganta incandescente y
   resplandor. Apunta a -X (hacia popa). */
function buildEngineBell(r){
  var M=fleetMats(),g=new THREE.Group();
  var pts=[];
  [[0.30,0],[0.34,0.10],[0.40,0.24],[0.55,0.42],[0.78,0.62],
   [1.0,0.80]].forEach(function(p){
    pts.push(new THREE.Vector2(p[0]*r,p[1]*r*1.5));
  });
  var bell=fleetMesh(new THREE.LatheGeometry(pts,22),M.engineMetal);
  bell.rotation.z=Math.PI/2; /* eje Y -> -X: la boca mira a popa */
  g.add(bell);
  var throat=fleetMesh(new THREE.CircleGeometry(r*0.82,22),M.engine,
    -r*1.14,0,0);
  throat.rotation.y=-Math.PI/2;
  g.add(throat);
  var hot=fleetMesh(new THREE.CircleGeometry(r*0.42,18),M.lightWhite,
    -r*1.16,0,0);
  hot.rotation.y=-Math.PI/2;
  g.add(hot);
  var glow=fleetGlow(0x7fd8ff,r*4.6,0.8);
  glow.position.set(-r*1.45,0,0);
  g.add(glow);
  g.userData.glow=glow;
  g.userData.baseGlow=r*4.6;
  return g;
}

/* Casco-daga extruido con bisel: la silueta de nave capital.
   pts = [x, semiancho] de proa a popa; se espeja el otro lado. */
function fleetDaggerHull(pts,depth,bevel,mat){
  var shape=new THREE.Shape();
  shape.moveTo(pts[0][0],pts[0][1]);
  for(var i=1;i<pts.length;i++) shape.lineTo(pts[i][0],pts[i][1]);
  for(var j=pts.length-1;j>=0;j--) shape.lineTo(pts[j][0],-pts[j][1]);
  shape.closePath();
  var geo=new THREE.ExtrudeGeometry(shape,{
    depth:depth,bevelEnabled:true,bevelThickness:bevel,
    bevelSize:bevel*0.92,bevelSegments:2,steps:1});
  geo.rotateX(-Math.PI/2); /* forma XY -> planta XZ, extrusión -> +Y */
  var mesh=fleetMesh(geo,mat);
  mesh.castShadow=true;
  return mesh;
}

/* Rótulo pintado en el casco, como los buques de verdad. */
function fleetNameDecal(text,sub){
  var c=fleetCanvas(1024,160),x=c.getContext("2d");
  x.clearRect(0,0,1024,160);
  x.fillStyle="rgba(240,244,250,0.92)";
  x.font="700 74px Arial, sans-serif";
  x.textAlign="center";
  x.fillText(text,512,78);
  x.fillStyle="rgba(255,90,110,0.95)";
  x.fillRect(212,100,600,7);
  x.fillStyle="rgba(210,220,235,0.8)";
  x.font="600 40px Arial, sans-serif";
  x.fillText(sub,512,148);
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;
  tex.anisotropy=4;
  var m=new THREE.Mesh(new THREE.PlaneGeometry(1.28,0.20),
    new THREE.MeshBasicMaterial({map:tex,transparent:true,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  m.frustumCulled=false;
  m.renderOrder=3;
  return m;
}

/* Nave nodriza / Destructor semi-realista: casco-daga en
   terrazas con paneles y desgaste, trincheras con hangares,
   torretas que barren, anillo de atraque con luces que persiguen,
   bloque de motores incandescente, torre de mando con radar,
   radiadores al rojo, estrobos y el nombre en el casco.
   Local: +X proa, +Y arriba. Largo ~6,3, ancho ~3 (anillo). */
function buildMothership(){
  var M=fleetMats(),g=new THREE.Group(),lights=[],strobes=[],
      beacons=[],turrets=[],engineGlows=[],chase=[];
  var rnd=fleetRng(424242);
  var tier=(typeof effectiveTier==="function")?effectiveTier():2;
  var detail=tier<=0?0.45:tier===1?0.7:1;

  /* --- Casco en tres terrazas --- */
  var hullPts=[[2.95,0.02],[2.25,0.40],[1.25,0.80],[0.25,1.03],
    [-1.15,1.16],[-2.30,1.20],[-2.58,1.02]];
  var hull=fleetDaggerHull(hullPts,0.50,0.10,M.hullBig);
  hull.position.y=-0.25; hull.receiveShadow=true;
  g.add(hull);
  var tier2Pts=hullPts.map(function(p){ return [p[0]*0.80-0.30,p[1]*0.70]; });
  var tier2=fleetDaggerHull(tier2Pts,0.30,0.07,M.hullBigLit);
  tier2.position.y=0.27; tier2.receiveShadow=true;
  g.add(tier2);
  var tier3Pts=hullPts.map(function(p){ return [p[0]*0.58-0.62,p[1]*0.46]; });
  var tier3=fleetDaggerHull(tier3Pts,0.24,0.06,M.hullBig);
  tier3.position.y=0.56; tier3.receiveShadow=true;
  g.add(tier3);
  /* Franja de guerra carmesí sobre la proa */
  g.add(fleetBox(M.accent,1.15,0.05,0.30,2.02,0.37,0,0,0,-0.05));
  /* Espina dorsal con conductos */
  g.add(fleetBox(M.hullDark,2.70,0.13,0.26,-0.55,0.91,0));
  [-0.10,0.10].forEach(function(z){
    g.add(fleetCyl(M.engineMetal,0.035,0.035,2.45,-0.55,1.00,z,
      0,0,Math.PI/2,10));
  });
  /* Proa: sensor, tubo pitot y luces de aterrizaje */
  g.add(fleetBox(M.hullDark,0.52,0.12,0.30,2.28,0.40,0,0,0,-0.06));
  g.add(fleetCyl(M.engineMetal,0.014,0.02,0.55,3.18,0.02,0,
    0,0,-Math.PI/2,8));
  [-0.13,0.13].forEach(function(z){
    var lamp=fleetMesh(new THREE.SphereGeometry(0.045,10,8),
      M.lightWhite,2.55,0.38,z);
    lights.push(lamp); g.add(lamp);
    var lampGlow=fleetGlow(0xfff2d8,0.34,0.55);
    lampGlow.position.set(2.60,0.38,z);
    g.add(lampGlow);
  });

  /* --- Trincheras laterales siguiendo el afilado del casco --- */
  var edge=[[1.25,0.89],[0.25,1.12],[-1.15,1.25],[-2.30,1.29]];
  var wins=[];
  [1,-1].forEach(function(side){
    for(var si=0;si<edge.length-1;si++){
      var ax=edge[si][0],az=edge[si][1]*side,
          bx=edge[si+1][0],bz=edge[si+1][1]*side;
      var dx=bx-ax,dz=bz-az,len=Math.sqrt(dx*dx+dz*dz);
      var ox=dz/len*side,oz=-dx/len*side; /* normal hacia fuera */
      if(oz*side<0){ ox=-ox; oz=-oz; }
      var mx=(ax+bx)/2+ox*0.03,mz=(az+bz)/2+oz*0.03;
      var trench=fleetBox(M.darkMetal,len+0.08,0.22,0.17,
        mx,-0.02,mz,0,Math.atan2(-dz,dx),0);
      g.add(trench);
      var faceYaw=Math.atan2(ox,oz);
      var nWin=Math.floor(len/0.15);
      for(var wi=0;wi<nWin;wi++){
        if(rnd()<0.24) continue;
        var tt=(wi+0.5)/nWin;
        if(si===1&&Math.abs(tt-0.5)<0.46) continue; /* el rótulo */
        wins.push({x:ax+dx*tt+ox*0.09,y:0.03+(wi%2)*0.07,
          z:az+dz*tt+oz*0.09,ry:faceYaw,cool:wi%4===0});
      }
      /* Hangares encendidos a proa y popa de la trinchera */
      if(si!==1){
        [0.5].forEach(function(ht){
          var hg=new THREE.Group();
          hg.position.set(ax+dx*ht+ox*0.055,-0.03,az+dz*ht+oz*0.055);
          hg.rotation.y=faceYaw;
          hg.add(fleetBox(M.darkMetal,0.60,0.32,0.10,0,0,0));
          hg.add(fleetBox(M.hangarGlow,0.50,0.22,0.03,0,0,0.045));
          hg.add(fleetBox(M.accent,0.62,0.045,0.04,0,0.185,0.05));
          hg.add(fleetBox(M.lightAmber,0.62,0.03,0.04,0,-0.175,0.05));
          /* Un caza aparcado dentro, en silueta */
          hg.add(fleetBox(M.darkMetal,0.30,0.055,0.03,0,-0.05,0.065));
          hg.add(fleetBox(M.darkMetal,0.10,0.10,0.03,-0.08,-0.02,0.065));
          g.add(hg);
        });
      }
      if(si===1){
        /* El nombre pintado en la trinchera, como un buque */
        var decal=fleetNameDecal("EL DESTRUCTOR","FLOTA DE OTRA GALAXIA");
        decal.position.set(mx+ox*0.095,-0.02,mz+oz*0.095);
        decal.rotation.y=faceYaw;
        g.add(decal);
      }
    }
    /* Fila de ventanillas de la segunda terraza */
    for(var vx=-1.9;vx<1.45;vx+=0.17){
      if(rnd()<0.3) continue;
      var half=0.30+0.55*Math.max(0,Math.min(1,(1.6-vx)/3.6));
      wins.push({x:vx,y:0.46,z:side*(half+0.06),
        ry:side>0?0:Math.PI,cool:rnd()<0.25});
    }
  });

  /* --- Torre de mando, radar y mástiles --- */
  var towerBase=fleetCyl(M.hullBigLit,0.36,0.50,0.56,-1.15,1.10,0,
    0,Math.PI/4,0,4);
  towerBase.scale.set(1,1,1.3); towerBase.castShadow=true;
  g.add(towerBase);
  g.add(fleetBox(M.hullDark,0.52,0.22,0.62,-1.15,1.44,0));
  var head=fleetBox(M.hullLit,0.62,0.30,0.94,-1.15,1.68,0);
  head.castShadow=true;
  g.add(head);
  g.add(fleetBox(M.windowCool,0.03,0.11,0.80,-0.83,1.72,0));
  [1,-1].forEach(function(side){
    g.add(fleetBox(M.windowWarm,0.48,0.10,0.03,-1.15,1.72,side*0.48));
  });
  g.add(fleetBox(M.darkMetal,0.72,0.07,1.02,-1.15,1.87,0));
  g.add(fleetMesh(new THREE.SphereGeometry(0.17,18,12),M.glass,
    -1.34,1.97,0,1,0.78,1));
  [0.30,-0.30].forEach(function(z,i){
    g.add(fleetCyl(M.engineMetal,0.016,0.024,0.72,-1.40,2.22,z,0,0,0,8));
    g.add(fleetBox(M.darkMetal,0.30,0.025,0.025,-1.40,2.38,z));
    var tipL=fleetMesh(new THREE.SphereGeometry(0.05,10,8),
      i?M.lightWhite:M.lightRed,-1.40,2.60,z);
    (i?strobes:beacons).push(tipL);
    lights.push(tipL); g.add(tipL);
  });
  var radar=new THREE.Group();
  radar.position.set(-0.86,2.02,0.32);
  g.add(fleetCyl(M.engineMetal,0.03,0.04,0.34,-0.86,1.90,0.32,0,0,0,8));
  var dish=fleetMesh(
    new THREE.SphereGeometry(0.25,20,10,0,Math.PI*2,0,1.05),
    M.hullPale,0,0.05,0);
  dish.rotation.z=2.35;
  dish.material=M.hullPale.clone();
  dish.material.side=THREE.DoubleSide;
  radar.add(dish);
  radar.add(fleetCyl(M.darkMetal,0.012,0.012,0.30,0.10,0.12,0,
    0,0,-1.1,6));
  g.add(radar);

  /* --- Torretas: dorsales, ventrales y de costado --- */
  function placeTurret(x,y,z,s,yaw,flip,heavy){
    var t=buildTurret(s,heavy);
    t.position.set(x,y,z);
    if(flip) t.rotation.x=Math.PI;
    t.userData.baseYaw=yaw;
    t.rotation.y=yaw;
    turrets.push(t); g.add(t);
    return t;
  }
  placeTurret(1.05,0.63,0.40,0.95,-0.22,false,false);
  placeTurret(1.05,0.63,-0.40,0.95,0.22,false,false);
  placeTurret(-0.55,0.63,0.54,1.08,-0.35,false,false);
  placeTurret(-0.55,0.63,-0.54,1.08,0.35,false,false);
  placeTurret(1.35,-0.35,0.38,0.9,-0.2,true,false);
  placeTurret(1.35,-0.35,-0.38,0.9,0.2,true,false);
  [1,-1].forEach(function(side){
    var spon=fleetBox(M.hullBig,0.88,0.28,0.44,-1.45,0.04,side*1.30,
      0,-side*0.16,0);
    spon.castShadow=true;
    g.add(spon);
    placeTurret(-1.45,0.18,side*1.32,1.12,-side*0.72,false,true);
    var nav=fleetMesh(new THREE.SphereGeometry(0.05,10,8),
      side>0?M.lightRed:M.lightCyan,-1.45,0.24,side*1.56);
    lights.push(nav); g.add(nav);
  });

  /* --- Anillo de atraque segmentado con luces perseguidoras --- */
  var ringGroup=new THREE.Group();
  ringGroup.position.set(-2.02,0,0);
  var ringTorus=fleetMesh(new THREE.TorusGeometry(1.5,0.055,10,64),
    M.darkMetal);
  ringTorus.rotation.y=Math.PI/2;
  ringGroup.add(ringTorus);
  var segList=[];
  for(var sg=0;sg<30;sg++){
    var sa=sg/30*Math.PI*2;
    segList.push({x:0,y:Math.cos(sa)*1.5,z:Math.sin(sa)*1.5,
      w:0.20,h:0.15,d:0.30,rx:sa,red:sg%6===0,
      shade:0.42+((sg*37)%10)/38});
  }
  ringGroup.add(fleetGreebles(segList,rnd));
  var chaseN=tier<=1?10:18;
  for(var ci=0;ci<chaseN;ci++){
    var ca=ci/chaseN*Math.PI*2;
    var cl=fleetMesh(new THREE.SphereGeometry(0.045,10,8),
      ci%3?M.lightCyan:M.lightRed,0.13,Math.cos(ca)*1.5,Math.sin(ca)*1.5);
    chase.push(cl); ringGroup.add(cl);
  }
  [0.785,2.356,3.927,5.498].forEach(function(a){
    ringGroup.add(fleetCyl(M.engineMetal,0.045,0.045,0.66,
      0,Math.cos(a)*1.21,Math.sin(a)*1.21,a,0,0,10));
  });
  var ringStrobe=fleetMesh(new THREE.SphereGeometry(0.055,10,8),
    M.lightWhite,0.13,1.56,0);
  strobes.push(ringStrobe); lights.push(ringStrobe);
  ringGroup.add(ringStrobe);
  g.add(ringGroup);

  /* --- Bloque de motores y radiadores --- */
  g.add(fleetBox(M.hullBigDark,0.68,0.74,2.18,-2.62,0,0));
  g.add(fleetBox(M.accent,0.70,0.10,2.20,-2.62,0.40,0));
  g.add(fleetBox(M.darkMetal,0.70,0.12,2.20,-2.62,-0.42,0));
  [[0,0.30],[0.55,0.25],[-0.55,0.25],[1.02,0.20],[-1.02,0.20]]
    .forEach(function(cfg){
      var bell=buildEngineBell(cfg[1]);
      bell.position.set(-2.92,0,cfg[0]);
      engineGlows.push(bell.userData);
      g.add(bell);
    });
  [1,-1].forEach(function(side){
    var rad=fleetBox(M.radiator,0.95,0.52,0.05,-2.18,0.46,side*1.02,
      side*0.55,0,0.12);
    g.add(rad);
    g.add(fleetBox(M.darkMetal,0.99,0.06,0.07,-2.18,0.70,side*1.16,
      side*0.55,0,0.12));
  });
  var sternBeacon=fleetMesh(new THREE.SphereGeometry(0.05,10,8),
    M.lightRed,-2.98,0.44,0);
  beacons.push(sternBeacon); lights.push(sternBeacon);
  g.add(sternBeacon);

  /* --- Quilla ventral y núcleo del rayo principal --- */
  g.add(fleetBox(M.hullBigDark,3.40,0.24,0.56,-0.10,-0.44,0));
  g.add(fleetCyl(M.darkMetal,0.35,0.42,0.24,0.75,-0.54,0,0,0,0,20));
  var coreRing=fleetMesh(new THREE.TorusGeometry(0.30,0.045,10,32),
    M.accent,0.75,-0.63,0);
  coreRing.rotation.x=Math.PI/2;
  g.add(coreRing);
  var core=fleetMesh(new THREE.SphereGeometry(0.21,22,16),M.core,
    0.75,-0.64,0);
  g.add(core);
  var coreGlow=fleetGlow(0xff3355,1.25,0.85);
  coreGlow.position.set(0.75,-0.72,0);
  g.add(coreGlow);
  /* Su luz roja se derrama sobre tu mundo */
  var coreLight=new THREE.PointLight(0xff3344,1.5,0.95,1.7);
  coreLight.position.set(0.75,-0.90,0);
  g.add(coreLight);
  /* Bahía ventral encendida: de ahí salen los cazas */
  g.add(fleetBox(M.darkMetal,1.15,0.09,0.72,-1.20,-0.56,0));
  var hangar=fleetBox(M.hangarGlow,0.98,0.035,0.56,-1.20,-0.60,0);
  g.add(hangar);

  /* --- Detalle menudo: maquinaria sobre las cubiertas --- */
  var greebles=[];
  function scatter(n,y,x0,x1,halfFn){
    for(var i=0;i<n*detail;i++){
      var gx=x0+rnd()*(x1-x0);
      var half=halfFn(gx);
      var gz=(rnd()*2-1)*half;
      var gh=0.04+rnd()*0.13;
      greebles.push({x:gx,y:y+gh/2,z:gz,
        w:0.08+rnd()*0.30,h:gh,d:0.08+rnd()*0.26,
        ry:rnd()<0.8?0:(rnd()-0.5)*0.7,red:rnd()<0.05});
    }
  }
  scatter(95,0.64,-2.05,1.75,function(x){
    return Math.max(0.08,0.62-Math.max(0,x-0.4)*0.30); });
  scatter(42,0.86,-1.95,0.85,function(x){
    return Math.max(0.06,0.40-Math.max(0,x)*0.22); });
  scatter(26,0.44,-2.90,-2.35,function(){ return 0.92; });
  scatter(30,-0.57,-1.75,1.55,function(){ return 0.20; });
  /* Depósitos cilíndricos junto a la espina */
  [-1.75,-0.15,0.55].forEach(function(x){
    [0.34,-0.34].forEach(function(z){
      g.add(fleetCyl(M.hullPale,0.11,0.11,0.52,x,0.98,z,
        0,0,Math.PI/2,14));
      g.add(fleetMesh(new THREE.SphereGeometry(0.11,14,10),M.accent,
        x+0.26,0.98,z,0.6,1,1));
    });
  });
  g.add(fleetGreebles(greebles,rnd));
  if(wins.length) g.add(fleetWindows(wins));

  /* Animación viva de la nave: torretas barriendo, radar,
     luces del anillo persiguiéndose, estrobos dobles, balizas,
     motores parpadeando y radiadores respirando calor. */
  function tick(t){
    turrets.forEach(function(tr,i){
      tr.rotation.y=tr.userData.baseYaw+
        Math.sin(t*0.34+tr.userData.phase+i)*0.42;
    });
    radar.rotation.y=t*0.9;
    chase.forEach(function(cl,i){
      var pulse=Math.pow(Math.max(0,Math.sin(t*3.2-i*0.72)),3);
      var s=0.4+pulse*1.5;
      cl.scale.set(s,s,s);
    });
    var cyc=t%1.7;
    var strobeOn=(cyc<0.07)||(cyc>0.20&&cyc<0.27);
    strobes.forEach(function(st){
      var s=strobeOn?2.1:0.3;
      st.scale.set(s,s,s);
    });
    beacons.forEach(function(bc,i){
      var s=0.65+Math.max(0,Math.sin(t*2.6+i*1.9))*1.1;
      bc.scale.set(s,s,s);
    });
    engineGlows.forEach(function(eg,i){
      var s=eg.baseGlow*(0.92+0.10*Math.sin(t*23+i*2.7)+
        0.05*Math.sin(t*41+i*5.1));
      eg.glow.scale.set(s,s,1);
      eg.glow.material.opacity=0.72+0.16*Math.sin(t*19+i*3.3);
    });
    M.radiator.emissiveIntensity=0.48+Math.sin(t*1.7)*0.20;
    var cg=1.18+Math.sin(t*4.2)*0.20;
    coreGlow.scale.set(cg,cg,1);
    coreLight.intensity=1.35+Math.sin(t*4.2)*0.35;
  }
  g.userData={ring:null,lights:lights,core:core,hangar:hangar,
    kind:"mothership",tick:tick,turrets:turrets,
    engineGlows:engineGlows};
  return g;
}

/* Caza escolta semi-realista: fuselaje torneado con paneles
   blindados, cabina de cristal con marco, tomas de aire,
   alas en flecha extruidas con cercas y misiles bajo el ala,
   doble deriva, doble campana de motor incandescente, luces
   de formación y estrobos. Local: +X proa, largo ~1,9. */
function buildDart(){
  var M=fleetMats(), g=new THREE.Group(), lights=[], strobes=[];
  var rnd=fleetRng(31337);
  /* Fuselaje torneado: morro afilado, lomo y popa ancha */
  var pts=[];
  [[0.012,0.95],[0.10,0.72],[0.20,0.42],[0.27,0.05],[0.30,-0.35],
   [0.29,-0.68],[0.24,-0.88],[0.10,-0.94]].forEach(function(p){
    pts.push(new THREE.Vector2(p[0],p[1]));
  });
  var body=fleetMesh(new THREE.LatheGeometry(pts,26),M.hullLit);
  body.rotation.z=-Math.PI/2; /* eje Y -> +X: proa adelante */
  body.scale.set(1,1,0.82);
  body.castShadow=true; body.receiveShadow=true;
  g.add(body);
  /* Tubo pitot y sensor de morro */
  g.add(fleetCyl(M.engineMetal,0.008,0.014,0.34,1.10,0,0,
    0,0,-Math.PI/2,8));
  g.add(fleetMesh(new THREE.SphereGeometry(0.045,10,8),M.lightRed,
    0.88,-0.05,0));
  /* Espina dorsal con aviónica y detalle menudo */
  g.add(fleetBox(M.hullDark,0.95,0.10,0.16,-0.18,0.24,0));
  var spineList=[];
  for(var si=0;si<12;si++)
    spineList.push({x:-0.62+rnd()*0.95,y:0.31,z:(rnd()-0.5)*0.10,
      w:0.06+rnd()*0.14,h:0.03+rnd()*0.05,d:0.05+rnd()*0.08,
      red:rnd()<0.08});
  g.add(fleetGreebles(spineList,rnd));
  /* Cabina de cristal oscuro con marco */
  var cockpit=fleetMesh(new THREE.SphereGeometry(0.20,20,14),M.glass,
    0.30,0.20,0,1.45,0.72,0.82);
  g.add(cockpit);
  g.add(fleetBox(M.darkMetal,0.05,0.16,0.30,0.52,0.22,0,0,0,-0.5));
  g.add(fleetBox(M.darkMetal,0.04,0.14,0.28,0.10,0.26,0,0,0,0.35));
  g.add(fleetBox(M.darkMetal,0.46,0.035,0.045,0.30,0.335,0));
  /* Tomas de aire laterales con labio */
  [-1,1].forEach(function(s){
    g.add(fleetBox(M.hullDark,0.52,0.20,0.13,-0.02,-0.06,s*0.27));
    g.add(fleetBox(M.darkMetal,0.04,0.15,0.10,0.25,-0.06,s*0.27));
    g.add(fleetBox(M.accent,0.54,0.035,0.14,-0.02,0.055,s*0.27));
  });
  /* Alas en flecha extruidas con cerca, raíl y misil */
  var wingShape=new THREE.Shape();
  wingShape.moveTo(0.10,0.16);
  wingShape.lineTo(-0.52,0.92);
  wingShape.lineTo(-0.78,0.88);
  wingShape.lineTo(-0.62,0.14);
  wingShape.closePath();
  var wingGeo=new THREE.ExtrudeGeometry(wingShape,{
    depth:0.045,bevelEnabled:true,bevelThickness:0.016,
    bevelSize:0.014,bevelSegments:1});
  wingGeo.rotateX(-Math.PI/2);
  [-1,1].forEach(function(s){
    var wing=fleetMesh(wingGeo,M.hull,-0.05,-0.02,0);
    wing.scale.z=-s;
    wing.rotation.x=-s*0.07;
    wing.castShadow=true; wing.receiveShadow=true;
    g.add(wing);
    /* Franja de guerra y cerca aerodinámica */
    g.add(fleetBox(M.accent,0.62,0.02,0.10,-0.52,0.015,s*0.66,
      0,s*0.86,0));
    g.add(fleetBox(M.hullDark,0.44,0.09,0.02,-0.42,0.05,s*0.58,
      0,s*0.86,0));
    /* Misil bajo el ala: cuerpo, cabeza, aletas y motor */
    var missile=new THREE.Group();
    missile.position.set(-0.34,-0.13,s*0.60);
    missile.add(fleetCyl(M.hullPale,0.045,0.045,0.52,0,0,0,
      0,0,Math.PI/2,12));
    var mHead=fleetMesh(new THREE.ConeGeometry(0.045,0.16,12),
      M.accent,0.34,0,0);
    mHead.rotation.z=-Math.PI/2;
    missile.add(mHead);
    missile.add(fleetBox(M.darkMetal,0.10,0.16,0.015,-0.24,0,0));
    missile.add(fleetBox(M.darkMetal,0.10,0.015,0.16,-0.24,0,0));
    missile.add(fleetBox(M.darkMetal,0.30,0.05,0.04,0,0.07,0));
    g.add(missile);
    /* Cañón en la raíz del ala */
    g.add(fleetCyl(M.engineMetal,0.022,0.028,0.44,0.02,0.02,s*0.30,
      0,0,-Math.PI/2+0.04,10));
    var tip=fleetMesh(new THREE.SphereGeometry(0.055,10,8),
      s>0?M.lightRed:M.lightCyan,-0.70,0.03,s*0.90);
    lights.push(tip); g.add(tip);
    /* Luz de formación sobre el fuselaje */
    g.add(fleetBox(M.lightCyan,0.30,0.018,0.018,-0.30,0.10,s*0.245));
  });
  /* Doble deriva inclinada */
  var tailShape=new THREE.Shape();
  tailShape.moveTo(0.16,0);
  tailShape.lineTo(-0.30,0);
  tailShape.lineTo(-0.42,0.40);
  tailShape.lineTo(-0.16,0.42);
  tailShape.closePath();
  var tailGeo=new THREE.ExtrudeGeometry(tailShape,{
    depth:0.04,bevelEnabled:true,bevelThickness:0.012,
    bevelSize:0.01,bevelSegments:1});
  tailGeo.translate(0,0,-0.02);
  [-1,1].forEach(function(s){
    var tail=fleetMesh(tailGeo,s>0?M.accent:M.hullDark,
      -0.52,0.14,s*0.17);
    tail.rotation.x=s*0.38;
    tail.castShadow=true;
    g.add(tail);
    var strobe=fleetMesh(new THREE.SphereGeometry(0.04,8,6),
      M.lightWhite,-0.80,0.52,s*0.32);
    strobes.push(strobe); g.add(strobe);
  });
  /* Doble campana de motor incandescente */
  var engineGlows=[];
  [-0.14,0.14].forEach(function(z){
    var bell=buildEngineBell(0.125);
    bell.position.set(-0.88,0,z);
    engineGlows.push(bell.userData);
    g.add(bell);
  });
  g.add(fleetBox(M.darkMetal,0.16,0.30,0.46,-0.90,0,0));
  var engGlow=fleetGlow(0xff9a3c,0.85,0.8);
  engGlow.position.set(-1.12,0,0);
  g.add(engGlow);
  var beacon=fleetMesh(new THREE.SphereGeometry(0.04,8,6),M.lightRed,
    -0.20,0.36,0);
  lights.push(beacon); g.add(beacon);
  g.userData={ring:null,lights:lights,core:beacon,kind:"dart",
    tick:function(t){
      var s=0.80+Math.sin(t*27)*0.10;
      engGlow.scale.set(s,s,1);
      engineGlows.forEach(function(eg,k){
        var es=eg.baseGlow*(0.9+0.16*Math.sin(t*29+k*3.1));
        eg.glow.scale.set(es,es,1);
      });
      var cyc=t%1.7;
      var on=(cyc<0.07)||(cyc>0.20&&cyc<0.27);
      strobes.forEach(function(st){
        var sc=on?2.0:0.3;
        st.scale.set(sc,sc,sc);
      });
    }};
  return g;
}

/* ---------- Colocación sobre la esfera ---------- */
function fleetPos(lat,lon,r){
  var d=dirFromLatLon(lat,lon);
  return new THREE.Vector3(d[0]*r,d[1]*r,d[2]*r);
}
function fleetOrient(obj,lat,lon,spin){
  var d=dirFromLatLon(lat,lon);
  var normal=new THREE.Vector3(d[0],d[1],d[2]);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal);
  if(spin) obj.rotateY(spin);
}
function fleetBeamBetween(beam,from,to){
  var dir=new THREE.Vector3().subVectors(to,from);
  var len=Math.max(0.0001,dir.length());
  beam.position.copy(from).addScaledVector(dir,0.5);
  beam.scale.set(beam.userData.thick,len,beam.userData.thick);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),
    dir.normalize());
}

/* Blancos visuales de la flota: solo ciudades TUYAS.
   La colonia del Destructor es de ellos —no está en
   cities[]— y una ciudad tuya dentro de su escudo tampoco
   es blanco: ahí no distinguen lo suyo de lo tuyo, así
   que ni la orbitan ni le disparan ni abducen sobre ella
   (pedido del dueño, 2026-12-20). */
function fleetCityShielded(c){
  return typeof cityInsideColonyShield==="function"&&
    cityInsideColonyShield(c);
}
function fleetTargets(){
  var list=(typeof cities!=="undefined"?cities:[]).slice()
    .filter(function(c){ return !fleetCityShielded(c); })
    .sort(function(a,b){ return (b.pop||0)-(a.pop||0); })
    .slice(0,4)
    .map(function(c){ return {lat:c.lat,lon:c.lon,city:c}; });
  if(!list.length&&typeof humans!=="undefined"&&humans.length){
    var prey=null;
    for(var i=0;i<humans.length;i++){
      if(!humans[i].isFirst&&
         !(typeof isColonyGround==="function"&&
           isColonyGround(humans[i].lat,humans[i].lon,0.05))){
        prey=humans[i]; break;
      }
    }
    if(prey) list=[{lat:prey.lat,lon:prey.lon,city:null}];
  }
  if(!list.length){
    /* Sin blancos: un punto vacío lejos de su colonia */
    var fallback={lat:0.3,lon:0,city:null};
    var col=(typeof colonyState==="function")?colonyState():null;
    if(col&&typeof angDist==="function"&&
       angDist(fallback.lat,fallback.lon,col.lat,col.lon)<0.5)
      fallback={lat:clamp(col.lat+0.7,-1.2,1.2),
        lon:wrapLon(col.lon+2.4),city:null};
    list=[fallback];
  }
  return list;
}
function fleetWanted(){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var s=(typeof invasionState==="function")?invasionState():null;
  if(prog&&prog.alert)
    return {mode:"alert",destroyer:!!prog.alert.destroyer,
      extragalactic:!!prog.alert.extragalactic,
      portal:!!prog.alert.portal,invoked:!!prog.alert.invoked,
      colonyWar:!!prog.alert.colonyWar,
      colonyLat:prog.alert.colonyLat,colonyLon:prog.alert.colonyLon,
      warRange:prog.alert.warRange||0.42,
      encounterLat:prog.alert.encounterLat,
      encounterLon:prog.alert.encounterLon,
      key:"a:"+prog.alert.fromName+":"+(s?s.launched:0)};
  return null;
}
function fleetBuild(want){
  fleetDispose();
  var tier=(typeof effectiveTier==="function")?effectiveTier():2;
  var group=new THREE.Group();
  group.frustumCulled=false;
  three.globe.add(group);
  var targets=fleetTargets();
  if(want.colonyWar){
    /* Encuentro con la colonia: la flota solo orbita —y solo
       dispara a— las ciudades dentro de su radio. Nunca a
       ciudades lejanas y jamás a su propia colonia. */
    var inRange=(typeof cities!=="undefined"?cities:[])
      .filter(function(c){
        return typeof angDist==="function"&&
          angDist(c.lat,c.lon,want.colonyLat,want.colonyLon)<=
            want.warRange&&!fleetCityShielded(c);
      })
      .sort(function(a,b){ return (b.pop||0)-(a.pop||0); })
      .slice(0,4)
      .map(function(c){ return {lat:c.lat,lon:c.lon,city:c}; });
    if(inRange.length) targets=inRange;
    else{
      /* Sin blanco válido —la ciudad encontrada está dentro
         de su escudo o ya cayó— la flota espera de guardia
         sin disparar a nada: ni a su colonia ni a ciudades
         lejanas (holdFire en fleetUpdate) */
      var holdLat=want.encounterLat!==undefined?
        want.encounterLat:want.colonyLat;
      var holdLon=want.encounterLon!==undefined?
        want.encounterLon:want.colonyLon;
      targets=[{lat:holdLat,lon:holdLon,city:null,
        holdFire:true}];
    }
  }
  var ships=[];
  function addShip(obj,scale,target,phase,orbit,alt,kind){
    obj.scale.setScalar(scale);
    group.add(obj);
    ships.push({obj:obj,target:target,phase:phase,orbit:orbit,
      alt:alt,kind:kind,holdFire:!!target.holdFire,
      laserCd:Math.random()*2,abductCd:4+Math.random()*5,
      prisoners:[]});
  }
  var saucers=tier<=1?3:(want.destroyer?4:5);
  /* La flota de otra galaxia también trae nodriza y platillos
     oscuros: se reconoce de una mirada que no es de aquí. */
  var bigFleet=!!(want.destroyer||want.extragalactic);
  /* Con portal, la insignia del Destructor la trae mv-28
     saliendo del remolino; no duplicarla aquí. Toda flota trae
     su nave nodriza (mv-29): es la que, si sobrevive al lapso
     de 5 minutos, abre el rayo principal y lo destruye todo. */
  if(!want.portal)
    addShip(buildMothership(),bigFleet?0.052:0.043,
      targets[0],0,0.05,0.17,"mothership");
  for(var i=0;i<saucers;i++)
    addShip(buildSaucer(bigFleet),0.030,
      targets[i%targets.length],i*1.7,0.028+0.012*(i%3),
      0.105+0.018*(i%3),"saucer");
  /* Con portal, los cazas son los cientos del enjambre (mv-28) */
  var darts=want.portal?0:(tier<=1?1:3);
  for(var d=0;d<darts;d++)
    addShip(buildDart(),0.020,targets[d%targets.length],
      d*2.2+0.8,0.075,0.14+0.02*d,"dart");
  /* Rayos láser (núcleo + halo) y conos tractores reutilizables */
  var M=fleetMats(), beams=[];
  ships.forEach(function(sh){
    var laser=fleetMesh(new THREE.CylinderGeometry(0.5,0.5,1,6),M.laser);
    laser.userData.thick=0.0016; laser.visible=false; group.add(laser);
    var halo=fleetMesh(new THREE.CylinderGeometry(0.5,0.5,1,6),M.laserHalo);
    halo.userData.thick=0.0045; halo.visible=false; group.add(halo);
    var tractor=fleetMesh(
      new THREE.CylinderGeometry(0.16,1,1,18,1,true),M.tractor);
    tractor.userData.thick=0.030; tractor.visible=false; group.add(tractor);
    var dots=[];
    for(var k=0;k<4;k++){
      var dot=fleetMesh(new THREE.SphereGeometry(0.0035,6,5),
        k%2?M.lightAmber:M.hullPale);
      dot.visible=false; group.add(dot); dots.push(dot);
    }
    sh.laser=laser; sh.halo=halo; sh.tractor=tractor; sh.dots=dots;
    beams.push(laser,halo,tractor);
  });
  _fleet={group:group,ships:ships,key:want.key,
    mode:want.mode,destroyer:want.destroyer,
    extragalactic:!!want.extragalactic,portal:!!want.portal,
    invoked:!!want.invoked,retreat:0,age:0};
}
function fleetDispose(){
  if(!_fleet) return;
  if(_fleet.group.parent) _fleet.group.parent.remove(_fleet.group);
  _fleet.group.traverse(function(o){
    if(o.geometry) o.geometry.dispose();
  });
  _fleet=null;
}

/* Prisioneros: salen de su ciudad y vuelven si te salvas. */
function fleetAbduct(ship){
  var s=(typeof invasionState==="function")?invasionState():null;
  if(!s) return;
  if(typeof s.prisoners!=="number") s.prisoners=0;
  s.prisoners+=5;
  if(ship.target.city)
    ship.target.city.pop=Math.max(10,(ship.target.city.pop||10)-5);
}
function fleetReturnPrisoners(reason){
  var s=(typeof invasionState==="function")?invasionState():null;
  if(!s||!s.prisoners) return;
  var n=s.prisoners; s.prisoners=0;
  var t=fleetTargets()[0];
  if(t&&t.city) t.city.pop=(t.city.pop||0)+n;
  if(typeof programAnnounce==="function")
    programAnnounce("<strong>Prisioneros liberados.</strong> "+n+
      " de los tuyos vuelven a casa tras "+reason+".");
}

function fleetUpdate(dt){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready||!three.globe) return;
  dt=clamp(dt||0.016,0,0.05);
  _fleetTime+=dt;
  var want=fleetWanted();
  if(want&&(!_fleet||_fleet.key!==want.key)) fleetBuild(want);
  if(!want&&_fleet){
    if(_fleet.mode==="alert") fleetReturnPrisoners("repeler la invasión");
    _fleet.retreat+=dt;
    if(_fleet.retreat>5){ fleetDispose(); return; }
  }
  if(!_fleet) return;
  _fleet.age+=dt;
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var approach=1;
  if(_fleet.mode==="alert"&&prog&&prog.alert){
    var warn=prog.alert.warning||100;
    approach=clamp(1-(prog.alert.t||0)/Math.max(20,warn),0,1);
    approach=approach*approach*(3-2*approach);
    /* Invocada o por portal, la flota se ve desde el primer
       segundo descendiendo sobre las ciudades, no perdida en
       órbita alta durante un minuto (el «no aparece»).
       Y con la batalla de 5 minutos (mv-29) toda flota entra
       en rango en segundos: el lapso es para defenderte, no
       para verla bajar. */
    if(_fleet.portal||_fleet.invoked)
      approach=Math.max(approach,
        0.52+0.48*clamp(_fleet.age/16,0,1));
    approach=Math.max(approach,clamp(_fleet.age/13,0,1)*0.98);
  }
  if(_fleet.retreat>0) approach=clamp(1-_fleet.retreat/5,0,1);
  _fleet.ships.forEach(function(sh,idx){
    /* Derribada (mv-29): cae ardiendo bajo su control, sin
       disparar ni abducir. Saliendo por el portal tras la
       aniquilación, mv-29 también manda en su posición. */
    if(sh.dead||(typeof _battleDeparting!=="undefined"&&
       _battleDeparting)){
      sh.laser.visible=false; sh.halo.visible=false;
      sh.tractor.visible=false;
      sh.dots.forEach(function(dot){ dot.visible=false; });
      return;
    }
    var t=_fleetTime;
    var ang=t*(sh.kind==="dart"?0.55:0.22)+sh.phase;
    var lat=clamp(sh.target.lat+Math.cos(ang)*sh.orbit,-1.4,1.4);
    var lon=wrapLon(sh.target.lon+Math.sin(ang)*sh.orbit/
      Math.max(0.3,Math.cos(sh.target.lat)));
    var alt=sh.alt*approach+(1-approach)*0.55+
      Math.sin(t*1.6+sh.phase)*0.006;
    var r=((typeof surfRadius==="function")?surfRadius(lat,lon):1)+alt;
    sh.obj.position.copy(fleetPos(lat,lon,r));
    fleetOrient(sh.obj,lat,lon,
      sh.kind==="saucer"?t*0.7+sh.phase:ang+Math.PI/2);
    if(sh.obj.userData.ring)
      sh.obj.userData.ring.rotation.z=t*(sh.kind==="mothership"?0.9:2.2);
    sh.obj.userData.lights.forEach(function(li,k){
      var on=Math.sin(t*6+k*1.05+sh.phase)>-0.15;
      var sc=on?1:0.35;
      li.scale.set(sc,sc,sc);
    });
    if(sh.obj.userData.core){
      var pulse=1+Math.sin(t*4+sh.phase)*0.18;
      sh.obj.userData.core.scale.set(pulse,pulse*0.6,pulse);
    }
    /* Animación propia de la nave semi-realista (torretas,
       radar, estrobos, motores…): manda sobre el parpadeo
       genérico de arriba en las piezas que controla. */
    if(sh.obj.userData.tick) sh.obj.userData.tick(t+sh.phase);
    /* Láseres al acercarse la flota a su blanco */
    sh.laserCd-=dt;
    var firing=!sh.holdFire&&approach>0.55&&sh.kind!=="dart"&&
      sh.laserCd<0.55;
    if(sh.laserCd<=-1.4-Math.random()*1.6) sh.laserCd=0.55;
    var ground=fleetPos(sh.target.lat,sh.target.lon,
      (typeof surfRadius==="function")?
        surfRadius(sh.target.lat,sh.target.lon)+0.004:1.004);
    var shipPos=sh.obj.position;
    sh.laser.visible=!!firing; sh.halo.visible=!!firing;
    if(firing){
      fleetBeamBetween(sh.laser,shipPos,ground);
      fleetBeamBetween(sh.halo,shipPos,ground);
      var flick=0.75+Math.random()*0.5;
      sh.laser.userData.thick=0.0016*flick;
      if(Math.random()<dt*7&&typeof burst==="function")
        burst(sh.target.lat,sh.target.lon,"#ff7755",6,0.05,0.01);
    }
    /* Abducción: cono tractor con gente subiendo en espiral */
    var abducting=!sh.holdFire&&sh.kind==="saucer"&&approach>0.72&&
      Math.sin(t*0.31+sh.phase*2.3)>0.25;
    sh.tractor.visible=!!abducting;
    if(abducting){
      fleetBeamBetween(sh.tractor,shipPos,ground);
      sh.tractor.material.opacity=0.13+Math.sin(t*5)*0.04;
      sh.dots.forEach(function(dot,k){
        var p=((t*0.16+k*0.25+sh.phase)%1);
        var pos=new THREE.Vector3().lerpVectors(ground,shipPos,p);
        var sway=0.010*(1-p);
        pos.x+=Math.sin(t*3+k*1.7)*sway;
        pos.z+=Math.cos(t*3+k*1.7)*sway;
        dot.position.copy(pos);
        dot.visible=p<0.96;
      });
      sh.abductCd-=dt;
      if(sh.abductCd<=0){ sh.abductCd=7+Math.random()*5; fleetAbduct(sh); }
    }else{
      sh.dots.forEach(function(dot){ dot.visible=false; });
    }
  });
}

var _fleetRenderBase=(typeof renderThree==="function")?renderThree:null;
if(_fleetRenderBase){
  renderThree=function(dt){
    fleetUpdate(dt);
    return _fleetRenderBase(dt);
  };
}
