/* ============================================================
 * Mundo Vivo 3D · 06 · Poderes divinos y escena 3D base
 * ------------------------------------------------------------
 * Poderes del jugador y la escena Three.js: marco local sobre la
 * esfera, piezas instanciadas (InstancedMesh), texturas procedurales
 * de fachadas y carreteras, material del terreno, initThree() y
 * bosques 3D por bioma.
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Poderes divinos ================= */
var ICONS={
  explore:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13 13l-4.5 2.5L11 11z"/>',
  raise:'<path d="M3 19 9 8l4 6 3-4 5 9z"/><path d="M12 3v4M10 5l2-2 2 2"/>',
  lower:'<path d="M2 9c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.6 5-.6"/><path d="M2 15c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.6 5-.6"/><path d="M12 17v4M10 19l2 2 2-2"/>',
  flatten:'<path d="M3 16h18"/><path d="M6 16v3M12 16v3M18 16v3"/><path d="M5 10h14"/>',
  smooth:'<path d="M3 16c4-7 8-7 12 0 2 3.5 4 3.5 6 0"/>',
  mountain:'<path d="M2 20 8 6l4 7 3-5 7 12z"/><path d="M8 6l-1.6 3h3.2z"/>',
  forest:'<path d="M12 3 7 11h3l-4 6h12l-4-6h3z"/><path d="M12 17v4"/>',
  meadow:'<path d="M5 21c0-5 1-8 4-11M12 21c0-6 0-10 0-14M19 21c0-5-1-8-4-11"/><path d="M3 21h18"/>',
  desert:'<circle cx="17" cy="7" r="3.2"/><path d="M2 19c4-4 8-4 12 0 3 3 6 3 8 1"/>',
  snow:'<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/><path d="M12 3l-2 2.4M12 3l2 2.4M12 21l-2-2.4M12 21l2-2.4"/>',
  swamp:'<path d="M7 15V6M7 6c2 0 3 1.4 3 3-2 0-3-1.4-3-3zM15 15V8"/><path d="M2 19c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.6 5-.6"/>',
  river:'<path d="M6 3c5 3.5-3 6.5 2 10s-1 5 1 8"/><path d="M14 3c5 3.5-3 6.5 2 10s-1 5 1 8"/>',
  lake:'<ellipse cx="12" cy="14" rx="9" ry="5.5"/><path d="M6 14c2-1.4 4-1.4 6 0s4 1.4 6 0"/><path d="M12 3v3M9.5 4.5 12 6l2.5-1.5"/>',
  drywater:'<path d="M12 3.5c2.8 3.8 5.5 6.6 5.5 10a5.5 5.5 0 1 1-11 0c0-3.4 2.7-6.2 5.5-10z"/><path d="M4.5 4.5l15 15"/>',
  seed:'<path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-4 3-6 7-6 0 4-3 6-7 6z"/>',
  animals:'<circle cx="7" cy="8" r="1.8"/><circle cx="12" cy="6" r="1.8"/><circle cx="17" cy="8" r="1.8"/><path d="M12 11c3.4 0 6 2.6 6 5.2 0 2-1.7 3.3-3.8 3-1.4-.2-3-.2-4.4 0C7.7 19.5 6 18.2 6 16.2 6 13.6 8.6 11 12 11z"/>',
  humans:'<circle cx="12" cy="7" r="3.4"/><path d="M5 21c.8-4 3.6-6 7-6s6.2 2 7 6"/>',
  bless:'<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  plague:'<circle cx="12" cy="12" r="3.4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  rain:'<path d="M7 15a4.5 4.5 0 1 1 .9-8.9A5.5 5.5 0 0 1 18.6 8 4 4 0 0 1 17.5 15z"/><path d="M8 18l-1 3M13 18l-1 3M18 18l-1 3"/>',
  storm:'<path d="M7 14a4.5 4.5 0 1 1 .9-8.9A5.5 5.5 0 0 1 18.6 7 4 4 0 0 1 17.5 14z"/><path d="M12.5 13 9.5 18h3l-1.8 4.5L15 16.5h-3.2z"/>',
  drought:'<circle cx="12" cy="9" r="3.6"/><path d="M12 2v2.4M4.9 4.9l1.7 1.7M19.1 4.9l-1.7 1.7M3 20l4-2 3 3 4-3 3 2 4-2"/>',
  freeze:'<path d="M12 3v18M5 6l14 12M19 6L5 18"/><circle cx="12" cy="12" r="2.2"/>',
  meteor:'<circle cx="15" cy="15" r="4.4"/><path d="M11.5 11.5 4 4M14 10 8 4M10 14 4 8"/>',
  ufo:'<ellipse cx="12" cy="14" rx="9" ry="3.4"/><path d="M7.5 12.2a4.5 4.5 0 0 1 9 0"/><path d="M8 19l-1 2M12 19.6V22M16 19l1 2"/>',
  volcano:'<path d="M4 20 9.5 9h5L20 20z"/><path d="M12 9V5M9.5 6.5 8 4M14.5 6.5 16 4"/><path d="M12 12c-1 2 1 3 0 5"/>',
  quake:'<path d="M13 3 9 9l5 3-4 9"/><path d="M3 19h6M15 19h6M4 14h4M16 13h4"/>',
  tsunami:'<path d="M2 20c3-1 5-4 5-8 0-3 2-6 6-6 5 0 8 4 8 9"/><path d="M13 6c-1 2 0 4 2 5"/><path d="M2 20h20"/>',
  fire:'<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.4-2-5-.3 1.4-1 2.3-2 3 .4-2.8.2-5.6-1-8z"/>',
  city:'<path d="M4 21V9h6v12M10 21V4h7v17M17 21v-8h4v8"/><path d="M2.5 21h19"/><path d="M13 8h1.6M13 12h1.6M6.4 13h1.4"/>',
  tech:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3z"/>',
  war:'<path d="M5 4l11 11M19 4 8 15"/><path d="M4 20l3.5-3.5M20 20l-3.5-3.5"/><path d="M3 16l5 5M21 16l-5 5"/>',
  peace:'<path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8 3.8c0 5.7-8 10.7-8 10.7z"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3"/>'
};
function iconSvg(name){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[name]||ICONS.explore)+'</svg>';
}
var CATEGORIES=[
  {id:"terreno",name:"Terreno"},
  {id:"vida",name:"Vida"},
  {id:"clima",name:"Clima"},
  {id:"desastres",name:"Desastres"},
  {id:"civilizacion",name:"Ciudades"}
];
/* Costes de fe (2026-12-20): cada herramienta cuesta ~50-60 %
   más que en el diseño original y esos precios NO se tocan.
   Lo que se corrigió es cómo se gana la fe (mv-25): jugar rinde
   de forma justa y la Tienda vende paquetes como acelerador
   tentador, nunca como rescate de un muro injusto. La primera
   tribu (55) cabe en la resonancia del ancla (tope 90). */
var TOOLS=[
  {id:"raise",cat:"terreno",name:"Elevar tierra",cost:8,cont:true,icon:"raise",desc:"Levanta el terreno y crea continentes, islas y cordilleras. Arrastra sobre el planeta 3D para dibujar tierra nueva."},
  {id:"lower",cat:"terreno",name:"Hundir",cost:8,cont:true,icon:"lower",desc:"Hunde el terreno bajo el mar: abre océanos, bahías y estrechos entre continentes."},
  {id:"mountain",cat:"terreno",name:"Cordillera",cost:16,cont:true,icon:"mountain",desc:"Levanta picos altos y rocosos con nieve en las cumbres. Ideal para cadenas montañosas."},
  {id:"flatten",cat:"terreno",name:"Aplanar",cost:8,cont:true,icon:"flatten",desc:"Nivela el terreno a la altura del punto donde empezaste a pintar. Perfecto para llanuras y mesetas."},
  {id:"smooth",cat:"terreno",name:"Suavizar",cost:6,cont:true,icon:"smooth",desc:"Suaviza costas y laderas para que el planeta se vea natural, como en Google Earth."},
  {id:"forest",cat:"terreno",name:"Pintar bosque",cost:8,cont:true,icon:"forest",desc:"Pinta vegetación densa y humedad. Los bosques atraen animales y alimentan a las ciudades cercanas."},
  {id:"meadow",cat:"terreno",name:"Pradera",cost:6,cont:true,icon:"meadow",desc:"Pinta hierba verde y tierra fértil, el mejor sitio para que nazcan herbívoros y aldeas."},
  {id:"desert",cat:"terreno",name:"Desierto",cost:8,cont:true,icon:"desert",desc:"Seca la tierra y la convierte en arena caliente. La vida tendrá que adaptarse o marcharse."},
  {id:"snow",cat:"terreno",name:"Nieve",cost:8,cont:true,icon:"snow",desc:"Enfría la zona y la cubre de nieve e hielo, incluso en el ecuador si insistes."},
  {id:"swamp",cat:"terreno",name:"Pantano",cost:8,cont:true,icon:"swamp",desc:"Inunda la tierra de humedad y vegetación espesa. Mucha vida, poca agricultura."},
  {id:"river",cat:"terreno",name:"Crear río",cost:10,cont:true,icon:"river",desc:"Dibuja tu propio río arrastrando sobre la tierra: el cauce se abre, riega su ribera fértil y recibe nombre propio. Únelo al mar, a un lago o a otro río."},
  {id:"lake",cat:"terreno",name:"Crear lago",cost:10,cont:true,icon:"lake",desc:"Crea un lago donde quieras arrastrando sobre la tierra: agua dulce quieta para patos, ganado y ciudades, con nombre propio."},
  {id:"drywater",cat:"terreno",name:"Secar cauce",cost:5,cont:true,icon:"drywater",desc:"Quita el río o lago que tú creaste. Los ríos naturales no se secan así: vuelven si el relieve y la lluvia los mandan."},
  {id:"seed",cat:"vida",name:"Sembrar vida",cost:8,cont:true,icon:"seed",desc:"La semilla de todo: en tierra crea vegetación y en el océano vida primitiva que evolucionará a peces."},
  {id:"animals",cat:"vida",name:"Crear animales",cost:22,cont:false,icon:"animals",desc:"Elige tú la especie en el selector —gallinas, patos, vacas, ovejas, lobos, salmones— o deja Automática y el bioma arma el grupo fundador. Nacen en estilo pixel, pulguitas junto a las ciudades, y evolucionan a su ritmo."},
  {id:"humans",cat:"vida",name:"Crear tribu",cost:55,cont:false,icon:"humans",desc:"Crea una tribu de los habitantes únicos de este mundo. Cada uno tendrá nombre, personalidad y oficio, y su linaje evolucionará despacio."},
  {id:"bless",cat:"vida",name:"Bendición",cost:25,cont:true,icon:"bless",desc:"Bendice una región: crece la vegetación, sanan las criaturas y las ciudades ganan población y felicidad."},
  {id:"plague",cat:"vida",name:"Plaga",cost:55,cont:false,icon:"plague",desc:"Desata una enfermedad sobre la región: mueren animales y la población de las ciudades se desploma."},
  {id:"rain",cat:"clima",name:"Lluvia",cost:11,cont:true,icon:"rain",desc:"Lluvia divina sobre la zona: humedece la tierra, hace crecer la vegetación y apaga incendios."},
  {id:"storm",cat:"clima",name:"Tormenta",cost:48,cont:false,icon:"storm",desc:"Crea una tormenta que viaja por el planeta con rayos. Puede prender incendios… o regar tus bosques."},
  {id:"hurricane",cat:"clima",name:"Huracán",cost:92,cont:false,icon:"tsunami",desc:"Un ciclón gigante que arrasa costas y ciudades a su paso, dejando la tierra empapada."},
  {id:"drought",cat:"clima",name:"Ola de calor",cost:32,cont:true,icon:"drought",desc:"Calienta y seca la región: la vegetación se marchita y el desierto avanza."},
  {id:"freeze",cat:"clima",name:"Congelar región",cost:54,cont:true,icon:"freeze",desc:"Congela una región entera: mares helados, tundra y ciudades pasando frío."},
  {id:"eclipse",cat:"clima",name:"Eclipse",cost:42,cont:false,icon:"snow",desc:"Apaga el sol un rato: el día se vuelve noche, las aves se posan y las ciudades encienden sus luces."},
  {id:"iceage",cat:"clima",name:"Era de hielo global",cost:135,cont:false,icon:"freeze",desc:"Enfría todo el planeta durante una era: casquetes que avanzan, migraciones hacia el ecuador y naciones pasando hambre. Luego el mundo se recupera solo."},
  {id:"meteor",cat:"desastres",name:"Meteorito",cost:88,cont:false,icon:"meteor",desc:"Lanza una roca del espacio. Deja un cráter, arrasa la vida cercana y si cae al mar provoca un tsunami."},
  {id:"volcano",cat:"desastres",name:"Volcán",cost:76,cont:false,icon:"volcano",desc:"Haz erupcionar un volcán: lava, ceniza y tierra nueva que con el tiempo será muy fértil."},
  {id:"quake",cat:"desastres",name:"Terremoto",cost:67,cont:false,icon:"quake",desc:"Abre una falla en la tierra y sacude las ciudades cercanas. Bajo el mar genera tsunamis."},
  {id:"tsunami",cat:"desastres",name:"Tsunami",cost:72,cont:false,icon:"tsunami",desc:"Una ola gigante que se expande desde el océano e inunda las costas y ciudades bajas."},
  {id:"fire",cat:"desastres",name:"Incendio",cost:29,cont:true,icon:"fire",desc:"Prende fuego a la vegetación. El incendio se propaga solo si la tierra está seca."},
  {id:"meteorshower",cat:"desastres",name:"Lluvia de meteoros",cost:144,cont:false,icon:"meteor",desc:"Desata el evento rarísimo: una lluvia de meteoros sobre la región que toques. Cráteres, incendios y un cielo inolvidable."},
  {id:"invasion",cat:"desastres",name:"Invocar invasión alienígena",cost:180,cont:false,icon:"ufo",desc:"Solo en Creativo ∞: tócalo y se abre un portal frente a tu cámara sobre tu ciudad mayor; llega el Destructor de otra galaxia con cientos de naves guerreras en una cinemática que puedes saltar. Aparece sí o sí, haya o no especie capaz en tu galaxia. Después, tocar el planeta elige dónde se abre el siguiente portal. En Historia y Solitario nadie la invoca: llega al azar según tus vecinos y tu defensa."},
  {id:"city",cat:"civilizacion",name:"Fundar ciudad",cost:75,cont:false,icon:"city",desc:"Funda una ciudad que elegirá su especialización, sus proyectos y sus inventos según el lugar y sus necesidades."},
  {id:"tech",cat:"civilizacion",name:"Inspiración",cost:60,cont:false,icon:"tech",desc:"Ilumina a la ciudad más cercana: un avance real pero medido. Para acelerar de forma sostenida, invierte fe en ciencia desde Evolución."},
  {id:"war",cat:"civilizacion",name:"Provocar guerra",cost:58,cont:false,icon:"war",desc:"Enciende la rivalidad entre las dos naciones más cercanas al punto que toques."},
  {id:"peace",cat:"civilizacion",name:"Paz y comercio",cost:45,cont:false,icon:"peace",desc:"Detiene las guerras de la nación más cercana y abre rutas comerciales que generan fe."},
  {id:"prosperity",cat:"civilizacion",name:"Prosperidad",cost:67,cont:false,icon:"bless",desc:"Bendice a la nación más cercana: tesoro, estabilidad y popularidad para su líder, y obras en sus ciudades."}
];
var currentCat="terreno", currentTool="explore";
var brushDeg=7, brushPower=1, strokeTargetH=null;
/* Pincel adaptativo: amplio desde la vista planetaria, fino
   entre calles y finísimo a ras del suelo, para pintar ríos
   y detalles con precisión en el zoom más profundo. */
function effectiveBrushDeg(){
  if(!SETTINGS.adaptiveBrush) return brushDeg;
  return brushDeg*clamp((camDist-1)/1.15,0.012,1.6);
}
function syncBrushLabel(){
  var eff=effectiveBrushDeg();
  var out=$("brushSizeOut");
  if(out){
    var html=SETTINGS.adaptiveBrush&&Math.abs(eff-brushDeg)>0.05
      ? brushDeg+"° → <span class=\"eff\">"+eff.toFixed(eff<2?2:1)+"°</span>"
      : brushDeg+"°";
    if(out._html!==html){ out._html=html; out.innerHTML=html; }
  }
  setText($("brushToggleLabel"),"Pincel "+eff.toFixed(eff<2?2:1)+"°");
}
function toolById(id){
  for(var i=0;i<TOOLS.length;i++) if(TOOLS[i].id===id) return TOOLS[i];
  return null;
}
var CAT_ICONS={explore:"explore",terreno:"mountain",vida:"seed",clima:"rain",
  desastres:"volcano",civilizacion:"city"};
/* ============================================================
   Habilidades progresivas (regla del dueño): al principio solo
   tienes 3 habilidades despiertas —Elevar tierra y Hundir
   (Terreno) y Sembrar vida (Vida)—. Explorar no es una
   habilidad, es tu mirada. El resto duerme en tu resonancia y
   se desbloquea al avanzar tu mundo, en el mismo orden que la
   meta: verde → animales → tribu → ciudad → naciones →
   tecnología. Una vez desbloqueada, una habilidad es tuya
   para siempre en ese mundo (queda guardada en su partida),
   aunque el verde baje o una ciudad caiga. En Creativo todo
   está desbloqueado, solo en ese universo aislado, y eso no
   se guarda como desbloqueo de ningún otro modo.
   ============================================================ */
