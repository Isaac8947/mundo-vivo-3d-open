/* ============================================================
 * Mundo Vivo 3D · 29 · Destrucción real de la invasión
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20): «Tienen que hacer destrucción
 * real, destruir mis ciudades, tengan humo, que se defiendan,
 * puedan destruir naves si tienen la capacidad, tiene un lapso
 * de 5 minutos, sino la nave nodriza o el destructor abriría
 * un rayo láser y empezará a destruir absolutamente todo
 * dejándome caída en 0 y luego abre el portal y se va».
 *
 * La invasión ya no se resuelve con una tirada al final: es una
 * BATALLA de 5 minutos reales (cuenta atrás en pantalla):
 *  - Las naves disparan de verdad contra tus ciudades: cada
 *    impacto mata población, rompe infraestructura y estructuras,
 *    prende incendios, deja el suelo quemado y levanta columnas
 *    de humo. Una ciudad castigada cae y queda en ruinas
 *    humeantes, con su nombre en el registro.
 *  - Tus ciudades se defienden según su capacidad construida
 *    (defensa urbana, escudo, plataformas, personal asignado,
 *    escudo de fe): trazadoras y misiles suben desde las
 *    ciudades, las naves humean al dañarse, caen ardiendo en
 *    espiral y se estrellan. Si tu defensa no tiene capacidad
 *    frente a la flota, apenas la araña y el HUD te lo dice.
 *  - Si destruyes toda la flota —la nodriza/el Destructor al
 *    final— antes de que acabe el lapso, ganas: botín,
 *    prisioneros liberados y la flota enemiga diezmada.
 *  - Si el lapso de 5 minutos se agota con la nodriza viva,
 *    carga su RAYO PRINCIPAL y barre ciudad por ciudad hasta
 *    destruir absolutamente todo: población, ciudades, fondos,
 *    materiales, escudo, plataformas y tu fe quedan en 0.
 *    Solo queda El Primero, inmortal, entre ruinas. Después el
 *    portal se abre y la flota se va por él.
 *
 * Avisos (pedido del dueño): primero la animación de llegada
 * limpia —sin el mensaje de los 5 minutos ni el aviso del
 * Destructor atravesados en la pantalla— y luego el resto en
 * una píldora pequeña con el contador, que se expande solo al
 * tocarla (o unos segundos al empezar y en los avisos
 * finales) y se cierra sola. Los textos largos quedan en la
 * crónica; en pantalla solo lo justo para jugar.
 *
 * Y después: «La destrucción sea real en el terreno». Cada
 * impacto abre un cráter de verdad en la malla de alturas
 * (hondonada con borde levantado, como el meteorito): el
 * suelo baja, la vegetación y los cultivos desaparecen, la
 * humedad se evapora, queda tierra quemada y, si el cráter
 * cae bajo el nivel del mar, se inunda y nace una bahía.
 * Una ciudad caída deja su cráter humeante; el rayo
 * principal excava una trinchera vitrificada ciudad a
 * ciudad. Nada se «pinta»: el planeta queda marcado y hay
 * que volver a moldearlo o dejar que la vida lo repare.
 * Si no hay ciudades que destruir, la flota bombardea el
 * terreno y la vida que encuentre: también deja cráteres.
 * (Sin civilización, el Destructor ni siquiera batalla:
 * coloniza tu planeta — mv-30.)
 *
 * Excepción de la guerra contra la colonia (pedido de
 * el dueño, 2026-12-20): esa batalla solo existe por un
 * ENCUENTRO —una ciudad tuya dentro del radio de la
 * colonia— y solo castiga a las ciudades de ese radio.
 * Sin ciudades en el radio no hay ni un disparo, el rayo
 * principal no arrasa el planeta entero y ningún impacto
 * cae sobre la propia colonia: no se destruyen a sí
 * mismos ni persiguen ciudades lejanas.
 *
 * Facciones (pedido del dueño, 2026-12-20: «ellos no
 * distinguen si es ciudad de ellos si es las que yo creé,
 * y atacan las de ellos mismos»): toda flota distingue la
 * colonia de ellos de las ciudades que tú creaste, en
 * cualquier batalla con la colonia presente. El fuego es
 * de precisión sobre tu ciudad, cada cráter se recorta
 * antes de su escudo y una ciudad tuya dentro de ese
 * escudo no es blanco válido: aguantan el fuego y lo
 * avisan, porque ahí no se distingue lo suyo de lo tuyo.
 *
 * El reloj es de tiempo real (la pausa lo congela; la velocidad
 * de simulación no lo acorta). Se engancha envolviendo
 * renderThree (tras mv-28) y resolveDefenseAlert: la batalla
 * es dueña del resultado. Las ruinas viajan en el guardado
 * (guideState.invasions.ruins).
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

var BATTLE_SECONDS=300;         /* el lapso: 5 minutos */
var _battle=null;               /* estado vivo de la batalla */
var _battleDeparting=false;     /* mv-27 cede las naves a la salida */
var _battleGroup=null;          /* grupo 3D propio (humo, rayos…) */
var _smokeSys=null,_fireSys=null;
var _ruinGroup=null,_ruinSig="";
var _wrecks=[];                 /* naves cayendo ardiendo */
var _crashSites=[];             /* impactos que siguen humeando */
var _tracers=null;              /* trazadoras/misiles de tus ciudades */
var _strikeBeams=[];            /* rayos de impacto reutilizables */
var _megaBeam=null;             /* el rayo principal de la nodriza */

function battleProg(){
  return (typeof ensureProgram==="function")?ensureProgram():null;
}
function battleOnHome(){
  if(typeof observerMode==="function"&&observerMode()) return false;
  var home=(typeof homePlanet==="function")?homePlanet():null;
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  return !home||!cur||cur===home;
}
function battleClockText(sec){
  sec=Math.max(0,Math.ceil(sec));
  var m=Math.floor(sec/60),s=sec%60;
  return m+":"+(s<10?"0":"")+s;
}
function battleLatLon(pos){
  var r=Math.max(0.0001,pos.length());
  return {lat:Math.asin(clamp(pos.y/r,-1,1)),
    lon:Math.atan2(-pos.z,pos.x),alt:r-1};
}
/* ---------- Facciones: lo suyo no es lo tuyo ----------
   Pedido del dueño: «ellos no distinguen si es ciudad de
   ellos si es las que yo creé, y atacan las de ellos
   mismos». La colonia del Destructor es de ELLOS y vive
   fuera de cities[]; tus ciudades son las de cities[].
   Toda flota distingue ambas cosas:
   - El sitio de la colonia se conoce en CUALQUIER batalla
     mientras la colonia exista (encuentro, invasión vecina
     o extragaláctica con la colonia presente), no solo en
     la guerra contra ella.
   - Ningún impacto ni cráter de flota cae dentro de su
     escudo (COLONY_SHIELD_RADIUS, mv-30): el fuego es de
     precisión sobre TU ciudad y el cráter se recorta
     antes de tocar su suelo, sin empujar el rayo a un
     anillo alrededor de la colonia como antes.
   - Una ciudad tuya dentro de su escudo no es blanco
     válido: ahí no se distingue lo suyo de lo tuyo, así
     que aguantan el fuego (y se avisa). Esa ciudad sí
     puede defenderse disparando. */
function battleColonySite(){
  var B=_battle;
  if(B&&B.alert.colonyWar&&B.alert.colonyLat!==undefined)
    return {lat:B.alert.colonyLat,lon:B.alert.colonyLon,
      range:B.alert.warRange||0.42,
      name:B.alert.colonyName||"la colonia"};
  var col=(typeof colonyState==="function")?colonyState():null;
  if(col) return {lat:col.lat,lon:col.lon,range:0.42,
    name:col.name};
  return null;
}
function battleColonyShield(){
  return (typeof COLONY_SHIELD_RADIUS!=="undefined")?
    COLONY_SHIELD_RADIUS:0.065;
}
function battleCityShielded(city){
  var site=battleColonySite();
  if(!site||!city||typeof angDist!=="function") return false;
  return angDist(city.lat,city.lon,site.lat,site.lon)<
    battleColonyShield();
}
/* Ciudades tuyas en el teatro de la batalla: en el
   encuentro solo las del radio de la colonia; en una
   invasión normal, todas. Sirve para defenderte (AA) y
   contar: incluye la que esté dentro de su escudo. */
function battleCitiesInRange(){
  var B=_battle;
  var list=(typeof cities!=="undefined")?cities:[];
  if(!B||!B.alert.colonyWar) return list.slice();
  var site=battleColonySite();
  if(!site) return list.slice();
  return list.filter(function(c){
    return typeof angDist==="function"&&
      angDist(c.lat,c.lon,site.lat,site.lon)<=site.range;
  });
}
/* Blancos válidos de la flota: tus ciudades del teatro
   menos las que estén dentro del escudo de ellos. La
   colonia misma jamás está en esta lista: no es una
   ciudad tuya y ellos lo saben. */
function battleTargetCities(){
  var targets=battleCitiesInRange().filter(function(c){
    return !battleCityShielded(c);
  });
  var B=_battle;
  if(B&&!B.shieldNoticeDone){
    var held=battleCitiesInRange().filter(function(c){
      return battleCityShielded(c);
    });
    if(held.length){
      B.shieldNoticeDone=true;
      var site=battleColonySite();
      if(typeof sysLog==="function")
        sysLog("<strong>La flota aguanta el fuego sobre "+
          held[0].name+".</strong> Tu ciudad está dentro del "+
          "escudo de "+(site?site.name:"su colonia")+
          ", la ciudad de ellos: ahí no distinguen lo suyo "+
          "de lo tuyo y no se bombardean a sí mismos. "+
          held[0].name+" puede defenderse, pero no recibirá "+
          "ni un impacto mientras siga bajo su escudo.");
      if(typeof toast==="function")
        toast("🛡 No disparan sobre "+held[0].name+
          ": está dentro del escudo de su colonia.");
    }
  }
  return targets;
}
/* Punto de impacto seguro: el rayo cae donde apunta —sobre
   tu ciudad, con precisión— salvo que el punto esté
   dentro del escudo de ellos; entonces se empuja justo
   fuera del escudo, ni un paso más. Su ciudad no se toca
   y la tuya recibe el impacto donde está. */
function battleSafeImpact(lat,lon){
  var site=battleColonySite();
  if(!site||typeof angDist!=="function") return {lat:lat,lon:lon};
  var safe=battleColonyShield()+0.012;
  var d=angDist(lat,lon,site.lat,site.lon);
  if(d>=safe) return {lat:lat,lon:lon};
  var dLat=lat-site.lat;
  var dLon=(typeof lonDiff==="function"?lonDiff(lon,site.lon):
    lon-site.lon)*Math.cos(site.lat);
  var len=Math.sqrt(dLat*dLat+dLon*dLon);
  if(len<0.0001){ dLat=1; dLon=0; len=1; }
  return {lat:clamp(site.lat+dLat/len*safe,-1.45,1.45),
    lon:wrapLon(site.lon+dLon/len*safe/
      Math.max(0.35,Math.cos(site.lat)))};
}

