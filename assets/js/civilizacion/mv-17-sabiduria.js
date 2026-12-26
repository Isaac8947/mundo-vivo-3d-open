/* ============================================================
 * Mundo Vivo 3D · 17 · Inteligencia y Sabiduría
 * ------------------------------------------------------------
 * La rama que ordena el progreso de la civilización (pedido de
 * el dueño, 2026-12-20): los niveles tecnológicos NO se aprenden
 * fácil ni de golpe. Cada habilidad (fuego, rueda, escritura,
 * automóvil, aviación, cohetería, satélites, autos voladores…)
 * es una puerta con requisitos reales de la nación que la
 * aprende: población, ciudades, obras, sabiduría cultural y,
 * sobre todo, el DINERO QUE LA NACIÓN HA PRODUCIDO en su
 * historia (t.incomeTotal, acumulado en mv-05). Mientras la
 * puerta no se cumpla, la tecnología de la ciudad se frena
 * justo antes del umbral y la ficha dice qué falta: nadie
 * llega al espacio sin desbloquear cohetería y satélites, y
 * nadie vuela en auto sin desbloquear levitación.
 *
 * Dificultad con curva: al principio es fácil (las primeras
 * habilidades llegan rápido y con requisitos pequeños) y cada
 * era cuesta más que la anterior (wisdomRateMult frena la
 * investigación y los requisitos crecen), sin llegar a aburrir:
 * siempre hay una puerta siguiente visible y alcanzable.
 * Historia = reto normal; Solitario = calma (investiga más
 * rápido y las puertas piden menos); Creativo ∞ = sin puertas.
 *
 * También vive aquí el reconocimiento de El Primero: sientes
 * hambre y sed como cualquiera (eres inmortal: no te matan,
 * pero te pesan y te frenan). Si una ciudad te reconoce
 * (veneración, altar o corona), su gente te trae ofrendas y
 * comes y bebes con ellos. Si aún no te identifican —o estás
 * lejos de toda ciudad que te reconozca— te las suples tú
 * mismo: recolectas, cazas y buscas agua como el primer día.
 * Ambito compartido: scripts clasicos en orden numerico.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ---------- La rama: 23 habilidades, de la hoguera a las estrellas ----------
   tech = umbral de tecnología de la ciudad. req se mide sobre la
   NACIÓN de la ciudad: pop (habitantes en sus ciudades), cities,
   produced (dinero total producido en su historia), wisdom
   (cultura sabia 0..1) y structureAny (una de esas obras en
   alguna ciudad de la nación). unlock = lo que se ve en el mundo
   al aprenderla: la promesa visible de cada puerta. */
