/* ============================================================
 * Mundo Vivo 3D · 24 · Oraciones de tus ciudadanos
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20): «cuando hagan oraciones, que
 * no será tan seguido, nos dirán que necesitan exactamente y
 * nosotros decidimos si ayudamos, ya sea escasez, riqueza,
 * curar, traer comida, animales, lluvias, cualquier cosa
 * aleatoria que nos pidan».
 *
 * Reglas del sistema:
 *  - No reza cada ciudadano: solo los buenos (generosos,
 *    pacientes, poco agresivos, con buena reputación) y nunca
 *    los ladrones ni El Primero. Cada uno, como mucho, una
 *    oración cada cuarto de hora de juego.
 *  - No es seguido: una sola oración en pantalla y la
 *    siguiente tarda unos 2-3 minutos reales en llegar. Con
 *    panel, diálogo, cinemática o vista del sistema abiertos,
 *    la oración espera: un solo carril de mensajes.
 *  - Piden algo exacto y verdadero: la necesidad sale de su
 *    estado real (hambre, salud, sed, sequía, pobreza, un
 *    ladrón rondando, la guerra...) y a veces es un antojo
 *    aleatorio (riqueza, fiesta, animales para el corral).
 *    La tarjeta dice qué pasará si ayudas, con números, y
 *    cuánto cuesta en fe. Tú decides: Ayudar o Ahora no.
 *  - Ayudar cumple lo prometido en la simulación (comida en
 *    las reservas, lluvia de verdad, animales domesticados
 *    junto a su casa, curación, paz...) y su gratitud te
 *    devuelve parte de la fe. Negarte enfría un poco su fe.
 *  - Queda memoria: el ciudadano lo recuerda, la Crónica lo
 *    cuenta y Reportes guarda el historial de oraciones.
 *
 * Estado en guideState.prayers (viaja en el guardado, un
 * historial por modo). Se engancha envolviendo tickGuide
 * (mv-02, un latido por segundo) y updateFirstMarker
 * (mv-08, para la señal sobre quien reza).
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

var PRAYER_WAIT_MIN=110,PRAYER_WAIT_MAX=205;   /* entre oraciones: no es seguido */
var PRAYER_FIRST_MIN=28,PRAYER_FIRST_MAX=55;   /* la primera, al poco de tener pueblo */
var PRAYER_EXPIRE=240;                        /* segundos para decidir, sin prisa */
var PRAYER_CITIZEN_CD=900;                    /* el mismo ciudadano no repite en 15 min */
var _prayerUiBound=false;
var _prayerPanelSig="";

function prayerState(){
  ensureGuideState();
  var p=guideState.prayers;
  if(!p||typeof p!=="object") p=guideState.prayers={};
  if(p.nextIn===undefined) p.nextIn=null;
  if(p.pending===undefined) p.pending=null;
  if(!Array.isArray(p.history)) p.history=[];
  ["answered","refused","expired","total"].forEach(function(k){
    if(typeof p[k]!=="number") p[k]=0;
  });
  return p;
}
function prayerEsc(v){
  return String(v===undefined||v===null?"":v)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}
function prayerCostShown(cost){
  var c=(typeof powerFaithCost==="function")?powerFaithCost(cost):cost;
  return Math.max(1,Math.ceil(c));
}
function prayerCityFor(hu){
  var best=null,bestD=0.62;
  cities.forEach(function(c){
    if(c.tribe!==hu.tribe) return;
    var d=angDist(hu.lat,hu.lon,c.lat,c.lon);
    if(d<bestD){ bestD=d; best=c; }
  });
  return best||nearestCity(hu.lat,hu.lon,0.40);
}
function prayerPlace(hu,city){
  if(city) return city.name;
  var t=tribes[hu.tribe];
  return t?"la aldea de los "+t.name:"su aldea";
}
function prayerHousehold(hu){
  ensureLifeIdentity(hu);
  var mates=humans.filter(function(o){
    return o.householdId&&o.householdId===hu.householdId;
  });
  return mates.length?mates:[hu];
}
function prayerGoodness(hu){
  ensureLifeIdentity(hu);
  var p=hu.personality||{};
  return clamp((p.generoso||0.4)*0.42+(p.paciente||0.5)*0.26+
    (1-(p.agresivo||0.4))*0.32+((hu.reputation||50)/100)*0.14,0,1.14);
}
function prayerEligible(hu,now){
  if(!hu||hu.isFirst||hu.kind!=="human") return false;
  if(hu.age<12||hu.role==="ladron"||hu.role==="colono") return false;
  if(hu.energy<6) return false;
  if(hu.prayerAt!==undefined&&now-hu.prayerAt<PRAYER_CITIZEN_CD) return false;
  return prayerGoodness(hu)>=0.62;
}
function prayerFamilyPhrase(hu){
  var partner=(typeof lifePartner==="function")?lifePartner(hu):null;
  var kids=(typeof lifeYoungChildren==="function")?lifeYoungChildren(hu):[];
  if(partner&&kids.length)
    return "para "+partner.name+" y "+(kids.length===1?"nuestro hijo":"nuestros "+kids.length+" hijos");
  if(partner) return "para "+partner.name+" y para mí";
  if(kids.length) return kids.length===1?"para mi hijo":"para mis "+kids.length+" hijos";
  return "para mi casa";
}

/* ---------- Qué puede pedir cada ciudadano ----------
   Cada necesidad nace de un dato real de su vida o de su
   ciudad; la severidad (0-1) manda en el sorteo, así casi
   siempre reza quien de verdad lo necesita, y de vez en
   cuando alguien pide un antojo aleatorio. */