/* ---------- Destrucción real en el terreno ----------
   Un impacto no es un destello: excava la malla de alturas.
   Hondonada con borde levantado (como el cráter del
   meteorito), vegetación y cultivos arrasados, humedad
   evaporada, tierra quemada y calor residual. Si el fondo
   cae bajo el nivel del mar se inunda: nace una bahía donde
   hubo tierra. La geometría se reconstruye con su cadencia
   habitual (timers.geo), así que bombardear no traba. */
function battleCrater(lat,lon,radius,depth,opts){
  opts=opts||{};
  if(typeof brushCells!=="function"||typeof height==="undefined")
    return;
  /* Guardia de facción: ningún cráter de flota muerde el
     suelo de la colonia. Si el borde alcanzaría su escudo,
     el cráter se recorta justo antes; si el centro cayera
     dentro (restos de nave, bombardeo de terreno), se
     empuja fuera del escudo. Solo se salta cuando ellos
     arrasan su propia zona de aterrizaje o la colonia ya
     cayó (opts.ownGround, mv-30). */
  if(!opts.ownGround&&typeof angDist==="function"){
    var site=battleColonySite();
    if(site){
      var shield=battleColonyShield();
      var d=angDist(lat,lon,site.lat,site.lon);
      if(d<shield+0.012){
        var safeAt=battleSafeImpact(lat,lon);
        lat=safeAt.lat; lon=safeAt.lon;
        d=angDist(lat,lon,site.lat,site.lon);
      }
      if(d-radius<shield)
        radius=Math.max(0.010,d-shield);
    }
  }
  brushCells(lat,lon,radius,function(i,w){
    var rim=Math.sin(w*Math.PI);
    height[i]=clamp(height[i]+(rim*depth*0.38-w*w*depth),-0.85,1.05);
    scorch[i]=clamp(scorch[i]+w*1.5,0,1);
    veg[i]*=(1-w*0.96); farm[i]=0;
    moist[i]*=(1-w*0.75); fert[i]*=(1-w*0.55);
    if(typeof snowCover!=="undefined") snowCover[i]*=(1-w);
    tempAnom[i]+=w*(opts.heat||11);
    if(height[i]<=seaLevel){ veg[i]=0; farm[i]=0; owner[i]=-1; }
  });
  terrainDirty=true; textureDirty=true;
  if(opts.debris!==false&&typeof burst==="function"){
    burst(lat,lon,"#ffb02e",Math.round(14+radius*260),0.05+radius*0.5,0.02);
    burst(lat,lon,"#6b6b7a",Math.round(10+radius*180),0.04+radius*0.4,0.05);
    burst(lat,lon,"#c9b8a3",Math.round(8+radius*140),0.035+radius*0.35,0.03);
  }
  if(opts.fire!==false&&typeof startFire==="function"&&
     typeof cellAt==="function"&&height[cellAt(lat,lon)]>seaLevel)
    startFire(cellAt(lat,lon));
}

/* ---------- Humo y fuego: puntos con tamaño y alfa propios ---------- */
function battlePointsSystem(max,additive){
  var geo=new THREE.BufferGeometry();
  var pos=new Float32Array(max*3),col=new Float32Array(max*3);
  var size=new Float32Array(max),alpha=new Float32Array(max);
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("aColor",new THREE.BufferAttribute(col,3));
  geo.setAttribute("aSize",new THREE.BufferAttribute(size,1));
  geo.setAttribute("aAlpha",new THREE.BufferAttribute(alpha,1));
  var mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
    vertexShader:[
      "attribute vec3 aColor;attribute float aSize;attribute float aAlpha;",
      "varying vec3 vC;varying float vA;",
      "void main(){vC=aColor;vA=aAlpha;",
      "vec4 mv=modelViewMatrix*vec4(position,1.0);",
      "gl_PointSize=clamp(aSize*(240.0/max(0.35,-mv.z)),1.0,90.0);",
      "gl_Position=projectionMatrix*mv;}"
    ].join("\n"),
    fragmentShader:[
      "varying vec3 vC;varying float vA;",
      "void main(){float d=length(gl_PointCoord-vec2(0.5));",
      "float a=vA*smoothstep(0.5,0.10,d);",
      "if(a<0.004) discard;",
      "gl_FragColor=vec4(vC,a);}"
    ].join("\n")
  });
  var points=new THREE.Points(geo,mat);
  points.frustumCulled=false;
  points.renderOrder=additive?9:8;
  return {points:points,max:max,parts:[],pos:pos,col:col,
    size:size,alpha:alpha};
}
function battleEnsureFx(){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready||!three.globe) return false;
  if(!_battleGroup){
    _battleGroup=new THREE.Group();
    _battleGroup.frustumCulled=false;
    three.globe.add(_battleGroup);
    _smokeSys=battlePointsSystem(1100,false);
    _fireSys=battlePointsSystem(550,true);
    _battleGroup.add(_smokeSys.points);
    _battleGroup.add(_fireSys.points);
    /* Rayos de impacto nave→ciudad (núcleo + halo) */
    var M=(typeof fleetMats==="function")?fleetMats():null;
    if(M){
      for(var i=0;i<5;i++){
        var laser=new THREE.Mesh(
          new THREE.CylinderGeometry(0.5,0.5,1,6),M.laser);
        laser.userData.thick=0.0022; laser.visible=false;
        laser.frustumCulled=false; _battleGroup.add(laser);
        var halo=new THREE.Mesh(
          new THREE.CylinderGeometry(0.5,0.5,1,6),M.laserHalo);
        halo.userData.thick=0.006; halo.visible=false;
        halo.frustumCulled=false; _battleGroup.add(halo);
        _strikeBeams.push({laser:laser,halo:halo,t:0});
      }
      /* El rayo principal: blanco-rojo, grueso, con resplandor */
      var megaCore=new THREE.Mesh(
        new THREE.CylinderGeometry(0.5,0.5,1,10),
        new THREE.MeshBasicMaterial({color:0xfff2f4,transparent:true,
          opacity:0.95,blending:THREE.AdditiveBlending,
          depthWrite:false}));
      megaCore.userData.thick=0.011; megaCore.visible=false;
      megaCore.frustumCulled=false; megaCore.renderOrder=10;
      var megaHalo=new THREE.Mesh(
        new THREE.CylinderGeometry(0.5,0.5,1,10),
        new THREE.MeshBasicMaterial({color:0xff2233,transparent:true,
          opacity:0.34,blending:THREE.AdditiveBlending,
          depthWrite:false}));
      megaHalo.userData.thick=0.034; megaHalo.visible=false;
      megaHalo.frustumCulled=false; megaHalo.renderOrder=10;
      var megaGlow=new THREE.Mesh(new THREE.CircleGeometry(0.055,26),
        new THREE.MeshBasicMaterial({color:0xff6644,transparent:true,
          opacity:0.75,blending:THREE.AdditiveBlending,
          depthWrite:false,side:THREE.DoubleSide}));
      megaGlow.visible=false; megaGlow.frustumCulled=false;
      megaGlow.renderOrder=10;
      _battleGroup.add(megaCore); _battleGroup.add(megaHalo);
      _battleGroup.add(megaGlow);
      _megaBeam={core:megaCore,halo:megaHalo,glow:megaGlow};
    }
    /* Trazadoras de la defensa urbana */
    var tGeo=new THREE.SphereGeometry(0.0032,6,5);
    tGeo.scale(2.6,0.7,0.7);
    _tracers={mesh:new THREE.InstancedMesh(tGeo,
      new THREE.MeshBasicMaterial({color:0xffffff}),180),
      list:[],max:180};
    _tracers.mesh.frustumCulled=false;
    _tracers.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    var c0=new THREE.Color(0xffc65c);
    for(var k=0;k<180;k++) _tracers.mesh.setColorAt(k,c0);
    if(_tracers.mesh.instanceColor)
      _tracers.mesh.instanceColor.needsUpdate=true;
    _battleGroup.add(_tracers.mesh);
  }
  return true;
}
function smokePuff(pos,opts){
  if(!_smokeSys||_smokeSys.parts.length>=_smokeSys.max) return;
  opts=opts||{};
  var n=pos.clone().normalize();
  var drift=new THREE.Vector3(rand(-1,1),rand(-1,1),rand(-1,1))
    .cross(n).normalize().multiplyScalar(opts.drift||0.006);
  var shade=opts.shade!==undefined?opts.shade:rand(0.16,0.38);
  _smokeSys.parts.push({
    p:pos.clone().addScaledVector(n,rand(0,0.004)),
    v:n.multiplyScalar(opts.rise||rand(0.016,0.030)).add(drift),
    age:0,life:opts.life||rand(2.6,5.2),
    size:opts.size||rand(7,13),grow:opts.grow||rand(9,16),
    alpha:opts.alpha!==undefined?opts.alpha:rand(0.30,0.52),
    r:shade,g:shade*0.97,b:shade*1.06});
}
function firePuff(pos,opts){
  if(!_fireSys||_fireSys.parts.length>=_fireSys.max) return;
  opts=opts||{};
  var n=pos.clone().normalize();
  var hot=Math.random();
  _fireSys.parts.push({
    p:pos.clone(),
    v:n.multiplyScalar(opts.rise||rand(0.010,0.024)),
    age:0,life:opts.life||rand(0.35,0.9),
    size:opts.size||rand(6,12),grow:opts.grow||-4,
    alpha:opts.alpha!==undefined?opts.alpha:rand(0.55,0.95),
    r:1,g:0.32+hot*0.45,b:0.08+hot*0.18});
}
function battlePointsUpdate(sys,dt){
  if(!sys) return;
  var parts=sys.parts;
  for(var i=parts.length-1;i>=0;i--){
    var pt=parts[i];
    pt.age+=dt;
    if(pt.age>=pt.life){ parts.splice(i,1); continue; }
    pt.p.addScaledVector(pt.v,dt);
    pt.v.multiplyScalar(1-dt*0.22);
  }
  var n=Math.min(parts.length,sys.max);
  for(var k=0;k<n;k++){
    var q=parts[k],f=q.age/q.life;
    sys.pos[k*3]=q.p.x; sys.pos[k*3+1]=q.p.y; sys.pos[k*3+2]=q.p.z;
    sys.col[k*3]=q.r; sys.col[k*3+1]=q.g; sys.col[k*3+2]=q.b;
    sys.size[k]=Math.max(0.5,q.size+q.grow*q.age);
    sys.alpha[k]=q.alpha*Math.sin(Math.PI*clamp(f,0,1));
  }
  sys.points.geometry.setDrawRange(0,n);
  sys.points.geometry.attributes.position.needsUpdate=true;
  sys.points.geometry.attributes.aColor.needsUpdate=true;
  sys.points.geometry.attributes.aSize.needsUpdate=true;
  sys.points.geometry.attributes.aAlpha.needsUpdate=true;
  sys.points.visible=n>0;
}

