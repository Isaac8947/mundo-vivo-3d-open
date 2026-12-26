/* ============================================================
 * Mundo Vivo 3D · 02 · Guia viva, Nara, El Primero y progresion
 * ------------------------------------------------------------
 * Guia viva y consejera Nara, rasgos, El Primero, capitulos con
 * objetivos, arbol de tecnologia, habilidades y desbloqueos,
 * encargos y dilemas. Regla de oro: lo bloqueado no se usa por
 * ninguna puerta lateral; Creativo es un universo aislado.
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Guía viva, consejera, rasgos y El Primero =================
   Una capa de acompañamiento sobre la simulación: la Senda enseña sin
   obligar, Nara informa con datos reales de tu mundo y recomienda en
   qué sector invertir, el Códice explica cada mecánica, el Taller crea
   seres únicos con rasgos heredables y El Primero es tu viva imagen
   inmortal dentro del planeta: familia, descendientes, legado y la
   veneración de las civilizaciones, que lo coronan o le alzan altares. */
function guideClone(obj){ return JSON.parse(JSON.stringify(obj)); }
function escapeGuideHtml(value){
  return String(value===undefined||value===null?"":value)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}
function defaultSpeciesDesign(){
  return {
    name:"Habitantes del Alba",form:"humanoide",
    skin:"#c98a5e",hair:"#3a2a1c",accent:"#2ee6b8",cloth:"#5b8cff",
    height:1,build:1,ears:0.35,crest:0.15,tail:0,wings:false,glow:false,
    pattern:"liso",temperament:"equilibrado",climate:0.5,
    traits:{intel:0,social:0,curiosity:0,strength:0,speed:0,fertility:0,resilience:0},
    abilities:["memoria","empatia"],applied:false,appliedYear:null
  };
}
function defaultFirstDesign(){
  return {
    name:"El Primero",epithet:"el que despertó primero",
    archetype:"explorador",gift:"memoria",aura:"#ffd166"
  };
}
function defaultGuideState(){
  return {
    version:1,tutorialDismissed:false,completedSteps:{},rewardedSteps:{},
    codexCat:"todo",codexQuery:"",advisorTone:"calida",reportEvery:300,advisorMuted:false,
    lastReportAt:-999,lastReport:null,messages:[],unread:0,triggers:{},
    sectorLevels:{},sectorInvestments:0,lastSectorAt:{},
    quests:[],questSeq:0,lastQuestAt:-999,dilemma:null,lastDilemmaAt:-999,
    customDraft:defaultSpeciesDesign(),custom:defaultSpeciesDesign(),
    firstDesign:defaultFirstDesign(),
    first:{created:false,alive:false,id:null,incarnations:0,descendants:0,
      maxGeneration:0,legacy:[],bornYear:null,diedYear:null,partnerName:null,
      children:0,lastMilestone:""},
    legacyPoints:0,guideClock:0,lastTriggerCheck:0,defenseBonus:0,firstDesigned:false,
    chapters:{paid:{},done:{},seen:false},
    galaxy:{seed:null,neighbors:[],type4:false},
    /* Decisión confirmada (2026-12-20): universo privado conectable
       y tiempo acelerado configurable. Viaja en el guardado; el
       detalle y el avance al volver viven en mv-31. */
    universe:{model:"privado-conectable",connectable:true,
      timeRate:"recomendado",lastCatchUpAt:null,catchUps:0}
  };
}
var guideState=defaultGuideState();
var guideRenderSignature="",guideDirty=true;
function ensureGuideState(){
  if(!guideState||typeof guideState!=="object") guideState=defaultGuideState();
  var d=defaultGuideState();
  Object.keys(d).forEach(function(k){
    if(guideState[k]===undefined) guideState[k]=d[k];
  });
  if(!guideState.chapters||typeof guideState.chapters!=="object")
    guideState.chapters={paid:{},done:{},seen:false};
  if(!guideState.chapters.paid||typeof guideState.chapters.paid!=="object") guideState.chapters.paid={};
  if(!guideState.chapters.done||typeof guideState.chapters.done!=="object") guideState.chapters.done={};
  ["completedSteps","rewardedSteps","triggers","sectorLevels","lastSectorAt"].forEach(function(k){
    if(!guideState[k]||typeof guideState[k]!=="object") guideState[k]={};
  });
  if(!Array.isArray(guideState.messages)) guideState.messages=[];
  if(!Array.isArray(guideState.quests)) guideState.quests=[];
  if(!guideState.customDraft) guideState.customDraft=defaultSpeciesDesign();
  if(!guideState.custom) guideState.custom=defaultSpeciesDesign();
  [guideState.customDraft,guideState.custom].forEach(function(design){
    var dd=defaultSpeciesDesign();
    Object.keys(dd).forEach(function(k){ if(design[k]===undefined) design[k]=dd[k]; });
    if(!design.traits) design.traits=dd.traits;
    Object.keys(dd.traits).forEach(function(k){
      if(design.traits[k]===undefined) design.traits[k]=0;
    });
    if(!Array.isArray(design.abilities)) design.abilities=[];
  });
  if(!guideState.firstDesign) guideState.firstDesign=defaultFirstDesign();
  if(!guideState.first) guideState.first=d.first;
  if(!Array.isArray(guideState.first.legacy)) guideState.first.legacy=[];
  if(!guideState.universe||typeof guideState.universe!=="object")
    guideState.universe={model:"privado-conectable",connectable:true,
      timeRate:"recomendado",lastCatchUpAt:null,catchUps:0};
  guideState.universe.model="privado-conectable";
  guideState.universe.connectable=guideState.universe.connectable!==false;
  if(["sin-avance","tranquilo","recomendado","acelerado"]
      .indexOf(guideState.universe.timeRate)<0)
    guideState.universe.timeRate="recomendado";
  if(typeof guideState.universe.catchUps!=="number"||
     !(guideState.universe.catchUps>=0))
    guideState.universe.catchUps=0;
  if(typeof SYS!=="undefined"&&SYS) SYS.guide=guideState;
  return guideState;
}
function resetGuideWorld(keepLearning){
  var old=ensureGuideState();
  var fresh=defaultGuideState();
  if(keepLearning){
    fresh.tutorialDismissed=old.tutorialDismissed;
    fresh.codexCat=old.codexCat;
    fresh.advisorTone=old.advisorTone;
    fresh.reportEvery=old.reportEvery;
  }
  guideState=fresh;
  guideDirty=true; guideRenderSignature="";
  ensureGuideState();
  updateGuideBadges();
  return guideState;
}
function guideObserverLocked(){
  return typeof observerMode==="function"&&observerMode();
}
function guideOnHomePlanet(){
  if(typeof SYS==="undefined"||!SYS) return true;
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  return !cur||!!cur.isHome;
}
function guideHomeName(){
  var home=(typeof homePlanet==="function")?homePlanet():null;
  return home?home.name:"tu planeta";
}
function updateGuideBadges(){
  ensureGuideState();
  var n=Math.max(0,guideState.unread||0);
  [$("reportsBadge"),$("reportsTabBadge")].forEach(function(el){
    if(!el) return;
    el.hidden=n<=0;
    el.textContent=n>9?"9+":String(n);
  });
  var btn=$("reportsBtn");
  if(btn) btn.setAttribute("aria-label",
    "Reportes de Nara: informes, mensajes, encargos e inversión"+(n?" · "+n+" mensajes sin leer":""));
}
function addAdvisorMessage(kind,title,body,action){
  ensureGuideState();
  var msg={
    id:Date.now()+"-"+Math.floor(Math.random()*100000),
    kind:kind||"info",title:title,body:body,action:action||null,
    year:Math.floor(yearFloat)+1,at:guideState.guideClock,unread:true
  };
  guideState.messages.unshift(msg);
  guideState.messages=guideState.messages.slice(0,32);
  guideState.unread=guideState.messages.filter(function(m){return m.unread;}).length;
  guideDirty=true;
  updateGuideBadges();
  return msg;
}
function advisorSay(kind,title,body,action,announce){
  var msg=addAdvisorMessage(kind,title,body,action);
  /* Nara no interrumpe por rutina: su mensaje queda en Reportes y la
     insignia del botón avisa. Solo una alerta o un dilema salen sobre
     el planeta, y por un solo canal (banner en el sistema, aviso en
     el planeta), nunca los dos a la vez. */
  var urgent=kind==="alert"||kind==="dilema"||
    /en peligro|ha muerto|flota hostil/i.test(title||"");
  if(announce!==false&&urgent&&!guideState.advisorMuted){
    if(typeof sysBanner==="function"&&typeof viewMode!=="undefined"&&viewMode==="system")
      sysBanner("<strong>Nara:</strong> "+escapeGuideHtml(title),"alerta");
    else
      toast("Nara: "+title,{priority:"alerta"});
  }
  if((paneVisible("guia")||paneVisible("reportes"))) renderGuide(true);
  return msg;
}

/* ---------- Taller de especies: identidad con coste de esencia ---------- */
var SPECIES_FORMS={
  humanoide:{label:"Humanoide",desc:"Cuerpo familiar, manos hábiles y mirada expresiva."},
  alienigena:{label:"Alienígena grácil",desc:"Alto, ligero, de ojos grandes y gestos suaves."},
  reptiliano:{label:"Reptiliano",desc:"Escamas, cresta y sangre paciente bajo el sol."},
  aviar:{label:"Aviar",desc:"Plumas, huesos ligeros y alas para planear."},
  insectoide:{label:"Insectoide",desc:"Antenas, ojos brillantes y una sociedad muy unida."},
  cristalino:{label:"Cristalino",desc:"Piel mineral que guarda luz y canta con el viento."},
  acuatico:{label:"Acuático",desc:"Piel de marea, cola nadadora y pulmones pacientes."},
  robotico:{label:"Robótico amable",desc:"Cuerpo de metal vivo, memoria exacta y corazón cálido."}
};
var SPECIES_ABILITIES={
  memoria:{label:"Memoria ancestral",desc:"Recuerdan historias y aprenden tecnología antes.",cost:2},
  empatia:{label:"Empatía profunda",desc:"Se calman entre ellos y forman alianzas con facilidad.",cost:2},
  artesanos:{label:"Manos artesanas",desc:"Construyen mejor casas, obras y máquinas.",cost:2},
  tormentas:{label:"Olfato de tormentas",desc:"Sienten el clima y se refugian antes del desastre.",cost:2},
  nocturna:{label:"Visión nocturna",desc:"La noche no detiene su trabajo ni su defensa.",cost:2},
  coral:{label:"Voz coral",desc:"Su canto genera fe y une a la comunidad.",cost:2},
  raices:{label:"Raíces del mundo",desc:"Cuidan bosques y cosechas como parte de su cuerpo.",cost:2},
  valentia:{label:"Corazón valiente",desc:"Defienden su hogar y exploran sin temblar.",cost:2}
};
var TRAIT_LABELS={
  intel:"Inteligencia",social:"Sociabilidad",curiosity:"Curiosidad",
  strength:"Fuerza",speed:"Velocidad",fertility:"Fertilidad",resilience:"Resistencia"
};
var TRAIT_DESCS={
  intel:"Ciencia, medicina, enseñanza e ingeniería.",
  social:"Familias, comercio, alianzas y ciudades felices.",
  curiosity:"Exploración, colonización y descubrimientos.",
  strength:"Construcción, minería y defensa cuerpo a cuerpo.",
  speed:"Viajes, caza, mensajería y huida del peligro.",
  fertility:"Más hijos y una población que se recupera antes.",
  resilience:"Hambre, clima, enfermedad y vejez les pesan menos."
};
function speciesEssenceUsed(design){
  if(!design.traits) design.traits={};
  var used=0;
  Object.keys(TRAIT_LABELS).forEach(function(k){
    var v=clamp(Math.round(design.traits[k]||0),-2,2);
    used+=v>0?v*2:v;
  });
  (design.abilities||[]).forEach(function(id){
    if(SPECIES_ABILITIES[id]) used+=SPECIES_ABILITIES[id].cost;
  });
  if(design.wings) used+=2;
  if(design.glow) used+=1;
  if(design.tail>0.65) used+=1;
  if(design.crest>0.75) used+=1;
  return used;
}
function speciesDesignSummary(design){
  if(!design.traits) design.traits={};
  var strengths=[],weaknesses=[];
  Object.keys(TRAIT_LABELS).forEach(function(k){
    var v=design.traits[k]||0;
    if(v>=1) strengths.push(TRAIT_LABELS[k].toLowerCase());
    if(v<=-1) weaknesses.push(TRAIT_LABELS[k].toLowerCase());
  });
  var form=SPECIES_FORMS[design.form]||SPECIES_FORMS.humanoide;
  return form.label+" de temperamento "+design.temperament+
    (strengths.length?"; destacan en "+strengths.join(", "):"; equilibrados en casi todo")+
    (weaknesses.length?"; pagan el precio en "+weaknesses.join(", "):"")+
    ((design.abilities||[]).length?". Don: "+design.abilities.map(function(id){
      return SPECIES_ABILITIES[id]?SPECIES_ABILITIES[id].label.toLowerCase():id;
    }).join(" y "):"")+".";
}
function hexToRgbArray(hex){
  var rgb=hexToRgb(hex||"#ffffff");
  return [rgb[0]/255,rgb[1]/255,rgb[2]/255];
}
function applySpeciesDesignToDNA(design){
  if(!creatureDNA) creatureDNA=creatureDNAFor(worldSeed,worldType);
  creatureDNA.form=(SPECIES_FORMS[design.form]||SPECIES_FORMS.humanoide).label+"s";
  creatureDNA.skin=hexToRgbArray(design.skin);
  creatureDNA.hair=hexToRgbArray(design.hair);
  creatureDNA.accent=hexToRgbArray(design.accent);
  creatureDNA.coat=hexToRgbArray(design.cloth);
  creatureDNA.belly=hexToRgbArray(design.accent);
  creatureDNA.eyes=hexToRgbArray(design.accent);
  creatureDNA.glow=!!design.glow;
  creatureDNA.earScale=0.55+design.ears*1.25;
  creatureDNA.antlerScale=0.35+design.crest*1.35;
  creatureDNA.tailLen=0.45+design.tail*1.35;
  creatureDNA.wingLen=design.wings?1.25:0.75;
  creatureDNA.sizeMul=clamp(0.82*design.height*(0.9+design.build*0.12),0.62,1.45);
  creatureDNA.bodyH=clamp(design.height,0.72,1.35);
  creatureDNA.bodyLen=clamp(0.82+design.build*0.22,0.75,1.3);
  creatureDNA.legLen=clamp(0.72+design.height*0.34,0.72,1.35);
  if(creatureDNA.names) creatureDNA.names.human=design.name;
  var home=(typeof homePlanet==="function")?homePlanet():null;
  if(home&&home.race) home.race.name=design.name.replace(/^Habitantes\s+/i,"")||design.name;
  if(typeof speciesMods!=="undefined"&&speciesMods.human){
    speciesMods.human.intel=clamp(1+(design.traits.intel||0)*0.09+
      (design.abilities.indexOf("memoria")>=0?0.06:0),0.72,1.35);
    speciesMods.human.social=clamp(1+(design.traits.social||0)*0.10+
      (design.abilities.indexOf("empatia")>=0?0.08:0),0.7,1.4);
    speciesMods.human.speed=clamp(1+(design.traits.speed||0)*0.09+
      (design.wings?0.05:0),0.72,1.35);
    speciesMods.human.fertility=clamp(1+(design.traits.fertility||0)*0.11,0.68,1.42);
    speciesMods.human.resilience=clamp(1+(design.traits.resilience||0)*0.09+
      (design.abilities.indexOf("tormentas")>=0?0.05:0),0.72,1.35);
    speciesMods.human.energyUse=clamp(1-(design.traits.resilience||0)*0.05,0.82,1.18);
  }
}
function individualTraitsFromDesign(design,parentTraits){
  function vary(value,spread,min,max){
    return clamp(value+rand(-spread,spread),min,max);
  }
  var base=parentTraits||design;
  return {
    form:base.form||design.form,
    skin:base.skin||design.skin,hair:base.hair||design.hair,
    accent:base.accent||design.accent,cloth:base.cloth||design.cloth,
    height:vary(base.height||1,parentTraits?0.035:0.07,0.68,1.42),
    build:vary(base.build||1,parentTraits?0.045:0.09,0.62,1.5),
    ears:vary(base.ears||0,parentTraits?0.05:0.10,0,1),
    crest:vary(base.crest||0,parentTraits?0.05:0.10,0,1),
    tail:vary(base.tail||0,parentTraits?0.05:0.10,0,1),
    wings:parentTraits?Math.random()<0.92?!!base.wings:!!design.wings:!!design.wings,
    glow:parentTraits?Math.random()<0.9?!!base.glow:!!design.glow:!!design.glow,
    pattern:base.pattern||design.pattern,
    temperament:base.temperament||design.temperament,
    abilities:(base.abilities||design.abilities||[]).slice(),
    variation:rand(0.88,1.12)
  };
}
function applyCustomGenes(genes,design){
  if(!design.traits) design.traits={};
  Object.keys(TRAIT_LABELS).forEach(function(k){
    genes[k]=clamp(genes[k]*(1+(design.traits[k]||0)*0.075),0.45,1.75);
  });
  genes.climate=clamp(design.climate+rand(-0.08,0.08),0.02,0.98);
  if(design.temperament==="pacifico"){ genes.aggression*=0.72; genes.social*=1.12; }
  if(design.temperament==="valiente"){ genes.aggression*=1.16; genes.resilience*=1.08; }
  if(design.temperament==="curioso"){ genes.curiosity*=1.2; }
  if(design.temperament==="sabio"){ genes.intel*=1.14; genes.curiosity*=1.08; }
  if(design.temperament==="festivo"){ genes.social*=1.18; genes.fertility*=1.06; }
  if(design.temperament==="estoico"){ genes.resilience*=1.16; genes.social*=0.9; }
  return genes;
}
function applySpeciesDesign(fromButton){
  ensureGuideState();
  if(guideObserverLocked()){
    toast("Modo observador: no puedes rediseñar a los seres de un planeta ajeno.");
    sfx.denied(); return false;
  }
  if(!guideOnHomePlanet()){
    toast("Vuelve a tu planeta para aplicar el diseño a tus seres.");
    return false;
  }
  var design=guideClone(guideState.customDraft);
  design.name=String(design.name||"Habitantes del Alba").trim().slice(0,42)||"Habitantes del Alba";
  var used=speciesEssenceUsed(design);
  if(used>12){
    toast("Te pasas de esencia: "+used+" de 12. Baja un rasgo o quita un don.");
    sfx.denied(); return false;
  }
  var alreadyAlive=animals.length>0||humans.some(function(hu){return !hu.isFirst;});
  var cost=alreadyAlive?Math.round(45+Math.min(65,humans.length*0.55)):0;
  if(cost>0&&!spendFaith(cost)) return false;
  design.applied=true;
  design.appliedYear=Math.floor(yearFloat)+1;
  guideState.custom=guideClone(design);
  guideState.customDraft=guideClone(design);
  applySpeciesDesignToDNA(design);
  humans.forEach(function(hu){
    var old=hu.traits||{};
    hu.traits=individualTraitsFromDesign(design,old.form?old:null);
    if(hu.isFirst) hu.traits.accent=guideState.firstDesign.aura;
    applyCustomGenes(hu.genes,design);
    hu.size=clamp(hu.size*(0.96+design.height*0.04),0.35,1.65);
  });
  animals.forEach(function(a){
    a.traits=individualTraitsFromDesign(design,a.traits||null);
  });
  guideState.completedSteps.especie=true;
  guideDirty=true;
  logEvent("Diseñas a los "+design.name+": "+speciesDesignSummary(design)+
    " Sus rasgos se heredarán con pequeñas mutaciones.","major");
  advisorSay("especie","Tu especie ya tiene identidad",
    "Los "+design.name+" no se parecen a los de ningún otro mundo. "+speciesDesignSummary(design)+
    " Cuando se reproduzcan, sus hijos mezclarán estos rasgos con mutaciones pequeñas.",
    {type:"pane",pane:"guia"},fromButton);
  toast("Especie diseñada: "+design.name);
  if(typeof refreshStartCard==="function") refreshStartCard();
  burst(frontLatLon().lat,frontLatLon().lon,design.accent,26,0.05,0.05);
  sfx.bless(); vibrate(16);
  renderGuide(true); renderEvolution();
  return true;
}
var SPECIES_PRESETS={
  alba:{name:"Habitantes del Alba",form:"humanoide",skin:"#c98a5e",hair:"#3a2a1c",accent:"#2ee6b8",cloth:"#5b8cff",height:1,build:1,ears:0.35,crest:0.15,tail:0,wings:false,glow:false,pattern:"liso",temperament:"equilibrado",climate:0.5,traits:{intel:0,social:1,curiosity:1,strength:0,speed:0,fertility:0,resilience:0},abilities:["memoria","empatia"]},
  alien:{name:"Veylumin de las Mareas",form:"alienigena",skin:"#9fd8c9",hair:"#173f5f",accent:"#c77dff",cloth:"#315f9e",height:1.18,build:0.78,ears:0.72,crest:0.42,tail:0.25,wings:false,glow:true,pattern:"luminoso",temperament:"sabio",climate:0.42,traits:{intel:2,social:0,curiosity:1,strength:-1,speed:0,fertility:-1,resilience:0},abilities:["memoria","coral"]},
  reptil:{name:"Saurios del Sol",form:"reptiliano",skin:"#7da05a",hair:"#31451f",accent:"#ffb02e",cloth:"#8a4a2f",height:1.04,build:1.18,ears:0.18,crest:0.86,tail:0.92,wings:false,glow:false,pattern:"escamas",temperament:"valiente",climate:0.78,traits:{intel:-1,social:0,curiosity:0,strength:2,speed:0,fertility:0,resilience:1},abilities:["valentia","tormentas"]},
  aviar:{name:"Alas de Tormenta",form:"aviar",skin:"#e8dcc4",hair:"#5b8cff",accent:"#ff8fab",cloth:"#2e7ab8",height:0.94,build:0.72,ears:0.45,crest:0.72,tail:0.58,wings:true,glow:false,pattern:"plumas",temperament:"curioso",climate:0.55,traits:{intel:0,social:1,curiosity:2,strength:-1,speed:2,fertility:0,resilience:-1},abilities:["tormentas"]},
  cristal:{name:"Cristalinos del Alba",form:"cristalino",skin:"#b8c8ff",hair:"#e8f2ff",accent:"#8ecbff",cloth:"#6a5acd",height:1.1,build:0.86,ears:0.3,crest:0.95,tail:0.12,wings:false,glow:true,pattern:"cristal",temperament:"estoico",climate:0.34,traits:{intel:1,social:-1,curiosity:0,strength:0,speed:-1,fertility:-1,resilience:2},abilities:["memoria","nocturna"]},
  insecto:{name:"Colmena Serena",form:"insectoide",skin:"#c99a63",hair:"#241708",accent:"#ffd166",cloth:"#6b4426",height:0.88,build:0.9,ears:0.95,crest:0.55,tail:0.35,wings:true,glow:false,pattern:"rayas",temperament:"pacifico",climate:0.62,traits:{intel:0,social:2,curiosity:0,strength:0,speed:1,fertility:2,resilience:-1},abilities:["artesanos"]},
  acuatico:{name:"Hijos de la Marea",form:"acuatico",skin:"#6fc7c2",hair:"#173f5f",accent:"#8ecbff",cloth:"#0a7a8c",height:1.02,build:0.92,ears:0.62,crest:0.38,tail:1,wings:false,glow:true,pattern:"mareas",temperament:"festivo",climate:0.58,traits:{intel:0,social:1,curiosity:1,strength:0,speed:1,fertility:1,resilience:0},abilities:["coral","empatia"]},
  robot:{name:"Guardianes Amables",form:"robotico",skin:"#c8ccd2",hair:"#39424e",accent:"#ffb02e",cloth:"#46505e",height:1.08,build:1.12,ears:0.5,crest:0.3,tail:0,wings:false,glow:true,pattern:"circuitos",temperament:"sabio",climate:0.5,traits:{intel:2,social:0,curiosity:0,strength:1,speed:0,fertility:-2,resilience:2},abilities:["artesanos","memoria"]}
};
function loadSpeciesPreset(id){
  var preset=SPECIES_PRESETS[id];
  if(!preset) return;
  ensureGuideState();
  guideState.customDraft=Object.assign(defaultSpeciesDesign(),guideClone(preset));
  guideState.customDraft.applied=false;
  guideDirty=true;
  renderGuide(true);
  toast("Diseño cargado: "+preset.name+". Ajusta lo que quieras y aplícalo.");
}
function randomizeSpeciesDesign(){
  ensureGuideState();
  var ids=Object.keys(SPECIES_PRESETS);
  var base=guideClone(SPECIES_PRESETS[choice(ids)]);
  var hues=[rand(0,360),rand(0,360),rand(0,360)];
  function hslHex(h,s,l){
    var rgb=hslRgb(((h%360)+360)%360/360,s,l);
    return "#"+rgb.map(function(v){
      var x=Math.round(clamp(v,0,1)*255).toString(16);
      return x.length<2?"0"+x:x;
    }).join("");
  }
  base.skin=hslHex(hues[0],rand(0.32,0.62),rand(0.42,0.72));
  base.hair=hslHex(hues[1],rand(0.35,0.7),rand(0.14,0.38));
  base.accent=hslHex(hues[2],0.82,0.62);
  base.cloth=hslHex(hues[1]+70,0.55,0.48);
  base.height=rand(0.82,1.24); base.build=rand(0.72,1.3);
  base.ears=rand(0.05,1); base.crest=rand(0,1); base.tail=rand(0,1);
  base.wings=Math.random()<0.28; base.glow=Math.random()<0.38;
  var abilityIds=Object.keys(SPECIES_ABILITIES);
  base.abilities=[];
  while(base.abilities.length<2){
    var id=choice(abilityIds);
    if(base.abilities.indexOf(id)<0) base.abilities.push(id);
  }
  Object.keys(base.traits).forEach(function(k){
    base.traits[k]=Math.floor(rand(-1.4,2.4));
  });
  while(speciesEssenceUsed(base)>12){
    var positive=Object.keys(base.traits).filter(function(k){return base.traits[k]>0;});
    if(positive.length) base.traits[choice(positive)]--;
    else if(base.wings) base.wings=false;
    else if(base.abilities.length>1) base.abilities.pop();
    else break;
  }
  var syl=["Ka","Ze","Thal","Or","Mi","Va","Xan","Lu","Ser","No","Ael","Bra","Cy","Dra","Eon","Fa","Gal","Hel","Kor","Ly","Mor","Ny","Rho","Ta","Ul","Vey","Wyn","Ya","Zor"];
  base.name=choice(syl)+choice(syl).toLowerCase()+choice(syl).toLowerCase()+"i del Alba";
  base.applied=false;
  guideState.customDraft=Object.assign(defaultSpeciesDesign(),base);
  guideDirty=true;
  renderGuide(true);
  toast("Nueva especie imaginada: "+base.name);
}