function prayerNeedsFor(hu,shared){
  ensureLifeIdentity(hu);
  var city=prayerCityFor(hu), tribe=tribes[hu.tribe]||null;
  var place=prayerPlace(hu,city);
  var ci=cellAt(hu.lat,hu.lon);
  var w=weatherAt(hu.lat,hu.lon), temp=localTempAt(hu.lat,hu.lon);
  var moistHere=moist[ci];
  var kids=(typeof lifeYoungChildren==="function")?lifeYoungChildren(hu):[];
  var partner=(typeof lifePartner==="function")?lifePartner(hu):null;
  var fam=prayerFamilyPhrase(hu);
  var needs=[];
  function add(type,sev,cost,title,quote,effect,data){
    /* Ayudar cuesta lo que cuesta (los precios no se tocan),
       pero su gratitud devuelve el 45 %: escuchar a tu pueblo
       es una forma justa de ganar fe jugando, no un peaje. */
    needs.push({type:type,sev:clamp(sev,0.05,1),cost:Math.round(cost*1.4),title:title,
      quote:quote,effect:effect,data:data||{}});
  }
  /* Incendio cerca: lo más urgente que puede pedir */
  var fireNear=false;
  for(var fi=0;fi<shared.fires.length;fi++){
    if(angDist(hu.lat,hu.lon,shared.fires[fi].lat,shared.fires[fi].lon)<0.30){
      fireNear=true; break;
    }
  }
  if(fireNear)
    add("incendio",0.98,12,"¡Fuego junto a "+place+"!",
      "«¡El fuego viene hacia nuestras casas en "+place+"! Manda lluvia y apágalo antes de que nos quite todo.»",
      "Lluvia inmediata sobre "+place+": apaga los incendios cercanos y enfría la tierra quemada.");
  /* Escasez de comida */
  var cityHungry=city&&(city.food<0.42||(city.stores||0)<6);
  if(hu.hunger>60||cityHungry){
    var stores=Math.round(rand(34,58));
    add("comida",clamp(Math.max(hu.hunger/100,city?1-city.food:0),0.35,1),8,
      "Escasez en "+place,
      choice([
        "«Llevamos días comiendo poco "+fam+". Trae comida a "+place+", por favor: el granero está casi vacío.»",
        "«Tengo hambre y en casa no queda casi nada. Si traes comida a "+place+", nadie pasará la noche con el estómago vacío.»"]),
      "Comida para su familia y +"+stores+" de reservas en "+place+
        (city?"; la ciudad come mejor desde hoy.":"."),
      {stores:stores});
  }
  /* Curar */
  if(hu.health<58||hu.energy<38){
    var elder=hu.age>240;
    add("curar",clamp(1-Math.min(hu.health,hu.energy+18)/100,0.35,1),10,
      elder?"Salud para un anciano":"Curación",
      elder?"«Ya soy viejo y el cuerpo me pesa. Déjame sanar para ver crecer a los míos en "+place+".»":
        choice([
          "«Me duele todo y apenas me levanto. Cúrame, por favor: quiero volver a trabajar y cuidar a los míos.»",
          "«La enfermedad me tiene en cama en "+place+". Si me curas, te lo agradeceré cada día.»"]),
      "Salud y energía restauradas para "+hu.name+" y alivio para su familia.");
  }
  /* Sed / agua */
  if(hu.thirst>60||(moistHere<0.30&&temp>24)){
    add("agua",clamp(hu.thirst/100,0.3,0.95),7,"Agua para beber",
      "«Tenemos sed en "+place+" y el agua queda lejos. Trae agua fresca "+fam+".»",
      "Su familia bebe hasta saciarse y la tierra de "+place+" se humedece.");
  }
  /* Lluvia para los campos */
  var dry=(w.type==="sequia"||w.type==="calor")||moistHere<0.34;
  if(dry&&(city?city.food<0.75:true)&&(hu.role==="agricultor"||cityHungry||moistHere<0.26))
    add("lluvia",clamp(0.45+(0.4-moistHere),0.4,0.95),12,"Lluvia sobre "+place,
      "«La tierra de "+place+" está seca y las semillas no brotan. Manda lluvia sobre nuestros campos, no una tormenta: lluvia buena.»",
      "Un frente de lluvia de verdad sobre "+place+": riega cultivos, humedece la tierra y apaga fuegos.");
  /* Cosecha y semillas */
  if((hu.role==="agricultor"||hu.role==="recolector")&&city&&city.food<0.62)
    add("cosecha",0.55,10,"Semillas y tierra fértil",
      "«Danos semillas buenas y tierra fértil junto a "+place+": si la cosecha sale, nadie pasará escasez este año.»",
      "Parcelas fértiles y verdes alrededor de "+place+"; la comida de la ciudad sube.");
  /* Un manantial donde no hay agua dulce */
  if(moistHere<0.42&&typeof nearFreshWater==="function"&&
     !nearFreshWater(hu.lat,hu.lon,0.14)&&Math.random()<0.5)
    add("manantial",0.5,20,"Un manantial para "+place,
      "«Aquí no hay río ni lago cerca y caminamos mucho por agua. Abre un manantial junto a "+place+" y el pueblo entero vivirá mejor.»",
      "Nace un lago pequeño y permanente junto a "+place+", con su ribera fértil. Peces y patos podrán vivir en él.");
  /* Pobreza: salir de la escasez */
  if(hu.wealth<75){
    var amount=Math.round(rand(130,210));
    add("prosperidad",clamp(0.75-hu.wealth/160,0.35,0.85),11,"Salir de la escasez",
      choice([
        "«Trabajo cada día y no me alcanza "+fam+". Ayúdame a salir de la escasez: "+amount+" monedas cambiarían nuestra vida.»",
        "«No pido lujos, solo no deberle a nadie. "+amount+" monedas y mi casa respira en "+place+".»"]),
      "+"+amount+" monedas para "+hu.name+" y un empujón a su oficio.",
      {amount:amount});
  }
  /* Riqueza: el antojo aleatorio de un buen ciudadano ambicioso */
  if(hu.wealth>=75&&hu.personality.ambicioso>0.62&&Math.random()<0.35){
    var rich=Math.round(rand(260,420));
    add("riqueza",0.20,22,"Riqueza para su casa",
      "«Sé que no es necesidad, pero sueño con prosperar de verdad en "+place+". Haz que mi casa gane "+rich+" monedas y compartiré con los vecinos.»",
      "+"+rich+" monedas para "+hu.name+"; su reputación en "+place+" sube al compartir.",
      {amount:rich});
  }
  /* Animales para el corral: especie exacta según el lugar */
  var domesticNear=0;
  for(var ai=0;ai<shared.domestic.length;ai++){
    if(angDist(hu.lat,hu.lon,shared.domestic[ai].lat,shared.domestic[ai].lon)<0.35)
      domesticNear++;
  }
  if(domesticNear<3&&(hu.role==="agricultor"||hu.role==="cazador"||
     hu.role==="recolector"||cityHungry||Math.random()<0.22)){
    var fresh=typeof nearFreshWater==="function"&&nearFreshWater(hu.lat,hu.lon,0.09);
    var bid=(typeof biomeIdAt==="function")?biomeIdAt(ci,hu.lat):"pradera";
    var species=fresh?"pato":
      bid==="cordillera"||bid==="matorral"||bid==="estepa"?"cabra":
      bid==="bosque"||bid==="selva"||bid==="pantano"?"cerdo":
      choice(["gallina","oveja","vaca","gallina"]);
    var f=(typeof FAUNA!=="undefined")?FAUNA[species]:null;
    if(f){
      var count=species==="vaca"?3:species==="oveja"||species==="cabra"?4:5;
      add("animales",cityHungry?0.62:0.34,14,"Animales para el corral",
        "«Trae "+count+" "+f.plural+" para nuestro corral en "+place+": nos darán "+f.product+" y la casa tendrá futuro.»",
        count+" "+f.plural+" domesticadas junto a su casa, a su cuidado ("+f.product+").",
        {species:species,count:count});
    }
  }
  /* Seguridad: un ladrón rondando, depredadores o miedo */
  var thiefNear=null;
  for(var ti=0;ti<shared.thieves.length;ti++){
    if(shared.thieves[ti].tribe===hu.tribe&&
       angDist(hu.lat,hu.lon,shared.thieves[ti].lat,shared.thieves[ti].lon)<0.38){
      thiefNear=shared.thieves[ti]; break;
    }
  }
  if(thiefNear||hu.safetyNeed>52)
    add("seguridad",clamp(0.45+hu.safetyNeed/160,0.4,0.9),12,"Seguridad en "+place,
      thiefNear?"«Un ladrón ronda nuestro mercado de noche en "+place+" y dormimos con miedo. Protígenos, por favor.»":
        "«No me siento seguro en "+place+". Danos una noche tranquila y calles en paz "+fam+".»",
      thiefNear?"La policía lo atrapa y paga multa; su familia duerme tranquila y "+place+" gana estabilidad.":
        "Su familia se calma, "+place+" gana estabilidad y felicidad.");
  var predNear=false;
  for(var pi=0;pi<shared.preds.length;pi++){
    if(angDist(hu.lat,hu.lon,shared.preds[pi].lat,shared.preds[pi].lon)<0.30){
      predNear=true; break;
    }
  }
  if(predNear&&domesticNear>0)
    add("ganado",0.58,10,"Protege nuestro ganado",
      "«Una fiera ronda el corral de "+place+" y temo por nuestros animales. Espántala lejos, por favor.»",
      "Los depredadores cercanos huyen lejos de "+place+"; el ganado queda a salvo.");
  /* Paz en guerra */
  if(tribe&&tribe.atWar&&tribe.atWar.length){
    var enemy=tribes[tribe.atWar[0]];
    if(enemy)
      add("paz",0.82,30,"Paz con los "+enemy.name,
        "«Estamos cansados de la guerra con los "+enemy.name+". Trae la paz a "+place+": queremos sembrar, no escondernos.»",
        "Paz inmediata entre los "+tribe.name+" y los "+enemy.name+", con comercio abierto.",
        {enemyId:enemy.id});
  }
  /* Trabajo */
  if(hu.age>=16&&hu.job&&!hu.job.employed)
    add("trabajo",0.62,9,"Un trabajo digno",
      "«Llevo tiempo sin trabajo en "+place+" y quiero ganarme la vida. Ayúdame a encontrar un oficio "+fam+".»",
      hu.name+" consigue empleo, mejora su oficio y recibe un primer pago.");
  /* Hogar */
  if((city&&city.infra<0.45)||hu.happiness<40)
    add("hogar",0.48,11,"Un techo seguro",
      "«El techo de casa se cae a pedazos en "+place+". Ayúdanos a repararlo antes de las lluvias.»",
      "Su casa queda reparada"+(city?"; la infraestructura de "+place+" mejora.":"."));
  /* Educación */
  if(hu.education<38&&hu.personality.curioso>0.45)
    add("educacion",0.42,10,"Aprender",
      kids.length?"«Quiero que "+(kids.length===1?"mi hijo aprenda":"mis hijos aprendan")+" a leer y a pensar en "+place+". Danos sabiduría, por favor.»":
        "«Quiero aprender de verdad: leer, contar, entender el mundo. Inspírame en "+place+".»",
      "Educación para "+hu.name+(kids.length?" y sus hijos":"")+
        (city?"; "+place+" avanza un poco en conocimiento.":"."));
  /* Amor y compañía */
  if(!partner&&hu.age>=16&&hu.age<200&&hu.affection>58)
    add("amor",clamp(hu.affection/130,0.35,0.8),10,"Compañía",
      "«Estoy solo en "+place+" y la casa se siente vacía. Ayúdame a conocer a alguien bueno con quien compartir la vida.»",
      "Conocerá a alguien afín de su pueblo; si se gustan, empezarán una historia juntos.");
  /* Un hijo */
  if(partner&&kids.length<2&&hu.age>=18&&hu.age<170&&Math.random()<0.5)
    add("hijo",0.40,14,"Un hijo",
      "«"+partner.name+" y yo soñamos con un hijo y no llega. Bendice nuestra casa en "+place+", por favor.»",
      "Salud y ánimo para la pareja: la llegada de un hijo queda en manos de la vida, pero mucho más cerca.");
  /* Frío o calor que cala */
  if(temp<-4||temp>36)
    add("clima",clamp(Math.abs(temp-16)/34,0.4,0.9),9,
      temp<-4?"Alivio del frío":"Alivio del calor",
      temp<-4?"«El frío nos cala los huesos en "+place+". Suaviza el invierno sobre nuestras casas, por favor.»":
        "«El calor nos ahoga en "+place+" y no podemos trabajar. Trae fresco sobre el pueblo, por favor.»",
      "El clima sobre "+place+" se suaviza unos días; su familia recupera fuerzas.");
  /* Herramientas para su oficio */
  if(["herrero","comerciante","minero","constructor","ingeniero"].indexOf(hu.role)>=0&&
     hu.wealth<420&&Math.random()<0.5){
    var tools=Math.round(rand(80,150));
    add("herramientas",0.36,12,"Herramientas nuevas",
      "«Mis herramientas están gastadas y el trabajo rinde la mitad en "+place+". "+tools+" monedas y mi taller vuelve a latir.»",
      "+"+tools+" monedas y un oficio más hábil para "+hu.name+".",
      {amount:tools});
  }
  /* Fiesta: el antojo alegre y aleatorio */
  if(hu.happiness<62||Math.random()<0.12)
    add("fiesta",0.24,8,"Un día de fiesta",
      "«Haz que hoy sea día de fiesta en "+place+": música, comida compartida y nadie triste por un día.»",
      place+" celebra: felicidad para la ciudad y para su familia.");
  return {city:city,tribe:tribe,place:place,needs:needs};
}

