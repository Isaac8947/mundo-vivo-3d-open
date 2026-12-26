/* ============================================================
 * Mundo Vivo 3D · 33 · La patrulla aliada
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20): «Cuando se hacen las pases
 * con los aliens, las naves que quedan pueden patrullar
 * todo el planeta incluso escanearlo, y así detectar quién
 * es hostil y si las ciudades se les quieren unir o no eso
 * es autónomo de ellos».
 *
 * Al hacer las paces con la colonia del Destructor (mv-30)
 * las naves que quedan —la guarnición— dejan de guardar
 * solo su enclave y patrullan TODO tu planeta, sin que les
 * des órdenes: es autónomo de ellos.
 *
 *  - PATRULLA GLOBAL: platillos y cazas semi-realistas
 *    (mv-27) recorren el planeta entero por rutas propias,
 *    de ciudad en ciudad y por franjas de latitud hasta
 *    completar el barrido (cobertura % en Evolución).
 *  - ESCANEO VISIBLE: al llegar a un punto se detienen,
 *    bajan un cono de escaneo cian y un anillo se expande
 *    sobre el suelo. Escanean ciudades y también terreno
 *    vacío: nadie se les escapa.
 *  - DETECTAN HOSTILES: una ciudad cuya nación está en
 *    guerra o es muy agresiva queda marcada como hostil
 *    vigilada; si una flota enemiga viene, la patrulla la
 *    detecta, se concentra sobre tu ciudad mayor y suma
 *    fuego a tu defensa (sobre el +25 % de mv-30).
 *  - CADA CIUDAD DECIDE SOLA si se les une: felicidad,
 *    prosperidad, cultura (cooperación/comercio/agresión),
 *    guerras, distancia a la colonia, defensa propia,
 *    tecnología y lealtad a El Primero pesan en su voto.
 *    Unirse es un pacto político —protección, comercio,
 *    preparación defensiva y difusión tecnológica—, no un
 *    cambio de fe: su fe sigue siendo tuya, porque la fe
 *    alienígena no reabre el Umbral (canon). La que no
 *    quiere queda independiente y se le respeta; con el
 *    tiempo la patrulla vuelve a escanearla y puede
 *    cambiar de opinión si su mundo cambia. Tú no ordenas
 *    nada: solo miras el informe en Evolución.
 *
 * Si rompes la paz, la patrulla global se retira a guardar
 * el enclave (mv-30) y los pactos quedan suspendidos.
 * Estado en guideState.invasions.patrol y en cada ciudad
 * (city.alienPatrol), viaja en el guardado. Se engancha
 * envolviendo renderThree (tras mv-30), battleComputeDps
 * e invasionRenderPanel. Mapa: docs/06-espacio-e-invasiones.md
 * ============================================================ */
"use strict";

var _patrolGroup=null;     /* naves patrulla 3D (global) */
var _patrolShips=[];       /* rutas y estado de cada nave */
var _patrolLabel=null;     /* rótulo de la nave guía */
var _patrolClock=0;        /* reloj propio de la patrulla (s) */
var _patrolReports=[];     /* avisos por resumir en un toast */
var _patrolReportAt=0;     /* último toast de informe */
var _patrolAlertKey="";    /* flota hostil ya detectada */

function patrolState(){
  var s=(typeof invasionState==="function")?invasionState():null;
  if(!s) return null;
  if(!s.patrol||typeof s.patrol!=="object")
    s.patrol={scans:0,sweeps:0,cells:[],announced:false,
      lastReport:""};
  if(!Array.isArray(s.patrol.cells)) s.patrol.cells=[];
  return s.patrol;
}
function patrolActive(){
  var col=(typeof colonyState==="function")?colonyState():null;
  return !!(col&&col.relation==="paz"&&
    (typeof colonyOnHome!=="function"||colonyOnHome()));
}
function patrolCityList(){
  return (typeof cities!=="undefined"&&Array.isArray(cities))?
    cities:[];
}
function patrolCounts(){
  var out={unidas:0,independientes:0,hostiles:0,sinEscanear:0,
    total:0};
  patrolCityList().forEach(function(c){
    out.total++;
    var p=c.alienPatrol;
    if(!p||!p.status){ out.sinEscanear++; return; }
    if(p.status==="unida") out.unidas++;
    else if(p.hostile) out.hostiles++;
    else out.independientes++;
  });
  return out;
}
/* Cobertura del barrido: 6 franjas de latitud × 12 de
   longitud = 72 celdas; escaneadas todas, empieza otro. */
