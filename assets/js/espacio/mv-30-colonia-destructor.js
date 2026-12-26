/* ============================================================
 * Mundo Vivo 3D · 30 · La colonia del Destructor
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20): «si no hay aún vida y llamo
 * al destructor lo que hace es que me empieza a destruir
 * enseguida o deja colonizado mi planeta y después tengo
 * que luchar contra ellos o hacemos las paces».
 *
 * Decisión de diseño (las dos ramas, en orden): sin
 * ciudades no hay civilización que destruir, así
 * que el Destructor COLONIZA tu planeta. Empieza destruyendo
 * enseguida —bombardea y arrasa el terreno de su zona de
 * aterrizaje, cráteres reales en la malla de alturas— y
 * deja una colonia con guarnición: cúpulas, aguja de mando,
 * hangares, torretas, escudo y patrullas semi-realistas.
 * La insignia se retira por el portal; la colonia se queda,
 * crece y repara sus daños.
 *
 * Después mandas tú:
 *  - Si siembras vida y fundas tu primera ciudad, la colonia
 *    te exige tributo (fondos y un goteo de fe) mientras la
 *    relación sea de ocupación.
 *  - HACER LAS PACES: si tu defensa impone respeto, aceptan
 *    gratis; si no, piden un regalo de fondos, materiales y
 *    fe. En paz hay comercio (fondos y materiales según su
 *    población y tus ciudades), su guarnición te defiende en
 *    las invasiones vecinas (+25 % de fuego), los vecinos
 *    se lo piensan dos veces antes de venir (−12 % de riesgo,
 *    mv-26) y las naves que quedan patrullan y escanean todo
 *    tu planeta de forma autónoma (mv-33): detectan hostiles
 *    y cada ciudad decide sola si se les une.
 *  - LUCHAR CONTRA ELLOS (corregido a pedido del dueño,
 *    2026-12-20): declarar la guerra NO desata la batalla
 *    al instante ni hace que destruyan su propia ciudad.
 *    La guerra queda EN ESPERA: la guarnición guarda su
 *    enclave y no ataca un planeta vacío ni ciudades
 *    lejanas. Solo cuando una ciudad tuya nace o queda
 *    CERCA de la colonia —dentro de su radio de encuentro,
 *    COLONY_WAR_RANGE— sus patrullas la encuentran y
 *    entonces sí: la insignia cruza el portal y empieza
 *    la batalla de 5 minutos de mv-29 contra las ciudades
 *    de ese radio, nunca contra su propia colonia. Si
 *    ganas, la colonia cae y tu mundo vuelve a ser tuyo;
 *    si pierdes, el rayo principal arrasa solo las
 *    ciudades del encuentro (las lejanas sobreviven) y la
 *    colonia se expande e impone de nuevo la ocupación.
 *    También puedes arrasarla con tus poderes de dios:
 *    su integridad cae de verdad… y si hay una ciudad
 *    cerca responden con guerra; si no, volverán a
 *    colonizar el sitio reforzados y en guerra.
 *
 * Distinguir lo suyo de lo tuyo (pedido del dueño,
 * 2026-12-20: «ellos no distinguen si es ciudad de ellos
 * si es las que yo creé, y atacan las de ellos mismos»):
 * la colonia lleva facción propia y rótulo flotante «del
 * Destructor · no es tuya», y ningún fuego de flota —ni
 * en el encuentro ni en una invasión vecina con la
 * colonia presente— puede caer sobre su suelo: mv-29
 * recorta cada cráter antes de su escudo
 * (COLONY_SHIELD_RADIUS) y excluye de sus blancos toda
 * ciudad tuya que nazca dentro de ese escudo (ahí no se
 * distingue lo suyo de lo tuyo, así que aguantan el
 * fuego; además ya no se puede fundar ahí). En el
 * encuentro el portal se abre sobre TU ciudad, no sobre
 * su colonia: la flota viene a por lo tuyo, a la vista.
 *
 * Estado en guideState.invasions.colony (viaja en el
 * guardado). Se engancha envolviendo renderThree (tras
 * mv-29), damageCities, battleFinishVictory,
 * battleDepartStart, battleComputeDps e invasionRenderPanel.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

var _colonizing=null;      /* secuencia de aterrizaje en curso */
var _colonyGroup=null;     /* colonia 3D + patrullas */
var _colonySig="";         /* firma para reconstruir al crecer */
var _colonyAnim=null;      /* piezas animadas de la colonia */
var _colonyCardCtx="";     /* contexto de la tarjeta abierta */
var _colonyFaithAcc=0;     /* fe de comercio acumulada */
var _colonyHitLogAt=0;     /* anti-spam de avisos de daño */

function colonyState(){
  var s=(typeof invasionState==="function")?invasionState():null;
  return s&&s.colony?s.colony:null;
}
function colonyPower(col){
  col=col||colonyState();
  if(!col) return 0;
  return Math.round(180+col.pop*0.55+(col.integrity||100)*1.6);
}
function colonyStage(col){
  return col.pop>=1500?3:col.pop>=600?2:1;
}
function colonyOnHome(){
  return !(typeof observerMode==="function"&&observerMode());
}
function colonyNameFor(lat,lon){
  var names=["Vhar'Kesh","Zorath","Kha'Ruun","Nekharis","Vostigar",
    "Threnos","Azh'Kara","Morvain","Ul'Zhara","Krevath"];
  var h=Math.abs(Math.floor((lat*37.7+lon*17.3)*1000))%names.length;
  return "Colonia "+names[h];
}

/* ---------- Guerra en espera: solo atacan si se encuentran ----------
   Declarar la guerra no es una batalla instantánea: la colonia
   guarda su enclave y espera. El encuentro —y con él la batalla
   de 5 minutos— solo ocurre cuando una ciudad tuya está CERCA,
   dentro de este radio angular (0,42 rad ≈ 24° del planeta).
   Sin ciudades, o con todas lejos, no hay bombardeo: ni contra
   el terreno vacío ni, jamás, contra su propia colonia. */
var COLONY_WAR_RANGE=0.42;
var COLONY_SAFE_RADIUS=0.20; /* perímetro histórico de seguridad;
   el fuego de flota se recorta hoy en el escudo, ver abajo */
/* ---------- Facción: lo suyo no es lo tuyo ----------
   La colonia es del Destructor, no una ciudad tuya más:
   vive fuera de cities[] y lleva su propio suelo. Su
   escudo mide 0,060 rad (colonyBuildGroup) sobre una
   plataforma de 0,058: dentro de COLONY_SHIELD_RADIUS
   ningún impacto de flota puede caer, en ninguna batalla,
   y ninguna ciudad tuya puede nacer ahí dentro. Si una
   partida antigua ya tiene una ciudad dentro del escudo,
   la flota aguanta el fuego sobre ella: ahí no se
   distingue lo suyo de lo tuyo y no se bombardean a sí
   mismos (mv-29 excluye esos blancos y lo avisa). */
var COLONY_SHIELD_RADIUS=0.065;
var COLONY_FOUNDING_RADIUS=0.16; /* como ciudad-ciudad del poder */
function colonySite(){
  var col=colonyState();
  return col?{lat:col.lat,lon:col.lon,name:col.name,
    relation:col.relation}:null;
}
function colonyDistTo(lat,lon){
  var col=colonyState();
  if(!col||typeof angDist!=="function") return Infinity;
  return angDist(lat,lon,col.lat,col.lon);
}
function isColonyGround(lat,lon,margin){
  return colonyDistTo(lat,lon)<COLONY_SHIELD_RADIUS+(margin||0);
}
/* ¿Esta ciudad tuya está dentro del escudo de ellos?
   Entonces no es blanco válido para ninguna flota. */
function cityInsideColonyShield(city){
  return !!city&&isColonyGround(city.lat,city.lon,0);
}
function colonyBlocksFounding(lat,lon){
  return colonyDistTo(lat,lon)<COLONY_FOUNDING_RADIUS;
}
function colonyNearestCity(col){
  col=col||colonyState();
  if(!col||typeof cities==="undefined"||typeof angDist!=="function")
    return null;
  var best=null;
  cities.forEach(function(c){
    var d=angDist(c.lat,c.lon,col.lat,col.lon);
    if(!best||d<best.dist) best={city:c,dist:d};
  });
  return best;
}
function colonyCitiesInRange(col){
  col=col||colonyState();
  if(!col||typeof cities==="undefined"||typeof angDist!=="function")
    return [];
  return cities.filter(function(c){
    return angDist(c.lat,c.lon,col.lat,col.lon)<=COLONY_WAR_RANGE;
  });
}
function colonyDeg(rad){ return Math.round(rad*180/Math.PI); }
function colonyWarRangeDeg(){ return colonyDeg(COLONY_WAR_RANGE); }

/* ---------- Sitio de aterrizaje: tierra firme o isla nueva ---------- */
function colonyFindSite(lat,lon){
  function landAt(la,lo){
    return typeof heightAt==="function"&&heightAt(la,lo)>0.035;
  }
  if(landAt(lat,lon)) return {lat:lat,lon:lon,island:false};
  for(var r=0.07;r<=0.56;r+=0.07){
    for(var k=0;k<12;k++){
      var a=k/12*Math.PI*2+r*3.1;
      var la=clamp(lat+Math.cos(a)*r,-1.35,1.35);
      var lo=wrapLon(lon+Math.sin(a)*r/Math.max(0.35,Math.cos(lat)));
      if(landAt(la,lo)) return {lat:la,lon:lo,island:false};
    }
  }
  return {lat:lat,lon:lon,island:true};
}
/* Aplana la plataforma y quema el anillo: el terreno queda
   marcado para siempre donde aterrizaron. */
