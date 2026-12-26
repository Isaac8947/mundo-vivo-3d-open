/* ============================================================
 * Mundo Vivo 3D · 20 · Edades de la civilización y modelos CC0
 * ------------------------------------------------------------
 * Regla central (el dueño, 2026-12-20): cada civilización debe
 * construir físicamente el mundo que su conocimiento, su
 * inteligencia, su sabiduría y su infraestructura le permiten
 * construir. Las edades no son un cambio de apariencia: son
 * etapas de evolución con requisitos reales, conectadas con la
 * rama de Inteligencia y Sabiduría (mv-17) y con las
 * civilizaciones alienígenas que ya existían antes de tu caída
 * (mv-10): cada mundo avanza a su ritmo, ninguno se salta una
 * edad y cualquiera puede retroceder si su infraestructura y
 * sus instituciones colapsan (guerra, catástrofe, inestabilidad).
 *
 *   Inteligencia = comprender, investigar, inventar.
 *   Sabiduría    = organizar el conocimiento, transmitirlo y
 *                  sostener instituciones estables.
 * Una civilización puede descubrir algo avanzado y aun así no
 * poder sostenerlo: la puerta de edad pide población, ciudades,
 * dinero producido por la nación, sabiduría cultural, obras e
 * infraestructura. Las ventajas de la Tienda del Umbral aceleran
 * el camino, pero no saltan edades.
 *
 * Edificios: piezas seleccionadas de modelos open source CC0 de
 * Kenney (ver assets/models/README-modelos-cc0.md), optimizadas
 * e instanciadas (una llamada de dibujo por pieza, como el resto
 * de la ciudad), combinadas con la arquitectura procedural por
 * edad de mv-07. No cada edificio es un modelo de alto coste:
 * de lejos manda el LOD procedural y de cerca aparecen las
 * piezas CC0. Si un modelo no carga, la ciudad procedural sigue
 * completa: nada se rompe sin red.
 * Ámbito compartido: scripts clásicos en orden numérico.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ---------- Las ocho edades ----------
   tech = umbral de tecnología de ciudad (0-100) alineado con las
   habilidades puerta de mv-17. req = lo que la NACIÓN debe haber
   construido para entrar en la edad (se escala por modo con
   wisdomReqScale: Solitario pide menos, Creativo no pide). */