/* ---------- Ruinas: lo que queda de una ciudad caída ---------- */
function battleRuins(){
  var s=(typeof invasionState==="function")?invasionState():null;
  if(!s) return [];
  if(!Array.isArray(s.ruins)) s.ruins=[];
  return s.ruins;
}
function battleAddRuin(city){
  var ruins=battleRuins();
  ruins.push({lat:city.lat,lon:city.lon,name:city.name,
    pop:Math.round(city.pop||0),smoke:1,
    year:Math.floor(typeof yearFloat!=="undefined"?yearFloat:0)+1,
    seed:Math.floor(Math.random()*100000)});
  while(ruins.length>24) ruins.shift();
  _ruinSig="";
}
function battleRuinsRender(dt){
  if(!battleEnsureFx()) return;
  var ruins=battleRuins();
  var sig=ruins.map(function(r){ return r.name+r.seed; }).join("|");
  if(sig!==_ruinSig){
    _ruinSig=sig;
    if(_ruinGroup){
      _battleGroup.remove(_ruinGroup);
      _ruinGroup.traverse(function(o){
        if(o.geometry) o.geometry.dispose();
      });
    }
    _ruinGroup=new THREE.Group();
    _ruinGroup.frustumCulled=false;
    var ashMat=new THREE.MeshBasicMaterial({color:0x1c1a1e,
      transparent:true,opacity:0.82,depthWrite:false});
    var rubbleMat=new THREE.MeshLambertMaterial({color:0x4a4448});
    var charMat=new THREE.MeshLambertMaterial({color:0x26222a});
    ruins.forEach(function(r){
      var g=new THREE.Group();
      var disc=new THREE.Mesh(new THREE.CircleGeometry(0.040,22),ashMat);
      disc.rotation.x=-Math.PI/2; disc.position.y=0.0012;
      disc.frustumCulled=false; g.add(disc);
      var rng=r.seed;
      function rnd(){ rng=(rng*16807)%2147483647; return rng/2147483647; }
      for(var i=0;i<14;i++){
        var a=rnd()*Math.PI*2,d=rnd()*0.030;
        var h=0.004+rnd()*0.013;
        var block=new THREE.Mesh(
          new THREE.BoxGeometry(0.005+rnd()*0.007,h,0.005+rnd()*0.007),
          i%3?rubbleMat:charMat);
        block.position.set(Math.cos(a)*d,h/2,Math.sin(a)*d);
        block.rotation.set((rnd()-0.5)*0.7,rnd()*Math.PI,(rnd()-0.5)*0.7);
        block.frustumCulled=false; g.add(block);
      }
      /* Una torre partida que aún se reconoce */
      var tower=new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045,0.006,0.026,7),charMat);
      tower.position.set(0.006,0.011,-0.004);
      tower.rotation.z=0.16; tower.frustumCulled=false; g.add(tower);
      var sr=(typeof surfRadius==="function")?
        surfRadius(r.lat,r.lon):1;
      g.position.copy(fleetPos(r.lat,r.lon,sr+0.001));
      fleetOrient(g,r.lat,r.lon,(r.seed%360)*Math.PI/180);
      _ruinGroup.add(g);
    });
    _battleGroup.add(_ruinGroup);
  }
  /* Las ruinas humean un buen rato y luego solo quedan cenizas */
  ruins.forEach(function(r){
    if(r.smoke>0){
      r.smoke=Math.max(0,r.smoke-dt/480);
      if(Math.random()<dt*7*r.smoke&&typeof fleetPos==="function"){
        var sr=(typeof surfRadius==="function")?
          surfRadius(r.lat,r.lon):1;
        var p=fleetPos(r.lat+rand(-0.016,0.016),
          r.lon+rand(-0.016,0.016),sr+0.004);
        smokePuff(p,{alpha:0.34*r.smoke+0.08});
        if(r.smoke>0.55&&Math.random()<0.4) firePuff(p,{});
      }
    }
  });
}

/* ---------- HUD de batalla: píldora pequeña con el contador ----------
   Durante la llegada (fase arrive: portal/descenso) no se ve
   nada: manda la animación. Al empezar el lapso aparece la
   píldora —título, contador y barrita de flota— abierta unos
   segundos con el resumen, y luego se cierra sola para no
   dañar la experiencia. Tocarla abre/cierra el detalle. */
function battleHudEl(id){ return document.getElementById(id); }
function battleHudShow(on){
  var el=battleHudEl("battleHud");
  if(el) el.hidden=!on;
  if(document.body)
    document.body.classList.toggle("battle-on",!!on||!!_battle);
}
function battleHudExpand(seconds){
  if(!_battle) return;
  _battle.hudExpandUntil=performance.now()+(seconds||5)*1000;
  battleHudUpdate();
}
function battleHudUpdate(){
  var el=battleHudEl("battleHud");
  if(!el||!_battle) return;
  var B=_battle;
  var clock=battleHudEl("battleClock");
  var title=battleHudEl("battleTitle");
  var fill=battleHudEl("battleFleetFill");
  var ships=battleHudEl("battleShips");
  var citiesEl=battleHudEl("battleCities");
  var msg=battleHudEl("battleMsg");
  /* En la llegada no hay HUD: primero la animación */
  el.hidden=B.phase==="arrive";
  var expanded=!!B.hudPinned||performance.now()<(B.hudExpandUntil||0);
  el.classList.toggle("expanded",expanded);
  var toggle=battleHudEl("battleToggle");
  if(toggle) toggle.setAttribute("aria-expanded",expanded?"true":"false");
  if(title) title.textContent=B.phase==="annihilate"||B.phase==="depart"?
    "☠ Rayo principal":
    B.alert.destroyer?"⚠ Destructor":"⚠ Invasión";
  if(clock) clock.textContent=B.phase==="arrive"?"5:00":
    B.phase==="battle"?battleClockText(B.tLeft):"0:00";
  el.classList.toggle("urgent",
    B.phase==="battle"&&B.tLeft<=60||B.phase==="annihilate");
  el.classList.toggle("final",B.phase==="battle"&&B.tLeft<=10);
  if(fill){
    var frac=B.hpMax>0?clamp(1-B.damage/B.hpMax,0,1):0;
    fill.style.transform="scaleX("+frac.toFixed(3)+")";
  }
  if(ships) ships.textContent="Naves destruidas: "+B.shipsDown+
    " / "+B.shipsTotal;
  if(citiesEl) citiesEl.textContent=B.alert.colonyWar?
    "Ciudades en el encuentro: "+battleCitiesInRange().length+
      (B.citiesLost?" (−"+B.citiesLost+")":""):
    "Ciudades en pie: "+
    (typeof cities!=="undefined"?cities.length:0)+
    (B.citiesLost?" (−"+B.citiesLost+")":"");
  if(msg){
    var text="";
    if(B.phase==="battle"&&performance.now()<(B.warnUntil||0))
      text=B.warnMsg||"";
    else if(B.phase==="battle"&&performance.now()<(B.introUntil||0))
      text=(B.alert.pendingAnnounce?B.alert.pendingAnnounce+" ":"")+
        (B.alert.colonyWar?
        "Empieza el lapso de 5 minutos del encuentro: destruye la "+
        "insignia antes de que se acabe o su rayo principal "+
        "arrasará las ciudades cercanas. Las lejanas están a salvo.":
        "Empieza el lapso de 5 minutos: destruye la nodriza antes "+
        "de que se acabe o su rayo principal lo destruirá todo.")+
        " El contador queda arriba, pequeño; tócalo para el detalle.";
    else if(B.phase==="battle"){
      if(!B.capable)
        text="Tu defensa no tiene capacidad contra esta flota: apenas "+
          "la araña. Escudo de fe, plataformas y defensa asignada "+
          "pueden cambiarlo… o prepárate para el rayo principal.";
      else if(B.eta<=B.tLeft)
        text="Tus ciudades se defienden: a este ritmo destruyes la "+
          "flota en ~"+battleClockText(B.eta)+". Aguanta el fuego.";
      else
        text="Tus defensas dañan la flota, pero no llegarás a tiempo "+
          "(~"+battleClockText(B.eta)+"). Refuerza defensa o escudo "+
          "de fe ya, o el rayo principal lo destruirá todo.";
      if(B.arsenal&&(B.arsenal.jets>0||B.arsenal.launchers>0))
        text+=" ✈ "+B.arsenal.jets+" cazas y "+B.arsenal.launchers+
          " lanzamisiles ("+B.arsenal.missiles+" misiles) dan batalla"+
          (B.arsenal.nukes&&!B.alert.colonyWar?
            "; ☢ "+B.arsenal.nukes+" ojiva(s) en silo":"")+".";
      if(B.tLeft<=10)
        text="¡La nodriza carga su rayo principal! ¡Destruyela ahora!";
    }else if(B.phase==="annihilate")
      text=B.alert.colonyWar?
        "El lapso se acabó. El rayo principal arrasa las ciudades "+
        "del encuentro; las lejanas sobreviven.":
        "El lapso se acabó. El rayo principal barre tu mundo: "+
        "todo quedará en 0.";
    else if(B.phase==="depart")
      text=B.alert.colonyWar?
        "La insignia se retira por el portal. La colonia se "+
        "expande e impone de nuevo la ocupación.":
        "El portal se abre y la flota se va. Solo quedan ruinas… "+
        "y El Primero.";
    else if(B.phase==="victory")
      text="¡La nodriza cae! Tu mundo se defendió y sigue en pie.";
    if(msg._txt!==text){ msg._txt=text; msg.textContent=text; }
  }
}