/* ---------- Nace una oración ---------- */
function prayerSharedContext(){
  return {
    fires:fires.map(function(f){
      return {lat:cellLat(Math.floor(f.i/GW)),lon:cellLon(f.i%GW)};
    }),
    thieves:humans.filter(function(o){ return o.role==="ladron"&&!o.isFirst; }),
    preds:animals.filter(function(a){ return a.kind==="pred"; }),
    domestic:animals.filter(function(a){ return a.ownerTribe!==null&&a.ownerTribe!==undefined; })
  };
}
function prayerSpawn(){
  var now=guideState.guideClock;
  var pool=humans.filter(function(hu){ return prayerEligible(hu,now); });
  if(pool.length<1) return false;
  /* Con mucha población se sortea una muestra: la oración es
     de una persona, no hace falta censar el planeta entero. */
  if(pool.length>240){
    pool=pool.slice();
    for(var s=pool.length-1;s>0;s--){
      var j=Math.floor(Math.random()*(s+1)),tmp=pool[s]; pool[s]=pool[j]; pool[j]=tmp;
    }
    pool=pool.slice(0,240);
  }
  var shared=prayerSharedContext();
  var lastType=(prayerState().history[0]||{}).type||"";
  var candidates=[],total=0;
  pool.forEach(function(hu){
    var ctx=prayerNeedsFor(hu,shared);
    var good=prayerGoodness(hu);
    ctx.needs.forEach(function(need){
      var weight=(0.16+Math.pow(need.sev,1.5)*1.9)*Math.pow(Math.max(0.08,good-0.42),1.6)*4;
      if(need.type===lastType) weight*=0.32; /* no repetir el mismo pedido seguido */
      candidates.push({hu:hu,ctx:ctx,need:need,weight:weight});
      total+=weight;
    });
  });
  if(!candidates.length||total<=0) return false;
  var roll=Math.random()*total,pick=candidates[0];
  for(var k=0;k<candidates.length;k++){
    roll-=candidates[k].weight;
    if(roll<=0){ pick=candidates[k]; break; }
  }
  var hu=pick.hu,need=pick.need,ctx=pick.ctx;
  ensureLifeIdentity(hu);
  hu.prayerAt=now;
  var gratitude=Math.max(2,Math.ceil(need.cost*0.45));
  var p=prayerState();
  p.pending={
    id:"oracion-"+(++p.total)+"-"+Math.floor(now),
    humanId:hu.id,type:need.type,title:need.title,quote:need.quote,
    effect:need.effect,cost:need.cost,gratitude:gratitude,data:need.data||{},
    name:lifeFullName(hu),roleLabel:lifeProfession(hu).label,
    age:Math.floor(hu.age),place:ctx.place,
    cityName:ctx.city?ctx.city.name:null,
    remaining:PRAYER_EXPIRE,collapsed:false
  };
  hu.state="orando: "+need.title.toLowerCase();
  prayerRenderCard();
  hideInspector();
  if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
  vibrate(14);
  return true;
}