var CIVILIZATION_AGES=[
  {id:"piedra",name:"Edad de Piedra",tech:0,style:"piedra",
   settlement:"campamento",
   desc:"Herramientas primitivas, refugios y comunidades pequeñas alrededor de la fogata.",
   buildings:"Tiendas de piel y chozas rechonchas de cono de paja, fogatas de piedra, dólmenes y cercados.",
   capacity:"Sin comunicación tecnológica con el exterior: nadie puede contactarla ni ella puede responder.",
   req:{}},
  {id:"bronce",name:"Bronce y agricultura",tech:12,style:"bronce",
   settlement:"aldea",
   desc:"Agricultura, graneros, escritura inicial, aldeas y administración temprana.",
   buildings:"Casitas caricaturescas de madera y adobe con tejado terracota o turquesa, graneros, mercados, molinos de agua, obeliscos y fraguas.",
   capacity:"Comercio local y caminos: conoce a sus vecinos de planeta, no a otros mundos.",
   req:{pop:150,produced:40}},
  {id:"medieval",name:"Edad Medieval",tech:36,style:"medieval",
   settlement:"pueblo",
   desc:"Castillos, comercio, ejércitos y ciudades organizadas con escuelas y templos.",
   buildings:"Casas entramadas de tejado empinado de cuento, torres y murallas de piedra, templos, mercados cubiertos, molinos de viento y fuentes.",
   capacity:"Gobiernos, cultura y ejércitos propios; desconoce la tecnología espacial.",
   req:{pop:1400,produced:2200,wisdom:0.42,structureAny:["escuela","biblioteca"]}},
  {id:"industrial",name:"Edad Industrial",tech:66,style:"industrial",
   settlement:"ciudad industrial",
   desc:"Fábricas de vapor, ferrocarriles y producción masiva: la ciudad humea y crece.",
   buildings:"Vivienda obrera de ladrillo con tejado de pizarra, fábricas, chimeneas rechonchas, depósitos de agua, almacenes y locomotoras.",
   capacity:"Producción y transporte masivos; sus señales de radio apenas nacen.",
   req:{pop:9000,cities:2,produced:46000,infra:0.45,structureAny:["fabrica"]}},
  {id:"moderna",name:"Edad Moderna",tech:76,style:"moderno",
   settlement:"gran ciudad",
   desc:"Automóviles, aviación, electricidad y telecomunicaciones: el planeta se hace pequeño.",
   buildings:"Casitas de colores con tejado, bloques residenciales, oficinas, rascacielos tempranos, aeropuertos y avenidas con tráfico.",
   capacity:"Puede detectar y responder señales: el primer contacto ya es posible.",
   req:{pop:16500,cities:3,produced:105000,infra:0.50}},
  {id:"digital",name:"Edad Digital",tech:85,style:"digital",
   settlement:"metrópoli conectada",
   desc:"Computación, automatización, robótica e inteligencia artificial en red.",
   buildings:"Casas y torres de cristal pastel con gorra de color y luz de red, centros de datos, antenas, generadores y distritos tecnológicos.",
   capacity:"Diplomacia y comercio entre mundos con redes al instante; cohetes y satélites en camino.",
   req:{pop:30000,cities:4,produced:205000,wisdom:0.56,infra:0.55,stability:0.50,
        structureAny:["centroTecnologico","universidad"]}},
  {id:"espacial",name:"Edad Espacial",tech:93,style:"espacial",
   settlement:"metrópoli espacial",
   desc:"Cohetes, estaciones, colonias y naves espaciales: la civilización sale de su mundo.",
   buildings:"Hábitats cúpula de colores, hangares, plataformas de lanzamiento, estaciones y flotas mineras.",
   capacity:"Explora otros mundos, firma tratados y puede intentar colonizarlos.",
   req:{pop:57000,cities:5,produced:470000,wisdom:0.72,infra:0.60,stability:0.55}},
  {id:"futurista",name:"Futurista Tipo III–IV",tech:97,style:"futurista",
   settlement:"capital planetaria",
   desc:"Ingeniería estelar, megaestructuras y tecnologías de escala cósmica.",
   buildings:"Megatorres y hábitats de cúpula menta y violeta, anillos de levitación y autos voladores sobre la megaciudad.",
   capacity:"Colonias galácticas y el Umbral a la vista: el último escalón antes del Tipo IV.",
   req:{pop:85000,cities:7,produced:790000,wisdom:0.76,infra:0.65,stability:0.60}}
];
function ageIndexForTech(tech){
  var idx=0;
  CIVILIZATION_AGES.forEach(function(a,i){ if(tech>=a.tech) idx=i; });
  return idx;
}
function ageForTech(tech){ return CIVILIZATION_AGES[ageIndexForTech(tech)]; }
function nextAgeForTech(tech){
  var idx=ageIndexForTech(tech);
  return idx+1<CIVILIZATION_AGES.length?CIVILIZATION_AGES[idx+1]:null;
}
function ageNameForTech(tech){ return ageForTech(tech).name; }
/* Nivel máximo de evolución: la última edad (Futurista Tipo
   III–IV, nivel 8/8). Al llegar, la ciudad lo anuncia y su
   rótulo, su ficha y el panel de edades lo dicen permanente
   (pedido del dueño, 2026-12-20). */
function maxEvolutionAgeIndex(){ return CIVILIZATION_AGES.length-1; }
function isMaxEvolution(tech){
  return ageIndexForTech(tech)>=maxEvolutionAgeIndex();
}

/* ---------- Inteligencia y Sabiduría de una nación ----------
   Dos fuerzas distintas: la inteligencia inventa; la sabiduría
   sostiene. Ambas se leen de lo que la nación ya construyó. */