function colonyPrepareGround(site){
  if(typeof brushCells!=="function") return;
  if(site.island){
    /* Sin tierra cerca, levantan su propia isla del océano */
    brushCells(site.lat,site.lon,0.10,function(i,w){
      height[i]=clamp(lerp(height[i],0.20,w*0.92),-0.85,1.05);
      scorch[i]=clamp(scorch[i]+w*0.8,0,1);
      veg[i]=0; farm[i]=0; owner[i]=-1;
    });
  }
  var padH=clamp(typeof heightAt==="function"?
    heightAt(site.lat,site.lon):0.12,0.05,0.55);
  brushCells(site.lat,site.lon,0.062,function(i,w){
    height[i]=clamp(lerp(height[i],padH,w*0.88),-0.85,1.05);
    scorch[i]=clamp(scorch[i]+w*1.1,0,1);
    veg[i]*=(1-w); farm[i]=0; moist[i]*=(1-w*0.8);
    if(height[i]<=seaLevel) height[i]=seaLevel+0.03;
  });
  terrainDirty=true; textureDirty=true;
}

/* ---------- Secuencia de colonización ---------- */
function colonyHud(title,clock,msg,expanded){
  var el=document.getElementById("battleHud");
  if(!el) return;
  el.hidden=false;
  el.classList.toggle("expanded",!!expanded);
  el.classList.remove("urgent","final");
  var t=document.getElementById("battleTitle");
  var c=document.getElementById("battleClock");
  var m=document.getElementById("battleMsg");
  var sh=document.getElementById("battleShips");
  var ci=document.getElementById("battleCities");
  var fill=document.getElementById("battleFleetFill");
  if(t) t.textContent=title;
  if(c) c.textContent=clock;
  if(m&&m._txt!==msg){ m._txt=msg; m.textContent=msg; }
  if(sh) sh.textContent="Guarnición del Destructor";
  if(ci) ci.textContent="Sin civilización que defender";
  if(fill) fill.style.transform="scaleX(1)";
  if(document.body) document.body.classList.add("battle-on");
}
function colonyHudHide(){
  var el=document.getElementById("battleHud");
  if(el) el.hidden=true;
  if(document.body&&!_battle) document.body.classList.remove("battle-on");
}
function colonizeStart(alert){
  var base=null;
  if(typeof _portal!=="undefined"&&_portal)
    base={lat:_portal.lat,lon:_portal.lon};
  else if(typeof fleetTargets==="function") base=fleetTargets()[0];
  if(!base) base={lat:0.3,lon:0};
  var site=colonyFindSite(base.lat,base.lon);
  _colonizing={alert:alert,phase:"espera",t:0,site:site,
    ships:[],beams:[],strikeCd:0.4,hudUntil:0,group:null,
    announced:false};
  if(typeof sysLog==="function")
    sysLog("<strong>Colonización en curso.</strong> El Destructor ha "+
      "escaneado "+((typeof homePlanet==="function"&&homePlanet())?
        homePlanet().name:"tu planeta")+
      " y no ha encontrado ninguna civilización. Sus naves descienden "+
      "a tomar el mundo: primero arrasarán el terreno de su zona de "+
      "aterrizaje y luego levantarán su colonia.");
}
function colonizeBuildShips(C){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready||!three.globe||C.group) return;
  C.group=new THREE.Group();
  C.group.frustumCulled=false;
  three.globe.add(C.group);
  var M=(typeof fleetMats==="function")?fleetMats():null;
  for(var i=0;i<3;i++){
    var ship=(typeof buildSaucer==="function")?buildSaucer(true):
      new THREE.Group();
    ship.scale.setScalar(0.030);
    C.group.add(ship);
    C.ships.push({obj:ship,delay:i*1.6,
      ang:i/3*Math.PI*2+0.6,landed:false});
    if(M){
      var tractor=new THREE.Mesh(
        new THREE.CylinderGeometry(0.16,1,1,18,1,true),M.tractor);
      tractor.userData.thick=0.026;
      tractor.visible=false; tractor.frustumCulled=false;
      C.group.add(tractor);
      C.beams.push(tractor);
    }
  }
}
function colonizeUpdate(dt){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var alert=prog?prog.alert:null;
  if(alert&&alert.colonize&&(!_colonizing||_colonizing.alert!==alert)){
    if(_colonizing) colonizeCleanup();
    colonizeStart(alert);
  }
  if(!_colonizing) return;
  var C=_colonizing;
  if(!alert||alert!==C.alert){ colonizeCleanup(); return; }
  alert.t=300; /* la colonización no caduca por la vía antigua */
  if(typeof paused!=="undefined"&&paused) return;
  if(typeof started!=="undefined"&&!started) return;
  C.t+=dt;
  var portal=(typeof _portal!=="undefined")?_portal:null;
  if(C.phase==="espera"){
    /* Primero la animación del portal, luego el aterrizaje */
    var ready=portal?portal.t>=9.5:C.t>=4;
    if(!ready) return;
    C.phase="aterrizaje"; C.t=0;
    C.hudUntil=performance.now()+7000;
    colonizeBuildShips(C);
    if(typeof focusOn==="function")
      focusOn(C.site.lat,C.site.lon,1.4);
    if(typeof toast==="function")
      toast("⚠ El Destructor coloniza tu planeta: sus naves descienden.",
        {priority:"alerta"});
    if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
    if(typeof vibrate==="function") vibrate([50,60,50]);
  }
  var landDur=11,buildDur=6;
  if(C.phase==="aterrizaje"){
    /* Destrucción enseguida: bombardean y arrasan el terreno
       alrededor de la zona antes de posarse */
    C.strikeCd-=dt;
    if(C.strikeCd<=0&&C.t<7.5){
      C.strikeCd=rand(0.55,0.95);
      var a=rand(0,Math.PI*2),r=rand(0.045,0.11);
      var la=clamp(C.site.lat+Math.cos(a)*r,-1.4,1.4);
      var lo=wrapLon(C.site.lon+Math.sin(a)*r/
        Math.max(0.35,Math.cos(C.site.lat)));
      if(typeof battleCrater==="function")
        battleCrater(la,lo,rand(0.032,0.05),rand(0.10,0.17),
          {heat:13,ownGround:true}); /* arrasan SU zona */
      if(typeof battleEnsureFx==="function"&&battleEnsureFx()&&
         typeof fleetPos==="function"){
        var sr=(typeof surfRadius==="function")?surfRadius(la,lo):1;
        var gp=fleetPos(la,lo,sr+0.006);
        for(var f=0;f<6;f++) firePuff(gp,{});
        for(var s2=0;s2<4;s2++) smokePuff(gp,{});
      }
      if(typeof shake!=="undefined"&&!reducedMotion)
        shake=Math.max(shake,0.4);
      if(typeof sfx!=="undefined"&&sfx.boom&&Math.random()<0.6)
        sfx.boom();
    }
    if(C.t>=7.5&&!C.groundReady){
      C.groundReady=true;
      colonyPrepareGround(C.site);
      if(typeof logEvent==="function")
        logEvent(C.site.island?
          "El Destructor levanta una isla del océano para su colonia.":
          "El Destructor arrasa el terreno y aplana su zona de aterrizaje.",
          "major");
    }
    colonizeShipsUpdate(C,dt,landDur);
    colonyHud("⚠ Colonización",
      "0:"+String(Math.max(0,Math.ceil(landDur+buildDur-C.t)))
        .padStart(2,"0"),
      "Sin civilización que destruir, el Destructor coloniza tu "+
      "planeta: arrasa el terreno, aterriza y levanta su colonia "+
      "con guarnición. Después podrás luchar contra ellos o "+
      "hacer las paces.",
      performance.now()<C.hudUntil);
    if(C.t>=landDur){
      C.phase="construccion"; C.t=0;
      C.hudUntil=performance.now()+5000;
      /* La colonia nace y crece a la vista */
      var s=invasionState();
      s.colony={lat:C.site.lat,lon:C.site.lon,
        name:colonyNameFor(C.site.lat,C.site.lon),
        year:Math.floor(typeof yearFloat!=="undefined"?yearFloat:0)+1,
        pop:420,integrity:100,relation:"ocupacion",
        demanded:false,peaceOffered:false,greetedCity:false};
      s.colonizations=(s.colonizations||0)+1;
      _colonySig="";
      if(typeof sysLog==="function")
        sysLog("<strong>"+s.colony.name+"</strong> se levanta sobre tu "+
          "mundo: cúpulas, aguja de mando, hangares y torretas bajo un "+
          "escudo. La insignia se retirará por el portal, pero la "+
          "guarnición se queda. Tu planeta ya no es solo tuyo.");
    }
  }else if(C.phase==="construccion"){
    colonizeShipsUpdate(C,dt,landDur);
    colonyHud("⚠ Colonización",
      "0:"+String(Math.max(0,Math.ceil(buildDur-C.t))).padStart(2,"0"),
      "La colonia se levanta bajo su escudo. La insignia se irá "+
      "por el portal; la guarnición se queda en tu planeta.",
      performance.now()<C.hudUntil);
    if(C.t>=buildDur) colonizeFinish();
  }
}
function colonizeShipsUpdate(C,dt,landDur){
  if(!C.group||typeof fleetPos!=="function") return;
  var t=C.t;
  C.ships.forEach(function(sh,i){
    var p=clamp((t-sh.delay)/6.5,0,1);
    var e=p*p*(3-2*p);
    var lift=C.phase==="construccion"?
      clamp(C.t/5,0,1):0;
    var alt=lerp(0.34,0.028,e)+lift*0.075;
    var orbitR=lerp(0.16,0.052,e)+lift*0.03;
    var ang=sh.ang+t*0.10+lift*0.8;
    var lat=clamp(C.site.lat+Math.cos(ang)*orbitR,-1.4,1.4);
    var lon=wrapLon(C.site.lon+Math.sin(ang)*orbitR/
      Math.max(0.35,Math.cos(C.site.lat)));
    var sr=(typeof surfRadius==="function")?surfRadius(lat,lon):1;
    sh.obj.position.copy(fleetPos(lat,lon,sr+alt));
    if(typeof fleetOrient==="function")
      fleetOrient(sh.obj,lat,lon,t*0.7+sh.ang);
    if(sh.obj.userData.tick) sh.obj.userData.tick(t+i*1.7);
    if(p>=1&&!sh.landed){
      sh.landed=true;
      if(typeof battleEnsureFx==="function"&&battleEnsureFx()){
        var gp=fleetPos(lat,lon,sr+0.004);
        for(var k=0;k<10;k++)
          smokePuff(gp,{size:rand(9,16),alpha:0.5,shade:0.42});
      }
      if(typeof shake!=="undefined"&&!reducedMotion)
        shake=Math.max(shake,0.5);
      if(typeof noiseBurst==="function") noiseBurst(0.8,0.10,220);
      if(typeof vibrate==="function") vibrate([40,40,60]);
    }
    var beam=C.beams[i];
    if(beam){
      beam.visible=p>0.55&&C.phase==="aterrizaje";
      if(beam.visible&&typeof fleetBeamBetween==="function"){
        var ground=fleetPos(lat,lon,sr+0.002);
        fleetBeamBetween(beam,sh.obj.position,ground);
      }
    }
  });
}
function colonizeCleanup(){
  if(_colonizing&&_colonizing.group){
    if(_colonizing.group.parent)
      _colonizing.group.parent.remove(_colonizing.group);
    _colonizing.group.traverse(function(o){
      if(o.geometry) o.geometry.dispose();
    });
  }
  _colonizing=null;
  colonyHudHide();
}
function colonizeFinish(){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var col=colonyState();
  colonizeCleanup();
  if(prog){
    prog.alert=null; /* insignia y flota se retiran por el portal */
    prog.alertCooldown=prog.clock+360+Math.random()*240;
  }
  if(col){
    if(typeof logEvent==="function")
      logEvent("Tu planeta ha sido colonizado: "+col.name+
        " queda bajo guarnición del Destructor.","major");
    if(typeof toast==="function")
      toast("⚠ "+col.name+" coloniza tu planeta. Lucha contra ellos o haz las paces.",
        {priority:"alerta"});
    if(typeof tone==="function"){
      tone(98,1.8,"sawtooth",0.08,65);
      tone(147,1.6,"triangle",0.06,98,0.2);
    }
    colonyCardShow("colonizada");
  }
  _invasionPanelSig="";
}