function patrolCellKey(lat,lon){
  var band=clamp(Math.floor((lat+1.35)/2.7*6),0,5);
  var seg=clamp(Math.floor((wrapLon(lon)+Math.PI)/
    (Math.PI*2)*12),0,11);
  return band+":"+seg;
}
function patrolCoverage(){
  var st=patrolState();
  if(!st) return 0;
  return Math.round(clamp(st.cells.length/72,0,1)*100);
}
function patrolMarkCell(lat,lon){
  var st=patrolState();
  if(!st) return;
  var key=patrolCellKey(lat,lon);
  if(st.cells.indexOf(key)>=0) return;
  st.cells.push(key);
  if(st.cells.length>=72){
    st.cells=[];
    st.sweeps=(st.sweeps||0)+1;
    var n=patrolCounts();
    st.lastReport="Barrido completo del planeta: "+
      n.unidas+" ciudad(es) unidas al pacto, "+
      n.independientes+" independientes, "+n.hostiles+
      " hostiles vigiladas.";
    if(typeof sysLog==="function")
      sysLog("<strong>🛰 Barrido planetario completo.</strong> "+
        "La patrulla aliada ha escaneado todo tu mundo: "+
        st.lastReport+" Empieza un nuevo barrido.");
    _patrolReports.push("🛰 Barrido completo: "+n.unidas+
      " unidas, "+n.hostiles+" hostiles vigiladas");
    _invasionPanelSig="";
  }
}

/* ---------- El voto de cada ciudad: autónomo ----------
   Nadie le ordena nada, ni tú ni los aliens: la patrulla
   escanea y la ciudad decide según su vida real. */