function nationAgeState(tribe){
  if(!tribe) return null;
  var agg=(typeof nationAggregates==="function")?nationAggregates(tribe)
    :{pop:0,cities:0,tech:0,infra:0.5,happiness:0.5};
  var tech=agg.capital?agg.capital.tech:agg.tech;
  var structures={};
  var research=0,institutions=0;
  cities.forEach(function(c){
    if(c.tribe!==tribe.id) return;
    (c.structures||[]).forEach(function(s){
      structures[s]=true;
      if(s==="escuela"||s==="biblioteca"||s==="universidad"||
         s==="centroTecnologico"||s==="observatorio") research++;
      if(s==="escuela"||s==="biblioteca"||s==="universidad"||
         s==="hospital"||s==="templo"||s==="altar") institutions++;
    });
  });
  var wisdomCulture=(tribe.culture&&tribe.culture.wisdom!==undefined)
    ?tribe.culture.wisdom:0.5;
  var intelligence=clamp(Math.round(tech*0.72+research*4+
    Math.log10(1+Math.max(0,tribe.incomeTotal||0))*1.6),0,100);
  var wisdomScore=clamp(Math.round(wisdomCulture*52+institutions*5+
    (tribe.stability||0.7)*22+(agg.infra||0.5)*10),0,100);
  var age=ageForTech(tech),next=nextAgeForTech(tech);
  return {tribe:tribe,agg:agg,tech:tech,age:age,next:next,
    intelligence:intelligence,wisdom:tribe.culture?tribe.culture.wisdom:0.5,
    wisdomScore:wisdomScore,structures:structures,
    missing:next?ageMissingForNation(tribe,agg,next,structures):[]};
}
function ageMissingForNation(tribe,agg,age,structures){
  var scale=(typeof wisdomReqScale==="function")?wisdomReqScale():1;
  if(scale===0||!age) return [];
  var req=age.req||{},missing=[];
  function need(key,label,have,fmtFn){
    if(req[key]===undefined) return;
    var want=Math.round(req[key]*scale);
    if(have<want) missing.push(label+" "+fmtFn(have)+" de "+fmtFn(want));
  }
  need("pop","habitantes de la nación",agg.pop,function(v){return fmt(v);});
  need("cities","ciudades de la nación",agg.cities,function(v){return String(v);});
  need("produced","dinero producido por la nación",
    Math.max(0,tribe.incomeTotal||0),function(v){return fmt(v);});
  if(req.wisdom!==undefined){
    var wantW=req.wisdom*(scale<1?0.9:1);
    var haveW=(tribe.culture&&tribe.culture.wisdom!==undefined)
      ?tribe.culture.wisdom:0.5;
    if(haveW<wantW) missing.push("sabiduría cultural "+
      Math.round(haveW*100)+"% de "+Math.round(wantW*100)+
      "% (escuelas, bibliotecas, instituciones estables)");
  }
  if(req.infra!==undefined&&(agg.infra||0)<req.infra)
    missing.push("infraestructura "+Math.round((agg.infra||0)*100)+
      "% de "+Math.round(req.infra*100)+"% (obras y servicios en pie)");
  if(req.stability!==undefined&&(tribe.stability||0)<req.stability)
    missing.push("estabilidad "+Math.round((tribe.stability||0)*100)+
      "% de "+Math.round(req.stability*100)+"% (sin colapso institucional)");
  if(req.structureAny&&req.structureAny.length){
    var has=req.structureAny.some(function(s){ return structures[s]; });
    if(!has){
      var names={escuela:"una escuela",biblioteca:"una biblioteca",
        universidad:"una universidad",fabrica:"una fábrica",
        centroTecnologico:"un distrito tecnológico"};
      missing.push("una obra: "+req.structureAny.map(function(s){
        return names[s]||s; }).join(" o "));
    }
  }
  return missing;
}

/* ---------- Puerta de edad y retrocesos (tu planeta) ----------
   Envuelve wisdomGateCity (mv-17): tras las habilidades puerta,
   la edad también manda. Nadie se salta una edad aunque copie
   tecnología o reciba inspiración; y si la guerra y el colapso
   dejan a una ciudad sin infraestructura ni ánimo, su tecnología
   práctica retrocede y sus edificios vuelven a la edad anterior.
   En mundos ajenos no se toca su superficie: su edad se gobierna
   a nivel planeta (abajo), sin interferir. */