/* ---------- El Primero: tu viva imagen inmortal en el mundo ---------- */
var FIRST_ARCHETYPES={
  explorador:{label:"Explorador",role:"explorador",desc:"Quiere ver qué hay tras cada montaña y fundar caminos."},
  sabio:{label:"Sabio",role:"sabio",desc:"Observa, enseña y guarda la memoria de su gente."},
  protector:{label:"Protector",role:"militar",desc:"Patrulla fronteras y se pone entre su pueblo y el peligro."},
  constructor:{label:"Constructor",role:"ingeniero",desc:"Levanta casas, puentes, hospitales y ciudades."},
  lider:{label:"Líder natural",role:"politico",desc:"Escucha, decide y puede llegar a gobernar su nación."},
  sanador:{label:"Sanador",role:"medico",desc:"Cura a los suyos y convierte compasión en instituciones."}
};
function firstEntity(){
  ensureGuideState();
  if(!guideState.first.id) return null;
  return humans.filter(function(hu){return hu.id===guideState.first.id&&hu.isFirst;})[0]||null;
}
/* Inmortalidad de El Primero: eres tú, el exiliado Tipo IV. Tu
   cuerpo no envejece más allá de tu plenitud, el hambre, la sed, el
   cansancio, la enfermedad, la guerra y los desastres no pueden
   matarte, y ninguna vía de muerte de la simulación se aplica a ti
   (mv-05, mv-10 y mv-14 consultan esta misma regla). Las
   civilizaciones lo saben: te respetan, tu pueblo te corona Rey
   eterno y las demás naciones te levantan altares (mv-05). */
function firstIsImmortal(hu){ return !!hu&&!!hu.isFirst; }
function sustainFirst(hu){
  if(!firstIsImmortal(hu)) return hu;
  hu.age=Math.min(hu.age||22,34);           /* plenitud eterna */
  hu.energy=Math.max(hu.energy||0,30);
  /* Sientes hambre y sed como tu gente y te pesan, pero no te
     matan: si te reconocen te traen ofrendas; si no, te suples
     tu mismo (mv-17). Solo en el mundo esteril el ancla te
     sostiene y no pasas necesidad. */
  hu.hunger=Math.min(hu.hunger||0,96);
  hu.thirst=Math.min(hu.thirst||0,96);
  hu.rest=Math.min(hu.rest||0,78);
  if(hu.health!==undefined) hu.health=Math.max(hu.health,72);
  return hu;
}
function firstVenerationSummary(){
  var crowns=[],altars=0,venerating=[];
  tribes.forEach(function(t){
    if(t.firstCrowned) crowns.push(t.name);
    if((t.veneration||0)>=0.35) venerating.push(t.name);
  });
  cities.forEach(function(c){
    if(c.structures&&c.structures.indexOf("altar")>=0) altars++;
  });
  return {crowns:crowns,altars:altars,venerating:venerating};
}
function firstDescendantCandidate(){
  return humans.filter(function(hu){
    return hu.lineageFirst&&!hu.isFirst&&hu.age>=10;
  }).sort(function(a,b){
    return (b.level-a.level)||(b.gen-a.gen)||(a.age-b.age);
  })[0]||humans.filter(function(hu){return hu.lineageFirst&&!hu.isFirst;})[0]||null;
}
function markFirstLegacy(text){
  ensureGuideState();
  guideState.first.legacy.unshift("Año "+(Math.floor(yearFloat)+1)+": "+text);
  guideState.first.legacy=guideState.first.legacy.slice(0,18);
  guideState.legacyPoints+=1;
}
/* ---------- Tú primero, solo y siempre señalado ----------
   Al entrar a tu planeta te materializas ANTES que cualquier otro
   ser: solo, sin compañeros, sin coste de fe y sin que eso cuente
   como sembrar vida (el planeta sigue estéril hasta que tú la
   inicies). Mientras seas el único ser, el ancla del Umbral te
   sostiene: no envejeces ni mueres de hambre esperando la siembra.
   Y nunca morirás: eres inmortal también cuando exista otra vida;
   tus civilizaciones te respetarán, te coronarán y te adorarán.
   Siempre estás distinguido: haz de luz con tu aura, anillos,
   etiqueta TÚ que te sigue (flecha al borde si estás al otro lado),
   marca dorada en el minimapa y botón fijo para localizarte. */
var followFirstMode=false;
function firstIsAlone(hu){
  return !!hu&&!!hu.isFirst&&humans.length<=1&&animals.length===0;
}
function otherHumansCount(){
  return humans.filter(function(hu){return !hu.isFirst;}).length;
}
function findFirstSpot(){
  var front=frontLatLon(),best=null,bestScore=-1e9;
  for(var y=4;y<GH-4;y+=2){
    var lat=cellLat(y);
    for(var x=0;x<GW;x+=2){
      var i=y*GW+x;
      if(!isLand(i)) continue;
      var elev=height[i]-seaLevel;
      if(elev>0.42) continue;
      var temp=cellTemp(i,lat);
      if(temp<-6||temp>42) continue;
      var lon=cellLon(x);
      var score=-angDist(front.lat,front.lon,lat,lon)*1.15
        -Math.abs(temp-19)*0.035-elev*1.4
        +moist[i]*0.35+fert[i]*0.2+(veg[i]||0)*0.5;
      if(score>bestScore){ bestScore=score; best={lat:lat,lon:lon}; }
    }
  }
  if(best) return findHabitatSpot("human",best.lat,best.lon)||best;
  return findHabitatSpot("human",front.lat,front.lon);
}
function materializeFirstAlone(opts){
  opts=opts||{};
  ensureGuideState();
  var existing=firstEntity();
  if(existing) return existing;
  /* No puedes morir: si una partida antigua te perdió, regresas. */
  var returning=!!guideState.first.created;
  if(returning&&guideState.first.alive) return null;
  if(!started&&!opts.force) return null;
  if(guideObserverLocked()||!guideOnHomePlanet()) return null;
  var design=guideState.firstDesign;
  design.name=String(design.name||"El Primero").trim().slice(0,36)||"El Primero";
  design.epithet=String(design.epithet||"el que despertó primero").trim().slice(0,70);
  var spot=opts.spot||findFirstSpot();
  if(!spot) return null;
  var tribe=null;
  if(tribes.length&&otherHumansCount()>0){
    tribe=tribes.slice().sort(function(a,b){
      return nationAggregates(b).pop-nationAggregates(a).pop;
    })[0];
  }else if(tribes.length&&humans.length===0&&animals.length===0){
    tribe=tribes[0];
  }else tribe=newTribe();
  var look=guideState.custom.applied?guideState.custom:guideState.customDraft;
  var hu=spawnHuman(spot.lat,spot.lon,tribe.id,false,null,null);
  var arch=FIRST_ARCHETYPES[design.archetype]||FIRST_ARCHETYPES.explorador;
  hu.isFirst=true;
  hu.lineageFirst=true;
  hu.name=design.name;
  hu.role=arch.role;
  hu.age=22;
  hu.size=clamp(1.02*(look.height||1),0.72,1.42);
  hu.homeLat=hu.lat; hu.homeLon=hu.lon;
  hu.level=3; hu.xp=150;
  hu.energy=100; hu.hunger=12; hu.thirst=12; hu.rest=12; hu.social=20;
  hu.yearsLived=hu.yearsLived||0; sustainFirst(hu);
  hu.genes.intel=clamp(hu.genes.intel*1.18,0.5,1.75);
  hu.genes.social=clamp(hu.genes.social*1.14,0.5,1.75);
  hu.genes.curiosity=clamp(hu.genes.curiosity*1.16,0.5,1.75);
  hu.genes.resilience=clamp(hu.genes.resilience*1.12,0.5,1.75);
  hu.traits=individualTraitsFromDesign(look,null);
  hu.traits.accent=design.aura;
  hu.traits.glow=true;
  var alone=humans.length<=1&&animals.length===0;
  hu.state=alone?
    "solo en el mundo estéril, sostenido por el ancla del Umbral, esperando tu siembra":
    "despertando como tu viva imagen en este mundo";
  hu.task="social"; hu.decide=0.4; hu.targetLat=hu.homeLat; hu.targetLon=hu.homeLon;
  guideState.first.created=true;
  guideState.first.alive=true;
  guideState.first.id=hu.id;
  guideState.first.incarnations=returning?(guideState.first.incarnations||0)+1:1;
  guideState.first.bornYear=Math.floor(yearFloat)+1;
  guideState.first.diedYear=null;
  guideState.first.children=0;
  guideState.first.partnerName=null;
  guideState.completedSteps.primero=true;
  markFirstLegacy(design.name+", "+design.epithet+(returning?
    ", regresa al planeta: El Primero no puede morir.":
    ", se materializa solo en el planeta, el primero de este mundo."));
  featuredAgent=hu;
  logEvent(design.name+", "+design.epithet+", ya está en tu planeta: se materializó solo, el primero de este mundo, y su aura lo señala siempre para que puedas localizarte.","major");
  advisorSay("primero","Ya estás en el planeta, "+design.name,
    "Te materializaste el primero de este planeta y estás solo en él: sigue desnudo hasta que siembres vida, aunque en los mundos vecinos las civilizaciones alienígenas ya existían antes de tu caída. Eres inmortal: no envejecerás ni podrás morir, y cuando nazcan civilizaciones te respetarán, tu pueblo te coronará Rey eterno y las demás naciones te levantarán altares. Siempre estarás señalado con tu aura —haz de luz, etiqueta TÚ, minimapa y botón de localización (tecla Y)— para que nunca te pierdas entre tu gente.",
    {type:"follow-first"},opts.announce===true);
  burst(hu.lat,hu.lon,design.aura,42,0.07,0.07);
  burst(hu.lat,hu.lon,"#ffffff",24,0.045,0.09);
  if(opts.focus){
    focusOn(hu.lat,hu.lon);
    camTargetDist=Math.min(Math.max(camTargetDist,1.9),2.45);
    updateScaleBadge();
  }
  guideDirty=true;
  if(typeof updateFirstMarker==="function") updateFirstMarker(true);
  if(paneVisible("guia")||paneVisible("reportes")) renderGuide(true);
  return hu;
}
function syncFirstDesignToEntity(){
  ensureGuideState();
  var hu=firstEntity();
  if(!hu) return;
  var design=guideState.firstDesign;
  hu.name=String(design.name||"").trim().slice(0,36)||"El Primero";
  var arch=FIRST_ARCHETYPES[design.archetype]||FIRST_ARCHETYPES.explorador;
  hu.role=arch.role;
  if(!hu.traits) hu.traits=individualTraitsFromDesign(
    guideState.custom.applied?guideState.custom:guideState.customDraft,null);
  hu.traits.accent=design.aura;
  hu.traits.glow=true;
  if(typeof updateFirstMarker==="function") updateFirstMarker(true);
}
function createFirst(reincarnateInDescendant){
  ensureGuideState();
  if(!started){
    toast("Primero entra a tu planeta: te materializarás tú, solo y señalado, antes que nadie.");
    openPanel("guia"); return false;
  }
  if(guideObserverLocked()||!guideOnHomePlanet()){
    toast("El Primero solo puede estar en tu planeta. En mundos ajenos solo observas.");
    sfx.denied(); return false;
  }
  if(firstEntity()){
    locateFirst();
    return false;
  }
  /* No puedes morir ni pagas por volver: si faltas, regresas. */
  var born=materializeFirstAlone({focus:true,announce:true});
  if(born) toast("Ya estás en el planeta, "+born.name+": inmortal, el primero de este mundo y siempre señalado.");
  return !!born;
}
/* Localizarte siempre: desde tu planeta, desde un mundo ajeno o
   desde el sistema solar. Vuelas hasta ti y la cámara te sigue
   hasta que arrastras el planeta. */
function locateFirst(){
  ensureGuideState();
  if(!started){
    toast("Entra a tu planeta: te materializarás tú primero, solo y señalado.");
    return false;
  }
  var hu=firstEntity();
  if(!hu&&!guideState.first.created&&guideOnHomePlanet()&&!guideObserverLocked())
    hu=materializeFirstAlone({focus:false,announce:true});
  if(!hu){
    followFirstMode=false;
    toast(guideState.firstDesign.name+" está regresando a tu planeta: El Primero no puede morir.");
    openGuide("primero");
    return false;
  }
  if((typeof viewMode!=="undefined"&&viewMode==="system")||
     guideObserverLocked()||!guideOnHomePlanet()){
    var home=(typeof homePlanet==="function")?homePlanet():null;
    if(home) visitSysPlanet(home);
    else if(typeof viewMode!=="undefined"&&viewMode==="system") setViewMode("planet");
    hu=firstEntity()||hu;
  }
  closePanel();
  featuredAgent=hu;
  followFirstMode=true;
  if(typeof autoRotate!=="undefined"&&autoRotate&&typeof setAutoRotate==="function")
    setAutoRotate(false);
  focusOn(hu.lat,hu.lon);
  camTargetDist=Math.min(camTargetDist,1.55);
  updateScaleBadge();
  toast("Ahí estás tú: "+hu.name+" · te sigo. Arrastra el planeta para soltar el seguimiento.",{priority:"respuesta"});
  vibrate(10);
  if(typeof updateFirstMarker==="function") updateFirstMarker(true);
  return true;
}
function followFirst(){ return locateFirst(); }
function checkFirstLife(){
  ensureGuideState();
  if(!guideState.first.created||!guideState.first.alive) return;
  if(!guideOnHomePlanet()) return;
  var hu=firstEntity();
  if(!hu){
    /* Inmortal: si falta (partida antigua), regresa solo. */
    hu=materializeFirstAlone({announce:true});
    if(!hu) return;
  }
  sustainFirst(hu);
  if(hu.partnerId&&!guideState.first.partnerName){
    var partner=agentById(humans,hu.partnerId);
    if(partner){
      guideState.first.partnerName=partner.name;
      markFirstLegacy("Forma familia con "+partner.name+".");
      advisorSay("primero",hu.name+" ha formado familia",
        "Su pareja es "+partner.name+". Si tienen hijos, tu linaje empezará a caminar solo por el planeta.",
        {type:"follow-first"},true);
    }
  }
  /* Sin peligro mortal: nadie puede matarte. El hambre y la sed
     se suplen de verdad en el mundo (mv-17): ofrendas si te
     reconocen, autosuficiencia si aun no te identifican. */
  guideState.first.inDanger=false;
  /* Hitos de años vividos: sigues joven mientras el mundo envejece */
  [100,250,500,1000].forEach(function(mark){
    if((hu.yearsLived||0)>=mark&&(guideState.first.ageMilestone||0)<mark){
      guideState.first.ageMilestone=mark;
      markFirstLegacy(hu.name+" lleva "+mark+" años en tu mundo y sigue en su plenitud: El Primero no envejece ni muere.");
      advisorSay("primero",hu.name+" lleva "+mark+" años contigo",
        "Generaciones enteras han nacido y muerto a su alrededor y él sigue igual: inmortal, respetado y adorado por sus civilizaciones.",
        {type:"follow-first"},true);
      if(typeof sfx!=="undefined"&&sfx.first) sfx.first();
    }
  });
  var descendants=humans.filter(function(o){return o.lineageFirst&&!o.isFirst;});
  if(descendants.length>guideState.first.descendants){
    guideState.first.descendants=descendants.length;
    guideState.first.children=Math.max(guideState.first.children,descendants.length);
    guideState.first.maxGeneration=descendants.reduce(function(m,o){return Math.max(m,o.gen||1);},guideState.first.maxGeneration||0);
    if(descendants.length===1){
      markFirstLegacy("Nace su primer descendiente: tu linaje empieza a caminar solo.");
      advisorSay("primero","Ha nacido tu primer descendiente",
        hu.name+" ya no está solo en su historia: su primer hijo camina por tu mundo y hereda sus rasgos, y crecerá sabiendo que su padre es inmortal.",
        {type:"follow-first"},true);
      toast("🌱 Ha nacido el primer descendiente de "+hu.name);
      if(typeof sfx!=="undefined"&&sfx.first) sfx.first();
      vibrate([16,40,16]);
    }else{
      markFirstLegacy("Su linaje crece: ya hay "+descendants.length+" descendiente(s) vivo(s).");
      advisorSay("primero","Tu linaje crece",
        "Ya hay "+descendants.length+" descendiente(s) de "+hu.name+" caminando por tu mundo. Heredan rasgos, oficio a veces, y una historia que empezó contigo.",
        {type:"follow-first"},descendants.length<=3);
    }
  }
  var city=humanHomeCity(hu);
  if(city&&guideState.first.lastMilestone!==city.name){
    guideState.first.lastMilestone=city.name;
    if(Math.random()<0.5) markFirstLegacy("Su hogar echa raíces cerca de "+city.name+".");
  }
}


