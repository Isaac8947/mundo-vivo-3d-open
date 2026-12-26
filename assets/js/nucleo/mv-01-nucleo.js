/* ============================================================
 * Mundo Vivo 3D · 01 · Nucleo, estado y calidad adaptativa
 * ------------------------------------------------------------
 * Utilidades, referencias al DOM, estado global del mundo, opciones,
 * calidad grafica adaptativa (niveles y gobernador de FPS), genetica
 * y especies, y la economia de fe/fondos/materiales.
 * Todo lo demas lee el estado declarado aqui: cities, tribes, humans,
 * animals, stats, SETTINGS, qualityTier...
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";


/* ================= Utilidades ================= */
var D2R=Math.PI/180, R2D=180/Math.PI;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function lerp(a,b,t){ return a+(b-a)*t; }
function rand(a,b){ return a+Math.random()*(b-a); }
function choice(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function wrapLon(lon){ while(lon>Math.PI)lon-=Math.PI*2; while(lon<-Math.PI)lon+=Math.PI*2; return lon; }
function lonDiff(a,b){ return wrapLon(a-b); }
function fmt(n){ return Math.round(n).toLocaleString("es-CO"); }
function hash2(x,y){ var s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); }
function angDist(lat1,lon1,lat2,lon2){
  var dLat=lat1-lat2, dLon=lonDiff(lon1,lon2)*Math.cos((lat1+lat2)/2);
  return Math.sqrt(dLat*dLat+dLon*dLon);
}
function bearing(lat1,lon1,lat2,lon2){
  return Math.atan2(lonDiff(lon2,lon1)*Math.cos(lat1), lat2-lat1);
}
/* Ruido 3D (valor) para continentes sin costuras */
function hash3(x,y,z,seed){
  var s=Math.sin(x*127.1+y*269.5+z*183.3+seed*74.7)*43758.5453;
  return s-Math.floor(s);
}
function smooth(t){ return t*t*(3-2*t); }
function noise3(x,y,z,seed){
  var xi=Math.floor(x), yi=Math.floor(y), zi=Math.floor(z);
  var xf=x-xi, yf=y-yi, zf=z-zi;
  var u=smooth(xf), v=smooth(yf), w=smooth(zf);
  function L(a,b,t){ return a+(b-a)*t; }
  return L(
    L(L(hash3(xi,yi,zi,seed),hash3(xi+1,yi,zi,seed),u),
      L(hash3(xi,yi+1,zi,seed),hash3(xi+1,yi+1,zi,seed),u),v),
    L(L(hash3(xi,yi,zi+1,seed),hash3(xi+1,yi,zi+1,seed),u),
      L(hash3(xi,yi+1,zi+1,seed),hash3(xi+1,yi+1,zi+1,seed),u),v),w);
}
function fbm(x,y,z,seed){
  var sum=0, amp=0.55, freq=1, norm=0;
  for(var o=0;o<5;o++){
    sum+=noise3(x*freq,y*freq,z*freq,seed+o*13)*amp;
    norm+=amp; amp*=0.52; freq*=2.05;
  }
  return sum/norm;
}
function dirFromLatLon(lat,lon){
  var c=Math.cos(lat);
  return [c*Math.cos(lon), Math.sin(lat), -c*Math.sin(lon)];
}

/* ================= DOM ================= */
function $(id){ return document.getElementById(id); }
var stage=$("stage"), glCanvas=$("gl"), minimap=$("minimap");
var miniCtx=minimap.getContext("2d");
var overlay=$("overlay"), toastEl=$("toast"), inspectorEl=$("inspector"), liveStatus=$("liveStatus");
var scaleBadge=$("scaleBadge");
var inspectorTextEl=$("inspectorText"), faithChip=$("faithChip");
var eraVal=$("eraVal"), yearVal=$("yearVal"), faithVal=$("faithVal"), faithFill=$("faithFill");
var popVal=$("popVal"), animalVal=$("animalVal"), cityVal=$("cityVal"), landVal=$("landVal");
var chronicleEl=$("chronicle"), objectivesEl=$("objectives"), nationsEl=$("nations");
var reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ================= Estado del mundo ================= */
var GW=384, GH=192, GN=GW*GH;
var height=new Float32Array(GN), moist=new Float32Array(GN), veg=new Float32Array(GN);
var fert=new Float32Array(GN), microbe=new Float32Array(GN), scorch=new Float32Array(GN);
var farm=new Float32Array(GN), tempAnom=new Float32Array(GN);
var owner=new Int16Array(GN);
var cellSand=new Float32Array(GN), cellSnow=new Float32Array(GN);
var snowCover=new Float32Array(GN); /* nieve acumulada por nevadas reales */
var cellR=new Uint8Array(GN), cellG=new Uint8Array(GN), cellB=new Uint8Array(GN);

var started=false, paused=false, speedMult=1;
var worldType="equilibrado", worldSeed=1;
/* Identidad visual del planeta actual dentro de su sistema solar:
   la paleta con la que se ve desde el espacio tiñe también su
   superficie, así un mundo verde se ve verde al bajar a él y un
   mundo cristalino se ve violeta en ambos sitios. */
var worldPalette=null;
var time=0, yearFloat=0, faith=80, era=0, shake=0;
var seaLevel=0, globalTemp=16, rainfall=1;
var autoRotate=!reducedMotion, yaw=0.6, pitch=0.32, camDist=3.15;
var launched=false, satelliteCount=0;
var animals=[], humans=[], cities=[], tribes=[], storms=[], fires=[], particles=[];
var meteors=[], waves=[], bolts=[], rockets=[], vehicles=[];
var stats={landPct:0,vegPct:0,microbePct:0,pop:0,cityPop:0,herb:0,pred:0,fish:0,birds:0,cities:0,maxTech:0,meanTemp:16};
var flags={firstStorm:false,stormSurvived:false,firstWar:false,firstTrade:false};
var timers={eco:0.3,evo:1.2,hud:0,tex:0,geo:0,mini:0,disaster:70,territory:2,trees:0.5,buildings:1,trade:3,obj:1,evoPanel:0.6,nation:2.5,rare:rand(110,190),weatherSpawn:7,climate:4};
/* Día y noche: el sol recorre las longitudes; cada lugar tiene su hora local.
   Un día completo dura ~54 s a 1×, así las rutinas se ven sin esperar. */
var DAY_LENGTH=54, sunLon=0.9, daySpeedMult=1, bordersVisible=true;

/* ================= Dispositivo, opciones y calidad adaptativa =================
   La interfaz y el render se adaptan al dispositivo: en móvil se parte de
   una calidad prudente y un gobernador mide los FPS para subir o bajar
   resolución, sombras y textura en vivo sin trabar el planeta. */