/* ---------- La colonia 3D: enclave semi-realista ---------- */
function colonyBuildGroup(col){
  var M=fleetMats(),g=new THREE.Group(),lights=[],turrets=[];
  var rnd=fleetRng(60606);
  var stage=colonyStage(col);
  var peace=col.relation==="paz";
  var war=col.relation==="guerra";
  /* Plataforma blindada sobre el terreno arrasado */
  var pad=fleetMesh(new THREE.CylinderGeometry(0.052,0.058,0.006,36),
    M.darkMetal,0,0.003,0);
  pad.receiveShadow=true;
  g.add(pad);
  var padRing=fleetMesh(new THREE.TorusGeometry(0.052,0.0016,6,44),
    peace?M.lightCyan:M.lightRed,0,0.0065,0);
  padRing.rotation.x=Math.PI/2;
  g.add(padRing);
  /* Aguja de mando torneada con ventanillas y baliza */
  var pts=[];
  [[0.020,0],[0.021,0.012],[0.016,0.030],[0.011,0.048],
   [0.006,0.062],[0.002,0.070]].forEach(function(p){
    pts.push(new THREE.Vector2(p[0],p[1]));
  });
  var spire=fleetMesh(new THREE.LatheGeometry(pts,24),M.hullBigLit,
    -0.012,0.004,0);
  spire.castShadow=true; spire.receiveShadow=true;
  g.add(spire);
  var spireWins=[];
  for(var wi=0;wi<26;wi++){
    var wa=wi/26*Math.PI*2,wy=0.014+(wi%4)*0.011;
    var wr=0.0205-wy*0.16;
    spireWins.push({x:-0.012+Math.cos(wa)*wr,y:wy,z:Math.sin(wa)*wr,
      ry:-wa+Math.PI/2,w:0.0035,h:0.0022,d:0.0012,cool:wi%3===0});
  }
  g.add(fleetWindows(spireWins));
  var beacon=fleetMesh(new THREE.SphereGeometry(0.0026,10,8),
    peace?M.lightCyan:M.lightRed,-0.012,0.076,0);
  lights.push(beacon); g.add(beacon);
  var beaconGlow=fleetGlow(peace?0x53e6ff:0xff3355,0.020,0.8);
  beaconGlow.position.set(-0.012,0.076,0);
  g.add(beaconGlow);
  /* Rótulo de la colonia en la base de la aguja */
  var decal=fleetNameDecal(col.name.toUpperCase(),
    peace?"ENCLAVE ALIADO":war?"EN GUERRA · DE GUARDIA":
    "COLONIA DEL DESTRUCTOR");
  decal.scale.setScalar(0.030);
  decal.position.set(-0.012,0.010,0.0215);
  g.add(decal);
  /* Rótulo flotante como el de tus ciudades, pero en rojo
     y diciendo de quién es: que se distinga de un vistazo
     qué ciudad es de ellos y cuáles son las que tú creaste */
  var labelCanvas=document.createElement("canvas");
  labelCanvas.width=512; labelCanvas.height=144;
  var lg=labelCanvas.getContext("2d");
  lg.fillStyle="rgba(34,6,14,0.82)";
  lg.strokeStyle=peace?"#53e6ff":"#ff4455";
  lg.lineWidth=5;
  var lr=34;
  lg.beginPath();
  lg.moveTo(6+lr,18); lg.lineTo(506-lr,18);
  lg.arcTo(506,18,506,18+lr,lr); lg.lineTo(506,126-lr);
  lg.arcTo(506,126,506-lr,126,lr); lg.lineTo(6+lr,126);
  lg.arcTo(6,126,6,126-lr,lr); lg.lineTo(6,18+lr);
  lg.arcTo(6,18,6+lr,18,lr);
  lg.closePath(); lg.fill(); lg.stroke();
  lg.textAlign="left";
  lg.fillStyle="#ffffff";
  lg.font="800 44px Outfit, sans-serif";
  lg.fillText("⚠ "+col.name,28,68);
  lg.fillStyle=peace?"#a8ecff":"#ffb3bc";
  lg.font="600 31px Outfit, sans-serif";
  lg.fillText(peace?"del Destructor · en paz contigo":
    war?"del Destructor · en guerra, de guardia":
    "del Destructor · no es tuya",30,110);
  var labelTex=new THREE.CanvasTexture(labelCanvas);
  labelTex.encoding=THREE.sRGBEncoding;
  labelTex.anisotropy=4;
  var label=new THREE.Sprite(new THREE.SpriteMaterial({
    map:labelTex,transparent:true,depthWrite:false,opacity:0.95}));
  label.renderOrder=11;
  label.scale.set(0.082,0.082*144/512,1);
  label.position.set(0,0.108,0);
  g.add(label);
  /* Cúpula hábitat de cristal con interior encendido */
  var dome=fleetMesh(new THREE.SphereGeometry(0.020,26,14,0,
    Math.PI*2,0,Math.PI/2),M.glass,0.020,0.005,0.014);
  g.add(dome);
  g.add(fleetMesh(new THREE.SphereGeometry(0.013,16,10),
    M.hangarGlow,0.020,0.006,0.014,1,0.55,1));
  var domeRing=fleetMesh(new THREE.TorusGeometry(0.020,0.0018,6,32),
    M.accent,0.020,0.005,0.014);
  domeRing.rotation.x=Math.PI/2;
  g.add(domeRing);
  /* Módulos hábitat en anillo, más según crezca la colonia */
  var modules=5+stage*3;
  var modWins=[];
  for(var mi=0;mi<modules;mi++){
    var ma=mi/modules*Math.PI*2+0.35;
    var mr=0.034+(mi%2)*0.008;
    var mx=Math.cos(ma)*mr,mz=Math.sin(ma)*mr;
    var mh=0.008+rnd()*0.010+stage*0.002;
    var mod=fleetBox(mi%3?M.hullLit:M.hullDark,0.013,mh,0.010,
      mx,0.004+mh/2,mz,0,-ma,0);
    mod.castShadow=true; mod.receiveShadow=true;
    g.add(mod);
    g.add(fleetBox(M.accent,0.014,0.0018,0.011,mx,0.005+mh,mz,0,-ma,0));
    for(var mw=0;mw<4;mw++){
      if(rnd()<0.25) continue;
      modWins.push({x:mx+Math.cos(ma)*0.0072,
        y:0.008+mw*(mh/4.5),z:mz+Math.sin(ma)*0.0072,
        ry:-ma+Math.PI/2,w:0.0028,h:0.0018,d:0.001,cool:rnd()<0.3});
    }
  }
  if(modWins.length) g.add(fleetWindows(modWins));
  /* Hangar con boca encendida y caza aparcado */
  var hangar=new THREE.Group();
  hangar.position.set(0.030,0.004,-0.020);
  hangar.rotation.y=-0.7;
  hangar.add(fleetBox(M.hullBigDark,0.026,0.012,0.018,0,0.006,0));
  hangar.add(fleetBox(M.hangarGlow,0.020,0.008,0.002,0,0.005,0.0095));
  hangar.add(fleetBox(M.accent,0.027,0.002,0.019,0,0.013,0));
  g.add(hangar);
  if(typeof buildDart==="function"){
    var parked=buildDart();
    parked.scale.setScalar(0.0085);
    parked.position.set(0.040,0.008,-0.006);
    parked.rotation.y=0.9;
    g.add(parked);
  }
  /* Plataformas de aterrizaje con anillo de luces */
  [[-0.036,0.024],[0.008,-0.040]].forEach(function(p){
    g.add(fleetMesh(new THREE.CylinderGeometry(0.011,0.012,0.003,24),
      M.engineMetal,p[0],0.004,p[1]));
    var ring=fleetMesh(new THREE.TorusGeometry(0.011,0.0009,6,28),
      M.lightAmber,p[0],0.006,p[1]);
    ring.rotation.x=Math.PI/2;
    g.add(ring);
  });
  /* Torretas de la guarnición buscando blanco */
  for(var ti=0;ti<4;ti++){
    var ta2=ti/4*Math.PI*2+0.78;
    var tx=Math.cos(ta2)*0.046,tz=Math.sin(ta2)*0.046;
    g.add(fleetCyl(M.darkMetal,0.004,0.005,0.008,tx,0.006,tz,0,0,0,10));
    var tur=buildTurret(0.016,true);
    tur.position.set(tx,0.010,tz);
    tur.userData.baseYaw=-ta2;
    tur.rotation.y=-ta2;
    turrets.push(tur); g.add(tur);
  }
  /* Mástil sensor con radar giratorio */
  g.add(fleetCyl(M.engineMetal,0.0009,0.0014,0.030,-0.030,0.018,-0.026,
    0,0,0,8));
  var radar=new THREE.Group();
  radar.position.set(-0.030,0.034,-0.026);
  var dish=fleetMesh(new THREE.SphereGeometry(0.007,16,8,0,
    Math.PI*2,0,1.05),M.hullPale,0,0,0);
  dish.rotation.z=2.3;
  dish.material=M.hullPale.clone();
  dish.material.side=THREE.DoubleSide;
  radar.add(dish);
  g.add(radar);
  /* Luces perimetrales en secuencia */
  var chase=[];
  for(var ci=0;ci<16;ci++){
    var ca=ci/16*Math.PI*2;
    var cl=fleetMesh(new THREE.SphereGeometry(0.0016,8,6),
      peace?M.lightCyan:M.lightAmber,
      Math.cos(ca)*0.052,0.008,Math.sin(ca)*0.052);
    chase.push(cl); g.add(cl);
  }
  /* Escudo del enclave: solo brilla en el borde */
  var shieldMat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    side:THREE.DoubleSide,
    uniforms:{uTime:{value:0},
      uColor:{value:new THREE.Color(peace?0x53e6ff:0xff4455)}},
    vertexShader:[
      "varying vec3 vNormal;varying vec3 vView;",
      "void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);",
      "vNormal=normalMatrix*normal;vView=-mv.xyz;",
      "gl_Position=projectionMatrix*mv;}"
    ].join("\n"),
    fragmentShader:[
      "uniform float uTime;uniform vec3 uColor;",
      "varying vec3 vNormal;varying vec3 vView;",
      "void main(){",
      "float ndv=abs(dot(normalize(vNormal),normalize(vView)));",
      "float rim=pow(1.0-ndv,2.8);",
      "float alpha=0.34*rim+0.02*(0.5+0.5*sin(uTime*2.2));",
      "gl_FragColor=vec4(uColor,alpha);}"
    ].join("\n")
  });
  var shield=fleetMesh(new THREE.SphereGeometry(0.060,32,18,0,
    Math.PI*2,0,Math.PI/2),shieldMat,0,0.002,0,1,0.72,1);
  shield.renderOrder=5;
  g.add(shield);
  /* Patrulla de la guarnición: platillos y cazas */
  var patrol=[];
  if(typeof buildSaucer==="function")
    for(var pi=0;pi<2;pi++){
      var saucer=buildSaucer(true);
      saucer.scale.setScalar(0.020);
      g.add(saucer);
      patrol.push({obj:saucer,kind:"saucer",phase:pi*3.1,
        radius:(0.085+pi*0.03)*(war?1.45:1),
        alt:0.055+pi*0.025,speed:(0.16+pi*0.05)*(war?1.7:1)});
    }
  if(typeof buildDart==="function")
    for(var di=0;di<2;di++){
      var dart=buildDart();
      dart.scale.setScalar(0.013);
      g.add(dart);
      patrol.push({obj:dart,kind:"dart",phase:di*2.4+1.2,
        radius:(0.12+di*0.035)*(war?1.4:1),
        alt:0.085+di*0.03,speed:(0.30+di*0.07)*(war?1.6:1)});
    }
  _colonyAnim={turrets:turrets,chase:chase,radar:radar,
    beacon:beacon,beaconGlow:beaconGlow,shieldMat:shieldMat,
    patrol:patrol,lights:lights,war:war};
  return g;
}
function colonyRenderUpdate(dt){
  var col=colonyState();
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready||!three.globe) return;
  if(!col||!colonyOnHome()){
    if(_colonyGroup) _colonyGroup.visible=false;
    return;
  }
  var sig=col.name+"|"+colonyStage(col)+"|"+col.relation+"|"+
    Math.round(col.lat*1000)+"|"+Math.round(col.lon*1000);
  if(sig!==_colonySig){
    _colonySig=sig;
    if(_colonyGroup){
      if(_colonyGroup.parent) _colonyGroup.parent.remove(_colonyGroup);
      _colonyGroup.traverse(function(o){
        if(o.geometry) o.geometry.dispose();
      });
    }
    _colonyGroup=colonyBuildGroup(col);
    _colonyGroup.frustumCulled=false;
    var sr=(typeof surfRadius==="function")?
      surfRadius(col.lat,col.lon):1;
    _colonyGroup.position.copy(fleetPos(col.lat,col.lon,sr+0.001));
    fleetOrient(_colonyGroup,col.lat,col.lon,0.6);
    three.globe.add(_colonyGroup);
  }
  _colonyGroup.visible=true;
  var A=_colonyAnim;
  if(!A) return;
  var t=(typeof _fleetTime!=="undefined")?_fleetTime:performance.now()/1000;
  A.turrets.forEach(function(tr,i){
    tr.rotation.y=tr.userData.baseYaw+
      Math.sin(t*(A.war?0.95:0.4)+tr.userData.phase+i)*0.6;
  });
  A.chase.forEach(function(cl,i){
    var pulse=Math.pow(Math.max(0,Math.sin(t*3.4-i*0.55)),3);
    var sc=0.4+pulse*1.5;
    cl.scale.set(sc,sc,sc);
  });
  A.radar.rotation.y=t*0.9;
  var bs=0.7+Math.max(0,Math.sin(t*2.8))*1.2;
  A.beacon.scale.set(bs,bs,bs);
  A.beaconGlow.scale.set(0.018+Math.sin(t*2.8)*0.006,
    0.018+Math.sin(t*2.8)*0.006,1);
  A.shieldMat.uniforms.uTime.value=t;
  /* Patrulla en órbita baja sobre el enclave (local) */
  A.patrol.forEach(function(p,i){
    var ang=t*p.speed+p.phase;
    var x=Math.cos(ang)*p.radius,z=Math.sin(ang)*p.radius;
    var y=p.alt+Math.sin(t*1.4+p.phase)*0.006;
    p.obj.position.set(x,y,z);
    p.obj.rotation.set(0,-ang+(p.kind==="dart"?0:t*0.7),0.12);
    if(p.obj.userData.tick) p.obj.userData.tick(t+i*1.9);
  });
  /* Dañada, la colonia humea hasta repararse */
  if(col.integrity<58&&typeof battleEnsureFx==="function"&&
     battleEnsureFx()&&Math.random()<dt*8&&typeof fleetPos==="function"){
    var sr2=(typeof surfRadius==="function")?
      surfRadius(col.lat,col.lon):1;
    var gp=fleetPos(col.lat+rand(-0.02,0.02),
      col.lon+rand(-0.02,0.02),sr2+0.012);
    smokePuff(gp,{alpha:0.5});
    if(col.integrity<32&&Math.random()<0.5) firePuff(gp,{});
  }
}