/* ---------- Nara: informe real e inversión por sectores ---------- */
var SECTOR_DEFS=[
  {id:"salud",name:"Salud y hospitales",project:"hospital",roles:["medico","sanador"],
   desc:"Hospitales, médicos y sanadores para que la población no caiga con cada plaga."},
  {id:"educacion",name:"Educación y universidades",project:"universidad",roles:["maestro","sabio"],
   desc:"Escuelas, bibliotecas y universidades: la memoria de tu civilización."},
  {id:"seguridad",name:"Policía y orden",project:"comisaria",roles:["policia"],
   desc:"Comisarías y policías para calles seguras, fronteras tranquilas y menos caos."},
  {id:"emergencias",name:"Bomberos y emergencias",project:"bomberos",roles:["bombero"],
   desc:"Estaciones de bomberos y rescate ante incendios, tormentas y accidentes."},
  {id:"defensa",name:"Defensa planetaria",project:"zonaMilitar",roles:["militar","guerrero"],
   desc:"Arma cada ciudad según su era: murallas, cuarteles, refugios, radar, reservas y preparación permanente, porque nadie sabe cuándo llegará una invasión."},
  {id:"economia",name:"Economía y trabajo",project:"mercado",roles:["comerciante","constructor","herrero"],
   desc:"Mercados, fábricas, puertos y empleo: fondos para pagar todo lo demás."},
  {id:"alimentacion",name:"Comida y vivienda",project:"granero",roles:["agricultor","recolector","pescador"],
   desc:"Graneros, acueductos, cultivos y casas para crecer sin hambre."},
  {id:"tecnologia",name:"Tecnología y espacio",project:"centroTecnologico",roles:["ingeniero","sabio"],
   desc:"Distritos tecnológicos, observatorios, laboratorios, minería y naves."},
  {id:"fe",name:"Fe y cultura",project:"templo",roles:["sabio","politico"],
   desc:"Templos, santuarios, arte y celebraciones que alimentan tu fe."},
  {id:"ambiente",name:"Medio ambiente",project:"parque",roles:["agricultor","sanador"],
   desc:"Bosques, parques y costas vivas para clima, comida y salud."}
];
function sectorDef(id){
  return SECTOR_DEFS.filter(function(s){return s.id===id;})[0]||SECTOR_DEFS[0];
}
function guideHomeContext(){
  ensureGuideState();
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  var home=(typeof homePlanet==="function")?homePlanet():null;
  var onHome=!home||!cur||cur.isHome;
  var hs=(typeof homeStats==="function")?homeStats():
    {pop:stats.pop,cities:cities.length,tech:stats.maxTech/10,happiness:0.65,military:0,life:lifeStarted};
  var ctx={
    onHome:onHome,home:home,cur:cur,pop:hs.pop||0,cities:hs.cities||0,
    tech:hs.tech||0,happiness:hs.happiness||0.65,military:hs.military||0,
    life:!!hs.life,faith:faith,faithRate:faithRateCache||0,
    funds:0,materials:0,data:0,threat:0,integrity:100,defense:0,
    food:0.55,infra:0.55,prosperity:0.5,stability:0.7,treasury:0,
    structures:{},roles:{},wars:0,fires:0,storms:0,veg:stats.vegPct||0,microbe:stats.microbePct||0,
    animals:animals.length,humans:humans.length,estimated:!onHome
  };
  if(typeof SYS!=="undefined"&&SYS&&typeof ensureProgram==="function"){
    var prog=ensureProgram();
    if(prog){
      ctx.funds=prog.funds; ctx.materials=prog.materials; ctx.data=prog.data;
      ctx.integrity=prog.integrity; ctx.program=prog;
      ctx.defense=(typeof defensePower==="function")?defensePower():guideState.defenseBonus;
      ctx.threat=(typeof threatInfo==="function")?threatInfo().threat:prog.threat||0;
    }
  }
  if(onHome){
    ctx.pop=stats.pop; ctx.cities=cities.length; ctx.tech=stats.maxTech/10;
    ctx.life=lifeStarted; ctx.fires=fires.length; ctx.storms=storms.length;
    ctx.veg=stats.vegPct; ctx.microbe=stats.microbePct; ctx.humans=humans.length; ctx.animals=animals.length;
    if(cities.length){
      ctx.food=cities.reduce(function(a,c){return a+(c.food||0);},0)/cities.length;
      ctx.infra=cities.reduce(function(a,c){return a+(c.infra===undefined?0.55:c.infra);},0)/cities.length;
      ctx.happiness=cities.reduce(function(a,c){return a+(c.happiness||0);},0)/cities.length;
      ctx.prosperity=cities.reduce(function(a,c){return a+(c.prosperity||0.45);},0)/cities.length;
      cities.forEach(function(c){
        (c.structures||[]).forEach(function(id){
          ctx.structures[id]=(ctx.structures[id]||0)+1;
        });
      });
    }
    humans.forEach(function(hu){
      ctx.roles[hu.role]=(ctx.roles[hu.role]||0)+1;
    });
    if(tribes.length){
      var activeTribes=tribes.filter(function(t){return nationAggregates(t).cities>0||nationAggregates(t).members>0;});
      if(activeTribes.length){
        ctx.stability=activeTribes.reduce(function(a,t){return a+(t.stability||0.7);},0)/activeTribes.length;
        ctx.prosperity=activeTribes.reduce(function(a,t){return a+(t.prosperity||0.5);},0)/activeTribes.length;
        ctx.treasury=activeTribes.reduce(function(a,t){return a+Math.max(0,t.treasury||0);},0);
        ctx.military=activeTribes.reduce(function(a,t){return a+(t.military||0);},0);
        ctx.wars=activeTribes.reduce(function(a,t){return a+(t.atWar?t.atWar.length:0);},0)/2;
      }
    }
  }else if(home){
    ctx.veg=home.vegPct||0; ctx.microbe=home.microbePct||0;
    ctx.animals=home.animalsCount||0;
    ctx.humans=0;
    ctx.food=clamp(0.35+(home.happiness||0.6)*0.45,0.1,1);
    ctx.infra=clamp(0.3+ctx.tech*0.06,0.15,0.95);
    ctx.prosperity=clamp(home.happiness||0.6,0.05,0.98);
    ctx.stability=clamp(0.45+(home.happiness||0.6)*0.4,0.05,0.98);
    ctx.structures={
      hospital:ctx.tech>2.4?Math.max(1,Math.floor(ctx.cities/2)):0,
      escuela:ctx.tech>1.4?ctx.cities:0,
      universidad:ctx.tech>4.8?Math.max(1,Math.floor(ctx.cities/3)):0,
      comisaria:ctx.tech>2.8?Math.max(1,Math.floor(ctx.cities/2)):0,
      bomberos:ctx.tech>3.4?Math.max(1,Math.floor(ctx.cities/3)):0,
      cuartel:ctx.tech>1.2?Math.max(1,Math.floor(ctx.cities/2)):0,
      mercado:ctx.cities,granero:ctx.cities,templo:Math.max(1,Math.floor(ctx.cities/2)),
      biblioteca:ctx.tech>2.4?Math.max(1,Math.floor(ctx.cities/2)):0,
      centroTecnologico:ctx.tech>5.8?1:0,parque:ctx.tech>2?Math.max(1,Math.floor(ctx.cities/2)):0
    };
  }
  return ctx;
}
function structureCount(ctx,ids){
  return ids.reduce(function(a,id){return a+(ctx.structures[id]||0);},0);
}
function roleCount(ctx,roles){
  return roles.reduce(function(a,r){return a+(ctx.roles[r]||0);},0);
}
function computeSectors(ctx){
  ctx=ctx||guideHomeContext();
  ensureGuideState();
  var prog=ctx.program||null;
  var eco=ensureFaithEconomy();
  var pandemic=typeof activeEvent!=="undefined"&&activeEvent&&activeEvent.id==="pandemia";
  var scores={
    salud:34+structureCount(ctx,["hospital"])*17+roleCount(ctx,["medico","sanador"])*2.2+
      ctx.happiness*24+ctx.infra*10-(pandemic?34:0)-clamp(ctx.pop/9000,0,14),
    educacion:24+structureCount(ctx,["escuela"])*11+structureCount(ctx,["universidad"])*19+
      structureCount(ctx,["biblioteca"])*7+roleCount(ctx,["maestro","sabio"])*2+ctx.tech*4.2,
    seguridad:36+structureCount(ctx,["comisaria"])*16+roleCount(ctx,["policia"])*2.4+
      ctx.stability*27-ctx.wars*13-clamp(ctx.pop/14000,0,10)-
      Math.max(0,roleCount(ctx,["ladron"])-roleCount(ctx,["policia"])*0.7)*3.2,
    emergencias:32+structureCount(ctx,["bomberos"])*20+roleCount(ctx,["bombero"])*2.6+
      ctx.infra*24-ctx.fires*2.2-ctx.storms*4,
    defensa:prog?24+prog.shield*11+prog.platforms*7+(prog.alloc.defense||0)*4+
        ctx.integrity*0.24-ctx.threat*0.34+guideState.defenseBonus*0.35:
        30+ctx.tech*3.4+structureCount(ctx,["cuartel","zonaMilitar"])*10+
        clamp(Math.sqrt(ctx.military)*1.4,0,18)-ctx.wars*8,
    economia:28+ctx.prosperity*34+structureCount(ctx,["mercado","fabrica","puerto"])*7+
      clamp(ctx.funds/35,0,16)+clamp(ctx.treasury/180,0,14)+(prog?clamp(programFundsRate().net*18,-8,14):0),
    alimentacion:24+ctx.food*46+structureCount(ctx,["granero","acueducto"])*9+
      roleCount(ctx,["agricultor","pescador","recolector"])*0.8-clamp(ctx.pop/16000,0,12),
    tecnologia:20+ctx.tech*6.4+structureCount(ctx,["biblioteca","observatorio","centroTecnologico"])*8+
      (prog?prog.labs*4+prog.telescope*3+prog.sondas*2+prog.ships*3:0),
    fe:29+clamp(ctx.faithRate*9,0,24)+eco.sanctuary*11+structureCount(ctx,["templo"])*8+ctx.happiness*18,
    ambiente:24+ctx.veg*54+structureCount(ctx,["parque"])*7-
      Math.abs(climate.tempOffset)*0.8-ctx.fires*1.4-ctx.storms*2.5
  };
  return SECTOR_DEFS.map(function(def){
    var level=guideState.sectorLevels[def.id]||0;
    var score=clamp(Math.round(scores[def.id]+level*4.5),3,99);
    var urgency=(100-score)+level*-1.5;
    if(def.id==="defensa"&&ctx.threat>=45) urgency+=ctx.threat*0.55;
    if(def.id==="emergencias"&&(ctx.fires>2||ctx.storms>0)) urgency+=18;
    if(def.id==="salud"&&pandemic) urgency+=30;
    if(def.id==="alimentacion"&&ctx.food<0.42) urgency+=24;
    if(def.id==="seguridad"&&ctx.wars>0) urgency+=18;
    if(!ctx.life) urgency=def.id==="ambiente"||def.id==="fe"?60:20;
    else if(ctx.cities<1) urgency=def.id==="alimentacion"?72:def.id==="fe"?62:34;
    var evidence="";
    if(def.id==="salud") evidence=structureCount(ctx,["hospital"])+" hospital(es), "+
      roleCount(ctx,["medico","sanador"])+" médicos/sanadores visibles"+(pandemic?", pandemia activa":"")+".";
    else if(def.id==="educacion") evidence=structureCount(ctx,["escuela"])+" escuela(s), "+
      structureCount(ctx,["universidad"])+" universidad(es), tecnología "+Math.round(ctx.tech*10)+".";
    else if(def.id==="seguridad") evidence=structureCount(ctx,["comisaria"])+" comisaría(s), "+
      roleCount(ctx,["policia"])+" policías y "+roleCount(ctx,["ladron"])+
      " ladrones visibles, estabilidad "+Math.round(ctx.stability*100)+" %."+
      (ctx.wars?" Hay guerra interna.":"");
    else if(def.id==="emergencias") evidence=structureCount(ctx,["bomberos"])+" estación(es) de bomberos, "+
      roleCount(ctx,["bombero"])+" bomberos visibles, "+ctx.fires+" incendio(s) y "+ctx.storms+" tormenta(s).";
    else if(def.id==="defensa") evidence=prog?
      "Amenaza "+Math.round(ctx.threat)+" %, defensa "+Math.round(ctx.defense)+
      ", integridad "+Math.round(ctx.integrity)+" %, escudo nivel "+prog.shield+
      " y "+prog.platforms+" plataforma(s).":
      "Ejército "+fmt(ctx.military)+", tecnología "+Math.round(ctx.tech*10)+
      " y "+structureCount(ctx,["cuartel","zonaMilitar"])+" zona(s) militar(es).";
    else if(def.id==="economia") evidence="Prosperidad "+Math.round(ctx.prosperity*100)+
      " %, fondos "+fmt(ctx.funds)+", tesoros nacionales "+fmt(ctx.treasury)+".";
    else if(def.id==="alimentacion") evidence="Comida media "+Math.round(ctx.food*100)+
      " %, "+structureCount(ctx,["granero","acueducto"])+" granero(s)/acueducto(s), población "+fmt(ctx.pop)+".";
    else if(def.id==="tecnologia") evidence="Tecnología "+ctx.tech.toFixed(2).replace(".",",")+
      " de 10, "+structureCount(ctx,["centroTecnologico","observatorio","biblioteca"])+
      " centro(s) de conocimiento"+(prog?", datos "+fmt(prog.data)+" y materiales "+fmt(prog.materials):"")+".";
    else if(def.id==="fe") evidence="Fe "+fmt(ctx.faith)+" (+"+ctx.faithRate.toFixed(2).replace(".",",")+
      "/s), santuario nivel "+eco.sanctuary+", felicidad "+Math.round(ctx.happiness*100)+" %."; 
    else if(def.id==="ambiente") evidence="Verde en "+Math.round(ctx.veg*100)+
      "% de la tierra, clima "+climate.name.toLowerCase()+", "+ctx.animals+" animales visibles.";
    return {
      id:def.id,name:def.name,desc:def.desc,project:def.project,level:level,
      score:score,urgency:urgency,evidence:evidence,
      status:score>=78?"Fuerte":score>=60?"Estable":score>=42?"Frágil":"Crítico"
    };
  }).sort(function(a,b){return b.urgency-a.urgency;});
}
function sectorCost(sector){
  var level=sector.level||0;
  return {
    faith:Math.round(28+level*22+(sector.id==="defensa"||sector.id==="tecnologia"?12:0)),
    funds:Math.round(85+level*72+(sector.id==="defensa"||sector.id==="tecnologia"?45:0)),
    materials:sector.id==="defensa"||sector.id==="tecnologia"?Math.round(8+level*7):0
  };
}
function sectorCostText(sector){
  var cost=sectorCost(sector),ctx=guideHomeContext();
  if(ctx.program&&ctx.funds>=cost.funds)
    return fmt(cost.funds)+" fondos + "+fmt(Math.ceil(cost.faith/3))+" fe";
  return fmt(cost.faith)+" fe"+(ctx.program?" o "+fmt(cost.funds)+" fondos":"");
}
function queueCityProject(projectId,boost){
  if(!cities.length||typeof CITY_PROJECTS==="undefined") return null;
  var project=CITY_PROJECTS.filter(function(p){return p.id===projectId;})[0];
  if(!project) return null;
  var sorted=cities.slice().sort(function(a,b){return b.pop-a.pop;});
  var target=sorted.filter(function(c){
    return c.structures.indexOf(projectId)<0&&!c.project;
  })[0]||sorted.filter(function(c){return c.structures.indexOf(projectId)<0;})[0]||sorted[0];
  if(!target) return null;
  if(target.structures.indexOf(projectId)>=0){
    target.infra=clamp((target.infra||0.55)+0.06,0.12,1);
    target.happiness=clamp(target.happiness+0.04,0.1,0.98);
    return {city:target,already:true};
  }
  if(!target.project){
    target.project=project;
    target.projectProgress=Math.max(target.projectProgress||0,boost||18);
    logEvent(target.name+" pone en marcha una obra prioritaria: "+project.name+".");
  }else{
    target.projectProgress+=(boost||18);
  }
  buildingsDirty=true;
  return {city:target,already:false};
}
function investSector(sectorId,fromAdvisor){
  ensureGuideState();
  if(guideObserverLocked()){
    toast("Modo observador: la inversión de Nara solo puede hacerse en tu planeta.");
    sfx.denied(); return false;
  }
  if(!guideOnHomePlanet()){
    var home=homePlanet();
    toast("Te llevo a "+(home?home.name:"tu mundo")+" para invertir con Nara.");
    if(home) visitSysPlanet(home);
    openPanel("guia");
    return false;
  }
  if(!started){
    toast("Entra primero a tu planeta: Nara necesita una civilización que cuidar.");
    return false;
  }
  if(typeof sectorInvestUnlocked==="function"&&!sectorInvestUnlocked()){
    toast("🔒 Los sectores duermen con tu resonancia: invertir en salud, educación, defensa y demás servicios despierta con tu primera ciudad (Fundar ciudad se abre con 15 habitantes).");
    sfx.denied(); vibrate([30,40,30]);
    return false;
  }
  var ctx=guideHomeContext();
  var sector=computeSectors(ctx).filter(function(s){return s.id===sectorId;})[0];
  if(!sector) return false;
  var cost=sectorCost(sector);
  var prog=ctx.program;
  var paid="";
  if(prog&&prog.funds>=cost.funds){
    var faithPart=Math.ceil(cost.faith/3);
    if(faith<faithPart){
      toast("Te faltan "+fmt(faithPart-faith)+" de fe para inspirar la obra.");
      sfx.denied(); return false;
    }
    prog.funds-=cost.funds;
    faith-=faithPart;
    ensureFaithEconomy().spent+=faithPart;
    paid=fmt(cost.funds)+" fondos y "+fmt(faithPart)+" de fe";
  }else{
    if(!spendFaith(cost.faith)) return false;
    paid=fmt(cost.faith)+" de fe";
  }
  guideState.sectorLevels[sectorId]=(guideState.sectorLevels[sectorId]||0)+1;
  guideState.sectorInvestments++;
  guideState.lastSectorAt[sectorId]=guideState.guideClock;
  guideState.completedSteps.inversion=true;
  var level=guideState.sectorLevels[sectorId];
  var queued=queueCityProject(sector.project,20+level*4);
  var effect="";
  if(sectorId==="salud"){
    cities.forEach(function(c){c.happiness=clamp(c.happiness+0.05,0.1,0.98);c.pop*=1.012;});
    effect="Los hospitales y médicos salvan vidas y la población respira tranquila.";
  }else if(sectorId==="educacion"){
    cities.forEach(function(c){c.tech=clamp(c.tech+1.1+level*0.25,0,100);c.happiness=clamp(c.happiness+0.03,0.1,0.98);});
    effect="Escuelas y universidades convierten curiosidad en tecnología.";
  }else if(sectorId==="seguridad"){
    tribes.forEach(function(t){t.stability=clamp((t.stability||0.7)+0.05,0.03,1);});
    effect="La policía patrulla calles y fronteras; la estabilidad sube.";
  }else if(sectorId==="emergencias"){
    var before=fires.length;
    fires=fires.slice(Math.ceil(fires.length*0.45));
    cities.forEach(function(c){c.infra=clamp((c.infra||0.55)+0.05,0.12,1);});
    effect="Los bomberos apagan focos y preparan refugios"+(before?" ("+(before-fires.length)+" incendio(s) controlados)":"")+".";
  }else if(sectorId==="defensa"){
    guideState.defenseBonus+=3+level;
    tribes.forEach(function(t){t.military=(t.military||0)+Math.max(8,stats.pop*0.006);});
    if(typeof boostCityDefense==="function") boostCityDefense(level);
    if(prog){
      prog.integrity=clamp(prog.integrity+5,0,100);
      if(prog.alloc.defense<expertCapacity()&&expertsAssigned()<expertCapacity()) prog.alloc.defense++;
    }
    effect="Tus ciudades refuerzan preparación, reservas y obras defensivas según su tecnología; la defensa se mantiene en paz, no se improvisa al sonar la alerta.";
  }else if(sectorId==="economia"){
    tribes.forEach(function(t){t.treasury=(t.treasury||0)+180+level*60;t.prosperity=clamp((t.prosperity||0.5)+0.04,0.03,1);});
    if(prog) prog.funds+=70+level*25;
    effect="Mercados y empleo llenan tesoros y fondos para seguir construyendo.";
  }else if(sectorId==="alimentacion"){
    cities.forEach(function(c){c.food=clamp(c.food+0.13,0,1.4);c.stores=(c.stores||0)+90;c.happiness=clamp(c.happiness+0.04,0.1,0.98);});
    effect="Graneros, agua y cultivos alejan el hambre de las ciudades.";
  }else if(sectorId==="tecnologia"){
    cities.forEach(function(c){c.tech=clamp(c.tech+1.5+level*0.35,0,100);});
    if(prog){prog.data+=18+level*6;prog.materials+=6+level*3;}
    effect="El distrito tecnológico acelera ciencia, observación y minería.";
  }else if(sectorId==="fe"){
    gainFaith(16+level*5);
    cities.forEach(function(c){c.happiness=clamp(c.happiness+0.06,0.1,0.98);});
    effect="Templos y celebraciones convierten gratitud en fe y cultura.";
  }else if(sectorId==="ambiente"){
    cities.forEach(function(c){
      brushCells(c.lat,c.lon,0.13,function(i,w){
        if(isLand(i)){veg[i]=clamp(veg[i]+0.16*w,0,1);moist[i]=clamp(moist[i]+0.08*w,0,1);scorch[i]*=0.72;}
      });
    });
    textureDirty=true;
    effect="Parques y bosques vuelven a respirar alrededor de tus ciudades.";
  }
  guideDirty=true;
  logEvent("Inviertes en "+sector.name.toLowerCase()+" (nivel "+level+") con "+paid+". "+effect,"major");
  advisorSay("inversion","Inversión en "+sector.name,
    effect+(queued?" La obra prioritaria avanza en "+queued.city.name+".":"")+
    " Nivel del sector: "+level+". Seguiré vigilando si necesita más o si otro sector pasa a ser urgente.",
    {type:"pane",pane:"reportes"},true);
  toast("Sector mejorado: "+sector.name+" · nivel "+level);
  burst(frontLatLon().lat,frontLatLon().lon,"#2ee6b8",24,0.05,0.05);
  sfx.bless(); vibrate(14);
  if(typeof renderDivineProgram==="function") renderDivineProgram(true);
  renderGuide(true); updateHud();
  return true;
}
function advisorToneIntro(){
  if(guideState.advisorTone==="directa") return "Informe directo, sin rodeos.";
  if(guideState.advisorTone==="epica") return "Escucha, dios de un solo mundo: tu historia se está escribiendo.";
  return "Estoy contigo, cuidando este mundo paso a paso.";
}
function generateAdvisorReport(reason,announce){
  ensureGuideState();
  var ctx=guideHomeContext();
  var sectors=computeSectors(ctx);
  var weakest=sectors[0],strongest=sectors.slice().sort(function(a,b){return b.score-a.score;})[0];
  var first=firstEntity();
  var summary="";
  if(!ctx.life){
    summary="Ya estás en tu planeta, solo y señalado, el primero de este mundo. Todavía no hay otra vida aquí —los vecinos alienígenas ya existían antes de ti—: la fe inicial alcanza para diseñar tu especie gratis y sembrar tierra verde y océano.";
  }else if(ctx.cities<1){
    summary="La vida ya respira: hay "+fmt(ctx.humans||ctx.animals)+" seres visibles y verde en el "+
      Math.round(ctx.veg*100)+"% de la tierra. Falta el salto a la primera ciudad para que nazcan servicios, fondos y expertos.";
  }else{
    summary=guideHomeName()+" tiene "+fmt(ctx.pop)+" habitantes en "+ctx.cities+
      " ciudad(es), tecnología "+ctx.tech.toFixed(2).replace(".",",")+" de 10, felicidad "+
      Math.round(ctx.happiness*100)+"% y fe "+fmt(ctx.faith)+" (+"+
      ctx.faithRate.toFixed(2).replace(".",",")+"/s)."+
      (ctx.program?" Fondos "+fmt(ctx.funds)+", materiales "+fmt(ctx.materials)+
        ", datos "+fmt(ctx.data)+", amenaza "+Math.round(ctx.threat)+
        "% e integridad "+Math.round(ctx.integrity)+"%.":"");
  }
  var risk=!ctx.life?"Sin vida no hay fe creciente, ni civilización, ni defensa.":
    ctx.threat>=58?"Una flota hostil puede venir: defensa e integridad mandan ahora.":
    ctx.food<0.42?"La comida está baja; si crece la población sin graneros, vendrá hambre.":
    ctx.wars>0?"Hay guerra entre naciones: seguridad, hospitales y bomberos sufrirán.":
    weakest.score<42?weakest.name+" está crítico ("+weakest.score+"/100). "+weakest.evidence:
    "No hay una crisis inmediata; el riesgo es dormirse y dejar que "+weakest.name.toLowerCase()+" se quede atrás.";
  var opportunity=strongest.score>=65?
    strongest.name+" es tu fortaleza ("+strongest.score+"/100): úsala para empujar al resto.":
    "Cada inversión pequeña ahora evita una crisis grande después.";
  var blockedCity=cities.filter(function(c){ return c.wisdomBlocked; })
    .sort(function(a,b){ return b.tech-a.tech; })[0];
  if(blockedCity) opportunity+=" La puerta de "+blockedCity.wisdomBlocked.name+
    " frena a "+blockedCity.name+": falta "+blockedCity.wisdomBlocked.missing.join(", ")+
    ". Sin cumplirla no hay salto de era, por mucha fe que pongas.";
  if(first&&typeof firstNeedsState==="function"){
    var nsNara=firstNeedsState(first);
    if(nsNara.urgent) opportunity+=" "+first.name+" tiene "+
      (first.thirst>first.hunger?"sed":"hambre")+" ("+
      Math.round(Math.max(first.hunger,first.thirst))+"%): "+
      (nsNara.offer?nsNara.offer.city.name+" lo reconoce y le trae ofrendas.":
        "ninguna ciudad cercana lo identifica, así que se suple él mismo.");
  }
  if(first) opportunity+=" "+first.name+" vive y está "+first.state+"; su linaje puede convertirse en el corazón cultural del planeta.";
  else if(guideState.first.created) opportunity+=" El Primero, inmortal, sigue caminando tu mundo y su linaje crece a su alrededor.";
  else opportunity+=" Al entrar a tu planeta te materializarás tú primero, solo y señalado: tu civilización tendrá tu cara desde el primer día.";
  var report={
    reason:reason||"manual",year:Math.floor(yearFloat)+1,at:guideState.guideClock,
    title:"Informe de Nara · Año "+(Math.floor(yearFloat)+1),
    intro:advisorToneIntro(),summary:summary,risk:risk,opportunity:opportunity,
    recommendedSector:weakest.id,recommendedName:weakest.name,
    weakestScore:weakest.score,strongestName:strongest.name,strongestScore:strongest.score,
    sectors:sectors.map(function(s){return {id:s.id,name:s.name,score:s.score,level:s.level,status:s.status};})
  };
  guideState.lastReport=report;
  guideState.lastReportAt=guideState.guideClock;
  guideState.completedSteps.informe=true;
  guideDirty=true;
  if(announce){
    advisorSay(ctx.threat>=58||weakest.score<35?"alert":"informe",report.title,
      summary+" Mi recomendación: invierte en "+weakest.name+" ("+weakest.score+"/100). "+weakest.evidence,
      {type:"invest",sector:weakest.id},true);
  }
  if((paneVisible("guia")||paneVisible("reportes"))) renderGuide(true);
  renderSysAdvisor();
  return report;
}
function renderSysAdvisor(){
  var el=$("sysAdvisor");
  if(!el) return;
  ensureGuideState();
  var ctx=guideHomeContext();
  var sectors=computeSectors(ctx);
  var weak=sectors[0];
  var report=guideState.lastReport;
  el.innerHTML="<h4>Nara, tu consejera</h4><p>"+
    (report?escapeGuideHtml(report.summary):
      "Vigilo "+escapeGuideHtml(guideHomeName())+" mientras miras el sistema. Pídeme un informe y te diré qué sector necesita inversión.")+
    "</p><p style=\"margin-top:7px\">Sector prioritario: <strong>"+escapeGuideHtml(weak.name)+
    " · "+weak.score+"/100</strong>. "+escapeGuideHtml(weak.evidence)+"</p>"+
    '<div class="guide-actions"><button type="button" class="guide-btn-action primary" data-guide-action="report">Pedir informe</button>'+
    '<button type="button" class="guide-btn-action" data-guide-action="open-reports">Abrir Reportes</button>'+
    '<button type="button" class="guide-btn-action amber" data-guide-action="invest" data-sector="'+weak.id+'">Invertir en '+escapeGuideHtml(weak.name)+"</button></div>";
}

/* ---------- Senda guiada, encargos y dilemas ---------- */
/* Lista de tareas al crear vida: primero te creas a ti, eliges tu
   apariencia y después despiertas el mundo. El orden es la guía;
   ninguna tarea bloquea a las demás. */