var IS_COARSE=window.matchMedia("(pointer: coarse)").matches;
var IS_SMALL=window.innerWidth<860||Math.min(window.innerWidth,window.innerHeight)<560;
var SAVE_DATA=!!(navigator.connection&&navigator.connection.saveData);
var LOW_DEVICE=SAVE_DATA||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||
  (navigator.deviceMemory&&navigator.deviceMemory<=4);
var SETTINGS_DEFAULTS={
  quality:"auto",texture:"auto",shadows:true,clouds:true,labels:true,minimap:true,showFps:false,
  adaptiveBrush:true,autoRotate:!reducedMotion,invertRotate:false,rotateSens:1,zoomSens:1,
  vibrate:true,sound:true,volume:80,music:true,musicVolume:65,autoPause:true,
  uiSize:"normal",reduceMotion:reducedMotion,confirmNew:true,
  /* Avisos en pantalla: "importantes" (defecto) deja jugar y manda lo
     rutinario a Reportes/Crónica; "todos" muestra también lo menor,
     con freno; "minimos" solo alertas y respuesta a tus toques. */
  notices:"importantes"
};
var SETTINGS=Object.assign({},SETTINGS_DEFAULTS);
var TIER_NAMES=["Ahorro","Baja","Media","Alta"];
/* Perfiles graficos completos, no solo resolucion: cada nivel fija
   pixel ratio maximo, textura del planeta y de fachadas, anisotropia,
   sombras selectivas, nubes, densidad vegetal y cadencia del minimapa.
   Los presupuestos de ciudad/personajes viven en mv-07/mv-08 y los de
   buffers instanciados en mv-06; todos leen este mismo nivel. */
var TIER_PARAMS=[
  {dpr:0.85,tex:1024,facade:128,aniso:2,shadow:0,   clouds:0,stars:false,fpsCap:30,mini:1.2,treeDensity:0.42},
  {dpr:1.15,tex:1024,facade:128,aniso:4,shadow:0,   clouds:1,stars:true, fpsCap:0, mini:0.8,treeDensity:0.62},
  {dpr:1.50,tex:2048,facade:256,aniso:8,shadow:1024,clouds:2,stars:true, fpsCap:0, mini:0.5,treeDensity:0.85},
  {dpr:1.75,tex:4096,facade:512,aniso:8,shadow:2048,clouds:2,stars:true, fpsCap:0, mini:0.35,treeDensity:1}
];
var autoTierMax=(IS_COARSE||IS_SMALL||LOW_DEVICE)?2:3;
/* Arranque prudente: se entra fluido y el gobernador sube si sobra margen */
var qualityTier=SAVE_DATA?0:(IS_COARSE||IS_SMALL||LOW_DEVICE)?1:2;
var perf={fps:60,emaMs:16.7,prevNow:0,evalAt:0,cooldownUntil:0,goodStreak:0,
  lastRenderAt:0,renderScale:1};
var camTargetDist=camDist;
var inertiaYaw=0,inertiaPitch=0,pendingTrees=false;
var panelState={open:false,pane:"mundo"};
var nationsDirty=true,climateDirty=true,evolutionDirty=true;
function paneVisible(name){ return panelState.open&&panelState.pane===name; }
function tierForQuality(q){ return q==="alta"?3:q==="media"?2:q==="baja"?1:q==="ahorro"?0:qualityTier; }
function effectiveTier(){ return SETTINGS.quality==="auto"?qualityTier:tierForQuality(SETTINGS.quality); }
function qualityParams(){ return TIER_PARAMS[effectiveTier()]; }
function effectiveTextureSize(){
  return SETTINGS.texture==="auto"?qualityParams().tex:parseInt(SETTINGS.texture,10);
}
function shadowsAllowed(){ return SETTINGS.shadows&&qualityParams().shadow>0; }
/* Resolucion dinamica: en Auto, la escala interna baja antes de tocar
   el nivel grafico completo. Asi una caida breve de FPS se absorbe con
   menos pixeles y no con una reconstruccion de ciudades/texturas. */
function effectivePixelRatio(){
  var cap=Math.min(qualityParams().dpr,window.devicePixelRatio||1);
  var scale=SETTINGS.quality==="auto"?perf.renderScale:1;
  return Math.max(0.62,cap*scale);
}
function applyRenderScale(){
  if(typeof three!=="undefined"&&three.ready){
    three.renderer.setPixelRatio(effectivePixelRatio());
    resizeStage();
  }
  updatePerfReadout();
}
function vibrate(pattern){
  if(SETTINGS.vibrate&&navigator.vibrate){ try{ navigator.vibrate(pattern); }catch(e){} }
}
function setText(el,txt){ if(el&&el._txt!==txt){ el._txt=txt; el.textContent=txt; } }
/* Inspector discreto: solo aparece cuando el jugador selecciona
   algo de forma explícita (toque, clic o pulsación larga). Nunca
   sigue al ratón ni se renueva al pintar, y se retira pronto para
   no quedarse tapando el planeta. */
