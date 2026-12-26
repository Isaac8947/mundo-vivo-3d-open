/* ============================================================
 * Mundo Vivo 3D · 03 · Modos, semilla, lore y cinematicas
 * ------------------------------------------------------------
 * Modos Historia/Solitario/Creativo, semilla de universo y galaxia,
 * lore del exiliado Tipo IV, cinematica de inicio, creacion del
 * personaje y caida como haz de luz (Materializarme).
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Modos, semilla de universo y galaxia =================
   Historia, Solitario y Creativo son universos separados, con guardado
   aislado por modo. Creativo es infinito y todo desbloqueado, pero su
   fe, recursos y progreso jamás pasan a otro modo: sería trampa.
   Decisión confirmada (2026-12-20): universos privados conectables
   y tiempo acelerado configurable (mv-31). Visitar, comerciar o
   luchar con universos de otros exiliados necesita la versión con
   servidor; aquí no se simulan jugadores falsos como si fueran
   reales. Los sistemas vecinos de la galaxia son civilizaciones
   generadas por la semilla del universo. */
var GAME_MODES={
  historia:{label:"Historia",desc:"El exilio del Tipo IV con capítulos y caída al azar: no eliges el planeta ni sus biomas, apareces donde el Umbral te deje. Solo eliges tu apariencia al materializarte. De la primera vida a reabrir el Umbral."},
  solitario:{label:"Solitario",desc:"El mismo exilio, sin capítulos ni prisa, y aquí sí eliges tu preferencia de planeta y biomas. Nara informa cada 10 minutos por defecto, deja dos encargos opcionales y tú marcas el ritmo."},
  creativo:{label:"Creativo",desc:"Laboratorio infinito del exiliado: eliges tu preferencia de planeta y todo está desbloqueado para ensayar el regreso sin límites. Universo aislado: nada de aquí pasa a Historia, Solitario ni a ningún universo conectado."}
};
var gameMode="historia";
var modeSaves={historia:null,solitario:null,creativo:null};
var universeSeedCode=null;
/* Preferencia de planeta: solo existe en Solitario y Creativo.
   En Historia no hay preferencia que valga: la caída es al azar
   y el mundo permanece sellado hasta materializarte. */
var preferredWorldType="equilibrado";
var WORLD_LABELS={
  equilibrado:{name:"Equilibrado",trait:"continentes y océanos"},
  archipielago:{name:"Archipiélago",trait:"islas y mares cálidos"},
  supercontinente:{name:"Supercontinente",trait:"una sola masa de tierra"},
  oceanico:{name:"Oceánico",trait:"casi todo agua"},
  volcanico:{name:"Volcánico",trait:"cordilleras y tierra joven"},
  glacial:{name:"Glacial",trait:"frío, hielo y tundra"},
  desertico:{name:"Desértico",trait:"calor y poca lluvia"}
};
function isCreative(){ return gameMode==="creativo"; }
function isSolo(){ return gameMode==="solitario"; }
function isStory(){ return gameMode==="historia"; }
/* La caída de Historia: tipo y semilla al azar en el momento de
   materializarte. Nada de lo que hiciste antes la condiciona;
   tu apariencia elegida sí viaja contigo. */
function rollStoryFate(){
  var types=Object.keys(WORLD_CFG);
  var type=types[Math.floor(Math.random()*types.length)];
  generateWorld(type);
  if(typeof guideState!=="undefined"&&guideState&&guideState.custom&&guideState.custom.applied&&
     typeof applySpeciesDesignToDNA==="function")
    applySpeciesDesignToDNA(guideState.custom);
  return type;
}
/* Solitario es el modo libre: sin capítulos, Nara avisa menos,
   los encargos son opcionales y nadie empuja el ritmo. */
var MODE_START={
  historia:{desc:"No eliges el planeta ni sus biomas: apareces al azar. Solo tu apariencia es tuya. Seis capítulos con objetivos te guían de la primera vida al Tipo IV.",
    play:"Materializarme al azar"},
  solitario:{desc:"Sin capítulos ni prisa: elige tu preferencia de planeta y crea a tu ritmo. Nadie te empuja a volver.",
    play:"Crear mi mundo libre"},
  creativo:{desc:"Elige tu preferencia de planeta en el laboratorio infinito, aislado de los demás modos.",
    play:"Crear sin límites ∞"}
};
function refreshStartCard(){
  var info=MODE_START[gameMode]||MODE_START.historia;
  var desc=$("modeDesc");
  if(desc) desc.textContent=info.desc;
  document.querySelectorAll("[data-mode-switch]").forEach(function(b){
    var on=b.getAttribute("data-mode-switch")===gameMode;
    b.classList.toggle("on",on);
    b.setAttribute("aria-pressed",on?"true":"false");
  });
  var hasUniverse=typeof SYS!=="undefined"&&!!SYS;
  var home=hasUniverse&&typeof homePlanet==="function"?homePlanet():null;
  var start=$("startBtn");
  if(start) start.textContent=home?"Ir a mi planeta · "+home.name:info.play;
  /* Historia: no hay rejilla de planetas que elegir, hay una caída
     al azar y tu apariencia. Solitario y Creativo: tu preferencia
     manda hasta que el universo nace; después el planeta ya existe. */
  var grid=$("worldGrid"), fate=$("storyFate"), label=$("planetLabel");
  if(grid) grid.hidden=isStory();
  if(fate) fate.hidden=!isStory();
  if(label) label.textContent=isStory()?"Tu materialización":"Elige tu preferencia";
  document.querySelectorAll("[data-world]").forEach(function(b){
    b.disabled=hasUniverse||isStory();
    b.setAttribute("aria-pressed",
      !isStory()&&b.dataset.world===preferredWorldType?"true":"false");
  });
  var card=document.querySelector(".overlay .start-card");
  if(card) card.classList.toggle("has-universe",hasUniverse);
  document.body.classList.toggle("fate-sealed",isStory()&&!started);
  var status=$("appearanceStatus");
  if(status&&typeof guideState!=="undefined"&&guideState){
    var applied=guideState.custom&&guideState.custom.applied;
    status.classList.toggle("done",!!(applied||guideState.firstDesigned));
    status.textContent=applied?
      "✓ Apariencia elegida: "+guideState.custom.name+". Así te materializarás, caigas donde caigas.":
      guideState.firstDesigned?
      "✓ El Primero ya tiene tu diseño. Elige también tu apariencia en el Taller si quieres cambiarla.":
      "Todavía no elegiste tu apariencia: es tu única elección antes de caer.";
  }
  var sysLabel=$("overlaySystemLabel");
  if(sysLabel) sysLabel.textContent=hasUniverse?
    "Mi sistema solar":
    isStory()&&!started?"Sistema · al caer":
    "Sistema solar";
  /* En Historia la semilla es tu destino: se puede copiar, no elegir. */
  var seedInput=$("sysSeedInput"), seedGo=$("sysSeedGo");
  if(seedInput){ seedInput.disabled=isStory();
    seedInput.title=isStory()?"En Historia la semilla es tu destino: no se elige":"Recrear el sistema de esta semilla"; }
  if(seedGo){ seedGo.disabled=isStory();
    seedGo.title=isStory()?"En Historia no puedes buscar otro mundo por semilla":"Crear otro universo con esta semilla (cierra el actual)"; }
  /* El botón de arriba dice exactamente lo que hace en cada
     modo: sin universo nacido, en Solitario/Creativo es otro
     planeta de preferencia; con universo, es cerrarlo y empezar
     otro (en Historia, una nueva caída al azar, nunca elegir). */
  var newBtn=$("newBtn"),newLabel=$("newBtnLabel");
  if(newBtn&&newLabel){
    if(isStory()){
      newLabel.textContent="Nueva caída";
      newBtn.title=hasUniverse?
        "Cerrar este exilio y caer al azar en un universo nuevo (no eliges planeta ni semilla)":
        "En Historia no eliges planeta: elige tu apariencia y materialízate al azar";
      newBtn.setAttribute("aria-label",newBtn.title);
    }else if(hasUniverse){
      newLabel.textContent="Nuevo universo";
      newBtn.title="Cerrar este universo y empezar otro en "+GAME_MODES[gameMode].label;
      newBtn.setAttribute("aria-label",newBtn.title);
    }else{
      newLabel.textContent="Nuevo planeta";
      newBtn.title="Crear otro planeta con tu preferencia antes de que nazca el universo";
      newBtn.setAttribute("aria-label",newBtn.title);
    }
  }
  var route=isStory()?
    [["Elige tu apariencia","— tu única elección al materializarte en Historia."],
     ["Caes al azar, tú primero","— apareces solo y señalado en un planeta que no elegiste, el primero de ese mundo."],
     ["Despierta el mundo","— moldea el terreno y siembra la primera vida desde cero."]]:
    [["Elige tu preferencia","— tipo de planeta y biomas a tu gusto en este modo."],
     ["Créate a ti primero","— El Primero, tu viva imagen, y tu apariencia en el Taller."],
     ["Ya estás en el planeta","— entras tú primero, solo y siempre señalado; luego moldea y siembra la primera vida."]];
  route.forEach(function(step,i){
    var t=$("route"+(i+1)+"Title"), x=$("route"+(i+1)+"Text");
    if(t) t.textContent=step[0];
    if(x) x.textContent=step[1];
  });
  /* La meta del lobby habla el idioma del modo: capítulos en
     Historia, pasos libres en Solitario y Creativo. */
  var goalNums=document.querySelectorAll(".goal-strip .goal-num");
  var goalWhats=document.querySelectorAll(".goal-strip .goal-what");
  var goalText=isStory()?
    [["Capítulo I","Despierta el planeta"],["Capítulo II","Primera civilización"],["Meta","Tipo IV · vuelve a casa"]]:
    [["Paso 1","Crea vida"],["Paso 2","Funda ciudades"],["Meta","Tipo IV · vuelve a casa"]];
  goalText.forEach(function(pair,i){
    if(goalNums[i]) goalNums[i].textContent=pair[0];
    if(goalWhats[i]) goalWhats[i].textContent=pair[1];
  });
  var tabLabel=$("objectivesTabLabel");
  if(tabLabel) tabLabel.textContent=isSolo()?"Tecnología":"Capítulos";
  var randomLabel=$("randomBtnLabel"),randomBtn=$("randomBtn");
  if(randomLabel) randomLabel.textContent=isStory()?"Nueva caída":
    hasUniverse?"Nuevo universo":"Preferencia al azar";
  if(randomBtn) randomBtn.title=isStory()?
    "Cerrar este exilio y caer al azar en un universo nuevo (no eliges planeta ni semilla)":
    hasUniverse?"Cerrar este universo y empezar otro en "+GAME_MODES[gameMode].label:
    "Sortear tu preferencia de planeta antes de que nazca el universo";
  var note=$("planetNote");
  if(note){
    note.hidden=!hasUniverse;
    if(hasUniverse) note.textContent=isStory()?
      "Ya caíste en este universo"+(home?": "+home.name:"")+
      ". Ese es tu mundo; para una nueva caída al azar, crea un sistema solar nuevo.":
      "Tu planeta ya existe en este universo"+(home?": "+home.name:"")+
      ". Para elegir otra preferencia, crea un sistema solar nuevo.";
  }
}
function currentUniverseSeed(){
  if(typeof SYS!=="undefined"&&SYS&&SYS.seed) return SYS.seed;
  if(!universeSeedCode) universeSeedCode=newSeedCode();
  return universeSeedCode;
}
function applyModeRules(){
  document.body.dataset.mode=gameMode;
  if(isCreative()) faith=Math.max(faith,999999);
  /* Solitario respira: si Nara venía con el ritmo de Historia
     (5 min), pasa a informes cada 10 min. Si el jugador eligió
     otro ritmo en Reportes, su elección se respeta. */
  if(isSolo()&&typeof guideState!=="undefined"&&guideState&&guideState.reportEvery===300)
    guideState.reportEvery=600;
  refreshStartCard();
  if(typeof updateHud==="function") updateHud();
  /* El dock refleja el modo: en Creativo todo despierto, en los
     demás solo las habilidades que tu avance ya desbloqueó. */
  if(typeof renderCategories==="function"&&$("catRow")){
    renderCategories(); renderTools();
  }
}
function galaxyState(){
  ensureGuideState();
  if(!guideState.galaxy||typeof guideState.galaxy!=="object")
    guideState.galaxy={seed:null,neighbors:[],type4:false};
  var seed=currentUniverseSeed();
  if(guideState.galaxy.seed!==seed||!guideState.galaxy.neighbors.length){
    var rng=sysRngFrom(seed+"|galaxia-v1");
    var sylA=["Ka","Ze","Thal","Or","Mi","Va","Xan","Lu","Ser","No","Ael","Bra","Cy","Dra","Eon","Gal","Hel","Kor","Ly","Mor","Ny","Rho","Ta","Ul","Vey","Wyn","Ya","Zor"];
    var sylB=["ris","dor","mia","th","on","ara","ek","is","or","una","ax","el","ia","os","ur","eth","ina"," Prime"," Mayor"," Menor"];
    var kinds=["sistema oceánico","sistema selvático","sistema cristalino","sistema desértico","sistema volcánico","sistema helado","sistema de gigantes","sistema doble"];
    var temperaments=["pacífico","comerciante","misterioso","hostil","espiritual","expansionista"];
    var used={},neighbors=[];
    for(var i=0;i<6;i++){
      var name="";
      do{ name=sylA[Math.floor(rng()*sylA.length)]+sylB[Math.floor(rng()*sylB.length)]; }while(used[name]);
      used[name]=true;
      neighbors.push({
        id:"vecino-"+i,name:name,
        dist:Math.round(4+rng()*86),
        kind:kinds[Math.floor(rng()*kinds.length)],
        civ:Math.floor(rng()*4),
        temperament:temperaments[Math.floor(rng()*temperaments.length)],
        state:"sin explorar"
      });
    }
    guideState.galaxy={seed:seed,neighbors:neighbors,type4:false};
    guideDirty=true;
  }
  return guideState.galaxy;
}
function galaxyColonies(){
  return galaxyState().neighbors.filter(function(n){
    return n.state==="colonizado"||n.state==="sometido";
  }).length;
}
function storyChapter(){
  /* El capítulo en curso sale de los objetivos reales: cada
     capítulo se completa cumpliendo su lista, no al revés. */
  if(typeof CHAPTERS!=="undefined"&&CHAPTERS&&typeof currentChapter==="function"){
    var ch=currentChapter();
    if(ch) return {n:ch.n,title:ch.title,id:ch.id};
  }
  var eco=ensureFaithEconomy();
  if(galaxyState().type4) return {n:"VI",title:"Tipo IV · volver a casa"};
  if(eco.megaStage>=2) return {n:"V",title:"Tipo III · la red galáctica"};
  if(eco.megaStage>=1) return {n:"IV",title:"Tipo II · la energía de tu estrella"};
  if(cities.length>=1) return {n:"III",title:"Tipo I · la energía de tu planeta"};
  return {n:"I",title:"Despertar el planeta"};
}
function freshUniverseForMode(mode){
  /* El universo nace cuando entras, no al mirar el inicio: así en
     Solitario y Creativo tu preferencia todavía puede mandar, y en
     Historia la caída se sortea al materializarte, no antes. */
  SYS=null; currentSysPlanetId=null;
  resetGuideWorld(true);
  if(mode==="solitario"){ guideState.reportEvery=600; }
  if(mode==="historia"){ guideState.reportEvery=300; guideState.advisorMuted=false; }
  universeSeedCode=newSeedCode();
  started=false;
  document.body.classList.remove("started");
  if(viewMode==="system") setViewMode("planet");
  if(mode==="historia"){
    /* Mundo provisional sellado tras el velo: no es tu destino,
       el destino se sortea en el instante de materializarte. */
    var types=Object.keys(WORLD_CFG);
    generateWorld(types[Math.floor(Math.random()*types.length)]);
  }else{
    generateWorld(preferredWorldType);
  }
  faith=mode==="creativo"?999999:80;
  overlay.hidden=false;
  closePanel();
  selectTool("explore");
  applyModeRules();
  updateHint();
}
function switchGameMode(next){
  if(!GAME_MODES[next]||next===gameMode){
    if(next===gameMode) toast("Ya estás en modo "+GAME_MODES[next].label+": este es tu universo de ese modo.");
    return;
  }
  var doSwitch=function(){
    var snapshot=null;
    try{ snapshot=makeSaveSnapshot(); }catch(e){ snapshot=null; }
    if(snapshot) modeSaves[gameMode]=snapshot;
    gameMode=next;
    if(modeSaves[next]){
      try{
        loadSaveText(modeSaves[next]);
        gameMode=next;
        toast("Modo "+GAME_MODES[next].label+": tu universo guardado de este modo sigue donde lo dejaste. Nada se mezcló con el otro modo.");
      }catch(e){
        freshUniverseForMode(next);
        toast(next==="historia"?
          "Modo Historia: elige tu apariencia y materialízate; el planeta caerá al azar.":
          "Modo "+GAME_MODES[next].label+": universo nuevo con semilla "+currentUniverseSeed());
      }
    }else{
      freshUniverseForMode(next);
      toast(next==="historia"?
        "Modo Historia: elige tu apariencia y materialízate; el planeta caerá al azar.":
        "Modo "+GAME_MODES[next].label+": elige tu preferencia de planeta"+
        (next==="creativo"?". Todo infinito y desbloqueado, solo aquí.":
         ". Sin capítulos ni prisa: tú marcas el ritmo."));
    }
    applyModeRules();
    document.querySelectorAll("[data-mode-switch]").forEach(function(b){
      b.classList.toggle("on",b.getAttribute("data-mode-switch")===gameMode);
    });
    renderGuide(true);
    sfx.era(); vibrate(18);
  };
  confirmAction("¿Cambiar a modo "+GAME_MODES[next].label+"?",
    "Cada modo tiene su propio universo y guardado aislado. Tu partida actual de "+
    GAME_MODES[gameMode].label+" queda guardada en su modo y podrás volver. "+
    (next==="historia"?"En Historia no elegirás el planeta ni sus biomas: caerás al azar y solo tu apariencia será tuya. ":
     "En "+GAME_MODES[next].label+" sí podrás elegir tu preferencia de planeta. ")+
    (next==="creativo"||gameMode==="creativo"?
      "Lo creativo es infinito solo dentro de Creativo: su fe y recursos no pasan a ningún otro modo ni a ningún universo conectado.":""),
    function(){ withLoading("Creando tu universo "+GAME_MODES[next].label+"…",doSwitch); });
}
function creativeUnlockAll(){
  if(!isCreative()){
    toast("Desbloquear todo solo existe en modo Creativo, en su universo aislado.");
    sfx.denied(); return;
  }
  faith=999999;
  cities.forEach(function(c){
    c.tech=100; c.pop=Math.max(c.pop,22000); c.food=1.2; c.happiness=0.95;
    c.infra=1;
    ["hospital","escuela","universidad","comisaria","bomberos","centroTecnologico","zonaMilitar","biblioteca","mercado","templo","observatorio"].forEach(function(id){
      if(c.structures.indexOf(id)<0) c.structures.push(id);
    });
  });
  launched=true;
  satelliteCount=Math.max(satelliteCount,14);
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(prog){
    prog.funds=99999; prog.materials=99999; prog.data=99999;
    prog.telescope=5; prog.labs=6; prog.infra=5; prog.sondas=8; prog.ships=6;
    prog.shield=5; prog.platforms=12; prog.integrity=100;
    prog.alloc={observe:6,science:6,mining:6,defense:6};
  }
  var eco=ensureFaithEconomy();
  eco.sanctuary=Math.max(eco.sanctuary,5);
  eco.mega=[1300,4800,18000]; eco.megaStage=3;
  buildingsDirty=true; guideDirty=true;
  logEvent("Modo Creativo: todo desbloqueado en este universo aislado. Nada de esto puede pasar a otro modo.","major");
  toast("Creativo: todo desbloqueado e infinito, solo en este universo");
  renderGuide(true); updateHud();
  if(typeof renderCategories==="function"){ renderCategories(); renderTools(); }
  if(typeof renderDivineProgram==="function") renderDivineProgram(true);
  sfx.era(); vibrate([24,45,24]);
}
function galaxyAction(action,id){
  var galaxy=galaxyState();
  var neighbor=galaxy.neighbors.filter(function(n){return n.id===id;})[0];
  if(!neighbor) return;
  var eco=ensureFaithEconomy();
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(action==="galaxy-observe"){
    if(!isCreative()&&stats.maxTech<55){
      toast("Observar sistemas vecinos pide tecnología 55 en una ciudad (telescopios y escucha del cosmos).");
      sfx.denied(); return;
    }
    neighbor.state="observado";
    if(prog) prog.data+=40;
    advisorSay("galaxia","Sistema vecino observado: "+neighbor.name,
      "A "+neighbor.dist+" años luz hay un "+neighbor.kind+" con civilización Tipo "+neighbor.civ+
      " de temperamento "+neighbor.temperament+". Es una civilización generada por la semilla de tu universo, no un jugador real. Datos +40.",
      {type:"pane",pane:"guia"},true);
  }else if(action==="galaxy-trade"){
    if(neighbor.state==="sin explorar"){
      toast("Primero observa "+neighbor.name+" para abrir contacto.");
      return;
    }
    if(neighbor.temperament==="hostil"&&Math.random()<0.5){
      advisorSay("galaxia",neighbor.name+" rechaza el contacto",
        "Su temperamento hostil cierra la puerta por ahora. Refuerza tu defensa: en la galaxia, como en tu sistema, no todos quieren paz.",
        {type:"invest",sector:"defensa"},true);
    }else{
      neighbor.state=neighbor.state==="colonizado"||neighbor.state==="sometido"?neighbor.state:"aliado";
      if(prog){ prog.funds+=260; prog.data+=25; }
      gainFaith(30);
      advisorSay("galaxia","Pacto con "+neighbor.name,
        "Comercio y ciencia entre sistemas: +260 fondos, +25 datos y +30 fe. Evolucionar juntos también es una forma de superioridad.",
        {type:"pane",pane:"guia"},true);
    }
  }else if(action==="galaxy-colonize"||action==="galaxy-conquer"){
    if(!isCreative()&&eco.megaStage<3){
      toast("Colonizar sistemas vecinos es obra de una civilización Tipo III. Tu etapa actual: "+
        kardashevLabel(kardashevScore())+". La constancia manda.");
      sfx.denied(); return;
    }
    var cost=action==="galaxy-conquer"?3200:2500;
    if(!spendFaith(cost)) return;
    if(prog&&!isCreative()){
      if(prog.funds<900||prog.materials<160){
        faith+=cost;
        toast("La expedición galáctica pide además 900 fondos y 160 materiales. Minería espacial y comercio los consiguen.");
        sfx.denied(); return;
      }
      prog.funds-=900; prog.materials-=160;
    }
    neighbor.state=action==="galaxy-conquer"?"sometido":"colonizado";
    guideState.legacyPoints+=6;
    var colonies=galaxyColonies();
    logEvent((action==="galaxy-conquer"?"Tu flota somete el sistema ":"Tu civilización coloniza el sistema ")+
      neighbor.name+" a "+neighbor.dist+" años luz. Colonias galácticas: "+colonies+".","major");
    advisorSay("galaxia",(action==="galaxy-conquer"?"Sistema sometido: ":"Nueva colonia galáctica: ")+neighbor.name,
      "Tu red ya abarca "+colonies+" sistema(s) vecino(s). Con 3 colonias y Tipo III sostenido nacerá el Tipo IV: resonancia suficiente para reabrir el Umbral.",
      {type:"pane",pane:"guia"},true);
    if(colonies>=3&&eco.megaStage>=3&&!galaxy.type4){
      galaxy.type4=true;
      guideState.legacyPoints+=25;
      logEvent("¡Civilización Tipo IV! La resonancia de tu galaxia reabre el Umbral: ya puedes volver a tu dimensión.","major");
      advisorSay("galaxia","Tipo IV alcanzado: el Umbral está abierto",
        "De un planeta desnudo, en un universo que ya estaba habitado, a una galaxia viva bajo tu resonancia. La puerta a tu dimensión volvió a abrirse: puedes cruzar a casa o quedarte como guardián del mundo que creaste. Tu exilio terminó; la elección es tuya.",
        {type:"lore",label:"Ver tu origen"},true);
      celebrate(); sfx.era(); vibrate([30,50,30]);
    }
  }
  guideDirty=true;
  renderGuide(true); updateHud();
}
function applyUniverseSeed(code){
  if(isStory()){
    toast("En Historia la semilla es tu destino: no se elige. Caerás al azar; solo tu apariencia es tuya.");
    sfx.denied(); return;
  }
  code=String(code||"").trim().toUpperCase();
  if(code.length<4){
    toast("Escribe una semilla de universo, por ejemplo K7QX-48210-9F2.");
    return;
  }
  confirmAction("¿Crear el universo de la semilla "+code+"?",
    "La semilla es fija dentro de cada universo y genera el mismo sistema, planetas vecinos y galaxia cada vez. "+
    "Cambiarla no muta tu mundo actual: lo cierra y crea otro universo. Tu progreso actual del modo "+GAME_MODES[gameMode].label+" se reemplaza por ese universo nuevo; los otros modos quedan intactos.",
    function(){
      universeSeedCode=code;
      generateSystem(code,{explicitNew:true});
      universeSeedCode=SYS.seed;
      galaxyState();
      started=true;
      document.body.classList.add("started");
      overlay.hidden=true;
      faith=isCreative()?999999:80;
      var home=homePlanet();
      if(home) visitSysPlanet(home);
      applyModeRules();
      toast("Universo "+SYS.name+" · semilla "+SYS.seed+" · modo "+GAME_MODES[gameMode].label);
      renderGuide(true);
    });
}
function renderModesSection(){
  var galaxy=galaxyState();
  var eco=ensureFaithEconomy();
  var chapter=storyChapter();
  var html='<section class="guide-card" id="guide-modos"><h3>Modos, semilla y regreso a casa</h3>'+
    "<p>Eres el exiliado Tipo IV en cada universo, pero cada modo guarda su propio exilio aislado. La semilla es fija dentro de cada universo y genera tu sistema, tus planetas vecinos y tu galaxia: la misma semilla crea el mismo universo, casi infinito en combinaciones. Cambiarla en Solitario o Creativo cierra el universo actual y crea otro; en Historia no se elige ni se busca.</p>"+
    '<div class="guide-actions"><button type="button" class="guide-btn-action" data-guide-action="guide-section" data-section="lore">Leer el lore central</button>'+
    '<button type="button" class="guide-btn-action amber" data-guide-action="lore">▶ Ver tu origen · 15 s</button></div>'+
    '<div class="mode-grid">'+Object.keys(GAME_MODES).map(function(id){
      var m=GAME_MODES[id];
      return '<article class="mode-card '+(gameMode===id?"on":"")+'"><strong>'+m.label+
        (gameMode===id?' · estás aquí':"")+"</strong><p>"+m.desc+"</p>"+
        (modeSaves[id]?'<span class="guide-pill">Universo guardado en este modo</span>':"")+
        '<div class="guide-actions"><button type="button" class="guide-btn-action '+(gameMode===id?"":"primary")+
        '" data-guide-action="mode" data-mode="'+id+'"'+(gameMode===id?" disabled":"")+">"+
        (gameMode===id?"Modo actual":modeSaves[id]?"Volver a mi universo "+m.label:"Crear universo "+m.label)+
        "</button></div></article>";
    }).join("")+"</div>";
  if(gameMode==="historia")
    html+='<div class="guide-report"><strong>Capítulo '+chapter.n+" · "+escapeGuideHtml(chapter.title)+
      "</strong><p>Seis capítulos con objetivos claros te llevan de la primera vida al Tipo IV: cada uno dice qué lograr, cómo, cuánto llevas y qué ganas. El árbol de tecnología muestra qué viene y qué necesitas.</p>"+
      '<div class="guide-actions"><button type="button" class="guide-btn-action amber" data-guide-action="pane" data-pane="objetivos">Ver capítulos y árbol</button></div></div>';
  if(gameMode==="solitario"){
    ensureGuideState();
    html+='<div class="guide-report"><strong>Tu ritmo, sin capítulos</strong><p>'+
      "Nara informa "+(guideState.reportEvery?"cada "+Math.round(guideState.reportEvery/60)+" minutos":"solo cuando se lo pides")+
      ", deja dos encargos opcionales a la vez y las decisiones llegan espaciadas. "+
      "La lista de tareas sugiere, no obliga: el regreso al Tipo IV sigue ahí para cuando quieras constancia, sin nadie empujando. El árbol de tecnología sí está para consultarlo cuando quieras ver qué viene.</p>"+
      '<div class="guide-actions"><button type="button" class="guide-btn-action" data-guide-action="pane" data-pane="objetivos">Ver árbol de tecnología</button></div></div>';
  }
  if(isCreative())
    html+='<div class="guide-actions"><button type="button" class="guide-btn-action amber" data-guide-action="creative-unlock">Desbloquear todo ahora</button></div>'+
      '<p class="guide-empty">Creativo es infinito solo aquí. Su fe, fondos, tecnología y colonias no pueden pasar a Historia, Solitario ni a ningún universo conectado: sería trampa.</p>';
  html+='<div class="guide-form-grid" style="margin-top:12px">'+
    '<label class="guide-field">Semilla de tu universo<input id="universeSeedInput" maxlength="24" value="'+
    escapeGuideHtml(currentUniverseSeed())+'"'+(gameMode==="historia"?" disabled":"")+'></label>'+
    '<div class="guide-actions" style="align-items:end">'+
    '<button type="button" class="guide-btn-action primary" data-guide-action="apply-seed"'+
    (gameMode==="historia"?" disabled":"")+'>Crear universo con esta semilla</button>'+
    '<button type="button" class="guide-btn-action" data-guide-action="copy-seed">Copiar semilla</button></div></div>'+
    (gameMode==="historia"?
      '<p class="guide-empty">En Historia la semilla es tu destino dentro de este exilio: puedes copiarla, pero no elegirla ni buscar un planeta mejor. Caíste al azar; solo tu apariencia fue tuya. Abandonar el exilio solo da una nueva caída al azar. En Solitario y Creativo sí eliges semilla y preferencia, creando un universo nuevo.</p>':"");
  html+='<h3 style="margin-top:16px">Galaxia de tu semilla · Tipo '+Math.min(4,eco.megaStage+(galaxy.type4?1:0))+
    (galaxy.type4?" alcanzado":"")+"</h3>"+
    "<p>Sistemas vecinos generados por tu semilla. Observar pide tecnología 55; comerciar abre pactos; colonizar o someter pide civilización Tipo III, fe, fondos y materiales. Tres colonias con Tipo III sostenido despiertan el Tipo IV y reabren el Umbral.</p>"+
    '<div class="guide-sectors">'+galaxy.neighbors.map(function(n){
      return '<article class="guide-sector"><div class="guide-sector-top"><div><strong>'+escapeGuideHtml(n.name)+
        '</strong><div class="guide-sector-meta">'+n.dist+" años luz · "+escapeGuideHtml(n.kind)+
        " · civilización Tipo "+n.civ+" · "+escapeGuideHtml(n.temperament)+"</div></div>"+
        '<span class="guide-pill">'+escapeGuideHtml(n.state)+"</span></div>"+
        '<div class="guide-actions">'+
        '<button type="button" class="guide-btn-action" data-guide-action="galaxy-observe" data-neighbor="'+n.id+'">Observar</button>'+
        '<button type="button" class="guide-btn-action" data-guide-action="galaxy-trade" data-neighbor="'+n.id+'">Comerciar / pacto</button>'+
        '<button type="button" class="guide-btn-action amber" data-guide-action="galaxy-colonize" data-neighbor="'+n.id+'">Colonizar · Tipo III</button>'+
        '<button type="button" class="guide-btn-action" data-guide-action="galaxy-conquer" data-neighbor="'+n.id+'">Someter · Tipo III</button>'+
        "</div></article>";
    }).join("")+"</div>";
  html+='<div class="guide-lock" style="margin-top:14px"><strong>Tu universo: privado y conectable.</strong> '+
    "Decisión confirmada: cada exiliado tendrá su propio universo —su semilla, sus civilizaciones y su historia— y podrá descubrir, visitar, comerciar o luchar con universos de otros cuando exista la versión con servidor, que guardará el estado oficial y simulará la evolución aunque cierres el navegador. Esta versión estática todavía no tiene servidor ni otros jugadores, y no simula jugadores falsos como si fueran reales. "+
    "La regla anti-trampa ya está puesta: Creativo vive sellado en su universo aislado y nada suyo puede entrar a Historia, Solitario ni a ningún universo conectado. "+
    "El tiempo es acelerado y configurable en Opciones → Tu universo (Recomendado: 1 minuto real = 1 día simulado): al importar tu partida, tu mundo amanece avanzado según el tiempo real que pasó y Nara te deja el Informe del universo en Reportes. Ahí también decides si tu universo acepta conexiones o queda sellado.</div>";
  html+="</section>";
  return html;
}