function guideSteps(){
  var ctx=guideHomeContext();
  return [
    {id:"crea-ti",title:"Créate a ti primero",
     desc:"Diseña a El Primero, tu viva imagen: nombre, epíteto, arquetipo, don y aura. Al entrar a tu planeta te materializarás el primero de ese mundo, solo y siempre señalado con tu aura.",
     reward:12,done:!!guideState.firstDesigned,
     action:{type:"guide-section",section:"primero",label:"Crear mi diseño"}},
    {id:"especie",title:"Elige tu apariencia",
     desc:"Forma, colores, orejas, cresta, cola, patrón, rasgos y dones de tus seres, con presupuesto de esencia. Mientras seas el único ser en el planeta es gratis.",
     reward:16,done:!!guideState.custom.applied,action:{type:"guide-section",section:"taller",label:"Elegir apariencia"}},
    {id:"despierta",title:(typeof isStory==="function"&&isStory())?"Materialízate al azar":"Entra a tu único planeta",
     desc:(typeof isStory==="function"&&isStory())?
       "En Historia no eliges el planeta ni sus biomas: apareces donde el Umbral te deje, tú primero y solo. Solo tu apariencia fue tuya. Los demás planetas evolucionarán solos.":
       "En este modo tu preferencia manda: este es tu planeta y solo aquí mandas tú. Aparecerás tú primero, solo y señalado; los demás planetas evolucionarán solos.",
     reward:10,done:!!started,
     action:{type:"start",label:(typeof isStory==="function"&&isStory())?"Materializarme al azar":"Entrar a mi planeta"}},
    {id:"primero",title:"Ya estás en el planeta, señalado",
     desc:"Te materializaste el primero de tu planeta, solo en un mundo desnudo —los vecinos alienígenas ya existían antes de ti, en sus mundos—. Tu aura te distingue siempre: haz de luz, etiqueta TÚ, minimapa y botón de localización (tecla Y). Eres inmortal: trabajarás, formarás familia y dejarás un linaje sin envejecer ni morir, y tus civilizaciones te coronarán y te adorarán en altares.",
     reward:24,done:!!guideState.first.created,action:{type:"follow-first",label:"Localizarme"}},
    {id:"moldea",title:"Moldea un hogar",
     desc:(typeof isCreative==="function"&&isCreative())
       ?"En Creativo todas tus habilidades están despiertas: moldea el planeta a tu antojo."
       :"Empiezas con 3 habilidades: Elevar tierra, Hundir y Sembrar vida. Moldea un hogar; al moldear despiertan Suavizar, Crear río, Crear lago y Secar cauce —dibujas tu agua dulce donde quieras— y el resto se desbloquea al avanzar tu mundo. Al Crear animales eliges tú la especie en el selector.",
     reward:12,done:(ctx.onHome&&!!flags.sculpted)||ctx.veg>0.04,action:{type:"tool",tool:"raise",label:"Moldear tierra"}},
    {id:"siembra",title:"Siembra vida en tierra y océano",
     desc:"Pinta verde en los continentes y vida primitiva en el mar. La evolución hará el resto, despacio.",
     reward:18,done:ctx.veg>=0.07&&ctx.life,
     action:{type:"tool",tool:"seed",label:"Sembrar vida"}},
    {id:"animales",title:"Crea la cadena de la vida",
     desc:"Crear animales se desbloquea al despertar el planeta (7% verde o 6% de océano vivo). Herbívoros, depredadores, peces y aves únicos, cada uno a su ritmo.",
     reward:18,done:ctx.animals>=8,action:{type:"tool",tool:"animals",label:"Crear animales"}},
    {id:"ciudad",title:"Funda la primera ciudad",
     desc:"Fundar ciudad se desbloquea con 15 habitantes. Hospitales, escuelas, policía, bomberos y mercados nacerán cuando la ciudad crezca.",
     reward:24,done:ctx.cities>=1,action:{type:"tool",tool:"city",label:"Fundar ciudad"}},
    {id:"informe",title:"Lee tu primer reporte e invierte",
     desc:"En Reportes, Nara analiza todo y te dice si toca salud, educación, defensa, comida u otro sector.",
     reward:20,done:!!guideState.lastReport&&guideState.sectorInvestments>=1,
     action:{type:"report",label:"Pedir reporte a Nara"}},
    {id:"sistema",title:"Mira el sistema sin perder tu mundo",
     desc:"Aleja el zoom: las civilizaciones vecinas ya existían antes de ti; obsérvalas, copia su tecnología y defiende el tuyo.",
     reward:28,done:typeof SYS!=="undefined"&&!!SYS&&(
       (typeof expertsAssigned==="function"&&expertsAssigned()>0)||
       (ctx.program&&(ctx.program.shield>0||ctx.program.platforms>0))||guideState.sectorInvestments>=2),
     action:{type:"system",label:"Ver mi sistema solar"}}
  ];
}
function checkGuideSteps(){
  ensureGuideState();
  var changed=false;
  guideSteps().forEach(function(step){
    if(step.done&&!guideState.completedSteps[step.id]){
      guideState.completedSteps[step.id]=true;
      changed=true;
    }
    if(step.done&&!guideState.rewardedSteps[step.id]&&started&&!guideObserverLocked()){
      guideState.rewardedSteps[step.id]=true;
      gainFaith(step.reward);
      advisorSay("senda","Paso cumplido: "+step.title,
        "La Senda del Primer Amanecer avanza. Recibes +"+step.reward+
        " de fe para seguir creando con calma y constancia.",
        {type:"pane",pane:"guia"},step.id!=="despierta");
      if(typeof sfx!=="undefined"&&sfx.step) sfx.step();
      vibrate([14,40,14]);
      changed=true;
    }
  });
  if(changed){ guideDirty=true; if((paneVisible("guia")||paneVisible("reportes"))) renderGuide(true); }
}
function nextGuideStep(){
  return guideSteps().filter(function(s){return !s.done;})[0]||null;
}
function makeQuest(){
  var ctx=guideHomeContext();
  var sectors=computeSectors(ctx);
  var weak=sectors[0];
  var options=[];
  if(!ctx.life) options.push({id:"seed",title:"Despierta el verde",desc:"Siembra vida hasta cubrir al menos el 7% de la tierra.",reward:18,
    check:function(){return stats.vegPct>=0.07;}});
  if(ctx.life&&animals.length<10) options.push({id:"animals",title:"Llena el mundo de patas y alas",desc:"Ten al menos 10 animales vivos en tu planeta.",reward:20,
    check:function(){return animals.length>=10;}});
  if(ctx.life&&guideState.first.created&&firstEntity()) options.push({id:"first",title:"Visita a El Primero",desc:"Eres inmortal y tus civilizaciones te veneran: vuela hasta ti y mira cómo te tratan tu pueblo y tus altares.",reward:26,
    check:function(){return !!firstEntity();}});
  if(ctx.cities<1&&humans.length>=6) options.push({id:"city",title:"Primera ciudad, primeros servicios",desc:"Funda una ciudad para que nazcan oficios, impuestos y obras.",reward:26,
    check:function(){return cities.length>=1;}});
  if(ctx.cities>=1) options.push({id:"sector-"+weak.id,title:"Refuerza "+weak.name,
    desc:"Nara lo marca como sector prioritario ("+weak.score+"/100). Invierte una vez en él.",reward:24,
    sector:weak.id,check:function(){return (guideState.sectorLevels[weak.id]||0)>0;}});
  if(ctx.cities>=1&&ctx.tech<3) options.push({id:"tech",title:"Enciende la curiosidad",desc:"Lleva una ciudad a tecnología 30 con escuelas, sabios o inspiración.",reward:24,
    check:function(){return stats.maxTech>=30;}});
  if(ctx.cities>=2) options.push({id:"trade",title:"Que las ciudades se conozcan",desc:"Abre comercio o paz entre naciones para que la fe y los fondos respiren.",reward:28,
    check:function(){return !!flags.firstTrade;}});
  if(typeof SYS!=="undefined"&&SYS&&ctx.cities>=1) options.push({id:"experts",title:"Forma tu equipo de expertos",desc:"Asigna observadores, científicos, minería o defensa en el programa de tu mundo.",reward:30,
    check:function(){return typeof expertsAssigned==="function"&&expertsAssigned()>=2;}});
  if(ctx.threat>=40) options.push({id:"defense",title:"Prepara la defensa",desc:"Sube defensa, escudo o plataformas antes de que una flota hostil se acerque.",reward:34,
    check:function(){return guideState.defenseBonus>0||(ctx.program&&(ctx.program.shield>0||ctx.program.platforms>0));}});
  options.push({id:"observe",title:"Contempla tu obra",desc:"Sigue a un ser, haz zoom entre calles y conoce su rutina tocándolo en Explorar.",reward:12,
    check:function(){return !!featuredAgent;}});
  var quest=choice(options);
  quest.uid="q"+(++guideState.questSeq);
  quest.createdAt=guideState.guideClock;
  return quest;
}
function ensureQuests(){
  ensureGuideState();
  if(guideObserverLocked()) return;
  guideState.quests=guideState.quests.filter(function(q){return q&&!q.done&&typeof q.check==="function";});
  /* En Solitario los encargos acompañan, no persiguen: dos a la vez. */
  var questTarget=(typeof isSolo==="function"&&isSolo())?2:3;
  var guard=0;
  while(guideState.quests.length<questTarget&&guard++<12){
    var q=makeQuest();
    if(guideState.quests.some(function(old){return old.id===q.id;})) continue;
    guideState.quests.push(q);
  }
}
function checkQuests(){
  ensureGuideState();
  var changed=false;
  guideState.quests.slice().forEach(function(q){
    var done=false;
    try{ done=!!q.check(); }catch(e){ done=false; }
    if(done){
      q.done=true; changed=true;
      gainFaith(q.reward);
      advisorSay("encargo","Encargo cumplido: "+q.title,
        "Recibes +"+q.reward+" de fe. Te dejo otro encargo para que siempre haya una razón para volver a tu mundo.",
        {type:"pane",pane:"reportes"},true);
    }
  });
  if(changed){
    guideState.quests=guideState.quests.filter(function(q){return !q.done;});
    ensureQuests();
    guideDirty=true;
    if((paneVisible("guia")||paneVisible("reportes"))) renderGuide(true);
  }
}
var GUIDE_DILEMMAS=[
  {id:"festival",title:"Festival o granero",
   body:"Tu pueblo quiere celebrar la cosecha, pero Nara ve los graneros justos. ¿Qué haces?",
   choices:[
     {label:"Festival de la primera luz",desc:"+felicidad y +fe; la comida baja un poco.",apply:function(){
       cities.forEach(function(c){c.happiness=clamp(c.happiness+0.1,0.1,0.98);c.food=clamp(c.food-0.05,0,1.4);});
       gainFaith(22); return "El festival llena las plazas y tu fe crece.";
     }},
     {label:"Llenar los graneros",desc:"+comida y +estabilidad; menos fiesta.",apply:function(){
       cities.forEach(function(c){c.food=clamp(c.food+0.14,0,1.4);c.stores=(c.stores||0)+120;});
       tribes.forEach(function(t){t.stability=clamp((t.stability||0.7)+0.04,0.03,1);});
       return "Los graneros quedan llenos y el invierno ya no asusta.";
     }}]},
  {id:"refugiados",title:"Refugiados en la frontera",
   body:"Familias de otra nación piden entrar tras una tormenta. Acogerlas cuesta comida, pero puede traer oficios y gratitud.",
   choices:[
     {label:"Acogerlos",desc:"+población y +felicidad; -comida temporal.",apply:function(){
       cities.forEach(function(c){c.pop*=1.025;c.happiness=clamp(c.happiness+0.05,0.1,0.98);c.food=clamp(c.food-0.04,0,1.4);});
       gainFaith(14); return "Nuevas familias echan raíces y cuentan tu compasión.";
     }},
     {label:"Ayuda sin abrir la frontera",desc:"+estabilidad; gastas fondos/tesoro en ayuda.",apply:function(){
       tribes.forEach(function(t){t.treasury=(t.treasury||0)-90;t.stability=clamp((t.stability||0.7)+0.03,0.03,1);});
       return "Envías comida y médicos sin cambiar la frontera.";
     }}]},
  {id:"bosque-mina",title:"Bosque sagrado o mina",
   body:"Bajo un bosque viejo hay metal. Minarlo da materiales; protegerlo da vida, clima y fe.",
   choices:[
     {label:"Proteger el bosque",desc:"+verde, +fe y +felicidad.",apply:function(){
       cities.forEach(function(c){
         brushCells(c.lat,c.lon,0.14,function(i,w){if(isLand(i))veg[i]=clamp(veg[i]+0.18*w,0,1);});
         c.happiness=clamp(c.happiness+0.05,0.1,0.98);
       });
       textureDirty=true; gainFaith(18);
       return "El bosque se vuelve santuario y pulmón de tus ciudades.";
     }},
     {label:"Abrir la mina con cuidado",desc:"+materiales/fondos y +tecnología; -verde local.",apply:function(){
       var prog=(typeof ensureProgram==="function")?ensureProgram():null;
       if(prog){prog.materials+=28;prog.funds+=120;}
       tribes.forEach(function(t){t.treasury=(t.treasury||0)+160;});
       cities.forEach(function(c){c.tech=clamp(c.tech+0.8,0,100);});
       return "El metal llega a talleres y defensas; Nara vigilará el daño.";
     }}]},
  {id:"escuela-hospital",title:"Escuela o hospital",
   body:"Hay recursos para una gran obra. La educación empuja el futuro; la salud salva el presente.",
   choices:[
     {label:"Universidad del Alba",desc:"Obra educativa prioritaria y +tecnología.",apply:function(){
       queueCityProject("universidad",34);
       cities.forEach(function(c){c.tech=clamp(c.tech+1,0,100);});
       return "La universidad empieza a levantarse.";
     }},
     {label:"Hospital central",desc:"Obra de salud prioritaria y +felicidad.",apply:function(){
       queueCityProject("hospital",34);
       cities.forEach(function(c){c.happiness=clamp(c.happiness+0.07,0.1,0.98);c.pop*=1.01;});
       return "El hospital central empieza a levantarse.";
     }}]},
  {id:"expedicion",title:"Expedición o defensa",
   body:"Tus jóvenes quieren explorar y colonizar; tus militares piden reforzar fronteras y cielo.",
   choices:[
     {label:"Enviar colonos",desc:"Un grupo parte a fundar una nueva ciudad.",apply:function(){
       return sendColonists(true)?"Los colonos parten con semillas, herramientas y tu bendición.":"No se encontró un buen sitio; guardan el plan para más adelante.";
     }},
     {label:"Reforzar la defensa",desc:"+defensa y +estabilidad.",apply:function(){
       guideState.defenseBonus+=8;
       tribes.forEach(function(t){t.military=(t.military||0)+Math.max(10,stats.pop*0.008);t.stability=clamp((t.stability||0.7)+0.03,0.03,1);});
       return "Patrullas, zonas militares y escudo quedan mejor preparados.";
     }}]}
];
function maybeGuideDilemma(){
  ensureGuideState();
  if(guideState.dilemma||cities.length<1||guideObserverLocked()) return;
  /* En Solitario las decisiones llegan el doble de espaciadas. */
  var soloDilemma=(typeof isSolo==="function"&&isSolo());
  if(guideState.guideClock-guideState.lastDilemmaAt<(soloDilemma?520:260)) return;
  if(Math.random()>(soloDilemma?0.006:0.012)) return;
  var dilemma=guideClone(choice(GUIDE_DILEMMAS));
  guideState.dilemma={id:dilemma.id,title:dilemma.title,body:dilemma.body,
    choices:dilemma.choices.map(function(c){return {label:c.label,desc:c.desc};})};
  guideState.lastDilemmaAt=guideState.guideClock;
  advisorSay("dilema","Decisión para ti: "+dilemma.title,dilemma.body,
    {type:"pane",pane:"guia"},true);
  guideDirty=true;
}
function resolveGuideDilemma(index){
  ensureGuideState();
  if(!guideState.dilemma) return;
  var def=GUIDE_DILEMMAS.filter(function(d){return d.id===guideState.dilemma.id;})[0];
  if(!def||!def.choices[index]) return;
  var result=def.choices[index].apply();
  guideState.dilemma=null;
  guideState.legacyPoints+=2;
  logEvent("Decisión divina: "+def.choices[index].label+". "+result,"major");
  advisorSay("dilema","Decisión tomada: "+def.choices[index].label,result,
    {type:"pane",pane:"guia"},true);
  guideDirty=true;
  renderGuide(true); updateHud();
}
function sendColonists(free){
  if(guideObserverLocked()||!guideOnHomePlanet()||!cities.length) return false;
  var origin=cities.slice().sort(function(a,b){return b.pop-a.pop;})[0];
  if(!origin||origin.pop<650){
    if(!free) toast("La ciudad mayor necesita al menos 650 habitantes para enviar colonos.");
    return false;
  }
  var spot=findSettleSpot(origin.lat,origin.lon);
  if(!spot){
    if(!free) toast("No hay un buen sitio libre cerca. Explora, crea tierra o espera a que crezca otra ciudad.");
    return false;
  }
  if(!free&&!spendFaith(40)) return false;
  origin.pop*=0.94;
  var settler=spawnHuman(origin.lat,origin.lon,origin.tribe,true);
  settler.targetLat=spot.lat; settler.targetLon=spot.lon;
  settler.role="colono"; settler.state="viajando a fundar una colonia";
  for(var i=0;i<3;i++){
    var companion=spawnHuman(origin.lat+rand(-0.03,0.03),origin.lon+rand(-0.03,0.03),origin.tribe,true);
    companion.targetLat=spot.lat+rand(-0.03,0.03);
    companion.targetLon=spot.lon+rand(-0.03,0.03);
  }
  logEvent("Colonos de "+origin.name+" parten a fundar una nueva ciudad con tu bendición.","major");
  advisorSay("colonia","Colonización en marcha",
    "Un grupo de "+origin.name+" viaja a tierras nuevas. Si llegan, nacerá otra ciudad con sus propios servicios, líderes y problemas que Nara vigilará.",
    {type:"pane",pane:"guia"},true);
  toast("Colonos en camino desde "+origin.name);
  vibrate(14);
  return true;
}


function guideTrigger(key,title,body,action,announce){
  ensureGuideState();
  if(guideState.triggers[key]) return false;
  guideState.triggers[key]=guideState.guideClock;
  advisorSay("aviso",title,body,action||{type:"pane",pane:"reportes"},announce!==false);
  return true;
}
function guideCooldownTrigger(key,seconds,title,body,action){
  ensureGuideState();
  var last=guideState.triggers[key]||-99999;
  if(guideState.guideClock-last<seconds) return false;
  guideState.triggers[key]=guideState.guideClock;
  advisorSay("alert",title,body,action||{type:"pane",pane:"reportes"},true);
  return true;
}
function checkGuideTriggers(ctx){
  ctx=ctx||guideHomeContext();
  if(lifeStarted&&guideOnHomePlanet())
    guideTrigger("first-life","La vida ha empezado",
      "Tu planeta ya respira. Diseña a tus seres antes de que la evolución decida por ti: rasgos, colores y dones se heredarán.",
      {type:"guide-section",section:"taller"});
  if(animals.length>=4)
    guideTrigger("first-animals","Ya hay cadena de la vida",
      "Herbívoros, peces, aves y depredadores empiezan a depender unos de otros. Si una especie desaparece, otra puede desbordarse.",
      {type:"tool",tool:"animals"});
  if(tribes.length>=1&&humans.length>=4)
    guideTrigger("first-tribe","Nace una tribu",
      "Tus seres ya cooperan, recuerdan y pueden formar familias. El Primero puede convertirse en su leyenda viva.",
      {type:"guide-section",section:"primero"});
  if(cities.length>=1)
    guideTrigger("first-city","Primera ciudad",
      "Ahora nacen oficios, impuestos, obras y servicios. Te enviaré informes para decirte si toca hospital, escuela, policía, bomberos o defensa.",
      {type:"report"});
  ["hospital","escuela","universidad","comisaria","bomberos","centroTecnologico","zonaMilitar"].forEach(function(id){
    if(structureCount(ctx,[id])>0){
      var labels={hospital:"Hospital en pie",escuela:"Escuela en pie",universidad:"Universidad en pie",
        comisaria:"Policía en las calles",bomberos:"Bomberos listos",
        centroTecnologico:"Distrito tecnológico",zonaMilitar:"Zona militar activa"};
      var bodies={
        hospital:"Tus médicos ya tienen un lugar para salvar vidas. Invertir en Salud lo hará más fuerte.",
        escuela:"Los niños ya aprenden más rápido de lo que olvida la tribu.",
        universidad:"La universidad convierte curiosidad en ciencia, expertos y tecnología.",
        comisaria:"La policía patrulla y la estabilidad de tus ciudades mejora.",
        bomberos:"Los bomberos responderán a incendios, accidentes y tormentas.",
        centroTecnologico:"El distrito tecnológico acelera laboratorios, observación y naves.",
        zonaMilitar:"La zona militar entrena defensores y protege fronteras y cielo."
      };
      guideTrigger("structure-"+id,labels[id],bodies[id],{type:"pane",pane:"guia"});
    }
  });
  if(ctx.cities>=1&&ctx.food<0.38)
    guideCooldownTrigger("low-food",240,"Alerta de comida",
      "La comida media está en "+Math.round(ctx.food*100)+"%. Invierte en Alimentación o crea graneros antes de que el hambre frene el crecimiento.",
      {type:"invest",sector:"alimentacion"});
  if(started&&faith<12&&ctx.cities>=1)
    guideCooldownTrigger("low-faith",300,"Fe baja",
      "Tu fe está baja. Templos, santuario, felicidad y cumplir encargos de Nara la reponen sin gastar de más.",
      {type:"invest",sector:"fe"});
  if(ctx.wars>0)
    guideCooldownTrigger("war",260,"Guerra entre naciones",
      "Hay conflicto interno. Salud, bomberos, policía y defensa sufrirán si no inviertes a tiempo.",
      {type:"pane",pane:"naciones"});
  if(ctx.storms>0||ctx.fires>=4)
    guideCooldownTrigger("emergency",220,"Emergencia climática",
      "Hay "+ctx.fires+" incendio(s) y "+ctx.storms+" tormenta(s). Bomberos y emergencias pueden salvar infraestructura y vidas.",
      {type:"invest",sector:"emergencias"});
  if(typeof activeEvent!=="undefined"&&activeEvent&&activeEvent.id==="pandemia")
    guideCooldownTrigger("pandemic",300,"Pandemia activa",
      "La enfermedad se mueve entre ciudades. Hospitales, médicos y el sector Salud son prioridad.",
      {type:"invest",sector:"salud"});
  if(ctx.threat>=58)
    guideCooldownTrigger("threat",180,"Amenaza hostil cercana",
      "La amenaza está en "+Math.round(ctx.threat)+"%. Defensa "+Math.round(ctx.defense)+
      ", integridad "+Math.round(ctx.integrity)+"%. Invierte en Defensa y asigna ingenieros antes de que lleguen.",
      {type:"invest",sector:"defensa"});
  if(ctx.tech>=4.8)
    guideTrigger("tech-university","Era de universidades",
      "Tu tecnología ya permite universidades y distritos científicos. Educación y Tecnología empujarán expertos, minería y defensa.",
      {type:"invest",sector:"educacion"});
  if(ctx.cities>=2&&ctx.pop>=1400)
    guideTrigger("colonize-surface","Listos para colonizar tu mundo",
      "Tus ciudades pueden enviar colonos a fundar nuevas ciudades. Más ciudades significan más fe, fondos, servicios y defensa.",
      {type:"colonists"});
}
function passiveSectorTick(dt){
  if(guideObserverLocked()||!guideOnHomePlanet()||!cities.length) return;
  var L=guideState.sectorLevels;
  var minutes=dt/60;
  if(L.salud) cities.forEach(function(c){
    c.happiness=clamp(c.happiness+0.0009*L.salud*minutes,0.1,0.98);
    c.pop*=1+0.00012*L.salud*minutes;
  });
  if(L.educacion||L.tecnologia) cities.forEach(function(c){
    c.tech=clamp(c.tech+(0.012*(L.educacion||0)+0.018*(L.tecnologia||0))*minutes,0,100);
  });
  if(L.seguridad) tribes.forEach(function(t){
    t.stability=clamp((t.stability||0.7)+0.0012*L.seguridad*minutes,0.03,1);
  });
  if(L.emergencias&&fires.length&&Math.random()<0.01*L.emergencias*dt){
    fires.shift();
    logEvent("Los bomberos controlan un incendio antes de que se extienda.");
  }
  if(L.economia){
    tribes.forEach(function(t){t.treasury=(t.treasury||0)+1.4*L.economia*dt;});
    var prog=(typeof ensureProgram==="function")?ensureProgram():null;
    if(prog) prog.funds+=0.22*L.economia*dt;
  }
  if(L.alimentacion) cities.forEach(function(c){
    c.food=clamp(c.food+0.0016*L.alimentacion*minutes,0,1.4);
  });
  if(L.fe&&Math.random()<0.006*L.fe*dt) gainFaith(1);
  if(L.ambiente&&Math.random()<0.008*L.ambiente*dt&&cities.length){
    var c=choice(cities);
    brushCells(c.lat,c.lon,0.1,function(i,w){
      if(isLand(i)){veg[i]=clamp(veg[i]+0.025*w,0,1);moist[i]=clamp(moist[i]+0.012*w,0,1);}
    });
    textureDirty=true;
  }
  if(L.defensa){
    var prog2=(typeof ensureProgram==="function")?ensureProgram():null;
    if(prog2) prog2.integrity=clamp(prog2.integrity+0.018*L.defensa*minutes,0,100);
  }
}
function tickGuide(dt){
  ensureGuideState();
  guideState.guideClock+=dt;
  if(isCreative()){
    faith=Math.max(faith,999999);
    var progCreative=(typeof ensureProgram==="function")?ensureProgram():null;
    if(progCreative){
      progCreative.funds=Math.max(progCreative.funds,99999);
      progCreative.materials=Math.max(progCreative.materials,99999);
      progCreative.data=Math.max(progCreative.data,99999);
    }
  }
  if(guideObserverLocked()){
    var freqObs=guideState.reportEvery;
    if(freqObs>0&&started&&guideState.guideClock-guideState.lastReportAt>=freqObs)
      generateAdvisorReport("periodico",true);
    if(guideDirty){
      guideDirty=false;
      if(typeof SYS!=="undefined"&&SYS) SYS.guide=guideState;
      updateGuideBadges();
      if((paneVisible("guia")||paneVisible("reportes"))) renderGuide(true);
      if(viewMode==="system") renderSysAdvisor();
    }
    return;
  }
  checkFirstLife();
  if(paneVisible("objetivos")) renderObjectives();
  checkGuideSteps();
  ensureQuests();
  checkQuests();
  var ctx=guideHomeContext();
  checkGuideTriggers(ctx);
  passiveSectorTick(dt);
  maybeGuideDilemma();
  var freq=guideState.reportEvery;
  if(freq>0&&started&&guideState.guideClock-guideState.lastReportAt>=freq){
    generateAdvisorReport("periodico",true);
  }
  if(guideDirty){
    guideDirty=false;
    if(typeof SYS!=="undefined"&&SYS) SYS.guide=guideState;
    updateGuideBadges();
    if((paneVisible("guia")||paneVisible("reportes"))){
      var active=document.activeElement;
      var editing=active&&/INPUT|SELECT|TEXTAREA/.test(active.tagName)&&
        (($("guideContent")&&$("guideContent").contains(active))||
         ($("reportsContent")&&$("reportsContent").contains(active)));
      if(!editing) renderGuide(true);
    }
    if(viewMode==="system") renderSysAdvisor();
  }
}