/* ---------- Cumplir lo prometido ---------- */
function prayerBrush(lat,lon,radius,fn){
  brushCells(lat,lon,radius,fn);
  textureDirty=true;
}
function prayerRainAt(lat,lon,place){
  var made=(typeof spawnWeatherSystem==="function")?
    spawnWeatherSystem("lluvia",lat,lon,0.98):null;
  prayerBrush(lat,lon,0.20,function(i,w){
    moist[i]=clamp(moist[i]+0.42*w,0,1);
    if(isLand(i)){
      if(veg[i]>0.01) veg[i]=clamp(veg[i]+0.10*w,0,1);
      farm[i]=clamp(farm[i]+0.10*w,0,1);
      scorch[i]=Math.max(0,scorch[i]-0.5*w);
    }
    tempAnom[i]-=2.2*w;
  });
  for(var f=fires.length-1;f>=0;f--){
    var flat=cellLat(Math.floor(fires[f].i/GW)),flon=cellLon(fires[f].i%GW);
    if(angDist(lat,lon,flat,flon)<0.30) fires.splice(f,1);
  }
  for(var r=0;r<5;r++)
    spawnPrecipitation(lat+rand(-0.12,0.12),lon+rand(-0.12,0.12),"lluvia",1.25,rand(0,6.28),0.06);
  if(typeof sfx!=="undefined"&&sfx.rain) sfx.rain();
  return made;
}
function prayerGrant(pending,hu){
  var city=prayerCityFor(hu),tribe=tribes[hu.tribe]||null;
  var place=prayerPlace(hu,city),data=pending.data||{};
  var mates=prayerHousehold(hu);
  var lat=city?city.lat:hu.lat,lon=city?city.lon:hu.lon;
  switch(pending.type){
    case "incendio":
      prayerRainAt(lat,lon,place);
      mates.forEach(function(o){ o.safetyNeed=clamp((o.safetyNeed||0)-45,0,100); });
      break;
    case "comida":
      mates.forEach(function(o){
        o.hunger=clamp(o.hunger-58,0,100);
        o.energy=clamp(o.energy+16,0,100);
      });
      if(city){
        city.stores=(city.stores||0)+(data.stores||44);
        city.food=clamp(city.food+0.14,0,1.4);
        city.happiness=clamp(city.happiness+0.05,0.1,1);
      }
      break;
    case "curar":
      hu.health=clamp((hu.health||60)+48,0,100);
      hu.energy=clamp(hu.energy+38,0,100);
      hu.hunger=clamp(hu.hunger-16,0,100);
      hu.thirst=clamp(hu.thirst-16,0,100);
      mates.forEach(function(o){
        if(o!==hu){ o.health=clamp((o.health||70)+18,0,100);
          o.energy=clamp(o.energy+12,0,100); }
      });
      break;
    case "agua":
      mates.forEach(function(o){ o.thirst=clamp(o.thirst-72,0,100); });
      prayerBrush(lat,lon,0.16,function(i,w){
        moist[i]=clamp(moist[i]+0.36*w,0,1);
      });
      break;
    case "lluvia":
      prayerRainAt(lat,lon,place);
      if(city) city.food=clamp(city.food+0.08,0,1.4);
      break;
    case "cosecha":
      prayerBrush(lat,lon,0.18,function(i,w){
        if(isLand(i)){
          fert[i]=clamp(fert[i]+0.34*w,0,1);
          farm[i]=clamp(farm[i]+0.30*w,0,1);
          veg[i]=clamp(veg[i]+0.16*w,0,1);
          moist[i]=clamp(moist[i]+0.14*w,0,1);
        }
      });
      if(city) city.food=clamp(city.food+0.16,0,1.4);
      break;
    case "manantial": {
      var spot=null;
      for(var t=0;t<10&&!spot;t++){
        var cand=offsetLatLon(hu.lat,hu.lon,rand(0,6.28),0,rand(0.05,0.11));
        if(isLand(cellAt(cand.lat,cand.lon))) spot=cand;
      }
      spot=spot||{lat:hu.lat,lon:hu.lon};
      if(typeof paintManualWater==="function")
        paintManualWater("lake",spot.lat,spot.lon,0.045,0.5,1.2);
      mates.forEach(function(o){ o.thirst=clamp(o.thirst-55,0,100); });
      burst(spot.lat,spot.lon,"#7fd4ff",22,0.045,0.05);
      break;
    }
    case "prosperidad":
    case "riqueza":
    case "herramientas":
      hu.wealth=clamp((hu.wealth||0)+(data.amount||150),0,100000);
      if(hu.job) hu.job.skill=clamp((hu.job.skill||30)+10,0,100);
      if(pending.type==="riqueza"){
        hu.reputation=clamp((hu.reputation||50)+9,0,100);
        mates.forEach(function(o){ o.happiness=clamp((o.happiness||55)+10,0,100); });
      }
      if(hu.familyBusiness)
        hu.familyBusiness.value=Math.round((hu.familyBusiness.value||0)*1.18+40);
      break;
    case "animales": {
      var f=(typeof FAUNA!=="undefined")?FAUNA[data.species]:null;
      if(f){
        var baseLat=hu.homeLat,baseLon=hu.homeLon;
        for(var n=0;n<(data.count||4);n++){
          var aLat=baseLat+rand(-0.045,0.045),aLon=baseLon+rand(-0.045,0.045);
          var habitat=(typeof findHabitatSpot==="function")?
            findHabitatSpot(f.kind,aLat,aLon):null;
          if(habitat){ aLat=habitat.lat; aLon=habitat.lon; }
          var a=spawnAnimal(f.kind,aLat,aLon);
          var old=(typeof FAUNA!=="undefined")?FAUNA[a.species]:null;
          if(old&&old.size) a.size*=f.size/old.size;
          a.species=data.species;
          a.ownerTribe=hu.tribe; a.followId=hu.id;
          a.homeLat=hu.homeLat; a.homeLon=hu.homeLon;
          if(f.ground) a.alt=0.004;
          else if(f.water&&f.kind==="bird") a.alt=0.006;
        }
        if(city) city.food=clamp(city.food+0.06,0,1.4);
      }
      break;
    }
    case "seguridad": {
      var thief=null,thiefD=0.45;
      humans.forEach(function(o){
        if(o.role==="ladron"&&o.tribe===hu.tribe){
          var d=angDist(hu.lat,hu.lon,o.lat,o.lon);
          if(d<thiefD){ thiefD=d; thief=o; }
        }
      });
      if(thief){
        var fine=Math.min(thief.wealth||0,Math.round(rand(30,80)));
        thief.wealth=Math.max(0,(thief.wealth||0)-fine);
        if(city) city.stores=(city.stores||0)+Math.round(fine/3);
        thief.reputation=clamp((thief.reputation||40)-16,0,100);
        thief.safetyNeed=clamp((thief.safetyNeed||30)+42,0,100);
        if(typeof lifeRemember==="function")
          lifeRemember(thief,"justicia","La policía lo atrapó tras la oración de "+hu.name+" y pagó multa.",3);
      }
      mates.forEach(function(o){ o.safetyNeed=clamp((o.safetyNeed||0)-52,0,100); });
      if(tribe) tribe.stability=clamp((tribe.stability||0.7)+0.05,0.02,1);
      if(city) city.happiness=clamp(city.happiness+0.07,0.1,1);
      break;
    }
    case "ganado":
      animals.forEach(function(a){
        if(a.kind!=="pred") return;
        var d=angDist(hu.lat,hu.lon,a.lat,a.lon);
        if(d<0.42){
          a.heading=bearing(lat,lon,a.lat,a.lon);
          a.memDanger={lat:lat,lon:lon};
          a.timer=0;
        }
      });
      mates.forEach(function(o){ o.safetyNeed=clamp((o.safetyNeed||0)-40,0,100); });
      break;
    case "paz": {
      var enemy=tribes[data.enemyId];
      if(tribe&&enemy&&typeof makePeace==="function") makePeace(tribe,enemy,true);
      mates.forEach(function(o){ o.safetyNeed=clamp((o.safetyNeed||0)-55,0,100); });
      break;
    }
    case "trabajo":
      if(hu.job){
        hu.job.employed=true; hu.job.unemployedSince=null;
        hu.job.skill=clamp((hu.job.skill||30)+13,0,100);
      }
      hu.wealth=clamp((hu.wealth||0)+55,0,100000);
      hu.purpose=clamp((hu.purpose||45)-32,0,100);
      break;
    case "hogar":
      if(city){
        city.infra=clamp((city.infra||0.55)+0.09,0,1);
        city.happiness=clamp(city.happiness+0.06,0.1,1);
        buildingsDirty=true;
      }
      mates.forEach(function(o){ o.happiness=clamp((o.happiness||55)+16,0,100); });
      break;
    case "educacion":
      hu.education=clamp((hu.education||30)+28,0,100);
      mates.forEach(function(o){
        if(o.age<20) o.education=clamp((o.education||20)+22,0,100);
      });
      if(city) city.tech=clamp(city.tech+0.35,0,100);
      hu.purpose=clamp((hu.purpose||45)-18,0,100);
      break;
    case "amor": {
      var best=null,bestScore=-1e9;
      humans.forEach(function(o){
        if(o===hu||o.isFirst||o.tribe!==hu.tribe||o.age<16||o.age>200) return;
        if(o.partnerId||o.spouseId||o.role==="ladron") return;
        if(typeof lifeAreRelatives==="function"&&lifeAreRelatives(hu,o)) return;
        var d=angDist(hu.lat,hu.lon,o.lat,o.lon);
        if(d>0.65) return;
        ensureLifeIdentity(o);
        var score=(o.personality.generoso+o.personality.sociable)*2-d*2.2+
          (o.sex&&hu.sex&&o.sex!==hu.sex?0.5:0);
        if(score>bestScore){ bestScore=score; best=o; }
      });
      if(best){
        hu.partnerId=best.id; best.partnerId=hu.id;
        hu.maritalStatus="en pareja"; best.maritalStatus="en pareja";
        hu.affection=clamp((hu.affection||50)-46,0,100);
        best.affection=clamp((best.affection||50)-40,0,100);
        hu.happiness=clamp((hu.happiness||55)+18,0,100);
        best.happiness=clamp((best.happiness||55)+16,0,100);
        if(typeof lifeRemember==="function"){
          lifeRemember(hu,"amor","Conoció a "+best.name+" tras pedir compañía en su oración.",4);
          lifeRemember(best,"amor","Conoció a "+hu.name+" y empezaron una historia juntos.",4);
        }
        pending._partnerName=best.name;
      }else{
        hu.affection=clamp((hu.affection||50)-34,0,100);
        hu.social=clamp(hu.social-30,0,100);
        hu.happiness=clamp((hu.happiness||55)+13,0,100);
      }
      break;
    }
    case "hijo": {
      var partner=(typeof lifePartner==="function")?lifePartner(hu):null;
      hu.breedCd=0;
      hu.health=clamp((hu.health||70)+20,0,100);
      hu.energy=clamp(hu.energy+22,0,100);
      hu.affection=clamp((hu.affection||40)-26,0,100);
      if(partner){
        partner.breedCd=0;
        partner.health=clamp((partner.health||70)+20,0,100);
        partner.energy=clamp(partner.energy+22,0,100);
        partner.affection=clamp((partner.affection||40)-26,0,100);
      }
      break;
    }
    case "clima": {
      var cold=localTempAt(hu.lat,hu.lon)<8;
      prayerBrush(lat,lon,0.20,function(i,w){
        tempAnom[i]+= (cold?7:-7)*w;
        if(cold&&isLand(i)) snowCover[i]=Math.max(0,snowCover[i]-0.4*w);
        if(!cold) moist[i]=clamp(moist[i]+0.18*w,0,1);
      });
      mates.forEach(function(o){
        o.energy=clamp(o.energy+18,0,100);
        o.health=clamp((o.health||70)+10,0,100);
      });
      break;
    }
    case "fiesta":
      if(city) city.happiness=clamp(city.happiness+0.13,0.1,1);
      mates.forEach(function(o){
        o.fun=clamp((o.fun||40)-42,0,100);
        o.happiness=clamp((o.happiness||55)+17,0,100);
        o.social=clamp(o.social-26,0,100);
      });
      break;
  }
  /* Gratitud común: su fe crece y te devuelve parte de la tuya */
  hu.happiness=clamp((hu.happiness||55)+15,0,100);
  hu.reputation=clamp((hu.reputation||50)+4,0,100);
  if(tribe) tribe.veneration=clamp((tribe.veneration||0)+0.022,0,1);
  if(typeof lifeRemember==="function")
    lifeRemember(hu,"oración","Pidió «"+pending.title.toLowerCase()+
      "» y su dios le ayudó. Lo contará a sus nietos.",4);
  gainFaith(pending.gratitude||3);
  burst(hu.lat,hu.lon,"#ffd166",20,0.04,0.05);
  if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
  if(typeof renderNations==="function") renderNations();
}

