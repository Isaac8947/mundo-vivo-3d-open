/* ============================================================
   MUNDO VIVO 3D · mv-16-estaciones-mineras.js
   Diseños aprobados por el dueño (hojas conceptuales 2026-12-20),
   implementados como modelos 3D PROCEDURALES estilizados
   semirrealistas, nunca como imágenes pegadas:

   ESTACIONES
     T1 Estación Anillo Inicial   — anillo habitable blanco/verde
        azulado, radios, núcleo con torre y antena, muelles x2.
     T2 Estación Astillero Industrial — bahía abierta de vigas,
        grúas naranjas, nave en construcción, módulos y tanques.
     T3 Estación Capital Tipo III — doble anillo ciudad con
        jardines verdes, cúpula central, 4 alas solares, muelles.

   NAVES MINERAS
     T1 Minera Ligera — blanco/naranja, cabina de cristal,
        contenedores laterales, taladro láser rojo, patas.
     T2 Carguero Minero Industrial — gris/amarillo, bodega abierta
        con mineral, brazos robóticos con garra, puente.
     T3 Nave Nodriza Minera Avanzada — anillo de carga, torres de
        refinería encendidas, drones de apoyo, luces violetas.

   Paleta de las hojas: casco blanco/gris claro, estructura gris
   oscuro, naranja de seguridad, amarillo industrial, teal de
   tecnología, paneles solares azul marino, hábitats verdes.
   El color de cada especie tiñe franjas y luces (accent).

   LOD adaptativo (esta flota y estas estaciones son
   procedurales, sin GLB; los GLB CC0 del juego son los
   edificios por edad de mv-20):
   - Detalle de construcción según calidad gráfica
     (Ahorro=silueta, Baja/Media=intermedio, Alta=completo).
   - Grupo de detalle fino (ventanas, drones, greebles) que se
     apaga de lejos según la distancia de cámara.
   - Presupuestos de flota visibles según calidad (mv-10/mv-08).

   Ámbito global compartido: solo var/function de nivel superior.
   Los constructores se llaman en tiempo de ejecución desde
   mv-08 (tu planeta) y mv-10 (sistema), así que el orden de
   carga tras mv-15 no rompe nada.
   ============================================================ */

var STATION_DESIGNS=[
  {tier:1,name:"Estación Anillo Inicial",short:"Anillo Inicial",
   role:"Base orbital inicial · hábitat y tráfico",
   unlock:"Obra larga: tecnología 93 · 6 satélites · 3 ciudades · 18.000 habitantes",
   desc:"Anillo habitable giratorio con núcleo, radios, muelle de atraque x2, almacén y antena. Gravedad ligera por rotación."},
  {tier:2,name:"Estación Astillero Industrial",short:"Astillero Industrial",
   role:"Construcción y reparación de naves",
   unlock:"Ampliación larga: tecnología 95 · levitación y astillero orbital",
   desc:"Bahía abierta de vigas con grúas, hangar de montaje por secciones, refinería ligera y almacenes. Aquí nacen las fragatas."},
  {tier:3,name:"Estación Capital Tipo III",short:"Capital Tipo III",
   role:"Ciudad orbital avanzada · hub principal",
   unlock:"Megaobra: tecnología 97 · energía de fusión",
   desc:"Doble anillo ciudad con hábitats y jardines, cúpula central, muelles x6, paneles solares y antenas. Capital orbital y comercio."}
];
var MINING_DESIGNS=[
  {tier:1,name:"Minera Ligera",short:"Minera Ligera",
   role:"Exploración · extracción rápida en asteroides",
   unlock:"1ª y 2ª nave minera de tu flota",
   desc:"Taladro láser y contenedores laterales. Ágil, económica y de fácil pilotaje: extrae en asteroides cercanos y lleva cargas pequeñas a la estación.",
   yieldMult:1,tripMult:1},
  {tier:2,name:"Carguero Minero Industrial",short:"Carguero Industrial",
   role:"Extracción industrial · carga pesada",
   unlock:"3ª y 4ª nave minera de tu flota",
   desc:"Brazos robóticos con garra y bodega abierta de asteroides. Recolecta y transporta grandes volúmenes de mineral en bruto.",
   yieldMult:1.85,tripMult:1.25},
  {tier:3,name:"Nave Nodriza Minera Avanzada",short:"Nodriza Minera",
   role:"Base móvil · refinería · operaciones",
   unlock:"5ª nave minera: la insignia de tu flota",
   desc:"Refina mineral a bordo en sus torres, coordina drones de apoyo y transfiere carga mediante su anillo. Base móvil de extracción profunda.",
   yieldMult:3.2,tripMult:1.55}
];

/* Nivel de estacion segun tecnologia de la especie (0-10):
   la misma escalera de habilidades de mv-17 dividida entre 10.
   Estacion 9,3 (estaciones y mineria espacial), astillero 9,5
   (levitacion), capital 9,7 (fusion). Nadie orbita antes. */
function stationTierForTech(tech){
  if(tech>=9.7) return 3;
  if(tech>=9.5) return 2;
  if(tech>=9.3) return 1;
  return 0;
}
/* Tu estacion: exige la habilidad de estaciones (93) y la
   constelacion madura (6 satelites); sube de diseno con tu era. */
function homeStationTier(){
  /* Saber construirla no la pone en órbita: solo cuenta la obra
     terminada por la cola de megaproyectos (mv-21). */
  if(typeof homeStationTierBuilt==="function")
    return homeStationTierBuilt();
  return 0;
}
/* Composición de tu flota minera: crece por diseño, no por
   repetir el mismo casco. 1-2 ligera, 3-4 carguero, 5 nodriza. */
function miningTierForFleetIndex(i){ return i<2?1:(i<4?2:3); }
function miningTierForTech(tech){
  if(tech>=9.7) return 3;
  if(tech>=9.5) return 2;
  return 1;
}
function miningYieldMult(tier){
  var d=MINING_DESIGNS[clamp(tier||1,1,3)-1];
  return d?d.yieldMult:1;
}
function miningTripMult(tier){
  var d=MINING_DESIGNS[clamp(tier||1,1,3)-1];
  return d?d.tripMult:1;
}
function miningFleetSummary(ships,sondas){
  var counts=[0,0,0];
  for(var i=0;i<Math.min(ships||0,5);i++) counts[miningTierForFleetIndex(i)-1]++;
  if((ships||0)>5) counts[2]+=(ships-5);
  var parts=[];
  if(sondas) parts.push(sondas+" sonda"+(sondas===1?"":"s"));
  if(counts[0]) parts.push(counts[0]+"× Minera Ligera");
  if(counts[1]) parts.push(counts[1]+"× Carguero Industrial");
  if(counts[2]) parts.push(counts[2]+"× Nodriza Minera");
  return parts.join(" · ")||"sin flota minera";
}
/* Detalle de construcción según calidad: Ahorro silueta,
   Baja/Media intermedio, Alta completo. */
function craftDetailLevel(){
  var t=(typeof effectiveTier==="function")?effectiveTier():1;
  return t<=0?0:(t>=3?2:1);
}