/* ---------- Inicio y composición de la flota enemiga ---------- */
function battleBegin(alert){
  var prog=battleProg();
  _battleDeparting=false;
  _battle={
    alert:alert,phase:"arrive",arriveT:0,tLeft:BATTLE_SECONDS,
    power:alert.power||120,
    hpMax:Math.max(600,(alert.power||120)*180),
    damage:0,units:null,unitIdx:0,flagshipHp:0,flagshipMax:0,
    shipsDown:0,shipsTotal:0,citiesLost:0,popLost:0,
    startCities:alert.colonyWar?
      (typeof cities!=="undefined"?cities.filter(function(c){
        return typeof angDist==="function"&&
          alert.colonyLat!==undefined&&
          angDist(c.lat,c.lon,alert.colonyLat,alert.colonyLon)<=
            (alert.warRange||0.42);
      }).length:0):
      (typeof cities!=="undefined"?cities.length:0),
    startPop:(typeof cities!=="undefined"?
      cities.reduce(function(s,c){ return s+(c.pop||0); },0):0),
    dps:0,eta:Infinity,capable:false,dpsTimer:0,
    strikeCd:1.2,aaAcc:0,missileCd:3,hudTimer:0,dirtyTimer:0,
    warned60:false,warned30:false,lastBeep:99,
    phaseT:0,queue:null,queueIdx:0,faithStart:0,
    announcedFirst:false,announcedHalf:false,
    announcedFlagship:false,flagshipObj:null,flagshipShip:null,
    hudPinned:false,hudExpandUntil:0,introUntil:0,
    warnMsg:"",warnUntil:0
  };
  /* Nada en pantalla mientras llega la flota: la animación
     primero, el contador después. */
  battleHudShow(false);
  if(document.body) document.body.classList.add("battle-on");
  battleHudUpdate();
  if(typeof logEvent==="function")
    logEvent("Empieza la batalla: tienes 5 minutos para destruir la "+
      "flota de "+alert.fromRace+" o su rayo principal lo destruirá todo.",
      "major");
}
function battleFlagshipPos(){
  var B=_battle;
  if(B&&B.flagshipObj) return B.flagshipObj.position;
  if(typeof _portal!=="undefined"&&_portal&&_portal.flagship)
    return _portal.flagship.position;
  if(typeof _fleet!=="undefined"&&_fleet){
    for(var i=0;i<_fleet.ships.length;i++)
      if(_fleet.ships[i].kind==="mothership")
        return _fleet.ships[i].obj.position;
    if(_fleet.ships.length) return _fleet.ships[0].obj.position;
  }
  return null;
}
function battleBuildUnits(){
  var B=_battle;
  if(!B||B.units) return !!B&&!!B.units;
  var fleet=(typeof _fleet!=="undefined")?_fleet:null;
  var portal=(typeof _portal!=="undefined")?_portal:null;
  if(B.alert.destroyer&&!portal&&B.arriveT<3.5) return false;
  if(!fleet&&!portal||B.arriveT>=14){
    /* Sin 3D (CDN caído) o flota que no apareció: la batalla
       sigue en abstracto, el lapso no espera a nadie */
    if(B.arriveT<4) return false;
    B.units=[]; B.shipsTotal=Math.max(1,B.alert.ships||9);
    B.flagshipMax=B.hpMax*0.45; B.flagshipHp=B.flagshipMax;
    return true;
  }
  var escorts=[];
  if(fleet){
    fleet.ships.forEach(function(sh){
      if(sh.kind==="mothership"){
        B.flagshipObj=sh.obj; B.flagshipShip=sh;
      }else escorts.push({type:"ship",sh:sh,weight:3});
    });
  }
  if(portal&&portal.flagship) B.flagshipObj=portal.flagship;
  var swarmUnits=[];
  if(portal&&portal.swarm){
    var ships=portal.swarm.ships,chunk=12;
    for(var i=0;i<ships.length;i+=chunk){
      var idxs=[];
      for(var k=i;k<Math.min(ships.length,i+chunk);k++) idxs.push(k);
      swarmUnits.push({type:"swarm",idxs:idxs,weight:1});
    }
  }
  /* Intercala platillos entre chorros de cazas: todo cae a la vista */
  var units=[],si=0,ei=0;
  while(si<swarmUnits.length||ei<escorts.length){
    var takeSwarm=swarmUnits.length&&
      (ei>=escorts.length||si/(swarmUnits.length||1)<=
       ei/(escorts.length||1));
    if(takeSwarm) units.push(swarmUnits[si++]);
    else units.push(escorts[ei++]);
  }
  var escortHp=B.hpMax*0.55;
  var weightSum=units.reduce(function(s,u){ return s+u.weight; },0)||1;
  units.forEach(function(u){
    u.hp=escortHp*u.weight/weightSum; u.maxHp=u.hp; u.dead=false;
  });
  B.units=units;
  B.flagshipMax=B.hpMax*0.45;
  B.flagshipHp=B.flagshipMax;
  B.shipsTotal=units.reduce(function(s,u){
    return s+(u.type==="swarm"?u.idxs.length:1);
  },0)+1;
  return true;
}
function battleCurrentTarget(){
  var B=_battle;
  if(!B||!B.units) return null;
  while(B.unitIdx<B.units.length&&B.units[B.unitIdx].dead) B.unitIdx++;
  if(B.unitIdx<B.units.length) return B.units[B.unitIdx];
  return {type:"flagship"};
}
function battleTargetPos(unit){
  var B=_battle;
  if(!unit) return battleFlagshipPos();
  if(unit.type==="ship") return unit.sh.obj.position;
  if(unit.type==="swarm"&&typeof _portal!=="undefined"&&_portal&&
     typeof swarmPos==="function"){
    var out=new THREE.Vector3();
    var ship=_portal.swarm.ships[unit.idxs[0]];
    if(ship) return swarmPos(_portal,ship,_portal.t,out);
  }
  return battleFlagshipPos();
}

/* ---------- Tu defensa: capacidad real o apenas arañazos ---------- */
function battleComputeDps(){
  var B=_battle,prog=battleProg();
  var def=(typeof defensePower==="function")?defensePower():0;
  var cityDef=(typeof homeCityDefenseState==="function")?
    homeCityDefenseState():{score:0};
  B.capable=def>=B.power*0.30;
  var dps=def*(0.55+clamp(cityDef.score,0,100)/100*0.9);
  if(!B.capable) dps*=0.12;
  var cityFactor=B.startCities>0?
    clamp((B.alert.colonyWar?battleCitiesInRange().length:
      (typeof cities!=="undefined"?cities.length:0))/B.startCities,
      0.2,1):0.2;
  dps*=0.45+0.55*cityFactor;
  if((typeof cities!=="undefined"&&!cities.length)||
     (B.alert.colonyWar&&!battleCitiesInRange().length)){
    var orbital=prog?(prog.platforms*18+
      (prog.clock<prog.faithShieldUntil?30:0)):0;
    dps=Math.min(dps,orbital);
  }
  B.dps=dps;
  B.eta=dps>0.5?(B.hpMax-B.damage)/dps:Infinity;
}
function battleExplosion(pos,big){
  if(!pos) return;
  var ll=battleLatLon(pos);
  if(typeof burst==="function"){
    burst(ll.lat,ll.lon,"#ffb02e",big?46:20,big?0.10:0.06,
      Math.max(0.01,ll.alt));
    burst(ll.lat,ll.lon,"#ff5d3d",big?30:12,big?0.08:0.05,
      Math.max(0.01,ll.alt));
  }
  if(battleEnsureFx()){
    var n=big?26:10;
    for(var i=0;i<n;i++){
      var p=pos.clone();
      p.x+=rand(-0.012,0.012); p.y+=rand(-0.012,0.012);
      p.z+=rand(-0.012,0.012);
      firePuff(p,{size:rand(9,big?20:14),life:rand(0.5,1.1)});
      smokePuff(p,{size:rand(9,16),alpha:0.5});
    }
  }
  if(typeof sfx!=="undefined"&&sfx.boom) sfx.boom();
}
function battleKillUnit(unit){
  var B=_battle;
  unit.dead=true;
  if(unit.type==="ship"){
    var sh=unit.sh;
    sh.dead=true;
    if(sh.laser) sh.laser.visible=false;
    if(sh.halo) sh.halo.visible=false;
    if(sh.tractor) sh.tractor.visible=false;
    if(sh.dots) sh.dots.forEach(function(d){ d.visible=false; });
    battleExplosion(sh.obj.position,false);
    _wrecks.push({obj:sh.obj,t:0,
      spin:rand(2.2,4.2)*(Math.random()<0.5?-1:1),
      drift:new THREE.Vector3(rand(-0.02,0.02),rand(-0.02,0.02),
        rand(-0.02,0.02))});
    B.shipsDown++;
  }else if(unit.type==="swarm"){
    var portal=(typeof _portal!=="undefined")?_portal:null;
    if(portal){
      unit.idxs.forEach(function(idx){
        if(portal.swarm.ships[idx]) portal.swarm.ships[idx].dead=true;
      });
    }
    battleExplosion(battleTargetPos(unit),false);
    B.shipsDown+=unit.idxs.length;
  }
  if(!B.announcedFirst){
    B.announcedFirst=true;
    if(typeof toast==="function")
      toast("💥 ¡Primera nave enemiga destruida! Tus ciudades se defienden.");
    if(typeof logEvent==="function")
      logEvent("Tus defensas derriban la primera nave invasora.","major");
  }
  if(!B.announcedHalf&&B.shipsDown>=B.shipsTotal/2){
    B.announcedHalf=true;
    if(typeof toast==="function")
      toast("💥 Media flota destruida. ¡Sigue así!");
  }
  if(typeof vibrate==="function") vibrate([25,35,25]);
}
function battleApplyDamage(amount){
  var B=_battle;
  var left=amount;
  while(left>0){
    var unit=battleCurrentTarget();
    if(!unit) return;
    if(unit.type==="flagship"){
      if(!B.announcedFlagship){
        B.announcedFlagship=true;
        if(typeof toast==="function")
          toast("🎯 Solo queda la nave nodriza. ¡Concentrad el fuego!");
        if(typeof logEvent==="function")
          logEvent("La escolta ha caído: solo queda la nave nodriza.","major");
      }
      var dealt=Math.min(left,B.flagshipHp);
      B.flagshipHp-=dealt; B.damage+=dealt; left-=dealt;
      if(B.flagshipHp<=0){ battleVictory(); return; }
    }else{
      var d=Math.min(left,unit.hp);
      unit.hp-=d; B.damage+=d; left-=d;
      if(unit.hp<=0) battleKillUnit(unit);
    }
  }
}