var inspectorTimer=null;
function hideInspector(){
  if(inspectorTimer){ clearTimeout(inspectorTimer); inspectorTimer=null; }
  if(inspectorEl) inspectorEl.hidden=true;
  document.body.classList.remove("inspector-on");
}
function setInspector(html,opts){
  if(inspectorTextEl) inspectorTextEl.innerHTML=html;
  inspectorEl.hidden=false;
  document.body.classList.add("inspector-on");
  if(inspectorTimer) clearTimeout(inspectorTimer);
  inspectorTimer=setTimeout(hideInspector,(opts&&opts.duration)||3200);
}
function updatePerfReadout(){
  var tier=effectiveTier(), params=qualityParams();
  var fpsTxt=String(Math.round(perf.fps));
  setText($("perfFps"),fpsTxt);
  setText($("perfQuality"),(SETTINGS.quality==="auto"?"Auto · ":"")+TIER_NAMES[tier]);
  var dpr=three.ready?three.renderer.getPixelRatio():effectivePixelRatio();
  setText($("perfRes"),Math.round(stage.clientWidth*dpr)+"×"+Math.round(stage.clientHeight*dpr)+" · "+dpr.toFixed(2).replace(/0$/,"")+"×");
  setText($("perfScale"),Math.round((SETTINGS.quality==="auto"?perf.renderScale:1)*100)+"%"+
    (SETTINGS.quality==="auto"?" dinámica":" fija"));
  var facadeSize=(typeof three!=="undefined"&&three.ready&&three.facadeTextureSize)||params.facade;
  setText($("perfTex"),(TEX_W>=4096?"4K":TEX_W>=2048?"2K":"1K")+" · fachadas "+facadeSize+" · "+
    (shadowsAllowed()?"sombras "+params.shadow:"sin sombras"));
  var lodInfo=(typeof three!=="undefined"&&three.ready)?three.lodInfo:null;
  setText($("perfLod"),lodInfo?
    lodInfo.loaded+" sectores · "+lodInfo.used+"/"+lodInfo.budget+" lotes":"—");
  var badge=$("fpsBadge");
  if(badge){
    var txt="<strong>"+fpsTxt+"</strong> FPS · "+TIER_NAMES[tier]+(SETTINGS.quality==="auto"?" (auto)":"");
    if(badge._html!==txt){ badge._html=txt; badge.innerHTML=txt; }
  }
}
function applyQuality(){
  var tier=effectiveTier(), params=qualityParams();
  /* El nivel de calidad manda en el presupuesto LOD de ciudades
     (mv-07): al cambiar, los sectores se recargan a su medida. */
  buildingsDirty=true;
  pendingTrees=true;
  if(SETTINGS.quality!=="auto") perf.renderScale=1;
  document.body.classList.toggle("perf-low",tier<=1);
  document.body.classList.toggle("show-fps",!!SETTINGS.showFps);
  var mm=$("minimapWrap");
  if(mm) mm.hidden=!SETTINGS.minimap;
  var texSize=effectiveTextureSize();
  if(texSize!==TEX_W) setTextureSize(texSize);
  if(three.ready){
    /* Liberar/crear buffers instanciados a la medida del nivel: un
       celular en Baja no reserva la memoria pensada para Alta. */
    if(typeof resizeInstanceBudgets==="function") resizeInstanceBudgets(tier);
    if(typeof scheduleGeometryLOD==="function") scheduleGeometryLOD(tier);
    if(typeof scheduleFacadeTextureRefresh==="function") scheduleFacadeTextureRefresh(tier);
    [three.terrainTex,three.dataTex,three.bumpTex,three.specTex].forEach(function(tex){
      if(tex&&tex.anisotropy!==params.aniso){ tex.anisotropy=params.aniso; tex.needsUpdate=true; }
    });
    three.renderer.setPixelRatio(effectivePixelRatio());
    if(params.shadow&&three.sun.shadow.mapSize.x!==params.shadow){
      three.sun.shadow.mapSize.set(params.shadow,params.shadow);
      if(three.sun.shadow.map){ three.sun.shadow.map.dispose(); three.sun.shadow.map=null; }
    }
    three.clouds.visible=SETTINGS.clouds&&params.clouds>=1;
    three.clouds2.visible=SETTINGS.clouds&&params.clouds>=2;
    three.stars.visible=params.stars;
    three.shadowState=null;
    resizeStage();
  }
  updatePerfReadout();
}
/* Gobernador adaptativo en dos tiempos:
   1) resolucion dinamica (barata, reversible, sin reconstruir nada);
   2) nivel grafico completo solo si la escala ya no basta.
   Al recuperar margen ocurre al reves: primero vuelve la resolucion,
   despues sube el nivel. Objetivo: 60 FPS, 30 en Ahorro. */
function perfTick(now){
  if(perf.prevNow){
    var ms=now-perf.prevNow;
    if(ms>0&&ms<250) perf.emaMs=perf.emaMs*0.94+ms*0.06;
    perf.fps=1000/Math.max(perf.emaMs,0.01);
  }
  perf.prevNow=now;
  if(SETTINGS.quality!=="auto"||now<perf.evalAt) return;
  perf.evalAt=now+1200;
  if(now<perf.cooldownUntil||now<2200) return;
  var target=qualityTier===0?30:60;
  if(perf.fps<target*0.72){
    perf.goodStreak=0;
    if(perf.renderScale>0.74){
      perf.renderScale=Math.max(0.72,perf.renderScale-0.09);
      perf.cooldownUntil=now+2200;
      applyRenderScale();
    }else if(qualityTier>0){
      qualityTier=Math.max(0,qualityTier-(perf.fps<target*0.45?2:1));
      perf.renderScale=0.88;
      perf.cooldownUntil=now+5000;
      applyQuality();
    }
  }else if(perf.fps<target*0.84&&perf.renderScale>0.86){
    perf.goodStreak=0;
    perf.renderScale=Math.max(0.84,perf.renderScale-0.06);
    perf.cooldownUntil=now+2200;
    applyRenderScale();
  }else if(perf.fps>target*0.95){
    if(++perf.goodStreak>=2){
      perf.goodStreak=0;
      if(perf.renderScale<1){
        perf.renderScale=Math.min(1,perf.renderScale+0.07);
        perf.cooldownUntil=now+3200;
        applyRenderScale();
      }else if(qualityTier<autoTierMax){
        qualityTier++;
        perf.renderScale=0.92;
        perf.cooldownUntil=now+7000;
        applyQuality();
      }
    }
  }else{
    perf.goodStreak=0;
  }
}

var eclipseUntil=0, auroraUntil=0;
/* Clima global: se aparta del clima base y luego vuelve solo */
var climate={id:"normal",name:"Clima normal",tempOffset:0,targetOffset:0,rainFactor:1,targetRain:1,until:0,dim:0};
var activeEvent=null;           /* evento raro en curso: pandemia, edad dorada… */
var weatherSystems=[];          /* frentes locales: lluvia, nieve, sequía, niebla… */
var pendingMeteors=[];          /* lluvia de meteoros escalonada */
var relations={};               /* relación diplomática entre naciones: -100..100 */
var relationMeta={};            /* rencores, embargos, pactos y guerras con nombre */
var battleSites=[];             /* frentes de batalla visibles: humo, trazadoras, explosiones */
var tornadoes=[];               /* tornados que nacen de huracanes y tormentas */
var trafficAccidents=0, lastAccidentAt=-999;
var textureDirty=true, terrainDirty=true, buildingsDirty=true, textureUrgent=true, lastTexPaint=0, lastPaintMs=40;
var ERAS=["Planeta joven","Vida primitiva","Era verde","Era de las bestias","Primeras tribus","Era de las ciudades","Civilización","Era espacial"];
var TRIBE_COLORS=["#ff5d73","#ffb02e","#2ee6b8","#5b8cff","#c77dff","#ff8fab","#95d16b","#ffd166","#4ecdc4","#f4845f","#38bdf8","#a3e635","#f472b6","#818cf8","#fb7185","#34d399"];
var TRIBE_NAMES=["Kauri","Tayrona","Zenu","Muiska","Wayuu","Arhuaco","Kogi","Embera","Nasa","Pijao","Quimbaya","Sinú","Tairona","Guane","Yuko","Awa"];
var CITY_A=["San","Nueva","Puerto","Villa","Alto","Santa","Monte","Valle","Río","Costa","Bahía","Loma"];
var CITY_B=["Aurora","Brisa","Cóndor","Palma","Sol","Luna","Mar","Viento","Flor","Piedra","Cielo","Río","Arena","Bosque","Estrella","Coral"];
var usedTribeNames={}, usedCityNames={};

