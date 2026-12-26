/* ============================================================
 * Mundo Vivo 3D · 26 · Invasiones alienígenas y el Destructor
 * ------------------------------------------------------------
 * UNA SOLA REGLA para toda flota que llega (vecina,
 * extragaláctica o Destructor), sin desenlaces paralelos:
 *  - Con ciudades tuyas: batalla real de 5 minutos (mv-29).
 *    Tus ciudades se defienden según su capacidad y pueden
 *    destruir naves, nodriza incluida. Si la nodriza sobrevive
 *    al lapso, su rayo principal destruye absolutamente todo,
 *    te deja la fe en 0, abre el portal y se va. Solo queda
 *    El Primero, inmortal, para volver a sembrar.
 *  - Sin ciudades tuyas: el Destructor no batalla contra un
 *    mundo sin civilización; lo COLONIZA (mv-30), arrasando el
 *    terreno de su aterrizaje. Después decides: pagar tributo,
 *    hacer las paces o declarar la guerra —que queda en espera
 *    hasta que una ciudad tuya entre en su radio de encuentro;
 *    jamás ataca su propia colonia ni ciudades lejanas—.
 *  No hay esclavitud ni rebelión: ese desenlace antiguo se
 *  retiró y una partida guardada que aún lo traiga se migra a
 *  la ocupación-colonia de mv-30 (invasionMigrateLegacy).
 *
 * Calibración:
 *  - Ventana de riesgo de 4 minutos en Historia/Solitario.
 *    Vecinos: 30% si la especie que puede alcanzarte está poco
 *    desarrollada, 45% si está desarrollada, hasta −25 por tu
 *    defensa construida y ajustes por guerra/alianza/carácter.
 *    Solo vienen si tienes ciudades que defender y si
 *    construyeron naves interplanetarias capaces de llegar;
 *    sin eso, riesgo local 0 y el panel nombra al más avanzado.
 *  - Destructor: 3% por ventana, venga o no un vecino capaz y
 *    tengas o no ciudades. Viene de fuera por el portal
 *    (mv-28); sin ciudades coloniza, con ciudades batalla.
 *    Si ya tiene colonia en tu planeta no vuelve: ya está aquí.
 *  - Creativo ∞: solo tú invocas, desde Desastres, y aparece
 *    sí o sí por el portal con cientos de naves guerreras.
 *
 * Estado en guideState.invasions (viaja en el guardado, uno
 * por modo). Mapa completo: README-arquitectura.md (raíz, no
 * servido).
 * ============================================================ */
"use strict";

var INVASION_WINDOW=240;       /* segundos de juego por ventana de riesgo */
var INVASION_BASE_WEAK=30;     /* % vecinos poco desarrollados */
var INVASION_BASE_STRONG=45;   /* % vecinos desarrollados */
var DESTROYER_CHANCE=3;        /* % por ventana: rarísimo, pero existe */
var _invasionPanelSig="";

function invasionState(){
  ensureGuideState();
  var s=guideState.invasions;
  if(!s||typeof s!=="object") s=guideState.invasions={};
  if(typeof s.nextCheckIn!=="number") s.nextCheckIn=INVASION_WINDOW;
  ["checks","launched","invoked","destroyers","liberations","extragalactic"].forEach(function(k){
    if(typeof s[k]!=="number") s[k]=0;
  });
  return s;
}
function invasionOnHome(){
  return !(typeof observerMode==="function"&&observerMode());
}
function invasionCreative(){
  return typeof isCreative==="function"&&isCreative();
}
/* SYS nace perezoso: solo se genera al abrir el sistema solar
   (ensureSystemForCurrentPlanet, mv-10). Si el jugador nunca lo
   abrió, ensureProgram() es null y la invocación moría en
   silencio —el «no aparece en creativo»—. Tus vecinos
   existían antes de tu caída: al invocar, o al llegar la
   ventana de riesgo, el sistema se genera con tu planeta
   reservado si aún no existe. */
function invasionEnsureSystem(){
  var home=(typeof homePlanet==="function")?homePlanet():null;
  if(home) return home;
  if(typeof started!=="undefined"&&!started) return null;
  if(typeof ensureSystemForCurrentPlanet==="function"){
    try{ ensureSystemForCurrentPlanet(); }catch(e){}
  }
  return (typeof homePlanet==="function")?homePlanet():null;
}