var _ageGateBase=(typeof wisdomGateCity==="function")?wisdomGateCity:null;
function ageGateCity(c){
  var out=_ageGateBase?_ageGateBase(c):null;
  if(!c||(typeof observerMode==="function"&&observerMode())) return out;
  /* En Creativo no hay puertas ni colapso, pero el cambio de edad
     —y el nivel máximo de evolución— se anuncia igual. */
  var creative=(typeof isCreative==="function"&&isCreative());
  if(creative) c.ageBlocked=null;
  var tribe=tribes[c.tribe];
  var now=(typeof performance!=="undefined")?performance.now():Date.now();
  var dt=c._ageTickAt?clamp((now-c._ageTickAt)/1000,0,2):0;
  c._ageTickAt=now;
  /* Retroceso: colapso real, no un mal día. Guerra + ánimo roto +
     infraestructura caída (o estabilidad institucional por el
     suelo) erosionan el conocimiento práctico poco a poco. */
  var collapse=!creative&&tribe&&((tribe.atWar&&tribe.atWar.length>0&&
      c.happiness<0.38&&(c.infra||0.55)<0.38)||
    ((tribe.stability||0.7)<0.28&&c.happiness<0.35&&(c.infra||0.55)<0.42));
  if(collapse&&dt>0&&c.tech>4){
    c.tech=clamp(c.tech-dt*0.045,0,100);
    c.infra=clamp((c.infra||0.55)-dt*0.004,0.12,1);
  }
  /* Puerta: entrar en una edad exige lo construido, no solo
     puntos. Se frena justo en el umbral de la primera edad cuyos
     requisitos la nacion aun no cumple; una edad ya establecida
     no se arranca de golpe si la infraestructura flaquea un dia
     (para eso esta el retroceso por colapso, arriba). */
  var idx=ageIndexForTech(c.tech);
  if(!creative) c.ageBlocked=null;
  if(!creative&&tribe&&idx>=1){
    var state=nationAgeState(tribe);
    for(var ai=1;ai<=idx;ai++){
      var entering=CIVILIZATION_AGES[ai];
      if(c.tech>=entering.tech+2) continue;
      var missing=ageMissingForNation(tribe,state.agg,entering,
        state.structures);
      if(missing.length){
        c.tech=entering.tech-0.01;
        idx=ageIndexForTech(c.tech);
        c.ageBlocked={age:entering.name,missing:missing};
        break;
      }
    }
  }
  /* Anunciar el cambio de edad una sola vez por ciudad */
  if(c.ageAnnounced===undefined){ c.ageAnnounced=idx; }
  else if(idx>c.ageAnnounced){
    c.ageAnnounced=idx;
    var age=CIVILIZATION_AGES[idx];
    if(idx>=maxEvolutionAgeIndex()){
      /* Mensaje de nivel máximo de evolución: toast, crónica y
         destello dorado sobre la ciudad; el rótulo y la ficha lo
         siguen diciendo mientras se mantenga en la última edad. */
      logEvent("★ "+c.name+" está al nivel máximo de evolución: "+
        "alcanza la "+age.name+" (nivel "+(idx+1)+"/"+
        CIVILIZATION_AGES.length+"). "+age.desc+" "+age.capacity,
        "major");
      toast("★ "+c.name+" está al nivel máximo de evolución · "+
        age.name+" (nivel "+(idx+1)+"/"+CIVILIZATION_AGES.length+")",
        {priority:"importante"});
      if(typeof burst==="function")
        burst(c.lat,c.lon,"#ffd166",30,0.07,0.05);
    }else{
      logEvent(c.name+" entra en la "+age.name+": "+age.desc+
        " Ahora construye: "+age.buildings.toLowerCase(),"major");
      toast("✦ "+c.name+" · "+age.name);
    }
    buildingsDirty=true;
  }else if(idx<c.ageAnnounced){
    c.ageAnnounced=idx;
    var back=CIVILIZATION_AGES[idx];
    logEvent("Retroceso en "+c.name+": la guerra y el colapso de sus "+
      "instituciones le hacen perder infraestructura y conocimiento "+
      "práctico. Vuelve a la "+back.name+" hasta reconstruirse.","major");
    toast("⚠ "+c.name+" retrocede a la "+back.name);
    buildingsDirty=true;
  }
  return out;
}
if(_ageGateBase) wisdomGateCity=ageGateCity;

/* ---------- Edades en las civilizaciones alienígenas ----------
   Cada planeta ajeno lleva su edad según su tecnología (0-10 en
   el sistema = 0-100 en superficie). Su inteligencia y sabiduría
   salen de su carácter, gobierno, ánimo y población: unas
   apenas cazan, otras ya cruzan el sistema. La puerta de edad
   también les aplica en segundo plano y el colapso (shock de
   guerra o catástrofe) puede hacerlas retroceder. */
function planetAgeState(p){
  if(!p||!p.race) return null;
  var tech100=clamp((p.tech||0)*10,0,100);
  var age=ageForTech(tech100),next=nextAgeForTech(tech100);
  var trait=p.race.trait||"",trait2=p.race.trait2||"";
  var smart=(trait==="científicos"||trait2==="científicos"||
    trait==="ingenieros natos"||trait2==="ingenieros natos")?14:
    (trait==="comerciantes"||trait2==="comerciantes")?7:0;
  var wise=(trait==="espirituales"||trait2==="espirituales"||
    trait==="pacifistas"||trait2==="pacifistas")?12:
    (trait==="belicosos"||trait2==="belicosos")?-10:0;
  var govWise=(p.race.gov==="Consejo de sabios")?12:
    (p.race.gov==="Federación"||p.race.gov==="República")?6:
    (p.race.gov==="Dictadura militar")?-8:0;
  var intelligence=clamp(Math.round(tech100*0.78+smart+
    Math.log10((p.pop||0)+10)*1.5),0,100);
  var wisdomScore=clamp(Math.round(28+(p.happiness||0.5)*38+wise+govWise+
    ageIndexForTech(tech100)*3),0,100);
  return {age:age,next:next,tech100:tech100,
    intelligence:intelligence,wisdomScore:wisdomScore,
    capacity:age.capacity};
}
function planetAgeMissing(p,next){
  if(!next) return [];
  var req=next.req||{},missing=[];
  /* A escala planeta: población y recursos sustituyen al dinero
     producido de una nación de superficie. */
  if(req.pop!==undefined&&(p.pop||0)<req.pop*18)
    missing.push("población "+fmt(p.pop||0)+" de "+fmt(req.pop*18));
  if(req.cities!==undefined&&(p.citiesCount||0)<req.cities)
    missing.push("ciudades "+(p.citiesCount||0)+" de "+req.cities);
  if(req.produced!==undefined&&(p.resources||0)<Math.min(2400,req.produced/220))
    missing.push("recursos e infraestructura en pie");
  if(req.wisdom!==undefined&&(p.happiness||0.5)<req.wisdom-0.08)
    missing.push("instituciones estables (ánimo y sabiduría)");
  return missing;
}
var _tickSystemBase=(typeof tickSystemBackground==="function")
  ?tickSystemBackground:null;