/* ===== Genética, especies y autoevolución =====
   Cada individuo lleva genes heredables. Al reproducirse, la cría mezcla
   los genes de sus padres con mutaciones; el entorno (frío, calor, hambre,
   depredadores) decide quién sobrevive y quién deja descendencia. */
var nextAgentId=1;
var SPECIES={
  fish:{name:"Peces",singular:"Pez",color:"#ffb02e",plural:"peces"},
  herb:{name:"Herbívoros",singular:"Herbívoro",color:"#e8c39a",plural:"herbívoros"},
  pred:{name:"Depredadores",singular:"Depredador",color:"#c77dff",plural:"depredadores"},
  bird:{name:"Aves",singular:"Ave",color:"#8ecbff",plural:"aves"},
  human:{name:"Habitantes",singular:"Habitante",color:"#2ee6b8",plural:"habitantes"}
};
var ADAPT_POOL={
  fish:[
    {id:"cardumen",name:"Cardúmenes coordinados",tag:"social",desc:"nadan en bancos que confunden a los depredadores"},
    {id:"branquias",name:"Branquias eficientes",tag:"hunger",desc:"aprovechan mejor el alimento del océano"},
    {id:"aguasfrias",name:"Sangre de aguas frías",tag:"cold",desc:"resisten mares helados"},
    {id:"velocidad",name:"Aletas veloces",tag:"pred",desc:"escapan más rápido de cualquier amenaza"},
    {id:"profundidad",name:"Vida en profundidad",tag:"heat",desc:"buscan aguas frescas cuando la superficie se calienta"},
    {id:"fertilidad",name:"Desoves abundantes",tag:"fertility",desc:"cada generación es más numerosa"}
  ],
  herb:[
    {id:"patas",name:"Patas veloces",tag:"pred",desc:"corren más que sus depredadores"},
    {id:"pelaje",name:"Pelaje grueso",tag:"cold",desc:"soportan tundras y nevadas"},
    {id:"calor",name:"Resistencia al calor",tag:"heat",desc:"pastan en sabanas y bordes del desierto"},
    {id:"digestion",name:"Digestión eficiente",tag:"hunger",desc:"sacan energía de hierba pobre"},
    {id:"manada",name:"Manadas vigilantes",tag:"social",desc:"se avisan del peligro y protegen a las crías"},
    {id:"cuernos",name:"Cuernos defensivos",tag:"pred",desc:"ya no siempre huyen: a veces plantan cara"},
    {id:"semillas",name:"Dispersores de semillas",tag:"fertility",desc:"su paso siembra praderas nuevas"}
  ],
  pred:[
    {id:"olfato",name:"Olfato fino",tag:"hunger",desc:"detectan presas a gran distancia"},
    {id:"manada",name:"Caza en manada",tag:"social",desc:"coordinan el ataque y comparten la presa"},
    {id:"emboscada",name:"Emboscada silenciosa",tag:"pred",desc:"se acercan sin ser vistos"},
    {id:"pelaje",name:"Pelaje de invierno",tag:"cold",desc:"cazan incluso bajo la nieve"},
    {id:"resistencia",name:"Resistencia legendaria",tag:"heat",desc:"persiguen presas durante horas bajo el sol"},
    {id:"garras",name:"Garras y colmillos",tag:"strength",desc:"cada zarpazo cuenta"}
  ],
  bird:[
    {id:"migracion",name:"Migración estacional",tag:"cold",desc:"cruzan el planeta siguiendo el buen clima"},
    {id:"alas",name:"Alas enormes",tag:"heat",desc:"planean lejos con poco esfuerzo"},
    {id:"vista",name:"Vista prodigiosa",tag:"hunger",desc:"ven alimento desde muy alto"},
    {id:"bandada",name:"Bandadas sincronizadas",tag:"social",desc:"vuelan como un solo organismo"},
    {id:"polinizacion",name:"Polinizadores del mundo",tag:"fertility",desc:"llevan semillas a continentes lejanos"}
  ],
  human:[
    {id:"lenguaje",name:"Lenguaje complejo",tag:"social",desc:"comparten lo que aprenden"},
    {id:"herramientas",name:"Herramientas de piedra",tag:"intel",desc:"cada mano vale por dos"},
    {id:"fuego",name:"Dominio del fuego",tag:"cold",desc:"la noche y el invierno ya no mandan"},
    {id:"agricultura",name:"Agricultura",tag:"hunger",minTech:12,desc:"dejan de depender solo de la recolección"},
    {id:"domesticacion",name:"Domesticación",tag:"social",needsHerb:true,desc:"los animales empiezan a vivir con ellos"},
    {id:"navegacion",name:"Navegación",tag:"curiosity",minCities:3,desc:"el océano deja de ser una frontera"},
    {id:"escritura",name:"Escritura",tag:"intel",minTech:45,desc:"el conocimiento sobrevive a quien lo crea"},
    {id:"medicina",name:"Medicina herbal",tag:"strength",minTech:28,desc:"los sanadores salvan vidas que antes se perdían"}
  ]
};
var speciesEvo={}, speciesMods={};
function resetEvolution(){
  speciesEvo={}; speciesMods={};
  Object.keys(SPECIES).forEach(function(kind){
    speciesEvo[kind]={gen:1,born:0,deaths:0,points:0,adaptations:[],nextAt:kind==="human"?100:kind==="pred"?85:kind==="herb"?70:kind==="bird"?62:55,
      avgSpeed:1,avgIntel:1,avgAdapt:1,peakPop:0};
    speciesMods[kind]={speed:1,fertility:1,resilience:1,intel:1,energyUse:1,social:1};
  });
}
resetEvolution();

/* ===== Economía: fe base + fondos + materiales =====
   La fe es la base divina: nace de la vida y de una población
   próspera de TU planeta, y acelera poderes, evolución, ciencia,
   defensa y megaproyectos. Los fondos son la moneda material de
   tu civilización (impuestos, comercio y minería) y pagan
   expertos, científicos, copias, naves y obras. Los materiales
   se extraen en el espacio y se gastan construyendo. La fe llega
   antes al objetivo, pero no sustituye la paciencia de observar
   y copiar una tecnología ajena tramo a tramo. */