/* ---------- Utilidades de construcción ---------- */
function craftRng(seed){
  var h=2166136261;
  var s=String(seed||"mv3d");
  for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
  return function(){
    h=Math.imul(h^h>>>15,2246822519); h^=h>>>13;
    return (h>>>0)/4294967296;
  };
}
var _solarTex=null;
function solarPanelTexture(){
  if(_solarTex) return _solarTex;
  var cv=document.createElement("canvas"); cv.width=128; cv.height=64;
  var g=cv.getContext("2d");
  g.fillStyle="#173f73"; g.fillRect(0,0,128,64);
  for(var x=0;x<8;x++)for(var y=0;y<4;y++){
    var grad=g.createLinearGradient(x*16,y*16,x*16+16,y*16+16);
    grad.addColorStop(0,"#2a63a8"); grad.addColorStop(0.5,"#1d4e89");
    grad.addColorStop(1,"#12325e");
    g.fillStyle=grad; g.fillRect(x*16+1,y*16+1,14,14);
  }
  g.strokeStyle="rgba(190,220,255,0.55)"; g.lineWidth=1;
  for(var i=0;i<=8;i++){ g.beginPath(); g.moveTo(i*16,0); g.lineTo(i*16,64); g.stroke(); }
  for(var j=0;j<=4;j++){ g.beginPath(); g.moveTo(0,j*16); g.lineTo(128,j*16); g.stroke(); }
  _solarTex=new THREE.CanvasTexture(cv);
  _solarTex.wrapS=_solarTex.wrapT=THREE.RepeatWrapping;
  if(THREE.SRGBColorSpace!==undefined) _solarTex.colorSpace=THREE.SRGBColorSpace;
  return _solarTex;
}
function craftMaterials(p){
  var accent=(p&&typeof planetAccent==="function")?planetAccent(p)
    :new THREE.Color(0x1fb6a6);
  function phong(color,shin,emissive){
    return new THREE.MeshPhongMaterial({color:color,shininess:shin||45,
      specular:new THREE.Color(0x8fb4dd),
      emissive:emissive||new THREE.Color(0x000000)});
  }
  var hullMat;
  if(p&&typeof hullTexture==="function"){
    hullMat=new THREE.MeshPhongMaterial({map:hullTexture(p),shininess:65,
      specular:new THREE.Color(0x9fc2e8)});
  }else hullMat=phong(0xe8edf2,65);
  return {
    accent:accent,
    hull:hullMat,
    white:phong(0xeef1f5,60),
    grey:phong(0x8a94a2,40),
    dark:phong(0x333c48,30),
    darker:phong(0x222933,25),
    orange:phong(0xe8720c,45,new THREE.Color(0x2a1000)),
    yellow:phong(0xe8a812,45,new THREE.Color(0x2a1c00)),
    teal:phong(0x1fb6a6,55,new THREE.Color(0x04332e)),
    acc:phong(accent.getHex(),50,accent.clone().multiplyScalar(0.16)),
    gold:phong(0xd9a441,85),
    green:phong(0x4d9e57,18,new THREE.Color(0x0a2410)),
    greenDark:phong(0x2f7040,15),
    glass:new THREE.MeshPhongMaterial({color:0x9fd8ff,shininess:140,
      transparent:true,opacity:0.88,emissive:new THREE.Color(0x16384f),
      specular:new THREE.Color(0xd8f2ff)}),
    solar:new THREE.MeshPhongMaterial({map:solarPanelTexture(),shininess:110,
      specular:new THREE.Color(0xbfe0ff),emissive:new THREE.Color(0x081c3a)}),
    rock:new THREE.MeshPhongMaterial({color:0x6e5c4c,shininess:6,flatShading:true}),
    rockDark:new THREE.MeshPhongMaterial({color:0x4c4238,shininess:5,flatShading:true}),
    winWarm:new THREE.MeshBasicMaterial({color:0xffd98a}),
    winCool:new THREE.MeshBasicMaterial({color:0xaee6ff}),
    glowOrange:new THREE.MeshBasicMaterial({color:0xff9a3c}),
    glowPurple:new THREE.MeshBasicMaterial({color:0xc07aff}),
    glowTeal:new THREE.MeshBasicMaterial({color:0x4df0dc})
  };
}
function craftAdd(parent,geo,mat,x,y,z,rx,ry,rz){
  var m=new THREE.Mesh(geo,mat);
  m.position.set(x||0,y||0,z||0);
  m.rotation.set(rx||0,ry||0,rz||0);
  parent.add(m);
  return m;
}
function craftBox(parent,mat,w,h,d,x,y,z,rx,ry,rz){
  return craftAdd(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z,rx,ry,rz);
}
function craftCyl(parent,mat,rTop,rBot,len,seg,x,y,z,rx,ry,rz){
  return craftAdd(parent,new THREE.CylinderGeometry(rTop,rBot,len,seg||12),
    mat,x,y,z,rx,ry,rz);
}
function craftBeam(parent,mat,x1,y1,z1,x2,y2,z2,r){
  var a=new THREE.Vector3(x1,y1,z1), b=new THREE.Vector3(x2,y2,z2);
  var dir=b.clone().sub(a), len=dir.length();
  var m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,6),mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  parent.add(m);
  return m;
}
/* Panel solar con marco, como en las hojas: rejilla azul marino
   con borde metálico y mástil. */
function craftSolarWing(parent,M,w,d,x,y,z,ry,detail){
  var wing=new THREE.Group(); wing.position.set(x,y,z); wing.rotation.y=ry||0;
  parent.add(wing);
  craftBox(wing,M.solar,w,0.012,d,0,0,0);
  craftBox(wing,M.grey,w+0.02,0.008,0.02,0,-0.004,d/2);
  craftBox(wing,M.grey,w+0.02,0.008,0.02,0,-0.004,-d/2);
  if(detail>=2){
    craftBox(wing,M.grey,0.02,0.008,d,w/2,-0.004,0);
    craftBox(wing,M.grey,0.02,0.008,d,-w/2,-0.004,0);
    craftBox(wing,M.dark,0.03,0.02,d*0.9,0,-0.012,0);
  }
  return wing;
}
/* Fila de ventanas encendidas en UNA malla con textura repetida
   (detalle fino, se apaga de lejos): una llamada de dibujo por
   fila, no una por ventana. */
var _windowTex=null;
function windowStripTexture(){
  if(_windowTex) return _windowTex;
  var cv=document.createElement("canvas"); cv.width=32; cv.height=16;
  var g=cv.getContext("2d");
  g.clearRect(0,0,32,16);
  g.fillStyle="#ffffff"; g.fillRect(7,3,18,10);
  _windowTex=new THREE.CanvasTexture(cv);
  _windowTex.wrapS=THREE.RepeatWrapping;
  return _windowTex;
}
function craftWindowStrip(parent,M,n,spacing,x,y,z,ry,warm){
  var tex=windowStripTexture().clone();
  tex.wrapS=THREE.RepeatWrapping;
  tex.repeat.set(n,1);
  tex.needsUpdate=true;
  var mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,
    color:warm?0xffd98a:0xaee6ff,depthWrite:false});
  return craftBox(parent,mat,n*spacing,0.014,0.004,x,y,z,0,ry||0,0);
}
function craftNav(parent,g,color,x,y,z,scale,phase){
  if(typeof navLight==="function"){
    var l=navLight(color,x,y,z,scale||0.13);
    l.userData.phase=phase||0;
    parent.add(l);
    g.userData.navLights.push(l);
    return l;
  }
  return null;
}
function craftEngineGlow(parent,g,x,y,z,scale,color){
  var l=craftNav(parent,g,color||[140,210,255],x,y,z,scale||0.30,0);
  if(l&&!g.userData.engine) g.userData.engine=l;
  return l;
}
function newCraftGroup(kind,tier){
  var g=new THREE.Group();
  g.userData={kind:kind,tier:tier,navLights:[],anim:{
    rings:[],cranes:[],arms:[],drones:[],drill:null,laser:null,
    laserGlow:null,refinery:[],beacon:null}};
  g.userData.detailGroup=new THREE.Group();
  g.add(g.userData.detailGroup);
  return g;
}

/* ============================================================
   ESTACIONES
   ============================================================ */
function makeStationRingInitial(M,detail,rng){
  var g=newCraftGroup("station",1);
  var D=g.userData.detailGroup;
  var seg=detail===0?24:(detail===1?36:48);
  var ringGroup=new THREE.Group(); g.add(ringGroup);
  g.userData.anim.rings.push({obj:ringGroup,speed:0.16});
  /* Anillo habitable: toro principal + banda teal de la hoja */
  craftAdd(ringGroup,new THREE.TorusGeometry(0.52,0.075,detail===0?8:12,seg),
    M.hull,0,0,0,Math.PI/2,0,0);
  craftAdd(ringGroup,new THREE.TorusGeometry(0.52,0.078,6,seg),
    M.teal,0,0.028,0,Math.PI/2,0,0).scale.set(1,1,0.32);
  /* Módulos habitables alrededor del anillo */
  var mods=detail===0?8:(detail===1?12:16);
  for(var i=0;i<mods;i++){
    var a=i/mods*Math.PI*2;
    var mx=Math.cos(a)*0.52, mz=Math.sin(a)*0.52;
    craftBox(ringGroup,i%3===0?M.teal:(i%2?M.white:M.hull),
      0.13,0.10,0.10,mx,0,mz,0,-a,0);
    if(detail>=1&&i%2===0)
      craftWindowStrip(D,M,3,0.032,mx*1.0,0.02,mz*1.0,-a+Math.PI/2,true);
  }
  /* Radios núcleo-anillo */
  for(var s=0;s<4;s++){
    var sa=s/4*Math.PI*2+Math.PI/4;
    craftBeam(ringGroup,M.grey,Math.cos(sa)*0.07,0,Math.sin(sa)*0.07,
      Math.cos(sa)*0.48,0,Math.sin(sa)*0.48,0.020);
    if(detail>=2)
      craftBeam(D,M.dark,Math.cos(sa)*0.12,0.045,Math.sin(sa)*0.12,
        Math.cos(sa)*0.46,0.045,Math.sin(sa)*0.46,0.008);
  }
  /* Núcleo central con torre, cúpula y antena */
  craftCyl(g,M.hull,0.085,0.10,0.30,detail===0?10:16,0,0,0);
  craftAdd(g,new THREE.SphereGeometry(0.085,detail===0?12:18,10),M.glass,0,0.17,0)
    .scale.set(1,0.72,1);
  craftCyl(g,M.white,0.035,0.05,0.16,10,0,0.27,0);
  craftCyl(g,M.dark,0.004,0.004,0.20,6,0,0.44,0);
  var dish=craftAdd(g,new THREE.ConeGeometry(0.055,0.045,12),M.white,
    0.07,0.36,0,0,0,-0.9);
  dish.scale.set(1,1,1);
  craftCyl(g,M.grey,0.05,0.07,0.14,10,0,-0.20,0);
  /* Muelles de atraque x2 bajo el anillo */
  [0.6,0.6+Math.PI].forEach(function(a2){
    var dx=Math.cos(a2)*0.52, dz=Math.sin(a2)*0.52;
    craftCyl(g,M.dark,0.028,0.028,0.12,8,dx,-0.11,dz);
    craftAdd(g,new THREE.TorusGeometry(0.038,0.010,6,14),M.orange,
      dx,-0.17,dz,Math.PI/2,0,0);
  });
  /* Almacén y tanque */
  craftBox(g,M.grey,0.16,0.09,0.11,0.20,-0.06,0.14,0,0.5,0);
  craftCyl(g,M.gold,0.045,0.045,0.15,10,-0.19,-0.05,-0.13,0,0,Math.PI/2);
  /* Panel solar del núcleo */
  craftBeam(g,M.dark,0,0.05,0,0.30,0.05,-0.20,0.010);
  craftSolarWing(g,M,0.34,0.15,0.42,0.06,-0.28,0.6,detail);
  craftNav(g,g,[140,255,220],0,0.56,0,0.15,0);
  craftNav(g,g,[255,90,90],-0.60,0,0,0.12,1.6);
  craftNav(g,g,[90,255,140],0.60,0,0,0.12,3.1);
  return g;
}