function tickSystemAges(dt){
  if(_tickSystemBase) _tickSystemBase(dt);
  if(typeof SYS==="undefined"||!SYS||dt<=0) return;
  SYS.planets.forEach(function(p){
    if(p.isHome||!p.race) return;
    var state=planetAgeState(p);
    if(!state) return;
    /* Colapso: shock de guerra/catástrofe erosiona su edad */
    if(p.shockTimer>0&&p.tech>0.4){
      p.tech=clamp(p.tech-dt*0.0016,0,10);
      state=planetAgeState(p);
    }
    /* Puerta: sin lo construido, no entra en la edad que acaba
       de cruzar; se frena en su umbral hasta construirlo */
    var enteringIdx=ageIndexForTech(p.tech*10);
    if(enteringIdx>=1){
      var entering=CIVILIZATION_AGES[enteringIdx];
      if(p.tech*10<entering.tech+2){
        var missing=planetAgeMissing(p,entering);
        if(missing.length) p.tech=(entering.tech-0.01)/10;
        state=planetAgeState(p);
      }
    }
    var idx=ageIndexForTech(p.tech*10);
    if(p.ageAnnounced===undefined){ p.ageAnnounced=idx; return; }
    if(idx>p.ageAnnounced){
      p.ageAnnounced=idx;
      if(typeof sysLog==="function") sysLog("Los <strong>"+p.race.name+
        "</strong> de <strong>"+p.name+"</strong> entran en la "+
        CIVILIZATION_AGES[idx].name+". "+CIVILIZATION_AGES[idx].capacity+
        (idx>=maxEvolutionAgeIndex()?
          " ★ Están al nivel máximo de evolución (nivel "+(idx+1)+"/"+
          CIVILIZATION_AGES.length+").":""));
    }else if(idx<p.ageAnnounced){
      p.ageAnnounced=idx;
      p.citiesCount=Math.max(1,Math.round((p.citiesCount||2)*0.8));
      p.military=Math.round((p.military||0)*0.82);
      if(typeof sysLog==="function") sysLog("Retroceso en <strong>"+p.name+
        "</strong>: los "+p.race.name+" pierden infraestructura y "+
        "conocimiento práctico y vuelven a la "+
        CIVILIZATION_AGES[idx].name+".");
    }
  });
}
if(_tickSystemBase) tickSystemBackground=tickSystemAges;

/* ---------- Modelos CC0 seleccionados por edad ----------
   Piezas de Kenney (CC0 1.0, uso comercial sin atribución
   obligatoria; créditos en assets/models/README-modelos-cc0.md).
   Cada modelo se normaliza (base en el suelo, centrado) y se
   instancia con el sistema de piezas de mv-06: de cerca se ven
   los modelos, de lejos el LOD procedural. Si algo no carga,
   emitAgeModel devuelve false y manda el edificio procedural. */