/* ---------- Destrucción real de tus ciudades ---------- */
function battleDestroyCity(city,cause){
  var B=_battle,prog=battleProg();
  var idx=(typeof cities!=="undefined")?cities.indexOf(city):-1;
  if(idx<0) return;
  cities.splice(idx,1);
  if(B){ B.citiesLost++; B.popLost+=city.pop||0; }
  battleAddRuin(city);
  /* La ciudad cae sobre un cráter real: el terreno se hunde,
     el borde se levanta y queda tierra quemada e inundable.
     El cráter se abre en TU ciudad y se recorta antes del
     escudo de ellos, aunque esté pegada a su colonia. */
  var craterAt=battleSafeImpact(city.lat,city.lon);
  battleCrater(craterAt.lat,craterAt.lon,0.085,0.26,{heat:15});
  if(typeof humans!=="undefined"){
    for(var i=humans.length-1;i>=0;i--){
      var hu=humans[i];
      if(!hu.isFirst&&typeof angDist==="function"&&
         angDist(hu.lat,hu.lon,city.lat,city.lon)<0.055&&
         Math.random()<0.8) humans.splice(i,1);
    }
  }
  var tribe=(typeof tribes!=="undefined")?tribes[city.tribe]:null;
  if(tribe) tribe.military=Math.max(0,(tribe.military||0)*0.55);
  if(prog) prog.integrity=clamp(prog.integrity-9,0,100);
  if(battleEnsureFx()&&typeof fleetPos==="function"){
    var sr=(typeof surfRadius==="function")?
      surfRadius(city.lat,city.lon):1;
    battleExplosion(fleetPos(city.lat,city.lon,sr+0.012),true);
  }
  if(typeof burst==="function"){
    burst(city.lat,city.lon,"#ff5d3d",40,0.09,0.03);
    burst(city.lat,city.lon,"#6b6b7a",26,0.05,0.05);
  }
  if(typeof shake!=="undefined"&&!reducedMotion)
    shake=Math.max(shake,0.9);
  if(typeof vibrate==="function") vibrate([60,50,80]);
  if(typeof logEvent==="function")
    logEvent(city.name+" ha sido destruida "+cause+
      ". Quedan sus ruinas humeantes.","major");
  if(typeof toast==="function")
    toast("🔥 "+city.name+" ha caído. Ruinas y humo donde hubo una ciudad.",
      {priority:"alerta"});
  buildingsDirty=true; textureDirty=true;
  if(typeof computeStats==="function") computeStats(true);
}
function battleStrike(){
  var B=_battle,prog=battleProg();
  /* Blancos por facción: solo ciudades TUYAS (en el
     encuentro, las de su radio) y nunca una que esté
     dentro del escudo de ellos. Sin blancos válidos en el
     encuentro no hay ni un disparo —nada de bombardear
     terreno vacío ni su propia colonia—: la guarnición
     espera de guardia. */
  var list=battleTargetCities();
  if(B.alert.colonyWar&&!list.length) return;
  var target=null;
  if(list.length){
    var total=0,weights=list.map(function(c){
      var st=(typeof cityDefenseState==="function")?
        cityDefenseState(c):{score:30};
      var w=Math.max(60,c.pop||0)*(1.25-clamp(st.score,0,100)/160);
      total+=w;
      return {c:c,st:st,w:w};
    });
    var roll=Math.random()*total;
    for(var i=0;i<weights.length;i++){
      roll-=weights[i].w;
      if(roll<=0){ target=weights[i]; break; }
    }
    if(!target) target=weights[weights.length-1];
  }
  /* Rayo visible desde una nave viva hasta el objetivo */
  var fromPos=null;
  var unit=battleCurrentTarget();
  if(unit&&unit.type!=="flagship") fromPos=battleTargetPos(unit);
  if(!fromPos||Math.random()<0.3) fromPos=battleFlagshipPos();
  var city=target?target.c:null;
  /* Sin ciudades, el objetivo es el terreno y la vida que
     encuentre: el rayo y el cráter caen en el mismo punto */
  var prey=null;
  if(!city){
    if(typeof humans!=="undefined"){
      var alive=humans.filter(function(h){ return !h.isFirst; });
      if(alive.length) prey=choice(alive);
    }
    if(!prey&&typeof animals!=="undefined"&&animals.length)
      prey=choice(animals);
  }
  var tLat=city?city.lat+rand(-0.018,0.018):
    prey?prey.lat+rand(-0.02,0.02):rand(-0.6,0.6);
  var tLon=city?city.lon+rand(-0.018,0.018):
    prey?prey.lon+rand(-0.02,0.02):rand(-3,3);
  var safeAt=battleSafeImpact(tLat,tLon);
  tLat=safeAt.lat; tLon=safeAt.lon;
  if(battleEnsureFx()&&fromPos&&typeof fleetPos==="function"&&
     typeof fleetBeamBetween==="function"){
    var beam=null;
    for(var b=0;b<_strikeBeams.length;b++)
      if(_strikeBeams[b].t<=0){ beam=_strikeBeams[b]; break; }
    if(beam){
      var sr=(typeof surfRadius==="function")?surfRadius(tLat,tLon):1;
      var ground=fleetPos(tLat,tLon,sr+0.004);
      fleetBeamBetween(beam.laser,fromPos,ground);
      fleetBeamBetween(beam.halo,fromPos,ground);
      beam.laser.visible=true; beam.halo.visible=true;
      beam.t=0.22;
    }
    var sr2=(typeof surfRadius==="function")?surfRadius(tLat,tLon):1;
    var gp=fleetPos(tLat,tLon,sr2+0.006);
    for(var f=0;f<5;f++) firePuff(gp,{});
    for(var s2=0;s2<3;s2++) smokePuff(gp,{});
  }
  if(typeof burst==="function")
    burst(tLat,tLon,"#ff7755",10,0.055,0.012);
  if(!city){
    /* Sin ciudades que destruir, la flota bombardea el
       terreno y la vida que encuentre: cráteres reales en
       bosques, praderas y costas, y caza a los supervivientes */
    battleCrater(tLat,tLon,rand(0.034,0.052),rand(0.11,0.18),{heat:12});
    if(typeof damageCreatures==="function")
      damageCreatures(tLat,tLon,0.055,90);
    if(prey&&typeof humans!=="undefined"&&
       humans.indexOf(prey)>=0&&Math.random()<0.6){
      if(typeof burst==="function")
        burst(prey.lat,prey.lon,"#ff7755",8,0.04,0.01);
      humans.splice(humans.indexOf(prey),1);
    }
    if(typeof shake!=="undefined"&&!reducedMotion)
      shake=Math.max(shake,0.35);
    if(Math.random()<0.10&&typeof logEvent==="function")
      logEvent("La flota bombardea el terreno: cráteres humeantes "+
        "donde no hay ciudades que defender.","bad");
    return;
  }
  var st=target.st;
  var mitigation=clamp(st.score/115,0,0.72)+
    ((city.structures||[]).indexOf("escudoCiudad")>=0?0.15:0);
  mitigation=clamp(mitigation,0,0.82);
  var popFrac=clamp(0.006+B.power/22000,0.008,0.032)*(1-mitigation);
  var popLoss=city.pop*popFrac;
  city.pop=Math.max(0,city.pop-popLoss);
  B.popLost+=popLoss;
  city.infra=clamp((city.infra||0.55)-popFrac*0.95,0.05,1);
  city.happiness=clamp(city.happiness-0.012,0.05,0.98);
  city._burn=clamp((city._burn||0)+0.34,0,1);
  var d=st.defense;
  if(d){
    d.built=Math.max(0.1,d.built-0.022*(1-mitigation));
    d.readiness=clamp(d.readiness-0.7,5,98);
    d.stockpile=clamp(d.stockpile-0.010,0,1);
    d.damage=clamp(d.damage+0.016,0,1);
  }
  /* Estructuras que se vienen abajo */
  if(city.infra<0.5&&(city.structures||[]).length&&Math.random()<0.10){
    var si=Math.floor(Math.random()*city.structures.length);
    var lost=city.structures.splice(si,1)[0];
    if(typeof logEvent==="function")
      logEvent("El bombardeo destruye una estructura de "+city.name+
        " ("+lost+").","bad");
  }
  /* Cada impacto excava el terreno de la ciudad: cráter con
     borde, calles hundidas y tierra quemada que no se borra */
  battleCrater(tLat,tLon,rand(0.030,0.046),
    rand(0.09,0.15)*(1-mitigation*0.55),{heat:12});
  if(typeof humans!=="undefined"){
    for(var h=humans.length-1;h>=0;h--){
      var hu=humans[h];
      if(!hu.isFirst&&typeof angDist==="function"&&
         angDist(hu.lat,hu.lon,tLat,tLon)<0.040&&Math.random()<0.22)
        humans.splice(h,1);
    }
  }
  if(prog) prog.integrity=clamp(prog.integrity-popFrac*7,0,100);
  textureDirty=true;
  if(city.pop<45||(city.infra<=0.12&&city.pop<450))
    battleDestroyCity(city,"por el bombardeo alienígena");
  else if(B.dirtyTimer<=0){ buildingsDirty=true; B.dirtyTimer=2.2; }
}

/* ---------- Fuego de tus ciudades: trazadoras y misiles ---------- */
function battleFireAA(dt){
  var B=_battle;
  if(!battleEnsureFx()||!_tracers) return;
  /* En el encuentro solo disparan las ciudades cercanas */
  var list=B.alert.colonyWar?battleCitiesInRange():
    (typeof cities!=="undefined")?cities:[];
  if(!list.length) return;
  var rate=B.capable?clamp(B.dps/7,2.5,26):1.4;
  B.aaAcc+=dt*rate;
  var unit=battleCurrentTarget();
  var targetPos=battleTargetPos(unit);
  if(!targetPos) return;
  B.missileCd-=dt;
  var maxTech=0;
  list.forEach(function(c){ maxTech=Math.max(maxTech,c.tech||0); });
  while(B.aaAcc>=1){
    B.aaAcc-=1;
    if(_tracers.list.length>=_tracers.max) break;
    var city=choice(list);
    var sr=(typeof surfRadius==="function")?
      surfRadius(city.lat,city.lon):1;
    var from=fleetPos(city.lat+rand(-0.02,0.02),
      city.lon+rand(-0.02,0.02),sr+0.006);
    var missile=maxTech>=66&&B.missileCd<=0;
    if(missile) B.missileCd=rand(2.2,4.2);
    var spread=B.capable?0.010:0.045;
    var to=targetPos.clone();
    to.x+=rand(-spread,spread); to.y+=rand(-spread,spread);
    to.z+=rand(-spread,spread);
    _tracers.list.push({from:from,to:to,t:0,
      dur:missile?rand(0.85,1.2):rand(0.38,0.62),
      missile:missile,hit:Math.random()<(B.capable?0.8:0.25)});
    if(Math.random()<0.35)
      firePuff(from,{size:5,life:0.22,alpha:0.8});
  }
}
var _tracerM=null,_tracerQ=null,_tracerV=null,_tracerS=null,
  _tracerDir=null,_tracerX=null;