var faithEconomy=null, faithRateCache=0, faithEconomySignature="";
function defaultFaithEconomy(){
  return {earned:0,spent:0,invested:0,evoUses:0,researchUses:0,
    sanctuary:0,evoUntil:0,researchUntil:0,mega:[0,0,0],megaStage:0,
    kardashev:0,lastType:0};
}
faithEconomy=defaultFaithEconomy();
function ensureFaithEconomy(){
  if(!faithEconomy||typeof faithEconomy!=="object") faithEconomy=defaultFaithEconomy();
  var d=defaultFaithEconomy();
  Object.keys(d).forEach(function(k){ if(faithEconomy[k]===undefined) faithEconomy[k]=d[k]; });
  if(!Array.isArray(faithEconomy.mega)||faithEconomy.mega.length!==3)
    faithEconomy.mega=[0,0,0];
  faithEconomy.megaStage=clamp(Math.floor(faithEconomy.megaStage||0),0,3);
  return faithEconomy;
}
function speciesPace(kind){
  var base={fish:1.18,bird:1.02,herb:0.86,pred:0.68,human:0.52};
  var pace=(typeof creatureDNA!=="undefined"&&creatureDNA&&creatureDNA.pace)?
    creatureDNA.pace[kind]:null;
  var together=(typeof currentInterEvoMult==="function")?currentInterEvoMult():1;
  return clamp((pace||base[kind]||1)*together,0.30,1.85);
}
function paceLabel(pace){
  return pace>=1.18?"rápido":pace>=0.92?"medio":pace>=0.68?"lento":"muy lento";
}
function evoBlessingMult(){ return time<ensureFaithEconomy().evoUntil?2.25:1; }
function researchBlessingMult(){ return time<ensureFaithEconomy().researchUntil?2:1; }
/* Una sola regla de fe sin pueblo: sin población ni ciudades
   no hay creyentes que produzcan fe pasiva. Solo queda la
   resonancia del ancla de El Primero, lenta y con tope, para
   no bloquear la creación de la primera tribu (55 de fe).
   Fe justa (corrección del dueño, 2026-12-20): el jugador debe
   jugar un rato, engancharse y sentir ganas de comprar para ir
   más rápido —no comprar porque ganar fe sea injusto—. Los
   precios no se tocan; se corrige cómo se gana. La resonancia
   rinde de verdad mientras moldeas tu hogar: +0,45/s bajo 30,
   +0,32/s hasta 60 y +0,22/s hasta el tope de 90 (tribu 55 y
   animales 22 caben sin esperar una eternidad; de 0 a la tribu,
   unos dos minutos y medio moldeando, no diez mirando).
   mv-25 aplica la misma regla como última envoltura. */