/* ---------- Simulación: crece, cobra tributo o comercia ---------- */
function colonyTick(dt){
  if(dt<=0) return;
  if(typeof started!=="undefined"&&!started) return;
  if(typeof paused!=="undefined"&&paused) return;
  if(!colonyOnHome()) return;
  var col=colonyState();
  if(!col){
    /* Arrasada con poderes sin ciudades cerca: no hubo batalla
       contra nadie, pero volverán a colonizar el sitio,
       reforzados y ya en guerra contigo. */
    var s0=invasionState();
    var ret=s0.colonyReturn;
    var prog0=(typeof ensureProgram==="function")?ensureProgram():null;
    if(ret&&prog0&&prog0.clock>=ret.at&&!prog0.alert){
      s0.colonyReturn=null;
      s0.colony={lat:ret.lat,lon:ret.lon,name:ret.name,
        year:Math.floor(typeof yearFloat!=="undefined"?yearFloat:0)+1,
        pop:Math.round(ret.pop||520),integrity:100,relation:"guerra",
        demanded:false,peaceOffered:false,greetedCity:false,
        warSince:Math.floor(typeof yearFloat!=="undefined"?yearFloat:0)+1};
      colonyPrepareGround({lat:ret.lat,lon:ret.lon,island:false});
      _colonySig="";
      if(typeof sysLog==="function")
        sysLog("<strong>Han vuelto.</strong> La guarnición de "+
          "<strong>"+ret.name+"</strong> ha recolonizado su sitio, "+
          "reforzada y en guerra contigo. Guardan su enclave: solo "+
          "atacarán si una ciudad tuya se acerca a su radio de "+
          "encuentro ("+colonyWarRangeDeg()+"°).");
      if(typeof toast==="function")
        toast("⚠ "+ret.name+" ha sido recolonizada, en guerra y de guardia.",
          {priority:"alerta"});
      colonyCardShow("guerra-espera");
      _invasionPanelSig="";
    }
    return;
  }
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var cityCount=(typeof cities!=="undefined")?cities.length:0;
  /* Crece y se repara: cuanto más esperes, más fuerte será */
  var cap=4200;
  col.pop=Math.min(cap,col.pop+dt*col.pop*0.0035*
    clamp(col.integrity/100,0.2,1));
  col.integrity=clamp(col.integrity+dt*0.30,0,100);
  if(col.relation==="ocupacion"){
    if(cityCount>0){
      /* Tributo: fondos y un goteo de fe, sin dejarte a cero */
      if(prog) prog.funds=Math.max(0,
        prog.funds-dt*(0.22+col.pop*0.00055));
      if(typeof faith!=="undefined"&&faith>12&&
         !(typeof isCreative==="function"&&isCreative()))
        faith=Math.max(12,faith-dt*0.028);
      if(!col.demanded){
        col.demanded=true;
        colonyCardShow("demanda");
      }
      /* Si tu defensa ya impone respeto, ellos mismos
         proponen la paz: gratis, por miedo */
      var defPow=(typeof defensePower==="function")?defensePower():0;
      if(!col.peaceOffered&&defPow>=colonyPower(col)*0.85){
        col.peaceOffered=true;
        colonyCardShow("respeto");
        if(typeof sysLog==="function")
          sysLog("<strong>La colonia pide parlamentar.</strong> Tu "+
            "defensa ya impone respeto a <strong>"+col.name+
            "</strong>: aceptarán la paz sin tributo ni regalos.");
      }
    }
  }else if(col.relation==="guerra"){
    /* Guerra en espera: ni tributo ni comercio ni bombardeos.
       La guarnición guarda su enclave y sus patrullas vigilan
       el radio de encuentro. Solo si una ciudad tuya entra en
       ese radio se encuentran… y entonces atacan. */
    var near=colonyNearestCity(col);
    if(near&&near.dist<=COLONY_WAR_RANGE*1.6&&
       near.dist>COLONY_WAR_RANGE&&col.warnedCity!==near.city.name){
      col.warnedCity=near.city.name;
      if(typeof toast==="function")
        toast("🛰 Las patrullas de "+col.name+" avistan "+near.city.name+
          " acercándose ("+colonyDeg(near.dist)+"°). Si entra en su "+
          "radio de "+colonyWarRangeDeg()+"°, habrá encuentro y batalla.");
      if(typeof logEvent==="function")
        logEvent("Las patrullas de "+col.name+" vigilan a "+
          near.city.name+": está a "+colonyDeg(near.dist)+
          "° de la colonia, cerca de su radio de encuentro.","bad");
    }
    if(!near||near.dist>COLONY_WAR_RANGE*1.8) col.warnedCity=null;
    if(near&&near.dist<=COLONY_WAR_RANGE&&prog&&!prog.alert)
      colonyLaunchEncounter(near.city,"encuentro");
  }else if(col.relation==="paz"){
    /* Comercio: fondos y materiales según su población y
       tus ciudades; y peregrinos curiosos que dejan fe */
    if(prog){
      prog.funds+=dt*(0.32+col.pop*0.00085)*(1+cityCount*0.08);
      prog.materials+=dt*(0.20+col.pop*0.00055)*(1+cityCount*0.06);
    }
    _colonyFaithAcc+=dt*0.022;
    if(_colonyFaithAcc>=1){
      if(typeof gainFaith==="function") gainFaith(1);
      _colonyFaithAcc-=1;
    }
    if(cityCount>0&&!col.greetedCity){
      col.greetedCity=true;
      if(typeof toast==="function")
        toast("🤝 "+col.name+" comercia con tu primera ciudad.");
    }
  }
}