function battleTracersUpdate(dt){
  if(!_tracers) return;
  if(!_tracerM){
    _tracerM=new THREE.Matrix4(); _tracerQ=new THREE.Quaternion();
    _tracerV=new THREE.Vector3(); _tracerS=new THREE.Vector3();
    _tracerDir=new THREE.Vector3(); _tracerX=new THREE.Vector3(1,0,0);
  }
  var list=_tracers.list;
  for(var i=list.length-1;i>=0;i--){
    var tr=list[i];
    tr.t+=dt;
    var f=clamp(tr.t/tr.dur,0,1);
    if(f>=1){
      if(tr.hit&&battleEnsureFx()){
        for(var k=0;k<3;k++) firePuff(tr.to,{size:6,life:0.3});
        if(Math.random()<0.4) smokePuff(tr.to,{size:7,alpha:0.4});
      }
      list.splice(i,1);
      continue;
    }
    _tracerV.lerpVectors(tr.from,tr.to,f);
    /* Arco suave hacia arriba */
    var lift=Math.sin(f*Math.PI)*(tr.missile?0.045:0.012);
    _tracerV.addScaledVector(_tracerV.clone().normalize(),lift);
    if(tr.missile&&Math.random()<0.75)
      smokePuff(_tracerV,{size:5,alpha:0.34,shade:0.62,
        life:rand(0.8,1.5),rise:0.004,drift:0.002});
    _tracerDir.subVectors(tr.to,tr.from).normalize();
    _tracerQ.setFromUnitVectors(_tracerX,_tracerDir);
    _tracerS.setScalar(tr.missile?2.1:1);
    _tracerM.compose(_tracerV,_tracerQ,_tracerS);
    _tracers.mesh.setMatrixAt(i,_tracerM);
    _tracers.mesh.setColorAt(i,
      new THREE.Color(tr.missile?0x8be9ff:0xffc65c));
  }
  _tracers.mesh.count=list.length;
  _tracers.mesh.instanceMatrix.needsUpdate=true;
  if(_tracers.mesh.instanceColor)
    _tracers.mesh.instanceColor.needsUpdate=true;
}
function battleWrecksUpdate(dt){
  for(var i=_wrecks.length-1;i>=0;i--){
    var w=_wrecks[i];
    w.t+=dt;
    var pos=w.obj.position;
    var n=pos.clone().normalize();
    var fall=0.028+w.t*0.055;
    pos.addScaledVector(n,-fall*dt);
    pos.addScaledVector(w.drift,dt);
    w.obj.rotateZ(w.spin*dt);
    w.obj.rotateX(w.spin*0.6*dt);
    if(battleEnsureFx()){
      firePuff(pos,{size:rand(9,15)});
      smokePuff(pos,{size:rand(10,16),alpha:0.55});
    }
    var ll=battleLatLon(pos);
    var sr=(typeof surfRadius==="function")?
      surfRadius(ll.lat,ll.lon):1;
    if(pos.length()<=sr+0.006||w.t>9){
      battleExplosion(pos,true);
      /* La nave estrellada también excava su cráter */
      battleCrater(ll.lat,ll.lon,0.042,0.15,{heat:13});
      _crashSites.push({lat:ll.lat,lon:ll.lon,smoke:1});
      while(_crashSites.length>16) _crashSites.shift();
      if(w.obj.parent) w.obj.parent.remove(w.obj);
      _wrecks.splice(i,1);
      textureDirty=true;
      if(typeof logEvent==="function")
        logEvent("Una nave invasora se estrella ardiendo contra tu mundo.");
    }
  }
  _crashSites.forEach(function(site){
    if(site.smoke>0){
      site.smoke=Math.max(0,site.smoke-dt/300);
      if(battleEnsureFx()&&Math.random()<dt*6*site.smoke&&
         typeof fleetPos==="function"){
        var sr=(typeof surfRadius==="function")?
          surfRadius(site.lat,site.lon):1;
        var p=fleetPos(site.lat,site.lon,sr+0.005);
        smokePuff(p,{alpha:0.4*site.smoke+0.06});
        if(site.smoke>0.6&&Math.random()<0.5) firePuff(p,{});
      }
    }
  });
}
function battleBurningCities(dt){
  if(typeof cities==="undefined"||!battleEnsureFx()) return;
  cities.forEach(function(c){
    if(c._burn>0){
      c._burn=Math.max(0,c._burn-dt/260);
      if(Math.random()<dt*11*c._burn&&typeof fleetPos==="function"){
        var sr=(typeof surfRadius==="function")?
          surfRadius(c.lat,c.lon):1;
        var p=fleetPos(c.lat+rand(-0.02,0.02),
          c.lon+rand(-0.02,0.02),sr+0.005);
        smokePuff(p,{alpha:0.30+0.3*c._burn});
        if(Math.random()<0.55) firePuff(p,{});
      }
    }
  });
}

/* ---------- Victoria: la flota cae antes del lapso ---------- */
function battleVictory(){
  var B=_battle;
  if(!B||B.phase==="victory") return;
  B.phase="victory"; B.phaseT=0;
  B.shipsDown=B.shipsTotal;
  var pos=battleFlagshipPos();
  battleExplosion(pos,true);
  if(typeof shake!=="undefined"&&!reducedMotion)
    shake=Math.max(shake,1.1);
  if(typeof vibrate==="function") vibrate([50,60,50,60,90]);
  if(typeof tone==="function"){
    tone(196,1.6,"triangle",0.09,392);
    tone(262,1.8,"sine",0.07,523,0.22);
  }
  /* La nodriza muerta no se retira: cae o estalla donde está */
  if(B.flagshipShip){
    B.flagshipShip.dead=true;
    if(B.flagshipShip.laser) B.flagshipShip.laser.visible=false;
    if(B.flagshipShip.halo) B.flagshipShip.halo.visible=false;
    if(B.flagshipShip.tractor) B.flagshipShip.tractor.visible=false;
    _wrecks.push({obj:B.flagshipShip.obj,t:0,spin:0.55,
      drift:new THREE.Vector3(rand(-0.01,0.01),rand(-0.01,0.01),
        rand(-0.01,0.01))});
  }
  if(typeof _portal!=="undefined"&&_portal&&B.alert.destroyer)
    _portal.flagshipDead=true;
  battleHudExpand(5);
}
function battleFinishVictory(){
  var B=_battle,prog=battleProg();
  var alert=B.alert;
  var lootFunds=Math.round(120+B.power*0.9);
  var lootMats=Math.round(80+B.power*0.65);
  var lootFaith=B.alert.destroyer?90:45;
  if(prog){
    prog.funds+=lootFunds;
    prog.materials+=lootMats;
    prog.alert=null;
    prog.alertCooldown=prog.clock+300+Math.random()*240;
  }
  if(typeof gainFaith==="function") gainFaith(lootFaith);
  /* La flota vecina queda diezmada de verdad en su sistema */
  var attacker=(typeof SYS!=="undefined"&&SYS&&SYS.planets)?
    SYS.planets.filter(function(p){ return p.name===alert.fromName; })[0]
    :null;
  if(attacker&&typeof damageSpaceFleet==="function")
    damageSpaceFleet(attacker,60+B.shipsDown*7);
  var home=(typeof homePlanet==="function")?homePlanet():null;
  if(attacker&&home&&home.race&&typeof interRelation==="function"){
    var rel=interRelation(home,attacker,true);
    rel.grudge=(rel.grudge||0)+30;
    rel.score=clamp(rel.score-20,-100,100);
  }
  var s=(typeof invasionState==="function")?invasionState():null;
  if(s) s.repelled=(s.repelled||0)+1;
  /* Entero en la crónica; en pantalla, un resumen corto */
  if(typeof sysLog==="function")
    sysLog("<strong>¡Flota destruida!</strong> Tus ciudades se "+
      "defendieron y derribaron "+B.shipsDown+" naves de "+
      alert.fromRace+", nodriza incluida, antes de que acabara el "+
      "lapso de 5 minutos. Botín de los restos: +"+fmt(lootFunds)+
      " fondos, +"+fmt(lootMats)+" materiales y +"+lootFaith+" de fe."+
      (B.citiesLost?" Pero "+B.citiesLost+" ciudad(es) quedaron en "+
        "ruinas humeantes: la victoria también duele.":
        " Ninguna ciudad cayó, aunque arden y humean."));
  if(typeof toast==="function")
    toast("✓ Flota destruida. Botín: +"+fmt(lootFunds)+" fondos, +"+
      fmt(lootMats)+" materiales y +"+lootFaith+" de fe.");
  if(typeof logEvent==="function")
    logEvent("Victoria: la flota invasora fue destruida en "+
      battleClockText(BATTLE_SECONDS-B.tLeft)+" de batalla.","major");
  if(typeof sfx!=="undefined"&&sfx.era) sfx.era();
  _battle=null;
  battleHudShow(false);
  if(typeof updateHint==="function") updateHint();
  if(typeof updateHud==="function") updateHud();
}