function patrolScanCity(city){
  var col=(typeof colonyState==="function")?colonyState():null;
  if(!city||!col) return null;
  var tribe=(typeof tribes!=="undefined")?tribes[city.tribe]:null;
  var culture=(tribe&&tribe.culture)||
    {aggression:0.5,cooperation:0.5,curiosity:0.5,trade:0.5};
  var atWar=tribe&&tribe.atWar?tribe.atWar.length:0;
  var dist=(typeof angDist==="function")?
    angDist(city.lat,city.lon,col.lat,col.lon):1.5;
  var defScore=50;
  if(typeof cityDefenseState==="function"){
    var ds=cityDefenseState(city);
    if(ds) defScore=ds.score;
  }
  var factors=[];
  function add(delta,text){ factors.push({delta:delta,text:text});
    return delta; }
  var score=46;
  score+=add((city.happiness-0.6)*22,
    city.happiness>=0.6?"su gente vive contenta y confía":
      "su gente está descontenta y desconfía");
  score+=add(((city.prosperity||0.45)-0.45)*18,
    (city.prosperity||0.45)>=0.45?
      "quiere comerciar con las estrellas":
      "teme que el pacto la empobrezca");
  score+=add((culture.cooperation-0.5)*32,
    culture.cooperation>=0.5?"su cultura es cooperadora":
      "su cultura es cerrada y recelosa");
  score+=add(((culture.trade||0.5)-0.5)*14,
    (culture.trade||0.5)>=0.5?"ama el comercio":"no fía del comercio");
  score+=add(((culture.curiosity||0.5)-0.5)*16,
    (culture.curiosity||0.5)>=0.5?
      "la curiosidad por los aliens la mueve":
      "lo desconocido le da miedo");
  score+=add((0.5-culture.aggression)*26,
    culture.aggression<0.5?"es un pueblo pacífico":
      "es un pueblo agresivo que no acepta protectores");
  if(atWar) score+=add(14,
    "está en guerra y busca un escudo sobre su cielo");
  if(tribe&&tribe.policy==="comercio")
    score+=add(8,"su gobierno apuesta por comerciar");
  if(tribe&&tribe.policy==="militar")
    score+=add(-8,"su gobierno militar no quiere tutores");
  score+=add(clamp(14-dist*10,-12,14),
    dist<0.7?"la colonia le queda cerca y la conoce":
      "la colonia le queda lejos y le es ajena");
  if(defScore<40) score+=add(10,
    "su defensa es débil y quiere protección");
  if(defScore>75) score+=add(-8,
    "se defiende sola y está orgullosa de ello");
  var stability=tribe?(tribe.stability||0.7):0.7;
  if(stability<0.4) score+=add(6,"busca orden en medio del caos");
  if(stability>0.8) score+=add(-4,"su orden interno le basta");
  if(city.tech<30) score+=add(4,"los aliens le parecen dioses menores");
  if(city.tech>80) score+=add(-6,"su tecnología la hace autosuficiente");
  score+=add(clamp((typeof colonyPower==="function"?
    colonyPower(col):0)/600,0,10),
    "respeta la fuerza de la guarnición");
  var veneration=tribe?(tribe.veneration||0):0;
  if(veneration>0.25) score+=add(-veneration*10,
    "su lealtad a El Primero la hace independiente");
  score+=(hash2(city.seed||7,city.tribe*3.7)-0.5)*14;
  score=Math.round(clamp(score,0,100));
  var hostile=atWar>0||culture.aggression>0.70;
  var prev=city.alienPatrol;
  var status=score>=55?"unida":
    (score<42&&(culture.aggression>0.58||atWar>0))?"hostil":
    "independiente";
  if(prev&&prev.status==="unida"&&score>=32) status="unida";
  /* La razón que se cuenta es la que empujó la decisión:
     la mayor a favor si se une, la mayor en contra si no */
  factors.sort(function(a,b){
    return status==="unida"?b.delta-a.delta:a.delta-b.delta;
  });
  var reason=factors.length?factors[0].text:"decidió en consejo";
  city.alienPatrol={status:status,hostile:hostile,score:score,
    reason:reason,at:_patrolClock,
    scans:((prev&&prev.scans)||0)+1};
  var st=patrolState();
  if(st) st.scans=(st.scans||0)+1;
  patrolMarkCell(city.lat,city.lon);
  /* Solo se anuncia cuando la decisión cambia o es nueva:
     la patrulla no inunda la pantalla en cada barrido */
  var changed=!prev||prev.status!==status||
    (!!prev.hostile!==hostile&&status!=="unida");
  if(changed){
    var tribeName=tribe?tribe.name:"su nación";
    if(status==="unida"){
      if(typeof logEvent==="function")
        logEvent("🛰 "+city.name+" se une al pacto con "+col.name+
          " por decisión propia: "+reason+".","major");
      _patrolReports.push("🤝 "+city.name+
        " se une a los aliens por decisión propia");
    }else if(status==="hostil"){
      if(typeof logEvent==="function")
        logEvent("🛰 La patrulla marca "+city.name+" ("+tribeName+
          ") como hostil vigilada: "+reason+".","bad");
      _patrolReports.push("⚠ "+city.name+
        " queda marcada hostil y vigilada");
    }else if(prev&&prev.status==="unida"){
      if(typeof logEvent==="function")
        logEvent("🛰 "+city.name+" se retira del pacto con "+
          col.name+": "+reason+".","bad");
      _patrolReports.push(city.name+" se retira del pacto alienígena");
    }else{
      if(typeof logEvent==="function")
        logEvent("🛰 "+city.name+" decide no unirse a "+col.name+
          " y queda independiente: "+reason+".");
    }
    if(st) st.lastReport=city.name+": "+
      (status==="unida"?"se une al pacto":
       status==="hostil"?"hostil vigilada":"independiente")+
      " ("+reason+").";
    _invasionPanelSig="";
  }
  return city.alienPatrol;
}
function patrolCityNeedsScan(city){
  var p=city.alienPatrol;
  if(!p||!p.status) return true;
  var wait=p.status==="unida"?600:p.status==="hostil"?240:180;
  return _patrolClock-(p.at||0)>=wait;
}