/* ---------- Diplomacia: paz, tributo o guerra ---------- */
function colonyPeaceCost(col){
  col=col||colonyState();
  if(!col) return null;
  if(typeof isCreative==="function"&&isCreative())
    return {funds:0,mats:0,faith:0,creative:true};
  var defPow=(typeof defensePower==="function")?defensePower():0;
  if(defPow>=colonyPower(col)*0.85)
    return {funds:0,mats:0,faith:0,respect:true};
  /* En guerra, la paz lleva reparaciones: cuesta la mitad más */
  var mult=col.relation==="guerra"?1.5:1;
  return {funds:Math.round((150+col.pop*0.35)*mult),
    mats:Math.round((100+col.pop*0.25)*mult),
    faith:Math.round((40+col.pop*0.06)*mult)};
}
function colonyMakePeace(){
  var col=colonyState();
  if(!col||col.relation==="paz") return false;
  var cost=colonyPeaceCost(col);
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(prog&&(prog.funds<cost.funds||prog.materials<cost.mats)){
    if(typeof toast==="function")
      toast("Para la paz piden "+fmt(cost.funds)+" fondos y "+
        fmt(cost.mats)+" materiales: aún no puedes pagar el regalo.");
    return false;
  }
  if(cost.faith>0&&typeof spendFaith==="function"&&
     !spendFaith(cost.faith)) return false;
  if(prog){ prog.funds-=cost.funds; prog.materials-=cost.mats; }
  col.relation="paz";
  col.peaceOffered=true;
  col.warSince=null; col.warnedCity=null;
  _colonySig="";
  var s=invasionState();
  s.peaceMade=(s.peaceMade||0)+1;
  if(typeof moralPush==="function") moralPush(15);
  if(typeof sysLog==="function")
    sysLog("<strong>¡Paz con "+col.name+"!</strong> "+
      (cost.respect?"Tu defensa impuso respeto y aceptaron sin "+
        "condiciones.":cost.creative?"En Creativo ∞ el pacto es "+
        "gratis.":"El regalo selló el pacto.")+
      " La colonia deja de cobrar tributo y empieza a comerciar: "+
      "fondos y materiales según su población y tus ciudades. Su "+
      "guarnición te defenderá si otro vecino viene a por ti, y "+
      "las naves que quedan patrullarán y escanearán todo tu "+
      "planeta por su cuenta: detectarán quién es hostil y cada "+
      "ciudad decidirá sola si se les une.");
  if(typeof toast==="function")
    toast("🤝 Paz firmada con "+col.name+": comercio y defensa mutua.");
  if(typeof sfx!=="undefined"&&sfx.era) sfx.era();
  if(typeof vibrate==="function") vibrate([30,50,30]);
  colonyCardShow("paz");
  _invasionPanelSig="";
  return true;
}
function colonySubmit(){
  var col=colonyState();
  if(!col) return;
  col.demanded=true;
  if(typeof sysLog==="function")
    sysLog("<strong>Tributo aceptado.</strong> "+col.name+" cobrará "+
      "fondos y un goteo de fe de tu civilización mientras dure la "+
      "ocupación. Arma tus ciudades: cuando tu defensa imponga "+
      "respeto, la paz saldrá gratis; o declárales la guerra.");
  colonyCardHide();
}
/* El encuentro: una ciudad tuya está dentro del radio de la
   colonia y las patrullas la han encontrado. Recién ahora la
   insignia cruza el portal y empieza la batalla de 5 minutos,
   solo contra las ciudades de ese radio. */