/* ---------- Decidir: ayudar, no ahora o dejarla pasar ---------- */
function prayerRecord(pending,outcome){
  var p=prayerState();
  p.history.unshift({
    type:pending.type,title:pending.title,name:pending.name,
    place:pending.place,outcome:outcome,
    year:Math.floor(yearFloat)+1
  });
  p.history=p.history.slice(0,14);
  if(outcome==="ayudada") p.answered++;
  else if(outcome==="rechazada") p.refused++;
  else p.expired++;
  _prayerPanelSig="";
}
function prayerResolve(outcome){
  var p=prayerState(),pending=p.pending;
  if(!pending) return;
  var hu=humans.filter(function(o){ return o.id===pending.humanId; })[0]||null;
  if(outcome==="ayudada"){
    if(!hu){ prayerResolve("expirada"); return; }
    if(!spendFaith(pending.cost)){ prayerRenderCard(); return; }
    prayerGrant(pending,hu);
    logEvent(hu.name+" ("+pending.roleLabel.toLowerCase()+", "+pending.place+
      ") rezó pidiendo «"+pending.title.toLowerCase()+"» y le ayudaste."+
      (pending._partnerName?" Conoció a "+pending._partnerName+".":""),"major");
    toast("Oración escuchada: "+hu.name+" da gracias en "+pending.place+
      " (+"+pending.gratitude+" de fe de gratitud)",{priority:"respuesta"});
    vibrate([16,40,16]);
  }else if(outcome==="rechazada"){
    if(hu){
      ensureLifeIdentity(hu);
      hu.happiness=clamp((hu.happiness||55)-6,0,100);
      var tribe=tribes[hu.tribe];
      if(tribe) tribe.veneration=clamp((tribe.veneration||0)-0.008,0,1);
      if(typeof lifeRemember==="function")
        lifeRemember(hu,"oración","Pidió «"+pending.title.toLowerCase()+
          "» y esta vez el cielo guardó silencio.",3);
    }
    logEvent(pending.name+" rezó pidiendo «"+pending.title.toLowerCase()+
      "» en "+pending.place+" y decidiste no ayudar esta vez.");
    toast("Ahora no: "+pending.name+" seguirá como estaba en "+pending.place,
      {priority:"respuesta"});
  }else{
    if(hu){
      ensureLifeIdentity(hu);
      hu.happiness=clamp((hu.happiness||55)-3,0,100);
    }
    logEvent("La oración de "+pending.name+" («"+pending.title.toLowerCase()+
      "», "+pending.place+") quedó sin respuesta.");
  }
  prayerRecord(pending,outcome);
  p.pending=null;
  p.nextIn=rand(PRAYER_WAIT_MIN,PRAYER_WAIT_MAX);
  prayerRenderCard();
  prayerRenderPanel(true);
}

