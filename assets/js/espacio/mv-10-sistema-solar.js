/* ============================================================
 * Mundo Vivo 3D · 10 · Sistema solar, red interplanetaria y guardado
 * ------------------------------------------------------------
 * Sistema solar de semilla unica, planetas vecinos con vida autonoma,
 * red interplanetaria, viajes y modo observador, mundos persistentes
 * y guardado/descarga/importacion de partida.
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Sistema solar con semilla única =================
   Cada sistema nace de una semilla: la misma semilla siempre crea el
   mismo sol, los mismos planetas, biomas y razas; una semilla nueva
   crea un sistema que no ha existido nunca. Las razas avanzan de
   tecnología solas, colonizan, comercian, guerrean y sufren eventos
   galácticos: supernovas, cuásares, púlsares, llamaradas y cometas.
   Puedes bajar a cualquier planeta y jugarlo como Mundo Vivo. */
var viewMode="planet";
var SYS=null, sysSel=0, sysFollow=false, sysLabelsOn=true;
var sysScene=null, sysCam=null, sysRoot=null, sysBuiltSeed=null;
var sysGeneration=0, sysBuiltGeneration=-1;
var sysMeshes=[], sysMoons=[], sysShips=[], sysFar=[], sysLabelEls=[];
var sysStarMesh=null, sysCorona=null, sysBelt=null, sysComet=null, sysShock=null;
var sysAz=0.75, sysEl=0.52, sysDist=48, sysDistT=48;
var sysTarget={x:0,y:0,z:0};
var sysTime=0, sysEventTimer=22, sysUiTimer=0, sysBannerUntil=0, sysFlashV=0;
var currentSysPlanetId=null;
var sysPointers=new Map(), sysDrag=null, sysPinch=null, sysLastTap={t:0,x:0,y:0};
var sysMenuOpen=false, sysDetailOpen=false, sysUiHidden=false;
var sysViewName="sistema", sysAutoFit=true, sysFitSignature="";
var sysRulesSignature="", sysLogSignature="";
var sysTexQueue=[], sysTexTimer=0, sysSnapshotTimer=0, sysZoomRate=7;
var sysMilestoneAt=0;

function sysSeedHash(str){
  var h1=1779033703,h2=3144134277,h3=1013904242,h4=2773480762;
  for(var i=0;i<str.length;i++){
    var k=str.charCodeAt(i);
    h1=h2^Math.imul(h1^k,597399067); h2=h3^Math.imul(h2^k,2869860233);
    h3=h4^Math.imul(h3^k,951274213); h4=h1^Math.imul(h4^k,2716044179);
  }
  h1=Math.imul(h3^(h1>>>18),597399067); h2=Math.imul(h4^(h2>>>22),2869860233);
  h3=Math.imul(h1^(h3>>>17),951274213); h4=Math.imul(h2^(h4>>>19),2716044179);
  return (h1^h2^h3^h4)>>>0;
}
function sysRngFrom(seedStr){
  var a=sysSeedHash(seedStr)||1;
  return function(){
    a|=0; a=a+0x6D2B79F5|0;
    var t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
function newSeedCode(){
  var chars="ABCDEFGHJKMNPQRSTUVWXYZ23456789", s="";
  for(var i=0;i<4;i++) s+=chars[Math.floor(Math.random()*chars.length)];
  var n=Math.floor(Math.random()*90000)+10000;
  var t=(Date.now()%46656).toString(36).toUpperCase();
  while(t.length<3) t="0"+t;
  return s+"-"+n+"-"+t;
}
var SYS_SYL_A=["Ka","Ze","Thal","Or","Mi","Va","Xan","Lu","Ser","No","Ael","Bra","Cy","Dra","Eon","Fa","Gal","Hel","Io","Ja","Kor","Ly","Mor","Ny","Os","Py","Qua","Rho","Sol","Ta","Ul","Vey","Wyn","Xy","Ya","Zor","An","El","Is","On"];
var SYS_SYL_B=["ris","dor","mia","th","on","ara","ek","is","or","una","ax","el","ia","os","ur","eth","ina","or"," Prime"," Minor"," Mayor"," Menor"];
function sysName(rng,used){
  for(var tries=0;tries<40;tries++){
    var n=SYS_SYL_A[Math.floor(rng()*SYS_SYL_A.length)]+SYS_SYL_B[Math.floor(rng()*SYS_SYL_B.length)];
    if(rng()<0.22) n+=SYS_SYL_B[Math.floor(rng()*14)];
    n=n.replace(/\s+/g," ").trim();
    if(!used[n]){ used[n]=true; return n; }
  }
  return "Mundo "+Math.floor(rng()*900+100);
}
var SYS_STARS=[
  {id:"amarilla",label:"Estrella amarilla tipo G",color:0xffd98a,css:"#ffd98a",r:2.6,lum:1,temp:"5.800 K",w:34},
  {id:"naranja",label:"Estrella naranja tipo K",color:0xffab5e,css:"#ffab5e",r:2.3,lum:0.72,temp:"4.600 K",w:22},
  {id:"enana-roja",label:"Enana roja tipo M",color:0xff6a4d,css:"#ff6a4d",r:1.8,lum:0.42,temp:"3.200 K",w:18},
  {id:"azul",label:"Gigante azul tipo B",color:0xa9c8ff,css:"#a9c8ff",r:3.3,lum:1.9,temp:"14.000 K",w:10},
  {id:"blanca",label:"Estrella blanca tipo A",color:0xf2f6ff,css:"#f2f6ff",r:2.8,lum:1.35,temp:"8.500 K",w:9},
  {id:"binaria",label:"Estrella binaria",color:0xffc978,css:"#ffc978",r:2.1,lum:1.15,temp:"5.400 + 4.100 K",w:5},
  {id:"supergigante",label:"Supergigante roja",color:0xff7a52,css:"#ff7a52",r:4.1,lum:2.4,temp:"3.600 K",w:2}
];
/* Paletas por bioma: [océano profundo, mar, tierra baja, tierra, altura, cumbre] */
var SYS_TYPES={
  rocoso:{label:"Rocoso",world:"equilibrado",hab:0.62,atmo:"Nitrógeno y oxígeno",
    biomes:["Praderas templadas","Bosques mixtos","Cordilleras","Llanuras fluviales"],
    pal:[[10,52,110],[28,110,170],[96,168,92],[70,140,80],[138,128,118],[238,244,248]],sea:0.52},
  oceanico:{label:"Oceánico",world:"oceanico",hab:0.9,atmo:"Húmeda, rica en oxígeno",
    biomes:["Océano global","Arrecifes bioluminiscentes","Archipiélagos","Fosas abisales"],
    pal:[[4,32,92],[10,92,168],[38,178,190],[64,190,140],[120,180,120],[240,248,240]],sea:0.72},
  selvatico:{label:"Selvático",world:"archipielago",hab:0.88,atmo:"Densa y cálida",
    biomes:["Selva ecuatorial","Manglares","Ríos gigantes","Bosque de niebla"],
    pal:[[8,60,90],[20,120,130],[34,150,70],[18,110,52],[90,140,80],[220,240,220]],sea:0.5},
  desertico:{label:"Desértico",world:"desertico",hab:0.4,atmo:"Seca y fina",
    biomes:["Dunas móviles","Cañones rojos","Oasis salados","Mesetas de basalto"],
    pal:[[70,90,110],[120,130,130],[232,186,110],[214,150,84],[170,104,66],[246,224,180]],sea:0.18},
  glacial:{label:"Glacial",world:"glacial",hab:0.42,atmo:"Fría, con auroras",
    biomes:["Casquetes polares","Tundra","Océano bajo hielo","Glaciares azules"],
    pal:[[16,60,110],[60,140,190],[190,220,238],[220,238,248],[240,248,255],[255,255,255]],sea:0.46},
  volcanico:{label:"Volcánico",world:"volcanico",hab:0.3,atmo:"Azufre y ceniza",
    biomes:["Mares de lava","Calderas activas","Campos de obsidiana","Géiseres"],
    pal:[[40,20,24],[90,34,28],[70,58,60],[96,74,66],[140,110,96],[255,110,40]],sea:0.3,lava:true},
  cristalino:{label:"Cristalino",world:"equilibrado",hab:0.55,atmo:"Iridiscente",
    biomes:["Bosques de cristal","Llanuras de cuarzo","Lagos espejo","Cavernas luminosas"],
    pal:[[30,40,120],[90,90,200],[150,170,240],[190,160,240],[230,210,255],[255,255,255]],sea:0.42,crystal:true},
  toxico:{label:"Tóxico",world:"volcanico",hab:0.22,atmo:"Ácida y densa",
    biomes:["Nubes de ácido","Pantanos químicos","Lluvia corrosiva","Hongos gigantes"],
    pal:[[60,70,20],[120,150,40],[170,190,70],[140,160,60],[200,200,110],[240,240,170]],sea:0.44},
  metalico:{label:"Metálico",world:"desertico",hab:0.28,atmo:"Casi sin atmósfera",
    biomes:["Llanuras de hierro","Crateres de impacto","Venas de cobre","Desiertos de óxido"],
    pal:[[50,44,48],[96,80,76],[150,110,90],[128,96,84],[180,150,130],[226,210,196]],sea:0.12},
  fungico:{label:"Fúngico",world:"archipielago",hab:0.8,atmo:"Esporas y humedad",
    biomes:["Bosques de setas","Redes miceliales","Pantanos luminosos","Copas espora"],
    pal:[[24,50,70],[60,120,120],[110,170,110],[150,120,190],[200,160,220],[245,230,250]],sea:0.48},
  gaseoso:{label:"Gigante gaseoso",world:"oceanico",hab:0.08,atmo:"Hidrógeno y helio",
    biomes:["Bandas de tormentas","Vórtices eternos","Lluvia de diamantes","Auroras polares"],
    pal:[[120,90,70],[190,150,110],[226,196,150],[200,160,120],[240,220,190],[255,244,224]],sea:0,gas:true},
  anillado:{label:"Gigante anillado",world:"glacial",hab:0.1,atmo:"Hidrógeno frío",
    biomes:["Anillos de hielo","Tormentas azules","Lunas pastoras","Vórtices polares"],
    pal:[[40,70,130],[90,140,200],[160,200,240],[130,180,230],[200,230,250],[255,255,255]],sea:0,gas:true,ring:true}
};
/* Cuánto tiñe la paleta orbital la superficie jugable de cada tipo:
   los mundos exóticos se reconocen al instante al bajar a ellos. */
var SYS_BLEND={rocoso:0.38,oceanico:0.55,selvatico:0.62,desertico:0.60,
  glacial:0.55,volcanico:0.68,cristalino:0.78,toxico:0.75,metalico:0.72,
  fungico:0.72,gaseoso:0.60,anillado:0.60};
function paletteForPlanet(p){
  return {pal:p.palette||p.cfg.pal,blend:p.paletteBlend||SYS_BLEND[p.type]||0.55,type:p.type};
}
function worldTypeForPlanet(p){ return p.surfaceWorldType||(p.cfg.gas?"glacial":p.cfg.world); }
var SYS_RACE_FORMS=[
  {form:"Humanoides",desc:"de dos piernas y manos hábiles"},
  {form:"Acuáticos",desc:"que respiran bajo el agua y construyen ciudades sumergidas"},
  {form:"Insectoides",desc:"organizados en colmenas con una mente compartida"},
  {form:"Cristalinos",desc:"seres de silicio que se comunican con luz"},
  {form:"Vegetales",desc:"árboles caminantes de vida larguísima"},
  {form:"Robóticos",desc:"máquinas que heredaron el mundo de sus creadores"},
  {form:"Aviares",desc:"alados que anidan en ciudades colgantes"},
  {form:"Fungoides",desc:"una red de micelio con conciencia colectiva"},
  {form:"Reptilianos",desc:"de sangre fría y memoria ancestral"},
  {form:"Energéticos",desc:"plasma consciente que habita campos magnéticos"}
];
/* Escala /10 alineada con Inteligencia y Sabiduría (mv-17):
   nadie mira al espacio antes de la cohetería (8,8). */
var SYS_TECH=["Edad de piedra","Herramientas y caza","Agricultura y graneros","Rueda y escritura","Vela y metalurgia","Medicina e imprenta","Vapor y electricidad","Automóvil y aviación","Redes y cohetería","Órbita y estaciones","Civilización interestelar"];
var SYS_GOVS=["República","Imperio","Confederación","Teocracia","Colmena","Monarquía","Federación","Consejo de sabios","Dictadura militar","Comuna libre"];
var SYS_TRAITS=["curiosos","belicosos","pacifistas","comerciantes","espirituales","ingenieros natos","nómadas","reservados","artistas","expansionistas","científicos","honorables"];
var SYS_SHAPES=["Esférico","Achatado por rotación","Irregular rocoso","Alargado","Con anillos","Con lunas","Planeta doble"];

function sysPickW(rng,items){
  var total=0,i; for(i=0;i<items.length;i++) total+=items[i].w||1;
  var r=rng()*total;
  for(i=0;i<items.length;i++){ r-=items[i].w||1; if(r<=0) return items[i]; }
  return items[items.length-1];
}
/* ---------- Reglas de la semilla ----------
   Una semilla no tira planetas al azar sin más: primero diseña la
   arquitectura y después la comprueba. Cada planeta ocupa un carril
   orbital propio, las bandas de perihelio/afelio no se cruzan, ningún
   tipo primario se repite, las familias vecinas son distintas, los
   gigantes viven fuera, hay una zona habitable de verdad, el cinturón
   ocupa un hueco vacío, cada planeta tiene biomas y criaturas
   potenciales propios… y el sistema YA viene habitado: civilizaciones
   alienígenas evolucionaron aquí mucho antes de tu caída. Solo tu
   planeta hogar está desnudo, porque el ancla del Umbral solo puede
   fijarse en un mundo sin civilización ni fe ajena que la rechace. */
var SYS_RULES_VERSION=3;
var SYS_FAMILIES={rocoso:"terrestre",oceanico:"acuático",selvatico:"vivo",
  fungico:"vivo",desertico:"árido",glacial:"frío",volcanico:"extremo",
  toxico:"extremo",metalico:"extremo",cristalino:"exótico",
  gaseoso:"gigante",anillado:"gigante"};
var SYS_TYPE_TRAITS={
  rocoso:{radius:[0.68,1.08],water:[28,68],density:1.0,tempMod:0},
  oceanico:{radius:[0.82,1.16],water:[74,96],density:0.92,tempMod:-2},
  selvatico:{radius:[0.74,1.12],water:[42,72],density:0.95,tempMod:6},
  desertico:{radius:[0.62,1.0],water:[2,18],density:0.98,tempMod:18},
  glacial:{radius:[0.68,1.1],water:[34,70],density:0.9,tempMod:-28},
  volcanico:{radius:[0.56,0.94],water:[0,16],density:1.08,tempMod:38},
  cristalino:{radius:[0.72,1.14],water:[18,52],density:1.04,tempMod:-8},
  toxico:{radius:[0.66,1.04],water:[12,44],density:0.96,tempMod:24},
  metalico:{radius:[0.56,0.94],water:[0,10],density:1.28,tempMod:8},
  fungico:{radius:[0.74,1.1],water:[38,70],density:0.88,tempMod:3},
  gaseoso:{radius:[1.54,2.14],water:[0,4],density:0.52,tempMod:-35},
  anillado:{radius:[1.42,1.92],water:[0,4],density:0.58,tempMod:-45}
};
var SYS_FEATURES={
  rocoso:["Continentes fragmentados","Una cordillera ecuatorial","Mesetas antiguas","Valles fluviales gigantes"],
  oceanico:["Un océano sin orillas visibles","Arrecifes que brillan de noche","Corrientes circulares eternas","Islas volcánicas dispersas"],
  selvatico:["Una selva que cubre un hemisferio","Ríos anchos como mares","Copas altas como montañas","Manglares continentales"],
  desertico:["Dunas que migran con el viento","Cañones de paredes rojas","Oasis salados brillantes","Mesetas de basalto negro"],
  glacial:["Casquetes que llegan al ecuador","Glaciares azules en movimiento","Un océano bajo el hielo","Auroras casi permanentes"],
  volcanico:["Mares de lava en la cara nocturna","Calderas encadenadas","Géiseres de azufre","Islas que nacen y se hunden"],
  cristalino:["Bosques de cristal que cantan","Llanuras de cuarzo espejo","Cavernas luminosas","Lagos que reflejan dos cielos"],
  toxico:["Nubes ácidas en espiral","Pantanos químicos verdes","Hongos gigantes tóxicos","Lluvias corrosivas estacionales"],
  metalico:["Llanuras de hierro pulido","Venas de cobre expuestas","Crateres con fondo metálico","Desiertos de óxido rojo"],
  fungico:["Una red micelial planetaria","Bosques de setas luminosas","Esporas que tiñen el cielo","Pantanos de luz violeta"],
  gaseoso:["Una tormenta mayor que un planeta","Bandas que giran en sentidos opuestos","Lluvia de diamantes en profundidad","Vórtices polares hexagonales"],
  anillado:["Anillos con una división oscura","Lunas pastoras entre el hielo","Tormentas azules bajo los anillos","Sombras de anillos sobre las nubes"]
};
var SYS_RACE_FORMS_BY_TYPE={
  rocoso:["Humanoides","Reptilianos","Aviares","Robóticos"],
  oceanico:["Acuáticos","Humanoides","Energéticos"],
  selvatico:["Vegetales","Aviares","Insectoides","Humanoides"],
  fungico:["Fungoides","Insectoides","Vegetales"],
  cristalino:["Cristalinos","Energéticos","Robóticos"],
  desertico:["Reptilianos","Insectoides","Humanoides"],
  glacial:["Humanoides","Cristalinos","Robóticos"],
  metalico:["Robóticos","Cristalinos"],
  toxico:["Insectoides","Fungoides","Energéticos"],
  volcanico:["Reptilianos","Energéticos","Robóticos"],
  gaseoso:["Energéticos","Aviares"],
  anillado:["Cristalinos","Energéticos","Aviares"]
};
function sysShuffle(rng,arr){
  var a=arr.slice();
  for(var i=a.length-1;i>0;i--){
    var j=Math.floor(rng()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t;
  }
  return a;
}
function sysWeightedPairs(rng,pairs){
  var total=0,i;
  for(i=0;i<pairs.length;i++) total+=Math.max(0,pairs[i][1]);
  if(total<=0) return null;
  var r=rng()*total;
  for(i=0;i<pairs.length;i++){ r-=Math.max(0,pairs[i][1]); if(r<=0) return pairs[i][0]; }
  return pairs[pairs.length-1][0];
}
function sysUniqueCount(values){
  var seen={}, n=0;
  values.forEach(function(v){ if(!seen[v]){ seen[v]=true; n++; } });
  return n;
}
function sysTintPalette(pal,rng){
  var mult=[0.92+rng()*0.17,0.92+rng()*0.17,0.92+rng()*0.17];
  var lift=-6+rng()*12;
  return pal.map(function(c){
    return [0,1,2].map(function(i){
      return clamp(Math.round(c[i]*mult[i]+lift),0,255);
    });
  });
}
function sysPlanetExtent(p){
  var extent=p.radius*1.12;
  if(p.ring) extent=Math.max(extent,p.radius*2.45);
  if(p.moonExtent) extent=Math.max(extent,p.moonExtent);
  if(p.shape==="Planeta doble") extent=Math.max(extent,p.radius*3.02);
  return extent;
}
function sysZoneLabel(lane,habLane){
  if(lane<habLane-1) return "Interior";
  if(lane===habLane-1) return "Templada interior";
  if(lane===habLane) return "Zona habitable";
  if(lane===habLane+1) return "Templada exterior";
  return "Exterior";
}
function sysTypeAllowed(type,lane,count,habLane){
  if(type==="gaseoso"||type==="anillado") return lane>habLane&&lane>=count-3;
  if(type==="volcanico"||type==="toxico") return lane<habLane;
  if(type==="oceanico"||type==="selvatico"||type==="fungico")
    return lane>=habLane-1&&lane<=habLane+1;
  if(type==="desertico") return lane<=habLane;
  if(type==="glacial"||type==="cristalino") return lane>=habLane;
  if(type==="metalico") return lane!==habLane;
  return true;
}
function sysTypePool(lane,count,habLane){
  if(lane<habLane-1) return [["volcanico",26],["desertico",24],["metalico",20],["toxico",16],["rocoso",14]];
  if(lane===habLane-1) return [["desertico",22],["rocoso",22],["selvatico",18],["oceanico",16],["fungico",12],["toxico",10]];
  if(lane===habLane) return [["rocoso",26],["oceanico",24],["selvatico",20],["fungico",16],["cristalino",8],["desertico",6]];
  if(lane===habLane+1) return [["glacial",22],["cristalino",20],["rocoso",18],["oceanico",14],["fungico",12],["metalico",14]];
  return [["gaseoso",26],["anillado",22],["glacial",18],["cristalino",16],["metalico",12],["rocoso",6]];
}
function chooseSystemTypes(rng,count,habLane,reservedType,reservedLane){
  var life=["rocoso","oceanico","selvatico","fungico"];
  var extreme=["volcanico","toxico","metalico","desertico","glacial","cristalino"];
  for(var attempt=0;attempt<110;attempt++){
    var types=new Array(count).fill(null), used={}, ok=true;
    function place(lane,type){
      if(lane<0||lane>=count||types[lane]||used[type]) return false;
      types[lane]=type; used[type]=true; return true;
    }
    if(reservedType&&!place(reservedLane,reservedType)) ok=false;
    if(ok&&!types[habLane]){
      var habType=sysWeightedPairs(rng,life.filter(function(t){return !used[t];})
        .map(function(t){return [t,t==="rocoso"?30:t==="oceanico"?27:t==="selvatico"?23:20];}));
      if(!habType||!place(habLane,habType)) ok=false;
    }
    var giantTarget=count<=5?(rng()<0.78?1:0):count<=7?1:(rng()<0.55?2:1);
    var giantCount=types.filter(function(t){return t==="gaseoso"||t==="anillado";}).length;
    var giantLanes=sysShuffle(rng,[count-1,count-2,count-3].filter(function(lane){
      return lane>habLane&&lane>=0&&!types[lane];
    }));
    var giantTypes=sysShuffle(rng,["gaseoso","anillado"].filter(function(t){return !used[t];}));
    while(ok&&giantCount<giantTarget){
      if(!giantLanes.length||!giantTypes.length){ ok=false; break; }
      if(place(giantLanes.shift(),giantTypes.shift())) giantCount++;
      else ok=false;
    }
    if(ok&&!types.some(function(t){return extreme.indexOf(t)>=0;})){
      var extremeLanes=sysShuffle(rng,types.map(function(t,i){return i;}).filter(function(lane){
        return !types[lane]&&lane!==habLane;
      }));
      var placedExtreme=false;
      for(var ei=0;ei<extremeLanes.length&&!placedExtreme;ei++){
        var lane=extremeLanes[ei];
        var options=sysShuffle(rng,extreme.filter(function(t){
          return !used[t]&&sysTypeAllowed(t,lane,count,habLane);
        }));
        if(options.length) placedExtreme=place(lane,options[0]);
      }
      if(!placedExtreme) ok=false;
    }
    for(var lane2=0;ok&&lane2<count;lane2++){
      if(types[lane2]) continue;
      var familyCount={};
      types.forEach(function(t){ if(t) familyCount[SYS_FAMILIES[t]]=(familyCount[SYS_FAMILIES[t]]||0)+1; });
      var candidates=sysTypePool(lane2,count,habLane).filter(function(pair){
        return !used[pair[0]]&&sysTypeAllowed(pair[0],lane2,count,habLane);
      }).map(function(pair){
        var weight=pair[1];
        var prev=lane2>0?types[lane2-1]:null;
        var next=lane2<count-1?types[lane2+1]:null;
        if(prev&&SYS_FAMILIES[prev]===SYS_FAMILIES[pair[0]]) weight*=0.012;
        if(next&&SYS_FAMILIES[next]===SYS_FAMILIES[pair[0]]) weight*=0.012;
        if((familyCount[SYS_FAMILIES[pair[0]]]||0)>=2) weight*=0.28;
        return [pair[0],weight];
      });
      var chosen=sysWeightedPairs(rng,candidates);
      if(!chosen||!place(lane2,chosen)) ok=false;
    }
    if(!ok||types.some(function(t){return !t;})) continue;
    if(sysUniqueCount(types)!==count) continue;
    if(life.indexOf(types[habLane])<0&&habLane!==reservedLane) continue;
    if(types.filter(function(t){return t==="gaseoso"||t==="anillado";}).length!==giantTarget) continue;
    var adjacentSame=false;
    for(var ai=1;ai<count;ai++)
      if(SYS_FAMILIES[types[ai]]===SYS_FAMILIES[types[ai-1]]) adjacentSame=true;
    if(adjacentSame) continue;
    return types;
  }
  var fallback={
    5:["volcanico","desertico","oceanico","glacial","gaseoso"],
    6:["metalico","desertico","selvatico","cristalino","glacial","anillado"],
    7:["volcanico","desertico","rocoso","oceanico","fungico","glacial","gaseoso"],
    8:["toxico","desertico","selvatico","rocoso","cristalino","glacial","metalico","anillado"],
    9:["volcanico","desertico","toxico","selvatico","oceanico","fungico","cristalino","glacial","gaseoso"]
  }[count].slice();
  if(reservedType&&fallback[reservedLane]!==reservedType){
    var at=fallback.indexOf(reservedType);
    if(at>=0){ var tmp=fallback[reservedLane]; fallback[reservedLane]=reservedType; fallback[at]=tmp; }
    else fallback[reservedLane]=reservedType;
  }
  return fallback;
}
function validateSystemRules(sys){
  var planets=sys.planets.slice().sort(function(a,b){return a.lane-b.lane;});
  var checks=[];
  function add(id,label,ok,detail){ checks.push({id:id,label:label,ok:!!ok,detail:detail}); }
  add("count","Entre 5 y 9 planetas",planets.length>=5&&planets.length<=9,
    planets.length+" planetas en total");
  var lanesUnique=sysUniqueCount(planets.map(function(p){return p.lane;}))===planets.length;
  var orbitsAscending=planets.every(function(p,i){return i===0||p.orbit>planets[i-1].orbit;});
  add("lanes","Un solo planeta por órbita",lanesUnique&&orbitsAscending,
    planets.map(function(p){return p.lane+1;}).join(" · "));
  var minBandGap=Infinity,bandsOk=true;
  for(var i=1;i<planets.length;i++){
    var gap=(planets[i].perihelion-sysPlanetExtent(planets[i]))-
      (planets[i-1].aphelion+sysPlanetExtent(planets[i-1]));
    minBandGap=Math.min(minBandGap,gap);
    if(gap<=0.3) bandsOk=false;
  }
  add("bands","Las órbitas no se cruzan",bandsOk,
    "separación mínima entre bandas: "+(isFinite(minBandGap)?minBandGap.toFixed(1):"—"));
  add("types","Ningún tipo de planeta repetido",
    sysUniqueCount(planets.map(function(p){return p.type;}))===planets.length,
    planets.map(function(p){return p.cfg.label;}).join(" · "));
  var adjacentFamily=planets.some(function(p,i){
    return i>0&&p.family===planets[i-1].family;
  });
  add("families","Vecinos de familias distintas",!adjacentFamily,
    planets.map(function(p){return p.family;}).join(" · "));
  add("identity","Nombres y semillas internas únicos",
    sysUniqueCount(planets.map(function(p){return p.name;}))===planets.length&&
    sysUniqueCount(planets.map(function(p){return p.seedNum;}))===planets.length,
    "cada mundo tiene su propia identidad");
  var specialCounts={};
  planets.forEach(function(p){
    if(p.shape!=="Esférico") specialCounts[p.shape]=(specialCounts[p.shape]||0)+1;
  });
  var specialOk=Object.keys(specialCounts).every(function(k){return specialCounts[k]<=1;})&&
    planets.filter(function(p){return p.ring;}).length<=1;
  add("shapes","Formas especiales sin repetir",specialOk,
    Object.keys(specialCounts).length?Object.keys(specialCounts).join(" · "):"mundos esféricos variados por tipo y color");
  var giants=planets.filter(function(p){return p.cfg.gas;});
  add("giants","Gigantes solo en el exterior",
    giants.length<=2&&giants.every(function(p){return p.lane>sys.habitableLane&&p.lane>=planets.length-3;}),
    giants.length?giants.map(function(p){return p.name;}).join(" · "):"sin gigante gaseoso en esta semilla");
  var habitable=planets[sys.habitableLane];
  add("habitable","Zona habitable lista para la vida",
    !!habitable&&["rocoso","oceanico","selvatico","fungico"].indexOf(habitable.type)>=0,
    habitable?habitable.name+" · "+habitable.cfg.label+" · habitabilidad "+Math.round(habitable.hab*100)+" %"+
      (habitable.isHome?" · tu único planeta":" · mundo ajeno autónomo"):"sin carril habitable");
  var races=planets.filter(function(p){return p.race;});
  var lifePlanets=planets.filter(function(p){return p.lifeStarted;});
  var homes=planets.filter(function(p){return p.isHome;});
  var foreignLife=planets.filter(function(p){return !p.isHome&&p.lifeStarted;});
  add("life","Un dios, un planeta · civilizaciones previas ajenas",
    homes.length===1&&planets.every(function(p){
      return p.lifeStarted||(!p.race&&p.pop===0&&p.tech===0&&p.military===0);
    })&&races.every(function(p){return p.lifeStarted;})&&
    foreignLife.every(function(p){
      return p.sparkSeeded||p.lifeSource==="colonia"||
        p.lifeSource==="preexistente"||p.lifeSource==="autonoma";
    }),
    (homes.length?"Tu mundo: "+homes[0].name+
      (homes[0].lifeStarted?" (vida iniciada por ti)":" (solo estás tú, señalado, esperando tu siembra)"):"sin mundo propio")+
    " · civilizaciones alienígenas previas a tu caída: "+
    races.filter(function(p){return !p.isHome;}).length+
    " · mundos ajenos con vida: "+foreignLife.length+
    " · en los ajenos solo observas y copias tecnología");
  add("biomes","Biomas y criaturas distintos en cada planeta",
    sysUniqueCount(planets.map(function(p){return p.biome;}))===planets.length&&
    sysUniqueCount(planets.map(function(p){return p.dna?p.dna.seedKey:p.seedNum;}))===planets.length&&
    sysUniqueCount(planets.map(function(p){return p.dna?p.dna.form:p.type;}))===planets.length&&
    sysUniqueCount(planets.map(function(p){return p.dna?p.dna.familyName:p.name;}))===planets.length&&
    races.every(function(p,i){
      return races.every(function(q,j){return i===j||p.race.form!==q.race.form||p.race.name===q.race.name;});
    }),
    planets.map(function(p){return p.biome;}).join(" · "));
  var beltOk=true,beltDetail="cinturón en un hueco vacío";
  if(sys.beltGap!==undefined&&planets[sys.beltGap]&&planets[sys.beltGap+1]){
    var before=planets[sys.beltGap],after=planets[sys.beltGap+1];
    beltOk=sys.beltInner>before.aphelion+sysPlanetExtent(before)&&
      sys.beltOuter<after.perihelion-sysPlanetExtent(after);
    beltDetail="entre "+before.name+" y "+after.name+", sin compartir órbita";
  }
  add("belt","Cinturón de asteroides en su propio hueco",beltOk,beltDetail);
  var farKinds=(sys.far||[]).map(function(o){return o.kind;});
  add("far","Objetos galácticos sin repetir",
    sysUniqueCount(farKinds)===farKinds.length&&
    farKinds.indexOf("supernova")>=0&&farKinds.indexOf("cuasar")>=0,
    farKinds.join(" · "));
  var tempOk=planets.every(function(p,i){return i===0||p.temp<planets[i-1].temp;});
  add("temp","Temperatura decreciente hacia fuera",tempOk,
    planets.length?planets[0].temp+" °C dentro · "+planets[planets.length-1].temp+" °C fuera":"");
  return {
    version:SYS_RULES_VERSION,
    ok:checks.every(function(c){return c.ok;}),
    checks:checks,
    planetCount:planets.length,
    typeCount:sysUniqueCount(planets.map(function(p){return p.type;})),
    raceCount:races.length,
    lifeCount:lifePlanets.length,
    foreignLifeCount:planets.filter(function(p){return !p.isHome&&p.lifeStarted;}).length,
    homeName:(planets.filter(function(p){return p.isHome;})[0]||{}).name||"—",
    habitableName:habitable?habitable.name:"—"
  };
}
function buildSystemCandidate(seedCode,rng,reserved){
  var used={};
  var star=sysPickW(rng,SYS_STARS);
  var systemName=sysName(rng,used);
  var count=5+Math.floor(rng()*5);
  var habLane=clamp(Math.round((count-1)/2)+
    (count>=7&&rng()<0.18?(rng()<0.5?-1:1):0),1,count-3);
  var reservedLane=null;
  if(reserved){
    if(["volcanico","toxico","metalico","desertico"].indexOf(reserved.type)>=0)
      reservedLane=Math.max(0,habLane-2);
    else if(["glacial","cristalino"].indexOf(reserved.type)>=0)
      reservedLane=Math.min(count-2,habLane+1);
    else if(reserved.type==="gaseoso"||reserved.type==="anillado")
      reservedLane=count-1;
    else reservedLane=habLane;
    if(reserved.temp>42) reservedLane=Math.min(reservedLane,Math.max(0,habLane-1));
    if(reserved.temp<0&&reserved.type!=="glacial")
      reservedLane=Math.max(reservedLane,Math.min(count-2,habLane+1));
  }
  var types=chooseSystemTypes(rng,count,habLane,reserved?reserved.type:null,reservedLane);
  var lumF=clamp(Math.sqrt(star.lum),0.55,1.55);
  var planets=types.map(function(type,lane){
    var cfg=SYS_TYPES[type], traits=SYS_TYPE_TRAITS[type];
    var isReserved=!!reserved&&lane===reservedLane;
    return {
      id:lane,lane:lane,zone:sysZoneLabel(lane,habLane),family:SYS_FAMILIES[type],
      name:sysName(rng,used),type:type,cfg:cfg,
      radius:isReserved?0.95:traits.radius[0]+rng()*(traits.radius[1]-traits.radius[0]),
      shape:type==="anillado"?"Con anillos":"Esférico",ring:type==="anillado",
      moons:0,moonExtent:0,systemExtent:0,reserved:isReserved,
      surfaceWorldType:(isReserved&&reserved.world)?reserved.world:null,
      race:null,pop:0,tech:0,happiness:0.5,military:0,
      lifeStarted:false,lifeSource:"",dna:null,isHome:false,
      autonomous:false,observed:false,emergeAt:null,
      colonies:0,visited:isReserved,state:null,bgSeconds:0,bgYears:0,
      enclaves:[],spaceStageAnnounced:-1,evoBonus:1,allyHappiness:0,
      resources:0,shockTimer:0,ruins:false,extinctRace:null,occupiedBy:null,
      texCanvas:null,identityCanvas:null,lastTechLevel:0,
      surfacePop:isReserved?(reserved.pop||0):0,
      surfaceTech:isReserved?clamp((reserved.tech||0)*10,0,100):0,
      citiesCount:0,animalsCount:0,vegPct:0,eraName:""
    };
  });
  /* Radios parecidos no: cada planeta se distingue también por tamaño. */
  for(var ri=0;ri<planets.length;ri++){
    for(var rj=ri+1;rj<planets.length;rj++){
      if(Math.abs(planets[ri].radius-planets[rj].radius)>=0.035) continue;
      var target=planets[rj].reserved?planets[ri]:planets[rj];
      if(target.reserved) continue;
      var range=SYS_TYPE_TRAITS[target.type].radius;
      target.radius=clamp(target.radius+(target.radius<planets[ri].radius?-0.055:0.055),range[0],range[1]);
      if(Math.abs(planets[ri].radius-target.radius)<0.03)
        target.radius=clamp(range[0]+rng()*(range[1]-range[0]),range[0],range[1]);
    }
  }
  /* Formas especiales: como máximo una de cada clase. */
  var specialDeck=sysShuffle(rng,["Irregular rocoso","Achatado por rotación","Alargado","Planeta doble","Con anillos"]);
  var desiredSpecial=count>=8?4:count>=6?3:2;
  var assignedSpecial=planets.some(function(p){return p.ring;})?1:0;
  specialDeck.forEach(function(shape){
    if(assignedSpecial>=desiredSpecial) return;
    if(shape==="Con anillos"&&(planets.some(function(p){return p.ring;})||rng()<0.48)) return;
    var candidates=planets.filter(function(p){
      if(p.reserved||p.shape!=="Esférico") return false;
      if(shape==="Irregular rocoso")
        return ["metalico","rocoso","desertico","glacial","volcanico"].indexOf(p.type)>=0;
      if(shape==="Achatado por rotación")
        return ["gaseoso","rocoso","oceanico","selvatico"].indexOf(p.type)>=0;
      if(shape==="Alargado") return p.lane>habLane&&!p.cfg.gas;
      if(shape==="Planeta doble")
        return p.lane>=habLane-1&&p.lane<=habLane+1&&!p.cfg.gas&&
          ["volcanico","toxico","metalico"].indexOf(p.type)<0;
      if(shape==="Con anillos")
        return p.lane>=habLane&&["gaseoso","glacial","cristalino","rocoso"].indexOf(p.type)>=0;
      return false;
    });
    if(!candidates.length) return;
    var chosen=candidates[Math.floor(rng()*candidates.length)];
    chosen.shape=shape;
    if(shape==="Con anillos") chosen.ring=true;
    assignedSpecial++;
  });
  if(assignedSpecial<2){
    var fallbackShape=planets.filter(function(p){
      return !p.reserved&&p.shape==="Esférico"&&!p.cfg.gas;
    })[0];
    if(fallbackShape){ fallbackShape.shape="Irregular rocoso"; assignedSpecial++; }
  }
  /* Lunas según tipo y carril; nunca un sistema lunar que invada al vecino. */
  planets.forEach(function(p){
    var min=0,max=0;
    if(p.reserved){ min=max=1; }
    else if(p.type==="gaseoso"){ min=3; max=6; }
    else if(p.type==="anillado"){ min=2; max=5; }
    else if(p.shape==="Planeta doble"){ min=0; max=1; }
    else if(p.ring){ min=1; max=3; }
    else if(p.lane<habLane){ min=0; max=1; }
    else if(p.lane===habLane){ min=0; max=2; }
    else { min=0; max=3; }
    p.moonRange=[min,max];
    p.moons=min+Math.floor(rng()*(max-min+1));
  });
  for(var mi=1;mi<planets.length;mi++){
    if(planets[mi].moons!==planets[mi-1].moons||planets[mi].reserved) continue;
    var range2=planets[mi].moonRange;
    if(planets[mi].moons<range2[1]) planets[mi].moons++;
    else if(planets[mi].moons>range2[0]) planets[mi].moons--;
  }
  if(count>=6&&!planets.some(function(p){return p.moons===0;})){
    var moonless=planets.filter(function(p){return !p.reserved&&p.moonRange[0]===0;})[0];
    if(moonless) moonless.moons=0;
  }
  if(!planets.some(function(p){return p.moons>=2;})){
    var multi=planets.filter(function(p){return !p.reserved&&p.moonRange[1]>=2;}).pop();
    if(multi) multi.moons=2;
  }
  planets.forEach(function(p){
    if(p.moons>0){
      var cap=p.cfg.gas?2.95:p.shape==="Planeta doble"?2.38:2.38;
      p.moonExtent=p.radius*Math.min(cap,1.56+p.moons*0.2);
      if(p.ring) p.moonExtent=Math.max(p.moonExtent,p.radius*2.72);
    }
    p.systemExtent=sysPlanetExtent(p);
  });
  /* Carriles orbitales: huecos absolutos según el tamaño real de cada
     sistema planetario (planeta, anillos, lunas o compañero), no una
     razón que haga explotar el exterior en sistemas de 9 mundos. */
  var beltGap=habLane+1<count-1?habLane+1:Math.max(0,habLane-1);
  var gaps=[];
  for(var gi=0;gi<count-1;gi++){
    var extentGap=planets[gi].systemExtent+planets[gi+1].systemExtent+
      0.95+rng()*0.65+(gi===beltGap?0.95:0);
    var baseGap=(3.55+rng()*1.05+(gi===beltGap?1.25:0))*clamp(lumF,0.84,1.26);
    gaps.push(Math.max(baseGap,extentGap));
  }
  var desiredOrbits=new Array(count);
  desiredOrbits[habLane]=13.8*lumF*(0.95+rng()*0.1);
  for(var oi=habLane+1;oi<count;oi++) desiredOrbits[oi]=desiredOrbits[oi-1]+gaps[oi-1];
  for(var oj=habLane-1;oj>=0;oj--) desiredOrbits[oj]=desiredOrbits[oj+1]-gaps[oj];
  var starClearance=(star.id==="binaria"?4.25:star.r)+1.0;
  var firstNeeded=starClearance+planets[0].systemExtent+0.55;
  if(desiredOrbits[0]<firstNeeded){
    var shift=firstNeeded-desiredOrbits[0];
    desiredOrbits=desiredOrbits.map(function(o){return o+shift;});
  }
  planets.forEach(function(p,i){
    var desiredEcc=p.reserved?0.035:
      p.lane<habLane?0.018+rng()*0.04:
      p.lane===habLane?0.01+rng()*0.045:
      p.cfg.gas?0.02+rng()*0.05:0.025+rng()*0.075;
    var neighborGap=Math.min(i>0?gaps[i-1]:Infinity,i<count-1?gaps[i]:Infinity);
    var neighborExtent=Math.max(i>0?planets[i-1].systemExtent:0,
      i<count-1?planets[i+1].systemExtent:0);
    var eccCap=(neighborGap-p.systemExtent-neighborExtent-0.72)/
      Math.max(4,desiredOrbits[i]*2);
    p.ecc=clamp(Math.min(desiredEcc,eccCap),0.006,0.09);
  });
  planets.forEach(function(p,i){
    if(i===0) p.orbit=desiredOrbits[0];
    else{
      var prev=planets[i-1];
      var gap=0.55+prev.orbit*0.012;
      var minOrbit=(prev.aphelion+prev.systemExtent+gap+p.systemExtent)/(1-p.ecc);
      p.orbit=Math.max(desiredOrbits[i],minOrbit);
    }
    p.perihelion=p.orbit*(1-p.ecc);
    p.aphelion=p.orbit*(1+p.ecc);
    p.orbitPeriod=34*Math.pow(p.orbit/14,0.82);
    p.speed=(Math.PI*2)/p.orbitPeriod;
  });
  var beltBefore=planets[beltGap],beltAfter=planets[beltGap+1];
  var beltLow=beltBefore.aphelion+beltBefore.systemExtent+0.38;
  var beltHigh=beltAfter.perihelion-beltAfter.systemExtent-0.38;
  var beltOrbit=clamp(Math.sqrt(beltBefore.orbit*beltAfter.orbit),beltLow+0.25,beltHigh-0.25);
  var beltWidth=clamp(Math.min(1.7,(beltHigh-beltLow)*0.52),0.45,1.7);
  if(beltOrbit-beltWidth/2<beltLow) beltOrbit=beltLow+beltWidth/2;
  if(beltOrbit+beltWidth/2>beltHigh) beltOrbit=beltHigh-beltWidth/2;
  /* Clima, agua y gravedad coherentes con el carril. */
  planets.forEach(function(p){
    var traits=SYS_TYPE_TRAITS[p.type];
    var laneDiff=p.lane-habLane;
    var zoneTemp=laneDiff<=-4?190:laneDiff===-3?148:laneDiff===-2?104:
      laneDiff===-1?42:laneDiff===0?15:laneDiff===1?-18:
      laneDiff===2?-62:laneDiff===3?-104:-142;
    var starTempMod=star.id==="azul"||star.id==="supergigante"?6:
      star.id==="enana-roja"?-4:0;
    p.temp=p.reserved?Math.round(clamp(reserved.temp,-90,90)):
      Math.round(clamp(zoneTemp+traits.tempMod*0.55+starTempMod+(rng()*10-5),-245,430));
    p.water=p.reserved?Math.round(clamp(reserved.water,0,100)):
      Math.round(traits.water[0]+rng()*(traits.water[1]-traits.water[0]));
    var zoneFit=p.lane===habLane?1:Math.abs(p.lane-habLane)===1?0.78:
      p.lane<habLane?0.45:0.38;
    p.hab=p.reserved?0.85:clamp(p.cfg.hab*(0.34+0.78*zoneFit)+(rng()*0.12-0.06),0.02,0.98);
    if(p.cfg.gas) p.hab=Math.min(p.hab,0.12);
    p.gravity=+(clamp(p.radius*traits.density*(0.84+rng()*0.34),0.32,2.45)).toFixed(2);
  });
  if(reservedLane!==null&&reservedLane>0){
    for(var tj=reservedLane-1;tj>=0;tj--){
      var needed=planets[tj+1].temp+3+Math.floor(rng()*7);
      if(planets[tj].temp<needed) planets[tj].temp=needed;
    }
  }
  for(var ti=1;ti<planets.length;ti++){
    if(ti===reservedLane) continue;
    if(planets[ti].temp>=planets[ti-1].temp-2)
      planets[ti].temp=planets[ti-1].temp-3-Math.floor(rng()*7);
  }
  var habitablePlanet=planets[habLane];
  if(!habitablePlanet.reserved) habitablePlanet.hab=Math.max(habitablePlanet.hab,0.74);
  var habCandidates=planets.filter(function(p){return !p.cfg.gas&&!p.reserved;})
    .sort(function(a,b){return b.hab-a.hab;});
  if(habCandidates[0]) habCandidates[0].hab=Math.max(habCandidates[0].hab,0.68);
  if(habCandidates[1]) habCandidates[1].hab=Math.max(habCandidates[1].hab,0.54);
  /* Identidad visual y superficial: bioma, rasgo, paleta y semilla únicos. */
  var usedBiomes={},usedFeatures={},usedSeedNums={};
  if(reserved) usedSeedNums[reserved.seedNum]=true;
  var phaseSlots=sysShuffle(rng,planets.map(function(p,i){return i;}));
  var tiltSlots=sysShuffle(rng,[-0.42,-0.3,-0.16,-0.05,0.08,0.2,0.34,0.46,0.58]);
  var retrogradeLane=rng()<0.28?Math.floor(rng()*count):-1;
  planets.forEach(function(p,i){
    var biomeOptions=sysShuffle(rng,p.cfg.biomes.filter(function(b){return !usedBiomes[b];}));
    p.biome=biomeOptions[0]||p.cfg.biomes[0];
    usedBiomes[p.biome]=true;
    var secondary=p.cfg.biomes.filter(function(b){return b!==p.biome;})[0]||p.biome;
    p.secondaryBiome=secondary;
    p.biomes=[p.biome,secondary].concat(p.cfg.biomes.filter(function(b){
      return b!==p.biome&&b!==secondary;
    }));
    var featureOptions=sysShuffle(rng,(SYS_FEATURES[p.type]||[]).filter(function(f){
      return !usedFeatures[f];
    }));
    p.feature=featureOptions[0]||p.biome;
    usedFeatures[p.feature]=true;
    p.palette=p.reserved?p.cfg.pal.map(function(c){return c.slice();}):sysTintPalette(p.cfg.pal,rng);
    p.paletteBlend=SYS_BLEND[p.type]||0.55;
    p.colorCss="rgb("+p.palette[3].join(",")+")";
    if(p.reserved) p.seedNum=reserved.seedNum;
    else{
      do{ p.seedNum=Math.floor(rng()*899999)+1000; }while(usedSeedNums[p.seedNum]);
      usedSeedNums[p.seedNum]=true;
    }
    p.angle=((phaseSlots[i]+0.18+rng()*0.64)/count)*Math.PI*2;
    p.incl=(rng()-0.5)*(p.lane>habLane?0.11:0.06);
    p.node=(i*2.399+rng()*0.7)%(Math.PI*2);
    p.tilt=tiltSlots[i%tiltSlots.length]+(rng()-0.5)*0.05;
    p.rot=rng()*Math.PI*2;
    p.rotSpeed=(0.16+rng()*0.34)*(i===retrogradeLane?-1:1);
    if(p.reserved&&reserved.lifeStarted){
      p.lifeStarted=true; p.lifeSource=reserved.lifeSource||"dios";
      p.tech=clamp(reserved.tech||0,0,10);
      p.pop=Math.max(0,reserved.pop||0);
      p.happiness=clamp(reserved.happiness||0.7,0.05,0.98);
      p.lastTechLevel=Math.floor(clamp(p.tech,0,10));
    }
  });
  /* Tu planeta nace desnudo: su vida solo empieza si tú la inicias.
     Los demás guardan el ADN de sus criaturas únicas y varios ya
     traen historia propia (abajo): civilizaciones alienígenas que
     existían antes de tu caída y evolucionan sin tu mano. */
  planets.forEach(function(p){
    p.dna=(p.reserved&&reserved.dna)?reserved.dna:
      creatureDNAFor(seedCode+"|"+p.seedNum,p.type);
    if(!p.lifeStarted){ p.race=null; p.pop=0; p.tech=0; p.military=0; }
  });
  /* Especies potenciales sin repetir: forma y familia únicas por mundo.
     El planeta reservado conserva su ADN; los demás se ajustan. */
  var usedDnaForms={},usedDnaFamilies={};
  planets.slice().sort(function(a,b){ return (b.reserved?1:0)-(a.reserved?1:0); })
    .forEach(function(p){
      if(!p.dna) return;
      if(usedDnaForms[p.dna.form]&&!p.reserved){
        var compatible=(SYS_RACE_FORMS_BY_TYPE[p.type]||[]).filter(function(f){
          return !usedDnaForms[f];
        });
        var anyForm=SYS_RACE_FORMS.map(function(f){return f.form;}).filter(function(f){
          return !usedDnaForms[f];
        });
        p.dna.form=compatible[0]||anyForm[0]||p.dna.form;
      }
      if(usedDnaFamilies[p.dna.familyName]&&!p.reserved){
        var suffix=["ara","ek","on","ia","or","th","mi","ra","sol","vex"][p.lane%10];
        p.dna.familyName=p.dna.familyName+suffix;
        Object.keys(p.dna.names||{}).forEach(function(kind){
          p.dna.names[kind]=p.dna.names[kind].replace(/^[^·]+·/,p.dna.familyName+" ·");
        });
      }
      usedDnaForms[p.dna.form]=true;
      usedDnaFamilies[p.dna.familyName]=true;
    });
  /* ===== Un dios, un planeta · coherencia de la vida =====
     CANON: las civilizaciones alienígenas ya existían antes de que
     cayeras. Evolucionaron solas durante edades, cada una a su
     ritmo y en su peldaño de Inteligencia y Sabiduría: unas apenas
     cazan, otras ya tienen ciudades y, muy rara vez, una roza las
     estrellas. No te conocen, no te adoran y su fe no es tuya: por
     eso no te sirven para reabrir el Umbral y debes crear tu propia
     civilización. Tu mundo espera tu siembra porque el ancla solo
     se fija en un planeta sin civilización. Los mundos ajenos que
     sigan desnudos admiten UNA chispa de vida (35 de fe): sembrarla
     no es gobernarlo. En todo mundo ajeno solo observas, copias
     tecnología con paciencia y defiendes el tuyo. */
  var homeLane=reservedLane!==null?reservedLane:habLane;
  planets[homeLane].isHome=true;
  planets[homeLane].autonomous=false;
  planets.forEach(function(pl){
    pl.sparkSeeded=false;
    if(!pl.isHome){
      pl.autonomous=true;
      pl.race=null; pl.lifeStarted=false; pl.lifeSource="";
      pl.pop=0; pl.tech=0; pl.military=0; pl.surfacePop=0;
      pl.citiesCount=0; pl.animalsCount=0; pl.vegPct=0;
      pl.emergeAt=null; pl.eraName="";
    }
  });
  /* Civilizaciones previas: nacen con el sistema, no contigo.
     Al menos dos (si hay mundos), en peldaños distintos de la
     escalera de sabiduría y sin propulsión interplanetaria al
     caer: al principio el juego es fácil porque aún no pueden
     alcanzarte ni saben que existes. Historia aprieta más que
     Solitario; Creativo es el laboratorio sin límites. */
  var alienCandidates=planets.filter(function(pl){
    return !pl.isHome&&!pl.cfg.gas;
  }).sort(function(a,b){
    return (b.hab+rng()*0.34)-(a.hab+rng()*0.34);
  });
  var modeNow=(typeof gameMode!=="undefined")?gameMode:"historia";
  var nCivs=alienCandidates.length>=4?(rng()<0.55?3:2):
    Math.min(2,alienCandidates.length);
  /* Cada civilizacion previa va en su propia edad (mv-20): una
     puede cazar en la Edad de Piedra mientras otra ya negocia
     en la Digital. Al caer tu, ninguna tiene propulsion
     interplanetaria salvo la rara excepcion espacial de
     Historia, que aun asi tarda en alcanzarte. */
  var techProfiles=modeNow==="creativo"?
    [8.5+rng()*0.8,6.6+rng()*1.6,3.6+rng()*2.6]:
    modeNow==="solitario"?
    [3.6+rng()*2.4,1.2+rng()*2.0,0.7+rng()*1.6]:
    [4.2+rng()*2.2,1.4+rng()*2.0,(rng()<0.18?8.6+rng()*0.7:0.8+rng()*2.4)];
  var usedGovs={},usedTraits={};
  alienCandidates.slice(0,nCivs).forEach(function(pl,i){
    var tech=clamp(techProfiles[i]||2,0.6,9.3);
    var form=SYS_RACE_FORMS.filter(function(f){
      return pl.dna&&f.form===pl.dna.form;
    })[0]||SYS_RACE_FORMS[0];
    var gov=sysShuffle(rng,SYS_GOVS.filter(function(g){
      return !usedGovs[g];
    }))[0]||SYS_GOVS[0];
    usedGovs[gov]=true;
    var traitPool=sysShuffle(rng,SYS_TRAITS.filter(function(t){
      return !usedTraits[t];
    }));
    var trait=traitPool[0]||SYS_TRAITS[0];
    var trait2=traitPool[1]||SYS_TRAITS[1];
    usedTraits[trait]=true;
    pl.race={name:pl.dna?pl.dna.familyName:pl.name,form:form.form,
      desc:form.desc,gov:gov,trait:trait,trait2:trait2};
    pl.lifeStarted=true; pl.lifeSource="preexistente";
    pl.preExisting=true; pl.autonomous=true;
    pl.civAgeYears=Math.round(18000*Math.pow(2.05,tech)*(0.7+rng()*0.7));
    pl.tech=tech;
    pl.pop=Math.round(clamp(5200*Math.pow(6.4,tech)*(0.6+rng()*0.8),
      6000,260000000));
    pl.surfacePop=pl.pop;
    pl.citiesCount=tech<2?1:tech<4.5?2+Math.floor(rng()*3):
      tech<7?5+Math.floor(rng()*6):9+Math.floor(rng()*10);
    pl.happiness=clamp(0.52+rng()*0.34,0.2,0.95);
    pl.military=Math.round(clamp(6+tech*tech*2.6*(0.6+rng()*0.8),4,340));
    pl.resources=clamp(pl.pop/900+tech*55,60,2400);
    pl.vegPct=clamp(0.34+pl.hab*0.4,0,0.9);
    pl.animalsCount=Math.round(40+pl.hab*160);
    pl.eraName=SYS_TECH[Math.floor(clamp(tech,0,10))];
    pl.lastTechLevel=Math.floor(clamp(tech,0,10));
    pl.spaceStageAnnounced=[8.5,8.8,9.1,9.3,9.4,9.5,9.6,9.9]
      .filter(function(t){return tech>=t;}).length-1;
  });
  /* Y vida primitiva previa en otro mundo: aún sin civilización,
     emergerá sola con los años. El resto sigue desnudo para tu
     chispa. */
  var primitive=alienCandidates[nCivs];
  if(primitive&&rng()<0.72){
    primitive.lifeStarted=true; primitive.lifeSource="preexistente";
    primitive.preExisting=true; primitive.autonomous=true;
    primitive.emergeAt=260+rng()*760;
    primitive.vegPct=clamp(0.3+primitive.hab*0.42,0,0.9);
    primitive.animalsCount=Math.round(60+primitive.hab*220);
  }
  /* Fondo galáctico: cada clase aparece una sola vez. */
  var farOptional=sysShuffle(rng,["pulsar","agujero","galaxia","nebulosa"]);
  var farCount=4+Math.floor(rng()*3);
  var farKinds=["supernova","cuasar"].concat(farOptional).slice(0,farCount);
  farKinds=sysShuffle(rng,farKinds);
  var farAngleSlots=sysShuffle(rng,farKinds.map(function(k,i){return i;}));
  var farElevations=sysShuffle(rng,[-0.55,-0.3,-0.08,0.18,0.42,0.65]);
  var far=farKinds.map(function(kind,i){
    return {kind:kind,name:sysName(rng,used),
      az:((farAngleSlots[i]+0.22+rng()*0.56)/farKinds.length)*Math.PI*2,
      el:farElevations[i%farElevations.length]+(rng()-0.5)*0.08,
      dist:235+rng()*80,
      scale:kind==="galaxia"?38+rng()*24:kind==="nebulosa"?42+rng()*26:28+rng()*30,
      hue:rng()};
  });
  var outerOrbit=planets[count-1].aphelion+planets[count-1].systemExtent;
  var cometPeri=Math.min(outerOrbit-1,beltOrbit+beltWidth/2+1.1);
  var cometApo=outerOrbit*(1.22+rng()*0.18);
  var cometA=(cometPeri+cometApo)/2;
  var cometE=(cometApo-cometPeri)/(cometApo+cometPeri);
  return {
    seed:seedCode,name:systemName,star:star,planets:planets,far:far,
    habitableLane:habLane,beltGap:beltGap,beltOrbit:beltOrbit,beltWidth:beltWidth,
    beltInner:beltOrbit-beltWidth/2,beltOuter:beltOrbit+beltWidth/2,
    comet:{angle:rng()*Math.PI*2,a:cometA,e:cometE,incl:0.82+rng()*0.35,
      node:rng()*Math.PI*2,speed:0.035+rng()*0.025},
    year:1,log:[],eventTimer:20+rng()*14,rulesVersion:SYS_RULES_VERSION,
    homeId:homeLane,program:defaultDivineProgram()
  };
}
/* Un solo sistema solar por sesión: una vez creado, su semilla no
   cambia pase lo que pase (bajar a planetas, crear mundos nuevos,
   salir y volver). Solo nace otro si el dios lo pide expresamente
   con «Nuevo» o escribiendo otra semilla. */
var sessionSystemSeed=null;
function syncOverlaySystemBtn(){
  if(typeof refreshStartCard==="function"){ refreshStartCard(); return; }
  var label=$("overlaySystemLabel");
  if(label) label.textContent=SYS?
    "Volver a mi sistema solar · "+SYS.seed:"Crear un sistema solar único";
}
function generateSystem(seedCode,opts){
  opts=opts||{};
  if(SYS&&!opts.explicitNew) return SYS;
  seedCode=(seedCode||newSeedCode()).toUpperCase().trim();
  var reserved=opts.reserved||null;
  var candidate=null;
  for(var attempt=0;attempt<24;attempt++){
    var rng=sysRngFrom(seedCode+"|reglas-v"+SYS_RULES_VERSION+"|"+attempt+
      (reserved?"|reservado-"+reserved.type+"-"+reserved.seedNum:""));
    candidate=buildSystemCandidate(seedCode,rng,reserved);
    candidate.rules=validateSystemRules(candidate);
    if(candidate.rules.ok) break;
  }
  SYS=candidate;
  if(opts.explicitNew) resetGuideWorld(true); else ensureGuideState();
  sessionSystemSeed=SYS.seed;
  syncOverlaySystemBtn();
  sysGeneration++;
  var reservedPlanet=SYS.planets.filter(function(p){return p.reserved;})[0];
  var homeP=homePlanet();
  sysSel=homeP?homeP.id:(reservedPlanet?reservedPlanet.id:SYS.habitableLane);
  sysFollow=false; sysBuiltSeed=null; sysEventTimer=SYS.eventTimer||24; sysTexQueue=[];
  sysViewName="sistema"; sysAutoFit=true; sysDetailOpen=false; sysFitSignature="";
  sysDistT=sysOverviewDist(); sysDist=sysDistT*1.18;
  sysLog("Nace el sistema <strong>"+SYS.name+"</strong>: "+SYS.planets.length+
    " planetas alrededor de una "+SYS.star.label.toLowerCase()+
    ". Tu único planeta es <strong>"+(homeP?homeP.name:SYS.rules.habitableName)+
    "</strong>"+(homeP&&homeP.lifeStarted?"":" , donde ya estás tú, solo y señalado, sin otra vida hasta que la siembres")+
    ". Y no llegas a un sistema vacío: "+
    SYS.planets.filter(function(p){return !p.isHome&&p.race;}).map(function(p){
      return "los <strong>"+p.race.name+"</strong> de "+p.name+
        " ("+SYS_TECH[Math.floor(clamp(p.tech,0,10))].toLowerCase()+")";
    }).join(", ")+
    " ya existían antes de tu caída. No te conocen ni te adoran: obsérvalos, copia su tecnología con paciencia y defiende tu mundo. En un mundo ajeno que siga desnudo puedes sembrar la chispa una vez (35 de fe).");
  renderSystemUI();
  syncSysChrome();
  return SYS;
}
function sysLog(html){
  if(!SYS) return;
  SYS.log.unshift({year:Math.floor(SYS.year),html:html});
  SYS.log=SYS.log.slice(0,6);
  var el=$("sysLog");
  if(el) el.innerHTML=SYS.log.map(function(e){
    return "<li><span class=\"when\">Año "+e.year+"</span>"+e.html+"</li>";
  }).join("");
}
/* Banner del sistema: el mismo carril único de mensajes que el aviso
   del planeta. Breve, sin repetidos y según Opciones → Avisos; lo
   menor queda en la crónica galáctica sin tapar el sistema. */
var sysBannerRecent={};
function sysBanner(html,priority){
  var b=$("sysBanner");
  if(!b) return;
  var pri=priority||"importante";
  var mode=(typeof SETTINGS!=="undefined"&&SETTINGS.notices)||"importantes";
  if(mode==="importantes"&&pri==="ambiente") return;
  if(mode==="minimos"&&pri!=="alerta"&&pri!=="respuesta") return;
  var now=performance.now();
  if(sysBannerRecent[html]&&now-sysBannerRecent[html]<10000) return;
  sysBannerRecent[html]=now;
  b.innerHTML=html; b.hidden=false;
  sysBannerUntil=now+(pri==="alerta"?4200:3400);
  liveStatus.textContent=b.textContent;
}

/* ---------- Texturas procedurales de cada planeta ---------- */
function sysNoiseGrid(rng,gw,gh){
  var g=new Float32Array(gw*gh);
  for(var i=0;i<gw*gh;i++) g[i]=rng();
  return {g:g,gw:gw,gh:gh};
}
function sysSampleNoise(n,u,v){
  var gx=u*n.gw-0.5, gy=v*n.gh-0.5;
  var x0=Math.floor(gx), y0=Math.floor(gy), fx=gx-x0, fy=gy-y0;
  fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy);
  if(y0<0){y0=0;fy=0;} if(y0>n.gh-2){y0=n.gh-2;fy=1;}
  var xa=((x0%n.gw)+n.gw)%n.gw, xb=(xa+1)%n.gw;
  var a=n.g[y0*n.gw+xa],b=n.g[y0*n.gw+xb],c=n.g[(y0+1)*n.gw+xa],d=n.g[(y0+1)*n.gw+xb];
  return (a+(b-a)*fx)+((c+(d-c)*fx)-(a+(b-a)*fx))*fy;
}
/* Textura orbital de cada planeta: es el planeta de verdad, no un
   dibujo parecido. Si ya bajaste a él, se usa una foto de su textura
   real (continentes moldeados, verde, fronteras). Si aún no, se
   genera con la misma receta y semilla con la que nacerá su superficie
   jugable, así los continentes y colores coinciden al bajar. */
function sysGasCanvas(p){
  if(p.identityCanvas) return p.identityCanvas;
  var W=effectiveTier()<=1?512:1024,H=W/2;
  var c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d"), img=g.createImageData(W,H);
  var rng=sysRngFrom(SYS.seed+"|gas|"+p.name);
  var warp=sysNoiseGrid(rng,28,14), turb=sysNoiseGrid(rng,72,36),
      fine=sysNoiseGrid(rng,180,90), streak=sysNoiseGrid(rng,220,44);
  var pal=p.palette||p.cfg.pal;
  var storms=[];
  var nStorms=2+Math.floor(rng()*2);
  for(var si=0;si<nStorms;si++)
    storms.push({u:rng(),v:0.30+rng()*0.4,ru:0.05+rng()*0.075,rv:0.028+rng()*0.04,
      warm:rng()<0.7});
  var bandFreq=6.5+rng()*3.5, phase=rng()*10;
  for(var y=0;y<H;y++){
    var v=y/H, lat=Math.abs(v-0.5)*2;
    for(var x=0;x<W;x++){
      var u=x/W;
      var w1=sysSampleNoise(warp,u,v)-0.5, w2=sysSampleNoise(turb,u,v)-0.5;
      var vv=v+w1*0.045+w2*0.016;
      var band=0.5+0.5*Math.sin(vv*Math.PI*2*bandFreq+phase+
        Math.sin(u*Math.PI*4+w1*7)*0.35);
      band=band*0.72+sysSampleNoise(streak,u,v)*0.28;
      var fi=1+band*3.4, i0=Math.floor(fi), fr=fi-i0;
      i0=clamp(i0,0,4);
      var col=mix3(pal[i0],pal[Math.min(5,i0+1)],fr,[0,0,0]);
      var detail=0.90+sysSampleNoise(fine,u,v)*0.20;
      col=[col[0]*detail,col[1]*detail,col[2]*detail];
      for(var st=0;st<storms.length;st++){
        var S=storms[st];
        var du=Math.abs(u-S.u); du=Math.min(du,1-du);
        var d=Math.sqrt((du/S.ru)*(du/S.ru)+((v-S.v)/S.rv)*((v-S.v)/S.rv));
        if(d<1.35){
          var ring=Math.sin(d*Math.PI*2.6)*0.5+0.5;
          var stormCol=S.warm?[238,150,96]:[240,244,250];
          var mixAmt=clamp((1.35-d)/1.35,0,1)*(0.35+ring*0.45);
          col=mix3(col,stormCol,mixAmt,[0,0,0]);
        }
      }
      var polar=1-clamp((lat-0.72)/0.28,0,1)*0.30;
      var o=(y*W+x)*4;
      img.data[o]=clamp(col[0]*polar,0,255);
      img.data[o+1]=clamp(col[1]*polar,0,255);
      img.data[o+2]=clamp(col[2]*polar,0,255);
      img.data[o+3]=255;
    }
  }
  g.putImageData(img,0,0);
  p.identityCanvas=c;
  p.cloudCanvas=null; p.bumpCanvas=null; p.specCanvas=null; p.lightsCanvas=null;
  return c;
}
/* Color base de una celda con la misma receta que computeCellColors,
   para que la vista orbital y la superficie sean el mismo planeta. */
function sysIdentityColor(elev,temp,moistV,vegV,microbeV,x,y,lifeOn){
  var vary=0.97+hash2(x*3.1,y*2.7)*0.06;
  if(elev<=0){
    var depth=-elev;
    if(temp<-2.5) mix3(C.ice,C.snow,clamp((temp+9)/7,0,1),tmpC);
    else if(depth<0.035) mix3(C.reef,C.shallow,depth/0.035,tmpC);
    else if(depth<0.16) mix3(C.shallow,C.ocean,(depth-0.035)/0.125,tmpC);
    else mix3(C.ocean,C.deep,clamp((depth-0.16)/0.5,0,1),tmpC);
    if(microbeV>0.25&&temp>=-2.5){
      mix3(tmpC,[42,158,128],clamp((microbeV-0.25)*0.55,0,0.34),tmpC2);
      tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
    }
  }else{
    if(temp<0.5||elev>0.52) mix3(C.peak,C.snow,clamp(Math.max((0.5-temp)/9,(elev-0.52)*2.4),0,1),tmpC);
    else if(elev>0.36) mix3(C.rock,C.peak,(elev-0.36)/0.16,tmpC);
    else if(elev<0.018&&temp>7) mix3(C.beach,C.meadow,clamp(elev/0.018,0,1)*0.55,tmpC);
    else if(temp<6) mix3(C.tundra,C.grass,clamp(temp/6,0,1)*0.6,tmpC);
    else if(moistV<0.24&&temp>17) mix3(C.desert,C.dune,hash2(x,y),tmpC);
    else if(moistV<0.42&&temp>15) mix3(C.savanna,C.grass,vegV*0.8,tmpC);
    else if(moistV>0.82&&vegV>0.4) mix3(C.swamp,C.jungle,vegV*0.5,tmpC);
    else{
      mix3(C.meadow,C.grass,clamp(vegV*1.4,0,1),tmpC);
      if(vegV>0.45){
        var forestC=(temp>23&&moistV>0.6)?C.jungle:C.forest;
        mix3(tmpC,forestC,clamp((vegV-0.45)*1.7,0,0.92),tmpC2);
        tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
      }
    }
    if(p_type_lava && sysSampleNoiseLava(x,y)>0.82) mix3(tmpC,C.lava,0.55,tmpC);
  }
  applyWorldPalette(elev,temp,vegV);
  if(!lifeOn&&elev>0&&temp>=0.5&&elev<=0.52){
    var lum=tmpC[0]*0.36+tmpC[1]*0.44+tmpC[2]*0.20;
    tmpC[0]=lerp(tmpC[0],lum*1.06,0.74);
    tmpC[1]=lerp(tmpC[1],lum*0.97,0.74);
    tmpC[2]=lerp(tmpC[2],lum*0.86,0.74);
  }
  return [clamp(tmpC[0]*vary,0,255),clamp(tmpC[1]*vary,0,255),clamp(tmpC[2]*vary,0,255)];
}
var p_type_lava=false;
function sysSampleNoiseLava(x,y){ return hash2(x*1.37+9.1,y*2.11+4.7); }
function sysIdentityCanvas(p){
  if(p.identityCanvas) return p.identityCanvas;
  var tier=effectiveTier();
  var SW=tier<=1?192:320, SH=SW/2;
  var W=tier<=1?512:1024, H=W/2;
  var cfg=WORLD_CFG[worldTypeForPlanet(p)]||WORLD_CFG.equilibrado;
  var seed=p.seedNum;
  var raw=new Float32Array(SW*SH), moistA=new Float32Array(SW*SH), fertA=new Float32Array(SW*SH);
  var x,y,i,lat,lon,d;
  for(y=0;y<SH;y++){
    lat=Math.PI/2-(y+0.5)/SH*Math.PI;
    for(x=0;x<SW;x++){
      lon=x/SW*Math.PI*2-Math.PI; d=dirFromLatLon(lat,lon); i=y*SW+x;
      /* La misma fórmula de generateWorld: mismos continentes */
      var n=fbm(d[0]*cfg.freq+seed,d[1]*cfg.freq,d[2]*cfg.freq,seed);
      var detail=fbm(d[0]*cfg.freq*3.4,d[1]*cfg.freq*3.4+seed,d[2]*cfg.freq*3.4,seed+40);
      var micro=noise3(d[0]*cfg.freq*13+seed,d[1]*cfg.freq*13,d[2]*cfg.freq*13,seed+71)*0.65
               +noise3(d[0]*cfg.freq*27,d[1]*cfg.freq*27+seed,d[2]*cfg.freq*27,seed+97)*0.35;
      var ridge=Math.pow(1-Math.abs(detail*2-1),3)*clamp((n-0.56)*2.4,0,1);
      raw[i]=(n-0.5)*1.7*cfg.amp+(detail-0.5)*0.44+ridge*0.34*cfg.amp+(micro-0.5)*0.085;
      moistA[i]=clamp(0.25+(noise3(d[0]*2.2+50,d[1]*2.2,d[2]*2.2+seed,seed+80)*0.65
        +noise3(d[0]*4.4+50,d[1]*4.4,d[2]*4.4+seed,seed+93)*0.35)*0.75
        -Math.abs(Math.sin(lat))*0.12,0.05,1);
      fertA[i]=clamp(0.3+(noise3(d[0]*3,d[1]*3+90,d[2]*3,seed+120)*0.65
        +noise3(d[0]*6,d[1]*6+90,d[2]*6,seed+133)*0.35)*0.7,0.1,1);
    }
  }
  var sorted=Array.prototype.slice.call(raw).sort(function(a,b){return a-b;});
  var offset=sorted[clamp(Math.floor(SW*SH*(1-cfg.land)),0,SW*SH-1)];
  var small=document.createElement("canvas"); small.width=SW; small.height=SH;
  var sg=small.getContext("2d"), img=sg.createImageData(SW,SH);
  var prevPalette=worldPalette;
  worldPalette=paletteForPlanet(p);
  p_type_lava=!!p.cfg.lava;
  var lifeOn=!!p.lifeStarted;
  for(y=0;y<SH;y++){
    lat=Math.PI/2-(y+0.5)/SH*Math.PI;
    for(x=0;x<SW;x++){
      i=y*SW+x;
      var elev=clamp(raw[i]-offset,-0.85,0.95);
      var temp=cfg.temp+15*Math.cos(lat)-Math.abs(lat)*R2D*0.28-Math.max(0,elev)*26;
      /* Verde y vida oceánica SOLO si el dios ya inició la vida aquí.
         Sin vida: roca, arena, hielo y océano desnudos. */
      var vegV=0, microbeV=0;
      if(lifeOn){
        if(elev>0&&temp>4&&temp<34&&moistA[i]>0.35)
          vegV=clamp((moistA[i]-0.45)*0.55*fertA[i]+0.16,0,0.6);
        if(elev<=0&&temp>4) microbeV=0.45;
      }
      var col=sysIdentityColor(elev,temp,moistA[i],vegV,microbeV,x,y,lifeOn);
      var o=i*4;
      img.data[o]=col[0]; img.data[o+1]=col[1]; img.data[o+2]=col[2]; img.data[o+3]=255;
    }
  }
  worldPalette=prevPalette;
  p_type_lava=false;
  sg.putImageData(img,0,0);
  /* Detalle semirrealista a resolución completa: grano de roca,
     sedimentos costeros, espuma en la orilla y variación de bioma,
     guiados por la elevación real de cada punto. */
  var c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d");
  g.imageSmoothingEnabled=true;
  g.drawImage(small,0,0,W,H);
  var big=g.getImageData(0,0,W,H), bd=big.data;
  var rng=sysRngFrom(SYS.seed+"|detalle|"+p.name);
  var d1=sysNoiseGrid(rng,90,45),d2=sysNoiseGrid(rng,220,110),d3=sysNoiseGrid(rng,440,220);
  function elevAt(u,v){
    var gx=u*SW-0.5, gy=clamp(v*SH-0.5,0,SH-1.001);
    var x0=Math.floor(gx), y0=Math.floor(gy), fx=gx-x0, fy=gy-y0;
    var xa=((x0%SW)+SW)%SW, xb=(xa+1)%SW, yb=Math.min(SH-1,y0+1);
    var a=raw[y0*SW+xa],b=raw[y0*SW+xb],cc=raw[yb*SW+xa],dd=raw[yb*SW+xb];
    return clamp(((a+(b-a)*fx)+((cc+(dd-cc)*fx)-(a+(b-a)*fx))*fy)-offset,-0.85,0.95);
  }
  for(y=0;y<H;y++){
    var v=y/H;
    for(x=0;x<W;x++){
      var u=x/W, oo=(y*W+x)*4;
      var e=elevAt(u,v);
      var grain=sysSampleNoise(d1,u,v)*0.45+sysSampleNoise(d2,u,v)*0.35+
        sysSampleNoise(d3,u,v)*0.20;
      var shade=e>0?0.84+grain*0.34:0.92+grain*0.16;
      bd[oo]=clamp(bd[oo]*shade,0,255);
      bd[oo+1]=clamp(bd[oo+1]*shade,0,255);
      bd[oo+2]=clamp(bd[oo+2]*shade,0,255);
      if(e>-0.012&&e<0.02&&grain>0.55){ /* espuma y arena mojada */
        var foam=clamp((grain-0.55)*1.6,0,0.55);
        bd[oo]=lerp(bd[oo],242,foam);
        bd[oo+1]=lerp(bd[oo+1],248,foam);
        bd[oo+2]=lerp(bd[oo+2],250,foam);
      }
      if(p.cfg.lava&&e>0&&grain>0.80){ /* ríos de lava */
        var lava=clamp((grain-0.80)*3.4,0,0.8);
        bd[oo]=lerp(bd[oo],255,lava);
        bd[oo+1]=lerp(bd[oo+1],96,lava);
        bd[oo+2]=lerp(bd[oo+2],28,lava);
      }
      if(p.cfg.crystal&&e>0&&grain>0.78){ /* destellos de cristal */
        var spark=clamp((grain-0.78)*2.6,0,0.6);
        bd[oo]=lerp(bd[oo],255,spark);
        bd[oo+1]=lerp(bd[oo+1],250,spark);
        bd[oo+2]=lerp(bd[oo+2],255,spark);
      }
    }
  }
  g.putImageData(big,0,0);
  /* Relieve y brillo: océano que refleja el sol, tierra mate */
  var MW=512,MH=256;
  var bump=document.createElement("canvas"); bump.width=MW; bump.height=MH;
  var spec=document.createElement("canvas"); spec.width=MW; spec.height=MH;
  var bg2=bump.getContext("2d"), spg=spec.getContext("2d");
  var bImg=bg2.createImageData(MW,MH), sImg=spg.createImageData(MW,MH);
  for(y=0;y<MH;y++){
    for(x=0;x<MW;x++){
      var e2=elevAt(x/MW,y/MH), o2=(y*MW+x)*4;
      var bv=clamp(118+e2*300,0,255);
      bImg.data[o2]=bv; bImg.data[o2+1]=bv; bImg.data[o2+2]=bv; bImg.data[o2+3]=255;
      var sv=e2<=0?clamp(215+e2*160,60,235):clamp(46-e2*40,8,46);
      sImg.data[o2]=sv; sImg.data[o2+1]=sv; sImg.data[o2+2]=sv; sImg.data[o2+3]=255;
    }
  }
  bg2.putImageData(bImg,0,0); spg.putImageData(sImg,0,0);
  p.bumpCanvas=bump; p.specCanvas=spec;
  /* Nubes propias de cada mundo: cobertura y color según su tipo */
  var cloud=document.createElement("canvas"); cloud.width=MW; cloud.height=MH;
  var cg=cloud.getContext("2d"), cImg=cg.createImageData(MW,MH);
  var crng=sysRngFrom(SYS.seed+"|nubes|"+p.name);
  var cn1=sysNoiseGrid(crng,36,18),cn2=sysNoiseGrid(crng,90,45),cn3=sysNoiseGrid(crng,200,100);
  var cover={oceanico:0.62,selvatico:0.58,fungico:0.55,toxico:0.72,rocoso:0.46,
    glacial:0.42,cristalino:0.36,desertico:0.20,volcanico:0.34,metalico:0.10}[p.type]||0.45;
  var cloudCol=p.type==="toxico"?[226,238,170]:p.type==="volcanico"?[176,168,164]:
    p.type==="fungico"?[238,226,250]:[248,250,255];
  for(y=0;y<MH;y++){
    var vv=y/MH, bandBoost=1-Math.abs(vv-0.5)*0.55;
    for(x=0;x<MW;x++){
      var uu=x/MW;
      var cn=sysSampleNoise(cn1,uu,vv)*0.5+sysSampleNoise(cn2,uu,vv)*0.32+
        sysSampleNoise(cn3,uu,vv)*0.18;
      var alpha=clamp((cn-(1-cover*bandBoost))*2.6,0,1);
      alpha=alpha*alpha*(3-2*alpha);
      var o3=(y*MW+x)*4;
      cImg.data[o3]=cloudCol[0]; cImg.data[o3+1]=cloudCol[1];
      cImg.data[o3+2]=cloudCol[2]; cImg.data[o3+3]=Math.round(alpha*225);
    }
  }
  cg.putImageData(cImg,0,0);
  p.cloudCanvas=cloud;
  /* Luces de ciudades: solo si tu civilización existe y avanzó */
  p.lightsCanvas=null;
  if(p.race&&p.tech>4.5){
    var lights=document.createElement("canvas"); lights.width=MW; lights.height=MH;
    var lg=lights.getContext("2d");
    lg.fillStyle="#000"; lg.fillRect(0,0,MW,MH);
    var lrng=sysRngFrom(SYS.seed+"|luces|"+p.name);
    var clusters=Math.floor((p.tech-4)*9);
    for(var cl=0;cl<clusters;cl++){
      var cx=lrng()*MW, cy=30+lrng()*(MH-60);
      if(elevAt(cx/MW,cy/MH)<=0) continue;
      var dots=14+Math.floor(lrng()*30);
      for(var dd=0;dd<dots;dd++){
        lg.fillStyle="rgba(255,214,140,"+(0.5+lrng()*0.5)+")";
        lg.fillRect(cx+(lrng()-0.5)*22,cy+(lrng()-0.5)*12,1.4,1.4);
      }
    }
    p.lightsCanvas=lights;
  }
  p.identityCanvas=c;
  return c;
}
/* Mientras la identidad real se genera (una por una, sin trabar),
   el planeta ya se ve con sus colores desde el primer instante. */
function sysPlaceholderCanvas(p){
  var W=512,H=256;
  var c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d"), pal=p.palette||p.cfg.pal;
  var rng=sysRngFrom(SYS.seed+"|prev|"+p.name);
  var n1=sysNoiseGrid(rng,40,20),n2=sysNoiseGrid(rng,110,55),n3=sysNoiseGrid(rng,240,120);
  var img=g.createImageData(W,H);
  for(var y=0;y<H;y++){
    var v=y/H, lat=Math.abs(v-0.5)*2;
    for(var x=0;x<W;x++){
      var u=x/W;
      var h=sysSampleNoise(n1,u,v)*0.55+sysSampleNoise(n2,u,v)*0.3+
        sysSampleNoise(n3,u,v)*0.15;
      var sea=p.cfg.sea||0.45;
      var col;
      if(p.cfg.gas){
        var band=0.5+0.5*Math.sin(v*Math.PI*14+h*4);
        col=mix3(pal[1],pal[4],band,[0,0,0]);
      }else if(h<sea) col=mix3(pal[0],pal[1],h/Math.max(0.05,sea),[0,0,0]);
      else col=mix3(pal[2],pal[4],clamp((h-sea)/Math.max(0.05,1-sea),0,1),[0,0,0]);
      if(lat>0.82) col=mix3(col,pal[5],clamp((lat-0.82)*4,0,0.85),[0,0,0]);
      var shade=0.88+sysSampleNoise(n3,u,v)*0.24;
      var o=(y*W+x)*4;
      img.data[o]=clamp(col[0]*shade,0,255);
      img.data[o+1]=clamp(col[1]*shade,0,255);
      img.data[o+2]=clamp(col[2]*shade,0,255);
      img.data[o+3]=255;
    }
  }
  g.putImageData(img,0,0);
  return c;
}
function queueSysIdentity(p){
  if(p.identityCanvas||p.cfg.gas||p.texCanvas) return;
  if(sysTexQueue.indexOf(p)<0) sysTexQueue.push(p);
}
function sysCanvasTexture(canvas){
  if(!canvas) return null;
  var tex=new THREE.CanvasTexture(canvas);
  tex.encoding=THREE.sRGBEncoding;
  tex.anisotropy=8;
  return tex;
}
function applySysPlanetMaps(mesh,p){
  var mat=mesh.material;
  ["map","bumpMap","specularMap","emissiveMap"].forEach(function(k){
    if(mat[k]) mat[k].dispose();
    mat[k]=null;
  });
  mat.map=sysPlanetTexture(p);
  mat.bumpMap=sysCanvasTexture(p.bumpCanvas);
  mat.bumpScale=p.cfg.gas?0.06:0.55;
  mat.specularMap=sysCanvasTexture(p.specCanvas);
  mat.emissiveMap=sysCanvasTexture(p.lightsCanvas);
  mat.emissive=new THREE.Color(p.lightsCanvas?0xffb45e:0x05070f);
  mat.needsUpdate=true;
}
function updateSysPlanetTexture(p){
  var m=sysMeshes[p.id];
  if(!m||!SYS||SYS.planets[p.id]!==p) return;
  applySysPlanetMaps(m.mesh,p);
  if(m.companion) applySysPlanetMaps(m.companion,p);
  if(m.clouds){
    if(m.clouds.material.map) m.clouds.material.map.dispose();
    m.clouds.material.map=sysCanvasTexture(p.cloudCanvas);
    m.clouds.visible=!!p.cloudCanvas;
    m.clouds.material.needsUpdate=true;
  }
}
function processSysTexQueue(dtRaw){
  if(!sysTexQueue.length) return;
  sysTexTimer-=dtRaw;
  if(sysTexTimer>0) return;
  sysTexTimer=0.14;
  /* El planeta seleccionado primero: es el que estás mirando */
  sysTexQueue.sort(function(a,b){
    return (a.id===sysSel?0:1)-(b.id===sysSel?0:1);
  });
  var p=sysTexQueue.shift();
  if(!SYS||SYS.planets[p.id]!==p||p.texCanvas) return;
  sysIdentityCanvas(p);
  updateSysPlanetTexture(p);
}
function sysPlanetTexture(p){
  var c;
  if(p.texCanvas) c=p.texCanvas;              /* foto de su superficie real */
  else if(p.cfg.gas) c=sysGasCanvas(p);       /* bandas del gigante */
  else if(p.identityCanvas) c=p.identityCanvas;
  else if(p.id===sysSel) c=sysIdentityCanvas(p); /* el que miras, real desde ya */
  else{ c=sysPlaceholderCanvas(p); queueSysIdentity(p); }
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;
  tex.anisotropy=8;
  return tex;
}
function sysGlowTexture(r,gcol,b){
  var c=document.createElement("canvas"); c.width=c.height=256;
  var g=c.getContext("2d");
  var grad=g.createRadialGradient(128,128,0,128,128,128);
  grad.addColorStop(0,"rgba(255,255,255,0.95)");
  grad.addColorStop(0.18,"rgba("+r+","+gcol+","+b+",0.75)");
  grad.addColorStop(0.45,"rgba("+r+","+gcol+","+b+",0.22)");
  grad.addColorStop(1,"rgba("+r+","+gcol+","+b+",0)");
  g.fillStyle=grad; g.fillRect(0,0,256,256);
  return new THREE.CanvasTexture(c);
}
function sysNebulaTexture(hue,rng,size){
  var S=size||384;
  var c=document.createElement("canvas"); c.width=c.height=S;
  var g=c.getContext("2d"), img=g.createImageData(S,S);
  var grids=[sysNoiseGrid(rng,6,6),sysNoiseGrid(rng,12,12),sysNoiseGrid(rng,24,24),
    sysNoiseGrid(rng,48,48),sysNoiseGrid(rng,96,96)];
  var warp=sysNoiseGrid(rng,10,10);
  var coreX=0.38+rng()*0.24, coreY=0.38+rng()*0.24;
  function ramp(t){
    /* índigo profundo -> color de la nebulosa -> núcleo casi blanco */
    var deep=[16,20,64];
    var mid=hslRgb(hue,0.82,0.46), hot=hslRgb((hue+0.08)%1,0.7,0.74);
    var col=t<0.55?mix3(deep,[mid[0]*255,mid[1]*255,mid[2]*255],t/0.55,[0,0,0]):
      mix3([mid[0]*255,mid[1]*255,mid[2]*255],[hot[0]*255,hot[1]*255,hot[2]*255],
        (t-0.55)/0.45,[0,0,0]);
    if(t>0.86) col=mix3(col,[255,250,240],(t-0.86)/0.14*0.8,[0,0,0]);
    return col;
  }
  for(var y=0;y<S;y++){
    var v=y/S;
    for(var x=0;x<S;x++){
      var u=x/S;
      var wu=u+(sysSampleNoise(warp,u,v)-0.5)*0.22;
      var wv=v+(sysSampleNoise(warp,v,u)-0.5)*0.22;
      var f=sysSampleNoise(grids[0],wu,wv)*0.34+sysSampleNoise(grids[1],wu,wv)*0.26+
        sysSampleNoise(grids[2],wu,wv)*0.19+sysSampleNoise(grids[3],wu,wv)*0.13+
        sysSampleNoise(grids[4],wu,wv)*0.08;
      var ridge=1-Math.abs(sysSampleNoise(grids[2],v,u)*2-1);
      var dx=u-coreX, dy=v-coreY;
      var dist=Math.sqrt(dx*dx+dy*dy);
      var fall=clamp(1-dist*1.55,0,1);
      var density=clamp((f-0.34)*2.1,0,1)*Math.pow(fall,1.25);
      density*=0.72+ridge*0.5;               /* filamentos */
      var dust=clamp((sysSampleNoise(grids[1],v,u)-0.58)*2.4,0,1);
      density*=1-dust*0.72;                  /* carriles de polvo oscuro */
      var heat=clamp(density*1.15+Math.pow(fall,3)*0.5,0,1);
      var col=ramp(heat);
      var o=(y*S+x)*4;
      img.data[o]=col[0]; img.data[o+1]=col[1]; img.data[o+2]=col[2];
      img.data[o+3]=Math.round(clamp(density,0,1)*235);
    }
  }
  g.putImageData(img,0,0);
  /* Estrellas jóvenes dentro de la nebulosa, con destello */
  for(var st=0;st<170;st++){
    var sx=rng()*S, sy=rng()*S, bright=rng();
    g.fillStyle="rgba(255,255,255,"+(0.25+bright*0.75)+")";
    g.fillRect(sx,sy,bright>0.92?2:1.2,bright>0.92?2:1.2);
    if(bright>0.94){
      g.fillStyle="rgba(210,230,255,0.35)";
      g.fillRect(sx-5,sy+0.4,12,0.8);
      g.fillRect(sx+0.4,sy-5,0.8,12);
    }
  }
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}
function sysGalaxyTexture(rng){
  var S=512;
  var c=document.createElement("canvas"); c.width=c.height=S;
  var g=c.getContext("2d");
  var dust=sysNoiseGrid(rng,40,40);
  for(var arm=0;arm<2;arm++){
    for(var i=0;i<5200;i++){
      var t=Math.pow(rng(),0.72);
      var ang=arm*Math.PI+t*4.9+(rng()-0.5)*(0.62-t*0.38);
      var rad=6+t*228, x=256+Math.cos(ang)*rad, y=256+Math.sin(ang)*rad*0.60;
      if(sysSampleNoise(dust,x/S,y/S)>0.72&&rng()<0.75) continue; /* polvo */
      var warm=rng();
      g.fillStyle=warm<0.16?"rgba(255,196,150,"+(0.85-t*0.5)+")":
        warm<0.3?"rgba(255,240,214,"+(0.8-t*0.45)+")":
        "rgba(178,208,255,"+(0.85-t*0.55)+")";
      var sz=t<0.25?1.8:1.25;
      g.fillRect(x,y,sz,sz);
    }
  }
  for(var halo=0;halo<900;halo++){
    var ha=rng()*Math.PI*2, hr=30+Math.pow(rng(),1.6)*220;
    g.fillStyle="rgba(220,228,255,"+(0.35*(1-hr/280))+")";
    g.fillRect(256+Math.cos(ha)*hr,256+Math.sin(ha)*hr*0.62,1.2,1.2);
  }
  var grad=g.createRadialGradient(256,256,0,256,256,86);
  grad.addColorStop(0,"rgba(255,248,228,0.98)");
  grad.addColorStop(0.35,"rgba(255,226,180,0.55)");
  grad.addColorStop(1,"rgba(255,226,180,0)");
  g.fillStyle=grad; g.fillRect(0,0,S,S);
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}
function sysStarTexture(star,rng){
  var W=512,H=256;
  var c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d"), img=g.createImageData(W,H);
  var base=hexToRgb(star.css);
  var gran=sysNoiseGrid(rng,150,75), gran2=sysNoiseGrid(rng,320,160),
      conv=sysNoiseGrid(rng,36,18);
  var spots=[];
  for(var sp=0;sp<9;sp++) spots.push({u:rng(),v:0.24+rng()*0.52,r:0.012+rng()*0.03});
  for(var y=0;y<H;y++){
    var v=y/H;
    for(var x=0;x<W;x++){
      var u=x/W;
      var cell=sysSampleNoise(gran,u,v)*0.6+sysSampleNoise(gran2,u,v)*0.4;
      var flow=sysSampleNoise(conv,u,v);
      var shade=0.80+cell*0.34+flow*0.10;
      var col=[base[0]*shade,base[1]*shade,base[2]*shade];
      if(cell>0.78){ /* fáculas brillantes */
        var f=clamp((cell-0.78)*2.6,0,0.55);
        col=mix3(col,[255,252,240],f,[0,0,0]);
      }
      for(var si=0;si<spots.length;si++){
        var S=spots[si];
        var du=Math.abs(u-S.u); du=Math.min(du,1-du);
        var d=Math.sqrt(du*du+((v-S.v)*1.6)*((v-S.v)*1.6));
        if(d<S.r*2.2){
          var dark=clamp(1-d/(S.r*2.2),0,1);
          col=mix3(col,[base[0]*0.34,base[1]*0.26,base[2]*0.22],dark*0.82,[0,0,0]);
        }
      }
      var o=(y*W+x)*4;
      img.data[o]=clamp(col[0],0,255);
      img.data[o+1]=clamp(col[1],0,255);
      img.data[o+2]=clamp(col[2],0,255);
      img.data[o+3]=255;
    }
  }
  g.putImageData(img,0,0);
  var tex=new THREE.CanvasTexture(c); tex.encoding=THREE.sRGBEncoding;
  tex.anisotropy=4;
  return tex;
}
function sysRingTexture(p,rng){
  var W=512,H=32;
  var c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d"), img=g.createImageData(W,H);
  var pal=p?(p.palette||p.cfg.pal):[[200,215,240],[226,232,245],[240,246,255],[210,225,250],[235,240,250],[255,255,255]];
  var bandNoise=sysNoiseGrid(rng,180,4);
  for(var x=0;x<W;x++){
    var t=x/W;
    var density=Math.sin(t*Math.PI);
    density=Math.pow(density,0.62);
    var bands=0.55+0.45*Math.sin(t*210+sysSampleNoise(bandNoise,t,0.5)*9);
    var a=density*bands*(0.45+sysSampleNoise(bandNoise,t,0.2)*0.55);
    if(t>0.63&&t<0.685) a*=0.10;  /* división de Cassini */
    if(t>0.30&&t<0.322) a*=0.28;  /* hueco interior */
    if(t>0.84&&t<0.855) a*=0.35;
    var col=mix3(pal[2],pal[5],sysSampleNoise(bandNoise,t,0.8),[0,0,0]);
    for(var y=0;y<H;y++){
      var o=(y*W+x)*4;
      img.data[o]=col[0]; img.data[o+1]=col[1]; img.data[o+2]=col[2];
      img.data[o+3]=Math.round(clamp(a,0,1)*242);
    }
  }
  g.putImageData(img,0,0);
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}
function sysMoonTexture(rng,tint){
  var W=256,H=128;
  var c=document.createElement("canvas"); c.width=W; c.height=H;
  var g=c.getContext("2d"), img=g.createImageData(W,H);
  var n1=sysNoiseGrid(rng,36,18),n2=sysNoiseGrid(rng,110,55);
  var craters=[];
  for(var ci=0;ci<46;ci++)
    craters.push({u:rng(),v:0.08+rng()*0.84,r:0.008+Math.pow(rng(),2)*0.045});
  for(var y=0;y<H;y++){
    var v=y/H;
    for(var x=0;x<W;x++){
      var u=x/W;
      var shade=0.72+sysSampleNoise(n1,u,v)*0.34+sysSampleNoise(n2,u,v)*0.18;
      for(var k=0;k<craters.length;k++){
        var C=craters[k];
        var du=Math.abs(u-C.u); du=Math.min(du,1-du);
        var d=Math.sqrt(du*du+((v-C.v)*1.7)*((v-C.v)*1.7));
        if(d<C.r) shade*=0.78+0.22*(d/C.r);
        else if(d<C.r*1.35) shade*=1.10;
      }
      var o=(y*W+x)*4;
      img.data[o]=clamp(tint[0]*255*shade,0,255);
      img.data[o+1]=clamp(tint[1]*255*shade,0,255);
      img.data[o+2]=clamp(tint[2]*255*shade,0,255);
      img.data[o+3]=255;
    }
  }
  g.putImageData(img,0,0);
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}
function sysDisposeScene(){
  if(!sysScene) return;
  sysScene.traverse(function(o){
    if(o.geometry) o.geometry.dispose();
    if(o.material){
      (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){
        if(m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
  sysScene=null; sysRoot=null; sysMeshes=[]; sysMoons=[]; sysShips=[]; sysFar=[];
  sysSpaceGroup=null; sysSpaceShips=[]; sysSpaceOrbiters=[];
  sysSpaceJoints=[]; sysSpaceBeams=[]; sysSpaceFlashes=[]; sysSpaceSignature="";
  sysStarMesh=null; sysCorona=null; sysBelt=null; sysComet=null; sysShock=null;
}
function sysOrbitPos(p,angle,out){
  var a=p.orbit, b=a*Math.sqrt(1-p.ecc*p.ecc);
  var x=Math.cos(angle)*a-a*p.ecc, z=Math.sin(angle)*b;
  var y=z*Math.sin(p.incl); z=z*Math.cos(p.incl);
  var cn=Math.cos(p.node), sn=Math.sin(p.node);
  out.x=x*cn+z*sn; out.y=y; out.z=-x*sn+z*cn;
  return out;
}

function buildSysScene(){
  if(typeof THREE==="undefined"||!SYS) return false;
  if(sysScene&&sysBuiltSeed===SYS.seed&&sysBuiltGeneration===sysGeneration) return true;
  sysDisposeScene();
  var rng=sysRngFrom(SYS.seed+"|escena");
  sysScene=new THREE.Scene();
  sysCam=new THREE.PerspectiveCamera(46,stage.clientWidth/Math.max(1,stage.clientHeight),0.1,900);
  sysRoot=new THREE.Group(); sysScene.add(sysRoot);
  sysScene.add(new THREE.AmbientLight(0x8fa8ff,0.30));
  var starLight=new THREE.PointLight(SYS.star.color,1.85,0,0);
  sysScene.add(starLight);
  var fill=new THREE.DirectionalLight(0x5b8cff,0.16); fill.position.set(-40,18,-30);
  sysScene.add(fill);

  /* Campo de estrellas */
  var starCount=qualityParams().stars?2600:1200;
  var sp=new Float32Array(starCount*3), sc=new Float32Array(starCount*3);
  for(var i=0;i<starCount;i++){
    var th=rng()*Math.PI*2, ph;
    if(rng()<0.42){ /* banda de la Vía Láctea */
      ph=Math.PI/2+(rng()+rng()-1)*0.24;
    }else ph=Math.acos(rng()*2-1);
    var rr=340+rng()*160;
    sp[i*3]=rr*Math.sin(ph)*Math.cos(th); sp[i*3+1]=rr*Math.cos(ph)*0.72; sp[i*3+2]=rr*Math.sin(ph)*Math.sin(th);
    var warm=rng(), bright=0.45+Math.pow(rng(),2.2)*0.75;
    sc[i*3]=(0.72+warm*0.34)*bright;
    sc[i*3+1]=(0.78+warm*0.16)*bright;
    sc[i*3+2]=(1.02-warm*0.34)*bright;
  }
  var sg=new THREE.BufferGeometry();
  sg.setAttribute("position",new THREE.BufferAttribute(sp,3));
  sg.setAttribute("color",new THREE.BufferAttribute(sc,3));
  var starField=new THREE.Points(sg,new THREE.PointsMaterial({
    size:1.5,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:0.95,depthWrite:false}));
  sysScene.add(starField); sysFar.push({kind:"campo",obj:starField});

  /* Nebulosas de fondo */
  for(var nb=0;nb<5;nb++){
    var neb=new THREE.Sprite(new THREE.SpriteMaterial({
      map:sysNebulaTexture(rng(),rng,384),transparent:true,opacity:0.42+rng()*0.26,
      depthWrite:false,blending:THREE.AdditiveBlending}));
    var naz=rng()*Math.PI*2, nel=(rng()-0.5)*1.2;
    neb.position.set(Math.cos(naz)*330,Math.sin(nel)*240,Math.sin(naz)*330);
    var ns=190+rng()*170; neb.scale.set(ns,ns*0.72,1);
    sysScene.add(neb);
  }

  /* Objetos galácticos lejanos: supernova, cuásar, púlsar, agujero negro, galaxia */
  SYS.far.forEach(function(o){
    var grp=new THREE.Group();
    grp.position.set(Math.cos(o.az)*o.dist,Math.sin(o.el)*o.dist*0.62,Math.sin(o.az)*o.dist);
    var label=o.kind==="supernova"?"Remanente de supernova":o.kind==="cuasar"?"Cuásar":
      o.kind==="pulsar"?"Púlsar":o.kind==="agujero"?"Agujero negro":"Galaxia lejana";
    if(o.kind==="galaxia"){
      var gal=new THREE.Sprite(new THREE.SpriteMaterial({map:sysGalaxyTexture(rng),
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.95}));
      gal.scale.set(o.scale*2.1,o.scale*1.5,1); gal.material.rotation=rng()*3;
      grp.add(gal);
    }else if(o.kind==="supernova"){
      var rem=new THREE.Sprite(new THREE.SpriteMaterial({map:sysNebulaTexture(0.05+rng()*0.08,rng,384),
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.95}));
      rem.scale.set(o.scale*1.9,o.scale*1.9,1); grp.add(rem);
      var core=new THREE.Sprite(new THREE.SpriteMaterial({map:sysGlowTexture(255,190,120),
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
      core.scale.set(o.scale*0.55,o.scale*0.55,1); grp.add(core);
      grp.userData.pulse=core;
    }else if(o.kind==="cuasar"){
      var qc=new THREE.Sprite(new THREE.SpriteMaterial({map:sysGlowTexture(190,220,255),
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
      qc.scale.set(o.scale*0.8,o.scale*0.8,1); grp.add(qc);
      var jetMat=new THREE.MeshBasicMaterial({color:0x9fd0ff,transparent:true,opacity:0.34,
        blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
      [1,-1].forEach(function(dir){
        var jet=new THREE.Mesh(new THREE.ConeGeometry(o.scale*0.13,o.scale*2.3,18,1,true),jetMat);
        jet.position.y=dir*o.scale*1.15; if(dir<0) jet.rotation.x=Math.PI;
        jet.rotation.z=0.5; grp.add(jet);
      });
      grp.userData.pulse=qc; grp.userData.jets=grp.children.slice(1);
    }else if(o.kind==="pulsar"){
      var pc=new THREE.Sprite(new THREE.SpriteMaterial({map:sysGlowTexture(170,240,255),
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
      pc.scale.set(o.scale*0.4,o.scale*0.4,1); grp.add(pc);
      var beamMat=new THREE.MeshBasicMaterial({color:0xbdf3ff,transparent:true,opacity:0.4,
        blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
      var beams=new THREE.Group();
      [1,-1].forEach(function(dir){
        var beam=new THREE.Mesh(new THREE.ConeGeometry(o.scale*0.09,o.scale*1.9,14,1,true),beamMat);
        beam.position.y=dir*o.scale*0.95; if(dir<0) beam.rotation.x=Math.PI;
        beams.add(beam);
      });
      beams.rotation.z=0.65; grp.add(beams);
      grp.userData.beams=beams;
    }else if(o.kind==="nebulosa"){
      var nebFar=new THREE.Sprite(new THREE.SpriteMaterial({
        map:sysNebulaTexture(o.hue,rng,512),transparent:true,opacity:0.92,
        depthWrite:false,blending:THREE.AdditiveBlending}));
      nebFar.scale.set(o.scale*2.2,o.scale*1.55,1);
      grp.add(nebFar);
      grp.userData.pulse=nebFar;
    }else if(o.kind==="agujero"){
      var hole=new THREE.Mesh(new THREE.SphereGeometry(o.scale*0.17,32,22),
        new THREE.MeshBasicMaterial({color:0x000000}));
      grp.add(hole);
      var disc=new THREE.Mesh(new THREE.RingGeometry(o.scale*0.24,o.scale*0.62,64),
        new THREE.MeshBasicMaterial({map:sysRingTexture(null,rng),transparent:true,
          side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,color:0xffc98a}));
      disc.rotation.x=Math.PI/2.35; grp.add(disc);
      var halo=new THREE.Sprite(new THREE.SpriteMaterial({map:sysGlowTexture(255,170,90),
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.8}));
      halo.scale.set(o.scale*1.15,o.scale*1.15,1); grp.add(halo);
      grp.userData.disc=disc;
    }
    sysScene.add(grp);
    sysFar.push({kind:o.kind,obj:grp,data:o,label:label+" "+o.name});
  });

  /* La estrella (o las dos, si es binaria) */
  var starGroup=new THREE.Group(); sysRoot.add(starGroup);
  var starRgb=new THREE.Color(SYS.star.color);
  function makeStar(r,offset){
    var holder=new THREE.Group(); holder.position.x=offset;
    var mesh=new THREE.Mesh(new THREE.SphereGeometry(r,48,32),
      new THREE.MeshBasicMaterial({map:sysStarTexture(SYS.star,rng)}));
    holder.add(mesh);
    var corona=new THREE.Sprite(new THREE.SpriteMaterial({
      map:sysGlowTexture(Math.round(starRgb.r*255),Math.round(starRgb.g*255),Math.round(starRgb.b*255)),
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.95}));
    corona.scale.set(r*6.4,r*6.4,1); holder.add(corona);
    starGroup.add(holder);
    return {holder:holder,mesh:mesh,corona:corona,r:r,offset:offset};
  }
  if(SYS.star.id==="binaria"){
    sysStarMesh={binary:[makeStar(1.75,2.5),makeStar(1.3,-2.5)],group:starGroup};
    sysCorona=sysStarMesh.binary[0].corona;
  }else{
    var single=makeStar(SYS.star.r,0);
    sysStarMesh={binary:null,group:starGroup,mesh:single.mesh,holder:single.holder};
    sysCorona=single.corona;
  }
  /* Prominencias: arcos de plasma sobre la superficie */
  for(var pr=0;pr<5;pr++){
    var arc=new THREE.Mesh(new THREE.TorusGeometry(SYS.star.r*(0.72+rng()*0.3),0.05,6,26,Math.PI*(0.6+rng()*0.7)),
      new THREE.MeshBasicMaterial({color:SYS.star.color,transparent:true,opacity:0.5,
        blending:THREE.AdditiveBlending,depthWrite:false}));
    arc.rotation.set(rng()*3,rng()*3,rng()*3);
    starGroup.add(arc);
  }

  /* Cinturón de asteroides */
  var beltCount=qualityParams().stars?2200:1000;
  var bp=new Float32Array(beltCount*3), bc=new Float32Array(beltCount*3);
  for(var bi=0;bi<beltCount;bi++){
    var ba=rng()*Math.PI*2;
    var br=SYS.beltOrbit+(rng()+rng()-1)*(SYS.beltWidth||1.4)*0.62;
    bp[bi*3]=Math.cos(ba)*br; bp[bi*3+1]=(rng()+rng()-1)*0.34; bp[bi*3+2]=Math.sin(ba)*br;
    var rock=hslRgb(0.07+rng()*0.06,0.16+rng()*0.24,0.34+rng()*0.34);
    bc[bi*3]=rock[0]; bc[bi*3+1]=rock[1]; bc[bi*3+2]=rock[2];
  }
  var bg=new THREE.BufferGeometry();
  bg.setAttribute("position",new THREE.BufferAttribute(bp,3));
  bg.setAttribute("color",new THREE.BufferAttribute(bc,3));
  sysBelt=new THREE.Points(bg,new THREE.PointsMaterial({size:0.085,vertexColors:true,
    transparent:true,opacity:0.92,depthWrite:false}));
  sysRoot.add(sysBelt);

  /* Planetas */
  SYS.planets.forEach(function(p){
    var holder=new THREE.Group(); sysRoot.add(holder);
    var tiltG=new THREE.Group(); tiltG.rotation.z=p.tilt; holder.add(tiltG);
    var geo;
    if(p.shape==="Irregular rocoso"){
      geo=new THREE.IcosahedronGeometry(p.radius,3);
      var pos=geo.attributes.position, v=new THREE.Vector3();
      var prng=sysRngFrom(SYS.seed+p.name+"forma");
      var bumps=[]; for(var b=0;b<14;b++) bumps.push({x:prng()*2-1,y:prng()*2-1,z:prng()*2-1,a:(prng()-0.35)*0.34});
      for(var vi=0;vi<pos.count;vi++){
        v.fromBufferAttribute(pos,vi).normalize();
        var d=1; bumps.forEach(function(bp2){
          var dot=v.x*bp2.x+v.y*bp2.y+v.z*bp2.z;
          if(dot>0.55) d+=bp2.a*(dot-0.55)*1.6;
        });
        pos.setXYZ(vi,v.x*p.radius*d,v.y*p.radius*d,v.z*p.radius*d);
      }
      geo.computeVertexNormals();
    }else{
      geo=new THREE.SphereGeometry(p.radius,52,36);
    }
    var mat=new THREE.MeshPhongMaterial({
      shininess:p.type==="oceanico"?64:p.cfg.gas?10:26,
      specular:new THREE.Color(0x9db8dd),
      emissive:new THREE.Color(0x05070f)});
    if(p.shape==="Irregular rocoso") mat.flatShading=true;
    var mesh=new THREE.Mesh(geo,mat);
    applySysPlanetMaps(mesh,p);
    mesh.userData.planetIndex=p.id;
    if(p.shape==="Achatado por rotación") mesh.scale.y=0.78;
    if(p.shape==="Alargado") mesh.scale.set(1.32,0.86,0.92);
    tiltG.add(mesh);
    /* Capa de nubes propia, girando un poco más rápido que el suelo */
    var clouds=null;
    if(!p.cfg.gas){
      clouds=new THREE.Mesh(new THREE.SphereGeometry(p.radius*1.028,44,30),
        new THREE.MeshPhongMaterial({transparent:true,depthWrite:false,
          opacity:0.92,shininess:4,specular:new THREE.Color(0x223044)}));
      if(p.shape==="Achatado por rotación") clouds.scale.y=0.78;
      if(p.shape==="Alargado") clouds.scale.set(1.32,0.86,0.92);
      clouds.visible=!!p.cloudCanvas;
      if(p.cloudCanvas) clouds.material.map=sysCanvasTexture(p.cloudCanvas);
      tiltG.add(clouds);
    }
    /* Atmósfera */
    if(p.hab>0.3||p.cfg.gas){
      var atmoCol=(p.palette||p.cfg.pal)[1];
      var atmo=new THREE.Mesh(new THREE.SphereGeometry(p.radius*1.09,40,28),
        new THREE.ShaderMaterial({
          vertexShader:"varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
          fragmentShader:"varying vec3 vN; uniform vec3 uC; void main(){ float i=pow(0.74-dot(vN,vec3(0.0,0.0,1.0)),3.0); gl_FragColor=vec4(uC,1.0)*i*1.2; }",
          uniforms:{uC:{value:new THREE.Color(atmoCol[0]/255,atmoCol[1]/255,atmoCol[2]/255)}},
          blending:THREE.AdditiveBlending,side:THREE.BackSide,transparent:true,depthWrite:false}));
      tiltG.add(atmo);
    }
    /* Anillos */
    if(p.ring){
      var ring=new THREE.Mesh(new THREE.RingGeometry(p.radius*1.45,p.radius*2.45,72),
        new THREE.MeshBasicMaterial({map:sysRingTexture(p,rng),transparent:true,
          side:THREE.DoubleSide,depthWrite:false,opacity:0.95}));
      /* UV radiales para que las bandas sigan el anillo */
      var rp=ring.geometry.attributes.position, uv=ring.geometry.attributes.uv, rv=new THREE.Vector3();
      for(var ri=0;ri<rp.count;ri++){
        rv.fromBufferAttribute(rp,ri);
        uv.setXY(ri,(rv.length()-p.radius*1.45)/(p.radius*1.0),0.5);
      }
      ring.rotation.x=Math.PI/2;
      tiltG.add(ring);
    }
    /* Planeta doble: un compañero casi gemelo */
    var companion=null;
    if(p.shape==="Planeta doble"){
      companion=new THREE.Mesh(new THREE.SphereGeometry(p.radius*0.72,40,28),
        new THREE.MeshPhongMaterial({shininess:26,specular:new THREE.Color(0x9db8dd)}));
      applySysPlanetMaps(companion,p);
      companion.userData.planetIndex=p.id;
      holder.add(companion);
    }
    /* Lunas */
    var moonList=[];
    for(var mi=0;mi<p.moons;mi++){
      var mr=p.radius*(0.16+rng()*0.16);
      var moonTint=hslRgb(rng()*0.14+0.03,0.14+rng()*0.2,0.52+rng()*0.26);
      var moon=new THREE.Mesh(new THREE.SphereGeometry(mr,26,18),
        new THREE.MeshPhongMaterial({map:sysMoonTexture(rng,moonTint),
          bumpMap:null,shininess:5,specular:new THREE.Color(0x334155)}));
      holder.add(moon);
      var moonInner=p.radius*(p.ring?2.62:1.52);
      var moonOuter=Math.max(moonInner+0.12,(p.moonExtent||p.radius*2.2)-mr);
      var moonDist=p.moons===1?(moonInner+moonOuter)/2:
        moonInner+(moonOuter-moonInner)*(mi/(p.moons-1))+(rng()-0.5)*0.08;
      moonList.push({mesh:moon,dist:clamp(moonDist,moonInner,moonOuter),
        speed:(0.7+rng()*0.9)/(1+mi*0.55),angle:rng()*Math.PI*2,incl:(rng()-0.5)*0.7});
    }
    /* Órbita */
    var orbitPts=[], tmp={x:0,y:0,z:0};
    for(var oi=0;oi<=128;oi++){
      sysOrbitPos(p,oi/128*Math.PI*2,tmp);
      orbitPts.push(new THREE.Vector3(tmp.x,tmp.y,tmp.z));
    }
    var orbitLine=new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(orbitPts),
      new THREE.LineBasicMaterial({color:0x7e96e8,transparent:true,opacity:0.30,depthWrite:false}));
    sysRoot.add(orbitLine);
    sysMeshes.push({planet:p,holder:holder,tilt:tiltG,mesh:mesh,clouds:clouds,companion:companion,
      moons:moonList,orbitLine:orbitLine,pos:new THREE.Vector3()});
    sysMoons=sysMoons.concat(moonList);
  });

  /* Cometa con cola */
  var cometGrp=new THREE.Group();
  var cometHead=new THREE.Sprite(new THREE.SpriteMaterial({map:sysGlowTexture(180,235,255),
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  cometHead.scale.set(1.7,1.7,1); cometGrp.add(cometHead);
  var tailGeo=new THREE.BufferGeometry();
  tailGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(26*3),3));
  var tail=new THREE.Line(tailGeo,new THREE.LineBasicMaterial({color:0x9fe4ff,
    transparent:true,opacity:0.75,depthWrite:false,blending:THREE.AdditiveBlending}));
  tail.frustumCulled=false;
  sysRoot.add(cometGrp); sysRoot.add(tail);
  sysComet={grp:cometGrp,head:cometHead,tail:tail,history:[]};

  /* Red interplanetaria real: satélites, estaciones, defensa y naves
     solo existen si el nivel de evolución de cada especie lo permite */
  sysSpaceGroup=null; sysSpaceShips=[]; sysSpaceOrbiters=[];
  sysSpaceJoints=[]; sysSpaceBeams=[]; sysSpaceFlashes=[];
  sysSpaceSignature="";
  rebuildSpaceLayer();
  sysBuiltSeed=SYS.seed;
  sysBuiltGeneration=sysGeneration;
  buildSysLabels();
  return true;
}

/* ---------- Interfaz del sistema: menú en los bordes ----------
   Barra fina arriba, riel de órbitas a la izquierda y ficha abajo.
   Semilla/reglas y detalle son cajones bajo demanda; la cámara encuadra
   el sistema en el rectángulo libre que deja la interfaz. */
function sysFmtPop(n){
  if(n>=1e9) return (n/1e9).toFixed(2).replace(".",",")+" mil M";
  if(n>=1e6) return (n/1e6).toFixed(1).replace(".",",")+" M";
  if(n>=1e3) return Math.round(n/1e3)+" mil";
  return ""+Math.round(n);
}
function sysFreeInsets(){
  var w=stage.clientWidth||960, h=stage.clientHeight||540;
  if(sysUiHidden) return {left:0,right:0,top:0,bottom:0,w:w,h:h};
  var compact=window.matchMedia("(max-width:860px), (orientation:landscape) and (max-height:600px) and (pointer:coarse), (orientation:portrait) and (pointer:coarse) and (max-width:640px)").matches;
  var gap=compact?8:12, rail=compact?54:148;
  var topH=compact?48:56, bottomH=compact?58:64;
  var left=gap+rail+gap, top=gap+topH+gap;
  var bottom=gap+bottomH+gap, right=gap+46+gap;
  if(sysMenuOpen) left=Math.min(w*0.46,left+(compact?344:372)+gap);
  if(sysDetailOpen)
    right=Math.min(w*0.46,(compact?Math.min(322,w*0.52):334)+gap+46+gap);
  return {left:left,right:right,top:top,bottom:bottom,w:w,h:h};
}
function syncSysViewButtons(){
  document.querySelectorAll("[data-sysview]").forEach(function(b){
    var active=b.dataset.sysview===sysViewName||
      (b.dataset.sysview==="seguir"&&sysFollow);
    b.setAttribute("aria-pressed",active?"true":"false");
  });
}
function syncSysChrome(){
  var ui=$("sysUI");
  if(!ui) return;
  ui.classList.toggle("menu-open",sysMenuOpen&&!sysUiHidden);
  ui.classList.toggle("detail-open",sysDetailOpen&&!sysUiHidden);
  ui.classList.toggle("ui-hidden",sysUiHidden);
  document.body.classList.toggle("sys-detail-open",sysDetailOpen&&!sysUiHidden);
  document.body.classList.toggle("sys-ui-hidden",sysUiHidden);
  var menuBtn=$("sysMenuBtn"), drawer=$("sysDrawer"), detail=$("sysDetail");
  if(menuBtn){
    menuBtn.setAttribute("aria-expanded",sysMenuOpen&&!sysUiHidden?"true":"false");
    menuBtn.setAttribute("aria-label",sysMenuOpen?"Cerrar semilla, reglas y red interplanetaria":"Abrir semilla, reglas y red interplanetaria");
  }
  if(drawer){
    drawer.setAttribute("aria-hidden",sysMenuOpen&&!sysUiHidden?"false":"true");
    if("inert" in drawer) drawer.inert=!sysMenuOpen||sysUiHidden;
  }
  if(detail){
    detail.setAttribute("aria-hidden",sysDetailOpen&&!sysUiHidden?"false":"true");
    if("inert" in detail) detail.inert=!sysDetailOpen||sysUiHidden;
  }
  var showBtn=$("sysShowBtn");
  if(showBtn) showBtn.hidden=!sysUiHidden;
  var detailBtn=$("sysDetailBtn");
  if(detailBtn){
    detailBtn.setAttribute("aria-expanded",sysDetailOpen?"true":"false");
    detailBtn.textContent=sysDetailOpen?"Cerrar":"Detalles";
  }
  syncSysViewButtons();
  if(SYS&&sysAutoFit) sysDistT=sysOverviewDist();
}
function setSysMenuOpen(open){
  sysMenuOpen=!!open;
  if(sysMenuOpen) sysUiHidden=false;
  syncSysChrome();
}
function setSysDetailOpen(open){
  sysDetailOpen=!!open;
  if(sysDetailOpen) sysUiHidden=false;
  syncSysChrome();
}
function setSysUiHidden(hidden){
  sysUiHidden=!!hidden;
  if(sysUiHidden){ sysMenuOpen=false; sysDetailOpen=false; }
  syncSysChrome();
}
function sysPlanetTag(p){
  var currentP=currentSysPlanet();
  if(p.isHome) return currentP===p?"tu mundo · estás aquí":"tu único planeta";
  if(p.race){
    var progTag=spaceProgram(p);
    return "ajeno · "+(progTag.stage>=4?progTag.stageName:
      SYS_TECH[Math.floor(clamp(p.tech,0,10))]);
  }
  if(p.ruins) return "ruinas ajenas de los "+p.extinctRace;
  if(p.lifeStarted) return "vida autónoma ajena";
  return "ajeno sin vida · "+p.zone;
}
function renderSysRules(){
  var el=$("sysRules");
  if(!el||!SYS) return;
  if(!SYS.rules) SYS.rules=validateSystemRules(SYS);
  var signature=SYS.seed+"|"+SYS.rules.checks.map(function(c){
    return c.id+(c.ok?"1":"0")+c.detail;
  }).join("|");
  if(signature===sysRulesSignature) return;
  sysRulesSignature=signature;
  var r=SYS.rules;
  el.innerHTML="<h4>Reglas de esta semilla</h4>"+
    "<div class=\"sys-rule-summary\">"+
    "<span>"+r.planetCount+" órbitas únicas</span>"+
    "<span>"+r.typeCount+" tipos distintos</span>"+
    "<span>Tu único planeta: "+r.homeName+"</span>"+
    "<span>"+r.foreignLifeCount+" mundos ajenos con vida autónoma</span></div>"+
    "<ul class=\"sys-rule-list\">"+r.checks.map(function(c){
      return "<li"+(c.ok?"":" class=\"warn\"")+"><span class=\"mark\" aria-hidden=\"true\">"+
        (c.ok?"✓":"!")+"</span><span><strong>"+c.label+".</strong> "+c.detail+"</span></li>";
    }).join("")+"</ul>";
}
function renderSystemUI(light){
  if(!SYS) return;
  $("sysName").textContent="Sistema "+SYS.name;
  if(!SYS.rules) SYS.rules=validateSystemRules(SYS);
  var isum=interSummary();
  $("sysStar").innerHTML="<strong>"+SYS.star.label+"</strong> · "+
    SYS.planets.length+" órbitas únicas · tu mundo: <strong>"+SYS.rules.homeName+"</strong> · "+
    SYS.rules.foreignLifeCount+" ajenos con vida autónoma"+
    (isum.federation?" · "+isum.federation:
     isum.contacts?" · red interplanetaria: "+isum.contacts+
       (isum.contacts===1?" contacto":" contactos")+
       (isum.wars?" · "+isum.wars+" guerra":""):
     isum.species>1?" · "+isum.species+" especies sin encontrarse aún":"");
  $("sysStar").title=SYS.star.label+" · "+SYS.star.temp;
  var input=$("sysSeedInput");
  if(document.activeElement!==input) input.value=SYS.seed;
  renderSysRules();
  if(typeof renderDivineProgram==="function") renderDivineProgram(false);
  renderInterPanel();
  var wrap=$("sysPlanets");
  var existing=wrap.querySelectorAll("[data-sys-planet]");
  if(light&&existing.length===SYS.planets.length){
    existing.forEach(function(btn,i){
      var p=SYS.planets[i];
      btn.setAttribute("aria-pressed",i===sysSel?"true":"false");
      btn.classList.toggle("visited",!!p.visited);
      btn.classList.toggle("home",!!p.isHome);
      btn.title="Órbita "+(p.lane+1)+" · "+p.name+" · "+p.cfg.label+" · "+sysPlanetTag(p);
      var small=btn.querySelector(".chip-main small");
      if(small) small.textContent=p.cfg.label+(p.isHome?" · tu mundo":" · ajeno");
    });
  }else{
    wrap.innerHTML=SYS.planets.map(function(p,i){
      return "<button type=\"button\" class=\"sys-planet-chip"+(p.visited?" visited":"")+(p.isHome?" home":"")+
        "\" data-sys-planet=\""+i+"\" aria-pressed=\""+(i===sysSel)+"\" "+
        "aria-label=\"Órbita "+(p.lane+1)+": "+p.name+", "+p.cfg.label+"\" "+
        "title=\"Órbita "+(p.lane+1)+" · "+p.name+" · "+p.cfg.label+" · "+sysPlanetTag(p)+"\">"+
        "<span class=\"orbit-no\">"+(p.lane+1)+"</span>"+
        "<span class=\"dot\" style=\"background:"+p.colorCss+"\"></span>"+
        "<span class=\"chip-main\"><strong>"+p.name+"</strong><small>"+
        p.cfg.label+(p.isHome?" · tu mundo":" · ajeno")+"</small></span></button>";
    }).join("");
  }
  sysLogRefresh();
  if(light) updateSysLiveText();
  else{
    renderSysDetail();
    buildSysLabels();
    syncSysChrome();
  }
  syncSysViewButtons();
}
function sysLogRefresh(){
  var el=$("sysLog");
  if(!el||!SYS) return;
  var signature=SYS.log.map(function(e){return e.year+e.html;}).join("|");
  if(signature===sysLogSignature) return;
  sysLogSignature=signature;
  el.innerHTML=SYS.log.map(function(e){
    return "<li><span class=\"when\">Año "+e.year+"</span>"+e.html+"</li>";
  }).join("");
}
function sysVisitLabel(p){
  if(p.isHome) return currentSysPlanet()===p?"Estás en tu mundo":"Bajar a mi mundo";
  if(currentSysPlanet()===p) return "Observando "+p.name;
  return p.cfg.gas?"Observar su luna":"Observar "+p.name;
}
function renderSysDetail(){
  if(!SYS) return;
  var p=SYS.planets[sysSel];
  if(!p) return;
  var techIdx=Math.floor(clamp(p.tech,0,10));
  var isCurrent=currentSysPlanet()===p;
  var progSel=spaceProgram(p);
  var status=p.isHome?(p.race?("Tu civilización · los "+p.race.name+" · "+SYS_TECH[techIdx]):
      p.lifeStarted?"Tu mundo · vida iniciada por ti":"Tu único planeta · solo estás tú, señalado"):
    p.race?("Mundo ajeno · los "+p.race.name+" · "+SYS_TECH[techIdx]+
      (progSel.stage>=0?" · "+progSel.stageName:"")):
    p.ruins?("Ruinas ajenas de los "+p.extinctRace):
    p.lifeStarted?"Vida autónoma ajena · solo observar":"Mundo ajeno sin vida · no puedes sembrarla";
  $("sysSelected").innerHTML=
    "<div class=\"sys-selected-main\">"+
    "<span class=\"sys-selected-dot\" style=\"background:"+p.colorCss+"\"></span>"+
    "<div class=\"sys-selected-text\"><h3>"+p.name+"</h3><p>Órbita "+(p.lane+1)+
    " · "+p.zone+" · "+p.cfg.label+
    "<span class=\"sys-summary-status\"> · "+status+"</span></p></div></div>"+
    "<div class=\"sys-selected-metrics\" aria-label=\"Datos rápidos\">"+
    "<span><strong data-live=\"temp\">"+p.temp+" °C</strong></span>"+
    "<span>Hab. <strong data-live=\"hab\">"+Math.round(p.hab*100)+" %</strong></span>"+
    "<span>Agua <strong data-live=\"water\">"+p.water+" %</strong></span></div>"+
    "<div class=\"sys-selected-actions\">"+
    "<button type=\"button\" class=\"sys-btn\" id=\"sysDetailBtn\" aria-expanded=\""+
    sysDetailOpen+"\" aria-controls=\"sysDetail\" title=\"Ver la ficha completa (I)\">"+
    (sysDetailOpen?"Cerrar":"Detalles")+"</button>"+
    "<button type=\"button\" class=\"sys-btn\" id=\"sysFollowBtn\" aria-pressed=\""+sysFollow+
    "\" title=\"Seguir este planeta y acercar el zoom para bajar\">"+
    (sysFollow?"Siguiendo":"Seguir")+"</button>"+
    "<button type=\"button\" class=\"sys-btn primary\" id=\"sysVisitBtn\">"+
    sysVisitLabel(p)+"</button></div>";
  var detailEl=$("sysDetail");
  var previousScroll=detailEl.scrollTop||0;
  var html="<div class=\"d-head\"><div>"+
    "<p class=\"d-kicker\">Órbita "+(p.lane+1)+" de "+SYS.planets.length+" · "+p.zone+
    " · "+p.cfg.label+"</p><h3>"+p.name+"</h3></div>"+
    "<button type=\"button\" class=\"sys-close\" id=\"sysDetailClose\" aria-label=\"Cerrar detalle\">✕</button></div>"+
    "<p class=\"d-sub\"><strong style=\"color:var(--text)\">"+p.feature+".</strong> "+
    p.biome+". Forma: "+p.shape.toLowerCase()+
    (p.moons?" · "+p.moons+(p.moons===1?" luna":" lunas"):" · sin lunas")+
    (p.ring?" · anillos de hielo y roca":"")+".</p>"+
    "<div class=\"d-grid\">"+
    "<div class=\"d-item\"><span class=\"k\">Temperatura</span><span class=\"v\" data-live=\"temp\">"+p.temp+" °C</span></div>"+
    "<div class=\"d-item\"><span class=\"k\">Habitabilidad</span><span class=\"v\" data-live=\"hab\">"+Math.round(p.hab*100)+" %</span></div>"+
    "<div class=\"d-item\"><span class=\"k\">Agua</span><span class=\"v\" data-live=\"water\">"+p.water+" %</span></div>"+
    "<div class=\"d-item\"><span class=\"k\">Gravedad</span><span class=\"v\">"+p.gravity+" g</span></div>"+
    "<div class=\"d-item\"><span class=\"k\">Atmósfera</span><span class=\"v\">"+p.cfg.atmo+"</span></div>"+
    "<div class=\"d-item\"><span class=\"k\">Carril orbital</span><span class=\"v\">"+p.zone+"</span></div>"+
    "<div class=\"d-item\"><span class=\"k\">Perihelio / afelio</span><span class=\"v\">"+
    p.perihelion.toFixed(1)+" / "+p.aphelion.toFixed(1)+"</span></div>"+
    "<div class=\"d-item\"><span class=\"k\">Familia</span><span class=\"v\">"+p.family+"</span></div>"+
    "<div class=\"d-item\" style=\"grid-column:span 2\"><span class=\"k\">Biomas</span><span class=\"v\">"+
    p.biomes.join(" · ")+"</span></div></div>";
  if(p.visited||p.observed){
    var away=p.bgYears>=10?Math.round(p.bgYears)+" años":
      p.bgYears>=0.5?p.bgYears.toFixed(1).replace(".",",")+" años":"poco tiempo";
    html+="<div class=\"d-visited\"><h4>"+(p.isHome?
      (isCurrent?"Estás en tu mundo ahora":p.lifeStarted?"Tu mundo · evolucionando solo":"Tu mundo · solo estás tú, señalado"):
      (isCurrent?"Observando este mundo ajeno":"Mundo ajeno observado · evolución autónoma"))+
      "</h4><p data-live=\"visitedText\">"+
      (p.isHome&&isCurrent?"Su superficie es tal cual se ve desde aquí. Aleja el zoom para salir al sistema y observar a los demás sin tocarlos.":
      p.isHome&&!p.lifeStarted?"Sigues ahí, solo y señalado con tu aura, sostenido por el ancla: todavía no hay otra vida y solo tú puedes iniciarla. Botón TÚ o tecla Y para localizarte.":
      p.isHome?"Lleva "+away+" viviendo sin ti: "+fmt(p.surfacePop)+" habitantes, "+
        p.citiesCount+(p.citiesCount===1?" ciudad":" ciudades")+
        ". Vuelve a defenderlo y mejorarlo.":
      "Lo has mirado sin interferir. Su historia sigue sola: "+
        (p.race?fmt(p.pop)+" habitantes de los "+p.race.name+", tecnología nivel "+
          p.tech.toFixed(1).replace(".",",")+".":
         p.lifeStarted?"vida primitiva autónoma, aún sin civilización.":
         "todavía sin vida; madurará por su cuenta o seguirá desnudo."))+"</p></div>";
  }
  var dnaPace=(p.dna&&p.dna.pace)?p.dna.pace.human:null;
  var paceTxt=dnaPace?"<p>Ritmo evolutivo de sus habitantes: <strong style=\"color:var(--text)\">"+
    paceLabel(dnaPace)+" · ×"+dnaPace.toFixed(2).replace(".",",")+"</strong>. Cada especie de este mundo cambia a su propio ritmo.</p>":"";
  var ecoTxt=p.isHome&&p.lifeStarted?"<p>Economía de fe: <strong style=\"color:var(--text)\">"+
    fmt(p.faith||0)+" fe</strong> · +"+(p.faithRate||0).toFixed(2).replace(".",",")+
    "/s · invertida "+fmt(p.faithInvested||0)+" · santuario nivel "+(p.sanctuary||0)+
    " · civilización <strong style=\"color:var(--text)\">"+kardashevLabel(p.kardashev||0)+"</strong>.</p>":"";
  if(p.race){
    html+="<div class=\"d-race\"><h4>"+(p.isHome?"Tu civilización · los ":"Los ")+p.race.name+" · "+p.race.form+"</h4>"+
      "<p>"+p.race.gov+" de seres "+p.race.desc+". Son "+p.race.trait+" y "+p.race.trait2+
      ". Población: <strong style=\"color:var(--text)\" data-live=\"pop\">"+sysFmtPop(p.pop)+"</strong>"+
      (p.colonies?" · "+p.colonies+(p.colonies===1?" colonia":" colonias"):"")+
      " · ánimo <span data-live=\"happiness\">"+Math.round(p.happiness*100)+" %</span>"+
      " · flota <span data-live=\"military\">"+Math.round(p.military)+"</span>.</p>"+
      "<div class=\"tech-bar\"><div class=\"tech-fill\" data-live-techbar style=\"width:"+
      clamp(p.tech*10,2,100)+"%\"></div></div>"+
      "<div class=\"tech-cap\"><span>Tecnología: <span data-live=\"techName\">"+
      SYS_TECH[techIdx]+"</span></span><span data-live=\"techLevel\">nivel "+
      p.tech.toFixed(1)+" / 10</span></div>"+
      (p.dna?"<p>Criaturas únicas de este mundo: "+p.dna.names.herb.toLowerCase()+", "+
        p.dna.names.pred.toLowerCase()+", "+p.dna.names.fish.toLowerCase()+" y "+
        p.dna.names.bird.toLowerCase()+".</p>":"")+
      (p.isHome?"":"<p>"+(p.preExisting?"Civilización previa a tu caída: evolucionó sin ti durante unos "+
        fmt(p.civAgeYears||0)+" años. ":"")+
        "No son tu creación, no te conocen y no puedes dirigir su evolución: obsérvalos y copia su tecnología con paciencia.</p>")+
      paceTxt+ecoTxt+"</div>";
  }else if(p.lifeStarted){
    html+="<div class=\"d-race\"><h4>"+(p.isHome?"Vida iniciada por ti":"Vida autónoma ajena")+"</h4><p>"+
      (p.isHome?"La vida de "+p.name+" existe porque tú la iniciaste en tu único planeta y ya evoluciona sola.":
        "La vida de "+p.name+" nació y evoluciona sin ti. Puedes bajar a mirarla, pero no sembrarla, moldearla ni acelerarla.")+
      (p.dna?" Sus criaturas son únicas: "+p.dna.names.herb.toLowerCase()+", "+
        p.dna.names.pred.toLowerCase()+", "+p.dna.names.fish.toLowerCase()+" y "+
        p.dna.names.bird.toLowerCase()+".":"")+
      " Aún no hay una civilización que registrar.</p>"+paceTxt+ecoTxt+"</div>";
  }else{
    html+="<div class=\"d-race\"><h4>Sin vida</h4><p>"+
      (p.isHome?"Tu único planeta espera tu mano: moldea el terreno y siembra vida cuando quieras. Solo aquí puedes hacerlo.":
       p.cfg.gas?"Un gigante ajeno de nubes y tormentas. Puedes observar su luna y minar cuerpos sin vida, pero no crear vida aquí.":
       "Un mundo ajeno desnudo. Puedes sembrar la chispa de vida una sola vez por 35 de fe; después solo observarás su evolución autónoma, sin poderes ni gobierno.")+
      "</p>"+(dnaPace?"<p>ADN potencial único, todavía dormido: sus habitantes evolucionarían a ritmo "+
        paceLabel(dnaPace)+" si su mundo despierta solo.</p>":"")+"</div>";
  }
  if(typeof planetAgeHTML==="function") html+=planetAgeHTML(p);
  html+=programDetailHtml(p);
  html+=spaceDetailHtml(p);
  html+="<p class=\"d-hint\">El riel ordena los mundos por órbita. "+
    "Acerca el zoom para bajar a <strong>tu mundo</strong> o para <strong>observar</strong> uno ajeno sin tocarlo. "+
    "Desde cualquier superficie, aleja el zoom hasta el final para ver todo el sistema.</p>";
  detailEl.innerHTML=html;
  detailEl.scrollTop=previousScroll;
  var detailBtn=$("sysDetailBtn"), followBtn=$("sysFollowBtn"), visitBtn=$("sysVisitBtn");
  var detailClose=$("sysDetailClose");
  if(detailBtn) detailBtn.addEventListener("click",function(){
    setSysDetailOpen(!sysDetailOpen); vibrate(8);
  });
  if(detailClose) detailClose.addEventListener("click",function(){
    setSysDetailOpen(false); vibrate(8);
  });
  if(followBtn) followBtn.addEventListener("click",function(){
    sysFollow=!sysFollow;
    sysAutoFit=false;
    sysViewName=sysFollow?"seguir":"sistema";
    if(sysFollow) sysDistT=sysFollowDist(p);
    renderSysDetail(); syncSysChrome(); vibrate(8);
  });
  if(visitBtn) visitBtn.addEventListener("click",function(){ visitSysPlanet(p); });
  document.querySelectorAll("[data-sys-planet]").forEach(function(b){
    b.setAttribute("aria-pressed",parseInt(b.dataset.sysPlanet,10)===sysSel?"true":"false");
  });
  sysLabelEls.forEach(function(l){
    if(l.planetIndex!==undefined) l.el.classList.toggle("sel",l.planetIndex===sysSel);
  });
  syncSysChrome();
}
function updateSysLiveText(){
  if(!SYS||!SYS.planets[sysSel]) return;
  var p=SYS.planets[sysSel];
  var techIdx=Math.floor(clamp(p.tech,0,10));
  var values={
    temp:p.temp+" °C",
    hab:Math.round(p.hab*100)+" %",
    water:p.water+" %",
    pop:sysFmtPop(p.pop),
    happiness:Math.round(p.happiness*100)+" %",
    military:""+Math.round(p.military),
    techName:SYS_TECH[techIdx],
    techLevel:"nivel "+p.tech.toFixed(1)+" / 10"
  };
  document.querySelectorAll("#sysSelected [data-live],#sysDetail [data-live]").forEach(function(el){
    var key=el.getAttribute("data-live");
    if(values[key]!==undefined&&el.textContent!==values[key]) el.textContent=values[key];
  });
  document.querySelectorAll("[data-live-techbar]").forEach(function(el){
    el.style.width=clamp(p.tech*10,2,100)+"%";
  });
  var followBtn=$("sysFollowBtn");
  if(followBtn){
    followBtn.setAttribute("aria-pressed",sysFollow?"true":"false");
    followBtn.textContent=sysFollow?"Siguiendo":"Seguir";
  }
  var visitBtn=$("sysVisitBtn");
  if(visitBtn) visitBtn.textContent=sysVisitLabel(p);
}
function selectSysPlanet(i,follow){
  if(!SYS||!SYS.planets[i]) return;
  if(i===sysSel&&!follow) follow=true;
  sysSel=i;
  sysMenuOpen=false;
  if(follow){
    sysFollow=true; sysAutoFit=false; sysViewName="seguir";
    sysDistT=sysFollowDist(SYS.planets[i]);
  }
  renderSysDetail();
  syncSysChrome();
  vibrate(8);
}
function buildSysLabels(){
  var wrap=$("sysLabels");
  if(!wrap) return;
  wrap.innerHTML=""; sysLabelEls=[];
  if(!SYS) return;
  SYS.planets.forEach(function(p,i){
    var b=document.createElement("button");
    b.type="button"; b.className="sys-label"+(i===sysSel?" sel":"");
    b.textContent=(p.lane+1)+" · "+p.name; b.style.display="none";
    b.setAttribute("aria-label","Seleccionar el planeta "+p.name+", órbita "+(p.lane+1));
    b.addEventListener("click",function(){ selectSysPlanet(i,false); });
    b.addEventListener("dblclick",function(){ selectSysPlanet(i,true); });
    wrap.appendChild(b);
    sysLabelEls.push({el:b,planetIndex:i});
  });
  SYS.far.forEach(function(o){
    var label=o.kind==="supernova"?"Supernova":o.kind==="cuasar"?"Cuásar":
      o.kind==="pulsar"?"Púlsar":o.kind==="agujero"?"Agujero negro":
      o.kind==="nebulosa"?"Nebulosa":"Galaxia";
    var b=document.createElement("button");
    b.type="button"; b.className="sys-label far";
    b.textContent=label+" "+o.name; b.style.display="none";
    b.addEventListener("click",function(){
      sysBanner("<strong>"+label+" "+o.name+"</strong> — "+
        (o.kind==="supernova"?"los restos de una estrella que explotó hace milenios; su onda sigue viajando.":
         o.kind==="cuasar"?"el núcleo voraz de una galaxia lejana, más brillante que mil soles.":
         o.kind==="pulsar"?"una estrella de neutrones girando y barriendo el espacio con sus haces.":
         o.kind==="agujero"?"su disco de acreción brilla mientras devora materia.":
         o.kind==="nebulosa"?"gas y polvo donde están naciendo estrellas nuevas.":
         "miles de millones de estrellas a millones de años luz."),"respuesta");
      vibrate(8);
    });
    wrap.appendChild(b);
    sysLabelEls.push({el:b,far:o});
  });
}
function updateSysLabels(){
  if(!sysCam||!SYS) return;
  var w=stage.clientWidth,h=stage.clientHeight;
  var insets=sysFreeInsets();
  var v=new THREE.Vector3();
  var candidates=[];
  sysLabelEls.forEach(function(l){
    if(!sysLabelsOn||sysUiHidden){ l.el.style.display="none"; return; }
    var priority=3;
    if(l.planetIndex!==undefined){
      var m=sysMeshes[l.planetIndex];
      if(!m){ l.el.style.display="none"; return; }
      var p=SYS.planets[l.planetIndex];
      if(sysDist<17&&l.planetIndex!==sysSel){ l.el.style.display="none"; return; }
      priority=l.planetIndex===sysSel?0:currentSysPlanet()===p?1:p.race?2:3;
      v.copy(m.pos); v.y+=m.planet.radius*1.18;
    }else if(l.far){
      if(sysFollow||sysDist<38){ l.el.style.display="none"; return; }
      priority=4;
      v.set(Math.cos(l.far.az)*l.far.dist,Math.sin(l.far.el)*l.far.dist*0.62+l.far.scale*0.5,
            Math.sin(l.far.az)*l.far.dist);
    }
    v.project(sysCam);
    if(v.z>1||v.x<-1.05||v.x>1.05||v.y<-1.05||v.y>1.05){
      l.el.style.display="none"; return;
    }
    var sx=(v.x*0.5+0.5)*w, sy=(-v.y*0.5+0.5)*h;
    var labelW=Math.min(190,Math.max(54,l.el.textContent.length*6.4+18));
    var rect={left:sx-labelW/2,right:sx+labelW/2,top:sy-34,bottom:sy-8};
    if(rect.right<insets.left+2||rect.left>w-insets.right-2||
       rect.bottom<insets.top+2||rect.top>h-insets.bottom-2){
      l.el.style.display="none"; return;
    }
    candidates.push({label:l,x:sx,y:sy,rect:rect,priority:priority});
  });
  candidates.sort(function(a,b){return a.priority-b.priority;});
  var placed=[];
  candidates.forEach(function(c){
    var overlaps=placed.some(function(r){
      return c.rect.left<r.right+4&&c.rect.right>r.left-4&&
        c.rect.top<r.bottom+3&&c.rect.bottom>r.top-3;
    });
    if(overlaps){ c.label.el.style.display="none"; return; }
    placed.push(c.rect);
    c.label.el.style.display="";
    c.label.el.style.left=c.x+"px";
    c.label.el.style.top=c.y+"px";
  });
}

/* ---------- Sistema interplanetario ----------
   Las especies no salen al espacio por arte de magia: cada paso exige
   un nivel de evolución (su tecnología, de 0 a 10). Al madurar dos
   especies se detectan, hacen contacto y deciden solas si coexisten:
   comercio, pactos, alianzas, proyectos conjuntos, colonias mixtas y
   enclaves de la otra especie en su planeta, compartiendo tecnología
   y evolucionando juntas. O rivalidad, carrera armamentista, fragatas,
   armas de destrucción orbital y guerra entre mundos. El nivel da el
   conocimiento, no el objeto terminado: satélites, estaciones,
   cargueros, fragatas y naves galácticas se construyen por piezas
   en mv-21 y solo existen cuando la obra termina. */
var SPACE_STAGES=[
  {tech:8.5,name:"Escucha del cosmos",short:"Radio y observatorios",
   desc:"telescopios y radiotelescopios capaces de oír a otra especie"},
  {tech:8.8,name:"Ingeniería de cohetes",short:"Cohetes orbitales",
   desc:"puede fabricar cohetes y satélites; cada lote debe lanzarse"},
  {tech:9.1,name:"Constelaciones orbitales",short:"Constelación satelital",
   desc:"puede sostener redes de comunicaciones, clima, navegación y vigilancia"},
  {tech:9.3,name:"Ingeniería de estaciones",short:"Estación espacial",
   desc:"puede diseñar la Estación Anillo Inicial; construirla y ensamblarla lleva tiempo e industria"},
  {tech:9.4,name:"Ingeniería interplanetaria",short:"Naves interplanetarias",
   desc:"puede construir cargueros entre mundos en un astillero; sin nave terminada no coloniza"},
  {tech:9.5,name:"Astillero y defensa orbital",short:"Astillero y fragatas",
   desc:"puede construir fragatas y una red de escudo, una obra cada vez"},
  {tech:9.6,name:"Armas orbitales pesadas",short:"Armas orbitales",
   desc:"puede fabricar plataformas capaces de devastar una ciudad desde la órbita"},
  {tech:9.7,name:"Puerto galáctico conjunto",short:"Puerto galáctico",
   desc:"puede levantar una estación anillo compartida con especies aliadas"},
  {tech:9.9,name:"Ingeniería galáctica",short:"Naves galácticas",
   desc:"puede construir naves de salto hacia las estrellas en una capital orbital"},
  {tech:9.95,name:"Flota galáctica y red de salto",short:"Flota galáctica",
   desc:"puede sostener una flota galáctica y puertas de salto entre mundos aliados"}
];
var JOINT_PROJECTS=[
  {id:"comunicaciones",tech:8.5,name:"Red de comunicaciones entre mundos",
   desc:"antenas y repetidores que unen ambos planetas sin demora",duration:360,reward:0.035},
  {id:"estacion",tech:9.3,name:"Estación espacial conjunta",
   desc:"una estación anillo construida y habitada por ambas especies",duration:900,reward:0.05,station:true},
  {id:"ruta",tech:9.4,name:"Ruta comercial permanente",
   desc:"cargueros regulares, puertos francos y aduanas comunes",duration:620,reward:0.04},
  {id:"escudo",tech:9.5,name:"Escudo planetario compartido",
   desc:"defensa orbital común contra asteroides y flotas hostiles",duration:820,reward:0.045,shield:true},
  {id:"tratado",tech:9.6,name:"Tratado de no proliferación orbital",
   desc:"limitan juntos las armas de destrucción y se inspeccionan",duration:520,reward:0.04,peace:true},
  {id:"puerto",tech:9.7,name:"Puerto galáctico conjunto",
   desc:"una estación anillo abierta a toda especie aliada",duration:1100,reward:0.08,station:true},
  {id:"salto",tech:9.9,name:"Motor de salto conjunto",
   desc:"la física del salto interestelar, resuelta entre dos especies",duration:980,reward:0.07},
  {id:"puertas",tech:9.95,name:"Red de puertas de salto",
   desc:"puertas estables que cosen los mundos aliados en una sola red",duration:1250,reward:0.1}
];
var interResearchMult=1, interFaithBonus=0;
var interSuppressAnnounce=false;
var sysInterSignature="";

function ensureInter(){
  if(!SYS) return null;
  if(!SYS.inter) SYS.inter={relations:{},projects:[],federation:null,
    contactCount:0,warCount:0,sharedTech:0,jointColonies:0,weaponsFired:0,
    timer:0,colonizeTimer:240,covertTimer:110,coalitions:[],
    knownCoalitions:{},dominantId:null,extinct:[],captures:0,
    raids:0,covertOps:0};
  SYS.planets.forEach(function(p){
    if(!p.enclaves) p.enclaves=[];
    if(p.spaceStageAnnounced===undefined) p.spaceStageAnnounced=-1;
    if(p.evoBonus===undefined) p.evoBonus=1;
    if(p.allyHappiness===undefined) p.allyHappiness=0;
    if(p.resources===undefined)
      p.resources=p.race?clamp(p.pop/900+p.tech*55,60,6000):0;
    if(p.shockTimer===undefined) p.shockTimer=0;
  });
  return SYS.inter;
}
function spaceStageIndex(p){
  if(!p||!p.race) return -1;
  var stage=-1;
  SPACE_STAGES.forEach(function(st,i){ if(p.tech>=st.tech) stage=i; });
  return stage;
}
function spaceProgram(p){
  /* mv-21 sustituye esta función por builtSpaceProgram: aquí solo
     queda un respaldo conservador. La tecnología nunca crea una
     estación o una flota por fórmula; cuentan las obras terminadas. */
  var stage=spaceStageIndex(p);
  var built=p&&p.spaceBuild&&p.spaceBuild.built?p.spaceBuild.built:{};
  return {
    stage:stage,
    stageName:stage>=0?SPACE_STAGES[stage].name:"Sin programa espacial",
    next:stage+1<SPACE_STAGES.length?SPACE_STAGES[stage+1]:null,
    satellites:built.satellites||0,
    stations:built.stations||0,
    ships:built.ships||0,
    warships:built.warships||0,
    weapons:built.weapons||0,
    galactic:built.galactic||0,
    shield:built.shield||0
  };
}
function interKey(a,b){ return a.id<b.id?a.id+"-"+b.id:b.id+"-"+a.id; }
function traitCompat(a,b){
  var score=0;
  [a,b].forEach(function(p){
    [p.race.trait,p.race.trait2].forEach(function(t){
      if(t==="pacifistas"||t==="comerciantes"||t==="científicos"||
         t==="espirituales"||t==="honorables"||t==="curiosos") score+=7;
      if(t==="belicosos") score-=13;
      if(t==="expansionistas") score-=8;
      if(t==="reservados") score-=4;
    });
  });
  if(a.race.form===b.race.form) score+=6;
  if(a.race.gov===b.race.gov) score+=4;
  if(a.race.name===b.race.name) score+=70;
  return clamp(score,-55,85);
}
function interRelation(a,b,create){
  var inter=ensureInter();
  if(!inter) return null;
  var key=interKey(a,b);
  if(!inter.relations[key]&&create){
    inter.relations[key]={a:a.id,b:b.id,score:traitCompat(a,b),
      signal:false,contact:false,trade:false,pact:false,alliance:false,
      war:false,warTime:0,warLength:0,exhaustion:0,shared:0,
      projectsDone:0,doneProjects:{},weaponUsedBy:{},flags:{},
      grudge:0,vassal:null,tribute:false,blockadeBy:null,
      sameSpecies:a.race&&b.race&&a.race.name===b.race.name};
  }
  return inter.relations[key]||null;
}
function relationStageLabel(rel){
  if(!rel) return "Sin contacto";
  if(rel.war) return "Guerra interplanetaria";
  if(rel.sameSpecies) return "Misma especie · red colonial";
  if(rel.alliance) return "Alianza entre especies";
  if(rel.pact) return "Pacto de no agresión";
  if(rel.trade) return "Comercio entre mundos";
  if(rel.contact) return rel.score<-35?"Rivalidad":rel.score>35?"Amistad":"Primer contacto";
  if(rel.signal) return "Señales detectadas";
  return "Sin contacto";
}
function interPairs(){
  if(!SYS) return [];
  var races=SYS.planets.filter(function(p){ return p.race; }), pairs=[];
  for(var i=0;i<races.length;i++)
    for(var j=i+1;j<races.length;j++) pairs.push([races[i],races[j]]);
  return pairs;
}
function interSummary(){
  var out={species:0,contacts:0,trades:0,alliances:0,wars:0,galactic:0,
    federation:null,sharedTech:0,jointColonies:0,weaponsFired:0,maxStage:-1};
  if(typeof SYS==="undefined"||!SYS||!SYS.planets) return out;
  var inter=ensureInter();
  SYS.planets.forEach(function(p){
    if(p.race){
      out.species++;
      var prog=spaceProgram(p);
      out.galactic+=prog.galactic;
      if(prog.stage>out.maxStage) out.maxStage=prog.stage;
    }
  });
  Object.keys(inter.relations).forEach(function(k){
    var rel=inter.relations[k];
    if(rel.contact) out.contacts++;
    if(rel.trade) out.trades++;
    if(rel.alliance) out.alliances++;
    if(rel.war) out.wars++;
  });
  out.federation=inter.federation?inter.federation.name:null;
  out.coalitions=(inter.coalitions||[]).length;
  out.extinct=(inter.extinct||[]).length;
  var ranking=powerRanking();
  out.dominant=ranking.length&&ranking[0].share>0.45&&ranking.length>1?
    ranking[0].planet.race.name:null;
  out.sharedTech=inter.sharedTech;
  out.jointColonies=inter.jointColonies;
  out.weaponsFired=inter.weaponsFired;
  return out;
}
function currentInterEvoMult(){
  if(typeof SYS==="undefined"||!SYS) return 1;
  var p=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  return p&&p.evoBonus?clamp(p.evoBonus,1,1.35):1;
}
function announceInter(html,major){
  if(interSuppressAnnounce) return;
  sysLog(html);
  if(viewMode==="system"){
    sysBanner(html,major?"importante":"ambiente");
    renderSystemUI(true);
  }else if(major){
    toast("✦ "+html.replace(/<[^>]+>/g,""));
  }
}
function checkSpaceMilestones(p){
  if(!p||!p.race) return;
  ensureInter();
  var stage=spaceStageIndex(p);
  if(stage<=p.spaceStageAnnounced) return;
  var first=p.spaceStageAnnounced<0;
  p.spaceStageAnnounced=stage;
  var st=SPACE_STAGES[stage];
  var prog=spaceProgram(p);
  var detail=stage===1?" Ahora debe fabricar y lanzar sus satélites por lotes.":
    stage===2?" Su constelación crecerá lanzamiento a lanzamiento.":
    stage===3?" La primera estación será una obra larga: módulos, lanzamientos y ensamblaje orbital.":
    stage===4?" Cada carguero deberá construirse en su astillero antes de cruzar o colonizar.":
    stage===5?" Fragatas y escudo se levantarán una obra cada vez, según su industria.":
    stage===6?" Cada plataforma pesada exigirá años de fabricación y pruebas.":
    stage===8?" La primera nave galáctica aún debe construirse en su capital orbital.":
    stage===9?" Su red de salto se levantará puerta a puerta, no de golpe.":"";
  announceInter("<strong>"+st.name+" en "+p.name+".</strong> Los "+p.race.name+
    " alcanzan el nivel de evolución "+p.tech.toFixed(2).replace(".",",")+
    ": "+st.desc+"."+detail,stage>=3||first);
  if(currentSysPlanet()===p&&viewMode!=="system")
    logEvent("Tu civilización alcanza un nuevo nivel: "+st.name.toLowerCase()+
      " ("+st.desc+").","major");
  sysSpaceSignature="";
}
function addEnclave(host,guest){
  ensureInter();
  if(!host.enclaves) host.enclaves=[];
  var existing=host.enclaves.filter(function(e){ return e.race===guest.race.name; })[0];
  if(existing) return existing;
  var enc={race:guest.race.name,form:guest.race.form,from:guest.name,
    pop:Math.round(clamp(guest.pop*0.004,800,90000))};
  host.enclaves.push(enc);
  return enc;
}
function colonizePlanet(origin,target,jointAlly){
  if(!target||target.isHome) return "";
  var inter=ensureInter();
  if(target!==currentSysPlanet()) target.state=null;
  target.race={name:origin.race.name,form:origin.race.form,desc:origin.race.desc,
    gov:"Colonia de "+origin.name,trait:origin.race.trait,trait2:"pioneros"};
  target.lifeStarted=true; target.lifeSource="colonia";
  target.ruins=false; target.occupiedBy=null;
  target.tech=clamp(origin.tech-1.4,1,10); target.pop=140000;
  target.happiness=0.72; target.spaceStageAnnounced=spaceStageIndex(target);
  origin.colonies=(origin.colonies||0)+1;
  var rel=interRelation(origin,target,true);
  rel.signal=true; rel.contact=true; rel.trade=true; rel.pact=true;
  rel.alliance=true; rel.sameSpecies=true; rel.score=Math.max(rel.score,82);
  if(jointAlly){
    addEnclave(target,jointAlly);
    var rel2=interRelation(jointAlly,target,true);
    rel2.signal=true; rel2.contact=true; rel2.trade=true; rel2.pact=true;
    rel2.score=Math.max(rel2.score,58);
    inter.jointColonies++;
  }
  SYS.rules=validateSystemRules(SYS);
  sysSpaceSignature="";
  return jointAlly?
    "<strong>Colonia mixta en "+target.name+".</strong> Los "+origin.race.name+
    " de "+origin.name+" y los "+jointAlly.race.name+" de "+jointAlly.name+
    " fundan juntos su primera ciudad: dos especies coexistiendo en un mundo nuevo.":
    "<strong>Colonización.</strong> Los "+origin.race.name+" de "+origin.name+
    " fundan su primera ciudad en "+target.name+" con sus naves interplanetarias.";
}
function startJointProject(a,b,rel){
  var inter=ensureInter();
  var minTech=Math.min(a.tech,b.tech);
  var next=JOINT_PROJECTS.filter(function(pr){
    return minTech>=pr.tech&&!rel.doneProjects[pr.id];
  })[0];
  if(!next) return null;
  var project={id:next.id,name:next.name,desc:next.desc,a:a.id,b:b.id,
    progress:0,duration:next.duration,reward:next.reward,
    station:!!next.station,shield:!!next.shield,peace:!!next.peace};
  inter.projects.push(project);
  announceInter("<strong>Proyecto conjunto.</strong> Los "+a.race.name+" de "+a.name+
    " y los "+b.race.name+" de "+b.name+" empiezan juntos: "+next.name.toLowerCase()+
    " ("+next.desc+").",true);
  sysSpaceSignature="";
  return project;
}
function completeJointProject(project){
  var inter=ensureInter();
  var a=SYS.planets[project.a], b=SYS.planets[project.b];
  if(!a||!b||!a.race||!b.race) return;
  var rel=interRelation(a,b,true);
  rel.doneProjects[project.id]=true;
  rel.projectsDone++;
  rel.score=clamp(rel.score+9,-100,100);
  [a,b].forEach(function(p){
    p.tech=clamp(p.tech+project.reward,0,10);
    p.happiness=clamp(p.happiness+0.07,0.05,0.98);
    if(project.shield) p.shieldBoost=0.18;
    checkSpaceMilestones(p);
  });
  announceInter("<strong>"+project.name+" completado.</strong> Los "+a.race.name+
    " y los "+b.race.name+" lo lograron juntos: ambas especies dan un salto "+
    "tecnológico y evolucionan unidas.",true);
  sysSpaceSignature="";
}
function declareInterWar(a,b,rel,reason){
  var inter=ensureInter();
  if(rel.war) return;
  rel.war=true; rel.warTime=0; rel.exhaustion=0;
  rel.warLength=240+Math.random()*220;
  rel.trade=false; rel.pact=false; rel.alliance=false;
  rel.score=Math.min(rel.score,-62);
  inter.warCount++;
  [a,b].forEach(function(p){
    p.enclaves=(p.enclaves||[]).filter(function(e){
      return e.race!==a.race.name&&e.race!==b.race.name||e.from===p.name;
    });
  });
  announceInter("<strong>Guerra interplanetaria.</strong> Los "+a.race.name+" de "+
    a.name+" contra los "+b.race.name+" de "+b.name+
    (reason?": "+reason:"")+". Las fragatas se cruzan entre órbitas.",true);
  sysFlashV=Math.max(sysFlashV,0.4);
  sysSpaceSignature="";
}
function makeInterPeace(a,b,rel){
  rel.war=false; rel.warTime=0; rel.exhaustion=0;
  rel.score=clamp(rel.score+34,-38,10);
  var loser=a.pop<b.pop?a:b, winner=loser===a?b:a;
  var transfer=clamp((winner.tech-loser.tech)*0.12,0,0.05);
  loser.tech=clamp(loser.tech+transfer,0,10);
  var winnerPower=speciesPower(winner), loserPower=speciesPower(loser);
  if(winnerPower>loserPower*2.3&&loser!==currentSysPlanet()){
    rel.vassal=winner.id;
    announceInter("<strong>Vasallaje.</strong> La paz impone tributo: los "+
      loser.race.name+" de "+loser.name+" quedan bajo la superioridad de los "+
      winner.race.name+" y pagarán recursos cada año hasta recuperar su fuerza.",true);
  }
  announceInter("<strong>Paz entre mundos.</strong> "+a.name+" y "+b.name+
    " firman el armisticio tras agotar sus flotas"+
    (transfer>0.01?"; las reparaciones incluyen tecnología para los "+loser.race.name:"")+
    ". La red interplanetaria respira.",true);
  sysSpaceSignature="";
}
function fireOrbitalWeapon(attacker,target,rel){
  var inter=ensureInter();
  rel.weaponUsedBy[attacker.id]=true;
  inter.weaponsFired++;
  var shield=spaceProgram(target).shield+(target.shieldBoost||0);
  if(target.isHome&&typeof ensureProgram==="function"){
    var progW=ensureProgram();
    shield=clamp(shield+progW.shield*0.11+progW.platforms*0.035+
      (progW.clock<progW.faithShieldUntil?0.28:0),0,0.94);
    progW.integrity=clamp(progW.integrity-7*(1-shield),0,100);
    progW.pendingDamage+=5*(1-shield);
  }
  var damage=0.09*(1-clamp(shield,0,0.92)*0.75);
  target.pop*=1-damage;
  target.hab=clamp(target.hab-0.035,0.02,0.98);
  target.happiness=clamp(target.happiness-0.2,0.05,0.98);
  target.military*=0.72;
  rel.score=-100;
  interPairs().forEach(function(pair){
    if(pair.indexOf(attacker)>=0&&pair.indexOf(target)<0){
      var other=interRelation(pair[0],pair[1],false);
      if(other&&other.contact){
        other.score=clamp(other.score-24,-100,100);
        other.trade=false; other.alliance=false;
      }
    }
  });
  announceInter("<strong>Arma de destrucción orbital.</strong> Los "+attacker.race.name+
    " disparan sobre "+target.name+": una ciudad entera arde vista desde la órbita"+
    (shield>0.3?", aunque su escudo planetario absorbe parte del golpe":"")+
    ". Todas las especies del sistema condenan el ataque.",true);
  sysFlashV=1;
  if(viewMode==="system") startSysShock(0,0,0,0xff8a5e);
  sysSpaceSignature="";
}
function foundFederationIfReady(){
  var inter=ensureInter();
  if(!inter) return;
  var allied={};
  interPairs().forEach(function(pair){
    var rel=interRelation(pair[0],pair[1],false);
    if(rel&&rel.alliance&&!rel.sameSpecies){
      allied[pair[0].id]=pair[0]; allied[pair[1].id]=pair[1];
    }
  });
  var members=Object.keys(allied).map(function(k){ return allied[k]; });
  var pairGalactic=interPairs().some(function(pair){
    var rel=interRelation(pair[0],pair[1],false);
    return rel&&rel.alliance&&pair[0].tech>=9.4&&pair[1].tech>=9.4;
  });
  if(!inter.federation&&(members.length>=3||pairGalactic)){
    inter.federation={name:"Federación de "+SYS.name,
      members:members.map(function(p){ return p.id; }),year:Math.floor(SYS.year)};
    announceInter("<strong>Nace la "+inter.federation.name+".</strong> "+
      members.map(function(p){ return "los "+p.race.name+" de "+p.name; }).join(", ")+
      " comparten gobierno, ciencia, flota y destino: una civilización de varias especies.",true);
    sysSpaceSignature="";
  }else if(inter.federation){
    members.forEach(function(p){
      if(inter.federation.members.indexOf(p.id)<0){
        inter.federation.members.push(p.id);
        announceInter("<strong>"+p.name+" entra en la "+inter.federation.name+
          ".</strong> Los "+p.race.name+" ya coexisten y evolucionan con el resto.",true);
      }
    });
  }
}
function speciesPower(p){
  if(!p||!p.race) return 0;
  var prog=spaceProgram(p);
  return Math.round(p.tech*p.tech*9+Math.log10((p.pop||0)+10)*34+
    (p.military||0)*0.55+prog.warships*7+prog.weapons*30+
    prog.galactic*34+prog.stations*9+prog.ships*2+
    (p.colonies||0)*46+(p.resources||0)/45);
}
function powerRanking(){
  if(!SYS) return [];
  var list=SYS.planets.filter(function(p){ return p.race; })
    .map(function(p){ return {planet:p,power:speciesPower(p)}; })
    .sort(function(a,b){ return b.power-a.power; });
  var total=list.reduce(function(sum,r){ return sum+r.power; },0)||1;
  list.forEach(function(r,i){ r.rank=i+1; r.share=r.power/total; });
  return list;
}
function updateCoalitions(){
  var inter=ensureInter();
  var parent={};
  function find(x){ return parent[x]===x?x:(parent[x]=find(parent[x])); }
  SYS.planets.forEach(function(p){ if(p.race) parent[p.id]=p.id; });
  interPairs().forEach(function(pair){
    var rel=interRelation(pair[0],pair[1],false);
    if(rel&&(rel.alliance||rel.pact)&&!rel.war){
      var ra=find(pair[0].id), rb=find(pair[1].id);
      if(ra!==rb) parent[ra]=rb;
    }
  });
  var groups={};
  SYS.planets.forEach(function(p){
    if(!p.race) return;
    var root=find(p.id);
    if(!groups[root]) groups[root]=[];
    groups[root].push(p);
  });
  inter.coalitions=Object.keys(groups).map(function(k){ return groups[k]; })
    .filter(function(members){ return members.length>=2; })
    .map(function(members){
      var power=members.reduce(function(sum,p){ return sum+speciesPower(p); },0);
      var lead=members.slice().sort(function(a,b){
        return speciesPower(b)-speciesPower(a);
      })[0];
      return {name:members.length>=3?
          "Coalición de "+lead.name:"Pacto de "+lead.name,
        members:members.map(function(p){ return p.id; }),
        memberNames:members.map(function(p){ return p.race.name; }),
        power:power,lead:lead.id};
    }).sort(function(a,b){ return b.power-a.power; });
  inter.coalitions.forEach(function(coal){
    if(coal.members.length<3) return;
    var key=coal.members.slice().sort().join("-");
    if(!inter.knownCoalitions[key]){
      inter.knownCoalitions[key]=true;
      announceInter("<strong>Nace la "+coal.name+".</strong> "+
        coal.memberNames.map(function(n){ return "los "+n; }).join(", ")+
        " unen flotas, ciencia y recursos: una coalición que cambia el "+
        "equilibrio de poder del sistema.",true);
    }
  });
  var ranking=powerRanking();
  if(ranking.length>1&&ranking[0].share>0.45){
    if(inter.dominantId!==ranking[0].planet.id){
      inter.dominantId=ranking[0].planet.id;
      announceInter("<strong>Especie dominante.</strong> Los "+
        ranking[0].planet.race.name+" de "+ranking[0].planet.name+
        " concentran el "+Math.round(ranking[0].share*100)+
        " % del poder del sistema: su superioridad obliga a las demás "+
        "especies a aliarse, pagar tributo o armarse.",true);
    }
  }else inter.dominantId=null;
}
function capturePlanet(attacker,defender,rel){
  if(!defender||defender.isHome) return;
  var inter=ensureInter();
  if(defender!==currentSysPlanet()) defender.state=null;
  var original=defender.race.name;
  defender.originalRace=original;
  defender.occupiedBy=attacker.id;
  defender.lifeSource="colonia";
  defender.enclaves=[{race:original,form:defender.race.form,
    from:defender.name,pop:Math.round(clamp(defender.pop*0.22,500,400000))}];
  defender.race={name:attacker.race.name,form:attacker.race.form,
    desc:attacker.race.desc,gov:"Ocupación de "+attacker.name,
    trait:attacker.race.trait,trait2:"ocupantes"};
  defender.tech=clamp(Math.min(defender.tech,attacker.tech-0.7),1,10);
  defender.pop*=0.84;
  defender.happiness=0.34;
  defender.military*=0.4;
  defender.resources=(defender.resources||0)*0.45;
  attacker.resources=(attacker.resources||0)+
    Math.round((defender.resources||0)*0.8)+400;
  attacker.colonies=(attacker.colonies||0)+1;
  inter.captures++;
  rel.war=false; rel.warTime=0; rel.exhaustion=0;
  rel.vassal=attacker.id; rel.sameSpecies=true; rel.contact=true;
  rel.score=-46; rel.grudge=60;
  SYS.rules=validateSystemRules(SYS);
  announceInter("<strong>Invasión y ocupación de "+defender.name+".</strong> "+
    "La superioridad de los "+attacker.race.name+" aplasta la defensa: el planeta "+
    "pasa a manos de "+attacker.name+" y los "+original+
    " sobreviven como población ocupada que sueña con liberarse.",true);
  interPairs().forEach(function(pair){
    if(pair.indexOf(attacker)>=0&&pair.indexOf(defender)<0){
      var other=interRelation(pair[0],pair[1],false);
      if(other&&other.contact) other.score=clamp(other.score-14,-100,100);
    }
  });
  sysSpaceSignature="";
}
function extinctSpecies(attacker,defender,rel){
  if(!defender||defender.isHome) return;
  var inter=ensureInter();
  if(defender!==currentSysPlanet()) defender.state=null;
  var name=defender.race.name;
  var survivesElsewhere=SYS.planets.some(function(p){
    return p!==defender&&p.race&&p.race.name===name;
  });
  defender.extinctRace=name;
  defender.ruins=true;
  defender.race=null;
  defender.pop=0; defender.tech=0; defender.military=0;
  defender.enclaves=[]; defender.happiness=0.5;
  defender.hab=clamp(defender.hab-0.06,0.02,0.98);
  inter.extinct.push({race:name,planet:defender.name,
    by:attacker.race.name,year:Math.floor(SYS.year)});
  rel.war=false; rel.warTime=0;
  announceInter(survivesElsewhere?
    "<strong>Exterminio en "+defender.name+".</strong> Los "+attacker.race.name+
    " borran a los "+name+" de este mundo; la especie solo sobrevive en sus "+
    "otros planetas y jamás olvidará esto.":
    "<strong>Extinción de una especie.</strong> Los "+name+" de "+defender.name+
    " desaparecen para siempre bajo las armas de los "+attacker.race.name+
    ". Quedan sus ruinas, sus señales muertas y un planeta en silencio.",true);
  interPairs().forEach(function(pair){
    if(pair.indexOf(attacker)>=0){
      var other=interRelation(pair[0],pair[1],false);
      if(other&&other.contact){
        other.score=clamp(other.score-30,-100,100);
        other.grudge=(other.grudge||0)+40;
        other.trade=false; other.alliance=false;
      }
    }
  });
  sysFlashV=1;
  SYS.rules=validateSystemRules(SYS);
  sysSpaceSignature="";
}
function covertOp(attacker,victim,rel,forcedOp){
  var inter=ensureInter();
  inter.covertOps++;
  var traits=[attacker.race.trait,attacker.race.trait2];
  var op=forcedOp||(traits.indexOf("científicos")>=0?"robo-tecnologia":
    traits.indexOf("comerciantes")>=0?"robo-recursos":
    traits.indexOf("belicosos")>=0?
      (Math.random()<0.5?"asesinato":"sabotaje"):
    traits.indexOf("expansionistas")>=0?"secuestro":
    ["robo-tecnologia","robo-recursos","secuestro","sabotaje","asesinato"]
      [Math.floor(Math.random()*5)]);
  var edge=clamp((attacker.tech-victim.tech)*0.16,-0.22,0.26);
  var success=Math.random()<0.56+edge;
  var discovered=Math.random()<(success?0.34:0.66);
  var msg="";
  if(success&&op==="robo-tecnologia"){
    var stolen=clamp(0.02+Math.random()*0.035,0,
      Math.max(0.008,victim.tech-attacker.tech+0.06));
    attacker.tech=clamp(attacker.tech+stolen,0,10);
    victim.tech=clamp(victim.tech-stolen*0.35,0,10);
    rel.shared+=stolen;
    msg="Agentes de los "+attacker.race.name+" roban tecnología a los "+
      victim.race.name+" de "+victim.name+": planos, códigos y científicos "+
      "comprados acortan años de investigación.";
  }else if(success&&op==="robo-recursos"){
    var loot=Math.round((victim.resources||0)*(0.10+Math.random()*0.12))+60;
    victim.resources=Math.max(0,(victim.resources||0)-loot);
    attacker.resources=(attacker.resources||0)+loot;
    inter.raids++;
    msg="Corsarios de "+attacker.name+" asaltan convoyes de "+victim.name+
      " y roban "+fmt(loot)+" de recursos entre minerales, energía y alimentos.";
  }else if(success&&op==="secuestro"){
    var ransom=Math.round(clamp((victim.resources||0)*0.14,80,900));
    if(Math.random()<0.5){
      victim.resources=Math.max(0,(victim.resources||0)-ransom);
      attacker.resources=(attacker.resources||0)+ransom;
      msg="Los "+attacker.race.name+" secuestran a una delegación de los "+
        victim.race.name+" y cobran "+fmt(ransom)+" de recursos de rescate.";
    }else{
      attacker.tech=clamp(attacker.tech+0.03,0,10);
      msg="Científicos de "+victim.name+" son secuestrados por agentes de "+
        attacker.name+" y obligados a revelar sus secretos.";
    }
    victim.happiness=clamp(victim.happiness-0.08,0.05,0.98);
    victim.shockTimer=Math.max(victim.shockTimer||0,130);
  }else if(success&&op==="asesinato"){
    victim.happiness=clamp(victim.happiness-0.13,0.05,0.98);
    victim.military*=0.88;
    victim.shockTimer=Math.max(victim.shockTimer||0,260);
    rel.grudge=(rel.grudge||0)+34;
    msg="Un asesinato sacude a "+victim.name+": su líder cae y todas las "+
      "pistas apuntan a agentes de los "+attacker.race.name+".";
  }else if(success&&op==="sabotaje"){
    victim.military*=0.84;
    victim.resources=(victim.resources||0)*0.88;
    victim.tech=clamp(victim.tech-0.015,0,10);
    if(typeof damageSpaceFleet==="function") damageSpaceFleet(victim,70);
    if(typeof ensureSpaceBuild==="function"&&!victim.isHome){
      var sabotaged=ensureSpaceBuild(victim);
      sabotaged.built.satellites=Math.max(0,sabotaged.built.satellites-3);
      sabotaged.readiness=clamp(sabotaged.readiness-10,5,98);
    }
    msg="Sabotaje en órbita de "+victim.name+": módulos, satélites y una "+
      "obra en curso arden tras una explosión que nadie firma.";
  }else{
    msg="Una operación encubierta de "+attacker.name+" contra "+victim.name+
      " fracasa y deja agentes capturados.";
  }
  if(discovered){
    rel.score=clamp(rel.score-19,-100,100);
    rel.grudge=(rel.grudge||0)+22;
    rel.trade=false;
    announceInter("<strong>Escándalo entre especies.</strong> "+msg+
      " La autoría queda al descubierto y la relación se desploma.",true);
    if(rel.score<-58&&Math.max(spaceStageIndex(attacker),spaceStageIndex(victim))>=4&&
       Math.random()<0.4)
      declareInterWar(attacker,victim,rel,"la operación encubierta descubierta es el casus belli");
  }else{
    sysLog("<em>En secreto:</em> "+msg);
  }
  checkSpaceMilestones(attacker);
  sysSpaceSignature="";
  return msg;
}
/* El latido de la red: contacto, convivencia, tecnología compartida,
   proyectos, guerras y federación. Corre estés donde estés. */
function interTick(dt){
  if(!SYS||dt<=0) return;
  var inter=ensureInter();
  inter.timer+=dt;
  if(inter.timer<1) return;
  var step=inter.timer; inter.timer=0;
  var current=currentSysPlanet();
  SYS.planets.forEach(function(p){
    checkSpaceMilestones(p);
    p.evoBonus=1; p.allyHappiness=0;
    if(p.shockTimer>0) p.shockTimer=Math.max(0,p.shockTimer-step);
    if(p.race){
      var progR=spaceProgram(p);
      p.resources=clamp((p.resources||0)+step*(
        Math.log10((p.pop||0)+10)*0.55+p.tech*0.5+(p.colonies||0)*0.9+
        progR.ships*0.03),0,24000);
    }
    (p.enclaves||[]).forEach(function(enc){
      enc.pop*=1+step*0.0006;
    });
  });
  var researchPartners=0, tradePartners=0;
  interPairs().forEach(function(pair){
    var a=pair[0], b=pair[1];
    var rel=interRelation(a,b,true);
    var stageA=spaceStageIndex(a), stageB=spaceStageIndex(b);
    /* Detección y primer contacto: exigen nivel de evolución */
    if(!rel.signal&&stageA>=0&&stageB>=0){
      rel.signal=true;
      announceInter("<strong>Señales entre mundos.</strong> "+a.name+" y "+b.name+
        " se escuchan por radio: los "+a.race.name+" y los "+b.race.name+
        " saben que no están solos.",true);
    }
    var progPairA=spaceProgram(a),progPairB=spaceProgram(b);
    var builtShipContact=progPairA.ships>0||progPairB.ships>0;
    if(rel.signal&&!rel.contact&&
       ((stageA>=1&&stageB>=1)||builtShipContact)){
      rel.contact=true;
      inter.contactCount++;
      rel.score=clamp(rel.score+traitCompat(a,b)*0.35,-100,100);
      announceInter("<strong>Primer contacto.</strong> Los "+a.race.name+" de "+a.name+
        " y los "+b.race.name+" de "+b.name+" se saludan por fin"+
        (builtShipContact?" con una nave construida en órbita":" por radio")+
        ". Empieza la historia compartida de dos especies.",true);
      sysSpaceSignature="";
    }
    if(rel.grudge>0) rel.grudge=Math.max(0,rel.grudge-step*0.012);
    if(!rel.contact) return;
    /* Tributo por superioridad y vasallaje: recursos del débil al fuerte */
    var powerA=speciesPower(a), powerB=speciesPower(b);
    var strong=powerA>powerB?a:b, weak=strong===a?b:a;
    var ratio=Math.max(powerA,powerB)/Math.max(1,Math.min(powerA,powerB));
    if(rel.vassal){
      var overlord=SYS.planets[rel.vassal];
      var subject=overlord===a?b:a;
      if(overlord&&subject.race){
        var tributeAmt=step*clamp((subject.resources||0)*0.004,0.2,3.2);
        subject.resources=Math.max(0,(subject.resources||0)-tributeAmt);
        overlord.resources=(overlord.resources||0)+tributeAmt;
        rel.score=clamp(rel.score-step*0.004,-100,100);
        if(speciesPower(subject)>speciesPower(overlord)*0.78){
          rel.vassal=null;
          announceInter("<strong>Liberación.</strong> Los "+subject.race.name+
            " de "+subject.name+" recuperan su fuerza y rompen el vasallaje "+
            "con "+overlord.name+".",true);
        }
      }else rel.vassal=null;
    }else if(!rel.war&&!rel.alliance&&ratio>2.45&&rel.score<30){
      if(!rel.tribute){
        rel.tribute=true;
        announceInter("<strong>Tributo por superioridad.</strong> Los "+
          weak.race.name+" de "+weak.name+" pagan recursos a los "+
          strong.race.name+" para que sus flotas los dejen en paz.",true);
      }
      var trib=step*clamp((weak.resources||0)*0.0025,0.1,2);
      weak.resources=Math.max(0,(weak.resources||0)-trib);
      strong.resources=(strong.resources||0)+trib;
    }else if(rel.tribute&&ratio<1.9){
      rel.tribute=false;
    }
    /* Deriva de la relación según carácter y convivencia */
    if(!rel.war){
      var target=traitCompat(a,b)+(rel.trade?18:0)+(rel.pact?12:0)+
        (rel.alliance?16:0)+(((a.enclaves||[]).length||(b.enclaves||[]).length)?10:0)-
        (stageA>=6&&stageB>=6?12:0)-(rel.grudge||0)*0.55;
      rel.score=clamp(rel.score+(target-rel.score)*step*0.004+
        (Math.random()-0.5)*step*0.05,-100,100);
    }
    /* Comercio, pacto y alianza: la confianza abre la puerta, pero
       una ruta física exige cargueros ya construidos. */
    if(!rel.war&&!rel.trade&&rel.score>14&&
       progPairA.ships>0&&progPairB.ships>0){
      rel.trade=true;
      announceInter("<strong>Comercio entre mundos.</strong> Cargueros de "+a.name+
        " y "+b.name+" abren la primera ruta: mercancías, arte y tecnología "+
        "viajan entre especies.",true);
      sysSpaceSignature="";
    }
    if(!rel.war&&!rel.pact&&rel.score>44&&stageA>=3&&stageB>=3){
      rel.pact=true;
      announceInter("<strong>Pacto de no agresión.</strong> Los "+a.race.name+
        " y los "+b.race.name+" juran no apuntarse jamás con sus flotas.",true);
    }
    if(!rel.war&&!rel.alliance&&rel.score>66&&stageA>=3&&stageB>=3){
      rel.alliance=true;
      rel.trade=progPairA.ships>0&&progPairB.ships>0;
      rel.pact=true;
      announceInter("<strong>Alianza entre especies.</strong> "+a.name+" y "+b.name+
        " se defienden, comercian y sueñan juntos: ya evolucionan como una sola red.",true);
      sysSpaceSignature="";
    }
    if(rel.alliance&&rel.score<38){ rel.alliance=false; sysSpaceSignature=""; }
    if(rel.trade&&rel.score<-28){ rel.trade=false; sysSpaceSignature=""; }
    /* Tecnología compartida: la que va detrás aprende de la adelantada
       y ambas investigan más rápido. Evolucionan juntas. */
    if(!rel.war&&rel.score>2&&stageA>=0&&stageB>=0){
      var fedBoost=inter.federation?1.5:1;
      var lower=a.tech<b.tech?a:b, higher=lower===a?b:a;
      var gap=higher.tech-lower.tech;
      var synergy=step*0.000045*(0.4+rel.score/100)*fedBoost;
      a.tech=clamp(a.tech+synergy,0,10);
      b.tech=clamp(b.tech+synergy,0,10);
      if(gap>0.04){
        var gain=step*0.00020*(0.35+rel.score/100)*clamp(gap,0,2)*fedBoost;
        if(lower.isHome){
          /* Tu mundo no aprende gratis: el contacto solo da datos;
             copiar exige científicos, fondos y paciencia. */
          if(typeof ensureProgram==="function")
            ensureProgram().data+=step*0.004*(0.4+rel.score/100);
        }else{
          lower.tech=clamp(lower.tech+gain,0,10);
          rel.shared+=gain; inter.sharedTech+=gain;
        }
      }
      if(current===a||current===b){
        researchPartners++;
        if(rel.trade) tradePartners++;
      }
      [a,b].forEach(function(p){
        p.evoBonus=clamp((p.evoBonus||1)+(rel.alliance?0.07:0.035),1,1.35);
        p.allyHappiness=Math.max(p.allyHappiness,rel.alliance?0.08:0.04);
      });
    }
    /* Proyectos conjuntos de las especies aliadas o en pacto */
    var hasProject=inter.projects.some(function(pr){
      return (pr.a===a.id&&pr.b===b.id)||(pr.a===b.id&&pr.b===a.id);
    });
    if(!rel.war&&(rel.alliance||rel.pact)&&!hasProject&&
       Math.min(stageA,stageB)>=3&&Math.random()<step*0.01){
      startJointProject(a,b,rel);
    }
    /* Convivencia: enclaves de la otra especie en cada planeta */
    if(rel.alliance&&progPairA.ships>0&&progPairB.ships>0&&
       Math.random()<step*0.004){
      var hadA=(a.enclaves||[]).some(function(e){ return e.race===b.race.name; });
      var hadB=(b.enclaves||[]).some(function(e){ return e.race===a.race.name; });
      if(!hadA||!hadB){
        addEnclave(a,b); addEnclave(b,a);
        announceInter("<strong>Especies que coexisten.</strong> Familias de los "+
          b.race.name+" se instalan en "+a.name+" y familias de los "+a.race.name+
          " en "+b.name+": dos especies compartiendo planeta, escuela y cielo.",true);
      }
    }
    /* Rivalidad, carrera armamentista y guerra */
    if(!rel.war&&rel.score<-34&&stageA>=5&&stageB>=5){
      a.military=clamp(a.military+step*0.05*a.tech,0,420);
      b.military=clamp(b.military+step*0.05*b.tech,0,420);
      if(!rel.flags.armsRace){
        rel.flags.armsRace=true;
        announceInter("<strong>Carrera armamentista.</strong> "+a.name+" y "+b.name+
          " se vigilan y ponen sus astilleros a construir fragatas y defensas.",true);
      }
    }
    var canReachWar=(typeof invasionCapability==="function"&&
      (invasionCapability(a)>=24||invasionCapability(b)>=24));
    if(!rel.war&&rel.score<-56&&canReachWar&&
       Math.random()<step*0.0016*clamp((-rel.score-48)/40,0.3,1.6)){
      declareInterWar(a,b,rel,"una crisis entre flotas enciende la mecha");
    }
    if(rel.war){
      rel.warTime+=step;
      rel.exhaustion+=step;
      [[a,b],[b,a]].forEach(function(duel){
        var atk=duel[0], def=duel[1];
        var progA=spaceProgram(atk), progD=spaceProgram(def);
        var power=progA.warships+progA.weapons*3;
        var shield=clamp(progD.shield+(def.shieldBoost||0),0,0.92);
        var defState=(typeof planetDefenseState==="function")?
          planetDefenseState(def):{score:35,readiness:45,stockpile:0.4};
        var cityShield=clamp(1-defState.score/145-
          defState.readiness/420-defState.stockpile*0.10,0.34,1);
        def.pop*=1-step*0.000045*power*(1-shield*0.8)*cityShield;
        def.military=Math.max(0,def.military-step*0.02*power*cityShield);
        def.happiness=clamp(def.happiness-step*0.0006*cityShield,0.05,0.98);
        if(power>0&&typeof damageSpaceFleet==="function"&&
           Math.random()<step*0.010)
          damageSpaceFleet(atk,2.2+defState.score*0.055+
            progD.warships*0.7+progD.weapons*1.4);
        atk.tech=clamp(atk.tech+step*0.00003,0,10);
        if(progA.weapons>0&&rel.warTime>70&&!rel.weaponUsedBy[atk.id]){
          var warlike=atk.race.trait==="belicosos"||atk.race.trait2==="belicosos";
          if(Math.random()<step*(warlike?0.0011:0.0003))
            fireOrbitalWeapon(atk,def,rel);
        }
      });
      /* Bloqueo, saqueo e invasión: la superioridad se cobra */
      [[a,b],[b,a]].forEach(function(duel){
        var atk2=duel[0], def2=duel[1];
        var pAtk=spaceProgram(atk2), pDef=spaceProgram(def2);
        if(pAtk.warships>=2&&pAtk.warships>pDef.warships+1){
          rel.blockadeBy=atk2.id;
          var drain=step*clamp((def2.resources||0)*0.003,0.1,2.6);
          def2.resources=Math.max(0,(def2.resources||0)-drain);
          atk2.resources=(atk2.resources||0)+drain*0.7;
          def2.happiness=clamp(def2.happiness-step*0.0004,0.05,0.98);
        }
        if((pAtk.warships>0||pAtk.ships>=2)&&
           Math.random()<step*0.008&&(def2.resources||0)>120){
          var loot2=Math.round((def2.resources||0)*(0.03+Math.random()*0.05));
          def2.resources-=loot2;
          atk2.resources=(atk2.resources||0)+loot2;
          inter.raids++;
          sysLog("Flotas de <strong>"+atk2.name+"</strong> saquean convoyes de "+
            "<strong>"+def2.name+"</strong>: "+fmt(loot2)+" de recursos robados.");
        }
      });
      var ratioWar=speciesPower(a)/Math.max(1,speciesPower(b));
      var invader=ratioWar>1?a:b, invaded=invader===a?b:a;
      var invRatio=Math.max(ratioWar,1/Math.max(0.01,ratioWar));
      var invaderFleet=spaceProgram(invader);
      var invadedDefense=(typeof planetDefenseState==="function")?
        planetDefenseState(invaded):{score:35};
      if(rel.war&&rel.warTime>170&&invaded!==current&&!invaded.isHome&&!invaded.visited&&
         invaderFleet.warships>=2&&invRatio>2.6&&
         invaded.pop<invader.pop*0.30){
        if(invaderFleet.weapons>0&&invaded.pop<70000&&invRatio>3.2&&
           invadedDefense.score<58&&Math.random()<step*0.0022){
          extinctSpecies(invader,invaded,rel);
        }else if(Math.random()<step*0.0035){
          capturePlanet(invader,invaded,rel);
        }
      }
      if(rel.war&&rel.exhaustion>rel.warLength) makeInterPeace(a,b,rel);
    }
  });
  /* Proyectos en marcha */
  for(var pi=inter.projects.length-1;pi>=0;pi--){
    var project=inter.projects[pi];
    var pa=SYS.planets[project.a], pb=SYS.planets[project.b];
    if(!pa||!pb||!pa.race||!pb.race){ inter.projects.splice(pi,1); continue; }
    var prel=interRelation(pa,pb,false);
    if(prel&&prel.war) continue;
    project.progress+=step*100/project.duration*
      (0.75+((prel?prel.score:40)+100)/260);
    if(project.progress>=100){
      inter.projects.splice(pi,1);
      completeJointProject(project);
    }
  }
  /* Colonización autónoma de quien ya tiene naves interplanetarias */
  inter.colonizeTimer-=step;
  if(inter.colonizeTimer<=0){
    inter.colonizeTimer=260+Math.random()*220;
    var empty=SYS.planets.filter(function(x){
      return !x.race&&!x.isHome&&!x.cfg.gas&&x.hab>0.42;
    });
    var advanced=SYS.planets.filter(function(x){
      return x.race&&spaceProgram(x).ships>=1&&spaceProgram(x).stations>=1;
    });
    if(empty.length&&advanced.length&&Math.random()<0.55){
      var origin=advanced[Math.floor(Math.random()*advanced.length)];
      var target=empty[Math.floor(Math.random()*empty.length)];
      var ally=null;
      interPairs().forEach(function(pair){
        if(pair.indexOf(origin)<0) return;
        var other=pair[0]===origin?pair[1]:pair[0];
        var rel2=interRelation(pair[0],pair[1],false);
        if(rel2&&rel2.alliance&&spaceProgram(other).ships>=1) ally=other;
      });
      announceInter(colonizePlanet(origin,target,ally),true);
    }
  }
  /* Operaciones encubiertas entre especies que ya se conocen */
  inter.covertTimer-=step;
  if(inter.covertTimer<=0){
    inter.covertTimer=120+Math.random()*170;
    var covertPairs=interPairs().filter(function(pair){
      var relC=interRelation(pair[0],pair[1],true);
      return relC.contact&&!relC.sameSpecies&&
        Math.min(spaceStageIndex(pair[0]),spaceStageIndex(pair[1]))>=2;
    });
    if(covertPairs.length&&Math.random()<0.72){
      var cp=covertPairs[Math.floor(Math.random()*covertPairs.length)];
      var relCp=interRelation(cp[0],cp[1],true);
      var attacker=speciesPower(cp[0])>speciesPower(cp[1])?
        (Math.random()<0.68?cp[0]:cp[1]):(Math.random()<0.68?cp[1]:cp[0]);
      var victim=attacker===cp[0]?cp[1]:cp[0];
      covertOp(attacker,victim,relCp);
    }
  }
  updateCoalitions();
  foundFederationIfReady();
  var currentBlockaded=false;
  if(current) interPairs().forEach(function(pair){
    if(pair.indexOf(current)<0) return;
    var relB=interRelation(pair[0],pair[1],false);
    if(relB&&relB.war&&relB.blockadeBy!==null&&
       relB.blockadeBy!==undefined&&relB.blockadeBy!==current.id)
      currentBlockaded=true;
  });
  interResearchMult=clamp(1+researchPartners*0.28,1,1.85)*
    (current&&current.shockTimer>0?0.6:1);
  interFaithBonus=clamp(tradePartners*0.045-(currentBlockaded?0.12:0),
    -0.12,0.22);
  SYS.planets.forEach(function(p){ checkSpaceMilestones(p); });
}
function forceInterEvent(kind){
  var inter=ensureInter();
  var pairs=interPairs();
  function pickPair(filter){
    var list=pairs.filter(filter);
    return list.length?list[Math.floor(Math.random()*list.length)]:null;
  }
  if(kind==="primer-contacto"){
    var pair=pickPair(function(pr){
      var rel=interRelation(pr[0],pr[1],true);
      return !rel.contact&&spaceStageIndex(pr[0])>=0&&spaceStageIndex(pr[1])>=0;
    })||pickPair(function(){ return true; });
    if(!pair) return null;
    var rel=interRelation(pair[0],pair[1],true);
    rel.signal=true;
    if(!rel.contact){
      rel.contact=true; inter.contactCount++;
      sysSpaceSignature="";
      return "<strong>Primer contacto.</strong> Los "+pair[0].race.name+" de "+pair[0].name+
        " y los "+pair[1].race.name+" de "+pair[1].name+" se saludan por fin. "+
        "Empieza la historia compartida de dos especies.";
    }
    rel.score=clamp(rel.score+8,-100,100);
    return "<strong>Cumbre entre especies.</strong> "+pair[0].name+" y "+pair[1].name+
      " renuevan su amistad y comparten ciencia y cultura.";
  }
  if(kind==="comercio"){
    var pair2=pickPair(function(pr){
      return interRelation(pr[0],pr[1],true).contact&&
        spaceProgram(pr[0]).ships>0&&spaceProgram(pr[1]).ships>0;
    });
    if(!pair2) return null;
    var rel2=interRelation(pair2[0],pair2[1],true);
    rel2.trade=true; rel2.score=clamp(rel2.score+10,-100,100);
    pair2.forEach(function(p){ p.happiness=clamp(p.happiness+0.05,0.05,0.98); });
    sysSpaceSignature="";
    return "<strong>Ruta comercial entre mundos.</strong> Cargueros de "+pair2[0].name+
      " y "+pair2[1].name+" cruzan el sistema cargados de mercancías, arte y tecnología.";
  }
  if(kind==="proyecto-conjunto"||kind==="estacion-conjunta"){
    var pair3=pickPair(function(pr){
      var rel3=interRelation(pr[0],pr[1],true);
      return (rel3.alliance||rel3.pact)&&Math.min(spaceStageIndex(pr[0]),spaceStageIndex(pr[1]))>=3;
    });
    if(!pair3) return null;
    var rel3=interRelation(pair3[0],pair3[1],true);
    var active=inter.projects.filter(function(pr){
      return (pr.a===pair3[0].id&&pr.b===pair3[1].id)||
             (pr.a===pair3[1].id&&pr.b===pair3[0].id);
    })[0];
    if(!active) active=startJointProject(pair3[0],pair3[1],rel3);
    if(active){
      active.progress=Math.min(100,active.progress+12);
      if(active.progress>=100){
        inter.projects.splice(inter.projects.indexOf(active),1);
        completeJointProject(active);
        return "<strong>"+active.name+" completado.</strong> Dos especies, una sola obra en el espacio.";
      }
      return "<strong>"+active.name+" avanza.</strong> Los "+pair3[0].race.name+
        " y los "+pair3[1].race.name+" empujan juntos su obra común ("+
        Math.round(active.progress)+" %).";
    }
    pair3.forEach(function(p){ p.tech=clamp(p.tech+0.03,0,10); });
    return "<strong>Ciencia compartida.</strong> "+pair3[0].name+" y "+pair3[1].name+
      " intercambian descubrimientos y ambas especies saltan adelante.";
  }
  if(kind==="carrera-armamentista"){
    var pair4=pickPair(function(pr){
      return Math.min(spaceStageIndex(pr[0]),spaceStageIndex(pr[1]))>=5;
    });
    if(!pair4) return null;
    var rel4=interRelation(pair4[0],pair4[1],true);
    rel4.score=clamp(rel4.score-16,-100,100);
    pair4.forEach(function(p){ p.military=clamp(p.military+36,0,420); });
    sysSpaceSignature="";
    return "<strong>Carrera armamentista.</strong> "+pair4[0].name+" y "+pair4[1].name+
      " ponen sus astilleros a construir fragatas y defensas mirándose de reojo.";
  }
  if(kind==="nave-galactica"){
    var gal=SYS.planets.filter(function(p){ return spaceProgram(p).galactic>0; });
    if(!gal.length) return null;
    var gp=gal[Math.floor(Math.random()*gal.length)];
    gp.happiness=clamp(gp.happiness+0.06,0.05,0.98);
    return "<strong>Nave galáctica.</strong> Una nave de los "+gp.race.name+" de "+gp.name+
      " abandona el sistema rumbo a las estrellas y vuelve con mapas de mundos imposibles.";
  }
  if(kind==="arma-orbital"){
    var armed=SYS.planets.filter(function(p){ return spaceProgram(p).weapons>0; });
    if(!armed.length) return null;
    var ap=armed[Math.floor(Math.random()*armed.length)];
    interPairs().forEach(function(pr){
      if(pr.indexOf(ap)>=0){
        var r=interRelation(pr[0],pr[1],false);
        if(r&&r.contact) r.score=clamp(r.score-7,-100,100);
      }
    });
    sysFlashV=Math.max(sysFlashV,0.5);
    return "<strong>Prueba de arma orbital.</strong> Los "+ap.race.name+" de "+ap.name+
      " pulverizan un asteroide con su plataforma de destrucción. El sistema entero lo ha visto.";
  }
  if(kind==="federacion"){
    foundFederationIfReady();
    if(inter.federation)
      return "<strong>"+inter.federation.name+".</strong> Sus especies comparten gobierno, "+
        "ciencia, flota y destino, y evolucionan juntas.";
    var pair5=pickPair(function(pr){
      var rel5=interRelation(pr[0],pr[1],true);
      return rel5.contact&&Math.min(spaceStageIndex(pr[0]),spaceStageIndex(pr[1]))>=4;
    });
    if(!pair5) return null;
    var rel5=interRelation(pair5[0],pair5[1],true);
    rel5.alliance=true; rel5.trade=spaceProgram(pair5[0]).ships>0&&spaceProgram(pair5[1]).ships>0; rel5.pact=true;
    rel5.score=Math.max(rel5.score,72);
    sysSpaceSignature="";
    foundFederationIfReady();
    return "<strong>Alianza entre especies.</strong> "+pair5[0].name+" y "+pair5[1].name+
      " sellan una alianza total: el primer paso hacia una federación.";
  }
  if(kind==="espionaje"||kind==="robo-recursos"||kind==="secuestro"||
     kind==="asesinato"||kind==="robo-tecnologia"||kind==="sabotaje"){
    var pair6=pickPair(function(pr){
      var rel6=interRelation(pr[0],pr[1],true);
      return rel6.contact&&!rel6.sameSpecies;
    });
    if(!pair6) return null;
    var rel6=interRelation(pair6[0],pair6[1],true);
    var atk6=speciesPower(pair6[0])>=speciesPower(pair6[1])?pair6[0]:pair6[1];
    var vic6=atk6===pair6[0]?pair6[1]:pair6[0];
    var opMap={espionaje:null,"robo-recursos":"robo-recursos",
      secuestro:"secuestro",asesinato:"asesinato",
      "robo-tecnologia":"robo-tecnologia",sabotaje:"sabotaje"};
    return "<strong>Operación encubierta.</strong> "+
      covertOp(atk6,vic6,rel6,opMap[kind]);
  }
  if(kind==="coalicion"){
    updateCoalitions();
    if(inter.coalitions.length){
      var coal=inter.coalitions[0];
      return "<strong>"+coal.name+".</strong> "+
        coal.memberNames.map(function(n){ return "los "+n; }).join(", ")+
        " unen flotas y recursos con un poder conjunto de "+fmt(coal.power)+".";
    }
    var pair7=pickPair(function(pr){
      return interRelation(pr[0],pr[1],true).contact;
    });
    if(!pair7) return null;
    var rel7=interRelation(pair7[0],pair7[1],true);
    rel7.pact=true; rel7.score=Math.max(rel7.score,50);
    updateCoalitions();
    return "<strong>Nuevo pacto.</strong> "+pair7[0].name+" y "+pair7[1].name+
      " firman un pacto de defensa mutua: nace un bloque de poder.";
  }
  if(kind==="tributo"){
    var ranking=powerRanking();
    if(ranking.length<2) return null;
    var top=ranking[0].planet, bottom=ranking[ranking.length-1].planet;
    var amount=Math.round(clamp((bottom.resources||0)*0.16,60,1400));
    bottom.resources=Math.max(0,(bottom.resources||0)-amount);
    top.resources=(top.resources||0)+amount;
    var rel8=interRelation(top,bottom,true);
    rel8.tribute=true; rel8.score=clamp(rel8.score-8,-100,100);
    return "<strong>Tributo.</strong> La superioridad de los "+top.race.name+
      " se cobra: "+bottom.name+" entrega "+fmt(amount)+
      " de recursos a "+top.name+" para comprar la paz.";
  }
  if(kind==="invasion"){
    var pair9=pickPair(function(pr){
      return typeof invasionCapability==="function"&&
        (invasionCapability(pr[0])>=24||invasionCapability(pr[1])>=24)&&
        interRelation(pr[0],pr[1],true).contact;
    });
    if(!pair9) return null;
    var rel9=interRelation(pair9[0],pair9[1],true);
    var inv=(typeof invasionCapability==="function"&&
      invasionCapability(pair9[0])>=invasionCapability(pair9[1]))?pair9[0]:pair9[1];
    var def9=inv===pair9[0]?pair9[1]:pair9[0];
    if(!rel9.war) declareInterWar(inv,def9,rel9,
      "la flota invasora ya está en órbita de "+def9.name);
    return "<strong>Invasión.</strong> Las fragatas de "+inv.name+
      " bloquean "+def9.name+", saquean sus convoyes y preparan el desembarco. "+
      "Sus ciudades armadas y su preparación decidirán si resiste; solo una superioridad aplastante puede hacerlo caer.";
  }
  return null;
}
function interEventKinds(){
  var kinds=[];
  if(!SYS) return kinds;
  var pairs=interPairs();
  if(pairs.some(function(pr){
    return !interRelation(pr[0],pr[1],true).contact&&
      spaceStageIndex(pr[0])>=0&&spaceStageIndex(pr[1])>=0;
  })) kinds.push("primer-contacto");
  if(pairs.some(function(pr){
    return interRelation(pr[0],pr[1],true).contact&&
      spaceProgram(pr[0]).ships>0&&spaceProgram(pr[1]).ships>0;
  })) kinds.push("comercio");
  if(pairs.some(function(pr){
    var rel=interRelation(pr[0],pr[1],true);
    return (rel.alliance||rel.pact)&&Math.min(spaceStageIndex(pr[0]),spaceStageIndex(pr[1]))>=3;
  })) kinds.push("proyecto-conjunto","estacion-conjunta");
  if(pairs.some(function(pr){
    return Math.min(spaceStageIndex(pr[0]),spaceStageIndex(pr[1]))>=5;
  })) kinds.push("carrera-armamentista");
  if(SYS.planets.some(function(p){ return spaceProgram(p).galactic>0; }))
    kinds.push("nave-galactica");
  if(SYS.planets.some(function(p){ return spaceProgram(p).weapons>0; }))
    kinds.push("arma-orbital");
  if(pairs.some(function(pr){
    return interRelation(pr[0],pr[1],true).contact&&
      Math.min(spaceStageIndex(pr[0]),spaceStageIndex(pr[1]))>=4;
  })) kinds.push("federacion");
  if(pairs.some(function(pr){
    return interRelation(pr[0],pr[1],true).contact&&
      typeof invasionCapability==="function"&&
      (invasionCapability(pr[0])>=24||invasionCapability(pr[1])>=24);
  })) kinds.push("invasion");
  if(pairs.some(function(pr){
    var rel=interRelation(pr[0],pr[1],true);
    return rel.contact&&!rel.sameSpecies&&
      Math.min(spaceStageIndex(pr[0]),spaceStageIndex(pr[1]))>=2;
  })) kinds.push("espionaje","robo-tecnologia","robo-recursos","secuestro","sabotaje");
  if(pairs.some(function(pr){
    var rel=interRelation(pr[0],pr[1],true);
    return rel.contact&&rel.score<10;
  })) kinds.push("asesinato");
  if(pairs.some(function(pr){
    return interRelation(pr[0],pr[1],true).contact;
  })) kinds.push("coalicion","tributo");
  return kinds;
}

/* ---------- La red se ve: satélites, estaciones y naves en 3D ---------- */
var sysSpaceGroup=null, sysSpaceShips=[], sysSpaceOrbiters=[],
    sysSpaceJoints=[], sysSpaceBeams=[], sysSpaceFlashes=[],
    sysSpaceSignature="", sysSpaceCheckTimer=0;
function disposeSpaceGroup(group){
  if(!group) return;
  group.traverse(function(o){
    if(o.geometry) o.geometry.dispose();
    if(o.material){
      (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){
        if(m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
  if(group.parent) group.parent.remove(group);
}
function planetAccent(p){
  var c=(p.palette||p.cfg.pal)[3];
  return new THREE.Color(c[0]/255,c[1]/255,c[2]/255);
}
var sysHullTexCache={};
function hullTexture(p){
  var c=(p.palette||p.cfg.pal)[3];
  var key=c.join(",");
  if(sysHullTexCache[key]) return sysHullTexCache[key];
  var cv=document.createElement("canvas"); cv.width=256; cv.height=128;
  var g=cv.getContext("2d");
  var grad=g.createLinearGradient(0,0,0,128);
  grad.addColorStop(0,"#f4f7fc"); grad.addColorStop(0.55,"#c9d4e6");
  grad.addColorStop(1,"#8fa2bc");
  g.fillStyle=grad; g.fillRect(0,0,256,128);
  /* Paneles del casco */
  g.strokeStyle="rgba(52,68,96,0.45)"; g.lineWidth=2;
  for(var x=0;x<=256;x+=32){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,128); g.stroke(); }
  for(var y=0;y<=128;y+=32){ g.beginPath(); g.moveTo(0,y); g.lineTo(256,y); g.stroke(); }
  g.strokeStyle="rgba(52,68,96,0.25)";
  for(var d=0;d<26;d++){
    g.strokeRect(6+(d*37)%240,8+(d*53)%104,18,12);
  }
  /* Franja de color de la especie */
  g.fillStyle="rgb("+key+")"; g.fillRect(0,52,256,16);
  g.fillStyle="rgba(255,255,255,0.85)"; g.fillRect(0,68,256,3);
  /* Ventanas encendidas */
  for(var w=0;w<42;w++){
    var wx=8+(w*29)%240, wy=w%2?26:88;
    g.fillStyle=w%5?"rgba(255,224,150,0.95)":"rgba(160,225,255,0.95)";
    g.fillRect(wx,wy,7,5);
  }
  /* Marcas y desgaste */
  g.fillStyle="rgba(30,42,66,0.75)";
  g.font="bold 17px system-ui,sans-serif";
  g.fillText(p.race?p.race.name.toUpperCase().slice(0,10):p.name.toUpperCase(),14,44);
  for(var s3=0;s3<160;s3++){
    g.fillStyle="rgba(40,52,76,"+(0.05+((s3*37)%10)/90)+")";
    g.fillRect((s3*61)%256,(s3*47)%128,3,2);
  }
  var tex=new THREE.CanvasTexture(cv);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  if(THREE.SRGBColorSpace!==undefined) tex.colorSpace=THREE.SRGBColorSpace;
  sysHullTexCache[key]=tex;
  return tex;
}
function navLight(color,x,y,z,scale){
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({
    map:sysGlowTexture(color[0],color[1],color[2]),transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.95}));
  sp.scale.set(scale||0.16,scale||0.16,1);
  sp.position.set(x,y,z);
  return sp;
}
function makeCraft(kind,p){
  /* Diseños aprobados (mv-16): estaciones por nivel y naves
     mineras por diseño, procedurales con LOD por calidad. */
  if(typeof makeApprovedStation==="function"&&(kind==="station"||kind==="joint")){
    var stTier=kind==="joint"?(p.tech>=9.4?3:2)
      :(typeof stationTierForTech==="function"?stationTierForTech(p.tech):1);
    return makeApprovedStation(Math.max(1,stTier),p);
  }
  if(typeof makeApprovedMiner==="function"&&
     (kind==="miner1"||kind==="miner2"||kind==="miner3"||kind==="sonda")){
    return makeApprovedMiner(kind==="miner3"?3:kind==="miner2"?2:1,p,
      undefined,{sonda:kind==="sonda",seed:p.name+kind});
  }
  var g=new THREE.Group();
  var accent=planetAccent(p);
  var hull=new THREE.MeshPhongMaterial({map:hullTexture(p),shininess:70,
    specular:new THREE.Color(0x9fc2e8)});
  var plain=new THREE.MeshPhongMaterial({color:0xdfe6f2,shininess:60,
    specular:new THREE.Color(0x8fb4dd)});
  var acc=new THREE.MeshPhongMaterial({color:accent,shininess:45,
    emissive:accent.clone().multiplyScalar(0.14)});
  var dark=new THREE.MeshPhongMaterial({color:0x333d4c,shininess:35});
  var panel=new THREE.MeshPhongMaterial({color:0x2456a8,shininess:110,
    specular:new THREE.Color(0xbfe0ff),emissive:new THREE.Color(0x0a1e44)});
  var gold=new THREE.MeshPhongMaterial({color:0xd9a441,shininess:90,
    specular:new THREE.Color(0xffe2a8)});
  g.userData.navLights=[];
  function addNav(color,x,y,z,phase){
    var l=navLight(color,x,y,z,0.15);
    l.userData.phase=phase||0;
    g.add(l); g.userData.navLights.push(l);
    return l;
  }
  if(kind==="satellite"){
    var body=new THREE.Mesh(new THREE.BoxGeometry(0.055,0.055,0.085),hull); g.add(body);
    var foil=new THREE.Mesh(new THREE.BoxGeometry(0.062,0.062,0.03),gold);
    foil.position.z=-0.02; g.add(foil);
    var wingL=new THREE.Mesh(new THREE.BoxGeometry(0.13,0.008,0.075),panel);
    wingL.position.x=-0.095; g.add(wingL);
    var wingR=wingL.clone(); wingR.position.x=0.095; g.add(wingR);
    g.userData.panels=[wingL,wingR];
    var dish=new THREE.Mesh(new THREE.ConeGeometry(0.038,0.045,12),plain);
    dish.position.y=-0.055; dish.rotation.x=Math.PI; g.add(dish);
    var mast=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.07,6),dark);
    mast.position.y=0.06; g.add(mast);
    addNav([255,90,90],0,0.10,0,0);
  }else if(kind==="station"||kind==="joint"){
    var s=kind==="joint"?1.75:1;
    var spine=new THREE.Mesh(new THREE.CylinderGeometry(0.045*s,0.045*s,0.66*s,14),hull);
    spine.rotation.z=Math.PI/2; g.add(spine);
    var hub=new THREE.Mesh(new THREE.SphereGeometry(0.085*s,18,14),acc); g.add(hub);
    var ring=new THREE.Mesh(new THREE.TorusGeometry(0.31*s,0.040*s,12,44),acc);
    ring.rotation.y=Math.PI/2; g.add(ring);
    var ring2=new THREE.Mesh(new THREE.TorusGeometry(0.20*s,0.027*s,10,36),hull);
    ring2.rotation.y=Math.PI/2; ring2.position.x=0.26*s; g.add(ring2);
    g.userData.rings=[ring,ring2];
    /* Módulos habitables con ventanas alrededor del anillo */
    for(var m=0;m<8;m++){
      var ang=m/8*Math.PI*2;
      var mod=new THREE.Mesh(new THREE.BoxGeometry(0.075*s,0.06*s,0.06*s),
        m%2?plain:acc);
      mod.position.set(0,Math.cos(ang)*0.31*s,Math.sin(ang)*0.31*s);
      mod.rotation.x=-ang; g.add(mod);
    }
    [-1,1].forEach(function(side){
      var wing2=new THREE.Mesh(new THREE.BoxGeometry(0.44*s,0.012,0.17*s),panel);
      wing2.position.x=side*0.55*s; g.add(wing2);
      var pod=new THREE.Mesh(new THREE.SphereGeometry(0.078*s,16,12),acc);
      pod.position.set(side*0.19*s,0.17*s,0); g.add(pod);
      var tank=new THREE.Mesh(new THREE.CylinderGeometry(0.05*s,0.05*s,0.16*s,12),gold);
      tank.rotation.z=Math.PI/2; tank.position.set(side*0.30*s,-0.13*s,0); g.add(tank);
    });
    var dockShip=new THREE.Mesh(new THREE.ConeGeometry(0.045*s,0.16*s,12),plain);
    dockShip.rotation.z=-Math.PI/2; dockShip.position.x=0.44*s; g.add(dockShip);
    addNav([140,255,220],0,0.26*s,0,0);
    addNav([255,90,90],-0.78*s,0,0,1.6);
    addNav([90,255,140],0.78*s,0,0,3.1);
  }else if(kind==="defense"){
    var plat=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.13,0.075,10),dark); g.add(plat);
    var armor=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.095,0.05,10),acc);
    armor.position.y=0.055; g.add(armor);
    var turret=new THREE.Group(); turret.position.y=0.09; g.add(turret);
    var cannon=new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.030,0.34,10),
      new THREE.MeshPhongMaterial({color:0xff5d73,shininess:60,
        emissive:new THREE.Color(0x440a12)}));
    cannon.rotation.x=Math.PI/2.35; cannon.position.set(0,0.05,0.11); turret.add(cannon);
    var cannon2=cannon.clone(); cannon2.position.x=0.045; cannon2.scale.setScalar(0.8);
    turret.add(cannon2);
    var cannon3=cannon.clone(); cannon3.position.x=-0.045; cannon3.scale.setScalar(0.8);
    turret.add(cannon3);
    g.userData.turret=turret;
    [-1,1].forEach(function(side){
      var wing4=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.008,0.06),panel);
      wing4.position.x=side*0.14; g.add(wing4);
    });
    addNav([255,90,90],0,0.16,0,0);
  }else if(kind==="galactic"){
    var ringG=new THREE.Mesh(new THREE.TorusGeometry(0.36,0.048,12,48),
      new THREE.MeshPhongMaterial({map:hullTexture(p),shininess:95,
        emissive:new THREE.Color(0x1c3260)}));
    g.add(ringG);
    var ringInner=new THREE.Mesh(new THREE.TorusGeometry(0.27,0.020,10,44),
      new THREE.MeshBasicMaterial({color:0x9fe4ff,transparent:true,opacity:0.85,
        blending:THREE.AdditiveBlending,depthWrite:false}));
    g.add(ringInner);
    var portal=new THREE.Mesh(new THREE.CircleGeometry(0.26,40),
      new THREE.MeshBasicMaterial({color:0x5fb8ff,transparent:true,opacity:0.16,
        blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
    g.add(portal);
    var core=new THREE.Mesh(new THREE.SphereGeometry(0.13,20,16),acc); g.add(core);
    var coreGlow=navLight([170,230,255],0,0,0,0.85); g.add(coreGlow);
    for(var sp2=0;sp2<4;sp2++){
      var spoke=new THREE.Mesh(new THREE.BoxGeometry(0.035,0.66,0.035),plain);
      spoke.rotation.z=sp2*Math.PI/4; g.add(spoke);
      var podG=new THREE.Mesh(new THREE.SphereGeometry(0.045,12,10),gold);
      var pang=sp2*Math.PI/2+0.4;
      podG.position.set(Math.cos(pang)*0.36,Math.sin(pang)*0.36,0); g.add(podG);
    }
    g.userData.spin=ringG;
    g.userData.rings=[ringInner];
    g.userData.portal=portal;
    addNav([150,220,255],0,0.42,0,0);
    addNav([255,210,120],0,-0.42,0,2.2);
  }else{
    /* carguero, pasajeros o fragata: proa hacia +Z, casco texturizado */
    var war=kind==="warship";
    var len=kind==="cargo"?0.54:kind==="passenger"?0.48:0.44;
    var bodyM=new THREE.Mesh(new THREE.CylinderGeometry(
      war?0.055:0.072,war?0.078:0.088,len,16),war?dark:hull);
    bodyM.rotation.x=Math.PI/2; g.add(bodyM);
    var nose=new THREE.Mesh(new THREE.ConeGeometry(war?0.055:0.072,0.21,16),
      war?new THREE.MeshPhongMaterial({color:0xff5d73,shininess:60,
        emissive:new THREE.Color(0x33060c)}):acc);
    nose.rotation.x=Math.PI/2; nose.position.z=len/2+0.105; g.add(nose);
    var bridge=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.05,0.10),
      new THREE.MeshPhongMaterial({color:0x9fd8ff,shininess:130,
        emissive:new THREE.Color(0x14324a)}));
    bridge.position.set(0,0.075,len/2-0.08); g.add(bridge);
    if(kind==="cargo"){
      var boxCols=[accent,new THREE.Color(0xffb02e),new THREE.Color(0x2ee6b8),
        new THREE.Color(0x5b8cff)];
      [-0.16,-0.02,0.12].forEach(function(z,bi){
        var box=new THREE.Mesh(new THREE.BoxGeometry(0.17,0.15,0.13),
          new THREE.MeshPhongMaterial({color:boxCols[bi%boxCols.length],
            shininess:35}));
        box.position.set(0,0.105,z); g.add(box);
        var rib=new THREE.Mesh(new THREE.BoxGeometry(0.176,0.02,0.136),dark);
        rib.position.set(0,0.105,z); g.add(rib);
      });
      var crane=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.16,0.02),gold);
      crane.position.set(0.09,0.14,-0.20); g.add(crane);
    }
    if(kind==="passenger"){
      var dome=new THREE.Mesh(new THREE.SphereGeometry(0.088,18,14),
        new THREE.MeshPhongMaterial({color:0xbfe8ff,shininess:140,
          transparent:true,opacity:0.82,emissive:new THREE.Color(0x1a3a52)}));
      dome.position.set(0,0.075,0.05); g.add(dome);
      var strip=new THREE.Mesh(new THREE.TorusGeometry(0.082,0.010,8,28),
        new THREE.MeshBasicMaterial({color:0xffe2a8}));
      strip.rotation.x=Math.PI/2; strip.position.z=0.10; g.add(strip);
      var strip2=strip.clone(); strip2.position.z=-0.10; g.add(strip2);
    }
    if(war){
      var turretW=new THREE.Group(); turretW.position.set(0,0.075,0.08); g.add(turretW);
      [-0.035,0.035].forEach(function(x){
        var gunW=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.011,0.24,8),
          new THREE.MeshPhongMaterial({color:0xffb02e,shininess:70}));
        gunW.rotation.x=Math.PI/2; gunW.position.set(x,0.02,0.10); turretW.add(gunW);
      });
      g.userData.turret=turretW;
      var shieldRing=new THREE.Mesh(new THREE.TorusGeometry(0.11,0.008,8,28),
        new THREE.MeshBasicMaterial({color:0xff8a7a,transparent:true,opacity:0.55,
          blending:THREE.AdditiveBlending,depthWrite:false}));
      shieldRing.position.z=0.02; g.add(shieldRing);
    }
    [-1,1].forEach(function(side){
      var wing3=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.012,0.12),
        war?dark:panel);
      wing3.position.set(side*0.18,0,-len/2+0.07);
      wing3.rotation.z=side*(war?0.38:0.09); g.add(wing3);
      var tip=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.07,0.09),acc);
      tip.position.set(side*0.335,war?0.055:0.012,-len/2+0.07); g.add(tip);
      if(war){
        var gun=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.22,6),
          new THREE.MeshPhongMaterial({color:0xffb02e}));
        gun.rotation.x=Math.PI/2;
        gun.position.set(side*0.32,0.05,-len/2+0.16); g.add(gun);
      }
    });
    var finTop=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.13,0.12),acc);
    finTop.position.set(0,0.10,-len/2+0.05); g.add(finTop);
    [-0.045,0.045].forEach(function(x){
      var nozzle=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.038,0.07,12),dark);
      nozzle.rotation.x=Math.PI/2; nozzle.position.set(x,0,-len/2-0.03); g.add(nozzle);
    });
    var engine=navLight(war?[255,120,80]:[140,210,255],0,0,-len/2-0.10,0.36);
    g.add(engine);
    g.userData.engine=engine;
    addNav([255,90,90],-0.35,0.03,-len/2+0.07,0);
    addNav([90,255,140],0.35,0.03,-len/2+0.07,1.7);
    addNav([255,255,255],0,0.17,-len/2+0.05,3.4);
  }
  return g;
}
function spaceSignature(){
  if(!SYS) return "";
  var inter=ensureInter();
  var parts=SYS.planets.map(function(p){
    var prog=spaceProgram(p);
    return p.id+":"+prog.stage+":"+Math.min(prog.satellites,12)+":"+
      prog.stations+":"+Math.min(prog.ships,12)+":"+
      Math.min(prog.warships,9)+":"+prog.weapons+":"+prog.galactic+":"+
      Math.round((prog.shield||0)*10);
  });
  Object.keys(inter.relations).sort().forEach(function(k){
    var rel=inter.relations[k];
    parts.push(k+":"+(rel.war?"W":rel.alliance?"A":rel.trade?"T":rel.contact?"C":"-"));
  });
  parts.push("proj:"+inter.projects.map(function(pr){
    return pr.id+(pr.station?"S":"");
  }).join(","));
  parts.push("fed:"+(inter.federation?inter.federation.members.join("."):"-"));
  var myProg=SYS.program||{};
  parts.push("q"+effectiveTier()+"|fleet"+(myProg.ships||0)+","+(myProg.sondas||0));
  return parts.join("|");
}
function rebuildSpaceLayer(){
  if(!sysScene||!sysRoot||!SYS||typeof THREE==="undefined") return;
  disposeSpaceGroup(sysSpaceGroup);
  sysSpaceGroup=new THREE.Group();
  sysRoot.add(sysSpaceGroup);
  sysSpaceShips=[]; sysSpaceOrbiters=[]; sysSpaceJoints=[];
  sysSpaceBeams=[]; sysSpaceFlashes=[];
  var inter=ensureInter();
  var tier=effectiveTier();
  var satVisual=tier<=1?3:6, shipCap=tier<=1?16:32;
  /* Presupuestos de diseños aprobados visibles (celular primero):
     estaciones y mineras con detalle cuestan más que un satélite. */
  var stationCap=tier<=1?4:7, minerCap=tier<=1?5:9;
  var stationCandidates=[], minerCandidates=[];
  var rng=sysRngFrom(SYS.seed+"|red-interplanetaria");
  /* Infraestructura orbital de cada especie según su nivel */
  SYS.planets.forEach(function(p){
    var prog=spaceProgram(p);
    if(prog.stage<1) return;
    var nSat=Math.min(satVisual,Math.max(1,Math.round(prog.satellites/6)));
    for(var i=0;i<nSat;i++){
      var sat=makeCraft("satellite",p);
      sat.scale.setScalar(0.85);
      sysSpaceGroup.add(sat);
      sysSpaceOrbiters.push({obj:sat,planet:p.id,kind:"satellite",
        dist:p.radius*(1.38+i*0.09),speed:0.55+rng()*0.5,
        angle:rng()*Math.PI*2,incl:(rng()-0.5)*1.5,spin:rng()*3});
    }
    var nStation=Math.min(2,prog.stations);
    for(var s2=0;s2<nStation;s2++)
      stationCandidates.push({p:p,idx:s2,tech:p.tech});
    /* Mineras de la especie rumbo al cinturón (tu flota va aparte,
       con prioridad, porque es la que tú compraste). */
    if(prog.ships>0&&!p.isHome){
      var nMiner=Math.min(prog.ships,tier<=1?1:2);
      for(var mi=0;mi<nMiner;mi++)
        minerCandidates.push({p:p,idx:mi,tech:p.tech});
    }
    var nDef=Math.min(3,prog.weapons+Math.floor(prog.warships/9));
    for(var d=0;d<nDef;d++){
      var def=makeCraft("defense",p);
      sysSpaceGroup.add(def);
      sysSpaceOrbiters.push({obj:def,planet:p.id,kind:"defense",
        dist:p.radius*(2.05+d*0.22),speed:0.22+rng()*0.16,
        angle:rng()*Math.PI*2,incl:(rng()-0.5)*0.9,spin:0.3});
    }
    if(prog.shield>0.32){
      var shield=new THREE.Mesh(new THREE.SphereGeometry(p.radius*1.24,36,24),
        new THREE.MeshBasicMaterial({color:planetAccent(p),transparent:true,
          opacity:0.045+prog.shield*0.05,blending:THREE.AdditiveBlending,
          depthWrite:false,side:THREE.DoubleSide}));
      sysSpaceGroup.add(shield);
      sysSpaceOrbiters.push({obj:shield,planet:p.id,kind:"shield",
        dist:0,speed:0,angle:0,incl:0,spin:0.05});
    }
  });
  /* Estaciones aprobadas: primero las especies más avanzadas */
  stationCandidates.sort(function(a,b){ return b.tech-a.tech; });
  stationCandidates.slice(0,stationCap).forEach(function(cand){
    var p=cand.p, s2=cand.idx;
    var station=makeCraft("station",p);
    station.scale.setScalar(clamp(p.radius,0.72,1.45)*0.88);
    sysSpaceGroup.add(station);
    var incl=(rng()-0.5)*0.55;
    sysSpaceOrbiters.push({obj:station,planet:p.id,kind:"station",
      dist:p.radius*(1.78+s2*0.38),speed:0.26+rng()*0.12,
      angle:rng()*Math.PI*2,incl:incl,spin:0.35});
    var orbitRing=new THREE.Mesh(
      new THREE.TorusGeometry(p.radius*(1.78+s2*0.38),0.008,6,72),
      new THREE.MeshBasicMaterial({color:0x7e96e8,transparent:true,
        opacity:0.20,depthWrite:false}));
    sysSpaceGroup.add(orbitRing);
    sysSpaceOrbiters.push({obj:orbitRing,planet:p.id,kind:"ring",
      dist:0,speed:0,angle:0,incl:incl,spin:0});
  });
  /* Naves mineras rumbo al cinturón de asteroides y de vuelta */
  var minersShown=0;
  function addMinerRoute(p,kind,scale,speed){
    if(minersShown>=minerCap||sysSpaceShips.length>=shipCap) return;
    var ship=makeCraft(kind,p);
    ship.scale.setScalar(scale);
    sysSpaceGroup.add(ship);
    var beltAz=rng()*Math.PI*2;
    sysSpaceShips.push({obj:ship,from:p.id,to:-2,kind:kind,
      t:rng(),dir:rng()<0.5?1:-1,speed:speed*(0.85+rng()*0.3),arc:1.6+rng()*1.6,
      far:{x:Math.cos(beltAz)*(SYS.beltOrbit||30),y:(rng()-0.5)*0.7,
        z:Math.sin(beltAz)*(SYS.beltOrbit||30)}});
    minersShown++;
  }
  var myHome=homePlanet(), myProg=ensureProgram();
  if(myHome&&myProg){
    for(var fs=0;fs<Math.min(myProg.ships||0,5);fs++){
      var fTier=(typeof miningTierForFleetIndex==="function")
        ?miningTierForFleetIndex(fs):1;
      addMinerRoute(myHome,"miner"+fTier,
        [0.85,1.05,1.3][fTier-1],[0.021,0.017,0.013][fTier-1]);
    }
    for(var fd=0;fd<Math.min(myProg.sondas||0,3);fd++)
      addMinerRoute(myHome,"sonda",0.9,0.025);
  }
  minerCandidates.sort(function(a,b){ return b.tech-a.tech; });
  minerCandidates.forEach(function(cand){
    var mTier=(typeof miningTierForTech==="function")
      ?miningTierForTech(cand.p.tech):1;
    if(cand.idx>0) mTier=Math.max(1,mTier-1);
    addMinerRoute(cand.p,"miner"+mTier,
      clamp(cand.p.radius,0.7,1.2)*[0.85,1.05,1.3][mTier-1],
      [0.021,0.017,0.013][mTier-1]);
  });
  /* Rutas entre especies: comercio, alianza, colonia o guerra */
  interPairs().forEach(function(pair){
    var a=pair[0], b=pair[1];
    var rel=interRelation(a,b,false);
    if(!rel||!rel.contact) return;
    var progA=spaceProgram(a), progB=spaceProgram(b);
    function addShip(kind,from,to,speed,arc){
      if(sysSpaceShips.length>=shipCap) return;
      var ship=makeCraft(kind,from);
      sysSpaceGroup.add(ship);
      sysSpaceShips.push({obj:ship,from:from.id,to:to.id,kind:kind,
        t:rng(),dir:rng()<0.5?1:-1,speed:speed*(0.8+rng()*0.45),arc:arc});
    }
    if(rel.war){
      for(var w=0;w<Math.min(3,Math.ceil(progA.warships/3));w++)
        addShip("warship",a,b,0.030,2.2);
      for(var w2=0;w2<Math.min(3,Math.ceil(progB.warships/3));w2++)
        addShip("warship",b,a,0.030,2.6);
      var beamGeo=new THREE.BufferGeometry();
      beamGeo.setAttribute("position",
        new THREE.BufferAttribute(new Float32Array(6),3));
      var beam=new THREE.Line(beamGeo,new THREE.LineBasicMaterial({
        color:0xff7a5e,transparent:true,opacity:0.0,
        blending:THREE.AdditiveBlending,depthWrite:false}));
      beam.frustumCulled=false;
      sysSpaceGroup.add(beam);
      sysSpaceBeams.push({line:beam,a:a.id,b:b.id,phase:rng()*10});
    }else if(rel.trade||rel.alliance||rel.sameSpecies){
      if(progA.ships>0) addShip("cargo",a,b,0.020,3.0);
      if(progB.ships>0) addShip("cargo",b,a,0.020,3.4);
      if(rel.alliance&&progA.ships>1) addShip("passenger",a,b,0.024,2.4);
      if(rel.alliance&&progB.ships>1) addShip("passenger",b,a,0.024,2.8);
      if(rel.alliance&&progA.galactic>0) addShip("galactic",a,b,0.016,4.4);
      if(rel.alliance&&progB.galactic>0) addShip("galactic",b,a,0.016,4.8);
    }
    /* Estación conjunta de aliados avanzados o proyecto en marcha */
    var jointProject=inter.projects.some(function(pr){
      return pr.station&&((pr.a===a.id&&pr.b===b.id)||(pr.a===b.id&&pr.b===a.id));
    });
    var jointDone=rel.doneProjects&&
      (rel.doneProjects.estacion||rel.doneProjects.puerto);
    if(!rel.war&&(rel.alliance||rel.pact)&&(jointProject||jointDone)){
      var joint=makeCraft("joint",a);
      joint.scale.setScalar(1.25);
      sysSpaceGroup.add(joint);
      sysSpaceJoints.push({obj:joint,a:a.id,b:b.id,spin:0.35+rng()*0.2});
    }
  });
  /* Naves galácticas que salen del sistema y regresan */
  SYS.planets.forEach(function(p){
    var prog=spaceProgram(p);
    if(prog.galactic<=0||sysSpaceShips.length>=shipCap) return;
    var far=SYS.far&&SYS.far.length?SYS.far[p.id%SYS.far.length]:null;
    var az=far?far.az:rng()*Math.PI*2;
    var ship=makeCraft("galactic",p);
    sysSpaceGroup.add(ship);
    sysSpaceShips.push({obj:ship,from:p.id,to:-1,kind:"galactic",
      t:rng(),dir:1,speed:0.011+rng()*0.006,arc:6,
      far:{x:Math.cos(az)*120,y:26+rng()*22,z:Math.sin(az)*120}});
  });
  sysSpaceSignature=spaceSignature();
}
function spaceRoutePoint(fromPos,toPos,t,arc,out){
  out.set(lerp(fromPos.x,toPos.x,t),
    lerp(fromPos.y,toPos.y,t)+Math.sin(t*Math.PI)*arc,
    lerp(fromPos.z,toPos.z,t));
  return out;
}
var _routeA=null,_routeB=null;
function updateSpaceLayer(dt){
  if(!sysScene||!SYS) return;
  sysSpaceCheckTimer-=dt;
  if(sysSpaceCheckTimer<=0){
    sysSpaceCheckTimer=1.2;
    if(spaceSignature()!==sysSpaceSignature) rebuildSpaceLayer();
  }
  if(!sysSpaceGroup) return;
  if(!_routeA){ _routeA=new THREE.Vector3(); _routeB=new THREE.Vector3(); }
  sysSpaceOrbiters.forEach(function(o){
    var mesh=sysMeshes[o.planet];
    if(!mesh) return;
    var p=mesh.planet;
    if(o.kind==="shield"||o.kind==="ring"){
      o.obj.position.copy(mesh.pos);
      o.obj.rotation.x=Math.PI/2+o.incl;
      o.obj.rotation.z+=dt*o.spin;
      if(o.kind==="shield"){
        var pulseS=1+Math.sin(sysTime*2.2+p.id)*0.012;
        o.obj.scale.set(pulseS,pulseS,pulseS);
        o.obj.material.opacity=0.055+Math.sin(sysTime*2.2+p.id)*0.018+
          (sysSpaceBeams.length?0.05:0);
      }
      return;
    }
    o.angle+=dt*o.speed*(p.radius>1.2?0.7:1);
    o.obj.position.set(
      mesh.pos.x+Math.cos(o.angle)*o.dist,
      mesh.pos.y+Math.sin(o.angle)*Math.sin(o.incl)*o.dist,
      mesh.pos.z+Math.sin(o.angle)*Math.cos(o.incl)*o.dist);
    o.obj.rotation.y+=dt*o.spin;
    o.obj.rotation.z=o.incl*0.6;
    if(o.obj.userData.rings)
      o.obj.userData.rings.forEach(function(r,ri){
        r.rotation.x+=dt*(ri? -0.55:0.38);
      });
    if(o.obj.userData.turret)
      o.obj.userData.turret.rotation.y=Math.sin(sysTime*0.7+o.angle)*0.9;
    if(o.obj.userData.panels)
      o.obj.userData.panels.forEach(function(pan){
        pan.rotation.x=Math.sin(sysTime*0.9+o.angle)*0.35;
      });
    if(o.obj.userData.navLights)
      o.obj.userData.navLights.forEach(function(l){
        l.material.opacity=(Math.sin(sysTime*5+(l.userData.phase||0))>0.25)?0.98:0.12;
      });
    if(o.obj.userData.beacon){
      var pulse=0.75+Math.sin(sysTime*4+o.angle*3)*0.35;
      o.obj.userData.beacon.material.opacity=clamp(pulse,0.25,1);
    }
    if(typeof animateApprovedCraft==="function")
      animateApprovedCraft(o.obj,dt,sysTime,o.angle*3);
    if(typeof setCraftDetailVisible==="function")
      setCraftDetailVisible(o.obj,sysDist<38||!!sysFollow);
  });
  sysSpaceShips.forEach(function(ship){
    ship.t+=dt*ship.speed*ship.dir;
    if(ship.t>1){ ship.t=1; ship.dir=-1; }
    if(ship.t<0){ ship.t=0; ship.dir=1; }
    var fromMesh=sysMeshes[ship.from];
    if(!fromMesh) return;
    var toPos=ship.to>=0&&sysMeshes[ship.to]?sysMeshes[ship.to].pos:ship.far;
    if(!toPos) return;
    spaceRoutePoint(fromMesh.pos,toPos,ship.t,ship.arc,_routeA);
    var ahead=clamp(ship.t+0.012*ship.dir,0,1);
    spaceRoutePoint(fromMesh.pos,toPos,ahead,ship.arc,_routeB);
    ship.obj.position.copy(_routeA);
    if(_routeA.distanceToSquared(_routeB)>0.000001)
      ship.obj.lookAt(_routeB);
    /* Balanceo y cabeceo: la nave vuela, no se desliza */
    ship.obj.rotateZ(Math.sin(sysTime*1.7+ship.t*22)*0.14*ship.dir);
    ship.obj.rotateX(Math.sin(sysTime*2.3+ship.t*30)*0.045);
    if(ship.obj.userData.navLights)
      ship.obj.userData.navLights.forEach(function(l){
        l.material.opacity=(Math.sin(sysTime*6+(l.userData.phase||0))>0.2)?0.98:0.10;
      });
    if(ship.obj.userData.turret)
      ship.obj.userData.turret.rotation.y=Math.sin(sysTime*1.1+ship.t*18)*0.7;
    if(ship.obj.userData.portal)
      ship.obj.userData.portal.material.opacity=
        0.12+Math.sin(sysTime*3.4+ship.t*20)*0.07;
    if(ship.obj.userData.rings)
      ship.obj.userData.rings.forEach(function(r){ r.rotation.z+=dt*1.8; });
    if(ship.obj.userData.spin)
      ship.obj.userData.spin.rotation.z+=dt*1.4;
    if(ship.obj.userData.engine){
      var flick=0.30+Math.sin(sysTime*17+ship.t*40)*0.07;
      ship.obj.userData.engine.scale.set(flick,flick,1);
    }
    if(typeof animateApprovedCraft==="function")
      animateApprovedCraft(ship.obj,dt,sysTime,ship.t*20);
    if(typeof setCraftDetailVisible==="function")
      setCraftDetailVisible(ship.obj,sysDist<38||!!sysFollow);
  });
  sysSpaceJoints.forEach(function(joint){
    var a=sysMeshes[joint.a], b=sysMeshes[joint.b];
    if(!a||!b) return;
    joint.obj.position.set((a.pos.x+b.pos.x)/2,
      (a.pos.y+b.pos.y)/2+2.6,(a.pos.z+b.pos.z)/2);
    joint.obj.rotation.y+=dt*joint.spin;
    joint.obj.rotation.z=0.28;
    joint.obj.position.y+=Math.sin(sysTime*0.8+joint.a)*0.12;
    if(joint.obj.userData.rings)
      joint.obj.userData.rings.forEach(function(r,ri){
        r.rotation.x+=dt*(ri?-0.5:0.34);
      });
    if(joint.obj.userData.navLights)
      joint.obj.userData.navLights.forEach(function(l){
        l.material.opacity=(Math.sin(sysTime*5+(l.userData.phase||0))>0.25)?0.98:0.12;
      });
    if(typeof animateApprovedCraft==="function")
      animateApprovedCraft(joint.obj,dt,sysTime,joint.a*2.2);
    if(typeof setCraftDetailVisible==="function")
      setCraftDetailVisible(joint.obj,sysDist<38||!!sysFollow);
  });
  sysSpaceBeams.forEach(function(beam){
    var a=sysMeshes[beam.a], b=sysMeshes[beam.b];
    if(!a||!b) return;
    var firing=Math.sin(sysTime*2.7+beam.phase)>0.55;
    beam.line.material.opacity=firing?0.75:0.06;
    var pos=beam.line.geometry.attributes.position;
    var jx=Math.sin(sysTime*13+beam.phase)*0.5;
    pos.setXYZ(0,a.pos.x+jx,a.pos.y+0.7,a.pos.z);
    pos.setXYZ(1,b.pos.x-jx,b.pos.y+0.7,b.pos.z);
    pos.needsUpdate=true;
    if(firing&&Math.random()<dt*1.6&&sysSpaceFlashes.length<8){
      var flash=new THREE.Sprite(new THREE.SpriteMaterial({
        map:sysGlowTexture(255,170,90),transparent:true,depthWrite:false,
        blending:THREE.AdditiveBlending,opacity:0.95}));
      var target=Math.random()<0.5?a:b;
      flash.position.set(target.pos.x+rand(-0.8,0.8),
        target.pos.y+rand(-0.5,0.9),target.pos.z+rand(-0.8,0.8));
      flash.scale.set(0.4,0.4,1);
      sysSpaceGroup.add(flash);
      sysSpaceFlashes.push({obj:flash,life:0});
    }
  });
  for(var fi=sysSpaceFlashes.length-1;fi>=0;fi--){
    var fl=sysSpaceFlashes[fi];
    fl.life+=dt;
    var fs=0.4+fl.life*3.4;
    fl.obj.scale.set(fs,fs,1);
    fl.obj.material.opacity=clamp(0.95-fl.life*1.7,0,0.95);
    if(fl.life>0.6){
      sysSpaceGroup.remove(fl.obj);
      fl.obj.material.map.dispose(); fl.obj.material.dispose();
      sysSpaceFlashes.splice(fi,1);
    }
  }
}

/* ---------- La red en la interfaz ---------- */
function spaceDetailHtml(p){
  ensureInter();
  var prog=spaceProgram(p);
  if(!p.race&&p.ruins){
    return "<div class=\"d-space\"><h4>Ruinas de los "+p.extinctRace+"</h4><p>"+
      "Aquí vivió una especie que ya no existe: ciudades vacías, satélites muertos "+
      "y señales que nadie responde. Otra especie con naves interplanetarias podría "+
      "colonizar este mundo y darle una segunda historia.</p></div>";
  }
  if(!p.race){
    return "<div class=\"d-space\"><h4>Programa espacial</h4><p>"+
      (p.lifeStarted?
        "Todavía no hay una civilización que mire a las estrellas. Cuando nazca una especie con ciudades, su nivel de evolución decidirá cuándo lanza cohetes, satélites y naves.":
        p.isHome?"Sin vida no hay programa espacial: inicia la vida en tu mundo y deja que evolucione.":
        "Sin vida no hay programa espacial ajeno que copiar todavía. Obsérvalo y mina cuerpos sin vida.")+
      "</p></div>";
  }
  var nextTxt=prog.next?
    "Siguiente nivel: <strong>"+prog.next.name+"</strong> con tecnología "+
    prog.next.tech.toFixed(2).replace(".",",")+" ("+prog.next.desc+"). Les faltan "+
    Math.max(0,prog.next.tech-p.tech).toFixed(2).replace(".",",")+" de evolución.":
    "Han alcanzado el máximo nivel: flota galáctica y red de salto.";
  var prevTech=prog.stage>=0?SPACE_STAGES[prog.stage].tech:5.6;
  var pct=prog.next?clamp((p.tech-prevTech)/(prog.next.tech-prevTech)*100,2,100):100;
  function item(label,value,locked){
    return "<span class=\"space-item"+(locked?" locked":"")+"\">"+label+
      "<strong>"+value+"</strong></span>";
  }
  var html="<div class=\"d-space\"><h4>Programa espacial · nivel "+
    p.tech.toFixed(2).replace(".",",")+" / 10</h4>"+
    "<p><strong>"+prog.stageName+".</strong> "+nextTxt+"</p>"+
    "<div class=\"tech-bar\"><div class=\"tech-fill\" style=\"width:"+pct+"%\"></div></div>"+
    "<div class=\"space-grid\">"+
    item("Satélites construidos",prog.stage>=1
      ?fmt(prog.satellites)+(prog.caps?" / "+prog.caps.satellites:"")
      :"nivel 8,80",prog.stage<1)+
    item("Estaciones construidas",prog.stage>=3
      ?prog.stations+(prog.caps?" / "+prog.caps.stations:"")+
        (prog.stations&&typeof STATION_DESIGNS!=="undefined"
          ?" · "+STATION_DESIGNS[Math.max(1,p.isHome?
            (prog.stationTier||1):stationTierForTech(p.tech))-1].short
          :" · ninguna terminada")
      :"nivel 9,30",prog.stage<3)+
    item("Naves construidas",prog.stage>=4
      ?prog.ships+(prog.caps?" / "+prog.caps.ships:""):"nivel 9,40",
      prog.stage<4)+
    item("Flota minera",prog.ships>0
      ?(typeof MINING_DESIGNS!=="undefined"
        ?MINING_DESIGNS[miningTierForTech(p.tech)-1].short:"")+
        " · de los "+p.race.name
      :prog.stage>=4?"sin naves terminadas":"nivel 9,40",prog.ships<=0)+
    item("Fragatas y escudo",prog.stage>=5
      ?prog.warships+(prog.caps?" / "+prog.caps.warships:"")+
        " · escudo "+Math.round(prog.shield*100)+" %"
      :"nivel 9,50",prog.stage<5)+
    item("Armas orbitales pesadas",prog.stage>=6
      ?prog.weapons+(prog.caps?" / "+prog.caps.weapons:""):"nivel 9,60",
      prog.stage<6)+
    item("Naves galácticas",prog.stage>=8
      ?prog.galactic+(prog.caps?" / "+prog.caps.galactic:""):"nivel 9,90",
      prog.stage<8)+
    item("Recursos",fmt(p.resources||0),false)+
    item("Poder de la especie",fmt(speciesPower(p)),false)+
    "</div>"+
    (typeof spaceConstructionHTML==="function"?spaceConstructionHTML(p):"");
  var rankingD=powerRanking();
  var rankD=rankingD.filter(function(r){ return r.planet===p; })[0];
  if(rankD&&rankingD.length>1)
    html+="<p>Superioridad: <strong>puesto "+rankD.rank+" de "+rankingD.length+
      "</strong> con el "+Math.round(rankD.share*100)+" % del poder del sistema"+
      (rankD.rank===1&&rankD.share>0.45?" · <strong>especie dominante</strong>":"")+".</p>";
  var coalD=(ensureInter().coalitions||[]).filter(function(c){
    return c.members.indexOf(p.id)>=0;
  })[0];
  if(coalD)
    html+="<p>Forma parte de la <strong>"+coalD.name+"</strong> ("+
      coalD.memberNames.map(function(n){ return "los "+n; }).join(", ")+
      "), poder conjunto "+fmt(coalD.power)+".</p>";
  if(p.occupiedBy!==null&&p.occupiedBy!==undefined&&SYS.planets[p.occupiedBy])
    html+="<p><strong>Planeta ocupado</strong> por los "+
      SYS.planets[p.occupiedBy].race.name+" de "+SYS.planets[p.occupiedBy].name+
      (p.originalRace?"; los "+p.originalRace+" resisten como población ocupada":"")+".</p>";
  var rels=interPairs().filter(function(pair){ return pair.indexOf(p)>=0; });
  if(rels.length){
    html+="<p><strong>Relaciones con otras especies</strong></p><ul class=\"rel-list\">"+
      rels.map(function(pair){
        var other=pair[0]===p?pair[1]:pair[0];
        var rel=interRelation(pair[0],pair[1],true);
        return "<li><strong>Los "+other.race.name+"</strong> de "+other.name+" · "+
          relationStageLabel(rel)+
          (rel.shared>0.005?" · tecnología compartida +"+rel.shared.toFixed(2).replace(".",","):"")+
          (rel.projectsDone?" · "+rel.projectsDone+(rel.projectsDone===1?" proyecto conjunto":" proyectos conjuntos"):"")+
          (rel.vassal!==null&&rel.vassal!==undefined?" · vasallaje y tributo":"")+
          (rel.tribute?" · paga tributo por superioridad":"")+
          (rel.grudge>18?" · rencor vivo":"")+
          "<span class=\"rel-bar\"><span class=\"rel-fill\" style=\"display:block;width:"+
          clamp((rel.score+100)/2,2,100)+"%\"></span></span></li>";
      }).join("")+"</ul>";
  }else{
    html+="<p>Es la única especie registrada por ahora. Las demás madurarán solas en sus mundos.</p>";
  }
  if(p.enclaves&&p.enclaves.length){
    html+="<p><strong>Coexisten en "+p.name+":</strong> "+
      p.enclaves.map(function(e){
        return fmt(e.pop)+" "+e.race+" llegados de "+e.from;
      }).join(" · ")+". Comparten planeta, escuelas y cielo.</p>";
  }
  var inter=ensureInter();
  var projects=inter.projects.filter(function(pr){
    return pr.a===p.id||pr.b===p.id;
  });
  projects.forEach(function(pr){
    var other=SYS.planets[pr.a===p.id?pr.b:pr.a];
    html+="<p>Proyecto conjunto con "+other.name+": <strong>"+pr.name+"</strong> ("+
      Math.round(pr.progress)+" %).</p>"+
      "<div class=\"proj-bar\"><div class=\"proj-fill\" style=\"width:"+
      clamp(pr.progress,2,100)+"%\"></div></div>";
  });
  if(inter.federation&&inter.federation.members.indexOf(p.id)>=0)
    html+="<p>Miembro de la <strong>"+inter.federation.name+"</strong>: comparte gobierno, ciencia y flota con las demás especies.</p>";
  return html+"</div>";
}
/* ---------- Un dios, un planeta: programa de tu mundo ----------
   Tú solo intervienes en tu planeta. Los demás evolucionan solos:
   los observas, reúnes datos y copias su tecnología tramo a tramo
   con científicos, fondos y paciencia. La minería espacial trabaja
   en el cinturón y cuerpos sin vida. Y defiendes tu mundo: escudo,
   plataformas, ingenieros de defensa y fe de emergencia.
   Economía pulida: la FE es la base divina que acelera y protege;
   los FONDOS son la moneda de tu civilización y pagan el trabajo;
   los MATERIALES se extraen y se construyen. */
var divineProgramSignature="";
function defaultDivineProgram(){
  return {funds:180,materials:0,data:0,clock:0,
    alloc:{observe:0,science:0,mining:0,defense:0},
    telescope:0,labs:0,infra:0,sondas:0,ships:0,trips:[],
    targetName:null,copy:null,copied:0,minedTrips:0,totalFunds:0,
    shield:0,platforms:0,integrity:100,threat:0,alert:null,
    alertCooldown:0,faithBoostUntil:0,faithShieldUntil:0,
    boostUses:0,convertUses:0,faithShieldUses:0,
    pendingTech:0,pendingInfra:0,pendingDamage:0,megaFunded:[0,0,0]};
}
function homePlanet(){
  if(typeof SYS==="undefined"||!SYS||!SYS.planets) return null;
  var home=SYS.planets.filter(function(p){return p.isHome;})[0];
  if(home){ SYS.homeId=home.id; return home; }
  return SYS.planets[SYS.homeId]||null;
}
function isHomePlanet(p){ return !!(p&&p.isHome); }
function observerMode(){
  if(typeof SYS==="undefined"||!SYS) return false;
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  return !!(cur&&!cur.isHome);
}
function updateObserverUI(){
  document.body.classList.toggle("observer-mode",observerMode());
  if(observerMode()&&currentTool!=="explore") selectTool("explore");
  else renderCategories();
  syncPlanetControls();
  updateHint();
}
function ensureProgram(){
  if(typeof SYS==="undefined"||!SYS) return null;
  if(!SYS.program) SYS.program=defaultDivineProgram();
  var prog=SYS.program, d=defaultDivineProgram();
  Object.keys(d).forEach(function(k){
    if(prog[k]===undefined) prog[k]=d[k];
  });
  if(!prog.alloc) prog.alloc=d.alloc;
  ["observe","science","mining","defense"].forEach(function(k){
    if(prog.alloc[k]===undefined) prog.alloc[k]=0;
  });
  if(!Array.isArray(prog.trips)) prog.trips=[];
  if(!Array.isArray(prog.megaFunded)||prog.megaFunded.length!==3)
    prog.megaFunded=[0,0,0];
  if(!prog.targetName){
    var best=SYS.planets.filter(function(p){return !p.isHome&&p.race;})
      .sort(function(a,b){return b.tech-a.tech;})[0];
    if(best) prog.targetName=best.name;
  }
  return prog;
}
function homeStats(){
  var home=homePlanet();
  if(!home) return {pop:0,cities:0,tech:0,happiness:0.6,military:0,life:false};
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  if(cur===home){
    var happy=0.65;
    if(cities.length){
      happy=0; cities.forEach(function(c){happy+=c.happiness;});
      happy/=cities.length;
    }
    var mil=0; tribes.forEach(function(t){mil+=t.military||0;});
    return {pop:stats.pop,cities:cities.length,tech:stats.maxTech/10,
      happiness:happy,military:mil,life:lifeStarted};
  }
  return {pop:home.surfacePop||home.pop||0,cities:home.citiesCount||0,
    tech:home.tech||0,happiness:home.happiness||0.6,
    military:home.military||0,life:!!home.lifeStarted};
}
function expertCapacity(){
  if(typeof isCreative==="function"&&isCreative()) return 24;
  var hs=homeStats(), prog=ensureProgram();
  if(!hs.life||hs.cities<1||hs.pop<200) return 0;
  return clamp(2+hs.cities+Math.floor(hs.tech*1.2)+(prog?prog.labs:0),0,24);
}
function expertsAssigned(){
  var prog=ensureProgram(); if(!prog) return 0;
  return prog.alloc.observe+prog.alloc.science+prog.alloc.mining+prog.alloc.defense;
}
function programTarget(){
  var prog=ensureProgram(); if(!prog) return null;
  return SYS.planets.filter(function(p){
    return !p.isHome&&p.name===prog.targetName;
  })[0]||SYS.planets.filter(function(p){return !p.isHome&&p.race;})
    .sort(function(a,b){return b.tech-a.tech;})[0]||
    SYS.planets.filter(function(p){return !p.isHome&&p.lifeStarted;})[0]||
    SYS.planets.filter(function(p){return !p.isHome&&!p.cfg.gas;})[0]||null;
}
function programFaithMult(){
  var prog=ensureProgram();
  return prog&&prog.clock<prog.faithBoostUntil?1.6:1;
}
function programFundsRate(){
  var hs=homeStats(), prog=ensureProgram();
  if(!prog||!hs.cities) return {gross:0,upkeep:0,net:0};
  var eco=(typeof ensureFaithEconomy==="function")?ensureFaithEconomy():{sanctuary:0};
  var faithBase=1+eco.sanctuary*0.12+Math.min(0.35,faithRateCache*0.08);
  var gross=(0.08+Math.sqrt(Math.max(0,hs.pop))*0.006+hs.cities*0.05+
    hs.tech*0.04)*(0.6+hs.happiness)*faithBase*programFaithMult();
  var stationTier=(typeof homeStationTierBuilt==="function")?
    homeStationTierBuilt():0;
  var upkeep=expertsAssigned()*0.012+prog.sondas*0.018+prog.ships*0.055+
    prog.shield*0.035+prog.platforms*0.075+stationTier*0.11+
    (prog.copy?prog.alloc.science*0.018:0);
  return {gross:gross,upkeep:upkeep,net:gross-upkeep};
}
function copyInfo(target){
  var prog=ensureProgram(), hs=homeStats();
  target=target||programTarget();
  if(!prog||!target) return {ok:false,reason:"Sin planeta objetivo"};
  if(!target.race){
    if(!target.lifeStarted) return {ok:false,target:target,
      reason:"Sin vida: es un mundo desnudo; siembra la chispa una vez o reúne datos geológicos"};
    var adapt={target:target,gap:0.28,goal:hs.tech+0.28,adaptation:true,
      dataCost:25,fundsCost:70,materialsCost:6};
    if(prog.copy) adapt.reason="Ya hay una copia en marcha";
    else if(hs.tech<0.8) adapt.reason="Tu civilización necesita tecnología 0,8 para adaptar su biología";
    else if(prog.alloc.science<1) adapt.reason="Asigna al menos 1 científico";
    else if(prog.data<adapt.dataCost) adapt.reason="Faltan datos de observación ("+fmt(prog.data)+"/"+adapt.dataCost+")";
    else if(prog.funds<adapt.fundsCost) adapt.reason="Faltan fondos ("+fmt(prog.funds)+"/"+adapt.fundsCost+")";
    else if(prog.materials<adapt.materialsCost) adapt.reason="Faltan materiales ("+fmt(prog.materials)+"/"+adapt.materialsCost+")";
    else adapt.ok=true;
    return adapt;
  }
  var gap=target.tech-hs.tech;
  var goal=Math.min(target.tech,hs.tech+0.55);
  var info={target:target,gap:gap,goal:goal,
    dataCost:Math.round(38+Math.max(0,gap)*58),
    fundsCost:Math.round(110+Math.max(0,gap)*170),
    materialsCost:gap>1?18:8};
  if(prog.copy) info.reason="Ya hay una copia en marcha";
  else if(gap<=0.25) info.reason="Tu mundo ya está a su nivel";
  else if(hs.tech<1.1) info.reason="Tu civilización necesita tecnología 1,1 para entenderla";
  else if(prog.alloc.science<2) info.reason="Asigna al menos 2 científicos";
  else if(prog.data<info.dataCost) info.reason="Faltan datos de observación ("+fmt(prog.data)+"/"+info.dataCost+")";
  else if(prog.funds<info.fundsCost) info.reason="Faltan fondos ("+fmt(prog.funds)+"/"+info.fundsCost+")";
  else if(prog.materials<info.materialsCost) info.reason="Faltan materiales ("+fmt(prog.materials)+"/"+info.materialsCost+")";
  else info.ok=true;
  return info;
}
function defensePower(){
  var prog=ensureProgram(), hs=homeStats();
  if(!prog) return 0;
  var eco=(typeof ensureFaithEconomy==="function")?ensureFaithEconomy():{sanctuary:0};
  return Math.round(18+hs.tech*16+Math.sqrt(Math.max(0,hs.military))*2.2+
    prog.shield*34+prog.platforms*22+prog.alloc.defense*9+
    (prog.clock<prog.faithShieldUntil?42:0)+eco.sanctuary*8+
    (typeof guideState!=="undefined"&&guideState?guideState.defenseBonus||0:0));
}
function threatInfo(){
  var home=homePlanet(), prog=ensureProgram();
  var out={threat:0,attacker:null,war:false};
  if(!home||!prog) return out;
  var homePower=Math.max(120,home.race?speciesPower(home):defensePower()*4);
  SYS.planets.forEach(function(p){
    if(p.isHome||!p.race) return;
    var stage=spaceStageIndex(p);
    /* Sin propulsión interplanetaria (9,4) nadie puede alcanzarte,
       por belicoso que sea: la amenaza nace con su habilidad. */
    if(stage<4) return;
    var rel=home.race?interRelation(home,p,false):null;
    var war=!!(rel&&rel.war), blockade=!!(rel&&rel.war&&
      rel.blockadeBy!==null&&rel.blockadeBy!==undefined&&rel.blockadeBy!==home.id);
    var ratio=speciesPower(p)/homePower;
    var score=14+ratio*20+Math.max(0,stage)*3.5+
      (p.race.trait==="belicosos"||p.race.trait2==="belicosos"?12:0)+
      (war?42:0)+(blockade?18:0)+
      (rel&&rel.score<-40?12:0)-(rel&&rel.alliance?38:0);
    if(score>out.threat){ out.threat=score; out.attacker=p; out.war=war; }
  });
  out.threat=clamp(Math.round(out.threat),0,100);
  prog.threat=out.threat;
  return out;
}
function programAnnounce(html){
  sysLog(html);
  /* Un solo canal: banner si miras el sistema, aviso si estás en
     el planeta. Nunca los dos diciendo lo mismo. */
  if(viewMode==="system") sysBanner(html);
  else toast(html.replace(/<[^>]+>/g,""));
}
function programSpend(cost){
  var prog=ensureProgram(); if(!prog) return false;
  if((cost.funds||0)>prog.funds||(cost.materials||0)>prog.materials||
     (cost.data||0)>prog.data||(cost.faith||0)>faith) return false;
  prog.funds-=(cost.funds||0);
  prog.materials-=(cost.materials||0);
  prog.data-=(cost.data||0);
  if(cost.faith){
    faith=Math.max(0,faith-cost.faith);
    var homeSpend=homePlanet();
    if(homeSpend) homeSpend.faith=faith;
    ensureFaithEconomy().spent+=cost.faith;
    var home=homePlanet(); if(home) home.faith=faith;
    updateHud();
  }
  return true;
}
function costText(cost){
  var parts=[];
  if(cost.funds) parts.push(fmt(cost.funds)+" fondos");
  if(cost.materials) parts.push(fmt(cost.materials)+" materiales");
  if(cost.data) parts.push(fmt(cost.data)+" datos");
  if(cost.faith) parts.push(fmt(cost.faith)+" fe");
  return parts.join(" · ")||"sin coste";
}
function canAfford(cost){
  var prog=ensureProgram(); if(!prog) return false;
  return prog.funds>=(cost.funds||0)&&prog.materials>=(cost.materials||0)&&
    prog.data>=(cost.data||0)&&faith>=(cost.faith||0);
}
function programActions(){
  var prog=ensureProgram(), hs=homeStats(), home=homePlanet();
  if(!prog) return [];
  var eco=ensureFaithEconomy();
  var stage=Math.min(2,eco.megaStage), project=MEGA_PROJECTS[stage];
  var megaCap=eco.megaStage>=3?0:Math.floor(project.cost*0.35);
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  function act(id,title,cost,desc,ok,reason){
    return {id:id,title:title,cost:cost,desc:desc,
      ok:!!ok&&canAfford(cost),reason:reason||(!canAfford(cost)?"Te faltan recursos":"")};
  }
  return [
    act("telescope","Observatorio · nivel "+prog.telescope,
      {funds:Math.round(220*Math.pow(prog.telescope+1,1.35)),
       materials:prog.telescope>=1?18*prog.telescope:0},
      "Telescopios y sondas pasivas: más datos de mundos ajenos sin tocarlos.",
      prog.telescope<5&&hs.cities>=1,
      prog.telescope>=5?"Nivel máximo":hs.cities<1?"Funda una ciudad en tu mundo":""),
    act("labs","Laboratorios · nivel "+prog.labs,
      {funds:Math.round(190*Math.pow(prog.labs+1,1.3)),materials:16+prog.labs*14},
      "Más expertos y científicos más rápidos copiando tecnología.",
      prog.labs<5&&hs.tech>=3.6,
      prog.labs>=5?"Nivel máximo":hs.tech<3.6?"Escritura y escuelas (36) primero":""),
    act("infra","Infraestructura de tu mundo · nivel "+prog.infra,
      {funds:Math.round(170*Math.pow(prog.infra+1,1.25)),materials:22+prog.infra*16},
      "Obras, energía y puertos: ciudades más prósperas y felices, más fe y fondos.",
      prog.infra<6&&hs.cities>=1,
      prog.infra>=6?"Nivel máximo":hs.cities<1?"Funda una ciudad en tu mundo":""),
    act("sonda","Sonda minera · "+prog.sondas+"/3",
      {funds:260+prog.sondas*140},
      "Minera Ligera sin tripulación: extracción automática en el cinturón, trae materiales y fondos vendiendo minerales. Se ve orbitando tu planeta y en el sistema.",
      prog.sondas<3&&hs.tech>=8.8,
      prog.sondas>=3?"Máximo de sondas":hs.tech<8.8?"Cohetería (88) primero: nadie sale al espacio sin desbloquearla":""),
    act("nave","Nave minera · "+prog.ships+"/5"+
      (prog.ships<5&&typeof MINING_DESIGNS!=="undefined"
        ?" · próxima: "+MINING_DESIGNS[miningTierForFleetIndex(prog.ships)-1].name:""),
      {funds:520+prog.ships*260,materials:35+prog.ships*20},
      (prog.ships<5&&typeof MINING_DESIGNS!=="undefined"
        ?MINING_DESIGNS[miningTierForFleetIndex(prog.ships)-1].desc+
         " Rendimiento por viaje ×"+
         miningYieldMult(miningTierForFleetIndex(prog.ships)).toFixed(2).replace(".",",")+"."
        :"Flota completa: ligeras, cargueros y la Nodriza refinando a bordo."),
      prog.ships<5&&hs.tech>=9.3,
      prog.ships>=5?"Flota minera completa":hs.tech<9.3?"Estaciones y minería espacial (93) primero":""),
    act("shield","Escudo planetario · nivel "+prog.shield,
      {funds:Math.round(240*Math.pow(prog.shield+1,1.35)),
       materials:24+prog.shield*20,faith:40+prog.shield*24},
      "Defiende tu planeta de bloqueos, saqueos y armas orbitales. Fe y tecnología juntas.",
      prog.shield<5&&hs.tech>=7.2&&hs.cities>=1,
      prog.shield>=5?"Escudo máximo":hs.tech<7.2?"Electricidad (72) primero: el escudo es energía":hs.cities<1?"Funda una ciudad":""),
    act("platform","Plataforma de defensa · "+prog.platforms+"/6",
      {funds:420+prog.platforms*240,materials:40+prog.platforms*24,faith:32},
      "Defensa orbital de tu mundo. No ataca planetas ajenos: protege el tuyo.",
      prog.platforms<6&&hs.tech>=9.1,
      prog.platforms>=6?"Defensa orbital completa":hs.tech<9.1?"Satélites y órbita (91) primero":""),
    act("repair","Reparar tu mundo",
      {funds:90,materials:12},
      "Reconstruye tras un ataque: +18 de integridad planetaria.",
      prog.integrity<98&&hs.cities>=1,
      prog.integrity>=98?"Tu mundo está íntegro":hs.cities<1?"Funda una ciudad":""),
    act("faith-boost","Inspirar expertos con fe",
      {faith:85+prog.boostUses*18},
      "La fe acelera observación, copia, minería y fondos ×1,6 durante un tiempo. No salta la paciencia: la empuja.",
      hs.cities>=1&&prog.clock>=prog.faithBoostUntil,
      prog.clock<prog.faithBoostUntil?"Inspiración activa":hs.cities<1?"Funda una ciudad":""),
    act("faith-funds","Convertir fe en fondos",
      {faith:70+prog.convertUses*28},
      "Tu culto financia al programa: fe divina convertida en moneda de tu civilización. Cada vez cuesta más.",
      hs.cities>=1,hs.cities<1?"Funda una ciudad":""),
    act("faith-shield","Escudo de fe de emergencia",
      {faith:100+prog.faithShieldUses*24},
      "Protección divina temporal sobre tu planeta mientras llega la flota hostil.",
      hs.cities>=1&&prog.clock>=prog.faithShieldUntil,
      prog.clock<prog.faithShieldUntil?"Escudo de fe activo":hs.cities<1?"🔒 Funda tu primera ciudad":""),
    act("mega-funds","Aportar fondos al megaproyecto",
      {funds:220,materials:30},
      eco.megaStage>=3?"Tipo III alcanzado: el penúltimo escalón. Coloniza sistemas vecinos para despertar el Tipo IV.":"Fondos y materiales ayudan hasta el 35 %; la fe sigue siendo la base del objetivo "+project.type+" camino al Tipo IV.",
      eco.megaStage<3&&cur===home&&project.req()&&prog.megaFunded[stage]<megaCap,
      eco.megaStage>=3?"Completo":cur!==home?"Vuelve a tu mundo":!project.req()?project.reqText:"Ya aportaste el máximo con fondos"),
    act("sell","Vender materiales",
      {materials:10},
      "Vende 10 materiales en tu mundo y gana fondos para el programa.",
      prog.materials>=10,prog.materials<10?"Necesitas 10 materiales":"")
  ];
}
function renderDivineProgram(force){
  var boxes=[$("divineProgram"),$("sysProgram")].filter(Boolean);
  if(!boxes.length) return;
  if(typeof SYS==="undefined"||!SYS){
    var noSys='<h3>Programa de tu mundo</h3><p>Cuando veas tu sistema solar descubrirás que ya estaba habitado: civilizaciones alienígenas existían antes de tu caída, cada una en su peldaño. Podrás observarlas, copiar su tecnología con expertos y fondos, sembrar una chispa en un mundo que siga desnudo, minar el cinturón y defender tu planeta. Tu fe será la base que acelere todo.</p>'+
      '<div class="program-grid" style="margin-top:10px"><button type="button" class="invest-btn" data-program-action="create-system"><span class="i-head"><span>Ver mi sistema solar</span><span class="i-cost">observar</span></span><span class="i-desc">Aleja el zoom o entra aquí: tu planeta quedará en su órbita y los demás seguirán su evolución sin ti.</span></button></div>';
    boxes.forEach(function(box){ if(box.innerHTML!==noSys) box.innerHTML=noSys; });
    return;
  }
  var prog=ensureProgram(), home=homePlanet(), hs=homeStats();
  var target=programTarget(), info=copyInfo(target);
  var rate=programFundsRate(), threat=threatInfo();
  var cityDef=(typeof homeCityDefenseState==="function")?
    homeCityDefenseState():{score:0,readiness:0,stockpile:0};
  var construction=(typeof homeConstructionState==="function")?
    homeConstructionState():null;
  var alertEstimate=(prog.alert&&typeof invasionWarningEstimate==="function")?
    invasionWarningEstimate(prog.alert):"";
  var signature=[SYS.seed,Math.floor(prog.funds),Math.floor(prog.materials),
    Math.floor(prog.data),expertsAssigned(),expertCapacity(),
    prog.alloc.observe,prog.alloc.science,prog.alloc.mining,prog.alloc.defense,
    prog.telescope,prog.labs,prog.infra,prog.sondas,prog.ships,prog.shield,
    prog.platforms,Math.round(prog.integrity),threat.threat,defensePower(),
    prog.targetName,prog.copy?Math.round(prog.copy.progress):-1,
    prog.trips.map(function(t){return Math.ceil(t.t/5);}).join(","),
    alertEstimate,construction?construction.stationTierBuilt:0,
    construction&&construction.current?
      construction.current.id+":"+Math.floor(construction.current.progress/
        Math.max(1,construction.current.work)*20):"",
    construction?construction.queue.length:0,
    Math.round(cityDef.score/3),Math.round(cityDef.readiness/5),
    Math.floor(faith),
    Math.round(rate.net*100),hs.cities,Math.round(hs.tech*10)].join("|");
  if(!force&&signature===divineProgramSignature) return;
  divineProgramSignature=signature;
  var roles=[
    ["observe","Observadores","Miran mundos ajenos y reúnen datos sin interferir."],
    ["science","Científicos","Ingeniería inversa: copian tecnología tramo a tramo."],
    ["mining","Ingenieros mineros","Sondas y naves del cinturón: materiales y fondos."],
    ["defense","Ingenieros de defensa","Escudo, plataformas y reparaciones de tu planeta."]
  ];
  var html='<h3>Programa de tu mundo · observar, copiar, minar, defender</h3>'+
    '<p><strong style="color:var(--text)">Fe = base divina</strong> que acelera y protege. '+
    '<strong style="color:var(--text)">Fondos = moneda de tu civilización</strong> que paga expertos, copias, minería y obras. '+
    'Materiales = lo que extraes y construyes. En los planetas ajenos no intervienes: solo miras y aprendes.</p>';
  if(prog.alert){
    html+='<div class="program-alert"><strong>¡Flota hostil en camino a '+home.name+'!</strong> '+
      'Los '+prog.alert.fromRace+' de '+prog.alert.fromName+
      ' podrían llegar <strong>'+alertEstimate+'</strong>. Nadie conoce el instante exacto: '+
      'depende de sus sensores y de la ruta que oculten. Tus ciudades ya armadas, '+
      'sus reservas y tu preparación decidirán el resultado. Defensa actual: '+
      defensePower()+'.</div>';
  }
  html+='<div class="faith-metrics">'+
    '<span>Fondos<strong>'+fmt(prog.funds)+' · '+(rate.net>=0?"+":"")+rate.net.toFixed(2).replace(".",",")+'/s</strong></span>'+
    '<span>Materiales<strong>'+fmt(prog.materials)+'</strong></span>'+
    '<span>Datos de observación<strong>'+fmt(prog.data)+'</strong></span>'+
    '<span>Expertos<strong>'+expertsAssigned()+' / '+expertCapacity()+'</strong></span>'+
    '<span>Integridad de tu mundo<strong>'+Math.round(prog.integrity)+' %</strong></span>'+
    '<span>Amenaza · Defensa<strong>'+threat.threat+' % · '+defensePower()+'</strong></span>'+
    '<span>Ciudades armadas<strong>'+Math.round(cityDef.score)+
    ' · preparación '+Math.round(cityDef.readiness)+' %</strong></span></div>';
  if(!hs.life){
    html+='<p>En tu planeta <strong style="color:var(--text)">'+home.name+'</strong> solo estás tú, señalado: el ancla solo pudo fijarse en un mundo sin civilización. Siembra la primera vida: sin población no hay expertos, fondos ni defensa. Las civilizaciones alienígenas de los mundos vecinos ya existían antes de ti; obsérvalas y aprende de ellas.</p>';
  }else if(hs.cities<1||hs.pop<200){
    html+='<p>Tu civilización aún es pequeña ('+fmt(hs.pop)+' habitantes). Funda una ciudad y supera 200 habitantes para formar expertos y recaudar fondos.</p>';
  }
  html+='<div class="expert-list">'+roles.map(function(r){
    var n=prog.alloc[r[0]];
    return '<div class="expert-row"><div><strong>'+r[1]+'</strong><span>'+r[2]+'</span></div>'+
      '<div class="expert-ctl"><button type="button" data-expert-role="'+r[0]+'" data-expert-dir="-1" '+
      (n<=0?"disabled":"")+' aria-label="Quitar un experto de '+r[1]+'">−</button>'+
      '<output>'+n+'</output>'+
      '<button type="button" data-expert-role="'+r[0]+'" data-expert-dir="1" '+
      (expertsAssigned()>=expertCapacity()?"disabled":"")+
      ' aria-label="Asignar un experto a '+r[1]+'">+</button></div></div>';
  }).join("")+'</div>';
  var civs=SYS.planets.filter(function(p){return !p.isHome&&(p.race||p.lifeStarted);});
  if(civs.length){
    html+='<p style="margin-bottom:7px">Objetivo de observación:</p><div class="program-grid">'+
      civs.map(function(p){
        var sel=target&&p.name===target.name;
        return '<button type="button" class="invest-btn" data-program-action="target" data-target-name="'+p.name+'" '+
          'aria-pressed="'+sel+'"><span class="i-head"><span>'+(sel?"◎ ":"")+p.name+'</span>'+
          '<span class="i-cost">nivel '+p.tech.toFixed(1).replace(".",",")+'</span></span>'+
          '<span class="i-desc">'+(p.race?'Los '+p.race.name+' · '+SYS_TECH[Math.floor(clamp(p.tech,0,10))]:
            (p.preExisting?'Vida primitiva previa a tu caída':'Vida primitiva autónoma tras tu chispa'))+'. Observar sin interferir.</span></button>';
      }).join("")+'</div>';
  }
  if(prog.copy){
    html+='<div class="kardashev"><div class="kardashev-head"><span>Copiando tecnología de '+prog.copy.targetName+
      ' hasta nivel '+prog.copy.goal.toFixed(2).replace(".",",")+'</span><strong>'+
      Math.round(prog.copy.progress)+' %</strong></div>'+
      '<div class="kardashev-bar"><div class="kardashev-fill" style="width:'+
      clamp(prog.copy.progress,1,100)+'%"></div></div>'+
      '<p style="margin-top:6px">Paciencia: tus científicos adaptan lo observado a tu mundo. La fe puede inspirarlos, pero no salta el trabajo.</p></div>';
  }else if(target){
    html+='<div class="program-grid" style="margin:10px 0"><button type="button" class="invest-btn" data-program-action="copy" '+
      (info.ok?"":"disabled")+'><span class="i-head"><span>Copiar tecnología de '+target.name+'</span>'+
      '<span class="i-cost">'+(info.dataCost?costText({data:info.dataCost,funds:info.fundsCost,materials:info.materialsCost}):"")+'</span></span>'+
      '<span class="i-desc">'+(info.ok?
        "Ingeniería inversa hasta el nivel "+info.goal.toFixed(2).replace(".",",")+
        ": un tramo cada vez, con científicos y tiempo.":
        "<strong>"+info.reason+".</strong>")+'</span></button>'+
      '<button type="button" class="invest-btn" data-program-action="observe-target"><span class="i-head"><span>Observar '+target.name+'</span>'+
      '<span class="i-cost">sin interferir</span></span><span class="i-desc">Ir a su ficha en el sistema y bajar a mirarlo en modo observador.</span></button></div>';
  }
  if(typeof approvedDesignsHtml==="function")
    html+=approvedDesignsHtml(prog,hs);
  if(typeof homeConstructionHTML==="function")
    html+=homeConstructionHTML();
  if(prog.trips.length){
    html+='<p style="margin:8px 0">Minería en marcha: '+prog.trips.map(function(t){
      var dName=t.kind==="nave"&&typeof MINING_DESIGNS!=="undefined"
        ?MINING_DESIGNS[clamp(t.tier||1,1,3)-1].short
        :(t.kind==="nave"?"nave":"sonda");
      return dName+" vuelve en "+Math.ceil(t.t)+" s";
    }).join(" · ")+'.</p>';
  }
  html+='<div class="program-grid">'+programActions().map(function(a){
    return '<button type="button" class="invest-btn" data-program-action="'+a.id+'" '+
      (a.ok?"":"disabled")+'><span class="i-head"><span>'+a.title+'</span>'+
      '<span class="i-cost">'+costText(a.cost)+'</span></span>'+
      '<span class="i-desc">'+a.desc+(a.reason?' <strong>'+a.reason+'.</strong>':"")+'</span></button>';
  }).join("")+'</div>';
  boxes.forEach(function(box){ box.innerHTML=html; });
}
function programDetailHtml(p){
  var prog=ensureProgram(), home=homePlanet(), hs=homeStats();
  if(!prog||!home) return "";
  if(p.isHome){
    var threat=threatInfo();
    var cityDef=(typeof homeCityDefenseState==="function")?
      homeCityDefenseState():{score:0,readiness:0,weakest:null};
    return '<div class="d-program"><h4>Tu único planeta</h4><p>Aquí sí eres dios: creas vida, moldeas, inviertes fe y defiendes. '+
      'Integridad <strong>'+Math.round(prog.integrity)+' %</strong> · amenaza <strong>'+threat.threat+
      ' %</strong> · defensa <strong>'+defensePower()+'</strong> · ciudades armadas <strong>'+
      Math.round(cityDef.score)+' · preparación '+Math.round(cityDef.readiness)+
      ' %</strong> · fondos <strong>'+fmt(prog.funds)+
      '</strong> · materiales <strong>'+fmt(prog.materials)+'</strong> · datos <strong>'+fmt(prog.data)+'</strong>.</p>'+
      (cityDef.weakest?'<p>Ciudad más vulnerable: <strong>'+cityDef.weakest.name+
        '</strong>. Armarla antes de cualquier alerta importa más que improvisar.</p>':"")+
      (prog.alert?'<p><strong>¡Flota hostil en camino!</strong> Podría llegar '+
        (typeof invasionWarningEstimate==="function"?
          invasionWarningEstimate(prog.alert):"pronto")+
        '; el instante exacto es desconocido.</p>':"")+
      '<div class="program-actions"><button type="button" class="invest-btn" data-program-action="home-program">'+
      '<span class="i-head"><span>Ir a mi mundo y abrir el programa</span><span class="i-cost">expertos · defensa</span></span>'+
      '<span class="i-desc">Reparte observadores, científicos, minería y defensa; la fe acelera todo.</span></button></div></div>';
  }
  var info=copyInfo(p), isTarget=programTarget()&&programTarget().name===p.name;
  return '<div class="d-program"><h4>Mundo ajeno · solo observar</h4>'+
    '<p>No puedes gobernar, moldear ni castigar este planeta: su evolución es suya. '+
    ((!p.race&&(!p.lifeStarted||p.ruins)&&!p.sparkSeeded&&!p.cfg.gas)?
      'Solo cabe sembrar la chispa de vida una vez; después, observación pura. ':'')+
    'Tus observadores reúnen datos desde lejos y tus científicos pueden copiar su tecnología con paciencia, fondos y materiales.</p>'+
    '<p>Fondos <strong>'+fmt(prog.funds)+'</strong> · materiales <strong>'+fmt(prog.materials)+
    '</strong> · datos <strong>'+fmt(prog.data)+'</strong> · científicos <strong>'+prog.alloc.science+
    '</strong> · tu tecnología <strong>'+hs.tech.toFixed(2).replace(".",",")+'</strong>.</p>'+
    (prog.copy&&prog.copy.targetName===p.name?
      '<p>Copia en marcha: <strong>'+Math.round(prog.copy.progress)+' %</strong> hasta el nivel '+
      prog.copy.goal.toFixed(2).replace(".",",")+'.</p>':"")+
    '<div class="program-actions">'+
    '<button type="button" class="invest-btn" data-program-action="target" data-target-name="'+p.name+'">'+
    '<span class="i-head"><span>'+(isTarget?"Objetivo de observación actual":"Fijar como objetivo de observación")+'</span>'+
    '<span class="i-cost">datos</span></span><span class="i-desc">Tus observadores se concentran en este mundo sin tocarlo.</span></button>'+
    ((!p.race&&(!p.lifeStarted||p.ruins)&&!p.sparkSeeded&&!p.cfg.gas)?
      '<button type="button" class="invest-btn" data-program-action="spark" data-target-name="'+p.name+'" '+
      (faith>=35?"":"disabled")+'><span class="i-head"><span>Sembrar chispa de vida · una sola vez</span>'+
      '<span class="i-cost">35 fe</span></span><span class="i-desc">'+
      (faith>=35?'Posible con tu fe inicial. No es gobernarlo: tras la chispa solo podrás observar su evolución autónoma.':
        '<strong>Te falta fe: necesitas 35.</strong>')+'</span></button>':"")+
    ((p.race||p.lifeStarted)?'<button type="button" class="invest-btn" data-program-action="copy" data-target-name="'+p.name+'" '+
      (info.ok?"":"disabled")+'><span class="i-head"><span>'+(p.race?'Copiar su tecnología':'Copiar sus adaptaciones')+'</span>'+
      '<span class="i-cost">'+costText({data:info.dataCost,funds:info.fundsCost,materials:info.materialsCost})+'</span></span>'+
      '<span class="i-desc">'+(info.ok?"Ingeniería inversa hasta el nivel "+info.goal.toFixed(2).replace(".",",")+", tramo a tramo.":
        "<strong>"+info.reason+".</strong>")+'</span></button>':"")+
    '</div></div>';
}
function applyPendingHome(){
  var prog=ensureProgram(), home=homePlanet();
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  if(!prog||!home||cur!==home) return;
  if(prog.pendingTech>0&&cities.length){
    var boost=prog.pendingTech;
    cities.forEach(function(c){
      c.tech=clamp(c.tech+boost*7,0,100);
      c.inventions=INVENTIONS.filter(function(inv){return c.tech>=inv.tech;}).length;
    });
    logEvent("La tecnología copiada de otro mundo ya funciona en tus ciudades: tu civilización da un salto sin haber interferido en su evolución.","major");
    prog.pendingTech=0;
  }
  if(prog.pendingInfra>0&&cities.length){
    cities.forEach(function(c){
      c.infra=clamp((c.infra||0.55)+0.06*prog.pendingInfra,0.12,1);
      c.prosperity=clamp((c.prosperity||0.45)+0.04*prog.pendingInfra,0.08,0.98);
      c.happiness=clamp(c.happiness+0.03*prog.pendingInfra,0.1,0.98);
    });
    prog.pendingInfra=0;
  }
  if(prog.pendingDamage>0&&cities.length){
    var dmg=clamp(prog.pendingDamage,0,60);
    cities.forEach(function(c){
      c.pop*=1-dmg*0.006;
      c.happiness=clamp(c.happiness-dmg*0.004,0.08,0.98);
      c.infra=clamp((c.infra||0.55)-dmg*0.004,0.08,1);
    });
    logEvent("Mientras observabas otros mundos, tu planeta sufrió daños: integridad "+Math.round(prog.integrity)+" %. Tus ciudades reconstruyen.","major");
    prog.pendingDamage=0;
  }
  computeStats(true); syncPlanetRecord(home); refreshWorldUI();
}
function programAction(id,targetName){
  ensureAudio();
  if(id==="create-system"){ setViewMode("system"); return; }
  var prog=ensureProgram(), home=homePlanet(), hs=homeStats();
  if(!prog||!home) return;
  if(id==="target"&&targetName){
    prog.targetName=targetName;
    divineProgramSignature=""; renderDivineProgram(true);
    if(viewMode==="system") renderSysDetail();
    toast("Observadores fijados en "+targetName+" · sin interferir");
    vibrate(8); return;
  }
  if(id==="observe-target"){
    var target=programTarget();
    if(target){
      setViewMode("system");
      sysSel=target.id; sysDetailOpen=true; sysMenuOpen=false;
      renderSystemUI(); syncSysChrome();
    }
    return;
  }
  if(id==="home-program"){
    visitSysPlanet(home);
    openPanel("evolucion");
    return;
  }
  if(id==="spark"){
    var sparkP=SYS.planets.filter(function(pl){return pl.name===targetName;})[0];
    if(!sparkP||sparkP.isHome||sparkP.cfg.gas||sparkP.race||
       (sparkP.lifeStarted&&!sparkP.ruins)||sparkP.sparkSeeded){
      toast("La chispa solo cabe una vez, en un mundo ajeno desnudo y sin civilización.");
      sfx.denied(); return;
    }
    if(!programSpend({faith:55})){
      toast("Te falta fe: la chispa cuesta 55 y tu fe inicial es 80.");
      sfx.denied(); return;
    }
    sparkP.sparkSeeded=true;
    sparkP.lifeStarted=true; sparkP.lifeSource="chispa";
    sparkP.autonomous=true; sparkP.ruins=false; sparkP.extinctRace=null;
    sparkP.animalsCount=45+Math.floor(Math.random()*120);
    sparkP.vegPct=clamp(0.24+sparkP.hab*0.5,0.08,0.9);
    sparkP.emergeAt=SYS.year+clamp(24/((sparkP.hab+0.35)*((sparkP.dna&&sparkP.dna.planetPace)||1))+Math.random()*16,8,52);
    var curSpark=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
    if(curSpark===sparkP){
      seedColonyCivilization(sparkP);
      saveCurrentPlanet(true);
      setInspector("<strong>Chispa sembrada en "+sparkP.name+".</strong> Ya no es tuya: solo puedes observar cómo evoluciona sola.");
    }else{
      sparkP.state=null;
    }
    SYS.rules=validateSystemRules(SYS);
    programAnnounce("<strong>Chispa de vida en "+sparkP.name+".</strong> Una sola vez y sin gobierno: desde ahora ese mundo evoluciona solo y tú solo lo observas.");
    divineProgramSignature=""; renderDivineProgram(true);
    if(viewMode==="system") renderSysDetail();
    updateObserverUI(); updateHud();
    return;
  }
  if(id==="copy"){
    if(targetName) prog.targetName=targetName;
    var info=copyInfo(programTarget());
    if(!info.ok){ toast(info.reason); sfx.denied(); return; }
    if(!programSpend({data:info.dataCost,funds:info.fundsCost,materials:info.materialsCost})){
      toast("Te faltan recursos para copiar esa tecnología."); sfx.denied(); return;
    }
    prog.copy={targetName:info.target.name,goal:info.goal,progress:0};
    programAnnounce("<strong>Copia tecnológica en marcha.</strong> Tus científicos estudian a los "+
      info.target.race.name+" de "+info.target.name+" desde lejos: ingeniería inversa hasta el nivel "+
      info.goal.toFixed(2).replace(".",",")+". Paciencia, fondos y fe para inspirarlos.");
    divineProgramSignature=""; renderDivineProgram(true);
    if(viewMode==="system") renderSysDetail();
    return;
  }
  var action=programActions().filter(function(a){return a.id===id;})[0];
  if(!action) return;
  if(!action.ok){ toast(action.reason||"Todavía no puedes hacerlo."); sfx.denied(); return; }
  if(!programSpend(action.cost)){ toast("Te faltan recursos."); sfx.denied(); return; }
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  if(id==="telescope"){ prog.telescope++; programAnnounce("<strong>Observatorio nivel "+prog.telescope+".</strong> Tus expertos ven más lejos sin tocar ningún mundo ajeno."); }
  else if(id==="labs"){ prog.labs++; programAnnounce("<strong>Laboratorios nivel "+prog.labs+".</strong> Más científicos y copias más rápidas."); }
  else if(id==="infra"){
    prog.infra++;
    if(cur===home){ prog.pendingInfra++; applyPendingHome(); }
    else prog.pendingInfra++;
    home.happiness=clamp((home.happiness||0.6)+0.03,0.05,0.98);
    programAnnounce("<strong>Infraestructura nivel "+prog.infra+" en "+home.name+".</strong> Tu mundo prospera: más fe y más fondos.");
  }
  else if(id==="sonda"){
    prog.sondas++;
    prog.trips.push({kind:"sonda",tier:1,t:130+Math.random()*70,total:170});
    programAnnounce("<strong>Sonda minera lanzada.</strong> Una Minera Ligera sin tripulación trabajará en el cinturón de asteroides y volverá con materiales y fondos. Mírala orbitando tu planeta al alejar el zoom.");
  }
  else if(id==="nave"){
    var shipTier=(typeof miningTierForFleetIndex==="function")
      ?miningTierForFleetIndex(prog.ships):1;
    prog.ships++;
    var tripTotal=(210+Math.random()*90)*
      (typeof miningTripMult==="function"?miningTripMult(shipTier):1);
    prog.trips.push({kind:"nave",tier:shipTier,t:tripTotal*0.85,total:tripTotal});
    programAnnounce("<strong>"+(typeof MINING_DESIGNS!=="undefined"
      ?MINING_DESIGNS[shipTier-1].name:"Nave minera")+" en servicio.</strong> "+
      (typeof MINING_DESIGNS!=="undefined"?MINING_DESIGNS[shipTier-1].desc+" ":"")+
      "Extrae riqueza del cinturón sin saquear a ninguna especie; al alejar el zoom la verás en órbita y podrás tocarla.");
  }
  else if(id==="shield"){ prog.shield++; programAnnounce("<strong>Escudo planetario nivel "+prog.shield+".</strong> "+home.name+" está mejor defendido."); }
  else if(id==="platform"){ prog.platforms++; programAnnounce("<strong>Plataforma de defensa orbital lista.</strong> Protege tu mundo; no ataca planetas ajenos."); }
  else if(id==="repair"){
    prog.integrity=clamp(prog.integrity+18,0,100);
    programAnnounce("<strong>Tu mundo se reconstruye.</strong> Integridad: "+Math.round(prog.integrity)+" %.");
  }
  else if(id==="faith-boost"){
    prog.boostUses++; prog.faithBoostUntil=prog.clock+150;
    programAnnounce("<strong>Fe que inspira.</strong> Observación, copia, minería y fondos se aceleran ×1,6 durante un tiempo.");
  }
  else if(id==="faith-funds"){
    prog.convertUses++;
    var amount=Math.round(140+Math.sqrt(Math.max(0,hs.pop))*2.2+hs.tech*22);
    prog.funds+=amount; prog.totalFunds+=amount;
    programAnnounce("<strong>Fe convertida en fondos.</strong> Tu culto aporta "+fmt(amount)+" fondos al programa.");
  }
  else if(id==="faith-shield"){
    prog.faithShieldUses++; prog.faithShieldUntil=prog.clock+190;
    programAnnounce("<strong>Escudo de fe sobre "+home.name+".</strong> Tu planeta brilla protegido mientras tus expertos trabajan.");
  }
  else if(id==="mega-funds"){
    var eco=ensureFaithEconomy(), stage=Math.min(2,eco.megaStage);
    var project=MEGA_PROJECTS[stage];
    var add=Math.min(90,project.cost-eco.mega[stage],
      Math.floor(project.cost*0.35)-prog.megaFunded[stage]);
    if(add>0){
      eco.mega[stage]+=add; prog.megaFunded[stage]+=add;
      if(eco.mega[stage]>=project.cost){
        eco.mega[stage]=project.cost; eco.megaStage=stage+1;
        programAnnounce("<strong>"+project.name+" completada.</strong> Fondos, materiales y fe llevaron a tu mundo al "+project.type+".");
        celebrate(); sfx.era();
      }else programAnnounce("<strong>Aporte al megaproyecto.</strong> "+project.name+" avanza con fondos y materiales; la fe sigue siendo la base.");
    }
    faithEconomySignature=""; renderFaithEconomy(true);
  }
  else if(id==="sell"){
    var gain=Math.round(55+hs.tech*9);
    prog.funds+=gain; prog.totalFunds+=gain;
    toast("Materiales vendidos: +"+fmt(gain)+" fondos");
  }
  divineProgramSignature=""; renderDivineProgram(true);
  if(viewMode==="system") renderSysDetail();
  updateHud(); vibrate(12);
}
function allocateExpert(role,dir){
  var prog=ensureProgram(); if(!prog||!prog.alloc[role]&&dir<0) return;
  if(dir>0&&expertsAssigned()>=expertCapacity()){
    toast(expertCapacity()===0?
      "Aún no tienes expertos: funda una ciudad en tu mundo y supera 200 habitantes.":
      "No quedan expertos libres. Sube laboratorios o haz crecer tu civilización.");
    sfx.denied(); return;
  }
  prog.alloc[role]=clamp((prog.alloc[role]||0)+dir,0,24);
  divineProgramSignature=""; renderDivineProgram(true);
  vibrate(6);
}
document.addEventListener("click",function(e){
  var expertBtn=e.target.closest?e.target.closest("[data-expert-role]"):null;
  if(expertBtn){
    ensureAudio();
    allocateExpert(expertBtn.dataset.expertRole,
      parseInt(expertBtn.dataset.expertDir,10)||0);
    return;
  }
  var btn=e.target.closest?e.target.closest("[data-program-action]"):null;
  if(btn&&!btn.disabled) programAction(btn.dataset.programAction,btn.dataset.targetName||null);
});
function emergeAutonomousRace(p){
  if(!p||p.race||p.isHome) return;
  var rng=sysRngFrom(SYS.seed+"|emerge|"+p.name);
  var usedForms={},usedGovs={};
  SYS.planets.forEach(function(q){
    if(q!==p&&q.race){ usedForms[q.race.form]=true; usedGovs[q.race.gov]=true; }
  });
  var formName=(p.dna&&!usedForms[p.dna.form])?p.dna.form:
    SYS_RACE_FORMS.map(function(f){return f.form;})
      .filter(function(f){return !usedForms[f];})[0]||"Humanoides";
  var form=SYS_RACE_FORMS.filter(function(f){return f.form===formName;})[0]||SYS_RACE_FORMS[0];
  var gov=sysShuffle(rng,SYS_GOVS.filter(function(g){return !usedGovs[g];}))[0]||SYS_GOVS[0];
  var trait=SYS_TRAITS[Math.floor(rng()*SYS_TRAITS.length)];
  var trait2=SYS_TRAITS[Math.floor(rng()*SYS_TRAITS.length)];
  if(trait2===trait) trait2=SYS_TRAITS[(SYS_TRAITS.indexOf(trait)+5)%SYS_TRAITS.length];
  p.race={name:p.dna?p.dna.familyName:p.name,form:form.form,desc:form.desc,
    gov:gov,trait:trait,trait2:trait2};
  p.lifeStarted=true; p.lifeSource="autonoma"; p.autonomous=true;
  p.tech=clamp(0.5+rng()*0.7,0.4,2);
  p.pop=Math.round(8000+rng()*70000);
  p.surfacePop=p.pop; p.citiesCount=1+Math.floor(rng()*3);
  p.happiness=0.58+rng()*0.25;
  p.military=Math.round(4+rng()*18);
  p.resources=clamp(p.pop/900+p.tech*55,60,2000);
  p.eraName=SYS_TECH[Math.floor(clamp(p.tech,0,10))];
  p.lastTechLevel=Math.floor(clamp(p.tech,0,10));
  p.spaceStageAnnounced=-1;
  SYS.rules=validateSystemRules(SYS);
  programAnnounce("<strong>Nueva civilización ajena.</strong> En "+p.name+
    " emergen los "+p.race.name+" por su propia evolución. Puedes observarlos; no son tu creación.");
  sysSpaceSignature="";
}
function resolveDefenseAlert(){
  var prog=ensureProgram(), home=homePlanet();
  if(!prog||!home||!prog.alert) return;
  var alert=prog.alert; prog.alert=null;
  prog.alertCooldown=prog.clock+260+Math.random()*220;
  var attacker=SYS.planets.filter(function(p){return p.name===alert.fromName;})[0];
  var attackPower=alert.power;
  var def=defensePower();
  var ratio=attackPower/Math.max(1,def);
  var damage=ratio<=0.72?1+Math.random()*3:
    clamp((ratio-0.72)*42,3,44);
  prog.integrity=clamp(prog.integrity-damage,0,100);
  var fundsLoss=Math.round(prog.funds*clamp(damage*0.006,0.02,0.28));
  var matLoss=Math.round(prog.materials*clamp(damage*0.005,0.01,0.22));
  prog.funds=Math.max(0,prog.funds-fundsLoss);
  prog.materials=Math.max(0,prog.materials-matLoss);
  home.happiness=clamp((home.happiness||0.6)-damage*0.004,0.05,0.98);
  if(home.pop) home.pop*=1-damage*0.004;
  if(home.surfacePop) home.surfacePop*=1-damage*0.004;
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  var cityReport=null;
  if(cur===home&&cities.length){
    cityReport=(typeof applyInvasionDamageToCities==="function")?
      applyInvasionDamageToCities(damage,alert):null;
    if(!cityReport){
      cities.forEach(function(c){
        c.pop*=1-damage*0.006;
        c.happiness=clamp(c.happiness-damage*0.004,0.08,0.98);
        c.infra=clamp((c.infra||0.55)-damage*0.004,0.08,1);
      });
    }
    tribes.forEach(function(t){ t.military=(t.military||0)*0.92; });
    computeStats(true); syncPlanetRecord(home); refreshWorldUI();
  }else{
    prog.pendingDamage+=damage;
  }
  var attackerLoss=null,salvage=0;
  if(attacker&&typeof damageSpaceFleet==="function"){
    attackerLoss=damageSpaceFleet(attacker,
      clamp(def*0.42+prog.platforms*7+prog.shield*5,4,180));
    if(damage<8&&attackerLoss&&(attackerLoss.warships||attackerLoss.ships)){
      salvage=Math.round(18+attackerLoss.warships*34+attackerLoss.ships*18);
      prog.materials+=salvage;
    }
  }
  if(prog.integrity<=0){
    prog.integrity=16;
    prog.funds*=0.5; prog.materials*=0.5; faith*=0.45;
    home.faith=faith;
    if(cur===home&&cities.length){
      cities.forEach(function(c){ c.pop*=0.55; c.happiness=clamp(c.happiness-0.25,0.08,0.98); });
      computeStats(true); syncPlanetRecord(home); refreshWorldUI();
    }else prog.pendingDamage+=24;
    programAnnounce("<strong>Tu mundo casi es destruido.</strong> La flota de "+alert.fromName+
      " devastó "+home.name+"; tu fe evitó la extinción, pero la integridad quedó en 16 %. Reconstruye y defiende mejor.");
    shake=Math.max(shake,1.4); sfx.boom(); vibrate([60,80,60]);
  }else if(damage<5){
    programAnnounce("<strong>Ataque repelido.</strong> Tus ciudades armadas, reservas y defensa orbital alejaron a la flota de "+
      alert.fromName+(cityReport&&cityReport.heldCity?
        "; "+cityReport.heldCity+" resistió el golpe principal":"")+
      (attackerLoss&&(attackerLoss.warships||attackerLoss.ships)?
        ". El atacante perdió "+(attackerLoss.warships+attackerLoss.ships)+
        " cascos construidos":"")+
      (salvage?". Recuperaste "+fmt(salvage)+" materiales de los restos":"")+
      ". Integridad de "+home.name+": "+Math.round(prog.integrity)+" %.");
    sfx.era();
  }else{
    programAnnounce("<strong>Tu planeta fue atacado.</strong> La flota de "+alert.fromName+
      " causó "+Math.round(damage)+" de daño a "+home.name+" (integridad "+
      Math.round(prog.integrity)+" %, -"+fmt(fundsLoss)+" fondos)"+
      (cityReport&&cityReport.hardestCity?
        ". La ciudad más golpeada fue "+cityReport.hardestCity+
        "; su preparación y reservas marcaron la diferencia":"")+
      (attackerLoss&&(attackerLoss.warships||attackerLoss.ships)?
        ". Aun así, el atacante perdió "+(attackerLoss.warships+attackerLoss.ships)+
        " cascos":"")+
      ". Arma tus ciudades antes de la próxima alerta: nadie sabrá cuándo llegará.");
    shake=Math.max(shake,0.8); sfx.boom(); vibrate([40,60,40]);
  }
  if(attacker&&home.race){
    var rel=interRelation(home,attacker,true);
    rel.grudge=(rel.grudge||0)+28;
    rel.score=clamp(rel.score-18,-100,100);
  }
  divineProgramSignature=""; renderDivineProgram(true);
  if(viewMode==="system") renderSysDetail();
  updateHud();
}
function tickDivineProgram(dt){
  var prog=ensureProgram(), home=homePlanet();
  if(!prog||!home||dt<=0) return;
  prog.clock+=dt;
  var curTick=currentSysPlanet();
  if(curTick!==home&&home.lifeStarted&&home.faithRate){
    faith=Math.min(900,faith+home.faithRate*dt);
    home.faith=faith;
  }
  var hs=homeStats();
  /* Si la población cae, los expertos sobrantes vuelven a casa */
  var cap=expertCapacity();
  ["mining","defense","observe","science"].forEach(function(role){
    while(expertsAssigned()>cap&&prog.alloc[role]>0) prog.alloc[role]--;
  });
  var rate=programFundsRate();
  prog.funds=Math.max(0,prog.funds+rate.net*dt);
  /* Materiales de tierra: minas y forjas tras la metalurgia (48)
     alimentan laboratorios y obras mucho antes de que exista
     mineria espacial (93). La flota orbital multiplica despues. */
  if(hs.tech>=4.8&&hs.cities>0){
    var groundMats=dt*(0.010+hs.cities*0.006+Math.max(0,hs.tech-4.8)*0.010);
    prog.materials+=groundMats;
  }
  if(rate.gross>0) prog.totalFunds+=rate.gross*dt;
  var efficiency=(prog.funds>0?1:0.35)*programFaithMult();
  /* Observación: datos sin interferir */
  var target=programTarget();
  if(target&&prog.alloc.observe>0){
    var activity=target.race?0.4+target.tech/5:target.lifeStarted?0.28:0.13;
    var distance=1/(1+Math.abs(target.lane-home.lane)*0.18);
    var dataRate=prog.alloc.observe*(0.055+prog.telescope*0.045)*
      activity*distance*efficiency;
    prog.data+=dataRate*dt;
    target.observed=(target.observed||0)+dataRate*dt;
  }
  /* Copia tecnológica: lenta, con científicos y mantenimiento */
  if(prog.copy){
    var copyTarget=SYS.planets.filter(function(p){
      return p.name===prog.copy.targetName;
    })[0];
    if(!copyTarget||(!copyTarget.race&&!copyTarget.lifeStarted)){
      prog.copy=null;
      programAnnounce("<strong>Copia interrumpida.</strong> El mundo observado ya no responde.");
    }else if(prog.alloc.science>=(copyTarget.race?2:1)){
      var gap=Math.max(0.2,copyTarget.tech-hs.tech);
      prog.copy.progress+=dt*prog.alloc.science*
        (0.24+prog.labs*0.035)/(1+gap*1.55)*efficiency;
      if(prog.copy.progress>=100){
        var goal=prog.copy.goal;
        var gain=Math.max(0,goal-hs.tech);
        home.tech=clamp(Math.max(home.tech||0,goal),0,10);
        prog.pendingTech+=gain;
        prog.copied++;
        prog.copy=null;
        programAnnounce("<strong>"+(copyTarget.race?"Tecnología copiada":"Adaptaciones copiadas")+
          " de "+copyTarget.name+".</strong> Tus científicos adaptaron lo observado hasta el nivel "+
          goal.toFixed(2).replace(".",",")+" sin interferir en ese mundo. Tu mundo da un salto.");
        sfx.era(); vibrate([25,45,25]);
        applyPendingHome();
      }
    }
  }
  /* Minería espacial: cinturón y cuerpos sin vida, nunca saqueo */
  prog.trips.forEach(function(trip){
    var speed=(prog.alloc.mining>0?0.55+prog.alloc.mining*0.22:0.22)*efficiency;
    trip.t-=dt*speed;
    if(trip.t<=0){
      var isShip=trip.kind==="nave";
      var tripTier=clamp(trip.tier||1,1,3);
      var yieldMult=(1+prog.alloc.mining*0.12)*programFaithMult()*
        (isShip&&typeof miningYieldMult==="function"?miningYieldMult(tripTier):1);
      var mats=Math.round((isShip?28+Math.random()*27:10+Math.random()*10)*yieldMult);
      var funds=Math.round((isShip?70+Math.random()*70:25+Math.random()*30)*yieldMult);
      prog.materials+=mats; prog.funds+=funds; prog.totalFunds+=funds;
      prog.minedTrips++;
      trip.total=(isShip?210+Math.random()*90:140+Math.random()*70)*
        (isShip&&typeof miningTripMult==="function"?miningTripMult(tripTier):1);
      trip.t=trip.total;
      programAnnounce("<strong>Minería espacial:</strong> "+
        (isShip&&typeof MINING_DESIGNS!=="undefined"
          ?"tu "+MINING_DESIGNS[tripTier-1].name:"una sonda")+
        " vuelve del cinturón con "+fmt(mats)+" materiales y "+fmt(funds)+
        " fondos para mejorar tu mundo.");
    }
  });
  /* Defensa: reparación lenta y amenaza real */
  if(prog.alloc.defense>0&&prog.integrity<100&&prog.funds>0){
    prog.integrity=clamp(prog.integrity+dt*prog.alloc.defense*0.012*efficiency,0,100);
  }
  /* La cuenta atrás de la flota hostil vive aquí; quién la lanza
     y con qué probabilidad lo decide mv-26 (regla del dueño: en
     Creativo se invoca desde Desastres; en Historia/Solitario
     llega al azar, 30% con vecinos poco desarrollados y 45% con
     desarrollados, menos según tu defensa). */
  if(prog.alert){
    prog.alert.t-=dt;
    if(prog.alert.t<=0) resolveDefenseAlert();
  }
  renderDivineProgram(false);
}

function renderInterPanel(){
  var el=$("sysInter");
  if(!el||!SYS) return;
  var inter=ensureInter();
  var races=SYS.planets.filter(function(p){ return p.race; });
  var signature=SYS.seed+"|"+races.map(function(p){
    var prog=spaceProgram(p);
    return p.id+":"+prog.stage+":"+Math.round(p.tech*20)+":"+
      prog.satellites+","+prog.stations+","+prog.ships+","+
      prog.warships+","+prog.weapons+","+prog.galactic+":"+
      (prog.project?prog.project.id+Math.floor(prog.project.progress/10):"")+
      ":"+Math.round((prog.defenseScore||0)/4)+":"+
      Math.round((prog.readiness||0)/8);
  }).join(",")+"|"+Object.keys(inter.relations).map(function(k){
    var rel=inter.relations[k];
    return k+relationStageLabel(rel)+Math.round(rel.score/5);
  }).join(",")+"|"+inter.projects.map(function(pr){
    return pr.id+Math.round(pr.progress/5);
  }).join(",")+"|"+(inter.federation?inter.federation.members.join("."):"-");
  if(signature===sysInterSignature) return;
  sysInterSignature=signature;
  var html="<h4>Red interplanetaria</h4>";
  if(inter.federation){
    html+="<p class=\"inter-fed\"><strong>"+inter.federation.name+"</strong> · "+
      inter.federation.members.length+" mundos aliados comparten gobierno, ciencia, "+
      "flota galáctica y destino desde el año "+inter.federation.year+".</p>";
  }
  if(!races.length){
    html+="<p class=\"inter-empty\">Ninguna civilización registrada todavía en esta red. Tu mundo espera tu mano.</p>";
  }else if(races.length===1){
    var only=races[0], prog0=spaceProgram(only);
    html+="<p class=\"inter-empty\">Una sola civilización: los <strong>"+only.race.name+
      "</strong> de "+only.name+" ("+prog0.stageName.toLowerCase()+", nivel "+
      only.tech.toFixed(2).replace(".",",")+"). "+
      (only.isHome?"Observa a los vecinos: ya existían antes de tu caída.":
      "Obsérvala y copia su tecnología con paciencia; tu mundo debe defenderse y crecer.")+"</p>";
  }
  var rankingP=powerRanking();
  if(rankingP.length>1){
    html+="<p class=\"inter-empty\" style=\"margin-bottom:4px\"><strong>Superioridad "+
      "entre especies:</strong> "+rankingP.map(function(r){
        return (r.rank)+". los "+r.planet.race.name+" ("+fmt(r.power)+", "+
          Math.round(r.share*100)+" %)";
      }).join(" · ")+".</p>";
  }
  (inter.coalitions||[]).forEach(function(coal){
    html+="<div class=\"inter-row\"><span><strong>"+coal.name+"</strong> · "+
      coal.memberNames.map(function(n){ return "los "+n; }).join(", ")+
      " · poder conjunto "+fmt(coal.power)+"</span></div>";
  });
  races.forEach(function(p){
    var prog=spaceProgram(p);
    var defenseTxt=(typeof planetDefenseState==="function")?
      planetDefenseState(p):null;
    html+="<div class=\"inter-row\"><span class=\"dot\" style=\"background:"+
      p.colorCss+"\"></span><span><strong>Los "+p.race.name+"</strong> · "+p.name+
      " · nivel "+p.tech.toFixed(2).replace(".",",")+"<br><span class=\"stage\">"+
      prog.stageName+"</span>"+
      (prog.stage>=1?" · "+fmt(prog.satellites)+" satélites":"")+
      (prog.stations?" · "+prog.stations+(prog.stations===1?" estación":" estaciones"):"")+
      (prog.ships?" · "+prog.ships+" naves":"")+
      (prog.warships?" · "+prog.warships+" fragatas":"")+
      (prog.weapons?" · "+prog.weapons+" armas orbitales":"")+
      (prog.galactic?" · "+prog.galactic+" naves galácticas":"")+
      " · "+fmt(p.resources||0)+" recursos · poder "+fmt(speciesPower(p))+
      (defenseTxt?"<br>Ciudades armadas "+Math.round(defenseTxt.score)+
        " · preparación "+Math.round(defenseTxt.readiness)+" %":"")+
      (prog.project?"<br>Construyendo: <strong>"+prog.project.name+"</strong> "+
        Math.round(prog.project.progress)+" % · "+prog.project.phase:"")+
      (prog.next?"<br>Siguiente conocimiento: "+prog.next.name+" (nivel "+
        prog.next.tech.toFixed(2).replace(".",",")+")":"")+
      "</span></div>";
  });
  interPairs().forEach(function(pair){
    var rel=interRelation(pair[0],pair[1],true);
    if(!rel.signal&&!rel.contact) return;
    html+="<div class=\"inter-row\"><span><strong>"+pair[0].name+" ↔ "+pair[1].name+
      "</strong> · "+relationStageLabel(rel)+
      (rel.shared>0.005?" · tecnología compartida +"+rel.shared.toFixed(2).replace(".",","):"")+
      "<span class=\"rel-bar\"><span class=\"rel-fill\" style=\"display:block;width:"+
      clamp((rel.score+100)/2,2,100)+"%\"></span></span></span></div>";
  });
  inter.projects.forEach(function(pr){
    html+="<div class=\"inter-row\"><span>Proyecto conjunto: <strong>"+pr.name+
      "</strong> · "+SYS.planets[pr.a].name+" + "+SYS.planets[pr.b].name+
      " ("+Math.round(pr.progress)+" %)<span class=\"proj-bar\">"+
      "<span class=\"proj-fill\" style=\"display:block;width:"+
      clamp(pr.progress,2,100)+"%\"></span></span></span></div>";
  });
  (inter.extinct||[]).forEach(function(ex){
    html+="<div class=\"inter-row\"><span><strong>Los "+ex.race+"</strong> de "+
      ex.planet+" se extinguieron en el año "+ex.year+" bajo las armas de los "+
      ex.by+". Sus ruinas siguen ahí.</span></div>";
  });
  if(inter.sharedTech>0.01||inter.jointColonies||inter.weaponsFired||
     inter.captures||inter.raids||inter.covertOps){
    html+="<p class=\"inter-empty\" style=\"margin-top:8px\">"+
      (inter.sharedTech>0.01?"Tecnología compartida entre especies: +"+
        inter.sharedTech.toFixed(2).replace(".",",")+" niveles. ":"")+
      (inter.jointColonies?inter.jointColonies+
        (inter.jointColonies===1?" colonia mixta. ":" colonias mixtas. "):"")+
      (inter.weaponsFired?"Armas orbitales disparadas: "+inter.weaponsFired+". ":"")+
      (inter.captures?inter.captures+(inter.captures===1?" planeta ocupado. ":" planetas ocupados. "):"")+
      (inter.raids?inter.raids+" saqueos de recursos. ":"")+
      (inter.covertOps?inter.covertOps+" operaciones encubiertas.":"")+
      "</p>";
  }
  el.innerHTML=html;
}

/* ---------- Eventos galácticos ---------- */
function sysRandomRacePlanet(rng){
  var current=currentSysPlanet();
  var list=SYS.planets.filter(function(p){ return p.race&&p!==current; });
  if(!list.length) list=SYS.planets.filter(function(p){return p.race;});
  return list.length?list[Math.floor(rng()*list.length)]:null;
}
function triggerGalacticEvent(forced,naturalOnly){
  if(!SYS) return;
  var rng=Math.random;
  var hasRace=SYS.planets.some(function(x){return x.race;});
  var kinds=naturalOnly?
    ["llamarada","cometa","meteoros","aurora","supernova","cuasar","pulsar"]:
    hasRace?
    ["llamarada","cometa","meteoros","senal","aurora","edad-dorada","plaga",
     "guerra","colonizacion","supernova","cuasar","pulsar","migracion","era-hielo","terraformacion"]
      .concat(interEventKinds()):
    ["llamarada","cometa","meteoros","aurora","supernova","cuasar","pulsar","era-hielo"];
  var kind=forced||kinds[Math.floor(rng()*kinds.length)];
  if(kinds.indexOf(kind)<0) kind="aurora";
  var p=sysRandomRacePlanet(rng)||SYS.planets[sysSel];
  var q=sysRandomRacePlanet(rng);
  var msg="";
  sysFlashV=0;
  var interKinds=["primer-contacto","comercio","proyecto-conjunto",
    "estacion-conjunta","carrera-armamentista","nave-galactica","arma-orbital",
    "federacion","espionaje","robo-recursos","robo-tecnologia","secuestro",
    "asesinato","sabotaje","coalicion","tributo","invasion"];
  if(interKinds.indexOf(kind)>=0){
    interSuppressAnnounce=true;
    msg=forceInterEvent(kind)||"";
    interSuppressAnnounce=false;
    if(!msg) kind="aurora";
  }
  switch(kind){
    case "llamarada":
      msg="<strong>Llamarada solar.</strong> "+SYS.star.label+" escupe plasma; las auroras arden sobre "+p.name+(p.race?" y sus redes caen por días":", un mundo sin vida que solo mira el cielo con su atmósfera")+".";
      p.happiness=clamp(p.happiness-0.06,0.05,1); sysFlashV=0.55;
      if(sysCorona) sysCorona.material.opacity=1;
      break;
    case "cometa":
      msg="<strong>El cometa de "+SYS.name+"</strong> roza la órbita de "+p.name+(p.race?"; los "+p.race.name+" lo toman como presagio":"; su cola ilumina un mundo todavía sin vida")+".";
      if(SYS.comet) SYS.comet.speed*=1.8;
      break;
    case "meteoros":
      msg="<strong>Lluvia de meteoros en "+p.name+".</strong> El cinturón de asteroides suelta una salva que ilumina sus noches.";
      p.pop*=0.995; sysFlashV=0.3;
      break;
    case "senal":
      msg="<strong>Señal alienígena.</strong> "+p.name+" capta un patrón imposible de ignorar; su ciencia da un salto.";
      p.tech=clamp(p.tech+0.05,0,10);
      if(q&&q!==p&&spaceStageIndex(p)>=0&&spaceStageIndex(q)>=0){
        var relSig=interRelation(p,q,true);
        relSig.signal=true;
      }
      break;
    case "aurora":
      msg="<strong>Aurora cósmica.</strong> Una tormenta de partículas pinta todos los cielos del sistema a la vez.";
      SYS.planets.forEach(function(x){ x.happiness=clamp(x.happiness+0.05,0.05,1); });
      break;
    case "edad-dorada":
      msg="<strong>Edad dorada en "+p.name+".</strong> Arte, ciencia y cosechas florecen; los "+p.race.name+" prosperan.";
      p.happiness=clamp(p.happiness+0.12,0.05,1); p.tech=clamp(p.tech+0.05,0,10); p.pop*=1.015;
      break;
    case "plaga":
      msg="<strong>Plaga espacial en "+p.name+".</strong> Un patógeno llegado en un carguero pone a prueba a sus médicos.";
      p.pop*=0.94; p.happiness=clamp(p.happiness-0.14,0.05,1);
      break;
    case "guerra":
      if(q&&q!==p&&typeof invasionCapability==="function"&&
         (invasionCapability(p)>=24||invasionCapability(q)>=24)){
        var relWar=interRelation(p,q,true);
        relWar.contact=true; relWar.signal=true;
        if(!relWar.war) declareInterWar(p,q,relWar,
          "las flotas se cruzan entre órbitas y empieza el bloqueo");
        msg="<strong>Guerra interplanetaria:</strong> los "+p.race.name+" de "+p.name+
          " contra los "+q.race.name+" de "+q.name+
          ". Fragatas, bloqueos y saqueos decidirán la superioridad.";
        sysFlashV=0.4;
      }else if(q&&q!==p){
        msg="<strong>Tensión entre especies:</strong> los "+p.race.name+" y los "+
          q.race.name+" se amenazan por radio, pero aún no tienen naves para hacerse daño.";
        var relTen=interRelation(p,q,true);
        relTen.score=clamp(relTen.score-12,-100,100);
      }else{
        msg="<strong>Tensión orbital en "+p.name+".</strong> Facciones rivales se disputan sus lunas.";
        p.happiness=clamp(p.happiness-0.07,0.05,1);
      }
      break;
    case "colonizacion":{
      var empty=SYS.planets.filter(function(x){ return !x.race&&!x.isHome&&!x.cfg.gas&&x.hab>0.42; });
      var advanced=SYS.planets.filter(function(x){
        return x.race&&spaceProgram(x).ships>=1&&spaceProgram(x).stations>=1;
      });
      if(empty.length&&advanced.length){
        var target=empty[Math.floor(rng()*empty.length)],
            origin=advanced[Math.floor(rng()*advanced.length)];
        var jointAlly=null;
        interPairs().forEach(function(pair){
          if(pair.indexOf(origin)<0) return;
          var other=pair[0]===origin?pair[1]:pair[0];
          var relJ=interRelation(pair[0],pair[1],false);
          if(relJ&&relJ.alliance&&spaceProgram(other).ships>=1) jointAlly=other;
        });
        msg=colonizePlanet(origin,target,jointAlly);
      }else if(p.race&&spaceStageIndex(p)>=1){
        msg="<strong>Sonda exploradora.</strong> "+p.name+" cartografía el cinturón de asteroides en busca de metales raros; aún no tiene una estación y naves interplanetarias terminadas para colonizar.";
        p.tech=clamp(p.tech+0.03,0,10);
      }else{
        msg="<strong>El cielo espera.</strong> Ninguna especie ha construido todavía lo necesario para salir de su mundo: primero cohetes y satélites, después una estación terminada y naves fabricadas en su astillero.";
      }
      break;
    }
    case "primer-contacto":
      if(!msg)
        msg="<strong>Señal sin respuesta.</strong> "+p.name+
          " escucha el cosmos, pero ninguna otra especie ha alcanzado aún el nivel para responder.";
      break;
    case "supernova":
      msg="<strong>Supernova lejana.</strong> Una estrella muere a años luz; su luz baña el sistema y su onda de choque llegará en siglos.";
      sysFlashV=1; startSysShock(0,0,0,0xffc98a);
      SYS.planets.forEach(function(x){ if(x.race) x.tech=clamp(x.tech+0.02,0,10); });
      break;
    case "cuasar":
      msg="<strong>Erupción del cuásar.</strong> Su chorro relativista barre el cielo"+(p.race?"; los astrónomos de "+p.name+" no duermen en semanas":" sobre mundos que aún no tienen ojos para verlo")+".";
      sysFlashV=0.7;
      break;
    case "pulsar":
      msg="<strong>Pulso del púlsar.</strong> Su haz barre el sistema como un faro"+(hasRace?" y sincroniza relojes en los mundos habitados":", cruzando órbitas todavía sin vida")+".";
      sysFlashV=0.45;
      break;
    case "migracion":
      if(p.race&&spaceStageIndex(p)>=4){
        msg="<strong>Flota migrante.</strong> Miles de naves de colonos salen de "+p.name+
          " buscando un hogar entre las estrellas.";
        p.pop*=0.995; p.happiness=clamp(p.happiness+0.03,0.05,1);
      }else{
        msg="<strong>Migración interna en "+p.name+".</strong> Caravanas enteras cruzan el planeta buscando tierras mejores.";
        p.happiness=clamp(p.happiness+0.02,0.05,1);
      }
      break;
    case "era-hielo":
      msg="<strong>Era de hielo en "+p.name+".</strong> Su órbita y un volcán gigante enfrían el planeta entero.";
      p.temp-=7; p.hab=clamp(p.hab-0.07,0.02,0.98); p.pop*=0.98;
      break;
    case "terraformacion":
      msg="<strong>Terraformación.</strong> Ingenieros de "+p.name+" siembran atmósferas y mares en un mundo vecino.";
      var dead=SYS.planets.filter(function(x){ return !x.race&&!x.isHome&&x.hab<0.6; })[0];
      if(dead){ dead.hab=clamp(dead.hab+0.16,0.02,0.98); dead.temp+=Math.round((18-dead.temp)*0.25); }
      p.tech=clamp(p.tech+0.025,0,10);
      break;
    default:
      if(!msg) msg="<strong>Evento galáctico</strong> en "+p.name+".";
  }
  sysLog(msg);
  var majorKind=["supernova","guerra","colonizacion","primer-contacto","edad-dorada",
    "invasion","asesinato","secuestro","federacion","coalicion"].indexOf(kind)>=0;
  if(viewMode==="system"){
    sysBanner(msg,majorKind?"importante":"ambiente");
    renderSystemUI();
    if(majorKind){ sfx.era(); vibrate(18); }
  }else if(majorKind){
    /* Noticias del sistema mientras das vida a un planeta */
    toast("✦ "+msg.replace(/<[^>]+>/g,""));
  }
}
function startSysShock(x,y,z,color){
  if(!sysScene||typeof THREE==="undefined") return;
  if(sysShock){ sysScene.remove(sysShock.mesh); sysShock.mesh.geometry.dispose(); sysShock.mesh.material.dispose(); }
  var mesh=new THREE.Mesh(new THREE.SphereGeometry(1,40,26),
    new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:0.5,
      wireframe:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  mesh.position.set(x,y,z);
  sysScene.add(mesh);
  sysShock={mesh:mesh,r:1};
}

/* ---------- Simulación del sistema: nunca se detiene ----------
   Estés en la superficie de un planeta o mirando el sistema, todos
   los mundos siguen: órbitas, razas que avanzan de tecnología, tus
   planetas guardados acumulando años que se materializan al volver,
   y eventos galácticos que llegan como noticias. */
function tickSystemBackground(dt){
  if(!SYS||dt<=0) return;
  SYS.year+=dt/46;
  var current=currentSysPlanet();
  SYS.planets.forEach(function(p){
    p.angle+=dt*p.speed;
    p.rot+=dt*p.rotSpeed;
    if(p===current) return; /* tu planeta se simula de verdad, en vivo */
    if(p.visited){
      p.bgSeconds+=dt; p.bgYears+=dt/42;
      if(p.lifeStarted){
        /* Su ficha también respira: verde y población visibles crecen */
        p.vegPct=clamp(p.vegPct+dt*0.00018*(0.4+p.hab),0,0.92);
        if(p.surfacePop>0)
          p.surfacePop*=1+dt*0.00045*(0.4+p.happiness);
      }
    }
    if(!p.isHome&&p.lifeStarted&&!p.race&&p.emergeAt!==null&&
       p.emergeAt!==undefined&&SYS.year>=p.emergeAt){
      emergeAutonomousRace(p);
    }
    if(p.race){
      var rate=0.00042*(0.5+p.happiness)*(p.race.trait==="científicos"?1.45:1)*
        ((p.dna&&p.dna.planetPace)?p.dna.planetPace:1)*
        (p.lifeSource==="chispa"?1.18:1)*
        (p.evoBonus||1)*(p.shockTimer>0?0.55:1);
      var highTechDrag=p.tech>9?0.16:p.tech>8?0.34:p.tech>6.5?0.58:1;
      p.tech=clamp(p.tech+dt*rate*(1.05-p.tech/12)*highTechDrag,0,10);
      var cap=Math.pow(10,7.4+p.tech*0.42);
      p.pop+=p.pop*dt*0.00045*(0.4+p.happiness)*(p.evoBonus||1)*(1-p.pop/cap);
      p.happiness=clamp(p.happiness+
        (0.66+(p.allyHappiness||0)-p.happiness)*dt*0.004+
        (Math.random()-0.5)*dt*0.002,0.08,0.98);
      p.military=clamp(p.military+dt*(p.race.trait==="belicosos"?0.05:0.015)*p.tech,0,400);
      var lvl=Math.floor(clamp(p.tech,0,10));
      if(lvl>p.lastTechLevel){
        p.lastTechLevel=lvl;
        sysLog("Los <strong>"+p.race.name+"</strong> de <strong>"+p.name+
          "</strong> alcanzan la era: "+SYS_TECH[lvl]+".");
        var nowMs=performance.now();
        if(viewMode!=="system"&&nowMs-sysMilestoneAt>24000){
          sysMilestoneAt=nowMs;
          toast("✦ En "+p.name+", los "+p.race.name+" alcanzan: "+SYS_TECH[lvl]);
        }
      }
    }
  });
  interTick(dt);
  if(typeof tickDivineProgram==="function") tickDivineProgram(dt);
  if(SYS.comet){
    var cm=SYS.comet;
    cm.angle+=dt*cm.speed*(1.6/(1+Math.abs(Math.sin(cm.angle))));
  }
  sysEventTimer-=dt;
  if(sysEventTimer<=0){
    sysEventTimer=55+Math.random()*50;
    triggerGalacticEvent();
  }
  if(viewMode==="system"){
    sysUiTimer-=dt;
    if(sysUiTimer<=0){ sysUiTimer=2.4; renderSystemUI(true); }
  }
}

/* ---------- Render del sistema ---------- */
function renderSystem(dtRaw){
  if(!SYS) generateSystem();
  if(!three.ready) return;
  if(!buildSysScene()) return;
  var dt=paused?0:dtRaw*(started?speedMult:1);
  sysTime+=dt;
  processSysTexQueue(dtRaw);
  var tmp={x:0,y:0,z:0};
  sysMeshes.forEach(function(m){
    var p=m.planet;
    sysOrbitPos(p,p.angle,tmp);
    m.pos.set(tmp.x,tmp.y,tmp.z);
    m.holder.position.copy(m.pos);
    m.mesh.rotation.y=p.rot;
    if(m.clouds) m.clouds.rotation.y=p.rot*1.14+sysTime*0.008;
    m.orbitLine.material.opacity=p.id===sysSel?0.82:p.lane===SYS.habitableLane?0.42:0.24;
    m.orbitLine.material.color.setHex(p.id===sysSel?0xffb02e:
      p.lane===SYS.habitableLane?0x2ee6b8:0x7e96e8);
    if(m.companion){
      var ca=sysTime*0.9+p.id;
      m.companion.position.set(Math.cos(ca)*p.radius*1.78,Math.sin(ca*0.7)*p.radius*0.32,Math.sin(ca)*p.radius*1.78);
      m.companion.rotation.y=-p.rot*0.8;
      m.mesh.position.set(-Math.cos(ca)*p.radius*0.42,0,-Math.sin(ca)*p.radius*0.42);
    }
    m.moons.forEach(function(moon){
      moon.angle+=dt*moon.speed;
      moon.mesh.position.set(Math.cos(moon.angle)*moon.dist,
        Math.sin(moon.angle)*Math.sin(moon.incl)*moon.dist,
        Math.sin(moon.angle)*Math.cos(moon.incl)*moon.dist);
      moon.mesh.rotation.y+=dt*0.4;
    });
  });
  if(sysStarMesh){
    if(sysStarMesh.binary){
      var ba=sysTime*0.16;
      sysStarMesh.binary[0].holder.position.set(Math.cos(ba)*2.5,0,Math.sin(ba)*2.5);
      sysStarMesh.binary[1].holder.position.set(-Math.cos(ba)*2.5,0,-Math.sin(ba)*2.5);
      sysStarMesh.binary.forEach(function(s){ s.mesh.rotation.y+=dt*0.05; });
    }else if(sysStarMesh.mesh){
      sysStarMesh.mesh.rotation.y+=dt*0.03;
    }
    var pulse=1+Math.sin(sysTime*2.1)*0.025+sysFlashV*0.35;
    if(sysCorona) sysCorona.scale.set(SYS.star.r*6.4*pulse,SYS.star.r*6.4*pulse,1);
  }
  if(sysBelt) sysBelt.rotation.y+=dt*0.008;
  sysFar.forEach(function(f){
    if(!f.obj||!f.obj.userData) return;
    if(f.obj.userData.beams) f.obj.userData.beams.rotation.y+=dt*2.6;
    if(f.obj.userData.disc) f.obj.userData.disc.rotation.z+=dt*0.5;
    if(f.obj.userData.pulse){
      var s=1+Math.sin(sysTime*3.2)*0.1+sysFlashV*0.8;
      f.obj.userData.pulse.scale.set(f.data.scale*0.6*s,f.data.scale*0.6*s,1);
    }
    if(f.kind==="campo") f.obj.rotation.y+=dt*0.0012;
  });
  /* Cometa en órbita excéntrica con cola que apunta lejos del sol */
  if(sysComet&&SYS.comet){
    var cm=SYS.comet;
    var cr=cm.a*(1-cm.e*cm.e)/(1+cm.e*Math.cos(cm.angle));
    var cx=Math.cos(cm.angle)*cr, cz=Math.sin(cm.angle)*cr;
    var cy=cz*Math.sin(cm.incl); cz*=Math.cos(cm.incl);
    var cn=Math.cos(cm.node||0), sn=Math.sin(cm.node||0);
    var rx=cx*cn+cz*sn, rz=-cx*sn+cz*cn; cx=rx; cz=rz;
    sysComet.grp.position.set(cx,cy,cz);
    var nearSun=clamp(1-cr/(cm.a*1.5),0.15,1);
    sysComet.head.scale.set(0.8+nearSun*1.7,0.8+nearSun*1.7,1);
    sysComet.history.unshift({x:cx,y:cy,z:cz});
    if(sysComet.history.length>26) sysComet.history.pop();
    var tp=sysComet.tail.geometry.attributes.position;
    for(var ti=0;ti<26;ti++){
      var hp=sysComet.history[Math.min(ti,sysComet.history.length-1)]||{x:cx,y:cy,z:cz};
      var away=ti*0.16*nearSun, len=Math.max(1,Math.hypot(hp.x,hp.y,hp.z));
      tp.setXYZ(ti,hp.x+hp.x/len*away,hp.y+hp.y/len*away+ti*0.02,hp.z+hp.z/len*away);
    }
    tp.needsUpdate=true;
  }
  /* Satélites, estaciones, rutas, fragatas y naves galácticas */
  updateSpaceLayer(dt);
  if(sysShock){
    sysShock.r+=dtRaw*26;
    sysShock.mesh.scale.set(sysShock.r,sysShock.r,sysShock.r);
    sysShock.mesh.material.opacity=clamp(0.5-sysShock.r/130,0,0.5);
    if(sysShock.r>130){
      sysScene.remove(sysShock.mesh);
      sysShock.mesh.geometry.dispose(); sysShock.mesh.material.dispose();
      sysShock=null;
    }
  }
  if(sysFlashV>0){
    sysFlashV=Math.max(0,sysFlashV-dtRaw*0.55);
    var flashEl=$("sysFlash");
    if(flashEl) flashEl.style.opacity=(sysFlashV*0.75).toFixed(3);
  }
  if(sysBannerUntil&&performance.now()>sysBannerUntil){
    $("sysBanner").hidden=true; sysBannerUntil=0;
  }
  /* Tu planeta sigue vivo tras el cristal: su foto orbital se
     refresca sola mientras lo miras desde el sistema. */
  sysSnapshotTimer-=dtRaw;
  if(sysSnapshotTimer<=0){
    sysSnapshotTimer=6;
    var curP=currentSysPlanet();
    if(curP&&started) capturePlanetTexture(curP);
  }
  /* Cámara orbital: el centro se desplaza al rectángulo libre que deja
     el menú, para que el sistema no quede tapado por los paneles. */
  if(autoRotate&&!sysDrag&&!sysPinch&&!SETTINGS.reduceMotion) sysAz+=dtRaw*0.016;
  var stageW=stage.clientWidth||960, stageH=stage.clientHeight||540;
  var insets=sysFreeInsets();
  if(sysAutoFit&&!sysFollow){
    var fitSignature=stageW+"x"+stageH+"|"+Math.round(insets.left)+","+
      Math.round(insets.right)+","+Math.round(insets.top)+","+Math.round(insets.bottom)+
      "|"+sysViewName+"|"+sysEl.toFixed(2);
    if(fitSignature!==sysFitSignature){
      sysFitSignature=fitSignature;
      sysDistT=sysOverviewDist();
    }
  }
  var targetPos=sysFollow&&sysMeshes[sysSel]?sysMeshes[sysSel].pos:null;
  var tx=targetPos?targetPos.x:0, ty=targetPos?targetPos.y:0, tz=targetPos?targetPos.z:0;
  var k=1-Math.exp(-dtRaw*5);
  sysTarget.x+=(tx-sysTarget.x)*k; sysTarget.y+=(ty-sysTarget.y)*k; sysTarget.z+=(tz-sysTarget.z)*k;
  sysDist+=(sysDistT-sysDist)*(1-Math.exp(-dtRaw*sysZoomRate));
  sysZoomRate+=(7-sysZoomRate)*(1-Math.exp(-dtRaw*0.55));
  var ce=Math.cos(sysEl), se=Math.sin(sysEl);
  sysCam.position.set(
    sysTarget.x+Math.cos(sysAz)*ce*sysDist,
    sysTarget.y+se*sysDist,
    sysTarget.z+Math.sin(sysAz)*ce*sysDist);
  sysCam.lookAt(sysTarget.x,sysTarget.y,sysTarget.z);
  sysCam.aspect=stageW/Math.max(1,stageH);
  var desiredX=(insets.left+(stageW-insets.right))/2;
  var desiredY=(insets.top+(stageH-insets.bottom))/2;
  var offsetX=desiredX-stageW/2, offsetY=desiredY-stageH/2;
  if(Math.abs(offsetX)>1||Math.abs(offsetY)>1)
    sysCam.setViewOffset(stageW,stageH,-offsetX,-offsetY,stageW,stageH);
  else if(sysCam.view&&sysCam.view.enabled) sysCam.clearViewOffset();
  else sysCam.updateProjectionMatrix();
  three.renderer.render(sysScene,sysCam);
  updateSysLabels();
}

/* ---------- Entrada en la vista del sistema ---------- */
function sysPick(px,py,w,h){
  if(!sysScene||!sysCam) return -1;
  var ray=new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((px/w)*2-1,-(py/h)*2+1),sysCam);
  var meshes=[];
  sysMeshes.forEach(function(m){ meshes.push(m.mesh); if(m.companion) meshes.push(m.companion); });
  var hits=ray.intersectObjects(meshes);
  if(hits.length) return hits[0].object.userData.planetIndex;
  /* Toque cercano: el planeta cuya etiqueta cae bajo el dedo */
  var best=-1,bestD=56;
  var v=new THREE.Vector3();
  sysMeshes.forEach(function(m,i){
    v.copy(m.pos).project(sysCam);
    if(v.z>1) return;
    var sx=(v.x*0.5+0.5)*w, sy=(-v.y*0.5+0.5)*h;
    var d=Math.hypot(sx-px,sy-py);
    if(d<bestD){ bestD=d; best=i; }
  });
  return best;
}
function sysPointerDown(e){
  if(e.target.closest("button,input,.sys-card,.sys-planets,.sys-selected,.sys-drawer,.sys-detail,.sys-top,.zoom-ctl,.overlay")) return;
  if(sysMenuOpen) setSysMenuOpen(false);
  ensureAudio();
  try{ stage.setPointerCapture(e.pointerId); }catch(err){}
  var p=stagePoint(e);
  sysPointers.set(e.pointerId,{x:p.x,y:p.y});
  if(sysPointers.size===2){
    var pts=Array.from(sysPointers.values());
    sysPinch={dist:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),camDist:sysDistT,
      midX:(pts[0].x+pts[1].x)/2,midY:(pts[0].y+pts[1].y)/2,az:sysAz,el:sysEl};
    sysDrag=null;
  }else{
    sysDrag={x:p.x,y:p.y,az:sysAz,el:sysEl,moved:false,startT:performance.now()};
  }
  e.preventDefault();
}
function sysPointerMove(e){
  var p=stagePoint(e);
  if(sysPointers.has(e.pointerId)) sysPointers.set(e.pointerId,{x:p.x,y:p.y});
  if(sysPinch&&sysPointers.size>=2){
    var pts=Array.from(sysPointers.values());
    var dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
    var ratio=dist/Math.max(20,sysPinch.dist);
    var desiredSys=sysPinch.camDist/Math.pow(ratio,SETTINGS.zoomSens);
    if(sysFollow&&SYS&&desiredSys<sysDescendDist(SYS.planets[sysSel])*0.86){
      var target=SYS.planets[sysSel];
      sysPinch=null; sysPointers.clear(); sysDrag=null;
      visitSysPlanet(target,{fromZoom:true});
      return;
    }
    sysAutoFit=false;
    sysDistT=clamp(desiredSys,4.5,150);
    if(sysFollow&&sysDistT>52){
      sysFollow=false; sysViewName="sistema";
      updateSysLiveText(); syncSysViewButtons();
    }
    var midX=(pts[0].x+pts[1].x)/2, midY=(pts[0].y+pts[1].y)/2;
    sysAz=sysPinch.az-(midX-sysPinch.midX)*0.005*SETTINGS.rotateSens;
    sysEl=clamp(sysPinch.el+(midY-sysPinch.midY)*0.005*SETTINGS.rotateSens,-1.35,1.45);
    return;
  }
  if(sysDrag&&sysPointers.has(e.pointerId)){
    var dx=p.x-sysDrag.x, dy=p.y-sysDrag.y;
    if(Math.abs(dx)+Math.abs(dy)>5){ sysDrag.moved=true; sysAutoFit=false; }
    sysAz=sysDrag.az-dx*0.0052*SETTINGS.rotateSens*(SETTINGS.invertRotate?-1:1);
    sysEl=clamp(sysDrag.el+dy*0.0052*SETTINGS.rotateSens,-1.35,1.45);
  }
}
function sysPointerUp(e){
  sysPointers.delete(e.pointerId);
  if(sysPointers.size<2) sysPinch=null;
  if(sysPointers.size===0){
    if(sysDrag&&e.type==="pointerup"&&!sysDrag.moved&&performance.now()-sysDrag.startT<450){
      var p=stagePoint(e);
      var idx=sysPick(p.x,p.y,p.w,p.h);
      var now=performance.now();
      var doubleTap=now-sysLastTap.t<380&&Math.hypot(p.x-sysLastTap.x,p.y-sysLastTap.y)<52;
      if(idx>=0){
        selectSysPlanet(idx,doubleTap);
        if(doubleTap) sysLastTap={t:0,x:0,y:0};
        else sysLastTap={t:now,x:p.x,y:p.y};
      }
    }
    sysDrag=null;
  }
}
function sysWheel(e){
  if(e.target.closest(".sys-card,.sys-drawer,.sys-detail,.sys-selected,.sys-top,.sys-planets,.overlay")) return;
  e.preventDefault();
  var delta=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?420:1);
  var factor=Math.exp(clamp(delta,-240,240)*0.0013*SETTINGS.zoomSens);
  /* Acercar el zoom sobre el planeta seguido baja a su superficie */
  if(factor<1&&sysFollow&&SYS&&sysDistT<=sysDescendDist(SYS.planets[sysSel])+0.05){
    visitSysPlanet(SYS.planets[sysSel],{fromZoom:true});
    return;
  }
  sysAutoFit=false;
  sysDistT=clamp(sysDistT*factor,4.5,150);
  if(sysFollow&&sysDistT>52){
    sysFollow=false; sysViewName="sistema";
    updateSysLiveText(); syncSysViewButtons();
  }
}

/* ---------- Mundos persistentes: cada planeta guarda su estado ----------
   Bajar a un planeta ya no destruye el anterior: su terreno, especies,
   naciones, ciudades e historia quedan guardados en su ficha del
   sistema y siguen evolucionando solos mientras das vida a otro.
   Al volver, el tiempo que pasó se materializa: años, generaciones,
   población, tecnología y verde que avanzaron sin ti. */
function currentSysPlanet(){
  if(!SYS||!currentSysPlanetId) return null;
  var parts=currentSysPlanetId.split(":");
  if(parts[0]!==SYS.seed) return null;
  return SYS.planets[parseInt(parts[1],10)]||null;
}
function freshWorldArrays(){
  height=new Float32Array(GN); moist=new Float32Array(GN); veg=new Float32Array(GN);
  fert=new Float32Array(GN); microbe=new Float32Array(GN); scorch=new Float32Array(GN);
  farm=new Float32Array(GN); tempAnom=new Float32Array(GN); owner=new Int16Array(GN);
  cellSand=new Float32Array(GN); cellSnow=new Float32Array(GN); snowCover=new Float32Array(GN);
  cellR=new Uint8Array(GN); cellG=new Uint8Array(GN); cellB=new Uint8Array(GN);
  if(typeof manualWater!=="undefined") manualWater=new Uint8Array(GN);
}
function captureWorldState(){
  return {
    height:height,moist:moist,veg:veg,fert:fert,microbe:microbe,scorch:scorch,
    farm:farm,tempAnom:tempAnom,owner:owner,cellSand:cellSand,cellSnow:cellSnow,
    snowCover:snowCover,cellR:cellR,cellG:cellG,cellB:cellB,
    manualWater:typeof manualWaterSnapshot==="function"?manualWaterSnapshot():[],
    worldType:worldType,worldSeed:worldSeed,worldPalette:worldPalette,
    time:time,yearFloat:yearFloat,faith:faith,era:era,seaLevel:seaLevel,
    globalTemp:globalTemp,rainfall:rainfall,sunLon:sunLon,
    daySpeedMult:daySpeedMult,bordersVisible:bordersVisible,
    launched:launched,satelliteCount:satelliteCount,
    eclipseUntil:eclipseUntil,auroraUntil:auroraUntil,
    climate:climate,activeEvent:activeEvent,
    animals:animals,humans:humans,cities:cities,tribes:tribes,storms:storms,
    fires:fires,particles:particles,meteors:meteors,waves:waves,bolts:bolts,
    rockets:rockets,vehicles:vehicles,weatherSystems:weatherSystems,
    pendingMeteors:pendingMeteors,relations:relations,relationMeta:relationMeta,
    battleSites:battleSites,tornadoes:tornadoes,
    speciesEvo:speciesEvo,speciesMods:speciesMods,flags:flags,faithEconomy:ensureFaithEconomy(),
    objectivesDone:objectives.map(function(o){ return o.done; }),
    chronicleHTML:chronicleEl.innerHTML,
    featuredAgent:featuredAgent,nextAgentId:nextAgentId,
    lifeState:typeof lifeCaptureState==="function"?lifeCaptureState():null,
    usedTribeNames:usedTribeNames,usedCityNames:usedCityNames,
    timers:Object.assign({},timers),
    trafficAccidents:trafficAccidents,lastAccidentAt:lastAccidentAt,
    lifeStarted:lifeStarted,lifeSource:lifeSource,creatureDNA:creatureDNA,
    yaw:yaw,pitch:pitch,camDist:camDist,started:started
  };
}
function refreshWorldUI(){
  syncPlanetControls();
  textureDirty=true; textureUrgent=true; terrainDirty=true; buildingsDirty=true;
  timers.geo=0; timers.trees=0; timers.buildings=0;
  computeStats(true); updateHud();
  renderObjectives(); renderNations(); renderEvolution();
  var bb=$("bordersBtn");
  if(bb) bb.setAttribute("aria-checked",bordersVisible?"true":"false");
  document.querySelectorAll("[data-day]").forEach(function(b){
    b.setAttribute("aria-pressed",parseFloat(b.dataset.day)===daySpeedMult?"true":"false");
  });
  if(three.ready){ updateTerrainGeometry(); rebuildSettlements(); refreshTrees(); }
  drawMinimap();
}
function sanitizeChronicleHTML(html){
  var tpl=document.createElement("template");
  tpl.innerHTML=String(html||"");
  var out=document.createElement("ul");
  tpl.content.querySelectorAll("li").forEach(function(li){
    var clean=document.createElement("li");
    if(li.className==="major") clean.className="major";
    li.querySelectorAll("span").forEach(function(span){
      var cleanSpan=document.createElement("span");
      if(span.className==="when") cleanSpan.className="when";
      cleanSpan.textContent=span.textContent;
      clean.appendChild(cleanSpan);
    });
    if(!clean.children.length) clean.textContent=li.textContent;
    out.appendChild(clean);
  });
  return out.innerHTML;
}
function restoreWorldState(st){
  height=st.height; moist=st.moist; veg=st.veg; fert=st.fert; microbe=st.microbe;
  scorch=st.scorch; farm=st.farm; tempAnom=st.tempAnom; owner=st.owner;
  cellSand=st.cellSand; cellSnow=st.cellSnow; snowCover=st.snowCover;
  cellR=st.cellR; cellG=st.cellG; cellB=st.cellB;
  if(typeof manualWaterRestore==="function")
    manualWaterRestore(st.manualWater||[]);
  worldType=st.worldType; worldSeed=st.worldSeed; worldPalette=st.worldPalette;
  time=st.time; yearFloat=st.yearFloat; faith=st.faith; era=st.era;
  seaLevel=st.seaLevel; globalTemp=st.globalTemp; rainfall=st.rainfall;
  sunLon=st.sunLon; daySpeedMult=st.daySpeedMult; bordersVisible=st.bordersVisible;
  launched=st.launched; satelliteCount=st.satelliteCount;
  eclipseUntil=st.eclipseUntil; auroraUntil=st.auroraUntil;
  climate=st.climate; activeEvent=st.activeEvent;
  animals=st.animals; humans=st.humans; cities=st.cities; tribes=st.tribes;
  storms=st.storms; fires=st.fires; particles=st.particles; meteors=st.meteors;
  waves=st.waves; bolts=st.bolts; rockets=st.rockets; vehicles=st.vehicles;
  weatherSystems=st.weatherSystems; pendingMeteors=st.pendingMeteors;
  relations=st.relations; relationMeta=st.relationMeta;
  battleSites=st.battleSites; tornadoes=st.tornadoes;
  speciesEvo=st.speciesEvo; speciesMods=st.speciesMods; flags=st.flags;
  faithEconomy=st.faithEconomy||defaultFaithEconomy(); ensureFaithEconomy();
  faithEconomySignature="";
  objectives.forEach(function(o,i){ o.done=!!st.objectivesDone[i]; });
  chronicleEl.innerHTML=sanitizeChronicleHTML(st.chronicleHTML);
  featuredAgent=st.featuredAgent; nextAgentId=st.nextAgentId;
  if(typeof lifeRestoreState==="function") lifeRestoreState(st.lifeState);
  usedTribeNames=st.usedTribeNames; usedCityNames=st.usedCityNames;
  Object.assign(timers,st.timers);
  trafficAccidents=st.trafficAccidents; lastAccidentAt=st.lastAccidentAt;
  lifeStarted=!!st.lifeStarted; lifeSource=st.lifeSource||"";
  creatureDNA=st.creatureDNA||creatureDNAFor(worldSeed,worldType);
  yaw=st.yaw; pitch=st.pitch; camDist=st.camDist; camTargetDist=st.camDist;
  started=st.started;
  if(typeof markRiversDirty==="function") markRiversDirty();
  painting=false; dragState=null; pinchState=null; pointers.clear();
  inertiaYaw=0; inertiaPitch=0; hoverPoint=null;
  if(three.ready) three.focusAnim=null;
  document.body.classList.toggle("started",started);
  if(started) overlay.hidden=true;
  refreshWorldUI();
}
/* La ficha del sistema refleja el mundo real: población visible,
   ciudades, tecnología y verde, para verlo evolucionar desde fuera. */
function emergeRace(p){
  if(!SYS||!p||p.race||!p.lifeStarted) return;
  var rng=sysRngFrom(SYS.seed+"|raza|"+p.name);
  var usedForms={},usedGovs={};
  SYS.planets.forEach(function(q){
    if(q!==p&&q.race){ usedForms[q.race.form]=true; usedGovs[q.race.gov]=true; }
  });
  var compatible=(SYS_RACE_FORMS_BY_TYPE[p.type]||[]).slice();
  if(p.dna&&compatible.indexOf(p.dna.form)>=0){
    compatible.splice(compatible.indexOf(p.dna.form),1);
    compatible.unshift(p.dna.form);
  }
  var formName=compatible.filter(function(f){return !usedForms[f];})[0]||
    SYS_RACE_FORMS.map(function(f){return f.form;})
      .filter(function(f){return !usedForms[f];})[0]||
    (p.dna?p.dna.form:"Humanoides");
  var form=SYS_RACE_FORMS.filter(function(f){return f.form===formName;})[0]||SYS_RACE_FORMS[0];
  var gov=sysShuffle(rng,SYS_GOVS.filter(function(g){return !usedGovs[g];}))[0]||SYS_GOVS[0];
  var trait=SYS_TRAITS[Math.floor(rng()*SYS_TRAITS.length)];
  var trait2=SYS_TRAITS[Math.floor(rng()*SYS_TRAITS.length)];
  if(trait2===trait) trait2=SYS_TRAITS[(SYS_TRAITS.indexOf(trait)+5)%SYS_TRAITS.length];
  p.race={
    name:(tribes.length?tribes[0].name:(p.dna?p.dna.familyName:p.name)),
    form:form.form,desc:form.desc,gov:gov,trait:trait,trait2:trait2
  };
  p.spaceStageAnnounced=spaceStageIndex(p);
  ensureInter();
  SYS.rules=validateSystemRules(SYS);
  sysLog(p.isHome?
    "En <strong>"+p.name+"</strong>, tu único planeta, la vida que iniciaste ya tiene nombre: los <strong>"+
      p.race.name+"</strong> ("+p.race.form.toLowerCase()+").":
    "En <strong>"+p.name+"</strong> la vida autónoma ya tiene nombre: los <strong>"+
      p.race.name+"</strong>. Obsérvalos sin interferir.");
}
function syncPlanetRecord(p){
  if(!p) return;
  if(lifeStarted){
    p.lifeStarted=true;
    if(p.isHome||!p.lifeSource) p.lifeSource=lifeSource;
    p.dna=creatureDNA;
  }
  if(!p.lifeStarted){ p.pop=0; p.tech=0; p.military=0; p.race=null; }
  p.surfacePop=stats.pop; p.surfaceTech=stats.maxTech;
  p.citiesCount=cities.length; p.animalsCount=animals.length;
  p.vegPct=stats.vegPct; p.microbePct=stats.microbePct; p.eraName=ERAS[era];
  p.water=Math.round(clamp(1-stats.landPct,0,1)*100);
  if(stats.maxTech>0) p.tech=clamp(Math.max(p.tech,stats.maxTech/10),0,10);
  if(stats.pop>p.pop) p.pop=stats.pop;
  if(cities.length){
    var happy=0; cities.forEach(function(c){ happy+=c.happiness; });
    p.happiness=clamp(happy/cities.length,0.05,0.98);
  }
  p.lastTechLevel=Math.floor(clamp(p.tech,0,10));
  if(p.isHome){
    var eco=ensureFaithEconomy();
    p.faith=faith; p.faithRate=faithIncomePerSecond();
    p.faithInvested=eco.invested; p.sanctuary=eco.sanctuary;
    p.megaStage=eco.megaStage; p.kardashev=kardashevScore();
    var milSync=0; tribes.forEach(function(t){milSync+=t.military||0;});
    p.military=Math.max(p.military||0,milSync);
  }else{
    p.faith=0; p.faithRate=0;
  }
  if(p.lifeStarted&&(tribes.length||stats.pop>0)) emergeRace(p);
  if(p.race&&typeof checkSpaceMilestones==="function") checkSpaceMilestones(p);
  if(SYS) SYS.rules=validateSystemRules(SYS);
}
/* Foto de la superficie real para verla tal cual desde el sistema */
function capturePlanetTexture(p){
  if(!p) return;
  if(!p.texCanvas){
    p.texCanvas=document.createElement("canvas");
    p.texCanvas.width=512; p.texCanvas.height=256;
  }
  var g=p.texCanvas.getContext("2d");
  g.imageSmoothingEnabled=true;
  g.drawImage(miniBase,0,0,512,256);
  updateSysPlanetTexture(p);
}
function saveCurrentPlanet(forcePaint){
  var p=currentSysPlanet();
  if(!p) return null;
  if(forcePaint&&textureDirty){ paintTexture(); textureDirty=false; textureUrgent=false; }
  computeStats(true);
  p.state=captureWorldState();
  p.visited=true;
  if(!p.isHome) p.observed=true;
  syncPlanetRecord(p);
  capturePlanetTexture(p);
  return p;
}
/* El tiempo que el planeta vivió sin ti se hace real al volver */
function materializeBackground(p){
  var years=p.bgYears||0, secs=p.bgSeconds||0;
  p.bgYears=0; p.bgSeconds=0;
  if(years<0.03) return null;
  yearFloat+=years; time+=secs;
  sunLon=wrapLon(sunLon-secs*daySpeedMult*Math.PI*2/DAY_LENGTH);
  var k=clamp(years*0.045,0,0.85);
  var x,y,i,lat,temp;
  for(y=0;y<GH;y++){
    lat=cellLat(y);
    for(x=0;x<GW;x++){
      i=y*GW+x; temp=cellTemp(i,lat);
      if(isLand(i)){
        var cap=clamp(0.25+fert[i]*0.75,0,1)*(moist[i]<0.16?0.25:1);
        if(lifeStarted&&temp>1&&temp<38&&veg[i]<cap) veg[i]+=(cap-veg[i])*k*0.7;
        if(farm[i]>0.05) farm[i]+=(1-farm[i])*k*0.4;
        scorch[i]*=(1-k);
        if(globalTemp>4) snowCover[i]*=(1-k);
      }else{
        if(lifeStarted&&microbe[i]>0.02) microbe[i]+=(0.9-microbe[i])*k*0.6;
      }
      tempAnom[i]*=(1-k);
    }
  }
  /* Las tormentas y batallas de cuando te fuiste ya pasaron */
  storms=[]; fires=[]; tornadoes=[]; battleSites=[]; pendingMeteors=[];
  vehicles.forEach(function(v){ v.crashed=0; v.crashSpin=0; });
  var gens=lifeStarted?Math.floor(years/18):0;
  Object.keys(SPECIES).forEach(function(kind){
    var ev=speciesEvo[kind];
    if(ev){
      var kindGens=Math.floor(years/((creatureDNA&&creatureDNA.generationYears)?
        creatureDNA.generationYears[kind]:18));
      ev.gen+=kindGens;
      ev.points+=years*0.42*speciesPace(kind)*(p.evoBonus||1);
    }
  });
  function renewAgent(ent,isHuman){
    if(gens>0) ent.genes=inheritGenes(ent.genes,null);
    ent.gen+=gens;
    ent.age=isHuman?rand(16,44):rand(8,30);
    ent.energy=rand(68,94); ent.hunger=rand(12,42); ent.thirst=rand(8,38);
    ent.rest=rand(8,38); ent.social=rand(10,45);
    ent.xp=(ent.xp||0)+years*1.2;
    ent.level=clamp(1+Math.floor(ent.xp/60),1,12);
    ent.task=null; ent.targetLat=null; ent.targetLon=null; ent.timer=rand(0.2,1.4);
    /* Migraron un poco siguiendo comida, agua y clima */
    var nLat=clamp(ent.lat+rand(-0.10,0.10),-1.35,1.35);
    var nLon=wrapLon(ent.lon+rand(-0.10,0.10));
    var landThere=isLand(cellAt(nLat,nLon));
    if(ent.kind==="bird"||(ent.kind==="fish"&&!landThere)||
       (ent.kind!=="fish"&&landThere)){ ent.lat=nLat; ent.lon=nLon; }
    ent.homeLat=ent.lat; ent.homeLon=ent.lon;
  }
  animals.forEach(function(a){ renewAgent(a,false); });
  if(typeof lifeAdvanceBackground==="function"){
    /* Sin ti también se casan, nacen, envejecen, heredan negocios
       y dejan ancestros: no se resetean como personajes decorativos. */
    lifeAdvanceBackground(years);
  }else{
    humans.forEach(function(hu){ renewAgent(hu,true); });
  }
  /* El Primero es inmortal tambien en segundo plano: nunca se borra. */
  cities.forEach(function(c){
    var cap=900+c.tech*c.tech*2.4;
    c.pop=Math.min(cap*1.7,c.pop*Math.pow(1.012,years*(0.45+c.happiness*0.8)));
    c.tech=clamp(c.tech+years*(0.10+c.tech*0.002)*(0.6+c.happiness*0.6),0,100);
    c.age+=years;
    c.infra=clamp((c.infra||0.55)+years*0.005,0.12,1);
    c.prosperity=clamp((c.prosperity||0.45)+(0.66-(c.prosperity||0.45))*k,0.08,0.98);
    c.happiness=clamp(c.happiness+(0.68-c.happiness)*k*0.7,0.1,0.98);
    c.inventions=INVENTIONS.filter(function(inv){ return c.tech>=inv.tech; }).length;
    if(typeof ensureCityTerritory==="function"){
      ensureCityTerritory(c);
      c.territoryRadius=lerp(c.territoryRadius,c.territoryTarget,
        clamp(years*0.08,0,0.9));
      c.territoryLevel=cityTerritoryLevelFor(c.territoryRadius);
    }
    if(typeof ensureCityDefense==="function"&&
       typeof cityDefenseTarget==="function"){
      var def=ensureCityDefense(c), target=cityDefenseTarget(c);
      var advance=clamp(years*0.055,0,0.92);
      def.built+=(target-def.built)*advance;
      def.readiness+=(clamp(34+def.built*0.52,18,94)-def.readiness)*advance;
      def.stockpile=clamp(def.stockpile+
        (0.62-def.stockpile)*advance*0.7,0,1);
      def.damage*=1-advance;
    }
    c.project=null; c.projectProgress=0;
  });
  tribes.forEach(function(t){
    var agg=nationAggregates(t);
    t.treasury=(t.treasury||0)+years*(10+(t.prosperity||0.45)*30);
    t.prosperity=clamp((t.prosperity||0.45)+(0.64-(t.prosperity||0.45))*k,0.08,0.98);
    t.stability=clamp((t.stability||0.7)+(0.74-(t.stability||0.7))*k,0.08,0.98);
    t.warExhaustion=Math.max(0,(t.warExhaustion||0)-years*0.2);
    if(t.leader){
      t.leader.age+=Math.round(years);
      if(t.leader.age>80||years>28){ t.leader=null; ensureLeader(t); }
    }
    if(agg.cities>0) updateGovernment(t,agg);
  });
  /* Una ciudad nueva fundada mientras mirabas otro mundo */
  var founded=null;
  if(cities.length&&years>10&&humans.length>=10){
    var totalPop=0, mainCity=cities[0];
    cities.forEach(function(c){ totalPop+=c.pop; if(c.pop>mainCity.pop) mainCity=c; });
    if(totalPop>cities.length*1600){
      var spot=randomCellWhere(function(ci,clat,clon){
        if(!isLand(ci)||height[ci]-seaLevel>0.30||veg[ci]<0.28) return false;
        var t=cellTemp(ci,clat); if(t<2||t>36) return false;
        /* Nunca sobre la colonia del Destructor (mv-30) */
        if(typeof colonyBlocksFounding==="function"&&
           colonyBlocksFounding(clat,clon)) return false;
        var near=nearestCity(clat,clon,9);
        return near&&angDist(clat,clon,near.lat,near.lon)>0.30;
      });
      if(spot){
        founded=foundCity(spot.lat,spot.lon,mainCity.tribe,true);
        founded.pop=rand(180,520);
        founded.tech=clamp(mainCity.tech*0.62,2,98);
      }
    }
  }
  if(p.isHome){
    var bgFaith=Math.min(years*2.2,faithIncomePerSecond()*secs*0.35);
    if(typeof faithAnchorResonanceOnly==="function"&&
       faithAnchorResonanceOnly()&&
       !(typeof isCreative==="function"&&isCreative()))
      bgFaith=Math.min(bgFaith,Math.max(0,ANCHOR_RESONANCE_CAP-faith));
    gainFaith(bgFaith);
  }
  computeStats(true);
  var e=currentEra(); if(e>era) era=e;
  if(p.isHome) objectives.forEach(function(o){ if(!o.done&&o.check()) o.done=true; });
  timers.evo=0.2;
  refreshWorldUI();
  return {years:years,pop:stats.pop,cities:cities.length,
    tech:stats.maxTech,founded:founded?founded.name:null};
}
/* Al bajar a observar un mundo ajeno con vida autónoma (o una colonia
   de tu civilización) su superficie viene habitada tal cual es.
   Tú no la creaste ni puedes dirigirla: solo miras. */
function seedColonyCivilization(p){
  lifeStarted=true; lifeSource=p.lifeSource||"autonoma";
  if(p.dna) creatureDNA=p.dna;
  var x,y,i,lat;
  for(y=0;y<GH;y++){
    lat=cellLat(y);
    for(x=0;x<GW;x++){
      i=y*GW+x;
      if(isLand(i)){
        var t=cellTemp(i,lat);
        if(t>2&&t<36&&moist[i]>0.3) veg[i]=clamp(veg[i]+0.22,0,0.78);
      }else microbe[i]=clamp(microbe[i]+0.20,0,0.75);
    }
  }
  var fishSpot=randomCellWhere(function(ci){ return !isLand(ci)&&microbe[ci]>0.35; });
  if(fishSpot) foundGroup("fish",fishSpot,6);
  var herbSpot=randomCellWhere(function(ci,clat){
    return isLand(ci)&&veg[ci]>0.45&&height[ci]-seaLevel<0.35&&cellTemp(ci,clat)>2;
  });
  if(herbSpot) foundGroup("herb",herbSpot,6);
  var birdSpot=randomCellWhere(function(ci){ return isLand(ci)&&veg[ci]>0.4; });
  if(birdSpot) foundGroup("bird",birdSpot,4);
  if(!p.race){
    claimTerritory();
    computeStats(true);
    era=currentEra();
    textureDirty=true; terrainDirty=true; buildingsDirty=true;
    return;
  }
  var tribe=newTribe();
  tribe.name=p.race.name; usedTribeNames[tribe.name]=true;
  var trait=p.race.trait;
  if(trait==="belicosos") tribe.culture.aggression=0.82;
  if(trait==="pacifistas"){ tribe.culture.aggression=0.18; tribe.culture.cooperation=0.85; }
  if(trait==="científicos"||trait==="ingenieros natos") tribe.culture.wisdom=0.9;
  if(trait==="comerciantes") tribe.culture.trade=0.9;
  if(trait==="expansionistas") tribe.culture.curiosity=0.85;
  if(trait==="espirituales"){ tribe.culture.wisdom=0.75; tribe.culture.cooperation=0.7; }
  if(trait==="honorables"){ tribe.culture.cooperation=0.75; tribe.culture.aggression=0.45; }
  tribe.aggression=tribe.culture.aggression;
  tribe.treasury=220+p.tech*130;
  tribe.military=p.military||0;
  tribe.prosperity=clamp(p.happiness,0.2,0.95);
  var govMap={"República":"republica","Imperio":"imperio","Federación":"federacion",
    "Monarquía":"reino","Dictadura militar":"dictadura","Consejo de sabios":"consejo",
    "Confederación":"federacion","Teocracia":"reino","Colmena":"jefatura","Comuna libre":"republica"};
  tribe.gov=p.tech<1.2?"tribu":(govMap[p.race.gov]||"jefatura");
  var nCities=p.tech<2?0:p.tech<4.5?1:p.tech<7?2:3;
  var home=null;
  for(var ci2=0;ci2<nCities;ci2++){
    var spot=randomCellWhere(function(cj,clat,clon){
      if(!isLand(cj)||veg[cj]<0.3||height[cj]-seaLevel>0.30) return false;
      var tt=cellTemp(cj,clat); if(tt<2||tt>36) return false;
      var near=nearestCity(clat,clon,9);
      return !near||angDist(clat,clon,near.lat,near.lon)>0.34;
    });
    if(!spot) break;
    var city=foundCity(spot.lat,spot.lon,tribe.id,true);
    city.pop=clamp(p.pop/Math.max(4,nCities*8),150,12000)*rand(0.7,1.3);
    city.tech=clamp(p.tech*10+rand(-4,4),2,98);
    city.happiness=clamp(p.happiness,0.15,0.98);
    city.food=0.78;
    city.inventions=INVENTIONS.filter(function(inv){ return city.tech>=inv.tech; }).length;
    if(!home) home=spot;
  }
  if(!home) home=herbSpot||randomCellWhere(function(cj){ return isLand(cj); });
  if(home){
    for(var h=0;h<12;h++){
      var hu=spawnHuman(home.lat+rand(-0.05,0.05),home.lon+rand(-0.05,0.05),tribe.id);
      hu.homeLat=home.lat; hu.homeLon=home.lon;
    }
  }
  ensureLeader(tribe);
  /* Convivencia en superficie: el enclave de la especie aliada (o la
     población ocupada) vive aquí como su propia nación pacífica */
  if(p.enclaves&&p.enclaves.length){
    var enc=p.enclaves[0];
    var tribe2=newTribe();
    tribe2.name=enc.race; usedTribeNames[tribe2.name]=true;
    tribe2.culture.cooperation=0.85; tribe2.culture.trade=0.8;
    tribe2.culture.aggression=0.22; tribe2.aggression=0.22;
    tribe2.gov=p.tech<2?"tribu":"republica";
    tribe2.treasury=160+p.tech*60;
    tribe2.prosperity=clamp(p.happiness,0.25,0.9);
    var home2=home||herbSpot;
    if(home2){
      for(var h2=0;h2<9;h2++){
        var hu2=spawnHuman(clamp(home2.lat+rand(-0.09,0.09),-1.3,1.3),
          wrapLon(home2.lon+rand(-0.09,0.09)),tribe2.id);
        hu2.homeLat=home2.lat; hu2.homeLon=home2.lon;
      }
    }
    ensureLeader(tribe2);
    relations[relationKey(tribe.id,tribe2.id)]=p.occupiedBy!==null&&
      p.occupiedBy!==undefined?-24:58;
    if(tribe.allies.indexOf(tribe2.id)<0&&relations[relationKey(tribe.id,tribe2.id)]>0){
      tribe.allies.push(tribe2.id); tribe2.allies.push(tribe.id);
    }
    logEvent("En "+p.name+" coexisten dos especies: los "+tribe.name+
      " y los "+tribe2.name+" llegados de "+enc.from+
      ", compartiendo ciudades, mercados y cielo.","major");
  }
  claimTerritory();
  computeStats(true);
  era=currentEra();
  if(p.isHome) objectives.forEach(function(o){ if(!o.done&&o.check()) o.done=true; });
  textureDirty=true; terrainDirty=true; buildingsDirty=true;
}
/* Si tu planeta aún no pertenece a un sistema, al alejar el zoom el
   sistema nace a su alrededor reservándole el carril que le toca por
   tipo y temperatura. Si ya había un sistema, tu mundo se inserta en
   su propio carril y los demás se corren: nadie comparte órbita. */
function retypeSysPlanet(p,avoidType,avoidFamily){
  if(!SYS||p.visited) return false;
  var used={};
  SYS.planets.forEach(function(q){ if(q!==p) used[q.type]=true; });
  used[avoidType]=true;
  var pool={};
  sysTypePool(p.lane,SYS.planets.length,SYS.habitableLane).forEach(function(pair){
    pool[pair[0]]=pair[1];
  });
  var habitableLifeOnly=p.lane===SYS.habitableLane;
  function retypeTypeOk(type){
    return !habitableLifeOnly||
      ["rocoso","oceanico","selvatico","fungico"].indexOf(type)>=0;
  }
  var neighborFamilies={};
  if(SYS.planets[p.lane-1]) neighborFamilies[SYS.planets[p.lane-1].family]=true;
  if(SYS.planets[p.lane+1]) neighborFamilies[SYS.planets[p.lane+1].family]=true;
  var candidateTypes=Object.keys(SYS_TYPES).filter(function(type){
    return !used[type]&&!SYS_TYPES[type].gas&&retypeTypeOk(type)&&
      (!avoidFamily||SYS_FAMILIES[type]!==avoidFamily)&&
      !neighborFamilies[SYS_FAMILIES[type]]&&
      sysTypeAllowed(type,p.lane,SYS.planets.length,SYS.habitableLane);
  });
  if(!candidateTypes.length){
    /* Antes que repetir familia vecina, se acepta un tipo menos típico
       para ese carril: la regla de diversidad manda. */
    candidateTypes=Object.keys(SYS_TYPES).filter(function(type){
      return !used[type]&&!SYS_TYPES[type].gas&&retypeTypeOk(type)&&
        (!avoidFamily||SYS_FAMILIES[type]!==avoidFamily)&&
        !neighborFamilies[SYS_FAMILIES[type]];
    });
  }
  var candidates=candidateTypes.map(function(type){
    var weight=pool[type]||5;
    var prev=SYS.planets[p.lane-1],next=SYS.planets[p.lane+1];
    if(prev&&prev.family===SYS_FAMILIES[type]) weight*=0.005;
    if(next&&next.family===SYS_FAMILIES[type]) weight*=0.005;
    return [type,weight];
  });
  var rng=sysRngFrom(SYS.seed+"|retype|"+p.name+"|"+avoidType);
  var type=sysWeightedPairs(rng,candidates);
  if(!type) return false;
  p.type=type; p.cfg=SYS_TYPES[type]; p.family=SYS_FAMILIES[type];
  var range=SYS_TYPE_TRAITS[type].radius;
  p.radius=Math.min(p.radius,range[1]);
  if(p.ring&&type!=="anillado"){ p.ring=false; if(p.shape==="Con anillos") p.shape="Esférico"; }
  p.palette=sysTintPalette(p.cfg.pal,rng);
  p.paletteBlend=SYS_BLEND[type]||0.55;
  p.colorCss="rgb("+p.palette[3].join(",")+")";
  var usedBiomes={},usedFeatures={};
  SYS.planets.forEach(function(q){
    if(q!==p){ usedBiomes[q.biome]=true; usedFeatures[q.feature]=true; }
  });
  p.biome=p.cfg.biomes.filter(function(b){return !usedBiomes[b];})[0]||p.cfg.biomes[0];
  p.secondaryBiome=p.cfg.biomes.filter(function(b){return b!==p.biome;})[0]||p.biome;
  p.biomes=[p.biome,p.secondaryBiome].concat(p.cfg.biomes.filter(function(b){
    return b!==p.biome&&b!==p.secondaryBiome;
  }));
  p.feature=(SYS_FEATURES[type]||[]).filter(function(f){return !usedFeatures[f];})[0]||p.biome;
  var waterRange=SYS_TYPE_TRAITS[type].water;
  p.water=Math.round(waterRange[0]+rng()*(waterRange[1]-waterRange[0]));
  p.hab=clamp(Math.min(p.hab,p.cfg.hab+0.18),0.02,0.92);
  if(p.race&&(SYS_RACE_FORMS_BY_TYPE[type]||[]).indexOf(p.race.form)<0){
    var usedForms={};
    SYS.planets.forEach(function(q){ if(q!==p&&q.race) usedForms[q.race.form]=true; });
    var formNames=(SYS_RACE_FORMS_BY_TYPE[type]||[]).filter(function(name){
      return !usedForms[name];
    });
    if(!formNames.length)
      formNames=SYS_RACE_FORMS.map(function(f){return f.form;})
        .filter(function(name){return !usedForms[name];});
    if(formNames.length){
      var form=SYS_RACE_FORMS.filter(function(f){return f.form===formNames[0];})[0];
      if(form){ p.race.form=form.form; p.race.desc=form.desc; }
    }
  }
  p.identityCanvas=null; p.texCanvas=null;
  p.systemExtent=sysPlanetExtent(p);
  return true;
}
function refreshSystemArchitecture(){
  SYS.planets.sort(function(a,b){return a.lane-b.lane;});
  var homeRef=SYS.planets.filter(function(p){return p.isHome;})[0];
  if(homeRef) SYS.homeId=homeRef.lane;
  SYS.planets.forEach(function(p,i){
    p.id=i; p.lane=i; p.zone=sysZoneLabel(i,SYS.habitableLane);
    p.perihelion=p.orbit*(1-p.ecc);
    p.aphelion=p.orbit*(1+p.ecc);
    p.orbitPeriod=34*Math.pow(p.orbit/14,0.82);
    p.speed=(Math.PI*2)/p.orbitPeriod;
    p.systemExtent=sysPlanetExtent(p);
  });
  for(var i=1;i<SYS.planets.length;i++){
    var prev=SYS.planets[i-1],planet=SYS.planets[i];
    var minPeri=prev.aphelion+sysPlanetExtent(prev)+0.45;
    if(planet.perihelion-sysPlanetExtent(planet)<minPeri){
      var shift=(minPeri-(planet.perihelion-sysPlanetExtent(planet)))/
        Math.max(0.5,1-planet.ecc);
      for(var j=i;j<SYS.planets.length;j++){
        SYS.planets[j].orbit+=shift;
        SYS.planets[j].perihelion=SYS.planets[j].orbit*(1-SYS.planets[j].ecc);
        SYS.planets[j].aphelion=SYS.planets[j].orbit*(1+SYS.planets[j].ecc);
      }
      if(SYS.beltGap>=i){
        SYS.beltOrbit+=shift; SYS.beltInner+=shift; SYS.beltOuter+=shift;
      }
    }
  }
  if(SYS.planets[SYS.beltGap]&&SYS.planets[SYS.beltGap+1]){
    var beltBefore=SYS.planets[SYS.beltGap],beltAfter=SYS.planets[SYS.beltGap+1];
    var beltLow=beltBefore.aphelion+sysPlanetExtent(beltBefore)+0.18;
    var beltHigh=beltAfter.perihelion-sysPlanetExtent(beltAfter)-0.18;
    if(beltHigh>beltLow){
      SYS.beltWidth=clamp(Math.min(SYS.beltWidth||1.2,(beltHigh-beltLow)*0.72),0.3,1.7);
      SYS.beltOrbit=(beltLow+beltHigh)/2;
      SYS.beltInner=SYS.beltOrbit-SYS.beltWidth/2;
      SYS.beltOuter=SYS.beltOrbit+SYS.beltWidth/2;
    }
  }
  SYS.rules=validateSystemRules(SYS);
  sysRulesSignature="";
  sysBuiltSeed=null;
}
function ensureSystemForCurrentPlanet(){
  if(currentSysPlanet()) return currentSysPlanet();
  computeStats(true);
  var typeByWorld={equilibrado:"rocoso",archipielago:"selvatico",
    supercontinente:"rocoso",oceanico:"oceanico",volcanico:"volcanico",
    glacial:"glacial",desertico:"desertico"};
  var type=typeByWorld[worldType]||"rocoso";
  var happiness=0.7;
  if(cities.length){
    happiness=0;
    cities.forEach(function(c){ happiness+=c.happiness; });
    happiness=clamp(happiness/cities.length,0.05,0.98);
  }
  if(!SYS){
    generateSystem(typeof universeSeedCode!=="undefined"?universeSeedCode:null,{reserved:{
      type:type,world:worldType,seedNum:worldSeed,temp:globalTemp,
      water:Math.round((1-stats.landPct)*100),
      pop:stats.pop,tech:stats.maxTech/10,happiness:happiness,
      lifeStarted:lifeStarted,lifeSource:lifeSource,dna:creatureDNA
    }});
    universeSeedCode=SYS.seed;
    var reserved=SYS.planets.filter(function(p){return p.reserved;})[0];
    reserved.visited=true;
    reserved.surfacePop=stats.pop;
    reserved.surfaceTech=stats.maxTech;
    reserved.citiesCount=cities.length;
    reserved.animalsCount=animals.length;
    reserved.vegPct=stats.vegPct;
    reserved.eraName=ERAS[era];
    worldPalette=paletteForPlanet(reserved);
    textureDirty=true; textureUrgent=true;
    syncPlanetRecord(reserved);
    currentSysPlanetId=SYS.seed+":"+reserved.id;
    sysSel=reserved.id;
    sysLog("Tu único planeta <strong>"+reserved.name+"</strong> ocupa la órbita "+
      (reserved.lane+1)+" ("+reserved.zone.toLowerCase()+") en el sistema "+
      SYS.name+". Los demás mundos evolucionan solos: obsérvalos, copia su tecnología y defiende el tuyo.");
    return reserved;
  }
  var baseType=type;
  var duplicate=SYS.planets.filter(function(p){return p.type===type;})[0];
  if(duplicate&&!duplicate.visited)
    retypeSysPlanet(duplicate,type);
  var seedDuplicate=SYS.planets.filter(function(p){return p.seedNum===worldSeed;})[0];
  if(seedDuplicate&&!seedDuplicate.visited){
    var usedSeeds={};
    SYS.planets.forEach(function(q){ usedSeeds[q.seedNum]=true; });
    var seedRng=sysRngFrom(SYS.seed+"|reseed|"+seedDuplicate.name);
    do{ seedDuplicate.seedNum=Math.floor(seedRng()*899999)+1000; }
    while(usedSeeds[seedDuplicate.seedNum]||seedDuplicate.seedNum===worldSeed);
    seedDuplicate.identityCanvas=null;
  }
  /* Si el sistema ya tiene 9 mundos, se retira uno sin visitar y sin
     raza para que tu planeta entre sin romper el máximo de la semilla. */
  if(SYS.planets.length>=9){
    var removable=SYS.planets.filter(function(q){
      return !q.visited&&!q.race&&q.lane!==SYS.habitableLane;
    }).sort(function(a,b){
      function removalScore(q){
        var prev=SYS.planets[q.lane-1],next=SYS.planets[q.lane+1];
        return (q.type===type?-100:0)-q.lane+
          (prev&&next&&prev.family===next.family?1000:0);
      }
      return removalScore(a)-removalScore(b);
    })[0];
    if(removable){
      var removedLane=removable.lane;
      SYS.planets.splice(removedLane,1);
      if(removedLane<SYS.habitableLane) SYS.habitableLane--;
      if(removedLane<=SYS.beltGap) SYS.beltGap--;
      refreshSystemArchitecture();
    }
  }
  /* Clasificación compatible: si tu tipo ya existe en un mundo visitado,
     tu planeta se clasifica por su rasgo dominante compatible (selva,
     hongos, cristal, metal…) en vez de duplicar el tipo. La superficie
     no cambia: su foto orbital y su estado guardado son los mismos.
     Tipo y carril se eligen juntos para no repetir familia vecina. */
  var compatibleByWorld={
    equilibrado:["rocoso","selvatico","fungico","cristalino","oceanico","desertico"],
    archipielago:["selvatico","oceanico","fungico","rocoso","cristalino"],
    supercontinente:["rocoso","desertico","selvatico","cristalino","metalico"],
    oceanico:["oceanico","selvatico","fungico","cristalino","rocoso"],
    volcanico:["volcanico","metalico","toxico","rocoso","desertico"],
    glacial:["glacial","cristalino","rocoso","oceanico","metalico"],
    desertico:["desertico","metalico","rocoso","toxico","cristalino"]
  };
  var usedTypes={};
  SYS.planets.forEach(function(q){ usedTypes[q.type]=true; });
  var compatible=compatibleByWorld[worldType]||[baseType];
  var candidateTypes=compatible.filter(function(t){
    return t===baseType||!usedTypes[t];
  });
  if(duplicate&&duplicate.visited)
    candidateTypes=candidateTypes.filter(function(t){return t!==baseType;});
  Object.keys(SYS_TYPES).forEach(function(t){
    if(!SYS_TYPES[t].gas&&!usedTypes[t]&&candidateTypes.indexOf(t)<0)
      candidateTypes.push(t);
  });
  var currentTemp=Math.round(globalTemp);
  var bestType=baseType,bestLane=SYS.planets.length,bestScore=Infinity;
  candidateTypes.forEach(function(candidateType,candidateIndex){
    var desiredLane=["rocoso","oceanico","selvatico","fungico"].indexOf(candidateType)>=0?
      SYS.habitableLane:
      ["glacial","cristalino"].indexOf(candidateType)>=0?
        Math.min(SYS.planets.length-1,SYS.habitableLane+1):
        Math.max(0,SYS.habitableLane-2);
    if(currentTemp>42)
      desiredLane=Math.min(desiredLane,Math.max(0,SYS.habitableLane-1));
    if(currentTemp<0&&candidateType!=="glacial")
      desiredLane=Math.max(desiredLane,Math.min(SYS.planets.length-1,SYS.habitableLane+1));
    for(var lane=0;lane<=SYS.planets.length;lane++){
      var prev=SYS.planets[lane-1],next=SYS.planets[lane];
      var score=(candidateType===baseType?0:20+candidateIndex*7)+
        Math.abs(lane-desiredLane)*3+(lane===SYS.planets.length?6:0);
      if(usedTypes[candidateType]) score+=500;
      if(prev&&prev.temp<=currentTemp+1) score+=85+(currentTemp-prev.temp);
      if(next&&next.temp>=currentTemp-1) score+=85+(next.temp-currentTemp);
      if(prev&&prev.family===SYS_FAMILIES[candidateType]) score+=140;
      if(next&&next.family===SYS_FAMILIES[candidateType]) score+=140;
      if(!sysTypeAllowed(candidateType,lane,SYS.planets.length+1,
          SYS.habitableLane+(lane<=SYS.habitableLane?1:0))) score+=35;
      if(score<bestScore){
        bestScore=score; bestType=candidateType; bestLane=lane;
      }
    }
  });
  type=bestType;
  var cfg=SYS_TYPES[type];
  var usedNames={},usedBiomes={},usedFeatures={};
  SYS.planets.forEach(function(q){
    usedNames[q.name]=true; usedBiomes[q.biome]=true; usedFeatures[q.feature]=true;
  });
  var rng=sysRngFrom(SYS.seed+"|adoptado|"+worldSeed+"|"+type);
  var biome=cfg.biomes.filter(function(b){return !usedBiomes[b];})[0]||cfg.biomes[0];
  var secondary=cfg.biomes.filter(function(b){return b!==biome;})[0]||biome;
  var p={
    id:SYS.planets.length,lane:SYS.planets.length,zone:"Exterior",
    family:SYS_FAMILIES[type],name:sysName(rng,usedNames),type:type,cfg:cfg,
    biome:biome,secondaryBiome:secondary,
    biomes:[biome,secondary].concat(cfg.biomes.filter(function(b){
      return b!==biome&&b!==secondary;
    })),
    feature:(SYS_FEATURES[type]||[]).filter(function(f){return !usedFeatures[f];})[0]||biome,
    radius:0.95,orbit:0,angle:0,incl:(rng()-0.5)*0.07,
    node:rng()*Math.PI*2,ecc:0.035,tilt:(rng()-0.5)*0.7,rot:yaw,rotSpeed:0.3,
    speed:0.1,orbitPeriod:60,moons:1,moonExtent:0.95*1.76,systemExtent:0,
    ring:false,shape:"Esférico",temp:currentTemp,hab:0.85,
    water:Math.round((1-stats.landPct)*100),gravity:1,seedNum:worldSeed,
    race:null,pop:lifeStarted?stats.pop:0,tech:lifeStarted?stats.maxTech/10:0,
    happiness:happiness,military:0,colonies:0,
    lifeStarted:lifeStarted,lifeSource:lifeSource,dna:creatureDNA,palette:cfg.pal.map(function(c){return c.slice();}),
    paletteBlend:type===baseType?(SYS_BLEND[type]||0.55):0.22,
    colorCss:"rgb("+cfg.pal[3].join(",")+")",reserved:true,
    visited:true,state:null,bgSeconds:0,bgYears:0,texCanvas:null,
    identityCanvas:null,lastTechLevel:Math.floor(clamp(stats.maxTech/10,0,10)),
    surfacePop:stats.pop,surfaceTech:stats.maxTech,citiesCount:cities.length,
    animalsCount:animals.length,vegPct:stats.vegPct,eraName:ERAS[era]
  };
  p.systemExtent=sysPlanetExtent(p);
  var lane=bestLane;
  var prev=SYS.planets[lane-1],next=SYS.planets[lane];
  var gapPrev=prev?p.systemExtent+sysPlanetExtent(prev)+1.35+
    prev.orbit*prev.ecc+(prev.orbit+5)*p.ecc:0;
  var gapNext=next?p.systemExtent+sysPlanetExtent(next)+1.35+
    next.orbit*next.ecc+(next.orbit+5)*p.ecc:0;
  var shiftExisting=next?gapPrev+gapNext:0;
  if(prev) p.orbit=prev.orbit+gapPrev;
  else{
    p.orbit=next.orbit-gapNext;
    var firstNeeded=(SYS.star.id==="binaria"?4.25:SYS.star.r)+1.0+p.systemExtent+0.55;
    if(p.orbit<firstNeeded){
      shiftExisting+=(firstNeeded-p.orbit);
      p.orbit=firstNeeded;
    }
  }
  SYS.planets.forEach(function(q){
    if(q.lane>=lane) q.orbit+=shiftExisting;
  });
  if(lane<=SYS.beltGap+1){
    SYS.beltOrbit+=shiftExisting;
    SYS.beltInner+=shiftExisting;
    SYS.beltOuter+=shiftExisting;
    SYS.beltGap++;
  }
  if(lane<SYS.habitableLane||
     (lane===SYS.habitableLane&&
      ["rocoso","oceanico","selvatico","fungico"].indexOf(type)<0))
    SYS.habitableLane++;
  p.lane=lane;
  var oldHome=homePlanet();
  if(oldHome&&!oldHome.visited&&!oldHome.lifeStarted){
    oldHome.isHome=false; oldHome.autonomous=true;
    p.isHome=true; SYS.homeId=lane;
  }
  /* Fase inicial lejos de sus vecinos: nada de nacer en conjunción. */
  var bestAngle=0,bestAngleScore=-1;
  for(var ai=0;ai<48;ai++){
    var candidateAngle=ai/48*Math.PI*2;
    var minDiff=Infinity;
    SYS.planets.forEach(function(q){
      var diff=Math.abs(((candidateAngle-q.angle)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI);
      minDiff=Math.min(minDiff,diff);
    });
    if(minDiff>bestAngleScore){ bestAngleScore=minDiff; bestAngle=candidateAngle; }
  }
  p.angle=bestAngle;
  SYS.planets.splice(lane,0,p);
  SYS.planets.forEach(function(q,i){ q.id=i; q.lane=i; });
  [SYS.planets[lane-1],SYS.planets[lane+1]].forEach(function(q){
    if(q&&q.family===p.family&&!q.visited)
      retypeSysPlanet(q,p.type,p.family);
  });
  /* Ajuste fino de temperatura registrada para no romper la escalera
     térmica del sistema sin tocar mundos ya visitados. */
  var before=SYS.planets[lane-1],after=SYS.planets[lane+1];
  if(before&&after&&before.temp-after.temp>4)
    p.temp=Math.round(clamp(p.temp,after.temp+2,before.temp-2));
  else if(before&&p.temp>=before.temp&&!before.visited)
    before.temp=p.temp+3;
  else if(after&&p.temp<=after.temp&&!after.visited)
    after.temp=p.temp-3;
  refreshSystemArchitecture();
  syncPlanetRecord(p);
  worldPalette=paletteForPlanet(p);
  textureDirty=true; textureUrgent=true;
  currentSysPlanetId=SYS.seed+":"+p.id;
  sysSel=p.id;
  sysLog((p.isHome?"Tu único planeta <strong>":"El mundo <strong>")+p.name+"</strong> entra en la órbita "+(p.lane+1)+
    " ("+p.zone.toLowerCase()+") del sistema "+SYS.name+
    "; los demás se corren para no compartir carril y siguen evolucionando solos.");
  return p;
}
function sysOverviewDist(el){
  if(!SYS) return 48;
  var w=stage.clientWidth||960, h=stage.clientHeight||540;
  var insets=sysFreeInsets();
  var freeW=Math.max(w*0.42,w-insets.left-insets.right);
  var freeH=Math.max(h*0.42,h-insets.top-insets.bottom);
  var outer=0;
  SYS.planets.forEach(function(p){
    outer=Math.max(outer,p.aphelion+sysPlanetExtent(p));
  });
  var elevation=el===undefined?sysEl:el;
  var vertical=outer*Math.max(0.2,Math.sin(Math.abs(elevation)))+2;
  var tanV=Math.tan((46*Math.PI/180)/2);
  var tanH=tanV*w/Math.max(1,h);
  var distH=outer/(tanH*(freeW/w));
  var distV=vertical/(tanV*(freeH/h));
  return clamp(Math.max(distH,distV)*1.03,30,150);
}
/* Alejar el zoom desde la superficie hasta ver todo el sistema */
function zoomOutToSystem(){
  if(!started||viewMode==="system") return;
  ensureAudio();
  var p=ensureSystemForCurrentPlanet();
  saveCurrentPlanet(true);
  sysSel=p.id; sysFollow=false; sysViewName="sistema"; sysAutoFit=true;
  sysMenuOpen=false; sysDetailOpen=false; sysUiHidden=false; sysFitSignature="";
  sysAz=Math.PI/2; sysEl=clamp(pitch*0.65+0.28,0.34,0.78);
  var pos={x:0,y:0,z:0};
  sysOrbitPos(p,p.angle,pos);
  sysTarget.x=pos.x; sysTarget.y=pos.y; sysTarget.z=pos.z;
  sysDist=clamp(p.radius*4.4,4.6,10);
  sysDistT=sysOverviewDist();
  sysZoomRate=1.7; /* alejamiento suave, como deshacer el zoom */
  setViewMode("system");
  toast("Sistema "+SYS.name+" · tu mundo es "+(homePlanet()?homePlanet().name:p.name)+"; los demás evolucionan solos: obsérvalos sin interferir");
  vibrate(14);
}
function sysFollowDist(p){ return clamp(p.radius*7,5.5,15); }
function sysDescendDist(p){ return clamp(p.radius*3.6,4.6,8); }

/* ---------- Viajar a un planeta y cambiar de vista ---------- */
function visitSysPlanet(p,opts){
  opts=opts||{};
  ensureAudio();
  var current=currentSysPlanet();
  if(current===p){
    if(p.isHome&&started) materializeFirstAlone({announce:false});
    setViewMode("planet");
    if(opts.fromZoom){ camDist=CAM_MAX; camTargetDist=3.4; updateScaleBadge(); }
    updateObserverUI();
    toast(p.isHome?"De vuelta en tu mundo, "+p.name:"Observando "+p.name+" sin interferir");
    return;
  }
  var leaving=saveCurrentPlanet(true);
  sysSel=p.id;
  var summary=null;
  if(p.state){
    restoreWorldState(p.state);
    summary=materializeBackground(p);
    currentSysPlanetId=SYS.seed+":"+p.id;
    started=true;
    document.body.classList.add("started");
    overlay.hidden=true;
    if(!p.isHome){
      var homeF=homePlanet();
      faith=homeF&&homeF.faith!==undefined?homeF.faith:80;
    }
    setViewMode("planet");
    selectTool(p.isHome&&!lifeStarted?"seed":"explore");
    if(opts.fromZoom){ camDist=CAM_MAX; camTargetDist=3.4; }
    else{ camDist=3.15; camTargetDist=3.15; }
    updateScaleBadge();
    updateObserverUI();
    if(p.isHome){ materializeFirstAlone({announce:false}); applyPendingHome(); }
    if(summary&&summary.years>=0.5){
      var yrs=summary.years>=10?Math.round(summary.years):summary.years.toFixed(1).replace(".",",");
      logEvent((p.isHome?
        "Mientras observabas otros mundos, en tu planeta "+p.name+" pasaron "+yrs+" años.":
        "En "+p.name+" pasaron "+yrs+" años de evolución autónoma mientras no mirabas.")+
        " Ahora hay "+fmt(summary.pop)+" habitantes, "+summary.cities+
        " ciudades y tecnología "+Math.round(summary.tech)+
        (summary.founded?". Fundaron "+summary.founded+" por su cuenta":"")+".","major");
      setInspector(p.isHome?
        "<strong>"+p.name+"</strong>, tu único planeta, siguió vivo durante "+yrs+" años. Defiéndelo y mejóralo.":
        "<strong>"+p.name+"</strong> evolucionó solo durante "+yrs+" años. Modo observador: sin poderes ni interferencia.");
    }else{
      setInspector("<strong>"+p.name+"</strong> · "+p.biome+(p.isHome?
        ". Tu único planeta. Aleja el zoom para ver el sistema y observar a los demás.":
        ". Mundo ajeno en modo observador: gira y acerca el zoom, pero no puedes tocar su evolución."));
    }
    if(leaving) sysLog("<strong>"+leaving.name+"</strong> sigue su camino mientras "+
      (p.isHome?"vuelves a tu mundo":"observas <strong>"+p.name+"</strong>")+".");
  }else{
    freshWorldArrays();
    currentSysPlanetId=SYS.seed+":"+p.id;
    worldPalette=paletteForPlanet(p);
    generateWorld(worldTypeForPlanet(p),p.seedNum);
    if(p.dna) creatureDNA=p.dna;
    if(p.lifeStarted) seedColonyCivilization(p);
    started=true;
    document.body.classList.add("started");
    overlay.hidden=true;
    currentSysPlanetId=SYS.seed+":"+p.id;
    p.visited=true; p.observed=!p.isHome; p.bgSeconds=0; p.bgYears=0;
    if(!p.isHome){
      var homeF2=homePlanet();
      faith=homeF2&&homeF2.faith!==undefined?homeF2.faith:80;
    }
    computeStats(true);
    if(p.isHome) materializeFirstAlone({focus:true,announce:false});
    p.state=captureWorldState();
    syncPlanetRecord(p);
    setViewMode("planet");
    selectTool(p.isHome&&!lifeStarted?"seed":"explore");
    if(opts.fromZoom){ camDist=CAM_MAX; camTargetDist=3.4; }
    else{ camDist=3.15; camTargetDist=3.15; }
    updateScaleBadge();
    updateObserverUI();
    if(p.isHome) applyPendingHome();
    if(p.isHome){
      logEvent("Bajas a "+p.name+", tu único planeta: tú ya estás en él, solo y señalado, el primero de este mundo. Todavía no hay otra vida aquí —las civilizaciones vecinas ya existían antes de tu caída, en sus propios mundos—: moldea el terreno y siembra con tu fe inicial cuando quieras.","major");
      setInspector("<strong>"+p.name+"</strong> · "+p.biome+
        ". Tu único planeta. Ya estás en él, solo y señalado con tu aura (botón TÚ · tecla Y); todavía no hay otra vida. Sembrar cuesta 5 de fe por segundo y empiezas con 80.");
    }else if(p.race){
      logEvent("Observas "+p.name+", mundo autónomo de los "+p.race.name+" ("+
        p.race.form.toLowerCase()+", "+SYS_TECH[Math.floor(clamp(p.tech,0,10))].toLowerCase()+
        (p.preExisting?"). Ya existían antes de tu caída: no son tu creación, solo miras y aprendes.":
        "). No son tu creación: solo miras y aprendes."),"major");
      setInspector("<strong>"+p.name+"</strong> · "+p.biome+
        ". Modo observador: los "+p.race.name+" viven aquí por su propia evolución. Tus poderes están bloqueados.");
    }else if(p.lifeStarted){
      logEvent("Observas la vida autónoma de "+p.name+
        (p.lifeSource==="chispa"?" nacida de tu única chispa":
         p.preExisting?", que ya existía antes de tu caída":"")+
        ": criaturas únicas evolucionando sin tu gobierno.","major");
      setInspector("<strong>"+p.name+"</strong> · "+p.biome+
        ". Vida autónoma en modo observador: sin poderes, sin siembra, sin interferencia.");
    }else{
      logEvent("Observas "+p.name+", un mundo ajeno desnudo. Solo cabe sembrar la chispa de vida una vez por 35 de fe; después, observación pura.","major");
      setInspector("<strong>"+p.name+"</strong> · "+p.biome+
        ". Mundo ajeno sin vida. En su ficha del sistema puedes sembrar la chispa una sola vez; no podrás gobernarlo.");
    }
    if(leaving) sysLog("<strong>"+leaving.name+"</strong> sigue su camino mientras "+
      (p.isHome?"vuelves a tu mundo":"observas <strong>"+p.name+"</strong>")+".");
  }
  if(p.isHome){
    if(guideState.custom.applied) applySpeciesDesignToDNA(guideState.custom);
    checkFirstLife();
  }
  divineProgramSignature="";
  if(typeof renderDivineProgram==="function") renderDivineProgram(true);
  if((paneVisible("guia")||paneVisible("reportes"))) renderGuide(true);
  updateHint(true);
  sfx.era(); vibrate(24);
}
function setViewMode(mode){
  if(mode==="system"&&typeof isStory==="function"&&isStory()&&!started){
    /* En Historia no se espía el sistema antes de caer: el mundo
       está sellado hasta que te materializas en él al azar. */
    toast("Tu sistema se revelará al caer: elige tu apariencia y materialízate al azar.");
    sfx.denied();
    return;
  }
  viewMode=mode;
  var sys=mode==="system";
  document.body.classList.toggle("system-mode",sys);
  $("sysUI").hidden=!sys;
  $("systemBtnLabel").textContent=sys?"Mi planeta":"Sistema solar";
  $("systemBtn").setAttribute("aria-pressed",sys?"true":"false");
  if(sys){
    overlay.hidden=true;
    /* El sistema nace alrededor de tu planeta: el de tu preferencia
       en Solitario/Creativo, el de tu caída al azar en Historia. */
    if(!SYS) ensureSystemForCurrentPlanet();
    saveCurrentPlanet(true);
    closePanel();
    $("hintChip").classList.remove("show");
    sysMenuOpen=false; sysDetailOpen=false; sysUiHidden=false;
    renderSystemUI();
    renderSysAdvisor();
    syncSysChrome();
    if(three.ready) buildSysScene();
    resizeStage();
  }else{
    if(!started) overlay.hidden=false;
    if(started&&typeof materializeFirstAlone==="function")
      materializeFirstAlone({announce:false});
    resizeStage();
    updateScaleBadge();
    if(typeof updateObserverUI==="function") updateObserverUI();
  }
  vibrate(10);
}
function sysViewPreset(name){
  if(!SYS) return;
  sysViewName=name;
  sysMenuOpen=false;
  if(name==="sistema"){
    sysFollow=false; sysEl=0.52; sysAutoFit=true; sysFitSignature="";
    sysDistT=sysOverviewDist();
  }else if(name==="cenital"){
    sysFollow=false; sysEl=1.42; sysAutoFit=true; sysFitSignature="";
    sysDistT=sysOverviewDist();
  }else if(name==="sol"){
    sysFollow=false; sysEl=0.34; sysAutoFit=false; sysDistT=15;
  }else if(name==="seguir"){
    sysFollow=true; sysAutoFit=false;
    sysDistT=sysFollowDist(SYS.planets[sysSel]);
  }
  renderSysDetail();
  syncSysChrome();
  vibrate(8);
}
/* Controles del sistema */
$("systemBtn").addEventListener("click",function(){
  ensureAudio();
  if(viewMode==="system"){
    var homeB=typeof homePlanet==="function"?homePlanet():null;
    if(homeB) visitSysPlanet(homeB);
    else setViewMode("planet");
  }else{
    setViewMode("system");
    if(SYS) toast("Sistema "+SYS.name+" · tu mundo: "+(homePlanet()?homePlanet().name:"—")+" · los demás evolucionan solos");
  }
});
$("overlaySystemBtn").addEventListener("click",function(){
  ensureAudio();
  if(!SYS&&typeof isStory==="function"&&isStory()&&!started){
    toast("En Historia no ves el sistema antes de caer: elige tu apariencia y materialízate; tu mundo será al azar.");
    sfx.denied(); vibrate(8);
    return;
  }
  if(!SYS){
    withLoading("Creando tu sistema solar único…",function(){
      ensureSystemForCurrentPlanet();
      toast("Sistema "+SYS.name+" creado · semilla "+SYS.seed+
        " · tu planeta conserva tu preferencia");
      setViewMode("system");
      refreshStartCard();
      sfx.era();
    });
    return;
  }else{
    toast("Tu sistema de esta sesión sigue igual · semilla "+SYS.seed);
  }
  setViewMode("system");
  sfx.era();
});
$("sysNewBtn").addEventListener("click",function(){
  ensureAudio();
  /* Un universo nuevo vuelve al inicio de su modo: en Historia,
     apariencia primero y caída al azar sellada; en Solitario y
     Creativo, tu preferencia de planeta manda otra vez. */
  var doIt=function(){
    currentSysPlanetId=null; sysTexQueue=[];
    freshUniverseForMode(gameMode);
    toast(isStory()?
      "Nueva caída de Historia: elige tu apariencia y materialízate al azar.":
      "Universo nuevo en "+GAME_MODES[gameMode].label+": elige tu preferencia de planeta.");
    sfx.era(); vibrate(16);
  };
  if(SYS) confirmAction("¿Cerrar este universo y empezar otro?",
    "Tu sistema actual ("+SYS.name+", semilla "+SYS.seed+") se cerrará —su semilla no cambia dentro de él— y volverás al inicio de "+
    GAME_MODES[gameMode].label+": "+
    (isStory()?"elegirás tu apariencia y caerás al azar en un planeta que no podrás escoger.":
     "podrás elegir de nuevo tu preferencia de planeta y biomas.")+
    " Descarga tu partida antes si quieres conservarla.",
    function(){ withLoading("Preparando tu nuevo universo…",doIt); });
  else withLoading("Preparando tu universo…",doIt);
});
$("sysSeedGo").addEventListener("click",function(){
  if(typeof isStory==="function"&&isStory()){
    toast("En Historia la semilla es tu destino: no puedes elegirla ni buscar un mundo mejor. Solo tu apariencia es tuya.");
    sfx.denied(); return;
  }
  var code=$("sysSeedInput").value.trim().toUpperCase();
  if(!code){ toast("Escribe una semilla para recrear ese sistema exacto."); return; }
  if(SYS&&code===SYS.seed){
    sysBanner("<strong>Ya estás en ese sistema.</strong> La semilla "+SYS.seed+" sigue igual y tu progreso también.","respuesta");
    vibrate(8);
    return;
  }
  var doIt=function(){
    currentSysPlanetId=null; sysTexQueue=[];
    generateSystem(code,{explicitNew:true});
    if(three.ready) buildSysScene();
    sysBanner("<strong>Sistema "+SYS.name+"</strong> recreado desde la semilla "+SYS.seed+".","respuesta");
    vibrate(12);
  };
  if(SYS) confirmAction("¿Crear otro universo con otra semilla?",
    "La semilla no muta dentro de un universo: cerrarás tu sistema actual ("+SYS.name+", semilla "+SYS.seed+") y nacerá otro universo con la semilla "+code+": nuevo planeta hogar desnudo y nuevas civilizaciones alienígenas previas a tu caída. Descarga tu partida antes si quieres conservarla.",
    function(){ withLoading("Recreando el sistema de tu semilla…",doIt); });
  else withLoading("Recreando el sistema de tu semilla…",doIt);
});
$("sysSeedInput").addEventListener("keydown",function(e){
  if(e.key==="Enter"){ e.preventDefault(); $("sysSeedGo").click(); }
  e.stopPropagation();
});
$("sysCopyBtn").addEventListener("click",function(){
  if(!SYS) return;
  var done=function(){ toast("Semilla copiada: "+SYS.seed); };
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(SYS.seed).then(done,function(){ toast("Semilla: "+SYS.seed); });
  }else toast("Semilla: "+SYS.seed);
});
$("sysEventBtn").addEventListener("click",function(){
  ensureAudio();
  /* Solo fenómenos naturales: no puedes provocar guerras ni
     interferir en la evolución de mundos ajenos. */
  triggerGalacticEvent(null,true);
});
$("sysLabelsBtn").addEventListener("click",function(){
  sysLabelsOn=!sysLabelsOn;
  this.setAttribute("aria-pressed",sysLabelsOn?"true":"false");
  vibrate(8);
});
$("sysMenuBtn").addEventListener("click",function(){
  setSysMenuOpen(!sysMenuOpen); vibrate(8);
});
$("sysDrawerClose").addEventListener("click",function(){
  setSysMenuOpen(false); vibrate(8);
});
$("sysHideBtn").addEventListener("click",function(){
  setSysUiHidden(true); vibrate(8);
});
$("sysShowBtn").addEventListener("click",function(){
  setSysUiHidden(false); vibrate(8);
});
document.querySelectorAll("[data-sysview]").forEach(function(b){
  b.addEventListener("click",function(){ sysViewPreset(b.dataset.sysview); });
});
$("sysPlanets").addEventListener("click",function(e){
  var btn=e.target.closest("[data-sys-planet]");
  if(btn) selectSysPlanet(parseInt(btn.dataset.sysPlanet,10),false);
});
$("sysPlanets").addEventListener("dblclick",function(e){
  var btn=e.target.closest("[data-sys-planet]");
  if(btn) selectSysPlanet(parseInt(btn.dataset.sysPlanet,10),true);
});

/* ---------- Guardado para partidas largas ----------
   Instantánea automática de sesión cada 5 minutos y archivo de
   partida descargable/importable para continuar días o semanas
   después. Con cuenta (mv-36, Supabase) esta misma instantánea
   se autoguarda en la nube cada minuto y al salir; como
   invitado, sin descargar el archivo cerrar la pestaña pierde
   la sesión. */
var autoSaveSnapshot=null, autoSaveAt=0;
function saveReplacer(key,value){
  if(value&&ArrayBuffer.isView(value)){
    return {__typed:value.constructor.name,
      data:Array.from(value).map(function(x){
        return typeof x==="number"?Math.round(x*10000)/10000:x;
      })};
  }
  if(typeof HTMLCanvasElement!=="undefined"&&value instanceof HTMLCanvasElement)
    return null;
  if(typeof value==="function") return undefined;
  return value;
}
function reviveSave(key,value){
  if(value&&value.__typed&&Array.isArray(value.data)){
    var Ctor=window[value.__typed];
    if(Ctor) return new Ctor(value.data);
  }
  return value;
}
function updateSaveStatus(){
  var el=$("saveStatus");
  if(!el) return;
  /* Con cuenta, manda el estado de la nube (mv-36) */
  if(window.MVAccount&&window.MVAccount.isSignedIn()){
    el.textContent=window.MVAccount.statusText();
    return;
  }
  el.textContent=autoSaveAt?
    "Guardado automático de sesión: "+new Date(autoSaveAt).toLocaleTimeString()+
    ". Con tu cuenta se guardaría solo en la nube; como invitado, descarga la partida para continuarla otro día.":
    "Juegas como invitado: sin cuenta no hay guardado en la nube. Descarga la partida para continuarla días o semanas después.";
}
function makeSaveSnapshot(){
  /* Tu apariencia elegida antes de caer también es partida: si
     cambias de modo en el inicio, tu diseño queda guardado. */
  var designed=typeof guideState!=="undefined"&&guideState&&
    (guideState.firstDesigned||(guideState.custom&&guideState.custom.applied));
  if(!started&&!SYS&&!designed) return null;
  if(SYS) saveCurrentPlanet(true);
  var data={app:"mundo-vivo",version:1,savedAt:new Date().toISOString(),
    started:started,viewMode:viewMode,
    currentSysPlanetId:currentSysPlanetId,sysSel:sysSel,
    faith:faith,worldType:worldType,worldSeed:worldSeed,preferredWorldType:preferredWorldType,
    standaloneState:!SYS?captureWorldState():null,SYS:SYS,
    guideState:ensureGuideState(),mode:gameMode,lang:window.MV_LANG||"es",
    /* La historia de origen ya se presentó: viaja en la partida
       para que al importarla en otro dispositivo tampoco salga
       sola otra vez (mv-03). Solo se repite a mano, con su botón. */
    loreIntroSeen:typeof loreIntroWasSeen==="function"?loreIntroWasSeen():false,
    universeSeed:currentUniverseSeed()};
  autoSaveSnapshot=JSON.stringify(data,saveReplacer);
  autoSaveAt=Date.now();
  updateSaveStatus();
  return autoSaveSnapshot;
}
function downloadSave(){
  ensureAudio();
  var text=makeSaveSnapshot();
  if(!text){ toast("Empieza tu mundo o crea tu sistema antes de guardar."); return; }
  try{
    var parsedSave=JSON.parse(text);
    parsedSave.modeSaves=modeSaves;
    text=JSON.stringify(parsedSave);
  }catch(e){}
  var blob=new Blob([text],{type:"application/json"});
  var url=URL.createObjectURL(blob);
  var a=document.createElement("a");
  a.href=url;
  a.download="mundo-vivo-partida-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},4000);
  toast("Partida descargada: impórtala cuando quieras seguir");
}
function loadSaveText(text){
  var data=JSON.parse(text,reviveSave);
  (function stripImportedStrings(value,key){
    if(!value||typeof value!=="object") return;
    Object.keys(value).forEach(function(k){
      if(typeof value[k]==="string"&&k!=="chronicleHTML")
        value[k]=value[k].replace(/[<>]/g,"");
      else stripImportedStrings(value[k],k);
    });
  })(data,"");
  if(!data||data.app!=="mundo-vivo"||!data.version)
    throw new Error("archivo no válido");
  SYS=data.SYS||null;
  guideState=data.guideState||(SYS&&SYS.guide)||guideState;
  ensureGuideState();
  gameMode=GAME_MODES[data.mode]?data.mode:"historia";
  if(data.preferredWorldType&&WORLD_CFG[data.preferredWorldType])
    preferredWorldType=data.preferredWorldType;
  else if(gameMode!=="historia"&&data.worldType&&WORLD_CFG[data.worldType])
    preferredWorldType=data.worldType;
  universeSeedCode=data.universeSeed||null;
  if(data.modeSaves&&typeof data.modeSaves==="object") modeSaves=data.modeSaves;
  /* Importar una partida que ya vio la historia —o un universo
     ya empezado, también de partidas anteriores a esta marca—
     deja la cinemática de origen como vista en este dispositivo:
     no vuelve a salir sola en el próximo arranque. */
  if((data.loreIntroSeen||data.started)&&
     typeof markLoreIntroSeen==="function") markLoreIntroSeen();
  if(data.lang&&window.MVLang) window.MVLang.set(data.lang,false);
  document.querySelectorAll("[data-mode-switch]").forEach(function(b){
    b.classList.toggle("on",b.getAttribute("data-mode-switch")===gameMode);
  });
  if(SYS){
    SYS.planets.forEach(function(p){
      p.cfg=SYS_TYPES[p.type]||p.cfg;
      p.texCanvas=null; p.identityCanvas=null;
    });
    ensureProgram();
    sysBuiltSeed=null; sysTexQueue=[]; sysSpaceSignature="";
    sessionSystemSeed=SYS.seed;
  }
  currentSysPlanetId=data.currentSysPlanetId||null;
  sysSel=data.sysSel||0;
  started=!!data.started;
  faith=typeof data.faith==="number"?data.faith:80;
  var cur=currentSysPlanet();
  if(cur&&cur.state){
    restoreWorldState(cur.state);
    if(!cur.isHome){
      var homeS=homePlanet();
      faith=homeS&&homeS.faith!==undefined?homeS.faith:faith;
    }
  }else if(data.standaloneState){
    restoreWorldState(data.standaloneState);
  }else if(SYS&&homePlanet()&&started){
    visitSysPlanet(homePlanet());
  }
  if(guideState.custom.applied&&guideOnHomePlanet()&&!guideObserverLocked())
    applySpeciesDesignToDNA(guideState.custom);
  if(started) materializeFirstAlone({announce:false});
  checkFirstLife();
  updateGuideBadges();
  document.body.classList.toggle("started",started);
  overlay.hidden=started;
  syncOverlaySystemBtn();
  setViewMode(data.viewMode==="system"&&SYS?"system":"planet");
  updateObserverUI();
  divineProgramSignature="";
  renderDivineProgram(true);
  if(SYS&&viewMode==="system") renderSystemUI();
  autoSaveSnapshot=text; autoSaveAt=Date.now(); updateSaveStatus();
  applyModeRules();
  toast("Partida cargada en modo "+GAME_MODES[gameMode].label+": tu universo de este modo sigue donde lo dejaste");
  sfx.era(); vibrate(18);
}
if($("downloadSaveBtn"))
  $("downloadSaveBtn").addEventListener("click",downloadSave);
if($("importSaveBtn")&&$("importSaveFile")){
  $("importSaveBtn").addEventListener("click",function(){
    ensureAudio(); $("importSaveFile").click();
  });
  $("importSaveFile").addEventListener("change",function(e){
    var file=e.target.files&&e.target.files[0];
    if(!file) return;
    var reader=new FileReader();
    reader.onload=function(){
      try{ loadSaveText(String(reader.result||"")); }
      catch(err){ toast("Ese archivo no es una partida válida de Mundo Vivo."); sfx.denied(); }
      e.target.value="";
    };
    reader.readAsText(file);
  });
}
setInterval(function(){
  if(started||SYS) makeSaveSnapshot();
},5*60*1000);
document.addEventListener("visibilitychange",function(){
  if(document.hidden&&(started||SYS)) makeSaveSnapshot();
});
window.addEventListener("beforeunload",function(e){
  /* Con sesión, mv-36 autoguarda al salir: no se bloquea el cierre */
  if(window.MVAccount&&window.MVAccount.isSignedIn()) return;
  if(started&&Date.now()-autoSaveAt>60000){
    e.preventDefault();
    e.returnValue="";
  }
});
updateSaveStatus();