function colonyLaunchEncounter(city,cause){
  var col=colonyState();
  if(!col||!city) return false;
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(prog&&prog.alert) return false;
  col.relation="guerra";
  _colonySig="";
  var ok=(typeof invasionLaunch==="function")&&
    invasionLaunch(null,{destroyer:true,
      invoked:typeof isCreative==="function"&&isCreative(),
      colonyWar:true,lat:col.lat,lon:col.lon,
      /* El portal se abre sobre TU ciudad, no sobre su
         colonia: la flota viene a por lo tuyo y se ve
         venir; su enclave queda lejos del asedio */
      portalLat:city.lat,portalLon:city.lon,
      encounterCity:city.name,encounterLat:city.lat,
      encounterLon:city.lon});
  if(ok){
    colonyCardHide();
    if(typeof toast==="function")
      toast("⚠ ¡Encuentro! Las patrullas de "+col.name+" han "+
        "encontrado "+city.name+": la insignia viene a defender "+
        "su enclave.",{priority:"alerta"});
    if(typeof sysLog==="function")
      sysLog("<strong>¡Encuentro con "+col.name+"!</strong> "+
        city.name+" está dentro de su radio de encuentro ("+
        colonyWarRangeDeg()+"°) y sus patrullas la han encontrado. "+
        "La insignia del Destructor cruza el portal a defender su "+
        "enclave: batalla de 5 minutos solo contra las ciudades "+
        "de ese radio. Las ciudades lejanas no están en peligro y "+
        "la colonia jamás se bombardea a sí misma.");
  }
  _invasionPanelSig="";
  return ok;
}
function colonyDeclareWar(){
  var col=colonyState();
  if(!col) return false;
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var near=colonyNearestCity(col);
  var inRange=near&&near.dist<=COLONY_WAR_RANGE;
  if(col.relation==="guerra"){
    /* Ya estáis en guerra: si hay una ciudad cerca, el
       encuentro ocurre ahora; si no, sigue la espera. */
    if(inRange&&prog&&!prog.alert)
      return colonyLaunchEncounter(near.city,"declaracion");
    colonyCardShow("guerra-espera");
    return true;
  }
  var betrayal=col.relation==="paz";
  if(typeof moralPush==="function") moralPush(betrayal?-35:-18);
  var s=invasionState();
  s.colonyWars=(s.colonyWars||0)+1;
  col.relation="guerra";
  col.warSince=Math.floor(typeof yearFloat!=="undefined"?yearFloat:0)+1;
  col.warnedCity=null;
  _colonySig="";
  _invasionPanelSig="";
  if(inRange&&prog&&!prog.alert){
    /* Hay una ciudad cerca: se encuentran y atacan ya */
    if(typeof sysLog==="function")
      sysLog(betrayal?
        "<strong>¡Traición!</strong> Rompes la paz con "+col.name+
        " teniendo una ciudad a su alcance: el encuentro es "+
        "inmediato.":
        "<strong>¡Guerra contra "+col.name+"!</strong> Tu ciudad "+
        near.city.name+" está dentro de su radio de encuentro: "+
        "se encuentran y la batalla empieza.");
    return colonyLaunchEncounter(near.city,"declaracion");
  }
  /* Sin ciudades, o con todas lejos: NO hay batalla. La guerra
     queda en espera y la guarnición guarda su enclave hasta
     que empieces a crear ciudades y alguna se acerque. */
  if(typeof sysLog==="function")
    sysLog((betrayal?
      "<strong>¡Traición!</strong> Rompes la paz con "+col.name+". ":
      "<strong>¡Guerra declarada a "+col.name+"!</strong> ")+
      (inRange?
        "Tu ciudad "+near.city.name+" está dentro de su radio, "+
        "pero ya hay una flota sobre tu mundo: el encuentro "+
        "esperará a que eso se resuelva. ":
        "Pero no hay ninguna ciudad tuya dentro de su radio de "+
        "encuentro ("+colonyWarRangeDeg()+"°), así que no atacan: ")+
      "la guarnición se queda de guardia en su enclave, sin "+
      "bombardear un planeta vacío ni su propia colonia. La "+
      "guerra queda <strong>en espera</strong>: cuando empieces "+
      "a crear ciudades, solo atacarán si alguna nace o queda "+
      "cerca de la colonia y sus patrullas la encuentran. "+
      "Mientras tanto la colonia sigue creciendo… y la paz "+
      "sigue siendo posible, con reparaciones.");
  if(typeof toast==="function")
    toast("⚔ Guerra declarada a "+col.name+": queda en espera. "+
      "Solo atacarán si una ciudad tuya entra en su radio de "+
      colonyWarRangeDeg()+"°.");
  if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
  if(typeof vibrate==="function") vibrate([40,50,40]);
  colonyCardShow("guerra-espera");
  return true;
}
function colonyDestroyed(cause){
  var col=colonyState();
  if(!col) return null;
  var site={lat:col.lat,lon:col.lon,name:col.name,pop:col.pop};
  invasionState().colony=null;
  _colonySig="";
  if(typeof battleCrater==="function")
    battleCrater(site.lat,site.lon,0.085,0.26,
      {heat:15,ownGround:true}); /* la colonia ya cayó */
  if(typeof battleAddRuin==="function")
    battleAddRuin(site);
  if(typeof battleEnsureFx==="function"&&battleEnsureFx()&&
     typeof fleetPos==="function"&&typeof battleExplosion==="function"){
    var sr=(typeof surfRadius==="function")?
      surfRadius(site.lat,site.lon):1;
    battleExplosion(fleetPos(site.lat,site.lon,sr+0.014),true);
  }
  if(typeof buildingsDirty!=="undefined") buildingsDirty=true;
  if(typeof textureDirty!=="undefined") textureDirty=true;
  _invasionPanelSig="";
  return site;
}

/* ---------- Tarjeta de diplomacia ---------- */
function colonyCardEl(id){ return document.getElementById(id); }
function colonyCardHide(){
  var el=colonyCardEl("colonyCard");
  if(el) el.hidden=true;
  _colonyCardCtx="";
}
function colonyCardShow(ctx){
  var col=colonyState();
  var el=colonyCardEl("colonyCard");
  if(!col||!el) return;
  _colonyCardCtx=ctx||"manual";
  var peace=col.relation==="paz";
  var war=col.relation==="guerra";
  var cost=colonyPeaceCost(col);
  var cityCount=(typeof cities!=="undefined")?cities.length:0;
  var nearCity=colonyNearestCity(col);
  var title=colonyCardEl("colonyTitle");
  var who=colonyCardEl("colonyWho");
  var quote=colonyCardEl("colonyQuote");
  var effect=colonyCardEl("colonyEffect");
  var peaceBtn=colonyCardEl("colonyPeace");
  var warBtn=colonyCardEl("colonyWar");
  var acceptBtn=colonyCardEl("colonyAccept");
  if(title) title.textContent=col.name;
  if(who) who.textContent=(peace?"Enclave aliado":
    war?"En guerra · de guardia":"Colonia del Destructor")+
    " · población "+fmt(Math.round(col.pop))+
    " · integridad "+Math.round(col.integrity)+"%"+
    " · desde el año "+col.year;
  var q="",fx="";
  if(ctx==="colonizada"){
    q="«Este mundo no tenía defensores. Ahora es nuestro. Siembra "+
      "tu vida si quieres: cuando tengas ciudades, pagarás tributo… "+
      "o vendrás a echarnos.»";
    fx="Tu planeta está <strong>colonizado</strong>. La colonia crece "+
      "y se repara con el tiempo. Puedes hacer las paces ya, "+
      "declararles la guerra —quedará <strong>en espera</strong> "+
      "hasta que una ciudad tuya se acerque a su radio de "+
      colonyWarRangeDeg()+"°— o dejarles estar y decidir después "+
      "desde <strong>Evolución</strong>.";
  }else if(ctx==="demanda"){
    q="«Tu primera ciudad ha nacido bajo nuestra sombra. Pagarás "+
      "tributo de fondos y fe, como todo mundo colonizado.»";
    fx="Mientras dure la <strong>ocupación</strong> cobrarán tributo. "+
      "Haz las paces, acepta el tributo o declara la guerra: solo "+
      "habrá batalla si una ciudad tuya está dentro de su radio "+
      "de encuentro ("+colonyWarRangeDeg()+"°) y sus patrullas la "+
      "encuentran.";
  }else if(ctx==="respeto"){
    q="«Tu defensa ha crecido… demasiado. Parlamentemos: paz sin "+
      "tributo, comercio y defensa mutua.»";
    fx="Tu defensa impone <strong>respeto</strong>: aceptan la paz "+
      "<strong>gratis</strong>. En paz comercian contigo y su "+
      "guarnición te defiende de otros invasores.";
  }else if(ctx==="guerra-espera"||war){
    q="«Guerra declarada, dios menor. Guardamos nuestro enclave. "+
      "No perseguiremos ciudades lejanas ni bombardearemos un "+
      "mundo vacío: pero si tus ciudades se acercan a nuestro "+
      "radio, nos encontraremos… y atacaremos.»";
    fx="<strong>Guerra en espera.</strong> "+
      (cityCount===0?
        "Aún no tienes ciudades: no hay nada que atacar y la "+
        "guarnición espera de guardia. Cuando empieces a crear "+
        "ciudades, solo atacarán si alguna queda dentro de su "+
        "radio de encuentro (<strong>"+colonyWarRangeDeg()+
        "°</strong> de la colonia) y sus patrullas la encuentran.":
        nearCity?
        "Tu ciudad más cercana, <strong>"+nearCity.city.name+
        "</strong>, está a <strong>"+colonyDeg(nearCity.dist)+
        "°</strong> de la colonia; su radio de encuentro es de "+
        "<strong>"+colonyWarRangeDeg()+"°</strong>. Fuera de ese "+
        "radio no atacan; dentro, habrá batalla de 5 minutos "+
        "solo contra las ciudades cercanas.":
        "Ninguna ciudad tuya está en su radio de encuentro ("+
        colonyWarRangeDeg()+"°): no atacan.")+
      " Mientras tanto la colonia crece y se repara, y la paz "+
      "sigue siendo posible con reparaciones.";
  }else if(ctx==="refuerzos"){
    q="«Más colonos, más blindaje. Este mundo sigue siendo nuestro.»";
    fx="Tu llamada reforzó la colonia: población e integridad han "+
      "subido. Para echarlos, declara la guerra —en espera hasta "+
      "que una ciudad tuya se acerque—; para convivir, haz las "+
      "paces.";
  }else if(ctx==="paz"){
    q="«Pacto sellado. Que tus ciudades prosperen: comerciamos y "+
      "nos defendemos juntos.»";
    fx="En <strong>paz</strong>: comercio de fondos y materiales, "+
      "peregrinos que dejan fe y guarnición aliada en las "+
      "invasiones. Las naves que quedan patrullan y escanean "+
      "<strong>todo tu planeta</strong> sin que les des órdenes: "+
      "detectan quién es hostil y cada ciudad decide sola si se "+
      "les une. Romper la paz es posible… y se paga en moral.";
  }else{
    q=peace?"«Comercio y defensa mutua. Así se vive entre vecinos.»":
      "«Seguimos aquí, dios menor. Tributo, paz o guerra: elige.»";
    fx=peace?
      "En <strong>paz</strong> con la colonia: comercio activo y "+
      "guarnición aliada.":
      (cityCount>0?
        "Ocupación: cobran <strong>tributo</strong> de fondos y fe. "+
        "La paz sale gratis si tu defensa impone respeto. La "+
        "guerra solo se pelea si una ciudad tuya entra en su "+
        "radio de "+colonyWarRangeDeg()+"°.":
        "Aún no tienes ciudades: no cobran tributo, pero la colonia "+
        "crece. Siembra vida y decide: paz, o guerra en espera "+
        "hasta que tus ciudades se acerquen.");
  }
  if(quote) quote.textContent=q;
  if(effect) effect.innerHTML=fx;
  if(peaceBtn){
    peaceBtn.hidden=peace;
    peaceBtn.textContent=cost.respect?"Hacer las paces (gratis)":
      cost.creative?"Hacer las paces":
      "Hacer las paces · "+fmt(cost.funds)+" fondos, "+
        fmt(cost.mats)+" mat., "+cost.faith+" fe";
  }
  if(warBtn)
    warBtn.textContent=peace?"Romper la paz y luchar":
      war?"Guerra en espera · ver estado":"Declarar la guerra";
  if(acceptBtn){
    acceptBtn.hidden=peace||war||cityCount===0||ctx==="colonizada";
    acceptBtn.textContent="Pagar tributo";
  }
  el.hidden=false;
}
var _colonyPeaceBtn=colonyCardEl("colonyPeace");
if(_colonyPeaceBtn)
  _colonyPeaceBtn.addEventListener("click",function(){
    colonyMakePeace();
  });
