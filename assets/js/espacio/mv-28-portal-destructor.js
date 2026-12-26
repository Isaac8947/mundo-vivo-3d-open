/* ============================================================
 * Mundo Vivo 3D · 28 · El portal del Destructor (cinemática)
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20): «No aparece en creativo al
 * invocarlo no aparece, ¿sabes qué debería de pasar y sería
 * genial? Una animación de que se abre un portal y llega el
 * destructor con una animación cinematográfica increíble con
 * sus cientos de naves guerreras».
 *
 * Por qué no se veía: dos causas. La raíz: SYS nace perezoso,
 * solo al abrir el sistema solar; sin abrirlo, ensureProgram()
 * era null y la invocación moría en silencio (arreglado en
 * mv-26: invocar genera el sistema con tu planeta reservado).
 * Y la flota nacía en órbita alta (altitud ~0,55 radios) y
 * tardaba más de un minuto en descender, lejos de la cámara.
 * Ahora
 * invocar en Creativo abre el portal DE INMEDIATO frente a tu
 * cámara, sobre tu ciudad mayor (o donde toques):
 *
 *   0,0 s  el cielo se rasga: letterbox, cámara de cine, rumor
 *   1,2 s  el portal se abre con anillos, remolino, rayos y
 *          onda de choque sobre tu mundo
 *   2,7 s  la proa del Destructor atraviesa el portal, sale
 *          hacia ti y gira de costado sobre el planeta
 *   4,6 s  cientos de naves guerreras (240-420 según calidad,
 *          instanciadas: 4 draw calls) salen en 4 chorros,
 *          espiralan y forman anillos de asedio
 *   7,9 s  el portal colapsa; la flota se queda atacando
 *          (láseres/abducciones de mv-27) hasta que se resuelva
 *
 * La cinemática se puede saltar (botón «Saltar») y se acorta
 * con movimiento reducido. El enjambre y la nave insignia se
 * quedan patrullando mientras dure la alerta y se retiran
 * por un portal que se reabre si repeles la invasión. En Historia/Solitario el Destructor
 * raro (3%) también llega por el portal, sin robarte la
 * cámara más que el encuadre inicial.
 *
 * Se engancha envolviendo renderThree (tras mv-27) y
 * selectTool: tocar «Invocar invasión alienígena» en Creativo
 * lo invoca al instante, sin exigir un segundo toque al
 * planeta (el toque al planeta sigue valiendo para elegir
 * dónde se abre el portal).
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

var _portal=null;        /* estado vivo de la llegada/flota */
var _portalTime=0;
var PORTAL_CINE_END=9.6; /* segundos de cinemática completa */

function portalSwarmCount(){
  var tier=(typeof effectiveTier==="function")?effectiveTier():2;
  return tier<=0?240:tier===1?300:tier===2?360:420;
}
function portalReduced(){
  return typeof SETTINGS!=="undefined"&&SETTINGS.reduceMotion;
}
function portalEase(x){
  x=clamp(x,0,1);
  return x*x*(3-2*x);
}
function portalEaseOut(x){
  x=clamp(x,0,1);
  return 1-Math.pow(1-x,3);
}
/* Marco local sobre la esfera: normal, este y norte tangentes */
function portalFrame(lat,lon){
  var d=dirFromLatLon(lat,lon);
  var n=new THREE.Vector3(d[0],d[1],d[2]).normalize();
  var east=new THREE.Vector3(-Math.sin(lon),0,-Math.cos(lon));
  if(east.lengthSq()<0.001) east.set(1,0,0);
  east.normalize();
  var north=new THREE.Vector3().crossVectors(n,east).normalize();
  /* north debe apuntar hacia el polo norte local */
  var latDir=new THREE.Vector3(-Math.sin(lat)*Math.cos(lon),
    Math.cos(lat),Math.sin(lat)*Math.sin(lon));
  if(north.dot(latDir)<0) north.negate();
  east=new THREE.Vector3().crossVectors(north,n).normalize();
  return {n:n,east:east,north:north,lat:lat,lon:lon};
}
function portalPoint(frame,alt,eastOff,northOff){
  return new THREE.Vector3()
    .addScaledVector(frame.n,alt)
    .addScaledVector(frame.east,eastOff||0)
    .addScaledVector(frame.north,northOff||0);
}