var AGE_MODELS=[
  {id:"piedra-tienda",file:"piedra/piedra-tienda.glb",styles:["piedra"],zones:["residencial"],cap:700},
  {id:"piedra-tienda-pequena",file:"piedra/piedra-tienda-pequena.glb",styles:["piedra"],zones:["residencial","comercial"],cap:700},
  {id:"piedra-refugio",file:"piedra/piedra-refugio.glb",styles:["piedra"],zones:["comercial","admin","industrial"],cap:500},
  {id:"piedra-fogata",file:"piedra/piedra-fogata.glb",styles:["piedra","bronce"],zones:["admin","parque"],cap:300,flat:true},
  {id:"bronce-casa",file:"bronce/bronce-casa.glb",styles:["bronce"],zones:["residencial"],cap:700},
  {id:"bronce-mercado",file:"bronce/bronce-mercado.glb",styles:["bronce"],zones:["comercial"],cap:500},
  {id:"bronce-molino-agua",file:"bronce/bronce-molino-agua.glb",styles:["bronce"],zones:["industrial"],cap:260,height:true},
  {id:"bronce-obelisco",file:"bronce/bronce-obelisco.glb",styles:["bronce","medieval"],zones:["admin"],cap:220,height:true},
  {id:"bronce-fragua",file:"bronce/bronce-fragua.glb",styles:["bronce","medieval"],zones:["industrial"],cap:420},
  {id:"medieval-torre",file:"medieval/medieval-torre.glb",styles:["medieval"],zones:["admin","industrial"],cap:420},
  {id:"medieval-muralla",file:"medieval/medieval-muralla.glb",styles:["medieval"],zones:["admin"],cap:180},
  {id:"medieval-molino",file:"medieval/medieval-molino.glb",styles:["medieval"],zones:["industrial","residencial"],cap:260,height:true},
  {id:"medieval-mercado",file:"medieval/medieval-mercado.glb",styles:["medieval"],zones:["comercial"],cap:500},
  {id:"medieval-fuente",file:"medieval/medieval-fuente.glb",styles:["medieval","bronce"],zones:["admin","comercial"],cap:260},
  {id:"industrial-fabrica-a",file:"industrial/industrial-fabrica-a.glb",styles:["industrial"],zones:["industrial"],cap:520},
  {id:"industrial-fabrica-b",file:"industrial/industrial-fabrica-b.glb",styles:["industrial"],zones:["industrial","comercial"],cap:520},
  {id:"industrial-chimenea",file:"industrial/industrial-chimenea.glb",styles:["industrial"],zones:["industrial"],cap:320,height:true},
  {id:"industrial-deposito",file:"industrial/industrial-deposito.glb",styles:["industrial","moderno"],zones:["industrial","admin"],cap:220,height:true},
  {id:"industrial-locomotora",file:"industrial/industrial-locomotora.glb",styles:["industrial"],zones:["industrial"],cap:90,rare:true},
  {id:"moderna-casa",file:"moderna/moderna-casa.glb",styles:["moderno"],zones:["residencial"],cap:620},
  {id:"moderna-oficinas-a",file:"moderna/moderna-oficinas-a.glb",styles:["moderno","digital"],zones:["comercial","admin"],cap:620,height:true},
  {id:"moderna-oficinas-b",file:"moderna/moderna-oficinas-b.glb",styles:["moderno","digital"],zones:["comercial","residencial"],cap:620,height:true},
  {id:"moderna-torre",file:"moderna/moderna-torre.glb",styles:["moderno"],zones:["residencial","comercial"],cap:520,height:true},
  {id:"digital-rascacielos",file:"digital/digital-rascacielos.glb",styles:["digital","futurista"],zones:["comercial","admin"],cap:420,height:true},
  {id:"digital-antena",file:"digital/digital-antena.glb",styles:["digital","espacial","futurista"],zones:["admin","comercial"],cap:300},
  {id:"digital-generador",file:"digital/digital-generador.glb",styles:["digital","espacial","futurista"],zones:["industrial"],cap:420},
  {id:"espacial-hangar",file:"espacial/espacial-hangar.glb",styles:["espacial","futurista"],zones:["industrial","admin"],cap:420},
  {id:"espacial-habitat",file:"espacial/espacial-habitat.glb",styles:["espacial","futurista"],zones:["residencial","admin"],cap:520}
];
var ageModelParts={};   /* id -> {prims:[part...],size:{x,y,z},def} */
var ageModelTextures={};
var ageModelsStarted=false,ageModelDirtyAt=0;
function ageModelTexture(kit){
  if(ageModelTextures[kit]) return ageModelTextures[kit];
  var tex=new THREE.TextureLoader().load("assets/models/texturas/colormap-"+kit+".png");
  tex.encoding=THREE.sRGBEncoding;
  tex.flipY=false;
  tex.anisotropy=4;
  ageModelTextures[kit]=tex;
  return tex;
}
function registerAgeModel(def,scene){
  if(typeof three==="undefined"||!three.ready||!three.cityParts) return false;
  scene.updateMatrixWorld(true);
  var prims=[],size=null;
  scene.traverse(function(node){
    if(!node.isMesh||!node.geometry) return;
    var geo=node.geometry.clone();
    geo.applyMatrix4(node.matrixWorld);
    geo.computeBoundingBox();
    var bb=geo.boundingBox;
    var cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;
    geo.translate(-cx,-bb.min.y,-cz);
    geo.computeBoundingBox();
    var s={x:Math.max(0.01,bb.max.x-bb.min.x),
           y:Math.max(0.01,bb.max.y-bb.min.y),
           z:Math.max(0.01,bb.max.z-bb.min.z)};
    if(!size) size=s;
    else{ size.x=Math.max(size.x,s.x); size.y=Math.max(size.y,s.y);
          size.z=Math.max(size.z,s.z); }
    var srcMat=Array.isArray(node.material)?node.material[0]:node.material;
    var mat;
    if(srcMat&&srcMat.name&&srcMat.name.indexOf("colormap:")===0){
      mat=new THREE.MeshLambertMaterial({
        map:ageModelTexture(srcMat.name.slice(9))});
    }else{
      mat=new THREE.MeshLambertMaterial({
        color:srcMat&&srcMat.color?srcMat.color.clone():0xffffff});
    }
    var part=makePart(geo,mat,def.cap||500,three.cityGroup,true,true);
    var key="model_"+def.id.replace(/-/g,"_")+"_"+prims.length;
    three.cityParts[key]=part;
    prims.push(part);
  });
  if(!prims.length) return false;
  ageModelParts[def.id]={prims:prims,size:size,def:def};
  var now=Date.now();
  if(now-ageModelDirtyAt>700){ ageModelDirtyAt=now; buildingsDirty=true; }
  return true;
}
function loadAgeModels(tries){
  tries=tries||0;
  if(ageModelsStarted) return;
  if(typeof THREE==="undefined"||!THREE.GLTFLoader||
     typeof three==="undefined"||!three.ready){
    if(tries<40) setTimeout(function(){ loadAgeModels(tries+1); },600);
    return;
  }
  ageModelsStarted=true;
  var loader=new THREE.GLTFLoader();
  AGE_MODELS.forEach(function(def){
    loader.load("assets/models/"+def.file,function(gltf){
      try{ registerAgeModel(def,gltf.scene); }catch(e){ /* procedural manda */ }
    },undefined,function(){ /* sin modelo: procedural, sin romper */ });
  });
}
/* ¿Este lote se construye con una pieza CC0? Selección estable
   por semilla: el mismo lote siempre elige lo mismo. */