/* ---------- Rutas autónomas por todo el planeta ---------- */
function patrolClaimed(city,except){
  return _patrolShips.some(function(sh){
    return sh!==except&&sh.targetCity===city&&
      sh.phase!=="escaneo";
  });
}
function patrolChooseWaypoint(ship){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  /* Flota hostil detectada: se concentran a defender */
  if(prog&&prog.alert&&!prog.alert.colonyWar){
    var list=patrolCityList().slice().sort(function(a,b){
      return (b.pop||0)-(a.pop||0);
    });
    var guard=list[0]||colonyState();
    if(guard) return {lat:guard.lat+rand(-0.09,0.09),
      lon:wrapLon(guard.lon+rand(-0.09,0.09)),city:null,
      defend:true};
  }
  /* Primero las ciudades sin escanear o con voto caducado,
     la más cercana a cada nave: así se reparten el planeta */
  var best=null,bestD=Infinity;
  /* Primero las nunca escaneadas; luego las de voto caducado */
  [true,false].forEach(function(fresh){
    if(best) return;
    patrolCityList().forEach(function(c){
      if(!patrolCityNeedsScan(c)||patrolClaimed(c,ship)) return;
      if(fresh&&c.alienPatrol&&c.alienPatrol.status) return;
      var d=(typeof angDist==="function")?
        angDist(ship.lat,ship.lon,c.lat,c.lon):1;
      if(d<bestD){ bestD=d; best=c; }
    });
  });
  if(best) return {lat:best.lat,lon:best.lon,city:best};
  /* Sin ciudades pendientes: barrido por franjas, celdas
     sin escanear primero, hasta cubrir el planeta entero */
  var st=patrolState();
  for(var tries=0;tries<24;tries++){
    var lat=rand(-1.28,1.28),lon=rand(-Math.PI,Math.PI);
    if(!st||st.cells.indexOf(patrolCellKey(lat,lon))<0)
      return {lat:lat,lon:lon,city:null};
  }
  return {lat:rand(-1.28,1.28),lon:rand(-Math.PI,Math.PI),
    city:null};
}
function patrolSendShip(ship,wp){
  ship.fromLat=ship.lat; ship.fromLon=ship.lon;
  ship.toLat=clamp(wp.lat,-1.42,1.42);
  ship.toLon=wrapLon(wp.lon);
  ship.targetCity=wp.city||null;
  ship.defend=!!wp.defend;
  var dist=(typeof angDist==="function")?
    angDist(ship.fromLat,ship.fromLon,ship.toLat,ship.toLon):1;
  ship.dur=Math.max(2.5,dist/ship.speed);
  ship.t=0;
  ship.phase="viaje";
}
function patrolShipArrive(ship){
  ship.phase="escaneo";
  ship.scanT=ship.kind==="saucer"?4.2:2.6;
  if(ship.defend) ship.scanT=6;
  patrolMarkCell(ship.lat,ship.lon);
  if(ship.targetCity&&
     patrolCityList().indexOf(ship.targetCity)>=0)
    patrolScanCity(ship.targetCity);
  ship.targetCity=null;
}
function patrolLerpLatLon(aLat,aLon,bLat,bLon,p){
  var a=dirFromLatLon(aLat,aLon),b=dirFromLatLon(bLat,bLon);
  var dot=clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1);
  var ang=Math.acos(dot);
  if(ang<0.0001) return {lat:bLat,lon:bLon};
  var s=Math.sin(ang);
  var wa=Math.sin((1-p)*ang)/s,wb=Math.sin(p*ang)/s;
  var x=a[0]*wa+b[0]*wb,y=a[1]*wa+b[1]*wb,z=a[2]*wa+b[2]*wb;
  return {lat:Math.asin(clamp(y,-1,1)),lon:Math.atan2(-z,x)};
}