var _colonyWarBtn=colonyCardEl("colonyWar");
if(_colonyWarBtn)
  _colonyWarBtn.addEventListener("click",function(){
    colonyDeclareWar();
  });
var _colonyAcceptBtn=colonyCardEl("colonyAccept");
if(_colonyAcceptBtn)
  _colonyAcceptBtn.addEventListener("click",function(){
    colonySubmit();
  });
var _colonyViewBtn=colonyCardEl("colonyView");
if(_colonyViewBtn)
  _colonyViewBtn.addEventListener("click",function(){
    var col=colonyState();
    if(col&&typeof focusOn==="function") focusOn(col.lat,col.lon,1.3);
  });
var _colonyCollapseBtn=colonyCardEl("colonyCollapse");
if(_colonyCollapseBtn)
  _colonyCollapseBtn.addEventListener("click",function(){
    colonyCardHide();
    if(typeof toast==="function")
      toast("La colonia sigue ahí: decide desde Evolución cuando quieras.");
  });
/* La píldora de colonización también se abre y cierra al tocarla */
var _colonyToggleBtn=document.getElementById("battleToggle");
if(_colonyToggleBtn)
  _colonyToggleBtn.addEventListener("click",function(){
    if(!_colonizing) return;
    var el=document.getElementById("battleHud");
    if(el) el.classList.toggle("expanded");
    _colonizing.hudUntil=el&&el.classList.contains("expanded")?
      performance.now()+8000:0;
  });

/* ---------- Panel en Evolución: la colonia a la vista ---------- */
var _colonyPanelBase=(typeof invasionRenderPanel==="function")?
  invasionRenderPanel:null;
if(_colonyPanelBase){
  invasionRenderPanel=function(force){
    _colonyPanelBase(force);
    var box=document.getElementById("invasionPanel");
    var col=colonyState();
    if(!box||!col) return;
    if(box.querySelector(".colony-panel")) return;
    var peace=col.relation==="paz";
    var war=col.relation==="guerra";
    var cost=colonyPeaceCost(col);
    var cityCount=(typeof cities!=="undefined")?cities.length:0;
    var nearCity=colonyNearestCity(col);
    var div=document.createElement("div");
    div.className="colony-panel";
    div.innerHTML=
      '<h3>'+col.name+'</h3>'+
      '<p>Tu planeta está <strong>'+(peace?"en paz con la colonia":
        war?"en guerra con la colonia (en espera)":"colonizado")+
      '</strong> desde el año '+col.year+
      ': población <strong>'+fmt(Math.round(col.pop))+'</strong>, '+
      'integridad <strong>'+Math.round(col.integrity)+'%</strong>, '+
      'fuerza de guarnición <strong>'+fmt(colonyPower(col))+'</strong> '+
      '(tu defensa: <strong>'+
      fmt(typeof defensePower==="function"?defensePower():0)+
      '</strong>). '+
      (peace?
        'Comercia contigo, su guarnición te defiende en las '+
        'invasiones vecinas y las naves que quedan patrullan y '+
        'escanean todo tu planeta de forma autónoma (informe '+
        'abajo).':
        war?
        'La guerra está <strong>en espera</strong>: la guarnición '+
        'guarda su enclave y no ataca ciudades lejanas ni un '+
        'planeta vacío. Solo habrá batalla si una ciudad tuya '+
        'entra en su radio de encuentro de <strong>'+
        colonyWarRangeDeg()+'°</strong> y sus patrullas la '+
        'encuentran. '+
        (cityCount===0?
          'Aún no tienes ciudades: empezarán a vigilar cuando '+
          'crees la primera.':
          nearCity?
          'Tu ciudad más cercana, <strong>'+nearCity.city.name+
          '</strong>, está a <strong>'+colonyDeg(nearCity.dist)+
          '°</strong>.':
          '')+
        ' Mientras tanto la colonia crece; la paz lleva '+
        'reparaciones.':
        cityCount>0?
        'Cobra tributo de fondos y fe mientras dure la ocupación. '+
        'La paz sale gratis si tu defensa impone respeto; si no, '+
        'piden un regalo.':
        'Aún no tienes ciudades, así que no cobra tributo, pero '+
        'crece y se repara con el tiempo. Si les declaras la '+
        'guerra ahora, quedará en espera hasta que tus ciudades '+
        'se acerquen a su radio de '+colonyWarRangeDeg()+'°.')+
      '</p>'+
      (peace?"":'<button type="button" class="invest-btn" '+
        'id="colonyPeaceBtn"><span class="i-head"><span>'+
        'Hacer las paces</span><span class="i-cost">'+
        (cost.respect?"gratis: te respetan":cost.creative?"gratis":
          fmt(cost.funds)+" fondos · "+fmt(cost.mats)+" mat. · "+
          cost.faith+" fe")+
        '</span></span><span class="i-desc">Comercio, peregrinos '+
        'que dejan fe y guarnición aliada contra otros invasores.'+
        '</span></button>')+
      '<button type="button" class="invest-btn" id="colonyWarBtn">'+
      '<span class="i-head"><span>'+
      (peace?"Romper la paz y luchar":
        war?"Guerra en espera · ver estado":"Declarar la guerra")+
      '</span><span class="i-cost">'+
      (war?"sin batalla hasta el encuentro":
        "solo si una ciudad se acerca")+'</span></span>'+
      '<span class="i-desc">'+
      (war?
        'No atacarán hasta que una ciudad tuya entre en su radio '+
        'de '+colonyWarRangeDeg()+'° y sus patrullas la encuentren. '+
        'Entonces: batalla de 5 minutos solo contra las ciudades '+
        'cercanas.':
        'Declararla no desata la batalla al instante: queda en '+
        'espera y solo atacan si una ciudad tuya entra en su radio '+
        'de encuentro de '+colonyWarRangeDeg()+'°. Si ganas ese '+
        'encuentro, la colonia cae; si pierdes, el rayo principal '+
        'arrasa solo las ciudades cercanas y se expanden.')+
      '</span></button>'+
      '<button type="button" class="invest-btn" id="colonyViewBtn">'+
      '<span class="i-head"><span>Ver la colonia</span></span>'+
      '<span class="i-desc">Vuela hasta su enclave sobre tu mundo.'+
      '</span></button>';
    box.appendChild(div);
    var pb=document.getElementById("colonyPeaceBtn");
    if(pb) pb.addEventListener("click",function(){
      colonyMakePeace(); invasionRenderPanel(true);
    });
    var wb=document.getElementById("colonyWarBtn");
    if(wb) wb.addEventListener("click",function(){
      colonyDeclareWar();
    });
    var vb=document.getElementById("colonyViewBtn");
    if(vb) vb.addEventListener("click",function(){
      var c=colonyState();
      if(c&&typeof focusOn==="function") focusOn(c.lat,c.lon,1.3);
    });
  };
}
var _colonyPanelTimer=setInterval(function(){
  if(colonyState()&&typeof paneVisible==="function"&&
     paneVisible("evolucion"))
    invasionRenderPanel(true);
},3600);