function makeStationShipyard(M,detail,rng){
  var g=newCraftGroup("station",2);
  var D=g.userData.detailGroup;
  /* Bahía abierta: dos vigas longitudinales + marcos de montaje.
     El casco en construcción se ve dentro, como en la hoja. */
  var L=1.55, W=0.46, H=0.42;
  [-1,1].forEach(function(sx){
    [-1,1].forEach(function(sy){
      craftBox(g,M.dark,0.035,0.035,L,sx*W/2,sy*H/2,0);
    });
    craftBox(g,M.grey,0.025,0.025,L,sx*W/2,0,0);
  });
  var frames=detail===0?4:(detail===1?4:6);
  for(var f=0;f<frames;f++){
    var fz=-L/2+ (f/(frames-1))*L;
    craftBox(g,f%2?M.grey:M.dark,W+0.04,0.03,0.03,0,H/2,fz);
    craftBox(g,M.dark,W+0.04,0.03,0.03,0,-H/2,fz);
    craftBox(g,M.grey,0.03,H,0.03,-W/2,0,fz);
    craftBox(g,M.grey,0.03,H,0.03,W/2,0,fz);
    if(detail>=2&&f<frames-1){
      var nz=-L/2+((f+1)/(frames-1))*L;
      craftBeam(D,M.dark,-W/2,-H/2,fz,-W/2,H/2,nz,0.008);
      craftBeam(D,M.dark,W/2,H/2,fz,W/2,-H/2,nz,0.008);
    }
  }
  /* Nave en construcción dentro de la bahía */
  var ship=new THREE.Group(); ship.position.set(0,-0.02,0.05); g.add(ship);
  craftCyl(ship,M.hull,0.085,0.10,0.85,detail===0?10:14,0,0,0,Math.PI/2,0,0);
  craftAdd(ship,new THREE.ConeGeometry(0.085,0.24,12),M.orange,
    0,0,0.55,Math.PI/2,0,0);
  craftBox(ship,M.white,0.13,0.09,0.20,0,0.10,0.28);
  craftBox(ship,M.teal,0.20,0.05,0.30,0,-0.11,-0.15);
  if(detail>=1) craftWindowStrip(D,M,5,0.05,0,0.13,0.39,0,false);
  /* Andamios y luces de trabajo de la bahía */
  if(detail>=1){
    for(var w=0;w<6;w++){
      var wz=-0.6+w*0.24;
      craftBox(D,M.winWarm,0.02,0.014,0.02,-W/2+0.03,H/2-0.03,wz);
      craftBox(D,M.winWarm,0.02,0.014,0.02,W/2-0.03,H/2-0.03,wz);
    }
  }
  /* Grúas naranjas sobre raíles superiores */
  var cranes=detail>=2?3:2;
  for(var c=0;c<cranes;c++){
    var crane=new THREE.Group();
    crane.position.set(c%2?W/2:-W/2,H/2+0.02,-0.45+c*0.45);
    g.add(crane);
    craftBox(crane,M.orange,0.09,0.07,0.12,0,0.03,0);
    var arm=new THREE.Group(); arm.position.y=0.07; crane.add(arm);
    craftBox(arm,M.orange,0.035,0.035,0.52,0,0.10,0.10,-0.5,0,0);
    craftBeam(arm,M.dark,0,0.02,-0.05,0,0.24,0.30,0.007);
    craftBeam(arm,M.dark,0,0.24,0.30,0,0.02,0.34,0.005);
    craftBox(arm,M.dark,0.05,0.05,0.05,0,-0.01,0.34);
    g.userData.anim.cranes.push({obj:crane,arm:arm,phase:c*2.1});
  }
  /* Módulos laterales: hábitat, almacén, refinería ligera */
  craftBox(g,M.hull,0.20,0.24,0.55,-W/2-0.13,0.02,-0.35);
  craftBox(g,M.white,0.18,0.20,0.42,W/2+0.12,-0.03,0.30);
  craftBox(g,M.orange,0.16,0.10,0.30,W/2+0.11,0.16,-0.45);
  if(detail>=1){
    craftWindowStrip(D,M,4,0.07,-W/2-0.235,0.08,-0.35,Math.PI/2,true);
    craftWindowStrip(D,M,3,0.07,W/2+0.215,0.03,0.30,Math.PI/2,false);
  }
  craftCyl(g,M.grey,0.055,0.065,0.30,10,-W/2-0.12,0.30,0.42);
  var stackGlow=craftCyl(g,M.glowOrange,0.035,0.045,0.05,10,-W/2-0.12,0.47,0.42);
  g.userData.anim.refinery.push(stackGlow);
  /* Tanques esféricos y cilíndricos */
  craftAdd(g,new THREE.SphereGeometry(0.085,detail===0?10:14,10),M.gold,
    W/2+0.10,-0.22,-0.55);
  craftAdd(g,new THREE.SphereGeometry(0.065,12,10),M.white,-W/2-0.10,-0.24,0.55);
  craftCyl(g,M.teal,0.05,0.05,0.34,10,0,-H/2-0.09,0.45,0,0,Math.PI/2);
  /* Torre de control en proa + antenas */
  craftBox(g,M.white,0.16,0.14,0.16,0,H/2+0.10,L/2-0.05);
  craftBox(g,M.glass,0.17,0.05,0.17,0,H/2+0.16,L/2-0.05);
  craftCyl(g,M.dark,0.004,0.004,0.24,6,0.06,H/2+0.28,L/2-0.05);
  /* Alas solares traseras */
  craftBeam(g,M.dark,0,0,-L/2,-0.34,0.10,-L/2-0.08,0.012);
  craftBeam(g,M.dark,0,0,-L/2,0.34,0.10,-L/2-0.08,0.012);
  craftSolarWing(g,M,0.46,0.20,-0.58,0.12,-L/2-0.10,0.25,detail);
  craftSolarWing(g,M,0.46,0.20,0.58,0.12,-L/2-0.10,-0.25,detail);
  craftNav(g,g,[255,180,90],0,H/2+0.42,L/2-0.05,0.15,0);
  craftNav(g,g,[255,90,90],-W/2-0.24,0,-L/2,0.12,1.4);
  craftNav(g,g,[90,255,140],W/2+0.24,0,L/2,0.12,2.8);
  return g;
}