/* ---------- Construcción del portal ---------- */
function buildPortalGroup(frame){
  var g=new THREE.Group();
  g.frustumCulled=false;
  g.position.copy(portalPoint(frame,1.46,0,0.02));
  var basis=new THREE.Matrix4().makeBasis(frame.east,frame.north,frame.n);
  g.quaternion.setFromRotationMatrix(basis);

  /* Disco-remolino con shader: centro oscuro, espiral violeta,
     borde cian y vetas rojas del Destructor */
  var discMat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{uTime:{value:0},uOpen:{value:0}},
    vertexShader:"varying vec2 vUv;void main(){vUv=uv;"+
      "gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:[
      "varying vec2 vUv;uniform float uTime;uniform float uOpen;",
      "void main(){",
      " vec2 p=vUv*2.0-1.0;",
      " float r=length(p);",
      " float ang=atan(p.y,p.x);",
      " float spiral=sin(ang*3.0-r*15.0+uTime*2.6)*0.5+0.5;",
      " float spiral2=sin(ang*7.0+r*22.0-uTime*3.8)*0.5+0.5;",
      " vec3 deep=vec3(0.015,0.0,0.05);",
      " vec3 violet=vec3(0.42,0.12,0.85);",
      " vec3 cyan=vec3(0.25,0.85,1.0);",
      " vec3 red=vec3(1.0,0.16,0.28);",
      " vec3 col=mix(deep,violet,spiral*smoothstep(0.05,0.75,r));",
      " col=mix(col,cyan,pow(smoothstep(0.55,1.0,r),2.0)*(0.45+0.55*spiral2));",
      " col=mix(col,red,pow(spiral2,6.0)*smoothstep(0.25,0.95,r)*0.8);",
      " col+=cyan*pow(max(0.0,1.0-abs(r-0.97)*14.0),2.0)*1.6;",
      " float alpha=uOpen*smoothstep(1.0,0.86,r)*(0.94+0.06*spiral);",
      " gl_FragColor=vec4(col,alpha);",
      "}"
    ].join("\n")
  });
  var disc=new THREE.Mesh(new THREE.CircleGeometry(0.48,48),discMat);
  disc.frustumCulled=false;
  disc.renderOrder=6;
  g.add(disc);

  /* Anillos contrarrotantes del borde */
  var rings=[];
  [[0.485,0.016,0x8be9ff],[0.53,0.010,0xb26bff],[0.585,0.006,0xff3355],
   [0.44,0.007,0xffc65c]].forEach(function(cfg,i){
    var ring=new THREE.Mesh(
      new THREE.TorusGeometry(cfg[0],cfg[1],8,72),
      new THREE.MeshBasicMaterial({color:cfg[2],transparent:true,
        opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false}));
    ring.frustumCulled=false;
    ring.renderOrder=7;
    ring.userData.speed=(i%2? -1:1)*(0.55+i*0.22);
    g.add(ring); rings.push(ring);
  });

  /* Partículas que caen en espiral hacia el centro */
  var pCount=520;
  var pGeo=new THREE.BufferGeometry();
  var pPos=new Float32Array(pCount*3);
  var pCol=new Float32Array(pCount*3);
  var pData=[];
  var palette=[[0.55,0.91,1],[0.70,0.42,1],[1,0.85,0.45],[1,0.35,0.45],
    [1,1,1]];
  for(var i=0;i<pCount;i++){
    var c=palette[i%palette.length];
    pCol[i*3]=c[0]; pCol[i*3+1]=c[1]; pCol[i*3+2]=c[2];
    pData.push({ang:Math.random()*Math.PI*2,
      r:0.12+Math.random()*0.75,
      speed:0.55+Math.random()*1.15,
      z:(Math.random()-0.5)*0.10});
  }
  pGeo.setAttribute("position",new THREE.BufferAttribute(pPos,3));
  pGeo.setAttribute("color",new THREE.BufferAttribute(pCol,3));
  var points=new THREE.Points(pGeo,new THREE.PointsMaterial({
    size:0.014,vertexColors:true,transparent:true,opacity:0.95,
    blending:THREE.AdditiveBlending,depthWrite:false,
    sizeAttenuation:true}));
  points.frustumCulled=false;
  points.renderOrder=8;
  g.add(points);

  /* Rayos del borde: segmentos que se regeneran al parpadear */
  var arcCount=14,arcSegs=5;
  var arcGeo=new THREE.BufferGeometry();
  arcGeo.setAttribute("position",
    new THREE.BufferAttribute(new Float32Array(arcCount*arcSegs*2*3),3));
  var arcs=new THREE.LineSegments(arcGeo,new THREE.LineBasicMaterial({
    color:0xaef3ff,transparent:true,opacity:0.85,
    blending:THREE.AdditiveBlending,depthWrite:false}));
  arcs.frustumCulled=false;
  arcs.renderOrder=8;
  g.add(arcs);

  /* Ondas de choque al abrir y al cerrar */
  var waves=[];
  for(var w=0;w<2;w++){
    var wave=new THREE.Mesh(new THREE.RingGeometry(0.94,1.0,64),
      new THREE.MeshBasicMaterial({color:w?0xff5577:0x8be9ff,
        transparent:true,opacity:0,side:THREE.DoubleSide,
        blending:THREE.AdditiveBlending,depthWrite:false}));
    wave.frustumCulled=false;
    wave.renderOrder=7;
    wave.visible=false;
    g.add(wave); waves.push(wave);
  }

  /* Escombros orbitando el borde */
  var shardCount=90;
  var shards=new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(0.012),
    new THREE.MeshLambertMaterial({color:0x4a3a6e,
      emissive:new THREE.Color(0x1c0f38)}),shardCount);
  shards.frustumCulled=false;
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  g.add(shards);
  var shardData=[];
  for(var s=0;s<shardCount;s++)
    shardData.push({ang:Math.random()*Math.PI*2,
      r:0.52+Math.random()*0.22,
      speed:(0.35+Math.random()*0.8)*(s%3?-1:1),
      z:(Math.random()-0.5)*0.16,
      scale:0.5+Math.random()*1.5,spin:Math.random()*Math.PI*2});

  return {group:g,disc:disc,discMat:discMat,rings:rings,
    points:points,pData:pData,arcs:arcs,arcCount:arcCount,
    arcSegs:arcSegs,waves:waves,shards:shards,shardData:shardData,
    arcTimer:0};
}

/* ---------- Nave insignia del Destructor, semi-realista ----------
   Sobre la nodriza de mv-27 (casco-daga con paneles, torretas,
   motores y anillo), el Destructor lleva su armadura de guerra:
   quilla-cuchilla, espolón de proa, aletas sensoriales dorsales,
   alas blindadas barridas con radiadores y pods de misiles,
   cañones pesados de ala, raíles de lanzamiento bajo la bahía
   y una burbuja de escudo con brillo de borde (fresnel) que
   respira. Todo con los materiales físicos de la flota. */