function emitAgeModel(parts,frame,spec,detail){
  if(detail<2||!spec) return false;
  var style=spec.ageStyle||(spec.tpl?spec.tpl.style:null);
  if(!style) return false;
  var zone=spec.zone||"residencial";
  var pool=AGE_MODELS.filter(function(m){
    return m.styles.indexOf(style)>=0&&m.zones.indexOf(zone)>=0&&
      ageModelParts[m.id];
  });
  if(!pool.length) return false;
  var h=(typeof hash2==="function")
    ?hash2((spec.seed||1)*3.17,zone.length*7.3+style.length):0.5;
  var tier=(typeof effectiveTier==="function")?effectiveTier():2;
  var chance=detail>=4?0.72:detail>=3?0.58:0.34;
  if(zone==="admin"||zone==="industrial") chance+=0.14;
  if(tier<=0) chance*=0.55;
  if(h>chance) return false;
  var def=pool[Math.floor(h*13.73)%pool.length];
  if(def.rare&&h>0.16) def=pool[0];
  var model=ageModelParts[def.id];
  if(!model) return false;
  var w=spec.w||0.009,d=spec.d||w;
  var s;
  /* La pieza vive dentro de la huella reservada de su casa
     (mv-07): nunca mas ancha que 1.32 veces el edificio, para
     que ninguna casa se monte sobre la vecina. */
  if(def.height){
    var targetH=Math.max(spec.h||0.01,(spec.floors||2)*0.0032)*1.35;
    s=targetH/model.size.y;
    s=Math.min(s,Math.max(w,d)*1.32/Math.max(model.size.x,model.size.z));
  }else{
    s=Math.min(w/model.size.x,d/model.size.z)*1.18;
  }
  if(def.flat) s=Math.min(w,d)*1.32/Math.max(model.size.x,model.size.z);
  var maxH={piedra:0.013,bronce:0.018,medieval:0.026,industrial:0.024,
    moderno:0.050,digital:0.068,espacial:0.034,futurista:0.078}[style]||0.04;
  if(s*model.size.y>maxH) s=maxH/model.size.y;
  if(!(s>0)||!isFinite(s)) return false;
  var aging=spec.aging||1;
  var tint=[aging,aging,aging];
  model.prims.forEach(function(part){
    addPart(part,frame,0,0,0,s,s,s,tint);
  });
  return true;
}