/* Vecinos que de verdad pueden alcanzarte: raza ajena con naves
   interplanetarias CONSTRUIDAS (capacidad de flota real). */
function invasionCandidates(){
  var out=[];
  if(typeof SYS==="undefined"||!SYS||!SYS.planets) return out;
  SYS.planets.forEach(function(p){
    if(p.isHome||!p.race) return;
    var cap=(typeof invasionCapability==="function")?invasionCapability(p):0;
    var fleet=(typeof builtSpaceProgram==="function")?builtSpaceProgram(p):null;
    var ships=fleet?fleet.ships||0:0;
    var developed=cap>=24||(fleet&&((fleet.warships||0)>=1||
      (fleet.weapons||0)>=1))||(p.tech||0)>=9.5;
    out.push({planet:p,capability:cap,ships:ships,developed:developed,
      canReach:cap>=8&&ships>=1});
  });
  out.sort(function(a,b){ return b.capability-a.capability; });
  return out;
}
function invasionBestCandidate(){
  var list=invasionCandidates().filter(function(c){ return c.canReach; });
  return list.length?list[0]:null;
}
/* La especie vecina más desarrollada, pueda o no llegar aún
   (para invocarla en Creativo y para avisar en el panel). */
function invasionMostDeveloped(){
  var list=invasionCandidates().slice();
  list.sort(function(a,b){
    return ((b.planet.tech||0)-(a.planet.tech||0))||
      (b.capability-a.capability);
  });
  return list.length?list[0]:null;
}

/* Probabilidad ajustada de esta ventana, con su desglose para
   que el jugador vea exactamente por qué. */
function invasionRisk(){
  var home=invasionEnsureSystem();
  var cand=invasionBestCandidate();
  var out={chance:0,base:0,defenseCut:0,relationMod:0,candidate:cand,
    developed:!!(cand&&cand.developed),destroyer:DESTROYER_CHANCE,
    hasCities:false,reason:""};
  if(!home){ out.reason="sin sistema"; return out; }
  if(invasionCreative()){
    out.reason="Creativo: tú invocas la invasión desde Desastres";
    return out;
  }
  var hs=(typeof homeStats==="function")?homeStats():{cities:0};
  out.hasCities=!!hs.cities;
  if(!hs.cities){
    /* Sin ciudades ningún vecino viene a destruir un mundo sin
       civilización, pero el Destructor sí puede llegar al azar
       (3% por ventana) y colonizarlo: la misma regla que al
       invocarlo en Creativo. */
    out.reason="sin ciudades todavía: ningún vecino viene a por un "+
      "mundo sin civilización, pero el Destructor puede llegar al "+
      "azar y colonizarlo";
    return out;
  }
  if(!cand){
    var near=invasionMostDeveloped();
    out.reason=near?
      "ningún vecino ha construido naves capaces de alcanzarte; el más avanzado es "+
        near.planet.race.name+" de "+near.planet.name+
        " (tecnología "+(near.planet.tech||0).toFixed(1).replace(".",",")+"/10)":
      "no hay especies vecinas";
    return out;
  }
  out.base=cand.developed?INVASION_BASE_STRONG:INVASION_BASE_WEAK;
  var cityDef=(typeof homeCityDefenseState==="function")?
    homeCityDefenseState():{score:0};
  var defPow=(typeof defensePower==="function")?defensePower():0;
  out.defenseCut=Math.round(clamp(cityDef.score,0,100)/100*18+
    clamp(defPow/400,0,1)*7);
  var rel=(home.race&&typeof interRelation==="function")?
    interRelation(home,cand.planet,false):null;
  var mod=0;
  if(rel){
    if(rel.war) mod+=15;
    if(rel.alliance) mod-=30;
    else if(rel.pact) mod-=15;
    mod+=Math.min(10,(rel.grudge||0)*0.1);
    if(rel.score<-40) mod+=8;
  }
  var trait=cand.planet.race.trait,trait2=cand.planet.race.trait2;
  if(trait==="belicosos"||trait2==="belicosos") mod+=8;
  if(trait==="expansionistas"||trait2==="expansionistas") mod+=5;
  /* Con la colonia del Destructor en paz, ningún vecino se
     atreve tanto: su guarnición también te cubre */
  var col=(typeof colonyState==="function")?colonyState():null;
  if(col&&col.relation==="paz") mod-=12;
  out.relationMod=Math.round(mod);
  out.chance=clamp(out.base-out.defenseCut+out.relationMod,4,65);
  return out;
}