function buildDestroyerFlagship(){
  var g=(typeof buildMothership==="function")?buildMothership():
    new THREE.Group();
  var M=(typeof fleetMats==="function")?fleetMats():null;
  if(M){
    var strobes=[],railLights=[];
    /* Quilla-cuchilla bajo la popa, con filo encendido */
    var keelShape=new THREE.Shape();
    keelShape.moveTo(0.25,-0.50);
    keelShape.lineTo(-0.35,-0.98);
    keelShape.lineTo(-1.55,-1.05);
    keelShape.lineTo(-2.35,-0.62);
    keelShape.lineTo(-2.45,-0.48);
    keelShape.closePath();
    var keelGeo=new THREE.ExtrudeGeometry(keelShape,{
      depth:0.07,bevelEnabled:true,bevelThickness:0.02,
      bevelSize:0.018,bevelSegments:1});
    keelGeo.translate(0,0,-0.035);
    var keel=fleetMesh(keelGeo,M.hullBigDark);
    keel.castShadow=true;
    g.add(keel);
    g.add(fleetBox(M.lightRed,1.24,0.035,0.03,-0.95,-1.045,0));
    g.add(fleetBox(M.lightRed,0.72,0.035,0.03,-0.06,-0.76,0,0,0,0.68));
    /* Espolón de proa afilado */
    var spur=fleetMesh(new THREE.ConeGeometry(0.17,1.15,10),M.accent,
      3.02,-0.30,0,1,1,0.38);
    spur.rotation.z=-Math.PI/2+0.16;
    spur.castShadow=true;
    g.add(spur);
    var spurTip=fleetMesh(new THREE.SphereGeometry(0.05,10,8),
      M.lightRed,3.56,-0.21,0);
    g.add(spurTip); g.userData.lights.push(spurTip);
    /* Aletas sensoriales dorsales, decrecientes hacia popa */
    for(var i=0;i<5;i++){
      var finShape=new THREE.Shape();
      finShape.moveTo(0.34,0);
      finShape.lineTo(-0.16,0);
      finShape.lineTo(-0.04,0.44);
      finShape.closePath();
      var finGeo=new THREE.ExtrudeGeometry(finShape,{
        depth:0.045,bevelEnabled:true,bevelThickness:0.012,
        bevelSize:0.01,bevelSegments:1});
      finGeo.translate(0,0,-0.022);
      var fin=fleetMesh(finGeo,i%2?M.accent:M.hullBigDark,
        0.72-i*0.60,0.96,0,1,1-i*0.13,1);
      fin.castShadow=true;
      g.add(fin);
      var finTip=fleetMesh(new THREE.SphereGeometry(0.035,8,6),
        M.lightRed,0.68-i*0.60,1.40-i*0.057,0);
      g.add(finTip); g.userData.lights.push(finTip);
    }
    /* Alas de guerra barridas con radiador, misiles y cañón */
    var wingShape=new THREE.Shape();
    wingShape.moveTo(-0.35,1.02);
    wingShape.lineTo(-1.52,2.06);
    wingShape.lineTo(-2.06,1.96);
    wingShape.lineTo(-1.78,1.00);
    wingShape.closePath();
    var wingGeo=new THREE.ExtrudeGeometry(wingShape,{
      depth:0.09,bevelEnabled:true,bevelThickness:0.03,
      bevelSize:0.028,bevelSegments:2});
    wingGeo.rotateX(-Math.PI/2); /* planta XZ, grosor en Y; ala a -Z */
    [-1,1].forEach(function(side){
      var wing=fleetMesh(wingGeo,M.hullBig,-0.02,0.0,0);
      wing.scale.z=-side;
      wing.rotation.x=-side*0.10;
      wing.castShadow=true; wing.receiveShadow=true;
      g.add(wing);
      /* Radiador al rojo bajo el ala */
      g.add(fleetBox(M.radiator,1.18,0.04,0.34,
        -1.28,-0.10,side*1.52,side*0.10,-side*0.60,0));
      /* Pod de misiles */
      g.add(fleetCyl(M.hullDark,0.095,0.095,0.66,
        -1.12,-0.20,side*1.66,0,0,Math.PI/2,12));
      [[0.045,0.045],[-0.045,0.045],[0.045,-0.045],[-0.045,-0.045]]
        .forEach(function(off){
          g.add(fleetCyl(M.darkMetal,0.032,0.032,0.06,
            -0.77,-0.20+off[0],side*1.66+off[1],0,0,Math.PI/2,8));
        });
      /* Cañón pesado sobre la raíz del ala */
      if(typeof buildTurret==="function"){
        var heavy=buildTurret(1.38,true);
        heavy.position.set(-0.92,0.10,side*1.30);
        heavy.userData.baseYaw=-side*0.55;
        heavy.rotation.y=-side*0.55;
        g.add(heavy);
        if(g.userData.turrets) g.userData.turrets.push(heavy);
      }
      var wingStrobe=fleetMesh(new THREE.SphereGeometry(0.055,10,8),
        M.lightWhite,-1.84,-0.06,side*2.04);
      g.add(wingStrobe);
      strobes.push(wingStrobe);
      g.userData.lights.push(wingStrobe);
    });
    /* Raíles de lanzamiento bajo la bahía, con luces guía */
    [-0.30,0.30].forEach(function(z){
      g.add(fleetBox(M.engineMetal,1.30,0.05,0.07,-1.20,-0.66,z));
    });
    var railN=(typeof effectiveTier==="function"&&effectiveTier()<=1)?4:7;
    for(var rl=0;rl<railN;rl++){
      [-0.30,0.30].forEach(function(z){
        var guide=fleetMesh(new THREE.SphereGeometry(0.032,8,6),
          M.lightAmber,-1.78+rl*(1.14/Math.max(1,railN-1)),-0.70,z);
        g.add(guide); railLights.push(guide);
      });
    }
    /* Burbuja de escudo: solo brilla en el borde (fresnel),
       con líneas de barrido que suben por el casco */
    var shieldMat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      side:THREE.DoubleSide,
      uniforms:{uTime:{value:0},uOpacity:{value:0.55}},
      vertexShader:[
        "varying vec3 vNormal;varying vec3 vView;varying vec3 vLocal;",
        "void main(){",
        " vLocal=position;",
        " vec4 mv=modelViewMatrix*vec4(position,1.0);",
        " vNormal=normalMatrix*normal;",
        " vView=-mv.xyz;",
        " gl_Position=projectionMatrix*mv;",
        "}"
      ].join("\n"),
      fragmentShader:[
        "uniform float uTime;uniform float uOpacity;",
        "varying vec3 vNormal;varying vec3 vView;varying vec3 vLocal;",
        "void main(){",
        " float ndv=abs(dot(normalize(vNormal),normalize(vView)));",
        " float rim=pow(1.0-ndv,2.6);",
        " float scan=0.5+0.5*sin(vLocal.y*46.0-uTime*2.6);",
        " vec3 col=mix(vec3(0.25,0.75,1.0),vec3(0.62,0.35,1.0),rim);",
        " float alpha=uOpacity*(rim*0.85+scan*0.045);",
        " gl_FragColor=vec4(col,alpha);",
        "}"
      ].join("\n")
    });
    var shield=fleetMesh(new THREE.SphereGeometry(1,36,24),
      shieldMat,0,0.38,0,3.55,1.80,2.25);
    shield.renderOrder=5;
    g.add(shield); g.userData.shield=shield;
    /* Animación propia encadenada a la de la nodriza */
    var baseTick=g.userData.tick;
    g.userData.tick=function(t){
      if(baseTick) baseTick(t);
      var cyc=(t+0.85)%1.7;
      var on=(cyc<0.07)||(cyc>0.20&&cyc<0.27);
      strobes.forEach(function(st){
        var s=on?2.1:0.3;
        st.scale.set(s,s,s);
      });
      railLights.forEach(function(guide,i){
        var s=0.45+Math.pow(Math.max(0,Math.sin(t*4.4-i*0.85)),2)*1.4;
        guide.scale.set(s,s,s);
      });
      shieldMat.uniforms.uTime.value=t;
      shieldMat.uniforms.uOpacity.value=0.50+Math.sin(t*2.4)*0.16;
    };
  }
  g.scale.setScalar(0.082);
  return g;
}