function makeStationCapital(M,detail,rng){
  var g=newCraftGroup("station",3);
  var D=g.userData.detailGroup;
  var seg=detail===0?28:(detail===1?40:56);
  var ringGroup=new THREE.Group(); g.add(ringGroup);
  g.userData.anim.rings.push({obj:ringGroup,speed:0.10});
  /* Doble anillo ciudad */
  craftAdd(ringGroup,new THREE.TorusGeometry(0.62,0.095,detail===0?8:12,seg),
    M.hull,0,0,0,Math.PI/2,0,0);
  craftAdd(ringGroup,new THREE.TorusGeometry(0.42,0.060,detail===0?8:10,seg),
    M.white,0,0.07,0,Math.PI/2,0,0);
  /* Jardines verdes sobre el anillo exterior (hoja T3) */
  var garden=craftAdd(ringGroup,new THREE.TorusGeometry(0.62,0.075,8,seg),
    M.green,0,0.075,0,Math.PI/2,0,0);
  garden.scale.set(1,1,0.42);
  var garden2=craftAdd(ringGroup,new THREE.TorusGeometry(0.42,0.048,8,seg),
    M.greenDark,0,0.125,0,Math.PI/2,0,0);
  garden2.scale.set(1,1,0.42);
  /* Distritos: bloques hábitat/comercio sobre ambos anillos */
  var blocks=detail===0?10:(detail===1?12:20);
  for(var i=0;i<blocks;i++){
    var a=i/blocks*Math.PI*2;
    var bx=Math.cos(a)*0.62, bz=Math.sin(a)*0.62;
    var bh=0.07+rng()*0.09;
    craftBox(ringGroup,i%4===0?M.teal:(i%2?M.white:M.hull),
      0.11,bh,0.10,bx,0.08+bh/2,bz,0,-a,0);
    if(detail>=2&&i%3===0)
      craftAdd(D,new THREE.SphereGeometry(0.035,8,6),M.green,
        bx,0.10+bh,bz).scale.set(1,0.7,1);
    if(detail>=1&&i%2===0)
      craftWindowStrip(D,M,3,0.03,bx,0.10,bz,-a+Math.PI/2,i%4!==0);
  }
  var inner=detail===0?6:(detail===1?8:12);
  for(var j=0;j<inner;j++){
    var ia=j/inner*Math.PI*2+0.2;
    craftBox(ringGroup,j%3?M.white:M.acc,0.09,0.08,0.08,
      Math.cos(ia)*0.42,0.15,Math.sin(ia)*0.42,0,-ia,0);
  }
  /* Radios y puentes entre anillos */
  for(var s=0;s<6;s++){
    var sa=s/6*Math.PI*2;
    craftBeam(ringGroup,M.grey,Math.cos(sa)*0.08,0.03,Math.sin(sa)*0.08,
      Math.cos(sa)*0.60,0.03,Math.sin(sa)*0.60,0.022);
  }
  /* Muelles x6 bajo el anillo exterior */
  for(var dI=0;dI<6;dI++){
    var da=dI/6*Math.PI*2+0.26;
    var dx=Math.cos(da)*0.62, dz=Math.sin(da)*0.62;
    craftCyl(ringGroup,M.dark,0.030,0.030,0.13,8,dx,-0.13,dz);
    craftAdd(ringGroup,new THREE.TorusGeometry(0.042,0.011,6,14),M.teal,
      dx,-0.20,dz,Math.PI/2,0,0);
  }
  /* Núcleo: cúpula jardín + torre capital + aguja */
  craftCyl(g,M.hull,0.13,0.16,0.22,detail===0?12:18,0,0.02,0);
  craftAdd(g,new THREE.SphereGeometry(0.15,detail===0?14:20,12),M.glass,0,0.16,0)
    .scale.set(1,0.68,1);
  craftAdd(g,new THREE.SphereGeometry(0.11,12,10),M.green,0,0.13,0)
    .scale.set(1,0.55,1);
  craftCyl(g,M.white,0.045,0.065,0.24,12,0,0.36,0);
  craftAdd(g,new THREE.ConeGeometry(0.05,0.14,12),M.teal,0,0.54,0);
  craftCyl(g,M.dark,0.004,0.004,0.20,6,0,0.68,0);
  craftCyl(g,M.grey,0.07,0.10,0.18,12,0,-0.16,0);
  if(detail>=1) craftWindowStrip(D,M,6,0.035,0,0.38,0.052,0,false);
  /* Cuatro alas solares diagonales grandes */
  for(var wI=0;wI<4;wI++){
    var wa=wI/4*Math.PI*2+Math.PI/4;
    var wx=Math.cos(wa)*0.95, wz=Math.sin(wa)*0.95;
    craftBeam(g,M.dark,Math.cos(wa)*0.55,-0.05,Math.sin(wa)*0.55,wx,-0.05,wz,0.014);
    craftSolarWing(g,M,0.52,0.26,wx,-0.04,wz,-wa,detail);
  }
  craftNav(g,g,[160,240,255],0,0.80,0,0.17,0);
  craftNav(g,g,[255,90,90],-0.72,0,0,0.12,1.6);
  craftNav(g,g,[90,255,140],0.72,0,0,0.12,3.1);
  craftNav(g,g,[199,140,255],0,0,-0.72,0.12,4.4);
  return g;
}

function makeApprovedStation(tier,p,detail){
  tier=clamp(tier||1,1,3);
  if(detail===undefined) detail=craftDetailLevel();
  var M=craftMaterials(p);
  var rng=craftRng((p?p.name:"home")+"|station|"+tier);
  var g=tier===1?makeStationRingInitial(M,detail,rng)
    :tier===2?makeStationShipyard(M,detail,rng)
    :makeStationCapital(M,detail,rng);
  g.userData.design=STATION_DESIGNS[tier-1].name;
  return g;
}

/* ============================================================
   NAVES MINERAS  (proa hacia +Z, como el resto de naves)
   ============================================================ */
function makeMinerLight(M,detail,rng,sonda){
  var g=newCraftGroup("miner",1);
  var D=g.userData.detailGroup;
  /* Casco blanco con franjas naranjas de seguridad */
  craftBox(g,M.hull,0.24,0.20,0.52,0,0,-0.02);
  craftBox(g,M.orange,0.25,0.055,0.40,0,0.055,0.02);
  craftBox(g,M.white,0.20,0.16,0.22,0,0.01,0.32);
  var nose=craftAdd(g,new THREE.ConeGeometry(0.10,0.24,detail===0?8:12),
    M.orange,0,-0.01,0.52,Math.PI/2,0,0);
  nose.scale.set(1.15,1,0.85);
  /* Cabina de cristal inclinada */
  craftBox(g,M.glass,0.17,0.10,0.24,0,0.13,0.24,-0.32,0,0);
  craftBox(g,M.dark,0.19,0.03,0.26,0,0.085,0.24,-0.32,0,0);
  if(detail>=1) craftWindowStrip(D,M,3,0.045,0,0.02,-0.285,Math.PI,false);
  /* Contenedores laterales con nervios (detalle de la hoja) */
  [-1,1].forEach(function(side){
    craftBox(g,M.white,0.15,0.24,0.38,side*0.215,0.01,-0.10);
    craftBox(g,M.orange,0.155,0.05,0.38,side*0.215,0.10,-0.10);
    craftBox(g,M.dark,0.155,0.04,0.38,side*0.215,-0.10,-0.10);
    if(detail>=2){
      for(var r=0;r<3;r++)
        craftBox(D,M.grey,0.012,0.20,0.03,side*0.295,0.01,-0.22+r*0.12);
    }
    craftBeam(g,M.dark,side*0.11,-0.06,0.08,side*0.20,-0.06,-0.02,0.016);
  });
  /* Contenedor superior */
  craftBox(g,M.grey,0.17,0.11,0.30,0,0.17,-0.18);
  craftBox(g,M.orange,0.175,0.035,0.30,0,0.225,-0.18);
  /* Taladro frontal: anillos + broca cónica giratoria */
  var drill=new THREE.Group(); drill.position.set(0,-0.01,0.62); g.add(drill);
  craftCyl(drill,M.dark,0.075,0.085,0.10,12,0,0,0,Math.PI/2,0,0);
  craftCyl(drill,M.orange,0.06,0.07,0.07,12,0,0,0.08,Math.PI/2,0,0);
  craftAdd(drill,new THREE.ConeGeometry(0.05,0.17,detail===0?8:12),M.grey,
    0,0,0.19,Math.PI/2,0,0);
  if(detail>=1){
    for(var tI=0;tI<4;tI++){
      var ta=tI/4*Math.PI*2;
      craftBox(D,M.dark,0.02,0.02,0.10,
        Math.cos(ta)*0.062,-0.01+Math.sin(ta)*0.062,0.70);
    }
  }
  g.userData.anim.drill=drill;
  /* Láser de extracción rojo (solo detalle medio/alto) */
  if(detail>=1&&!sonda){
    var laserMat=new THREE.MeshBasicMaterial({color:0xff3b26,transparent:true,
      opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false});
    var laser=craftCyl(g,laserMat,0.006,0.011,0.62,6,0,-0.01,1.08,Math.PI/2,0,0);
    g.userData.anim.laser=laser;
    g.userData.anim.laserGlow=craftNav(g,g,[255,110,60],0,-0.01,1.38,0.22,0);
  }
  /* Patas de aterrizaje */
  [[-0.13,0.22],[0.13,0.22],[-0.13,-0.24],[0.13,-0.24]].forEach(function(pos){
    craftBeam(g,M.dark,pos[0]*0.7,-0.09,pos[1],pos[0],-0.24,pos[1],0.016);
    craftBox(g,M.dark,0.09,0.025,0.11,pos[0],-0.25,pos[1]);
  });
  /* Motores azules traseros */
  [-0.075,0.075].forEach(function(x){
    craftCyl(g,M.dark,0.038,0.05,0.09,10,x,-0.02,-0.32,Math.PI/2,0,0);
  });
  craftEngineGlow(g,g,0,-0.02,-0.42,0.30);
  /* Antena y luces de trabajo ámbar */
  craftCyl(g,M.dark,0.004,0.004,0.16,6,-0.08,0.28,-0.26);
  craftNav(g,g,[255,180,90],-0.08,0.37,-0.26,0.11,0);
  craftNav(g,g,[255,90,90],-0.30,0.05,-0.10,0.10,1.6);
  craftNav(g,g,[90,255,140],0.30,0.05,-0.10,0.10,3.1);
  if(sonda) g.scale.setScalar(0.58);
  return g;
}