/* Lanza la flota: crea la alerta que el sistema existente
   cuenta atrás y resuelve según tu defensa construida. */
function invasionLaunch(cand,opts){
  opts=opts||{};
  invasionEnsureSystem();
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var home=(typeof homePlanet==="function")?homePlanet():null;
  if(!prog||!home||prog.alert) return false;
  var alert;
  /* El lapso: 5 minutos de batalla real (mv-29).
     Destruyes la flota —nodriza incluida— antes de que acabe
     o su rayo principal destruye absolutamente todo, te deja
     la fe en 0, abre el portal y se va. */
  var BATTLE_LAPSE=300;
  if(opts.destroyer){
    var defPow=(typeof defensePower==="function")?defensePower():60;
    /* Sin ciudades no hay civilización que destruir:
       el Destructor COLONIZA tu planeta (mv-30). Aterriza,
       arrasa el terreno de su zona de aterrizaje y deja una
       colonia con guarnición; después tendrás que luchar
       contra ellos o hacer las paces. */
    var noCiv=(typeof cities==="undefined"||!cities.length)&&
      !opts.colonyWar;
    /* Llega por el portal (mv-28): ya está aquí, sobre tu
       ciudad, con cientos de naves guerreras. Su fuerza se
       calibra para que una defensa capaz pueda derribarlo
       dentro del lapso y una débil no. */
    alert={fromName:"Destructor de otra galaxia",
      fromRace:"Destructor",
      t:BATTLE_LAPSE,warning:BATTLE_LAPSE,
      power:Math.round(Math.max(240,defPow*1.45)*(0.9+Math.random()*0.35)),
      capability:999,warships:9,weapons:4,ships:360,
      destroyer:true,portal:true,invoked:!!opts.invoked,
      colonize:noCiv,colonyWar:!!opts.colonyWar,
      recolonize:!!opts.recolonize};
    if(opts.colonyWar){
      /* Guerra contra la colonia: SOLO se llega aquí por un
         encuentro —una ciudad tuya dentro de su radio— (mv-30).
         La guarnición y la insignia defienden su enclave con la
         fuerza que haya crecido, y la alerta lleva el sitio de
         la colonia para que la batalla (mv-29) jamás la
         bombardee a ella ni a ciudades lejanas. */
      var col=(typeof colonyState==="function")?colonyState():null;
      var colPower=col?Math.round(180+col.pop*0.55+
        (col.integrity||100)*1.6):300;
      alert.power=Math.round(clamp(colPower,
        Math.max(200,defPow*0.9),defPow*2.6+420));
      alert.colonyLat=col?col.lat:opts.lat;
      alert.colonyLon=col?col.lon:opts.lon;
      alert.colonyName=col?col.name:"la colonia";
      alert.warRange=(typeof COLONY_WAR_RANGE!=="undefined")?
        COLONY_WAR_RANGE:0.42;
      alert.encounterCity=opts.encounterCity||null;
      alert.encounterLat=opts.encounterLat;
      alert.encounterLon=opts.encounterLon;
    }
  }else if(opts.extragalactic){
    /* Flota de otra galaxia: aparece sí o sí, ya descendiendo a
       la vista sobre tus ciudades, con su nodriza. */
    var defPowX=(typeof defensePower==="function")?defensePower():60;
    alert={fromName:"otra galaxia",
      fromRace:"Invasores extragalácticos",
      t:BATTLE_LAPSE,warning:BATTLE_LAPSE,
      power:Math.round(clamp(Math.max(95,defPowX*1.22)*
        (0.9+Math.random()*0.35),40,defPowX*2.4+110)),
      capability:64,warships:4,weapons:2,ships:9,extragalactic:true};
  }else if(typeof makeInvasionAlert==="function"&&cand){
    alert=makeInvasionAlert({attacker:cand.planet,
      capability:Math.max(cand.capability,10)});
    if(!cand.developed) alert.power=Math.round(alert.power*0.55);
    if(opts.invoked){
      var dp=(typeof defensePower==="function")?defensePower():60;
      alert.power=Math.round(Math.max(alert.power,dp*0.95)*
        (0.9+Math.random()*0.4));
    }
    alert.power=clamp(alert.power,16,
      ((typeof defensePower==="function")?defensePower():60)*2.4+90);
    alert.t=BATTLE_LAPSE; alert.warning=BATTLE_LAPSE;
  }else{
    return false;
  }
  prog.alert=alert;
  var s=invasionState();
  s.launched++;
  if(opts.invoked) s.invoked++;
  if(opts.destroyer) s.destroyers++;
  if(opts.extragalactic) s.extragalactic++;
  /* El Destructor entra por el portal cinematográfico (mv-28):
     se abre frente a tu cámara y su flota se ve llegar sí o
     sí. Invocado en Creativo lleva letterbox y rótulos; el
     raro de Historia/Solitario entra por el mismo portal. */
  if(opts.destroyer&&typeof portalArrivalStart==="function"){
    /* En el encuentro con la colonia el portal se abre
       sobre la ciudad tuya encontrada (portalLat/Lon),
       no sobre su enclave: que se vea a por quién vienen */
    portalArrivalStart(alert,{cinematic:!!opts.invoked,
      lat:opts.portalLat!==undefined?opts.portalLat:opts.lat,
      lon:opts.portalLon!==undefined?opts.portalLon:opts.lon});
  }
  /* La invocaste tú: la cámara te lleva a donde aparecen, para
     que la flota se vea llegar y no nazca al otro lado del
     planeta. La extragaláctica entra con destello de llegada. */
  if(opts.invoked&&!opts.destroyer){
    var tgt=(typeof fleetTargets==="function")?fleetTargets()[0]:null;
    if(tgt){
      if(typeof focusOn==="function") focusOn(tgt.lat,tgt.lon,1.2);
      if(opts.extragalactic&&typeof burst==="function"){
        burst(tgt.lat,tgt.lon,"#8be9ff",26,0.10,0.16);
        burst(tgt.lat,tgt.lon,"#c792ff",18,0.07,0.22);
      }
    }
  }
  /* Primero la animación y luego el resto:
     el aviso largo NO se atraviesa en la pantalla durante la
     llegada. Queda entero en la crónica galáctica y mv-29 lo
     resume en la píldora del contador cuando el lapso empieza,
     ya con la flota a la vista. */
  if(document.body) document.body.classList.add("battle-on");
  {
    var lapso="Tienes un <strong>lapso de 5 minutos</strong> de batalla "+
      "real: tus ciudades se defenderán y podrán destruir naves si "+
      "tienen la capacidad, pero la flota destruirá tus ciudades con "+
      "humo e incendios mientras siga viva. Si la nodriza sobrevive "+
      "al lapso, abrirá su <strong>rayo principal</strong>, destruirá "+
      "absolutamente todo dejándote la fe en 0, abrirá el portal y se irá.";
    var lapsoColonia="Tienes un <strong>lapso de 5 minutos</strong> de "+
      "batalla real solo contra las ciudades dentro de su radio de "+
      "encuentro: se defenderán y podrán destruir naves si tienen la "+
      "capacidad. Si la insignia sobrevive al lapso, su "+
      "<strong>rayo principal</strong> arrasará esas ciudades "+
      "cercanas —las lejanas sobreviven y su propia colonia jamás "+
      "es objetivo— y la colonia se expandirá e impondrá de nuevo "+
      "la ocupación.";
    var announceHtml=(alert.colonize?
      "<strong>¡El portal se ha abierto!</strong> El <strong>Destructor de "+
      "otra galaxia</strong> ha cruzado sobre "+home.name+"… y no encuentra "+
      "ninguna civilización que destruir. Un mundo sin "+
      "defensores no se arrasa: <strong>se coloniza</strong>. Sus naves "+
      "descienden, arrasan el terreno de su zona de aterrizaje y levantan "+
      "una colonia con guarnición. Tu planeta deja de ser solo tuyo: "+
      "después tendrás que <strong>luchar contra ellos o hacer las "+
      "paces</strong>.":
      alert.colonyWar?
      "<strong>¡Encuentro con la colonia!</strong> "+
      (alert.encounterCity?
        "Sus patrullas han encontrado <strong>"+
        alert.encounterCity+"</strong> dentro de su radio y la ":
        "La ")+
      "insignia del Destructor cruza el portal para defender su "+
      "enclave en "+home.name+". "+lapsoColonia:
      opts.destroyer?
      (opts.invoked?
      "<strong>¡El portal se ha abierto!</strong> El <strong>Destructor de "+
      "otra galaxia</strong> ha cruzado sobre "+home.name+" con cientos de "+
      "naves guerreras. "+lapso:
      "<strong>¡Un Destructor de otra galaxia!</strong> Un portal se ha "+
      "abierto sobre "+home.name+" y algo que no es de este universo ha "+
      "cruzado con cientos de naves guerreras. "+lapso):
      opts.extragalactic?
      "<strong>¡Respuesta de otra galaxia!</strong> En tu galaxia no hay "+
      "ninguna especie capaz de venir a por ti, así que tu llamada cruzó "+
      "el vacío entre galaxias y los <strong>Invasores extragalácticos</strong> "+
      "ya aparecen sobre "+home.name+": nave nodriza, platillos y cazas "+
      "descendiendo sobre tus ciudades. "+lapso:
      "<strong>¡Flota hostil sobre "+home.name+"!</strong> Los "+
      alert.fromRace+" de "+alert.fromName+" han llegado con su nave "+
      "nodriza. "+lapso);
    if(typeof sysLog==="function") sysLog(announceHtml);
    alert.pendingAnnounce=alert.colonize?
      "El Destructor coloniza tu planeta.":
      alert.colonyWar?
      "Encuentro: la guarnición defiende su enclave contra las "+
      "ciudades cercanas.":
      opts.destroyer?
      "El Destructor ya está sobre tu mundo.":
      opts.extragalactic?
      "Los invasores extragalácticos ya están sobre tu mundo.":
      "La flota de "+alert.fromRace+" ya está sobre tu mundo.";
  }
  if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
  if(typeof vibrate==="function") vibrate([50,70,50]);
  if(typeof updateHint==="function") updateHint();
  _invasionPanelSig="";
  return true;
}