/* ================= Lore: el exiliado Tipo IV =================
   Por qué solo estás tú: cruzaste el Umbral solo y la ruta se rompió.
   Este universo ya estaba habitado por civilizaciones alienígenas
   previas a tu caída, pero tu ancla solo pudo fijarse en un planeta
   sin civilización, así que te materializaste en un solo ser sobre
   un mundo desnudo. Nara es
   el eco navegante de la puerta; El Primero, tu ancla viva. Solo una
   civilización Tipo IV genera resonancia suficiente para reabrir el
   Umbral y devolverte a tu dimensión. */
var LORE_DURATION=15000, LORE_SHOT_MS=2500;
var LORE_SHOTS=[
  {narration:"Naciste en una civilización Tipo IV: tu pueblo habitaba dimensiones, no planetas."},
  {narration:"Cruzaste el Umbral solo. La ruta se rompió y los tuyos quedaron al otro lado."},
  {narration:"Este universo no podía sostener tu forma infinita. Te materializaste en un solo ser: solo tu apariencia quedó en tus manos."},
  {narration:"Y no llegaste a un universo vacío: las civilizaciones alienígenas ya existían. Pero tu ancla solo pudo fijarse en un mundo sin civilización: caíste al azar en un planeta desnudo."},
  {narration:"Los vecinos no te conocen ni su fe es tuya. La salida es empezar desde cero: sembrar tu vida y guiar tu civilización hasta el Tipo IV."},
  {narration:"Cuando lo logre, el Umbral volverá a abrirse. Entonces podrás volver a casa."}
];
var loreScreen=$("loreScreen"), loreNarration=$("loreNarration");
var loreCanvas=$("loreCanvas"), loreCtx=loreCanvas?loreCanvas.getContext("2d"):null;
var loreArt=null, loreCanvasW=0, loreCanvasH=0;
var loreElapsed=0,loreStartedAt=0,lorePlaying=false,loreEnded=false,loreRaf=null;
var loreLastShot=-1,loreSoundOn=false,loreInvoker=null,loreAutoDone=false;
var loreResumeAfterHidden=false,loreCloseTimer=null;
/* Regla del dueño (2026-12-20): la animación de la historia solo
   sale sola una vez, la primera vez que se abre el juego en este
   dispositivo. Del resto no sale más por su cuenta en ningún
   arranque, recarga ni cambio de modo; solo vuelve si el jugador
   la pide a mano (▶ Origen · 15 s en el inicio, Guía o Ayuda).
   La marca «ya la vi» vive en el dispositivo y también viaja en
   el archivo de partida (mv-10), así importar un universo ya
   empezado tampoco la repite. Si el navegador no deja guardar
   la marca (modo privado), manda la memoria de la sesión y no
   se repite mientras la pestaña viva. Cuando exista cuenta con
   servidor, esta misma marca vivirá en la cuenta del jugador.
   La versión de la clave permite presentar una cinemática nueva
   una única vez si algún día se rehace la de origen. */