var STARTING_POWERS={raise:true,lower:true,seed:true};
function powerPct(x){ return Math.round((x||0)*100)+"%"; }
function lifeRooted(){
  return stats.vegPct>=0.03||stats.microbePct>=0.03||animals.length>0||era>=2;
}
function greenWorld(){
  return stats.vegPct>=0.07||stats.microbePct>=0.06||animals.length>=4||era>=3;
}
function faunaEstablished(){
  return animals.length>=8||otherHumansCount()>0||cities.length>0||era>=4;
}
function tribeReady(){
  return humans.length>=15||cities.length>0||era>=5;
}
var POWER_UNLOCKS={
  smooth:{short:"moldea 1 vez",
    need:"Moldea el terreno una vez con Elevar tierra o Hundir",
    test:function(){ return !!flags.sculpted; }},
  river:{short:"moldea 1 vez",
    need:"Moldea el terreno una vez con Elevar tierra o Hundir y podrás dibujar tus ríos",
    test:function(){ return !!flags.sculpted; }},
  lake:{short:"moldea 1 vez",
    need:"Moldea el terreno una vez con Elevar tierra o Hundir y podrás crear tus lagos",
    test:function(){ return !!flags.sculpted; }},
  drywater:{short:"moldea 1 vez",
    need:"Moldea el terreno una vez con Elevar tierra o Hundir",
    test:function(){ return !!flags.sculpted; }},
  forest:{short:"3% verde",
    need:"Haz que la vida arraigue: 3% de tierra verde o 3% de océano con vida primitiva",
    test:lifeRooted,
    progress:function(){ return "Ahora: "+powerPct(stats.vegPct)+" verde · "+powerPct(stats.microbePct)+" océano vivo"; }},
  meadow:{short:"3% verde",
    need:"Haz que la vida arraigue: 3% de tierra verde o 3% de océano con vida primitiva",
    test:lifeRooted,
    progress:function(){ return "Ahora: "+powerPct(stats.vegPct)+" verde · "+powerPct(stats.microbePct)+" océano vivo"; }},
  flatten:{short:"7% verde",
    need:"Despierta el planeta: 7% de tierra verde o 6% de océano con vida primitiva",
    test:greenWorld,
    progress:function(){ return "Ahora: "+powerPct(stats.vegPct)+" verde · "+powerPct(stats.microbePct)+" océano vivo"; }},
  rain:{short:"7% verde",
    need:"Despierta el planeta: 7% de tierra verde o 6% de océano con vida primitiva",
    test:greenWorld,
    progress:function(){ return "Ahora: "+powerPct(stats.vegPct)+" verde · "+powerPct(stats.microbePct)+" océano vivo"; }},
  animals:{short:"7% verde",
    need:"Despierta el planeta: 7% de tierra verde o 6% de océano con vida primitiva",
    test:greenWorld,
    progress:function(){ return "Ahora: "+powerPct(stats.vegPct)+" verde · "+powerPct(stats.microbePct)+" océano vivo"; }},
  mountain:{short:"8 animales",
    need:"Ten al menos 8 animales vivos en tu planeta",
    test:faunaEstablished,
    progress:function(){ return "Ahora: "+animals.length+" animales"; }},
  bless:{short:"8 animales",
    need:"Ten al menos 8 animales vivos en tu planeta",
    test:faunaEstablished,
    progress:function(){ return "Ahora: "+animals.length+" animales"; }},
  humans:{short:"8 animales",
    need:"Ten al menos 8 animales vivos en tu planeta",
    test:faunaEstablished,
    progress:function(){ return "Ahora: "+animals.length+" animales"; }},
  desert:{short:"16 animales",
    need:"Ten 16 animales vivos o crea tu primera tribu",
    test:function(){ return animals.length>=16||otherHumansCount()>=8||cities.length>0; },
    progress:function(){ return "Ahora: "+animals.length+" animales"; }},
  snow:{short:"una tribu",
    need:"Crea tu primera tribu",
    test:function(){ return otherHumansCount()>=8||cities.length>0||era>=4; }},
  swamp:{short:"12% verde",
    need:"Cubre el 12% de la tierra de verde, ten 20 animales o funda una ciudad",
    test:function(){ return stats.vegPct>=0.12||animals.length>=20||cities.length>0; },
    progress:function(){ return "Ahora: "+powerPct(stats.vegPct)+" verde · "+animals.length+" animales"; }},
  city:{short:"15 habitantes",
    need:"Haz crecer tu pueblo hasta 15 habitantes",
    test:tribeReady,
    progress:function(){ return "Ahora: "+humans.length+" habitantes"; }},
  storm:{short:"15 habitantes",
    need:"Haz crecer tu pueblo hasta 15 habitantes",
    test:tribeReady,
    progress:function(){ return "Ahora: "+humans.length+" habitantes"; }},
  fire:{short:"15 habitantes",
    need:"Haz crecer tu pueblo hasta 15 habitantes",
    test:tribeReady,
    progress:function(){ return "Ahora: "+humans.length+" habitantes"; }},
  tech:{short:"1 ciudad",
    need:"Funda tu primera ciudad",
    test:function(){ return cities.length>=1; }},
  prosperity:{short:"1 ciudad",
    need:"Funda tu primera ciudad",
    test:function(){ return cities.length>=1; }},
  drought:{short:"1 ciudad",
    need:"Funda tu primera ciudad",
    test:function(){ return cities.length>=1; }},
  peace:{short:"2 ciudades",
    need:"Ten al menos 2 ciudades en tu mundo",
    test:function(){ return cities.length>=2; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades"; }},
  plague:{short:"2 ciudades",
    need:"Ten al menos 2 ciudades en tu mundo",
    test:function(){ return cities.length>=2; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades"; }},
  freeze:{short:"2 ciudades",
    need:"Ten al menos 2 ciudades en tu mundo",
    test:function(){ return cities.length>=2; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades"; }},
  meteor:{short:"2 ciudades",
    need:"Ten al menos 2 ciudades en tu mundo",
    test:function(){ return cities.length>=2; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades"; }},
  war:{short:"3 ciudades",
    need:"Ten al menos 3 ciudades: sin naciones rivales no hay guerra que provocar",
    test:function(){ return cities.length>=3; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades"; }},
  volcano:{short:"3 ciudades",
    need:"Ten al menos 3 ciudades en tu mundo",
    test:function(){ return cities.length>=3; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades"; }},
  quake:{short:"3 ciudades",
    need:"Ten al menos 3 ciudades en tu mundo",
    test:function(){ return cities.length>=3; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades"; }},
  hurricane:{short:"3 ciudades",
    need:"Ten 3 ciudades o lleva una a tecnología 25",
    test:function(){ return cities.length>=3||stats.maxTech>=25; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades · tecnología "+Math.round(stats.maxTech); }},
  eclipse:{short:"tecnología 20",
    need:"Lleva una ciudad a tecnología 20 o ten 3 ciudades",
    test:function(){ return stats.maxTech>=20||cities.length>=3; },
    progress:function(){ return "Ahora: tecnología "+Math.round(stats.maxTech)+" · "+cities.length+" ciudades"; }},
  tsunami:{short:"4 ciudades",
    need:"Ten 4 ciudades o 5.000 habitantes",
    test:function(){ return cities.length>=4||stats.pop>=5000; },
    progress:function(){ return "Ahora: "+cities.length+" ciudades · "+fmt(stats.pop)+" habitantes"; }},
  iceage:{short:"tecnología 50",
    need:"Lleva una ciudad a tecnología 50 o alcanza 10.000 habitantes",
    test:function(){ return stats.maxTech>=50||stats.pop>=10000; },
    progress:function(){ return "Ahora: tecnología "+Math.round(stats.maxTech)+" · "+fmt(stats.pop)+" habitantes"; }},
  meteorshower:{short:"tecnología 55",
    need:"Lleva una ciudad a tecnología 55 o alcanza 15.000 habitantes",
    test:function(){ return stats.maxTech>=55||stats.pop>=15000; },
    progress:function(){ return "Ahora: tecnología "+Math.round(stats.maxTech)+" · "+fmt(stats.pop)+" habitantes"; }},
  /* Regla de El dueño: invocar una invasión es solo de Creativo ∞.
     En Historia y Solitario llegan al azar (mv-26): 30% por ventana
     si la especie vecina que puede alcanzarte está poco desarrollada,
     45% si está desarrollada, menos según tu defensa. */
  invasion:{short:"solo Creativo",
    need:"Solo en Creativo ∞ puedes invocar una invasión alienígena a voluntad. En Historia y Solitario llegan al azar: 30% si tus vecinos espaciales están poco desarrollados, 45% si están desarrollados, y menos cuanto mejor defendido estés",
    test:function(){ return false; }}
};
function unlockedPowersStore(){
  if(!flags||typeof flags!=="object") flags={};
  if(!flags.unlockedPowers||typeof flags.unlockedPowers!=="object")
    flags.unlockedPowers={};
  return flags.unlockedPowers;
}
function toolUnlocked(id){
  if(STARTING_POWERS[id]) return true;
  if(typeof isCreative==="function"&&isCreative()) return true;
  if(unlockedPowersStore()[id]) return true;
  var rule=POWER_UNLOCKS[id];
  return !!(rule&&rule.test());
}
/* Lo bloqueado no se usa por ninguna puerta lateral: las leyes
   globales del planeta (mar, temperatura, lluvias) son poderes de
   Clima y duermen hasta que el planeta despierta (Lluvia); la
   inversión en sectores es obra de Civilización y duerme hasta la
   primera ciudad. En Creativo todo sigue despierto, solo allí. */
function planetLawsUnlocked(){
  return typeof STARTING_POWERS!=="undefined"&&toolUnlocked("rain");
}
function sectorInvestUnlocked(){
  return (typeof isCreative==="function"&&isCreative())||cities.length>=1;
}
function powerUnlockInfo(id){
  var rule=POWER_UNLOCKS[id];
  if(!rule) return null;
  return {short:rule.short,need:rule.need,
    progress:rule.progress?rule.progress():""};
}
function unlockedPowerCount(){
  return TOOLS.filter(function(t){ return toolUnlocked(t.id); }).length;
}
function categoryUnlockedCount(catId){
  return TOOLS.filter(function(t){
    return t.cat===catId&&toolUnlocked(t.id);
  }).length;
}
/* Orden en que despiertan: el candado de una categoría anuncia
   siempre la próxima habilidad que se abrirá, no la primera de
   la lista (en Desastres, Incendio llega antes que Meteorito). */
var POWER_UNLOCK_ORDER=["smooth","river","lake","drywater","forest","meadow","flatten","rain",
  "animals","mountain","bless","humans","desert","snow","swamp",
  "fire","storm","city","drought","tech","prosperity","meteor",
  "freeze","plague","peace","volcano","quake","hurricane","eclipse",
  "war","tsunami","iceage","meteorshower","invasion"];
function nextLockedInCategory(catId){
  var locked=TOOLS.filter(function(t){
    return t.cat===catId&&!toolUnlocked(t.id);
  }).sort(function(a,b){
    return POWER_UNLOCK_ORDER.indexOf(a.id)-POWER_UNLOCK_ORDER.indexOf(b.id);
  });
  return locked.length?locked[0]:null;
}
function powerLockMessage(tool){
  var info=powerUnlockInfo(tool.id);
  if(!info) return tool.name+" todavía duerme en tu resonancia.";
  return "🔒 "+tool.name+" se desbloquea así: "+info.need+
    (info.progress?". "+info.progress+".":".");
}
var recentUnlocks={}, lastPowerFlags=null;
/* Guarda los desbloqueos ganados y anuncia los nuevos. La primera
   sincronización de cada mundo (al cargar, cambiar de modo o bajar
   a un planeta) es silenciosa: una partida antigua recupera las
   habilidades que su avance ya merece sin una lluvia de avisos. */
function syncPowerUnlocks(){
  if(typeof isCreative==="function"&&isCreative()){
    lastPowerFlags=flags; return [];
  }
  var silent=lastPowerFlags!==flags;
  lastPowerFlags=flags;
  var store=unlockedPowersStore(), newly=[];
  TOOLS.forEach(function(t){
    if(STARTING_POWERS[t.id]||store[t.id]) return;
    var rule=POWER_UNLOCKS[t.id];
    if(rule&&rule.test()){ store[t.id]=true; newly.push(t); }
  });
  /* Si el mundo actual no tiene despierta la habilidad elegida
     (cambio de modo o partida cargada), vuelve a Explorar. */
  var current=toolById(currentTool);
  if(current&&!toolUnlocked(current.id)) selectTool("explore");
  if(newly.length){
    newly.forEach(function(t){ recentUnlocks[t.id]=Date.now(); });
    renderCategories(); renderTools();
    if(typeof syncPlanetControls==="function") syncPlanetControls();
    if(!silent&&started&&
       !(typeof observerMode==="function"&&observerMode())){
      var names=newly.map(function(t){ return t.name; }).join(" · ");
      /* Aviso breve aunque despierten muchas a la vez: la lista
         completa queda en la Crónica y en el árbol de tecnología. */
      toast(newly.length===1
        ? "✦ Nueva habilidad desbloqueada: "+names
        : newly.length<=3
          ? "✦ Nuevas habilidades desbloqueadas: "+names
          : "✦ "+newly.length+" nuevas habilidades desbloqueadas");
      logEvent("Tu resonancia despierta: "+
        (newly.length===1?"nueva habilidad":"nuevas habilidades")+
        " — "+names+". Ya "+(newly.length===1?"es tuya":"son tuyas")+
        " para siempre en este mundo ("+unlockedPowerCount()+"/"+
        TOOLS.length+").","major");
      if(typeof sfx!=="undefined"&&sfx.objective) sfx.objective();
      vibrate([16,40,16]);
    }
  }
  return newly;
}
function selectCategory(catId,opts){
  var first=TOOLS.filter(function(t){
    return t.cat===catId&&toolUnlocked(t.id);
  })[0];
  if(!first){
    var next=nextLockedInCategory(catId);
    if(opts&&opts.user&&next){
      toast(powerLockMessage(next));
      if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
      vibrate([30,40,30]);
    }
    renderCategories();
    return false;
  }
  return selectTool(first.id,opts);
}
function renderCategories(){
  var row=$("catRow");
  row.innerHTML="";
  var explore=document.createElement("button");
  explore.type="button"; explore.className="cat-btn explore"; explore.dataset.cat="explore";
  explore.innerHTML=iconSvg("explore")+"<span>Explorar</span><kbd>0</kbd>";
  explore.setAttribute("aria-pressed",currentTool==="explore"?"true":"false");
  explore.title="Explorar y girar el planeta (0)";
  explore.addEventListener("click",function(){ ensureAudio(); selectTool("explore",{user:true}); });
  row.appendChild(explore);
  CATEGORIES.forEach(function(cat,i){
    var b=document.createElement("button");
    b.type="button"; b.className="cat-btn"; b.dataset.cat=cat.id;
    var total=TOOLS.filter(function(t){ return t.cat===cat.id; }).length;
    var open=categoryUnlockedCount(cat.id);
    var locked=open===0;
    if(locked) b.classList.add("cat-locked");
    b.innerHTML=iconSvg(CAT_ICONS[cat.id]||"explore")+"<span>"+cat.name+"</span>"+
      (locked
        ? '<span class="cat-lock" aria-hidden="true">'+iconSvg("lock")+"</span>"
        : '<span class="cat-count">'+open+"/"+total+"</span>")+
      "<kbd>"+(i+1)+"</kbd>";
    b.setAttribute("aria-pressed",currentCat===cat.id&&currentTool!=="explore"?"true":"false");
    if(locked) b.setAttribute("aria-disabled","true");
    if(typeof observerMode==="function"&&observerMode()){
      b.disabled=true;
      b.title="Bloqueado en un planeta ajeno: solo puedes observar";
    }else if(locked){
      var next=nextLockedInCategory(cat.id);
      b.title=cat.name+" · bloqueado — "+(next?powerLockMessage(next):"")+" ("+(i+1)+")";
    }else b.title=cat.name+" · "+open+" de "+total+" habilidades ("+(i+1)+")";
    b.addEventListener("click",function(){
      ensureAudio();
      selectCategory(cat.id,{user:true});
    });
    row.appendChild(b);
  });
}
var EXPLORE_ACTIONS=[
  {id:"view-planet",icon:"explore",name:"Planeta entero",cost:"vista"},
  {id:"follow",icon:"humans",name:"Seguir a un ser",cost:"cámara"},
  {id:"photo",icon:"bless",name:"Foto del planeta",cost:"guardar"}
];
function renderTools(){
  var grid=$("tools");
  grid.innerHTML="";
  if(currentTool==="explore"){
    EXPLORE_ACTIONS.forEach(function(a){
      var b=document.createElement("button");
      b.type="button"; b.className="tool-btn explore-action"; b.dataset.action=a.id;
      var cost=a.id==="minimap"?(SETTINGS.minimap?"ocultar":"mostrar"):a.cost;
      b.innerHTML=iconSvg(a.icon)+'<span class="t-name">'+a.name+'</span><span class="t-cost">'+cost+"</span>";
      b.addEventListener("click",function(){ ensureAudio(); exploreAction(a.id); });
      grid.appendChild(b);
    });
  }else{
    TOOLS.filter(function(t){return t.cat===currentCat;}).forEach(function(t){
      var b=document.createElement("button");
      b.type="button"; b.className="tool-btn"; b.dataset.tool=t.id;
      var unlocked=toolUnlocked(t.id);
      b.setAttribute("aria-pressed",currentTool===t.id?"true":"false");
      if(unlocked){
        var shownCost=Math.round(powerFaithCost(t.cost)*10)/10;
        var shownCostText=String(shownCost).replace(".",",");
        b.setAttribute("aria-label",t.name+", cuesta "+shownCostText+" de fe"+(t.cont?" por segundo":""));
        b.title=t.name+" — "+t.desc;
        if(faith<shownCost) b.classList.add("cant-afford");
        if(recentUnlocks[t.id]&&Date.now()-recentUnlocks[t.id]<9000)
          b.classList.add("just-unlocked");
        b.innerHTML=iconSvg(t.icon)+'<span class="t-name">'+t.name+'</span><span class="t-cost">'+
          shownCostText+" fe"+(t.cont?"/s":"")+"</span>";
      }else{
        var info=powerUnlockInfo(t.id);
        b.classList.add("locked");
        b.setAttribute("aria-disabled","true");
        b.setAttribute("aria-label",t.name+", bloqueada. "+(info?info.need:""));
        b.title=powerLockMessage(t);
        b.innerHTML=iconSvg(t.icon)+
          '<span class="t-lock" aria-hidden="true">'+iconSvg("lock")+"</span>"+
          '<span class="t-name">'+t.name+'</span><span class="t-cost">🔒 '+
          (info?info.short:"bloqueada")+"</span>";
      }
      b.addEventListener("click",function(){ ensureAudio(); selectTool(t.id,{user:true}); });
      grid.appendChild(b);
    });
  }
  var desc=$("toolDesc");
  if(currentTool==="explore"){
    desc.innerHTML=(typeof observerMode==="function"&&observerMode())
      ? "<strong>Modo observador:</strong> este planeta no es tuyo. Gira, acerca el zoom y conoce a sus seres, pero no puedes interferir en su evolución."
      : IS_COARSE
      ? "<strong>Explorar:</strong> un dedo gira, pellizco para zoom, doble toque para acercarte y mantén pulsado para conocer un lugar o personaje."
      : "<strong>Explorar:</strong> arrastra para girar y usa la rueda para zoom, del planeta entero a entre las calles. Clic en una criatura o ciudad para conocerla.";
  }else{
    var tool=toolById(currentTool);
    if(tool) desc.innerHTML="<strong>"+tool.name+":</strong> "+tool.desc+
      (tool.cont
        ? (IS_COARSE?" <em>(pinta arrastrando · dos dedos para girar)</em>":" <em>(arrastra para pintar · clic derecho para girar)</em>")
        : " <em>(toca el planeta para aplicarlo)</em>");
  }
  if(typeof syncSpeciesPicker==="function") syncSpeciesPicker();
}
function selectTool(id,opts){
  if(id!=="explore"&&typeof observerMode==="function"&&observerMode()){
    id="explore";
    if(opts&&opts.user) toast("Modo observador: tus poderes solo funcionan en tu planeta.");
  }
  var wanted=toolById(id);
  if(wanted&&!toolUnlocked(id)){
    if(opts&&opts.user){
      toast(powerLockMessage(wanted));
      if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
      vibrate([30,40,30]);
    }
    var current=toolById(currentTool);
    if(currentTool===id||(current&&!toolUnlocked(currentTool)))
      selectTool("explore");
    else { renderCategories(); renderTools(); }
    return false;
  }
  currentTool=id;
  var tool=toolById(id);
  if(tool) currentCat=tool.cat;
  stage.classList.toggle("painting",id!=="explore");
  stage.classList.toggle("exploring",id==="explore");
  var showBrush=!!(tool&&tool.cont);
  var brushRow=$("brushRow"), brushToggle=$("brushToggle");
  if(brushRow) brushRow.hidden=!showBrush;
  if(brushToggle) brushToggle.hidden=!showBrush;
  renderCategories(); renderTools();
  syncBrushLabel();
  updateBrushRing();
  if(opts&&opts.user){ vibrate(8); if(typeof sfx!=="undefined"&&sfx.ui) sfx.ui(); }
  return true;
}
function refreshToolAfford(){
  var btns=$("tools").children;
  for(var i=0;i<btns.length;i++){
    var t=toolById(btns[i].dataset.tool);
    if(t) btns[i].classList.toggle("cant-afford",
      toolUnlocked(t.id)&&faith<powerFaithCost(t.cost));
  }
}

var deniedAt=0;
/* Coste real de fe de un poder. La Tienda del Umbral (mv-18) lo
   envuelve para aplicar el descuento permanente de la reliquia
   «Manos del Creador»: botones, pincel y reembolsos usan el mismo
   número, así el descuento se ve y nunca se puede explotar. */
function powerFaithCost(amount){ return amount; }
function spendFaith(amount){
  if(typeof isCreative==="function"&&isCreative()){
    ensureFaithEconomy().spent+=amount; faith=Math.max(faith,999999); return true;
  }
  if(faith>=amount){ faith-=amount; ensureFaithEconomy().spent+=amount; return true; }
  if(time-deniedAt>2.2){
    deniedAt=time;
    toast("No tienes fe suficiente. Haz crecer vida y población próspera, compromete tu balanza (bueno o malo), o consigue fe en la Tienda del Umbral.");
    sfx.denied();
    vibrate([35,45,35]);
    if(faithChip){
      faithChip.classList.remove("denied");
      void faithChip.offsetWidth;
      faithChip.classList.add("denied");
    }
  }
  return false;
}

/* Aplica un poder continuo durante dt segundos */
function applyContinuous(tool,lat,lon,dt){
  textureUrgent=true;
  var radius=effectiveBrushDeg()*D2R, p=brushPower;
  var ci=cellAt(lat,lon);
  switch(tool.id){
    case "raise":
      brushCells(lat,lon,radius,function(i,w){
        height[i]=clamp(height[i]+0.30*w*p*dt,-0.85,1.0);
        if(height[i]>seaLevel&&moist[i]>0.95) moist[i]=0.55;
      });
      flags.sculpted=true; terrainDirty=true; textureDirty=true;
      if(Math.random()<dt*8) burst(lat+rand(-radius,radius)*0.6,lon+rand(-radius,radius)*0.6,"#c9b8a3",3,0.03,0.03);
      break;
    case "lower":
      brushCells(lat,lon,radius,function(i,w){
        height[i]=clamp(height[i]-0.30*w*p*dt,-0.85,1.0);
        if(height[i]<=seaLevel){ veg[i]=0; farm[i]=0; owner[i]=-1; }
      });
      flags.sculpted=true; terrainDirty=true; textureDirty=true;
      if(Math.random()<dt*8) burst(lat+rand(-radius,radius)*0.6,lon+rand(-radius,radius)*0.6,"#8ecbff",3,0.03,0.03);
      break;
    case "mountain":
      brushCells(lat,lon,radius,function(i,w){
        height[i]=clamp(height[i]+0.55*w*w*p*dt,-0.85,1.05);
        veg[i]*=(1-w*dt*0.8);
      });
      flags.sculpted=true; terrainDirty=true; textureDirty=true;
      break;
    case "flatten":
      if(strokeTargetH===null) strokeTargetH=height[ci];
      brushCells(lat,lon,radius,function(i,w){
        height[i]=lerp(height[i],strokeTargetH,clamp(w*p*dt*2.2,0,1));
      });
      flags.sculpted=true; terrainDirty=true; textureDirty=true;
      break;
    case "smooth":
      brushCells(lat,lon,radius,function(i,w){
        var x=i%GW, y=Math.floor(i/GW);
        var avg=(height[idx(x-1,y)]+height[idx(x+1,y)]+height[idx(x,clamp(y-1,0,GH-1))]+height[idx(x,clamp(y+1,0,GH-1))])/4;
        height[i]=lerp(height[i],avg,clamp(w*p*dt*2.6,0,1));
      });
      flags.sculpted=true; terrainDirty=true; textureDirty=true;
      break;
    case "forest":
      markLifeStarted("forest");
      brushCells(lat,lon,radius,function(i,w){
        if(isLand(i)){ veg[i]=clamp(veg[i]+0.55*w*p*dt,0,1); moist[i]=clamp(moist[i]+0.25*w*dt,0,1); fert[i]=clamp(fert[i]+0.1*w*dt,0,1); }
        else microbe[i]=clamp(microbe[i]+0.4*w*dt,0,1);
      });
      textureDirty=true;
      if(Math.random()<dt*6) burst(lat+rand(-radius,radius)*0.7,lon+rand(-radius,radius)*0.7,"#3ddc97",3,0.025,0.035);
      break;
    case "meadow":
      markLifeStarted("meadow");
      brushCells(lat,lon,radius,function(i,w){
        if(isLand(i)){ veg[i]=clamp(veg[i]+(0.55-veg[i])*w*p*dt*1.6,0,1); fert[i]=clamp(fert[i]+0.3*w*dt,0,1); moist[i]=clamp(moist[i]+0.15*w*dt,0,1); }
      });
      textureDirty=true;
      break;
    case "desert":
      brushCells(lat,lon,radius,function(i,w){
        if(isLand(i)){ moist[i]=clamp(moist[i]-0.6*w*p*dt,0,1); veg[i]=clamp(veg[i]-0.7*w*p*dt,0,1); farm[i]*=(1-w*dt); tempAnom[i]+=w*7*dt; }
      });
      textureDirty=true;
      break;
    case "snow":
      brushCells(lat,lon,radius,function(i,w){
        tempAnom[i]-=26*w*p*dt; moist[i]=clamp(moist[i]+0.2*w*dt,0,1);
        if(isLand(i)) snowCover[i]=clamp(snowCover[i]+dt*0.6*w,0,1);
      });
      textureDirty=true;
      spawnPrecipitation(lat+rand(-radius,radius),lon+rand(-radius,radius),"nieve",1.5,rand(0,6.28),dt*2);
      break;
    case "swamp":
      markLifeStarted("swamp");
      brushCells(lat,lon,radius,function(i,w){
        if(isLand(i)){ moist[i]=clamp(moist[i]+0.8*w*p*dt,0,1); veg[i]=clamp(veg[i]+0.4*w*dt,0,1); height[i]=clamp(height[i]-0.05*w*dt,-0.85,1); }
      });
      textureDirty=true; terrainDirty=true;
      break;
    case "river":
      if(typeof paintManualWater==="function")
        paintManualWater("river",lat,lon,radius*0.32,dt,p);
      if(Math.random()<dt*9) burst(lat+rand(-radius,radius)*0.25,lon+rand(-radius,radius)*0.25,"#7fd4ff",3,0.025,0.035);
      if(Math.random()<dt*1.8) sfx.rain();
      break;
    case "lake":
      if(typeof paintManualWater==="function")
        paintManualWater("lake",lat,lon,radius*0.85,dt,p);
      if(Math.random()<dt*9) burst(lat+rand(-radius,radius)*0.6,lon+rand(-radius,radius)*0.6,"#7fd4ff",3,0.025,0.035);
      if(Math.random()<dt*1.8) sfx.rain();
      break;
    case "drywater":
      if(typeof paintManualWater==="function")
        paintManualWater("dry",lat,lon,radius*0.55,dt,p);
      if(Math.random()<dt*7) burst(lat+rand(-radius,radius)*0.4,lon+rand(-radius,radius)*0.4,"#e8d9b0",3,0.025,0.03);
      break;
    case "seed":
      markLifeStarted("seed");
      brushCells(lat,lon,radius,function(i,w){
        if(isLand(i)){ veg[i]=clamp(veg[i]+0.5*w*p*dt,0,1); fert[i]=clamp(fert[i]+0.25*w*dt,0,1); moist[i]=clamp(moist[i]+0.12*w*dt,0,1); scorch[i]=Math.max(0,scorch[i]-w*dt*0.5); }
        else microbe[i]=clamp(microbe[i]+0.65*w*p*dt,0,1);
      });
      textureDirty=true;
      if(Math.random()<dt*9) burst(lat+rand(-radius,radius)*0.7,lon+rand(-radius,radius)*0.7,"#a8ffb8",3,0.03,0.04);
      if(Math.random()<dt*2.2) sfx.seed();
      break;
    case "bless":
      markLifeStarted("bless");
      brushCells(lat,lon,radius,function(i,w){
        if(isLand(i)){ veg[i]=clamp(veg[i]+0.3*w*dt,0,1); fert[i]=clamp(fert[i]+0.2*w*dt,0,1); }
        else microbe[i]=clamp(microbe[i]+0.3*w*dt,0,1);
        scorch[i]=Math.max(0,scorch[i]-w*dt*0.7);
      });
      animals.forEach(function(a){ if(angDist(lat,lon,a.lat,a.lon)<radius) a.energy=clamp(a.energy+dt*16,0,100); });
      humans.forEach(function(hu){ if(angDist(lat,lon,hu.lat,hu.lon)<radius) hu.energy=clamp(hu.energy+dt*16,0,100); });
      cities.forEach(function(c){
        if(angDist(lat,lon,c.lat,c.lon)<radius+0.08){
          c.pop*=1+dt*0.03; c.happiness=clamp(c.happiness+dt*0.12,0.1,1);
        }
      });
      textureDirty=true;
      if(Math.random()<dt*12) spawnParticle(lat+rand(-radius,radius),lon+rand(-radius,radius),rand(0.03,0.1),{color:"#ffd166",life:1.1,size:3,vAlt:0.03});
      break;
    case "rain":
      brushCells(lat,lon,radius,function(i,w){
        moist[i]=clamp(moist[i]+0.85*w*p*dt,0,1);
        if(isLand(i)&&lifeStarted&&veg[i]>0.01) veg[i]=clamp(veg[i]+0.14*w*dt,0,1);
        tempAnom[i]-=w*3*dt;
      });
      for(var f=fires.length-1;f>=0;f--){
        var fx=fires[f].i%GW, fy=Math.floor(fires[f].i/GW);
        if(angDist(lat,lon,cellLat(fy),cellLon(fx))<radius) fires.splice(f,1);
      }
      textureDirty=true;
      for(var r=0;r<4;r++) spawnPrecipitation(lat+rand(-radius,radius),lon+rand(-radius,radius),"lluvia",1.3,rand(0,6.28),0.05);
      if(Math.random()<dt*1.6) sfx.rain();
      break;
    case "drought":
      brushCells(lat,lon,radius,function(i,w){
        tempAnom[i]+=24*w*p*dt;
        if(isLand(i)){ moist[i]=clamp(moist[i]-0.5*w*p*dt,0,1); veg[i]=clamp(veg[i]-0.35*w*p*dt,0,1); }
      });
      textureDirty=true;
      break;
    case "freeze":
      brushCells(lat,lon,radius*1.25,function(i,w){
        tempAnom[i]-=34*w*p*dt;
        if(isLand(i)) veg[i]=clamp(veg[i]-0.2*w*dt,0,1);
      });
      textureDirty=true;
      spawnPrecipitation(lat+rand(-radius,radius),lon+rand(-radius,radius),"nieve",1.4,rand(0,6.28),dt*2);
      brushCells(lat,lon,radius,function(i2,w2){ if(isLand(i2)) snowCover[i2]=clamp(snowCover[i2]+dt*0.5*w2,0,1); });
      break;
    case "fire":
      brushCells(lat,lon,radius,function(i,w){
        if(isLand(i)&&veg[i]>0.3&&w>0.35&&Math.random()<dt*3) startFire(i);
      });
      if(Math.random()<dt*10) spawnParticle(lat+rand(-radius,radius)*0.6,lon+rand(-radius,radius)*0.6,0.03,{color:choice(["#ff8a3d","#ffb02e"]),life:0.8,size:3.6,vAlt:0.04});
      break;
  }
}

/* Aplica un poder instantáneo */
function applyInstant(tool,lat,lon){
  textureUrgent=true;
  var ci=cellAt(lat,lon), land=isLand(ci);
  switch(tool.id){
    case "animals": {
      markLifeStarted("animals");
      if(typeof spawnFaunaGroup==="function"){
        var refundAnimals=function(msg){
          toast(msg);
          faith+=powerFaithCost(tool.cost);
          ensureFaithEconomy().spent=Math.max(0,
            ensureFaithEconomy().spent-powerFaithCost(tool.cost));
        };
        var chosenId=typeof chosenSpeciesId!=="undefined"?chosenSpeciesId:null;
        var chosenDef=chosenId&&typeof FAUNA!=="undefined"?FAUNA[chosenId]:null;
        if(chosenDef&&chosenDef.kind==="fish"&&land&&
           !(typeof nearFreshWater==="function"&&nearFreshWater(lat,lon,0.035))){
          refundAnimals("Los peces necesitan agua: toca el mar, un río o un lago —o crea uno con Crear lago—.");
          return;
        }
        if(chosenDef&&(chosenDef.kind==="herb"||chosenDef.kind==="pred")&&!land){
          refundAnimals("Las "+chosenDef.plural+" necesitan tierra firme.");
          return;
        }
        var adaptedBiome=typeof biomeIdAt==="function"&&
          ["desierto","tundra","cordillera","playa","cumbre"].indexOf(biomeIdAt(ci,lat))>=0;
        if(land&&veg[ci]<=0.12&&!adaptedBiome&&!(typeof nearFreshWater==="function"&&nearFreshWater(lat,lon,0.07))){
          refundAnimals("Aquí no hay comida: siembra vida primero y luego crea animales.");
          return;
        }
        var createdFauna=chosenDef&&typeof spawnChosenSpecies==="function"
          ? spawnChosenSpecies(chosenId,lat,lon)
          : spawnFaunaGroup(lat,lon);
        if(!land) microbe[ci]=clamp(microbe[ci]+0.5,0,1);
        var biomeHere=typeof biomeAt==="function"?biomeAt(lat,lon).name:"";
        var habitatNote="";
        if(chosenDef&&typeof speciesSuitableHere==="function"&&
           !speciesSuitableHere(chosenId,lat,lon))
          habitatNote=" · Ojo: aquí no es su hábitat (vive en "+
            chosenDef.biomes.map(function(x){
              return typeof BIOMES!=="undefined"&&BIOMES[x]?BIOMES[x].name:x;
            }).slice(0,2).join(", ")+"); buscarán comida o migrarán";
        toast((land?"🦌 ":"🐟 ")+faunaSummaryText(createdFauna)+
          (biomeHere?" · "+biomeHere:"")+habitatNote);
      }else if(!land){
        for(var k=0;k<6;k++) spawnAnimal("fish",lat+rand(-0.06,0.06),lon+rand(-0.06,0.06));
        microbe[ci]=clamp(microbe[ci]+0.5,0,1);
        toast("🐟 Peces creados");
      }else{
        toast("Aquí no hay comida: siembra vida primero y luego crea animales.");
        faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return;
      }
      burst(lat,lon,"#ffb8d1",18,0.05,0.04); sfx.pop();
      break;
    }
    case "humans": {
      markLifeStarted("humans");
      if(!land){ toast("Los habitantes necesitan tierra firme."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      var tribe=newTribe();
      for(var p=0;p<8;p++) spawnHuman(lat+rand(-0.05,0.05),lon+rand(-0.05,0.05),tribe.id);
      logEvent("Creas a la tribu de los "+tribe.name+" con tus propias manos.","major");
      toast("🧑‍🤝‍🧑 Tribu de los "+tribe.name+" creada");
      burst(lat,lon,"#ffd166",24,0.05,0.04); sfx.bless();
      renderNations();
      break;
    }
    case "plague": {
      damageCreatures(lat,lon,0.30,85);
      damageCities(lat,lon,0.34,0.42);
      brushCells(lat,lon,0.28,function(i,w){ if(isLand(i)) veg[i]*=(1-w*0.35); });
      burst(lat,lon,"#9fe870",34,0.07,0.05);
      logEvent("Una plaga se extiende por la región.","bad");
      toast("☠ Plaga desatada");
      noiseBurst(0.7,0.12,300);
      textureDirty=true;
      break;
    }
    case "eclipse":
      rareEvent("eclipse");
      break;
    case "iceage":
      rareEvent("eraHielo");
      break;
    case "meteorshower": {
      for(var ms=0;ms<8;ms++){
        pendingMeteors.push({
          lat:clamp(lat+rand(-0.42,0.42),-1.35,1.35),
          lon:wrapLon(lon+rand(-0.5,0.5)),
          power:rand(0.55,1.1)*brushPower,delay:ms*rand(0.7,1.5)
        });
      }
      logEvent("Desatas una lluvia de meteoros sobre tu planeta.","bad");
      toast("☄☄ ¡Lluvia de meteoros!");
      sfx.boom();
      break;
    }
    case "prosperity": {
      var pc2=nearestCity(lat,lon,0.95);
      if(!pc2){ toast("No hay ninguna nación cerca para bendecir."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      var pt2=tribes[pc2.tribe];
      if(pt2){
        ensureLeader(pt2);
        pt2.treasury=(pt2.treasury||0)+420;
        pt2.prosperity=clamp((pt2.prosperity||0.5)+0.16,0,1);
        pt2.stability=clamp((pt2.stability||0.7)+0.14,0,1);
        if(pt2.leader) pt2.leader.popularity=clamp(pt2.leader.popularity+0.16,0,0.99);
        cities.forEach(function(c){
          if(c.tribe===pt2.id){
            c.happiness=clamp(c.happiness+0.16,0.1,1);
            c.infra=clamp((c.infra||0.55)+0.12,0,1);
            if(c.project) c.projectProgress+=3;
          }
        });
        burst(pc2.lat,pc2.lon,"#ffd166",30,0.05,0.06);
        logEvent("Bendices a los "+pt2.name+" con prosperidad: su líder "+(pt2.leader?pt2.leader.name:"")+" lo celebra con su pueblo.","major");
        toast("✦ Prosperidad para los "+pt2.name);
        sfx.bless(); buildingsDirty=true; renderNations();
      }
      break;
    }
    case "storm": {
      var st1=spawnStorm(lat,lon,false);
      if(st1){ onStormStart(false,st1); sfx.thunder(); }
      break;
    }
    case "hurricane": {
      var st2=spawnStorm(lat,lon,true);
      if(st2){ onStormStart(true,st2); sfx.thunder(); }
      break;
    }
    case "meteor":
      launchMeteor(lat,lon,brushPower);
      logEvent("Lanzas un meteorito contra tu propio planeta.","bad");
      break;
    case "volcano":
      eruptVolcano(lat,lon,brushPower,false);
      break;
    case "quake":
      earthquake(lat,lon,brushPower,false);
      break;
    case "tsunami":
      waves.push({lat:lat,lon:lon,radius:0.03,life:9});
      logEvent("Levantas un tsunami desde el océano.","bad");
      toast("🌊 ¡Tsunami!");
      noiseBurst(1.0,0.16,500);
      break;
    case "city": {
      markLifeStarted("city");
      if(!land){ toast("Una ciudad necesita tierra firme."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      if(nearestCity(lat,lon,0.16)){ toast("Demasiado cerca de otra ciudad."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      /* Ahí manda otra facción: tu ciudad no puede nacer
         sobre la colonia del Destructor (mv-30) */
      if(typeof colonyBlocksFounding==="function"&&colonyBlocksFounding(lat,lon)){ toast("Ahí está la colonia del Destructor: tu ciudad no puede nacer sobre su suelo. Fúndala fuera de su escudo."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      var near=nearestCity(lat,lon,0.9);
      var tid=near?near.tribe:newTribe().id;
      var c=foundCity(lat,lon,tid);
      c.pop=rand(180,340); c.tech=rand(4,8);
      for(var q=0;q<5;q++) spawnHuman(lat+rand(-0.04,0.04),lon+rand(-0.04,0.04),tid);
      brushCells(lat,lon,0.14,function(i){ if(isLand(i)) owner[i]=tid; });
      textureDirty=true;
      break;
    }
    case "tech": {
      var city=nearestCity(lat,lon,0.75);
      if(!city){ toast("No hay ninguna ciudad cerca para inspirar."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      city.tech=clamp(city.tech+1.2,0,100); /* inspiracion: empuja, no salta la puerta de sabiduria */
      city.pop*=1.03; city.happiness=clamp(city.happiness+0.15,0.1,1);
      burst(city.lat,city.lon,"#ffd166",30,0.05,0.06);
      logEvent(city.name+" recibe tu inspiración y salta a la era de "+techStage(city.tech)+".","major");
      toast("💡 "+city.name+": tecnología "+Math.round(city.tech));
      sfx.bless(); buildingsDirty=true; renderNations();
      break;
    }
    case "war": {
      if(cities.length<2){ toast("Hacen falta al menos dos ciudades."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      var sorted=cities.slice().sort(function(a,b){
        return angDist(lat,lon,a.lat,a.lon)-angDist(lat,lon,b.lat,b.lon);
      });
      var a=sorted[0], bCity=null;
      for(var s2=1;s2<sorted.length;s2++) if(sorted[s2].tribe!==a.tribe){ bCity=sorted[s2]; break; }
      if(!bCity){ toast("Solo hay una nación en el mundo."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      var ta=tribes[a.tribe], tb=tribes[bCity.tribe];
      addRelation(ta.id,tb.id,-46);
      relationMetaFor(ta.id,tb.id).grudge=clamp(relationMetaFor(ta.id,tb.id).grudge+26,0,100);
      if(!declareWar(ta,tb,"divina")){
        logEvent("Los "+ta.name+" y los "+tb.name+" ya están en guerra: tu discordia aviva el fuego.","bad");
        toast("⚔ La guerra entre "+ta.name+" y "+tb.name+" se recrudece");
      }
      renderNations();
      break;
    }
    case "peace": {
      var pc=nearestCity(lat,lon,0.9);
      if(!pc){ toast("No hay ninguna nación cerca."); faith+=powerFaithCost(tool.cost); ensureFaithEconomy().spent=Math.max(0,ensureFaithEconomy().spent-powerFaithCost(tool.cost)); return; }
      var pt=tribes[pc.tribe];
      pt.atWar.slice().forEach(function(oid){
        var other=tribes[oid];
        if(other) makePeace(pt,other,true);
      });
      pt.atWar=[];
      pt.aggression=Math.max(0.05,pt.aggression-0.25);
      cities.forEach(function(c){ if(c.tribe===pt.id){ c.happiness=clamp(c.happiness+0.2,0.1,1); c.tech=clamp(c.tech+0.6,0,100); } });
      burst(pc.lat,pc.lon,"#a8ffb8",26,0.05,0.05);
      logEvent("Bendices a los "+pt.name+" con paz y prosperidad comercial.","major");
      toast("🕊 Paz para los "+pt.name);
      sfx.bless(); renderNations();
      break;
    }
  }
}

/* ================= Escena 3D: detalle por niveles (LOD) =================
   Todo el mundo se renderiza en 3D; lo único 2D que queda es de apoyo:
   el minimapa, las etiquetas de ciudad, los marcadores lejanos y las
   partículas. El detalle se reparte como en Google Earth:
     · Vista planetaria: textura 4K con mipmaps + anisotropía, nubes,
       atmósfera, etiquetas y marcadores de vida.
     · Vista continental/regional: bosques de árboles 3D por bioma,
       asentamientos con su arquitectura según la era, carreteras,
       rutas marítimas, barcos y aviones.
     · Vista local: seres 2D pequeños (láminas planas orientadas a la
       cámara, en proporción a la ciudad), autos proporcionados a sus
       carreteras, fachadas con ventanas, sombras en tiempo real y
       microdetalle procedural del terreno en el shader.
   Las piezas repetidas usan InstancedMesh (una llamada de dibujo por
   tipo de pieza), así miles de árboles, edificios y partes de criatura
   cuestan muy poco. */
var three={ready:false};
/* Escala urbana única (radio del planeta = 1). Todo lo que se mueve
   por una ciudad deriva de estas medidas, para que nada quede
   desproporcionado:
     · Vías: avenida 0,0050 de ancho (dos carriles), anillo 0,0046,
       calle secundaria 0,0030 y carretera entre ciudades 0,0048.
     · Autos: el ancho es el 38% de la avenida —cabe en su carril con
       aire a los lados y dos autos se cruzan sin tocarse— y el largo
       es 2,45 veces el ancho. El camión es algo más ancho y largo,
       pero sigue dentro de su carril. Antes el auto medía 0,0040 de
       ancho y 0,0090 de largo: ocupaba casi toda la avenida y era tan
       largo como una casa.
     · Seres 2D: un adulto mide 0,0021 de alto, menos que un piso de
       edificio (0,0029) y menos de la mitad del largo de un auto.
       Vistos desde la ciudad son pulguitas, como pidió el dueño; su
       identidad, oficio y familia siguen en la simulación (mv-14).
   mv-07 dibuja las vías con ROAD_W y mv-08 coloca autos y seres con
   las medidas CAR, TRUCK y BEING: si cambia un ancho de vía, el auto
   y el carril cambian con él. */
var ROAD_W={
  avenue:0.0050, avenueDirt:0.0038,
  ring:0.0046, ringDirt:0.0034,
  outerRing:0.0042, outerRingDirt:0.0032,
  secondary:0.0030, secondaryDirt:0.0026,
  highway:0.0048, highwayDirt:0.0036
};
var LANE_OFFSET=ROAD_W.highway/4;          /* centro de cada carril */
var CAR_W=ROAD_W.avenue*0.38, CAR_L=CAR_W*2.45, CAR_H=0.00105;
var TRUCK_W=ROAD_W.avenue*0.43, TRUCK_L=TRUCK_W*3.2, TRUCK_H=0.00155;
var BEING_H=0.0021, BEING_W=0.00115;       /* adulto típico, en 2D */
var _frame=null,_mat4=null,_quat=null,_quat2=null,_euler=null,_posV=null,_scaleV=null,_colorTmp=null,_basisM=null;
function ensureTemps(){
  if(_frame||typeof THREE==="undefined") return;
  _frame={
    normal:new THREE.Vector3(),left:new THREE.Vector3(),forward:new THREE.Vector3(),
    baseR:1,unit:1,lat:0,lon:0,heading:0
  };
  _mat4=new THREE.Matrix4(); _basisM=new THREE.Matrix4();
  _quat=new THREE.Quaternion(); _quat2=new THREE.Quaternion();
  _euler=new THREE.Euler(); _posV=new THREE.Vector3(); _scaleV=new THREE.Vector3();
  _colorTmp=new THREE.Color();
}
/* Marco local sobre la esfera: +X izquierda, +Y arriba (normal),
   +Z hacia donde mira el objeto (heading). */
function setFrame(frame,lat,lon,heading,alt,unit){
  var d=dirFromLatLon(lat,lon);
  var sinLat=Math.sin(lat),cosLat=Math.cos(lat),sinLon=Math.sin(lon),cosLon=Math.cos(lon);
  var northX=-sinLat*cosLon,northY=cosLat,northZ=sinLat*sinLon;
  var eastX=-sinLon,eastY=0,eastZ=-cosLon;
  var ch=Math.cos(heading),sh=Math.sin(heading);
  frame.normal.set(d[0],d[1],d[2]);
  frame.forward.set(northX*ch+eastX*sh,northY*ch+eastY*sh,northZ*ch+eastZ*sh);
  frame.left.set(northX*sh-eastX*ch,northY*sh-eastY*ch,northZ*sh-eastZ*ch);
  frame.baseR=surfRadius(lat,lon)+(alt||0);
  frame.unit=unit||1;
  frame.lat=lat; frame.lon=lon; frame.heading=heading;
  return frame;
}
function offsetLatLon(lat,lon,heading,leftOff,fwdOff){
  var north=fwdOff*Math.cos(heading)+leftOff*Math.sin(heading);
  var east=fwdOff*Math.sin(heading)-leftOff*Math.cos(heading);
  return {
    lat:clamp(lat+north,-1.45,1.45),
    lon:wrapLon(lon+east/Math.max(0.28,Math.cos(lat)))
  };
}
/* Presupuesto de memoria instanciada por nivel grafico. Las capacidades
   declaradas en initThree() son el techo de Alta; en Ahorro/Baja/Media
   solo se reserva una fraccion y al cambiar de nivel los buffers se
   recrean y los viejos se liberan (dispose), en vez de arrastrar para
   siempre la memoria del nivel mas caro. */
var INSTANCE_CAPACITY_SCALE=[0.38,0.58,0.82,1];
var INSTANCE_SMALL_CAPACITY_SCALE=[0.62,0.78,0.90,1];
function instanceCapacityFor(baseCap,tier){
  var scale=baseCap<=700?INSTANCE_SMALL_CAPACITY_SCALE[tier]
    :INSTANCE_CAPACITY_SCALE[tier];
  return Math.max(16,Math.ceil(baseCap*scale));
}
function createInstanceMesh(geo,mat,cap,castShadow,receiveShadow,castWanted,renderOrder){
  var mesh=new THREE.InstancedMesh(geo,mat,cap);
  mesh.count=0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  /* Color por instancia en blanco: si no, las piezas con textura
     (fachadas, carreteras) se multiplican por negro. */
  var whiteColors=new Float32Array(cap*3);
  for(var wi=0;wi<whiteColors.length;wi++) whiteColors[wi]=1;
  mesh.instanceColor=new THREE.InstancedBufferAttribute(whiteColors,3);
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.castShadow=!!castShadow;
  mesh.receiveShadow=!!receiveShadow;
  mesh.userData.castWanted=castWanted===undefined?!!castShadow:!!castWanted;
  mesh.renderOrder=renderOrder||0;
  return mesh;
}
function makePart(geo,mat,baseCap,group,castShadow,receiveShadow){
  var cap=instanceCapacityFor(baseCap,effectiveTier());
  var mesh=createInstanceMesh(geo,mat,cap,castShadow,receiveShadow);
  if(group) group.add(mesh);
  return {mesh:mesh,count:0,cap:cap,baseCap:baseCap,group:group||null};
}
function walkParts(parts,fn){
  if(!parts) return;
  Object.keys(parts).forEach(function(k){
    var part=parts[k];
    if(part&&part.mesh) fn(part);
    else if(part) walkParts(part,fn);
  });
}
function resizePartCapacity(part,tier){
  if(!part||!part.baseCap) return;
  var desired=instanceCapacityFor(part.baseCap,tier);
  if(desired===part.cap) return;
  var old=part.mesh;
  var mesh=createInstanceMesh(old.geometry,old.material,desired,
    old.castShadow,old.receiveShadow,old.userData.castWanted,old.renderOrder);
  part.count=Math.min(part.count,desired);
  mesh.count=part.count;
  mesh.visible=part.count>0;
  if(part.group){ part.group.remove(old); part.group.add(mesh); }
  part.mesh=mesh;
  part.cap=desired;
  if(old.dispose) old.dispose();
}
function resizeInstanceBudgets(tier){
  if(typeof three==="undefined"||!three.ready) return;
  [three.treeParts,three.cityParts,three.creatureParts,
   three.vehicleParts,three.fxParts].forEach(function(parts){
    walkParts(parts,function(part){ resizePartCapacity(part,tier); });
  });
}
function resetPart(part){ part.count=0; }
function finishPart(part){
  part.mesh.count=part.count;
  part.mesh.visible=part.count>0;
  if(!part.count) return;
  /* Subida parcial a GPU: solo las instancias vivas, no la capacidad
     completa. En una ciudad cercana esto evita reenviar megabytes de
     matrices/colores vacios en cada fotograma. */
  var matrixAttr=part.mesh.instanceMatrix;
  matrixAttr.updateRange.offset=0;
  matrixAttr.updateRange.count=part.count*matrixAttr.itemSize;
  matrixAttr.needsUpdate=true;
  var colorAttr=part.mesh.instanceColor;
  if(colorAttr){
    colorAttr.updateRange.offset=0;
    colorAttr.updateRange.count=part.count*colorAttr.itemSize;
    colorAttr.needsUpdate=true;
  }
}
function resetParts(parts){
  Object.keys(parts).forEach(function(k){
    var p=parts[k];
    if(p&&p.mesh) resetPart(p);
    else if(p) resetParts(p);
  });
}
function finishParts(parts){
  Object.keys(parts).forEach(function(k){
    var p=parts[k];
    if(p&&p.mesh) finishPart(p);
    else if(p) finishParts(p);
  });
}
/* Coloca una pieza instanciada dentro de un marco local.
   x=izquierda, y=altura, z=adelante; sx/sy/sz tamaño; rx/ry/rz giro extra. */
function addPart(part,frame,x,y,z,sx,sy,sz,color,rx,ry,rz){
  if(!part||part.count>=part.cap) return;
  var u=frame.unit;
  _posV.copy(frame.normal).multiplyScalar(frame.baseR+y*u)
    .addScaledVector(frame.left,x*u)
    .addScaledVector(frame.forward,z*u);
  _basisM.makeBasis(frame.left,frame.normal,frame.forward);
  _quat.setFromRotationMatrix(_basisM);
  if(rx||ry||rz){
    _euler.set(rx||0,ry||0,rz||0);
    _quat2.setFromEuler(_euler);
    _quat.multiply(_quat2);
  }
  _scaleV.set(sx*u||0.00001,sy*u||0.00001,sz*u||0.00001);
  _mat4.compose(_posV,_quat,_scaleV);
  part.mesh.setMatrixAt(part.count,_mat4);
  if(color===null||color===undefined) _colorTmp.setRGB(1,1,1);
  else if(typeof color==="number"||typeof color==="string"){
    _colorTmp.set(color);
    if(_colorTmp.convertSRGBToLinear) _colorTmp.convertSRGBToLinear();
  }
  else if(color.isColor) _colorTmp.copy(color);
  else _colorTmp.setRGB(color[0],color[1],color[2]);
  part.mesh.setColorAt(part.count,_colorTmp);
  part.count++;
}
/* Colores en espacio lineal: el render sale en sRGB y sin convertir
   todo se ve lavado, sobre todo los verdes de los árboles. */
function shadeColor(hex,factor){
  var rgb=hexToRgb(hex);
  return [Math.pow(clamp(rgb[0]/255*factor,0,1),2.2),
          Math.pow(clamp(rgb[1]/255*factor,0,1),2.2),
          Math.pow(clamp(rgb[2]/255*factor,0,1),2.2)];
}
function mixColor(hexA,hexB,t){
  var a=hexToRgb(hexA),b=hexToRgb(hexB);
  return [Math.pow(lerp(a[0],b[0],t)/255,2.2),
          Math.pow(lerp(a[1],b[1],t)/255,2.2),
          Math.pow(lerp(a[2],b[2],t)/255,2.2)];
}

/* ---------- Texturas generadas: fachadas, carreteras, pistas ---------- */
function canvasTexture(w,h,draw,repeat){
  var c=document.createElement("canvas"); c.width=w; c.height=h;
  draw(c.getContext("2d"),w,h);
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;
  tex.anisotropy=qualityParams().aniso;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.generateMipmaps=true;
  if(repeat){ tex.wrapS=THREE.RepeatWrapping; tex.wrapT=THREE.RepeatWrapping; }
  return tex;
}
/* Fachadas procedurales caricaturescas propias (Fase 1): una
   textura por material, generada en canvas y teñida por instancia
   con la paleta saturada de cada edad (mv-07). Colores planos,
   puerta y ventanas grandes con marco grueso y muy poca vejez:
   diorama low-poly que se lee de lejos, sin copiar ningún modelo.
   Materiales: bronce (wood/adobe), medieval (timber/stone),
   industrial (brick), moderno (modern/glass), digital (data) y
   espacial/futurista (future). */
function facadeTexture(kind,size){
  size=size||qualityParams().facade;
  return canvasTexture(size,size,function(g,w,h){
    var i,j;
    function window_(x,y,ww,hh,lit,frame){
      g.fillStyle=frame||"#3a2c20"; g.fillRect(x-6,y-6,ww+12,hh+12);
      var grad=g.createLinearGradient(x,y,x+ww,y+hh);
      if(lit){ grad.addColorStop(0,"#ffe9b0"); grad.addColorStop(1,"#e8a84e"); }
      else{ grad.addColorStop(0,"#9fc6dd"); grad.addColorStop(0.55,"#46657e"); grad.addColorStop(1,"#26394c"); }
      g.fillStyle=grad; g.fillRect(x,y,ww,hh);
      g.fillStyle="rgba(255,255,255,0.30)"; g.fillRect(x,y,ww,3);
      g.fillStyle="rgba(20,16,12,0.55)";
      g.fillRect(x+ww/2-2,y,4,hh); g.fillRect(x,y+hh/2-2,ww,4);
      g.fillStyle="rgba(0,0,0,0.28)"; g.fillRect(x-7,y+hh+5,ww+14,6); /* alfeizar */
    }
    function door(x,y,ww,hh,color){
      g.fillStyle="#2e2118"; g.fillRect(x-6,y-6,ww+12,hh+6);
      g.fillStyle=color; g.fillRect(x,y,ww,hh);
      g.fillStyle="rgba(0,0,0,0.30)"; g.fillRect(x+ww/2-1,y,2,hh);
      g.fillStyle="#ffd98a"; g.beginPath();
      g.arc(x+ww*0.72,y+hh*0.52,3,0,7); g.fill();
      g.fillStyle="rgba(0,0,0,0.35)"; g.fillRect(x-5,y+hh,ww+10,5); /* escalon */
    }
    function aging(seed,amount){
      /* Grano, chorretones bajo el alero y sombra de base (AO) */
      for(i=0;i<320;i++){
        g.fillStyle=hash2(i+seed,3)>0.5?"rgba(0,0,0,0.05)":"rgba(255,255,255,0.05)";
        g.fillRect(hash2(i+seed,7)*w,hash2(i+seed,11)*h,2,2);
      }
      for(i=0;i<7;i++){
        var sx=hash2(i+seed,13)*w;
        var grad=g.createLinearGradient(0,0,0,h*0.55);
        grad.addColorStop(0,"rgba(40,32,24,"+(0.06*amount)+")");
        grad.addColorStop(1,"rgba(40,32,24,0)");
        g.fillStyle=grad; g.fillRect(sx,0,3+hash2(i+seed,17)*7,h*0.55);
      }
      var base=g.createLinearGradient(0,h*0.78,0,h);
      base.addColorStop(0,"rgba(24,18,12,0)");
      base.addColorStop(1,"rgba(24,18,12,"+(0.16*amount)+")");
      g.fillStyle=base; g.fillRect(0,h*0.78,w,h*0.22);
      var top=g.createLinearGradient(0,0,0,h*0.10);
      top.addColorStop(0,"rgba(24,18,12,"+(0.10*amount)+")");
      top.addColorStop(1,"rgba(24,18,12,0)");
      g.fillStyle=top; g.fillRect(0,0,w,h*0.10);
    }
    if(kind==="wood"){
      g.fillStyle="#b07a42"; g.fillRect(0,0,w,h);
      for(i=0;i<10;i++){
        g.fillStyle=i%2?"rgba(70,42,20,0.25)":"rgba(255,220,170,0.10)";
        g.fillRect(0,i*h/10,w,h/10-2);
        g.fillStyle="rgba(46,28,14,0.65)"; g.fillRect(0,i*h/10+h/10-3,w,3);
        for(j=0;j<5;j++){ /* vetas y nudos */
          g.fillStyle="rgba(80,50,26,0.35)";
          g.fillRect(hash2(i*9+j,21)*w,i*h/10+4+hash2(j,i)*14,26+hash2(j,23)*40,2);
        }
      }
      g.fillStyle="rgba(52,34,18,0.85)";
      g.fillRect(0,0,10,h); g.fillRect(w-10,0,10,h); /* esquinas */
      window_(w*0.14,h*0.20,w*0.17,h*0.17,true,"#4a2e18");
      window_(w*0.69,h*0.20,w*0.17,h*0.17,false,"#4a2e18");
      door(w*0.415,h*0.52,w*0.17,h*0.48,"#5b3a22");
      aging(31,1);
    }else if(kind==="adobe"){
      /* Tradicional desertico/costero: encalado calido, vigas y
         ventanas pequenas que guardan el fresco */
      g.fillStyle="#f2dfba"; g.fillRect(0,0,w,h);
      for(i=0;i<26;i++){
        g.fillStyle=i%2?"rgba(176,148,104,0.20)":"rgba(255,248,232,0.20)";
        g.beginPath();
        g.ellipse(hash2(i,29)*w,hash2(i,31)*h,18+hash2(i,37)*44,10+hash2(i,41)*22,hash2(i,43)*3,0,7);
        g.fill();
      }
      g.fillStyle="#7a5636";
      for(i=0;i<5;i++) g.fillRect(w*(0.10+i*0.20),h*0.055,9,16); /* vigas */
      g.fillStyle="rgba(122,86,54,0.55)"; g.fillRect(0,h*0.10,w,4);
      window_(w*0.16,h*0.30,w*0.13,h*0.16,true,"#6b4a2e");
      window_(w*0.71,h*0.30,w*0.13,h*0.16,false,"#6b4a2e");
      window_(w*0.435,h*0.24,w*0.13,h*0.14,false,"#6b4a2e");
      door(w*0.425,h*0.56,w*0.15,h*0.44,"#6b4a2e");
      aging(47,0.9);
    }else if(kind==="timber"){
      /* Medieval: entramado de madera sobre cal */
      g.fillStyle="#f8eed6"; g.fillRect(0,0,w,h);
      g.fillStyle="#4e3620";
      g.fillRect(0,0,w,12); g.fillRect(0,h*0.46,w,11); g.fillRect(0,h-12,w,12);
      g.fillRect(0,0,12,h); g.fillRect(w-12,0,12,h); g.fillRect(w/2-6,0,12,h);
      g.save(); g.translate(w*0.25,h*0.23); g.rotate(0.72); g.fillRect(-6,-h*0.30,12,h*0.60); g.restore();
      g.save(); g.translate(w*0.75,h*0.23); g.rotate(-0.72); g.fillRect(-6,-h*0.30,12,h*0.60); g.restore();
      g.save(); g.translate(w*0.25,h*0.73); g.rotate(-0.72); g.fillRect(-6,-h*0.30,12,h*0.60); g.restore();
      g.save(); g.translate(w*0.75,h*0.73); g.rotate(0.72); g.fillRect(-6,-h*0.30,12,h*0.60); g.restore();
      window_(w*0.17,h*0.16,w*0.15,h*0.17,true,"#4e3620");
      window_(w*0.68,h*0.16,w*0.15,h*0.17,false,"#4e3620");
      window_(w*0.68,h*0.60,w*0.15,h*0.17,true,"#4e3620");
      door(w*0.165,h*0.58,w*0.16,h*0.42,"#5b3f24");
      aging(53,1);
    }else if(kind==="stone"){
      g.fillStyle="#cdbca2"; g.fillRect(0,0,w,h);
      for(i=0;i<8;i++) for(j=0;j<4;j++){
        var tone=hash2(i*7+j*3,59);
        g.fillStyle="rgba("+(tone>0.5?"255,250,238":"88,76,60")+","+(0.10+tone*0.16)+")";
        g.fillRect(j*w/4+((i%2)*w/8)%w,i*h/8,w/4-4,h/8-4);
      }
      g.strokeStyle="rgba(74,64,50,0.55)"; g.lineWidth=2;
      for(i=0;i<=8;i++){ g.beginPath(); g.moveTo(0,i*h/8); g.lineTo(w,i*h/8); g.stroke(); }
      g.fillStyle="#453729";
      g.beginPath(); g.arc(w/2,h*0.58,w*0.11,Math.PI,0); g.fill();
      g.fillRect(w*0.39,h*0.58,w*0.22,h*0.42);
      g.strokeStyle="#6e5c46"; g.lineWidth=5;
      g.beginPath(); g.arc(w/2,h*0.58,w*0.13,Math.PI,0); g.stroke();
      [0.16,0.70].forEach(function(x,k){
        g.fillStyle=k?"#33465c":"#ffe1a0";
        g.beginPath(); g.arc(w*(x+0.07),h*0.30,w*0.07,Math.PI,0); g.fill();
        g.fillRect(w*x,h*0.30,w*0.14,h*0.17);
        g.strokeStyle="#5c4c38"; g.lineWidth=4; g.strokeRect(w*x,h*0.30,w*0.14,h*0.17);
      });
      window_(w*0.44,h*0.10,w*0.12,h*0.14,true,"#5c4c38");
      aging(61,1.05);
    }else if(kind==="glass"){
      var grad2=g.createLinearGradient(0,0,w,h);
      grad2.addColorStop(0,"#8fc0dc"); grad2.addColorStop(0.5,"#32648c"); grad2.addColorStop(1,"#1a4062");
      g.fillStyle=grad2; g.fillRect(0,0,w,h);
      for(i=0;i<8;i++) for(j=0;j<8;j++){
        var r=hash2(i*3.1,j*7.7);
        if(r>0.74){ g.fillStyle="rgba(255,224,150,0.88)"; g.fillRect(j*w/8+3,i*h/8+3,w/8-6,h/8-6); }
        else if(r>0.58){ g.fillStyle="rgba(255,255,255,0.30)"; g.fillRect(j*w/8+3,i*h/8+3,w/8-6,h/8-6); }
        else if(r<0.16){ g.fillStyle="rgba(8,20,34,0.35)"; g.fillRect(j*w/8+3,i*h/8+3,w/8-6,h/8-6); }
      }
      /* Reflejo diagonal del cielo */
      var sheen=g.createLinearGradient(0,0,w,h);
      sheen.addColorStop(0.18,"rgba(255,255,255,0)");
      sheen.addColorStop(0.38,"rgba(255,255,255,0.20)");
      sheen.addColorStop(0.52,"rgba(255,255,255,0)");
      g.fillStyle=sheen; g.fillRect(0,0,w,h);
      g.fillStyle="rgba(226,242,255,0.60)";
      for(i=0;i<=8;i++){ g.fillRect(i*w/8-1,0,2,h); g.fillRect(0,i*h/8-1,w,2); }
      aging(67,0.35);
    }else if(kind==="future"){
      /* Futurista: paneles oscuros, juntas luminosas y ventanas
         corridas; la luz la pone la ciudad, no el sol */
      g.fillStyle="#232c38"; g.fillRect(0,0,w,h);
      for(i=0;i<4;i++) for(j=0;j<3;j++){
        g.fillStyle=(i+j)%2?"rgba(255,255,255,0.05)":"rgba(0,0,0,0.16)";
        g.fillRect(j*w/3+3,i*h/4+3,w/3-6,h/4-6);
      }
      for(i=0;i<5;i++){
        var wy=h*(0.10+i*0.19);
        var wgrad=g.createLinearGradient(0,wy,w,wy);
        wgrad.addColorStop(0,"#1d3d52"); wgrad.addColorStop(0.5,"#7fd4e8"); wgrad.addColorStop(1,"#1d3d52");
        g.fillStyle=wgrad; g.fillRect(w*0.07,wy,w*0.86,h*0.075);
        g.fillStyle="rgba(46,230,184,0.85)"; g.fillRect(w*0.07,wy+h*0.075+3,w*0.86,2);
      }
      g.fillStyle="rgba(46,230,184,0.55)";
      g.fillRect(w*0.045,0,2,h); g.fillRect(w*0.945,0,2,h);
      door(w*0.44,h*0.80,w*0.12,h*0.20,"#141c26");
      aging(71,0.4);
    }else if(kind==="brick"){
      /* Industrial: ladrillo visto, ventanales de fabrica con
         arcos rebajados, hollin y puerta de carga */
      g.fillStyle="#bc5a3c"; g.fillRect(0,0,w,h);
      for(i=0;i<14;i++) for(j=0;j<6;j++){
        var bt=hash2(i*5.3+j*7.1,83);
        g.fillStyle="rgba("+(bt>0.5?"255,190,150":"40,18,12")+","+(0.08+bt*0.14)+")";
        g.fillRect(j*w/6+((i%2)*w/12)%w,i*h/14,w/6-3,h/14-3);
      }
      g.strokeStyle="rgba(52,28,20,0.55)"; g.lineWidth=2;
      for(i=0;i<=14;i++){ g.beginPath(); g.moveTo(0,i*h/14); g.lineTo(w,i*h/14); g.stroke(); }
      for(i=0;i<3;i++) for(j=0;j<3;j++){
        var wx=w*(0.10+j*0.30),wy=h*(0.08+i*0.26);
        g.fillStyle="#2c3844"; g.fillRect(wx,wy,w*0.20,h*0.19);
        g.fillStyle="rgba(255,214,140,0.75)";
        if(hash2(i*3+j,89)>0.45) g.fillRect(wx+3,wy+3,w*0.20-6,h*0.09);
        g.strokeStyle="#5c3426"; g.lineWidth=4; g.strokeRect(wx,wy,w*0.20,h*0.19);
        g.beginPath(); g.moveTo(wx+w*0.10,wy); g.lineTo(wx+w*0.10,wy+h*0.19); g.stroke();
      }
      g.fillStyle="#3a2c22"; g.fillRect(w*0.36,h*0.82,w*0.28,h*0.18);
      g.fillStyle="rgba(20,14,10,0.5)"; g.fillRect(0,0,w,h*0.06);
      aging(97,1.15);
    }else if(kind==="data"){
      /* Digital: cristal oscuro, rejilla de datos y luz de red;
         la ciudad piensa y se le nota en la fachada */
      var dgrad=g.createLinearGradient(0,0,w,h);
      dgrad.addColorStop(0,"#16283c"); dgrad.addColorStop(0.55,"#0e1c2c");
      dgrad.addColorStop(1,"#122a3a");
      g.fillStyle=dgrad; g.fillRect(0,0,w,h);
      for(i=0;i<10;i++) for(j=0;j<6;j++){
        var dr=hash2(i*7.7+j*3.3,101);
        g.fillStyle=dr>0.72?"rgba(127,232,216,0.92)":
          dr>0.5?"rgba(94,178,230,0.55)":"rgba(30,58,84,0.65)";
        g.fillRect(j*w/6+3,i*h/10+3,w/6-6,h/10-6);
      }
      g.fillStyle="rgba(46,230,184,0.9)";
      for(i=0;i<4;i++) g.fillRect(0,h*(0.14+i*0.24),w,2);
      g.fillStyle="rgba(255,255,255,0.16)";
      g.fillRect(w*0.46,0,w*0.05,h);
      door(w*0.44,h*0.86,w*0.12,h*0.14,"#0a141e");
      aging(103,0.3);
    }else{ /* modern */
      g.fillStyle="#f4ecdc"; g.fillRect(0,0,w,h);
      for(i=0;i<6;i++){
        g.fillStyle="rgba(110,100,88,0.30)"; g.fillRect(0,i*h/6,w,3);
        g.fillStyle="rgba(255,255,255,0.20)"; g.fillRect(0,i*h/6+3,w,2);
        for(j=0;j<5;j++){
          if(i===5&&j===2) continue; /* puerta */
          var lit2=hash2(i*7.1+2,j*3.7)>0.68;
          window_(w*(0.075+j*0.18),h*(0.045+i*0.16),w*0.11,h*0.095,lit2,"#5c564c");
        }
      }
      /* Planta baja comercial: escaparate corrido */
      g.fillStyle="rgba(70,64,56,0.85)"; g.fillRect(0,h*0.80,w,4);
      door(w*0.435,h*0.83,w*0.13,h*0.17,"#4c4238");
      aging(73,0.8);
    }
  });
}
/* Texturas de fachada por nivel (128/256/512) con mipmaps: el equivalente
   procedural a comprimir texturas. No hay PNG externos que pasar a KTX2;
   cada material comparte una sola textura pequena y el tinte por
   instancia pone la variedad. Al bajar de nivel la textura grande se
   libera con dispose(); al subir, la cercana gana nitidez real. */
var facadeRefreshTimer=null;
function refreshFacadeTextures(tier){
  if(typeof three==="undefined"||!three.ready||!three.mats) return;
  var size=TIER_PARAMS[tier].facade;
  if(three.facadeTextureSize===size) return;
  ["wood","adobe","timber","stone","modern","glass","future","brick","data"].forEach(function(kind){
    var mat=three.mats[kind];
    if(!mat) return;
    var old=mat.map;
    mat.map=facadeTexture(kind,size);
    mat.map.anisotropy=TIER_PARAMS[tier].aniso;
    mat.needsUpdate=true;
    if(old) old.dispose();
  });
  three.facadeTextureSize=size;
  updatePerfReadout();
}
function scheduleFacadeTextureRefresh(tier){
  if(typeof three==="undefined"||!three.ready) return;
  if(three.facadeTextureSize===TIER_PARAMS[tier].facade) return;
  if(facadeRefreshTimer) clearTimeout(facadeRefreshTimer);
  facadeRefreshTimer=setTimeout(function(){
    facadeRefreshTimer=null;
    refreshFacadeTextures(effectiveTier());
  },320);
}
function roadTexture(kind){
  return canvasTexture(128,256,function(g,w,h){
    var i;
    if(kind==="dirt"){
      g.fillStyle="#9a7a52"; g.fillRect(0,0,w,h);
      for(i=0;i<260;i++){
        g.fillStyle=hash2(i,3)>0.5?"rgba(70,50,28,0.35)":"rgba(230,205,160,0.30)";
        g.fillRect(hash2(i,7)*w,hash2(i,11)*h,3,3);
      }
      g.fillStyle="rgba(80,58,34,0.55)";
      g.fillRect(w*0.20,0,w*0.13,h); g.fillRect(w*0.67,0,w*0.13,h);
    }else if(kind==="runway"){
      g.fillStyle="#33373d"; g.fillRect(0,0,w,h);
      g.fillStyle="#f2f4f6";
      g.fillRect(4,0,5,h); g.fillRect(w-9,0,5,h);
      for(i=0;i<5;i++) g.fillRect(w/2-4,i*h/5+10,8,h/9);
      for(i=0;i<4;i++){ g.fillRect(14+i*26,8,14,34); g.fillRect(14+i*26,h-42,14,34); }
    }else if(kind==="plaza"){
      g.fillStyle="#c9bda6"; g.fillRect(0,0,w,h);
      g.strokeStyle="rgba(105,92,72,0.55)"; g.lineWidth=3;
      for(i=0;i<=4;i++){
        g.beginPath(); g.moveTo(i*w/4,0); g.lineTo(i*w/4,h); g.stroke();
        g.beginPath(); g.moveTo(0,i*h/4); g.lineTo(w,i*h/4); g.stroke();
      }
      g.strokeStyle="rgba(150,80,50,0.65)"; g.lineWidth=6;
      g.beginPath(); g.arc(w/2,h/2,w*0.30,0,7); g.stroke();
    }else{ /* asphalt */
      g.fillStyle="#3a3f46"; g.fillRect(0,0,w,h);
      for(i=0;i<300;i++){
        g.fillStyle=hash2(i,5)>0.5?"rgba(255,255,255,0.07)":"rgba(0,0,0,0.16)";
        g.fillRect(hash2(i,13)*w,hash2(i,17)*h,2,2);
      }
      g.fillStyle="#e8ecf0"; g.fillRect(5,0,4,h); g.fillRect(w-9,0,4,h);
      g.fillStyle="#ffd166";
      for(i=0;i<4;i++) g.fillRect(w/2-3,i*h/4+14,6,h/8);
    }
  },true);
}
function stripesTexture(a,b){
  return canvasTexture(128,256,function(g,w,h){
    for(var i=0;i<6;i++){ g.fillStyle=i%2?a:b; g.fillRect(0,i*h/6,w,h/6); }
  },true);
}
function dotTextureMake(){
  return canvasTexture(64,64,function(g,s){
    var grad=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
    grad.addColorStop(0,"rgba(255,255,255,1)");
    grad.addColorStop(0.45,"rgba(255,255,255,0.85)");
    grad.addColorStop(1,"rgba(255,255,255,0)");
    g.fillStyle=grad; g.fillRect(0,0,s,s);
  });
}
function symbolTexture(text,color){
  return canvasTexture(96,96,function(g,s){
    g.font="800 62px Outfit, sans-serif";
    g.textAlign="center"; g.textBaseline="middle";
    g.lineWidth=10; g.strokeStyle="rgba(4,8,30,0.85)";
    g.strokeText(text,s/2,s/2+2);
    g.fillStyle=color; g.fillText(text,s/2,s/2+2);
  });
}
/* Seres en 2D: siluetas planas dibujadas en canvas, en blanco y
   grises para teñirlas por instancia (ropa de la tribu u oficio en
   el habitante, pelaje en el animal). La cabeza del habitante va en
   su propia lámina para teñirla con el tono de piel. Todas miran a
   la derecha; mv-08 las espeja según el rumbo y las orienta a la
   cámara como láminas de papel puestas sobre el suelo. */
function beingTexture(kind){
  return canvasTexture(128,128,function(g,w,h){
    g.clearRect(0,0,w,h);
    g.lineCap="round"; g.lineJoin="round";
    function limb(x1,y1,x2,y2,width,style){
      g.strokeStyle=style; g.lineWidth=width;
      g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke();
    }
    function blob(x,y,rx,ry,style,rot){
      g.fillStyle=style; g.beginPath();
      g.ellipse(x,y,rx,ry,rot||0,0,7); g.fill();
    }
    if(kind==="head"){
      blob(64,64,46,50,"#ffffff");
      g.fillStyle="#8a8a8a"; /* pelo: se tiñe como piel oscurecida */
      g.beginPath(); g.ellipse(64,34,47,30,0,Math.PI,0); g.fill();
      blob(48,68,5,7,"#333333"); blob(80,68,5,7,"#333333");
    }else if(kind==="human"||kind==="humanWinged"||kind==="humanExotic"){
      if(kind==="humanWinged"){
        blob(34,52,30,13,"#cfcfcf",-0.65);
        blob(94,52,30,13,"#cfcfcf",0.65);
      }
      if(kind==="humanExotic"){
        limb(64,26,64,6,9,"#bdbdbd");          /* cresta */
        limb(64,84,30,112,10,"#a8a8a8");       /* cola */
        limb(46,30,30,12,9,"#e8e8e8");         /* orejas */
        limb(82,30,98,12,9,"#e8e8e8");
      }
      limb(52,86,42,122,15,"#6f6f6f");         /* piernas en paso */
      limb(76,86,88,122,15,"#595959");
      limb(40,44,24,76,13,"#e2e2e2");          /* brazos */
      limb(88,44,104,76,13,"#e2e2e2");
      g.fillStyle="#ffffff";                   /* túnica/ropa */
      g.beginPath();
      g.moveTo(44,30); g.lineTo(84,30); g.lineTo(90,88);
      g.lineTo(38,88); g.closePath(); g.fill();
      g.fillStyle="#4d4d4d"; g.fillRect(40,72,48,9); /* cinturón */
    }else if(kind==="herb"||kind==="pred"){
      limb(38,78,34,118,11,"#6f6f6f");         /* patas */
      limb(52,80,54,118,11,"#595959");
      limb(86,80,82,118,11,"#6f6f6f");
      limb(98,78,104,118,11,"#595959");
      limb(24,58,8,84,9,"#a8a8a8");            /* cola */
      blob(64,64,44,24,"#ffffff");             /* cuerpo */
      blob(64,76,36,15,"#d9d9d9");             /* panza */
      limb(96,56,110,36,17,"#f2f2f2");         /* cuello */
      blob(112,34,15,12,"#ffffff",0.4);        /* cabeza */
      if(kind==="herb"){
        limb(106,24,96,4,5,"#8a8a8a");         /* cornamenta */
        limb(100,14,88,10,4,"#8a8a8a");
        limb(114,22,112,2,5,"#8a8a8a");
      }else{
        limb(104,26,100,10,8,"#a8a8a8");       /* orejas */
        limb(116,26,118,10,8,"#a8a8a8");
      }
      blob(116,32,3.4,3.4,"#333333");
    }else if(kind==="bird"){
      blob(40,74,26,9,"#bdbdbd",0.5);          /* cola */
      blob(64,68,34,20,"#ffffff",-0.15);       /* cuerpo */
      blob(58,52,30,13,"#cfcfcf",-0.55);       /* ala */
      blob(94,50,15,14,"#ffffff");             /* cabeza */
      g.fillStyle="#8a8a8a";
      g.beginPath(); g.moveTo(106,46); g.lineTo(126,54);
      g.lineTo(106,60); g.closePath(); g.fill(); /* pico */
      blob(96,47,3.4,3.4,"#333333");
    }else if(kind==="fish"){
      g.fillStyle="#a8a8a8";                   /* cola */
      g.beginPath(); g.moveTo(34,64); g.lineTo(8,38);
      g.lineTo(14,64); g.lineTo(8,90); g.closePath(); g.fill();
      blob(68,64,44,23,"#ffffff");             /* cuerpo */
      blob(62,44,17,9,"#cfcfcf",-0.4);         /* aleta dorsal */
      blob(72,78,13,7,"#bdbdbd",0.5);
      g.strokeStyle="#8a8a8a"; g.lineWidth=6;  /* franja */
      g.beginPath(); g.moveTo(58,44); g.lineTo(58,84); g.stroke();
      blob(96,58,4,4,"#333333");
    }
  });
}
function cloudTexture(){
  var c=document.createElement("canvas"); c.width=1024; c.height=512;
  var g=c.getContext("2d");
  g.scale(0.5,0.5);
  g.clearRect(0,0,2048,1024);
  for(var i=0;i<170;i++){
    var cx=rand(0,2048), cy=rand(70,954), spread=rand(60,200);
    var puffs=6+Math.floor(rand(0,9));
    for(var k=0;k<puffs;k++){
      var x=cx+rand(-spread,spread), y=cy+rand(-spread*0.28,spread*0.28);
      var r=rand(16,66)*(1-Math.abs(x-cx)/(spread*1.6));
      if(r<7) continue;
      var grad=g.createRadialGradient(x,y,0,x,y,r);
      var a=rand(0.10,0.30);
      grad.addColorStop(0,"rgba(255,255,255,"+a+")");
      grad.addColorStop(0.65,"rgba(245,249,255,"+(a*0.55)+")");
      grad.addColorStop(1,"rgba(255,255,255,0)");
      g.fillStyle=grad;
      [-2048,0,2048].forEach(function(off){
        g.beginPath(); g.ellipse(x+off,y,r*1.75,r*0.60,0,0,7); g.fill();
      });
    }
  }
  for(var j=0;j<90;j++){
    var sx=rand(0,2048), sy=rand(40,984), len=rand(90,300);
    var grad2=g.createRadialGradient(sx,sy,0,sx,sy,len*0.5);
    grad2.addColorStop(0,"rgba(255,255,255,"+rand(0.05,0.13)+")");
    grad2.addColorStop(1,"rgba(255,255,255,0)");
    g.fillStyle=grad2;
    [-2048,0,2048].forEach(function(off){
      g.beginPath(); g.ellipse(sx+off,sy,len,len*0.055,rand(-0.12,0.12),0,7); g.fill();
    });
  }
  var tex=new THREE.CanvasTexture(c);
  tex.wrapS=THREE.RepeatWrapping;
  tex.encoding=THREE.sRGBEncoding;
  tex.anisotropy=qualityParams().aniso;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.generateMipmaps=true;
  return tex;
}
function glowTexture(){
  var c=document.createElement("canvas"); c.width=c.height=256;
  var g=c.getContext("2d");
  var grad=g.createRadialGradient(128,128,60,128,128,128);
  grad.addColorStop(0,"rgba(90,160,255,0)");
  grad.addColorStop(0.62,"rgba(90,160,255,0.20)");
  grad.addColorStop(0.78,"rgba(120,190,255,0.42)");
  grad.addColorStop(1,"rgba(90,160,255,0)");
  g.fillStyle=grad; g.fillRect(0,0,256,256);
  return new THREE.CanvasTexture(c);
}
function prismGeometry(){
  var v=[
    -0.5,0,0.5, 0,0.5,0.5, 0,0.5,-0.5,
    -0.5,0,0.5, 0,0.5,-0.5, -0.5,0,-0.5,
    0.5,0,-0.5, 0,0.5,-0.5, 0,0.5,0.5,
    0.5,0,-0.5, 0,0.5,0.5, 0.5,0,0.5,
    -0.5,0,0.5, 0.5,0,0.5, 0,0.5,0.5,
    0.5,0,-0.5, -0.5,0,-0.5, 0,0.5,-0.5,
    -0.5,0,-0.5, 0.5,0,-0.5, 0.5,0,0.5,
    -0.5,0,-0.5, 0.5,0,0.5, -0.5,0,0.5
  ];
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(v),3));
  geo.setAttribute("uv",new THREE.BufferAttribute(new Float32Array(v.length/3*2),2));
  geo.computeVertexNormals();
  return geo;
}
function sailGeometry(){
  var v=[0,0,0, 0,1,0, 0,0.08,-1];
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(v),3));
  geo.setAttribute("uv",new THREE.BufferAttribute(new Float32Array([0,0,0,1,1,0]),2));
  geo.computeVertexNormals();
  return geo;
}
/* Puntos 2D de apoyo: partículas, marcadores lejanos y resplandor urbano */
function makePoints(max,baseSize,tex,minPx,opacity){
  var geo=new THREE.BufferGeometry();
  var pos=new Float32Array(max*3);
  var col=new Float32Array(max*3);
  var size=new Float32Array(max);
  /* Alfa por punto: una partícula se apaga volviéndose transparente,
     nunca oscureciendo su color (eso la volvía marrón/gris sucio). */
  var alpha=new Float32Array(max);
  for(var i=0;i<max;i++){
    size[i]=baseSize; col[i*3]=col[i*3+1]=col[i*3+2]=1; alpha[i]=1;
  }
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("aColor",new THREE.BufferAttribute(col,3));
  geo.setAttribute("aSize",new THREE.BufferAttribute(size,1));
  geo.setAttribute("aAlpha",new THREE.BufferAttribute(alpha,1));
  var mat=new THREE.ShaderMaterial({
    uniforms:{
      uMap:{value:tex},uScale:{value:900},uMinPx:{value:minPx},
      uOpacity:{value:opacity===undefined?1:opacity}
    },
    vertexShader:[
      "attribute vec3 aColor;","attribute float aSize;","attribute float aAlpha;",
      "varying vec3 vColor;","varying float vAlpha;",
      "uniform float uScale;","uniform float uMinPx;",
      "void main(){",
      "  vColor=aColor;",
      "  vec4 mv=modelViewMatrix*vec4(position,1.0);",
      "  float px=aSize*uScale/max(0.05,-mv.z);",
      "  vAlpha=aAlpha*(0.45+0.55*clamp(px/uMinPx,0.0,1.0));",
      "  gl_PointSize=clamp(px,uMinPx,240.0);",
      "  gl_Position=projectionMatrix*mv;",
      "}"
    ].join("\n"),
    fragmentShader:[
      "uniform sampler2D uMap;","uniform float uOpacity;",
      "varying vec3 vColor;","varying float vAlpha;",
      "void main(){",
      "  vec4 tex=texture2D(uMap,gl_PointCoord);",
      "  float a=tex.a*uOpacity*vAlpha;",
      "  if(a<0.02) discard;",
      "  gl_FragColor=vec4(tex.rgb*vColor,a);",
      "}"
    ].join("\n"),
    transparent:true,depthWrite:false,depthTest:true
  });
  var points=new THREE.Points(geo,mat);
  points.frustumCulled=false;
  points.renderOrder=6;
  return {points:points,pos:pos,col:col,size:size,alpha:alpha,max:max,geo:geo,mat:mat,baseSize:baseSize,minPx:minPx};
}
function updatePointScale(){
  if(!three.ready||!three.pointSystems) return;
  var h=three.renderer.domElement.height||600;
  var scale=h/(2*Math.tan(21*D2R));
  var dpr=Math.min(2,window.devicePixelRatio||1);
  three.pointSystems.forEach(function(sys){
    sys.mat.uniforms.uScale.value=scale;
    sys.mat.uniforms.uMinPx.value=sys.minPx*dpr;
  });
}
function setPoint(sys,i,lat,lon,radius){
  var d=dirFromLatLon(lat,lon);
  sys.pos[i*3]=d[0]*radius; sys.pos[i*3+1]=d[1]*radius; sys.pos[i*3+2]=d[2]*radius;
}
/* Material del terreno: la textura 4K manda de lejos y el ruido
   procedural del shader mantiene el microdetalle nítido de cerca,
   con fundidos por derivada de pantalla: dosel, dunas, estratos,
   olas y espuma que no se borran al hacer zoom. */
function makeTerrainMaterial(terrainTex,dataTex,bumpTex,specTex){
  var mat=new THREE.MeshPhongMaterial({
    map:terrainTex,bumpMap:bumpTex,bumpScale:0.55,
    specularMap:specTex,shininess:22,specular:new THREE.Color(0x9fc4e8)
  });
  mat.extensions={derivatives:true};
  mat.onBeforeCompile=function(shader){
    shader.uniforms.uTime={value:0};
    shader.uniforms.uSea={value:seaLevel};
    shader.uniforms.uCamAlt={value:2.15};
    shader.uniforms.uDataTex={value:dataTex};
    shader.vertexShader="varying vec3 vObjPos;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n vObjPos=position;"
    );
    var head=[
      "uniform float uTime;","uniform float uSea;","uniform float uCamAlt;",
      "uniform sampler2D uDataTex;","varying vec3 vObjPos;","float gDetailH;",
      "float hash13(vec3 p){",
      "  p=fract(p*0.3183099+vec3(0.1,0.17,0.13)); p*=17.0;",
      "  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));",
      "}",
      "float vnoise(vec3 p){",
      "  vec3 i=floor(p); vec3 f=fract(p); f=f*f*(3.0-2.0*f);",
      "  return mix(",
      "    mix(mix(hash13(i),hash13(i+vec3(1.0,0.0,0.0)),f.x),",
      "        mix(hash13(i+vec3(0.0,1.0,0.0)),hash13(i+vec3(1.0,1.0,0.0)),f.x),f.y),",
      "    mix(mix(hash13(i+vec3(0.0,0.0,1.0)),hash13(i+vec3(1.0,0.0,1.0)),f.x),",
      "        mix(hash13(i+vec3(0.0,1.0,1.0)),hash13(i+vec3(1.0,1.0,1.0)),f.x),f.y),f.z);",
      "}",
      "float fbm3(vec3 p){",
      "  float s=0.0; float a=0.58;",
      "  for(int i=0;i<3;i++){ s+=a*vnoise(p); p*=2.13; a*=0.52; }",
      "  return s*1.02;",
      "}"
    ].join("\n")+"\n";
    var detail=[
      "#include <map_fragment>",
      "{",
      "  vec3 dirN=normalize(vObjPos);",
      "  vec4 dataTexel=texture2D(uDataTex,vUv);",
      "  float terrH=dataTexel.r*1.9-0.85;",
      "  float vegD=dataTexel.g;",
      "  float sandD=dataTexel.b;",
      "  float elevD=terrH-uSea;",
      "  float pxScale=length(fwidth(dirN));",
      "  float fadeFine=clamp(0.0016/max(pxScale,0.00001),0.0,1.0);",
      "  float fadeGrain=clamp(0.00055/max(pxScale,0.00001),0.0,1.0);",
      "  float closeW=1.0-smoothstep(0.30,1.25,uCamAlt);",
      "  float detailW=0.45+0.55*closeW;",
      "  float nBig=vnoise(dirN*36.0);",
      "  float nMid=fbm3(dirN*110.0+7.3);",
      "  float nFine=0.5;",
      "  if(uCamAlt<1.7) nFine=vnoise(dirN*320.0+19.1)*0.65+vnoise(dirN*640.0+3.7)*0.35;",
      "  float nMicro=0.5;",
      "  if(uCamAlt<0.85) nMicro=vnoise(dirN*860.0+31.7)*0.65+vnoise(dirN*1720.0+9.2)*0.35;",
      "  float grain=0.5;",
      "  if(uCamAlt<0.55) grain=vnoise(dirN*1500.0);",
      "  float landW=smoothstep(-0.004,0.006,elevD);",
      "  float oceanW=1.0-landW;",
      "  float forestW=landW*smoothstep(0.38,0.72,vegD);",
      "  float lum=dot(diffuseColor.rgb,vec3(0.3333));",
      "  float snowW=landW*smoothstep(0.62,0.88,lum)*(1.0-sandD)",
      "    *smoothstep(0.02,0.22,elevD+abs(dirN.y)*0.35);",
      "  float rockW=landW*smoothstep(0.28,0.50,elevD)*(1.0-snowW);",
      "  float grassW=landW*(1.0-forestW)*(1.0-sandD)*(1.0-rockW)*(1.0-snowW);",
      "  float beachW=landW*(1.0-smoothstep(0.010,0.035,elevD))*sandD;",
      "  diffuseColor.rgb*=0.95+nMid*0.08+((nFine-0.5)*0.15+(nMicro-0.5)*0.10*closeW)*fadeFine*detailW+(grain-0.5)*0.07*fadeGrain;",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.14,1.06,0.70),",
      "    grassW*smoothstep(0.55,0.82,nBig)*0.55);",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.70,1.09,0.76),",
      "    grassW*(1.0-smoothstep(0.20,0.45,nBig))*0.42);",
      "  float canopy=smoothstep(0.38,0.76,nFine*0.55+nMicro*0.35+nMid*0.35);",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,",
      "    mix(diffuseColor.rgb*0.68,diffuseColor.rgb*1.22,canopy),",
      "    forestW*(0.35+0.62*fadeFine)*detailW);",
      "  float dune=sin(dirN.y*430.0+nBig*38.0+nMid*11.0)*0.5+0.5;",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(0.85+dune*0.28),",
      "    sandD*landW*(0.35+0.55*fadeFine)*detailW);",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.82,0.78,0.72),beachW*0.35*closeW);",
      "  float strata=sin(elevD*165.0+nBig*15.0)*0.5+0.5;",
      "  float scree=smoothstep(0.55,0.85,nMicro)*rockW;",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(0.74+strata*0.46),rockW*0.72);",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.18,scree*0.35*fadeFine);",
      "  float wave=sin(dirN.y*540.0+nMid*44.0+uTime*0.8)*0.5+0.5;",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,",
      "    diffuseColor.rgb*(0.95+wave*0.10)+vec3(0.0,0.010,0.016),",
      "    oceanW*(0.30+0.55*fadeFine));",
      "  float foamBand=(1.0-smoothstep(0.004,0.020,-elevD))*oceanW;",
      "  float foam=foamBand*smoothstep(0.44,0.76,nFine*0.55+nMicro*0.30+wave*0.40);",
      "  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.92,0.98,1.0),foam*0.80*fadeFine);",
      "  float sparkle=step(0.9965,hash13(floor(dirN*640.0)))*snowW*fadeGrain;",
      "  diffuseColor.rgb+=sparkle*0.35;",
      "  gDetailH=(nMid*0.45+nFine*0.35+nMicro*0.30*closeW+canopy*forestW*0.55+dune*sandD*0.30+wave*oceanW*0.22)*fadeFine*detailW;",
      "}"
    ].join("\n");
    shader.fragmentShader=head+shader.fragmentShader
      .replace("#include <map_fragment>",detail)
      .replace("#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\n"+
        "{\n"+
        "  vec2 dH=vec2(dFdx(gDetailH),dFdy(gDetailH));\n"+
        "  normal=perturbNormalArb(-vViewPosition,normal,dH*1.7,faceDirection);\n"+
        "}");
    mat.userData.shader=shader;
  };
  return mat;
}
function makeWorldTexture(canvas,aniso,srgb){
  var tex=new THREE.CanvasTexture(canvas);
  tex.wrapS=THREE.RepeatWrapping;
  tex.wrapT=THREE.ClampToEdgeWrapping;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.generateMipmaps=true;
  tex.anisotropy=aniso||4;
  if(srgb) tex.encoding=THREE.sRGBEncoding;
  return tex;
}

/* LOD de geometria del planeta: la esfera del terreno es el objeto mas
   pesado de la escena. Su resolucion (y la de oceano/nubes) sigue al
   nivel grafico; al cambiar se recrea y la geometria vieja se libera.
   El desplazamiento del terreno se reaplica sobre la malla nueva. */
var GEOMETRY_LOD=[
  {terrain:[176,118],ocean:[96,64],clouds:[80,54],clouds2:[64,43]},
  {terrain:[224,150],ocean:[128,85],clouds:[96,64],clouds2:[80,54]},
  {terrain:[320,214],ocean:[160,106],clouds:[128,85],clouds2:[96,64]},
  {terrain:[384,256],ocean:[192,128],clouds:[160,106],clouds2:[128,85]}
];
function geometryLODForTier(tier){ return GEOMETRY_LOD[tier]||GEOMETRY_LOD[2]; }
var geometryLodTimer=null;
function applyGeometryLOD(tier){
  if(typeof three==="undefined"||!three.ready||three.geometryTier===tier) return;
  var spec=geometryLODForTier(tier);
  var oldTerrain=three.terrain.geometry;
  three.terrainGeo=new THREE.SphereGeometry(1,spec.terrain[0],spec.terrain[1]);
  three.terrain.geometry=three.terrainGeo;
  if(oldTerrain) oldTerrain.dispose();
  three.geoDir=null; three.geoLat=null; three.geoLon=null;
  [["ocean",1.0006,spec.ocean],["clouds",1.02,spec.clouds],
   ["clouds2",1.033,spec.clouds2]].forEach(function(item){
    var mesh=three[item[0]];
    if(!mesh) return;
    var old=mesh.geometry;
    mesh.geometry=new THREE.SphereGeometry(item[1],item[2][0],item[2][1]);
    if(old) old.dispose();
  });
  three.geometryTier=tier;
  updateTerrainGeometry();
}
function scheduleGeometryLOD(tier){
  if(typeof three==="undefined"||!three.ready||three.geometryTier===tier) return;
  if(geometryLodTimer) clearTimeout(geometryLodTimer);
  geometryLodTimer=setTimeout(function(){
    geometryLodTimer=null;
    applyGeometryLOD(effectiveTier());
  },380);
}

function initThree(){
  if(typeof THREE==="undefined") return false;
  try{
    ensureTemps();
    var renderer=new THREE.WebGLRenderer({
      canvas:glCanvas,
      /* En celular el MSAA a pantalla completa cuesta mas que el detalle
         que salva: la resolucion dinamica pone la nitidez. En escritorio
         se conserva. preserveDrawingBuffer=false evita copiar el buffer
         en cada fotograma; la foto se captura en el mismo gesto. */
      antialias:!(IS_COARSE||LOW_DEVICE||effectiveTier()<=1),
      alpha:true,depth:true,stencil:false,preserveDrawingBuffer:false,
      powerPreference:LOW_DEVICE?"low-power":"high-performance"
    });
    renderer.setPixelRatio(effectivePixelRatio());
    renderer.outputEncoding=THREE.sRGBEncoding;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.06;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=effectiveTier()>=3?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
    var scene=new THREE.Scene();
    /* Niebla atmosférica: dormida de lejos (near/far enormes),
       despierta al bajar y tiñe el horizonte de cielo. Su color
       y alcance los manda renderThree según altitud y hora. */
    scene.fog=new THREE.Fog(0x0a1c26,100,101);
    var camera=new THREE.PerspectiveCamera(42,1,0.0022,120);
    camera.position.set(0,0,camDist);

    var sun=new THREE.DirectionalLight(0xfff2dd,1.42);
    sun.position.set(3.4,1.5,3.2);
    sun.castShadow=true;
    var shadowSize=qualityParams().shadow||1024;
    sun.shadow.mapSize.set(shadowSize,shadowSize);
    sun.shadow.camera.left=-1.2; sun.shadow.camera.right=1.2;
    sun.shadow.camera.top=1.2; sun.shadow.camera.bottom=-1.2;
    sun.shadow.camera.near=0.6; sun.shadow.camera.far=9;
    sun.shadow.bias=-0.00035;
    if("normalBias" in sun.shadow) sun.shadow.normalBias=0.0016;
    sun.target.position.set(0,0,0.98);
    var hemi=new THREE.HemisphereLight(0xbdd8ff,0x2a3a5f,0.40);
    scene.add(hemi);
    var ambient=new THREE.AmbientLight(0x8fa8ff,0.17);
    scene.add(ambient);
    var rim=new THREE.DirectionalLight(0x5b8cff,0.26);
    rim.position.set(-6,-1,-4);
    scene.add(rim);

    var starGeo=new THREE.BufferGeometry();
    var starPos=new Float32Array(1100*3);
    for(var s=0;s<1100;s++){
      var v=new THREE.Vector3(rand(-1,1),rand(-1,1),rand(-1,1));
      if(v.lengthSq()>1||v.lengthSq()<0.05){ s--; continue; }
      v.normalize().multiplyScalar(rand(26,55));
      starPos[s*3]=v.x; starPos[s*3+1]=v.y; starPos[s*3+2]=v.z;
    }
    starGeo.setAttribute("position",new THREE.BufferAttribute(starPos,3));
    var stars=new THREE.Points(starGeo,new THREE.PointsMaterial({
      color:0xcdd9ff,size:0.14,sizeAttenuation:true,transparent:true,opacity:0.9,depthWrite:false,fog:false
    }));
    scene.add(stars);

    /* Cielo inmersivo: cúpula lejana que solo aparece al bajar
       el zoom. Degradado cenit→horizonte según la hora local
       del punto que miras (día azul, atardecer cálido hacia el
       sol, noche profunda) con una banda de atmósfera pegada
       al horizonte. De lejos es invisible y manda el espacio. */
    var sky=new THREE.Mesh(
      new THREE.SphereGeometry(46,36,22),
      new THREE.ShaderMaterial({
        uniforms:{
          uImmersion:{value:0},uDay:{value:1},uDusk:{value:0},
          uUp:{value:new THREE.Vector3(0,0,1)},
          uSunDir:{value:new THREE.Vector3(0,0,1)}
        },
        vertexShader:[
          "varying vec3 vWorld;",
          "void main(){",
          "  vec4 wp=modelMatrix*vec4(position,1.0);",
          "  vWorld=wp.xyz;",
          "  gl_Position=projectionMatrix*viewMatrix*wp;",
          "}"
        ].join("\n"),
        fragmentShader:[
          "uniform float uImmersion;uniform float uDay;uniform float uDusk;",
          "uniform vec3 uUp;uniform vec3 uSunDir;",
          "varying vec3 vWorld;",
          "void main(){",
          "  vec3 dir=normalize(vWorld-cameraPosition);",
          "  float elev=dot(dir,normalize(uUp));",
          "  vec3 zen=mix(vec3(0.012,0.026,0.085),vec3(0.14,0.40,0.78),uDay);",
          "  vec3 hor=mix(vec3(0.09,0.16,0.30),vec3(0.76,0.89,0.97),uDay);",
          "  float sunAmt=pow(max(dot(dir,normalize(uSunDir)),0.0),5.0);",
          "  hor=mix(hor,vec3(0.98,0.54,0.29),uDusk*(0.30+0.70*sunAmt));",
          "  zen=mix(zen,vec3(0.26,0.20,0.46),uDusk*0.45);",
          "  vec3 col=mix(hor,zen,smoothstep(-0.06,0.62,elev));",
          "  float band=exp(-abs(elev+0.015)*6.5);",
          "  col+=vec3(0.42,0.64,0.95)*band*(0.10+0.42*uDay+0.25*uDusk);",
          "  col+=vec3(1.0,0.62,0.34)*pow(sunAmt,3.0)*uDusk*0.55;",
          "  float alpha=uImmersion*(0.62+0.38*smoothstep(-0.38,0.12,elev));",
          "  gl_FragColor=vec4(col,alpha);",
          "}"
        ].join("\n"),
        side:THREE.BackSide,transparent:true,depthWrite:false,fog:false
      })
    );
    sky.renderOrder=-3;
    sky.frustumCulled=false;
    scene.add(sky);

    var globe=new THREE.Group();
    globe.rotation.order="YXZ";
    scene.add(globe);
    /* El sol viaja en coordenadas del planeta: amanece y anochece
       por longitud, gires la cámara como la gires. */
    globe.add(sun);
    globe.add(sun.target);

    paintTexture();
    var maxAniso=Math.min(qualityParams().aniso,renderer.capabilities.getMaxAnisotropy()||4);
    var terrainTex=makeWorldTexture(texCanvas,maxAniso,true);
    var dataTex=makeWorldTexture(dataCanvas,maxAniso,false);
    var bumpTex=makeWorldTexture(bumpCanvas,maxAniso,false);
    var specTex=makeWorldTexture(specCanvas,maxAniso,false);
    var geoSpec=geometryLODForTier(effectiveTier());
    var terrainGeo=new THREE.SphereGeometry(1,geoSpec.terrain[0],geoSpec.terrain[1]);
    var terrainMat=makeTerrainMaterial(terrainTex,dataTex,bumpTex,specTex);
    var terrain=new THREE.Mesh(terrainGeo,terrainMat);
    terrain.receiveShadow=true;
    globe.add(terrain);

    var ocean=new THREE.Mesh(
      new THREE.SphereGeometry(1.0006,geoSpec.ocean[0],geoSpec.ocean[1]),
      new THREE.MeshPhongMaterial({
        color:0x1466c8,transparent:true,opacity:0.27,shininess:170,
        specular:new THREE.Color(0xcfe8ff),depthWrite:false
      })
    );
    ocean.renderOrder=2;
    globe.add(ocean);

    /* Doble cara: al bajar bajo la capa de nubes se ven también
       por debajo, sobre tu cabeza, como un cielo de verdad. */
    var clouds=new THREE.Mesh(
      new THREE.SphereGeometry(1.02,geoSpec.clouds[0],geoSpec.clouds[1]),
      new THREE.MeshLambertMaterial({map:cloudTexture(),transparent:true,depthWrite:false,opacity:0.88,side:THREE.DoubleSide})
    );
    clouds.renderOrder=4;
    globe.add(clouds);
    var clouds2=new THREE.Mesh(
      new THREE.SphereGeometry(1.033,geoSpec.clouds2[0],geoSpec.clouds2[1]),
      new THREE.MeshLambertMaterial({map:cloudTexture(),transparent:true,depthWrite:false,opacity:0.34,side:THREE.DoubleSide})
    );
    clouds2.rotation.y=2.1;
    clouds2.renderOrder=4;
    globe.add(clouds2);

    /* Atmósfera: el halo del limbo de lejos y, al bajar dentro
       de ella, un velo azul sobre el horizonte. uBoost y uDay
       los manda renderThree: de cerca y de día se nota mucho
       más; de noche queda un resplandor tenue. */
    var atmosphere=new THREE.Mesh(
      new THREE.SphereGeometry(1.11,64,44),
      new THREE.ShaderMaterial({
        uniforms:{uBoost:{value:1},uDay:{value:1},uDusk:{value:0}},
        vertexShader:"varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
        fragmentShader:[
          "uniform float uBoost;uniform float uDay;uniform float uDusk;",
          "varying vec3 vN;",
          "void main(){",
          "  float i=pow(clamp(0.72-dot(vN,vec3(0.0,0.0,1.0)),0.0,1.4),3.0);",
          "  vec3 col=mix(vec3(0.35,0.62,1.0),vec3(0.98,0.55,0.32),uDusk*0.55);",
          "  gl_FragColor=vec4(col,1.0)*i*1.15*uBoost*(0.38+0.62*uDay);",
          "}"
        ].join("\n"),
        blending:THREE.AdditiveBlending,side:THREE.BackSide,transparent:true,depthWrite:false,fog:false
      })
    );
    scene.add(atmosphere);
    var glow=new THREE.Sprite(new THREE.SpriteMaterial({
      map:glowTexture(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false
    }));
    glow.scale.set(3.1,3.1,1);
    glow.renderOrder=-1;
    scene.add(glow);

    var treeGroup=new THREE.Group(); globe.add(treeGroup);
    var cityGroup=new THREE.Group(); globe.add(cityGroup);
    var creatureGroup=new THREE.Group(); globe.add(creatureGroup);
    var vehicleGroup=new THREE.Group(); globe.add(vehicleGroup);
    var fxGroup=new THREE.Group(); globe.add(fxGroup);
    var labelGroup=new THREE.Group(); globe.add(labelGroup);
    var tradeGroup=new THREE.Group(); globe.add(tradeGroup);
    var rocketGroup=new THREE.Group(); globe.add(rocketGroup);
    var borderGeo=new THREE.BufferGeometry();
    borderGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(26000*2*3),3));
    borderGeo.setAttribute("color",new THREE.BufferAttribute(new Float32Array(26000*2*3),3));
    var borderLines=new THREE.LineSegments(borderGeo,new THREE.LineBasicMaterial({
      vertexColors:true,transparent:true,opacity:0.85,depthWrite:false
    }));
    borderLines.frustumCulled=false;
    borderLines.renderOrder=6;
    globe.add(borderLines);
    var satelliteGroup=new THREE.Group(); scene.add(satelliteGroup);

    var GEO={
      sphere:new THREE.SphereGeometry(0.5,10,7),
      sphereLow:new THREE.SphereGeometry(0.5,8,6),
      box:new THREE.BoxGeometry(1,1,1),
      cyl:new THREE.CylinderGeometry(0.5,0.5,1,8),
      cyl6:new THREE.CylinderGeometry(0.5,0.5,1,6),
      cone:new THREE.ConeGeometry(0.5,1,8),
      cone6:new THREE.ConeGeometry(0.5,1,6),
      rock:new THREE.DodecahedronGeometry(0.5,0),
      canopy:new THREE.IcosahedronGeometry(0.5,0),
      plane:new THREE.PlaneGeometry(1,1),
      disc:new THREE.CircleGeometry(0.5,28),
      dome:new THREE.SphereGeometry(0.5,14,7,0,Math.PI*2,0,Math.PI/2),
      torus:new THREE.TorusGeometry(0.5,0.14,7,16),
      prism:prismGeometry(),
      sail:sailGeometry()
    };
    var MAT={
      solid:new THREE.MeshLambertMaterial({color:0xffffff}),
      flat:new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),
      wood:new THREE.MeshLambertMaterial({map:facadeTexture("wood")}),
      adobe:new THREE.MeshLambertMaterial({map:facadeTexture("adobe")}),
      timber:new THREE.MeshLambertMaterial({map:facadeTexture("timber")}),
      stone:new THREE.MeshLambertMaterial({map:facadeTexture("stone")}),
      modern:new THREE.MeshLambertMaterial({map:facadeTexture("modern")}),
      glass:new THREE.MeshPhongMaterial({map:facadeTexture("glass"),shininess:90,
        specular:new THREE.Color(0xbfe0ff),emissive:new THREE.Color(0x0d2033)}),
      brick:new THREE.MeshLambertMaterial({map:facadeTexture("brick")}),
      data:new THREE.MeshPhongMaterial({map:facadeTexture("data"),shininess:110,
        specular:new THREE.Color(0x9fe8d8),emissive:new THREE.Color(0x07202a)}),
      future:new THREE.MeshPhongMaterial({map:facadeTexture("future"),shininess:60,
        specular:new THREE.Color(0x9fe8d8),emissive:new THREE.Color(0x0a2422)}),
      stain:new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.5,depthWrite:false}),
      /* Mapa urbano sobre el suelo: color por zona, translucido para
         que se sigan viendo terreno, calles y edificios. */
      zonePatch:new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.36,depthWrite:false}),
      zoneBorder:new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.88,depthWrite:false}),
      roadDirt:new THREE.MeshLambertMaterial({map:roadTexture("dirt")}),
      roadPaved:new THREE.MeshLambertMaterial({map:roadTexture("asphalt")}),
      runway:new THREE.MeshLambertMaterial({map:roadTexture("runway")}),
      plaza:new THREE.MeshLambertMaterial({map:roadTexture("plaza")}),
      lighthouse:new THREE.MeshLambertMaterial({map:stripesTexture("#e8e4da","#c93b3b")}),
      sail:new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),
      glassDark:new THREE.MeshPhongMaterial({color:0x1c3448,shininess:120,specular:new THREE.Color(0xbfe0ff)}),
      /* Seres 2D: lámina plana con recorte alfa (sin ordenar
         transparencias), teñida por instancia. */
      beingHuman:new THREE.MeshLambertMaterial({map:beingTexture("human"),alphaTest:0.32,side:THREE.DoubleSide}),
      beingHumanWinged:new THREE.MeshLambertMaterial({map:beingTexture("humanWinged"),alphaTest:0.32,side:THREE.DoubleSide}),
      beingHumanExotic:new THREE.MeshLambertMaterial({map:beingTexture("humanExotic"),alphaTest:0.32,side:THREE.DoubleSide}),
      beingHead:new THREE.MeshLambertMaterial({map:beingTexture("head"),alphaTest:0.32,side:THREE.DoubleSide}),
      beingHerb:new THREE.MeshLambertMaterial({map:beingTexture("herb"),alphaTest:0.32,side:THREE.DoubleSide}),
      beingPred:new THREE.MeshLambertMaterial({map:beingTexture("pred"),alphaTest:0.32,side:THREE.DoubleSide}),
      beingBird:new THREE.MeshLambertMaterial({map:beingTexture("bird"),alphaTest:0.32,side:THREE.DoubleSide}),
      beingFish:new THREE.MeshLambertMaterial({map:beingTexture("fish"),alphaTest:0.32,side:THREE.DoubleSide}),
      beingShadow:new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.26,depthWrite:false}),
      beingAura:new THREE.MeshBasicMaterial({map:dotTextureMake(),transparent:true,opacity:0.55,depthWrite:false,side:THREE.DoubleSide}),
      light:new THREE.MeshBasicMaterial({color:0xffffff}),
      flame:new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.92}),
      storm:new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.94})
    };

    var treeParts={
      trunk:makePart(GEO.cyl,MAT.solid,5200,treeGroup,true,false),
      pine:makePart(GEO.cone,MAT.flat,2600,treeGroup,true,false),
      pineTop:makePart(GEO.cone,MAT.flat,2600,treeGroup,false,false),
      broad:makePart(GEO.canopy,MAT.flat,2800,treeGroup,true,false),
      jungle:makePart(GEO.sphere,MAT.flat,1700,treeGroup,true,false),
      palmTrunk:makePart(GEO.cyl,MAT.solid,900,treeGroup,true,false),
      palmFrond:makePart(GEO.box,MAT.flat,5400,treeGroup,false,false),
      rock:makePart(GEO.rock,MAT.flat,2400,treeGroup,true,true),
      cactus:makePart(GEO.cyl,MAT.solid,1100,treeGroup,true,false),
      cactusArm:makePart(GEO.cyl,MAT.solid,2200,treeGroup,false,false)
    };

    /* Piezas de ciudad (Fases 1/2/4): una llamada de dibujo por tipo.
       Las capacidades cubren el presupuesto LOD maximo (mv-07); lo que
       no se usa en un sector simplemente cuenta 0. */
    var cityParts={
      tent:makePart(GEO.cone6,MAT.flat,900,cityGroup,true,false),
      hutWall:makePart(GEO.cyl,MAT.solid,1400,cityGroup,true,true),
      hutRoof:makePart(GEO.cone,MAT.flat,1400,cityGroup,true,false),
      houseWood:makePart(GEO.box,MAT.wood,4200,cityGroup,true,true),
      houseAdobe:makePart(GEO.box,MAT.adobe,4200,cityGroup,true,true),
      houseTimber:makePart(GEO.box,MAT.timber,4200,cityGroup,true,true),
      houseStone:makePart(GEO.box,MAT.stone,4200,cityGroup,true,true),
      houseModern:makePart(GEO.box,MAT.modern,4600,cityGroup,true,true),
      houseFuture:makePart(GEO.box,MAT.future,2600,cityGroup,true,true),
      houseBrick:makePart(GEO.box,MAT.brick,3600,cityGroup,true,true),
      houseData:makePart(GEO.box,MAT.data,3000,cityGroup,true,true),
      skyscraper:makePart(GEO.box,MAT.glass,2200,cityGroup,true,true),
      massing:makePart(GEO.box,MAT.solid,4200,cityGroup,false,false),
      stain:makePart(GEO.disc,MAT.stain,160,cityGroup,false,false),
      zonePatch:makePart(GEO.plane,MAT.zonePatch,14000,cityGroup,false,false),
      zoneBorder:makePart(GEO.plane,MAT.zoneBorder,2400,cityGroup,false,false),
      roofPrism:makePart(GEO.prism,MAT.flat,7600,cityGroup,true,false),
      roofSlab:makePart(GEO.box,MAT.solid,23000,cityGroup,true,false),
      balcony:makePart(GEO.box,MAT.solid,14000,cityGroup,false,false),
      windowGlow:makePart(GEO.plane,MAT.light,17000,cityGroup,false,false),
      tower:makePart(GEO.cyl,MAT.stone,1600,cityGroup,true,true),
      spire:makePart(GEO.cone,MAT.flat,1600,cityGroup,true,false),
      wall:makePart(GEO.box,MAT.stone,4200,cityGroup,true,true),
      column:makePart(GEO.cyl,MAT.solid,13000,cityGroup,false,false),
      chimney:makePart(GEO.box,MAT.solid,5200,cityGroup,false,false),
      awning:makePart(GEO.cone6,MAT.flat,6400,cityGroup,false,false),
      stall:makePart(GEO.box,MAT.wood,4200,cityGroup,false,false),
      dock:makePart(GEO.box,MAT.solid,900,cityGroup,false,true),
      lighthouse:makePart(GEO.cyl,MAT.lighthouse,90,cityGroup,true,false),
      lightBall:makePart(GEO.sphereLow,MAT.light,8000,cityGroup,false,false),
      windmillTower:makePart(GEO.cyl,MAT.stone,90,cityGroup,true,false),
      windmillBlade:makePart(GEO.box,MAT.solid,360,cityGroup,false,false),
      barn:makePart(GEO.box,MAT.wood,900,cityGroup,true,true),
      silo:makePart(GEO.cyl,MAT.solid,700,cityGroup,true,false),
      dome:makePart(GEO.dome,MAT.solid,500,cityGroup,true,false),
      cranePost:makePart(GEO.box,MAT.solid,500,cityGroup,true,false),
      craneArm:makePart(GEO.box,MAT.solid,2200,cityGroup,true,false),
      container:makePart(GEO.box,MAT.solid,3000,cityGroup,false,false),
      roadDirt:makePart(GEO.plane,MAT.roadDirt,16000,cityGroup,false,true),
      roadPaved:makePart(GEO.plane,MAT.roadPaved,16000,cityGroup,false,true),
      plaza:makePart(GEO.plane,MAT.plaza,400,cityGroup,false,true),
      runway:makePart(GEO.plane,MAT.runway,96,cityGroup,false,true),
      terminal:makePart(GEO.box,MAT.modern,120,cityGroup,true,true),
      launchPad:makePart(GEO.disc,MAT.solid,80,cityGroup,false,true),
      /* Aviones de guerra estacionados en la base militar (mv-34) */
      planeBody:makePart(GEO.cyl,MAT.solid,160,cityGroup,true,false),
      planeWing:makePart(GEO.box,MAT.solid,320,cityGroup,true,false),
      planeTail:makePart(GEO.box,MAT.solid,160,cityGroup,true,false),
      gantry:makePart(GEO.box,MAT.solid,160,cityGroup,false,false),
      totem:makePart(GEO.cyl6,MAT.solid,120,cityGroup,true,false),
      fireGlow:makePart(GEO.sphereLow,MAT.flame,220,cityGroup,false,false),
      pillar:makePart(GEO.cyl,MAT.stone,1200,cityGroup,true,false)
    };
    cityParts.roadDirt.mesh.renderOrder=1;
    cityParts.roadPaved.mesh.renderOrder=1;
    cityParts.plaza.mesh.renderOrder=1;
    cityParts.runway.mesh.renderOrder=1;
    cityParts.launchPad.mesh.renderOrder=1;
    cityParts.stain.mesh.renderOrder=0;
    cityParts.zonePatch.mesh.renderOrder=1;
    cityParts.zoneBorder.mesh.renderOrder=2;

    /* Seres 2D (mv-08 los orienta a la cámara): una lámina por ser,
       más su cabeza si es habitante, su sombra de contacto y el aura
       de El Primero. Sin sombras proyectadas: son pulguitas planas. */
    /* Fauna pixel (mv-22): un material y una lámina por especie */
    if(typeof FAUNA!=="undefined"&&typeof pixelSpeciesTexture==="function"){
      Object.keys(FAUNA).forEach(function(fid){
        MAT["being_"+fid]=new THREE.MeshLambertMaterial({
          map:pixelSpeciesTexture(fid),alphaTest:0.32,side:THREE.DoubleSide});
      });
    }
    /* Personas y criaturas pixel (mv-23): capas instanciadas de
       rasgos, cuerpo por forma y uniforme por oficio. */
    var peopleTraitKinds=[];
    if(typeof PEOPLE_PIXEL_FORMS!=="undefined"&&
       typeof pixelPersonTexture==="function"){
      PEOPLE_PIXEL_FORMS.forEach(function(form){
        MAT["personBase_"+form.id]=new THREE.MeshLambertMaterial({
          map:pixelPersonTexture("base",form.id),alphaTest:0.32,
          side:THREE.DoubleSide});
        peopleTraitKinds.push(form.id);
      });
      peopleTraitKinds.push("exotico","alado");
      peopleTraitKinds.forEach(function(kind){
        MAT["personTrait_"+kind]=new THREE.MeshLambertMaterial({
          map:pixelPersonTexture("trait",kind),alphaTest:0.32,
          side:THREE.DoubleSide});
      });
      PEOPLE_PIXEL_ROLES.forEach(function(role){
        MAT["personRole_"+role.id]=new THREE.MeshLambertMaterial({
          map:pixelPersonTexture("role",role.id),alphaTest:0.32,
          side:THREE.DoubleSide});
      });
      ["primero","anciano"].forEach(function(kind){
        MAT["personOverlay_"+kind]=new THREE.MeshLambertMaterial({
          map:pixelPersonTexture("overlay",kind),alphaTest:0.32,
          side:THREE.DoubleSide});
      });
    }
    var creatureParts={
      human:makePart(GEO.plane,MAT.beingHuman,540,creatureGroup,false,false),
      humanWinged:makePart(GEO.plane,MAT.beingHumanWinged,220,creatureGroup,false,false),
      humanExotic:makePart(GEO.plane,MAT.beingHumanExotic,280,creatureGroup,false,false),
      head:makePart(GEO.plane,MAT.beingHead,540,creatureGroup,false,false),
      herb:makePart(GEO.plane,MAT.beingHerb,280,creatureGroup,false,false),
      pred:makePart(GEO.plane,MAT.beingPred,120,creatureGroup,false,false),
      bird:makePart(GEO.plane,MAT.beingBird,180,creatureGroup,false,false),
      fish:makePart(GEO.plane,MAT.beingFish,280,creatureGroup,false,false),
      shadow:makePart(GEO.disc,MAT.beingShadow,900,creatureGroup,false,false),
      aura:makePart(GEO.plane,MAT.beingAura,12,creatureGroup,false,false),
      boatHull:makePart(GEO.box,MAT.solid,60,creatureGroup,false,false),
      boatBow:makePart(GEO.cone,MAT.solid,60,creatureGroup,false,false)
    };
    if(typeof FAUNA!=="undefined"){
      Object.keys(FAUNA).forEach(function(fid){
        creatureParts["sp_"+fid]=makePart(GEO.plane,MAT["being_"+fid],220,creatureGroup,false,false);
      });
    }
    if(typeof PEOPLE_PIXEL_FORMS!=="undefined"&&
       typeof pixelPersonTexture==="function"){
      PEOPLE_PIXEL_FORMS.forEach(function(form){
        creatureParts["personBase_"+form.id]=makePart(GEO.plane,
          MAT["personBase_"+form.id],form.id==="humanoide"?620:320,
          creatureGroup,false,false);
      });
      peopleTraitKinds.forEach(function(kind){
        creatureParts["personTrait_"+kind]=makePart(GEO.plane,
          MAT["personTrait_"+kind],320,creatureGroup,false,false);
      });
      PEOPLE_PIXEL_ROLES.forEach(function(role){
        creatureParts["personRole_"+role.id]=makePart(GEO.plane,
          MAT["personRole_"+role.id],280,creatureGroup,false,false);
      });
      creatureParts.personOverlay_primero=makePart(GEO.plane,
        MAT.personOverlay_primero,8,creatureGroup,false,false);
      creatureParts.personOverlay_anciano=makePart(GEO.plane,
        MAT.personOverlay_anciano,160,creatureGroup,false,false);
      /* Orden de capas sobre la misma lámina: rasgos detrás,
         cuerpo, uniforme y remates de anciano/El Primero. */
      Object.keys(creatureParts).forEach(function(key){
        if(key.indexOf("personTrait_")===0)
          creatureParts[key].mesh.renderOrder=5;
        else if(key.indexOf("personBase_")===0)
          creatureParts[key].mesh.renderOrder=6;
        else if(key.indexOf("personRole_")===0)
          creatureParts[key].mesh.renderOrder=7;
        else if(key==="personOverlay_anciano")
          creatureParts[key].mesh.renderOrder=8;
        else if(key==="personOverlay_primero")
          creatureParts[key].mesh.renderOrder=9;
      });
    }
    creatureParts.shadow.mesh.renderOrder=3;
    creatureParts.aura.mesh.renderOrder=4;

    var vehicleParts={
      carBody:makePart(GEO.box,MAT.solid,200,vehicleGroup,true,false),
      carCabin:makePart(GEO.box,MAT.glassDark,200,vehicleGroup,true,false),
      wheel:makePart(GEO.cyl,MAT.solid,1100,vehicleGroup,false,false),
      truckCab:makePart(GEO.box,MAT.solid,80,vehicleGroup,true,false),
      truckBox:makePart(GEO.box,MAT.solid,80,vehicleGroup,true,false),
      planeBody:makePart(GEO.cyl,MAT.solid,60,vehicleGroup,true,false),
      planeNose:makePart(GEO.cone,MAT.solid,60,vehicleGroup,true,false),
      planeWing:makePart(GEO.box,MAT.solid,120,vehicleGroup,true,false),
      planeTail:makePart(GEO.box,MAT.solid,160,vehicleGroup,true,false),
      planeEngine:makePart(GEO.cyl,MAT.solid,120,vehicleGroup,false,false),
      planeStripe:makePart(GEO.box,MAT.glassDark,120,vehicleGroup,false,false),
      shipHull:makePart(GEO.box,MAT.solid,90,vehicleGroup,true,false),
      shipBow:makePart(GEO.cone,MAT.solid,90,vehicleGroup,true,false),
      shipMast:makePart(GEO.cyl,MAT.solid,90,vehicleGroup,true,false),
      shipSail:makePart(GEO.sail,MAT.sail,160,vehicleGroup,true,false),
      shipCabin:makePart(GEO.box,MAT.solid,90,vehicleGroup,true,false),
      container:makePart(GEO.box,MAT.solid,480,vehicleGroup,true,false),
      canoeHull:makePart(GEO.sphere,MAT.solid,90,vehicleGroup,true,false),
      tankHull:makePart(GEO.box,MAT.solid,60,vehicleGroup,true,false),
      tankTurret:makePart(GEO.box,MAT.solid,60,vehicleGroup,true,false),
      tankBarrel:makePart(GEO.cyl,MAT.solid,60,vehicleGroup,false,false),
      flame:makePart(GEO.cone,MAT.flame,80,vehicleGroup,false,false),
      light:makePart(GEO.sphereLow,MAT.light,1000,vehicleGroup,false,false)
    };

    var fxParts={
      stormPuff:makePart(GEO.sphere,MAT.storm,980,fxGroup,false,false),
      fireFlame:makePart(GEO.cone,MAT.flame,220,fxGroup,false,false),
      meteorRock:makePart(GEO.rock,MAT.flat,12,fxGroup,false,false),
      rainStreak:makePart(GEO.box,MAT.flame,760,fxGroup,false,false),
      snowFlake:makePart(GEO.sphereLow,MAT.light,620,fxGroup,false,false),
      splash:makePart(GEO.disc,MAT.flame,220,fxGroup,false,false)
    };
    fxParts.stormPuff.mesh.renderOrder=7;
    fxParts.fireFlame.mesh.renderOrder=7;
    fxParts.rainStreak.mesh.renderOrder=8;
    fxParts.snowFlake.mesh.renderOrder=8;
    fxParts.splash.mesh.renderOrder=6;

    var dotTex=dotTextureMake();
    var impostorPts=makePoints(420,0.009,dotTex,3,0.9);
    globe.add(impostorPts.points);
    var particlePts=makePoints(1500,0.011,dotTex,1.8,0.95);
    globe.add(particlePts.points);
    var cityGlowPts=makePoints(40,0.030,dotTex,2.5,0.0);
    cityGlowPts.points.renderOrder=5;
    globe.add(cityGlowPts.points);
    var pointSystems=[impostorPts,particlePts,cityGlowPts];

    var brushRing=new THREE.Mesh(
      new THREE.RingGeometry(0.92,1,56),
      new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.95,side:THREE.DoubleSide,depthTest:false})
    );
    brushRing.renderOrder=20;
    brushRing.visible=false;
    globe.add(brushRing);
    var brushDisc=new THREE.Mesh(
      new THREE.CircleGeometry(0.92,48),
      new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.14,side:THREE.DoubleSide,depthTest:false})
    );
    brushDisc.renderOrder=19;
    brushDisc.visible=false;
    globe.add(brushDisc);

    var featuredRing=new THREE.Mesh(
      new THREE.RingGeometry(0.78,1,44),
      new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.95,side:THREE.DoubleSide,depthTest:false})
    );
    featuredRing.renderOrder=16;
    featuredRing.visible=false;
    globe.add(featuredRing);

    /* Tu señal permanente: haz de luz con tu aura, doble anillo en
       el suelo y diamante flotante. Se ve desde el planeta entero
       y de cerca no tapa a tu ser. En el lado oculto lo oculta el
       planeta y manda la flecha de borde de la interfaz. */
    var firstBeacon=new THREE.Group();
    var beaconAuraMat=new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.95,side:THREE.DoubleSide,depthWrite:false});
    var beaconAuraMat2=new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.55,side:THREE.DoubleSide,depthWrite:false});
    var beaconPillarMat=new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.30,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
    var beaconRing=new THREE.Mesh(new THREE.RingGeometry(0.80,1,56),beaconAuraMat);
    beaconRing.rotation.x=-Math.PI/2; beaconRing.position.y=0.0012; beaconRing.renderOrder=17;
    var beaconRing2=new THREE.Mesh(new THREE.RingGeometry(0.93,1,56),beaconAuraMat2);
    beaconRing2.rotation.x=-Math.PI/2; beaconRing2.position.y=0.0008; beaconRing2.renderOrder=17;
    var beaconPillar=new THREE.Mesh(
      new THREE.CylinderGeometry(0.42,1,1,24,1,true),beaconPillarMat);
    beaconPillar.renderOrder=16;
    var beaconDiamond=new THREE.Group();
    var beaconGem=new THREE.Mesh(new THREE.OctahedronGeometry(0.62),beaconAuraMat);
    beaconGem.renderOrder=18;
    var beaconCore=new THREE.Mesh(new THREE.OctahedronGeometry(0.30),
      new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.98,depthWrite:false}));
    beaconCore.renderOrder=19;
    beaconDiamond.add(beaconGem); beaconDiamond.add(beaconCore);
    firstBeacon.add(beaconRing); firstBeacon.add(beaconRing2);
    firstBeacon.add(beaconPillar); firstBeacon.add(beaconDiamond);
    firstBeacon.visible=false;
    firstBeacon.userData={ring:beaconRing,ring2:beaconRing2,pillar:beaconPillar,
      diamond:beaconDiamond,mats:[beaconAuraMat,beaconAuraMat2,beaconPillarMat]};
    globe.add(firstBeacon);

    var symbolTex={
      flee:symbolTexture("!","#ff5d73"),
      rest:symbolTexture("Z","#bcd2ff"),
      mate:symbolTexture("♥","#ff8fab"),
      fight:symbolTexture("×","#ff8a5c")
    };
    var symbolPool=[];
    for(var si=0;si<36;si++){
      var sp=new THREE.Sprite(new THREE.SpriteMaterial({
        map:symbolTex.flee,transparent:true,depthWrite:false,depthTest:false
      }));
      sp.scale.set(0.0038,0.0038,1);
      sp.renderOrder=15;
      sp.visible=false;
      globe.add(sp);
      symbolPool.push(sp);
    }
    var boltPool=[];
    for(var bi=0;bi<14;bi++){
      var bGeo=new THREE.BufferGeometry();
      bGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(12*3),3));
      var bolt=new THREE.Line(bGeo,new THREE.LineBasicMaterial({
        color:0xffe89a,transparent:true,opacity:0.95,depthWrite:false
      }));
      bolt.frustumCulled=false;
      bolt.renderOrder=12;
      bolt.visible=false;
      globe.add(bolt);
      boltPool.push(bolt);
    }
    var wavePool=[];
    for(var wi=0;wi<6;wi++){
      var ring=new THREE.Mesh(
        new THREE.RingGeometry(0.965,1,72),
        new THREE.MeshBasicMaterial({color:0xbfe6ff,transparent:true,opacity:0.7,side:THREE.DoubleSide,depthWrite:false})
      );
      ring.renderOrder=8;
      ring.visible=false;
      ring.frustumCulled=false;
      globe.add(ring);
      wavePool.push(ring);
    }

    three={
      ready:true,renderer:renderer,scene:scene,camera:camera,globe:globe,sun:sun,
      hemi:hemi,ambient:ambient,rim:rim,mats:MAT,borderLines:borderLines,
      terrain:terrain,terrainGeo:terrainGeo,terrainTex:terrainTex,terrainMat:terrainMat,
      dataTex:dataTex,bumpTex:bumpTex,specTex:specTex,pointSystems:pointSystems,ocean:ocean,
      clouds:clouds,clouds2:clouds2,stars:stars,glow:glow,atmosphere:atmosphere,sky:sky,
      treeGroup:treeGroup,cityGroup:cityGroup,creatureGroup:creatureGroup,
      vehicleGroup:vehicleGroup,fxGroup:fxGroup,labelGroup:labelGroup,
      treeParts:treeParts,cityParts:cityParts,creatureParts:creatureParts,
      vehicleParts:vehicleParts,fxParts:fxParts,
      impostorPts:impostorPts,particlePts:particlePts,cityGlowPts:cityGlowPts,
      tradeGroup:tradeGroup,rocketGroup:rocketGroup,satelliteGroup:satelliteGroup,
      brushRing:brushRing,brushDisc:brushDisc,featuredRing:featuredRing,firstBeacon:firstBeacon,
      symbolTex:symbolTex,symbolPool:symbolPool,boltPool:boltPool,wavePool:wavePool,
      raycaster:new THREE.Raycaster(),focusAnim:null,rocketModels:[],satModels:[],
      connections:[],lodLevel:-1,shadowState:null,geometryTier:effectiveTier(),
      facadeTextureSize:qualityParams().facade,characterLodInfo:null
    };
    applyQuality();
    updateTerrainGeometry();
    refreshTrees();
    rebuildSettlements();
    resizeStage();
    return true;
  }catch(err){
    three={ready:false};
    return false;
  }
}
function updateTerrainGeometry(){
  if(!three.ready) return;
  var pos=three.terrainGeo.attributes.position;
  if(!three.geoDir){
    var count=pos.count;
    three.geoDir=new Float32Array(count*3);
    three.geoLat=new Float32Array(count);
    three.geoLon=new Float32Array(count);
    var v=new THREE.Vector3();
    for(var j=0;j<count;j++){
      v.fromBufferAttribute(pos,j).normalize();
      three.geoDir[j*3]=v.x; three.geoDir[j*3+1]=v.y; three.geoDir[j*3+2]=v.z;
      three.geoLat[j]=Math.asin(clamp(v.y,-1,1));
      three.geoLon[j]=Math.atan2(-v.z,v.x);
    }
  }
  for(var i=0;i<pos.count;i++){
    var r=clamp(1+(heightAt(three.geoLat[i],three.geoLon[i])-seaLevel)*0.032,0.988,1.048);
    pos.setXYZ(i,three.geoDir[i*3]*r,three.geoDir[i*3+1]*r,three.geoDir[i*3+2]*r);
  }
  pos.needsUpdate=true;
  three.terrainGeo.computeVertexNormals();
  terrainDirty=false;
}