/* ---------- El lapso se agota: el rayo principal lo destruye todo ---------- */
function battleAnnihilateStart(){
  var B=_battle;
  B.phase="annihilate"; B.phaseT=0; B.queueIdx=0;
  /* El rayo principal solo barre ciudades TUYAS: en el
     encuentro las del radio, y nunca una dentro del escudo
     de ellos. Las lejanas —y la colonia misma— quedan
     fuera del barrido. */
  B.queue=battleTargetCities()
    .sort(function(a,b){ return (b.pop||0)-(a.pop||0); });
  var totalPop=(typeof cities!=="undefined")?
    cities.reduce(function(s,c){ return s+(c.pop||0); },0):0;
  var queuePop=B.queue.reduce(function(s,c){
    return s+(c.pop||0); },0);
  B.annihilateShare=B.alert.colonyWar?
    clamp(totalPop>0?queuePop/totalPop:0,0.15,1):1;
  B.faithStart=(typeof faith!=="undefined")?faith:0;
  B.fundsStart=battleProg()?battleProg().funds:0;
  B.matsStart=battleProg()?battleProg().materials:0;
  if(typeof sysLog==="function")
    sysLog(B.alert.colonyWar?
      "<strong>El lapso del encuentro se acabó.</strong> La "+
      "insignia carga su <strong>rayo principal</strong> y arrasa "+
      "las ciudades dentro del radio de la colonia. Las "+
      "ciudades lejanas sobreviven; la colonia, por supuesto, "+
      "no se bombardea a sí misma.":
      "<strong>El lapso de 5 minutos se acabó.</strong> La "+
      "nave nodriza carga su <strong>rayo principal</strong> y empieza a "+
      "destruir absolutamente todo. No quedará nada en pie.");
  /* La píldora se abre unos segundos y lo cuenta; nada más encima */
  battleHudExpand(5);
  if(typeof tone==="function"){
    tone(55,2.6,"sawtooth",0.12,880);
    tone(110,2.6,"sine",0.09,1760,0.1);
  }
  if(typeof noiseBurst==="function") noiseBurst(2.4,0.10,160);
  if(typeof vibrate==="function") vibrate([80,60,80,60,120]);
  battleHudUpdate();
}
function battleMegaBeamTo(lat,lon,thick){
  if(!battleEnsureFx()||!_megaBeam) return;
  var from=battleFlagshipPos();
  if(!from||typeof fleetPos!=="function"||
     typeof fleetBeamBetween!=="function") return;
  var sr=(typeof surfRadius==="function")?surfRadius(lat,lon):1;
  var ground=fleetPos(lat,lon,sr+0.004);
  _megaBeam.core.userData.thick=0.011*thick;
  _megaBeam.halo.userData.thick=0.034*thick;
  fleetBeamBetween(_megaBeam.core,from,ground);
  fleetBeamBetween(_megaBeam.halo,from,ground);
  _megaBeam.core.visible=true; _megaBeam.halo.visible=true;
  _megaBeam.glow.position.copy(ground);
  var n=ground.clone().normalize();
  _megaBeam.glow.quaternion.setFromUnitVectors(
    new THREE.Vector3(0,0,1),n);
  var gs=thick*(0.9+Math.random()*0.35);
  _megaBeam.glow.scale.set(gs,gs,1);
  _megaBeam.glow.visible=true;
}
function battleMegaBeamOff(){
  if(_megaBeam){
    _megaBeam.core.visible=false;
    _megaBeam.halo.visible=false;
    _megaBeam.glow.visible=false;
  }
}
function battleAnnihilateUpdate(dt){
  var B=_battle,prog=battleProg();
  B.phaseT+=dt;
  var charge=2.6,perCity=1.25;
  var total=charge+Math.max(1,B.queue.length)*perCity+1.6;
  var progress=clamp(B.phaseT/total,0,1);
  /* Tu fe, fondos y materiales se apagan con el barrido.
     En el encuentro con la colonia solo se apaga la parte
     proporcional a las ciudades arrasadas: lo lejano vive. */
  var creative=(typeof isCreative==="function"&&isCreative());
  var share=B.annihilateShare===undefined?1:B.annihilateShare;
  if(!creative&&typeof faith!=="undefined")
    faith=Math.max(0,B.faithStart*(1-progress*share));
  if(prog){
    prog.funds=Math.max(0,B.fundsStart*(1-progress*share));
    prog.materials=Math.max(0,B.matsStart*(1-progress*share));
    prog.integrity=clamp(100*(1-progress*share),0,100);
  }
  if(B.phaseT<charge){
    /* Carga: un hilo de luz busca la primera ciudad */
    var first=B.queue[0];
    if(first) battleMegaBeamTo(first.lat,first.lon,
      0.12+0.3*(B.phaseT/charge));
    var pos=battleFlagshipPos();
    if(pos&&battleEnsureFx()&&Math.random()<dt*22)
      firePuff(pos,{size:rand(10,18),life:0.4});
    if(typeof shake!=="undefined"&&!reducedMotion)
      shake=Math.max(shake,0.35);
    return;
  }
  var idx=Math.floor((B.phaseT-charge)/perCity);
  if(idx<B.queue.length){
    var city=B.queue[idx];
    battleMegaBeamTo(city.lat,city.lon,1);
    if(battleEnsureFx()&&typeof fleetPos==="function"&&
       Math.random()<dt*26){
      var sr=(typeof surfRadius==="function")?
        surfRadius(city.lat,city.lon):1;
      var gp=fleetPos(city.lat+rand(-0.03,0.03),
        city.lon+rand(-0.03,0.03),sr+0.008);
      firePuff(gp,{size:rand(12,22)});
      smokePuff(gp,{size:rand(12,20),alpha:0.6});
    }
    if(idx>=B.queueIdx){
      B.queueIdx=idx+1;
      /* El rayo principal vitrifica el terreno: trinchera
         profunda donde hubo una ciudad, no solo ruinas.
         Nunca sobre la colonia misma (battleSafeImpact). */
      var megaAt=battleSafeImpact(city.lat,city.lon);
      battleCrater(megaAt.lat,megaAt.lon,0.12,0.38,{heat:18});
      var megaAt2=battleSafeImpact(city.lat+rand(-0.05,0.05),
        city.lon+rand(-0.05,0.05));
      battleCrater(megaAt2.lat,megaAt2.lon,0.07,0.22,{heat:16});
      if((typeof cities!=="undefined")&&cities.indexOf(city)>=0)
        battleDestroyCity(city,"por el rayo principal de la nodriza");
      if(typeof sfx!=="undefined"&&sfx.boom) sfx.boom();
    }
    return;
  }
  /* Barrido final: ya no queda civilización que defender */
  battleMegaBeamOff();
  if(!B.finalBlast&&B.alert.colonyWar){
    /* Fin del encuentro perdido: solo caen las ciudades del
       radio. Nada de cráteres al azar, nada de arrasar el
       planeta ni la colonia: las ciudades lejanas, tu fe
       restante y El Primero siguen en pie. */
    B.finalBlast=true;
    B.queue.slice().forEach(function(c){
      if((typeof cities!=="undefined")&&cities.indexOf(c)>=0)
        battleDestroyCity(c,"por el rayo principal de la insignia");
    });
    var site=battleColonySite();
    if(site&&typeof humans!=="undefined"){
      for(var hi=humans.length-1;hi>=0;hi--)
        if(!humans[hi].isFirst&&typeof angDist==="function"&&
           angDist(humans[hi].lat,humans[hi].lon,
             site.lat,site.lon)<=site.range&&Math.random()<0.85)
          humans.splice(hi,1);
    }
    if(prog) prog.integrity=clamp(prog.integrity,8,100);
    buildingsDirty=true; textureDirty=true;
    if(typeof computeStats==="function") computeStats(true);
    if(typeof refreshWorldUI==="function") refreshWorldUI();
    if(typeof shake!=="undefined"&&!reducedMotion)
      shake=Math.max(shake,1.1);
    if(typeof sfx!=="undefined"&&sfx.boom) sfx.boom();
    if(typeof vibrate==="function") vibrate([80,60,80,60,120]);
  }
  if(!B.finalBlast){
    B.finalBlast=true;
    /* Sin ciudades que barrer, el rayo arrasa el terreno y
       la vida que quede: cráteres por todo el continente */
    if(!B.queue.length&&typeof fleetTargets==="function"){
      var ft=fleetTargets()[0];
      for(var gc=0;gc<12;gc++)
        battleCrater(ft.lat+rand(-0.34,0.34),
          ft.lon+rand(-0.34,0.34),rand(0.06,0.11),rand(0.2,0.34),
          {heat:17});
      if(typeof damageCreatures==="function")
        damageCreatures(ft.lat,ft.lon,0.42,160);
    }
    /* Ni en el barrido final cae una ciudad tuya que esté
       dentro del escudo de ellos: no se bombardean a sí
       mismos ni para rematarte */
    battleTargetCities().forEach(function(c){
      battleDestroyCity(c,"por el rayo principal de la nodriza");
    });
    if(typeof humans!=="undefined"){
      for(var i=humans.length-1;i>=0;i--)
        if(!humans[i].isFirst) humans.splice(i,1);
    }
    if(typeof tribes!=="undefined")
      tribes.forEach(function(t){ t.military=0; });
    if(prog){
      prog.funds=0; prog.materials=0; prog.integrity=0;
      prog.shield=0; prog.platforms=0; prog.ships=0; prog.trips=[];
      if(prog.alloc) ["mining","defense","observe","science"]
        .forEach(function(k){ prog.alloc[k]=0; });
    }
    if(!creative&&typeof faith!=="undefined") faith=0;
    var home=(typeof homePlanet==="function")?homePlanet():null;
    if(home){
      home.pop=0; home.surfacePop=0; home.citiesCount=0;
      home.happiness=0.1;
      if(!creative) home.faith=0;
    }
    var s=(typeof invasionState==="function")?invasionState():null;
    if(s){ s.prisoners=0; s.annihilations=(s.annihilations||0)+1; }
    buildingsDirty=true; textureDirty=true;
    if(typeof computeStats==="function") computeStats(true);
    if(typeof syncPlanetRecord==="function"&&home)
      syncPlanetRecord(home);
    if(typeof refreshWorldUI==="function") refreshWorldUI();
    if(typeof shake!=="undefined"&&!reducedMotion)
      shake=Math.max(shake,1.6);
    if(typeof sfx!=="undefined"&&sfx.boom) sfx.boom();
    if(typeof vibrate==="function") vibrate([100,70,100,70,160]);
  }
  if(B.phaseT>=total) battleDepartStart();
}
/* El portal se abre y se van, dejando el mundo en 0 */
function battleDepartStart(){
  var B=_battle,prog=battleProg();
  B.phase="depart"; B.phaseT=0;
  var creative=(typeof isCreative==="function"&&isCreative());
  if(typeof sysLog==="function")
    sysLog(B.alert.colonyWar?
      "<strong>Encuentro perdido.</strong> Las ciudades dentro "+
      "del radio de la colonia quedan en ruinas humeantes; las "+
      "lejanas sobreviven. La insignia se retira por el portal "+
      "y la guarnición se queda: la colonia se expandirá e "+
      "impondrá de nuevo la ocupación.":
      "<strong>Todo ha sido destruido.</strong> Ciudades en "+
      "ruinas humeantes, población arrasada y tu fe en <strong>0</strong>"+
      (creative?" (en Creativo ∞ tu fe sigue infinita, pero tu "+
        "civilización quedó en 0)":"")+
      ". El portal se abre y la flota se va. Solo queda El Primero, "+
      "inmortal, entre las cenizas: puedes volver a sembrar vida.");
  if(typeof logEvent==="function")
    logEvent(B.alert.colonyWar?
      "Encuentro perdido: el rayo principal arrasó las ciudades "+
      "cercanas a la colonia y la insignia se retiró por el portal.":
      "Aniquilación: el rayo principal lo destruyó todo y la "+
      "flota se fue por el portal. Fe en 0.","major");
  battleHudExpand(6);
  if(B.alert.destroyer){
    /* mv-28 reabre el portal y la flota se retira por él */
    if(prog){ prog.alert=null;
      prog.alertCooldown=prog.clock+360+Math.random()*240; }
    B.departViaPortal=true;
  }else if(battleEnsureFx()&&typeof buildPortalGroup==="function"&&
     typeof portalFrame==="function"){
    var pos=battleFlagshipPos();
    var ll=pos?battleLatLon(pos):{lat:0.3,lon:0};
    B.departFrame=portalFrame(ll.lat,ll.lon);
    B.departPortal=buildPortalGroup(B.departFrame);
    _battleGroup.add(B.departPortal.group);
    _battleDeparting=true;
    if(typeof tone==="function") tone(160,1.8,"sawtooth",0.06,42);
    if(typeof noiseBurst==="function") noiseBurst(1.4,0.10,300);
  }else{
    if(prog){ prog.alert=null;
      prog.alertCooldown=prog.clock+360+Math.random()*240; }
    B.departViaPortal=true;
  }
  battleHudUpdate();
}
function battleDepartUpdate(dt){
  var B=_battle,prog=battleProg();
  B.phaseT+=dt;
  if(B.departPortal&&typeof portalPoint==="function"){
    var open=clamp(B.phaseT/1.1,0,1)*
      (1-clamp((B.phaseT-3.6)/1.0,0,1));
    var portal=B.departPortal;
    portal.group.visible=open>0.004;
    var ps=0.12+0.88*open;
    portal.group.scale.set(ps,ps,1);
    portal.discMat.uniforms.uTime.value=
      (typeof _portalTime!=="undefined"?_portalTime:B.phaseT);
    portal.discMat.uniforms.uOpen.value=open;
    portal.rings.forEach(function(ring){
      ring.rotation.z+=dt*ring.userData.speed*1.4;
      ring.material.opacity=0.25+0.75*open;
    });
    /* Las naves vivas cruzan el portal y desaparecen */
    var center=portalPoint(B.departFrame,1.46,0,0.02);
    var fleet=(typeof _fleet!=="undefined")?_fleet:null;
    if(fleet){
      fleet.ships.forEach(function(sh){
        if(sh.dead) return;
        var f=clamp((B.phaseT-0.7)/2.8,0,1);
        sh.obj.position.lerp(center,Math.min(1,dt*(0.6+f*2.2)));
        var base=sh.kind==="mothership"?0.052:0.030;
        sh.obj.scale.setScalar(Math.max(0.0001,base*(1-f*0.96)));
        if(sh.laser) sh.laser.visible=false;
        if(sh.halo) sh.halo.visible=false;
        if(sh.tractor) sh.tractor.visible=false;
      });
    }
    if(B.phaseT>=4.8){
      _battleGroup.remove(portal.group);
      portal.group.traverse(function(o){
        if(o.geometry) o.geometry.dispose();
        if(o.material&&o.material.dispose) o.material.dispose();
      });
      B.departPortal=null;
      _battleDeparting=false;
      if(prog){ prog.alert=null;
        prog.alertCooldown=prog.clock+360+Math.random()*240; }
      _battle=null;
      battleHudShow(false);
      if(typeof updateHud==="function") updateHud();
    }
    return;
  }
  if(B.phaseT>=4.6){
    _battle=null;
    battleHudShow(false);
    if(typeof updateHud==="function") updateHud();
  }
}