var LORE_INTRO_SEEN_KEY="mundo-vivo:lore-intro-vista:v1";
var loreIntroSeen=false;
function loreIntroWasSeen(){
  if(loreIntroSeen) return true;
  try{
    if(window.localStorage&&
       window.localStorage.getItem(LORE_INTRO_SEEN_KEY)==="1")
      loreIntroSeen=true;
  }catch(e){ /* sin almacenamiento: queda la marca de sesión */ }
  return loreIntroSeen;
}
function markLoreIntroSeen(){
  loreIntroSeen=true;
  loreAutoDone=true;
  try{
    if(window.localStorage)
      window.localStorage.setItem(LORE_INTRO_SEEN_KEY,"1");
  }catch(e){ /* sin almacenamiento: queda la marca de sesión */ }
}
function loreSeeded(seed){
  var s=seed>>>0;
  return function(){
    s=(s*1664525+1013904223)>>>0;
    return s/4294967296;
  };
}
function buildLoreScene(){
  buildLoreArt();
}
function loreCue(shot){
  if(!loreSoundOn||typeof tone!=="function") return;
  if(shot===0){
    tone(65.41,2.3,"sine",0.052);
    [261.63,392,523.25,783.99].forEach(function(f,i){ tone(f,1.45,"triangle",0.038,null,i*0.18); });
  }else if(shot===1){
    noiseBurst(0.82,0.115,950);
    tone(880,1.35,"sine",0.052,82,0.06);
    tone(55,1.7,"sine",0.070,null,0.34);
    tone(1567.98,0.72,"sine",0.026,392,0.42);
  }else if(shot===2){
    noiseBurst(1.25,0.085,1700);
    tone(164.81,1.9,"sine",0.048,987.77);
    [523.25,659.25,1046.5].forEach(function(f,i){ tone(f,0.82,"triangle",0.034,null,1.18+i*0.13); });
  }else if(shot===3){
    tone(73.42,2.1,"sine",0.062);
    tone(110,1.8,"triangle",0.038,null,0.22);
    tone(587.33,1.15,"sine",0.030,146.83,0.58);
    tone(49,0.9,"sine",0.075,null,1.92);
  }else if(shot===4){
    [392,523.25,659.25,783.99,1046.5].forEach(function(f,i){ tone(f,0.72,"triangle",0.040,null,i*0.24); });
    tone(130.81,2.1,"sine",0.042);
  }else if(shot===5){
    tone(98,2.3,"sine",0.052);
    [392,523.25,659.25,783.99,1046.5,1318.51].forEach(function(f,i){ tone(f,1.15,"triangle",0.042,null,i*0.16); });
  }
}
/* ---------- Motor visual de la apertura ----------
   Seis planos pintados por fotograma en un lienzo a pantalla
   completa. Todo es determinista según el tiempo de la
   cinemática: pausar, buscar un plano o repetirla muestra
   exactamente la misma imagen, y el movimiento reducido deja
   una composición fija por plano. */