/* ---------- Panel de edades en Evolución ---------- */
function escAge(v){
  return (typeof escapeGuideHtml==="function")?escapeGuideHtml(v):String(v);
}
function bestNationAgeState(){
  var best=null;
  (typeof tribes!=="undefined"?tribes:[]).forEach(function(t){
    var st=nationAgeState(t);
    if(st&&st.agg.cities>0&&(!best||st.tech>best.tech)) best=st;
  });
  return best;
}
function agesPanelHTML(){
  var st=bestNationAgeState();
  var currentIdx=st?ageIndexForTech(st.tech):0;
  var html='<h3>Edades de la civilización</h3>'+
    '<p class="senda-sub">Cada civilización construye físicamente lo que su '+
    'conocimiento, su inteligencia, su sabiduría y su infraestructura le '+
    'permiten. Ninguna se salta una edad; si colapsa, retrocede. Las '+
    'ventajas de la tienda aceleran el camino, no saltan edades.</p>';
  html+='<div class="senda-stages edades-timeline">'+CIVILIZATION_AGES.map(
    function(a,i){
      return '<span class="senda-stage'+(i<currentIdx?" done":
        i===currentIdx?" now":"")+'" title="'+escAge(a.desc)+'">'+
        escAge(a.name)+"</span>";
    }).join("")+"</div>";
  if(st){
    var age=st.age,next=st.next;
    html+='<div class="senda-grid">'+
      '<div class="senda-card"><h4>'+escAge(age.name)+' · los '+
        escAge(st.tribe.name)+'</h4><p>'+escAge(age.desc)+
        "<br><strong>Construye:</strong> "+escAge(age.buildings)+
        "<br><strong>Alcance:</strong> "+escAge(age.capacity)+"</p></div>"+
      '<div class="senda-card"><h4>Inteligencia y Sabiduría</h4>'+
        '<p>Inteligencia <strong>'+st.intelligence+' / 100</strong> · '+
        'comprender, investigar, inventar.</p>'+
        '<div class="senda-meter"><i style="width:'+st.intelligence+'%"></i></div>'+
        '<p>Sabiduría <strong>'+st.wisdomScore+' / 100</strong> · organizar '+
        'el conocimiento y sostener instituciones estables.</p>'+
        '<div class="senda-meter"><i style="width:'+st.wisdomScore+'%"></i></div>'+
        "</div></div>";
    html+='<div class="senda-next"><strong>'+
      (next?"Siguiente edad: "+escAge(next.name)+" (tecnología "+next.tech+")"
           :"★ Nivel máximo de evolución alcanzado: "+escAge(age.name)+
            " (nivel "+CIVILIZATION_AGES.length+"/"+
            CIVILIZATION_AGES.length+"), rumbo al Tipo IV")+"</strong><p>"+
      (next?(st.missing.length
        ?"Falta construir: "+escAge(st.missing.join(" · "))+"."
        :"Puerta abierta: su tecnología ya puede cruzar a la "+escAge(next.name)+".")
        :"Esta civilización está al nivel máximo de evolución. "+
         "Ingeniería estelar y megaestructuras: el Umbral está a la vista.")+
      "</p></div>";
  }else{
    html+='<div class="senda-next"><strong>Aún sin civilización</strong><p>'+
      'Cuando nazca tu primera ciudad empezará en la Edad de Piedra y '+
      'cada edad pedirá población, obras, dinero producido y sabiduría. '+
      'Las civilizaciones alienígenas ya van por su propia edad en los '+
      'mundos vecinos: obsérvalas en el sistema solar.</p></div>';
  }
  html+='<p class="edades-credits">Casas de cada edad en estilo '+
    'caricaturesco propio, tipo diorama low-poly: cuerpos rechonchos, '+
    'tejados grandes de color con alero y buhardilla y colores '+
    'saturados que se leen desde lejos, combinados de cerca con '+
    'piezas seleccionadas de modelos open source CC0 de Kenney '+
    '(uso libre, incluso comercial), todo instanciado para el celular.</p>';
  return html;
}
function renderAgesPanel(){
  var box=document.getElementById("edadesCiv");
  if(!box) return;
  if(typeof paneVisible==="function"&&!paneVisible("evolucion")) return;
  var html=agesPanelHTML();
  if(box.innerHTML!==html) box.innerHTML=html;
}
/* Ficha de planeta ajeno: su edad, su inteligencia y su alcance */
function planetAgeHTML(p){
  var st=planetAgeState(p);
  if(!st) return "";
  var missing=st.next?planetAgeMissing(p,st.next):[];
  return '<div class="d-race"><h4>Edad de su civilización: '+
    escAge(st.age.name)+'</h4><p>'+escAge(st.age.desc)+
    "<br><strong>Construye:</strong> "+escAge(st.age.buildings)+
    "<br><strong>Alcance:</strong> "+escAge(st.capacity)+
    "<br>Inteligencia <strong style=\"color:var(--text)\">"+st.intelligence+
    " / 100</strong> · Sabiduría <strong style=\"color:var(--text)\">"+
    st.wisdomScore+" / 100</strong>."+
    (st.next?"<br>Siguiente edad: <strong style=\"color:var(--text)\">"+
      escAge(st.next.name)+"</strong>"+
      (missing.length?" · le falta: "+escAge(missing.join(" · "))
                     :" · puerta abierta")+"."
      :"<br><strong style=\"color:var(--text)\">★ Está al nivel máximo "+
       "de evolución</strong> (nivel "+CIVILIZATION_AGES.length+"/"+
       CIVILIZATION_AGES.length+").")+
    (p.shockTimer>0?"<br><strong style=\"color:var(--text)\">En crisis:</strong> "+
      "si su infraestructura sigue cayendo, puede retroceder de edad.":"")+
    "</p></div>";
}
function initAges(){
  loadAgeModels(0);
  renderAgesPanel();
  setInterval(renderAgesPanel,3000);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",initAges);
else initAges();

window.MVEdades={ages:CIVILIZATION_AGES,ageForTech:ageForTech,
  nationState:nationAgeState,planetState:planetAgeState,
  modelsLoaded:function(){ return Object.keys(ageModelParts).length; }};