/* ============================================================
   LORE CENTRAL · única fuente de verdad de la historia
   ------------------------------------------------------------
   Todo lo que el juego cuenta sale de aquí: el centro de lore
   de la Guía y las entradas de origen del Códice se generan
   desde LORE_CANON. Si una mecánica nueva no encaja en esta
   historia, no entra hasta resolver la contradicción.

   La historia en una frase: eras un ser Tipo IV; el Umbral se
   rompió al cruzarlo solo y te materializaste en un solo ser en
   un universo viejo, ya habitado por civilizaciones alienígenas
   que existían antes de tu caída. Tu ancla solo pudo fijarse en
   un planeta sin civilización, así que para volver a casa debes
   crear tu propia vida desde cero y elevarla hasta el Tipo IV.
   ============================================================ */
var LORE_CANON={
  title:"El exiliado Tipo IV",
  premiseHtml:"Eras un ser <strong>Tipo IV</strong>. El <strong>Umbral</strong> se rompió al cruzarlo solo y te <strong>materializaste en un solo ser</strong> en un universo viejo, <strong>ya habitado por civilizaciones alienígenas que existían antes de tu caída</strong>. Tu ancla solo pudo fijarse en un <strong>planeta sin civilización</strong>: para volver a casa debes <strong>crear tu propia vida desde cero</strong> y elevarla hasta el <strong>Tipo IV</strong>.",
  premise:"Eras un ser Tipo IV. El Umbral se rompió al cruzarlo solo y te materializaste en un solo ser en un universo viejo, ya habitado por civilizaciones alienígenas que existían antes de tu caída. Tu ancla solo pudo fijarse en un planeta sin civilización: para volver a casa debes crear tu propia vida desde cero y elevarla hasta el Tipo IV.",
  finalGoal:"Alcanzar el Tipo IV, reabrir el Umbral y elegir: volver a tu dimensión o quedarte como guardián del mundo que creaste.",
  acts:[
    {n:"0",title:"Antes: un pueblo entre dimensiones",
     body:"Tu civilización Tipo IV no habitaba planetas: construía entre dimensiones y cruzaba el Umbral como quien cruza una puerta. Eras luz, eras casi todo."},
    {n:"1",title:"La ruptura: por eso estás solo",
     body:"Cruzaste el Umbral solo y la ruta se rompió. Los tuyos quedaron al otro lado, sin forma de seguirte ni de rescatarte. En este universo no hay nadie como tú: solo quedaste tú."},
    {n:"2",title:"La materialización: por eso un solo planeta",
     body:"Este universo no podía sostener tu forma infinita. Para sobrevivir te condensaste en un solo ser material, y tu existencia quedó anclada a un único planeta hogar. De todo tu poder, solo tu apariencia quedó en tus manos. Un ancla, un mundo: por eso eres dios de un solo planeta."},
    {n:"3",title:"Un universo ya habitado, un planeta vacío: por eso empiezas de cero",
     body:"Las civilizaciones alienígenas ya existían antes de que cayeras: evolucionaron solas durante edades en los mundos vecinos, cada una en su peldaño de inteligencia y sabiduría, y no te conocen ni te adoran. Pero el ancla del Umbral solo puede fijarse en un planeta sin civilización ni fe ajena que la rechace, así que caíste en un mundo desnudo. Aquí la vida empieza si tú la creas, y su fe sí será tuya. Tú ya estás en el planeta, el primero de este mundo y siempre señalado con tu aura: eres El Primero, tu ancla viva. Tu fe inicial es la chispa que te quedó del otro lado y Nara, el eco navegante de la puerta, despertó en tu mente. De todo tu poder solo te quedaron despiertas 3 habilidades: Elevar tierra, Hundir y Sembrar vida. El resto duerme en tu resonancia y despierta por partes a medida que tu mundo avanza: la vida que creas te devuelve tu poder."},
    {n:"4",title:"El ascenso: de la primera planta a la galaxia",
     body:"Siembra vida, deja que evolucione despacio, funda ciudades con hospitales, escuelas, policía y bomberos, aprende de los vecinos que ya existían —copia su tecnología tramo a tramo—, defiende tu mundo cuando puedan alcanzarte y escala: Tipo I domina la energía del planeta, Tipo II la de su estrella y Tipo III la de la galaxia, colonizando sistemas vecinos."},
    {n:"5",title:"El regreso: Tipo IV o guardián",final:true,
     body:"El Tipo III no es el final: domina la galaxia, pero no abre puertas entre dimensiones. Solo una civilización Tipo IV genera resonancia suficiente para reabrir el Umbral. Cuando lo logres, la elección será tuya: cruzar de vuelta a casa o quedarte como guardián del mundo que creaste."}
  ],
  why:[
    {q:"¿Por qué estás solo y eres dios de un solo planeta?",
     a:"Porque cruzaste solo, la ruta se rompió y tu forma material solo sostiene un ancla: tu planeta hogar. En otros mundos desnudos puedes sembrar la chispa de vida una sola vez —sembrar no es gobernar— y después solo observas, aprendes y copias tecnología con paciencia. Tus poderes no cruzan el ancla."},
    {q:"¿Ya había civilizaciones antes de que cayera?",
     a:"Sí. Este universo es viejo: las civilizaciones alienígenas evolucionaron solas durante edades en los mundos vecinos, cada una en su peldaño de inteligencia y sabiduría. No son tu creación, no te conocen y su fe no es tuya, así que no pueden reabrir el Umbral por ti: puedes observarlas y copiar su tecnología con paciencia, pero tu regreso exige tu propia civilización Tipo IV. Tu planeta está vacío porque el ancla solo se fija en un mundo sin civilización ni fe ajena que la rechace; ahí la vida empieza cuando tú la creas, y en un mundo ajeno que siga desnudo puedes sembrar la chispa una sola vez."},
    {q:"¿Por qué empiezo con solo 3 habilidades?",
     a:"Porque la caída te condensó: tu resonancia Tipo IV quedó dormida y solo sostienes Elevar tierra, Hundir y Sembrar vida, lo mínimo para moldear un hogar y despertar la vida. Cada avance de tu mundo —verde que arraiga, animales, una tribu, ciudades, tecnología— despierta más habilidades, y una vez despiertas no se vuelven a dormir en ese mundo. Explorar no es una habilidad: es tu mirada, siempre tuya. En Creativo, el laboratorio infinito, todo está despierto desde el inicio, pero nada de ahí cruza a otro modo."},
    {q:"¿Qué es la fe y por qué hay también fondos?",
     a:"La fe es resonancia: la energía que una civilización genera al creer, crear y avanzar. Es tu moneda divina y acelera evolución, ciencia, defensa y megaproyectos. Pero la fe no construye sola: los fondos y materiales son la economía física de tu civilización y pagan expertos, científicos, minería, naves y obras. Fe para acelerar, recursos para construir."},
    {q:"¿Quiénes son Nara y El Primero?",
     a:"Nara es el eco navegante de la puerta: quedó en tu mente al romperse la ruta, por eso te informa, te avisa y te recomienda dónde invertir, pero no gobierna por ti. El Primero es tu ancla viva y tu viva imagen en el mundo: inmortal, no envejece ni puede morir; trabaja, forma familia, deja linaje y legado, y las civilizaciones lo respetan, lo coronan Rey eterno y le levantan altares."},
    {q:"¿Por qué debes defender tu planeta?",
     a:"Porque los vecinos ya existían antes de ti y tienen historia propia: pueden comerciar, aliarse, espiarte, robarte o invadirte cuando su tecnología les permita alcanzarte. Nadie conoce el instante exacto; por eso tus ciudades deben estar armadas y con reservas antes de la alerta. La regla es una sola: si tienes ciudades, toda flota que llega libra una batalla real de 5 minutos —puedes destruirla, nodriza incluida, si tu capacidad alcanza; si la nodriza sobrevive al lapso, su rayo principal destruye tu civilización, te deja la fe en 0 y se va por el portal, y solo queda El Primero para volver a sembrar—. Y si el Destructor llega sin ciudades tuyas, también al azar en Historia y Solitario (3 % por ventana), no batalla: coloniza tu planeta y después decides tributo, paz o guerra en espera hasta que una ciudad tuya se encuentre con su enclave. Y si haces las paces con ellos, las naves que quedan patrullan y escanean todo tu planeta por su cuenta, sin que les des órdenes: detectan quién es hostil, se concentran a defenderte si viene otra flota y cada ciudad decide sola si se les une al pacto o queda independiente (informe en Evolución)."},
    {q:"¿Por qué copiar tecnología ajena es tan lento?",
     a:"Porque observar no es comprender. Tus observadores reúnen datos, tus científicos adaptan la tecnología tramo a tramo y pagas fondos y materiales. La fe acelera el proceso, pero no reemplaza expertos ni paciencia: así el juego premia la constancia, no el atajo."},
    {q:"¿Por qué hay modos y una semilla?",
     a:"Cada modo es un exilio separado, con su universo y guardado aislados. En Historia la caída manda: planeta y biomas al azar, semilla intocable y solo tu apariencia es tuya. En Solitario tu resonancia busca antes un mundo afín —eliges tu preferencia— y juegas sin capítulos ni prisa. Creativo es el laboratorio infinito donde ensayas el regreso sin límites; nada suyo pasa a otro modo ni a ningún universo conectado, sería trampa. La semilla es la firma de cada exilio: la misma semilla crea el mismo sistema y la misma galaxia, con combinaciones casi infinitas. Tu universo es privado y conectable: cuando exista la versión con servidor podrás descubrir universos de otros exiliados, visitarlos, comerciar o luchar, y el tiempo acelerado configurable de Opciones → Tu universo hará que tu mundo siga evolucionando aunque no entres. Aquí todavía no hay otros jugadores y no se simulan falsos."},
    {q:"¿Cuál es el objetivo final, Tipo III o Tipo IV?",
     a:"Tipo IV. El Tipo I domina el planeta, el II su estrella y el III la galaxia: son escalones. Solo el Tipo IV domina la resonancia entre dimensiones y reabre el Umbral. Llegar al III y colonizar sistemas vecinos es el penúltimo paso, no la victoria."}
  ],
  scale:[
    {type:"Tipo 0",label:"sobrevive"},
    {type:"Tipo I",label:"el planeta"},
    {type:"Tipo II",label:"la estrella"},
    {type:"Tipo III",label:"la galaxia"},
    {type:"Tipo IV",label:"el Umbral",final:true}
  ],
  glossary:[
    {term:"El Umbral",def:"La puerta entre tu dimensión y este universo. Se rompió al cruzarlo y solo el Tipo IV puede reabrirla."},
    {term:"El ancla",def:"Tu vínculo con un solo planeta hogar. Explica por qué gobiernas un mundo y solo observas los demás."},
    {term:"La chispa",def:"El inicio de la vida en un mundo desnudo: la siembras tú, una vez por mundo ajeno sin vida. Las civilizaciones previas no la necesitaron: ya existían antes de tu caída."},
    {term:"Fe / resonancia",def:"La energía de creer, crear y avanzar. Tu moneda divina: acelera, pero no sustituye fondos ni materiales."},
    {term:"Nara, Voz del Umbral",def:"El eco navegante de la puerta en tu mente. Informa, avisa y recomienda en Reportes; no decide por ti."},
    {term:"El Primero",def:"Tú en el mundo: te materializas solo, el primero de tu planeta —no del universo, que ya estaba habitado—, siempre señalado con tu aura (botón TÚ · tecla Y). Eres inmortal: no envejeces ni puedes morir; con familia, linaje y legado eternos. Tu pueblo te corona Rey eterno y las demás naciones te adoran en altares."},
    {term:"La semilla",def:"La firma de tu exilio: genera tu sistema, tus vecinos y tu galaxia. Misma semilla, mismo universo."},
    {term:"Tipo I–IV",def:"La escala del ascenso: planeta, estrella, galaxia y, al final, la resonancia que reabre el Umbral."}
  ]
};
function renderLoreCanon(){
  var chapter=(typeof storyChapter==="function")?storyChapter():null;
  var modeLabel=(typeof GAME_MODES!=="undefined"&&typeof gameMode!=="undefined"&&GAME_MODES[gameMode])?
    GAME_MODES[gameMode].label:"Historia";
  var html='<section class="guide-card lore-hub" id="guide-lore" aria-label="Lore central: la historia completa del juego">'+
    '<p class="lore-eyebrow">Lore central · la historia que explica todo el juego</p>'+
    "<h3>"+escapeGuideHtml(LORE_CANON.title)+"</h3>"+
    '<p class="lore-premise">'+LORE_CANON.premiseHtml+"</p>"+
    '<div class="lore-now"><strong>Estás aquí:</strong> modo '+escapeGuideHtml(modeLabel)+
    (chapter?" · Capítulo "+escapeGuideHtml(chapter.n)+": "+escapeGuideHtml(chapter.title):"")+
    ".<br><strong>Objetivo final:</strong> "+escapeGuideHtml(LORE_CANON.finalGoal)+"</div>"+
    '<ol class="lore-acts">'+LORE_CANON.acts.map(function(act){
      return '<li'+(act.final?' class="final"':'')+'><span class="lore-act-num" aria-hidden="true">'+
        escapeGuideHtml(act.n)+"</span><div><strong>"+escapeGuideHtml(act.title)+"</strong><p>"+
        escapeGuideHtml(act.body)+"</p></div></li>";
    }).join("")+"</ol>"+
    '<div class="lore-scale" aria-label="Escala de civilización: del Tipo 0 al Tipo IV">'+
    LORE_CANON.scale.map(function(s){
      return '<span'+(s.final?' class="final"':'')+'><strong>'+escapeGuideHtml(s.type)+"</strong>"+
        escapeGuideHtml(s.label)+"</span>";
    }).join("")+"</div>"+
    '<details class="lore-details" open><summary>Por qué cada mecánica existe</summary>'+
    '<div class="lore-details-body"><div class="lore-why">'+
    LORE_CANON.why.map(function(item){
      return '<article class="lore-why-item"><strong><span>?</span> '+
        escapeGuideHtml(item.q)+"</strong><p>"+escapeGuideHtml(item.a)+"</p></article>";
    }).join("")+"</div></div></details>"+
    '<details class="lore-details"><summary>Glosario del exilio</summary>'+
    '<div class="lore-details-body"><dl class="lore-glossary">'+
    LORE_CANON.glossary.map(function(g){
      return "<div><dt>"+escapeGuideHtml(g.term)+"</dt><dd>"+escapeGuideHtml(g.def)+"</dd></div>";
    }).join("")+"</dl></div></details>"+
    '<div class="guide-actions">'+
    '<button type="button" class="guide-btn-action amber" data-guide-action="lore">▶ Ver la cinemática · 15 s</button>'+
    '<button type="button" class="guide-btn-action primary" data-guide-action="guide-section" data-section="senda">Ir a la lista de tareas</button>'+
    '<button type="button" class="guide-btn-action" data-guide-action="guide-section" data-section="modos">Modos, semilla y galaxia</button>'+
    "</div></section>";
  return html;
}