var WISDOM_BRANCHES={
  saber:"Saber",ciudad:"Ciudad y vida",transporte:"Transporte",
  energia:"Energía e industria",espacio:"Espacio"
};
var WISDOM_ABILITIES=[
  {id:"fuego",name:"el fuego controlado",tech:6,branch:"saber",
   desc:"La tribu se reúne, cocina y se defiende: empieza la cultura.",
   unlock:"Hogueras, cocina y campamentos que aguantan la noche.",
   req:{pop:60}},
  {id:"herramientas",name:"las herramientas y la caza organizada",tech:12,branch:"saber",
   desc:"Piedra tallada, trampas y partidas de caza con roles.",
   unlock:"Aldeas de madera y oficios que se enseñan.",
   req:{pop:150,produced:40}},
  {id:"agricultura",name:"la agricultura y los graneros",tech:18,branch:"ciudad",
   desc:"Dejan de depender solo de la recolección: siembran y guardan.",
   unlock:"Cultivos, graneros y comida para crecer.",
   req:{pop:320,produced:180}},
  {id:"agua",name:"la alfarería y el agua canalizada",tech:24,branch:"ciudad",
   desc:"Vasijas, pozos y canales: el agua llega a las casas.",
   unlock:"Acueductos y pueblos de piedra que no pasan sed.",
   req:{pop:560,produced:450}},
  {id:"rueda",name:"la rueda y los caminos",tech:30,branch:"transporte",
   desc:"Carros y caminos unen los asentamientos de la nación.",
   unlock:"Carreteras entre ciudades y comercio terrestre.",
   req:{pop:900,produced:1000}},
  {id:"escritura",name:"la escritura y las escuelas",tech:36,branch:"saber",
   desc:"La memoria ya no depende de los ancianos: se escribe y se enseña.",
   unlock:"Escuelas, bibliotecas y laboratorios de verdad.",
   req:{pop:1400,produced:2200,wisdom:0.42,structureAny:["escuela","biblioteca"]}},
  {id:"vela",name:"la navegación a vela",tech:42,branch:"transporte",
   desc:"Barcos de vela abren rutas marítimas entre costas.",
   unlock:"Puertos con veleros y comercio por mar.",
   req:{pop:2100,produced:4500,structureAny:["puerto","mercado"]}},
  {id:"metalurgia",name:"la metalurgia y las forjas",tech:48,branch:"energia",
   desc:"Hierro y acero: herramientas, armas y máquinas mejores.",
   unlock:"Fraguas, minas rentables y materiales en tierra.",
   req:{pop:3200,produced:9000,structureAny:["fabrica","mercado","cuartel"]}},
  {id:"medicina",name:"la medicina y los hospitales",tech:54,branch:"ciudad",
   desc:"Sanadores con método: la población deja de caer con cada plaga.",
   unlock:"Hospitales y universidades que forman médicos.",
   req:{pop:4600,produced:16000,wisdom:0.50,structureAny:["hospital","escuela","universidad"]}},
  {id:"imprenta",name:"la imprenta y las universidades",tech:60,branch:"saber",
   desc:"El saber se multiplica: libros para todos, no solo para sabios.",
   unlock:"Avenidas, edificios modernos tempranos y ciencia en cadena.",
   req:{pop:6500,produced:28000,wisdom:0.56,structureAny:["biblioteca","universidad"]}},
  {id:"vapor",name:"el vapor y las fábricas",tech:66,branch:"energia",
   desc:"Máquinas de vapor: industria, trenes de carga y ciudades que humean.",
   unlock:"Fábricas pesadas, cargueros y alumbrado en camino.",
   req:{pop:9000,cities:2,produced:46000,structureAny:["fabrica"]}},
  {id:"electricidad",name:"la electricidad y el alumbrado",tech:72,branch:"energia",
   desc:"Redes que no duermen: luz, motores y defensa energética.",
   unlock:"Farolas, cristal y acero, escudo planetario posible.",
   req:{pop:12500,cities:2,produced:72000,structureAny:["farolas","centroTecnologico","fabrica"]}},
  {id:"automovil",name:"el automóvil",tech:76,branch:"transporte",
   desc:"Autos y camiones por las carreteras: la ciudad se estira.",
   unlock:"Tráfico rodado, atascos y accidentes incluidos.",
   req:{pop:16500,cities:3,produced:105000}},
  {id:"aviacion",name:"la aviación",tech:82,branch:"transporte",
   desc:"Aviones entre ciudades: tu mundo se hace pequeño.",
   unlock:"Aeropuertos y rutas aéreas entre naciones.",
   req:{pop:23000,cities:3,produced:155000,wisdom:0.62}},
  {id:"redes",name:"las telecomunicaciones y las redes",tech:85,branch:"saber",
   desc:"Datos al instante: la nación piensa como una sola mente.",
   unlock:"Distritos tecnológicos y edificios de cristal conectados.",
   req:{pop:30000,cities:4,produced:205000,structureAny:["centroTecnologico","universidad"]}},
  {id:"coheteria",name:"la cohetería",tech:88,branch:"espacio",
   desc:"La primera puerta del espacio: sin esto, nadie sale del planeta.",
   unlock:"Plataforma de lanzamiento y cohetes de verdad.",
   req:{pop:38000,cities:4,produced:275000,wisdom:0.68,structureAny:["centroTecnologico","observatorio"]}},
  {id:"satelites",name:"los satélites y la órbita",tech:91,branch:"espacio",
   desc:"Constelaciones en órbita: ver, comunicar y defender desde arriba.",
   unlock:"Satélites, sondas mineras y plataformas de defensa orbital.",
   req:{pop:47000,cities:5,produced:360000}},
  {id:"estacion",name:"las estaciones y la minería espacial",tech:93,branch:"espacio",
   desc:"Vivir y trabajar fuera: estaciones, astilleros y naves mineras.",
   unlock:"Estación Anillo, flota minera y edificios futuristas.",
   req:{pop:57000,cities:5,produced:470000,wisdom:0.72}},
  {id:"interplanetaria",name:"la ingeniería interplanetaria",tech:94,branch:"espacio",
   desc:"Naves que cruzan entre planetas: sin esto nadie te alcanza ni tú alcanzas a nadie.",
   unlock:"Naves interplanetarias, rutas entre mundos y primer contacto posible.",
   req:{pop:63000,cities:6,produced:535000,wisdom:0.74,structureAny:["observatorio","centroTecnologico"]}},
  {id:"levitacion",name:"la levitación urbana: autos voladores",tech:95,branch:"transporte",
   desc:"El tráfico deja el suelo: carriles aéreos sobre la megaciudad.",
   unlock:"Autos voladores patrullando tus ciudades.",
   req:{pop:70000,cities:6,produced:610000,wisdom:0.76}},
  {id:"armasOrbitales",name:"las armas orbitales pesadas",tech:96,branch:"espacio",
   desc:"Plataformas pesadas en órbita: defender un mundo entero desde arriba.",
   unlock:"Plataformas orbitales pesadas y tratado de no proliferación posible.",
   req:{pop:77000,cities:6,produced:695000,wisdom:0.78,structureAny:["zonaMilitar","centroTecnologico"]}},
  {id:"fusion",name:"la energía de fusión",tech:97,branch:"energia",
   desc:"Una estrella domesticada en cada ciudad: energía casi infinita.",
   unlock:"Megaciudades luminosas y la Capital Tipo III en órbita.",
   req:{pop:85000,cities:7,produced:790000}},
  {id:"interestelar",name:"la propulsión interestelar",tech:99,branch:"espacio",
   desc:"Salir del sistema: el último escalón antes del Tipo IV.",
   unlock:"Colonias galácticas y el Umbral a la vista.",
   req:{pop:105000,cities:8,produced:1020000,wisdom:0.82}}
];
function wisdomAbilityById(id){
  for(var i=0;i<WISDOM_ABILITIES.length;i++)
    if(WISDOM_ABILITIES[i].id===id) return WISDOM_ABILITIES[i];
  return null;
}
/* La siguiente puerta de una ciudad según su tecnología actual */
function wisdomNextAbility(tech){
  for(var i=0;i<WISDOM_ABILITIES.length;i++)
    if(tech<WISDOM_ABILITIES[i].tech) return WISDOM_ABILITIES[i];
  return null;
}
function wisdomUnlockedCount(tech){
  var n=0;
  WISDOM_ABILITIES.forEach(function(a){ if(tech>=a.tech) n++; });
  return n;
}
/* ¿La nación ya produjo lo que la puerta pide? El dinero manda:
   una nación pobre investiga despacio y se frena en la puerta;
   una próspera la cruza. Solitario pide menos (calma). */