var ANCHOR_RESONANCE_CAP=90;
var ANCHOR_RESONANCE_RATE=0.22;
function anchorResonanceRate(){
  if(faith>=ANCHOR_RESONANCE_CAP) return 0;
  return faith<30?0.45:faith<60?0.32:0.22;
}
function faithHasBelievers(){
  return (typeof stats!=="undefined"&&stats&&(stats.pop||0)>0)||
    (typeof cities!=="undefined"&&cities.length>0);
}
function faithAnchorResonanceOnly(){
  return !faithHasBelievers();
}
function faithIncomePerSecond(){
  var eco=ensureFaithEconomy();
  if(faithAnchorResonanceOnly())
    return anchorResonanceRate();
  var happy=0.65, prosperity=0.5, temples=0, altars=0, veneration=0;
  if(cities.length){
    happy=0; cities.forEach(function(c){
      happy+=c.happiness;
      if(c.structures&&c.structures.indexOf("templo")>=0) temples++;
      if(c.structures&&c.structures.indexOf("altar")>=0) altars++;
    }); happy/=cities.length;
  }
  tribes.forEach(function(t){ veneration+=t.veneration||0; });
  var activeTribes=tribes.filter(function(t){ return t.prosperity!==undefined; });
  if(activeTribes.length){
    prosperity=0; activeTribes.forEach(function(t){ prosperity+=t.prosperity||0.5; });
    prosperity/=activeTribes.length;
  }
  var life=stats.vegPct*0.22+stats.microbePct*0.16+Math.min(0.28,animals.length/260);
  var worship=Math.sqrt(Math.max(0,stats.pop))*0.014*
    (0.55+happy*0.65)*(0.65+prosperity*0.55);
  var civic=cities.length*0.018+temples*0.055+altars*0.085+veneration*0.045;
  var trade=(typeof interFaithBonus==="number")?interFaithBonus:0;
  var raw=(0.045+life+worship+civic+trade)*(1+eco.sanctuary*0.18);
  /* Con pueblo pero aún sin ciudades, tu chispa Tipo IV ayuda
     mientras la civilización aprende a producir su propia fe;
     decae al crecer. Sin pueblo manda solo el ancla (arriba). */
  var awakening=cities.length===0?clamp(0.34-stats.pop*0.002,0.12,0.34):
    cities.length<3?0.06:0;
  /* Suelo justo: con pueblo la fe nunca gotea a cuentagotas;
     si tu reserva está baja, tu gente reza más fuerte. */
  return clamp(Math.max(raw,awakening),faith<20?0.16:0.05,14);
}
function gainFaith(amount){
  if(!(amount>0)) return 0;
  var before=faith;
  faith=clamp(faith+amount,0,maxFaith());
  ensureFaithEconomy().earned+=Math.max(0,faith-before);
  return faith-before;
}
function systemProgress(){
  var out={life:lifeStarted?1:0,advanced:0,colonies:0,contacts:0,
    alliances:0,galactic:0,federation:null};
  if(typeof SYS==="undefined"||!SYS||!SYS.planets) return out;
  var home=(typeof homePlanet==="function")?homePlanet():null;
  if(!home) return out;
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  var homeTech=cur===home?stats.maxTech/10:(home.tech||0);
  out.life=home.lifeStarted||cur===home&&lifeStarted?1:0;
  out.advanced=out.life&&homeTech>=7?1:0;
  out.colonies=home.colonies||0;
  if(typeof interSummary==="function"&&typeof interRelation==="function"){
    var isum=interSummary();
    out.galactic=isum.galactic;
    SYS.planets.forEach(function(pl){
      if(pl===home||!pl.race||!home.race) return;
      var rel=interRelation(home,pl,false);
      if(rel&&rel.contact) out.contacts++;
      if(rel&&rel.alliance) out.alliances++;
    });
    if(isum.federation&&typeof ensureInter==="function"){
      var inter=ensureInter();
      if(inter.federation&&inter.federation.members.indexOf(home.id)>=0)
        out.federation=isum.federation;
    }
  }
  return out;
}
var MEGA_PROJECTS=[
  {name:"Red energética planetaria",type:"Tipo I",cost:1300,
   desc:"Captura y reparte la energía de todo el planeta.",
   reqText:"Redes (tecnología 85) · 20.000 hab. · 4 ciudades",
   req:function(){ return stats.maxTech>=85&&stats.pop>=20000&&cities.length>=4; }},
  {name:"Enjambre estelar",type:"Tipo II",cost:4800,
   desc:"Colectores orbitales aprovechan la energía de la estrella.",
   reqText:"Tipo I · levitación (tecnología 95) · 45.000 hab. · cohetes y 6 satélites o 1 colonia",
   req:function(){ var sp=systemProgress();
     return ensureFaithEconomy().megaStage>=1&&stats.maxTech>=95&&stats.pop>=45000&&
       launched&&(satelliteCount>=6||sp.colonies>=1); }},
  {name:"Red galáctica de fe y energía",type:"Tipo III",cost:18000,
   desc:"Tu mundo y sus colonias comparten energía, ciencia y culto en una red galáctica.",
   reqText:"Tipo II · propulsión interestelar (tecnología 99) · 80.000 hab. · 2 colonias de tu civilización o federación con tu mundo · 7.000 fe invertida",
   req:function(){ var sp=systemProgress(), eco=ensureFaithEconomy();
     return eco.megaStage>=2&&stats.maxTech>=99&&stats.pop>=80000&&
       (sp.colonies>=2||sp.federation)&&eco.invested>=7000; }}
];
function kardashevScore(){
  var eco=ensureFaithEconomy(), score;
  if(eco.megaStage>=3) score=3;
  else if(eco.megaStage===2)
    score=clamp(2+(eco.mega[2]/MEGA_PROJECTS[2].cost)*0.92,2,2.98);
  else if(eco.megaStage===1)
    score=clamp(1+(eco.mega[1]/MEGA_PROJECTS[1].cost)*0.88,1,1.97);
  else{
    var base=clamp(stats.maxTech/100*0.68+
      Math.log10(Math.max(1,stats.pop))/5*0.24+
      Math.min(1,cities.length/10)*0.10,0,0.97);
    score=clamp(base+(eco.mega[0]/MEGA_PROJECTS[0].cost)*0.18,0,0.99);
  }
  eco.kardashev=score;
  return score;
}
function kardashevLabel(score){
  if(score>=3) return "Tipo III";
  if(score>=2) return "Tipo II · "+score.toFixed(2).replace(".",",");
  if(score>=1) return "Tipo I · "+score.toFixed(2).replace(".",",");
  return "Tipo 0 · "+score.toFixed(2).replace(".",",");
}
function investmentCost(id){
  var eco=ensureFaithEconomy();
  if(id==="evo") return Math.round(65*Math.pow(1.55,eco.evoUses));
  if(id==="research") return Math.round(80*Math.pow(1.60,eco.researchUses));
  if(id==="sanctuary") return Math.round(130*Math.pow(1.80,eco.sanctuary));
  return 0;
}
function investmentState(id){
  var eco=ensureFaithEconomy(), cost=investmentCost(id);
  if(typeof isCreative==="function"&&isCreative()){
    if(id==="mega"&&eco.megaStage>=3) return {ok:false,cost:0,reason:"Tipo III alcanzado: coloniza sistemas vecinos para despertar el Tipo IV"};
    return {ok:true,cost:id==="mega"?Math.min(750,MEGA_PROJECTS[eco.megaStage].cost-eco.mega[eco.megaStage]):cost,reason:""};
  }
  if(id==="evo"){
    if(!lifeStarted) return {ok:false,cost:cost,reason:"Inicia la vida en este planeta"};
    if(typeof toolUnlocked==="function"&&typeof STARTING_POWERS!=="undefined"&&!toolUnlocked("animals"))
      return {ok:false,cost:cost,reason:"🔒 Duerme hasta despertar el planeta (7% verde o 6% de océano vivo), junto a Crear animales"};
    return {ok:faith>=cost,cost:cost,reason:faith>=cost?"":"Te faltan "+fmt(cost-faith)+" de fe"};
  }
  if(id==="research"){
    if(!cities.length) return {ok:false,cost:cost,reason:"Funda una ciudad primero"};
    return {ok:faith>=cost,cost:cost,reason:faith>=cost?"":"Te faltan "+fmt(cost-faith)+" de fe"};
  }
  if(id==="sanctuary"){
    if(stats.pop<250) return {ok:false,cost:cost,reason:"Necesitas 250 habitantes que lo sostengan"};
    return {ok:faith>=cost,cost:cost,reason:faith>=cost?"":"Te faltan "+fmt(cost-faith)+" de fe"};
  }
  if(id==="mega"){
    if(eco.megaStage>=3) return {ok:false,cost:0,reason:"Tipo III alcanzado: coloniza sistemas vecinos para despertar el Tipo IV"};
    var project=MEGA_PROJECTS[eco.megaStage];
    var remaining=project.cost-eco.mega[eco.megaStage];
    var chunk=Math.floor(Math.min(750,remaining,faith));
    if(!project.req()) return {ok:false,cost:chunk,reason:project.reqText};
    if(chunk<Math.min(75,remaining))
      return {ok:false,cost:chunk,reason:"Acumula al menos "+Math.min(75,remaining)+" de fe para invertir"};
    return {ok:true,cost:chunk,reason:""};
  }
  return {ok:false,cost:0,reason:""};
}
function buyInvestment(id){
  ensureAudio();
  if(typeof observerMode==="function"&&observerMode()){
    toast("Modo observador: no puedes invertir fe en un planeta ajeno. Tu fe solo mejora y defiende tu mundo.");
    sfx.denied(); return;
  }
  var eco=ensureFaithEconomy(), state=investmentState(id);
  if(!state.ok){ toast(state.reason||"Todavía no puedes hacer esa inversión."); sfx.denied(); return; }
  faith-=state.cost; eco.spent+=state.cost; eco.invested+=state.cost;
  if(id==="evo"){
    eco.evoUses++; eco.evoUntil=Math.max(eco.evoUntil,time)+110;
    Object.keys(SPECIES).forEach(function(kind){
      if(speciesPop(kind)>0) speciesEvo[kind].points+=speciesEvo[kind].nextAt*0.16*speciesPace(kind);
    });
    logEvent("Inviertes "+fmt(state.cost)+" de fe en un impulso evolutivo: las especies de este mundo se adaptan más rápido durante un tiempo.","major");
    toast("Impulso evolutivo activo · evolución ×2,25");
  }else if(id==="research"){
    eco.researchUses++; eco.researchUntil=Math.max(eco.researchUntil,time)+130;
    cities.forEach(function(c){ c.tech=clamp(c.tech+0.8,0,100); });
    logEvent("Inviertes "+fmt(state.cost)+" de fe en ciencia sostenida: escuelas, sabios e ingenieros trabajan con tu bendición.","major");
    toast("Ciencia sostenida activa · investigación ×2");
  }else if(id==="sanctuary"){
    eco.sanctuary++;
    logEvent("Levantas el santuario planetario nivel "+eco.sanctuary+": la fe de este mundo rinde más y puedes guardar más.","major");
    toast("Santuario nivel "+eco.sanctuary+" · ingresos de fe +18 %");
  }else if(id==="mega"){
    var stage=eco.megaStage, project=MEGA_PROJECTS[stage];
    eco.mega[stage]+=state.cost;
    if(eco.mega[stage]>=project.cost){
      eco.mega[stage]=project.cost; eco.megaStage=stage+1;
      logEvent("¡"+project.name+" completada! Tu civilización alcanza el "+project.type+".","major");
      toast("✦ Civilización "+project.type+" alcanzada ✦");
      celebrate(); sfx.era(); vibrate([30,50,30]);
    }else{
      logEvent("Inviertes "+fmt(state.cost)+" de fe en "+project.name.toLowerCase()+": lleva "+
        fmt(eco.mega[stage])+" de "+fmt(project.cost)+".");
      toast(project.name+": "+Math.round(eco.mega[stage]/project.cost*100)+" %");
    }
  }
  faithEconomySignature="";
  updateHud(); renderFaithEconomy(true); renderEvolution(); refreshToolAfford();
}
function renderFaithEconomy(force){
  var el=$("faithEconomy");
  if(typeof renderDivineProgram==="function") renderDivineProgram(force);
  if(!el||(!force&&!paneVisible("evolucion"))) return;
  var eco=ensureFaithEconomy(), score=kardashevScore(), sp=systemProgress();
  var evoLeft=Math.max(0,Math.ceil(eco.evoUntil-time));
  var resLeft=Math.max(0,Math.ceil(eco.researchUntil-time));
  var signature=[Math.floor(faith),Math.round(faithRateCache*100),stats.pop,
    Math.floor(stats.maxTech),cities.length,eco.sanctuary,eco.evoUses,
    eco.researchUses,eco.mega.join(","),eco.megaStage,Math.round(score*100),
    Math.ceil(evoLeft/5),Math.ceil(resLeft/5),sp.advanced,sp.colonies].join("|");
  if(!force&&signature===faithEconomySignature) return;
  faithEconomySignature=signature;
  var stage=Math.min(2,eco.megaStage), project=MEGA_PROJECTS[stage];
  var megaPct=eco.megaStage>=3?100:clamp(eco.mega[stage]/project.cost*100,0,100);
  /* El Tipo III es el penúltimo escalón: el final es el Tipo IV,
     que despierta con 3 colonias galácticas y reabre el Umbral. */
  var type4=typeof guideState!=="undefined"&&guideState&&guideState.galaxy&&guideState.galaxy.type4;
  function btn(id,title,desc){
    var st=investmentState(id);
    var costTxt=id==="mega"?(eco.megaStage>=3?"completo":"invertir "+fmt(Math.max(0,st.cost))+" fe"):
      fmt(st.cost)+" fe";
    var progress=id==="mega"?'<span class="invest-progress"><span style="width:'+megaPct+'%"></span></span>':"";
    return '<button type="button" class="invest-btn" data-invest="'+id+'" '+
      (st.ok?"":"disabled")+' aria-label="'+title+', '+costTxt+'">'+
      '<span class="i-head"><span>'+title+'</span><span class="i-cost">'+costTxt+'</span></span>'+
      '<span class="i-desc">'+desc+(st.reason?' <strong>'+st.reason+'.</strong>':"")+'</span>'+
      progress+'</button>';
  }
  el.innerHTML='<h3>Economía de fe</h3>'+
    '<p>La fe es la base: gástala en poderes o inviértela para que tu mundo avance y se defienda más rápido. Abajo, los fondos pagan el trabajo material de tu civilización.</p>'+
    '<div class="faith-metrics">'+
    '<span>Ingreso<strong>+'+faithRateCache.toFixed(2).replace(".",",")+' fe/s</strong></span>'+
    '<span>Reserva<strong>'+fmt(faith)+' / '+fmt(maxFaith())+'</strong></span>'+
    '<span>Invertida aquí<strong>'+fmt(eco.invested)+' fe</strong></span></div>'+
    '<div class="kardashev"><div class="kardashev-head"><span>Escala de civilización · objetivo Tipo IV</span><strong>'+
    (type4?"Tipo IV":kardashevLabel(score))+'</strong></div>'+
    '<div class="kardashev-bar"><div class="kardashev-fill" style="width:'+
    (type4?100:clamp(score/4*100,1,100))+'%"></div></div>'+
    '<div class="kardashev-scale"><span>Tipo 0</span><span>Tipo I</span><span>Tipo II</span><span>Tipo III</span><span>Tipo IV</span></div>'+
    '<p style="margin-top:7px">'+(type4?
      "Tipo IV alcanzado: el Umbral está abierto. Puedes volver a tu dimensión o quedarte como guardián.":
      eco.megaStage>=3?
      "Red galáctica completa: civilización Tipo III, el penúltimo escalón. Coloniza 3 sistemas vecinos para despertar el Tipo IV y reabrir el Umbral.":
      "Siguiente meta: <strong>"+project.name+" ("+project.type+")</strong> · "+
      fmt(eco.mega[stage])+" / "+fmt(project.cost)+" fe · "+project.reqText+".")+
    ' Tu mundo: '+(sp.life?'con vida':'solo estás tú, señalado, sin otra vida todavía')+' · colonias tuyas: '+sp.colonies+
    (sp.contacts?' · especies ajenas en contacto: '+sp.contacts:'')+
    (sp.federation?' · federación galáctica activa':'')+'.</p></div>'+
    '<div class="invest-list">'+
    btn("evo","Impulso evolutivo"+(evoLeft?" · activo "+evoLeft+" s":""),
      "Avanza todas las especies vivas y multiplica su evolución por 2,25 durante 110 s. Cada uso cuesta más.")+
    btn("research","Ciencia sostenida"+(resLeft?" · activa "+resLeft+" s":""),
      "Investigación ×2 durante 130 s y un pequeño avance inmediato en tus ciudades.")+
    btn("sanctuary","Santuario planetario · nivel "+eco.sanctuary,
      "Permanente: +18 % de ingreso de fe y +110 de reserva por nivel.")+
    btn("mega",eco.megaStage>=3?"Red galáctica completa":project.name+" · "+Math.round(megaPct)+" %",
      eco.megaStage>=3?"Tipo III alcanzado, penúltimo escalón: ahora coloniza sistemas vecinos hasta despertar el Tipo IV.":project.desc+" Se paga por tramos de hasta 750 fe.")+
    '</div>';
  el.querySelectorAll("[data-invest]").forEach(function(b){
    b.addEventListener("click",function(){ buyInvestment(b.dataset.invest); });
  });
}
/* ---------- La regla de la vida ----------
   Ningún planeta nace con vida: ni verde, ni microbios, ni razas,
   ni población, ni tecnología. La vida solo empieza cuando el dios
   la crea o la inicia con sus poderes (sembrar, pintar bosque,
   crear animales o tribu, fundar una ciudad). A partir de ese
   momento sí evoluciona sola, también en segundo plano. Cada mundo
   guarda además el ADN de sus criaturas potenciales: forma, colores
   y proporciones únicos de ese planeta, distintos a los de cualquier
   otro mundo del sistema, que solo se materializan si tú inicias
   la vida allí. */