function makeMinerHauler(M,detail,rng){
  var g=newCraftGroup("miner",2);
  var D=g.userData.detailGroup;
  /* Casco industrial gris con amarillo */
  craftBox(g,M.hull,0.42,0.30,0.95,0,0,-0.05);
  craftBox(g,M.yellow,0.43,0.06,0.80,0,-0.10,-0.05);
  craftBox(g,M.dark,0.38,0.10,0.70,0,-0.20,-0.05);
  var bow=craftAdd(g,new THREE.ConeGeometry(0.20,0.36,detail===0?8:12),
    M.grey,0,-0.02,0.60,Math.PI/2,0,0);
  bow.scale.set(1.05,1,0.78);
  /* Puente delantero con cristal */
  craftBox(g,M.white,0.30,0.16,0.30,0,0.20,0.34);
  craftBox(g,M.glass,0.28,0.09,0.20,0,0.23,0.46,-0.25,0,0);
  craftBox(g,M.yellow,0.31,0.04,0.30,0,0.29,0.34);
  if(detail>=1) craftWindowStrip(D,M,4,0.055,0,0.16,0.495,0,true);
  /* Bodega abierta de asteroides: paredes + mineral visible */
  var holdZ=-0.28;
  craftBox(g,M.dark,0.40,0.04,0.52,0,0.16,holdZ);
  [-1,1].forEach(function(side){
    craftBox(g,M.grey,0.035,0.24,0.52,side*0.20,0.28,holdZ);
    craftBox(g,M.yellow,0.04,0.05,0.52,side*0.20,0.41,holdZ);
    if(detail>=2){
      for(var rib=0;rib<4;rib++)
        craftBox(D,M.dark,0.045,0.22,0.035,side*0.20,0.28,holdZ-0.20+rib*0.13);
    }
  });
  craftBox(g,M.grey,0.42,0.24,0.035,0,0.28,holdZ-0.26);
  craftBox(g,M.grey,0.42,0.16,0.035,0,0.24,holdZ+0.26);
  var rocks=detail===0?6:(detail===1?9:15);
  for(var rI=0;rI<rocks;rI++){
    var rr=0.045+rng()*0.055;
    var rock=craftAdd(g,new THREE.IcosahedronGeometry(rr,0),
      rI%3?M.rock:M.rockDark,
      (rng()-0.5)*0.28,0.24+rng()*0.13,holdZ+(rng()-0.5)*0.38,
      rng()*3,rng()*3,rng()*3);
    rock.scale.set(1,0.75+rng()*0.4,1);
  }
  /* Brazos robóticos amarillos con garra (animados) */
  [-1,1].forEach(function(side,idx){
    var shoulder=new THREE.Group();
    shoulder.position.set(side*0.23,0.18,0.12);
    g.add(shoulder);
    craftAdd(shoulder,new THREE.SphereGeometry(0.055,10,8),M.dark,0,0,0);
    var upper=new THREE.Group(); shoulder.add(upper);
    craftBox(upper,M.yellow,0.055,0.055,0.42,side*0.05,0.14,0.10,-0.55,0,side*0.25);
    var elbow=new THREE.Group();
    elbow.position.set(side*0.11,0.28,0.24); upper.add(elbow);
    craftAdd(elbow,new THREE.SphereGeometry(0.045,10,8),M.dark,0,0,0);
    craftBox(elbow,M.yellow,0.045,0.045,0.36,side*0.03,-0.08,0.12,0.65,0,side*0.15);
    var claw=new THREE.Group();
    claw.position.set(side*0.06,-0.20,0.26); elbow.add(claw);
    craftBox(claw,M.dark,0.07,0.05,0.07,0,0,0);
    for(var fI=0;fI<3;fI++){
      var fa=fI/3*Math.PI*2;
      craftAdd(claw,new THREE.ConeGeometry(0.016,0.11,6),M.grey,
        Math.cos(fa)*0.045,-0.06,Math.sin(fa)*0.045,
        Math.PI+Math.sin(fa)*0.5,0,Math.cos(fa)*0.5);
    }
    g.userData.anim.arms.push({obj:shoulder,elbow:elbow,phase:idx*2.4,side:side});
  });
  /* Contenedores y tanques laterales */
  [-1,1].forEach(function(side){
    craftBox(g,M.white,0.14,0.20,0.42,side*0.30,-0.02,-0.30);
    craftBox(g,M.yellow,0.145,0.045,0.42,side*0.30,0.09,-0.30);
    craftCyl(g,M.teal,0.055,0.055,0.34,10,side*0.29,0.12,0.28,Math.PI/2,0,0);
  });
  /* Patines y motores */
  [-1,1].forEach(function(side){
    craftBeam(g,M.dark,side*0.14,-0.24,0.30,side*0.20,-0.36,0.34,0.018);
    craftBeam(g,M.dark,side*0.14,-0.24,-0.36,side*0.20,-0.36,-0.40,0.018);
    craftBox(g,M.dark,0.07,0.03,0.85,side*0.20,-0.37,-0.03);
  });
  [-0.13,0,0.13].forEach(function(x){
    craftCyl(g,M.dark,0.045,0.06,0.11,10,x,-0.06,-0.58,Math.PI/2,0,0);
  });
  craftEngineGlow(g,g,0,-0.06,-0.70,0.42);
  /* Focos de trabajo cálidos sobre la bodega */
  if(detail>=1){
    [-0.16,0.16].forEach(function(x){
      craftBox(D,M.winWarm,0.035,0.02,0.02,x,0.34,holdZ+0.28);
    });
  }
  craftCyl(g,M.dark,0.004,0.004,0.20,6,0.12,0.40,0.26);
  craftNav(g,g,[255,180,90],0.12,0.51,0.26,0.11,0);
  craftNav(g,g,[255,90,90],-0.38,0.05,-0.30,0.10,1.6);
  craftNav(g,g,[90,255,140],0.38,0.05,-0.30,0.10,3.1);
  return g;
}

function makeMinerMothership(M,detail,rng){
  var g=newCraftGroup("miner",3);
  var D=g.userData.detailGroup;
  var seg=detail===0?24:(detail===1?36:48);
  /* Casco largo principal que atraviesa el anillo de carga */
  craftBox(g,M.hull,0.34,0.26,1.35,0,0,0.10);
  craftBox(g,M.acc,0.35,0.05,1.10,0,-0.09,0.08);
  var bow=craftAdd(g,new THREE.ConeGeometry(0.17,0.42,detail===0?8:14),
    M.white,0,-0.01,0.98,Math.PI/2,0,0);
  bow.scale.set(1.0,1,0.8);
  craftBox(g,M.glass,0.24,0.11,0.30,0,0.16,0.62,-0.28,0,0);
  craftBox(g,M.dark,0.28,0.05,0.34,0,0.10,0.60,-0.28,0,0);
  if(detail>=1){
    craftWindowStrip(D,M,6,0.045,0,0.05,0.79,0,false);
    craftWindowStrip(D,M,5,0.09,-0.175,0.04,0.15,-Math.PI/2,true);
    craftWindowStrip(D,M,5,0.09,0.175,0.04,0.15,Math.PI/2,true);
  }
  /* Anillo de carga horizontal con contenedores */
  var ringGroup=new THREE.Group(); ringGroup.position.set(0,0,-0.18); g.add(ringGroup);
  g.userData.anim.rings.push({obj:ringGroup,speed:0.22});
  craftAdd(ringGroup,new THREE.TorusGeometry(0.52,0.065,detail===0?8:12,seg),
    M.hull,0,0,0,Math.PI/2,0,0);
  var strip=craftAdd(ringGroup,new THREE.TorusGeometry(0.52,0.068,6,seg),
    M.glowPurple,0,-0.035,0,Math.PI/2,0,0);
  strip.scale.set(1,1,0.30);
  var pods=detail===0?6:(detail===1?8:12);
  for(var i=0;i<pods;i++){
    var a=i/pods*Math.PI*2;
    var px=Math.cos(a)*0.52, pz=Math.sin(a)*0.52;
    craftBox(ringGroup,i%3===0?M.orange:(i%2?M.white:M.grey),
      0.13,0.11,0.11,px,0.02,pz,0,-a,0);
    if(detail>=2&&i%2===0)
      craftBox(D,M.winWarm,0.03,0.02,0.012,px,0.09,pz,0,-a,0);
  }
  /* Radios cortos anillo-casco (el anillo gira sobre su pista) */
  for(var s=0;s<4;s++){
    var sa=s/4*Math.PI*2+Math.PI/4;
    craftBeam(g,M.dark,Math.cos(sa)*0.16,0,-0.18+Math.sin(sa)*0.16,
      Math.cos(sa)*0.47,0,-0.18+Math.sin(sa)*0.47,0.018);
  }
  /* Torres de refinería encendidas tras el anillo */
  var towers=detail===0?2:3;
  for(var tI=0;tI<towers;tI++){
    var tx=(tI-(towers-1)/2)*0.17;
    var th=0.34+((tI*37)%3)*0.07;
    craftCyl(g,M.grey,0.055,0.07,th,detail===0?8:12,tx,0.13+th/2,-0.52);
    var cap=craftCyl(g,M.glowOrange,0.04,0.05,0.06,10,tx,0.16+th,-0.52);
    g.userData.anim.refinery.push(cap);
    if(detail>=1){
      for(var wy=0;wy<3;wy++)
        craftBox(D,M.winWarm,0.05,0.016,0.012,tx,0.24+wy*0.09,-0.455);
    }
  }
  craftBox(g,M.dark,0.44,0.14,0.24,0,0.08,-0.52);
  /* Bodega de mineral bajo el casco */
  craftBox(g,M.dark,0.30,0.16,0.55,0,-0.20,-0.05);
  if(detail>=1){
    for(var rI=0;rI<5;rI++){
      craftAdd(D,new THREE.IcosahedronGeometry(0.04+rng()*0.03,0),M.rock,
        (rng()-0.5)*0.18,-0.30,-0.24+rI*0.11,rng()*3,rng()*3,0);
    }
  }
  /* Drones de apoyo orbitando (detalle medio/alto) */
  if(detail>=1){
    var drones=detail===1?2:4;
    for(var dI=0;dI<drones;dI++){
      var drone=new THREE.Group(); g.add(drone);
      craftBox(drone,M.white,0.09,0.045,0.13,0,0,0);
      craftBox(drone,M.orange,0.095,0.02,0.06,0,0.03,0.02);
      craftAdd(drone,new THREE.SphereGeometry(0.028,8,6),M.glass,0,0.01,0.07);
      if(detail>=2){
        [[-0.07,0.05],[0.07,0.05],[-0.07,-0.05],[0.07,-0.05]].forEach(function(pos){
          craftCyl(drone,M.dark,0.032,0.032,0.008,10,pos[0],0.035,pos[1]);
        });
      }
      craftNav(drone,g,[199,140,255],0,-0.04,0,0.10,dI*1.7);
      g.userData.anim.drones.push({obj:drone,phase:dI/drones*Math.PI*2,
        radius:0.78+ (dI%2)*0.14,height:0.22+(dI%3)*0.10});
    }
  }
  /* Motores cuádruples azules */
  [[-0.12,0.05],[0.12,0.05],[-0.12,-0.10],[0.12,-0.10]].forEach(function(pos){
    craftCyl(g,M.dark,0.042,0.058,0.12,10,pos[0],pos[1],-0.62,Math.PI/2,0,0);
  });
  craftEngineGlow(g,g,0,-0.02,-0.76,0.50);
  craftNav(g,g,[199,140,255],0,0.34,0.62,0.12,0);
  craftNav(g,g,[255,90,90],-0.60,0,-0.18,0.11,1.6);
  craftNav(g,g,[90,255,140],0.60,0,-0.18,0.11,3.1);
  return g;
}