/* ---------- Las naves que quedan, en 3D ---------- */
function patrolBuildShips(){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready||!three.globe||_patrolGroup) return;
  var col=colonyState();
  if(!col) return;
  /* Si la patrulla corría en lógica sin 3D, sus naves
     virtuales ceden el sitio a las de verdad */
  _patrolShips=_patrolShips.filter(function(sh){ return !!sh.obj; });
  var tier=(typeof effectiveTier==="function")?effectiveTier():2;
  var saucers=tier<=0?2:3;
  var darts=tier<=0?2:tier===1?3:4;
  _patrolGroup=new THREE.Group();
  _patrolGroup.frustumCulled=false;
  three.globe.add(_patrolGroup);
  var M=(typeof fleetMats==="function")?fleetMats():null;
  function addShip(kind,i){
    var obj=kind==="saucer"?
      (typeof buildSaucer==="function"?buildSaucer(true):
        new THREE.Group()):
      (typeof buildDart==="function"?buildDart():
        new THREE.Group());
    obj.scale.setScalar(kind==="saucer"?0.020:0.013);
    _patrolGroup.add(obj);
    var beam=null,ring=null;
    if(M){
      beam=new THREE.Mesh(
        new THREE.CylinderGeometry(0.16,1,1,18,1,true),
        M.tractor.clone());
      beam.userData.thick=kind==="saucer"?0.050:0.024;
      beam.visible=false; beam.frustumCulled=false;
      _patrolGroup.add(beam);
      ring=new THREE.Mesh(
        new THREE.TorusGeometry(1,0.014,6,44),
        new THREE.MeshBasicMaterial({color:0x53e6ff,
          transparent:true,opacity:0,
          blending:THREE.AdditiveBlending,depthWrite:false}));
      ring.visible=false; ring.frustumCulled=false;
      ring.renderOrder=6;
      _patrolGroup.add(ring);
    }
    var ship={obj:obj,beam:beam,ring:ring,kind:kind,
      lat:col.lat+rand(-0.05,0.05),lon:col.lon+rand(-0.05,0.05),
      fromLat:col.lat,fromLon:col.lon,toLat:col.lat,toLon:col.lon,
      alt:kind==="saucer"?0.13+rand(0,0.04):0.08+rand(0,0.035),
      speed:kind==="saucer"?0.055:0.095,
      t:0,dur:3,phase:"espera",scanT:rand(0.5,2.5)+i*1.4,
      targetCity:null,defend:false,phaseSeed:rand(0,6.28)};
    _patrolShips.push(ship);
    return ship;
  }
  for(var i=0;i<saucers;i++) addShip("saucer",i);
  for(var j=0;j<darts;j++) addShip("dart",j);
  /* Rótulo de la nave guía: que se sepa quién patrulla */
  var canvas=document.createElement("canvas");
  canvas.width=512; canvas.height=112;
  var g=canvas.getContext("2d");
  g.fillStyle="rgba(4,26,34,0.80)";
  g.strokeStyle="#53e6ff"; g.lineWidth=5;
  g.beginPath();
  if(g.roundRect) g.roundRect(6,10,500,92,30);
  else g.rect(6,10,500,92);
  g.fill(); g.stroke();
  g.textAlign="center";
  g.fillStyle="#dff6ff";
  g.font="800 42px Outfit, sans-serif";
  g.fillText("🛰 PATRULLA ALIADA",256,72);
  var tex=new THREE.CanvasTexture(canvas);
  tex.encoding=THREE.sRGBEncoding;
  _patrolLabel=new THREE.Sprite(new THREE.SpriteMaterial({
    map:tex,transparent:true,depthWrite:false,opacity:0.92}));
  _patrolLabel.renderOrder=11;
  _patrolLabel.scale.set(0.075,0.075*112/512,1);
  _patrolGroup.add(_patrolLabel);
}
function patrolDisposeShips(){
  if(_patrolGroup){
    if(_patrolGroup.parent)
      _patrolGroup.parent.remove(_patrolGroup);
    _patrolGroup.traverse(function(o){
      if(o.geometry) o.geometry.dispose();
      if(o.material&&o.material.map) o.material.map.dispose();
    });
  }
  _patrolGroup=null;
  _patrolShips=[];
  _patrolLabel=null;
}
function patrolRenderShips(dt){
  if(!_patrolGroup) return;
  var t=(typeof _fleetTime!=="undefined")?_fleetTime:
    performance.now()/1000;
  _patrolShips.forEach(function(ship,i){
    if(!ship.obj) return;
    var sr=(typeof surfRadius==="function")?
      surfRadius(ship.lat,ship.lon):1;
    var bob=ship.phase==="escaneo"?
      Math.sin(t*1.7+ship.phaseSeed)*0.004:0;
    ship.obj.position.copy(
      fleetPos(ship.lat,ship.lon,sr+ship.alt+bob));
    fleetOrient(ship.obj,ship.lat,ship.lon,
      ship.kind==="saucer"?t*0.7+ship.phaseSeed:
        (typeof bearing==="function"?
          bearing(ship.fromLat,ship.fromLon,
            ship.toLat,ship.toLon):0));
    if(ship.obj.userData.tick)
      ship.obj.userData.tick(t+i*1.9);
    var scanning=ship.phase==="escaneo"&&!ship.defend;
    if(ship.beam){
      ship.beam.visible=scanning;
      if(scanning&&typeof fleetBeamBetween==="function"){
        var ground=fleetPos(ship.lat,ship.lon,sr+0.003);
        fleetBeamBetween(ship.beam,ship.obj.position,ground);
        ship.beam.material.opacity=
          0.13+Math.sin(t*5+ship.phaseSeed)*0.05;
      }
    }
    if(ship.ring){
      ship.ring.visible=scanning;
      if(scanning){
        var p=((t*0.55+ship.phaseSeed)%1);
        var rs=0.018+p*(ship.kind==="saucer"?0.075:0.045);
        ship.ring.position.copy(fleetPos(ship.lat,ship.lon,sr+0.004));
        fleetOrient(ship.ring,ship.lat,ship.lon,0);
        ship.ring.rotateX(Math.PI/2);
        ship.ring.scale.set(rs,rs,rs);
        ship.ring.material.opacity=0.75*(1-p);
      }
    }
  });
  if(_patrolLabel&&_patrolShips.length){
    var lead=_patrolShips[0];
    var lsr=(typeof surfRadius==="function")?
      surfRadius(lead.lat,lead.lon):1;
    _patrolLabel.position.copy(
      fleetPos(lead.lat,lead.lon,lsr+lead.alt+0.035));
  }
}