var lifeStarted=false, lifeSource="", creatureDNA=null;
function hslRgb(h,sat,lig){
  h=((h%1)+1)%1;
  var c=(1-Math.abs(2*lig-1))*sat, x=c*(1-Math.abs((h*6)%2-1)), m=lig-c/2;
  var r=0,g=0,b=0;
  if(h<1/6){r=c;g=x;}else if(h<2/6){r=x;g=c;}else if(h<3/6){g=c;b=x;}
  else if(h<4/6){g=x;b=c;}else if(h<5/6){r=x;b=c;}else{r=c;b=x;}
  return [r+m,g+m,b+m];
}
var DNA_EPITHETS={
  rocoso:["de las praderas","del valle","de piedra viva"],oceanico:["de las mareas","abismales","de coral"],
  selvatico:["de la selva","del dosel","de los ríos"],desertico:["del desierto","de las dunas","del oasis"],
  glacial:["del hielo","de la tundra","de la aurora"],volcanico:["de lava","de ceniza","de obsidiana"],
  cristalino:["de cristal","de cuarzo","de luz"],toxico:["del pantano ácido","de esporas","de la niebla verde"],
  metalico:["de hierro","de cobre","del óxido"],fungico:["de setas","del micelio","de luz violeta"],
  gaseoso:["de las nubes","del vórtice","de tormenta"],anillado:["de los anillos","de hielo azul","pastores"],
  equilibrado:["de las praderas","del valle","de piedra viva"],archipielago:["de las islas","de coral","de las mareas"],
  supercontinente:["del gran continente","de la meseta","del interior"]
};
function creatureDNAFor(seedKey,typeKey){
  var rng=sysRngFrom("criaturas|"+seedKey+"|"+typeKey);
  var forms=(typeof SYS_RACE_FORMS_BY_TYPE!=="undefined"&&SYS_RACE_FORMS_BY_TYPE[typeKey])||
    ["Humanoides","Reptilianos","Aviares","Insectoides"];
  var form=forms[Math.floor(rng()*forms.length)];
  var hue=rng(), hue2=(hue+0.28+rng()*0.45)%1;
  var epithets=DNA_EPITHETS[typeKey]||DNA_EPITHETS.rocoso;
  var ep=epithets[Math.floor(rng()*epithets.length)];
  var syl=["Ka","Ze","Thal","Or","Mi","Va","Xan","Lu","Ser","No","Ael","Bra","Cy","Dra","Eon","Fa","Gal","Hel","Kor","Ly","Mor","Ny","Rho","Ta","Ul","Vey","Wyn","Ya","Zor"];
  var familyName=syl[Math.floor(rng()*syl.length)]+
    syl[Math.floor(rng()*syl.length)].toLowerCase()+
    syl[Math.floor(rng()*syl.length)].toLowerCase()+"i";
  /* Ritmo propio: el planeta acelera o frena a todas sus especies,
     pero cada linaje conserva su velocidad relativa. */
  var planetPace=0.72+rng()*0.56;
  var paceBase={fish:1.18,bird:1.02,herb:0.86,pred:0.68,human:0.52};
  var pace={}, generationYears={};
  Object.keys(paceBase).forEach(function(kind){
    pace[kind]=clamp(paceBase[kind]*planetPace*(0.82+rng()*0.36),0.30,1.60);
    generationYears[kind]=Math.round(clamp(18/pace[kind],9,60));
  });
  function creatureName(base){
    return familyName+" · "+base+" "+ep;
  }
  return {
    seedKey:String(seedKey),typeKey:typeKey,form:form,
    hue:hue,hue2:hue2,
    coat:hslRgb(hue,0.42+rng()*0.3,0.34+rng()*0.22),
    belly:hslRgb(hue2,0.35+rng()*0.3,0.68+rng()*0.18),
    accent:hslRgb(hue2,0.65+rng()*0.3,0.5+rng()*0.16),
    dark:hslRgb(hue,0.4,0.16+rng()*0.1),
    skin:hslRgb(0.05+rng()*0.09,0.42+rng()*0.3,0.32+rng()*0.34),
    hair:hslRgb(rng(),0.35+rng()*0.4,0.12+rng()*0.3),
    bodyLen:0.82+rng()*0.42,bodyH:0.82+rng()*0.4,legLen:0.78+rng()*0.55,
    neckLen:0.75+rng()*0.7,earScale:0.6+rng()*1.1,antlerScale:0.4+rng()*1.3,
    wingLen:0.8+rng()*0.55,tailLen:0.6+rng()*1.1,sizeMul:0.82+rng()*0.42,
    stripe:rng(),glow:rng()<0.34,eyes:hslRgb(hue2,0.8,0.62),
    pace:pace,planetPace:planetPace,generationYears:generationYears,
    names:{
      herb:creatureName("Herbívoros"),pred:creatureName("Depredadores"),
      fish:creatureName("Peces"),bird:creatureName("Aves"),
      human:creatureName("Habitantes")
    },
    familyName:familyName
  };
}
function markLifeStarted(source){
  if(typeof observerMode==="function"&&observerMode()) return false;
  if(lifeStarted) return false;
  /* Regla del exilio: antes de que aparezca cualquier otra vida,
     tú ya estás en el planeta. Si por alguna ruta aún no te habías
     materializado, lo haces ahora, solo y señalado, y después
     empieza la vida que siembras. */
  if(started&&typeof materializeFirstAlone==="function")
    materializeFirstAlone({announce:false});
  lifeStarted=true; lifeSource=source||"dios";
  if(!creatureDNA) creatureDNA=creatureDNAFor(worldSeed,worldType);
  var p=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  if(p){
    p.lifeStarted=true; p.lifeSource=lifeSource;
    p.dna=creatureDNA;
    if(p.ruins){ p.ruins=false; p.occupiedBy=null; }
    if(typeof SYS!=="undefined"&&SYS){
      SYS.rules=validateSystemRules(SYS);
      if(typeof sysLog==="function")
        sysLog("La vida despierta en <strong>"+p.name+"</strong>, tu único planeta, porque su dios la inicia. Los demás mundos seguirán su propio camino.");
    }
  }
  logEvent("La vida comienza en este mundo porque tú la inicias. Desde ahora evolucionará sola.","major");
  textureDirty=true;
  return true;
}