/* ---------- Enjambre: cientos de cazas instanciados ----------
   Semi-realistas como el resto de la flota (pedido del dueño):
   fuselaje torneado con la textura de paneles blindados,
   alas en flecha extruidas, doble deriva, cabina de cristal
   físico, doble motor incandescente y luces de punta de ala
   roja/cian. Ocho draw calls para cientos de naves. */
function buildSwarm(count){
  var M=(typeof fleetMats==="function")?fleetMats():null;
  /* Fuselaje torneado, proa a +X */
  var pts=[];
  [[0.012,0.95],[0.10,0.72],[0.20,0.42],[0.27,0.05],[0.30,-0.35],
   [0.29,-0.68],[0.24,-0.88],[0.10,-0.94]].forEach(function(p){
    pts.push(new THREE.Vector2(p[0],p[1]));
  });
  var bodyGeo=new THREE.LatheGeometry(pts,14);
  bodyGeo.rotateZ(-Math.PI/2);
  bodyGeo.scale(1,1,0.82);
  /* Ala en flecha extruida, espejada en una sola geometría */
  var wingShape=new THREE.Shape();
  wingShape.moveTo(0.10,0.16);
  wingShape.lineTo(-0.52,0.92);
  wingShape.lineTo(-0.78,0.88);
  wingShape.lineTo(-0.62,0.14);
  wingShape.lineTo(-0.62,-0.14);
  wingShape.lineTo(-0.78,-0.88);
  wingShape.lineTo(-0.52,-0.92);
  wingShape.lineTo(0.10,-0.16);
  wingShape.closePath();
  var wingGeo=new THREE.ExtrudeGeometry(wingShape,{
    depth:0.045,bevelEnabled:true,bevelThickness:0.014,
    bevelSize:0.012,bevelSegments:1});
  wingGeo.rotateX(-Math.PI/2);
  wingGeo.translate(-0.05,-0.02,0);
  /* Doble deriva inclinada en una geometría */
  var tailShape=new THREE.Shape();
  tailShape.moveTo(0.16,0);
  tailShape.lineTo(-0.30,0);
  tailShape.lineTo(-0.42,0.40);
  tailShape.lineTo(-0.16,0.42);
  tailShape.closePath();
  function tailGeoAt(z,tilt){
    var tg=new THREE.ExtrudeGeometry(tailShape,{
      depth:0.04,bevelEnabled:false});
    tg.translate(-0.52,0.14,z-0.02);
    return tg;
  }
  var cockGeo=new THREE.SphereGeometry(0.20,12,9);
  cockGeo.scale(1.45,0.72,0.82); cockGeo.translate(0.30,0.20,0);
  function engGeoAt(z){
    var eg=new THREE.SphereGeometry(0.115,10,8);
    eg.scale(0.7,1,1); eg.translate(-0.98,0,z);
    return eg;
  }
  function tipGeoAt(z){
    var tg=new THREE.SphereGeometry(0.055,8,6);
    tg.translate(-0.70,0.03,z);
    return tg;
  }
  function inst(geo,mat){
    var m=new THREE.InstancedMesh(geo,mat,count);
    m.frustumCulled=false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return m;
  }
  var env=(typeof fleetEnvMap==="function")?fleetEnvMap():null;
  var maps=(typeof fleetHullMaps==="function")?fleetHullMaps():null;
  var bodyMat=new THREE.MeshStandardMaterial({color:0xffffff,
    metalness:0.78,roughness:0.9});
  if(maps){ bodyMat.map=maps.map; bodyMat.bumpMap=maps.bump;
    bodyMat.bumpScale=0.14; bodyMat.roughnessMap=maps.rough; }
  var wingMat=new THREE.MeshStandardMaterial({color:0xa8b2c2,
    metalness:0.72,roughness:0.9});
  if(maps){ wingMat.map=maps.mapBig; wingMat.bumpMap=maps.bumpBig;
    wingMat.bumpScale=0.10; wingMat.roughnessMap=maps.roughBig; }
  if(env){ bodyMat.envMap=env; bodyMat.envMapIntensity=1.0;
    wingMat.envMap=env; wingMat.envMapIntensity=0.9; }
  var body=inst(bodyGeo,bodyMat);
  var wing=inst(wingGeo,wingMat);
  var tailL=inst(tailGeoAt(0.17),M?M.accent:wingMat);
  var tailR=inst(tailGeoAt(-0.17),M?M.hullDark:wingMat);
  var cock=inst(cockGeo,M?M.glass:
    new THREE.MeshBasicMaterial({color:0x9fe8ff}));
  var engL=inst(engGeoAt(0.14),
    new THREE.MeshBasicMaterial({color:0xffb45c}));
  var engR=inst(engGeoAt(-0.14),
    new THREE.MeshBasicMaterial({color:0xffb45c}));
  var tipL=inst(tipGeoAt(0.90),
    new THREE.MeshBasicMaterial({color:0xff4d5e}));
  var tipR=inst(tipGeoAt(-0.90),
    new THREE.MeshBasicMaterial({color:0x6ff3ff}));
  var shade=new THREE.Color(),wingShade=new THREE.Color();
  var ships=[];
  for(var i=0;i<count;i++){
    shade.setHSL(0.60+Math.random()*0.08,0.10+Math.random()*0.16,
      0.62+Math.random()*0.30);
    body.setColorAt(i,shade);
    wingShade.setHSL(0.98+Math.random()*0.04,0.34+Math.random()*0.2,
      0.42+Math.random()*0.22);
    wing.setColorAt(i,wingShade);
    var ring=i%3;
    ships.push({
      stream:i%4,
      delay:4.35+(i%4)*0.42+Math.random()*1.55,
      travel:1.55+Math.random()*0.95,
      ring:ring,
      angle:(i/count)*Math.PI*2*3+Math.random()*0.35,
      orbitSpeed:(ring%2?-1:1)*(0.10+ring*0.045+Math.random()*0.05),
      radius:0.36+ring*0.155+Math.random()*0.05,
      alt:1.205+ring*0.062+Math.random()*0.035,
      phase:Math.random()*Math.PI*2,
      scale:0.0165+Math.random()*0.0065,
      dive:Math.random()<0.30,
      discA:Math.random()*Math.PI*2,
      discR:Math.random()*0.30
    });
  }
  if(body.instanceColor) body.instanceColor.needsUpdate=true;
  if(wing.instanceColor) wing.instanceColor.needsUpdate=true;
  return {meshes:[body,wing,tailL,tailR,cock,engL,engR,tipL,tipR],
    ships:ships,count:count};
}