function wisdomReqScale(){
  if(typeof isCreative==="function"&&isCreative()) return 0;
  if(typeof isSolo==="function"&&isSolo()) return 0.62;
  return 1;
}
function wisdomNationState(tribe){
  var agg=(typeof nationAggregates==="function"&&tribe)?
    nationAggregates(tribe):{pop:0,cities:0,tech:0};
  var structures={};
  cities.forEach(function(c){
    if(tribe&&c.tribe===tribe.id)
      (c.structures||[]).forEach(function(s){ structures[s]=true; });
  });
  return {
    pop:agg.pop,cities:agg.cities,tech:agg.tech,
    produced:tribe?Math.max(0,tribe.incomeTotal||0):0,
    treasury:tribe?(tribe.treasury||0):0,
    wisdom:tribe&&tribe.culture?tribe.culture.wisdom:0.5,
    structures:structures
  };
}
/* Lista de lo que falta para cruzar una puerta, en palabras claras */
function wisdomMissing(ability,state){
  if(!ability) return [];
  var scale=wisdomReqScale();
  if(scale===0) return [];
  var req=ability.req||{},missing=[];
  function needNum(key,label,have,fmtFn){
    if(req[key]===undefined) return;
    var want=Math.round(req[key]*scale);
    if(have<want) missing.push(label+" "+fmtFn(have)+" de "+fmtFn(want));
  }
  needNum("pop","habitantes de la nación",state.pop,function(v){return fmt(v);});
  needNum("cities","ciudades de la nación",state.cities,function(v){return String(v);});
  needNum("produced","dinero producido por la nación",state.produced,function(v){return fmt(v);});
  if(req.wisdom!==undefined){
    var wantW=req.wisdom*(scale<1?0.9:1);
    if(state.wisdom<wantW)
      missing.push("sabiduría cultural "+Math.round(state.wisdom*100)+"% de "+
        Math.round(wantW*100)+"% (escuelas, bibliotecas, sabios)");
  }
  if(req.structureAny&&req.structureAny.length){
    var has=req.structureAny.some(function(s){ return state.structures[s]; });
    if(!has){
      var names={escuela:"una escuela",biblioteca:"una biblioteca",
        universidad:"una universidad",hospital:"un hospital",puerto:"un puerto",
        mercado:"un mercado",fabrica:"una fábrica",cuartel:"un cuartel",
        farolas:"alumbrado en las calles",centroTecnologico:"un distrito tecnológico",
        observatorio:"un observatorio"};
      missing.push("una obra: "+req.structureAny.map(function(s){
        return names[s]||s; }).join(" o "));
    }
  }
  return missing;
}
function wisdomGateOpen(ability,state){
  return wisdomMissing(ability,state).length===0;
}
/* Curva de dificultad: fácil al principio, cada era más lenta.
   El dinero también empuja: tesoro en rojo frena la ciencia. */