/* Invocar desde Desastres: solo Creativo (el poder ni siquiera
   se desbloquea fuera; esto es la segunda cerradura). */
function invasionInvoke(lat,lon){
  if(!invasionCreative()){
    if(typeof toast==="function")
      toast("🔒 Invocar invasiones es solo de Creativo ∞. En Historia y Solitario llegan al azar según tus vecinos y tu defensa.");
    return false;
  }
  if(typeof observerMode==="function"&&observerMode()){
    if(typeof toast==="function")
      toast("Estás en un planeta ajeno: vuelve a tu mundo para invocar al Destructor.");
    return false;
  }
  var home=invasionEnsureSystem();
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(!prog||!home){
    if(typeof toast==="function")
      toast("El portal no pudo abrirse todavía: entra primero a tu planeta y vuelve a invocarlo.");
    return false;
  }
  invasionMigrateLegacy();
  /* Ya colonizado: tu llamada trae refuerzos a la colonia —
     la insignia cruza el portal, la guarnición crece y la
     colonia se refuerza. Para echarlos, declara la guerra
     desde su tarjeta o desde Evolución. */
  if(typeof colonyState==="function"&&colonyState()&&
     typeof portalArrivalStart==="function"){
    var col=colonyState();
    portalArrivalStart(null,{cinematic:true,reinforcements:true,
      lat:col.lat,lon:col.lon});
    /* La insignia se queda un rato sobre su colonia y luego
       se retira por el portal; la guarnición se queda. */
    if(typeof _portal!=="undefined"&&_portal)
      _portal.holdUntil=performance.now()+45000;
    col.pop=Math.round(col.pop*1.25+120);
    col.integrity=clamp((col.integrity||100)+25,0,130);
    if(typeof sysLog==="function")
      sysLog("<strong>Refuerzos para la colonia.</strong> Tu llamada "+
        "reabrió el portal y la insignia del Destructor ha traído "+
        "más colonos y blindaje a <strong>"+col.name+"</strong>. "+
        "La colonia crece: población "+fmt(col.pop)+".");
    if(typeof colonyCardShow==="function") colonyCardShow("refuerzos");
    return true;
  }
  /* En Creativo mandas tú: si ya había una flota, tu nueva
     llamada la sustituye. Nada de invocar y que no pase nada. */
  if(prog.alert) prog.alert=null;
  /* Al invocarlo se abre un portal y llega el
     Destructor con sus cientos de naves guerreras, haya o no
     especie capaz en tu galaxia. Aparece sí o sí (mv-28). */
  var ok=invasionLaunch(null,{destroyer:true,invoked:true,
    lat:lat,lon:lon});
  if(!ok&&typeof toast==="function")
    toast("El portal no pudo abrirse: vuelve a tocar Invocar invasión alienígena.");
  /* Confirmación visible si la cinemática no pudo mostrarse;
     si el portal se abrió, mandan sus subtítulos. */
  if(ok&&typeof toast==="function"&&
     !(typeof _portal!=="undefined"&&_portal&&_portal.cinematic))
    toast("🌀 ¡El portal se abre! Llega el Destructor.",
      {priority:"alerta"});
  return ok;
}