/* ---------- Bucle de la batalla (tiempo real) ---------- */
function battleUpdate(dt){
  dt=clamp(dt||0.016,0,0.05);
  /* Humo, ruinas y restos viven también fuera de la batalla */
  if(battleEnsureFx()){
    battlePointsUpdate(_smokeSys,dt);
    battlePointsUpdate(_fireSys,dt);
    battleRuinsRender(dt);
    battleWrecksUpdate(dt);
    battleBurningCities(dt);
    battleTracersUpdate(dt);
    _strikeBeams.forEach(function(beam){
      if(beam.t>0){
        beam.t-=dt;
        if(beam.t<=0){ beam.laser.visible=false; beam.halo.visible=false; }
      }
    });
  }
  var prog=battleProg();
  var alert=prog?prog.alert:null;
  /* Sin civilización no hay batalla: el Destructor coloniza
     tu planeta y eso lo lleva mv-30, no el lapso de 5 min */
  if(alert&&alert.colonize){
    if(_battle&&_battle.alert===alert){
      _battle=null; _battleDeparting=false;
      battleMegaBeamOff(); battleHudShow(false);
    }
    return;
  }
  if(alert&&(!_battle||_battle.alert!==alert)){
    /* Nueva flota (o invocación que sustituye a la anterior) */
    _battleDeparting=false;
    battleMegaBeamOff();
    battleBegin(alert);
  }
  if(!_battle) return;
  var B=_battle;
  if(!alert&&B.phase!=="depart"&&B.phase!=="victory"){
    /* La alerta desapareció por otra vía: no dejar HUD fantasma */
    _battle=null; _battleDeparting=false;
    battleMegaBeamOff(); battleHudShow(false);
    return;
  }
  if(typeof paused!=="undefined"&&paused) return;
  if(typeof started!=="undefined"&&!started) return;
  if(!battleOnHome()){
    /* En un planeta ajeno el lapso espera a que vuelvas a tu mundo */
    if(B.hudTimer<=0){ battleHudUpdate(); B.hudTimer=0.5; }
    B.hudTimer-=dt;
    return;
  }
  B.dirtyTimer-=dt;
  if(B.phase==="arrive"){
    B.arriveT+=dt;
    battleBuildUnits();
    var ready=false;
    if(B.alert.destroyer){
      /* La animación completa primero (también el Destructor
         raro de Historia/Solitario, sin letterbox): el lapso y
         su contador esperan a que el portal se cierre. Saltar
         la cinemática adelanta el final y el lapso empieza. */
      var portal=(typeof _portal!=="undefined")?_portal:null;
      ready=!!B.units&&(!portal?B.arriveT>=3.5:portal.t>=9.5);
    }else{
      ready=!!B.units&&B.arriveT>=7;
    }
    if(ready){
      B.phase="battle";
      battleComputeDps();
      /* Recién ahora, con la flota a la vista, aparece el resto:
         la píldora abierta unos segundos con el resumen del
         lapso, y luego se achica sola a contador pequeño. */
      B.introUntil=performance.now()+6000;
      battleHudShow(true);
      battleHudExpand(6);
      if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
      if(typeof vibrate==="function") vibrate([50,60,50]);
    }
  }else if(B.phase==="battle"){
    B.tLeft-=dt;
    if(alert) alert.t=Math.max(B.tLeft,0.5);
    B.dpsTimer-=dt;
    if(B.dpsTimer<=0){ B.dpsTimer=0.5; battleComputeDps(); }
    if(B.dps>0) battleApplyDamage(B.dps*dt);
    if(_battle&&B.phase==="battle"){
      /* La flota castiga tus ciudades mientras siga viva */
      var fleetFrac=clamp(1-B.damage/B.hpMax,0.15,1);
      B.strikeCd-=dt*(0.45+0.55*fleetFrac);
      if(B.strikeCd<=0){
        B.strikeCd=clamp(460/B.power,1.4,3.2)*rand(0.8,1.25);
        battleStrike();
      }
      battleFireAA(dt);
      /* Naves dañadas humean; la nodriza, cada vez más */
      var unit=battleCurrentTarget();
      if(unit&&unit.type==="ship"&&unit.hp<unit.maxHp*0.6&&
         battleEnsureFx()&&Math.random()<dt*9){
        smokePuff(unit.sh.obj.position,{size:rand(8,13),alpha:0.5});
        if(unit.hp<unit.maxHp*0.3) firePuff(unit.sh.obj.position,{});
      }
      if(B.flagshipHp<B.flagshipMax*0.75&&battleEnsureFx()&&
         Math.random()<dt*12){
        var fp=battleFlagshipPos();
        if(fp){
          smokePuff(fp,{size:rand(11,18),alpha:0.55});
          if(B.flagshipHp<B.flagshipMax*0.35&&Math.random()<0.7)
            firePuff(fp,{size:rand(10,16)});
        }
      }
      if(B.tLeft<=60&&!B.warned60){
        B.warned60=true;
        B.warnMsg=B.alert.colonyWar?
          "Queda 1 minuto: si la insignia sigue viva, su rayo "+
          "principal arrasará las ciudades del encuentro.":
          "Queda 1 minuto: si la nodriza sigue viva, su "+
          "rayo principal lo destruirá todo.";
        B.warnUntil=performance.now()+5000;
        battleHudExpand(5);
        if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
      }
      if(B.tLeft<=30&&!B.warned30){
        B.warned30=true;
        B.warnMsg="30 segundos para el rayo principal.";
        B.warnUntil=performance.now()+5000;
        battleHudExpand(5);
      }
      if(B.tLeft<=10){
        var sec=Math.ceil(B.tLeft);
        if(sec!==B.lastBeep){
          B.lastBeep=sec;
          if(typeof tone==="function") tone(880,0.13,"square",0.045);
          if(typeof vibrate==="function") vibrate([35]);
        }
      }
      if(B.tLeft<=0){
        B.tLeft=0;
        battleAnnihilateStart();
      }
    }
  }else if(B.phase==="victory"){
    B.phaseT+=dt;
    if(Math.random()<dt*7){
      var pos=battleFlagshipPos();
      if(pos) battleExplosion(pos,Math.random()<0.4);
    }
    if(B.phaseT>=2.6) battleFinishVictory();
  }else if(B.phase==="annihilate"){
    if(alert) alert.t=30;
    battleAnnihilateUpdate(dt);
  }else if(B.phase==="depart"){
    battleDepartUpdate(dt);
  }
  if(_battle){
    B.hudTimer-=dt;
    if(B.hudTimer<=0){ B.hudTimer=0.2; battleHudUpdate(); }
  }
}

var _battleToggleBtn=document.getElementById("battleToggle");
if(_battleToggleBtn)
  _battleToggleBtn.addEventListener("click",function(){
    if(!_battle) return;
    _battle.hudPinned=!_battle.hudPinned;
    _battle.hudExpandUntil=0;
    battleHudUpdate();
  });

var _battleRenderBase=(typeof renderThree==="function")?renderThree:null;
if(_battleRenderBase){
  renderThree=function(dt){
    battleUpdate(dt);
    return _battleRenderBase(dt);
  };
}
/* Respaldo sin 3D: si el CDN de Three.js no cargó, renderThree
   nunca corre y la batalla quedaría colgada con la alerta
   puesta. Este latido avanza el lapso y la destrucción del
   terreno aunque no haya nada que dibujar. */
var _battleFallbackTimer=setInterval(function(){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready)
    battleUpdate(0.05);
},50);
/* La batalla es dueña del resultado: la resolución antigua por
   tirada solo actúa si no hay batalla (p. ej. alerta heredada
   mientras miras otro planeta). */
var _battleResolveBase=(typeof resolveDefenseAlert==="function")?
  resolveDefenseAlert:null;
if(_battleResolveBase){
  resolveDefenseAlert=function(){
    var prog=battleProg();
    if(prog&&prog.alert&&prog.alert.colonize) return;
    if(_battle&&(_battle.phase==="arrive"||_battle.phase==="battle"||
       _battle.phase==="annihilate"||_battle.phase==="victory"||
       _battle.phase==="depart")) return;
    return _battleResolveBase();
  };
}