/* ---------- Efectos del pacto y detección de hostiles ---------- */
function patrolTick(dt){
  var col=colonyState();
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var joined=0;
  patrolCityList().forEach(function(c){
    var p=c.alienPatrol;
    if(!p||p.status!=="unida") return;
    joined++;
    /* Protección y comercio reales, sin tocar su fe */
    c.happiness=clamp(c.happiness+dt*0.0006,0.1,0.98);
    c.prosperity=clamp((c.prosperity||0.45)+dt*0.0004,0.03,1);
    if(c.tech<55) c.tech=clamp(c.tech+dt*0.002,0,55);
    if(typeof ensureCityDefense==="function"){
      var d=ensureCityDefense(c);
      if(d){
        d.readiness=clamp(d.readiness+dt*0.012,0,92);
        d.stockpile=clamp(d.stockpile+dt*0.0005,0,1);
      }
    }
  });
  if(prog&&joined){
    prog.funds+=dt*0.05*joined;
    prog.materials+=dt*0.03*joined;
  }
  /* Detectan la flota hostil antes de que caiga sobre ti */
  if(prog&&prog.alert&&!prog.alert.colonyWar){
    var key=prog.alert.fromName+":"+
      ((typeof invasionState==="function")?
        invasionState().launched:0);
    if(key!==_patrolAlertKey){
      _patrolAlertKey=key;
      if(typeof sysLog==="function")
        sysLog("<strong>🛰 La patrulla aliada detecta a los "+
          prog.alert.fromName+".</strong> Las naves que quedan "+
          "de "+col.name+" se concentran sobre tu ciudad mayor "+
          "y disparan contigo: nadie ataca este planeta sin "+
          "que ellos lo vean venir.");
      if(typeof toast==="function")
        toast("🛰 La patrulla aliada detectó la flota hostil y "+
          "se concentra a defenderte.");
    }
  }
}