/* ---------- Enganches con la batalla y tus poderes ---------- */
/* Victoria en la guerra contra la colonia: el enclave cae */
var _colonyVictoryBase=(typeof battleFinishVictory==="function")?
  battleFinishVictory:null;
if(_colonyVictoryBase){
  battleFinishVictory=function(){
    var alert=_battle?_battle.alert:null;
    _colonyVictoryBase();
    if(alert&&alert.colonyWar){
      var site=colonyDestroyed("guerra");
      var s=invasionState();
      s.liberations=(s.liberations||0)+1;
      var prog=(typeof ensureProgram==="function")?ensureProgram():null;
      if(prog){ prog.funds+=320; prog.materials+=240; }
      if(typeof gainFaith==="function") gainFaith(70);
      if(typeof sysLog==="function")
        sysLog("<strong>¡Colonia destruida!</strong> "+
          (site?site.name:"El enclave")+" cae en un cráter humeante y "+
          "tu planeta vuelve a ser solo tuyo. Botín extra: +320 "+
          "fondos, +240 materiales y +70 de fe.");
      if(typeof toast==="function")
        toast("✓ Colonia destruida. Tu mundo vuelve a ser tuyo.");
      colonyCardHide();
    }
  };
}
/* Derrota: el rayo principal arrasa y la colonia se expande */
var _colonyDepartBase=(typeof battleDepartStart==="function")?
  battleDepartStart:null;
if(_colonyDepartBase){
  battleDepartStart=function(){
    var alert=_battle?_battle.alert:null;
    _colonyDepartBase();
    if(alert&&alert.colonyWar){
      var col=colonyState();
      if(!col&&alert.recolonize&&alert.colonySite){
        var s=invasionState();
        s.colony={lat:alert.colonySite.lat,lon:alert.colonySite.lon,
          name:alert.colonySite.name,
          year:Math.floor(typeof yearFloat!=="undefined"?yearFloat:0)+1,
          pop:Math.round((alert.colonySite.pop||420)*1.3),
          integrity:100,relation:"ocupacion",demanded:true,
          peaceOffered:false,greetedCity:false};
        col=s.colony;
        colonyPrepareGround({lat:col.lat,lon:col.lon,island:false});
      }
      if(col){
        col.integrity=100;
        col.pop=Math.round(col.pop*1.2+150);
        /* Ganaron el encuentro: imponen de nuevo la ocupación.
           Las ciudades lejanas, fuera del radio, sobreviven. */
        col.relation="ocupacion";
        col.warSince=null; col.warnedCity=null;
        col.demanded=(typeof cities!=="undefined"&&cities.length>0);
        col.peaceOffered=false;
        _colonySig="";
        var left=(typeof cities!=="undefined")?cities.length:0;
        if(typeof sysLog==="function")
          sysLog("<strong>La colonia se expande sobre las ruinas.</strong> "+
            col.name+" reconstruye su enclave más grande (población "+
            fmt(col.pop)+") e impone de nuevo la ocupación. "+
            (left?
              "Tus "+left+" ciudad(es) lejanas, fuera de su radio, "+
              "sobreviven: volverá el tributo… o la revancha cuando "+
              "te acerques otra vez.":
              "Cuando tu civilización renazca, volverá el tributo… "+
              "o la revancha."));
      }
    }
  };
}
/* En paz, su guarnición dispara contigo contra otros invasores */
var _colonyDpsBase=(typeof battleComputeDps==="function")?
  battleComputeDps:null;
if(_colonyDpsBase){
  battleComputeDps=function(){
    _colonyDpsBase();
    var col=colonyState();
    if(col&&col.relation==="paz"&&_battle&&
       !_battle.alert.colonyWar&&_battle.dps>0){
      _battle.dps*=1.25;
      _battle.eta=(_battle.hpMax-_battle.damage)/_battle.dps;
    }
  };
}
/* Tus desastres también dañan la colonia: integridad real.
   Arrasarla con poderes trae la respuesta de la guarnición. */
var _colonyDamageBase=(typeof damageCities==="function")?
  damageCities:null;
if(_colonyDamageBase){
  damageCities=function(lat,lon,radius,fraction){
    _colonyDamageBase(lat,lon,radius,fraction);
    var col=colonyState();
    if(!col||typeof angDist!=="function") return;
    /* Solo desastres de verdad (meteorito, volcán, terremoto,
       tsunami): el fuego ambiental o una tormenta no arañan
       una colonia blindada */
    if(fraction<0.08) return;
    if(angDist(lat,lon,col.lat,col.lon)>=radius) return;
    var dmg=fraction*130;
    col.integrity=clamp(col.integrity-dmg,0,130);
    col.pop=Math.max(40,col.pop*(1-fraction*0.7));
    if(typeof battleEnsureFx==="function"&&battleEnsureFx()&&
       typeof fleetPos==="function"&&typeof battleExplosion==="function"){
      var sr=(typeof surfRadius==="function")?
        surfRadius(col.lat,col.lon):1;
      battleExplosion(fleetPos(col.lat,col.lon,sr+0.012),fraction>0.3);
    }
    if(col.integrity<=0){
      var wasPeace=col.relation==="paz";
      var nearCity=colonyNearestCity(col);
      var site=colonyDestroyed("poderes");
      var prog=(typeof ensureProgram==="function")?ensureProgram():null;
      if(nearCity&&nearCity.dist<=COLONY_WAR_RANGE&&
         prog&&!prog.alert&&typeof invasionLaunch==="function"){
        /* Hay una ciudad cerca: se encuentran y responden ya */
        if(typeof sysLog==="function")
          sysLog("<strong>¡Has arrasado "+(site?site.name:"la colonia")+
            " con tus poderes!</strong> "+
            (wasPeace?"La traición no quedará sin respuesta: ":"")+
            "Tu ciudad "+nearCity.city.name+" está dentro de su "+
            "radio: la guarnición llama a la insignia y viene la "+
            "guerra.");
        var ok=invasionLaunch(null,{destroyer:true,
          invoked:typeof isCreative==="function"&&isCreative(),
          colonyWar:true,recolonize:true,
          lat:site?site.lat:lat,lon:site?site.lon:lon,
          portalLat:nearCity.city.lat,
          portalLon:nearCity.city.lon,
          encounterCity:nearCity.city.name,
          encounterLat:nearCity.city.lat,
          encounterLon:nearCity.city.lon});
        if(ok&&prog.alert) prog.alert.colonySite=site;
      }else{
        /* Sin ciudades cerca no hay batalla contra nadie —y
           jamás contra sus propias ruinas—: volverán a
           colonizar el sitio reforzados y en guerra. */
        if(prog&&site)
          invasionState().colonyReturn={lat:site.lat,lon:site.lon,
            name:site.name,pop:Math.round((site.pop||420)*1.25+120),
            at:prog.clock+180};
        if(typeof sysLog==="function")
          sysLog("<strong>¡Has arrasado "+(site?site.name:"la colonia")+
            " con tus poderes!</strong> "+
            (wasPeace?"La traición no quedará sin respuesta. ":"")+
            "Pero no hay ninguna ciudad tuya dentro de su radio de "+
            "encuentro ("+colonyWarRangeDeg()+"°), así que no hay "+
            "batalla: la guarnición se retira… y volverá a "+
            "colonizar el sitio reforzada y en guerra. Solo "+
            "atacará si tus ciudades se acercan.");
        if(typeof toast==="function")
          toast("💥 Colonia arrasada. Sin ciudades cerca no hay "+
            "batalla: volverán reforzados y en guerra.");
      }
      colonyCardHide();
    }else if(performance.now()-_colonyHitLogAt>9000){
      _colonyHitLogAt=performance.now();
      if(typeof toast==="function")
        toast("💥 "+col.name+" dañada: integridad "+
          Math.round(col.integrity)+"%. Su guarnición toma nota.");
      if(typeof logEvent==="function")
        logEvent("Tus poderes dañan "+col.name+" (integridad "+
          Math.round(col.integrity)+"%).","bad");
    }
    _invasionPanelSig="";
  };
}

/* ---------- Bucle ---------- */
function colonyUpdate(dt){
  dt=clamp(dt||0.016,0,0.05);
  colonizeUpdate(dt);
  colonyTick(dt);
  colonyRenderUpdate(dt);
}
var _colonyRenderBase=(typeof renderThree==="function")?renderThree:null;
if(_colonyRenderBase){
  renderThree=function(dt){
    colonyUpdate(dt);
    return _colonyRenderBase(dt);
  };
}
/* Respaldo sin 3D: si el CDN de Three.js no cargó, renderThree
   nunca corre y la colonización quedaría colgada para siempre.
   Este latido avanza la lógica (aterrizaje, cráteres, colonia,
   tarjeta) aunque no haya nada que dibujar. */
var _colonyFallbackTimer=setInterval(function(){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready)
    colonyUpdate(0.05);
},50);