/* ---------- Tarjeta de la oración: una sola, serena ---------- */
function prayerBindUi(){
  if(_prayerUiBound) return;
  var help=$("prayerHelp"),view=$("prayerView"),refuse=$("prayerRefuse"),
      collapse=$("prayerCollapse"),pill=$("prayerPill"),pin=$("prayerPin");
  if(!help||!view||!refuse) return;
  _prayerUiBound=true;
  help.addEventListener("click",function(){
    ensureAudio(); prayerResolve("ayudada");
  });
  refuse.addEventListener("click",function(){
    ensureAudio(); prayerResolve("rechazada");
  });
  view.addEventListener("click",function(){
    ensureAudio(); prayerViewCitizen();
  });
  if(collapse) collapse.addEventListener("click",function(){
    ensureAudio();
    var p=prayerState();
    if(p.pending){ p.pending.collapsed=true; prayerRenderCard(); }
    vibrate(6);
  });
  if(pill) pill.addEventListener("click",function(){
    ensureAudio();
    var p=prayerState();
    if(p.pending){ p.pending.collapsed=false; prayerRenderCard(); }
    vibrate(6);
  });
  if(pin) pin.addEventListener("click",function(){
    ensureAudio();
    var p=prayerState();
    if(p.pending){ p.pending.collapsed=false; prayerRenderCard(); }
    prayerViewCitizen();
  });
}
function prayerPendingHuman(){
  var p=prayerState();
  if(!p.pending) return null;
  return humans.filter(function(o){ return o.id===p.pending.humanId; })[0]||null;
}
function prayerViewCitizen(){
  var hu=prayerPendingHuman();
  if(!hu) return;
  if(typeof focusOn==="function") focusOn(hu.lat,hu.lon,1.25);
  camTargetDist=Math.min(camTargetDist,1.42);
  if(typeof updateScaleBadge==="function") updateScaleBadge();
  hu.state="orando: "+prayerState().pending.title.toLowerCase();
}
function prayerHideUi(){
  var card=$("prayerCard"),pill=$("prayerPill"),pin=$("prayerPin");
  if(card) card.hidden=true;
  if(pill) pill.hidden=true;
  if(pin) pin.hidden=true;
}
function prayerSyncCard(){
  var p=prayerState(),pending=p.pending;
  var fill=$("prayerTimeFill"),help=$("prayerHelp"),note=$("prayerNote");
  if(!pending) return;
  if(fill) fill.style.width=
    clamp(pending.remaining/PRAYER_EXPIRE*100,0,100).toFixed(1)+"%";
  var shown=prayerCostShown(pending.cost);
  var canAfford=(typeof isCreative==="function"&&isCreative())||faith>=shown;
  if(help){
    var label=(typeof isCreative==="function"&&isCreative())?
      "Ayudar · gratis en Creativo":"Ayudar · "+shown+" de fe";
    if(help._label!==label){ help._label=label; help.textContent=label; }
    help.disabled=!canAfford;
    help.title=canAfford?"Cumplir exactamente lo que pide":
      "Te faltan "+Math.ceil(shown-faith)+" de fe";
  }
  if(note){
    var txt=canAfford?
      "Su gratitud te devolverá "+pending.gratitude+
        " de fe. Si dices «ahora no», seguirá como está y su fe se enfriará un poco.":
      "Te faltan "+Math.ceil(shown-faith)+
        " de fe: puedes esperar a que tu pueblo la genere, ir a verle o decir «ahora no».";
    if(note._txt!==txt){ note._txt=txt; note.textContent=txt; }
  }
}
function prayerRenderCard(){
  prayerBindUi();
  var p=prayerState(),pending=p.pending;
  var card=$("prayerCard"),pill=$("prayerPill");
  if(!card||!pill) return;
  if(!pending){ prayerHideUi(); return; }
  if(pending.collapsed){
    card.hidden=true; pill.hidden=false;
    var pillText=$("prayerPillText");
    if(pillText) pillText.textContent=
      pending.name+" reza: "+pending.title.toLowerCase();
    return;
  }
  pill.hidden=true; card.hidden=false;
  $("prayerTitle").textContent=pending.title;
  $("prayerWho").textContent=pending.name+" · "+pending.roleLabel+
    " · "+pending.age+" años · "+pending.place;
  $("prayerQuote").textContent=pending.quote;
  $("prayerEffect").innerHTML="<strong>Si ayudas:</strong> "+
    prayerEsc(pending.effect);
  card.setAttribute("aria-label","Oración de "+pending.name+": "+pending.title);
  prayerSyncCard();
}
/* Señal dorada sobre quien reza, como la de El Primero pero
   discreta: solo si está de cara a ti y dentro de la pantalla. */