/* ---------- Bucle ---------- */
function patrolUpdate(dt){
  dt=clamp(dt||0.016,0,0.05);
  var col=(typeof colonyState==="function")?colonyState():null;
  if(!col||col.relation!=="paz"){
    /* Sin paz no hay patrulla global: guardan su enclave */
    if(_patrolGroup) patrolDisposeShips();
    var st0=patrolState();
    if(st0) st0.announced=false;
    _patrolShips.forEach(function(sh){
      sh.targetCity=null;
      if(col){ sh.lat=col.lat; sh.lon=col.lon; }
    });
    return;
  }
  if(typeof started!=="undefined"&&!started) return;
  if(!patrolActive()){
    if(_patrolGroup) _patrolGroup.visible=false;
    return;
  }
  patrolBuildShips();
  if(_patrolGroup) _patrolGroup.visible=true;
  if(typeof paused!=="undefined"&&paused){
    patrolRenderShips(0);
    return;
  }
  _patrolClock+=dt;
  var st=patrolState();
  if(st&&!st.announced){
    st.announced=true;
    if(typeof sysLog==="function")
      sysLog("<strong>🛰 Patrulla aliada en marcha.</strong> "+
        "Hechas las paces, las naves que quedan de "+col.name+
        " patrullan todo tu planeta y lo escanean sin que les "+
        "des órdenes: detectarán quién es hostil y cada ciudad "+
        "decidirá sola si se les une o queda independiente. "+
        "El informe vive en <strong>Evolución</strong>.");
    if(typeof toast==="function")
      toast("🛰 Las naves que quedan patrullan y escanean todo "+
        "tu planeta. Cada ciudad decidirá sola si se les une.");
    _invasionPanelSig="";
  }
  /* Sin 3D (CDN caído) la patrulla sigue en lógica: las
     naves virtuales escanean y las ciudades deciden igual */
  if(!_patrolShips.length){
    var tier=(typeof effectiveTier==="function")?effectiveTier():2;
    var total=tier<=0?4:7;
    for(var vi=0;vi<total;vi++)
      _patrolShips.push({obj:null,beam:null,ring:null,
        kind:vi<3?"saucer":"dart",
        lat:col.lat,lon:col.lon,fromLat:col.lat,fromLon:col.lon,
        toLat:col.lat,toLon:col.lon,alt:0.12,
        speed:vi<3?0.055:0.095,t:0,dur:3,phase:"espera",
        scanT:1+vi*1.4,targetCity:null,defend:false,
        phaseSeed:vi});
  }
  _patrolShips.forEach(function(ship){
    if(ship.phase==="espera"){
      ship.scanT-=dt;
      if(ship.scanT<=0) patrolSendShip(ship,patrolChooseWaypoint(ship));
    }else if(ship.phase==="viaje"){
      ship.t+=dt;
      var p=clamp(ship.t/ship.dur,0,1);
      var e=p*p*(3-2*p)*0.25+p*0.75; /* crucero sereno */
      var pos=patrolLerpLatLon(ship.fromLat,ship.fromLon,
        ship.toLat,ship.toLon,e);
      ship.lat=pos.lat; ship.lon=pos.lon;
      if(p>=1){
        ship.lat=ship.toLat; ship.lon=ship.toLon;
        patrolShipArrive(ship);
      }
    }else if(ship.phase==="escaneo"){
      ship.scanT-=dt;
      if(ship.scanT<=0)
        patrolSendShip(ship,patrolChooseWaypoint(ship));
    }
  });
  patrolTick(dt);
  patrolRenderShips(dt);
  /* Informes resumidos: un toast cada tanto, no una lluvia */
  if(_patrolReports.length&&
     performance.now()-_patrolReportAt>18000){
    _patrolReportAt=performance.now();
    var msg=_patrolReports.length===1?_patrolReports[0]:
      "🛰 Informe de patrulla: "+_patrolReports.slice(0,3)
        .join(" · ")+(_patrolReports.length>3?
        " · y "+(_patrolReports.length-3)+" más":"");
    _patrolReports=[];
    if(typeof toast==="function") toast(msg);
  }
}
var _patrolRenderBase=(typeof renderThree==="function")?
  renderThree:null;
if(_patrolRenderBase){
  renderThree=function(dt){
    patrolUpdate(dt);
    return _patrolRenderBase(dt);
  };
}
var _patrolFallbackTimer=setInterval(function(){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready)
    patrolUpdate(0.05);
},50);

/* En batalla, la cobertura y las ciudades unidas suman
   fuego sobre el +25 % de la guarnición (mv-30) */
var _patrolDpsBase=(typeof battleComputeDps==="function")?
  battleComputeDps:null;
if(_patrolDpsBase){
  battleComputeDps=function(){
    _patrolDpsBase();
    if(patrolActive()&&typeof _battle!=="undefined"&&_battle&&
       !_battle.alert.colonyWar&&_battle.dps>0){
      var bonus=1+Math.min(0.12,
        patrolCounts().unidas*0.02+patrolCoverage()*0.0004);
      _battle.dps*=bonus;
      _battle.eta=(_battle.hpMax-_battle.damage)/_battle.dps;
    }
  };
}