/* ---------- Migración de partidas antiguas ----------
   El desenlace de esclavitud/rebelión se retiró: hoy toda
   flota batalla 5 minutos si tienes ciudades y el Destructor
   coloniza si no las tienes. Una partida guardada antigua que
   aún traiga invasions.enslaved no se pierde ni se borra: se
   convierte en la ocupación-colonia actual (mv-30), con su
   tributo, su paz y su guerra en espera por encuentro. */
var _legacyMigrating=false;
function invasionMigrateLegacy(){
  if(_legacyMigrating) return false;
  var s=invasionState();
  if(!s.enslaved) return false;
  if(typeof started!=="undefined"&&!started) return false;
  _legacyMigrating=true;
  try{
    var old=s.enslaved;
    delete s.enslaved;
    if(!s.colony){
      /* Sitio lejos de tus ciudades, en tierra si se puede:
         su enclave es suyo y nunca nace sobre lo tuyo. */
      var best={lat:0.3,lon:0},bestScore=-1e9;
      for(var la=-1.1;la<=1.11;la+=0.22){
        for(var lo=-3.0;lo<3.01;lo+=0.4){
          var minD=9;
          (typeof cities!=="undefined"?cities:[]).forEach(function(c){
            if(typeof angDist==="function")
              minD=Math.min(minD,angDist(la,lo,c.lat,c.lon));
          });
          var land=(typeof heightAt==="function"&&heightAt(la,lo)>0.035)?1:0;
          var score=minD+land*0.35;
          if(score>bestScore){ bestScore=score; best={lat:la,lon:lo}; }
        }
      }
      var site=(typeof colonyFindSite==="function")?
        colonyFindSite(best.lat,best.lon):best;
      if(typeof colonyPrepareGround==="function")
        colonyPrepareGround(site);
      s.colony={lat:site.lat,lon:site.lon,
        name:(typeof colonyNameFor==="function")?
          colonyNameFor(site.lat,site.lon):"Colonia del Destructor",
        year:old.year||1,
        pop:Math.round(clamp(420+(old.power||300)*0.4-
          (old.resistance||0)*2,420,1400)),
        integrity:Math.round(clamp(100-(old.resistance||0)*0.3,70,100)),
        relation:"ocupacion",
        demanded:typeof cities!=="undefined"&&cities.length>0,
        peaceOffered:false,greetedCity:false};
      s.colonizations=(s.colonizations||0)+1;
    }
    var msg="<strong>La ocupación toma su forma actual.</strong> "+
      "La guarnición del Destructor se repliega a su colonia "+
      "<strong>"+s.colony.name+"</strong>: desde ahora manda una "+
      "sola regla —tributo mientras dure la ocupación, paz con "+
      "comercio o guerra en espera hasta que una ciudad tuya se "+
      "encuentre con su enclave—. Ya no hay esclavitud ni rebelión.";
    if(typeof sysLog==="function") sysLog(msg);
    if(typeof logEvent==="function")
      logEvent("La antigua ocupación se convierte en colonia del Destructor: tributo, paz o guerra por encuentro.","major");
    _invasionPanelSig="";
    return true;
  }finally{
    _legacyMigrating=false;
  }
}