/* ---------- Códice Vivo ---------- */
var CODEX_CATEGORIES=[
  {id:"todo",label:"Todo"},{id:"origen",label:"Origen"},{id:"inicio",label:"Inicio"},
  {id:"poderes",label:"Poderes"},{id:"vida",label:"Vida y rasgos"},
  {id:"ciudades",label:"Ciudades y servicios"},
  {id:"economia",label:"Economía e inversión"},
  {id:"defensa",label:"Defensa y espacio"},
  {id:"guia",label:"Guía y reportes"}
];
function codexEntries(){
  var entries=[];
  function add(cat,title,body,tags,action){
    entries.push({cat:cat,title:title,body:body,tags:tags||"",action:action||null});
  }
  /* Origen: generado desde LORE_CANON, la única fuente del lore. */
  add("origen","Lore central: "+LORE_CANON.title,
    LORE_CANON.premise+" Objetivo final: "+LORE_CANON.finalGoal+
    " La historia completa, acto por acto, vive en el lore central de la Guía; la cinemática de origen la cuenta en seis planos y 15 segundos.",
    "lore historia origen exiliado tipo iv umbral dimensión volver casa cinemática central",
    {type:"guide-section",section:"lore",label:"Leer el lore central"});
  LORE_CANON.acts.forEach(function(act){
    add("origen","Acto "+act.n+" · "+act.title,act.body,
      "lore acto historia origen umbral exilio",
      {type:"guide-section",section:"lore",label:"Ver en el lore central"});
  });
  LORE_CANON.why.forEach(function(item){
    add("origen",item.q,item.a,
      "lore por qué regla sentido mecánica exilio",
      {type:"guide-section",section:"lore",label:"Ver en el lore central"});
  });
  add("origen","Glosario del exilio",
    LORE_CANON.glossary.map(function(g){return g.term+": "+g.def;}).join(" "),
    "glosario umbral ancla chispa resonancia nara primero semilla tipo",
    {type:"guide-section",section:"lore",label:"Abrir glosario"});
  add("inicio","Regla de oro: eres dios de un solo planeta",
    "Tu mundo es el planeta hogar, el único desnudo al caer porque el ancla solo se fija sin civilización ni fe ajena. Las civilizaciones alienígenas de los mundos vecinos ya existían antes de tu caída: no te conocen ni te adoran, y su fe no puede reabrir el Umbral por ti. En un mundo ajeno que siga desnudo puedes sembrar la chispa de vida una sola vez; en todos los ajenos solo observas, sin gobernarlos ni interferir en su evolución. Copiar tecnología ajena exige expertos, científicos, fondos, materiales y paciencia.",
    "observador hogar chispa vida alienígena",{type:"system",label:"Ver sistema"});
  add("inicio","Lista de tareas · Crear vida",
    "Tu ruta inicial en la Guía, sin obligarte a jugar en línea recta: primero te creas a ti (El Primero), eliges tu apariencia en el Taller, entras a tu planeta y apareces tú primero, solo y señalado, moldeas, siembras vida, creas animales, fundas una ciudad, lees tu primer reporte e inviertes, y miras el sistema. Cada tarea paga fe una vez.",
    "tutorial guiado inicio qué hacer tareas lista crear vida primero apariencia",{type:"guide-section",section:"senda",label:"Ver lista de tareas"});
  add("inicio","Capítulos con objetivos y árbol de tecnología",
    "En Historia tu regreso a casa se juega en seis capítulos: I Despertar el planeta, II Primera civilización, III Tipo I, IV Tipo II, V Tipo III y VI Tipo IV. Cada capítulo dice qué lograr, cómo, cuánto llevas, la recompensa de cada objetivo y un bono al completarlo; la tarjeta de objetivo de la pantalla siempre marca el siguiente paso. El árbol de tecnología, en la misma pestaña Capítulos (tecla C), ordena las tres ramas reales del juego: tu resonancia que despierta poderes, los inventos de tu civilización por nivel de tecnología y el ascenso con defensa hasta el Tipo IV, cada nodo con su requisito y tu progreso. En Solitario no hay capítulos ni presión: el árbol y los hitos opcionales acompañan a tu ritmo. En Creativo los capítulos son el ensayo del laboratorio, aislado de los demás modos.",
    "capítulos capitulos objetivos árbol arbol tecnología progresión qué sigue siguiente paso tipo i ii iii iv",
    {type:"pane",pane:"objetivos",label:"Ver capítulos y árbol"});
  add("inicio","Qué hacer cuando no sabes qué hacer",
    "Abre Guía y lee la siguiente tarea de la lista. Después abre Reportes y revisa el informe de Nara y sus encargos. Si un sector está crítico, invierte ahí. Si todo está estable, personaliza tu especie, sigue a El Primero, coloniza o observa otro mundo.",
    "ayuda consejos mensajes reportes",{type:"report",label:"Pedir reporte"});
  add("guia","Nara, tu consejera",
    "Nara es la Voz del Umbral y vive en Reportes, separada de la Guía: te manda mensajes, alertas, informes, encargos y dilemas. Puedes elegir tono cálido, directo o épico, frecuencia de reportes y pedir uno manual. Sus recomendaciones salen de población, comida, hospitales, tecnología, fondos, amenaza y otros datos reales de tu mundo.",
    "consejera informe reporte mensajes alertas consejos",{type:"guide-section",section:"nara",label:"Abrir Reportes"});
  add("guia","Encargos y dilemas de Nara",
    "Los encargos son metas cortas basadas en tu estado real y pagan fe. Los dilemas aparecen cuando ya hay ciudades: festival o granero, bosque o mina, expedición o defensa. Cada elección cambia comida, fe, fondos, tecnología, defensa o felicidad.",
    "misiones retos decisiones",{type:"guide-section",section:"nara",label:"Ver encargos"});
  add("economia","Fe: tu moneda divina",
    "La fe acelera objetivos: inspiración, evolución, ciencia, defensa, personalización tardía, El Primero e inversión en sectores. La producen vida, ciudades felices, templos y santuarios, y se gana jugando de forma justa: empiezas con 80, tu pueblo produce cada minuto y tus actos te devuelven parte de lo que cuestan. Sin población ni ciudades no hay fe pasiva de pueblo: solo la resonancia del ancla de El Primero, que rinde mientras moldeas tu hogar hasta un tope de 90, de sobra para la primera tribu (55). Comprometerte a ser bueno o malo hace rendir aún más. Los precios no cambian; los paquetes de la Tienda del Umbral son el acelerador para crear a lo grande ya —dicen a cuántos minutos de tu ritmo equivalen—, sin que pagar sea nunca obligatorio. Con pueblo, tu chispa ayuda hasta que tu civilización produce su propia fe.",
    "moneda economía acelerar",{type:"pane",pane:"evolucion",label:"Ver evolución y fe"});
  add("economia","Fondos y materiales",
    "Los fondos son la moneda de tu civilización: pagan expertos, científicos, minería, escudos y obras. Los materiales se extraen y construyen defensas y naves. En inversión por sectores, si hay fondos suficientes, Nara los usa y solo pide una parte en fe.",
    "dinero créditos minería recursos",{type:"system",label:"Ver programa y sistema"});
  add("economia","Esencia ◆ y Tienda del Umbral",
    "La Esencia es la moneda premium del Umbral: se gana jugando —encargos, capítulos y pase gratis— y en la Tienda del Umbral (píldora lavanda arriba o tecla T) compra ventajas reales: reliquias permanentes por niveles (más fe, poderes más baratos, investigación y evolución más rápidas, más fondos, comida y defensa, veneración de Rey eterno), skins únicas de especie con bonificación propia, poderes instantáneos, artefactos únicos y cofres. El Pase premium suma skins y niveles de reliquia. Sin anuncios forzados ni cajas sorpresa: cada ventaja dice su número exacto y lo cumple, y las puertas de sabiduría siguen mandando. Los paquetes con precio son el diseño para tiendas; en esta versión no hay pagos reales.",
    "esencia tienda pase encargos premium comprar ventajas skins reliquias cofres monetización",{type:"pane",pane:"evolucion",label:"Ver economía"});
  add("vida","Senda de la Vida: evolución y civilización a nuestro modo",
    "En la pestaña Evolución vive la Senda de la Vida, nuestro sistema de evolución y civilización: el equilibrio del ecosistema (verde, océano vivo, diversidad, cadena alimentaria y clima) acelera la evolución hasta ×1,25 o la frena si el planeta está herido; cada adaptación, era y salto de civilización deja Memoria genética para guiar a tu especie por tres ramas —Cuerpo, Mente y Comunidad— de tres niveles cada una; y con tu primera ciudad inspiras una doctrina a tu civilización (Guardianes de la Tierra, Buscadores del Saber, Mercaderes del Alba, Defensores del Umbral o Sembradores de Estrellas). No gobiernas cada ciudad: marcas la dirección y tus naciones viven su historia. La Senda siempre te muestra la siguiente etapa o la siguiente puerta de sabiduría y qué falta para abrirla.",
    "senda vida evolución civilización ecosistema equilibrio memoria genética ramas cuerpo mente comunidad doctrina",
    {type:"pane",pane:"evolucion",label:"Ver la Senda de la Vida"});
  add("vida","Ríos, biomas completos y fauna pixel",
    "Tu planeta tiene agua dulce de verdad: la lluvia de cada cuenca baja por el relieve, forma arroyos, ríos y ríos grandes con nombre propio, se detiene en lagos de depresión y desemboca en deltas fértiles. La ribera junto al cauce es verde y fértil aunque el bioma sea seco, y los ríos se ven también sobre el mapa político, como en un atlas. Sobre ese relieve vive el bioma completo de cada lugar —selva, bosque de niebla, taiga, pradera, estepa, sabana, matorral, desierto, tundra, pantano, manglar, playa, arrecife, cordillera y cumbre nevada— y cada bioma trae su fauna en estilo pixel, pequeña y proporcional a la ciudad: gallinas, patos, gansos, vacas, ovejas, cabras, cerdos, caballos, conejos, ciervos, búfalos, camellos, renos y llamas; loros, búhos, águilas, flamencos y pingüinos; lobos, zorros, leones, tigres, osos y cocodrilos; salmones, atunes, peces payaso, tiburones, tortugas y ballenas. Al crear animales, el bioma decide qué especies nacen. Las domesticables —gallina y pato por sus huevos, vaca por la leche, oveja por la lana, caballo y camello por el transporte— pueden pasar a vivir con tus habitantes y aportar su producto. Toca un río para ver su nombre y un animal para ver su especie; el catálogo completo, con el porcentaje de cada bioma en tu planeta, está en Evolución.",
    "ríos rio lago delta ribera agua dulce biomas bioma fauna especies gallinas patos vacas ovejas cerdos caballos conejos pixel domesticar granja huevos leche lana",
    {type:"pane",pane:"evolucion",label:"Ver biomas y fauna"});
  add("vida","Edades de la civilización: de la Piedra al Tipo IV",
    "Cada civilización —la tuya y las alienígenas que ya existían antes de tu caída— avanza por ocho edades con requisitos reales: Edad de Piedra, Bronce y agricultura, Edad Medieval, Edad Industrial, Edad Moderna, Edad Digital, Edad Espacial y Futurista Tipo III–IV. No basta acumular investigación: cada edad pide población, ciudades, dinero producido por la nación, sabiduría cultural, obras e infraestructura. La inteligencia inventa; la sabiduría organiza el conocimiento y sostiene instituciones estables. Ninguna civilización se salta una edad —ni copiando tecnología ni con ventajas de la tienda— y si la guerra o el colapso dejan su infraestructura por el suelo, puede retroceder de edad y sus edificios vuelven a la anterior. Cada edad construye lo suyo: tiendas y fogatas; graneros, mercados y molinos de agua; torres, murallas y templos; fábricas de ladrillo, chimeneas y locomotoras; bloques, oficinas y aeropuertos; torres de cristal conectadas y centros de datos; hangares, hábitats y estaciones; megatorres con autos voladores. Las casas de cada edad llevan nuestro estilo caricaturesco propio, tipo diorama low-poly: cuerpos rechonchos, tejados grandes de color con alero, cumbrera y buhardilla, puertas y ventanas grandes y colores saturados que se leen desde lejos —de la choza de cono de paja a la cúpula menta futurista—, combinados de cerca con piezas de modelos open source CC0 de Kenney. Una civilización de Piedra no puede comunicarse con el exterior; una Medieval tiene gobiernos y ejércitos pero desconoce el espacio; una Espacial explora, negocia y puede colonizar. Por eso el universo no avanza al mismo ritmo: cada mundo va en su edad. Mientras tanto, cada ciudad se expande sobre el terreno por niveles —del casco inicial a la región urbana—: las avenidas y los barrios nuevos llenan el suelo recién reclamado si hay población, comida, infraestructura y prosperidad. Y al alcanzar la última edad, Futurista Tipo III–IV (nivel 8/8), un mensaje avisa que la ciudad está al nivel máximo de evolución; su rótulo y su ficha lo siguen diciendo.",
    "edades edad piedra bronce medieval industrial moderna digital espacial futurista requisitos retroceso inteligencia sabiduría modelos cc0 kenney edificios casas caricaturescas diorama tejados colores",
    {type:"pane",pane:"evolucion",label:"Ver las edades"});
  add("economia","Invertir en un sector",
    "Salud, Educación, Policía, Bomberos, Defensa, Economía, Comida, Tecnología, Fe y Medio ambiente tienen puntuación 0–100, evidencia real, nivel y coste. Invertir sube el nivel, pone obras en marcha y deja efectos pasivos. La recomendación de Nara pondera crisis: amenaza, pandemia, hambre, guerra, incendios o tormentas.",
    "inversión sectores informe recomendación",{type:"guide-section",section:"sectores",label:"Ver sectores"});
  add("vida","Taller de especies",
    "Diseña seres humanos o alienígenas: forma, colores, altura, complexión, orejas, cresta, cola, alas, brillo, patrón, temperamento, clima favorito, siete rasgos y dos dones. El presupuesto de esencia evita seres perfectos en todo: cada ventaja cuesta y cada debilidad devuelve esencia.",
    "personalización rasgos alien humano apariencia",{type:"guide-section",section:"taller",label:"Abrir taller"});
  add("vida","Rasgos heredables y mutaciones",
    "Inteligencia, sociabilidad, curiosidad, fuerza, velocidad, fertilidad y resistencia se guardan por individuo. Los hijos mezclan a sus padres y pueden mutar un poco. Así tu especie diseñada se convierte en linajes reales, no en copias idénticas.",
    "genes herencia hijos reproducción mutación",{type:"guide-section",section:"taller",label:"Diseñar rasgos"});
  add("vida","Reproducción y familias",
    "Los habitantes forman parejas, tienen hijos, envejecen y mueren. La comida, la vivienda, la salud, la felicidad y el rasgo Fertilidad influyen. Los animales también se reproducen según hábitat, comida y depredadores.",
    "hijos familia población nacimiento",{type:"pane",pane:"evolucion",label:"Ver vida"});
  add("inicio","Inteligencia y Sabiduría: habilidades puerta a puerta",
    "Tus naciones no aprenden tecnología de golpe: la rama Inteligencia y Sabiduría (pestaña Capítulos, tecla C) tiene 23 habilidades, del fuego controlado a la propulsión interestelar. Cada una es una puerta con requisitos de la nación: tecnología, población, ciudades, obras, sabiduría cultural y el dinero total que la nación ha producido en su historia. Si falta algo, la tecnología se frena justo antes del umbral y la ficha del territorio y el árbol dicen exactamente qué falta. Por eso nadie llega al espacio sin cohetería (88) y satélites (91), ni hay naves interplanetarias sin ingeniería interplanetaria (94), ni armas orbitales pesadas sin su puerta (96), ni autos voladores sin levitación urbana (95), ni autos sin automóvil (76) ni aviones sin aviación (82). Al principio es fácil y cada era cuesta más: Historia es el reto creciente, Solitario la calma y Creativo ∞ no tiene puertas. Los edificios también cambian con la era: madera, piedra, cristal tras la electricidad y futurismo tras las estaciones, con manzanas separadas, parques y lotes que respiran para que las ciudades no se apiñen. Ninguna casa se monta sobre otra: cada una reserva su huella completa —tejado con alero, anexo, toldo, seto y árbol de jardín— y se encoge lo justo o deja el lote como patio antes que tocar a su vecina, al hito central o a la ciudad de al lado.",
    "inteligencia sabiduría habilidades puerta tecnología dinero producido cohetería satélites autos voladores levitación dificultad",
    {type:"pane",pane:"objetivos",label:"Ver la rama de sabiduría"});
  add("inicio","Civilizaciones alienígenas previas a tu caída",
    "Este universo ya estaba habitado antes de que cayeras: al menos dos civilizaciones alienígenas evolucionaron solas durante edades en los mundos vecinos, cada una en su peldaño de inteligencia y sabiduría, y a veces otro mundo trae vida primitiva previa. No son tu creación, no te conocen ni te adoran y su fe no es tuya, así que no pueden reabrir el Umbral por ti: tu regreso exige tu propia civilización Tipo IV. Tu planeta está vacío porque el ancla del Umbral solo puede fijarse en un mundo sin civilización ni fe ajena que la rechace. Al principio estás a salvo: sin propulsión interplanetaria nadie puede alcanzarte. Obsérvalos en el sistema solar, copia su tecnología tramo a tramo con expertos y fondos, siembra la chispa en un mundo que siga desnudo y defiende tu mundo cuando puedan llegar.",
    "alienígenas civilizaciones previas antes vecinos universo habitado ancla planeta vacío",
    {type:"system",label:"Ver el sistema y los vecinos"});
  add("vida","Hambre, sed y reconocimiento de El Primero",
    "Eres inmortal, pero sientes hambre y sed como tu gente: no te matan, aunque te frenan si no te suples. Mientras estás solo en tu mundo desnudo, el ancla del Umbral te sostiene. Cuando hay civilizaciones, manda el reconocimiento: si una ciudad cercana te identifica (veneración, altar o corona de Rey eterno), su gente te trae ofrendas y comes y bebes con ellos. Si aún no te identifican —o estás lejos de toda ciudad que te reconozca— te suples tú mismo: recolectas, comes lo que llevas y buscas agua. En Guía, en tu tarjeta de El Primero, ves tus barras de hambre y sed, quién te reconoce y botones para buscar comida, buscar agua o ir a donde te reconocen.",
    "hambre sed ofrendas reconocimiento identifican altar rey eterno suplir comida agua primero",
    {type:"guide-section",section:"primero",label:"Ver mi hambre y reconocimiento"});
  add("vida","El Primero, tu mini tú: primero y siempre señalado",
    "El primero de tu planeta eres tú: al entrar te materializas solo, sin compañeros y sin coste, y el planeta sigue desnudo hasta que siembres vida. No eres el primero del universo: las civilizaciones alienígenas vecinas ya existían antes de tu caída. Siempre estás distinguido con tu aura: haz de luz y anillos en el planeta, etiqueta TÚ que te sigue en pantalla, flecha al borde si estás al otro lado, marca dorada en el minimapa y botón fijo de localización (tecla Y desde tu planeta, un mundo ajeno o el sistema solar). Eres inmortal siempre: no envejeces ni puedes morir, ni de hambre, ni en guerra, ni en un desastre. Trabajarás, formarás familia, tendrás descendientes y dejarás legado. Las civilizaciones te respetan: tu pueblo te corona Rey eterno y las demás naciones te levantan altares donde te adoran y te llevan ofrendas. Tu linaje queda marcado para siempre.",
    "primero inmortal rey altar adoración veneración avatar linaje descendientes localizarme señalado tú aura botón flecha minimapa",{type:"follow-first",label:"Localizarme"});
  add("ciudades","Hospitales y médicos",
    "Los hospitales aparecen con tecnología y población. Médicos y sanadores atienden enfermos, suben felicidad y ayudan en pandemias. El sector Salud los acelera y deja recuperación pasiva.",
    "salud médicos pandemia",{type:"invest",sector:"salud",label:"Invertir en Salud"});
  add("ciudades","Escuelas y universidades",
    "Las escuelas enseñan oficios y memoria; las universidades forman científicos, expertos y líderes. Biblioteca, escuela y universidad empujan tecnología, fondos y defensa porque sin conocimiento no hay expertos.",
    "educación ciencia expertos",{type:"invest",sector:"educacion",label:"Invertir en Educación"});
  add("ciudades","Policía y comisarías",
    "La policía patrulla calles y fronteras, baja caos y sube estabilidad. En guerras internas y ciudades grandes, Seguridad evita que todo se desordene.",
    "policías orden seguridad comisaría",{type:"invest",sector:"seguridad",label:"Invertir en Seguridad"});
  add("ciudades","Bomberos y emergencias",
    "Los bomberos responden a incendios, accidentes y tormentas, reparan infraestructura y apagan focos. Invertir en Emergencias controla incendios activos y deja respuesta pasiva.",
    "bomberos incendios rescate tormentas",{type:"invest",sector:"emergencias",label:"Invertir en Bomberos"});
  add("ciudades","Distrito tecnológico",
    "El centro tecnológico concentra laboratorios, observatorios, ingenieros y minería espacial. Acelera la ciencia y la industria, pero no pone estaciones ni naves en órbita: cada una debe fabricarse, lanzarse por piezas, ensamblarse y probarse.",
    "tecnología distrito laboratorios espacio",{type:"invest",sector:"tecnologia",label:"Invertir en Tecnología"});
  add("ciudades","Zonas militares",
    "Cada ciudad se arma según su tecnología y población: vigilancia y milicia, empalizadas, murallas, cuarteles, fortificaciones, refugios, defensa aérea, red conectada y escudo urbano. Cuarteles y zonas militares entrenan soldados y sostienen preparación y reservas en paz, porque nadie sabe cuándo llegará una invasión. Sobre cada ciudad verás su bandera ondeando sobre el nombre, con su nivel de civilización y su población en letra sutil.",
    "militares ejército cuartel defensa bandera nombre población nivel",{type:"invest",sector:"defensa",label:"Invertir en Defensa"});
  add("defensa","Bases militares, aviones de guerra y lanzamisiles",
    "Al llegar a la fortificación industrial (tecnología 66) cada ciudad grande levanta su base militar junto a la ciudad: pista, hangares, torre de control y cuarteles. Con aviación (82) la base mantiene aviones de guerra que se fabrican uno a uno; con redes y sensores (85) despliega lanzamisiles antiaéreos con radar y un almacén de misiles. En batalla los cazas despegan de sus bases y hostigan a la flota, los lanzamisiles disparan salvas reales que gastan el almacén y todo suma fuego de verdad: tus ciudades dan batalla, pero los cazas caen y los lanzadores se rompen, y reponerlos cuesta industria y tesoro. El arsenal de cada ciudad se ve en su ficha y en Evolución → Invasiones.",
    "base militar aviones guerra cazas lanzamisiles misiles arsenal batalla",{type:"invest",sector:"defensa",label:"Invertir en Defensa"});
  add("defensa","Poderío nuclear y disuasión",
    "Con cohetería (88) una ciudad con lanzamisiles puede construir su silo nuclear: ojivas lentas, caras y contadas. El poderío nuclear disuade: los vecinos se lo piensan dos veces antes de invadirte. En batalla es el último recurso y la ciudad decide sola según la doctrina que marques en Evolución → Invasiones (nunca lanzar, disuasión o respuesta temprana), su sabiduría y su agresividad. Detonar en el cielo aturde a la flota y la castiga, pero cuesta felicidad, preparación y reservas. Contra la colonia del Destructor jamás se lanza una ojiva: arrasaría tus propias ciudades del encuentro y su enclave.",
    "nuclear ojiva silo disuasión doctrina bomba atómica",{type:"invest",sector:"defensa",label:"Ver doctrina nuclear"});
  add("ciudades","Colonización dentro de tu planeta",
    "Cuando una ciudad crece, puedes enviar colonos con fe para fundar otra ciudad. Más ciudades significan más fe, fondos, servicios, expertos y defensa, pero también más comida que asegurar y más naciones que pueden pelear.",
    "colonos ciudades expansión",{type:"colonists",label:"Enviar colonos"});
  add("defensa","Defensa de tu planeta",
    "Otros mundos pueden espiarte, robarte, saquearte o invadirte solo si construyeron una flota capaz de llegar. Tus sensores estiman un margen de llegada, nunca el instante exacto. Por eso tus ciudades se arman y guardan reservas en paz según su tecnología: murallas, cuarteles, bases militares con aviones de guerra, lanzamisiles, poderío nuclear, refugios, radar y escudos urbanos se suman a ingenieros, escudo planetario, plataformas, integridad y fe. Las ciudades preparadas resisten; las vulnerables sufren más. Tu planeta puede sufrir daño, pero no se borra sin oportunidad de defenderte y repararlo.",
    "defensa invasión escudo plataformas amenaza ciudades armadas reservas preparación",{type:"invest",sector:"defensa",label:"Reforzar defensa"});
  add("defensa","Estaciones y naves: megaproyectos",
    "Desbloquear la tecnología solo significa saber construir. Una estación o una nave exige industria, población, ciudades, expertos, fondos y materiales, y avanza por fases: diseño y cadena de suministro, fabricación de módulos, lanzamiento por piezas, ensamblaje en órbita y pruebas con tripulación. Cada civilización sostiene una obra orbital principal a la vez; sin recursos se frena y sin estación terminada no hay astillero para naves interplanetarias. Lo mismo vale para ti y para los alienígenas: el conocimiento no crea una flota de la nada.",
    "estación espacial nave construcción megaproyecto astillero órbita módulos",{type:"system",label:"Ver programa"});
  add("defensa","Colonización interplanetaria",
    "Solo llega tras construir de verdad: escucha del cosmos, cohetes, satélites, una estación terminada, naves interplanetarias fabricadas en su astillero y, mucho después, naves galácticas. Conocer el diseño no basta. Las especies pueden aliarse, compartir tecnología, formar coaliciones o hacerse la guerra con las flotas que realmente terminaron.",
    "colonias espacio naves galácticas coaliciones",{type:"system",label:"Ver sistema"});
  add("defensa","Copiar tecnología alienígena",
    "Observar no es robar gratis: observadores reúnen datos, científicos adaptan tramo a tramo y pagas fondos y materiales. La paciencia es parte del juego; la fe acelera, pero no reemplaza expertos.",
    "copiar tecnología expertos científicos fondos",{type:"system",label:"Ver programa"});
  add("inicio","Modos: Historia, Solitario y Creativo",
    "Cada modo tiene su propio universo y guardado aislado. En Historia no eliges el planeta ni sus biomas: apareces al azar, el mundo está sellado hasta materializarte, la semilla no se puede elegir y tu única elección previa es tu apariencia. En Solitario y Creativo sí eliges tu preferencia de planeta y biomas; Solitario es libre y sin prisa, con informes cada 10 minutos por defecto, y Creativo es infinito y todo desbloqueado, pero su fe, fondos, tecnología y colonias jamás pasan a otro modo ni a ningún universo conectado: sería trampa.",
    "modos historia solitario creativo infinito desbloqueado",{type:"guide-section",section:"modos",label:"Ver modos"});
  add("defensa","Semilla de universo y galaxia Tipo III–IV",
    "Tu semilla genera el mismo sistema, planetas vecinos y galaxia cada vez, con combinaciones casi infinitas. Observar sistemas vecinos pide tecnología 55; comerciar abre pactos; colonizar o someter pide civilización Tipo III, fe, fondos y materiales. Tres colonias galácticas con Tipo III sostenido despiertan el Tipo IV y reabren el Umbral a tu dimensión.",
    "semilla universo galaxia colonizar sistemas vecinos tipo iv",{type:"guide-section",section:"modos",label:"Ver galaxia"});
  add("defensa","Universo privado conectable",
    "Decisión confirmada: tu universo es privado —tu semilla, tus civilizaciones y tu historia— y conectable: cuando exista la versión con servidor podrás descubrir universos de otros exiliados, visitarlos, comerciar o luchar, sin compartir mundo con nadie. El servidor guardará el estado oficial y simulará la evolución aunque cierres el navegador; esta versión estática todavía no lo tiene y no simula jugadores falsos. En Opciones → Tu universo decides si aceptas conexiones o sellas tu universo. La regla anti-trampa ya está puesta: Creativo vive sellado y nada suyo entra a los demás modos ni a ningún universo conectado.",
    "universo privado conectable multijugador servidor otros jugadores visitar comerciar luchar sellado",{type:"guide-section",section:"modos",label:"Ver tu universo"});
  add("inicio","Tiempo acelerado configurable",
    "El tiempo de tu universo es acelerado y tú eliges el ritmo en Opciones → Tu universo: Sin avance, Tranquilo (1 minuto real = 6 horas simuladas), Recomendado (1 minuto real = 1 día simulado; un día sin entrar ≈ 3,9 años y 15 días ≈ 59 años) o Acelerado (1 minuto real = 7 días simulados), con tope de 120 años por regreso. Al importar tu partida descargada, el tiempo real transcurrido se convierte a ese ritmo, tu mundo amanece avanzado y Nara te deja el Informe del universo en Reportes. Con el servidor, este mismo ritmo mandará sin descargar nada.",
    "tiempo acelerado ritmo velocidad años simulados informe del universo volver ausencia",null);
  add("inicio","Guardado de la partida",
    "La partida hace instantánea automática de sesión cada 5 minutos y puedes descargar e importar un archivo de guardado. Para seguir días después, descarga tu partida y vuelve a importarla: al volver, tu universo avanza según el ritmo de tiempo que elegiste. El guardado persistente automático al cerrar, con el servidor manteniendo vivo tu universo, es la siguiente fase.",
    "guardar cargar partida sesión archivo",null);
  if(typeof TOOLS!=="undefined"&&typeof toolUnlocked==="function"){
    add("poderes","Tus 3 habilidades iniciales y cómo despierta el resto",
      "Empiezas con solo 3 habilidades: Elevar tierra y Hundir (Terreno) y Sembrar vida (Vida). Explorar es tu mirada, no una habilidad. El resto se desbloquea al avanzar: al moldear despiertan Suavizar, Crear río, Crear lago y Secar cauce (tu agua dulce, dibujada por ti y con nombre propio); con la vida arraigada, Pintar bosque y Pradera; al despertar el planeta (7% verde o 6% de océano vivo), Crear animales —eliges tú la especie en el selector: gallinas, patos, vacas, ovejas…—, Lluvia y Aplanar; con 8 animales, Crear tribu, Bendición y Cordillera; con 15 habitantes, Fundar ciudad, Tormenta e Incendio; y las ciudades y la tecnología despiertan clima, desastres y civilización hasta la Era de hielo y la Lluvia de meteoros. Cada candado muestra su condición y tu progreso, y lo desbloqueado es tuyo para siempre en ese mundo. Llevas "+
      unlockedPowerCount()+" de "+TOOLS.length+" habilidades despiertas"+
      ((typeof isCreative==="function"&&isCreative())?" (en Creativo, todas).":"."),
      "habilidades iniciales desbloquear candado progresion poderes tres",
      {type:"tool",tool:"seed",label:"Sembrar vida"});
  }
  if(typeof TOOLS!=="undefined"){
    var catAdvice={terreno:"Pinta con calma y mira las costas: el terreno manda sobre ríos, ciudades y clima.",
      vida:"La vida que creas evoluciona sola y despacio; tu fe acelera, pero no reemplaza el tiempo.",
      clima:"El clima afecta rutinas, cosechas, incendios y tormentas. Úsalo como herramienta, no solo como castigo.",
      desastres:"Los desastres dejan cráteres, ruinas e historias. Avisa a tu civilización invirtiendo en bomberos y hospitales.",
      civilizacion:"Las ciudades crecen con comida, servicios y líderes. Nara te dirá qué sector reforzar."};
    TOOLS.forEach(function(tool){
      var unlocked=typeof toolUnlocked!=="function"||toolUnlocked(tool.id);
      var info=unlocked?null:powerUnlockInfo(tool.id);
      add("poderes",tool.name+" · "+tool.cost+" fe"+(tool.cont?"/s":"")+
          (unlocked?"":" · 🔒 bloqueada"),
        tool.desc+(unlocked
          ? " Consejo: "+(catAdvice[tool.cat]||"Úsalo mirando primero el informe de Nara.")
          : " Se desbloquea así: "+info.need+(info.progress?". "+info.progress+".":".")),
        "poder herramienta "+tool.name.toLowerCase()+(unlocked?"":" bloqueada desbloquear"),
        {type:"tool",tool:tool.id,
         label:unlocked?"Usar "+tool.name:"🔒 "+tool.name+": "+info.short});
    });
  }
  return entries;
}
function codexActionButton(action){
  if(!action) return "";
  var attrs="";
  if(action.tool) attrs+=' data-tool="'+escapeGuideHtml(action.tool)+'"';
  if(action.pane) attrs+=' data-pane="'+escapeGuideHtml(action.pane)+'"';
  if(action.section) attrs+=' data-section="'+escapeGuideHtml(action.section)+'"';
  if(action.sector) attrs+=' data-sector="'+escapeGuideHtml(action.sector)+'"';
  return '<div class="guide-actions"><button type="button" class="guide-btn-action" data-guide-action="'+
    escapeGuideHtml(action.type)+'"'+attrs+">"+escapeGuideHtml(action.label||"Abrir")+"</button></div>";
}