/* Posición de un caza del enjambre en el instante t de la llegada.
   Antes de salir está tras el disco; sale en chorro, espirala y
   ocupa su anillo de asedio, que luego orbita y hace picados. */
function swarmPos(P,ship,t,out){
  var frame=P.frame;
  var p=clamp((t-ship.delay)/ship.travel,0,1);
  var e=portalEaseOut(p);
  /* Destino: su puesto en el anillo, ya orbitando */
  var ang=ship.angle+Math.max(0,t-ship.delay-ship.travel)*ship.orbitSpeed+
    _portalTime*0.0;
  if(p>=1) ang=ship.angle+(t-ship.delay-ship.travel)*ship.orbitSpeed;
  var bob=Math.sin(_portalTime*1.7+ship.phase)*0.012;
  var diveDip=0;
  if(p>=1&&ship.dive){
    var dp=Math.sin(_portalTime*0.32+ship.phase*2.1);
    if(dp>0.82) diveDip=Math.pow((dp-0.82)/0.18,2)*0.085;
  }
  var slotAlt=ship.alt+bob-diveDip;
  var slotR=ship.radius*(1-diveDip*1.9);
  var slot=portalPoint(frame,slotAlt,
    Math.cos(ang)*slotR,Math.sin(ang)*slotR);
  if(p>=1){ out.copy(slot); return out; }
  /* Origen: un punto del disco del portal, tras el velo */
  var src=portalPoint(frame,1.46-0.16,
    Math.cos(ship.discA)*ship.discR,
    0.02+Math.sin(ship.discA)*ship.discR);
  out.lerpVectors(src,slot,e);
  /* Chorro hacia la cámara + espiral que se desenrolla */
  var bulge=Math.sin(p*Math.PI);
  out.addScaledVector(frame.n,bulge*0.30);
  var swirl=(1-p)*0.16;
  var sa=ship.phase+t*2.4;
  out.addScaledVector(frame.east,Math.cos(sa)*swirl*bulge);
  out.addScaledVector(frame.north,Math.sin(sa)*swirl*bulge);
  return out;
}

/* Temporales perezosos: si el CDN de Three.js no cargó, este
   módulo no debe añadir un error más a la página. */
var _swarmM=null,_swarmQ=null,_swarmP=null,_swarmP2=null,
  _swarmDir=null,_swarmUp=null,_swarmZ=null,_swarmS=null,_swarmBasis=null;
function swarmTemps(){
  if(_swarmM) return;
  _swarmM=new THREE.Matrix4(); _swarmQ=new THREE.Quaternion();
  _swarmP=new THREE.Vector3(); _swarmP2=new THREE.Vector3();
  _swarmDir=new THREE.Vector3(); _swarmUp=new THREE.Vector3();
  _swarmZ=new THREE.Vector3(); _swarmS=new THREE.Vector3();
  _swarmBasis=new THREE.Matrix4();
}

function updateSwarm(P,t){
  swarmTemps();
  var swarm=P.swarm;
  for(var i=0;i<swarm.count;i++){
    var ship=swarm.ships[i];
    var p=clamp((t-ship.delay)/ship.travel,0,1);
    swarmPos(P,ship,t,_swarmP);
    swarmPos(P,ship,t+0.045,_swarmP2);
    _swarmDir.subVectors(_swarmP2,_swarmP);
    if(_swarmDir.lengthSq()<1e-9)
      _swarmDir.copy(P.frame.east);
    _swarmDir.normalize();
    _swarmUp.copy(P.frame.n)
      .addScaledVector(_swarmDir,-P.frame.n.dot(_swarmDir));
    if(_swarmUp.lengthSq()<0.01) _swarmUp.copy(P.frame.north);
    _swarmUp.normalize();
    _swarmZ.crossVectors(_swarmDir,_swarmUp).normalize();
    _swarmBasis.makeBasis(_swarmDir,_swarmUp,_swarmZ);
    _swarmQ.setFromRotationMatrix(_swarmBasis);
    /* Antes de cruzar, escala cero: nadie nace a la vista.
       Derribado por tus defensas (mv-29), tampoco vuelve. */
    var sc=ship.scale*(p<=0||ship.dead?0.0001:Math.min(1,p*5));
    if(P.retreat>0) sc*=clamp(1-P.retreat/3.2,0.0001,1);
    _swarmS.setScalar(sc);
    _swarmM.compose(_swarmP,_swarmQ,_swarmS);
    for(var k=0;k<swarm.meshes.length;k++)
      swarm.meshes[k].setMatrixAt(i,_swarmM);
  }
  swarm.meshes.forEach(function(m){ m.instanceMatrix.needsUpdate=true; });
}