function wisdomRateMult(city){
  if(typeof isCreative==="function"&&isCreative()) return 3;
  var tech=city?city.tech:0;
  var curve=tech<25?1.18:tech<45?0.88:tech<65?0.60:tech<80?0.40:
    tech<90?0.26:tech<95?0.17:0.11;
  var mode=(typeof isSolo==="function"&&isSolo())?1.45:1;
  var tribe=city?tribes[city.tribe]:null;
  var money=1;
  if(tribe){
    if((tribe.treasury||0)<0) money=0.42;
    else money=clamp(0.72+Math.log10(1+Math.max(0,tribe.incomeTotal||0))/14,0.72,1.28);
  }
  return curve*mode*money;
}
function difficultyLabel(){
  if(typeof isCreative==="function"&&isCreative())
    return "Creativo ∞ · sin puertas: todo despierto en este laboratorio";
  if(typeof isSolo==="function"&&isSolo())
    return "Solitario · calma: investigas más rápido y cada puerta pide menos";
  return "Historia · reto creciente: fácil al principio, cada era cuesta más";
}
/* La puerta en acción (la llama mv-05 cada tick por ciudad):
   - si la tecnología cruzó un umbral con la puerta abierta, la
     habilidad se aprende y se anuncia una sola vez por ciudad;
   - si la puerta está cerrada, la tecnología se frena justo
     antes del umbral (ningún atajo la salta: ni inspiración, ni
     edad dorada, ni copiar tecnología ajena) y queda registrado
     qué falta para que la UI y Nara lo expliquen. */