/* ---------- Vista previa y render de la Guía ---------- */
function speciesPreviewSvg(design,first){
  var d=design||guideState.customDraft;
  var f=first||guideState.firstDesign;
  var skin=d.skin,hair=d.hair,accent=d.accent,cloth=d.cloth;
  var aura=f?f.aura:accent;
  var tall=clamp(d.height,0.68,1.35);
  var wide=clamp(d.build,0.65,1.45);
  var headR=d.form==="cristalino"?20:d.form==="robotico"?19:18;
  var glow=d.glow||f;
  var ears="";
  if(d.ears>0.28&&d.ears<=0.62) ears='<path d="M82 58 L58 38 L78 78 Z" fill="'+skin+'"/><path d="M118 58 L142 38 L122 78 Z" fill="'+skin+'"/>';
  else if(d.ears>0.62&&d.form!=="insectoide") ears='<ellipse cx="76" cy="62" rx="16" ry="24" fill="'+skin+'"/><ellipse cx="124" cy="62" rx="16" ry="24" fill="'+skin+'"/>';
  else if(d.ears>0.62) ears='<path d="M88 42 Q76 16 62 12" stroke="'+accent+'" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M112 42 Q124 16 138 12" stroke="'+accent+'" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="62" cy="12" r="7" fill="'+accent+'"/><circle cx="138" cy="12" r="7" fill="'+accent+'"/>';
  var crest="";
  if(d.crest>0.35&&d.crest<=0.72&&d.form!=="aviar") crest='<path d="M100 18 L122 48 L100 42 L78 48 Z" fill="'+accent+'"/>';
  else if(d.crest>0.72&&d.form==="reptiliano") crest='<path d="M82 40 Q64 18 52 24 Q70 48 84 52 Z" fill="'+accent+'"/><path d="M118 40 Q136 18 148 24 Q130 48 116 52 Z" fill="'+accent+'"/>';
  else if(d.crest>0.72) crest='<path d="M76 38 L86 16 L100 34 L114 16 L124 38 L118 48 L82 48 Z" fill="#ffd166"/>';
  else if(d.crest>0.35) crest='<path d="M100 14 Q124 34 116 52 Q100 42 84 52 Q76 34 100 14Z" fill="'+accent+'"/>';
  var wings=d.wings?'<path d="M72 104 Q22 72 18 126 Q48 126 72 140Z" fill="'+accent+'" opacity=".82"/><path d="M128 104 Q178 72 182 126 Q152 126 128 140Z" fill="'+accent+'" opacity=".82"/>':"";
  var tail=d.tail>0.15?'<path d="M126 166 Q170 178 164 214" stroke="'+accent+'" stroke-width="'+Math.round(5+d.tail*9)+'" fill="none" stroke-linecap="round"/>':"";
  var pattern="";
  if(d.pattern==="rayas") pattern='<path d="M72 122 H128 M70 142 H130" stroke="'+accent+'" stroke-width="7" opacity=".85"/>';
  else if(d.pattern==="luminoso"||d.pattern==="cristal") pattern='<circle cx="84" cy="124" r="5" fill="'+accent+'"/><circle cx="112" cy="140" r="6" fill="'+accent+'"/><circle cx="94" cy="158" r="4" fill="'+accent+'"/>';
  else if(d.pattern==="circuitos"||d.pattern==="mareas") pattern='<path d="M84 116 L96 132 L84 148 M116 116 L104 132 L116 148" stroke="'+accent+'" stroke-width="5" fill="none"/>';
  else if(d.pattern==="escamas"||d.pattern==="plumas") pattern='<path d="M72 126 Q86 116 100 126 Q114 116 128 126 M72 146 Q86 136 100 146 Q114 136 128 146" stroke="'+accent+'" stroke-width="4" fill="none" opacity=".8"/>';
  var formExtra="";
  if(d.form==="aviar") formExtra='<path d="M92 70 L108 70 L100 86Z" fill="#ffb703"/>';
  else if(d.form==="insectoide") formExtra='<circle cx="88" cy="62" r="8" fill="#101828"/><circle cx="112" cy="62" r="8" fill="#101828"/>';
  else if(d.form==="cristalino") formExtra='<path d="M100 28 L122 62 L100 96 L78 62Z" fill="'+accent+'" opacity=".38"/>';
  else if(d.form==="robotico") formExtra='<rect x="78" y="44" width="44" height="36" rx="9" fill="none" stroke="'+accent+'" stroke-width="4"/>';
  else if(d.form==="acuatico") formExtra='<path d="M76 78 Q100 96 124 78" stroke="'+accent+'" stroke-width="5" fill="none"/>';
  else if(d.form==="reptiliano") formExtra='<path d="M82 78 Q100 88 118 78" stroke="#243b2a" stroke-width="4" fill="none"/>';
  return '<svg viewBox="0 0 200 240" role="img" aria-label="Vista previa de '+escapeGuideHtml(d.name)+'">'+
    '<defs><radialGradient id="guideAura"><stop offset="0%" stop-color="'+aura+'" stop-opacity=".55"/><stop offset="100%" stop-color="'+aura+'" stop-opacity="0"/></radialGradient></defs>'+
    (glow?'<circle cx="100" cy="118" r="92" fill="url(#guideAura)"/>':"")+
    wings+tail+ears+
    '<g transform="translate(100 238) scale('+wide.toFixed(2)+' '+tall.toFixed(2)+') translate(-100 -238)">'+
    '<path d="M84 176 L78 232 M116 176 L122 232" stroke="'+cloth+'" stroke-width="17" stroke-linecap="round"/>'+
    '<path d="M68 112 Q100 92 132 112 L124 182 Q100 194 76 182Z" fill="'+cloth+'"/>'+
    '<path d="M70 118 L42 158 M130 118 L158 158" stroke="'+skin+'" stroke-width="15" stroke-linecap="round"/>'+
    pattern+
    '<circle cx="100" cy="62" r="'+headR+'" fill="'+skin+'"/>'+
    '<path d="M80 54 Q100 28 120 54 Q112 42 100 44 Q88 42 80 54Z" fill="'+hair+'"/>'+
    crest+formExtra+
    '<circle cx="92" cy="62" r="3.2" fill="#101828"/><circle cx="108" cy="62" r="3.2" fill="#101828"/>'+
    '<path d="M92 76 Q100 82 108 76" stroke="#101828" stroke-width="3" fill="none" stroke-linecap="round"/>'+
    '<circle cx="100" cy="128" r="10" fill="'+accent+'"/>'+
    "</g></svg>";
}
function guideActionAttrs(action){
  if(!action) return "";
  var attrs=' data-guide-action="'+escapeGuideHtml(action.type)+'"';
  if(action.tool) attrs+=' data-tool="'+escapeGuideHtml(action.tool)+'"';
  if(action.pane) attrs+=' data-pane="'+escapeGuideHtml(action.pane)+'"';
  if(action.section) attrs+=' data-section="'+escapeGuideHtml(action.section)+'"';
  if(action.sector) attrs+=' data-sector="'+escapeGuideHtml(action.sector)+'"';
  return attrs;
}
function renderGuide(force){
  var host=$("guideContent"), reportsHost=$("reportsContent");
  if(!host&&!reportsHost) return;
  ensureGuideState(); ensureQuests();
  var ctx=guideHomeContext();
  var steps=guideSteps();
  var doneCount=steps.filter(function(s){return s.done;}).length;
  var next=nextGuideStep();
  var sectors=computeSectors(ctx);
  var weak=sectors[0];
  var report=guideState.lastReport;
  var draft=guideState.customDraft;
  var applied=guideState.custom.applied?guideState.custom:null;
  var essenceUsed=speciesEssenceUsed(draft); var essence={used:essenceUsed,max:12,remaining:Math.max(0,12-essenceUsed),over:essenceUsed>12};
  var first=firstEntity();
  var firstDraft=guideState.firstDesign;
  var locked=guideObserverLocked()||!guideOnHomePlanet();
  /* Sectores = Civilización: sin primera ciudad duermen, igual que
     Fundar ciudad; en Creativo están despiertos solo allí. */
  var sectorProgLocked=!locked&&ctx.cities<1&&
    !(typeof isCreative==="function"&&isCreative());
  /* Guía y Reportes se renderizan juntos pero viven separados:
     Guía = tareas y creación; Reportes = Nara, mensajes y sectores. */
  var modesHtml=renderModesSection();
  var tasksHtml="",naraHtml="",sectoresHtml="",tallerHtml="",primeroHtml="",codiceHtml="";
  var html="";
  var soloGuide=(typeof isSolo==="function"&&isSolo());
  tasksHtml+='<section class="guide-hero" id="guide-senda"><div class="guide-hero-top"><div>'+
     '<h3>'+(soloGuide?"Tareas opcionales · Crear vida":"Lista de tareas · Crear vida")+'</h3><p>'+doneCount+" de "+steps.length+
    (soloGuide?
      " tareas. En Solitario no hay capítulos ni obligación: esta lista solo sugiere un orden —primero te creas a ti, eliges tu apariencia y luego despiertas el mundo— y cada tarea paga fe una vez si la haces.":
      " tareas. La Senda del Primer Amanecer: primero te creas a ti, eliges tu apariencia y luego despiertas el mundo. Sin prisa: cada tarea paga fe una vez.")+"</p></div>"+
    '<div class="guide-progress-ring" style="--pct:'+Math.round(doneCount/steps.length*100)+'%">'+
    Math.round(doneCount/steps.length*100)+"%</div></div>"+
    '<div class="guide-progress"><span style="width:'+Math.round(doneCount/steps.length*100)+'%"></span></div>';
  if(next){
    tasksHtml+='<div class="guide-next"><strong>'+(soloGuide?"Sugerencia, sin obligación: ":"Siguiente tarea: ")+escapeGuideHtml(next.title)+
      '</strong><p>'+escapeGuideHtml(next.desc)+' Recompensa: +'+next.reward+' fe.</p>'+
      '<div class="guide-actions"><button type="button" class="guide-btn-action primary"'+
      guideActionAttrs(next.action)+">"+escapeGuideHtml(next.action.label)+"</button>"+
      '<button type="button" class="guide-btn-action" data-guide-action="open-reports">Ver Reportes de Nara</button>'+
      '<button type="button" class="guide-btn-action amber" data-guide-action="pane" data-pane="objetivos">'+
      (soloGuide?"Ver árbol de tecnología":"Capítulos y tecnología")+'</button></div></div>';
  }else{
    tasksHtml+='<div class="guide-next"><strong>Lista completa</strong><p>Tu mundo ya tiene historia. Ahora toca constancia: sectores, colonias, defensa, linaje de El Primero y el camino larguísimo al Tipo IV, pasando por el I, el II y el III.</p></div>';
  }
  tasksHtml+='<div class="guide-steps">'+steps.map(function(step,index){
    return '<div class="guide-step '+(step.done?"done":next&&step.id===next.id?"current":"")+'">'+
      '<span class="guide-step-check" aria-hidden="true">'+(step.done?"✓":index+1)+"</span><div><strong>"+
      escapeGuideHtml(step.title)+"</strong><p>"+escapeGuideHtml(step.desc)+"</p></div>"+
      '<div class="guide-step-side"><span class="guide-reward-pill">'+
      (step.done?"Hecho · +"+step.reward+" fe":"+"+step.reward+" fe")+"</span>"+
      (step.done?"":'<button type="button" class="guide-btn-action"'+guideActionAttrs(step.action)+">"+
      escapeGuideHtml(step.action.label)+"</button>")+"</div></div>";
  }).join("")+"</div></section>";

  naraHtml+='<section class="guide-card" id="guide-nara"><div class="guide-advisor-head">'+
    '<div class="guide-orb" aria-hidden="true"></div><div><h3>Informe de Nara, la Voz del Umbral</h3>'+
    "<p>Tu consejera permanente. Vigila "+escapeGuideHtml(guideHomeName())+
    ", te manda mensajes y te dice en qué sector invertir antes de que sea crisis.</p></div></div>";
  if(report){
    naraHtml+='<div class="guide-report"><strong>'+escapeGuideHtml(report.title)+"</strong><p>"+
      escapeGuideHtml(report.intro)+" "+escapeGuideHtml(report.summary)+"</p><p><strong>Riesgo:</strong> "+
      escapeGuideHtml(report.risk)+"</p><p><strong>Oportunidad:</strong> "+
      escapeGuideHtml(report.opportunity)+"</p><p><strong>Recomendación:</strong> invertir en "+
      escapeGuideHtml(report.recommendedName)+" ("+report.weakestScore+"/100).</p></div>";
  }else{
    naraHtml+='<div class="guide-report"><strong>Primer informe pendiente</strong><p>Pídeme un informe y revisaré población, comida, hospitales, escuelas, policía, bomberos, tecnología, fondos, fe y amenaza para decirte qué sector necesita inversión.</p></div>';
  }
  naraHtml+='<div class="guide-actions">'+
    '<button type="button" class="guide-btn-action primary" data-guide-action="report">Pedir reporte ahora</button>'+
    '<button type="button" class="guide-btn-action amber" data-guide-action="invest" data-sector="'+weak.id+'"'+
    ((locked||sectorProgLocked)?" disabled":"")+">"+
    (sectorProgLocked?"🔒 Invertir despierta con tu primera ciudad":"Invertir en "+escapeGuideHtml(weak.name))+"</button>"+
    '<button type="button" class="guide-btn-action" data-guide-action="mark-read">Marcar mensajes leídos</button></div>';
  naraHtml+='<div class="guide-form-grid" style="margin-top:12px">'+
    '<label class="guide-field">Tono de Nara<select data-guide-setting="advisorTone">'+
    ["calida","directa","epica"].map(function(v){
      return '<option value="'+v+'"'+(guideState.advisorTone===v?" selected":"")+">"+
        (v==="calida"?"Cálida":v==="directa"?"Directa":"Épica")+"</option>";
    }).join("")+"</select></label>"+
    '<label class="guide-field">Informes automáticos<select data-guide-setting="reportEvery">'+
    [[0,"Solo manual"],[180,"Cada 3 min"],[300,"Cada 5 min"],[600,"Cada 10 min"]].map(function(pair){
      return '<option value="'+pair[0]+'"'+(guideState.reportEvery===pair[0]?" selected":"")+">"+pair[1]+"</option>";
    }).join("")+"</select></label>"+
    '<label class="guide-field">Mensajes<select data-guide-setting="advisorMuted">'+
    '<option value="0"'+(!guideState.advisorMuted?" selected":"")+">Activos</option>"+
    '<option value="1"'+(guideState.advisorMuted?" selected":"")+">Silenciados</option></select></label></div>";
  if(guideState.dilemma){
    naraHtml+='<div class="guide-dilemma"><strong>Decisión: '+escapeGuideHtml(guideState.dilemma.title)+
      "</strong><p>"+escapeGuideHtml(guideState.dilemma.body)+"</p>"+
      guideState.dilemma.choices.map(function(c,i){
        return '<button type="button" class="guide-choice" data-guide-action="dilemma" data-index="'+i+'"><strong>'+
          escapeGuideHtml(c.label)+"</strong><span>"+escapeGuideHtml(c.desc)+"</span></button>";
      }).join("")+"</div>";
  }
  naraHtml+='<h3 style="margin-top:16px">'+(soloGuide?"Encargos opcionales de Nara":"Encargos de Nara")+'</h3><div class="guide-quests">'+
    guideState.quests.map(function(q){
      return '<div class="guide-quest"><strong>'+escapeGuideHtml(q.title)+"</strong><p>"+
        escapeGuideHtml(q.desc)+"</p><span class=\"guide-pill\">Recompensa +"+q.reward+" fe</span>"+
        (q.sector?'<div class="guide-actions"><button type="button" class="guide-btn-action amber" data-guide-action="invest" data-sector="'+q.sector+'">Invertir ahora</button></div>':"")+
        "</div>";
    }).join("")+"</div>";
  naraHtml+='<h3 style="margin-top:16px">Mensajes y consejos</h3><div class="guide-messages">'+
    (guideState.messages.length?guideState.messages.map(function(m){
      return '<article class="guide-message '+(m.unread?"unread":"")+" "+escapeGuideHtml(m.kind)+'">'+
        "<strong>"+escapeGuideHtml(m.title)+"</strong><p>"+escapeGuideHtml(m.body)+"</p>"+
        '<div class="guide-message-meta">Año '+m.year+" · "+(m.unread?"Nuevo":"Leído")+"</div>"+
        (m.action?'<div class="guide-actions"><button type="button" class="guide-btn-action"'+
          guideActionAttrs(m.action)+">"+escapeGuideHtml(m.action.label||"Ver")+"</button></div>":"")+
        "</article>";
    }).join(""):'<p class="guide-empty">Aún no hay mensajes. Nara escribirá aquí cuando nazca vida, una ciudad, un riesgo o una oportunidad.</p>')+
    "</div></section>";

  sectoresHtml+='<section class="guide-card" id="guide-sectores"><h3>Sectores e inversión</h3>'+
    "<p>Cada puntuación sale de datos reales de "+escapeGuideHtml(guideHomeName())+
    (ctx.estimated?" (estimados desde el sistema mientras observas otro mundo)":"")+
    ". Invertir sube el nivel, pone obras en marcha y deja efectos pasivos.</p>"+
    (locked?'<div class="guide-lock">Estás fuera de tu planeta: puedes leer informes, pero invertir o rediseñar seres solo ocurre en tu mundo; el botón TÚ te devuelve a El Primero. <button type="button" class="guide-btn-action primary" data-guide-action="go-home">Volver a mi planeta</button></div>':
     sectorProgLocked?'<div class="guide-lock">🔒 Los sectores duermen con tu resonancia: invertir en hospitales, escuelas, policía, bomberos y demás servicios despierta con tu primera ciudad. Fundar ciudad se abre con 15 habitantes.</div>':"")+
    '<div class="guide-sectors">'+sectors.map(function(s){
      var statusClass=s.score>=78?"good":s.score>=60?"ok":s.score>=42?"warn":"bad";
      return '<article class="guide-sector"><div class="guide-sector-top"><div><strong>'+
        escapeGuideHtml(s.name)+'</strong><div class="guide-sector-meta">Nivel '+s.level+" · "+s.status+"</div></div>"+
        '<div class="guide-sector-score">'+s.score+"</div></div>"+
        '<div class="guide-meter '+statusClass+'"><span style="width:'+s.score+'%"></span></div>'+
        "<p>"+escapeGuideHtml(s.desc)+"</p><p><strong>Evidencia:</strong> "+escapeGuideHtml(s.evidence)+"</p>"+
        '<div class="guide-actions"><button type="button" class="guide-btn-action '+(s.id===weak.id&&!sectorProgLocked?"amber":"")+
        '" data-guide-action="invest" data-sector="'+s.id+'"'+((locked||sectorProgLocked)?" disabled":"")+">"+
        (sectorProgLocked?"🔒 Funda tu primera ciudad":"Invertir · "+escapeGuideHtml(sectorCostText(s)))+
        "</button></div></article>";
    }).join("")+"</div>"+
    '<div class="guide-actions"><button type="button" class="guide-btn-action" data-guide-action="colonists"'+
    ((locked||sectorProgLocked)?" disabled":"")+">"+
    (sectorProgLocked?"🔒 Enviar colonos despierta con tu primera ciudad":"Enviar colonos · 26 fe")+"</button>"+
    '<button type="button" class="guide-btn-action" data-guide-action="system">Defensa, expertos y minería</button></div></section>';

  var formOptions=Object.keys(SPECIES_FORMS).map(function(id){
    return '<option value="'+id+'"'+(draft.form===id?" selected":"")+">"+SPECIES_FORMS[id].label+"</option>";
  }).join("");
  var patternOptions=[["liso","Liso"],["rayas","Rayas"],["escamas","Escamas"],["plumas","Plumas"],["luminoso","Luminoso"],["cristal","Cristal"],["mareas","Mareas"],["circuitos","Circuitos"]].map(function(p){
    return '<option value="'+p[0]+'"'+(draft.pattern===p[0]?" selected":"")+">"+p[1]+"</option>";
  }).join("");
  var temperamentOptions=[["equilibrado","Equilibrado"],["curioso","Curioso"],["pacifico","Pacífico"],["valiente","Valiente"],["sabio","Sabio"],["festivo","Festivo"],["estoico","Estoico"]].map(function(p){
    return '<option value="'+p[0]+'"'+(draft.temperament===p[0]?" selected":"")+">"+p[1]+"</option>";
  }).join("");
  tallerHtml+='<section class="guide-card" id="guide-taller"><h3>2 · Elige tu apariencia</h3>'+
    "<p>El Taller de especies: crea seres humanos o alienígenas con rasgos únicos. Mientras seas el único ser en el planeta es gratis; cuando exista otra vida cuesta fe y actualiza a los seres actuales y futuros.</p>"+
    '<div class="guide-creator"><div class="guide-preview" id="speciesPreview">'+speciesPreviewSvg(draft,null)+
    '<strong id="speciesPreviewName">'+escapeGuideHtml(draft.name)+"</strong>"+
    '<span id="speciesPreviewSummary">'+escapeGuideHtml(speciesDesignSummary(draft))+"</span></div>"+
    '<div><div class="guide-form-grid">'+
    '<label class="guide-field">Nombre de la especie<input data-species-field="name" maxlength="42" value="'+escapeGuideHtml(draft.name)+'"></label>'+
    '<label class="guide-field">Forma<select data-species-field="form">'+formOptions+"</select></label>"+
    '<label class="guide-field">Temperamento<select data-species-field="temperament">'+temperamentOptions+"</select></label>"+
    '<label class="guide-field">Clima favorito · frío ↔ cálido <span data-species-value="climate">'+Math.round(draft.climate*100)+'%</span><input type="range" min="0" max="100" data-species-field="climate" value="'+Math.round(draft.climate*100)+'"></label>'+
    '<label class="guide-field">Piel / cuerpo<input type="color" data-species-field="skin" value="'+draft.skin+'"></label>'+
    '<label class="guide-field">Pelo / cresta<input type="color" data-species-field="hair" value="'+draft.hair+'"></label>'+
    '<label class="guide-field">Color distintivo<input type="color" data-species-field="accent" value="'+draft.accent+'"></label>'+
    '<label class="guide-field">Ropa / caparazón<input type="color" data-species-field="cloth" value="'+draft.cloth+'"></label>'+
    '<label class="guide-field">Orejas / antenas <span data-species-value="ears">'+Math.round(draft.ears*100)+'%</span><input type="range" min="0" max="100" data-species-field="ears" value="'+Math.round(draft.ears*100)+'"></label>'+
    '<label class="guide-field">Cresta / cuernos <span data-species-value="crest">'+Math.round(draft.crest*100)+'%</span><input type="range" min="0" max="100" data-species-field="crest" value="'+Math.round(draft.crest*100)+'"></label>'+
    '<label class="guide-field">Cola <span data-species-value="tail">'+Math.round(draft.tail*100)+'%</span><input type="range" min="0" max="100" data-species-field="tail" value="'+Math.round(draft.tail*100)+'"></label>'+
    '<label class="guide-field">Patrón<select data-species-field="pattern">'+patternOptions+"</select></label>"+
    '<label class="guide-field">Altura <span data-species-value="height">'+Math.round(draft.height*100)+'%</span><input type="range" min="65" max="135" data-species-field="height" value="'+Math.round(draft.height*100)+'"></label>'+
    '<label class="guide-field">Complexión <span data-species-value="build">'+Math.round(draft.build*100)+'%</span><input type="range" min="60" max="150" data-species-field="build" value="'+Math.round(draft.build*100)+'"></label>'+
    '<label class="guide-check"><input type="checkbox" data-species-field="wings"'+(draft.wings?" checked":"")+"> Alas (+2 esencia)</label>"+
    '<label class="guide-check"><input type="checkbox" data-species-field="glow"'+(draft.glow?" checked":"")+"> Brillo vivo (+1 esencia)</label>"+
    "</div>"+
    '<div class="guide-essence '+(essence.over?"over":"")+'" id="speciesEssence"><strong>Esencia: '+
    essence.used+" / "+essence.max+"</strong><span>"+
    (essence.over?"Te pasaste: baja rasgos, dones o adornos.":"Te quedan "+essence.remaining+" puntos. Nadie puede ser perfecto en todo.")+
    "</span></div>"+
    '<div class="guide-traits">'+Object.keys(TRAIT_LABELS).map(function(id){
      return '<label class="guide-trait"><span><strong>'+TRAIT_LABELS[id]+
        '</strong><small>'+TRAIT_DESCS[id]+'</small></span>'+
        '<input type="range" min="-2" max="2" step="1" data-species-trait="'+id+'" value="'+draft.traits[id]+'">'+
        '<output data-trait-output="'+id+'">'+(draft.traits[id]>0?"+"+draft.traits[id]:draft.traits[id])+"</output></label>";
    }).join("")+"</div>"+
    '<h3 style="margin-top:14px">Dones especiales (máximo 2)</h3><div class="guide-abilities">'+
    Object.keys(SPECIES_ABILITIES).map(function(id){
      var on=draft.abilities.indexOf(id)>=0;
      return '<button type="button" class="guide-ability '+(on?"on":"")+'" data-guide-action="ability" data-ability="'+id+'"><strong>'+
        SPECIES_ABILITIES[id].label+"</strong><span>"+SPECIES_ABILITIES[id].desc+"</span></button>";
    }).join("")+"</div>"+
    '<div class="guide-actions"><button type="button" class="guide-btn-action primary" data-guide-action="apply-species"'+
    (locked||essence.over?" disabled":"")+">Usar esta apariencia"+(animals.length||otherHumansCount()?" · 28 fe":" · gratis")+"</button>"+
    '<button type="button" class="guide-btn-action" data-guide-action="random-species">Sorpréndeme</button></div>'+
    '<div class="guide-presets">'+Object.keys(SPECIES_PRESETS).map(function(id){
      return '<button type="button" data-guide-action="preset" data-preset="'+id+'">'+escapeGuideHtml(SPECIES_PRESETS[id].name)+"</button>";
    }).join("")+"</div>"+
    (applied?'<p style="margin-top:10px"><strong>Especie aplicada:</strong> '+escapeGuideHtml(applied.name)+
      " · "+escapeGuideHtml(speciesDesignSummary(applied))+"</p>":"")+
    "</div></div></section>";

  var descendant=firstDescendantCandidate();
  primeroHtml+='<section class="guide-card" id="guide-primero"><h3>1 · Créate a ti: El Primero, tu mini tú</h3>'+
    "<p>Antes que cualquier otro ser, tú ya estás en el planeta: te materializas solo, sin coste, y siempre señalado con tu aura —haz de luz, etiqueta TÚ, marca en el minimapa y botón de localización (tecla Y)—. Diseña tu nombre, arquetipo, don y aura y elige tu apariencia en el Taller. <strong>Eres inmortal</strong>: no envejeces ni puedes morir. Trabajarás, formarás familia y dejarás un linaje, y las civilizaciones te respetarán: tu pueblo te coronará <strong>Rey eterno</strong> y las demás naciones te levantarán <strong>altares</strong> donde adorarte. Sientes <strong>hambre y sed</strong> como tu gente —no te matan, pero te pesan—: si una ciudad te reconoce, su gente te trae ofrendas; si aún no te identifican, te suples tú mismo recolectando y buscando agua.</p>"+
    '<div class="guide-first"><div class="guide-preview" id="firstPreview">'+speciesPreviewSvg(draft,firstDraft)+
    '<strong>'+escapeGuideHtml(firstDraft.name)+"</strong><span>"+escapeGuideHtml(firstDraft.epithet)+"</span></div><div>";
  if(first){
    primeroHtml+='<div class="guide-report"><strong>'+escapeGuideHtml(first.name)+", "+
      escapeGuideHtml(firstDraft.epithet)+"</strong><p>Encarnación "+
      guideState.first.incarnations+" · "+escapeGuideHtml(FIRST_ARCHETYPES[firstDraft.archetype].label)+
      " · Don: "+escapeGuideHtml(SPECIES_ABILITIES[firstDraft.gift].label)+
      " · Inmortal · edad aparente "+Math.floor(first.age)+" · "+Math.floor(first.yearsLived||0)+" años vividos · "+escapeGuideHtml(first.state)+
      " · Hijos "+guideState.first.children+" · Descendientes vivos "+guideState.first.descendants+
      " · Generaciones "+guideState.first.maxGeneration+" · Legado "+guideState.legacyPoints+" puntos.</p></div>"+
      (function(){var v=firstVenerationSummary();return '<p class="guide-empty">'+
        (v.crowns.length?"👑 Rey eterno de los "+escapeGuideHtml(v.crowns.join(", "))+". ":"Todavía sin corona: tu pueblo te coronará cuando su veneración crezca. ")+
        (v.altars?v.altars+" altar(es) en tu honor. ":"")+
        (v.venerating.length?"Te veneran: "+escapeGuideHtml(v.venerating.join(", "))+".":"Las civilizaciones aún están aprendiendo a venerarte.")+"</p>";})()+
      (typeof firstNeedsState==="function"?(function(){
        var ns=firstNeedsState(first);
        function bar(label,val){
          return '<div class="first-need"><span>'+label+'</span>'+
            '<span class="first-need-bar" aria-hidden="true"><i style="width:'+
            Math.round(Math.min(100,val))+'%"'+(val>68?' class="urgent"':"")+'></i></span>'+
            '<strong>'+Math.round(val)+'%</strong></div>';
        }
        return '<div class="first-needs" aria-label="Hambre, sed y reconocimiento de El Primero">'+
          bar("Hambre",ns.hunger)+bar("Sed",ns.thirst)+
          '<p>'+escapeGuideHtml(ns.label)+
          (ns.urgent?' <strong>Te pesa: caminas más lento hasta suplirte. No puedes morir de hambre ni de sed.</strong>':"")+
          '</p><div class="guide-actions">'+
          '<button type="button" class="guide-btn-action" data-guide-action="first-forage">Buscar comida yo mismo</button>'+
          '<button type="button" class="guide-btn-action" data-guide-action="first-water">Buscar agua yo mismo</button>'+
          '<button type="button" class="guide-btn-action'+(ns.offer?" primary":"")+'" data-guide-action="first-offerings"'+
          (ns.offer?"":" disabled title=\"Ninguna ciudad cercana te identifica todavía\"")+
          '>Ir a donde me reconocen</button></div></div>';
      })():"")+
      '<div class="guide-actions"><button type="button" class="guide-btn-action primary" data-guide-action="follow-first">Localizarme · seguir a El Primero</button></div>'+
      '<p class="guide-empty">Siempre señalado con tu aura: haz de luz en el planeta, etiqueta TÚ que te sigue (flecha al borde si estás al otro lado), marca dorada en el minimapa y botón fijo de localización. Tecla Y desde cualquier vista.</p>';
  }else if(guideState.first.created){
    primeroHtml+='<div class="guide-report"><strong>El Primero está regresando.</strong><p>No puede morir: si falta en el planeta, vuelve solo y sin coste. Hijos registrados: '+
      guideState.first.children+
      " · Descendientes vivos: "+guideState.first.descendants+
      " · Legado: "+guideState.legacyPoints+" puntos.</p></div>"+
      '<div class="guide-actions"><button type="button" class="guide-btn-action primary" data-guide-action="create-first"'+(locked?" disabled":"")+">Regresar ahora · gratis</button></div>";
  }
  primeroHtml+='<div class="guide-form-grid">'+
    '<label class="guide-field">Nombre<input data-first-field="name" maxlength="34" value="'+escapeGuideHtml(firstDraft.name)+'"></label>'+
    '<label class="guide-field">Epíteto<input data-first-field="epithet" maxlength="54" value="'+escapeGuideHtml(firstDraft.epithet)+'"></label>'+
    '<label class="guide-field">Arquetipo<select data-first-field="archetype">'+
    Object.keys(FIRST_ARCHETYPES).map(function(id){
      return '<option value="'+id+'"'+(firstDraft.archetype===id?" selected":"")+">"+FIRST_ARCHETYPES[id].label+"</option>";
    }).join("")+"</select></label>"+
    '<label class="guide-field">Don<select data-first-field="gift">'+
    Object.keys(SPECIES_ABILITIES).map(function(id){
      return '<option value="'+id+'"'+(firstDraft.gift===id?" selected":"")+">"+SPECIES_ABILITIES[id].label+"</option>";
    }).join("")+"</select></label>"+
    '<label class="guide-field">Aura<input type="color" data-first-field="aura" value="'+firstDraft.aura+'"></label>'+
    "</div>"+
    '<p style="margin-top:10px">'+escapeGuideHtml(FIRST_ARCHETYPES[firstDraft.archetype].desc)+
    " Don: "+escapeGuideHtml(SPECIES_ABILITIES[firstDraft.gift].desc)+"</p>";
  if(!first&&!guideState.first.created){
    primeroHtml+='<div class="guide-actions">'+
      '<button type="button" class="guide-btn-action '+(guideState.firstDesigned?"":"primary")+'" data-guide-action="save-first-design">'+
      (guideState.firstDesigned?"✓ Tu diseño está guardado":"Este soy yo · guardar mi diseño")+"</button>"+
      (started?'<button type="button" class="guide-btn-action '+(guideState.firstDesigned?"primary":"amber")+'" data-guide-action="create-first"'+
      (locked?" disabled":"")+">Materializarme ahora · gratis</button>":"")+"</div>"+
      (!started?'<p class="guide-empty">Puedes diseñar y guardar tu diseño ahora. Al entrar a tu planeta te materializarás tú primero en ese mundo, solo y señalado, sin coste de fe.</p>':
       locked?'<p class="guide-empty">El Primero solo puede nacer en tu planeta; en mundos ajenos solo observas. El botón TÚ te devuelve a él.</p>':"");
  }
  if(guideState.first.legacy.length){
    primeroHtml+='<h3 style="margin-top:14px">Legado</h3><ul class="guide-legacy">'+
      guideState.first.legacy.map(function(item){return "<li>"+escapeGuideHtml(item)+"</li>";}).join("")+"</ul>";
  }
  primeroHtml+="</div></div></section>";

  var query=(guideState.codexQuery||"").toLowerCase();
  var cat=guideState.codexCat||"todo";
  var entries=codexEntries().filter(function(e){
    return (cat==="todo"||e.cat===cat)&&
      (!query||(e.title+" "+e.body+" "+e.tags).toLowerCase().indexOf(query)>=0);
  });
  codiceHtml+='<section class="guide-card" id="guide-codice"><h3>Códice Vivo</h3>'+
    "<p>El lugar para revisar qué hacer, qué hace cada cosa, costes, consejos, servicios, defensa, colonización y reglas del mundo.</p>"+
    '<div class="guide-codex-tools"><input id="codexSearch" type="search" placeholder="Buscar: hospital, policía, fe, El Primero…" value="'+
    escapeGuideHtml(guideState.codexQuery||"")+'"><div class="guide-codex-cats">'+
    CODEX_CATEGORIES.map(function(c){
      return '<button type="button" class="'+(cat===c.id?"on":"")+'" data-guide-action="codex-cat" data-cat="'+c.id+'">'+c.label+"</button>";
    }).join("")+'</div></div><div id="codexResults">'+renderCodexResults(entries)+"</div></section>";
  if(host) host.innerHTML=renderLoreCanon()+tasksHtml+primeroHtml+tallerHtml+codiceHtml+modesHtml;
  if(reportsHost) reportsHost.innerHTML=naraHtml+sectoresHtml;
  updateGuideBadges();
}
function renderCodexResults(entries){
  if(!entries.length) return '<p class="guide-empty">Nara no encontró eso. Prueba con “hospital”, “fe”, “defensa” o “El Primero”.</p>';
  return '<div class="guide-codex-grid">'+entries.map(function(e){
    var cat=CODEX_CATEGORIES.filter(function(c){return c.id===e.cat;})[0];
    return '<article class="guide-codex-entry"><span class="guide-pill">'+escapeGuideHtml(cat?cat.label:e.cat)+
      "</span><strong>"+escapeGuideHtml(e.title)+"</strong><p>"+escapeGuideHtml(e.body)+"</p>"+
      codexActionButton(e.action)+"</article>";
  }).join("")+"</div>";
}
function updateSpeciesPreview(){
  var draft=guideState.customDraft;
  var essenceUsed=speciesEssenceUsed(draft); var essence={used:essenceUsed,max:12,remaining:Math.max(0,12-essenceUsed),over:essenceUsed>12};
  var preview=$("speciesPreview");
  if(preview){
    preview.innerHTML=speciesPreviewSvg(draft,null)+
      '<strong id="speciesPreviewName">'+escapeGuideHtml(draft.name)+"</strong>"+
      '<span id="speciesPreviewSummary">'+escapeGuideHtml(speciesDesignSummary(draft))+"</span>";
  }
  var box=$("speciesEssence");
  if(box){
    box.className="guide-essence"+(essence.over?" over":"");
    box.innerHTML="<strong>Esencia: "+essence.used+" / "+essence.max+"</strong><span>"+
      (essence.over?"Te pasaste: baja rasgos, dones o adornos.":"Te quedan "+essence.remaining+" puntos. Nadie puede ser perfecto en todo.")+"</span>";
  }
  var apply=document.querySelector('[data-guide-action="apply-species"]');
  if(apply) apply.disabled=essence.over||guideObserverLocked()||!guideOnHomePlanet();
}
function openGuide(section){
  ensureGuideState();
  if(section==="nara"||section==="sectores"){ openReports(section); return; }
  openPanel("guia");
  renderGuide(true);
  updateGuideBadges();
  if(section){
    setTimeout(function(){
      var el=$("guide-"+section);
      if(el) el.scrollIntoView({behavior:"smooth",block:"start"});
    },60);
  }
}
function openReports(section){
  ensureGuideState();
  guideState.messages.forEach(function(m){m.unread=false;}); guideState.unread=0;
  guideDirty=true;
  openPanel("reportes");
  renderGuide(true);
  updateGuideBadges();
  if(section){
    setTimeout(function(){
      var el=$("guide-"+section);
      if(el) el.scrollIntoView({behavior:"smooth",block:"start"});
    },60);
  }
}
function handleGuideAction(action,el){
  ensureGuideState();
  var section=el.getAttribute("data-section");
  var sector=el.getAttribute("data-sector");
  var tool=el.getAttribute("data-tool");
  var pane=el.getAttribute("data-pane");
  if(action==="lore") openLoreCinematic({sound:true,invoker:el});
  else if(action==="mode") switchGameMode(el.getAttribute("data-mode"));
  else if(action==="creative-unlock") creativeUnlockAll();
  else if(action.indexOf("galaxy-")===0) galaxyAction(action,el.getAttribute("data-neighbor"));
  else if(action==="apply-seed"){
    var seedInput=$("universeSeedInput");
    applyUniverseSeed(seedInput?seedInput.value:"");
  }
  else if(action==="copy-seed"){
    var seedCode=currentUniverseSeed();
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(seedCode).then(function(){
        toast("Semilla copiada: "+seedCode);
      },function(){ toast("Tu semilla de universo: "+seedCode); });
    }else toast("Tu semilla de universo: "+seedCode);
  }
  else if(action==="report"){
    generateAdvisorReport("manual",true);
    if(typeof viewMode==="undefined"||viewMode!=="system") openReports("nara");
    else renderGuide(true);
  }
  else if(action==="save-first-design"){
    guideState.firstDesign.name=String(guideState.firstDesign.name||"El Primero").trim().slice(0,36)||"El Primero";
    guideState.firstDesign.epithet=String(guideState.firstDesign.epithet||"el que despertó primero").trim().slice(0,70);
    guideState.firstDesigned=true; guideDirty=true;
    syncFirstDesignToEntity();
    checkGuideSteps();
    toast(firstEntity()?"Este eres tú: "+guideState.firstDesign.name+", "+guideState.firstDesign.epithet+". Tu señal ya lleva tu nombre y tu aura.":
      "Este eres tú: "+guideState.firstDesign.name+", "+guideState.firstDesign.epithet+". Ahora elige tu apariencia.");
    if(typeof refreshStartCard==="function") refreshStartCard();
    sfx.bless(); vibrate(14);
    openGuide("taller");
  }
  else if(action==="invest"&&sector) investSector(sector,true);
  else if(action==="mark-read"){
    guideState.messages.forEach(function(m){m.unread=false;}); guideState.unread=0;
    guideDirty=true; renderGuide(true); updateGuideBadges();
  }
  else if(action==="tool"&&tool){
    if(!started) startGame();
    closePanel();
    var toolDef=toolById(tool);
    if(selectTool(tool,{user:true})){
      if(toolDef) toast(toolDef.name+": "+toolDef.desc);
    }
  }
  else if(action==="pane"&&pane) openPanel(pane);
  else if(action==="guide-section"&&section) openGuide(section);
  else if(action==="open-guide") openGuide();
  else if(action==="open-reports") openReports();
  else if(action==="go-home"){
    var home=homePlanet();
    if(home) visitSysPlanet(home);
    openGuide("sectores");
  }
  else if(action==="start"){
    if(!started) startGame();
    closePanel();
  }
  else if(action==="system"){
    if(typeof SYS!=="undefined"&&SYS) setViewMode("system");
    else if(typeof isStory==="function"&&isStory()&&!started)
      toast("Tu sistema se revelará al caer: elige tu apariencia y materialízate al azar.");
    else toast("Tu sistema solar aparecerá al entrar a tu planeta.");
  }
  else if(action==="colonists") sendColonists(false);
  else if(action==="apply-species") applySpeciesDesign(true);
  else if(action==="random-species"){
    randomizeSpeciesDesign();
    openGuide("taller");
  }
  else if(action==="preset"){
    loadSpeciesPreset(el.getAttribute("data-preset"));
    openGuide("taller");
  }
  else if(action==="ability"){
    var ability=el.getAttribute("data-ability");
    var list=guideState.customDraft.abilities;
    var idx=list.indexOf(ability);
    if(idx>=0) list.splice(idx,1);
    else{
      if(list.length>=2) list.shift();
      list.push(ability);
    }
    guideDirty=true; renderGuide(true); openGuide("taller");
  }
  else if(action==="create-first") createFirst(false);
  else if(action==="reincarnate-first") createFirst(true);
  else if(action==="follow-first") followFirst();
  else if(action==="first-forage"&&typeof firstSupplyAction==="function") firstSupplyAction("comida");
  else if(action==="first-water"&&typeof firstSupplyAction==="function") firstSupplyAction("agua");
  else if(action==="first-offerings"&&typeof firstSupplyAction==="function") firstSupplyAction("ofrendas");
  else if(action==="dilemma") resolveGuideDilemma(parseInt(el.getAttribute("data-index"),10));
  else if(action==="codex-cat"){
    guideState.codexCat=el.getAttribute("data-cat")||"todo";
    guideDirty=true; renderGuide(true); openGuide("codice");
  }
}
function bindGuideEvents(){
  document.addEventListener("click",function(ev){
    var modeBtn=ev.target.closest?ev.target.closest("[data-mode-switch]"):null;
    if(modeBtn){ ensureAudio(); switchGameMode(modeBtn.getAttribute("data-mode-switch")); return; }
    var el=ev.target.closest?ev.target.closest("[data-guide-action]"):null;
    if(!el||el.disabled) return;
    handleGuideAction(el.getAttribute("data-guide-action"),el);
  });
  document.addEventListener("input",function(ev){
    var el=ev.target;
    if(el.id==="codexSearch"){
      guideState.codexQuery=el.value;
      var query=el.value.toLowerCase();
      var cat=guideState.codexCat||"todo";
      var entries=codexEntries().filter(function(e){
        return (cat==="todo"||e.cat===cat)&&
          (!query||(e.title+" "+e.body+" "+e.tags).toLowerCase().indexOf(query)>=0);
      });
      var results=$("codexResults");
      if(results) results.innerHTML=renderCodexResults(entries);
      guideDirty=true;
      return;
    }
    var speciesField=el.getAttribute&&el.getAttribute("data-species-field");
    if(speciesField){
      var draft=guideState.customDraft;
      if(["height","build","ears","crest","tail","climate"].indexOf(speciesField)>=0) draft[speciesField]=parseInt(el.value,10)/100;
      else if(el.type==="checkbox") draft[speciesField]=el.checked;
      else draft[speciesField]=el.value;
      var value=document.querySelector('[data-species-value="'+speciesField+'"]');
      if(value) value.textContent=el.value+"%";
      guideDirty=true; updateSpeciesPreview();
      return;
    }
    var trait=el.getAttribute&&el.getAttribute("data-species-trait");
    if(trait){
      guideState.customDraft.traits[trait]=parseInt(el.value,10);
      var out=document.querySelector('[data-trait-output="'+trait+'"]');
      if(out) out.textContent=parseInt(el.value,10)>0?"+"+el.value:el.value;
      guideDirty=true; updateSpeciesPreview();
      return;
    }
    var firstField=el.getAttribute&&el.getAttribute("data-first-field");
    if(firstField){
      guideState.firstDesign[firstField]=el.value;
      guideState.firstDesigned=true;
      guideDirty=true;
      syncFirstDesignToEntity();
      var preview=$("firstPreview");
      if(preview){
        preview.innerHTML=speciesPreviewSvg(guideState.customDraft,guideState.firstDesign)+
          "<strong>"+escapeGuideHtml(guideState.firstDesign.name)+"</strong><span>"+
          escapeGuideHtml(guideState.firstDesign.epithet)+"</span>";
      }
    }
  });
  document.addEventListener("change",function(ev){
    var el=ev.target;
    var setting=el.getAttribute&&el.getAttribute("data-guide-setting");
    if(setting){
      if(setting==="reportEvery") guideState.reportEvery=parseInt(el.value,10)||0;
      else if(setting==="advisorMuted") guideState.advisorMuted=el.value==="1";
      else guideState[setting]=el.value;
      guideDirty=true;
      advisorSay("nara","Preferencias de Nara actualizadas",
        setting==="advisorTone"?"Hablaré en tono "+(el.value==="epica"?"épico":el.value)+".":
        setting==="reportEvery"?(guideState.reportEvery?"Te enviaré informes automáticos cada "+Math.round(guideState.reportEvery/60)+" minutos.":"Solo te informaré cuando me lo pidas o haya una alerta.") :
        (guideState.advisorMuted?"Silencio mis mensajes, pero la Guía seguirá aquí.":"Vuelvo a avisarte de riesgos y oportunidades."),
        {type:"pane",pane:"reportes"},false);
      renderGuide(true);
    }
  });
}

function startGame(){
  var btn=$("startBtn");
  if(btn) btn.click();
}
/* Zona de carga para trabajos pesados: se pinta primero (nombre del
   juego y autor) y el trabajo corre justo después, sin congelar la UI. */
function withLoading(label,work){
  if(!window.MVBoot){ work(); return; }
  window.MVBoot.show(label,24);
  setTimeout(function(){
    try{
      window.MVBoot.progress(58,label);
      work();
      window.MVBoot.progress(100,"Listo");
    }catch(err){
      window.MVBoot.progress(100,"Algo se torció creando el mundo");
      throw err;
    }finally{
      window.MVBoot.hide();
    }
  },80);
}