function makeApprovedMiner(tier,p,detail,opts){
  tier=clamp(tier||1,1,3);
  if(detail===undefined) detail=craftDetailLevel();
  opts=opts||{};
  var M=craftMaterials(p);
  var rng=craftRng((p?p.name:"home")+"|miner|"+tier+"|"+(opts.seed||""));
  var g=tier===1?makeMinerLight(M,detail,rng,!!opts.sonda)
    :tier===2?makeMinerHauler(M,detail,rng)
    :makeMinerMothership(M,detail,rng);
  g.userData.design=(opts.sonda?"Sonda minera · ":"")+MINING_DESIGNS[tier-1].name;
  return g;
}

/* ---------- Animación de los diseños aprobados ----------
   La llaman mv-10 (sistema) y mv-08 (tu planeta) cada fotograma
   para los objetos visibles. Respeta «reducir movimiento». */
function animateApprovedCraft(g,dt,t,phase){
  if(!g||!g.userData||!g.userData.anim) return;
  var anim=g.userData.anim;
  var calm=(typeof SETTINGS!=="undefined"&&SETTINGS.reduceMotion);
  var ph=phase||0;
  if(!calm){
    anim.rings.forEach(function(r){ r.obj.rotation.y+=dt*r.speed; });
    anim.cranes.forEach(function(c){
      c.obj.rotation.y=Math.sin(t*0.35+c.phase+ph)*0.55;
      if(c.arm) c.arm.rotation.x=Math.sin(t*0.5+c.phase*1.7+ph)*0.14;
    });
    anim.arms.forEach(function(a){
      a.obj.rotation.y=Math.sin(t*0.45+a.phase+ph)*0.35*a.side;
      a.obj.rotation.x=Math.sin(t*0.6+a.phase+ph)*0.12;
      if(a.elbow) a.elbow.rotation.x=Math.sin(t*0.8+a.phase*1.3+ph)*0.28;
    });
    if(anim.drill) anim.drill.rotation.z+=dt*7.5;
    anim.drones.forEach(function(d){
      var a=t*0.55+d.phase+ph;
      d.obj.position.set(Math.cos(a)*d.radius,
        d.height+Math.sin(t*1.4+d.phase)*0.05,
        -0.10+Math.sin(a)*d.radius);
      d.obj.rotation.y=-a;
      d.obj.rotation.z=Math.sin(t*1.8+d.phase)*0.18;
    });
  }
  if(anim.laser){
    var pulse=calm?0.55:0.55+Math.sin(t*22+ph)*0.30;
    anim.laser.material.opacity=clamp(pulse,0.15,0.95);
    anim.laser.scale.set(1,1,calm?0.7:0.85+Math.sin(t*9+ph)*0.15);
  }
  if(anim.laserGlow)
    anim.laserGlow.material.opacity=calm?0.5:0.55+Math.sin(t*18+ph)*0.4;
  anim.refinery.forEach(function(cap,i){
    var s=1+Math.sin(t*3.2+i*1.9+ph)*0.10;
    cap.scale.set(s,1,s);
  });
}
/* LOD por distancia: el detalle fino solo cerca de la cámara. */
function setCraftDetailVisible(g,visible){
  if(g&&g.userData&&g.userData.detailGroup)
    g.userData.detailGroup.visible=!!visible;
}

/* ---------- Catálogo visible en el programa de tu mundo ----------
   Qué diseño tienes, cuál sigue y qué hace cada uno. Sin
   prometer modelos que aún no desbloqueaste. */
function approvedDesignsHtml(prog,hs){
  if(!prog) return "";
  var stTier=homeStationTier();
  var construction=(typeof homeConstructionState==="function")?
    homeConstructionState():null;
  var stationWork=construction&&construction.current&&
    construction.current.id==="station"?construction.current:null;
  var stationQueued=construction?construction.queue.filter(function(q){
    return q.id==="station";
  })[0]:null;
  var stationStatus=stTier?
    STATION_DESIGNS[stTier-1].name+" — "+STATION_DESIGNS[stTier-1].role:
    stationWork?
      STATION_DESIGNS[0].name+" en construcción ("+
      Math.round(stationWork.progress/Math.max(1,stationWork.work)*100)+
      " %, "+stationWork.phase+")":
    stationQueued?
      STATION_DESIGNS[0].name+" en cola, esperando su turno de obra":
      "todavía ninguna terminada; la Estación Anillo Inicial exige tecnología 93, "+
      "6 satélites, 3 ciudades, 18.000 habitantes y una obra larga por piezas";
  var html='<div class="kardashev" style="margin-top:10px">'+
    '<div class="kardashev-head"><span>Estaciones y flota minera · diseños en órbita</span>'+
    '<strong>'+(stTier?STATION_DESIGNS[stTier-1].short:
      stationWork?"en construcción":"sin estación")+'</strong></div>'+
    '<p style="margin:6px 0">Tu estación: <strong>'+stationStatus+
    '</strong>. '+(stTier<3?"Siguiente diseño: "+STATION_DESIGNS[stTier].name+
      " ("+STATION_DESIGNS[stTier].unlock+
      "); también será una obra, no un desbloqueo instantáneo.":
      "Diseño máximo alcanzado.")+'</p>'+
    '<p style="margin:6px 0">Tu flota minera: <strong>'+
    miningFleetSummary(prog.ships,prog.sondas)+'</strong>. '+
    (prog.ships<5?"La próxima nave será una "+MINING_DESIGNS[miningTierForFleetIndex(prog.ships)-1].name+
      ": "+MINING_DESIGNS[miningTierForFleetIndex(prog.ships)-1].desc
      :"Flota completa, con la Nodriza refinando a bordo.")+'</p>'+
    '<p style="margin:6px 0">Míralas en la vista del sistema cuando estén terminadas: tus mineras viajan al cinturón de asteroides y vuelven con la carga; las especies avanzadas también deben fabricar, lanzar y ensamblar cada estación y nave.</p></div>';
  return html;
}

/* ============================================================
   ÓRBITA DE TU PLANETA: visibles al alejar el zoom, tocables
   ------------------------------------------------------------
   La estación y tu flota minera también viven en la vista
   normal del planeta: al deshacer el zoom se ven orbitando si
   están cerca, con etiqueta de nombre y compañía. Tocar una
   (con Explorar) la selecciona, acerca la cámara y la sigue,
   y abre su ficha: diseño, compañía, nacionalidad (bandera),
   sede, función, estado, tripulación y carga. Arrastrar orbita
   alrededor de ella, la rueda/pellizco acerca o aleja, y alejar
   del todo devuelve la vista del planeta.
   ============================================================ */
var selectedOrbitalCraft=null;
var orbitalCraftFollowing=false;
var orbitalCraftFocusDist=0.5;
var orbitalCraftBlend=0;
var orbitalCraftCamAz=0.6, orbitalCraftCamEl=0.32;
var orbitalCraftSig="";
var orbitalCraftLastT=0;
var orbitalCraftCardAt=0;
var orbitalCraftSpecAt=-9;