function wisdomGateCity(c){
  if(!c) return null;
  if(typeof isCreative==="function"&&isCreative()){
    c.wisdomBlocked=null;
    return null;
  }
  var tribe=tribes[c.tribe];
  var state=wisdomNationState(tribe);
  /* Aprender lo ya cruzado con la puerta abierta */
  WISDOM_ABILITIES.forEach(function(a){
    if(c.tech>=a.tech&&!(c.abilities&&c.abilities[a.id])){
      if(!wisdomGateOpen(a,state)) return;
      if(!c.abilities) c.abilities={};
      c.abilities[a.id]=true;
      if(tribe&&tribe.culture)
        tribe.culture.wisdom=clamp(tribe.culture.wisdom+0.02,0.05,1);
      logEvent(c.name+" aprende "+a.name+". "+a.unlock,"major");
      if(a.branch==="espacio"||a.id==="automovil"||a.id==="aviacion"||
         a.id==="levitacion"||a.id==="electricidad")
        toast("✦ "+c.name+" aprende "+a.name);
      burst(c.lat,c.lon,"#ffd166",20,0.05,0.05);
      buildingsDirty=true;
    }
  });
  /* Freno en la PRIMERA puerta cerrada que la tecnologia ya
     alcanzo: un impulso grande no salta varias eras de golpe. */
  for(var gi=0;gi<WISDOM_ABILITIES.length;gi++){
    var gate=WISDOM_ABILITIES[gi];
    if(c.tech>=gate.tech&&!wisdomGateOpen(gate,state)){
      c.tech=gate.tech-0.05;
      break;
    }
  }
  var next=wisdomNextAbility(c.tech);
  if(!next){ c.wisdomBlocked=null; return null; }
  var missing=wisdomMissing(next,state);
  c.wisdomBlocked=missing.length?{id:next.id,name:next.name,tech:next.tech,
    missing:missing}:null;
  return c.wisdomBlocked;
}
/* Resumen para fichas: puerta siguiente de la mejor ciudad de una nación */
function wisdomSummaryForTribe(tribe){
  var state=wisdomNationState(tribe);
  var next=wisdomNextAbility(state.tech);
  return {state:state,next:next,
    missing:next?wisdomMissing(next,state):[],
    unlocked:wisdomUnlockedCount(state.tech),
    total:WISDOM_ABILITIES.length};
}

/* ---------- Reconocimiento: ¿te identifican o pasas como un extraño? ---------- */
function recognitionLevel(tribe){
  if(!tribe) return {key:"nadie",label:"sin nación que te conozca",score:0};
  var v=tribe.veneration||0;
  if(tribe.firstCrowned) return {key:"rey",label:"Rey eterno: te adoran y te sirven",score:1};
  if(v>=0.72) return {key:"adorado",label:"te adoran en altares",score:v};
  if(v>=0.35) return {key:"reconocido",label:"te reconocen y te traen ofrendas",score:v};
  if(v>=0.12) return {key:"rumor",label:"eres un rumor: aún no te identifican",score:v};
  return {key:"desconocido",label:"aún no te identifican",score:v};
}
/* Ciudad cercana cuya gente te reconoce (veneración, altar o corona).
   Lejos de toda ciudad así, te suples tú mismo aunque te adoren. */
function nearestRecognizingCity(hu,maxDist){
  var best=null,bestD=maxDist||0.55;
  cities.forEach(function(c){
    var t=tribes[c.tribe];
    if(!t) return;
    var rec=recognitionLevel(t);
    var altar=c.structures&&c.structures.indexOf("altar")>=0;
    if(rec.key!=="rey"&&rec.key!=="adorado"&&rec.key!=="reconocido"&&!altar) return;
    var d=angDist(hu.lat,hu.lon,c.lat,c.lon);
    if(d<bestD){ bestD=d; best={city:c,tribe:t,rec:rec,dist:d,altar:!!altar}; }
  });
  return best;
}
function firstNeedsState(hu){
  if(!hu) return null;
  var alone=typeof firstIsAlone==="function"&&firstIsAlone(hu);
  var offer=alone?null:nearestRecognizingCity(hu,0.55);
  var urgent=hu.hunger>68||hu.thirst>68;
  var mode=alone?"ancla":offer?"ofrendas":"autosuficiencia";
  var label=alone?
    "Solo en el mundo estéril: el ancla del Umbral te sostiene hasta que siembres vida.":
    offer?
      (offer.city.name+" te reconoce ("+offer.rec.label+"): su gente te trae comida y agua."+
       (offer.altar?" Hay un altar en tu honor.":"")):
      "Ninguna ciudad cercana te identifica todavía: te suples tú mismo, recolectando, cazando y buscando agua.";
  return {hunger:hu.hunger,thirst:hu.thirst,urgent:urgent,alone:alone,
    offer:offer,mode:mode,label:label};
}
/* Decisión de necesidades de El Primero (la llama mv-05 antes que
   la Utility AI): con reconocimiento, ofrendas; sin él, a buscarse
   la vida. Devuelve true si tomó la decisión. */