function prayerUpdatePin(){
  var pin=$("prayerPin");
  if(!pin) return;
  var p=prayerState();
  var hu=p.pending?prayerPendingHuman():null;
  var show=!!hu&&started&&typeof viewMode!=="undefined"&&viewMode!=="system"&&
    !guideObserverLocked()&&guideOnHomePlanet()&&
    typeof three!=="undefined"&&three.ready&&overlay.hidden;
  if(!show){ pin.hidden=true; return; }
  var w=stage.clientWidth,h=stage.clientHeight;
  var d=dirFromLatLon(hu.lat,hu.lon);
  var rr=surfRadius(hu.lat,hu.lon)+0.02;
  var world=new THREE.Vector3(d[0]*rr,d[1]*rr,d[2]*rr)
    .applyQuaternion(three.globe.quaternion);
  three.camera.updateMatrixWorld();
  var camDir=three.camera.position.clone().normalize();
  var facing=world.clone().normalize().dot(camDir)>
    1/Math.max(camDist,1.05)+0.005;
  var proj=world.clone().project(three.camera);
  var x=(proj.x*0.5+0.5)*w,y=(-proj.y*0.5+0.5)*h;
  if(!facing||x<36||x>w-36||y<64||y>h-36){ pin.hidden=true; return; }
  pin.hidden=false;
  pin.style.left=x.toFixed(1)+"px";
  pin.style.top=y.toFixed(1)+"px";
  pin.setAttribute("aria-label","Aquí reza "+p.pending.name+
    ": "+p.pending.title+". Toca para verle");
}