function orbitalOwnerNations(){
  if(typeof tribes==="undefined"||typeof cities==="undefined") return [];
  var byId={};
  cities.forEach(function(c){
    if(!tribes[c.tribe]) return;
    if(!byId[c.tribe]) byId[c.tribe]={tribe:tribes[c.tribe],pop:0,capital:c,cities:0};
    byId[c.tribe].pop+=c.pop||0;
    byId[c.tribe].cities++;
    if((c.pop||0)>(byId[c.tribe].capital.pop||0)) byId[c.tribe].capital=c;
  });
  return Object.keys(byId).map(function(k){ return byId[k]; })
    .sort(function(a,b){ return b.pop-a.pop; });
}
function orbitalOwnerFor(kind,index){
  var nations=orbitalOwnerNations();
  if(!nations.length)
    return {tribe:null,capital:null,pop:0,cities:0,
      nation:"Tu civilización",company:"Programa de tu mundo"};
  var owner=nations[index%nations.length];
  var capitalName=owner.capital?owner.capital.name:owner.tribe.name;
  owner.nation="Nación de los "+owner.tribe.name;
  owner.company=kind==="station"
    ?"Consorcio Orbital "+capitalName
    :capitalName+" Minería Espacial";
  return owner;
}
function makeCraftLabel(title,sub,color){
  var cv=document.createElement("canvas"); cv.width=512; cv.height=128;
  var g=cv.getContext("2d");
  g.fillStyle="rgba(5,10,28,0.82)";
  g.strokeStyle=color||"#7ee8d8"; g.lineWidth=4;
  var r=34;
  g.beginPath();
  g.moveTo(10+r,10); g.lineTo(502-r,10); g.quadraticCurveTo(502,10,502,10+r);
  g.lineTo(502,118-r); g.quadraticCurveTo(502,118,502-r,118);
  g.lineTo(10+r,118); g.quadraticCurveTo(10,118,10,118-r);
  g.lineTo(10,10+r); g.quadraticCurveTo(10,10,10+r,10);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle=color||"#7ee8d8";
  g.beginPath(); g.arc(48,64,15,0,7); g.fill();
  g.fillStyle="#ffffff";
  g.font="800 37px Outfit, system-ui, sans-serif";
  g.textAlign="left"; g.textBaseline="middle";
  g.fillText(title.slice(0,24),78,47);
  g.fillStyle="rgba(205,220,255,0.92)";
  g.font="600 29px Outfit, system-ui, sans-serif";
  g.fillText(sub.slice(0,30),78,88);
  var tex=new THREE.CanvasTexture(cv);
  if(THREE.SRGBColorSpace!==undefined) tex.colorSpace=THREE.SRGBColorSpace;
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,
    depthTest:false,depthWrite:false,opacity:0.96}));
  sp.renderOrder=30;
  return sp;
}
function disposeOrbitalCraft(obj){
  if(!obj) return;
  obj.traverse(function(o){
    if(o.geometry) o.geometry.dispose();
    if(o.material){
      (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){
        /* No liberar texturas compartidas (casco/paneles/etiqueta
           sí es propia): solo la de la etiqueta lleva userData. */
        if(m.map&&m.userData&&m.userData.ownTexture) m.map.dispose();
        m.dispose();
      });
    }
  });
  if(obj.parent) obj.parent.remove(obj);
}
function orbitalCraftSpecs(){
  var specs=[];
  var stTier=homeStationTier();
  var home=(typeof homePlanet==="function")?homePlanet():null;
  if(stTier>0){
    var owner=orbitalOwnerFor("station",0);
    var capital=owner.capital?owner.capital.name:"Orbital";
    specs.push({key:"station",kind:"station",tier:stTier,
      name:"Estación «"+capital+"»",
      design:STATION_DESIGNS[stTier-1],owner:owner,home:home,
      scale:[0.145,0.115,0.102][stTier-1],
      orbit:{radius:1.58,speed:0.105,angle:2.1,incl:0.34},
      crew:[64,168,1150][stTier-1],
      capacity:["muelle x2 · 180 m","bahía de montaje · 420 m","muelles x6 · 950 m"][stTier-1]});
  }
  var prog=(typeof SYS!=="undefined"&&SYS&&typeof ensureProgram==="function")
    ?ensureProgram():null;
  if(prog){
    var maxCraft=(typeof effectiveTier==="function"&&effectiveTier()<=1)?7:10;
    var shipTrips=prog.trips.filter(function(t){ return t.kind==="nave"; });
    var sondaTrips=prog.trips.filter(function(t){ return t.kind==="sonda"; });
    var idx=0;
    for(var i=0;i<Math.min(prog.ships||0,5)&&specs.length<maxCraft;i++,idx++){
      var tier=miningTierForFleetIndex(i);
      var mOwner=orbitalOwnerFor("miner",i);
      var mCapital=mOwner.capital?mOwner.capital.name:"Orbital";
      specs.push({key:"miner"+i,kind:"miner",tier:tier,
        name:MINING_DESIGNS[tier-1].short+" «"+mCapital+"-"+(i+1)+"»",
        design:MINING_DESIGNS[tier-1],owner:mOwner,home:home,
        scale:[0.078,0.082,0.088][tier-1],
        orbit:{radius:1.34+(i%3)*0.10,speed:0.20-i*0.014,
          angle:0.7+i*1.35,incl:0.22+((i*37)%5)*0.13},
        crew:[2,4,28][tier-1],
        capacity:["20 t de mineral","300 t de mineral","2.400 t + refinería"][tier-1],
        trip:shipTrips[i]||null});
    }
    for(var s=0;s<Math.min(prog.sondas||0,3)&&specs.length<maxCraft;s++,idx++){
      var sOwner=orbitalOwnerFor("miner",s+2);
      var sCapital=sOwner.capital?sOwner.capital.name:"Orbital";
      specs.push({key:"sonda"+s,kind:"sonda",tier:1,
        name:"Sonda minera «"+sCapital+"-S"+(s+1)+"»",
        design:MINING_DESIGNS[0],owner:sOwner,home:home,
        scale:0.085,
        orbit:{radius:1.30+(s%2)*0.08,speed:0.26-s*0.02,
          angle:2.9+s*1.9,incl:0.48+s*0.16},
        crew:0,capacity:"6 t de mineral",
        trip:sondaTrips[s]||null});
    }
  }
  return specs;
}
function syncOrbitalCrafts(){
  if(typeof three==="undefined"||!three.ready||typeof THREE==="undefined") return;
  if(!three.orbitalGroup){
    three.orbitalGroup=new THREE.Group();
    three.scene.add(three.orbitalGroup);
    three.orbitalCrafts=[];
    var ring=new THREE.Mesh(new THREE.TorusGeometry(1,0.035,8,48),
      new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,
        opacity:0.95,depthTest:false,depthWrite:false}));
    ring.renderOrder=29;
    ring.visible=false;
    three.scene.add(ring);
    three.orbitalSelRing=ring;
  }
  var nowCheck=(typeof time!=="undefined")?time:0;
  if(nowCheck-orbitalCraftSpecAt<0.4&&orbitalCraftSig){
    /* Sin recalcular propiedad/flota cada fotograma */
  }else{
  orbitalCraftSpecAt=nowCheck;
  var specs=(typeof started!=="undefined"&&started)?orbitalCraftSpecs():[];
  var sig=specs.map(function(s){
    return s.key+":"+s.tier+":"+(s.owner.tribe?s.owner.tribe.id:"-");
  }).join("|")+"|d"+craftDetailLevel();
  if(sig!==orbitalCraftSig){
    orbitalCraftSig=sig;
    var keepKey=selectedOrbitalCraft?selectedOrbitalCraft.key:null;
    three.orbitalCrafts.forEach(function(e){ disposeOrbitalCraft(e.obj); });
    three.orbitalCrafts=[];
    selectedOrbitalCraft=null;
    var home=(typeof homePlanet==="function")?homePlanet():null;
    specs.forEach(function(spec){
      var obj=spec.kind==="station"
        ?makeApprovedStation(spec.tier,home)
        :makeApprovedMiner(spec.tier,home,undefined,{sonda:spec.kind==="sonda",
          seed:spec.key});
      obj.scale.setScalar(spec.scale);
      var label=makeCraftLabel(spec.name,spec.owner.company,
        spec.owner.tribe?spec.owner.tribe.color:"#7ee8d8");
      label.material.userData={ownTexture:true};
      var labelScale=spec.kind==="station"?2.7:3.5;
      label.scale.set(labelScale,labelScale*0.25,1);
      label.position.y=spec.kind==="station"?1.05:0.95;
      obj.add(label);
      three.orbitalGroup.add(obj);
      var entry=Object.assign({},spec,{obj:obj,label:label,
        phase:spec.orbit.angle*3.1});
      obj.userData.orbitalEntry=entry;
      three.orbitalCrafts.push(entry);
      if(keepKey&&spec.key===keepKey) selectedOrbitalCraft=entry;
    });
    if(keepKey&&!selectedOrbitalCraft) orbitalCraftFollowing=false;
  }
  }
  /* Posiciones orbitales y animación */
  var nowT=(typeof time!=="undefined")?time:0;
  var dt=clamp(nowT-orbitalCraftLastT,0,0.05);
  orbitalCraftLastT=nowT;
  var alt=(typeof camDist!=="undefined")?camDist-1:2;
  three.orbitalCrafts.forEach(function(entry){
    var o=entry.orbit;
    var a=o.angle+nowT*o.speed;
    entry.angleNow=a;
    entry.obj.position.set(
      Math.cos(a)*o.radius,
      Math.sin(a)*Math.sin(o.incl)*o.radius,
      Math.sin(a)*Math.cos(o.incl)*o.radius);
    if(entry.kind==="station"){
      entry.obj.rotation.set(o.incl*0.55,-a+0.6,0.18);
    }else{
      var a2=a+0.03;
      entry.obj.lookAt(Math.cos(a2)*o.radius,
        Math.sin(a2)*Math.sin(o.incl)*o.radius,
        Math.sin(a2)*Math.cos(o.incl)*o.radius);
    }
    var isSel=selectedOrbitalCraft===entry;
    entry.obj.visible=alt>0.48||isSel;
    entry.label.visible=entry.obj.visible&&alt>0.72&&alt<3.7&&
      !(isSel&&orbitalCraftFollowing);
    setCraftDetailVisible(entry.obj,alt<2.5||isSel);
    if(entry.obj.visible) animateApprovedCraft(entry.obj,dt,nowT,entry.phase);
    if(entry.obj.userData.navLights)
      entry.obj.userData.navLights.forEach(function(l){
        l.material.opacity=(Math.sin(nowT*5+(l.userData.phase||0))>0.25)?0.98:0.14;
      });
  });
  /* Anillo de selección */
  var sel=selectedOrbitalCraft;
  if(sel&&three.orbitalSelRing){
    three.orbitalSelRing.visible=true;
    three.orbitalSelRing.position.copy(sel.obj.position);
    three.orbitalSelRing.lookAt(three.camera.position);
    var rr=(sel.kind==="station"?0.20:0.13)*
      (1+Math.sin(nowT*4)*0.05);
    three.orbitalSelRing.scale.set(rr,rr,1);
  }else if(three.orbitalSelRing) three.orbitalSelRing.visible=false;
  /* Ficha viva: estado y cuenta atrás sin robar el scroll */
  if(sel&&nowT-orbitalCraftCardAt>1){
    orbitalCraftCardAt=nowT;
    var card=$("territoryCard"),body=$("territoryBody");
    if(card&&body&&!card.hidden&&card.dataset.craftKey===sel.key){
      var scroll=card.scrollTop;
      body.innerHTML=craftCardHTML(sel);
      card.scrollTop=scroll;
    }
  }
  if(orbitalCraftFollowing&&sel)
    orbitalCraftBlend=Math.min(1,orbitalCraftBlend+dt*1.6);
  else orbitalCraftBlend=Math.max(0,orbitalCraftBlend-dt*2.2);
}
function craftStateText(entry){
  if(entry.kind==="station")
    return "En órbita permanente sobre tu planeta · tripulación a bordo";
  var prog=(typeof SYS!=="undefined"&&SYS&&typeof ensureProgram==="function")
    ?ensureProgram():null;
  var trip=null;
  if(prog){
    var trips=prog.trips.filter(function(t){
      return entry.kind==="sonda"?t.kind==="sonda":t.kind==="nave";});
    var idx=parseInt(entry.key.replace(/\D/g,""),10)||0;
    trip=trips[idx]||null;
  }
  if(!trip) return "En órbita de espera junto a tu planeta";
  var frac=trip.total?clamp(trip.t/trip.total,0,1):0.5;
  var phase=frac>0.66?"Rumbo al cinturón de asteroides"
    :frac>0.33?"Extrayendo mineral en el cinturón"
    :"Volviendo con la carga a tu planeta";
  return phase+" · regresa en "+Math.max(0,Math.ceil(trip.t))+" s";
}
function craftCardHTML(entry){
  var owner=entry.owner;
  var flag=(owner.tribe&&typeof nationFlagSvg==="function")
    ?nationFlagSvg(owner.tribe,54,36):"";
  var color=owner.tribe?owner.tribe.color:"#7ee8d8";
  var homeName=entry.home?entry.home.name:"tu planeta";
  function row(k,v){
    return '<div class="td-row"><span>'+k+'</span><strong>'+v+'</strong></div>';
  }
  return '<div class="td-head" style="--nation:'+color+'">'+flag+
    '<div><h3>'+entry.name+'</h3><p>'+entry.design.name+' · Nivel '+
    entry.tier+' · '+entry.design.role+'</p></div></div>'+
    '<div class="td-city">'+entry.design.desc+'</div>'+
    '<div class="td-grid">'+
    row("Compañía",owner.company)+
    row("Nacionalidad",owner.nation+
      (owner.capital?" · capital "+owner.capital.name:""))+
    row("Planeta sede",homeName)+
    row("Estado",craftStateText(entry))+
    row("Tripulación",entry.crew?entry.crew+" personas":"Sin tripulación · automática")+
    row("Capacidad",entry.capacity)+
    (entry.kind!=="station"
      ?row("Rendimiento por viaje","×"+miningYieldMult(entry.tier)
        .toFixed(2).replace(".",",")+" de mineral y fondos")
      :row("Desbloqueo del diseño",entry.design.unlock))+
    row("Órbita","Radio "+entry.orbit.radius.toFixed(2).replace(".",",")+
      " · inclinación "+Math.round(entry.orbit.incl*57.3)+"°")+
    '</div>'+
    '<div class="program-actions" style="margin-top:12px">'+
    '<button type="button" class="invest-btn" data-craft-focus="1">'+
    '<span class="i-head"><span>Acercar y seguir</span>'+
    '<span class="i-cost">cámara orbital</span></span>'+
    '<span class="i-desc">Arrastra para orbitar a su alrededor; rueda o pellizco para acercar. Alejar del todo vuelve a la vista del planeta.</span>'+
    '</button></div>';
}
function selectOrbitalCraft(entry,focus){
  if(!entry) return false;
  selectedOrbitalCraft=entry;
  orbitalCraftFollowing=focus!==false;
  orbitalCraftFocusDist=entry.kind==="station"?0.62:(entry.tier>=3?0.52:0.42);
  orbitalCraftCamAz=0.6; orbitalCraftCamEl=0.32;
  if(typeof hideInspector==="function") hideInspector();
  var card=$("territoryCard"),body=$("territoryBody");
  if(card&&body){
    body.innerHTML=craftCardHTML(entry);
    card.dataset.craftKey=entry.key;
    card.hidden=false;
    card.scrollTop=0;
    document.body.classList.add("territory-on");
  }
  if(typeof vibrate==="function") vibrate(10);
  return true;
}
function clearOrbitalCraftSelection(){
  selectedOrbitalCraft=null;
  orbitalCraftFollowing=false;
  var card=$("territoryCard");
  if(card) delete card.dataset.craftKey;
}
function pickOrbitalCraft(px,py,w,h){
  if(typeof three==="undefined"||!three.ready||!three.orbitalCrafts) return null;
  if(typeof camDist!=="undefined"&&camDist<1.45&&!selectedOrbitalCraft)
    return null;
  var visible=three.orbitalCrafts.filter(function(e){ return e.obj.visible; });
  if(!visible.length) return null;
  var ndc=new THREE.Vector2((px/w)*2-1,-(py/h)*2+1);
  three.raycaster.setFromCamera(ndc,three.camera);
  var meshes=[];
  visible.forEach(function(entry){
    entry.obj.traverse(function(o){
      if(o.isMesh){ o.userData.orbitalEntry=entry; meshes.push(o); }
    });
  });
  var hits=three.raycaster.intersectObjects(meshes,false);
  if(hits.length&&hits[0].object.userData.orbitalEntry)
    return hits[0].object.userData.orbitalEntry;
  /* Toque generoso en celular: centro proyectado a <48 px */
  var best=null,bestD=48;
  visible.forEach(function(entry){
    var v=entry.obj.position.clone().project(three.camera);
    if(v.z>1) return;
    var sx=(v.x*0.5+0.5)*w, sy=(-v.y*0.5+0.5)*h;
    var d=Math.hypot(sx-px,sy-py);
    if(d<bestD){ bestD=d; best=entry; }
  });
  return best;
}
/* Cámara de seguimiento: mezcla suave desde la vista del planeta
   hasta orbitar la nave/estación elegida. La llama mv-09. */
