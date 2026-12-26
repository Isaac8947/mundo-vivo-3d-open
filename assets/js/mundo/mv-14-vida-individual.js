/* ============================================================
 * Mundo Vivo 3D · 14 · Vida individual, familias e historia
 * ------------------------------------------------------------
 * LIFE ENGINE: cada habitante visible es un individuo con
 * identidad, personalidad, apariencia heredable, necesidades,
 * relaciones, familia, profesión, riqueza, educación, memoria
 * y una historia que continúa aunque no lo estés mirando.
 *
 * Sistemas:
 *   identidad · personalidad · genética/apariencia · necesidades
 *   Utility AI · relaciones · cortejo/matrimonio · genealogía
 *   profesiones y negocios familiares · envejecimiento · muerte
 *   herencia · archivo histórico · efecto sobre ciudad y nación
 *
 * Rendimiento: los datos viven separados del modelo 3D. La IA de
 * decisión corre al ritmo de decideHuman(); el resto se actualiza
 * por turnos (staggered) en lifeTick(), nunca todo cada fotograma.
 * Los enlaces familiares guardan IDs, no referencias circulares,
 * para que la partida se pueda guardar e importar tal cual.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* Archivo histórico del planeta: los muertos notables no desaparecen,
   quedan como ancestros que sus descendientes recuerdan. */
var lifeArchive=[];
var lifeFamilySeq=1;
var lifeTickCursor=0;
var lifeTickAccum=0;
var lifeCivilizationTimer=0;

var LIFE_EYE_COLORS=["ámbar","verde","azul","gris","violeta","dorado","negro","turquesa"];
var LIFE_HAIR_COLORS=["negro","castaño","rubio","rojizo","gris","blanco","azul oscuro","verde musgo"];
var LIFE_SKIN_TONES=["clara","morena","oscura","dorada","oliva","rojiza","grisácea","azulada"];
var LIFE_FACE_TRAITS=["mirada serena","cejas marcadas","sonrisa fácil","rostro anguloso","pecas","cicatriz pequeña","ojos muy expresivos","rasgos suaves"];
var LIFE_SURNAME_ENDINGS=["mar","sol","raíz","viento","luna","piedra","río","luz","monte","estrella","campo","brisa"];

var LIFE_PROFESSIONS={
  recolector:{label:"Recolector/a",sector:"alimentación",income:0.8,work:"recolecta frutos y provisiones"},
  cazador:{label:"Cazador/a",sector:"alimentación",income:1.0,work:"caza y a veces domestica animales"},
  agricultor:{label:"Agricultor/a",sector:"alimentación",income:1.1,work:"cultiva su parcela y vende la cosecha"},
  constructor:{label:"Constructor/a",sector:"infraestructura",income:1.2,work:"levanta casas y obras de la ciudad"},
  explorador:{label:"Explorador/a",sector:"descubrimiento",income:0.9,work:"explora tierras y funda caminos"},
  sabio:{label:"Sabio/a",sector:"educación",income:1.1,work:"investiga y guarda conocimiento"},
  guerrero:{label:"Guerrero/a",sector:"seguridad",income:1.0,work:"protege el territorio"},
  comerciante:{label:"Comerciante",sector:"economía",income:1.7,work:"compra, vende y abre rutas"},
  sanador:{label:"Sanador/a",sector:"salud",income:1.1,work:"cura con plantas y cuidados"},
  pescador:{label:"Pescador/a",sector:"alimentación",income:1.0,work:"pesca en la costa"},
  minero:{label:"Minero/a",sector:"economía",income:1.4,work:"extrae minerales"},
  herrero:{label:"Herrero/a",sector:"industria",income:1.5,work:"forja herramientas y piezas"},
  maestro:{label:"Maestro/a",sector:"educación",income:1.1,work:"educa a niños y jóvenes"},
  ingeniero:{label:"Ingeniero/a",sector:"infraestructura",income:1.8,work:"diseña puentes, edificios y máquinas"},
  medico:{label:"Médico/a",sector:"salud",income:1.7,work:"atiende enfermos en el hospital"},
  militar:{label:"Militar",sector:"seguridad",income:1.3,work:"defiende fronteras y ciudades"},
  politico:{label:"Político/a",sector:"gobierno",income:1.6,work:"gobierna y escucha a su gente"},
  policia:{label:"Policía",sector:"seguridad",income:1.2,work:"patrulla calles y protege vecinos"},
  bombero:{label:"Bombero/a",sector:"emergencias",income:1.2,work:"apaga incendios y rescata"},
  ladron:{label:"Ladrón/a",sector:"seguridad",income:1.25,work:"acecha mercados, roba a los ricos y huye de la policía"},
  colono:{label:"Colono/a",sector:"expansión",income:0.7,work:"busca un lugar para fundar un hogar"}
};

function lifeNowYear(){ return Math.floor(yearFloat)+1; }
function lifeEscape(value){
  return String(value===null||value===undefined?"":value)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}