/* ---------- Informe en Evolución ---------- */
function patrolCityRows(statusFilter){
  return patrolCityList().filter(function(c){
    var p=c.alienPatrol;
    if(!p) return false;
    if(statusFilter==="unida") return p.status==="unida";
    if(statusFilter==="hostil")
      return p.status!=="unida"&&p.hostile;
    return p.status!=="unida"&&!p.hostile;
  }).map(function(c){
    return "<li><strong>"+c.name+"</strong> — "+
      c.alienPatrol.reason+" (voto "+c.alienPatrol.score+"/100)</li>";
  }).join("");
}
var _patrolPanelBase=(typeof invasionRenderPanel==="function")?
  invasionRenderPanel:null;
if(_patrolPanelBase){
  invasionRenderPanel=function(force){
    _patrolPanelBase(force);
    var box=document.getElementById("invasionPanel");
    var col=(typeof colonyState==="function")?colonyState():null;
    if(!box||!col||col.relation!=="paz") return;
    if(box.querySelector(".patrol-panel")) return;
    var st=patrolState()||{scans:0,sweeps:0,lastReport:""};
    var n=patrolCounts();
    var cov=patrolCoverage();
    var ships=_patrolShips.length||7;
    var div=document.createElement("div");
    div.className="patrol-panel";
    div.innerHTML=
      "<h3>🛰 Patrulla aliada</h3>"+
      "<p>Hechas las paces, las <strong>"+ships+" naves que "+
      "quedan</strong> de "+col.name+" patrullan <strong>todo "+
      "tu planeta</strong> y lo escanean sin que les des "+
      "órdenes: es autónomo de ellos. Detectan quién es "+
      "hostil y cada ciudad decide sola si se les une o queda "+
      "independiente. Unirse es un pacto político "+
      "(protección, comercio y preparación defensiva), no un "+
      "cambio de fe: su fe sigue siendo tuya.</p>"+
      '<div class="patrol-bar" role="img" aria-label="Cobertura '+
      'del barrido planetario: '+cov+'%"><span style="width:'+
      cov+'%"></span></div>'+
      "<p>Barrido planetario: <strong>"+cov+"%</strong>"+
      (st.sweeps?" · barridos completos: <strong>"+st.sweeps+
        "</strong>":"")+
      " · escaneos: <strong>"+(st.scans||0)+"</strong> · "+
      "unidas: <strong>"+n.unidas+"</strong> · independientes: "+
      "<strong>"+n.independientes+"</strong> · hostiles "+
      "vigiladas: <strong>"+n.hostiles+"</strong>"+
      (n.sinEscanear?" · sin escanear aún: <strong>"+
        n.sinEscanear+"</strong>":"")+".</p>"+
      (st.lastReport?"<p>Último informe: "+st.lastReport+"</p>":"")+
      (n.unidas?'<p class="patrol-list-title">🤝 Se unieron '+
        "por decisión propia</p><ul class=\"patrol-list\">"+
        patrolCityRows("unida")+"</ul>":"")+
      (n.hostiles?'<p class="patrol-list-title">⚠ Hostiles '+
        "vigiladas</p><ul class=\"patrol-list\">"+
        patrolCityRows("hostil")+"</ul>":"")+
      (n.independientes?'<p class="patrol-list-title">🏛 '+
        "Independientes (se les respeta)</p>"+
        '<ul class="patrol-list">'+
        patrolCityRows("independiente")+"</ul>":"")+
      '<button type="button" class="invest-btn" '+
      'id="patrolFollowBtn"><span class="i-head"><span>'+
      "Seguir a una patrulla</span></span>"+
      '<span class="i-desc">Vuela hasta la nave guía y mira '+
      "cómo escanea tu mundo. No les das órdenes: patrullan "+
      "solos.</span></button>";
    box.appendChild(div);
    var fb=document.getElementById("patrolFollowBtn");
    if(fb) fb.addEventListener("click",function(){
      var lead=_patrolShips[0];
      if(lead&&typeof focusOn==="function")
        focusOn(lead.lat,lead.lon,1.25);
      else if(typeof toast==="function")
        toast("La patrulla está despegando de "+col.name+".");
    });
  };
}
var _patrolPanelTimer=setInterval(function(){
  if(patrolActive()&&typeof paneVisible==="function"&&
     paneVisible("evolucion"))
    invasionRenderPanel(true);
},5200);