function firstNeedsDecision(hu){
  if(!hu||!hu.isFirst) return false;
  if(typeof firstIsAlone==="function"&&firstIsAlone(hu)) return false;
  var st=firstNeedsState(hu);
  var thirstFirst=hu.thirst>=hu.hunger;
  if(hu.thirst>52&&thirstFirst||hu.thirst>78){
    if(st.offer){
      hu._offerCity=st.offer.city.name;
      setTask(hu,"drink","bebiendo en "+st.offer.city.name+
        ", donde lo reconocen y le traen agua",st.offer.city);
    }else{
      var ws=typeof waterSpot==="function"?waterSpot(hu):null;
      if(ws) setTask(hu,"drink",
        "buscando agua por sí mismo: aún no lo identifican",ws);
      else return false;
    }
    return true;
  }
  if(hu.hunger>52){
    if(st.offer){
      hu._offerCity=st.offer.city.name;
      setTask(hu,"eatCity","recibiendo ofrendas en "+st.offer.city.name+
        ": su gente lo reconoce y lo alimenta",st.offer.city);
      return true;
    }
    if(hu.carry>0){
      setTask(hu,"eat","comiendo lo que recolectó por sí mismo",null);
      return true;
    }
    var fs=typeof foodSpot==="function"?foodSpot(hu):null;
    if(fs){
      setTask(hu,"gather",
        "recolectando comida por sí mismo: aún no lo identifican",fs);
      return true;
    }
    /* Sin comida a la vista: explora, que el hambre no espera */
    setTask(hu,"explore","buscando tierras con comida: tiene hambre",{
      lat:clamp(hu.lat+rand(-0.3,0.3),-1.25,1.25),
      lon:wrapLon(hu.lon+rand(-0.3,0.3))});
    return true;
  }
  return false;
}
/* Acciones manuales desde la Guía: tú decides suplirte o ir a
   donde te reconocen, sin esperar a que el hambre apriete. */
function firstSupplyAction(kind){
  var hu=typeof firstEntity==="function"?firstEntity():null;
  if(!hu){ toast("Todavía no estás en el planeta."); return false; }
  if(typeof firstIsAlone==="function"&&firstIsAlone(hu)){
    toast("Estás solo en el mundo estéril: el ancla te sostiene. Siembra vida y sentirás hambre y sed como tu gente.");
    return false;
  }
  var st=firstNeedsState(hu);
  if(kind==="ofrendas"){
    if(!st.offer){
      toast("Ninguna ciudad cercana te identifica todavía. Acércate a tu gente, deja que te conozcan y te levantarán altares.");
      return false;
    }
    hu._offerCity=st.offer.city.name;
    setTask(hu,hu.thirst>hu.hunger?"drink":"eatCity",
      "yendo a "+st.offer.city.name+", donde lo reconocen",st.offer.city);
    hu.decide=Math.max(hu.decide,2.5);
    toast(st.offer.city.name+" te reconoce: su gente te espera con ofrendas.");
  }else if(kind==="agua"){
    var ws=typeof waterSpot==="function"?waterSpot(hu):null;
    if(!ws){ toast("No se ve agua cerca: explora o siembra lluvia."); return false; }
    setTask(hu,"drink","buscando agua por sí mismo",ws);
    hu.decide=Math.max(hu.decide,2.5);
    toast("Vas por agua tú mismo, como el primer día.");
  }else{
    if(hu.carry>0){
      setTask(hu,"eat","comiendo lo que recolectó por sí mismo",null);
    }else{
      var fs=typeof foodSpot==="function"?foodSpot(hu):null;
      if(!fs){ toast("No se ve comida cerca: siembra vida o acércate a una ciudad que te reconozca."); return false; }
      setTask(hu,"gather","recolectando comida por sí mismo",fs);
    }
    hu.decide=Math.max(hu.decide,2.5);
    toast("Te suples tú mismo: a recolectar y comer.");
  }
  if(typeof locateFirst==="function") locateFirst();
  return true;
}