function loreFade(p,a,b){ return clamp((p-a)/(b-a),0,1); }
function loreEase(p){ p=clamp(p,0,1); return p<0.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2; }
function loreOut(p){ p=clamp(p,0,1); return 1-Math.pow(1-p,3); }
function loreHash(n){ var x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
function loreRgba(hex,alpha){
  var n=parseInt(hex.slice(1),16);
  return "rgba("+((n>>16)&255)+","+((n>>8)&255)+","+(n&255)+","+clamp(alpha,0,1)+")";
}
function loreGlow(ctx,x,y,r,color,alpha){
  if(r<=0||alpha<=0) return;
  var g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,loreRgba(color,alpha));
  g.addColorStop(0.42,loreRgba(color,alpha*0.34));
  g.addColorStop(1,loreRgba(color,0));
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
}
function loreFlare(ctx,x,y,w,color,alpha){
  if(alpha<=0) return;
  var g=ctx.createLinearGradient(x-w/2,y,x+w/2,y);
  g.addColorStop(0,loreRgba(color,0));
  g.addColorStop(0.5,loreRgba(color,alpha));
  g.addColorStop(1,loreRgba(color,0));
  ctx.save();
  ctx.globalCompositeOperation="screen";
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.ellipse(x,y,w/2,Math.max(1.2,w*0.006),0,0,Math.PI*2); ctx.fill();
  ctx.restore();
}
function buildLoreArt(){
  if(loreArt) return loreArt;
  var rng=loreSeeded(20261219), i;
  var art={stars:[],dust:[],nebula:[],fragments:[],city:[],particles:[],buildings:[],grass:[],windows:[]};
  for(i=0;i<360;i++) art.stars.push({
    x:rng(),y:rng(),r:0.45+Math.pow(rng(),2.2)*2.15,depth:0.18+rng()*0.82,
    phase:rng()*Math.PI*2,tint:rng()
  });
  for(i=0;i<76;i++) art.dust.push({
    x:rng(),y:rng(),r:5+rng()*34,depth:0.35+rng()*0.65,phase:rng()*Math.PI*2
  });
  for(i=0;i<22;i++) art.nebula.push({
    x:rng(),y:rng()*0.92,r:0.13+rng()*0.30,phase:rng()*Math.PI*2,tone:rng()
  });
  for(i=0;i<54;i++) art.fragments.push({
    angle:rng()*Math.PI*2,dist:0.72+rng()*0.72,size:3+rng()*17,
    rot:rng()*Math.PI*2,speed:(rng()-0.5)*0.7,phase:rng()*Math.PI*2
  });
  for(i=0;i<210;i++) art.city.push({
    angle:rng()*Math.PI*2,dist:Math.sqrt(rng())*0.88,phase:rng()*Math.PI*2,size:0.7+rng()*1.9
  });
  for(i=0;i<190;i++) art.particles.push({
    angle:rng()*Math.PI*2,dist:0.18+Math.pow(rng(),0.72)*1.15,
    speed:0.35+rng()*1.25,size:0.7+rng()*2.6,phase:rng()*Math.PI*2
  });
  var bx=0.585;
  for(i=0;i<34&&bx<1.04;i++){
    var bw=0.014+rng()*0.026;
    art.buildings.push({x:bx,w:bw,h:0.08+Math.pow(rng(),1.5)*0.34,seed:i*17.31+4.7});
    bx+=bw+0.003+rng()*0.010;
  }
  for(i=0;i<220;i++) art.grass.push({
    x:rng(),depth:rng(),h:8+rng()*34,lean:(rng()-0.5)*18,phase:rng()*Math.PI*2
  });
  for(i=0;i<260;i++) art.windows.push({x:rng(),y:rng(),phase:rng()*Math.PI*2});
  loreArt=art;
  return art;
}
function loreBackground(ctx,W,H,top,mid,bottom){
  var g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,top); g.addColorStop(0.54,mid); g.addColorStop(1,bottom);
  ctx.fillStyle=g; ctx.fillRect(-W*0.08,-H*0.08,W*1.16,H*1.16);
}
function loreNebula(ctx,W,H,t,palette,alpha,drift){
  var art=buildLoreArt(),i,n,x,y,r,g;
  ctx.save();
  ctx.globalCompositeOperation="screen";
  for(i=0;i<art.nebula.length;i++){
    n=art.nebula[i];
    x=(n.x+Math.sin(t*0.025+n.phase)*0.012+(drift||0)*n.r*0.08)*W;
    y=(n.y+Math.cos(t*0.019+n.phase)*0.010)*H;
    r=n.r*Math.max(W,H)*0.72;
    g=ctx.createRadialGradient(x,y,0,x,y,r);
    var color=palette[Math.floor(n.tone*palette.length)%palette.length];
    g.addColorStop(0,loreRgba(color,alpha*(0.10+n.tone*0.13)));
    g.addColorStop(0.55,loreRgba(color,alpha*0.045));
    g.addColorStop(1,loreRgba(color,0));
    ctx.fillStyle=g;
    ctx.beginPath(); ctx.ellipse(x,y,r,r*0.58,n.phase,0,Math.PI*2); ctx.fill();
  }
  /* Filamentos de gas: pinceladas curvas sobre los halos. */
  ctx.lineCap="round";
  for(i=0;i<46;i++){
    n=art.nebula[i%art.nebula.length];
    x=(n.x+(loreHash(i*13.7)-0.5)*0.34)*W;
    y=(n.y+(loreHash(i*19.3)-0.5)*0.30)*H;
    var len=(0.08+loreHash(i*7.9)*0.24)*W;
    var bend=(loreHash(i*11.1)-0.5)*H*0.16;
    var filColor=palette[i%palette.length];
    for(var pass=0;pass<3;pass++){
      ctx.strokeStyle=loreRgba(filColor,alpha*(0.018+pass*0.014));
      ctx.lineWidth=(13-pass*3.6)*(0.65+loreHash(i*5.3)*0.8);
      ctx.beginPath();
      ctx.moveTo(x-len/2,y+bend*0.24);
      ctx.bezierCurveTo(x-len*0.18,y-bend,x+len*0.20,y+bend,x+len/2,y-bend*0.20);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function loreStarfield(ctx,W,H,t,alpha,camX,camY,warp){
  var art=buildLoreArt(),i,s,x,y,tw,r;
  ctx.save();
  ctx.globalCompositeOperation="screen";
  for(i=0;i<art.stars.length;i++){
    s=art.stars[i];
    x=((s.x*W-(camX||0)*s.depth)%(W+30)+(W+30))%(W+30)-15;
    y=((s.y*H-(camY||0)*s.depth)%(H+30)+(H+30))%(H+30)-15;
    tw=0.58+0.42*Math.sin(t*(0.7+s.depth)+s.phase);
    r=s.r*(0.75+s.depth*0.55);
    ctx.fillStyle=s.tint>0.82?"rgba(255,226,168,"+(alpha*tw)+")":
      s.tint>0.55?"rgba(190,242,255,"+(alpha*tw)+")":"rgba(255,255,255,"+(alpha*tw*0.9)+")";
    if(warp&&s.depth>0.48){
      var dx=x-W/2,dy=y-H/2,len=Math.max(1,Math.hypot(dx,dy));
      var streak=warp*s.depth*(18+len*0.16);
      ctx.strokeStyle=ctx.fillStyle;
      ctx.lineWidth=Math.max(0.6,r*0.72);
      ctx.beginPath(); ctx.moveTo(x-dx/len*streak,y-dy/len*streak); ctx.lineTo(x,y); ctx.stroke();
    }else{
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
      if(s.depth>0.86&&r>1.55){
        ctx.strokeStyle="rgba(220,250,255,"+(alpha*tw*0.34)+")";
        ctx.lineWidth=0.7;
        ctx.beginPath();
        ctx.moveTo(x-r*4.2,y); ctx.lineTo(x+r*4.2,y);
        ctx.moveTo(x,y-r*4.2); ctx.lineTo(x,y+r*4.2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
function loreDust(ctx,W,H,t,alpha,camX){
  var art=buildLoreArt(),i,d,x,y;
  ctx.save();
  ctx.globalCompositeOperation="screen";
  for(i=0;i<art.dust.length;i++){
    d=art.dust[i];
    x=((d.x*W+Math.sin(t*0.11+d.phase)*18-(camX||0)*d.depth)%(W+90)+(W+90))%(W+90)-45;
    y=d.y*H+Math.cos(t*0.09+d.phase)*13;
    loreGlow(ctx,x,y,d.r,d.depth>0.72?"#ffe2a8":"#8ff5dc",alpha*(0.025+d.depth*0.055));
  }
  ctx.restore();
}
function lorePortal(ctx,x,y,r,t,options){
  options=options||{};
  var open=options.open==null?1:options.open;
  var crack=options.crack||0, alpha=options.alpha==null?1:options.alpha;
  var tilt=options.tilt||0, i,a,rr;
  if(r<=2||alpha<=0||open<=0) return;
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.translate(x,y); ctx.rotate(tilt);
  ctx.scale(1,options.squash||0.94);
  loreGlow(ctx,0,0,r*1.72,"#2ee6b8",0.20*open);
  loreGlow(ctx,0,0,r*1.24,"#5b8cff",0.20*open);
  /* Disco interior: profundidad, no un círculo plano. */
  var inner=ctx.createRadialGradient(-r*0.22,-r*0.28,r*0.03,0,0,r);
  inner.addColorStop(0,"rgba(255,255,255,"+(0.96*open)+")");
  inner.addColorStop(0.18,"rgba(190,255,238,"+(0.94*open)+")");
  inner.addColorStop(0.42,"rgba(46,230,184,"+(0.82*open)+")");
  inner.addColorStop(0.68,"rgba(49,95,214,"+(0.88*open)+")");
  inner.addColorStop(0.88,"rgba(35,22,105,"+(0.94*open)+")");
  inner.addColorStop(1,"rgba(5,4,36,"+(0.98*open)+")");
  ctx.fillStyle=inner;
  ctx.beginPath(); ctx.arc(0,0,r*open,0,Math.PI*2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(0,0,r*open,0,Math.PI*2); ctx.clip();
  ctx.globalCompositeOperation="screen";
  for(i=0;i<4;i++){
    ctx.strokeStyle=i%2?"rgba(199,125,255,.42)":"rgba(255,255,255,.48)";
    ctx.lineWidth=r*(0.018+i*0.006);
    ctx.beginPath();
    for(var k=0;k<=90;k++){
      var q=k/90, ang=t*(0.24+i*0.07)+i*1.72+q*4.7;
      rr=r*open*(0.08+q*0.86);
      var px=Math.cos(ang)*rr,py=Math.sin(ang)*rr;
      if(k===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.stroke();
  }
  var art=buildLoreArt();
  for(i=0;i<90;i++){
    var s=art.stars[(i*3)%art.stars.length];
    a=s.phase+t*(0.08+s.depth*0.12); rr=r*open*Math.sqrt(s.x)*0.92;
    ctx.fillStyle="rgba(255,255,255,"+(0.24+s.depth*0.58)+")";
    ctx.beginPath(); ctx.arc(Math.cos(a)*rr,Math.sin(a)*rr,0.7+s.r*0.8,0,Math.PI*2); ctx.fill();
  }
  var shade=ctx.createLinearGradient(-r,-r,r,r);
  shade.addColorStop(0,"rgba(255,255,255,.20)");
  shade.addColorStop(0.48,"rgba(255,255,255,0)");
  shade.addColorStop(1,"rgba(0,0,24,.48)");
  ctx.globalCompositeOperation="source-over";
  ctx.fillStyle=shade; ctx.fillRect(-r,-r,r*2,r*2);
  ctx.restore();
  /* Disco de acreción y lente gravitacional: la puerta deforma
     la luz a su alrededor, no es un aro pegado sobre el fondo. */
  ctx.save();
  ctx.globalCompositeOperation="screen";
  ctx.lineCap="round";
  for(i=0;i<26;i++){
    var diskA=t*(0.16+(i%5)*0.018)+i/26*Math.PI*2;
    var diskR=r*(1.10+(i%4)*0.055);
    ctx.strokeStyle=i%5===0?"rgba(255,226,168,.34)":"rgba(143,245,220,.26)";
    ctx.lineWidth=Math.max(1,r*(0.010+(i%3)*0.006));
    ctx.beginPath();
    ctx.ellipse(0,0,diskR,diskR*0.34,-0.16,diskA,diskA+0.42+(i%4)*0.10);
    ctx.stroke();
  }
  ctx.strokeStyle="rgba(190,255,238,.30)";
  ctx.lineWidth=Math.max(1,r*0.012);
  ctx.beginPath(); ctx.ellipse(0,0,r*1.16,r*1.02,0,Math.PI*1.08,Math.PI*1.72); ctx.stroke();
  ctx.strokeStyle="rgba(255,209,102,.24)";
  ctx.beginPath(); ctx.ellipse(0,0,r*1.22,r*1.06,0,Math.PI*0.08,Math.PI*0.62); ctx.stroke();
  ctx.restore();
  /* Anillos contrarrotantes con runas y segmentos de luz. */
  for(i=0;i<3;i++){
    var ringR=r*(1.035+i*0.085), speed=(i%2?-1:1)*(0.10+i*0.045);
    ctx.strokeStyle=i===0?"rgba(255,243,196,.92)":i===1?"rgba(143,245,220,.78)":"rgba(255,209,102,.62)";
    ctx.lineWidth=Math.max(1.2,r*(i===0?0.026:0.014));
    ctx.lineCap="round";
    var segments=i===0?18:28;
    for(var j=0;j<segments;j++){
      if((j+i)%5===3) continue;
      var a0=t*speed+j/segments*Math.PI*2;
      var a1=a0+(Math.PI*2/segments)*(i===0?0.58:0.42);
      ctx.beginPath(); ctx.arc(0,0,ringR,a0,a1); ctx.stroke();
    }
  }
  ctx.strokeStyle="rgba(255,255,255,.72)";
  ctx.lineWidth=Math.max(1,r*0.008);
  for(i=0;i<48;i++){
    a=i/48*Math.PI*2+t*0.035;
    var innerR=r*1.205, outerR=r*(i%4===0?1.285:1.245);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a)*innerR,Math.sin(a)*innerR);
    ctx.lineTo(Math.cos(a)*outerR,Math.sin(a)*outerR);
    ctx.stroke();
  }
  /* Fragmentos en órbita: esquirlas alargadas, no confeti. */
  for(i=0;i<art.fragments.length;i++){
    if(i%3===2&&crack<0.25) continue;
    var f=art.fragments[i];
    a=f.angle+t*(0.055+f.speed*0.05)+crack*f.speed*1.7;
    rr=r*(1.16+f.dist*0.34+crack*(0.25+f.dist*0.55));
    var fx=Math.cos(a)*rr, fy=Math.sin(a)*rr*0.82;
    var fs=f.size*(r/330)*(0.42+f.dist*0.30);
    ctx.save(); ctx.translate(fx,fy); ctx.rotate(a+Math.PI/2+f.rot*0.22+t*f.speed*0.35+crack*1.4);
    ctx.fillStyle=i%5===0?"rgba(255,226,168,.58)":"rgba(170,225,255,.46)";
    ctx.beginPath();
    ctx.moveTo(-fs*1.55,0); ctx.lineTo(-fs*0.25,-fs*0.34);
    ctx.lineTo(fs*1.65,-fs*0.08); ctx.lineTo(fs*0.30,fs*0.38);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.30)"; ctx.lineWidth=0.7; ctx.stroke();
    ctx.restore();
  }
  if(crack>0){
    ctx.save();
    ctx.globalCompositeOperation="screen";
    ctx.lineCap="round"; ctx.lineJoin="round";
    var branches=[
      [[0.03,-1.18],[-0.08,-0.72],[0.10,-0.38],[-0.04,0.02],[0.13,0.42],[0.02,0.82],[0.10,1.20]],
      [[-0.04,0.02],[-0.38,0.16],[-0.72,0.08],[-1.05,0.24]],
      [[0.10,-0.38],[0.44,-0.52],[0.78,-0.44],[1.08,-0.62]],
      [[-0.08,-0.72],[-0.42,-0.88],[-0.76,-0.80]],
      [[0.13,0.42],[0.46,0.62],[0.82,0.58]]
    ];
    branches.forEach(function(branch,bi){
      var shown=Math.max(2,Math.ceil(branch.length*clamp(crack*1.25-bi*0.08,0,1)));
      for(var pass=0;pass<3;pass++){
        ctx.strokeStyle=pass===0?"rgba(46,230,184,.28)":pass===1?"rgba(255,255,255,.72)":"rgba(255,243,196,.96)";
        ctx.lineWidth=r*(pass===0?0.045:pass===1?0.020:0.009);
        ctx.beginPath();
        for(var q=0;q<shown;q++){
          var px=branch[q][0]*r,py=branch[q][1]*r;
          if(q===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
        }
        ctx.stroke();
      }
    });
    ctx.restore();
  }
  loreFlare(ctx,0,0,r*3.4,"#8ff5dc",0.20*open);
  loreGlow(ctx,0,0,r*0.34,"#ffffff",0.34*open);
  ctx.restore();
}
function loreBeing(ctx,x,y,h,t,options){
  options=options||{};
  var alpha=options.alpha==null?1:options.alpha;
  var material=options.material==null?0.35:options.material;
  var reach=options.reach||0, lean=options.lean||0, flip=options.flip?-1:1;
  if(alpha<=0||h<=4) return;
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.translate(x,y);
  ctx.scale(flip*h/420,h/420);
  ctx.rotate(lean+Math.sin(t*0.72)*0.008);
  loreGlow(ctx,0,-12,205,material>0.72?"#ffd166":"#2ee6b8",0.20+material*0.08);
  /* Capas y cintas: la forma infinita nunca queda del todo quieta. */
  for(var layer=0;layer<3;layer++){
    var sway=Math.sin(t*(0.72+layer*0.16)+layer*1.7)*15;
    var grad=ctx.createLinearGradient(0,-150,0,220);
    grad.addColorStop(0,"rgba(46,230,184,"+(0.16-layer*0.035)+")");
    grad.addColorStop(0.55,"rgba(49,95,214,"+(0.20-layer*0.04)+")");
    grad.addColorStop(1,"rgba(5,8,38,0)");
    ctx.fillStyle=grad;
    ctx.beginPath();
    ctx.moveTo(-34-layer*13,-92);
    ctx.bezierCurveTo(-118-layer*24+sway,12,-92-layer*18+sway,128,-138-layer*28+sway,224);
    ctx.bezierCurveTo(-58,190,-34,88,-18,-58);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34+layer*13,-92);
    ctx.bezierCurveTo(112+layer*22-sway,4,96+layer*16-sway,118,142+layer*26-sway,218);
    ctx.bezierCurveTo(58,188,34,84,18,-58);
    ctx.closePath(); ctx.fill();
  }
  /* Mangas y brazos: volumen de manto, no líneas de muñeco. */
  ctx.lineCap="round";
  var handR={x:lerp(104,154,reach),y:lerp(62,-34,reach)};
  var handL={x:-112,y:88+Math.sin(t*0.8)*5};
  function sleeve(side,hand){
    var shoulderX=side*38,shoulderY=-58;
    var elbowX=side*92,elbowY=lerp(8,-24,side>0?reach:0.18);
    var grad=ctx.createLinearGradient(shoulderX,shoulderY,hand.x,hand.y);
    grad.addColorStop(0,"rgba(24,38,92,.98)");
    grad.addColorStop(0.58,"rgba(7,14,48,.98)");
    grad.addColorStop(1,"rgba(2,5,26,.98)");
    ctx.fillStyle=grad;
    ctx.beginPath();
    ctx.moveTo(shoulderX-side*8,shoulderY-20);
    ctx.quadraticCurveTo(elbowX+side*18,elbowY-24,hand.x+side*10,hand.y-9);
    ctx.quadraticCurveTo(hand.x-side*4,hand.y+18,hand.x-side*18,hand.y+22);
    ctx.quadraticCurveTo(elbowX-side*20,elbowY+30,shoulderX-side*24,shoulderY+34);
    ctx.quadraticCurveTo(shoulderX-side*30,shoulderY+2,shoulderX-side*8,shoulderY-20);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=side>0?"rgba(255,209,102,.54)":"rgba(143,245,220,.50)";
    ctx.lineWidth=2.6;
    ctx.beginPath();
    ctx.moveTo(shoulderX+side*4,shoulderY-16);
    ctx.quadraticCurveTo(elbowX+side*14,elbowY-18,hand.x+side*6,hand.y-7);
    ctx.stroke();
    ctx.strokeStyle="rgba(125,211,252,.20)"; ctx.lineWidth=1.6;
    ctx.beginPath();
    ctx.moveTo(shoulderX-side*12,shoulderY+18);
    ctx.quadraticCurveTo(elbowX-side*8,elbowY+16,hand.x-side*12,hand.y+14);
    ctx.stroke();
  }
  sleeve(-1,handL);
  sleeve(1,handR);
  loreGlow(ctx,handL.x,handL.y,30,"#8ff5dc",0.36);
  loreGlow(ctx,handR.x,handR.y,42,"#ffd166",0.48+reach*0.24);
  ctx.fillStyle="#fff3c4";
  ctx.beginPath(); ctx.arc(handR.x,handR.y,5.6,0,Math.PI*2); ctx.fill();
  /* Torso: hombros, cintura, pliegues y un interior de estrellas. */
  var body=new Path2D();
  body.moveTo(-72,204);
  body.bezierCurveTo(-62,104,-54,8,-44,-48);
  body.bezierCurveTo(-38,-82,-20,-102,0,-104);
  body.bezierCurveTo(20,-102,38,-82,44,-48);
  body.bezierCurveTo(54,8,62,104,72,204);
  body.bezierCurveTo(38,222,-38,222,-72,204);
  body.closePath();
  var bodyGrad=ctx.createLinearGradient(-78,-150,82,226);
  bodyGrad.addColorStop(0,material>0.65?"#1b2a66":"#c9f6ff");
  bodyGrad.addColorStop(0.30,material>0.65?"#0a1748":"#5fb9dd");
  bodyGrad.addColorStop(0.68,"#050a2c");
  bodyGrad.addColorStop(1,"#01020d");
  ctx.globalAlpha*=0.36+material*0.64;
  ctx.fillStyle=bodyGrad; ctx.fill(body);
  ctx.globalAlpha/=0.36+material*0.64;
  ctx.save(); ctx.clip(body);
  var art=buildLoreArt();
  for(var i=0;i<62;i++){
    var s=art.stars[(i*5)%art.stars.length];
    var sx=(s.x-0.5)*128, sy=-92+s.y*300;
    ctx.fillStyle="rgba(255,255,255,"+((1-material*0.58)*(0.14+s.depth*0.52))+")";
    ctx.beginPath(); ctx.arc(sx,sy,0.7+s.r*0.62,0,Math.PI*2); ctx.fill();
  }
  var innerLight=ctx.createLinearGradient(-72,0,72,0);
  innerLight.addColorStop(0,"rgba(46,230,184,.24)");
  innerLight.addColorStop(0.48,"rgba(255,255,255,0)");
  innerLight.addColorStop(1,"rgba(255,209,102,.18)");
  ctx.fillStyle=innerLight; ctx.fillRect(-82,-122,164,350);
  ctx.strokeStyle="rgba(2,6,28,.52)"; ctx.lineWidth=5; ctx.lineCap="round";
  [-42,-18,14,40].forEach(function(fx,fi){
    ctx.beginPath();
    ctx.moveTo(fx,-58+fi*8);
    ctx.bezierCurveTo(fx-8,42,fx+7,126,fx-4,208);
    ctx.stroke();
  });
  ctx.strokeStyle="rgba(143,245,220,.20)"; ctx.lineWidth=1.8;
  [-30,2,28].forEach(function(fx){
    ctx.beginPath(); ctx.moveTo(fx,-64);
    ctx.bezierCurveTo(fx+5,38,fx-6,128,fx+3,210); ctx.stroke();
  });
  /* Manto de hombros: la silueta se lee como figura, no como cono. */
  var mantle=ctx.createLinearGradient(-76,-104,76,28);
  mantle.addColorStop(0,"rgba(46,230,184,.20)");
  mantle.addColorStop(0.5,"rgba(10,23,72,.72)");
  mantle.addColorStop(1,"rgba(255,209,102,.16)");
  ctx.fillStyle=mantle;
  ctx.beginPath();
  ctx.moveTo(-58,-66);
  ctx.bezierCurveTo(-28,-104,28,-104,58,-66);
  ctx.bezierCurveTo(48,-18,24,12,0,22);
  ctx.bezierCurveTo(-24,12,-48,-18,-58,-66);
  ctx.closePath(); ctx.fill();
  /* Bordado de constelación y costuras de luz en el manto. */
  ctx.save(); ctx.globalCompositeOperation="screen";
  var embroidery=[[-38,-58],[-18,-76],[4,-62],[26,-82],[42,-52],[18,-34],[-8,-42],[-30,-28]];
  ctx.strokeStyle="rgba(143,245,220,.34)"; ctx.lineWidth=1.3;
  ctx.beginPath();
  embroidery.forEach(function(pt,i){ if(i===0) ctx.moveTo(pt[0],pt[1]); else ctx.lineTo(pt[0],pt[1]); });
  ctx.stroke();
  embroidery.forEach(function(pt,i){
    ctx.fillStyle=i%3?"rgba(190,255,238,.78)":"rgba(255,226,168,.88)";
    ctx.beginPath(); ctx.arc(pt[0],pt[1],i%3?1.7:2.4,0,Math.PI*2); ctx.fill();
  });
  ctx.strokeStyle="rgba(255,209,102,.28)"; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(-52,-62); ctx.bezierCurveTo(-24,-18,24,-18,52,-62); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle="rgba(190,255,238,.58)";
  ctx.lineWidth=2.6; ctx.stroke(body);
  ctx.strokeStyle="rgba(255,209,102,.72)";
  ctx.lineWidth=2.1;
  ctx.beginPath();
  ctx.moveTo(44,-48); ctx.bezierCurveTo(54,8,62,104,72,204);
  ctx.stroke();
  /* Capucha y rostro en sombra: solo el borde de luz lo define. */
  ctx.save();
  var hoodGrad=ctx.createLinearGradient(-52,-190,54,-72);
  hoodGrad.addColorStop(0,"rgba(46,230,184,.34)");
  hoodGrad.addColorStop(0.42,"rgba(16,28,82,.98)");
  hoodGrad.addColorStop(1,"rgba(2,5,26,.98)");
  ctx.fillStyle=hoodGrad;
  ctx.beginPath();
  ctx.moveTo(-48,-70);
  ctx.bezierCurveTo(-58,-142,-34,-190,0,-196);
  ctx.bezierCurveTo(36,-190,58,-140,48,-70);
  ctx.bezierCurveTo(28,-92,-28,-92,-48,-70);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle="rgba(143,245,220,.46)"; ctx.lineWidth=2.2; ctx.stroke();
  var faceGrad=ctx.createRadialGradient(15,-150,2,-4,-132,54);
  faceGrad.addColorStop(0,material>0.65?"rgba(255,214,178,.78)":"rgba(255,255,255,.92)");
  faceGrad.addColorStop(0.26,material>0.65?"rgba(112,76,66,.88)":"rgba(110,190,230,.86)");
  faceGrad.addColorStop(0.62,"rgba(16,24,70,.97)");
  faceGrad.addColorStop(1,"rgba(2,5,26,.99)");
  ctx.fillStyle=faceGrad;
  ctx.beginPath(); ctx.ellipse(0,-132,27,40,0,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle="rgba(255,226,168,.58)"; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(0,-132,27,40,0,-0.72,1.15); ctx.stroke();
  if(material>0.42){
    ctx.save(); ctx.globalCompositeOperation="screen";
    ctx.strokeStyle="rgba(190,255,238,"+(0.38+material*0.42)+")";
    ctx.lineWidth=2.4; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(-15,-132); ctx.quadraticCurveTo(-10,-135,-5,-132); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5,-132); ctx.quadraticCurveTo(10,-135,15,-132); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  /* Halo roto: corona fina, ya no una rueda de confeti. */
  ctx.save();
  ctx.translate(0,-207); ctx.rotate(-0.07+Math.sin(t*0.42)*0.022);
  ctx.scale(1,0.28);
  for(var seg=0;seg<18;seg++){
    if(seg===5||seg===13) continue;
    var a0=t*0.10+seg/18*Math.PI*2;
    ctx.strokeStyle=seg%4?"rgba(255,209,102,.74)":"rgba(143,245,220,.68)";
    ctx.lineWidth=5; ctx.lineCap="round";
    ctx.beginPath(); ctx.arc(0,0,52,a0,a0+0.23); ctx.stroke();
  }
  ctx.restore();
  loreGlow(ctx,0,-8,50,"#ffd166",0.46);
  ctx.fillStyle="#fff3c4";
  ctx.beginPath(); ctx.arc(0,-8,9+Math.sin(t*2.1)*1.1,0,Math.PI*2); ctx.fill();
  loreFlare(ctx,0,-8,168,"#ffd166",0.16);
  /* Partículas que se condensan o se desprenden del cuerpo. */
  ctx.save(); ctx.globalCompositeOperation="screen";
  for(i=0;i<art.particles.length;i+=3){
    var pt=art.particles[i];
    var orbit=pt.angle+t*pt.speed*(material>0.55?0.55:1.05);
    var dist=lerp(238,74,loreOut(material))*(0.55+pt.dist*0.58);
    var px=Math.cos(orbit)*dist, py=-18+Math.sin(orbit)*dist*1.22;
    var pa=(1-material*0.78)*(0.12+0.44*Math.abs(Math.sin(t+pt.phase)));
    ctx.fillStyle=i%6===0?"rgba(255,226,168,"+pa+")":"rgba(143,245,220,"+pa+")";
    ctx.beginPath(); ctx.arc(px,py,pt.size,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function loreRingCity(ctx,x,y,rx,ry,t,alpha,tilt){
  if(alpha<=0) return;
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.translate(x,y); ctx.rotate(tilt||0);
  loreGlow(ctx,0,0,rx*0.72,"#5b8cff",0.13);
  for(var ring=0;ring<4;ring++){
    var scale=1-ring*0.20;
    ctx.strokeStyle=ring%2?"rgba(143,245,220,.52)":"rgba(125,211,252,.66)";
    ctx.lineWidth=Math.max(1,rx*0.006);
    ctx.beginPath(); ctx.ellipse(0,0,rx*scale,ry*scale,0,0,Math.PI*2); ctx.stroke();
    var towers=ring===0?54:36;
    for(var i=0;i<towers;i++){
      var a=i/towers*Math.PI*2+t*(ring%2?-0.018:0.024);
      var px=Math.cos(a)*rx*scale, py=Math.sin(a)*ry*scale;
      var hgt=(5+loreHash(i*3.7+ring*19)*22)*(rx/430);
      ctx.strokeStyle="rgba(190,242,255,.58)";
      ctx.lineWidth=Math.max(0.7,rx*0.0035);
      ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px,py-hgt); ctx.stroke();
      if(i%3===0){
        ctx.fillStyle=i%9===0?"rgba(255,226,168,.94)":"rgba(190,255,238,.86)";
        ctx.beginPath(); ctx.arc(px,py-hgt,Math.max(1,rx*0.006),0,Math.PI*2); ctx.fill();
      }
    }
  }
  loreGlow(ctx,0,0,rx*0.20,"#fff3c4",0.48);
  ctx.fillStyle="#fff7cf";
  ctx.beginPath(); ctx.arc(0,0,Math.max(2,rx*0.035),0,Math.PI*2); ctx.fill();
  loreFlare(ctx,0,0,rx*1.5,"#8ff5dc",0.16);
  ctx.restore();
}
function lorePlanet(ctx,x,y,r,t,options){
  options=options||{};
  var alive=options.alive||0, alpha=options.alpha==null?1:options.alpha;
  var rotation=options.rotation||0;
  if(alpha<=0||r<=4) return;
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.translate(x,y);
  loreGlow(ctx,0,0,r*1.34,alive>0.45?"#2ee6b8":"#7dd3fc",0.16+alive*0.10);
  var sphere=ctx.createRadialGradient(-r*0.36,-r*0.40,r*0.05,0,0,r*1.08);
  sphere.addColorStop(0,alive>0.5?"#b8fff0":"#d7deeb");
  sphere.addColorStop(0.30,alive>0.5?"#38b6c9":"#7c8aa5");
  sphere.addColorStop(0.62,alive>0.5?"#1756a8":"#35466b");
  sphere.addColorStop(0.86,"#0a1d55");
  sphere.addColorStop(1,"#020617");
  ctx.fillStyle=sphere;
  ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.clip();
  /* Océano con profundidad: manchas, corriente y brillo especular. */
  ctx.save(); ctx.globalCompositeOperation="screen";
  for(var oi=0;oi<26;oi++){
    var ox=(loreHash(oi*17.3)-0.5)*1.72*r;
    var oy=(loreHash(oi*29.7)-0.5)*1.72*r;
    if(Math.hypot(ox,oy)>r*0.94) continue;
    loreGlow(ctx,ox,oy,r*(0.10+loreHash(oi*7.9)*0.20),
      alive>0.45?"#2ee6b8":"#7dd3fc",0.035+alive*0.025);
  }
  loreGlow(ctx,-r*0.34,-r*0.38,r*0.52,"#ffffff",0.10);
  ctx.restore();
  /* Continentes de costa irregular, generados con ruido determinista. */
  var continents=[
    {cx:-0.48,cy:-0.22,rx:0.42,ry:0.34,seed:11},
    {cx:0.38,cy:-0.34,rx:0.40,ry:0.36,seed:29},
    {cx:-0.14,cy:0.48,rx:0.42,ry:0.34,seed:47},
    {cx:0.62,cy:0.48,rx:0.30,ry:0.30,seed:71},
    {cx:-0.72,cy:0.42,rx:0.22,ry:0.24,seed:97}
  ];
  continents.forEach(function(cont,ci){
    var points=[],count=34;
    for(var i=0;i<count;i++){
      var a=i/count*Math.PI*2;
      var noise=0.84+
        0.11*Math.sin(a*3+cont.seed)+
        0.065*Math.sin(a*7+cont.seed*1.7)+
        0.035*Math.sin(a*13+cont.seed*0.6)+
        (loreHash(cont.seed+i*3.17)-0.5)*0.075;
      points.push([
        cont.cx+Math.cos(a)*cont.rx*noise+Math.sin(rotation+ci)*0.025,
        cont.cy+Math.sin(a)*cont.ry*noise
      ]);
    }
    function path(dx,dy){
      var shape=new Path2D();
      points.forEach(function(pt,i){
        var prev=points[(i+count-1)%count],next=points[(i+1)%count];
        var mx=(pt[0]+next[0])/2*r+(dx||0),my=(pt[1]+next[1])/2*r+(dy||0);
        if(i===0) shape.moveTo(mx,my);
        else shape.quadraticCurveTo(pt[0]*r+(dx||0),pt[1]*r+(dy||0),mx,my);
      });
      shape.closePath();
      return shape;
    }
    var shape=path(0,0);
    ctx.fillStyle="rgba(2,8,28,.42)";
    ctx.fill(path(r*0.018,r*0.026));
    var land=ctx.createLinearGradient((cont.cx-cont.rx)*r,(cont.cy-cont.ry)*r,(cont.cx+cont.rx)*r,(cont.cy+cont.ry)*r);
    if(alive>0.45){
      land.addColorStop(0,"rgba(74,158,92,.97)");
      land.addColorStop(0.42,"rgba(35,116,72,.98)");
      land.addColorStop(0.74,"rgba(18,78,58,.99)");
      land.addColorStop(1,"rgba(10,54,52,.98)");
    }else{
      land.addColorStop(0,"rgba(164,174,190,.96)");
      land.addColorStop(0.42,"rgba(104,116,140,.97)");
      land.addColorStop(0.76,"rgba(62,76,104,.98)");
      land.addColorStop(1,"rgba(34,46,76,.98)");
    }
    ctx.fillStyle=land; ctx.fill(shape);
    if(alive>0.04&&alive<=0.45){
      ctx.save(); ctx.globalAlpha=alive/0.45;
      var green=ctx.createLinearGradient((cont.cx-cont.rx)*r,(cont.cy-cont.ry)*r,(cont.cx+cont.rx)*r,(cont.cy+cont.ry)*r);
      green.addColorStop(0,"rgba(74,158,92,.97)");
      green.addColorStop(0.5,"rgba(35,116,72,.98)");
      green.addColorStop(1,"rgba(10,54,52,.98)");
      ctx.fillStyle=green; ctx.fill(shape);
      ctx.restore();
    }
    ctx.save(); ctx.clip(shape);
    for(var j=0;j<90;j++){
      var hx=loreHash(cont.seed*3+j*7.3),hy=loreHash(cont.seed*5+j*11.1);
      var px=(cont.cx+(hx-0.5)*cont.rx*1.72)*r;
      var py=(cont.cy+(hy-0.5)*cont.ry*1.72)*r;
      var patch=r*(0.012+hx*0.038);
      ctx.fillStyle=alive>0.45?
        (j%5===0?"rgba(214,190,112,.26)":"rgba(6,58,38,.28)"):
        (j%6===0?"rgba(226,234,245,.16)":"rgba(18,28,52,.20)");
      ctx.beginPath();
      ctx.ellipse(px,py,patch,patch*(0.42+hy*0.5),hx*3.2,0,Math.PI*2);
      ctx.fill();
    }
    /* Cordilleras: trazos cortos con luz en una cara. */
    ctx.lineCap="round";
    for(j=0;j<26;j++){
      var mx2=(cont.cx+(loreHash(cont.seed+j*13.7)-0.5)*cont.rx*1.35)*r;
      var my2=(cont.cy+(loreHash(cont.seed+j*19.3)-0.5)*cont.ry*1.35)*r;
      var ms=r*(0.018+loreHash(j*3.1+cont.seed)*0.030);
      ctx.strokeStyle=alive>0.45?"rgba(220,255,220,.28)":"rgba(240,248,255,.30)";
      ctx.lineWidth=Math.max(0.8,r*0.004);
      ctx.beginPath(); ctx.moveTo(mx2-ms,my2+ms*0.55);
      ctx.lineTo(mx2,my2-ms); ctx.lineTo(mx2+ms,my2+ms*0.55); ctx.stroke();
      ctx.strokeStyle="rgba(4,12,34,.28)";
      ctx.beginPath(); ctx.moveTo(mx2,my2-ms); ctx.lineTo(mx2+ms,my2+ms*0.55); ctx.stroke();
    }
    var landShade=ctx.createLinearGradient(-r,-r,r,r);
    landShade.addColorStop(0,"rgba(255,255,255,.14)");
    landShade.addColorStop(0.55,"rgba(255,255,255,0)");
    landShade.addColorStop(1,"rgba(0,0,24,.42)");
    ctx.fillStyle=landShade;
    ctx.fillRect((cont.cx-cont.rx)*r,(cont.cy-cont.ry)*r,cont.rx*2*r,cont.ry*2*r);
    ctx.restore();
    ctx.strokeStyle=alive>0.45?"rgba(190,255,220,.42)":"rgba(226,238,250,.34)";
    ctx.lineWidth=Math.max(1,r*0.005); ctx.stroke(shape);
    if(alive<0.55){
      for(var crater=0;crater<12;crater++){
        var cx2=(cont.cx+(loreHash(cont.seed+crater*23.7)-0.5)*cont.rx*1.25)*r;
        var cy2=(cont.cy+(loreHash(cont.seed+crater*31.3)-0.5)*cont.ry*1.25)*r;
        var cr=r*(0.014+loreHash(crater*7.7+cont.seed)*0.026);
        ctx.fillStyle="rgba(10,18,42,.34)";
        ctx.beginPath(); ctx.ellipse(cx2,cy2,cr,cr*0.58,0.4,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle="rgba(240,248,255,.42)"; ctx.lineWidth=Math.max(0.8,r*0.0035);
        ctx.beginPath(); ctx.ellipse(cx2,cy2,cr,cr*0.58,0.4,Math.PI*1.05,Math.PI*1.82); ctx.stroke();
      }
    }
  });
  if(alive<0.72){
    ctx.strokeStyle="rgba(16,24,48,"+(0.46-alive*0.40)+")";
    ctx.lineWidth=Math.max(1,r*0.006); ctx.lineCap="round";
    [[-0.72,0.28,-0.42,0.18,-0.18,0.34],[0.18,-0.30,0.42,-0.12,0.70,-0.22],[-0.20,0.66,0.08,0.52,0.34,0.68]].forEach(function(c){
      ctx.beginPath(); ctx.moveTo(c[0]*r,c[1]*r);
      ctx.lineTo(c[2]*r,c[3]*r); ctx.lineTo(c[4]*r,c[5]*r); ctx.stroke();
    });
  }
  /* Casquetes irregulares, no óvalos blancos. */
  function iceCap(sign,alpha){
    ctx.fillStyle="rgba(238,248,255,"+alpha+")";
    ctx.beginPath();
    for(var i=0;i<=22;i++){
      var q=i/22, x=lerp(-0.62,0.62,q)*r;
      var edge=sign*r*(0.78+0.10*Math.sin(q*Math.PI)+
        0.035*Math.sin(q*19+sign)+0.025*Math.sin(q*37));
      if(i===0) ctx.moveTo(x,edge); else ctx.lineTo(x,edge);
    }
    ctx.lineTo(r*0.62,sign*r*1.02); ctx.lineTo(-r*0.62,sign*r*1.02);
    ctx.closePath(); ctx.fill();
  }
  iceCap(-1,0.82); iceCap(1,0.62);
  /* Nubes quebradas en remolinos, con deriva y distinta densidad. */
  ctx.save(); ctx.globalCompositeOperation="screen"; ctx.lineCap="round";
  for(var cloud=0;cloud<34;cloud++){
    var cy3=(loreHash(cloud*17.9)-0.5)*1.62*r;
    var cx3=(loreHash(cloud*23.3)-0.5)*1.55*r+Math.sin(t*0.045+cloud)*r*0.045;
    var len=r*(0.16+loreHash(cloud*7.1)*0.42);
    var bend=(loreHash(cloud*11.7)-0.5)*r*0.16;
    for(var pass=0;pass<3;pass++){
      ctx.strokeStyle="rgba(255,255,255,"+((0.045+alive*0.035)*(3-pass))+")";
      ctx.lineWidth=r*(0.030-pass*0.008)*(0.7+loreHash(cloud*3.9)*0.7);
      ctx.beginPath();
      ctx.moveTo(cx3-len/2,cy3+bend*0.25);
      ctx.bezierCurveTo(cx3-len*0.18,cy3-bend,cx3+len*0.20,cy3+bend,cx3+len/2,cy3-bend*0.22);
      ctx.stroke();
    }
  }
  ctx.restore();
  if(alive>0.08){
    var art=buildLoreArt();
    ctx.save(); ctx.globalCompositeOperation="screen";
    for(var i=0;i<art.city.length;i++){
      var c=art.city[i];
      var px=Math.cos(c.angle+rotation*0.25)*c.dist*r;
      var py=Math.sin(c.angle)*c.dist*r*0.92;
      var night=clamp((px/r+0.25)*0.9,0,1);
      var tw=0.55+0.45*Math.sin(t*1.7+c.phase);
      ctx.fillStyle="rgba(255,226,168,"+(alive*night*tw*0.88)+")";
      ctx.beginPath(); ctx.arc(px,py,c.size*(r/360),0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }
  var terminator=ctx.createLinearGradient(-r,-r*0.4,r,r*0.55);
  terminator.addColorStop(0,"rgba(255,255,255,.16)");
  terminator.addColorStop(0.42,"rgba(255,255,255,0)");
  terminator.addColorStop(0.72,"rgba(0,0,20,.28)");
  terminator.addColorStop(1,"rgba(0,0,16,.78)");
  ctx.fillStyle=terminator; ctx.fillRect(-r,-r,r*2,r*2);
  ctx.restore();
  /* Atmósfera: borde luminoso más intenso hacia la luz. */
  ctx.strokeStyle="rgba(143,245,220,"+(0.34+alive*0.30)+")";
  ctx.lineWidth=Math.max(1.4,r*0.012);
  ctx.beginPath(); ctx.arc(0,0,r*1.008,Math.PI*0.72,Math.PI*1.78); ctx.stroke();
  ctx.strokeStyle="rgba(125,211,252,.28)";
  ctx.lineWidth=Math.max(1,r*0.006);
  ctx.beginPath(); ctx.arc(0,0,r*1.025,0,Math.PI*2); ctx.stroke();
  ctx.restore();
}
function loreMoon(ctx,x,y,r,color,alpha){
  ctx.save(); ctx.globalAlpha*=alpha==null?1:alpha;
  loreGlow(ctx,x,y,r*2.1,color,0.14);
  var g=ctx.createRadialGradient(x-r*0.35,y-r*0.38,r*0.08,x,y,r);
  g.addColorStop(0,"#ffffff"); g.addColorStop(0.42,color); g.addColorStop(1,"#0b1233");
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  ctx.fillStyle="rgba(5,8,32,.22)";
  [[-0.28,-0.12,0.18],[0.24,0.18,0.24],[0.05,-0.38,0.13]].forEach(function(c){
    ctx.beginPath(); ctx.arc(x+c[0]*r,y+c[1]*r,c[2]*r,0,Math.PI*2); ctx.fill();
  });
  ctx.restore();
}
function loreLightTrail(ctx,x1,y1,x2,y2,t,alpha,width){
  ctx.save();
  ctx.globalCompositeOperation="screen";
  ctx.lineCap="round";
  for(var pass=0;pass<4;pass++){
    var grad=ctx.createLinearGradient(x1,y1,x2,y2);
    grad.addColorStop(0,"rgba(143,245,220,0)");
    grad.addColorStop(0.55,"rgba(143,245,220,"+(alpha*(0.22-pass*0.035))+")");
    grad.addColorStop(1,"rgba(255,243,196,"+(alpha*(0.78-pass*0.14))+")");
    ctx.strokeStyle=grad;
    ctx.lineWidth=width*(3.4-pass*0.72);
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.quadraticCurveTo((x1+x2)/2+Math.sin(t*2.2)*12,(y1+y2)/2-26,x2,y2);
    ctx.stroke();
  }
  var art=buildLoreArt();
  for(var i=0;i<54;i++){
    var q=(loreHash(i*9.7)+t*0.34)%1;
    var px=lerp(x1,x2,q)+Math.sin(i*2.4+t*3)*10*(1-q);
    var py=lerp(y1,y2,q)-Math.sin(q*Math.PI)*34+Math.cos(i*1.9+t*2.4)*8;
    ctx.fillStyle=i%5?"rgba(143,245,220,"+(alpha*q*0.72)+")":"rgba(255,226,168,"+(alpha*q*0.9)+")";
    ctx.beginPath(); ctx.arc(px,py,0.8+loreHash(i*3.1)*2.4,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
/* El frente del haz en el intro: caes como un haz de luz, no como
   un personaje. Sin cuerpo ni silueta: una columna fina y continua
   que viene del portal, con el frente más brillante que la cola;
   el personaje solo existe cuando el haz impacta y te materializas. */
function loreBeamHead(ctx,x,y,size,t,angle,alpha){
  ctx.save();
  ctx.globalCompositeOperation="screen";
  ctx.translate(x,y);
  ctx.rotate(angle-Math.PI/2);
  var flicker=0.9+0.1*Math.sin(t*31);
  var tip=size*0.55, tail=-size*3.4;
  /* Envolturas del haz: cuñas largas que se afinan hacia el portal */
  [[0.30,"#ffd166",0.34],[0.19,"#8ff5dc",0.42],
   [0.10,"#ffffff",0.80]].forEach(function(layer){
    var g=ctx.createLinearGradient(0,tail,0,tip);
    g.addColorStop(0,loreRgba(layer[1],0));
    g.addColorStop(0.55,loreRgba(layer[1],layer[2]*alpha*flicker*0.7));
    g.addColorStop(1,loreRgba(layer[1],layer[2]*alpha*flicker));
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.moveTo(-size*layer[0],tip);
    ctx.quadraticCurveTo(-size*layer[0]*0.55,(tip+tail)/2,0,tail);
    ctx.quadraticCurveTo(size*layer[0]*0.55,(tip+tail)/2,size*layer[0],tip);
    ctx.closePath(); ctx.fill();
  });
  /* Filamentos paralelos dentro del haz, como luz que fluye */
  ctx.lineCap="round";
  for(var i=0;i<5;i++){
    var off=(i-2)*size*0.075;
    var len=size*(2.1+0.35*Math.sin(t*7+i*1.7));
    var fg=ctx.createLinearGradient(0,tip-len,0,tip);
    fg.addColorStop(0,"rgba(143,245,220,0)");
    fg.addColorStop(1,i===2?
      "rgba(255,255,255,"+(0.95*alpha)+")":
      "rgba(255,226,168,"+(0.55*alpha*flicker)+")");
    ctx.strokeStyle=fg;
    ctx.lineWidth=i===2?Math.max(2,size*0.055):Math.max(1.2,size*0.03);
    ctx.beginPath();
    ctx.moveTo(off*0.4,tip-len);
    ctx.lineTo(off,tip-size*0.04);
    ctx.stroke();
  }
  /* El frente: destello ancho y plano, no una cabeza */
  loreGlow(ctx,0,tip,size*0.62,"#ffd166",0.5*alpha);
  var flare=ctx.createRadialGradient(0,tip,0,0,tip,size*0.55);
  flare.addColorStop(0,"rgba(255,255,255,"+(0.95*alpha)+")");
  flare.addColorStop(0.4,"rgba(255,226,168,"+(0.55*alpha)+")");
  flare.addColorStop(1,"rgba(255,209,102,0)");
  ctx.fillStyle=flare;
  ctx.beginPath();
  ctx.ellipse(0,tip,size*0.55,size*0.16,0,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
}
function loreShotDimension(ctx,W,H,p,t){
  loreBackground(ctx,W,H,"#07051f","#08113a","#01020d");
  loreNebula(ctx,W,H,t,["#5b3df0","#315fd6","#0a9d8c","#c77dff"],0.92,p);
  loreStarfield(ctx,W,H,t,0.92,p*54,p*12,0);
  loreRingCity(ctx,W*0.20,H*0.27,Math.min(W,H)*0.34,Math.min(W,H)*0.115,t,0.82,-0.30);
  loreRingCity(ctx,W*0.86,H*0.78,Math.min(W,H)*0.27,Math.min(W,H)*0.09,t+4,0.42,-0.22);
  loreRingCity(ctx,W*0.48,H*0.13,Math.min(W,H)*0.18,Math.min(W,H)*0.058,t+8,0.36,0.18);
  /* Puentes de luz entre estructuras imposibles. */
  ctx.save(); ctx.globalCompositeOperation="screen"; ctx.lineCap="round";
  [[0.08,0.72,0.34,0.58,0.58,0.70],[0.22,0.86,0.52,0.68,0.88,0.82],[0.34,0.58,0.62,0.42,0.82,0.50]].forEach(function(path,i){
    ctx.strokeStyle=i===1?"rgba(255,209,102,.30)":"rgba(143,245,220,.34)";
    ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(path[0]*W,path[1]*H);
    ctx.quadraticCurveTo(path[2]*W,path[3]*H,path[4]*W,path[5]*H); ctx.stroke();
    for(var k=0;k<=12;k++){
      var q=k/12, px=(1-q)*(1-q)*path[0]*W+2*(1-q)*q*path[2]*W+q*q*path[4]*W;
      var py=(1-q)*(1-q)*path[1]*H+2*(1-q)*q*path[3]*H+q*q*path[5]*H;
      ctx.fillStyle="rgba(255,255,255,"+(0.28+0.5*Math.abs(Math.sin(t*1.4+k)))+")";
      ctx.beginPath(); ctx.arc(px,py,1.6,0,Math.PI*2); ctx.fill();
    }
  });
  ctx.restore();
  var portalX=lerp(W*0.69,W*0.66,loreEase(p));
  var portalY=H*0.43, portalR=Math.min(W,H)*lerp(0.30,0.36,loreEase(p));
  lorePortal(ctx,portalX,portalY,portalR,t,{open:0.72+0.28*loreOut(p),tilt:-0.025});
  var beingX=lerp(W*0.30,W*0.355,loreEase(p));
  var beingY=H*0.56+Math.sin(t*0.72)*H*0.008;
  loreLightTrail(ctx,beingX+Math.min(W,H)*0.10,beingY-H*0.05,portalX-portalR*0.72,portalY,t,0.34+0.34*p,2.2);
  loreBeing(ctx,beingX,beingY,Math.min(W,H)*lerp(0.62,0.70,loreEase(p)),t,{
    material:0.16,reach:0.25+0.55*p,lean:0.035
  });
  /* Primer término desenfocado: arcos de la ciudad dimensional. */
  ctx.save();
  ctx.strokeStyle="rgba(3,7,30,.72)";
  ctx.lineWidth=Math.min(W,H)*0.055; ctx.lineCap="round";
  ctx.beginPath(); ctx.arc(W*0.02,H*1.04,Math.min(W,H)*0.42,Math.PI*1.18,Math.PI*1.72); ctx.stroke();
  ctx.beginPath(); ctx.arc(W*1.02,H*1.08,Math.min(W,H)*0.48,Math.PI*1.28,Math.PI*1.84); ctx.stroke();
  ctx.strokeStyle="rgba(143,245,220,.20)"; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(W*0.02,H*1.04,Math.min(W,H)*0.45,Math.PI*1.20,Math.PI*1.70); ctx.stroke();
  ctx.beginPath(); ctx.arc(W*1.02,H*1.08,Math.min(W,H)*0.51,Math.PI*1.30,Math.PI*1.82); ctx.stroke();
  ctx.restore();
  loreDust(ctx,W,H,t,0.82,p*70);
}
function loreShotRupture(ctx,W,H,p,t){
  loreBackground(ctx,W,H,"#0b0626","#08113a","#01020d");
  loreNebula(ctx,W,H,t,["#7c3aed","#315fd6","#0a9d8c"],0.86,p);
  loreStarfield(ctx,W,H,t,0.9,p*70,0,loreFade(p,0.42,0.9)*0.24);
  loreRingCity(ctx,W*0.18,H*0.22,Math.min(W,H)*0.25,Math.min(W,H)*0.082,t,0.52*(1-p*0.55),-0.28);
  var crack=loreEase(loreFade(p,0.20,0.78));
  var portalX=lerp(W*0.64,W*0.60,loreEase(p));
  var portalY=H*0.44, portalR=Math.min(W,H)*lerp(0.34,0.43,loreEase(p));
  lorePortal(ctx,portalX,portalY,portalR,t,{open:1-crack*0.10,crack:crack,tilt:0.018});
  if(crack>0.04){
    ctx.save(); ctx.globalCompositeOperation="screen";
    for(var i=0;i<3;i++){
      var q=clamp(crack*1.25-i*0.22,0,1);
      ctx.strokeStyle="rgba(143,245,220,"+((1-q)*0.42)+")";
      ctx.lineWidth=2.4-i*0.5;
      ctx.beginPath();
      ctx.ellipse(portalX,portalY,portalR*(1.08+q*1.15),portalR*(0.72+q*0.78),-0.08,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }
  /* Sobre el hombro: tu silueta ocupa el primer término y mira la pérdida. */
  var beingX=lerp(W*0.24,W*0.285,loreEase(p));
  var beingY=H*0.66+Math.sin(t*0.62)*H*0.006;
  loreBeing(ctx,beingX,beingY,Math.min(W,H)*0.96,t,{
    material:0.22+crack*0.20,reach:0.82,lean:0.055
  });
  loreLightTrail(ctx,beingX+Math.min(W,H)*0.20,beingY-H*0.20,portalX-portalR*0.58,portalY-H*0.04,t,0.72*(1-crack*0.45),2.6);
  loreDust(ctx,W,H,t,0.9,p*90);
}
function loreShotMaterialize(ctx,W,H,p,t){
  loreBackground(ctx,W,H,"#03041a","#07113d","#01020d");
  loreNebula(ctx,W,H,t,["#315fd6","#7c3aed","#0a9d8c","#ffb02e"],0.78,p);
  loreStarfield(ctx,W,H,t,1,0,0,0.35+0.95*p);
  var cx=W*0.5,cy=H*0.47;
  ctx.save();
  ctx.translate(cx,cy); ctx.rotate(lerp(-0.045,0.028,loreEase(p)));
  ctx.globalCompositeOperation="screen";
  for(var ring=0;ring<13;ring++){
    var q=((ring/13)+p*0.72)%1;
    var rr=Math.pow(q,1.72)*Math.max(W,H)*0.78+18;
    ctx.strokeStyle=ring%4===0?"rgba(255,209,102,"+((1-q)*0.50)+")":
      ring%3===0?"rgba(199,125,255,"+((1-q)*0.46)+")":"rgba(143,245,220,"+((1-q)*0.42)+")";
    ctx.lineWidth=1+q*4.2;
    ctx.beginPath();
    ctx.ellipse(0,0,rr,rr*0.64,ring*0.11+t*0.025,0,Math.PI*2);
    ctx.stroke();
  }
  var art=buildLoreArt();
  for(var i=0;i<art.particles.length;i++){
    var pt=art.particles[i];
    var angle=pt.angle+t*(0.45+pt.speed*0.55);
    var dist=(0.16+pt.dist)*(1-p*0.46)*Math.min(W,H)*0.58;
    var px=Math.cos(angle)*dist, py=Math.sin(angle)*dist*0.72;
    var tail=18+pt.speed*34*p;
    ctx.strokeStyle=i%6===0?"rgba(255,226,168,.72)":"rgba(143,245,220,.62)";
    ctx.lineWidth=Math.max(0.7,pt.size*0.55);
    ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(px-Math.cos(angle)*tail,py-Math.sin(angle)*tail*0.72);
    ctx.lineTo(px,py); ctx.stroke();
  }
  ctx.restore();
  loreGlow(ctx,cx,cy,Math.min(W,H)*0.42,"#2ee6b8",0.18+0.20*p);
  var material=loreEase(loreFade(p,0.08,0.92));
  loreBeing(ctx,cx,cy+H*0.055,Math.min(W,H)*lerp(0.48,0.78,loreEase(p)),t,{
    material:material,reach:0.34,lean:lerp(-0.07,0.015,loreEase(p))
  });
  loreFlare(ctx,cx,cy-H*0.03,W*0.62,"#8ff5dc",0.12+0.24*p);
  loreDust(ctx,W,H,t,0.72,p*120);
}

function loreShotSterile(ctx,W,H,p,t){
  loreBackground(ctx,W,H,"#02030f","#07112f","#01020a");
  loreNebula(ctx,W,H,t,["#315fd6","#123a72","#5b3df0"],0.62,p);
  loreStarfield(ctx,W,H,t,0.96,p*42,p*8,0);
  loreMoon(ctx,W*0.15,H*0.24,Math.min(W,H)*0.045,"#a9745f",0.9);
  loreMoon(ctx,W*0.30,H*0.15,Math.min(W,H)*0.027,"#8a93a8",0.82);
  loreMoon(ctx,W*0.88,H*0.18,Math.min(W,H)*0.058,"#43557d",0.92);
  ctx.save();
  ctx.strokeStyle="rgba(201,180,138,.58)"; ctx.lineWidth=Math.max(2,Math.min(W,H)*0.008);
  ctx.beginPath(); ctx.ellipse(W*0.88,H*0.18,Math.min(W,H)*0.105,Math.min(W,H)*0.026,-0.28,0,Math.PI*2); ctx.stroke();
  ctx.restore();
  var planetX=lerp(W*0.63,W*0.60,loreEase(p));
  var planetY=lerp(H*0.60,H*0.56,loreEase(p));
  var planetR=Math.min(W,H)*lerp(0.34,0.40,loreEase(p));
  lorePortal(ctx,W*0.20,H*0.22,Math.min(W,H)*0.105,t,{
    open:1-loreFade(p,0.48,0.92)*0.72,crack:loreFade(p,0.1,0.55)*0.55,alpha:0.88,squash:0.88
  });
  lorePlanet(ctx,planetX,planetY,planetR,t,{alive:0,rotation:p*0.7});
  var fall=loreEase(loreFade(p,0.10,0.84));
  var startX=W*0.20,startY=H*0.22;
  var landX=planetX-planetR*0.36,landY=planetY-planetR*0.68;
  var bx=lerp(startX,landX,fall)+Math.sin(fall*Math.PI)*W*0.07;
  var by=lerp(startY,landY,fall)-Math.sin(fall*Math.PI)*H*0.10;
  loreLightTrail(ctx,startX,startY,bx,by,t,0.95,4.4);
  if(fall<0.98){
    loreBeamHead(ctx,bx,by,Math.min(W,H)*lerp(0.085,0.14,fall),t,
      Math.atan2(landY-startY,landX-startX),0.35+0.65*fall);
  }else{
    loreBeing(ctx,landX,landY-Math.min(W,H)*0.10,Math.min(W,H)*0.36,t,{
      material:1,reach:0.18,lean:-0.03
    });
  }
  var impact=loreFade(p,0.82,1);
  if(impact>0){
    ctx.save(); ctx.globalCompositeOperation="screen";
    for(var i=0;i<3;i++){
      var q=clamp(impact*1.3-i*0.24,0,1);
      ctx.strokeStyle="rgba(255,226,168,"+((1-q)*0.62)+")";
      ctx.lineWidth=2.6-i*0.6;
      ctx.beginPath();
      ctx.ellipse(landX,landY,planetR*(0.10+q*0.52),planetR*(0.035+q*0.18),-0.42,0,Math.PI*2);
      ctx.stroke();
    }
    loreGlow(ctx,landX,landY,planetR*0.34,"#ffd166",0.30*(1-impact*0.45));
    ctx.restore();
  }
  loreDust(ctx,W,H,t,0.58,p*54);
}
function loreShotSurface(ctx,W,H,p,t){
  var dawn=loreEase(p);
  loreBackground(ctx,W,H,"#07113d","#12315f","#050918");
  loreNebula(ctx,W,H,t,["#315fd6","#0a9d8c","#ffb02e"],0.48,p);
  loreStarfield(ctx,W,H,t,0.78-dawn*0.48,p*28,0,0);
  var sunX=lerp(W*0.72,W*0.80,dawn),sunY=lerp(H*0.48,H*0.30,dawn);
  loreGlow(ctx,sunX,sunY,Math.min(W,H)*0.42,"#ffb02e",0.16+dawn*0.22);
  loreGlow(ctx,sunX,sunY,Math.min(W,H)*0.13,"#fff3c4",0.42+dawn*0.30);
  ctx.fillStyle="#fff7cf";
  ctx.beginPath(); ctx.arc(sunX,sunY,Math.min(W,H)*0.026,0,Math.PI*2); ctx.fill();
  loreFlare(ctx,sunX,sunY,W*0.46,"#ffd166",0.16+dawn*0.14);
  /* Montañas en tres profundidades; la cámara viaja lateralmente. */
  var layers=[
    {base:0.66,amp:0.20,color:"rgba(24,42,88,.72)",shift:p*18,seed:3},
    {base:0.73,amp:0.17,color:"rgba(13,28,66,.88)",shift:p*38,seed:11},
    {base:0.80,amp:0.13,color:"rgba(5,12,38,.97)",shift:p*64,seed:23}
  ];
  layers.forEach(function(layer){
    ctx.fillStyle=layer.color;
    ctx.beginPath(); ctx.moveTo(-30,H);
    for(var i=0;i<=18;i++){
      var x=i/18*(W+60)-30-layer.shift;
      var y=H*(layer.base-loreHash(layer.seed+i*2.7)*layer.amp);
      if(i===0) ctx.lineTo(x,y);
      else{
        var px=(i-0.5)/18*(W+60)-30-layer.shift;
        ctx.quadraticCurveTo(px,y-H*0.035,x,y);
      }
    }
    ctx.lineTo(W+30,H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle="rgba(143,245,220,.16)"; ctx.lineWidth=1.2; ctx.stroke();
  });
  /* Suelo agrietado que reverdece desde la primera semilla. */
  var ground=ctx.createLinearGradient(0,H*0.72,0,H);
  ground.addColorStop(0,"#26365c"); ground.addColorStop(0.42,"#101d3d"); ground.addColorStop(1,"#020617");
  ctx.fillStyle=ground;
  ctx.beginPath();
  ctx.moveTo(0,H*0.82);
  ctx.bezierCurveTo(W*0.24,H*0.76,W*0.48,H*0.83,W*0.72,H*0.79);
  ctx.bezierCurveTo(W*0.88,H*0.76,W*0.96,H*0.79,W,H*0.78);
  ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.lineCap="round";
  for(var crack=0;crack<18;crack++){
    var cx=loreHash(crack*13.7)*W, cy=H*(0.83+loreHash(crack*7.1)*0.14);
    ctx.strokeStyle="rgba(2,6,23,"+(0.72-dawn*0.34)+")";
    ctx.lineWidth=1.4+loreHash(crack*3.3)*2.2;
    ctx.beginPath(); ctx.moveTo(cx,cy);
    ctx.lineTo(cx+(loreHash(crack*5.9)-0.5)*W*0.10,cy+H*0.025);
    ctx.lineTo(cx+(loreHash(crack*9.4)-0.5)*W*0.16,cy+H*0.055);
    ctx.stroke();
  }
  ctx.restore();
  var seedX=W*0.40,seedY=H*0.825;
  var life=loreEase(loreFade(p,0.10,0.72));
  loreGlow(ctx,seedX,seedY,Math.min(W,H)*(0.10+life*0.22),"#2ee6b8",0.22+life*0.30);
  /* Hierba y flores que se propagan en timelapse. */
  var art=buildLoreArt();
  ctx.save(); ctx.lineCap="round";
  for(var gi=0;gi<art.grass.length;gi++){
    var blade=art.grass[gi];
    var dist=Math.abs(blade.x-0.40);
    var grow=clamp(life*1.45-dist*1.55-blade.depth*0.18,0,1);
    if(grow<=0) continue;
    var gx=blade.x*W-p*blade.depth*34;
    var gy=H*(0.815+blade.depth*0.16);
    var gh=blade.h*grow*(0.55+blade.depth*0.75);
    ctx.strokeStyle=blade.depth>0.72?"rgba(61,220,151,.92)":"rgba(46,230,184,.72)";
    ctx.lineWidth=1+blade.depth*1.7;
    ctx.beginPath(); ctx.moveTo(gx,gy);
    ctx.quadraticCurveTo(gx+blade.lean*0.35,gy-gh*0.62,gx+blade.lean+Math.sin(t*1.3+blade.phase)*3,gy-gh);
    ctx.stroke();
    if(gi%17===0&&grow>0.72){
      ctx.fillStyle=gi%34===0?"rgba(255,209,102,.94)":"rgba(255,143,171,.9)";
      ctx.beginPath(); ctx.arc(gx+blade.lean,gy-gh,2.4+blade.depth*2.2,0,Math.PI*2); ctx.fill();
    }
  }
  ctx.restore();
  /* La primera planta, en macro: tallo, hojas, rocío y raíces de luz. */
  var sprout=loreOut(loreFade(p,0.08,0.58));
  if(sprout>0){
    ctx.save(); ctx.translate(seedX,seedY); ctx.scale(sprout,sprout);
    ctx.strokeStyle="#3ddc97"; ctx.lineWidth=7; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(-5,-44,4,-82,0,-126); ctx.stroke();
    ctx.fillStyle="#2fbf71";
    ctx.beginPath();
    ctx.moveTo(0,-112); ctx.bezierCurveTo(-58,-158,-104,-140,-124,-102);
    ctx.bezierCurveTo(-76,-76,-30,-82,0,-112); ctx.fill();
    ctx.fillStyle="#2ee6b8";
    ctx.beginPath();
    ctx.moveTo(2,-126); ctx.bezierCurveTo(48,-178,98,-164,122,-122);
    ctx.bezierCurveTo(74,-94,28,-98,2,-126); ctx.fill();
    ctx.strokeStyle="rgba(190,255,220,.62)"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,-114); ctx.quadraticCurveTo(-58,-128,-112,-108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2,-128); ctx.quadraticCurveTo(58,-146,112,-126); ctx.stroke();
    loreGlow(ctx,0,-132,58,"#8ff5dc",0.42);
    ctx.fillStyle="#eafff8";
    [[-72,-124,4],[62,-142,5],[18,-168,3]].forEach(function(drop){
      ctx.beginPath(); ctx.arc(drop[0],drop[1],drop[2],0,Math.PI*2); ctx.fill();
    });
    ctx.strokeStyle="rgba(143,245,220,.58)"; ctx.lineWidth=2.4;
    [[-64,34],[-28,48],[30,46],[68,30]].forEach(function(root){
      ctx.beginPath(); ctx.moveTo(0,2);
      ctx.quadraticCurveTo(root[0]*0.45,18,root[0],root[1]); ctx.stroke();
    });
    ctx.restore();
  }
  /* Ciudad y cohete: siglos en dos segundos y medio. */
  var city=loreEase(loreFade(p,0.34,0.94));
  if(city>0){
    var baseY=H*0.815;
    art.buildings.forEach(function(b,bi){
      var grow=clamp(city*1.35-bi/art.buildings.length*0.42,0,1);
      if(grow<=0) return;
      var bw=b.w*W,bh=b.h*H*loreOut(grow),bx=b.x*W-p*18;
      var bg=ctx.createLinearGradient(bx,baseY-bh,bx+bw,baseY);
      bg.addColorStop(0,"#16265a"); bg.addColorStop(1,"#03081f");
      ctx.fillStyle=bg; ctx.fillRect(bx,baseY-bh,bw,bh);
      ctx.strokeStyle="rgba(125,211,252,.28)"; ctx.lineWidth=1;
      ctx.strokeRect(bx,baseY-bh,bw,bh);
      if(bi%4===0){
        ctx.strokeStyle="rgba(190,242,255,.54)";
        ctx.beginPath(); ctx.moveTo(bx+bw/2,baseY-bh); ctx.lineTo(bx+bw/2,baseY-bh-H*0.035); ctx.stroke();
        ctx.fillStyle="rgba(255,95,115,.92)";
        ctx.beginPath(); ctx.arc(bx+bw/2,baseY-bh-H*0.037,2.2,0,Math.PI*2); ctx.fill();
      }
      var cols=Math.max(2,Math.floor(bw/13)),rows=Math.max(3,Math.floor(bh/18));
      for(var wy=0;wy<rows;wy++) for(var wx=0;wx<cols;wx++){
        var lit=loreHash(b.seed+wx*3.1+wy*7.7);
        if(lit>city*0.92) continue;
        ctx.fillStyle=lit>0.72?"rgba(190,242,255,.88)":"rgba(255,226,168,.9)";
        ctx.fillRect(bx+4+wx*(bw-8)/cols,baseY-bh+6+wy*(bh-12)/rows,2.6,3.6);
      }
    });
    var rocket=loreEase(loreFade(p,0.66,1));
    if(rocket>0){
      var rx=W*0.885,ry=baseY-rocket*H*0.42;
      loreLightTrail(ctx,rx,baseY,rx,ry+34,t,0.72,2.4);
      ctx.save(); ctx.translate(rx,ry); ctx.rotate(0.10);
      ctx.fillStyle="#e8ecff";
      ctx.beginPath();
      ctx.moveTo(0,-48); ctx.bezierCurveTo(17,-24,19,12,12,38);
      ctx.lineTo(-12,38); ctx.bezierCurveTo(-19,12,-17,-24,0,-48); ctx.fill();
      ctx.fillStyle="#315fd6"; ctx.beginPath(); ctx.arc(0,-16,8,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#ff8fab";
      ctx.beginPath(); ctx.moveTo(-12,24); ctx.lineTo(-30,52); ctx.lineTo(-10,44); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(12,24); ctx.lineTo(30,52); ctx.lineTo(10,44); ctx.closePath(); ctx.fill();
      loreGlow(ctx,0,48,34,"#ffb02e",0.72);
      ctx.restore();
    }
  }
  /* Camino I a IV como constelación sobre el horizonte. */
  var evo=loreEase(loreFade(p,0.42,0.98));
  if(evo>0){
    var points=[[0.43,0.68],[0.58,0.57],[0.72,0.47],[0.86,0.36]];
    ctx.save(); ctx.globalCompositeOperation="screen";
    ctx.strokeStyle="rgba(255,209,102,.62)"; ctx.lineWidth=2; ctx.setLineDash([7,9]);
    ctx.beginPath();
    points.forEach(function(pt,i){
      if(i===0) ctx.moveTo(pt[0]*W,pt[1]*H); else ctx.lineTo(pt[0]*W,pt[1]*H);
    });
    ctx.stroke(); ctx.setLineDash([]);
    points.forEach(function(pt,i){
      var on=clamp(evo*4.4-i,0,1);
      if(on<=0) return;
      var r=Math.min(W,H)*(0.030+i*0.004)*loreOut(on);
      loreGlow(ctx,pt[0]*W,pt[1]*H,r*2.5,i===3?"#ffd166":"#2ee6b8",0.36*on);
      ctx.fillStyle="rgba(3,8,31,.92)";
      ctx.beginPath(); ctx.arc(pt[0]*W,pt[1]*H,r,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle=i===3?"#ffd166":"#2ee6b8"; ctx.lineWidth=2; ctx.stroke();
      ctx.fillStyle=i===3?"#ffe9c4":"#c9fff1";
      ctx.font="800 "+Math.max(11,r*0.82)+"px 'Baloo 2',system-ui,sans-serif";
      ctx.textAlign="center"; ctx.textBaseline="middle";
      ctx.fillText(["I","II","III","IV"][i],pt[0]*W,pt[1]*H+1);
    });
    ctx.restore();
  }
  /* Niebla, rocas y árboles en primer término: profundidad real. */
  ctx.save();
  for(var mist=0;mist<5;mist++){
    var mistY=H*(0.74+mist*0.045);
    var mistGrad=ctx.createLinearGradient(0,mistY-H*0.035,0,mistY+H*0.035);
    mistGrad.addColorStop(0,"rgba(190,242,255,0)");
    mistGrad.addColorStop(0.5,"rgba(190,242,255,"+(0.045+life*0.035)+")");
    mistGrad.addColorStop(1,"rgba(190,242,255,0)");
    ctx.fillStyle=mistGrad;
    ctx.fillRect(-W*0.05,mistY-H*0.035,W*1.10,H*0.07);
  }
  function foregroundRock(x,y,w,h,seed){
    var rockGrad=ctx.createLinearGradient(x,y-h,x+w,y);
    rockGrad.addColorStop(0,"#2b3d66"); rockGrad.addColorStop(0.55,"#101d3d"); rockGrad.addColorStop(1,"#020617");
    ctx.fillStyle=rockGrad;
    ctx.beginPath();
    ctx.moveTo(x,y);
    for(var rp=0;rp<=6;rp++){
      var rq=rp/6;
      ctx.lineTo(x+w*rq,y-h*(0.35+0.65*Math.sin(rq*Math.PI))*(0.72+loreHash(seed+rp*3.7)*0.45));
    }
    ctx.lineTo(x+w,y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle="rgba(190,242,255,.28)"; ctx.lineWidth=1.6; ctx.stroke();
  }
  foregroundRock(-W*0.03,H*1.01,W*0.24,H*0.17,17);
  foregroundRock(W*0.82,H*1.02,W*0.25,H*0.20,43);
  foregroundRock(W*0.56,H*1.01,W*0.15,H*0.10,71);
  if(life>0.24){
    ctx.fillStyle="rgba(3,18,24,"+(0.55+life*0.40)+")";
    [[0.075,0.88,0.20],[0.13,0.91,0.15],[0.93,0.89,0.22],[0.875,0.92,0.16]].forEach(function(tree){
      var tx=tree[0]*W,ty=tree[1]*H,th=tree[2]*H*life;
      ctx.fillRect(tx-2,ty-th*0.42,4,th*0.42);
      for(var tier=0;tier<4;tier++){
        var tw=th*(0.34-tier*0.065),tcy=ty-th*(0.34+tier*0.17);
        ctx.beginPath();
        ctx.moveTo(tx-tw/2,tcy); ctx.lineTo(tx,tcy-th*0.30); ctx.lineTo(tx+tw/2,tcy);
        ctx.closePath(); ctx.fill();
      }
    });
    /* Pájaros lejanos cuando el mundo ya respira. */
    ctx.strokeStyle="rgba(220,250,255,"+(life*0.62)+")";
    ctx.lineWidth=1.7; ctx.lineCap="round";
    for(var bird=0;bird<9;bird++){
      var bx2=((loreHash(bird*17.7)+t*0.018)%1.15-0.07)*W;
      var by2=H*(0.24+loreHash(bird*23.3)*0.20)+Math.sin(t*2.2+bird)*4;
      var flap=Math.sin(t*7+bird*1.7)*4;
      ctx.beginPath();
      ctx.moveTo(bx2-9,by2+flap); ctx.quadraticCurveTo(bx2-3,by2-3,bx2,by2);
      ctx.quadraticCurveTo(bx2+3,by2-3,bx2+9,by2+flap);
      ctx.stroke();
    }
  }
  ctx.restore();
  loreBeing(ctx,W*0.255,H*0.69,Math.min(W,H)*0.58,t,{
    material:1,reach:0.72,lean:0.10
  });
  loreLightTrail(ctx,W*0.255+Math.min(W,H)*0.16,H*0.57,seedX,seedY-H*0.10,t,0.58*(1-life*0.35),2.2);
  loreDust(ctx,W,H,t,0.66,p*76);
}
function loreShotHome(ctx,W,H,p,t){
  loreBackground(ctx,W,H,"#02030f","#071638","#01020a");
  loreNebula(ctx,W,H,t,["#315fd6","#0a9d8c","#7c3aed","#ffb02e"],0.78,p);
  loreStarfield(ctx,W,H,t,0.96,-p*34,0,0);
  loreMoon(ctx,W*0.83,H*0.20,Math.min(W,H)*0.040,"#8a93a8",0.9);
  loreMoon(ctx,W*0.12,H*0.72,Math.min(W,H)*0.052,"#a9745f",0.72);
  var planetX=W*0.68,planetY=H*0.69,planetR=Math.min(W,H)*0.305;
  lorePlanet(ctx,planetX,planetY,planetR,t,{alive:loreEase(loreFade(p,0,0.55)),rotation:0.8+p*0.5});
  var portalP=loreEase(loreFade(p,0.16,0.88));
  var portalX=W*0.205,portalY=H*0.285,portalR=Math.min(W,H)*0.145;
  lorePortal(ctx,portalX,portalY,portalR,t,{
    open:0.18+portalP*0.82,alpha:0.34+portalP*0.66,squash:0.92
  });
  /* La ruta de regreso se dibuja como constelación, no como flecha. */
  ctx.save(); ctx.globalCompositeOperation="screen"; ctx.lineCap="round";
  var route=[[planetX-planetR*0.42,planetY-planetR*0.72],[W*0.50,H*0.38],[W*0.39,H*0.43],[portalX+portalR*0.72,portalY+portalR*0.34]];
  ctx.strokeStyle="rgba(255,209,102,"+(0.18+portalP*0.48)+")";
  ctx.lineWidth=2; ctx.setLineDash([3,11]); ctx.lineDashOffset=-t*18;
  ctx.beginPath();
  route.forEach(function(pt,i){ if(i===0) ctx.moveTo(pt[0],pt[1]); else ctx.lineTo(pt[0],pt[1]); });
  ctx.stroke(); ctx.setLineDash([]);
  route.forEach(function(pt,i){
    loreGlow(ctx,pt[0],pt[1],22,"#ffd166",0.28+portalP*0.30);
    ctx.fillStyle="#fff3c4";
    ctx.beginPath(); ctx.arc(pt[0],pt[1],2.4+i*0.5,0,Math.PI*2); ctx.fill();
  });
  ctx.restore();
  loreLightTrail(ctx,planetX-planetR*0.42,planetY-planetR*0.72,portalX+portalR*0.45,portalY,t,portalP*0.52,2.0);
  loreBeing(ctx,W*0.155,H*0.74,Math.min(W,H)*0.58,t,{
    material:0.88,reach:0.46,lean:-0.025
  });
  loreDust(ctx,W,H,t,0.78,-p*48);
}
var LORE_SCENES=[loreShotDimension,loreShotRupture,loreShotMaterialize,loreShotSterile,loreShotSurface,loreShotHome];
var LORE_CAMERA_KEYS=[
  {from:[1.015,0.010,0.004,0],to:[1.105,-0.018,-0.008,0]},
  {from:[1.045,0.006,0,-0.004],to:[1.155,-0.026,0.010,0.010]},
  {from:[1.16,0,0,-0.030],to:[1.045,0,-0.008,0.020]},
  {from:[1.10,0.024,0.010,0],to:[1.025,-0.014,-0.006,0]},
  {from:[1.035,0.018,-0.006,0],to:[1.085,-0.020,-0.018,0]},
  {from:[1.13,0,-0.014,0],to:[1.0,0,0,0]}
];
function drawLoreShot(ctx,W,H,shot,p,t,alpha,reduce){
  ctx.save();
  ctx.globalAlpha*=alpha;
  var key=LORE_CAMERA_KEYS[shot];
  var e=reduce?0.5:loreEase(p);
  var scale=lerp(key.from[0],key.to[0],e);
  var tx=lerp(key.from[1],key.to[1],e)*W;
  var ty=lerp(key.from[2],key.to[2],e)*H;
  var rot=lerp(key.from[3],key.to[3],e);
  if(!reduce){
    tx+=Math.sin(t*0.53+shot*1.7)*W*0.0016;
    ty+=Math.cos(t*0.47+shot)*H*0.0018;
    if(shot===1&&p>0.34&&p<0.72){
      var shake=(1-Math.abs(p-0.53)/0.19)*Math.min(W,H)*0.006;
      tx+=Math.sin(t*71)*shake; ty+=Math.cos(t*83)*shake*0.7;
    }
    if(shot===3&&p>0.80&&p<0.96){
      var impactShake=(1-Math.abs(p-0.88)/0.08)*Math.min(W,H)*0.004;
      tx+=Math.sin(t*79)*impactShake; ty+=Math.cos(t*67)*impactShake;
    }
  }
  ctx.translate(W/2+tx,H/2+ty);
  ctx.rotate(rot);
  ctx.scale(scale,scale);
  ctx.translate(-W/2,-H/2);
  LORE_SCENES[shot](ctx,W,H,reduce?0.55:p,reduce?shot*2.5+1.25:t);
  ctx.restore();
}
function loreFilmTexture(ctx,W,H,t,reduce){
  /* Grano y microtextura por fotograma: rompe los degradados
     planos sin convertir la imagen en ruido. */
  var frame=reduce?7:Math.floor(t*24);
  ctx.save();
  ctx.globalCompositeOperation="overlay";
  for(var i=0;i<1250;i++){
    var x=loreHash(frame*131.7+i*17.31)*W;
    var y=loreHash(frame*197.3+i*29.17)*H;
    var light=loreHash(frame*71.9+i*7.77)>0.5;
    ctx.fillStyle=light?"rgba(255,255,255,.045)":"rgba(0,0,10,.055)";
    ctx.fillRect(x,y,1.15,1.15);
  }
  ctx.globalCompositeOperation="soft-light";
  for(i=0;i<54;i++){
    var bx=loreHash(i*41.3+frame*0.37)*W;
    var by=loreHash(i*53.9+frame*0.29)*H;
    var len=34+loreHash(i*19.7)*150;
    ctx.strokeStyle=i%3?"rgba(255,255,255,.035)":"rgba(0,0,20,.045)";
    ctx.lineWidth=5+loreHash(i*23.1)*15;
    ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(bx-len/2,by);
    ctx.quadraticCurveTo(bx,by+(loreHash(i*31.7)-0.5)*34,bx+len/2,by);
    ctx.stroke();
  }
  ctx.restore();
  var focus=ctx.createRadialGradient(W/2,H*0.46,Math.min(W,H)*0.24,W/2,H*0.5,Math.max(W,H)*0.78);
  focus.addColorStop(0,"rgba(0,0,0,0)");
  focus.addColorStop(0.72,"rgba(0,0,10,.08)");
  focus.addColorStop(1,"rgba(0,0,8,.42)");
  ctx.fillStyle=focus;
  ctx.fillRect(0,0,W,H);
}
function drawLoreFrame(shot,shotP,reduce){
  if(!loreCanvas||!loreCtx||loreScreen.hidden) return;
  /* Tamaño de maquetación, no el rectángulo físico: en celular
     vertical la carcasa está girada y el rectángulo vendría
     intercambiado, deformando toda la escena. */
  var cssW=Math.max(1,loreCanvas.clientWidth),cssH=Math.max(1,loreCanvas.clientHeight);
  var dpr=Math.min(window.devicePixelRatio||1,2.25);
  if(cssW*cssH*dpr*dpr>3400000) dpr=Math.sqrt(3400000/(cssW*cssH));
  var pixelW=Math.round(cssW*dpr),pixelH=Math.round(cssH*dpr);
  if(pixelW!==loreCanvasW||pixelH!==loreCanvasH){
    loreCanvasW=pixelW; loreCanvasH=pixelH;
    loreCanvas.width=pixelW; loreCanvas.height=pixelH;
  }
  var ctx=loreCtx;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation="source-over";
  ctx.fillStyle="#01020d";
  ctx.fillRect(0,0,cssW,cssH);
  var t=loreElapsed/1000;
  drawLoreShot(ctx,cssW,cssH,shot,shotP,t,1,reduce);
  /* Fundido entre planos: el anterior se retira sobre el nuevo,
     como un corte de cine suavizado por la luz del Umbral. */
  if(!reduce&&shot>0&&shotP<0.17){
    drawLoreShot(ctx,cssW,cssH,shot-1,1,t-LORE_SHOT_MS/1000,Math.pow(1-shotP/0.17,1.35)*0.94,reduce);
  }
  if(!reduce&&loreElapsed<720){
    ctx.fillStyle="rgba(0,0,5,"+(1-loreElapsed/720)+")";
    ctx.fillRect(0,0,cssW,cssH);
  }
  /* Grado de color por plano, sutil y sin tapar la obra. */
  var grades=[
    ["rgba(91,140,255,.10)","rgba(255,209,102,.05)"],
    ["rgba(124,58,237,.13)","rgba(255,95,115,.05)"],
    ["rgba(46,230,184,.10)","rgba(255,209,102,.07)"],
    ["rgba(125,211,252,.08)","rgba(2,6,23,.10)"],
    ["rgba(255,176,46,.10)","rgba(46,230,184,.06)"],
    ["rgba(46,230,184,.09)","rgba(255,209,102,.08)"]
  ][shot];
  var grade=ctx.createLinearGradient(0,0,cssW,cssH);
  grade.addColorStop(0,grades[0]); grade.addColorStop(0.52,"rgba(0,0,0,0)"); grade.addColorStop(1,grades[1]);
  ctx.globalCompositeOperation="soft-light";
  ctx.fillStyle=grade; ctx.fillRect(0,0,cssW,cssH);
  ctx.globalCompositeOperation="source-over";
  loreFilmTexture(ctx,cssW,cssH,t,reduce);
}

function renderLore(forceCue){
  if(!loreScreen) return;
  loreElapsed=clamp(loreElapsed,0,LORE_DURATION);
  var shot=Math.min(5,Math.floor(loreElapsed/LORE_SHOT_MS));
  var shotP=clamp((loreElapsed-shot*LORE_SHOT_MS)/LORE_SHOT_MS,0,1);
  loreScreen.dataset.shot=String(shot+1);
  loreScreen.classList.toggle("paused",!lorePlaying);
  loreScreen.classList.toggle("playing",lorePlaying||loreEnded);
  var reduce=typeof SETTINGS!=="undefined"&&SETTINGS.reduceMotion;
  drawLoreFrame(shot,shotP,reduce);
  /* Destellos sincronizados con la acción, nunca un velo borroso. */
  var flash=$("loreFlash");
  if(flash){
    var f=0;
    if(shot===1) f=Math.exp(-Math.pow((shotP-0.36)/0.13,2))*0.42;
    if(shot===2) f=Math.exp(-Math.pow((shotP-0.84)/0.12,2))*0.40;
    if(shot===3) f=Math.exp(-Math.pow((shotP-0.86)/0.09,2))*0.34;
    if(shot===5) f=Math.exp(-Math.pow((shotP-0.78)/0.16,2))*0.30;
    flash.style.opacity=reduce?0:f.toFixed(3);
  }
  if(shot!==loreLastShot){
    loreLastShot=shot;
    loreNarration.textContent=LORE_SHOTS[shot].narration;
    loreNarration.classList.remove("swap");
    void loreNarration.offsetWidth;
    loreNarration.classList.add("swap");
    if(lorePlaying||forceCue) loreCue(shot);
  }
  $("loreSkipBtn").hidden=loreEnded;
  var primary=$("lorePrimaryBtn");
  primary.hidden=!loreEnded;
  primary.textContent=started?"Volver a mi mundo":
    (typeof isStory==="function"&&isStory())?"Elegir mi apariencia":"Elegir mi preferencia";
}
function loreTick(now){
  if(!lorePlaying) return;
  loreElapsed=now-loreStartedAt;
  if(loreElapsed>=LORE_DURATION){
    loreElapsed=LORE_DURATION;
    lorePlaying=false;
    loreEnded=true;
    loreRaf=null;
    renderLore(false);
    setTimeout(function(){
      if(loreScreen&&!loreScreen.hidden&&loreEnded)
        $("lorePrimaryBtn").focus();
    },120);
    return;
  }
  renderLore(false);
  loreRaf=requestAnimationFrame(loreTick);
}
function setLorePlaying(on){
  if(on&&loreEnded){
    loreElapsed=0; loreEnded=false; loreLastShot=-1;
  }
  lorePlaying=!!on;
  if(loreRaf){ cancelAnimationFrame(loreRaf); loreRaf=null; }
  if(lorePlaying){
    loreStartedAt=performance.now()-loreElapsed;
    loreRaf=requestAnimationFrame(loreTick);
  }
  renderLore(false);
}
function openLoreCinematic(options){
  options=options||{};
  if(!loreScreen) return;
  /* En cuanto se presenta —sola la primera vez o a mano— queda
     marcada como vista: el arranque no la repetirá jamás, ni
     aunque el jugador cierre la pestaña a mitad de la historia
     o la salte con Saltar/Escape. Reverla sigue siendo posible
     solo tocando su botón. */
  markLoreIntroSeen();
  if(loreCloseTimer){ clearTimeout(loreCloseTimer); loreCloseTimer=null; }
  loreInvoker=options.invoker||document.activeElement;
  loreSoundOn=!!options.sound&&SETTINGS.sound&&!muted;
  if(loreSoundOn&&typeof ensureAudio==="function") ensureAudio();
  loreElapsed=0; loreEnded=false; loreLastShot=-1;
  loreScreen.hidden=false;
  loreScreen.classList.remove("closing");
  document.body.classList.add("lore-open");
  renderLore(false);
  setLorePlaying(true);
  setTimeout(function(){
    if(loreScreen&&!loreScreen.hidden) $("loreSkipBtn").focus();
  },70);
  vibrate(12);
}
function closeLoreCinematic(){
  if(!loreScreen||loreScreen.hidden) return;
  lorePlaying=false;
  if(loreRaf){ cancelAnimationFrame(loreRaf); loreRaf=null; }
  loreScreen.classList.add("closing");
  document.body.classList.remove("lore-open");
  var invoker=loreInvoker;
  loreCloseTimer=setTimeout(function(){
    loreScreen.hidden=true;
    loreScreen.classList.remove("closing");
    loreCloseTimer=null;
    var target=null;
    if(invoker&&invoker.focus&&document.contains(invoker)&&invoker.offsetParent!==null) target=invoker;
    else if(!started&&overlay&&!overlay.hidden) target=$("startBtn");
    else target=$("guideBtn");
    if(target&&target.focus) target.focus();
  },SETTINGS.reduceMotion?0:240);
}
function bindLoreEvents(){
  if(!loreScreen) return;
  buildLoreScene();
  $("loreSkipBtn").addEventListener("click",closeLoreCinematic);
  $("lorePrimaryBtn").addEventListener("click",closeLoreCinematic);
  var overlayBtn=$("overlayLoreBtn");
  if(overlayBtn) overlayBtn.addEventListener("click",function(){
    openLoreCinematic({sound:true,invoker:overlayBtn});
  });
  var overlayHubBtn=$("overlayLoreHubBtn");
  if(overlayHubBtn) overlayHubBtn.addEventListener("click",function(){
    ensureAudio(); openGuide("lore"); vibrate(8);
  });
  var helpHubBtn=$("helpLoreHubBtn");
  if(helpHubBtn) helpHubBtn.addEventListener("click",function(){
    closeDialog($("helpDialog"));
    ensureAudio(); openGuide("lore"); vibrate(8);
  });
  var helpBtn=$("helpLoreBtn");
  if(helpBtn) helpBtn.addEventListener("click",function(){
    closeDialog($("helpDialog"));
    openLoreCinematic({sound:true,invoker:started?$("guideBtn"):$("startBtn")});
  });
  document.addEventListener("keydown",function(ev){
    if(!loreScreen||loreScreen.hidden) return;
    var tag=ev.target&&ev.target.tagName;
    if(tag==="INPUT"||tag==="SELECT"||tag==="TEXTAREA") return;
    if(ev.key==="Escape"){
      ev.preventDefault(); ev.stopImmediatePropagation();
      closeLoreCinematic();
    }
  });
  window.addEventListener("resize",function(){
    if(loreScreen&&!loreScreen.hidden) renderLore(false);
  },{passive:true});
  document.addEventListener("visibilitychange",function(){
    if(document.hidden&&loreScreen&&!loreScreen.hidden&&lorePlaying){
      loreResumeAfterHidden=true;
      lorePlaying=false;
      if(loreRaf){ cancelAnimationFrame(loreRaf); loreRaf=null; }
      renderLore(false);
    }else if(!document.hidden&&loreScreen&&!loreScreen.hidden&&loreResumeAfterHidden&&
      !loreEnded){
      loreResumeAfterHidden=false;
      setLorePlaying(true);
    }
  });
  function autoPlayLore(){
    /* Una sola vez en la vida del dispositivo: si ya se vio,
       el arranque va directo a la pantalla de inicio. */
    if(loreIntroWasSeen()){ loreAutoDone=true; return; }
    if(loreAutoDone) return;
    if(started){
      /* Ya hay un universo en marcha: su historia se presentó
         al crearlo, así que tampoco vuelve a salir sola. */
      markLoreIntroSeen();
      return;
    }
    if(!overlay||overlay.hidden) return;
    if(document.hidden){
      document.addEventListener("visibilitychange",function waitVisible(){
        if(!document.hidden){
          document.removeEventListener("visibilitychange",waitVisible);
          autoPlayLore();
        }
      });
      return;
    }
    loreAutoDone=true;
    openLoreCinematic({auto:true,sound:false,invoker:$("startBtn")});
  }
  var boot=$("bootScreen");
  if(boot&&boot.dataset.done==="1") setTimeout(autoPlayLore,80);
  else window.addEventListener("mv:boot-done",function(){ setTimeout(autoPlayLore,80); },{once:true});
}
bindLoreEvents();

function randomGenes(kind){
  var base={
    speed:rand(0.82,1.18),size:rand(0.85,1.15),strength:rand(0.82,1.18),
    fertility:rand(0.82,1.2),resilience:rand(0.82,1.18),
    intel:kind==="human"?rand(0.9,1.25):rand(0.7,1.1),
    curiosity:rand(0.6,1.4),social:rand(0.6,1.4),aggression:rand(0.5,1.3),
    climate:rand(0.25,0.75) /* 0 = amante del frío, 1 = amante del calor */
  };
  return base;
}
function inheritGenes(a,b){
  var g={}, keys=Object.keys(a);
  keys.forEach(function(k){
    var v=b?(a[k]+b[k])/2:a[k];
    v*=rand(0.97,1.03);                       /* mutación pequeña y lenta */
    if(Math.random()<0.018) v*=rand(0.90,1.12); /* mutación rara */
    g[k]=clamp(v,0.5,1.7);
  });
  g.climate=clamp(g.climate,0.02,0.98);
  return g;
}
function geneScore(g){
  return (g.speed+g.size+g.strength+g.fertility+g.resilience+g.intel)/6;
}
/* Qué tan bien encaja un individuo con el clima del lugar donde está */
function climateFit(ent){
  var temp=localTempAt(ent.lat,ent.lon);
  var ideal=lerp(-2,34,ent.genes.climate);
  return clamp(1-Math.abs(temp-ideal)/34,0.15,1);
}
var NAME_A=["Ka","Ta","Zu","Mi","Na","Ya","Lo","Se","Ra","Ilu","Ama","Kuri","Teko","Suma","Nia","Oro","Pacha","Inti","Killa","Wayra"];
var NAME_B=["ri","na","ta","mi","lo","sa","ra","ki","ya","ma","tu","ne","shi","pa","wa","li"];
function personName(){
  return choice(NAME_A)+choice(NAME_B)+(Math.random()<0.3?choice(NAME_B):"");
}
function personalityOf(g){
  if(g.curiosity>1.22) return "curioso/a e inquieto/a";
  if(g.social>1.22) return "muy sociable";
  if(g.aggression>1.15) return "valiente y temperamental";
  if(g.intel>1.25) return "observador/a y brillante";
  if(g.resilience>1.2) return "duro/a e incansable";
  if(g.social<0.78) return "solitario/a";
  if(g.curiosity<0.78) return "tranquilo/a y hogareño/a";
  return "equilibrado/a";
}
var ROLES=["recolector","cazador","agricultor","constructor","explorador","sabio","guerrero","comerciante","sanador","pescador","minero","herrero","maestro","ingeniero","medico","militar","politico","policia","bombero","ladron"];
var ROLE_LABEL={
  recolector:"Recolector/a",cazador:"Cazador/a",agricultor:"Agricultor/a",
  constructor:"Constructor/a",explorador:"Explorador/a",sabio:"Sabio/a",
  guerrero:"Guerrero/a",comerciante:"Comerciante",sanador:"Sanador/a",colono:"Colono/a",
  pescador:"Pescador/a",minero:"Minero/a",herrero:"Herrero/a",maestro:"Maestro/a",ingeniero:"Ingeniero/a",
  medico:"Médico/a",militar:"Militar",politico:"Político/a",policia:"Policía",bombero:"Bombero/a",ladron:"Ladrón/a"
};
function pickRole(hu){
  var g=hu.genes, tribe=tribes[hu.tribe];
  var weights={
    recolector:1.1+g.social*0.3,
    cazador:0.5+g.aggression*0.8+g.speed*0.4,
    agricultor:0.9+g.resilience*0.4,
    constructor:0.7+g.strength*0.6,
    explorador:0.35+g.curiosity*1.1,
    sabio:0.25+Math.max(0,g.intel-0.8)*1.6,
    guerrero:0.3+g.aggression*0.9+(tribe&&tribe.atWar.length?1.1:0),
    comerciante:0.35+g.social*0.7+g.curiosity*0.3,
    sanador:0.3+g.intel*0.35+g.social*0.3
  };
  if(cities.length<2) weights.comerciante=0.05;
  var ownCities=cities.filter(function(c){return c.tribe===hu.tribe;});
  if(!ownCities.length){
    weights.agricultor*=0.4; weights.constructor*=0.5; weights.sabio*=0.4;
  }
  /* Profesiones que nacen con la ciudad, la costa, la mina y la tecnología */
  var homeCity=null,homeDist=9;
  ownCities.forEach(function(c){
    var d=angDist(hu.lat,hu.lon,c.lat,c.lon);
    if(d<homeDist){ homeDist=d; homeCity=c; }
  });
  var hTech=homeCity?homeCity.tech:0;
  weights.pescador=homeCity&&homeCity.coastal?0.85+g.social*0.3:0.02;
  weights.minero=homeCity&&homeCity.spec==="minera"?0.95+g.strength*0.5:0.10+g.strength*0.12;
  weights.herrero=hTech>16?0.42+g.strength*0.55+g.intel*0.25:0.015;
  weights.maestro=hTech>16?0.30+Math.max(0,g.intel-0.8)*1.1:0.01;
  weights.ingeniero=hTech>32?0.35+Math.max(0,g.intel-0.85)*1.2:0.01;
  weights.medico=hTech>22?0.30+g.intel*0.35+g.social*0.25:0.01;
  weights.militar=(hTech>12?0.45:0.05)+g.aggression*0.55+(tribe&&tribe.atWar.length?1.3:0);
  weights.politico=hTech>26?0.10+g.social*0.22+g.intel*0.18:0.005;
  var hasStruct=function(id){return homeCity&&homeCity.structures.indexOf(id)>=0;};
  weights.policia=hTech>20?0.34+g.social*0.25+g.resilience*0.2+(hasStruct("comisaria")?0.55:0)+
    (tribe&&tribe.atWar.length?0.35:0):0.01;
  weights.bombero=hTech>26?0.30+g.strength*0.25+g.resilience*0.3+(hasStruct("bomberos")?0.55:0)+
    (typeof fires!=="undefined"&&fires.length>2?0.4:0):0.01;
  /* Ladrones: pocos, sigilosos y oportunistas. Nacen donde hay
     algo que robar —ciudad, mercado, vecinos ricos— y la
     comisaría con policías los frena sin borrarlos del mundo. */
  weights.ladron=(homeCity?0.10+g.speed*0.16+g.curiosity*0.12+
    Math.max(0,g.aggression-0.75)*0.35:0.025)*
    (hasStruct("comisaria")?0.55:1);
  var total=0,k;
  for(k in weights) total+=weights[k];
  var roll=Math.random()*total;
  for(k in weights){ roll-=weights[k]; if(roll<=0) return k; }
  return "recolector";
}
var featuredAgent=null;

function cellLat(y){ return Math.PI/2-(y+0.5)/GH*Math.PI; }
function cellLon(x){ return x/GW*Math.PI*2-Math.PI; }
function idx(x,y){ return y*GW+((x%GW)+GW)%GW; }
function cellAt(lat,lon){
  var x=Math.floor((wrapLon(lon)+Math.PI)/(Math.PI*2)*GW);
  var y=clamp(Math.floor((Math.PI/2-lat)/Math.PI*GH),0,GH-1);
  return idx(x,y);
}
function isLand(i){ return height[i]>seaLevel; }
function cellTemp(i,lat){
  var season=Math.sin(yearFloat*Math.PI*2)*5.5*(lat>=0?1:-1);
  var elev=Math.max(0,height[i]-seaLevel);
  return globalTemp+climate.tempOffset+15*Math.cos(lat)-Math.abs(lat)*R2D*0.28-elev*26+season+tempAnom[i];
}
/* Hora local según la longitud: el mediodía está donde apunta el sol */
function localHour(lon){
  var h=12+lonDiff(lon,sunLon)/Math.PI*12;
  h=h%24; if(h<0)h+=24;
  return h;
}
function dayPhase(hour){
  if(hour<4.7) return "Madrugada";
  if(hour<7.2) return "Amanecer";
  if(hour<11.5) return "Mañana";
  if(hour<14.5) return "Mediodía";
  if(hour<18.6) return "Tarde";
  if(hour<20.4) return "Atardecer";
  return "Noche";
}
function seasonName(lat){
  var f=((yearFloat%1)+1)%1;
  var names=["Primavera","Verano","Otoño","Invierno"];
  var idx=Math.floor(f*4)%4;
  if(lat<0) idx=(idx+2)%4; /* hemisferios opuestos, como en la Tierra */
  return names[idx];
}
function sunDir(){
  var decl=Math.sin(yearFloat*Math.PI*2)*0.41;
  return dirFromLatLon(decl,sunLon);
}
function daylightAt(lat,lon){
  if(time<eclipseUntil) return 0.08;
  var d=dirFromLatLon(lat,lon), sd=sunDir();
  var dot=d[0]*sd[0]+d[1]*sd[1]+d[2]*sd[2];
  return clamp((dot+0.14)/0.42,0,1);
}
function isNightAt(lon){
  var h=localHour(lon);
  return h>=20.4||h<4.7;
}
/* Temperatura que siente un ser vivo: clima + hora del día + frente local */
function localTempAt(lat,lon){
  var i=cellAt(lat,lon);
  var diurnal=(daylightAt(lat,lon)-0.42)*7*(isLand(i)?1:0.35);
  return cellTemp(i,lat)+diurnal+weatherAt(lat,lon).tempDelta;
}
var WEATHER_LABEL={lluvia:"lluvia",nieve:"nevada",sequia:"sequía",calor:"ola de calor local",
  frio:"ola de frío local",viento:"vientos fuertes",niebla:"niebla espesa",granizo:"granizada"};
function weatherAt(lat,lon){
  var out={tempDelta:0,rain:0,wind:0,severity:0,label:null,type:null};
  for(var k=0;k<weatherSystems.length;k++){
    var w=weatherSystems[k];
    var d=angDist(lat,lon,w.lat,w.lon);
    if(d>w.radius) continue;
    var f=(1-d/w.radius)*w.intensity;
    if(f>out.severity){ out.severity=f; out.label=WEATHER_LABEL[w.type]||w.type; out.type=w.type; }
    if(w.type==="lluvia"){ out.rain+=f; out.tempDelta-=2.5*f; }
    else if(w.type==="nieve"){ out.rain+=f*0.7; out.tempDelta-=7*f; }
    else if(w.type==="sequia"){ out.tempDelta+=4*f; }
    else if(w.type==="calor"){ out.tempDelta+=8*f; }
    else if(w.type==="frio"){ out.tempDelta-=9*f; }
    else if(w.type==="viento"){ out.wind+=f; out.tempDelta-=1.5*f; }
    else if(w.type==="niebla"){ out.rain+=f*0.35; out.tempDelta-=1*f; }
    else if(w.type==="granizo"){ out.rain+=f*1.2; out.wind+=f*0.7; out.tempDelta-=4*f; }
  }
  for(var j=0;j<storms.length;j++){
    var st=storms[j];
    var sd=angDist(lat,lon,st.lat,st.lon);
    if(sd<0.24*st.intensity){
      var sf=(1-sd/(0.24*st.intensity))*st.intensity;
      out.rain+=sf*1.4; out.wind+=sf; out.tempDelta-=3*sf;
      if(sf>out.severity){ out.severity=sf;
        out.label=st.intensity>1.25?("huracán "+(st.name||"")+" categoría "+(st.category||1)):"tormenta eléctrica";
        out.type=st.intensity>1.25?"huracan":"tormenta"; }
    }
  }
  return out;
}
/* Cuánto frena el clima a quien se mueve por ahí */
function weatherSpeedFactor(ent){
  var w=weatherAt(ent.lat,ent.lon);
  var f=1-clamp(w.severity,0,1.4)*0.28-clamp(w.wind,0,1.2)*0.16;
  var temp=localTempAt(ent.lat,ent.lon);
  if(temp>36) f*=0.82; else if(temp<-6) f*=0.80;
  if(ent.kind==="bird"&&w.wind>0.5) f*=0.72;
  if(ent.kind==="fish") f=1-clamp(w.severity,0,1)*0.08;
  return clamp(f,0.42,1.05);
}
function sampleGrid(arr,lat,lon){
  var gx=(wrapLon(lon)+Math.PI)/(Math.PI*2)*GW-0.5;
  var gy=clamp((Math.PI/2-lat)/Math.PI*GH-0.5,0,GH-1.001);
  var x0=Math.floor(gx), y0=Math.floor(gy);
  var fx=gx-x0, fy=gy-y0;
  var y1=Math.min(GH-1,y0+1);
  var a=arr[idx(x0,y0)], b=arr[idx(x0+1,y0)], c=arr[idx(x0,y1)], d=arr[idx(x0+1,y1)];
  return lerp(lerp(a,b,fx),lerp(c,d,fx),fy);
}
function heightAt(lat,lon){ return sampleGrid(height,lat,lon); }
function surfRadius(lat,lon){
  return clamp(1+(heightAt(lat,lon)-seaLevel)*0.032,0.988,1.048);
}
function maxFaith(){
  if(typeof isCreative==="function"&&isCreative()) return 999999;
  var eco=ensureFaithEconomy();
  return Math.round(clamp(140+era*55+cities.length*32+stats.maxTech*3.2+
    Math.sqrt(Math.max(0,stats.pop))*1.6+eco.sanctuary*110+eco.megaStage*850,140,12000));
}

/* Recorre las celdas dentro del pincel con caída suave */
function brushCells(lat,lon,radiusRad,cb){
  var latSpan=radiusRad;
  var y0=clamp(Math.floor((Math.PI/2-(lat+latSpan))/Math.PI*GH),0,GH-1);
  var y1=clamp(Math.floor((Math.PI/2-(lat-latSpan))/Math.PI*GH),0,GH-1);
  for(var y=y0;y<=y1;y++){
    var clat=cellLat(y);
    var cosLat=Math.max(0.16,Math.cos(clat));
    var lonSpan=radiusRad/cosLat;
    var cx=(wrapLon(lon)+Math.PI)/(Math.PI*2)*GW;
    var xSpan=lonSpan/(Math.PI*2)*GW;
    var x0=Math.floor(cx-xSpan), x1=Math.ceil(cx+xSpan);
    if(x1-x0>GW){ x0=Math.floor(cx-GW/2); x1=x0+GW-1; }
    for(var x=x0;x<=x1;x++){
      var clon=cellLon(((x%GW)+GW)%GW);
      var d=angDist(lat,lon,clat,clon);
      if(d>radiusRad) continue;
      var w=(Math.cos(Math.PI*d/radiusRad)+1)/2;
      cb(idx(x,y),w,clat,clon);
    }
  }
}