/* ---------- Ventana de riesgo (Historia/Solitario) ---------- */
function invasionTick(dt){
  var s=invasionState();
  invasionMigrateLegacy();
  if(invasionCreative()||dt<=0) return;
  if(typeof started!=="undefined"&&!started) return;
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(!prog||prog.alert) return;
  if(prog.clock<(prog.alertCooldown||0)) return;
  s.nextCheckIn-=dt;
  if(s.nextCheckIn>0) return;
  s.nextCheckIn=INVASION_WINDOW*(0.85+Math.random()*0.3);
  var risk=invasionRisk();
  s.checks++;
  /* Primero el Destructor: rarísimo, pero puede venir aunque en
     tu galaxia no haya nadie capaz de alcanzarte; él viene de
     fuera y aparece igual. Si ya colonizó tu planeta, no
     vuelve: ya está aquí (mv-30). */
  var hasColony=typeof colonyState==="function"&&!!colonyState();
  if(!hasColony&&Math.random()*100<DESTROYER_CHANCE){
    invasionLaunch(null,{destroyer:true});
    return;
  }
  /* Los vecinos solo vienen si hay ciudades que defender;
     el Destructor de arriba ya se tiró también sin ciudades
     y en ese caso coloniza en vez de batallar. */
  if(risk.hasCities&&risk.candidate&&Math.random()*100<risk.chance)
    invasionLaunch(risk.candidate,{});
}