/* ---------- Interfaz de cine (letterbox, rótulos, saltar) ---------- */
function portalCineEl(id){ return document.getElementById(id); }
function portalCaption(text){
  var el=portalCineEl("portalCaption");
  if(el&&el._txt!==text){ el._txt=text; el.textContent=text; }
}
function portalShowCine(on){
  var el=portalCineEl("portalCine");
  if(!el) return;
  /* Primero la animación: mientras dura, CSS aparta toasts y
     tarjeta de objetivo para que nada se atraviese encima. */
  if(document.body)
    document.body.classList.toggle("portal-cine-on",!!on);
  if(on){
    el.hidden=false;
    requestAnimationFrame(function(){ el.classList.add("on"); });
  }else{
    el.classList.remove("on");
    el.classList.remove("namecard-on");
    setTimeout(function(){
      if(!_portal||!_portal.cinematic) el.hidden=true;
    },650);
  }
}
function portalFlash(strength){
  var el=portalCineEl("portalFlash");
  if(!el) return;
  el.style.transition="none";
  el.style.opacity=String(strength||0.55);
  requestAnimationFrame(function(){
    el.style.transition="opacity .7s ease-out";
    el.style.opacity="0";
  });
}
function portalSkip(){
  if(!_portal||!_portal.cinematic) return;
  _portal.t=Math.max(_portal.t,PORTAL_CINE_END-0.4);
  _portal.cues={};
  portalCaption("El Destructor y su flota ya están sobre tu mundo.");
}

/* ---------- Arranque de la llegada ---------- */
function portalArrivalStart(alert,opts){
  opts=opts||{};
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready||!three.globe) return false;
  var tgt=null;
  if(typeof opts.lat==="number"&&typeof opts.lon==="number")
    tgt={lat:opts.lat,lon:opts.lon,city:null};
  else if(typeof fleetTargets==="function") tgt=fleetTargets()[0];
  if(!tgt) tgt={lat:0.3,lon:0,city:null};
  /* Nombre del lugar sobre el que se abre el portal */
  var placeName="tu mundo";
  /* Refuerzos sobre su colonia: se nombra lo suyo, no la
     ciudad tuya más cercana (distinguir facciones) */
  var colSite=(typeof colonyState==="function")?colonyState():null;
  if(colSite&&typeof angDist==="function"&&
     angDist(tgt.lat,tgt.lon,colSite.lat,colSite.lon)<0.05)
    placeName=colSite.name+" (su colonia)";
  else if(tgt.city&&tgt.city.name) placeName=tgt.city.name;
  else if(typeof cities!=="undefined"&&cities.length){
    var best=null,bestD=0.42;
    cities.forEach(function(c){
      var d=(typeof angDist==="function")?
        angDist(tgt.lat,tgt.lon,c.lat,c.lon):9;
      if(d<bestD){ bestD=d; best=c; }
    });
    if(best) placeName=best.name;
  }
  portalDispose();
  var frame=portalFrame(tgt.lat,tgt.lon);
  var group=new THREE.Group();
  group.frustumCulled=false;
  three.globe.add(group);
  var portal=buildPortalGroup(frame);
  group.add(portal.group);
  /* La luz del portal baña el casco mientras emerge: el brillo
     violeta sobre el metal vende la llegada semi-realista. */
  var portalLight=new THREE.PointLight(0x9a5cff,0,1.7,1.6);
  portalLight.position.copy(portal.group.position);
  group.add(portalLight);
  var flagship=buildDestroyerFlagship();
  group.add(flagship);
  var count=portalSwarmCount();
  var swarm=buildSwarm(count);
  swarm.meshes.forEach(function(m){ group.add(m); });
  _portal={
    group:group,portal:portal,flagship:flagship,swarm:swarm,
    light:portalLight,
    frame:frame,lat:tgt.lat,lon:tgt.lon,placeName:placeName,
    t:opts.instant?PORTAL_CINE_END:0,
    cinematic:!opts.instant&&!!opts.cinematic,
    retreat:0,cues:{},count:count,
    key:alert?("a:"+(alert.fromName||"")+":"+
      ((typeof invasionState==="function")?invasionState().launched:0)):"e",
    reinforcements:!!opts.reinforcements
  };
  if(alert){ alert.portal=true; alert.ships=count; }
  if(_portal.cinematic){
    if(typeof viewMode!=="undefined"&&viewMode==="system"&&
       typeof setViewMode==="function") setViewMode("planet");
    if(typeof panelState!=="undefined"&&panelState.open&&
       typeof closePanel==="function") closePanel();
    if(typeof focusOn==="function") focusOn(tgt.lat,tgt.lon,1.7);
    var portrait=typeof stage!=="undefined"&&stage&&
      stage.clientWidth<stage.clientHeight;
    camTargetDist=portrait?3.2:2.72;
    if(typeof updateScaleBadge==="function") updateScaleBadge();
    portalCaption("Algo está rasgando el cielo sobre "+placeName+"…");
    portalShowCine(true);
    if(typeof tone==="function"){
      tone(42,2.4,"sine",0.16,26);
      tone(84,2.0,"triangle",0.05,52,0.15);
    }
    if(typeof noiseBurst==="function") noiseBurst(1.6,0.05,180);
    if(typeof vibrate==="function") vibrate([35,60,35]);
  }
  return true;
}
function portalDispose(){
  if(!_portal) return;
  if(_portal.group.parent) _portal.group.parent.remove(_portal.group);
  _portal.group.traverse(function(o){
    if(o.geometry) o.geometry.dispose();
    if(o.material&&o.material.dispose) o.material.dispose();
  });
  _portal=null;
  portalShowCine(false);
}