function orbitalCameraOverride(shakeX,shakeY){
  var sel=selectedOrbitalCraft;
  if(!sel||!orbitalCraftFollowing||orbitalCraftBlend<=0.001) return false;
  if(typeof viewMode!=="undefined"&&viewMode!=="planet") return false;
  var pos=sel.obj.position;
  var az=Math.atan2(pos.x,pos.z)+orbitalCraftCamAz;
  var el=clamp(orbitalCraftCamEl,-0.25,1.05);
  var dir=new THREE.Vector3(
    Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  var desired=pos.clone().add(dir.multiplyScalar(orbitalCraftFocusDist));
  var blend=orbitalCraftBlend*orbitalCraftBlend*(3-2*orbitalCraftBlend);
  var altC=camDist-1;
  var tiltT=clamp((0.72-altC)/0.60,0,1);
  tiltT=tiltT*tiltT*(3-2*tiltT);
  var tilt=tiltT*0.44;
  var planetCam=new THREE.Vector3(shakeX||0,
    Math.sin(tilt)*camDist,Math.cos(tilt)*camDist);
  three.camera.position.copy(planetCam.lerp(desired,blend));
  var target=new THREE.Vector3(0,0,0).lerp(pos,blend);
  three.camera.lookAt(target);
  return true;
}
function orbitalZoom(factor){
  if(!selectedOrbitalCraft||!orbitalCraftFollowing) return false;
  orbitalCraftFocusDist=clamp(orbitalCraftFocusDist*factor,0.20,1.55);
  if(factor>1&&orbitalCraftFocusDist>=1.54){
    orbitalCraftFollowing=false;
    camTargetDist=2.9;
    if(typeof updateScaleBadge==="function") updateScaleBadge();
  }
  return true;
}
/* Botón «Acercar y seguir» dentro de la ficha */
(function(){
  var body=(typeof document!=="undefined")?document.getElementById("territoryBody"):null;
  if(body) body.addEventListener("click",function(e){
    var btn=e.target.closest("[data-craft-focus]");
    if(btn&&selectedOrbitalCraft) selectOrbitalCraft(selectedOrbitalCraft,true);
  });
})();