/* ---------- Enganches ---------- */
var _invasionInstantBase=(typeof applyInstant==="function")?applyInstant:null;
if(_invasionInstantBase){
  applyInstant=function(tool,lat,lon){
    if(tool&&tool.id==="invasion"){
      var ok=invasionInvoke(lat,lon);
      if(ok&&typeof moralPush==="function") moralPush(-18);
      if(!ok&&typeof powerFaithCost==="function"&&
         typeof ensureFaithEconomy==="function"){
        faith+=powerFaithCost(tool.cost);
        ensureFaithEconomy().spent=Math.max(0,
          ensureFaithEconomy().spent-powerFaithCost(tool.cost));
      }
      return;
    }
    return _invasionInstantBase(tool,lat,lon);
  };
}
/* La batalla de 5 minutos (mv-29) es dueña del resultado con
   ciudades; sin ciudades, la colonización (mv-30). No hay
   tercer desenlace ni mitad de fe por esclavitud. */
var _invasionTickGuideBase=(typeof tickGuide==="function")?tickGuide:null;
if(_invasionTickGuideBase){
  tickGuide=function(dt){
    _invasionTickGuideBase(dt);
    invasionTick(dt);
    if(typeof paneVisible==="function"&&paneVisible("evolucion"))
      invasionRenderPanel(false);
  };
}