/* ---------- Actualización por fotograma ---------- */
function portalWanted(){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var s=(typeof invasionState==="function")?invasionState():null;
  if(prog&&prog.alert&&prog.alert.destroyer)
    return {alert:prog.alert,reinforcements:false};
  /* Refuerzos de la colonia (mv-26/mv-30): la insignia se
     queda sobre su enclave un rato y luego se retira */
  if(_portal&&_portal.holdUntil&&performance.now()<_portal.holdUntil)
    return {alert:null,reinforcements:true};
  return null;
}
function portalCue(P,name,at,fn){
  if(P.t>=at&&!P.cues[name]){ P.cues[name]=true; fn(); }
}
function portalUpdate(dt){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready||!three.globe) return;
  dt=clamp(dt||0.016,0,0.05);
  _portalTime+=dt;
  var want=portalWanted();
  if(want&&!_portal){
    /* Partida cargada con alerta: la flota ya está aquí,
       sin repetir la cinemática */
    portalArrivalStart(want.alert,{instant:true,
      reinforcements:want.reinforcements});
  }
  if(!_portal) return;
  var P=_portal;
  if(!want){
    /* Repelido: el portal se reabre y se retiran */
    if(P.retreat===0){
      P.retreat=0.001;
      if(typeof tone==="function") tone(160,1.6,"sawtooth",0.05,42);
      if(typeof noiseBurst==="function") noiseBurst(1.2,0.10,300);
    }
    P.retreat+=dt;
    if(P.retreat>4.2){ portalDispose(); return; }
  }
  var speed=portalReduced()?2.5:1;
  if(P.cinematic||P.t<PORTAL_CINE_END) P.t+=dt*speed;
  else P.t+=dt;
  var t=P.t;
  var frame=P.frame;

  /* Apertura y cierre del portal */
  var open=portalEaseOut((t-0.85)/1.5);
  var close=portalEase((t-7.85)/1.25);
  if(P.retreat>0){
    open=portalEaseOut(P.retreat/1.1)*
      (1-portalEase((P.retreat-3.1)/1.0));
    close=0;
  }
  var openF=clamp(open*(1-close),0,1);
  if(P.light) P.light.intensity=openF*2.6;
  var portal=P.portal;
  portal.group.visible=openF>0.004;
  if(portal.group.visible){
    var ps=0.12+0.88*openF;
    portal.group.scale.set(ps,ps,1);
    portal.discMat.uniforms.uTime.value=_portalTime;
    portal.discMat.uniforms.uOpen.value=openF;
    portal.rings.forEach(function(ring,i){
      ring.rotation.z+=dt*ring.userData.speed*(1.6-openF*0.6);
      ring.material.opacity=0.25+0.75*openF;
      var rs=1+Math.sin(_portalTime*2.2+i*1.7)*0.012;
      ring.scale.set(rs,rs,1);
    });
    /* Partículas en espiral hacia el centro */
    var pos=portal.points.geometry.attributes.position;
    portal.pData.forEach(function(pd,i){
      pd.ang+=dt*pd.speed*(0.7+1.5/Math.max(0.18,pd.r));
      pd.r-=dt*0.16*pd.speed;
      if(pd.r<0.05) pd.r=0.62+Math.random()*0.30;
      pos.setXYZ(i,Math.cos(pd.ang)*pd.r,Math.sin(pd.ang)*pd.r,pd.z);
    });
    pos.needsUpdate=true;
    portal.points.material.opacity=0.95*openF;
    /* Rayos del borde */
    portal.arcTimer-=dt;
    if(portal.arcTimer<=0){
      portal.arcTimer=0.07+Math.random()*0.06;
      var ap=portal.arcs.geometry.attributes.position;
      var idx=0;
      for(var a=0;a<portal.arcCount;a++){
        var baseAng=Math.random()*Math.PI*2;
        var px=Math.cos(baseAng)*0.48,py=Math.sin(baseAng)*0.48;
        for(var sg=0;sg<portal.arcSegs;sg++){
          var nx=px+Math.cos(baseAng)*(0.05+Math.random()*0.09)+
            (Math.random()-0.5)*0.09;
          var ny=py+Math.sin(baseAng)*(0.05+Math.random()*0.09)+
            (Math.random()-0.5)*0.09;
          ap.setXYZ(idx++,px,py,(Math.random()-0.5)*0.05);
          ap.setXYZ(idx++,nx,ny,(Math.random()-0.5)*0.05);
          px=nx; py=ny;
        }
      }
      ap.needsUpdate=true;
    }
    portal.arcs.material.opacity=
      (0.35+Math.random()*0.6)*openF;
    /* Escombros del borde */
    var shardM=new THREE.Matrix4(),shardQ=new THREE.Quaternion(),
      shardE=new THREE.Euler(),shardV=new THREE.Vector3(),
      shardS=new THREE.Vector3();
    portal.shardData.forEach(function(sd,i){
      sd.ang+=dt*sd.speed;
      shardV.set(Math.cos(sd.ang)*sd.r,Math.sin(sd.ang)*sd.r,sd.z);
      shardE.set(_portalTime*sd.speed+sd.spin,sd.spin,_portalTime*0.7);
      shardQ.setFromEuler(shardE);
      shardS.setScalar(sd.scale*openF);
      shardM.compose(shardV,shardQ,shardS);
      portal.shards.setMatrixAt(i,shardM);
    });
    portal.shards.instanceMatrix.needsUpdate=true;
    /* Ondas de choque */
    portal.waves.forEach(function(wave,i){
      var wt=i===0?(t-1.05)/1.5:(t-7.95)/1.5;
      if(P.retreat>0) wt=i===0?(P.retreat-0.15)/1.4:-1;
      if(wt>0&&wt<1){
        wave.visible=true;
        var ws=0.48+portalEaseOut(wt)*1.15;
        wave.scale.set(ws,ws,1);
        wave.material.opacity=(1-wt)*0.75;
      }else wave.visible=false;
    });
  }

  /* Nave insignia: sale de proa, se acerca y gira de costado */
  var emerge=portalEase((t-2.55)/2.5);
  var settle=portalEase((t-4.6)/2.6);
  if(P.retreat>0){
    emerge=1-portalEase((P.retreat-0.7)/2.6);
    settle=1-portalEase(P.retreat/1.2);
  }
  var flagAlt=lerp(1.30,1.66,emerge);
  flagAlt=lerp(flagAlt,1.335,settle);
  var flagEast=lerp(0,0.10,emerge)+Math.sin(_portalTime*0.21)*0.035*settle;
  var flagNorth=lerp(0.02,0.10,emerge);
  flagNorth=lerp(flagNorth,0.235,settle)+
    Math.sin(_portalTime*0.83)*0.008*settle;
  P.flagship.position.copy(portalPoint(frame,flagAlt,flagEast,flagNorth));
  var noseBasis=new THREE.Matrix4().makeBasis(frame.n,frame.north,
    new THREE.Vector3().crossVectors(frame.n,frame.north).normalize());
  var sideZ=new THREE.Vector3().crossVectors(frame.east,frame.n).normalize();
  var sideBasis=new THREE.Matrix4().makeBasis(frame.east,frame.n,sideZ);
  var qNose=new THREE.Quaternion().setFromRotationMatrix(noseBasis);
  var qSide=new THREE.Quaternion().setFromRotationMatrix(sideBasis);
  var bank=new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1,0,0),Math.sin(_portalTime*0.5)*0.05*settle);
  qSide.multiply(bank);
  P.flagship.quaternion.slerpQuaternions(qNose,qSide,settle);
  var flagScale=0.082*(0.35+0.65*portalEaseOut((t-2.55)/1.1));
  if(P.retreat>0) flagScale*=clamp(1-(P.retreat-2.2)/1.6,0.001,1);
  P.flagship.scale.setScalar(Math.max(0.0001,flagScale));
  /* Destruido por tus defensas (mv-29): estalló y no se retira;
     su enjambre superviviente sí huye por el portal. */
  P.flagship.visible=!P.flagshipDead&&(t>2.45||P.retreat>0);
  if(P.flagship.userData.ring)
    P.flagship.userData.ring.rotation.z=_portalTime*0.9;
  if(P.flagship.userData.lights)
    P.flagship.userData.lights.forEach(function(li,k){
      var on=Math.sin(_portalTime*5.2+k*1.13)>-0.2;
      var sc=on?1:0.35;
      li.scale.set(sc,sc,sc);
    });
  if(P.flagship.userData.core){
    var pulse=1+Math.sin(_portalTime*4.2)*0.20;
    P.flagship.userData.core.scale.set(pulse*1.4,pulse*0.6,pulse);
  }
  /* Animación semi-realista: torretas, radar, estrobos,
     motores, escudo fresnel y luces guía de la bahía. */
  if(P.flagship.userData.tick)
    P.flagship.userData.tick(_portalTime);

  /* Enjambre de cientos de cazas */
  updateSwarm(P,P.retreat>0?PORTAL_CINE_END:t);

  /* Guion de la cinemática: rótulos, sonido, vibración, temblor */
  if(P.cinematic){
    portalCue(P,"open",1.05,function(){
      portalCaption("¡Un portal de otra galaxia se abre sobre "+
        P.placeName+"!");
      portalFlash(0.5);
      if(typeof shake!=="undefined"&&!portalReduced())
        shake=Math.max(shake,0.85);
      if(typeof sfx!=="undefined"&&sfx.boom) sfx.boom();
      if(typeof tone==="function") tone(90,1.8,"sawtooth",0.055,760);
      if(typeof vibrate==="function") vibrate([60,40,90]);
    });
    portalCue(P,"flagship",2.75,function(){
      portalCaption("El Destructor ha cruzado el portal.");
      var el=portalCineEl("portalCine");
      if(el) el.classList.add("namecard-on");
      if(typeof tone==="function"){
        tone(65,2.2,"sawtooth",0.10,49);
        tone(98,2.0,"triangle",0.07,73,0.18);
        tone(131,1.7,"sine",0.05,98,0.36);
      }
      if(typeof noiseBurst==="function") noiseBurst(2.0,0.09,240);
      if(typeof vibrate==="function") vibrate([45,55,45,55,80]);
    });
    portalCue(P,"swarm",4.55,function(){
      portalCaption(P.count+" naves guerreras salen del portal.");
      if(typeof noiseBurst==="function") noiseBurst(2.4,0.12,900);
      if(typeof tone==="function") tone(220,2.2,"sawtooth",0.035,880);
      if(typeof vibrate==="function") vibrate([25,35,25,35,60]);
    });
    portalCue(P,"close",7.95,function(){
      portalCaption("El portal se cierra. Su flota ya está aquí: "+
        "defiende tu mundo.");
      portalFlash(0.38);
      if(typeof shake!=="undefined"&&!portalReduced())
        shake=Math.max(shake,0.55);
      if(typeof sfx!=="undefined"&&sfx.boom) sfx.boom();
      if(typeof vibrate==="function") vibrate([70,50,70]);
    });
    if(t>=PORTAL_CINE_END){
      P.cinematic=false;
      portalShowCine(false);
    }
  }
}

var _portalRenderBase=(typeof renderThree==="function")?renderThree:null;
if(_portalRenderBase){
  renderThree=function(dt){
    portalUpdate(dt);
    return _portalRenderBase(dt);
  };
}

/* Tocar el poder en Creativo lo invoca al instante: nadie tiene
   que adivinar que faltaba un segundo toque al planeta. El
   toque al planeta sigue eligiendo dónde se abre el portal. */
var _portalSelectBase=(typeof selectTool==="function")?selectTool:null;
if(_portalSelectBase){
  selectTool=function(id,opts){
    var ok=_portalSelectBase(id,opts);
    if(ok&&id==="invasion"&&opts&&opts.user&&
       typeof isCreative==="function"&&isCreative()&&
       typeof started!=="undefined"&&started&&
       !(typeof observerMode==="function"&&observerMode())){
      if(typeof invasionInvoke==="function"){
        var launched=invasionInvoke();
        if(launched&&typeof moralPush==="function") moralPush(-18);
      }
    }
    return ok;
  };
}
var _portalSkipBtn=document.getElementById("portalSkip");
if(_portalSkipBtn)
  _portalSkipBtn.addEventListener("click",function(){ portalSkip(); });