function lifeStage(hu){
  if(!hu) return "desconocida";
  if(hu.age<6) return "infancia";
  if(hu.age<12) return "niñez";
  if(hu.age<18) return "adolescencia";
  if(hu.age<240) return "adultez";
  if(hu.age<330) return "vejez";
  return "ancianidad";
}
function lifeFullName(hu){
  if(!hu) return "Alguien";
  if(hu.isFirst) return hu.name;
  return hu.name+(hu.surname?" "+hu.surname:"");
}
function lifeById(id){ return agentById(humans,id); }
function lifeProfession(hu){
  return LIFE_PROFESSIONS[hu&&hu.role]||{label:(ROLE_LABEL[hu&&hu.role]||"Habitante"),
    sector:"vida cotidiana",income:0.8,work:"vive y trabaja en su comunidad"};
}
function lifeSurname(){
  return choice(NAME_A)+choice(LIFE_SURNAME_ENDINGS);
}
function lifeInheritedTrait(parent,mate,key,options){
  var sources=[];
  if(parent&&parent.appearance&&parent.appearance[key]) sources.push(parent.appearance[key]);
  if(mate&&mate.appearance&&mate.appearance[key]) sources.push(mate.appearance[key]);
  if(sources.length&&Math.random()>0.12) return choice(sources);
  return choice(options);
}
function lifePersonality(hu,parent,mate){
  var g=hu.genes||{};
  function trait(key,base){
    var values=[];
    if(parent&&parent.personality) values.push(parent.personality[key]);
    if(mate&&mate.personality) values.push(mate.personality[key]);
    var v=values.length?values.reduce(function(a,b){return a+b;},0)/values.length:base;
    return clamp(v+rand(-0.13,0.13),0.03,0.98);
  }
  return {
    trabajador:trait("trabajador",clamp(0.35+(g.resilience||1)*0.35+rand(-0.18,0.18),0.05,0.95)),
    sociable:trait("sociable",clamp((g.social||1)*0.55+rand(-0.15,0.15),0.05,0.95)),
    timido:trait("timido",clamp(0.85-(g.social||1)*0.45+rand(-0.15,0.15),0.03,0.95)),
    ambicioso:trait("ambicioso",clamp(0.25+(g.curiosity||1)*0.35+(g.intel||1)*0.2+rand(-0.18,0.18),0.05,0.95)),
    agresivo:trait("agresivo",clamp((g.aggression||1)*0.55+rand(-0.15,0.15),0.03,0.95)),
    generoso:trait("generoso",clamp(0.35+(g.social||1)*0.35-rand(0,0.25),0.05,0.95)),
    curioso:trait("curioso",clamp((g.curiosity||1)*0.6+rand(-0.12,0.12),0.05,0.98)),
    paciente:trait("paciente",clamp(0.75-(g.aggression||1)*0.3+rand(-0.15,0.15),0.05,0.95))
  };
}
function lifePersonalityLabel(hu){
  ensureLifeIdentity(hu);
  var p=hu.personality;
  var labels=[
    ["trabajador","trabajador/a"],["sociable","sociable"],["timido","tímido/a"],
    ["ambicioso","ambicioso/a"],["agresivo","temperamental"],["generoso","generoso/a"],
    ["curioso","curioso/a"],["paciente","paciente"]
  ].sort(function(a,b){ return p[b[0]]-p[a[0]]; });
  return labels[0][1]+" y "+labels[1][1];
}
function lifeRemember(hu,type,text,weight){
  if(!hu) return;
  if(!hu._lifeIdentityReady) ensureLifeIdentity(hu);
  var year=lifeNowYear();
  var last=hu.memories[hu.memories.length-1];
  if(last&&last.text===text&&last.year===year) return;
  hu.memories.push({year:year,type:type,text:text,weight:weight||1});
  hu.memories.sort(function(a,b){
    return (a.year-b.year)||((a.weight||1)-(b.weight||1));
  });
  while(hu.memories.length>26){
    var weakest=0;
    for(var i=1;i<hu.memories.length;i++){
      if((hu.memories[i].weight||1)<(hu.memories[weakest].weight||1)) weakest=i;
    }
    hu.memories.splice(weakest,1);
  }
}
function ensureLifeIdentity(hu,parent,mate){
  if(!hu||hu.kind!=="human") return hu;
  if(parent) ensureLifeIdentity(parent);
  if(mate) ensureLifeIdentity(mate);
  if(!hu.sex) hu.sex=hu.isFirst?"sin definir":(Math.random()<0.5?"femenino":"masculino");
  if(hu.isFirst) hu.surname="del Umbral";
  if(!hu.surname){
    hu.surname=(parent&&parent.surname)||(mate&&mate.surname)||lifeSurname();
  }
  if(!hu.householdId){
    hu.householdId=(parent&&parent.householdId)||("hogar-"+(lifeFamilySeq++));
  }
  if(!Array.isArray(hu.parentIds)){
    hu.parentIds=[];
    if(parent) hu.parentIds.push(parent.id);
    if(mate&&mate.id!==hu.parentIds[0]) hu.parentIds.push(mate.id);
  }
  if(!Array.isArray(hu.parentNames)){
    hu.parentNames=hu.parentIds.map(function(id){
      var p=lifeById(id);
      return p?lifeFullName(p):"un ancestro";
    });
    if(parent&&hu.parentNames.length<1) hu.parentNames.push(lifeFullName(parent));
    if(mate&&hu.parentNames.length<2) hu.parentNames.push(lifeFullName(mate));
  }
  if(!Array.isArray(hu.childrenIds)) hu.childrenIds=[];
  if(hu.spouseId===undefined) hu.spouseId=null;
  if(!hu.maritalStatus) hu.maritalStatus=hu.spouseId?"casado/a":(hu.partnerId?"en pareja":"soltero/a");
  if(!hu.personality) hu.personality=lifePersonality(hu,parent,mate);
  if(!hu.appearance){
    var parentHeight=parent&&parent.appearance?parent.appearance.heightCm:null;
    var mateHeight=mate&&mate.appearance?mate.appearance.heightCm:null;
    var baseHeight=parentHeight&&mateHeight?(parentHeight+mateHeight)/2:
      (parentHeight||mateHeight||rand(152,188));
    hu.appearance={
      eyeColor:lifeInheritedTrait(parent,mate,"eyeColor",LIFE_EYE_COLORS),
      hairColor:lifeInheritedTrait(parent,mate,"hairColor",LIFE_HAIR_COLORS),
      skinTone:lifeInheritedTrait(parent,mate,"skinTone",LIFE_SKIN_TONES),
      face:lifeInheritedTrait(parent,mate,"face",LIFE_FACE_TRAITS),
      heightCm:Math.round(clamp(baseHeight+rand(-7,7),132,214)),
      build:lifeInheritedTrait(parent,mate,"build",
        ["delgada","atlética","robusta","compacta","esbelta"])
    };
  }
  if(hu.fun===undefined) hu.fun=rand(15,55);
  if(hu.affection===undefined) hu.affection=rand(15,55);
  if(hu.purpose===undefined) hu.purpose=rand(20,60);
  if(hu.safetyNeed===undefined) hu.safetyNeed=rand(5,35);
  if(hu.health===undefined) hu.health=clamp((hu.energy||75)+rand(-8,12),25,100);
  if(hu.happiness===undefined) hu.happiness=rand(45,78);
  if(hu.wealth===undefined){
    hu.wealth=parent?rand(0,35):Math.round(rand(25,420)*(0.55+hu.personality.ambicioso));
  }
  if(hu.education===undefined){
    hu.education=clamp((hu.age<12?hu.age*2.2:18+hu.genes.intel*22)+rand(-6,10),0,100);
  }
  if(hu.reputation===undefined) hu.reputation=rand(35,65);
  if(!hu.relationships||typeof hu.relationships!=="object") hu.relationships={};
  if(!Array.isArray(hu.memories)) hu.memories=[];
  if(!Array.isArray(hu.knownAncestors)){
    hu.knownAncestors=[];
    [parent,mate].forEach(function(p){
      if(!p) return;
      (p.knownAncestors||[]).forEach(function(name){
        if(hu.knownAncestors.indexOf(name)<0) hu.knownAncestors.push(name);
      });
      var full=lifeFullName(p);
      if(hu.knownAncestors.indexOf(full)<0) hu.knownAncestors.push(full);
    });
    hu.knownAncestors=hu.knownAncestors.slice(-14);
  }
  if(hu.familyBusiness===undefined) hu.familyBusiness=null;
  if(!hu.job){
    hu.job={role:hu.role||"recolector",sinceYear:lifeNowYear(),
      skill:clamp(12+(hu.level||1)*7+rand(0,14),0,100),
      employed:hu.age>=14&&hu.role!=="colono",workplace:null,income:0,
      unemployedSince:null,changes:0};
  }
  if(hu.birthYear===undefined) hu.birthYear=Math.max(1,lifeNowYear()-Math.floor(hu.age||0));
  if(hu.residence===undefined) hu.residence=null;
  if(hu.workLat===undefined) hu.workLat=null;
  if(hu.workLon===undefined) hu.workLon=null;
  hu._lifeIdentityReady=true;
  if(!hu.memories.length){
    lifeRemember(hu,parent?"nacimiento":"origen",
      parent?"Nació en la familia "+hu.surname+".":
        "Su historia conocida empieza en este mundo.",2);
  }
  return hu;
}
function ensureAllLifeIdentities(){
  humans.forEach(function(hu){ ensureLifeIdentity(hu); });
}
function lifeSpouse(hu){
  ensureLifeIdentity(hu);
  return hu.spouseId?lifeById(hu.spouseId):null;
}
function lifePartner(hu){
  ensureLifeIdentity(hu);
  return lifeSpouse(hu)||(hu.partnerId?lifeById(hu.partnerId):null);
}
function lifeChildren(hu){
  ensureLifeIdentity(hu);
  return hu.childrenIds.map(lifeById).filter(Boolean);
}
function lifeParents(hu){
  ensureLifeIdentity(hu);
  return hu.parentIds.map(lifeById).filter(Boolean);
}
function lifeYoungChildren(hu){
  return lifeChildren(hu).filter(function(child){ return child.age<14; });
}
function lifeAreRelatives(a,b){
  if(!a||!b||a.id===b.id) return true;
  ensureLifeIdentity(a); ensureLifeIdentity(b);
  if(a.parentIds.indexOf(b.id)>=0||b.parentIds.indexOf(a.id)>=0) return true;
  if(a.childrenIds.indexOf(b.id)>=0||b.childrenIds.indexOf(a.id)>=0) return true;
  return a.parentIds.some(function(id){ return b.parentIds.indexOf(id)>=0; });
}
function lifeRelation(hu,other){
  ensureLifeIdentity(hu);
  var key=String(other.id);
  if(!hu.relationships[key]){
    hu.relationships[key]={affinity:rand(-4,14),trust:rand(8,30),romance:0,
      knownYears:0,lastYear:lifeNowYear()};
  }
  return hu.relationships[key];
}
function lifeRelate(a,b,affinity,romance,trust){
  if(!a||!b||a.id===b.id) return null;
  var ab=lifeRelation(a,b), ba=lifeRelation(b,a);
  ab.affinity=clamp(ab.affinity+(affinity||0),-100,100);
  ba.affinity=clamp(ba.affinity+(affinity||0)*rand(0.75,1.1),-100,100);
  ab.romance=clamp(ab.romance+(romance||0),0,100);
  ba.romance=clamp(ba.romance+(romance||0)*rand(0.8,1.08),0,100);
  ab.trust=clamp(ab.trust+(trust||0),0,100);
  ba.trust=clamp(ba.trust+(trust||0)*rand(0.8,1.05),0,100);
  ab.lastYear=ba.lastYear=lifeNowYear();
  return ab;
}
function lifeCompatibility(a,b){
  ensureLifeIdentity(a); ensureLifeIdentity(b);
  var pa=a.personality,pb=b.personality;
  var score=52;
  score+=18-Math.abs(pa.sociable-pb.sociable)*22;
  score+=14-Math.abs(pa.paciente-pb.paciente)*16;
  score+=12-Math.abs(pa.ambicioso-pb.ambicioso)*14;
  score+=(pa.generoso+pb.generoso)*9;
  score-=(pa.agresivo+pb.agresivo)*8;
  score-=Math.min(24,Math.abs(a.age-b.age)*0.16);
  if(a.tribe===b.tribe) score+=8;
  if(a.surname===b.surname&&!lifeAreRelatives(a,b)) score-=6;
  return clamp(score,0,100);
}
function lifeCourtshipCandidate(hu){
  ensureLifeIdentity(hu);
  var best=null,bestScore=-Infinity;
  humans.forEach(function(other){
    if(other.id===hu.id||other.age<16||other.age>230) return;
    ensureLifeIdentity(other);
    if(other.spouseId||lifeAreRelatives(hu,other)) return;
    var dist=angDist(hu.lat,hu.lon,other.lat,other.lon);
    if(dist>0.85) return;
    var rel=lifeRelation(hu,other);
    var score=lifeCompatibility(hu,other)+rel.affinity*0.45+rel.romance*0.8-dist*38;
    if(other.tribe!==hu.tribe) score-=10;
    if(score>bestScore){ bestScore=score; best=other; }
  });
  return best;
}
function lifeMarry(a,b,reason){
  if(!a||!b||a.id===b.id) return false;
  ensureLifeIdentity(a); ensureLifeIdentity(b);
  if(a.spouseId===b.id&&b.spouseId===a.id) return true;
  if(a.spouseId||b.spouseId) return false;
  a.spouseId=b.id; b.spouseId=a.id;
  a.partnerId=b.id; b.partnerId=a.id;
  a.maritalStatus="casado/a"; b.maritalStatus="casado/a";
  var household=a.householdId||b.householdId;
  a.householdId=household; b.householdId=household;
  a.homeLat=b.homeLat=(a.homeLat+b.homeLat)/2;
  a.homeLon=b.homeLon=wrapLon(a.homeLon+lonDiff(b.homeLon,a.homeLon)/2);
  lifeRelate(a,b,18,18,22);
  lifeRemember(a,"matrimonio","Se casó con "+lifeFullName(b)+".",5);
  lifeRemember(b,"matrimonio","Se casó con "+lifeFullName(a)+".",5);
  if(a.isFirst||b.isFirst||a.familyBusiness||b.familyBusiness||Math.random()<0.16){
    logEvent(lifeFullName(a)+" y "+lifeFullName(b)+" se casan"+
      (reason?" "+reason:"")+". Dos historias empiezan a caminar juntas.");
  }
  return true;
}
function lifeRegisterBirth(baby,parent,mate){
  if(!baby||!parent) return baby;
  ensureLifeIdentity(parent);
  if(mate) ensureLifeIdentity(mate);
  ensureLifeIdentity(baby,parent,mate);
  [parent,mate].forEach(function(p){
    if(!p) return;
    if(p.childrenIds.indexOf(baby.id)<0) p.childrenIds.push(baby.id);
    lifeRelate(p,baby,55,0,70);
    lifeRemember(p,"hijo","Nació su hijo/a "+lifeFullName(baby)+".",5);
  });
  if(mate){
    parent.partnerId=mate.id; mate.partnerId=parent.id;
    if(parent.maritalStatus==="soltero/a") parent.maritalStatus="en pareja";
    if(mate.maritalStatus==="soltero/a") mate.maritalStatus="en pareja";
    var rel=lifeRelate(parent,mate,10,8,12);
    if(rel.romance>48||parent.childrenIds.length>=2) lifeMarry(parent,mate,"y forma una familia");
  }
  baby.homeLat=parent.homeLat; baby.homeLon=parent.homeLon;
  baby.householdId=parent.householdId;
  return baby;
}
function lifeMaybeFoundBusiness(hu){
  ensureLifeIdentity(hu);
  if(hu.familyBusiness||hu.age<18||hu.wealth<180||hu.job.skill<38) return null;
  var types={
    comerciante:"tienda familiar",herrero:"forja familiar",
    agricultor:"granja familiar",constructor:"taller de construcción",
    pescador:"barca y puesto de pescado",minero:"mina familiar",
    medico:"consulta familiar",maestro:"escuela familiar",
    ingeniero:"taller de ingeniería",sanador:"casa de remedios"
  };
  if(!types[hu.role]||Math.random()>0.025+hu.personality.ambicioso*0.035) return null;
  hu.familyBusiness={
    name:"Casa "+hu.surname,type:types[hu.role],level:1,
    value:Math.round(hu.wealth*0.55),foundedYear:lifeNowYear(),
    founder:lifeFullName(hu),generations:1
  };
  hu.wealth*=0.55;
  lifeRemember(hu,"negocio","Fundó "+hu.familyBusiness.name+", su "+hu.familyBusiness.type+".",5);
  if(hu.isFirst||Math.random()<0.35){
    logEvent(lifeFullName(hu)+" funda "+hu.familyBusiness.name+
      ", una "+hu.familyBusiness.type+" que podrá heredar su familia.");
  }
  return hu.familyBusiness;
}
function lifeOnWork(hu,amount,kind){
  if(!hu) return;
  ensureLifeIdentity(hu);
  var prof=lifeProfession(hu);
  var gain=Math.max(0,amount||0)*prof.income*(0.65+hu.job.skill/90);
  hu.wealth=clamp(hu.wealth+gain,0,100000);
  hu.job.skill=clamp(hu.job.skill+0.08+gain*0.01,0,100);
  hu.purpose=Math.max(0,hu.purpose-2.5);
  if(hu.familyBusiness){
    hu.familyBusiness.value+=gain*1.8;
    if(hu.familyBusiness.value>900*hu.familyBusiness.level){
      hu.familyBusiness.level++;
      lifeRemember(hu,"negocio",hu.familyBusiness.name+" creció hasta el nivel "+
        hu.familyBusiness.level+".",4);
    }
  }else lifeMaybeFoundBusiness(hu);
}
function lifeArchivePerson(hu,cause){
  ensureLifeIdentity(hu);
  var spouse=lifeSpouse(hu);
  var entry={
    id:hu.id,name:lifeFullName(hu),surname:hu.surname,sex:hu.sex,
    birthYear:hu.birthYear,deathYear:lifeNowYear(),age:Math.floor(hu.age),
    generation:hu.gen,role:hu.role,profession:lifeProfession(hu).label,
    tribe:hu.tribe,residence:hu.residence,householdId:hu.householdId,
    spouse:spouse?lifeFullName(spouse):null,
    parents:hu.parentNames.slice(),
    children:lifeChildren(hu).map(lifeFullName),
    wealth:Math.round(hu.wealth),education:Math.round(hu.education),
    business:hu.familyBusiness?hu.familyBusiness.name:null,
    cause:cause||"el paso del tiempo",
    memories:hu.memories.slice(-6).map(function(m){ return m.text; })
  };
  lifeArchive.push(entry);
  if(lifeArchive.length>320) lifeArchive.splice(0,lifeArchive.length-320);
  return entry;
}
function lifeOnDeath(hu,cause){
  if(!hu||hu.isFirst||hu._lifeDeathHandled) return null; /* El Primero no muere */
  ensureLifeIdentity(hu);
  hu._lifeDeathHandled=true;
  var entry=lifeArchivePerson(hu,cause);
  var spouse=lifeSpouse(hu);
  var children=lifeChildren(hu);
  var adultChildren=children.filter(function(c){ return c.age>=14; })
    .sort(function(a,b){ return b.age-a.age; });
  var heir=spouse||adultChildren[0]||children[0]||null;
  if(spouse){
    spouse.spouseId=null; spouse.partnerId=null;
    spouse.maritalStatus="viudo/a";
    spouse.affection=clamp(spouse.affection+45,0,100);
    spouse.happiness=clamp(spouse.happiness-22,0,100);
    lifeRemember(spouse,"duelo","Perdió a su pareja, "+lifeFullName(hu)+".",6);
  }
  children.forEach(function(child){
    child.affection=clamp(child.affection+30,0,100);
    child.happiness=clamp(child.happiness-14,0,100);
    lifeRemember(child,"duelo","Murió su progenitor/a "+lifeFullName(hu)+
      "; su historia sigue en la familia "+child.surname+".",6);
    if(child.knownAncestors.indexOf(lifeFullName(hu))<0)
      child.knownAncestors.push(lifeFullName(hu));
  });
  if(heir){
    var inherited=hu.wealth*0.82;
    heir.wealth=clamp(heir.wealth+inherited,0,100000);
    heir.homeLat=hu.homeLat; heir.homeLon=hu.homeLon;
    heir.householdId=hu.householdId;
    if(hu.familyBusiness&&!heir.familyBusiness){
      heir.familyBusiness=hu.familyBusiness;
      heir.familyBusiness.generations=(heir.familyBusiness.generations||1)+1;
      lifeRemember(heir,"herencia","Heredó "+heir.familyBusiness.name+
        " de "+lifeFullName(hu)+".",6);
      logEvent(lifeFullName(heir)+" hereda "+heir.familyBusiness.name+
        " y mantiene viva la obra de "+lifeFullName(hu)+".");
    }else if(inherited>160){
      lifeRemember(heir,"herencia","Heredó "+fmt(inherited)+
        " monedas y el hogar de "+lifeFullName(hu)+".",5);
    }
  }
  if(hu.isFirst||hu.age>180||hu.wealth>650||hu.familyBusiness||children.length>=3){
    logEvent(lifeFullName(hu)+", "+lifeProfession(hu).label.toLowerCase()+
      " de la generación "+hu.gen+", muere a los "+Math.floor(hu.age)+
      " años. Deja "+children.length+" hijo(s)"+
      (heir?", y su historia pasa a "+lifeFullName(heir):"")+".","major");
  }
  return entry;
}
function lifeUtilityScores(hu){
  ensureLifeIdentity(hu);
  var city=typeof humanHomeCity==="function"?humanHomeCity(hu):null;
  var tribe=tribes[hu.tribe];
  var hour=localHour(hu.lon);
  var young=lifeYoungChildren(hu).length;
  var spouse=lifeSpouse(hu);
  var p=hu.personality;
  var war=tribe&&tribe.atWar&&tribe.atWar.length>0;
  var storm=typeof storms!=="undefined"&&storms.some(function(s){
    return angDist(hu.lat,hu.lon,s.lat,s.lon)<0.22;
  });
  var scores=[];
  function add(action,label,score,reason){
    scores.push({action:action,label:label,score:Math.round(score),reason:reason});
  }
  add("eat","buscar comida",hu.hunger*1.38+(hu.wealth<25?14:0)+
    (hour>6.5&&hour<8.5?16:0)+(hour>12&&hour<14?16:0),
    "su hambre está en "+Math.round(hu.hunger)+"/100");
  add("drink","buscar agua",hu.thirst*1.28,"su sed está en "+Math.round(hu.thirst)+"/100");
  add("rest","descansar",hu.rest*1.16+((hour>=21.4||hour<5)?58:0)+
    (hu.age>240?14:0),"su cansancio está en "+Math.round(hu.rest)+"/100");
  add("heal","buscar atención médica",(100-hu.health)*1.15+
    Math.max(0,55-hu.energy)*0.7,"su salud está en "+Math.round(hu.health)+"/100");
  add("safety","ponerse a salvo",hu.safetyNeed+(war?34:0)+(storm?42:0)+
    (1-p.agresivo)*10,"percibe inseguridad a su alrededor");
  add("family","estar con su familia",hu.affection*0.82+young*34+
    (spouse?16:0)+(hour>18&&hour<21.6?24:0),
    young?"tiene "+young+" hijo(s) pequeño(s) que cuidar":"extraña a los suyos");
  add("social","socializar",hu.social*(0.55+p.sociable*0.75)-p.timido*12,
    "necesita compañía y conversación");
  if(hu.age>=16&&hu.age<230&&!spouse){
    add("romance","conocer a alguien",hu.affection*0.48+hu.social*0.28+
      p.sociable*18-young*8,"quiere formar un vínculo propio");
  }
  if(hu.age>=14){
    if(hu.job.employed){
      add("work","trabajar de "+lifeProfession(hu).label.toLowerCase(),
        34+hu.purpose*0.55+p.trabajador*34+p.ambicioso*18+
        (hu.wealth<90?28:hu.wealth<260?12:0)+
        (hour>=7&&hour<18?20:-28)-(hu.health<42?30:0)-(hu.hunger>72?34:0)-(hu.rest>78?28:0),
        hu.wealth<90?"necesita ingresos":"su oficio le da propósito e ingresos");
    }else{
      add("seekWork","buscar trabajo",72+p.trabajador*25+
        (hu.wealth<120?28:0),"está sin empleo y necesita ingresos");
    }
  }
  add("learn","aprender",Math.max(0,78-hu.education)*0.62+p.curioso*34+
    (hu.age<18?42:0)+(city&&city.tech>24?12:0),
    hu.age<18?"está en edad de aprender":"quiere saber más");
  add("play","jugar y despejarse",hu.fun*0.9+(hu.age<14?38:0)+
    (1-p.trabajador)*12,"necesita diversión");
  if(hu.carry>=2.2) add("return","llevar provisiones a casa",88,
    "carga provisiones para su hogar");
  if(hu.age>=16&&city&&(city.food<0.32||city.happiness<0.38)&&p.curioso>0.55){
    add("migrate","buscar una vida mejor",48+p.curioso*28+
      (0.45-city.food)*45,"en su ciudad escasean comida u oportunidades");
  }
  scores.sort(function(a,b){ return b.score-a.score; });
  return scores;
}
function lifeRecordDecision(hu,scores){
  hu.lifeDecision={
    action:scores[0].action,label:scores[0].label,score:scores[0].score,
    reason:scores[0].reason,year:lifeNowYear(),
    alternatives:scores.slice(1,4).map(function(s){
      return s.label+" ("+s.score+")";
    })
  };
  return scores[0];
}
function lifeApplyDecision(hu){
  ensureLifeIdentity(hu);
  var scores=lifeUtilityScores(hu);
  var choiceMade=lifeRecordDecision(hu,scores);
  var action=choiceMade.action;
  var city=typeof humanHomeCity==="function"?humanHomeCity(hu):null;
  var home={lat:hu.homeLat,lon:hu.homeLon};

  if(action==="work") return false; /* el oficio concreto lo resuelve mv-05 */
  if(action==="eat"){
    if(hu.hunger<42) return false;
    if(hu.carry>0) setTask(hu,"eat","comiendo lo que guardó para su familia",null);
    else if(city&&city.stores>4) setTask(hu,"eatCity","yendo a comer a "+city.name,city);
    else{
      var fs=foodSpot(hu);
      setTask(hu,"gather","buscando comida para sí y su hogar",fs||home);
    }
    return true;
  }
  if(action==="drink"){
    if(hu.thirst<42) return false;
    var ws=waterSpot(hu);
    if(ws){ setTask(hu,"drink","yendo por agua",ws); return true; }
    return false;
  }
  if(action==="rest"){
    var hour=localHour(hu.lon);
    if(hu.rest<48&&hour>=5&&hour<21.4) return false;
    setTask(hu,"rest",hu.age>240?"descansando en casa, ya en su vejez":
      "durmiendo en casa hasta recuperar fuerzas",home);
    return true;
  }
  if(action==="heal"){
    if(hu.health>72&&hu.energy>42) return false;
    var healer=nearestHuman(hu.lat,hu.lon,0.85,function(o){
      return o.id!==hu.id&&(o.role==="medico"||o.role==="sanador")&&o.age>=14;
    });
    if(healer){
      setTask(hu,"healSelf","buscando a "+healer.ent.name+" porque se siente mal",healer.ent);
      hu.targetId=healer.ent.id;
    }else setTask(hu,"healSelf",city?"yendo a atenderse a "+city.name:
      "descansando y cuidándose en casa",city||home);
    return true;
  }
  if(action==="safety"){
    if(choiceMade.score<58) return false;
    setTask(hu,"flee","refugiándose con los suyos hasta sentirse a salvo",city||home);
    return true;
  }
  if(action==="family"){
    if(choiceMade.score<42) return false;
    var young=lifeYoungChildren(hu)[0];
    var spouse=lifeSpouse(hu);
    var kin=young||spouse||lifeChildren(hu)[0]||lifeParents(hu)[0];
    if(kin){
      setTask(hu,"family",young?"cuidando y enseñando a "+young.name:
        "pasando tiempo con "+kin.name,kin);
      hu.targetId=kin.id;
    }else setTask(hu,"family","volviendo a su hogar y a sus recuerdos",home);
    return true;
  }
  if(action==="social"){
    if(choiceMade.score<40) return false;
    var friend=null,friendScore=-Infinity;
    humans.forEach(function(other){
      if(other.id===hu.id||other.age<10) return;
      var d=angDist(hu.lat,hu.lon,other.lat,other.lon);
      if(d>0.55) return;
      var rel=lifeRelation(hu,other);
      var score=rel.affinity+rel.trust*0.4-d*55;
      if(score>friendScore){ friendScore=score; friend=other; }
    });
    if(friend){
      setTask(hu,"social","conversando con "+friend.name+" y poniéndose al día",friend);
      hu.targetId=friend.id;
    }else setTask(hu,"social","reuniéndose con su gente en casa",home);
    return true;
  }
  if(action==="romance"){
    if(choiceMade.score<38) return false;
    var spouse2=lifeSpouse(hu);
    if(spouse2){
      setTask(hu,"family","buscando a su pareja, "+spouse2.name,spouse2);
      hu.targetId=spouse2.id;
      return true;
    }
    var candidate=hu.partnerId?lifeById(hu.partnerId):lifeCourtshipCandidate(hu);
    if(!candidate||candidate.spouseId||lifeAreRelatives(hu,candidate)) return false;
    var rel2=lifeRelation(hu,candidate);
    if(rel2.romance>=58&&hu.breedCd<=0&&humans.length<150){
      setTask(hu,"partner","buscando a "+candidate.name+", su pareja",candidate);
    }else{
      setTask(hu,"court","conociendo mejor a "+candidate.name,candidate);
    }
    hu.targetId=candidate.id;
    return true;
  }
  if(action==="seekWork"){
    setTask(hu,"seekWork",city?"buscando trabajo en "+city.name:
      "buscando una oportunidad para trabajar",city||home);
    return true;
  }
  if(action==="learn"){
    if(choiceMade.score<38) return false;
    var teacher=nearestHuman(hu.lat,hu.lon,0.7,function(o){
      return o.id!==hu.id&&o.age>=14&&(o.role==="maestro"||o.role==="sabio"||
        hu.parentIds.indexOf(o.id)>=0);
    });
    if(teacher){
      setTask(hu,"learn",hu.age<14?"aprendiendo con "+teacher.ent.name:
        "estudiando con "+teacher.ent.name,teacher.ent);
      hu.targetId=teacher.ent.id;
    }else setTask(hu,"learn",city?"aprendiendo en "+city.name:
      "observando el mundo y aprendiendo de él",city||home);
    return true;
  }
  if(action==="play"){
    if(choiceMade.score<38) return false;
    setTask(hu,"play",hu.age<14?"jugando cerca de casa con otros niños":
      "despejándose y disfrutando un rato",home);
    return true;
  }
  if(action==="return"){
    setTask(hu,"return","llevando provisiones a su familia",city||home);
    return true;
  }
  if(action==="migrate"){
    if(choiceMade.score<72||hu.settler) return false;
    var spot=typeof findSettleSpot==="function"?findSettleSpot(hu.lat,hu.lon):null;
    if(!spot) return false;
    hu.settler=true; hu.role="colono"; hu.job.employed=false;
    hu.targetLat=spot.lat; hu.targetLon=spot.lon;
    lifeRemember(hu,"migración","Dejó su hogar buscando una vida mejor.",4);
    logEvent(lifeFullName(hu)+" deja su hogar buscando una vida mejor en tierras nuevas.");
    setTask(hu,"settle","viajando a fundar un nuevo hogar",spot);
    return true;
  }
  return false;
}
function lifeSyncJob(hu,city){
  ensureLifeIdentity(hu);
  if(hu.job.role!==hu.role){
    hu.job.role=hu.role;
    hu.job.sinceYear=lifeNowYear();
    hu.job.skill=clamp(hu.job.skill*0.55+12,0,100);
    hu.job.changes++;
    if(hu.age>=14) lifeRemember(hu,"trabajo","Cambió de oficio a "+
      lifeProfession(hu).label.toLowerCase()+".",3);
  }
  hu.job.workplace=city?city.name:hu.residence;
  hu.job.income=hu.job.employed?lifeProfession(hu).income*
    (0.55+hu.job.skill/75)*(city?0.65+(city.prosperity||0.45):1):0;
  if(hu.age<14){ hu.job.employed=false; return; }
  if(hu.role==="colono"){ hu.job.employed=false; return; }
  if(hu.job.employed&&Math.random()<0.0016+(city&&city.happiness<0.35?0.004:0)){
    hu.job.employed=false;
    hu.job.unemployedSince=lifeNowYear();
    hu.happiness=clamp(hu.happiness-10,0,100);
    lifeRemember(hu,"trabajo","Perdió su trabajo de "+
      lifeProfession(hu).label.toLowerCase()+" y tendrá que buscar otro.",4);
  }
}
function lifeInteractNearby(hu,dt){
  var nearest=null,nearestD=0.16;
  humans.forEach(function(other){
    if(other.id===hu.id) return;
    var d=angDist(hu.lat,hu.lon,other.lat,other.lon);
    if(d<nearestD){ nearestD=d; nearest=other; }
  });
  if(!nearest) return;
  ensureLifeIdentity(nearest);
  var compat=lifeCompatibility(hu,nearest);
  var socialTask=hu.task==="social"||hu.task==="family"||hu.task==="court"||hu.task==="play";
  var affinity=(compat-52)*0.012*dt+(socialTask?0.55*dt:0.08*dt);
  var romance=0;
  if(hu.age>=16&&nearest.age>=16&&!hu.spouseId&&!nearest.spouseId&&
     !lifeAreRelatives(hu,nearest)){
    romance=Math.max(0,(compat-48))*0.010*dt+(hu.task==="court"&&hu.targetId===nearest.id?1.5*dt:0);
  }
  var rel=lifeRelate(hu,nearest,affinity,romance,0.16*dt);
  rel.knownYears+=(dt/42);
  if(socialTask){
    hu.social=Math.max(0,hu.social-dt*1.4);
    hu.affection=Math.max(0,hu.affection-dt*0.8);
    if(rel.affinity>58&&Math.random()<dt*0.004){
      lifeRemember(hu,"amistad","Su amistad con "+lifeFullName(nearest)+
        " se volvió parte importante de su vida.",3);
    }
  }
  if(romance>0&&rel.romance>42&&!hu.partnerId&&!nearest.partnerId){
    hu.partnerId=nearest.id; nearest.partnerId=hu.id;
    hu.maritalStatus="en pareja"; nearest.maritalStatus="en pareja";
    lifeRemember(hu,"amor","Empezó una relación con "+lifeFullName(nearest)+".",4);
    lifeRemember(nearest,"amor","Empezó una relación con "+lifeFullName(hu)+".",4);
  }
  if(hu.partnerId===nearest.id&&rel.romance>62&&hu.age>=18&&nearest.age>=18){
    lifeMarry(hu,nearest,"tras conocerse y elegirse");
  }
}
function lifeUpdatePerson(hu,dt){
  ensureLifeIdentity(hu);
  var city=typeof humanHomeCity==="function"?humanHomeCity(hu):null;
  hu.residence=city?city.name:(tribes[hu.tribe]?"tierras de los "+tribes[hu.tribe].name:"sin asentamiento");
  lifeSyncJob(hu,city);

  hu.fun=clamp(hu.fun+dt*(hu.task==="play"?-5.5:0.55),0,100);
  hu.affection=clamp(hu.affection+dt*((hu.task==="family"||hu.task==="court")?-4.2:
    lifeYoungChildren(hu).length?0.72:0.42),0,100);
  hu.purpose=clamp(hu.purpose+dt*(hu.job.employed&&hu.task!=="rest"?-0.35:0.62),0,100);
  var tribe=tribes[hu.tribe];
  var danger=(tribe&&tribe.atWar.length?1.15:0)+
    (typeof storms!=="undefined"&&storms.some(function(s){
      return angDist(hu.lat,hu.lon,s.lat,s.lon)<0.2;})?1.5:0);
  hu.safetyNeed=clamp(hu.safetyNeed+dt*(danger?2.2:-0.65),0,100);

  var hospital=city&&city.structures&&city.structures.indexOf("hospital")>=0;
  var healthTarget=clamp(hu.energy*0.72+(100-hu.hunger)*0.18+
    (hospital?10:0)-(hu.age>240?(hu.age-240)*0.12:0)-
    (typeof activeEvent!=="undefined"&&activeEvent&&activeEvent.id==="pandemia"?18:0),5,100);
  hu.health=clamp(hu.health+(healthTarget-hu.health)*Math.min(1,dt*0.08),0,100);
  if(hu.task==="healSelf") hu.health=clamp(hu.health+dt*1.8,0,100);

  var familyBonus=lifeSpouse(hu)?8:0;
  var happinessTarget=clamp(58-familyBonus*0+
    (100-hu.hunger)*0.12+(100-hu.rest)*0.08+(100-hu.social)*0.08+
    (100-hu.affection)*0.08+(100-hu.fun)*0.06+hu.health*0.16+
    Math.min(16,hu.wealth*0.025)+(city?(city.happiness-0.6)*24:0)+
    familyBonus-(hu.job.employed?0:13)-(tribe&&tribe.atWar.length?13:0),3,100);
  hu.happiness=clamp(hu.happiness+(happinessTarget-hu.happiness)*Math.min(1,dt*0.07),0,100);

  if(hu.age>=14&&hu.job.employed){
    var working=["farm","build","gather","hunt","mine","forge","trade",
      "research","patrol","heal","govern","explore"].indexOf(hu.task)>=0;
    if(working){
      hu.job.skill=clamp(hu.job.skill+dt*0.045*(0.6+hu.personality.trabajador),0,100);
      hu.wealth=clamp(hu.wealth+dt*hu.job.income*0.16,0,100000);
    }
  }
  var expenses=dt*(0.025+lifeYoungChildren(hu).length*0.018+
    (city?0.018+(city.tech||0)*0.00025:0));
  hu.wealth=clamp(hu.wealth-expenses,0,100000);
  if(hu.task==="learn"||hu.task==="research"||hu.role==="maestro"||hu.role==="sabio"){
    hu.education=clamp(hu.education+dt*0.075*(0.55+hu.genes.intel),0,100);
  }
  if(hu.familyBusiness){
    hu.familyBusiness.value+=dt*(0.35+hu.familyBusiness.level*0.22)*
      (city?0.6+(city.prosperity||0.45):0.8);
    hu.wealth=clamp(hu.wealth+dt*hu.familyBusiness.level*0.035,0,100000);
  }else if(Math.random()<dt*0.01) lifeMaybeFoundBusiness(hu);

  /* Hitos de vida que quedan en su memoria */
  var stage=lifeStage(hu);
  if(hu._lifeStage&&hu._lifeStage!==stage){
    var texts={
      "niñez":"Empezó a aprender y jugar con más independencia.",
      "adolescencia":"Entró en la adolescencia y empezó a buscar su lugar.",
      "adultez":"Se volvió adulto/a y asumió su propio camino.",
      "vejez":"Llegó a la vejez; su experiencia empezó a guiar a otros.",
      "ancianidad":"Se convirtió en una memoria viva de su pueblo."
    };
    if(texts[stage]) lifeRemember(hu,"etapa",texts[stage],4);
    if(stage==="adultez"&&hu.job.skill<20) hu.job.skill=20;
  }
  hu._lifeStage=stage;
  /* Memoria social acotada: conserva familia, pareja y vínculos fuertes
     para que la partida guardada no crezca sin límite. */
  var relKeys=Object.keys(hu.relationships);
  if(relKeys.length>30){
    relKeys.sort(function(a,b){
      var ra=hu.relationships[a],rb=hu.relationships[b];
      var keepA=(Number(a)===hu.spouseId||hu.parentIds.indexOf(Number(a))>=0||
        hu.childrenIds.indexOf(Number(a))>=0)?1000:0;
      var keepB=(Number(b)===hu.spouseId||hu.parentIds.indexOf(Number(b))>=0||
        hu.childrenIds.indexOf(Number(b))>=0)?1000:0;
      return (keepA+ra.affinity+ra.romance+ra.trust)-
             (keepB+rb.affinity+rb.romance+rb.trust);
    });
    relKeys.slice(0,relKeys.length-30).forEach(function(key){
      delete hu.relationships[key];
    });
  }
  lifeInteractNearby(hu,dt);
}
function lifeCivilizationEffects(dt){
  cities.forEach(function(city){
    var people=humans.filter(function(hu){
      return hu.tribe===city.tribe&&angDist(hu.lat,hu.lon,city.lat,city.lon)<0.48;
    });
    if(!people.length) return;
    people.forEach(function(hu){ ensureLifeIdentity(hu); });
    function share(roles){
      return people.filter(function(hu){ return roles.indexOf(hu.role)>=0&&hu.job.employed; }).length/people.length;
    }
    var foodWorkers=share(["agricultor","recolector","pescador","cazador"]);
    var builders=share(["constructor","ingeniero","herrero"]);
    var teachers=share(["maestro","sabio"]);
    var medics=share(["medico","sanador"]);
    var security=share(["policia","militar","guerrero","bombero"]);
    var thieves=share(["ladron"]);
    var traders=share(["comerciante"]);
    var avgHappiness=people.reduce(function(s,hu){return s+hu.happiness;},0)/people.length/100;
    var avgEducation=people.reduce(function(s,hu){return s+hu.education;},0)/people.length/100;
    var employment=people.filter(function(hu){return hu.age<14||hu.job.employed;}).length/people.length;
    city.food=clamp(city.food+dt*(foodWorkers*0.010-0.0018),0,1.4);
    city.happiness=clamp(city.happiness+dt*((avgHappiness-0.58)*0.010+
      (employment-0.72)*0.006+security*0.002-
      Math.max(0,thieves-security*0.7)*0.012),0.05,1);
    city.tech=clamp(city.tech+dt*(teachers*0.018+avgEducation*0.010+builders*0.006),0,100);
    city.infra=clamp((city.infra||0.55)+dt*(builders*0.006-0.0006),0.12,1);
    city.stores=Math.max(0,(city.stores||0)+dt*(foodWorkers*1.4+traders*1.1-
      Math.max(0,thieves-security*0.7)*0.9));
    var nation=tribes[city.tribe];
    if(nation){
      nation.treasury=(nation.treasury||0)+dt*(traders*2.2+builders*0.8+
        people.reduce(function(s,hu){return s+Math.min(2,hu.wealth*0.0015);},0));
      nation.stability=clamp((nation.stability||0.7)+dt*
        ((avgHappiness-0.58)*0.006+security*0.003-(1-employment)*0.004-
        Math.max(0,thieves-security*0.7)*0.010),0.03,1);
    }
    if(medics>0.04&&typeof activeEvent!=="undefined"&&activeEvent&&
       activeEvent.id==="pandemia"){
      city.pop*=1+dt*0.0015*medics*10;
    }
  });
}
function lifeTick(dt){
  if(!humans.length) return;
  lifeTickAccum+=dt;
  if(lifeTickAccum<0.25) return;
  var sliceDt=lifeTickAccum;
  lifeTickAccum=0;
  var batch=Math.min(humans.length,42);
  var perPersonDt=sliceDt*humans.length/batch;
  for(var n=0;n<batch;n++){
    if(lifeTickCursor>=humans.length) lifeTickCursor=0;
    lifeUpdatePerson(humans[lifeTickCursor++],perPersonDt);
  }
  lifeCivilizationTimer-=sliceDt;
  if(lifeCivilizationTimer<=0){
    lifeCivilizationTimer=4;
    lifeCivilizationEffects(4);
  }
}
function lifeNationSummary(t){
  var people=humans.filter(function(hu){ return hu.tribe===t.id; });
  if(!people.length){
    return {people:0,families:0,children:0,health:0.65,happiness:0.65,
      education:0.4,employment:0.7,wealth:0,businesses:0,elders:0};
  }
  people.forEach(function(hu){ ensureLifeIdentity(hu); });
  var households={};
  people.forEach(function(hu){ households[hu.householdId]=true; });
  function avg(fn){ return people.reduce(function(s,hu){return s+fn(hu);},0)/people.length; }
  var adults=people.filter(function(hu){ return hu.age>=14; });
  return {
    people:people.length,
    families:Object.keys(households).length,
    children:people.filter(function(hu){return hu.age<14;}).length,
    health:avg(function(hu){return hu.health;})/100,
    happiness:avg(function(hu){return hu.happiness;})/100,
    education:avg(function(hu){return hu.education;})/100,
    employment:adults.length?adults.filter(function(hu){return hu.job.employed;}).length/adults.length:1,
    wealth:avg(function(hu){return hu.wealth;}),
    businesses:people.filter(function(hu){return !!hu.familyBusiness;}).length,
    elders:people.filter(function(hu){return hu.age>=240;}).length
  };
}
function lifeNotableFamilies(t,limit){
  var groups={};
  humans.filter(function(hu){ return hu.tribe===t.id; }).forEach(function(hu){
    ensureLifeIdentity(hu);
    var key=hu.householdId+"|"+hu.surname;
    if(!groups[key]) groups[key]={surname:hu.surname,members:[],wealth:0,
      generations:{},business:null,children:0};
    var g=groups[key];
    g.members.push(hu); g.wealth+=hu.wealth; g.generations[hu.gen]=true;
    if(hu.familyBusiness) g.business=hu.familyBusiness.name;
    if(hu.age<14) g.children++;
  });
  return Object.keys(groups).map(function(k){ return groups[k]; })
    .sort(function(a,b){
      return (b.members.length*220+b.wealth+(b.business?500:0))-
             (a.members.length*220+a.wealth+(a.business?500:0));
    }).slice(0,limit||3);
}
function lifeFamilyText(hu){
  ensureLifeIdentity(hu);
  var spouse=lifeSpouse(hu);
  var children=lifeChildren(hu);
  var parents=lifeParents(hu);
  var parts=[];
  parts.push(hu.maritalStatus+(spouse?" con "+lifeFullName(spouse):""));
  parts.push(children.length?children.length+" hijo(s): "+
    children.slice(0,4).map(function(c){return c.name+" ("+Math.floor(c.age)+")";}).join(", "):
    "sin hijos todavía");
  if(hu.parentNames.length) parts.push("hijo/a de "+hu.parentNames.join(" y "));
  else if(parents.length) parts.push("hijo/a de "+parents.map(lifeFullName).join(" y "));
  return parts.join(" · ");
}
function lifeInspectorHTML(hu){
  /* Resumen de selección en dos líneas. La historia completa sigue
     en Naciones y en la Crónica; tocar a alguien no debe tapar el
     planeta con su ficha entera. */
  ensureLifeIdentity(hu);
  var nation=tribes[hu.tribe];
  var city=typeof humanHomeCity==="function"?humanHomeCity(hu):null;
  var place=hu.residence||(city?city.name:"");
  return "<strong>"+lifeEscape(lifeFullName(hu))+"</strong> · "+
    Math.floor(hu.age)+" años · "+lifeEscape(lifeProfession(hu).label)+
    (hu.isFirst?" · <strong>El Primero</strong>":"")+
    "<br>Está "+lifeEscape(hu.state)+
    (place?" · "+lifeEscape(place):nation?" · "+lifeEscape(nation.name):"")+
    " · salud "+Math.round(hu.health)+" · felicidad "+Math.round(hu.happiness);
}
function lifeFeaturedText(hu){
  ensureLifeIdentity(hu);
  var last=hu.memories[hu.memories.length-1];
  return lifeFullName(hu)+", "+Math.floor(hu.age)+" años, "+
    lifeProfession(hu).label.toLowerCase()+" de la familia "+hu.surname+
    ". "+lifeFamilyText(hu)+". Salud "+Math.round(hu.health)+
    "/100, felicidad "+Math.round(hu.happiness)+"/100, riqueza "+
    fmt(hu.wealth)+" monedas."+(last?" Recuerda: "+last.text:"");
}
function lifeTransformIntoDescendant(hu,years){
  var oldName=lifeFullName(hu);
  var oldId=hu.id;
  var spouse=lifeSpouse(hu);
  var business=hu.familyBusiness;
  var wealth=hu.wealth;
  var surname=hu.surname;
  var household=hu.householdId;
  var ancestors=(hu.knownAncestors||[]).concat([oldName]).slice(-14);
  var oldRole=hu.role;
  var oldAppearance=hu.appearance;
  var oldPersonality=hu.personality;
  lifeOnDeath(hu,"el tiempo que vivió sin ser observado");
  hu.id=nextAgentId++;
  hu.name=personName();
  hu.age=rand(18,46);
  hu.gen=(hu.gen||1)+1;
  hu.energy=rand(70,95); hu.hunger=rand(12,42); hu.thirst=rand(8,38);
  hu.rest=rand(8,38); hu.social=rand(10,48);
  hu.fun=rand(15,55); hu.affection=rand(20,60); hu.purpose=rand(25,65);
  hu.safetyNeed=rand(5,35); hu.health=rand(68,96); hu.happiness=rand(48,80);
  hu.surname=surname; hu.householdId=household;
  hu.parentIds=[oldId].concat(spouse?[spouse.id]:[]);
  hu.parentNames=[oldName].concat(spouse?[lifeFullName(spouse)]:[]);
  hu.childrenIds=[]; hu.spouseId=null; hu.partnerId=null;
  hu.maritalStatus="soltero/a"; hu.relationships={};
  hu.knownAncestors=ancestors;
  hu.wealth=clamp(wealth*0.72+rand(10,90),0,100000);
  var businessTaken=business&&humans.some(function(other){
    return other!==hu&&other.familyBusiness===business;
  });
  hu.familyBusiness=businessTaken?null:business;
  if(hu.familyBusiness){
    hu.familyBusiness.generations=(hu.familyBusiness.generations||1)+1;
    hu.familyBusiness.value*=1+Math.min(1.4,years*0.012);
  }
  hu.appearance=null; hu.personality=null;
  hu.genes=inheritGenes(hu.genes,spouse?spouse.genes:null);
  hu.role=Math.random()<0.58?oldRole:pickRole(hu);
  hu.job=null; hu._lifeDeathHandled=false; hu._lifeStage=null;
  hu.birthYear=Math.max(1,lifeNowYear()-Math.floor(hu.age));
  hu.memories=[];
  ensureLifeIdentity(hu);
  /* Hereda rasgos visibles y temperamento, con variación natural. */
  if(oldAppearance&&Math.random()<0.72) hu.appearance.eyeColor=oldAppearance.eyeColor;
  if(oldAppearance&&Math.random()<0.62) hu.appearance.hairColor=oldAppearance.hairColor;
  if(oldPersonality){
    Object.keys(hu.personality).forEach(function(key){
      hu.personality[key]=clamp((hu.personality[key]+oldPersonality[key])/2+rand(-0.08,0.08),0.03,0.98);
    });
  }
  lifeRemember(hu,"ancestro","Descendiente de "+oldName+
    "; su familia "+surname+" sigue viva generaciones después.",6);
  if(hu.familyBusiness){
    lifeRemember(hu,"herencia","Continúa "+hu.familyBusiness.name+
      ", el negocio heredado de su familia.",6);
  }
  hu.task=null; hu.targetLat=null; hu.targetLon=null; hu.decide=rand(0.1,0.7);
  return hu;
}
function lifeAdvanceBackground(years){
  if(!humans.length||years<0.03) return;
  ensureAllLifeIdentities();
  var snapshot=humans.slice();
  snapshot.forEach(function(hu){
    if(humans.indexOf(hu)<0) return;
    if(hu.isFirst){
      if(humans.length<=1&&animals.length===0){
        hu.energy=Math.max(hu.energy,62);
        hu.hunger=Math.min(hu.hunger,42);
        hu.thirst=Math.min(hu.thirst,42);
        return;
      }
      /* Inmortal tambien sin ser observado: años vividos si,
         envejecimiento y muerte no. */
      hu.yearsLived=(hu.yearsLived||0)+years;
      hu.age=Math.min(hu.age||22,34);
      hu.xp=(hu.xp||0)+years*1.6;
      hu.level=clamp(1+Math.floor(hu.xp/60),1,12);
      hu.education=clamp(hu.education+years*0.25,0,100);
      hu.wealth=clamp(hu.wealth+years*hu.job.income*0.7,0,100000);
      hu.health=Math.max(hu.health||90,80);
      if(typeof sustainFirst==="function") sustainFirst(hu);
      return;
    }
    hu.age+=years;
    hu.education=clamp(hu.education+years*(hu.age<18?1.4:0.22),0,100);
    hu.job.skill=clamp(hu.job.skill+years*0.55,0,100);
    if(hu.age>=14&&hu.role!=="colono") hu.job.employed=true;
    hu.wealth=clamp(hu.wealth+years*(hu.job.income*2.1-0.8)+
      (hu.familyBusiness?years*hu.familyBusiness.level*1.4:0),0,100000);
    hu.health=clamp(hu.health-years*(hu.age>240?0.55:0.08)+rand(-4,5),8,100);
    Object.keys(hu.relationships).forEach(function(id){
      hu.relationships[id].knownYears+=years;
    });
    if(years>8&&Math.random()<0.5){
      lifeRemember(hu,"historia","Vivió "+Math.round(years)+
        " años de historia mientras nadie lo observaba.",3);
    }
    var lifespan=380/hu.genes.resilience;
    if(hu.age>lifespan||(hu.health<14&&years>18&&Math.random()<0.55)){
      lifeTransformIntoDescendant(hu,years);
    }
  });
  /* Matrimonios y nacimientos en segundo plano, con cupo prudente. */
  var singles=humans.filter(function(hu){
    return !hu.isFirst&&hu.age>=18&&hu.age<190&&!hu.spouseId;
  });
  for(var i=0;i+1<singles.length&&years>6;i+=2){
    if(Math.random()<Math.min(0.72,years*0.025)){
      var a=singles[i],b=singles[i+1];
      if(!lifeAreRelatives(a,b)){
        lifeRelate(a,b,34,58,36);
        lifeMarry(a,b,"mientras el mundo seguía sin ser observado");
      }
    }
  }
  if(years>12&&humans.length<132){
    var couples=humans.filter(function(hu){
      return hu.spouseId&&hu.age>=18&&hu.age<190&&lifeSpouse(hu);
    });
    var births=Math.min(5,Math.floor(years/16),132-humans.length);
    for(var n=0;n<births&&couples.length;n++){
      var parent=choice(couples);
      var mate=lifeSpouse(parent);
      if(parent&&mate&&typeof spawnHuman==="function"){
        var baby=spawnHuman(parent.lat,parent.lon,parent.tribe,false,parent,mate);
        baby.age=rand(0,Math.min(24,years*0.55));
        baby.size=clamp(0.45+baby.age*0.035,0.45,1.08);
        baby.birthYear=Math.max(1,lifeNowYear()-Math.floor(baby.age));
      }
    }
  }
  /* El Primero nunca sale de esta lista: es inmortal. */
  ensureAllLifeIdentities();
}
function resetLifeArchive(){
  lifeArchive=[];
  lifeFamilySeq=1;
  lifeTickCursor=0;
  lifeTickAccum=0;
  lifeCivilizationTimer=0;
}
function lifeCaptureState(){
  return {archive:lifeArchive,familySeq:lifeFamilySeq};
}
function lifeRestoreState(state){
  lifeArchive=state&&Array.isArray(state.archive)?state.archive:[];
  lifeFamilySeq=state&&state.familySeq?state.familySeq:1;
  lifeTickCursor=0;
  ensureAllLifeIdentities();
}