/* ---------- Historial en Reportes ---------- */
function prayerRenderPanel(force){
  var box=$("prayersPanel");
  if(!box) return;
  var p=prayerState();
  var sig=[p.answered,p.refused,p.expired,
    p.pending?p.pending.id:"",p.history.length,
    p.history[0]?p.history[0].title+p.history[0].outcome:""].join("|");
  if(!force&&sig===_prayerPanelSig) return;
  _prayerPanelSig=sig;
  var outcomeLabel={ayudada:"Ayudada",rechazada:"Ahora no",expirada:"Sin respuesta"};
  var html='<div class="prayers-panel"><h3>Oraciones de tu pueblo</h3>'+
    '<p class="prayers-intro">De vez en cuando, un ciudadano bueno reza y te dice '+
    'exactamente qué necesita: comida en la escasez, curación, lluvia, animales '+
    'para el corral, riqueza o cualquier cosa. Tú decides si ayudas, y cumplirlo '+
    'cuesta fe; su gratitud te devuelve una parte.</p>';
  if(p.pending)
    html+='<p class="prayers-now"><strong>Ahora reza '+prayerEsc(p.pending.name)+
      '</strong> en '+prayerEsc(p.pending.place)+': «'+
      prayerEsc(p.pending.title.toLowerCase())+'». La tarjeta sobre el planeta '+
      'espera tu decisión.</p>';
  if(p.answered||p.refused||p.expired||p.pending)
    html+='<div class="prayers-counts">'+
      '<span><strong>'+p.answered+'</strong> ayudadas</span>'+
      '<span><strong>'+p.refused+'</strong> «ahora no»</span>'+
      '<span><strong>'+p.expired+'</strong> sin respuesta</span></div>';
  if(p.history.length){
    html+='<ul class="prayers-history">'+p.history.map(function(item){
      return '<li><span class="prayers-outcome '+item.outcome+'">'+
        outcomeLabel[item.outcome]+'</span><span><strong>'+
        prayerEsc(item.name)+'</strong> · '+prayerEsc(item.title)+
        ' <small>'+prayerEsc(item.place)+' · Año '+item.year+'</small></span></li>';
    }).join("")+'</ul>';
  }else if(!p.pending){
    html+='<p class="prayers-empty">Todavía nadie ha rezado. Cuando tu pueblo '+
      'crezca, alguien bueno te pedirá algo concreto.</p>';
  }
  html+='</div>';
  box.innerHTML=html;
}

/* ---------- Latido: despacio, un solo carril ---------- */
function prayerTick(dt){
  var p=prayerState();
  prayerBindUi();
  if(typeof paneVisible==="function"&&paneVisible("reportes"))
    prayerRenderPanel(false);
  var away=!started||paused||
    (typeof viewMode!=="undefined"&&viewMode==="system")||
    guideObserverLocked()||!guideOnHomePlanet();
  if(away){ prayerHideUi(); return; }
  if(p.pending){
    var hu=prayerPendingHuman();
    if(!hu){ prayerResolve("expirada"); return; }
    hu.state="orando: "+p.pending.title.toLowerCase();
    if(p.pending.collapsed||!$("prayerCard")||$("prayerCard").hidden)
      prayerRenderCard();
    if(!toastBusySurface()){
      p.pending.remaining-=dt;
      if(p.pending.remaining<=0){ prayerResolve("expirada"); return; }
    }
    prayerSyncCard();
    return;
  }
  prayerHideUi();
  if(p.nextIn===null){
    if(humans.length>=6) p.nextIn=rand(PRAYER_FIRST_MIN,PRAYER_FIRST_MAX);
    return;
  }
  var picker=$("speciesPicker");
  if(toastBusySurface()||guideState.dilemma||painting||
     (picker&&!picker.hidden)) return;
  p.nextIn-=dt;
  if(p.nextIn<=0&&!prayerSpawn()) p.nextIn=rand(20,35);
}
var _prayerTickGuideBase=(typeof tickGuide==="function")?tickGuide:null;
if(_prayerTickGuideBase){
  tickGuide=function(dt){
    _prayerTickGuideBase(dt);
    prayerTick(dt);
  };
}
var _prayerMarkerBase=(typeof updateFirstMarker==="function")?updateFirstMarker:null;
if(_prayerMarkerBase){
  updateFirstMarker=function(force){
    _prayerMarkerBase(force);
    prayerUpdatePin();
  };
}
var _prayerPanelTimer=setInterval(function(){
  if(typeof paneVisible==="function"&&paneVisible("reportes"))
    prayerRenderPanel(false);
},2400);