/* Bosque 3D estable por bioma: cada celda tiene árboles fijos (hash
   determinista) que aparecen al crecer la vegetación. Pinos en frío y
   altura, copa redonda en templado, selva densa en húmedo, palmeras en
   playas cálidas, cactus en desierto y rocas en cordillera. */
function refreshTrees(){
  if(!three.ready) return;
  ensureTemps();
  var parts=three.treeParts;
  resetParts(parts);
  var cellH=Math.PI/GH, cellW=Math.PI*2/GW;
  var density=qualityParams().treeDensity;
  var frame=_frame;
  for(var y=2;y<GH-2;y++){
    var lat0=cellLat(y);
    for(var x=0;x<GW;x++){
      var i=y*GW+x;
      if(!isLand(i)) continue;
      if(cities.length){
        var inCity=false;
        for(var cIdx=0;cIdx<cities.length;cIdx++){
          var cty=cities[cIdx];
          var dLa=lat0-cty.lat;
          var dLo=wrapLon(cellLon(x)-cty.lon)*Math.cos(lat0);
          var cRad=cityRadius(cty)+0.006;
          if(dLa*dLa+dLo*dLo<cRad*cRad){ inCity=true; break; }
        }
        if(inCity) continue;
      }
      var elev=height[i]-seaLevel;
      var temp=cellTemp(i,lat0);
      var vegD=veg[i], sand=cellSand[i];
      /* Ríos y lagos (mv-22): sin árboles en el cauce; la ribera
         verdea aunque el bioma sea seco —sauces junto al agua—. */
      if(typeof riverVis!=="undefined"&&riverVis[i]>0.45) continue;
      if(typeof riverBank!=="undefined"&&riverBank[i]>0&&temp>2) vegD=Math.max(vegD,0.52);
      var slots=0;
      if(vegD>0.82&&elev<0.44) slots=2;
      else if(vegD>0.42&&elev<0.46) slots=1;
      else if(vegD>0.27&&elev<0.30&&hash2(i*1.31,8.2)<0.35) slots=1;
      for(var sIdx=0;sIdx<slots;sIdx++){
        /* Subconjunto determinista segun calidad: bajar de nivel ralea
           el bosque de forma uniforme, no corta un hemisferio. */
        if(hash2(i*4.17+sIdx*19.3,12.7)>density) continue;
        var h1=hash2(i*1.731+sIdx*131.7,sIdx*17.3+3.1);
        if(h1>(vegD-0.30)*1.12) continue;
        var lat=lat0+(hash2(i*2.13+sIdx*57.1,9.7)-0.5)*cellH*0.94;
        var lon=cellLon(x)+(hash2(i*3.71+sIdx*91.3,4.3)-0.5)*cellW*0.94;
        var ci=cellAt(lat,lon);
        if(!isLand(ci)) continue;
        var heading=hash2(i*9.17+sIdx*41.3,6.1)*Math.PI*2;
        var size=(0.82+hash2(i*5.3+sIdx*31.7,7.9)*0.55)*(0.78+vegD*0.42)*0.66;
        var tone=0.78+hash2(i*7.9+sIdx*13.1,2.9)*0.42;
        setFrame(frame,lat,lon,heading,0,size);
        var coastal=elev<0.035;
        if(coastal&&temp>22&&vegD>0.30&&hash2(i*3.3+sIdx,1.7)<0.55){
          var lean=0.16+hash2(i*4.1,2.2)*0.22;
          addPart(parts.palmTrunk,frame,0,0.0058,0.0012,0.0016,0.0125,0.0016,
            shadeColor("#8a6a48",tone),lean,0,0);
          var topY=0.0118,topZ=0.0012+Math.sin(lean)*0.0062;
          for(var f=0;f<6;f++){
            var fa=f/6*Math.PI*2+heading;
            addPart(parts.palmFrond,frame,
              Math.sin(fa)*0.0032,topY+0.0008,topZ+Math.cos(fa)*0.0032,
              0.0016,0.00035,0.0075,
              shadeColor("#2e9e57",tone),0.55,fa,0);
          }
        }else if(temp<8.5||elev>0.27){
          addPart(parts.trunk,frame,0,0.0022,0,0.0015,0.0044,0.0015,
            shadeColor("#5b3a22",tone));
          addPart(parts.pine,frame,0,0.0078,0,0.0086,0.0115,0.0086,
            shadeColor(temp<2?"#2a6b4a":"#1e7a46",tone));
          addPart(parts.pineTop,frame,0,0.0128,0,0.0058,0.0082,0.0058,
            shadeColor("#2f9455",tone));
        }else if(temp>23&&moist[i]>0.58){
          addPart(parts.trunk,frame,0,0.0032,0,0.0021,0.0064,0.0021,
            shadeColor("#4e3421",tone));
          addPart(parts.jungle,frame,0,0.0092,0,0.0115,0.0078,0.0115,
            shadeColor("#177a44",tone));
          addPart(parts.broad,frame,0.0028,0.0118,0.0018,0.0072,0.0060,0.0072,
            shadeColor("#25a35c",tone));
        }else{
          addPart(parts.trunk,frame,0,0.0030,0,0.0018,0.0060,0.0018,
            shadeColor("#6b4426",tone));
          addPart(parts.broad,frame,0,0.0094,0,0.0098,0.0086,0.0098,
            shadeColor(temp>20?"#3f9e4d":"#2e8f47",tone));
          if(hash2(i*6.7+sIdx,3.9)<0.5){
            addPart(parts.broad,frame,-0.0030,0.0116,-0.0016,0.0064,0.0056,0.0064,
              shadeColor("#55b368",tone));
          }
        }
      }
      if(sand>0.45&&temp>19&&vegD<0.35&&hash2(i*2.47,12.9)<0.30*density){
        var clat=lat0+(hash2(i*3.9,1.1)-0.5)*cellH*0.9;
        var clon=cellLon(x)+(hash2(i*5.1,2.3)-0.5)*cellW*0.9;
        if(isLand(cellAt(clat,clon))){
          var csize=(0.75+hash2(i*7.3,4.7)*0.6)*0.8;
          setFrame(frame,clat,clon,hash2(i*8.9,5.5)*Math.PI*2,0,csize);
          var green=shadeColor("#3d8f57",0.85+hash2(i*4.3,6.6)*0.35);
          addPart(parts.cactus,frame,0,0.0042,0,0.0026,0.0084,0.0026,green);
          addPart(parts.cactusArm,frame,0.0024,0.0052,0,0.0015,0.0042,0.0015,green,0,0,-0.5);
          addPart(parts.cactusArm,frame,-0.0024,0.0044,0,0.0015,0.0034,0.0015,green,0,0,0.5);
        }
      }
      var rockP=(elev>0.34?0.55:(elev>0.24?0.22:(sand>0.5?0.10:0.02)))*(0.55+0.45*density);
      if(hash2(i*3.77,21.4)<rockP){
        var rlat=lat0+(hash2(i*6.1,3.3)-0.5)*cellH*0.92;
        var rlon=cellLon(x)+(hash2(i*7.7,4.4)-0.5)*cellW*0.92;
        if(isLand(cellAt(rlat,rlon))){
          var rsize=(0.55+hash2(i*9.3,5.9)*1.15)*(elev>0.34?1.25:0.8)*0.85;
          setFrame(frame,rlat,rlon,hash2(i*11.1,6.8)*Math.PI*2,0,rsize);
          addPart(parts.rock,frame,0,0.0018,0,0.0062,0.0046,0.0054,
            shadeColor(cellSnow[i]>0.5?"#cfd8e2":"#8d857c",0.8+hash2(i*5.9,7.7)*0.4),
            hash2(i,1)*0.7,hash2(i,2)*0.7,hash2(i,3)*0.7);
        }
      }
    }
  }
  finishParts(parts);
}