/* ---------- Panel en Evolución: riesgo a la vista ---------- */
function invasionRenderPanel(force){
  var box=document.getElementById("invasionPanel");
  if(!box) return;
  invasionMigrateLegacy();
  var s=invasionState(), risk=invasionRisk();
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var sig=[risk.chance,risk.base,risk.defenseCut,risk.relationMod,
    risk.candidate?risk.candidate.planet.name:"-",s.launched,s.invoked,
    s.destroyers,s.liberations,s.extragalactic,
    risk.hasCities?1:0,
    prog&&prog.alert?1:0,invasionCreative()?1:0].join("|");
  if(!force&&sig===_invasionPanelSig) return;
  _invasionPanelSig=sig;
  var html='<h3>Invasiones alienígenas</h3>';
  if(invasionCreative()){
    html+='<p>En <strong>Creativo ∞</strong> tú mandas: toca en <strong>Desastres</strong> '+
      '<strong>Invocar invasión alienígena</strong> y se abre un <strong>portal</strong> '+
      'frente a tu cámara sobre tu ciudad mayor: llega el <strong>Destructor de '+
      'otra galaxia</strong> con cientos de naves guerreras en una cinemática '+
      'que puedes saltar. No hace falta tocar el planeta después (si lo tocas, '+
      'eliges dónde se abre el portal) ni que haya especie capaz en tu galaxia: '+
      'aparece sí o sí. Empieza un <strong>lapso de 5 minutos</strong> de '+
      'batalla real: destruirá tus ciudades con humo e incendios, tus '+
      'ciudades se defenderán y derribarán naves si tienen la capacidad, '+
      'y si el Destructor sigue vivo al acabarse el lapso, su rayo '+
      'principal destruirá absolutamente todo, te dejará la fe en 0, '+
      'abrirá el portal y se irá. Y si <strong>aún no hay civilización</strong> '+
      'en tu planeta, no tendrá nada que destruir: <strong>lo colonizará</strong>. '+
      'Aterrizará arrasando el terreno de su zona, levantará su colonia con '+
      'guarnición y después tendrás que <strong>luchar contra ellos o hacer '+
      'las paces</strong>.</p>';
  }else if(!risk.hasCities){
    html+='<p>Sin ciudades todavía: ningún vecino viene a destruir un '+
      'mundo sin civilización, pero en cada ventana de riesgo (~4 min) '+
      'hay un <strong>'+DESTROYER_CHANCE+' %</strong> de que llegue el '+
      '<strong>Destructor de otra galaxia</strong> y, al no encontrar '+
      'civilización, <strong>colonice tu planeta</strong> en vez de '+
      'batallar: arrasará el terreno de su aterrizaje y dejará una '+
      'colonia con guarnición. Después decides tú: tributo, paz o '+
      'guerra en espera hasta que una ciudad tuya se encuentre con '+
      'su enclave. Cuando tengas ciudades, los vecinos podrán venir '+
      'a por ellas (<strong>30 %</strong> poco desarrollados, '+
      '<strong>45 %</strong> desarrollados, menos según tu defensa) y '+
      'toda flota con ciudades será una batalla de <strong>5 minutos</strong>.</p>';
  }else if(risk.candidate){
    html+='<p>Cada ventana de riesgo (~4 min) hay un <strong>'+risk.chance+
      ' %</strong> de que los <strong>'+risk.candidate.planet.race.name+
      '</strong> de '+risk.candidate.planet.name+' vengan a por tu mundo: '+
      'base '+risk.base+' % ('+(risk.developed?
        "especie desarrollada":"especie poco desarrollada")+')'+
      (risk.defenseCut?' − '+risk.defenseCut+' por tu defensa':'')+
      (risk.relationMod?(risk.relationMod>0?' + ':' − ')+
        Math.abs(risk.relationMod)+' por vuestra relación':'')+
      '. Y un <strong>'+DESTROYER_CHANCE+' %</strong> de que venga un '+
      '<strong>Destructor de otra galaxia</strong>. Cuando una flota '+
      'llega empieza un <strong>lapso de 5 minutos</strong>: destruirá '+
      'tus ciudades con humo e incendios, tus ciudades se defenderán y '+
      'derribarán naves si tienen la capacidad, y si la nodriza sigue '+
      'viva al acabarse, su rayo principal lo destruirá todo, te '+
      'dejará la fe en 0, abrirá el portal y se irá. Arma tus ciudades '+
      'según su tecnología: nadie sabe el instante exacto.</p>';
  }else{
    html+='<p>'+risk.reason.charAt(0).toUpperCase()+risk.reason.slice(1)+
      '. Cuando un vecino construya naves capaces de alcanzarte, el riesgo será '+
      '<strong>30 %</strong> por ventana si está poco desarrollado y '+
      '<strong>45 %</strong> si está desarrollado, menos según tu defensa. '+
      'Y siempre quedará un '+DESTROYER_CHANCE+' % de Destructor de otra galaxia: '+
      'ese no necesita a nadie en tu galaxia, viene de fuera y, si sale, aparece. '+
      'Toda invasión es una batalla con <strong>lapso de 5 minutos</strong>: '+
      'o destruyes la flota o su rayo principal lo destruye todo y se va por el portal.</p>';
  }
  html+='<p>Invasiones vividas: <strong>'+s.launched+'</strong>'+
    (s.invoked?' ('+s.invoked+' invocadas por ti)':'')+
    (s.extragalactic?' · Extragalácticas: <strong>'+s.extragalactic+'</strong>':'')+
    ' · Destructores: <strong>'+s.destroyers+'</strong>'+
    ' · Liberaciones: <strong>'+s.liberations+'</strong>.</p>';
  box.innerHTML=html;
}
var _invasionPanelTimer=setInterval(function(){
  if(typeof paneVisible==="function"&&paneVisible("evolucion"))
    invasionRenderPanel(false);
},2400);
