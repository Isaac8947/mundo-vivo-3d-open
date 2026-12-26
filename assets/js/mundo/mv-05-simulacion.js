/* ============================================================
 * Mundo Vivo 3D · 05 · Simulacion: tribus, ciudades, ecologia y clima
 * ------------------------------------------------------------
 * Particulas, tribus y naciones, fundacion y crecimiento de ciudades
 * (datos, no dibujo), ecologia, criaturas autonomas, habitantes con
 * oficio y rutinas, evolucion espontanea, clima y desastres.
 * El dibujo 3D de las ciudades vive en mv-07-ciudades-lod.js.
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Partículas (lat/lon/altura) ================= */
function spawnParticle(lat,lon,alt,opts){
  if(particles.length>[520,850,1250,1650][effectiveTier()]) return;
  opts=opts||{};
  particles.push({
    lat:lat,lon:wrapLon(lon),alt:alt||0.01,
    vLat:opts.vLat||0,vLon:opts.vLon||0,vAlt:opts.vAlt||0,
    age:0,life:opts.life||1,size:opts.size||3,
    color:opts.color||"#ffffff",grav:opts.grav||0,
    kind:opts.kind||"dot",seed:rand(0,6.28),slant:opts.slant||0
  });
}
function burst(lat,lon,color,n,power,alt){
  for(var i=0;i<n;i++){
    spawnParticle(lat+rand(-0.02,0.02),lon+rand(-0.02,0.02),(alt||0.015)+rand(0,0.02),{
      color:color,life:rand(0.6,1.6),size:rand(2,4.5),
      vLat:rand(-1,1)*(power||0.06),vLon:rand(-1,1)*(power||0.06),
      vAlt:rand(0.02,0.11),grav:0.09
    });
  }
}
function updateParticles(dt){
  for(var i=particles.length-1;i>=0;i--){
    var p=particles[i];
    p.age+=dt;
    if(p.age>=p.life){ particles.splice(i,1); continue; }
    p.vAlt-=p.grav*dt;
    /* La nieve cae girando y se balancea; la lluvia cae en rayas inclinadas
       por el viento y salpica al tocar el suelo o el mar. */
    var swayLat=0,swayLon=0;
    if(p.kind==="snow"){
      swayLat=Math.sin(p.age*2.6+p.seed)*0.010;
      swayLon=Math.cos(p.age*2.1+p.seed)*0.012;
      p.vAlt=Math.max(p.vAlt,-0.030);
    }
    p.lat=clamp(p.lat+(p.vLat+swayLat)*dt,-1.5,1.5);
    p.lon=wrapLon(p.lon+(p.vLon+swayLon)*dt/Math.max(0.3,Math.cos(p.lat)));
    p.alt=p.alt+p.vAlt*dt;
    if((p.kind==="rain"||p.kind==="hail")&&p.alt<=0.0035){
      if(Math.random()<0.5) spawnParticle(p.lat,p.lon,0.004,{
        kind:"splash",color:"#bfe2ff",life:0.32,size:1.5,vAlt:0.012});
      particles.splice(i,1); continue;
    }
    if(p.kind==="snow"&&p.alt<=0.003){ particles.splice(i,1); continue; }
    p.alt=Math.max(0.002,p.alt);
  }
}

/* ================= Tribus, ciudades y habitantes ================= */
function newTribe(parentTribe){
  var name=choice(TRIBE_NAMES), guard=0;
  while(usedTribeNames[name]&&guard++<30) name=choice(TRIBE_NAMES);
  usedTribeNames[name]=true;
  /* La cultura nace con la tribu y deriva sola con su historia:
     guerras la vuelven guerrera, comercio comerciante, etc. */
  var base=parentTribe&&parentTribe.culture?parentTribe.culture:null;
  function drift(v){ return clamp((base?v:rand(0.25,0.8))*rand(0.82,1.22),0.05,1); }
  var culture={
    aggression:drift(base&&base.aggression),curiosity:drift(base&&base.curiosity),
    cooperation:drift(base&&base.cooperation),wisdom:drift(base&&base.wisdom),
    trade:drift(base&&base.trade)
  };
  /* Color distintivo: el menos usado de la paleta, para que dos
     paises vecinos nunca se confundan en el mapa politico. */
  var colorUse={};
  tribes.forEach(function(o){ colorUse[o.color]=(colorUse[o.color]||0)+1; });
  var nationColor=TRIBE_COLORS.slice().sort(function(a,b){
    return (colorUse[a]||0)-(colorUse[b]||0);
  })[0];
  var t={
    id:tribes.length,name:name,
    color:nationColor,
    aggression:culture.aggression,atWar:[],allies:[],culture:culture,
    bornYear:Math.floor(yearFloat)+1,
    /* Estado-nación: gobierno, líder, economía, ejército y estabilidad */
    gov:"tribu",leader:null,leaderTimer:rand(50,90),policy:"equilibrio",
    treasury:rand(60,220),prosperity:0.45,stability:0.72,military:0,
    territoryCells:0,territoryPct:0,warExhaustion:0,capitalName:null
  };
  t.flag=nationFlagFor(t);
  t.veneration=0; t.firstCrowned=false; t.firstAltar=false;
  tribes.push(t);
  return t;
}
/* Bandera de cada nacion: patron y tres colores derivados por
   semilla de su nombre e id (estable entre partidas guardadas).
   Se dibuja en Naciones, en la etiqueta de cada ciudad, ondeando
   en 3D sobre la capital y en la ficha del territorio. */
var FLAG_PATTERNS=["franjas","verticales","cruz","diagonal","sol","triangulo"];
function nationFlagFor(t){
  var h=hash2(t.id*17.31+3.7,(t.name||"").length*7.13+t.id);
  var idx=TRIBE_COLORS.indexOf(t.color);
  var secondary=TRIBE_COLORS[(idx+5+Math.floor(h*4))%TRIBE_COLORS.length];
  var accent=["#ffffff","#ffd166","#14213d","#f4f1de"][Math.floor(h*97)%4];
  return {pattern:FLAG_PATTERNS[Math.floor(h*FLAG_PATTERNS.length)%FLAG_PATTERNS.length],
    colors:[t.color,secondary,accent]};
}
function nationFlag(t){
  if(!t) return {pattern:"franjas",colors:["#888888","#ffffff","#ffd166"]};
  if(!t.flag||!t.flag.colors) t.flag=nationFlagFor(t);
  return t.flag;
}
function nationFlagSvg(t,w,h){
  var f=nationFlag(t),c=f.colors;
  w=w||30; h=h||20;
  var body="";
  if(f.pattern==="verticales")
    body='<rect width="10" height="20" fill="'+c[0]+'"/><rect x="10" width="10" height="20" fill="'+c[1]+'"/><rect x="20" width="10" height="20" fill="'+c[2]+'"/>';
  else if(f.pattern==="cruz")
    body='<rect width="30" height="20" fill="'+c[0]+'"/><rect x="12" width="6" height="20" fill="'+c[2]+'"/><rect y="7" width="30" height="6" fill="'+c[2]+'"/><rect x="13.5" width="3" height="20" fill="'+c[1]+'"/><rect y="8.5" width="30" height="3" fill="'+c[1]+'"/>';
  else if(f.pattern==="diagonal")
    body='<rect width="30" height="20" fill="'+c[0]+'"/><polygon points="0,20 30,0 30,20" fill="'+c[1]+'"/><polygon points="0,17 27,0 30,0 3,20 0,20" fill="'+c[2]+'"/>';
  else if(f.pattern==="sol")
    body='<rect width="30" height="20" fill="'+c[0]+'"/><circle cx="15" cy="10" r="5.2" fill="'+c[2]+'"/><circle cx="15" cy="10" r="2.6" fill="'+c[1]+'"/>';
  else if(f.pattern==="triangulo")
    body='<rect width="30" height="10" fill="'+c[0]+'"/><rect y="10" width="30" height="10" fill="'+c[1]+'"/><polygon points="0,0 13,10 0,20" fill="'+c[2]+'"/>';
  else
    body='<rect width="30" height="7" fill="'+c[0]+'"/><rect y="7" width="30" height="6" fill="'+c[1]+'"/><rect y="13" width="30" height="7" fill="'+c[2]+'"/>';
  return '<svg class="nation-flag" viewBox="0 0 30 20" width="'+w+'" height="'+h+
    '" role="img" aria-label="Bandera de los '+(t?t.name:"")+'">'+body+
    '<rect width="30" height="20" fill="none" stroke="rgba(255,255,255,.45)"/></svg>';
}
/* Color propio de cada ciudad: tono derivado por semilla del color
   nacional (mezcla con el segundo color de su bandera, mas claro u
   oscuro segun la ciudad). Asi el territorio se divide por ciudad
   dentro del color del pais, como provincias en un mapa politico. */
function cityShadeColor(c){
  var t=tribes[c.tribe];
  var base=t?t.color:"#ffffff";
  var key=base+"|"+c.seed;
  if(c._shadeKey===key&&c._shade) return c._shade;
  var h=hash2(c.seed*0.0137,7.31);
  var flag=nationFlag(t);
  var mixed=mixColorHex(base,flag.colors[1],0.16+h*0.30);
  var shade=h<0.5?mixColorHex(mixed,"#ffffff",0.10+h*0.34)
                 :mixColorHex(mixed,"#101830",0.08+(h-0.5)*0.42);
  c._shadeKey=key; c._shade=shade;
  return shade;
}
function mixColorHex(a,b,t){
  var ra=hexToRgb(a),rb=hexToRgb(b);
  function ch(i){ return Math.round(ra[i]+(rb[i]-ra[i])*t); }
  return "#"+[ch(0),ch(1),ch(2)].map(function(v){
    return ("0"+clamp(v,0,255).toString(16)).slice(-2);
  }).join("");
}
function ensureLeader(t,reason){
  if(t.leader&&!reason) return t.leader;
  var agg=nationAggregates(t);
  var candidates=humans.filter(function(hu){ return hu.tribe===t.id&&hu.age>=16; });
  var person=candidates.length?choice(candidates):null;
  var c=t.culture||{aggression:0.5,curiosity:0.5,cooperation:0.5,wisdom:0.5,trade:0.5};
  t.leader={
    name:person?person.name:personName(),
    age:person?Math.round(person.age):Math.round(rand(28,58)),
    charisma:clamp(0.35+c.cooperation*0.5+rand(-0.15,0.25),0.05,1),
    economy:clamp(0.30+c.trade*0.55+rand(-0.15,0.25),0.05,1),
    military:clamp(0.30+c.aggression*0.6+rand(-0.15,0.25),0.05,1),
    science:clamp(0.30+c.wisdom*0.6+rand(-0.15,0.25),0.05,1),
    corruption:clamp(rand(0.02,0.45)-c.cooperation*0.18,0,0.8),
    popularity:clamp(0.45+(t.stability||0.7)*0.35+rand(-0.12,0.12),0.05,0.98),
    sinceYear:Math.floor(yearFloat)+1
  };
  t.leaderTimer=t.gov==="republica"||t.gov==="federacion"?rand(65,105):
    t.gov==="dictadura"?rand(45,90):rand(90,180);
  if(reason&&agg.cities>0){
    logEvent(reason+": "+leaderTitle(t,agg)+" "+t.leader.name+" gobierna ahora a los "+t.name+".","major");
  }
  if((t.gov==="republica"||t.gov==="federacion")&&!flags.firstPresident){
    flags.firstPresident=true;
    toast("🗳 Primer presidente: "+t.leader.name+" de los "+t.name);
    logEvent("Los "+t.name+" celebran elecciones y eligen a su primer presidente, "+t.leader.name+".","major");
  }
  return t.leader;
}
function updateGovernment(t,agg){
  var old=t.gov, c=t.culture;
  var gov="tribu";
  if(agg.tech>=45||agg.pop>5200){
    gov=agg.cities>=4&&c.cooperation>0.55?"federacion":"republica";
    if(c.aggression>0.78&&agg.cities>=4) gov="imperio";
    if((t.stability||0.7)<0.30&&c.aggression>0.55) gov="dictadura";
  }else if(agg.tech>=22||agg.pop>1600){
    gov=c.cooperation>0.72&&c.wisdom>0.6?"consejo":"reino";
    if((t.stability||0.7)<0.28&&c.aggression>0.6) gov="dictadura";
  }else if(agg.tech>=8||agg.cities>=1||agg.pop>350){
    gov="jefatura";
  }
  if(gov!==old){
    t.gov=gov;
    if(gov==="republica"||gov==="federacion"){
      t.leader=null;
      ensureLeader(t,agg.cities>0?"Elecciones en la nueva "+govLabel(t)+" de los "+t.name:null);
    }else ensureLeader(t);
    if(agg.cities>0){
      logEvent("Los "+t.name+" se convierten en "+govLabel(t)+
        (agg.capital?", con capital en "+agg.capital.name:"")+
        ". Gobierna "+leaderTitle(t,agg)+" "+t.leader.name+".","major");
    }
    buildingsDirty=true;
  }
}
function choosePolicy(t,agg){
  var c=t.culture, L=t.leader||{economy:0.5,military:0.5,science:0.5};
  var scores={
    "equilibrio":0.45,
    "agricultura":(agg.food<0.5?1.15:0.35)+c.cooperation*0.25,
    "industria":agg.tech>30?0.45+L.economy*0.55:0.12,
    "ciencia":0.25+c.wisdom*0.65+L.science*0.45,
    "comercio":0.25+c.trade*0.7+L.economy*0.4,
    "militar":(t.atWar.length?1.25:0.22)+c.aggression*0.55+L.military*0.4,
    "bienestar":agg.happiness<0.55?1.0:0.30+c.cooperation*0.4,
    "expansión":0.20+c.curiosity*0.55+(agg.cities<3?0.35:0)
  };
  var best="equilibrio",bestV=-1;
  Object.keys(scores).forEach(function(k){
    var v=scores[k]*rand(0.82,1.18);
    if(v>bestV){ bestV=v; best=k; }
  });
  if(best!==t.policy&&agg.cities>0&&Math.random()<0.55){
    logEvent(leaderTitle(t,agg)+" "+(t.leader?t.leader.name:"")+" de los "+t.name+
      " pone el rumbo en "+best+".");
  }
  t.policy=best;
}
function relationKey(a,b){ return a<b?a+"-"+b:b+"-"+a; }
function getRelation(a,b){
  var k=relationKey(a,b);
  if(relations[k]===undefined) relations[k]=rand(-38,28);
  return relations[k];
}
function addRelation(a,b,delta){
  var k=relationKey(a,b);
  relations[k]=clamp(getRelation(a,b)+delta,-100,100);
  return relations[k];
}
/* El corazón del estado: impuestos, ejército, prosperidad y estabilidad.
   Lo que decide el líder y el clima se nota en cada ciudad. */
function nationTick(dt){
  /* Territorio real: celdas de tierra bajo cada bandera */
  var landCells=0;
  tribes.forEach(function(t){ t.territoryCells=0; });
  for(var i=0;i<GN;i++){
    if(height[i]>seaLevel){
      landCells++;
      if(owner[i]>=0&&tribes[owner[i]]) tribes[owner[i]].territoryCells++;
    }
  }
  tribes.forEach(function(t){
    var agg=nationAggregates(t);
    t.territoryPct=landCells?t.territoryCells/landCells:0;
    if(!agg.cities&&!agg.members) return;
    ensureLeader(t);
    updateGovernment(t,agg);
    updateFirstVeneration(t,agg,dt);
    if(Math.random()<0.4) choosePolicy(t,agg);
    t.capitalName=agg.capital?agg.capital.name:null;
    var L=t.leader;
    /* Prosperidad: comida, tecnología, infraestructura, comercio y clima */
    var tradeBonus=0;
    tribes.forEach(function(o){
      if(o.id!==t.id&&getRelation(t.id,o.id)>35&&t.atWar.indexOf(o.id)<0) tradeBonus+=0.05;
    });
    var climatePenalty=clamp(Math.abs(climate.tempOffset)/22,0,0.35)+
      (activeEvent&&activeEvent.id==="pandemia"?0.22:0)+
      (activeEvent&&activeEvent.id==="edadDorada"?-0.18:0);
    var lifeSummary=typeof lifeNationSummary==="function"?lifeNationSummary(t):null;
    if(lifeSummary) t.lifeSummary=lifeSummary;
    var targetProsperity=clamp(
      agg.food*0.30+agg.tech/100*0.21+agg.infra*0.17+agg.happiness*0.13+
      (lifeSummary&&lifeSummary.people?
        lifeSummary.happiness*0.08+lifeSummary.health*0.05+
        lifeSummary.education*0.04+lifeSummary.employment*0.05:0.11)+
      tradeBonus+L.economy*0.14-L.corruption*0.16-climatePenalty-
      (t.atWar.length?0.14:0)+(t.policy==="industria"||t.policy==="comercio"?0.06:0),
      0.04,1);
    t.prosperity=clamp(t.prosperity+(targetProsperity-t.prosperity)*0.22,0.03,1);
    /* Tesoro: impuestos menos ejército, obras y corrupción */
    var income=agg.pop*(0.0011+agg.tech*0.000060)*(0.45+t.prosperity)*(t.policy==="comercio"?1.3:1);
    var upkeep=(t.military||0)*0.0060+agg.cities*0.28+(t.policy==="bienestar"?agg.pop*0.00045:0);
    t.treasury=clamp((t.treasury||0)+(income-upkeep)*dt*(1-L.corruption*0.55),-600,100000);
    /* Dinero total producido en su historia: la llave de la rama
       Inteligencia y Sabiduria (mv-17). Partidas antiguas entran
       con una estimacion para no perder su progreso. */
    if(t.incomeTotal===undefined)
      t.incomeTotal=Math.max(0,t.treasury||0)*8+agg.pop*4+agg.tech*agg.tech*10;
    t.incomeTotal+=Math.max(0,income)*dt;
    t.incomeRate=income-upkeep;
    /* Ejército permanente según población, tecnología y amenaza */
    var armyTarget=agg.pop*(0.018+t.culture.aggression*0.030+(t.atWar.length?0.045:0)+
      (t.policy==="militar"?0.035:0))*(0.55+agg.tech/85);
    if(t.treasury<0) armyTarget*=0.55;
    t.military=Math.max(0,(t.military||0)+(armyTarget-(t.military||0))*0.16);
    /* Estabilidad y popularidad del líder */
    var targetStability=clamp(0.30+agg.happiness*0.34+agg.food*0.20+t.prosperity*0.22+(t.veneration||0)*0.09+
      L.charisma*0.16-L.corruption*0.24-(t.atWar.length?0.16:0)-
      (t.treasury<0?0.16:0)-climatePenalty*0.7,0.03,1);
    t.stability=clamp((t.stability||0.7)+(targetStability-(t.stability||0.7))*0.18,0.02,1);
    L.popularity=clamp(L.popularity+((t.stability*0.6+t.prosperity*0.4)-L.popularity)*0.10,0.02,0.99);
    L.age+=dt*0.35;
    if(t.prosperity>0.74&&t.stability>0.68&&agg.pop>1800&&!flags.prosperous){
      flags.prosperous=true;
      logEvent("Los "+t.name+" son una nación próspera y estable bajo "+leaderTitle(t,agg)+" "+L.name+".","major");
      toast("✦ Nación próspera: los "+t.name);
    }
    /* Invertir el tesoro en infraestructura de sus ciudades */
    if(t.treasury>260&&agg.cities>0){
      var city=choice(cities.filter(function(c){return c.tribe===t.id;}));
      if(city&&(city.infra||0.55)<1){
        city.infra=clamp((city.infra||0.55)+0.10,0,1);
        t.treasury-=120;
        if(city.project) city.projectProgress+=5;
        buildingsDirty=true;
      }
    }
    /* Fin del mandato: elecciones, sucesión, golpe o revolución.
       Si El Primero es Rey eterno, nadie lo sucede ni lo depone. */
    if(t.firstCrowned){ t.leaderTimer=Math.max(t.leaderTimer,60); }
    t.leaderTimer-=dt;
    var crisis=t.stability<0.24&&Math.random()<dt*0.010;
    if(t.leaderTimer<=0||L.age>92||crisis){
      if(crisis&&t.gov!=="republica"&&t.gov!=="federacion"){
        t.gov=t.culture.aggression>0.6?"dictadura":"republica";
        t.stability=clamp(t.stability+0.18,0,1);
        t.treasury*=0.72;
        cities.forEach(function(c){ if(c.tribe===t.id) c.happiness=clamp(c.happiness-0.10,0.1,1); });
        ensureLeader(t,"Revolución en los "+t.name+": cae el gobierno anterior");
        toast("Revolución en los "+t.name);
      }else if(t.gov==="republica"||t.gov==="federacion"){
        ensureLeader(t,L.popularity>0.55?"Elecciones: el pueblo renueva su confianza":"Elecciones: cambio de gobierno");
      }else if(t.gov==="dictadura"&&Math.random()<0.4){
        ensureLeader(t,"Golpe de estado entre los "+t.name);
      }else{
        ensureLeader(t,"Sucesión en los "+t.name);
      }
      buildingsDirty=true;
    }
  });
  renderNations();
}
/* ---------- Veneracion a El Primero ----------
   Eres inmortal y las civilizaciones lo saben. La veneracion de
   cada nacion crece con el tiempo, mas rapido en tu propio pueblo,
   cerca de ti, con tecnologia y con cultura sabia. Al cruzar
   umbrales: te levantan un altar en la capital (y luego en cada
   ciudad), tu pueblo te corona Rey eterno (gobiernas para siempre,
   sin elecciones ni golpes que te depongan) y la fe, la estabilidad
   y la felicidad suben. Nadie te ataca: eres respetado. */
function updateFirstVeneration(t,agg,dt){
  if(t.veneration===undefined) t.veneration=0;
  var first=(typeof firstEntity==="function")?firstEntity():null;
  if(!first||(!agg.cities&&!agg.members)) return;
  var home=first.tribe===t.id;
  var near=agg.capital&&angDist(first.lat,first.lon,agg.capital.lat,agg.capital.lon)<0.55;
  var wisdom=t.culture?t.culture.wisdom:0.5;
  var rate=(home?0.0042:0.0016)+(near?0.0026:0)+
    (agg.tech/100)*0.0022+wisdom*0.0016;
  t.veneration=clamp(t.veneration+rate*dt*(1-t.veneration),0,1);
  /* Altar en la capital y, con mas veneracion, en cada ciudad */
  if(agg.capital&&t.veneration>=0.35){
    var altarCities=cities.filter(function(c){ return c.tribe===t.id; })
      .sort(function(a,b){ return b.pop-a.pop; });
    var want=t.veneration>=0.72?altarCities.length:1;
    var placed=0;
    altarCities.forEach(function(c){
      if(c.structures.indexOf("altar")>=0){ placed++; return; }
      if(placed<want){
        c.structures.push("altar"); placed++;
        buildingsDirty=true;
        if(!t.firstAltar){
          t.firstAltar=true;
          logEvent("Los "+t.name+" levantan un altar a "+first.name+
            ", El Primero, en "+c.name+": lo adoran como a un dios vivo que camina entre ellos.","major");
          toast("🛕 Los "+t.name+" te levantan un altar en "+c.name);
          burst(c.lat,c.lon,"#ffd166",26,0.05,0.05);
          gainFaith(14);
        }else{
          logEvent(c.name+" levanta su propio altar a "+first.name+", El Primero.");
        }
      }
    });
  }
  /* Tu pueblo te corona Rey eterno */
  if(home&&!t.firstCrowned&&t.veneration>=0.55&&agg.cities>=1){
    t.firstCrowned=true;
    t.leader={name:first.name,age:Math.round(first.age),
      charisma:0.95,economy:0.85,military:0.85,science:0.95,
      corruption:0,popularity:0.98,sinceYear:Math.floor(yearFloat)+1};
    t.leaderTimer=9999;
    t.stability=clamp((t.stability||0.7)+0.12,0,1);
    logEvent("¡Los "+t.name+" coronan a "+first.name+
      ", El Primero, como su Rey eterno! Nadie lo sucedera: es inmortal y gobierna para siempre.","major");
    toast("👑 Te coronan Rey eterno de los "+t.name);
    if(agg.capital) burst(agg.capital.lat,agg.capital.lon,"#ffd166",40,0.06,0.06);
    gainFaith(22);
    if(typeof markFirstLegacy==="function")
      markFirstLegacy("Los "+t.name+" lo coronan Rey eterno.");
    buildingsDirty=true; renderNations();
  }
  if(t.firstCrowned&&t.leader){
    t.leader.name=first.name;
    t.leader.popularity=clamp(t.leader.popularity+(0.98-t.leader.popularity)*0.05,0,0.99);
    t.leader.corruption=0;
  }
  /* Respeto entre naciones que te veneran: la fe compartida acerca */
  if(t.veneration>=0.6){
    tribes.forEach(function(o){
      if(o.id!==t.id&&(o.veneration||0)>=0.6&&t.atWar.indexOf(o.id)<0)
        addRelation(t.id,o.id,dt*0.012);
    });
  }
}
function mergeNations(a,b){
  /* b se une a a: ciudades, habitantes y territorio cambian de bandera */
  cities.forEach(function(c){ if(c.tribe===b.id){ c.tribe=a.id; c.labelKey=""; } });
  humans.forEach(function(hu){ if(hu.tribe===b.id) hu.tribe=a.id; });
  for(var i=0;i<GN;i++) if(owner[i]===b.id) owner[i]=a.id;
  a.treasury=(a.treasury||0)+(b.treasury||0);
  a.military=(a.military||0)+(b.military||0);
  b.atWar=[]; b.allies=[];
  a.atWar=a.atWar.filter(function(id){ return id!==b.id; });
  textureDirty=true; buildingsDirty=true;
  logEvent("Unificación histórica: los "+b.name+" se unen a los "+a.name+" en una sola nación.","major");
  toast("Unificación: "+a.name+" + "+b.name);
  renderNations();
}
function cityName(coastal){
  var first=coastal?choice(["Puerto","Bahía","Costa","Villa","Nueva"]):choice(CITY_A);
  var name=first+" "+choice(CITY_B), guard=0;
  while(usedCityNames[name]&&guard++<40) name=choice(CITY_A)+" "+choice(CITY_B);
  usedCityNames[name]=true;
  return name;
}
function spawnHuman(lat,lon,tribeId,settler,parent,mate){
  var spotH=findHabitatSpot("human",lat,lon);
  if(spotH){ lat=spotH.lat; lon=spotH.lon; }
  else if(parent){ lat=parent.lat; lon=parent.lon; }
  var genes=parent?inheritGenes(parent.genes,mate?mate.genes:null):randomGenes("human");
  var gen=parent?Math.max(parent.gen,mate?mate.gen:parent.gen)+1:1;
  var hu={
    id:nextAgentId++,kind:"human",name:personName(),
    lat:lat,lon:wrapLon(lon),heading:rand(0,Math.PI*2),
    tribe:tribeId,energy:parent?rand(62,82):rand(72,96),
    age:parent?0:rand(14,34),gen:gen,genes:genes,
    size:parent?0.45:rand(0.9,1.08)*genes.size,
    homeLat:parent?parent.homeLat:lat,homeLon:parent?parent.homeLon:lon,
    settler:!!settler,role:settler?"colono":null,xp:0,level:1,
    hunger:rand(15,45),thirst:rand(10,40),rest:rand(10,40),social:rand(10,45),
    state:"despertando a la vida",task:null,targetLat:null,targetLon:null,
    timer:rand(0.2,1.4),decide:rand(0.1,0.7),phase:rand(0,6.28),
    breedCd:parent?rand(125,190)/speciesPace("human"):rand(35,75)/speciesPace("human"),partnerId:null,carry:0,
    parentIds:parent?[parent.id].concat(mate?[mate.id]:[]):[],childrenIds:[],spouseId:null,
    memFood:null,memDanger:null,memWater:null,alt:0.004,jump:0
  };
  if(!hu.role) hu.role=pickRole(hu);
  /* Rasgos diseñados por el jugador: se heredan con mutaciones.
     Solo en su planeta; los mundos ajenos conservan su identidad. */
  if(typeof guideState!=="undefined"&&guideState&&guideState.custom&&guideState.custom.applied&&
     guideOnHomePlanet()&&!guideObserverLocked()){
    var parentTraits=(parent&&parent.traits)||(mate&&mate.traits)||null;
    hu.traits=individualTraitsFromDesign(guideState.custom,parentTraits);
    if(!parent) applyCustomGenes(hu.genes,guideState.custom);
    hu.size=clamp(hu.size*(0.9+hu.traits.height*0.12),0.35,1.65);
  }
  hu.lineageFirst=!!((parent&&(parent.isFirst||parent.lineageFirst))||
    (mate&&(mate.isFirst||mate.lineageFirst)));
  humans.push(hu);
  if(typeof ensureLifeIdentity==="function"){
    ensureLifeIdentity(hu,parent,mate);
    if(parent&&typeof lifeRegisterBirth==="function") lifeRegisterBirth(hu,parent,mate);
  }
  speciesEvo.human.born++;
  if(gen>speciesEvo.human.gen) speciesEvo.human.gen=gen;
  if(gen>=2&&!flags.secondGen){
    flags.secondGen=true;
    logEvent("Nace "+hu.name+", de la segunda generación: hereda los rasgos de sus padres, con pequeñas diferencias.","major");
    toast("Nueva generación: "+hu.name+" hereda rasgos de sus padres");
  }
  return hu;
}
/* Inventos = habilidades de la rama Inteligencia y Sabiduria
   (mv-17): mismos nombres y umbrales. Aprenderlas exige ademas
   la puerta de la nacion (poblacion, obras y dinero producido);
   wisdomGateCity() frena la tecnologia si la puerta esta cerrada. */
var INVENTIONS=[
  {tech:6,name:"el fuego controlado"},{tech:12,name:"las herramientas y la caza organizada"},
  {tech:18,name:"la agricultura y los graneros"},{tech:24,name:"la alfarería y el agua canalizada"},
  {tech:30,name:"la rueda y los caminos"},{tech:36,name:"la escritura y las escuelas"},
  {tech:42,name:"la navegación a vela"},{tech:48,name:"la metalurgia y las forjas"},
  {tech:54,name:"la medicina y los hospitales"},{tech:60,name:"la imprenta y las universidades"},
  {tech:66,name:"el vapor y las fábricas"},{tech:72,name:"la electricidad y el alumbrado"},
  {tech:76,name:"el automóvil"},{tech:82,name:"la aviación"},
  {tech:85,name:"las telecomunicaciones y las redes"},{tech:88,name:"la cohetería"},
  {tech:91,name:"los satélites y la órbita"},{tech:93,name:"las estaciones y la minería espacial"},
  {tech:94,name:"la ingeniería interplanetaria"},{tech:95,name:"la levitación urbana: autos voladores"},
  {tech:96,name:"las armas orbitales pesadas"},{tech:97,name:"la energía de fusión"},
  {tech:99,name:"la propulsión interestelar"}
];
var CITY_PROJECTS=[
  {id:"granero",name:"un granero",need:function(c){return c.food<0.55;},apply:function(c){c.food=clamp(c.food+0.16,0,1.4);}},
  {id:"muralla",name:"una muralla",need:function(c){var t=tribes[c.tribe];return t&&t.atWar.length>0;},apply:function(c){c.happiness=clamp(c.happiness+0.12,0.1,1);}},
  {id:"puerto",name:"un puerto",need:function(c){return c.coastal;},apply:function(c){c.tech=clamp(c.tech+0.7,0,100);}},
  {id:"biblioteca",name:"una biblioteca",need:function(c){return c.tech>28;},apply:function(c){c.tech=clamp(c.tech+1,0,100);}},
  {id:"mercado",name:"un mercado",need:function(c){return cities.length>1;},apply:function(c){c.pop*=1.06;c.happiness=clamp(c.happiness+0.1,0.1,1);}},
  {id:"templo",name:"un templo",need:function(c){return c.happiness<0.72;},apply:function(c){c.happiness=clamp(c.happiness+0.2,0.1,1);gainFaith(8);}},
  {id:"observatorio",name:"un observatorio",need:function(c){return c.tech>46;},apply:function(c){c.tech=clamp(c.tech+1.2,0,100);}},
  {id:"acueducto",name:"un acueducto",need:function(c){return c.pop>900;},apply:function(c){c.food=clamp(c.food+0.1,0,1.4);c.happiness=clamp(c.happiness+0.08,0.1,1);}},
  {id:"escuela",name:"una escuela",need:function(c){return c.tech>16&&c.pop>420;},apply:function(c){c.tech=clamp(c.tech+0.8,0,100);c.happiness=clamp(c.happiness+0.07,0.1,1);}},
  {id:"hospital",name:"un hospital",need:function(c){return c.tech>40&&c.pop>800;},apply:function(c){c.happiness=clamp(c.happiness+0.14,0.1,1);c.pop*=1.05;}},
  {id:"cuartel",name:"un cuartel militar",need:function(c){var t=tribes[c.tribe];return c.tech>12&&(t&&(t.atWar.length>0||t.policy==="militar"||t.culture.aggression>0.55));},apply:function(c){var t=tribes[c.tribe];if(t)t.military=(t.military||0)+c.pop*0.03;c.happiness=clamp(c.happiness+0.04,0.1,1);}},
  {id:"fabrica",name:"una fábrica",need:function(c){return c.tech>40&&c.pop>1400;},apply:function(c){c.tech=clamp(c.tech+0.7,0,100);var t=tribes[c.tribe];if(t)t.treasury=(t.treasury||0)+180;c.happiness=clamp(c.happiness-0.03,0.1,1);}},
  {id:"parque",name:"un parque central",need:function(c){return c.tech>20&&c.pop>700&&c.happiness<0.85;},apply:function(c){c.happiness=clamp(c.happiness+0.13,0.1,1);}},
  {id:"farolas",name:"alumbrado en las calles",need:function(c){return c.tech>62&&c.pop>1200;},apply:function(c){c.happiness=clamp(c.happiness+0.08,0.1,1);c.infra=clamp((c.infra||0.55)+0.12,0,1);}},
  {id:"universidad",name:"una universidad",need:function(c){return c.tech>50&&c.pop>1800;},apply:function(c){c.tech=clamp(c.tech+2.2,0,100);c.happiness=clamp(c.happiness+0.08,0.1,1);}},
  {id:"comisaria",name:"una comisaría",need:function(c){var t=tribes[c.tribe];return c.tech>20&&c.pop>900;},apply:function(c){var t=tribes[c.tribe];if(t)t.stability=clamp((t.stability||0.7)+0.05,0.03,1);c.happiness=clamp(c.happiness+0.09,0.1,1);}},
  {id:"bomberos",name:"una estación de bomberos",need:function(c){return c.tech>26&&c.pop>1100;},apply:function(c){c.infra=clamp((c.infra||0.55)+0.1,0,1);c.happiness=clamp(c.happiness+0.09,0.1,1);}},
  {id:"centroTecnologico",name:"un distrito tecnológico",need:function(c){return c.tech>68&&c.pop>2600;},apply:function(c){c.tech=clamp(c.tech+2.6,0,100);c.infra=clamp((c.infra||0.55)+0.08,0,1);var t=tribes[c.tribe];if(t)t.treasury=(t.treasury||0)+240;}},
  {id:"zonaMilitar",name:"una zona militar",need:function(c){var t=tribes[c.tribe];return c.tech>30&&c.pop>1600&&(t&&(t.atWar.length>0||t.policy==="militar"||t.culture.aggression>0.45));},apply:function(c){var t=tribes[c.tribe];if(t){t.military=(t.military||0)+c.pop*0.05;t.stability=clamp((t.stability||0.7)+0.03,0.03,1);}c.happiness=clamp(c.happiness+0.04,0.1,1);}}
];
/* ---------- Territorio urbano expansible ----------
   Cada ciudad tiene un territorio propio, distinto del territorio
   nacional: nace como un casco pequeno y SE EXPANDE SOBRE EL
   TERRENO por niveles cuando poblacion, tecnologia, comida,
   infraestructura y prosperidad lo sostienen (pedido del dueno,
   2026-12-20: las ciudades deben verse crecer en el suelo, no
   quedarse en su casco). El objetivo ya empuja desde que nace y
   el radio real avanza a ritmo visible (no salta con la formula):
   mv-07 lo dibuja por colores de zona —civica, comercial,
   residencial, industrial y parques— y los edificios ocupan casi
   todo el territorio, asi que cada anillo nuevo se llena de
   barrios. La franja exterior se ve palida y punteada mientras
   esta en expansion. Guerra, pandemia y clima extremo lo frenan;
   solo una crisis sostenida abandona las afueras. */
var CITY_TERRITORY_LEVELS=[
  {radius:0.030,label:"casco inicial"},
  {radius:0.040,label:"primeros barrios"},
  {radius:0.052,label:"ciudad en expansión"},
  {radius:0.066,label:"gran territorio urbano"},
  {radius:0.082,label:"metrópoli territorial"},
  {radius:0.100,label:"región urbana"}
];
function cityTerritoryTarget(c){
  var stage=c.tech>=93?5:c.tech>=76?4:c.tech>=60?3:c.tech>=36?2:c.tech>=12?1:0;
  var nation=tribes[c.tribe];
  var target=0.031+stage*0.0075+
    Math.min(0.020,Math.sqrt(Math.max(0,c.pop))*0.00013)+
    c.tech*0.00016+
    ((c.infra===undefined?0.55:c.infra)-0.55)*0.006+
    ((c.prosperity||0.45)-0.45)*0.007+
    (c.happiness-0.65)*0.005;
  if(nation&&nation.policy==="expansión") target+=0.004;
  else if(nation&&(nation.policy==="industria"||nation.policy==="comercio")) target+=0.0015;
  /* Minimo por encima del casco inicial (0.030): hasta la ciudad
     recien fundada tiene suelo nuevo que reclamar y se le nota. */
  return clamp(target,0.033,0.122);
}
function cityTerritoryLevelFor(radius){
  var level=1;
  CITY_TERRITORY_LEVELS.forEach(function(step,i){
    if(radius>=step.radius) level=i+1;
  });
  return level;
}
function ensureCityTerritory(c){
  var target=cityTerritoryTarget(c);
  if(!isFinite(c.territoryRadius)||c.territoryRadius<=0){
    /* Partidas antiguas: entran cerca de su tamano merecido, con
       margen para que la expansion se siga viendo en partida. */
    c.territoryRadius=clamp(Math.max(0.030,target*0.82),0.030,0.122);
  }
  c.territoryRadius=clamp(c.territoryRadius,0.026,0.122);
  c.territoryTarget=target;
  c.territoryLevel=cityTerritoryLevelFor(c.territoryRadius);
  return c.territoryRadius;
}
function cityTerritoryRadius(c){ return ensureCityTerritory(c); }
function cityTerritoryState(c){
  var radius=ensureCityTerritory(c);
  var level=c.territoryLevel;
  var step=CITY_TERRITORY_LEVELS[level-1];
  var next=CITY_TERRITORY_LEVELS[level]||null;
  return {
    radius:radius,target:c.territoryTarget,level:level,
    label:step?step.label:"territorio urbano",
    nextRadius:next?next.radius:null,
    progress:next?clamp((radius-step.radius)/(next.radius-step.radius),0,1):1,
    expanding:c.territoryTarget>radius+0.0035
  };
}
function updateCityTerritory(c,dt,context){
  context=context||{};
  var beforeLevel=c.territoryLevel||cityTerritoryLevelFor(ensureCityTerritory(c));
  var state=cityTerritoryState(c);
  var nation=tribes[c.tribe];
  if(state.target>state.radius){
    var policyBoost=nation&&nation.policy==="expansión"?1.35:
      nation&&nation.policy==="industria"?1.14:
      nation&&nation.policy==="bienestar"?1.08:1;
    var health=clamp(c.food,0.25,1.15)*
      (0.55+c.happiness*0.65)*
      (0.65+(c.infra===undefined?0.55:c.infra)*0.60)*
      (0.70+(c.prosperity||0.45)*0.60)*policyBoost;
    if(nation&&nation.atWar.length) health*=0.45;
    if(context.pandemic) health*=0.35;
    health*=1-clamp(context.climateHit||0,0,0.7)*0.55;
    /* Ritmo visible en partida: un nivel de territorio (banda de
       ~0.014) se gana en decenas de segundos con la ciudad sana,
       no en minutos invisibles; enferma o en guerra, casi para. */
    var rate=clamp(0.00062*health,0.00010,0.00140);
    c.territoryRadius=Math.min(state.target,state.radius+rate*dt);
  }else if(state.radius>state.target+0.006&&(c.food<0.30||c.pop<180)){
    /* Solo una crisis sostenida abandona las afueras; el territorio
       no parpadea por cada pequena variacion de poblacion. */
    c.territoryRadius=Math.max(state.target,state.radius-0.000055*dt);
  }
  c.territoryLevel=cityTerritoryLevelFor(c.territoryRadius);
  if(c.territoryLevel>beforeLevel){
    var step=CITY_TERRITORY_LEVELS[c.territoryLevel-1];
    logEvent(c.name+" expande su territorio urbano al nivel "+
      c.territoryLevel+" ("+(step?step.label:"nuevo distrito")+
      "): nuevos barrios por zonas se abren en sus afueras.","major");
    burst(c.lat,c.lon,"#ffd166",16,0.055,0.035);
    buildingsDirty=true;
    renderNations();
  }
  return cityTerritoryState(c);
}
/* ---------- Indice costero: formula de deteccion ----------
   Muestreo determinista en 32 rumbos x 6 anillos alrededor del
   centro. Para cada rumbo se busca la primera agua (distancia a la
   orilla) y se acumula un vector hacia el mar ponderado por
   1/(0.02+r): su direccion es el rumbo de la costa y su
   concentracion distingue bahia (agua por varios lados) de costa
   abierta. Indice costero:
     I = 0.40*aguaCerca(<=0.055) + 0.26*aguaMedia(<=0.11)
       + 0.34*exp(-distOrilla/0.045)
   Es costera si I>=0.34 y la orilla esta a <=0.085 rad del centro.
   La semilla de la ciudad solo pone el temblor del trazado: la
   deteccion es geometria pura, igual en cada redibujo. */
function coastProfileAt(lat,lon){
  var bearings=32;
  var rings=[0.018,0.035,0.055,0.08,0.11,0.15];
  var waterNear=0,nearN=0,waterMid=0,midN=0,waterOuter=0,outerN=0;
  var vx=0,vy=0,vw=0,shore=9;
  for(var b=0;b<bearings;b++){
    var ang=b/bearings*Math.PI*2;
    var found=9;
    for(var r=0.012;r<=0.18;r+=0.009){
      var p=offsetLatLon(lat,lon,ang,0,r);
      if(!isLand(cellAt(p.lat,p.lon))){ found=r; break; }
    }
    if(found<shore) shore=found;
    rings.forEach(function(rr,ri){
      var q=offsetLatLon(lat,lon,ang,0,rr);
      var water=!isLand(cellAt(q.lat,q.lon));
      if(ri<3){ nearN++; if(water)waterNear++; }
      if(ri<5){ midN++; if(water)waterMid++; }
      outerN++; if(water)waterOuter++;
      if(water){
        var wgt=1/(0.02+rr);
        vx+=Math.sin(ang)*wgt; vy+=Math.cos(ang)*wgt; vw+=wgt;
      }
    });
  }
  var nearFrac=nearN?waterNear/nearN:0;
  var midFrac=midN?waterMid/midN:0;
  var outerFrac=outerN?waterOuter/outerN:0;
  var index=clamp(0.40*nearFrac+0.26*midFrac+
    0.34*Math.exp(-Math.min(shore,0.3)/0.045),0,1);
  var concentration=vw?Math.hypot(vx,vy)/vw:0;
  var coastal=index>=0.34&&shore<=0.085;
  var kind=!coastal?"interior":
    outerFrac>0.60?"isla":
    outerFrac>0.42?"península":
    concentration<0.38?"bahía":"costa abierta";
  return {coastal:coastal,index:index,bearing:Math.atan2(vx,vy),
    shoreDist:shore>=9?null:shore,waterFrac:outerFrac,
    concentration:concentration,kind:kind,sea:seaLevel};
}
function ensureCityCoast(c){
  if(!c.coast||Math.abs((c.coast.sea||0)-seaLevel)>0.02){
    c.coast=coastProfileAt(c.lat,c.lon);
    c.coastal=c.coast.coastal;
    if(c.coastal&&c.spec!=="minera") c.spec="pesquera y comercial";
    c._identityKey="";
    /* El trazado se orienta al mar una sola vez: el frente urbano
       (+lz local) mira a la orilla y la ciudad se estira a lo largo
       de la costa en vez de apiñarse contra ella. */
    if(c.coastal&&!c._coastAligned){
      var jitter=(hash2(c.seed*0.0137,3.31)-0.5)*0.30;
      c.orientation=c.coast.bearing+jitter;
      c._coastAligned=true;
      buildingsDirty=true;
    }
  }
  return c.coast;
}
function citySpecialization(lat,lon){
  var mountain=false,fertile=0,n=0;
  brushCells(lat,lon,0.17,function(ci){
    if(isLand(ci)){
      if(height[ci]-seaLevel>0.34) mountain=true;
      fertile+=veg[ci]+farm[ci]; n++;
    }
  });
  var coast=coastProfileAt(lat,lon);
  return {coastal:coast.coastal,coast:coast,
    spec:mountain?"minera":coast.coastal?"pesquera y comercial":
    (n&&fertile/n>0.55?"agrícola":"artesana")};
}
/* El terreno se prepara para la ciudad: se nivela el centro hacia la
   altura típica del lugar, se despeja el casco urbano y se reclama el
   territorio, para que edificios y calles se asienten sobre la tierra
   y no floten ni se hundan en la ladera. */
function prepareCityTerrain(lat,lon,tribeId){
  var heights=[];
  brushCells(lat,lon,0.055,function(i){
    if(isLand(i)) heights.push(height[i]);
  });
  if(!heights.length) return;
  heights.sort(function(a,b){return a-b;});
  var target=clamp(heights[Math.floor(heights.length/2)],seaLevel+0.014,seaLevel+0.34);
  brushCells(lat,lon,0.062,function(i,w){
    if(isLand(i)||height[i]>seaLevel-0.03){
      height[i]=lerp(height[i],Math.max(target,height[i]-0.05),w*w*0.55);
      if(height[i]<=seaLevel&&w>0.55) height[i]=seaLevel+0.010;
    }
    if(w>0.45){ veg[i]*=0.35; farm[i]*=0.3; }
    if(isLand(i)&&w>0.18) owner[i]=tribeId;
  });
  textureDirty=true; terrainDirty=true;
}
function foundCity(lat,lon,tribeId,quiet){
  var geo=citySpecialization(lat,lon);
  var c={
    name:cityName(geo.coastal),lat:lat,lon:wrapLon(lon),tribe:tribeId,
    pop:rand(55,120),tech:rand(1,4),food:0.6,happiness:0.7,
    age:0,smokeTimer:rand(0,2),launchedRocket:false,
    coastal:geo.coastal,spec:geo.spec,project:null,projectProgress:0,
    inventions:0,stores:0,infra:0.55,prosperity:0.45,
    /* Semilla y orientación fijas: el trazado 3D de la ciudad es
       estable entre redibujos y crece sin que las casas salten. */
    seed:Math.floor(rand(1,100000)),
    orientation:geo.coastal?geo.coast.bearing+rand(-0.15,0.15):rand(0,Math.PI),
    coast:geo.coast,_coastAligned:!!geo.coastal,
    /* Territorio urbano inicial: crecerá por niveles y se verá
       por colores de zona alrededor del casco construido. */
    territoryRadius:0.030,territoryTarget:0.030,territoryLevel:1,
    structures:[],labelSprite:null,labelKey:""
  };
  c.inventions=INVENTIONS.filter(function(inv){ return c.tech>=inv.tech; }).length;
  prepareCityTerrain(lat,lon,tribeId);
  cities.push(c);
  buildingsDirty=true;
  if(!quiet){
    var t=tribes[tribeId];
    logEvent("Los "+(t?t.name:"habitantes")+" fundan "+c.name+", ciudad "+c.spec+
      (c.coastal?" ("+c.coast.kind+", índice costero "+c.coast.index.toFixed(2)+")":"")+".","major");
    toast("🏛 Se fundó "+c.name);
    burst(lat,lon,"#ffd166",22,0.05,0.03);
    sfx.bless();
  }
  renderNations();
  return c;
}
function nearestCity(lat,lon,maxDist,excludeTribe){
  var best=null,bestD=maxDist||9;
  cities.forEach(function(c){
    if(excludeTribe!==undefined&&c.tribe===excludeTribe) return;
    var d=angDist(lat,lon,c.lat,c.lon);
    if(d<bestD){ bestD=d; best=c; }
  });
  return best;
}
function cityFood(c){
  var sum=0,n=0;
  brushCells(c.lat,c.lon,0.16,function(i,w){
    if(isLand(i)){ sum+=(veg[i]*0.8+farm[i]*1.2+fert[i]*0.3)*w; n+=w; }
    else { sum+=0.35*w; n+=w; }
  });
  var base=n?sum/n:0.3;
  var w=weatherAt(c.lat,c.lon), temp=localTempAt(c.lat,c.lon);
  if(w.type==="lluvia") base*=1.14;
  if(w.type==="sequia"||w.type==="calor") base*=0.72;
  if(w.type==="nieve"||w.type==="frio") base*=0.78;
  if(temp>36||temp<-4) base*=0.80;
  base*=clamp(climate.rainFactor,0.45,1.5)*0.35+0.65;
  if(activeEvent&&activeEvent.id==="pandemia") base*=0.88;
  return clamp(base,0.03,1.35);
}
function claimTerritory(){
  cities.forEach(function(c){
    var nation=tribes[c.tribe];
    var expand=nation&&nation.policy==="expansión"?1.22:1;
    var nationalRadius=(0.10+Math.min(0.30,Math.sqrt(c.pop)/260)+c.tech*0.0012+
      (nation?(nation.prosperity||0.5)*0.035:0))*expand;
    /* El territorio urbano manda como mínimo local: al expandirse
       la ciudad reclama de verdad el suelo de sus nuevos barrios. */
    var radius=Math.max(nationalRadius,cityTerritoryRadius(c)*1.08);
    brushCells(c.lat,c.lon,radius,function(i,w,clat,clon){
      if(!isLand(i)) return;
      if(owner[i]===-1){ owner[i]=c.tribe; textureDirty=true; }
      else if(owner[i]!==c.tribe){
        var t=tribes[c.tribe];
        if(t&&t.atWar.indexOf(owner[i])>=0&&Math.random()<0.10){
          owner[i]=c.tribe; textureDirty=true;
        }else if(t&&Math.random()<0.004){
          /* Fricción fronteriza: empujar la línea enfada al vecino */
          addRelation(c.tribe,owner[i],-0.7);
        }
      }
    });
  });
}
function techStage(tech){
  /* Edad de la civilizacion + tipo de asentamiento (mv-20) */
  if(typeof ageForTech==="function"){
    var age=ageForTech(tech);
    return age.name+" · "+age.settlement;
  }
  if(tech>=93) return "metrópoli espacial";
  if(tech>=76) return "gran ciudad";
  if(tech>=60) return "ciudad";
  if(tech>=36) return "pueblo";
  if(tech>=12) return "aldea";
  return "campamento";
}
/* Qué se ve en 3D según la inteligencia de cada asentamiento:
   la misma escala que usan los modelos, las carreteras y los vehículos. */
function transportLabel(c){
  var parts=[];
  if(c.tech>=95) parts.push("autos voladores");
  if(c.tech>=82) parts.push("aviones");
  if(c.tech>=76) parts.push("autos");
  if(c.coastal&&c.tech>=66) parts.push("cargueros");
  else if(c.coastal&&c.tech>=42) parts.push("barcos de vela");
  else if(c.coastal&&c.tech>=12) parts.push("canoas");
  if(c.tech>=60) parts.push("avenidas");
  else if(c.tech>=30) parts.push("carreteras y caminos");
  else if(c.tech>=18) parts.push("senderos");
  return parts.length?parts.join(", "):"a pie";
}
function updateCivilization(dt){
  /* Crecimiento, tecnología, colonos, cohetes */
  for(var i=cities.length-1;i>=0;i--){
    var c=cities[i];
    c.age+=dt;
    if(Math.random()<dt*0.25) c.food=cityFood(c);
    var tribeC=tribes[c.tribe];
    var nationBoost=tribeC?0.72+(tribeC.prosperity||0.5)*0.55+(tribeC.stability||0.7)*0.25:1;
    var wCity=weatherAt(c.lat,c.lon);
    var climateHit=clamp(Math.abs(climate.tempOffset)/26,0,0.45)+
      (wCity.type==="sequia"||wCity.type==="calor"||wCity.type==="nieve"||wCity.type==="frio"?0.22*wCity.severity:0);
    var pandemic=activeEvent&&activeEvent.id==="pandemia";
    var golden=activeEvent&&activeEvent.id==="edadDorada";
    /* Expandir el territorio abre suelo para barrios y servicios:
       una ciudad con mas territorio sostiene mas poblacion. */
    ensureCityCoast(c);
    var territory=updateCityTerritory(c,dt,{pandemic:pandemic,climateHit:climateHit});
    var cap=(220+c.tech*70+c.food*1500)*(0.75+(c.infra||0.55)*0.45)*nationBoost*
      (0.90+territory.radius*2.0);
    var growth=(c.food-0.30)*0.009+c.happiness*0.0025;
    growth*=nationBoost*(1-climateHit)*(pandemic?0.25:1)*(golden?1.7:(activeEvent&&activeEvent.id==="natalidad"?1.55:1));
    if(tribeC&&tribeC.policy==="bienestar") growth*=1.18;
    if(tribeC&&tribeC.policy==="agricultura") growth*=1.12;
    c.pop=clamp(c.pop+c.pop*growth*dt*(1-c.pop/cap),0,60000);
    if(pandemic){
      var medics=c.structures.indexOf("hospital")>=0?0.45:1;
      c.pop*=Math.max(0.2,1-dt*0.006*medics);
      c.happiness=clamp(c.happiness-dt*0.004,0.1,1);
    }
    c.prosperity=clamp((c.prosperity||0.45)+
      ((tribeC?tribeC.prosperity:0.5)*(0.7+(c.infra||0.55)*0.5)-c.prosperity)*dt*0.05,0.03,1);
    /* El clima extremo daña la infraestructura; se repara con prosperidad */
    if(wCity.severity>0.75&&Math.random()<dt*0.05){
      c.infra=clamp((c.infra||0.55)-0.05,0.15,1);
      buildingsDirty=true;
    }else if(Math.random()<dt*0.02){
      c.infra=clamp((c.infra||0.55)+dt*0.004*nationBoost,0.15,1);
    }
    var wisdom=tribeC&&tribeC.culture?tribeC.culture.wisdom:0.5;
    var specTech=c.spec==="minera"?1.15:c.spec==="pesquera y comercial"?1.1:1;
    var policyTech=tribeC&&tribeC.policy==="ciencia"?1.45:tribeC&&tribeC.policy==="industria"?1.2:1;
    var leaderScience=tribeC&&tribeC.leader?0.8+tribeC.leader.science*0.45:1;
    /* Investigar cuesta mas en cada era y depende del dinero que
       produce la nacion (wisdomRateMult, mv-17): facil al
       principio, reto creciente despues, sin aburrir. */
    c.tech=clamp(c.tech+dt*(0.014+Math.log10(c.pop+10)*0.015)*(c.food>0.35?1:0.4)*
      (0.75+wisdom*0.6)*specTech*speciesMods.human.intel*policyTech*leaderScience*
      researchBlessingMult()*((typeof interResearchMult==="number")?interResearchMult:1)*
      (typeof wisdomRateMult==="function"?wisdomRateMult(c):1)*
      (1-climateHit*0.6)*(golden?1.55:1),0,100);
    /* La puerta de la siguiente habilidad: sin cumplirla, la
       tecnologia se frena y nadie salta al espacio ni a volar. */
    if(typeof wisdomGateCity==="function") wisdomGateCity(c);
    /* Cada salto de inteligencia se ve en el mundo 3D y se cuenta */
    var transportTier=c.tech>=95?5:c.tech>=82?4:c.tech>=76?3:c.tech>=60?2:c.tech>=42?1:0;
    if(c._transportTier===undefined) c._transportTier=transportTier;
    if(transportTier>c._transportTier){
      c._transportTier=transportTier;
      var unlockMsg=[
        "",
        c.coastal?c.name+" bota sus primeros barcos de vela y abre rutas marítimas.":
          c.name+" traza carreteras de verdad entre sus calles.",
        c.name+" pavimenta avenidas: su trazado ya es de ciudad.",
        c.name+" pone autos y camiones a circular por sus carreteras.",
        c.name+" inaugura su aeropuerto: ya hay aviones entre ciudades.",
        c.name+" abre carriles aereos: los primeros autos voladores patrullan la ciudad."
      ][transportTier];
      if(unlockMsg) logEvent(unlockMsg,"major");
      buildingsDirty=true;
    }
    c.happiness=clamp(c.happiness+dt*0.01*((c.food>0.45?1:-1))+
      dt*0.006*((tribeC?tribeC.stability:0.7)-0.55)+
      (wCity.type==="lluvia"&&c.food>0.4?dt*0.003:0)-
      (wCity.severity>0.8?dt*0.010:0),0.1,1);
    if(c.stores>0){ c.stores=Math.max(0,c.stores-dt*0.4); c.food=clamp(c.food+dt*0.004,0,1.4); }
    /* Inventos: la tecnología tiene nombre y autor colectivo */
    /* Contador de habilidades aprendidas; el anuncio y la puerta
       viven en wisdomGateCity (mv-17). */
    c.inventions=INVENTIONS.filter(function(inv){ return c.tech>=inv.tech; }).length;
    /* Proyecto propio: la ciudad decide qué construir según su necesidad */
    if(!c.project&&c.pop>180&&Math.random()<dt*0.018){
      var options=CITY_PROJECTS.filter(function(p){ return p.need(c); });
      if(options.length){
        /* Si una puerta de sabiduria pide una obra, esa obra va
           primero: la ciudad sabe que le falta para avanzar. */
        var gateProject=null;
        if(c.wisdomBlocked&&typeof wisdomAbilityById==="function"){
          var gateAb=wisdomAbilityById(c.wisdomBlocked.id);
          if(gateAb&&gateAb.req.structureAny)
            gateProject=options.filter(function(p){
              return gateAb.req.structureAny.indexOf(p.id)>=0; })[0]||null;
        }
        c.project=gateProject||choice(options); c.projectProgress=0;
        logEvent(c.name+" decide construir "+c.project.name+".");
      }
    }
    if(c.project){
      c.projectProgress+=dt*(0.20+Math.log10(c.pop+10)*0.13);
      if(c.projectProgress>=72){
        logEvent(c.name+" inaugura "+c.project.name+".","major");
        if(c.structures.indexOf(c.project.id)<0) c.structures.push(c.project.id);
        c.project.apply(c);
        c.project=null; c.projectProgress=0;
        buildingsDirty=true;
        burst(c.lat,c.lon,"#a8ffb8",20,0.05,0.045);
      }
    }
    /* Cultivos alrededor, siguiendo el borde del territorio urbano */
    if(Math.random()<dt*0.5){
      var farmR=territory.radius*1.18;
      var aLat=c.lat+rand(-farmR,farmR), aLon=c.lon+rand(-farmR,farmR);
      var ci=cellAt(aLat,aLon);
      if(isLand(ci)&&height[ci]-seaLevel<0.3&&farm[ci]<0.4&&owner[ci]===c.tribe){
        farm[ci]=clamp(farm[ci]+0.35,0,1); textureDirty=true;
      }
    }
    /* Sin humo ni particulas ambientales: las ciudades y los
       habitantes no botan esporas (pedido del dueño, 2026-12-20).
       Solo quedan destellos puntuales de eventos y poderes. */
    /* Colonos fundan nuevas ciudades */
    if(c.pop>1600&&cities.length<26&&Math.random()<dt*0.0035){
      c.pop*=0.94;
      var settler=spawnHuman(c.lat,c.lon,c.tribe,true);
      var spot=findSettleSpot(c.lat,c.lon);
      if(spot){ settler.targetLat=spot.lat; settler.targetLon=spot.lon; }
      logEvent("Colonos de "+c.name+" parten a fundar una nueva ciudad.");
    }
    /* Terreno preparado para aeropuerto y plataforma: nivelado una vez */
    if(c.tech>=82&&!c._airportPrepared){
      var apSpot=airportOf(c);
      if(apSpot){ prepareCityTerrain(apSpot.lat,apSpot.lon,c.tribe); c._airportPrepared=true; buildingsDirty=true; }
    }
    if(c.tech>=88&&!c._padPrepared){
      var padSpot=launchPadOf(c);
      if(padSpot){ prepareCityTerrain(padSpot.lat,padSpot.lon,c.tribe); c._padPrepared=true; buildingsDirty=true; }
    }
    /* Cohete: solo tras desbloquear coheteria (88); satelites
       tras su propia habilidad (91). Nadie llega al espacio antes. */
    if(c.tech>=88&&c.pop>7000&&!c.launchedRocket){
      c.launchedRocket=true;
      launchRocket(c);
    }else if(launched&&c.tech>=91&&satelliteCount<14&&Math.random()<dt*0.0022){
      launchRocket(c,true);
    }
    if(c.pop<12){
      logEvent(c.name+" queda abandonada y se convierte en ruinas.","bad");
      if(c.labelSprite&&three.ready) three.globe.remove(c.labelSprite);
      cities.splice(i,1);
      buildingsDirty=true;
      renderNations();
    }
  }
  /* Guerras y comercio */
  timers.trade-=dt;
  if(timers.trade<=0){
    timers.trade=rand(3.5,6);
    diplomacyTick();
    renderNations();
  }
  timers.territory-=dt;
  if(timers.territory<=0){
    timers.territory=2.2;
    claimTerritory();
  }
}
function findSettleSpot(lat,lon){
  var best=null,bestScore=0.55;
  for(var t=0;t<60;t++){
    var aLat=clamp(lat+rand(-0.85,0.85),-1.25,1.25);
    var aLon=wrapLon(lon+rand(-0.85,0.85));
    var i=cellAt(aLat,aLon);
    if(!isLand(i)||height[i]-seaLevel>0.32) continue;
    if(nearestCity(aLat,aLon,0.30)) continue;
    var temp=cellTemp(i,aLat);
    if(temp<2||temp>36) continue;
    var score=veg[i]+fert[i]*0.6+moist[i]*0.4;
    if(score>bestScore){ bestScore=score; best={lat:aLat,lon:aLon}; }
  }
  return best;
}
function relationMetaFor(a,b){
  var k=relationKey(a,b);
  if(!relationMeta[k]) relationMeta[k]={
    grudge:0,embargoUntil:0,pactUntil:0,war:null,lastIncident:-999,incidents:0
  };
  return relationMeta[k];
}
function relationLabel(ta,tb){
  if(ta.atWar.indexOf(tb.id)>=0) return "en guerra";
  if(ta.allies.indexOf(tb.id)>=0) return "aliados";
  var rel=getRelation(ta.id,tb.id);
  return rel>55?"amigos":rel>25?"cordiales":rel>-12?"neutrales":
    rel>-38?"en tensión":rel>-65?"hostiles":"se odian";
}
var WAR_REASONS={
  frontera:"se disputan la frontera y las torres de vigilancia",
  recursos:"se disputan las tierras fértiles y los puertos",
  ideologia:"sus gobiernos se acusan de tiranía y decadencia",
  venganza:"la vieja herida entre ambos pueblos vuelve a sangrar",
  expansion:"el más ambicioso quiere quedarse con el territorio del otro",
  independencia:"la región rebelde se niega a volver al redil",
  alianza:"entran en guerra por defender a su aliado",
  divina:"una discordia inexplicable enciende a ambos pueblos"
};
function declareWar(ta,tb,reason){
  if(!ta||!tb||ta.id===tb.id||ta.atWar.indexOf(tb.id)>=0) return false;
  var meta=relationMetaFor(ta.id,tb.id);
  var aggA=nationAggregates(ta),aggB=nationAggregates(tb);
  ta.atWar.push(tb.id); tb.atWar.push(ta.id);
  ta.allies=ta.allies.filter(function(id){return id!==tb.id;});
  tb.allies=tb.allies.filter(function(id){return id!==ta.id;});
  addRelation(ta.id,tb.id,-24);
  meta.grudge=clamp(meta.grudge+18,0,100);
  meta.pactUntil=0; meta.embargoUntil=time+rand(60,120);
  var warNames=["Guerra de la Frontera","Guerra de los Ríos","Guerra del Puerto",
    "Guerra de las Torres","Guerra de la Cosecha","Guerra de los Estandartes",
    "Guerra del Estrecho","Guerra de la Montaña"];
  meta.war={name:choice(warNames),since:yearFloat,casualties:0,reason:reason||"frontera"};
  [ta,tb].forEach(function(t){
    t.culture.aggression=clamp(t.culture.aggression+0.04,0.05,1);
    t.aggression=t.culture.aggression;
    t.warExhaustion=0;
    if(t.policy!=="militar"&&Math.random()<0.65) t.policy="militar";
    t.stability=clamp((t.stability||0.7)-0.04,0,1);
  });
  logEvent("¡Guerra! Comienza la "+meta.war.name+": los "+ta.name+" y los "+tb.name+" "+
    (WAR_REASONS[reason]||WAR_REASONS.frontera)+". "+
    leaderTitle(ta,aggA)+" "+(ta.leader?ta.leader.name:"")+" llama a las armas.","bad");
  if(!flags.firstWar){ flags.firstWar=true; toast("⚔ Primera guerra entre naciones"); }
  else toast("⚔ "+meta.war.name+": "+ta.name+" contra "+tb.name);
  sfx.thunder();
  buildingsDirty=true;
  /* Los aliados pueden entrar: así nacen las guerras mundiales */
  var joiners=[];
  ta.allies.slice().forEach(function(id){
    if(id!==tb.id&&tribes[id]&&Math.random()<0.42) joiners.push([tribes[id],tb]);
  });
  tb.allies.slice().forEach(function(id){
    if(id!==ta.id&&tribes[id]&&Math.random()<0.42) joiners.push([tribes[id],ta]);
  });
  joiners.forEach(function(pair){
    if(pair[0].atWar.indexOf(pair[1].id)<0){
      logEvent("Los "+pair[0].name+" entran en la guerra por su alianza.","bad");
      declareWar(pair[0],pair[1],"alianza");
    }
  });
  renderNations();
  return true;
}
function makePeace(ta,tb,divine){
  if(ta.atWar.indexOf(tb.id)<0) return false;
  var meta=relationMetaFor(ta.id,tb.id);
  var war=meta.war;
  ta.atWar=ta.atWar.filter(function(id){return id!==tb.id;});
  tb.atWar=tb.atWar.filter(function(id){return id!==ta.id;});
  ta.warExhaustion=0; tb.warExhaustion=0;
  meta.grudge=clamp(meta.grudge+10,0,100);   /* la paz no borra la memoria */
  meta.war=null; meta.embargoUntil=0;
  addRelation(ta.id,tb.id,divine?42:24);
  var aggA=nationAggregates(ta),aggB=nationAggregates(tb);
  var winner=aggA.pop*(0.6+(ta.military||0)/Math.max(1,aggA.pop))>
             aggB.pop*(0.6+(tb.military||0)/Math.max(1,aggB.pop))?ta:tb;
  var loser=winner===ta?tb:ta;
  var terms=[];
  if(!divine&&Math.random()<0.75){
    var reparations=Math.round(clamp((loser.treasury||0)*0.35+120,60,900));
    loser.treasury=(loser.treasury||0)-reparations;
    winner.treasury=(winner.treasury||0)+reparations;
    terms.push("los "+loser.name+" pagan "+fmt(reparations)+" de reparaciones");
  }
  if(!divine&&war&&war.casualties>260&&Math.random()<0.5){
    var borderCity=null,bd=9;
    cities.forEach(function(c){
      if(c.tribe!==loser.id) return;
      cities.forEach(function(o){
        if(o.tribe!==winner.id) return;
        var d=angDist(c.lat,c.lon,o.lat,o.lon);
        if(d<bd){ bd=d; borderCity=c; }
      });
    });
    if(borderCity){
      brushCells(borderCity.lat,borderCity.lon,0.11,function(i){
        if(isLand(i)&&owner[i]===loser.id) owner[i]=winner.id;
      });
      terms.push("la franja fronteriza de "+borderCity.name+" pasa a los "+winner.name);
      textureDirty=true;
    }
  }
  [ta,tb].forEach(function(t){
    t.culture.cooperation=clamp(t.culture.cooperation+0.05,0.05,1);
    t.culture.aggression=clamp(t.culture.aggression-0.03,0.05,1);
    t.aggression=t.culture.aggression;
    t.stability=clamp((t.stability||0.7)+0.08,0,1);
    if(t.policy==="militar"&&Math.random()<0.6) t.policy="equilibrio";
  });
  logEvent("Los "+ta.name+" y los "+tb.name+" firman la paz"+
    (war?" tras la "+war.name+" ("+fmt(war.casualties)+" bajas)":"")+
    (terms.length?": "+terms.join(" y "):"")+". La frontera se reabre.","major");
  toast("🕊 Paz entre "+ta.name+" y "+tb.name);
  buildingsDirty=true;
  renderNations();
  return true;
}
function diplomacyTick(){
  var active=tribes.filter(function(t){
    var agg=nationAggregates(t);
    return agg.cities>0;
  });
  var i,j;
  for(i=0;i<active.length;i++) for(j=i+1;j<active.length;j++){
    var ta=active[i], tb=active[j];
    var aggA=nationAggregates(ta), aggB=nationAggregates(tb);
    /* Distancia entre capitales (o ciudades más cercanas) */
    var dist=9, nearA=null, nearB=null;
    cities.forEach(function(a){
      if(a.tribe!==ta.id) return;
      cities.forEach(function(b){
        if(b.tribe!==tb.id) return;
        var d=angDist(a.lat,a.lon,b.lat,b.lon);
        if(d<dist){ dist=d; nearA=a; nearB=b; }
      });
    });
    var rel=getRelation(ta.id,tb.id);
    var atWar=ta.atWar.indexOf(tb.id)>=0;
    var allied=ta.allies.indexOf(tb.id)>=0;
    /* La relación deriva: cultura parecida acerca, agresión y cercanía friccionan */
    var cultureGap=Math.abs(ta.culture.aggression-tb.culture.aggression)+
      Math.abs(ta.culture.cooperation-tb.culture.cooperation);
    var meta=relationMetaFor(ta.id,tb.id);
    meta.grudge=Math.max(0,meta.grudge-0.05);
    var commonEnemy=ta.atWar.some(function(id){ return tb.atWar.indexOf(id)>=0; });
    var allyOfEnemy=ta.allies.some(function(id){ return tb.atWar.indexOf(id)>=0; })||
      tb.allies.some(function(id){ return ta.atWar.indexOf(id)>=0; });
    var drift=(0.55-cultureGap)*1.15+(ta.culture.trade+tb.culture.trade-1)*0.9+
      ((ta.leader?ta.leader.charisma:0.5)+(tb.leader?tb.leader.charisma:0.5)-1)*1.0-
      (ta.culture.aggression+tb.culture.aggression-1)*1.05-
      (dist<0.55?1.5:dist<0.8?0.5:0)-(atWar?2.2:0)+(allied?1.3:0)
      -(ta.gov!==tb.gov?0.38:0)-meta.grudge*0.022
      -Math.abs((ta.prosperity||0.5)-(tb.prosperity||0.5))*0.85
      +(commonEnemy?0.95:0)-(allyOfEnemy?0.75:0)
      +(time<meta.pactUntil?0.55:0)-(time<meta.embargoUntil?0.8:0);
    rel=addRelation(ta.id,tb.id,drift+rand(-0.7,0.7));
    /* Incidentes que encienden o apagan la rivalidad */
    if(!atWar&&dist<1.0&&time-meta.lastIncident>26&&Math.random()<0.11){
      meta.lastIncident=time; meta.incidents++;
      if(rel<8){
        var badIncidents=[
          "Soldados de los "+ta.name+" y los "+tb.name+" se enfrentan en una torre fronteriza. Nadie cede.",
          "Los "+tb.name+" expulsan a un espía de los "+ta.name+" y lo exhiben en la plaza.",
          "Un cargamento de los "+ta.name+" es retenido en el puerto de los "+tb.name+": hablan de robo y contrabando.",
          (ta.leader?ta.leader.name:"El líder")+" de los "+ta.name+" insulta en público a los "+tb.name+". La ofensa corre de boca en boca.",
          "Refugiados de los "+tb.name+" cruzan la frontera y los "+ta.name+" los acusan de espías."
        ];
        logEvent(choice(badIncidents),"bad");
        rel=addRelation(ta.id,tb.id,-rand(6,13));
        meta.grudge=clamp(meta.grudge+7,0,100);
      }else{
        var goodIncidents=[
          "Los "+ta.name+" y los "+tb.name+" celebran una feria conjunta en la frontera.",
          "Tras el temporal, los "+ta.name+" envían comida y médicos a los "+tb.name+".",
          "Una boda entre familias de los "+ta.name+" y los "+tb.name+" sella la buena vecindad.",
          "Sabios de los "+ta.name+" y los "+tb.name+" cartografían juntos el río que los separa."
        ];
        logEvent(choice(goodIncidents),"major");
        rel=addRelation(ta.id,tb.id,rand(5,11));
        meta.grudge=Math.max(0,meta.grudge-8);
      }
    }
    /* Pacto de no agresión entre vecinos cordiales */
    if(!atWar&&!allied&&rel>24&&rel<=58&&dist<0.85&&time>=meta.pactUntil&&Math.random()<0.10){
      meta.pactUntil=time+rand(90,170);
      logEvent("Los "+ta.name+" y los "+tb.name+" firman un pacto de no agresión.","major");
    }
    /* Alianza y comercio */
    if(!atWar&&rel>55&&!allied){
      ta.allies.push(tb.id); tb.allies.push(ta.id);
      logEvent("Alianza: los "+ta.name+" y los "+tb.name+" firman un pacto de amistad y comercio.","major");
      toast("🤝 Alianza entre "+ta.name+" y "+tb.name);
      buildingsDirty=true;
    }
    if(allied&&rel<18){
      ta.allies=ta.allies.filter(function(id){return id!==tb.id;});
      tb.allies=tb.allies.filter(function(id){return id!==ta.id;});
      logEvent("La alianza entre los "+ta.name+" y los "+tb.name+" se enfría y se rompe.");
    }
    if(!atWar&&dist<1.05&&rel>-25&&time>=meta.embargoUntil&&!(activeEvent&&activeEvent.id==="pandemia")){
      var tradeGain=(aggA.pop+aggB.pop)*0.0016*(0.5+Math.max(0,rel)/90)*
        ((ta.policy==="comercio"?1.5:1)+(tb.policy==="comercio"?1.5:1))/2;
      ta.treasury=(ta.treasury||0)+tradeGain;
      tb.treasury=(tb.treasury||0)+tradeGain;
      gainFaith(0.5);
      if(nearA) nearA.tech=clamp(nearA.tech+0.22,0,100);
      if(nearB) nearB.tech=clamp(nearB.tech+0.22,0,100);
      [ta,tb].forEach(function(t){
        t.culture.trade=clamp(t.culture.trade+0.010,0.05,1);
        t.culture.cooperation=clamp(t.culture.cooperation+0.006,0.05,1);
      });
      if(!flags.firstTrade&&nearA&&nearB){
        flags.firstTrade=true;
        logEvent("Se abre la primera ruta comercial entre "+nearA.name+" y "+nearB.name+".","major");
      }
    }else if(!atWar&&rel<-42&&dist<1.05&&time>=meta.embargoUntil&&Math.random()<0.20){
      meta.embargoUntil=time+rand(50,100);
      logEvent("Embargo: los "+ta.name+" y los "+tb.name+" cierran sus fronteras al comercio. Los precios suben en ambos lados.","bad");
      ta.treasury=(ta.treasury||0)-40; tb.treasury=(tb.treasury||0)-40;
      addRelation(ta.id,tb.id,-5);
    }
    /* Declarar la guerra: odio + vecinos + ejército que se cree capaz.
       Un pacto vigente la frena, salvo que el odio lo rompa. */
    if(!atWar&&dist<0.86&&rel<-36){
      var powerRatio=((ta.military||0)+aggA.pop*0.05)/Math.max(1,(tb.military||0)+aggB.pop*0.05);
      var aggression=Math.max(ta.culture.aggression,tb.culture.aggression);
      var pactBlocks=time<meta.pactUntil&&rel>-62;
      var warChance=0.26*aggression*(powerRatio>0.6&&powerRatio<2.1?1.3:0.65)*
        (rel<-60?1.7:rel<-48?1.25:0.8)*(meta.grudge>45?1.35:1);
      if(!pactBlocks&&Math.random()<warChance){
        if(time<meta.pactUntil)
          logEvent("Los "+ta.name+" rompen el pacto de no agresión con los "+tb.name+".","bad");
        var reason=meta.grudge>48?"venganza":
          (aggA.pop<aggB.pop*0.55||aggB.pop<aggA.pop*0.55)&&aggression>0.62?"expansion":
          ta.gov!==tb.gov&&Math.random()<0.45?"ideologia":
          Math.random()<0.5?"frontera":"recursos";
        declareWar(ta,tb,reason);
        continue;
      }
    }
    /* Batallas fronterizas con ejércitos, terreno y clima */
    if(atWar&&nearA&&nearB&&dist<0.95){
      var mLat=(nearA.lat+nearB.lat)/2, mLon=nearA.lon+lonDiff(nearB.lon,nearA.lon)/2;
      burst(mLat,mLon,"#ff8a5c",16,0.05,0.025);
      burst(mLat,mLon,"rgba(200,200,215,0.9)",10,0.035,0.04);
      battleSites.push({lat:mLat,lon:wrapLon(mLon),
        heading:bearing(nearA.lat,nearA.lon,nearB.lat,nearB.lon),
        life:rand(7,12),seed:rand(0,9)});
      if(battleSites.length>14) battleSites.shift();
      var wBattle=weatherAt(mLat,mLon);
      var weatherChaos=1-clamp(wBattle.severity,0,1)*0.25;
      var powerA=((ta.military||0)*1.6+nearA.pop*(0.35+nearA.tech/120))*
        (0.75+(ta.leader?ta.leader.military:0.5)*0.6)*rand(0.72,1.28)*weatherChaos;
      var powerB=((tb.military||0)*1.6+nearB.pop*(0.35+nearB.tech/120))*
        (0.75+(tb.leader?tb.leader.military:0.5)*0.6)*rand(0.72,1.28)*weatherChaos;
      var loser=powerA<powerB?nearA:nearB, winner=powerA<powerB?nearB:nearA;
      var casualties=Math.round(loser.pop*rand(0.03,0.09)+winner.pop*rand(0.005,0.025));
      if(meta.war) meta.war.casualties+=casualties;
      loser.pop*=rand(0.90,0.96); winner.pop*=rand(0.975,0.995);
      if(Math.random()<0.16){
        logEvent("Batalla cerca de "+loser.name+": los "+tribes[winner.tribe].name+
          " ganan el día ("+fmt(casualties)+" bajas) y familias enteras huyen de la zona.","bad");
        var refugee=spawnHuman(loser.lat,loser.lon,loser.tribe,true);
        var safeSpot=findSettleSpot(loser.lat,loser.lon);
        if(safeSpot){ refugee.targetLat=safeSpot.lat; refugee.targetLon=safeSpot.lon; }
      }
      loser.infra=clamp((loser.infra||0.55)-0.05,0.15,1);
      loser.happiness=clamp(loser.happiness-0.07,0.1,1);
      winner.happiness=clamp(winner.happiness-0.03,0.1,1);
      ta.military=Math.max(0,(ta.military||0)*rand(0.94,0.99));
      tb.military=Math.max(0,(tb.military||0)*rand(0.94,0.99));
      ta.treasury=(ta.treasury||0)-aggA.pop*0.006;
      tb.treasury=(tb.treasury||0)-aggB.pop*0.006;
      ta.warExhaustion=(ta.warExhaustion||0)+rand(0.6,1.4);
      tb.warExhaustion=(tb.warExhaustion||0)+rand(0.6,1.4);
      addRelation(ta.id,tb.id,-1.6);
      if(loser.pop<190&&Math.max(powerA,powerB)>Math.min(powerA,powerB)*1.55){
        captureCity(loser,winner.tribe);
      }
      buildingsDirty=true;
    }
    /* Paz por cansancio, estabilidad o diplomacia */
    if(atWar){
      var exhaustion=(ta.warExhaustion||0)+(tb.warExhaustion||0);
      if(exhaustion>9||rel>-18||Math.random()<0.045){
        makePeace(ta,tb,false);
      }
    }
    /* Unificación pacífica entre aliados muy cercanos (rarísima) */
    if(allied&&rel>88&&dist<0.62&&Math.random()<0.006){
      mergeNations(aggA.pop>=aggB.pop?ta:tb,aggA.pop>=aggB.pop?tb:ta);
      return;
    }
  }
  /* Escisión: una nación grande e inestable puede partirse en dos */
  if(tribes.length<10&&cities.length>=4&&Math.random()<0.010){
    var big=null,bigPop=2400;
    tribes.forEach(function(t){
      var agg=nationAggregates(t);
      if(agg.cities>=3&&agg.pop>bigPop&&((t.stability||0.7)<0.55||Math.random()<0.3)){
        bigPop=agg.pop; big=t;
      }
    });
    if(big){
      var own=cities.filter(function(c){return c.tribe===big.id;})
        .sort(function(x,y){return x.pop-y.pop;});
      var rebelCity=own[0];
      var splinter=newTribe(big);
      rebelCity.tribe=splinter.id;
      rebelCity.labelKey="";
      humans.forEach(function(hu){
        if(hu.tribe===big.id&&angDist(hu.lat,hu.lon,rebelCity.lat,rebelCity.lon)<0.35) hu.tribe=splinter.id;
      });
      brushCells(rebelCity.lat,rebelCity.lon,0.17,function(i){ if(isLand(i)) owner[i]=splinter.id; });
      splinter.treasury=big.treasury*0.22; big.treasury*=0.82;
      splinter.military=(big.military||0)*0.2; big.military*=0.85;
      addRelation(big.id,splinter.id,-34);
      ensureLeader(splinter);
      textureDirty=true; buildingsDirty=true;
      flags.splinter=true;
      logEvent(rebelCity.name+" se independiza de los "+big.name+" y nace la nación "+splinter.name+
        ", gobernada por "+leaderTitle(splinter)+" "+splinter.leader.name+".","major");
      toast("Nueva nación: los "+splinter.name+" se independizan");
      if(Math.random()<0.58) declareWar(big,splinter,"independencia");
      renderNations();
    }
  }
}
function captureCity(city,newTribeId){
  var old=tribes[city.tribe], neu=tribes[newTribeId];
  city.tribe=newTribeId;
  city.pop=Math.max(90,city.pop*0.8);
  city.happiness=0.35;
  logEvent(city.name+" cae en manos de los "+(neu?neu.name:"conquistadores")+(old?" y deja de ser de los "+old.name:"")+".","bad");
  toast("⚔ "+city.name+" ha sido conquistada");
  city.labelKey="";
  city.infra=clamp((city.infra||0.55)-0.18,0.15,1);
  if(old){ old.stability=clamp((old.stability||0.7)-0.10,0,1); addRelation(old.id,newTribeId,-18); }
  if(neu){ neu.treasury=(neu.treasury||0)+city.pop*0.05; }
  brushCells(city.lat,city.lon,0.16,function(i){ if(isLand(i)) owner[i]=newTribeId; });
  textureDirty=true; buildingsDirty=true;
  renderNations();
}
function launchRocket(city,quiet){
  var pad=(typeof launchPadOf==="function")?launchPadOf(city):null;
  var lat=pad?pad.lat:city.lat, lon=pad?pad.lon:city.lon;
  rockets.push({lat:lat,lon:lon,alt:0.03,vAlt:0.035,age:0,city:city.name});
  burst(lat,lon,"#ffffff",quiet?14:30,0.04,0.02);
  burst(lat,lon,"#ffb02e",quiet?8:20,0.03,0.015);
  if(quiet){
    logEvent(city.name+" lanza otro cohete: la constelación de satélites crece.");
  }else{
    logEvent("¡"+city.name+" lanza un cohete al espacio!","major");
    toast("🚀 ¡"+city.name+" llega a las estrellas!");
  }
  sfx.launch();
  if(!quiet&&!reducedMotion) shake=Math.max(shake,2.5);
}
function updateRockets(dt){
  for(var i=rockets.length-1;i>=0;i--){
    var r=rockets[i];
    r.age+=dt; r.vAlt+=dt*0.05; r.alt+=r.vAlt*dt;
    r.lon=wrapLon(r.lon+dt*0.03);
    spawnParticle(r.lat,r.lon,r.alt-0.02,{
      color:"rgba(255,240,220,0.9)",life:rand(0.8,1.5),size:rand(3,6),vAlt:-0.015
    });
    if(r.alt>0.85){
      rockets.splice(i,1);
      if(!launched){
        launched=true;
        logEvent("El primer satélite orbita tu planeta. La Era espacial ha comenzado.","major");
      }
      satelliteCount=Math.min(14,satelliteCount+1);
      celebrate();
    }
  }
}

/* ================= Ecología ================= */
function updateEcology(dt){
  var x,y,i,lat,temp;
  for(y=0;y<GH;y++){
    lat=cellLat(y);
    for(x=0;x<GW;x++){
      i=y*GW+x;
      tempAnom[i]*=Math.pow(0.5,dt/55);
      if(snowCover[i]>0){
        var melt=cellTemp(i,lat)>4?dt*0.020:cellTemp(i,lat)>0?dt*0.006:dt*0.0012;
        snowCover[i]=Math.max(0,snowCover[i]-melt);
        if(snowCover[i]>0.25&&isLand(i)) moist[i]=clamp(moist[i]+dt*0.01,0,1);
      }
      temp=cellTemp(i,lat);
      if(isLand(i)){
        /* Humedad hacia equilibrio según latitud, costa y lluvias */
        var coastal=(height[idx(x-4,y)]<=seaLevel||height[idx(x+4,y)]<=seaLevel);
        var ambient=clamp((coastal?0.62:0.42)*rainfall*climate.rainFactor-Math.max(0,temp-26)*0.014-Math.abs(Math.sin(lat))*0.10,0.04,1);
        moist[i]+=(ambient-moist[i])*dt*0.012;
        moist[i]=clamp(moist[i],0,1);
        var tempFactor=(temp<1||temp>38)?0.06:(temp<7||temp>33)?0.45:1;
        var moistFactor=moist[i]<0.16?0.05:moist[i]<0.3?0.45:1;
        if(lifeStarted&&(veg[i]>0.02||fert[i]>0.78)){
          veg[i]=clamp(veg[i]+dt*0.020*tempFactor*moistFactor*(0.35+fert[i])*(1-veg[i]),0,1);
        }
        if(moist[i]<0.13&&temp>27) veg[i]=Math.max(0,veg[i]-dt*0.012);
        if(height[i]-seaLevel>0.5) veg[i]=Math.max(0,veg[i]-dt*0.03);
        if(lifeStarted&&veg[i]>0.6&&Math.random()<dt*0.10){
          var ni=idx(x+(Math.random()<0.5?-1:1),clamp(y+(Math.random()<0.5?-1:1),0,GH-1));
          if(isLand(ni)) veg[ni]=clamp(veg[ni]+0.10,0,1);
        }
        if(farm[i]>0) farm[i]=clamp(farm[i]+dt*0.008*(moist[i]>0.25?1:0.3),0,1);
        scorch[i]=Math.max(0,scorch[i]-dt*0.006);
        if(scorch[i]<0.2) fert[i]=clamp(fert[i]+dt*0.002,0,1);
      }else{
        veg[i]=Math.max(0,veg[i]-dt*0.1);
        farm[i]=0;
        moist[i]=1;
        if(lifeStarted&&microbe[i]>0.04){
          microbe[i]=clamp(microbe[i]+dt*0.014*(1-microbe[i])*(temp>2?1:0.2),0,1);
          if(Math.random()<dt*0.10){
            var nj=idx(x+(Math.random()<0.5?-1:1),clamp(y+(Math.random()<0.5?-1:1),0,GH-1));
            if(!isLand(nj)) microbe[nj]=clamp(microbe[nj]+0.14,0,1);
          }
        }
        if(owner[i]>=0) owner[i]=-1;
      }
    }
  }
  textureDirty=true;
}

/* ================= Criaturas autónomas =================
   Cada individuo decide por necesidades (hambre, sed, descanso, compañía,
   reproducción), recuerda comida/agua/peligro, tiene personalidad según sus
   genes y aprende con la experiencia. Nadie les da órdenes. */
var ANIMAL_CAPS={fish:72,herb:66,pred:16,bird:38};
function spawnAnimal(kind,lat,lon,juvenile,parent,mate){
  if(kind!=="bird"){
    var spotA=findHabitatSpot(kind,lat,lon);
    if(spotA){ lat=spotA.lat; lon=spotA.lon; }
    else if(parent){ lat=parent.lat; lon=parent.lon; }
  }
  var genes=parent?inheritGenes(parent.genes,mate?mate.genes:null):randomGenes(kind);
  var gen=parent?Math.max(parent.gen,mate?mate.gen:parent.gen)+1:1;
  var a={
    id:nextAgentId++,kind:kind,lat:lat,lon:wrapLon(lon),heading:rand(0,Math.PI*2),
    energy:juvenile?rand(58,78):rand(68,94),age:juvenile?0:rand(10,30),
    gen:gen,genes:genes,size:(juvenile?0.45:rand(0.9,1.08))*genes.size,
    hunger:rand(15,50),thirst:rand(10,45),rest:rand(8,40),social:rand(10,50),
    state:"explorando su mundo",task:"wander",targetLat:null,targetLon:null,
    targetId:null,parentId:parent?parent.id:null,partnerId:null,
    homeLat:lat,homeLon:lon,memFood:null,memWater:null,memDanger:null,
    timer:rand(1,4),decide:rand(0.05,0.7),phase:rand(0,6.28),
    alt:kind==="bird"?rand(0.020,0.042):0.004,breedCd:juvenile?rand(95,150)/speciesPace(kind):rand(28,60)/speciesPace(kind),
    jump:0,jumpTimer:rand(2,8),xp:0,level:1,ownerTribe:null,followId:null,carry:0
  };
  if(typeof guideState!=="undefined"&&guideState&&guideState.custom&&guideState.custom.applied&&
     guideOnHomePlanet()&&!guideObserverLocked()){
    var aParentTraits=(parent&&parent.traits)||(mate&&mate.traits)||null;
    a.traits=individualTraitsFromDesign(guideState.custom,aParentTraits);
  }
  /* Especie concreta (mv-22): la cría hereda la de sus padres;
     el fundador es la que vive en ese bioma —vaca en la pradera,
     pato junto al río, camello en el desierto—. */
  if(typeof chooseSpecies==="function"){
    a.species=(parent&&parent.species)||chooseSpecies(kind,lat,lon);
    var faunaDef=FAUNA[a.species];
    if(faunaDef){
      a.size*=faunaDef.size;
      if(faunaDef.ground) a.alt=0.004;
      if(faunaDef.water&&kind==="bird") a.alt=0.006;
    }
  }
  animals.push(a);
  speciesEvo[kind].born++;
  if(gen>speciesEvo[kind].gen) speciesEvo[kind].gen=gen;
  if(gen>=2&&!flags.secondGen){
    flags.secondGen=true;
    logEvent("Nace la segunda generación de "+SPECIES[kind].plural+": heredan rasgos de sus padres, con pequeñas mutaciones.","major");
    toast("Segunda generación de "+SPECIES[kind].plural+": la herencia funciona");
  }
  return a;
}
/* ===== Hábitat estricto =====
   Los seres terrestres NO caminan sobre el agua y los peces no salen a
   tierra: cada paso se comprueba contra la costa real y, si el camino
   choca con el mar, el ser se desliza por la orilla buscando un paso
   (rodear la bahía, seguir la playa) en vez de cruzar nadando. Solo
   navega quien tiene barca: comerciantes, exploradores, colonos y
   ejércitos en marcha. Si un dios hunde la tierra bajo sus pies, nada
   hasta la orilla más cercana. */
function isSailing(ent){
  return ent.kind==="human"&&
    ["trade","explore","settle","return","patrol","fight"].indexOf(ent.task)>=0;
}
function habitatOk(ent,lat,lon){
  if(ent.kind==="bird") return true;
  var h=heightAt(lat,lon);
  if(ent.kind==="fish") return h<seaLevel+0.001||
    (typeof isFreshWaterAt==="function"&&isFreshWaterAt(lat,lon));
  if(isSailing(ent)) return true;
  return h>seaLevel+0.0015&&h-seaLevel<0.64;
}
function findHabitatSpot(kind,lat,lon){
  var probe={kind:kind,task:null};
  if(habitatOk(probe,lat,lon)) return {lat:lat,lon:lon};
  for(var r=0.02;r<=0.26;r+=0.03){
    for(var k=0;k<14;k++){
      var a=k/14*Math.PI*2;
      var la=clamp(lat+Math.cos(a)*r,-1.4,1.4);
      var lo=wrapLon(lon+Math.sin(a)*r/Math.max(0.3,Math.cos(lat)));
      if(habitatOk(probe,la,lo)) return {lat:la,lon:lo};
    }
  }
  return null;
}
function moveAgent(ent,speed,dt){
  var inWater=heightAt(ent.lat,ent.lon)<=seaLevel||
    (ent.kind==="fish"&&typeof isFreshWaterAt==="function"&&
     isFreshWaterAt(ent.lat,ent.lon));
  var stranded=(ent.kind==="herb"||ent.kind==="pred"||ent.kind==="human")&&inWater&&!isSailing(ent);
  var beached=ent.kind==="fish"&&!inWater;
  if(stranded) speed*=0.45;            /* nadando, no caminando */
  if(beached) speed*=0.30;             /* coleando hacia el agua */
  if(isSailing(ent)&&inWater) speed*=0.72; /* en barca */
  var curH=heightAt(ent.lat,ent.lon);
  var angles=[0,0.55,-0.55,1.1,-1.1,1.7,-1.7,2.4,-2.4];
  var moved=false;
  for(var ai=0;ai<angles.length;ai++){
    var head=ent.heading+angles[ai];
    var nLat=clamp(ent.lat+Math.cos(head)*speed*dt,-1.42,1.42);
    var nLon=wrapLon(ent.lon+Math.sin(head)*speed*dt/Math.max(0.28,Math.cos(ent.lat)));
    var ok;
    if(stranded) ok=heightAt(nLat,nLon)>curH-0.0004;      /* hacia tierra firme */
    else if(beached) ok=heightAt(nLat,nLon)<curH+0.0004;  /* hacia el agua */
    else ok=habitatOk(ent,nLat,nLon);
    if(ok){
      ent.lat=nLat; ent.lon=nLon; moved=true;
      if(angles[ai]!==0){
        ent.heading+=clamp(wrapLon(angles[ai]),-1,1)*dt*2.6;
        ent.stuck=(ent.stuck||0)+dt*0.7;
      }else ent.stuck=Math.max(0,(ent.stuck||0)-dt*1.6);
      break;
    }
  }
  if(!moved){
    /* Costa cerrada: gira buscando la salida por la orilla */
    ent.heading+=dt*2.3;
    ent.stuck=(ent.stuck||0)+dt;
  }
  ent.phase+=dt*speed*220*(moved?1:0.25);
}
function aheadCell(ent,dist){
  var la=ent.lat+Math.cos(ent.heading)*dist;
  var lo=ent.lon+Math.sin(ent.heading)*dist/Math.max(0.28,Math.cos(ent.lat));
  return cellAt(clamp(la,-1.45,1.45),lo);
}
function steerTo(ent,lat,lon,dt,turnRate){
  var want=bearing(ent.lat,ent.lon,lat,lon);
  var diff=wrapLon(want-ent.heading);
  ent.heading+=clamp(diff,-(turnRate||2.4)*dt,(turnRate||2.4)*dt);
  return angDist(ent.lat,ent.lon,lat,lon);
}
function agentById(list,id){
  if(id===null||id===undefined) return null;
  for(var i=0;i<list.length;i++) if(list[i].id===id) return list[i];
  return null;
}
function nearestAnimal(kind,lat,lon,maxDist,excludeId,filter){
  var best=null,bestD=maxDist||9;
  animals.forEach(function(o){
    if(o.kind!==kind||o.id===excludeId) return;
    if(filter&&!filter(o)) return;
    var d=angDist(lat,lon,o.lat,o.lon);
    if(d<bestD){ bestD=d; best=o; }
  });
  return best?{ent:best,dist:bestD}:null;
}
function nearestHuman(lat,lon,maxDist,filter){
  var best=null,bestD=maxDist||9;
  humans.forEach(function(o){
    if(filter&&!filter(o)) return;
    var d=angDist(lat,lon,o.lat,o.lon);
    if(d<bestD){ bestD=d; best=o; }
  });
  return best?{ent:best,dist:bestD}:null;
}
function groupCenter(kind,ent,radius){
  var lat=0,lon=0,n=0,headX=0,headY=0;
  animals.forEach(function(o){
    if(o.kind!==kind||o.id===ent.id) return;
    if(angDist(ent.lat,ent.lon,o.lat,o.lon)>radius) return;
    lat+=o.lat; lon+=ent.lon+lonDiff(o.lon,ent.lon); n++;
    headX+=Math.sin(o.heading); headY+=Math.cos(o.heading);
  });
  if(!n) return null;
  return {lat:lat/n,lon:wrapLon(lon/n),n:n,heading:Math.atan2(headX,headY)};
}
function sampleSpot(lat,lon,radius,tries,scoreFn){
  var best=null,bestScore=-Infinity;
  for(var t=0;t<tries;t++){
    var aLat=clamp(lat+rand(-radius,radius),-1.38,1.38);
    var aLon=wrapLon(lon+rand(-radius,radius));
    var score=scoreFn(cellAt(aLat,aLon),aLat,aLon);
    if(score!==null&&score>bestScore){ bestScore=score; best={lat:aLat,lon:aLon,score:score}; }
  }
  return best;
}
function foodSpot(ent){
  if(ent.memFood&&Math.random()<0.55){
    var mi=cellAt(ent.memFood.lat,ent.memFood.lon);
    if(isLand(mi)&&veg[mi]>0.3) return ent.memFood;
    ent.memFood=null;
  }
  var spot=sampleSpot(ent.lat,ent.lon,0.55,22,function(i){
    if(!isLand(i)||height[i]-seaLevel>0.45) return null;
    return veg[i]*1.4+farm[i]*0.7+fert[i]*0.3-(veg[i]<0.22?2:0);
  });
  if(spot&&spot.score>0.35){ ent.memFood={lat:spot.lat,lon:spot.lon}; return spot; }
  return null;
}
function waterSpot(ent){
  if(ent.memWater&&Math.random()<0.5) return ent.memWater;
  var spot=sampleSpot(ent.lat,ent.lon,0.6,26,function(i,aLat,aLon){
    if(!isLand(i)) return null;
    /* Agua dulce primero: ribera, río y lago (mv-22) */
    if(typeof riverVis!=="undefined"&&(riverBank[i]>0||riverVis[i]>0.3)) return 2.4+moist[i];
    var nearWater=false;
    [[0.035,0],[-0.035,0],[0,0.035],[0,-0.035]].forEach(function(off){
      if(!isLand(cellAt(aLat+off[0],aLon+off[1]))) nearWater=true;
    });
    return nearWater?1+moist[i]:moist[i]*0.7;
  });
  if(spot){ ent.memWater={lat:spot.lat,lon:spot.lon}; return spot; }
  return null;
}
function gainXp(ent,amount){
  ent.xp=(ent.xp||0)+amount*(0.7+ent.genes.intel*0.5);
  var newLevel=1+Math.floor(ent.xp/60);
  if(newLevel>ent.level){
    ent.level=newLevel;
    burst(ent.lat,ent.lon,"#ffd166",8,0.03,0.04);
    if(ent.kind==="human"&&(newLevel===3||newLevel===5)){
      logEvent(ent.name+" se vuelve un/a "+(ROLE_LABEL[ent.role]||"habitante").toLowerCase()+" de nivel "+newLevel+".");
    }
  }
}
function setTask(ent,task,state,target){
  ent.task=task; ent.state=state;
  if(target){ ent.targetLat=target.lat; ent.targetLon=target.lon; }
  else if(task!=="wander"){ ent.targetLat=null; ent.targetLon=null; }
}
function goTo(ent,speed,dt,arriveDist,avoid){
  if(ent.targetLat===null) return true;
  if(avoid==="water"&&!isSailing(ent)&&ent.kind!=="bird"&&
     !habitatOk(ent,ent.targetLat,ent.targetLon)){
    var shore=findHabitatSpot(ent.kind,ent.targetLat,ent.targetLon);
    if(!shore) return true;
    ent.targetLat=shore.lat; ent.targetLon=shore.lon;
  }
  var dist=steerTo(ent,ent.targetLat,ent.targetLon,dt,2.8);
  var sailing=isSailing(ent);
  if(avoid==="water"&&!sailing&&(height[aheadCell(ent,0.045)]<=seaLevel||height[aheadCell(ent,0.045)]-seaLevel>0.58)){
    ent.heading+=2.1*dt*2.2;
  }else if(avoid==="land"&&height[aheadCell(ent,0.05)]>seaLevel-0.015){
    ent.heading+=2.3*dt*2.2;
  }
  if(sailing&&height[cellAt(ent.lat,ent.lon)]<=seaLevel){
    speed*=0.62;
    ent.state="navegando hacia su destino";
  }
  moveAgent(ent,speed,dt);
  return dist<(arriveDist||0.035);
}
function wander(ent,speed,dt,avoid){
  if(ent.timer<=0){
    ent.timer=rand(2,6)/(0.6+ent.genes.curiosity*0.5);
    ent.heading+=rand(-1.5,1.5)*(0.5+ent.genes.curiosity*0.6);
  }
  if(avoid==="water"&&(height[aheadCell(ent,0.05)]<=seaLevel||height[aheadCell(ent,0.05)]-seaLevel>0.58)) ent.heading+=2.2*dt*2;
  if(avoid==="land"&&height[aheadCell(ent,0.05)]>seaLevel-0.015) ent.heading+=2.4*dt*2;
  moveAgent(ent,speed,dt);
}
function needsTick(ent,dt,rates){
  var mods=speciesMods[ent.kind]||speciesMods.human;
  var fit=climateFit(ent);
  var feltTemp=localTempAt(ent.lat,ent.lon);
  var wNow=weatherAt(ent.lat,ent.lon);
  ent.hunger=clamp(ent.hunger+dt*rates.hunger/(ent.genes.resilience*mods.energyUse)*
    (feltTemp<-3?1.35:1),0,100);
  ent.thirst=clamp(ent.thirst+dt*rates.thirst/ent.genes.resilience*
    (feltTemp>31?1.55:feltTemp>26?1.25:1),0,100);
  if(wNow.severity>0.72&&ent.kind!=="fish"){
    ent.energy-=dt*(wNow.severity-0.72)*1.5/ent.genes.resilience;
  }
  if(ent.kind==="human"&&activeEvent&&activeEvent.id==="pandemia"&&
     ent.role!=="medico"&&ent.role!=="sanador"){
    ent.energy-=dt*0.22/ent.genes.resilience;
    ent.hunger=clamp(ent.hunger+dt*0.25,0,100);
  }
  ent.rest=clamp(ent.rest+dt*rates.rest,0,100);
  ent.social=clamp(ent.social+dt*rates.social*ent.genes.social*mods.social,0,100);
  if(ent.hunger>86) ent.energy-=dt*1.5;
  if(ent.thirst>90) ent.energy-=dt*1.1;
  if(fit<0.42) ent.energy-=dt*(0.42-fit)*2.4/ent.genes.resilience;
  else if(ent.hunger<70&&ent.rest<80) ent.energy=clamp(ent.energy+dt*0.35*fit,0,100);
  ent.breedCd-=dt;
  if(ent.size<ent.genes.size) ent.size=Math.min(ent.genes.size,ent.size+dt*0.012);
  return fit;
}
function findMateAnimal(a){
  var ok=function(o){ return o.age>14&&o.energy>52&&o.hunger<72&&o.breedCd<=12; };
  var found=nearestAnimal(a.kind,a.lat,a.lon,0.65,a.id,function(o){
    return ok(o)&&(!a.species||o.species===a.species);
  })||nearestAnimal(a.kind,a.lat,a.lon,0.65,a.id,ok);
  return found?found.ent:null;
}
function breedAnimal(a,mate){
  var cap=ANIMAL_CAPS[a.kind];
  if(speciesPop(a.kind)>=cap) return false;
  a.energy-=16; a.hunger=clamp(a.hunger+18,0,100);
  a.breedCd=rand(90,150)/a.genes.fertility/speciesMods[a.kind].fertility/speciesPace(a.kind);
  if(mate){
    mate.energy-=10; mate.breedCd=rand(82,138)/mate.genes.fertility/speciesPace(mate.kind);
    a.partnerId=mate.id; mate.partnerId=a.id;
  }
  var baby=spawnAnimal(a.kind,a.lat+rand(-0.015,0.015),a.lon+rand(-0.015,0.015),true,a,mate);
  baby.homeLat=a.homeLat; baby.homeLon=a.homeLon;
  burst(a.lat,a.lon,"#ffb8d1",9,0.03,0.035);
  gainXp(a,6); if(mate) gainXp(mate,6);
  sfx.pop();
  return true;
}
function decideAnimal(a){
  var g=a.genes, ci=cellAt(a.lat,a.lon);
  /* Peligro primero: memoria + percepción */
  var threat=null;
  if(a.kind==="herb"||a.kind==="bird"){
    var found=nearestAnimal("pred",a.lat,a.lon,a.kind==="bird"?0.34:0.42,a.id);
    if(found) threat=found.ent;
    if(!threat&&a.kind==="herb"){
      var hunter=nearestHuman(a.lat,a.lon,0.30,function(hu){
        return hu.role==="cazador"&&hu.age>=12;
      });
      if(hunter&&a.ownerTribe===null) threat=hunter.ent;
    }
  }
  if(threat){
    a.memDanger={lat:threat.lat,lon:threat.lon};
    setTask(a,"flee",a.kind==="bird"?"huyendo por el cielo":"huyendo de un depredador",null);
    a.targetId=threat.id;
    /* Alarma de manada: los vecinos también huyen */
    if(a.kind==="herb"){
      animals.forEach(function(o){
        if(o.kind==="herb"&&o.id!==a.id&&angDist(a.lat,a.lon,o.lat,o.lon)<0.22&&o.task!=="flee"){
          o.decide=Math.min(o.decide,0.05);
        }
      });
    }
    return;
  }
  /* Crías: seguir a su progenitor */
  if(a.age<13&&a.parentId){
    var parent=agentById(animals,a.parentId);
    if(parent&&angDist(a.lat,a.lon,parent.lat,parent.lon)>0.045){
      setTask(a,"followParent","siguiendo a su progenitor",parent);
      a.targetId=parent.id; return;
    }
  }
  /* Domesticado: vivir junto a su humano */
  if(a.ownerTribe!==null&&a.followId){
    var owner=agentById(humans,a.followId);
    if(owner&&a.hunger<78&&a.thirst<82){
      setTask(a,"followOwner","viviendo junto a "+owner.name,owner);
      a.targetId=owner.id; return;
    }
  }
  /* Rutina día/noche y refugio del clima: cada especie vive a su hora */
  var hourA=localHour(a.lon), wA=weatherAt(a.lat,a.lon);
  if(wA.severity>0.85&&a.kind!=="fish"&&a.hunger<86){
    setTask(a,"rest",a.kind==="bird"?"refugiándose del temporal en una rama":
      "refugiándose del "+(wA.label||"mal tiempo"),null);
    return;
  }
  if(isNightAt(a.lon)&&a.hunger<82&&a.thirst<84){
    if(a.kind==="bird"){ setTask(a,"rest","durmiendo en una rama hasta el amanecer",null); return; }
    if(a.kind==="herb"&&a.rest>26){ setTask(a,"rest","durmiendo con su manada",null); return; }
    if(a.kind==="fish"&&a.rest>55){ setTask(a,"rest","descansando en aguas tranquilas",null); return; }
  }
  if(a.kind==="pred"&&hourA>9.5&&hourA<16.5&&a.hunger<52&&a.rest>34){
    setTask(a,"rest","durmiendo a la sombra: cazará al anochecer",null); return;
  }
  if(a.kind==="herb"&&hourA>11.5&&hourA<14.5&&localTempAt(a.lat,a.lon)>33&&a.hunger<78){
    setTask(a,"rest","descansando a la sombra del mediodía",null); return;
  }
  /* Necesidades urgentes */
  if(a.rest>82&&a.hunger<88){
    setTask(a,"rest",a.kind==="bird"?"durmiendo en una rama":"descansando",null); return;
  }
  if(a.kind==="herb"||a.kind==="pred"){
    if(a.thirst>76){
      var ws=waterSpot(a);
      if(ws){ setTask(a,"drink","buscando agua para beber",ws); return; }
    }
  }
  if(a.kind==="herb"&&a.hunger>52){
    var fs=foodSpot(a);
    if(fs){ setTask(a,"graze","buscando pasto verde",fs); return; }
    setTask(a,"migrate","migrando en busca de comida",null);
    var mig=sampleSpot(a.lat,a.lon,1.1,30,function(i){
      return isLand(i)?veg[i]*1.5+moist[i]*0.5:null;
    });
    if(mig){ a.targetLat=mig.lat; a.targetLon=mig.lon; }
    return;
  }
  if(a.kind==="fish"&&a.hunger>48){
    var ocean=sampleSpot(a.lat,a.lon,0.8,24,function(i){
      return !isLand(i)?microbe[i]*1.6:null;
    });
    if(ocean){ setTask(a,"feed","buscando plancton",ocean); return; }
  }
  if(a.kind==="bird"&&a.hunger>55){
    var seeds=foodSpot(a);
    if(seeds){ setTask(a,"peck","buscando semillas",seeds); return; }
  }
  if(a.kind==="pred"&&a.hunger>((hourA>17.5||hourA<6)?30:42)){
    var prey=choosePrey(a);
    if(prey){
      setTask(a,"hunt","cazando en silencio",prey);
      a.targetId=prey.id; return;
    }
    setTask(a,"track","siguiendo el rastro de presas",null);
    var track=sampleSpot(a.lat,a.lon,0.9,24,function(i){
      return isLand(i)?veg[i]:null;
    });
    if(track){ a.targetLat=track.lat; a.targetLon=track.lon; }
    return;
  }
  /* Reproducción: buscar pareja, no aparecer de la nada */
  if(a.age>14&&a.breedCd<=0&&a.energy>62&&a.hunger<58&&a.rest<72&&
     speciesPop(a.kind)<ANIMAL_CAPS[a.kind]){
    var mate=findMateAnimal(a);
    if(mate){
      if(angDist(a.lat,a.lon,mate.lat,mate.lon)<0.055){
        if(breedAnimal(a,mate)) setTask(a,"social","cuidando a su cría",null);
      }else{
        setTask(a,"mate","buscando pareja",mate);
        a.targetId=mate.id;
      }
      return;
    }
  }
  /* Vida social: manada, cardumen, bandada, manada de caza */
  if(a.social>38&&g.social>0.72){
    var group=groupCenter(a.kind,a,0.55);
    if(group&&group.n>=1){
      var label=a.kind==="fish"?"nadando en cardumen":a.kind==="bird"?"volando en bandada":
        a.kind==="pred"?"patrullando con su manada":"pastando con su manada";
      setTask(a,"social",label,group);
      return;
    }
  }
  /* Especie manda (mv-22): la gallina y el pingüino viven en el
     suelo; el pato y el ganso vuelven al río o al lago. */
  var faunaA=typeof faunaOf==="function"?faunaOf(a):null;
  if(faunaA&&faunaA.water&&a.kind==="bird"&&(a.thirst>40||a.hunger>60)){
    var wsBird=waterSpot(a);
    if(wsBird){ setTask(a,"drink","nadando en el agua dulce",wsBird); return; }
  }
  /* Migración estacional de aves y curiosidad general */
  if(a.kind==="bird"&&!(faunaA&&faunaA.ground)&&(Math.random()<0.35*g.curiosity)){
    var seasonLat=Math.sin(yearFloat*Math.PI*2)>0?rand(-0.25,0.55):rand(-0.55,0.25);
    setTask(a,"migrate","migrando con la estación",{lat:seasonLat,lon:wrapLon(a.lon+rand(-0.8,0.8))});
    return;
  }
  if(a.kind==="fish"&&microbe[ci]<0.18){
    var richer=sampleSpot(a.lat,a.lon,0.9,20,function(i){ return !isLand(i)?microbe[i]:null; });
    if(richer){ setTask(a,"migrate","buscando aguas con más vida",richer); return; }
  }
  setTask(a,"wander",
    a.kind==="fish"?"explorando el océano":a.kind==="bird"?"planeando sobre el planeta":
    a.kind==="pred"?"explorando su territorio":"explorando la pradera",null);
  a.homeLat=a.lat; a.homeLon=a.lon;
}
function choosePrey(a){
  var best=null,bestScore=-Infinity;
  animals.forEach(function(o){
    if(o.kind!=="herb"||o.ownerTribe!==null) return;
    var d=angDist(a.lat,a.lon,o.lat,o.lon);
    if(d>0.95) return;
    /* El depredador elige: cerca, lento, pequeño o herido; evita manadas grandes */
    var herd=groupCenter("herb",o,0.18);
    var faunaPrey=typeof faunaOf==="function"?faunaOf(o):null;
    var score=2.2-d*2.4+(1.15-o.genes.speed)*0.9+(1.1-o.size)*0.6+
      (faunaPrey&&faunaPrey.size>1.25?-1.1:faunaPrey&&faunaPrey.size<0.55?0.5:0)+
      (100-o.energy)*0.006-(herd?herd.n*0.10:0)+a.genes.intel*0.15;
    if(score>bestScore){ bestScore=score; best=o; }
  });
  return best;
}
function updateAnimals(dt){
  for(var i=animals.length-1;i>=0;i--){
    var a=animals[i];
    a.age+=dt; a.timer-=dt; a.decide-=dt;
    var rates=a.kind==="pred"?{hunger:1.3,thirst:0.85,rest:0.6,social:0.65}:
      a.kind==="fish"?{hunger:0.95,thirst:0,rest:0.4,social:0.8}:
      a.kind==="bird"?{hunger:1.05,thirst:0.6,rest:0.55,social:0.8}:
      {hunger:1.05,thirst:0.8,rest:0.55,social:0.75};
    needsTick(a,dt,rates);
    if(a.decide<=0){
      a.decide=rand(0.35,0.85)/(0.6+a.genes.intel*0.55);
      decideAnimal(a);
    }
    var mods=speciesMods[a.kind];
    var speedBase=a.kind==="fish"?0.030:a.kind==="bird"?0.055:a.kind==="pred"?0.040:0.032;
    var faunaSp=typeof faunaOf==="function"?faunaOf(a):null;
    if(faunaSp) speedBase*=faunaSp.speed;
    var speed=speedBase*a.genes.speed*mods.speed*(0.75+a.size*0.3)*weatherSpeedFactor(a);
    if(faunaSp&&faunaSp.ground&&a.task!=="flee") a.alt=clamp(a.alt,0.003,0.008);
    if(faunaSp&&faunaSp.water&&a.kind==="bird"&&a.task==="drink") a.alt=0.005;
    var ci=cellAt(a.lat,a.lon);
    switch(a.task){
      case "flee": {
        var threat=agentById(animals,a.targetId)||agentById(humans,a.targetId);
        if(threat) a.heading=bearing(threat.lat,threat.lon,a.lat,a.lon);
        else if(a.memDanger) a.heading=bearing(a.memDanger.lat,a.memDanger.lon,a.lat,a.lon);
        if(a.kind==="fish") wander(a,speed*1.7,dt,"land");
        else if(a.kind==="bird"){ moveAgent(a,speed*1.55,dt); a.alt=clamp(a.alt+dt*0.02,0.016,0.05); }
        else{
          if(height[aheadCell(a,0.045)]<=seaLevel) a.heading+=1.5*dt*3;
          moveAgent(a,speed*1.85,dt);
        }
        a.energy-=dt*0.5; a.rest=clamp(a.rest+dt*0.8,0,100);
        break;
      }
      case "rest": {
        a.rest=Math.max(0,a.rest-dt*7);
        a.energy=clamp(a.energy+dt*1.6,0,100);
        a.social=Math.max(0,a.social-dt*1.2);
        if(a.kind==="bird"){
          if(heightAt(a.lat,a.lon)>seaLevel) a.alt=clamp(a.alt-dt*0.016,0.008,0.05);
          else{ /* sobre el mar no se posa: busca la costa */
            a.alt=clamp(a.alt+dt*0.01,0.016,0.05);
            var coast=findHabitatSpot("herb",a.lat,a.lon);
            if(coast){ a.targetLat=coast.lat; a.targetLon=coast.lon;
              steerTo(a,coast.lat,coast.lon,dt,2.4); moveAgent(a,speed,dt); }
            a.state="buscando una rama en tierra firme";
          }
        }
        if(Math.random()<dt*0.7){
          spawnParticle(a.lat,a.lon,0.05,{color:"#bcd2ff",life:1.1,size:2.4,vAlt:0.025});
        }
        if(a.rest<=4) a.decide=0;
        break;
      }
      case "drink": {
        if(goTo(a,speed*1.15,dt,0.04,"water")){
          a.thirst=Math.max(0,a.thirst-dt*26);
          a.energy=clamp(a.energy+dt*2,0,100);
          a.state="bebiendo agua fresca";
          if(Math.random()<dt*2) spawnParticle(a.lat,a.lon,0.025,{color:"#8ecbff",life:0.6,size:2.2,vAlt:0.02});
          if(a.thirst<=3) a.decide=0;
        }
        break;
      }
      case "graze": case "peck": {
        var arrived=goTo(a,speed*1.1,dt,0.04,a.kind==="bird"?null:"water");
        if(a.kind==="bird") a.alt=clamp(a.alt-dt*0.02,
          heightAt(a.lat,a.lon)>seaLevel?0.010:0.024,0.05);
        if(arrived){
          if(veg[ci]>0.10){
            veg[ci]=Math.max(0,veg[ci]-dt*0.055);
            a.hunger=Math.max(0,a.hunger-dt*15*a.genes.resilience);
            a.energy=clamp(a.energy+dt*4.5,0,100);
            a.state=a.kind==="bird"?"picoteando semillas":"pastando tranquilo";
            if(Math.random()<dt*1.6) spawnParticle(a.lat,a.lon,0.028,{color:"#7ed957",life:0.6,size:2.2,vAlt:0.02});
            /* Dispersa semillas: su paso crea pradera nueva */
            if(Math.random()<dt*0.10){
              var ni=idx((ci%GW)+Math.floor(rand(-2,3)),clamp(Math.floor(ci/GW)+Math.floor(rand(-2,3)),0,GH-1));
              if(isLand(ni)) veg[ni]=clamp(veg[ni]+0.08,0,1);
            }
            if(a.hunger<=8) a.decide=0;
          }else{ a.memFood=null; a.decide=0; }
        }
        break;
      }
      case "feed": {
        goTo(a,speed*1.1,dt,0.05,"land");
        if(!isLand(ci)&&microbe[ci]>0.08){
          microbe[ci]=Math.max(0,microbe[ci]-dt*0.03);
          a.hunger=Math.max(0,a.hunger-dt*13);
          a.energy=clamp(a.energy+dt*3.5,0,100);
          a.state="alimentándose del plancton";
          if(a.hunger<=8) a.decide=0;
        }
        a.jumpTimer-=dt;
        if(a.jumpTimer<=0){ a.jump=1; a.jumpTimer=rand(3,10); }
        if(a.jump>0) a.jump=Math.max(0,a.jump-dt*1.7);
        a.alt=0.003+Math.sin(a.jump*Math.PI)*0.012;
        break;
      }
      case "hunt": case "track": {
        var prey=agentById(animals,a.targetId);
        if(a.task==="hunt"&&prey){
          a.targetLat=prey.lat; a.targetLon=prey.lon;
          var pd=angDist(a.lat,a.lon,prey.lat,prey.lon);
          var chase=pd<0.30?speed*1.9:speed*1.35;
          goTo(a,chase,dt,0.01,"water");
          a.energy-=dt*(pd<0.3?0.85:0.4);
          if(pd<0.030){
            var catchChance=clamp(0.42+(a.genes.speed-prey.genes.speed)*0.55+
              (a.genes.strength-prey.size)*0.30+(100-prey.energy)*0.002,0.12,0.92);
            if(Math.random()<catchChance){
              var pi=animals.indexOf(prey);
              if(pi>=0){
                burst(prey.lat,prey.lon,"#e8c39a",14,0.045,0.025);
                speciesEvo.herb.deaths++;
                animals.splice(pi,1);
                if(pi<i) i--;
              }
              a.hunger=0; a.energy=clamp(a.energy+42,0,100);
              a.state="comiendo su presa";
              gainXp(a,10);
              /* Comparte con la manada cercana */
              animals.forEach(function(o){
                if(o.kind==="pred"&&o.id!==a.id&&angDist(a.lat,a.lon,o.lat,o.lon)<0.22){
                  o.hunger=Math.max(0,o.hunger-38);
                  o.energy=clamp(o.energy+16,0,100);
                }
              });
              a.decide=0.4;
            }else{
              prey.decide=0; prey.task="flee"; prey.targetId=a.id;
              prey.state="escapando por poco";
              a.hunger=clamp(a.hunger+7,0,100);
              a.state="la presa se le escapó";
              a.decide=rand(0.8,1.6);
            }
          }
        }else{
          if(goTo(a,speed*1.2,dt,0.05,"water")) a.decide=0;
        }
        break;
      }
      case "mate": {
        var mate=agentById(animals,a.targetId);
        if(!mate){ a.decide=0; break; }
        a.targetLat=mate.lat; a.targetLon=mate.lon;
        if(goTo(a,speed*1.25,dt,0.045,a.kind==="fish"?"land":a.kind==="bird"?null:"water")){
          if(breedAnimal(a,mate)) setTask(a,"social","cuidando a su cría",null);
          else a.decide=0.6;
        }
        break;
      }
      case "followParent": case "followOwner": {
        var leader=a.task==="followParent"?agentById(animals,a.targetId):agentById(humans,a.targetId);
        if(!leader){ a.decide=0; break; }
        a.targetLat=leader.lat; a.targetLon=leader.lon;
        var ld=angDist(a.lat,a.lon,leader.lat,leader.lon);
        if(ld>0.05){
          goTo(a,speed*(ld>0.18?1.6:1.15),dt,0.04,"water");
          if(a.task==="followOwner"&&heightAt(leader.lat,leader.lon)<=seaLevel)
            a.state="esperando a su humano en la orilla";
        }
        else{
          a.social=Math.max(0,a.social-dt*4);
          if(a.hunger>45&&veg[ci]>0.15){
            veg[ci]=Math.max(0,veg[ci]-dt*0.04);
            a.hunger=Math.max(0,a.hunger-dt*11);
            a.state="pastando junto a "+(leader.name||"su progenitor");
          }
        }
        break;
      }
      case "social": {
        if(a.targetLat!==null){
          var gd=angDist(a.lat,a.lon,a.targetLat,a.targetLon);
          if(gd>0.07) goTo(a,speed*1.2,dt,0.05,a.kind==="fish"?"land":a.kind==="bird"?null:"water");
          else wander(a,speed*0.45,dt,a.kind==="fish"?"land":a.kind==="bird"?null:"water");
        }else wander(a,speed*0.5,dt,a.kind==="fish"?"land":a.kind==="bird"?null:"water");
        a.social=Math.max(0,a.social-dt*5);
        if(a.kind==="bird") a.alt=0.030+Math.sin(time*0.8+a.phase)*0.008;
        break;
      }
      case "migrate": {
        if(goTo(a,speed*1.45,dt,0.07,a.kind==="fish"?"land":a.kind==="bird"?null:"water")) a.decide=0;
        if(a.kind==="bird"){
          a.alt=clamp(a.alt+dt*0.012,0.016,0.05);
          if(Math.random()<dt*0.05&&isLand(ci)) veg[ci]=clamp(veg[ci]+0.05,0,1);
        }
        break;
      }
      default: {
        wander(a,speed*(a.kind==="bird"?1.15:0.75),dt,
          a.kind==="fish"?"land":a.kind==="bird"?null:"water");
        if(a.kind==="bird") a.alt=0.030+Math.sin(time*0.8+a.phase)*0.008;
        if(a.kind==="fish"){
          a.jumpTimer-=dt;
          if(a.jumpTimer<=0){ a.jump=1; a.jumpTimer=rand(3,10); }
          if(a.jump>0) a.jump=Math.max(0,a.jump-dt*1.7);
          a.alt=0.003+Math.sin(a.jump*Math.PI)*0.012;
        }
      }
    }
    if((a.kind==="herb"||a.kind==="pred")&&heightAt(a.lat,a.lon)<=seaLevel){
      a.state="nadando hacia la orilla";
      a.energy-=dt*0.7;
      if(Math.random()<dt*3) spawnParticle(a.lat,a.lon,0.006,{
        kind:"splash",color:"#bfe2ff",life:0.4,size:2.0,vAlt:0.016});
      if(a.task==="rest") a.decide=0;
    }
    if(a.kind==="fish"&&heightAt(a.lat,a.lon)>seaLevel){
      a.state="coleando de vuelta al agua";
      a.energy-=dt*0.9;
      if(a.task==="rest") a.decide=0;
    }
    if((a.stuck||0)>7){ a.stuck=0; a.decide=0; a.heading+=Math.PI*0.85; }
    var lifespan=a.kind==="fish"?330:a.kind==="bird"?350:a.kind==="pred"?330:310;
    if(a.energy<=0||a.age>lifespan/a.genes.resilience){
      burst(a.lat,a.lon,"rgba(205,210,235,0.9)",7,0.03,0.025);
      speciesEvo[a.kind].deaths++;
      if(featuredAgent===a) featuredAgent=null;
      animals.splice(i,1);
    }
  }
}
function wanderLand(a,speed,dt){ wander(a,speed,dt,"water"); }

/* ===== Habitantes: nombre, oficio, memoria y decisiones propias ===== */
function humanHomeCity(hu){
  var best=null,bestD=9;
  cities.forEach(function(c){
    if(c.tribe!==hu.tribe) return;
    var d=angDist(hu.lat,hu.lon,c.lat,c.lon);
    if(d<bestD){ bestD=d; best=c; }
  });
  return best;
}
function depositCarry(hu){
  if(hu.carry<=0) return;
  var city=humanHomeCity(hu);
  if(city&&angDist(hu.lat,hu.lon,city.lat,city.lon)<0.42){
    var nation=tribes[hu.tribe];
    var workBoost=0.8+(nation?(nation.prosperity||0.5)*0.5:0.25)+
      (nation&&nation.policy==="agricultura"&&hu.role==="agricultor"?0.25:0);
    city.stores=(city.stores||0)+hu.carry*8*workBoost;
    city.food=clamp(city.food+hu.carry*0.05*workBoost,0,1.4);
    city.happiness=clamp(city.happiness+0.012,0.1,1);
    if(nation) nation.treasury=(nation.treasury||0)+hu.carry*1.6*workBoost;
  }
  hu.carry=0;
  gainXp(hu,5);
  if(typeof lifeOnWork==="function") lifeOnWork(hu,2.2,"provisiones");
}
function decideHuman(hu){
  if(typeof ensureLifeIdentity==="function") ensureLifeIdentity(hu);
  var g=hu.genes, ci=cellAt(hu.lat,hu.lon);
  var tribe=tribes[hu.tribe];
  /* Peligro: depredadores, enemigos, tormentas, fuego */
  var danger=nearestAnimal("pred",hu.lat,hu.lon,0.30,null);
  var enemy=null;
  if(tribe&&tribe.atWar.length){
    enemy=nearestHuman(hu.lat,hu.lon,0.34,function(o){
      /* Nadie ataca a El Primero: es inmortal y respetado. */
      return tribe.atWar.indexOf(o.tribe)>=0&&o.age>=12&&!o.isFirst;
    });
  }
  var stormNear=storms.some(function(s){ return angDist(hu.lat,hu.lon,s.lat,s.lon)<0.20; });
  var wHu=weatherAt(hu.lat,hu.lon);
  var severeWeather=wHu.severity>0.92&&hu.role!=="militar"&&hu.role!=="guerrero"&&hu.role!=="bombero"&&hu.role!=="policia";
  if((danger&&hu.role!=="guerrero"&&hu.role!=="militar"&&hu.role!=="cazador"&&hu.role!=="policia")||
     (enemy&&hu.role!=="guerrero"&&hu.role!=="militar"&&hu.role!=="policia")||
     (stormNear&&hu.role!=="bombero")||severeWeather){
    hu.memDanger={lat:hu.lat,lon:hu.lon};
    var refuge=humanHomeCity(hu);
    setTask(hu,"flee",stormNear||severeWeather?
      "refugiándose del "+(wHu.label||"temporal")+" en casa":"huyendo del peligro",
      refuge||{lat:hu.homeLat,lon:hu.homeLon});
    return;
  }
  if(hu.settler){
    if(hu.targetLat===null){
      var spot=findSettleSpot(hu.lat,hu.lon);
      if(spot){ hu.targetLat=spot.lat; hu.targetLon=spot.lon; }
    }
    hu.task="settle"; hu.state="viajando a fundar una ciudad";
    return;
  }
  /* Niños: Utility AI entre familia, escuela, juego, comida y descanso */
  if(hu.age<12){
    if(typeof lifeApplyDecision==="function"&&lifeApplyDecision(hu)) return;
    var adult=nearestHuman(hu.lat,hu.lon,0.6,function(o){
      return o.tribe===hu.tribe&&o.age>=12&&o.id!==hu.id;
    });
    if(adult&&adult.dist>0.05){
      setTask(hu,"followAdult","aprendiendo de los mayores",adult.ent);
      hu.targetId=adult.ent.id;
    }else setTask(hu,"social","jugando cerca de casa",{lat:hu.homeLat,lon:hu.homeLon});
    return;
  }
  if(!hu.isFirst&&typeof firstEntity==="function"){
    var firstNear=firstEntity();
    if(firstNear&&angDist(hu.lat,hu.lon,firstNear.lat,firstNear.lon)<0.16&&
       Math.random()<0.30){
      setTask(hu,"social","inclinándose ante "+firstNear.name+", El Primero, al que adora",
        {lat:firstNear.lat,lon:firstNear.lon});
      hu.targetId=firstNear.id;
      return;
    }
  }
  if(firstIsAlone(hu)){
    var hourAlone=localHour(hu.lon);
    if(hourAlone>=21.6||hourAlone<4.9)
      setTask(hu,"rest","durmiendo bajo las estrellas, solo en el mundo estéril",{lat:hu.homeLat,lon:hu.homeLon});
    else
      setTask(hu,"social","solo en el mundo estéril, sostenido por el ancla del Umbral, esperando tu siembra",{lat:hu.homeLat,lon:hu.homeLon});
    return;
  }
  if(!hu.role||hu.role==="colono") hu.role=pickRole(hu);
  /* El Primero siente hambre y sed: si lo reconocen, ofrendas;
     si no lo identifican, se suple el mismo (mv-17). */
  if(hu.isFirst&&typeof firstNeedsDecision==="function"&&firstNeedsDecision(hu)) return;
  /* Utility AI: necesidades, familia, salud, amor, aprendizaje y
     empleo compiten por puntaje. Si gana trabajar, sigue el oficio. */
  if(typeof lifeApplyDecision==="function"&&lifeApplyDecision(hu)) return;
  /* Cambios de oficio según la vida que le toca (El Primero conserva
     el arquetipo que elegiste: es tu viva imagen, no un vecino más) */
  if(!hu.isFirst&&hu.job&&!hu.job.employed&&Math.random()<0.05){
    var newRole=pickRole(hu);
    if(newRole!==hu.role){ hu.role=newRole; hu.xp=Math.floor(hu.xp*0.6); }
  }
  /* Rutina diaria según la hora local: dormir, desayunar, trabajar,
     comer, volver a casa. Los militares y algunos comerciantes hacen
     turno de noche; el resto vive con el sol. */
  var hourHu=localHour(hu.lon);
  var nightShift=(hu.role==="militar"||hu.role==="guerrero"||hu.role==="comerciante"||hu.role==="policia"||hu.role==="bombero")&&(hu.id%4===0)||
    (hu.role==="ladron"&&hu.id%2===0); /* el ladrón prefiere la noche */
  if(!nightShift&&(hourHu>=21.6||hourHu<4.9)){
    var distHome=angDist(hu.lat,hu.lon,hu.homeLat,hu.homeLon);
    if(distHome<0.62){
      setTask(hu,"rest","durmiendo en casa hasta el amanecer",{lat:hu.homeLat,lon:hu.homeLon});
    }else{
      setTask(hu,"rest","durmiendo bajo las estrellas, lejos de casa",{lat:hu.lat,lon:hu.lon});
    }
    return;
  }
  if(hourHu>=4.9&&hourHu<6.8&&hu.hunger>34){
    setTask(hu,hu.carry>0?"eat":"social","desayunando y preparándose para el día",
      {lat:hu.homeLat,lon:hu.homeLon});
    return;
  }
  if(hourHu>=12.2&&hourHu<13.8&&hu.hunger>42){
    setTask(hu,hu.carry>0?"eat":"social","almorzando y descansando un rato",
      {lat:hu.homeLat,lon:hu.homeLon});
    return;
  }
  if(hourHu>=18.4&&hourHu<21.6&&hu.task!=="trade"&&hu.task!=="explore"&&
     angDist(hu.lat,hu.lon,hu.homeLat,hu.homeLon)<0.55){
    if(hu.carry>=0.8){ setTask(hu,"return","volviendo a casa al atardecer",{lat:hu.homeLat,lon:hu.homeLon}); return; }
    if(hu.social>30||hu.hunger>48){
      setTask(hu,"social","cenando y contando el día con su familia",{lat:hu.homeLat,lon:hu.homeLon});
      return;
    }
  }
  /* Necesidades básicas antes que el oficio */
  if(hu.rest>84&&hu.hunger<90){ setTask(hu,"rest","durmiendo en casa",{lat:hu.homeLat,lon:hu.homeLon}); return; }
  if(hu.thirst>78){
    var ws=waterSpot(hu);
    if(ws){ setTask(hu,"drink","yendo por agua",ws); return; }
  }
  if(hu.hunger>74){
    if(hu.carry>0){ setTask(hu,"eat","comiendo lo que recolectó",null); return; }
    var city=humanHomeCity(hu);
    if(city&&city.stores>4){ setTask(hu,"eatCity","yendo a comer a "+city.name,city); return; }
    var fs=foodSpot(hu);
    if(fs){ setTask(hu,"gather","buscando comida",fs); return; }
  }
  /* Pareja e hijos: la población visible crece sola */
  if(hu.breedCd<=0&&hu.energy>60&&hu.hunger<62&&hu.rest<74&&humans.length<150){
    var partnerEnt=(typeof lifeSpouse==="function"&&lifeSpouse(hu))||
      (hu.partnerId?agentById(humans,hu.partnerId):null)||
      (typeof lifeCourtshipCandidate==="function"?lifeCourtshipCandidate(hu):null);
    if(partnerEnt&&partnerEnt.age>=16&&partnerEnt.age<230&&partnerEnt.energy>48){
      var partnerDist=angDist(hu.lat,hu.lon,partnerEnt.lat,partnerEnt.lon);
      var relPartner=typeof lifeRelation==="function"?lifeRelation(hu,partnerEnt):null;
      if(partnerDist<0.05&&(hu.spouseId===partnerEnt.id||(relPartner&&relPartner.romance>=52))){
        breedHuman(hu,partnerEnt);
        setTask(hu,"family","cuidando a su familia",{lat:hu.homeLat,lon:hu.homeLon});
      }else if(partnerDist<0.85){
        setTask(hu,hu.spouseId===partnerEnt.id?"partner":"court",
          hu.spouseId===partnerEnt.id?"buscando a su pareja, "+partnerEnt.name:
            "conociendo mejor a "+partnerEnt.name,partnerEnt);
        hu.targetId=partnerEnt.id;
      }
      return;
    }
  }
  if(hu.carry>=2.4){
    var home=humanHomeCity(hu);
    setTask(hu,"return","llevando provisiones a casa",home||{lat:hu.homeLat,lon:hu.homeLon});
    return;
  }
  /* Oficio */
  switch(hu.role){
    case "cazador": {
      var prey=nearestAnimal("herb",hu.lat,hu.lon,0.85,null,function(o){return o.ownerTribe===null;})||
               nearestAnimal("bird",hu.lat,hu.lon,0.6,null);
      if(prey){ setTask(hu,"hunt","siguiendo el rastro de una presa",prey.ent); hu.targetId=prey.ent.id; }
      else{
        var hs=foodSpot(hu);
        setTask(hu,"gather","explorando zonas de caza",hs||{lat:hu.homeLat,lon:hu.homeLon});
      }
      break;
    }
    case "agricultor": {
      var farmSpot=sampleSpot(hu.homeLat,hu.homeLon,0.30,24,function(i){
        if(!isLand(i)||height[i]-seaLevel>0.3) return null;
        return (1-farm[i])*1.2+fert[i]+moist[i]*0.5;
      });
      setTask(hu,"farm","trabajando la tierra",farmSpot||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "constructor": {
      var bc=humanHomeCity(hu);
      setTask(hu,"build",bc&&bc.project?"construyendo "+bc.project.name:"levantando casas",
        bc||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "explorador": {
      var far=sampleSpot(hu.lat,hu.lon,1.25,30,function(i,aLat,aLon){
        if(!isLand(i)||height[i]-seaLevel>0.34) return null;
        var temp=cellTemp(i,aLat);
        if(temp<2||temp>36) return null;
        return veg[i]+fert[i]*0.7+(nearestCity(aLat,aLon,0.4)?0:0.5);
      });
      setTask(hu,"explore","explorando tierras desconocidas",far||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "sabio": {
      var sc=humanHomeCity(hu);
      setTask(hu,"research",sc?"investigando en "+sc.name:"observando las estrellas",
        sc||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "guerrero": {
      if(enemy){ setTask(hu,"fight","defendiendo a los suyos",enemy.ent); hu.targetId=enemy.ent.id; }
      else if(tribe&&tribe.atWar.length){
        var enemyCity=null,ed=9;
        cities.forEach(function(c){
          if(tribe.atWar.indexOf(c.tribe)<0) return;
          var d=angDist(hu.lat,hu.lon,c.lat,c.lon);
          if(d<ed){ ed=d; enemyCity=c; }
        });
        setTask(hu,"patrol","marchando a la frontera",enemyCity||{lat:hu.homeLat,lon:hu.homeLon});
      }else{
        var border=sampleSpot(hu.homeLat,hu.homeLon,0.34,14,function(i){
          return isLand(i)?Math.random():null;
        });
        setTask(hu,"patrol","patrullando el territorio",border||{lat:hu.homeLat,lon:hu.homeLon});
      }
      break;
    }
    case "comerciante": {
      var dest=null,dd=9;
      cities.forEach(function(c){
        if(c.tribe===hu.tribe&&angDist(hu.lat,hu.lon,c.lat,c.lon)<0.2) return;
        var d=angDist(hu.lat,hu.lon,c.lat,c.lon);
        if(d<dd&&d>0.18){ dd=d; dest=c; }
      });
      if(dest){ setTask(hu,"trade","viajando a comerciar a "+dest.name,dest); hu.targetId=null; }
      else setTask(hu,"gather","buscando mercancías",foodSpot(hu)||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "sanador": {
      var hurt=nearestHuman(hu.lat,hu.lon,0.7,function(o){
        return o.tribe===hu.tribe&&o.id!==hu.id&&o.energy<58;
      });
      if(hurt){ setTask(hu,"heal","yendo a curar a "+hurt.ent.name,hurt.ent); hu.targetId=hurt.ent.id; }
      else{
        var herbs=foodSpot(hu);
        setTask(hu,"gather","recogiendo plantas medicinales",herbs||{lat:hu.homeLat,lon:hu.homeLon});
      }
      break;
    }
    case "pescador": {
      var coast=waterSpot(hu);
      setTask(hu,"gather","pescando en la costa al "+dayPhase(hourHu).toLowerCase(),
        coast||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "minero": {
      var mineSpot=sampleSpot(hu.homeLat,hu.homeLon,0.42,26,function(i){
        if(!isLand(i)) return null;
        var elev=height[i]-seaLevel;
        return elev>0.16?elev*2.2+fert[i]*0.4:null;
      });
      setTask(hu,"mine","trabajando en la mina",mineSpot||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "herrero": {
      var forgeCity=humanHomeCity(hu);
      setTask(hu,"forge",forgeCity?"forjando herramientas en "+forgeCity.name:
        "forjando herramientas para su gente",forgeCity||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "maestro": {
      var schoolCity=humanHomeCity(hu);
      setTask(hu,"research",schoolCity?"enseñando en la escuela de "+schoolCity.name:"enseñando a los niños",
        schoolCity||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "ingeniero": {
      var engCity=humanHomeCity(hu);
      setTask(hu,"build",engCity&&engCity.project?
        "dirigiendo la obra de "+engCity.project.name:"diseñando puentes y edificios",
        engCity||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "medico": {
      var sick=nearestHuman(hu.lat,hu.lon,0.8,function(o){
        return o.tribe===hu.tribe&&o.id!==hu.id&&(o.energy<66||o.hunger>82);
      });
      if(sick){ setTask(hu,"heal","atendiendo a "+sick.ent.name+" en el hospital",sick.ent); hu.targetId=sick.ent.id; }
      else{
        var medCity=humanHomeCity(hu);
        setTask(hu,"research",medCity?"trabajando en el hospital de "+medCity.name:"preparando medicinas",
          medCity||{lat:hu.homeLat,lon:hu.homeLon});
      }
      break;
    }
    case "militar": {
      if(enemy){ setTask(hu,"fight","defendiendo la frontera",enemy.ent); hu.targetId=enemy.ent.id; }
      else if(tribe&&tribe.atWar.length){
        var frontCity=null,fd2=9;
        cities.forEach(function(c){
          if(tribe.atWar.indexOf(c.tribe)<0) return;
          var d=angDist(hu.lat,hu.lon,c.lat,c.lon);
          if(d<fd2){ fd2=d; frontCity=c; }
        });
        setTask(hu,"patrol","marchando al frente con su ejército",frontCity||{lat:hu.homeLat,lon:hu.homeLon});
      }else{
        var borderSpot=sampleSpot(hu.homeLat,hu.homeLon,0.55,22,function(i,aLat,aLon){
          if(!isLand(i)||owner[i]!==hu.tribe) return null;
          var nearBorder=false;
          [[0.03,0],[-0.03,0],[0,0.03],[0,-0.03]].forEach(function(off){
            var oi=cellAt(aLat+off[0],aLon+off[1]);
            if(isLand(oi)&&owner[oi]!==hu.tribe) nearBorder=true;
          });
          return nearBorder?2+Math.random():Math.random()*0.4;
        });
        setTask(hu,"patrol",nightShift?"guardia nocturna en la frontera":"patrullando la frontera",
          borderSpot||{lat:hu.homeLat,lon:hu.homeLon});
      }
      break;
    }
    case "politico": {
      var capCity=humanHomeCity(hu);
      var aggPol=tribe?nationAggregates(tribe):null;
      if(aggPol&&aggPol.capital) capCity=aggPol.capital;
      setTask(hu,"govern",capCity?"gobernando y recibiendo vecinos en "+capCity.name:"hablando con su gente",
        capCity||{lat:hu.homeLat,lon:hu.homeLon});
      break;
    }
    case "policia": {
      var thiefNear=nearestHuman(hu.lat,hu.lon,0.5,function(o){
        return o.tribe===hu.tribe&&o.role==="ladron"&&o.age>=12&&!o.isFirst;
      });
      if(enemy){ setTask(hu,"fight","protegiendo a su gente del enemigo",enemy.ent); hu.targetId=enemy.ent.id; }
      else if(thiefNear){
        setTask(hu,"patrol","persiguiendo a "+thiefNear.ent.name+", ladrón/a conocido/a",thiefNear.ent);
        hu.targetId=thiefNear.ent.id;
      }else{
        var polCity=humanHomeCity(hu);
        var patrolSpot=sampleSpot(hu.homeLat,hu.homeLon,0.30,16,function(i){
          return isLand(i)?Math.random():null;
        });
        setTask(hu,"patrol",polCity?"patrullando las calles de "+polCity.name:"patrullando el territorio",
          patrolSpot||polCity||{lat:hu.homeLat,lon:hu.homeLon});
      }
      break;
    }
    case "bombero": {
      var fireSpot=null,fireD=9;
      if(typeof fires!=="undefined") fires.forEach(function(f){
        var fd=angDist(hu.lat,hu.lon,f.lat,f.lon);
        if(fd<fireD){ fireD=fd; fireSpot=f; }
      });
      if(fireSpot&&fireD<1.1){
        setTask(hu,"patrol","corriendo a apagar un incendio",fireSpot);
        if(fireD<0.06&&Math.random()<0.5){
          var fi=fires.indexOf(fireSpot);
          if(fi>=0) fires.splice(fi,1);
          logEvent(hu.name+", bombero/a, apaga un incendio y salva lo que había cerca.");
          gainXp(hu,8);
        }
      }else{
        var bomCity=humanHomeCity(hu);
        setTask(hu,"build",bomCity?"de guardia en la estación de bomberos de "+bomCity.name:"preparando agua y refugios",
          bomCity||{lat:hu.homeLat,lon:hu.homeLon});
      }
      break;
    }
    case "ladron": {
      /* Acecha a quien tiene algo que perder y se esconde si la
         policía anda cerca. El botín es real: riqueza y
         provisiones cambian de manos, y a veces lo atrapan. */
      var policeNear=nearestHuman(hu.lat,hu.lon,0.22,function(o){
        return o.tribe===hu.tribe&&o.role==="policia"&&o.age>=12;
      });
      if(policeNear){
        setTask(hu,"hide","escondiéndose de la policía con el botín",
          {lat:hu.homeLat,lon:hu.homeLon});
        break;
      }
      var mark=nearestHuman(hu.lat,hu.lon,0.75,function(o){
        return o.tribe===hu.tribe&&o.id!==hu.id&&o.age>=14&&!o.isFirst&&
          o.role!=="policia"&&o.role!=="ladron"&&
          ((o.wealth||0)>70||o.role==="comerciante"||o.role==="politico");
      });
      if(mark){
        setTask(hu,"steal","acechando a "+mark.ent.name+" entre la gente",mark.ent);
        hu.targetId=mark.ent.id;
      }else{
        var marketCity=humanHomeCity(hu);
        var prowl=sampleSpot(hu.homeLat,hu.homeLon,0.26,14,function(i){
          return isLand(i)?Math.random():null;
        });
        setTask(hu,"hide",marketCity?"rondando el mercado de "+marketCity.name+
          " buscando una bolsa descuidada":"rondando en busca de algo que robar",
          prowl||marketCity||{lat:hu.homeLat,lon:hu.homeLon});
      }
      break;
    }
    default: { /* recolector */
      var gather=foodSpot(hu);
      setTask(hu,"gather","recolectando frutos",gather||{lat:hu.homeLat,lon:hu.homeLon});
    }
  }
  if(hu.social>94&&hu.task!=="trade"&&hu.task!=="explore"&&
     !(hu.lifeDecision&&hu.lifeDecision.action==="work")){
    setTask(hu,"social","reuniéndose con su gente",{lat:hu.homeLat,lon:hu.homeLon});
  }
}
function breedHuman(hu,partner){
  hu.energy-=14; hu.hunger=clamp(hu.hunger+16,0,100);
  hu.breedCd=rand(135,220)/hu.genes.fertility/speciesMods.human.fertility/speciesPace("human");
  partner.energy-=10;
  partner.breedCd=rand(125,205)/partner.genes.fertility/speciesPace("human");
  hu.partnerId=partner.id; partner.partnerId=hu.id;
  if(typeof lifeRelate==="function") lifeRelate(hu,partner,12,10,14);
  var baby=spawnHuman(hu.lat+rand(-0.012,0.012),hu.lon+rand(-0.012,0.012),hu.tribe,false,hu,partner);
  baby.homeLat=hu.homeLat; baby.homeLon=hu.homeLon;
  if(Math.random()<0.55) baby.role=hu.role; /* el oficio también se hereda a veces */
  burst(hu.lat,hu.lon,"#ffb8d1",10,0.03,0.04);
  gainXp(hu,7); gainXp(partner,7);
  sfx.pop();
  return baby;
}
function updateHumans(dt){
  for(var i=humans.length-1;i>=0;i--){
    var hu=humans[i];
    /* El Primero es inmortal siempre: no envejece mas alla de su
       plenitud ni puede morir por ninguna via. Sus años vividos
       si se cuentan, para los hitos de su leyenda. */
    var anchoredAlone=firstIsAlone(hu);
    if(hu.isFirst){
      hu.yearsLived=(hu.yearsLived||0)+dt;
      if(typeof sustainFirst==="function") sustainFirst(hu);
    }else if(!anchoredAlone) hu.age+=dt;
    hu.timer-=dt; hu.decide-=dt;
    needsTick(hu,dt,{hunger:0.95,thirst:0.8,rest:0.55,social:0.7});
    if(anchoredAlone){
      hu.hunger=Math.min(hu.hunger,42);
      hu.thirst=Math.min(hu.thirst,42);
      hu.rest=Math.min(hu.rest,55);
      hu.social=Math.min(hu.social,40);
      hu.energy=Math.max(hu.energy,62);
    }
    var ci=cellAt(hu.lat,hu.lon);
    if(farm[ci]>0.4&&hu.hunger>55){ farm[ci]-=dt*0.015; hu.hunger=Math.max(0,hu.hunger-dt*9); }
    if(!hu.isFirst&&(hu.energy<=0||hu.age>380/hu.genes.resilience)){
      burst(hu.lat,hu.lon,"rgba(220,210,255,0.9)",9,0.03,0.03);
      speciesEvo.human.deaths++;
      if(typeof lifeOnDeath==="function"&&!firstIsAlone(hu)){
        lifeOnDeath(hu,hu.age>240?"la vejez":"hambre, enfermedad o peligro");
      }
      if(hu.age>240&&Math.random()<0.5){
        logEvent(hu.name+", "+(ROLE_LABEL[hu.role]||"habitante").toLowerCase()+" de la generación "+hu.gen+", muere de viejo/a. Su historia queda en la crónica.");
      }
      if(featuredAgent===hu) featuredAgent=null;
      humans.splice(i,1);
      continue;
    }
    if(hu.decide<=0){
      hu.decide=rand(0.4,0.95)/(0.6+hu.genes.intel*0.55);
      decideHuman(hu);
    }
    var speed=0.030*hu.genes.speed*speciesMods.human.speed*(hu.age<12?0.72:1)*weatherSpeedFactor(hu);
    if(hu.isFirst&&(hu.hunger>80||hu.thirst>80)) speed*=0.80; /* inmortal, pero el hambre pesa */
    var homeCity=humanHomeCity(hu);
    if(homeCity&&angDist(hu.lat,hu.lon,homeCity.lat,homeCity.lon)<0.30&&!hu.settler){
      hu.homeLat=homeCity.lat; hu.homeLon=homeCity.lon;
    }
    switch(hu.task){
      case "flee": {
        if(goTo(hu,speed*1.8,dt,0.05,"water")){ hu.decide=0.3; }
        hu.energy-=dt*0.4;
        break;
      }
      case "settle": {
        if(hu.targetLat===null){ hu.decide=0; break; }
        var arrived=goTo(hu,speed*1.35,dt,0.05,"water");
        hu.homeLat=hu.lat; hu.homeLon=hu.lon;
        if(arrived&&isLand(cellAt(hu.lat,hu.lon))){
          if(!nearestCity(hu.lat,hu.lon,0.26)&&
             !(typeof colonyBlocksFounding==="function"&&
               colonyBlocksFounding(hu.lat,hu.lon))){
            var city=foundCity(hu.lat,hu.lon,hu.tribe);
            hu.homeLat=city.lat; hu.homeLon=city.lon;
            hu.role="constructor";
          }
          hu.settler=false; hu.targetLat=null; hu.decide=0;
        }
        break;
      }
      case "rest": {
        if(angDist(hu.lat,hu.lon,hu.homeLat,hu.homeLon)>0.05) goTo(hu,speed,dt,0.05,"water");
        else{
          hu.state="durmiendo en casa";
          hu.rest=Math.max(0,hu.rest-dt*8);
          hu.energy=clamp(hu.energy+dt*2,0,100);
          hu.social=Math.max(0,hu.social-dt*2);
          if(hu.rest<=4) hu.decide=0;
        }
        break;
      }
      case "drink": {
        if(goTo(hu,speed*1.15,dt,0.04,"water")){
          hu.thirst=Math.max(0,hu.thirst-dt*28);
          hu.state="bebiendo agua fresca";
          if(hu.thirst<=3) hu.decide=0;
        }
        break;
      }
      case "eat": {
        hu.carry=Math.max(0,hu.carry-dt*0.5);
        hu.hunger=Math.max(0,hu.hunger-dt*18);
        hu.energy=clamp(hu.energy+dt*3,0,100);
        if(hu.hunger<=10||hu.carry<=0) hu.decide=0;
        break;
      }
      case "eatCity": {
        if(goTo(hu,speed*1.2,dt,0.05,"water")){
          var ec=(hu._offerCity?cities.filter(function(cc){
            return cc.name===hu._offerCity; })[0]:null)||humanHomeCity(hu);
          if(ec) ec.stores=Math.max(0,(ec.stores||0)-dt*2);
          hu.hunger=Math.max(0,hu.hunger-dt*20);
          hu.energy=clamp(hu.energy+dt*3.5,0,100);
          hu.state="comiendo con su gente";
          hu.social=Math.max(0,hu.social-dt*4);
          if(hu.hunger<=8) hu.decide=0;
        }
        break;
      }
      case "partner": {
        var partner=agentById(humans,hu.targetId);
        if(!partner){ hu.decide=0; break; }
        hu.targetLat=partner.lat; hu.targetLon=partner.lon;
        if(goTo(hu,speed*1.2,dt,0.05,"water")){
          breedHuman(hu,partner);
          setTask(hu,"social","cuidando a su familia",{lat:hu.homeLat,lon:hu.homeLon});
        }
        break;
      }
      case "followAdult": {
        var adult=agentById(humans,hu.targetId);
        if(!adult){ hu.decide=0; break; }
        hu.targetLat=adult.lat; hu.targetLon=adult.lon;
        if(angDist(hu.lat,hu.lon,adult.lat,adult.lon)>0.045) goTo(hu,speed*1.25,dt,0.04,"water");
        else{
          hu.social=Math.max(0,hu.social-dt*5);
          gainXp(hu,dt*0.8);
        }
        break;
      }
      case "gather": {
        if(goTo(hu,speed*1.15,dt,0.045,"water")){
          if(veg[ci]>0.12){
            veg[ci]=Math.max(0,veg[ci]-dt*0.035);
            hu.carry=clamp(hu.carry+dt*0.55*(0.7+hu.level*0.12),0,3.2);
            hu.state=hu.role==="sanador"?"recogiendo plantas medicinales":"recolectando frutos";
            if(hu.carry>=2.4) hu.decide=0;
          }else{ hu.memFood=null; hu.decide=0; }
        }
        break;
      }
      case "hunt": {
        var prey=agentById(animals,hu.targetId);
        if(!prey){ hu.decide=0; break; }
        hu.targetLat=prey.lat; hu.targetLon=prey.lon;
        var pd=angDist(hu.lat,hu.lon,prey.lat,prey.lon);
        goTo(hu,speed*(pd<0.2?1.75:1.3),dt,0.01,"water");
        if(pd<0.038){
          /* A veces no caza: domestica */
          var faunaPrey2=typeof faunaOf==="function"?faunaOf(prey):null;
          var domesticable=!faunaPrey2||faunaPrey2.domesticable;
          if((prey.kind==="herb"||prey.kind==="bird")&&domesticable&&prey.ownerTribe===null&&prey.genes.aggression<0.95&&
             Math.random()<0.16+hu.genes.social*0.10+(faunaPrey2&&faunaPrey2.domesticable?0.14:0)){
            prey.ownerTribe=hu.tribe; prey.followId=hu.id;
            prey.task="followOwner"; prey.state="viviendo junto a "+hu.name;
            hu.carry=clamp(hu.carry+0.8,0,3.2);
            gainXp(hu,14);
            var preyName=typeof speciesLabel==="function"?speciesLabel(prey).toLowerCase():"animal";
            if(!flags.domesticated){
              flags.domesticated=true;
              logEvent(hu.name+" domestica a su primer animal, "+preyName+": desde hoy vive junto a los "+(tribes[hu.tribe]?tribes[hu.tribe].name:"habitantes")+
                (faunaPrey2?" y aporta "+faunaPrey2.product:"")+".","major");
              toast(hu.name+" ha domesticado: "+preyName);
            }else{
              logEvent(hu.name+" domestica "+preyName+" para su tribu"+
                (faunaPrey2?" ("+faunaPrey2.product+")":"")+".");
            }
            burst(prey.lat,prey.lon,"#ffb8d1",12,0.04,0.04);
            hu.decide=0;
          }else{
            var catchChance=clamp(0.38+(hu.genes.speed-prey.genes.speed)*0.5+
              hu.level*0.035+(100-prey.energy)*0.002,0.1,0.9);
            if(Math.random()<catchChance){
              var pi=animals.indexOf(prey);
              if(pi>=0){ speciesEvo[prey.kind].deaths++; animals.splice(pi,1); }
              hu.carry=clamp(hu.carry+1.6,0,3.2);
              hu.hunger=Math.max(0,hu.hunger-12);
              gainXp(hu,11);
              burst(hu.lat,hu.lon,"#e8c39a",12,0.04,0.035);
              hu.decide=0;
            }else{
              prey.decide=0; prey.task="flee"; prey.targetId=hu.id;
              prey.state="escapando del cazador";
              hu.state="la presa se le escapó";
              hu.decide=rand(0.7,1.4);
            }
          }
        }
        break;
      }
      case "farm": {
        if(goTo(hu,speed*1.1,dt,0.04,"water")){
          if(isLand(ci)&&height[ci]-seaLevel<0.32){
            farm[ci]=clamp(farm[ci]+dt*0.16*(0.7+hu.level*0.1),0,1);
            veg[ci]=clamp(veg[ci]+dt*0.03,0,1);
            hu.state="sembrando y cuidando cultivos";
            gainXp(hu,dt*1.4);
            textureDirty=true;
            if(farm[ci]>=0.95) hu.decide=0;
          }else hu.decide=0;
        }
        break;
      }
      case "build": {
        if(goTo(hu,speed*1.1,dt,0.06,"water")){
          var bc2=humanHomeCity(hu);
          hu.state=bc2&&bc2.project?"construyendo "+bc2.project.name:"levantando casas";
          if(bc2){
            var buildBoost=hu.role==="ingeniero"?1.9:1;
            if(bc2.project) bc2.projectProgress+=dt*0.20*(0.7+hu.level*0.12)*buildBoost;
            else{
              bc2.pop=clamp(bc2.pop+dt*1.4*buildBoost,0,60000);
              bc2.infra=clamp((bc2.infra||0.55)+dt*0.003*buildBoost,0.15,1);
            }
            if(Math.random()<dt*0.25) buildingsDirty=true;
          }
          gainXp(hu,dt*1.5);
        }
        break;
      }
      case "explore": {
        if(goTo(hu,speed*1.35,dt,0.06,"water")){
          gainXp(hu,12);
          var tribeX=tribes[hu.tribe];
          if(tribeX&&tribeX.culture) tribeX.culture.curiosity=clamp(tribeX.culture.curiosity+0.02,0.05,1);
          var mates=0;
          humans.forEach(function(o){
            if(o.tribe===hu.tribe&&o.age>=12&&angDist(o.lat,o.lon,hu.lat,hu.lon)<0.4) mates++;
          });
          if(mates>=4&&!nearestCity(hu.lat,hu.lon,0.34)&&
             !(typeof colonyBlocksFounding==="function"&&
               colonyBlocksFounding(hu.lat,hu.lon))&&
             isLand(ci)&&veg[ci]>0.28&&cities.length<26){
            var newCity=foundCity(hu.lat,hu.lon,hu.tribe);
            hu.homeLat=newCity.lat; hu.homeLon=newCity.lon;
            logEvent(hu.name+" llega a tierras nuevas y funda "+newCity.name+" con los suyos.","major");
          }else{
            var hc=humanHomeCity(hu);
            if(hc) hc.tech=clamp(hc.tech+0.12,0,100);
            hu.state="volviendo con historias del viaje";
            setTask(hu,"return","volviendo a casa con historias",hc||{lat:hu.homeLat,lon:hu.homeLon});
          }
          hu.decide=Math.max(hu.decide,0.5);
        }
        break;
      }
      case "research": {
        if(goTo(hu,speed,dt,0.07,"water")){
          var sc2=humanHomeCity(hu);
          var researchBoost=hu.role==="maestro"?1.35:hu.role==="medico"?0.8:1;
          if(sc2) sc2.tech=clamp(sc2.tech+dt*0.008*(0.6+hu.genes.intel)*(0.8+hu.level*0.15)*researchBoost*researchBlessingMult(),0,100);
          hu.state=hu.role==="maestro"?"enseñando a la nueva generación":
            hu.role==="medico"?"trabajando en el hospital":"investigando y enseñando";
          hu.social=Math.max(0,hu.social-dt*2);
          gainXp(hu,dt*1.8);
        }
        break;
      }
      case "patrol": {
        if(goTo(hu,speed*1.25,dt,0.06,"water")) hu.decide=0;
        gainXp(hu,dt*0.5);
        break;
      }
      case "fight": {
        var foe=agentById(humans,hu.targetId);
        if(!foe){ hu.decide=0; break; }
        hu.targetLat=foe.lat; hu.targetLon=foe.lon;
        var fd=angDist(hu.lat,hu.lon,foe.lat,foe.lon);
        goTo(hu,speed*1.6,dt,0.01,"water");
        if(fd<0.045){
          if(!foe.isFirst) foe.energy-=dt*(7+hu.genes.strength*6+hu.level);
          else if(typeof sustainFirst==="function") sustainFirst(foe);
          foe.decide=Math.min(foe.decide,0.1);
          hu.energy-=dt*2.2;
          gainXp(hu,dt*3);
        }
        break;
      }
      case "trade": {
        if(goTo(hu,speed*1.3,dt,0.07,"water")){
          var destCity=nearestCity(hu.lat,hu.lon,0.2);
          if(destCity){
            destCity.tech=clamp(destCity.tech+0.10,0,100);
            destCity.happiness=clamp(destCity.happiness+0.03,0.1,1);
            gainFaith(0.8);
            hu.carry=clamp(hu.carry+1.2,0,3.2);
            gainXp(hu,12);
            var tribeT=tribes[hu.tribe];
            if(tribeT&&tribeT.culture) tribeT.culture.trade=clamp(tribeT.culture.trade+0.02,0.05,1);
            if(!flags.firstTrade){
              flags.firstTrade=true;
              logEvent(hu.name+" abre la primera ruta comercial llegando a "+destCity.name+".","major");
            }
          }
          var home2=humanHomeCity(hu);
          setTask(hu,"return","volviendo de comerciar",home2||{lat:hu.homeLat,lon:hu.homeLon});
          hu.decide=Math.max(hu.decide,0.6);
        }
        break;
      }
      case "heal": {
        var patient=agentById(humans,hu.targetId);
        if(!patient){ hu.decide=0; break; }
        hu.targetLat=patient.lat; hu.targetLon=patient.lon;
        if(goTo(hu,speed*1.35,dt,0.045,"water")){
          patient.energy=clamp(patient.energy+dt*(6+hu.level*1.6)*speciesMods.human.intel*
            (hu.role==="medico"?1.7:1),0,100);
          patient.hunger=Math.max(0,patient.hunger-dt*4);
          hu.state="curando a "+patient.name;
          gainXp(hu,dt*2.4);
          if(patient.energy>82) hu.decide=0;
        }
        break;
      }
      case "mine": {
        if(goTo(hu,speed*1.1,dt,0.045,"water")){
          hu.state="extrayendo mineral de la montaña";
          hu.carry=clamp(hu.carry+dt*0.42*(0.7+hu.level*0.12),0,3.2);
          var mineNation=tribes[hu.tribe];
          if(mineNation) mineNation.treasury=(mineNation.treasury||0)+dt*2.4*(0.7+hu.level*0.15);
          gainXp(hu,dt*1.5);
          if(hu.carry>=2.4) hu.decide=0;
        }
        break;
      }
      case "govern": {
        if(goTo(hu,speed*1.05,dt,0.07,"water")){
          hu.state="gobernando, escuchando y firmando decisiones";
          hu.social=Math.max(0,hu.social-dt*4);
          var govNation=tribes[hu.tribe];
          if(govNation){
            govNation.stability=clamp((govNation.stability||0.7)+dt*0.0016*(0.6+hu.genes.intel),0,1);
            if(govNation.leader) govNation.leader.popularity=
              clamp(govNation.leader.popularity+dt*0.0012,0,0.99);
          }
          gainXp(hu,dt*1.6);
        }
        break;
      }
      case "return": {
        if(goTo(hu,speed*1.25,dt,0.06,"water")){
          depositCarry(hu);
          hu.social=Math.max(0,hu.social-dt*6);
          hu.decide=0;
        }
        break;
      }
      case "social": {
        var socialMate=agentById(humans,hu.targetId);
        if(socialMate){ hu.targetLat=socialMate.lat; hu.targetLon=socialMate.lon; }
        if(hu.targetLat!==null&&angDist(hu.lat,hu.lon,hu.targetLat,hu.targetLon)>0.06){
          goTo(hu,speed*1.1,dt,0.05,"water");
        }else{
          wander(hu,speed*0.4,dt,"water");
          hu.social=Math.max(0,hu.social-dt*7);
          hu.energy=clamp(hu.energy+dt*0.8,0,100);
        }
        break;
      }
      case "family": {
        var kin=agentById(humans,hu.targetId);
        if(kin){ hu.targetLat=kin.lat; hu.targetLon=kin.lon; }
        if(hu.targetLat!==null&&angDist(hu.lat,hu.lon,hu.targetLat,hu.targetLon)>0.055){
          goTo(hu,speed*1.12,dt,0.05,"water");
        }else{
          wander(hu,speed*0.32,dt,"water");
          hu.social=Math.max(0,hu.social-dt*6);
          if(typeof hu.affection==="number") hu.affection=Math.max(0,hu.affection-dt*7);
          if(typeof hu.fun==="number") hu.fun=Math.max(0,hu.fun-dt*3);
          hu.energy=clamp(hu.energy+dt*0.7,0,100);
          if(kin&&kin.age<14){
            kin.education=clamp((kin.education||0)+dt*0.10,0,100);
            kin.social=Math.max(0,kin.social-dt*5);
            hu.state="cuidando y enseñando a "+kin.name;
          }
        }
        break;
      }
      case "learn": {
        var teacher=agentById(humans,hu.targetId);
        if(teacher){ hu.targetLat=teacher.lat; hu.targetLon=teacher.lon; }
        if(hu.targetLat!==null&&angDist(hu.lat,hu.lon,hu.targetLat,hu.targetLon)>0.06){
          goTo(hu,speed*1.08,dt,0.05,"water");
        }else{
          wander(hu,speed*0.28,dt,"water");
          if(typeof hu.education==="number")
            hu.education=clamp(hu.education+dt*0.22*(0.55+hu.genes.intel),0,100);
          hu.social=Math.max(0,hu.social-dt*3.5);
          gainXp(hu,dt*1.1);
          hu.state=teacher?"aprendiendo con "+teacher.name:
            (hu.age<14?"aprendiendo jugando y observando":"estudiando por su cuenta");
        }
        break;
      }
      case "play": {
        wander(hu,speed*0.55,dt,"water");
        if(typeof hu.fun==="number") hu.fun=Math.max(0,hu.fun-dt*8);
        hu.social=Math.max(0,hu.social-dt*4);
        hu.energy=clamp(hu.energy+dt*0.45,0,100);
        break;
      }
      case "court": {
        var beloved=agentById(humans,hu.targetId);
        if(!beloved){ hu.decide=0; break; }
        hu.targetLat=beloved.lat; hu.targetLon=beloved.lon;
        if(angDist(hu.lat,hu.lon,beloved.lat,beloved.lon)>0.055){
          goTo(hu,speed*1.18,dt,0.05,"water");
        }else{
          wander(hu,speed*0.3,dt,"water");
          hu.social=Math.max(0,hu.social-dt*6);
          if(typeof hu.affection==="number") hu.affection=Math.max(0,hu.affection-dt*5);
          if(typeof lifeRelate==="function"){
            var relCourt=lifeRelate(hu,beloved,dt*0.9,dt*1.7,dt*0.7);
            hu.state="conversando y conociendo a "+beloved.name;
            if(relCourt.romance>62&&hu.age>=18&&beloved.age>=18&&
               typeof lifeMarry==="function") lifeMarry(hu,beloved,"tras elegirse");
          }
        }
        break;
      }
      case "seekWork": {
        if(goTo(hu,speed*1.12,dt,0.06,"water")){
          var oldRole=hu.role;
          var foundRole=pickRole(hu);
          if(foundRole==="colono") foundRole="recolector";
          hu.role=foundRole;
          if(typeof ensureLifeIdentity==="function"){
            ensureLifeIdentity(hu);
            hu.job.employed=true; hu.job.unemployedSince=null;
            hu.job.role=foundRole; hu.job.sinceYear=Math.floor(yearFloat)+1;
            hu.job.changes++;
            if(typeof lifeRemember==="function") lifeRemember(hu,"trabajo",
              "Consiguió trabajo como "+foundRole+" tras buscar una oportunidad.",4);
          }
          hu.state="empezando a trabajar como "+(ROLE_LABEL[foundRole]||foundRole).toLowerCase();
          gainXp(hu,5);
          hu.decide=0.4;
        }
        break;
      }
      case "healSelf": {
        var healer=agentById(humans,hu.targetId);
        if(healer){ hu.targetLat=healer.lat; hu.targetLon=healer.lon; }
        if(hu.targetLat!==null&&angDist(hu.lat,hu.lon,hu.targetLat,hu.targetLon)>0.06){
          goTo(hu,speed*1.05,dt,0.05,"water");
        }else{
          hu.state=healer?"recibiendo cuidados de "+healer.name:"descansando para recuperarse";
          if(typeof hu.health==="number") hu.health=clamp(hu.health+dt*3.2,0,100);
          hu.energy=clamp(hu.energy+dt*2.2,0,100);
          hu.hunger=Math.max(0,hu.hunger-dt*3);
          if(typeof hu.wealth==="number") hu.wealth=Math.max(0,hu.wealth-dt*0.12);
          if(hu.health>86&&hu.energy>62) hu.decide=0;
        }
        break;
      }
      case "forge": {
        if(goTo(hu,speed*1.08,dt,0.06,"water")){
          var forgeCity2=humanHomeCity(hu);
          hu.state=forgeCity2?"forjando herramientas en "+forgeCity2.name:
            "forjando herramientas para su gente";
          hu.carry=clamp(hu.carry+dt*0.38*(0.7+hu.level*0.12),0,3.2);
          if(forgeCity2){
            forgeCity2.infra=clamp((forgeCity2.infra||0.55)+dt*0.0022,0.15,1);
            forgeCity2.tech=clamp(forgeCity2.tech+dt*0.004,0,100);
          }
          gainXp(hu,dt*1.6);
          if(hu.carry>=2.4) hu.decide=0;
        }
        break;
      }
      case "steal": {
        var markEnt=agentById(humans,hu.targetId);
        if(!markEnt||markEnt.isFirst){ hu.decide=0; break; }
        hu.targetLat=markEnt.lat; hu.targetLon=markEnt.lon;
        var markDist=angDist(hu.lat,hu.lon,markEnt.lat,markEnt.lon);
        goTo(hu,speed*1.28,dt,0.012,"water");
        if(markDist<0.04){
          var policeWatch=nearestHuman(hu.lat,hu.lon,0.16,function(o){
            return o.tribe===hu.tribe&&o.role==="policia"&&o.age>=12;
          });
          if(policeWatch&&Math.random()<0.55){
            /* Atrapado: multa al tesoro, reputación por el suelo */
            var fine=Math.min(hu.wealth||0,26+Math.random()*30);
            hu.wealth=Math.max(0,(hu.wealth||0)-fine);
            var fineNation=tribes[hu.tribe];
            if(fineNation) fineNation.treasury=(fineNation.treasury||0)+fine;
            if(typeof hu.reputation==="number")
              hu.reputation=clamp(hu.reputation-16,0,100);
            hu.state="atrapado/a por "+policeWatch.ent.name+" y multado/a";
            logEvent(policeWatch.ent.name+" atrapa a "+hu.name+
              " robando a "+markEnt.name+": multa de "+fmt(fine)+" monedas.");
            hu.decide=rand(1.2,2.2);
          }else{
            var loot=Math.min(markEnt.wealth||0,5+Math.random()*16+
              (markEnt.wealth||0)*0.05);
            markEnt.wealth=Math.max(0,(markEnt.wealth||0)-loot);
            hu.wealth=clamp((hu.wealth||0)+loot,0,100000);
            hu.carry=clamp(hu.carry+0.35,0,3.2);
            if(typeof markEnt.happiness==="number")
              markEnt.happiness=clamp(markEnt.happiness-9,0,100);
            if(typeof markEnt.safetyNeed==="number")
              markEnt.safetyNeed=clamp(markEnt.safetyNeed+22,0,100);
            if(typeof hu.reputation==="number")
              hu.reputation=clamp(hu.reputation-5,0,100);
            hu.state="escapando con el botín de "+markEnt.name;
            if(Math.random()<0.16)
              logEvent(hu.name+", ladrón/a, roba "+fmt(loot)+" monedas a "+
                markEnt.name+" y desaparece entre la gente.");
            gainXp(hu,6);
            hu.decide=rand(0.8,1.6);
          }
          setTask(hu,"hide",hu.state,{lat:hu.homeLat,lon:hu.homeLon});
        }
        break;
      }
      case "hide": {
        if(hu.targetLat!==null&&
           angDist(hu.lat,hu.lon,hu.targetLat,hu.targetLon)>0.055)
          goTo(hu,speed*1.22,dt,0.05,"water");
        else{
          wander(hu,speed*0.42,dt,"water");
        }
        break;
      }
      default: {
        wander(hu,speed*0.7,dt,"water");
      }
    }
    if(heightAt(hu.lat,hu.lon)<=seaLevel&&!isSailing(hu)){
      hu.state="nadando hacia la orilla";
      hu.energy-=dt*0.6;
      if(Math.random()<dt*3) spawnParticle(hu.lat,hu.lon,0.006,{
        kind:"splash",color:"#bfe2ff",life:0.4,size:2.0,vAlt:0.016});
      if(hu.task==="rest"||hu.task==="social") hu.decide=0;
    }
    if((hu.stuck||0)>7){
      hu.stuck=0; hu.decide=0; hu.heading+=Math.PI*0.85;
      hu.state="buscando un paso por la orilla, sin cruzar el agua";
    }
    /* Migración espontánea: si en casa no hay comida, algunos se van */
    if(!hu.settler&&hu.age>=14&&hu.hunger>82&&Math.random()<dt*0.006&&cities.length<26){
      var spot2=findSettleSpot(hu.lat,hu.lon);
      if(spot2){
        hu.settler=true; hu.role="colono";
        hu.targetLat=spot2.lat; hu.targetLon=spot2.lon;
        logEvent(hu.name+" deja su hogar buscando una vida mejor en tierras nuevas.");
      }
    }
  }
}

/* ================= Evolución espontánea y autoevolución =================
   La vida surge sola cuando el entorno lo permite; después, cada especie
   acumula presión evolutiva (frío, calor, hambre, depredadores, vida social)
   y desbloquea adaptaciones acordes a lo que está viviendo. */
function randomCellWhere(pred){
  for(var t=0;t<70;t++){
    var x=Math.floor(rand(0,GW)), y=Math.floor(rand(6,GH-6));
    var i=y*GW+x;
    if(pred(i,cellLat(y),cellLon(x))) return {i:i,lat:cellLat(y),lon:cellLon(x)};
  }
  return null;
}
function foundGroup(kind,spot,count){
  var temp=cellTemp(spot.i,spot.lat);
  for(var k=0;k<count;k++){
    var a=spawnAnimal(kind,spot.lat+rand(-0.045,0.045),spot.lon+rand(-0.045,0.045));
    a.genes.climate=clamp((temp+2)/36+rand(-0.08,0.08),0.02,0.98);
    a.homeLat=spot.lat; a.homeLon=spot.lon;
  }
}
function updateSpeciesAverages(){
  Object.keys(SPECIES).forEach(function(kind){
    var list=kind==="human"?humans:animals.filter(function(a){return a.kind===kind;});
    var ev=speciesEvo[kind];
    ev.peakPop=Math.max(ev.peakPop,list.length);
    if(!list.length) return;
    var sp=0,intel=0,adapt=0;
    list.forEach(function(ent){
      sp+=ent.genes.speed; intel+=ent.genes.intel; adapt+=geneScore(ent.genes);
    });
    ev.avgSpeed=sp/list.length;
    ev.avgIntel=intel/list.length;
    ev.avgAdapt=adapt/list.length;
  });
}
function pressureTags(kind){
  var tags={cold:0,heat:0,hunger:0,pred:0,social:0,intel:0,curiosity:0,strength:0,fertility:0};
  if(stats.meanTemp<9) tags.cold=2;
  if(stats.meanTemp>24) tags.heat=2;
  if(stats.vegPct<0.16) tags.hunger=1.6;
  if(kind==="herb"&&stats.pred>0) tags.pred=1+stats.pred/Math.max(4,stats.herb)*3;
  if(kind==="fish"&&stats.pred>0) tags.pred=0.7;
  if(kind==="pred"&&stats.herb<16) tags.hunger=2.2;
  if(speciesPop(kind)>=10) tags.social=1.4;
  if(kind==="human"){
    tags.intel=1.2+stats.maxTech/45;
    tags.curiosity=0.8+stats.cities*0.18;
    if(stats.cities>=2) tags.social=1.8;
    if(stats.pop>900) tags.hunger=Math.max(tags.hunger,1.3);
  }
  if(kind==="bird") tags.curiosity=1.2;
  tags.fertility=0.55;
  tags.strength=kind==="pred"?1.1:0.45;
  return tags;
}
function unlockAdaptation(kind){
  var ev=speciesEvo[kind];
  var unlocked={};
  ev.adaptations.forEach(function(a){ unlocked[a.id]=true; });
  var pool=ADAPT_POOL[kind].filter(function(a){
    if(unlocked[a.id]) return false;
    if(a.minTech&&stats.maxTech<a.minTech) return false;
    if(a.minCities&&stats.cities<a.minCities) return false;
    if(a.needsHerb&&stats.herb<3) return false;
    return true;
  });
  if(!pool.length) return;
  var tags=pressureTags(kind);
  pool.sort(function(x,y){ return (tags[y.tag]||0)-(tags[x.tag]||0); });
  var adapt=pool[0];
  ev.adaptations.push(adapt);
  var mods=speciesMods[kind];
  switch(adapt.tag){
    case "cold": case "heat":
      mods.resilience=clamp(mods.resilience+0.05,1,1.65);
      mods.energyUse=clamp(mods.energyUse+0.025,1,1.6); break;
    case "hunger":
      mods.energyUse=clamp(mods.energyUse+0.055,1,1.6);
      mods.fertility=clamp(mods.fertility+0.02,1,1.65); break;
    case "pred":
      mods.speed=clamp(mods.speed+0.045,1,1.65); break;
    case "social":
      mods.social=clamp(mods.social+0.065,1,1.7);
      mods.fertility=clamp(mods.fertility+0.025,1,1.65); break;
    case "intel":
      mods.intel=clamp(mods.intel+0.03,1,1.75); break;
    case "curiosity":
      mods.speed=clamp(mods.speed+0.02,1,1.65);
      mods.intel=clamp(mods.intel+0.06,1,1.75); break;
    case "strength":
      mods.resilience=clamp(mods.resilience+0.035,1,1.65);
      mods.speed=clamp(mods.speed+0.015,1,1.65); break;
    case "fertility":
      mods.fertility=clamp(mods.fertility+0.07,1,1.75); break;
  }
  var list=kind==="human"?humans:animals.filter(function(a){return a.kind===kind;});
  if(list.length){
    var hero=choice(list);
    burst(hero.lat,hero.lon,"#2ee6b8",22,0.05,0.05);
    gainXp(hero,8);
  }
  gainFaith(4);
  logEvent("Evolución: los "+SPECIES[kind].plural+" desarrollan «"+adapt.name+"» — "+adapt.desc+".","major");
  toast("Evolución: "+SPECIES[kind].name+" · "+adapt.name);
  sfx.objective();
}
function evolutionTick(){
  if(!started||!lifeStarted) return;
  var spot;
  /* Surgimiento: grupos fundadores, luego manda la reproducción */
  if(stats.microbePct>0.015&&stats.fish<8&&Math.random()<0.28){
    spot=randomCellWhere(function(i){ return !isLand(i)&&microbe[i]>0.45; });
    if(spot){
      var firstFish=stats.fish===0;
      foundGroup("fish",spot,5);
      if(firstFish) logEvent("Los primeros peces nadan en tus océanos, ya en cardumen.","major");
    }
  }
  if(stats.vegPct>0.05&&stats.herb<7&&Math.random()<0.24){
    spot=randomCellWhere(function(i,lat){ return isLand(i)&&veg[i]>0.5&&cellTemp(i,lat)>2; });
    if(spot){
      var firstHerb=stats.herb===0;
      foundGroup("herb",spot,5);
      if(firstHerb){
        logEvent("Las primeras bestias herbívoras pisan la tierra y forman manada.","major");
        toast("Han nacido los primeros animales terrestres");
      }
    }
  }
  if(stats.herb>=16&&stats.pred<3&&Math.random()<0.16){
    spot=randomCellWhere(function(i,lat){ return isLand(i)&&veg[i]>0.35&&cellTemp(i,lat)>0; });
    if(spot){
      var firstPred=stats.pred===0;
      foundGroup("pred",spot,2);
      if(firstPred) logEvent("Aparecen los primeros depredadores. La cadena alimentaria está completa.","major");
    }
  }
  if(stats.vegPct>0.08&&stats.birds<6&&Math.random()<0.18){
    spot=randomCellWhere(function(i){ return isLand(i)&&veg[i]>0.4; });
    if(spot){
      var firstBird=stats.birds===0;
      foundGroup("bird",spot,4);
      if(firstBird) logEvent("Las primeras aves surcan el cielo en bandada.");
    }
  }
  if(otherHumansCount()===0&&stats.herb>=16&&stats.vegPct>0.14&&(speciesEvo.herb.gen>=3||speciesEvo.herb.born>=35)&&Math.random()<0.10){
    spot=randomCellWhere(function(i,lat){
      return isLand(i)&&veg[i]>0.45&&height[i]-seaLevel<0.3&&cellTemp(i,lat)>5&&cellTemp(i,lat)<34;
    });
    if(spot){
      var tribe=newTribe();
      for(var k=0;k<9;k++){
        var hu=spawnHuman(spot.lat+rand(-0.05,0.05),spot.lon+rand(-0.05,0.05),tribe.id);
        hu.homeLat=spot.lat; hu.homeLon=spot.lon;
      }
      logEvent("¡Evolución! Surge la tribu de los "+tribe.name+", cultura "+cultureLabel(tribe)+". Cada uno buscará su propio oficio.","major");
      toast("Ha surgido la tribu de los "+tribe.name);
      burst(spot.lat,spot.lon,"#ffd166",26,0.05,0.04);
      sfx.era();
      renderNations();
    }
  }
  /* Si quedan ciudades pero ningún habitante visible, salen vecinos de ellas */
  if(cities.length&&humans.length<6&&Math.random()<0.22){
    var city=choice(cities);
    for(var m=0;m<4;m++){
      var neighbor=spawnHuman(city.lat+rand(-0.04,0.04),city.lon+rand(-0.04,0.04),city.tribe);
      neighbor.homeLat=city.lat; neighbor.homeLon=city.lon;
    }
  }
  /* Presión evolutiva -> adaptaciones */
  updateSpeciesAverages();
  Object.keys(SPECIES).forEach(function(kind){
    var ev=speciesEvo[kind], pop=speciesPop(kind);
    if(!pop) return;
    var tags=pressureTags(kind), pressure=0;
    Object.keys(tags).forEach(function(t){ pressure+=tags[t]; });
    ev.points+=(0.085+Math.sqrt(pop)*0.034+pressure*0.038+ev.gen*0.008+
      (kind==="human"?stats.cities*0.025+stats.maxTech*0.0012:0))*
      speciesPace(kind)*evoBlessingMult();
    if(ev.points>=ev.nextAt){
      ev.points=0;
      ev.nextAt=Math.round(ev.nextAt*1.70+40);
      unlockAdaptation(kind);
    }
  });
}

/* ================= Clima y desastres ================= */
/* ===== Clima vivo: frentes locales, clima global y eventos raros =====
   La lluvia riega cosechas y apaga incendios; la sequía y el calor
   marchitan y dan sed; la nieve y el frío obligan a refugiarse y
   migrar; el viento frena barcos, aviones y aves. El clima global
   puede apartarse durante una era entera: era de hielo, calentamiento,
   invierno volcánico, diluvio… y luego el planeta se recupera. */
function setClimate(id,name,tempOffset,rainFactor,duration,dim,announce){
  climate={id:id,name:name,tempOffset:climate.tempOffset,targetOffset:tempOffset,
    rainFactor:climate.rainFactor,targetRain:rainFactor,
    until:duration?time+duration:0,dim:dim||0};
  if(announce){
    logEvent(announce,id==="normal"?"major":"bad");
    toast("🌦 "+name);
  }
  textureDirty=true;
}
function weatherFrontLabel(w){
  var i=w.intensity;
  if(w.type==="lluvia") return i>1.25?"aguacero torrencial":i>0.9?"lluvia fuerte":i>0.55?"lluvia":"llovizna";
  if(w.type==="nieve") return i>1.2?"tormenta de nieve (blizzard)":i>0.85?"nevada fuerte":"nevada suave";
  if(w.type==="granizo") return "granizada con viento";
  if(w.type==="niebla") return i>1?"niebla cerrada":"niebla";
  if(w.type==="viento") return i>1.15?"vendaval":"vientos fuertes";
  if(w.type==="calor") return "ola de calor";
  if(w.type==="frio") return "ola de frío polar";
  if(w.type==="sequia") return "sequía";
  return WEATHER_LABEL[w.type]||w.type;
}
/* Precipitación de verdad: rayas de lluvia inclinadas por el viento que
   salpican, copos que giran, granizo que rebota, polvo y niebla baja.
   La densidad se adapta a la calidad y a si el frente está a la vista. */
function precipDensity(lat,lon){
  var tierF=[0.35,0.6,1,1.35][effectiveTier()];
  var front=frontLatLon();
  var d=angDist(lat,lon,front.lat,front.lon);
  var viewF=d<0.85?1:d<1.5?0.45:0.16;
  var zoomF=camDist-1>1.3?0.35:camDist-1>0.7?0.7:1;
  return tierF*viewF*zoomF;
}
function spawnPrecipitation(lat,lon,type,intensity,windHeading,dt){
  var rate=(type==="lluvia"?46:type==="nieve"?34:type==="granizo"?30:
    type==="viento"?20:type==="niebla"?7:10)*intensity*precipDensity(lat,lon);
  var n=Math.floor(rate*dt+(Math.random()<rate*dt%1?1:0));
  for(var k=0;k<n;k++){
    var pLat=lat, pLon=lon;
    var windLat=Math.cos(windHeading), windLon=Math.sin(windHeading);
    if(type==="lluvia"){
      spawnParticle(pLat,pLon,rand(0.045,0.105),{kind:"rain",color:"#a8d4ff",
        life:0.55,size:rand(1.5,2.1),vAlt:-rand(0.19,0.26),
        vLat:windLat*0.020*intensity,vLon:windLon*0.020*intensity,
        slant:0.32*intensity});
    }else if(type==="nieve"){
      spawnParticle(pLat,pLon,rand(0.035,0.09),{kind:"snow",color:"#ffffff",
        life:rand(2.2,3.6),size:rand(2.0,3.4),vAlt:-rand(0.020,0.034),
        vLat:windLat*0.012*intensity,vLon:windLon*0.012*intensity});
    }else if(type==="granizo"){
      spawnParticle(pLat,pLon,rand(0.05,0.10),{kind:"hail",color:"#eaf6ff",
        life:0.42,size:rand(2.4,3.4),vAlt:-rand(0.26,0.34),
        vLat:windLat*0.016,vLon:windLon*0.016,slant:0.2});
    }else if(type==="viento"){
      spawnParticle(pLat,pLon,rand(0.008,0.05),{kind:"wind",color:"#d8ecff",
        life:rand(0.4,0.8),size:1.7,vLat:windLat*0.11*intensity,
        vLon:windLon*0.11*intensity,slant:windHeading});
    }else if(type==="niebla"){
      spawnParticle(pLat,pLon,rand(0.006,0.028),{color:"#e6eefc",
        life:rand(2.0,3.4),size:rand(4.5,7),vAlt:0.004,
        vLat:windLat*0.008,vLon:windLon*0.008});
    }else if(type==="sequia"||type==="calor"){
      spawnParticle(pLat,pLon,rand(0.006,0.04),{color:"#e8c98a",
        life:rand(1.0,2.0),size:rand(2.4,4),vAlt:rand(0.008,0.026),
        vLat:windLat*0.03,vLon:windLon*0.03});
    }else if(type==="frio"){
      spawnParticle(pLat,pLon,rand(0.03,0.08),{kind:"snow",color:"#dff4ff",
        life:rand(1.6,2.6),size:rand(1.6,2.6),vAlt:-rand(0.016,0.028),
        vLat:windLat*0.014,vLon:windLon*0.014});
    }
  }
}
function spawnWeatherSystem(type,lat,lon,intensity){
  if(weatherSystems.length>=7) return null;
  var peak=intensity||rand(0.65,1.3);
  var w={
    type:type,lat:clamp(lat,-1.2,1.2),lon:wrapLon(lon),
    heading:rand(0,Math.PI*2),radius:rand(0.16,0.30)*(0.8+peak*0.35),
    intensity:peak*0.4,peak:peak,life:rand(38,86),age:0,spin:rand(0,6.28),
    gustPhase:rand(0,6.28),effectTimer:0,announced:false
  };
  w.totalLife=w.life;
  weatherSystems.push(w);
  var nearCity=nearestCity(w.lat,w.lon,0.42);
  if(nearCity&&(peak>0.95||Math.random()<0.5)){
    w.announced=true;
    logEvent("Llega "+weatherFrontLabel({type:type,intensity:peak})+" a "+nearCity.name+
      ": se notará en el campo, las calles, el tráfico y el ánimo.",
      type==="lluvia"||type==="niebla"?"major":"bad");
  }
  return w;
}
function pickWeatherType(lat){
  var i=cellAt(lat,rand(-Math.PI,Math.PI));
  var temp=cellTemp(i,lat)+climate.tempOffset;
  var roll=Math.random();
  if(climate.id==="eraHielo"||temp<1) return roll<0.62?"nieve":roll<0.85?"frio":"viento";
  if(climate.id==="diluvio") return roll<0.72?"lluvia":roll<0.88?"niebla":"viento";
  if(climate.id==="sequiaGlobal"||temp>29) return roll<0.42?"sequia":roll<0.72?"calor":"viento";
  if(rainfall*climate.rainFactor>1.25) return roll<0.55?"lluvia":roll<0.75?"niebla":roll<0.9?"viento":"frio";
  if(rainfall*climate.rainFactor<0.65) return roll<0.38?"sequia":roll<0.62?"calor":roll<0.82?"viento":"lluvia";
  if(temp>21&&rainfall*climate.rainFactor>0.9&&roll>0.955) return "granizo";
  return roll<0.34?"lluvia":roll<0.50?"niebla":roll<0.66?"viento":
    roll<0.80?(temp>24?"calor":"frio"):roll<0.90?"sequia":"nieve";
}
function updateClimateWeather(dt){
  var prevOffset=climate.tempOffset;
  climate.tempOffset+=(climate.targetOffset-climate.tempOffset)*clamp(dt*0.025,0,1);
  climate.rainFactor+=(climate.targetRain-climate.rainFactor)*clamp(dt*0.03,0,1);
  if(Math.abs(climate.tempOffset-prevOffset)>0.35) textureDirty=true;
  if(climate.until&&time>climate.until){
    var wasExtreme=climate.id!=="normal";
    setClimate("normal","Clima normal",0,1,0,0,
      "El planeta se recupera: el clima vuelve a la normalidad y la vida respira.");
    if(wasExtreme&&(stats.pop>0||animals.length>0)) flags.rareSurvived=true;
    celebrate();
  }
  if(activeEvent&&time>activeEvent.until){
    logEvent("Termina el evento: "+activeEvent.name+". El mundo sigue, cambiado.","major");
    if(stats.pop>0||animals.length>0) flags.rareSurvived=true;
    activeEvent=null;
    renderClimatePanel();
  }
  for(var pm=pendingMeteors.length-1;pm>=0;pm--){
    pendingMeteors[pm].delay-=dt;
    if(pendingMeteors[pm].delay<=0){
      launchMeteor(pendingMeteors[pm].lat,pendingMeteors[pm].lon,pendingMeteors[pm].power);
      pendingMeteors.splice(pm,1);
    }
  }
  timers.weatherSpawn-=dt;
  if(started&&timers.weatherSpawn<=0){
    timers.weatherSpawn=rand(9,20)/clamp(rainfall*climate.rainFactor,0.45,1.8);
    if(weatherSystems.length<6){
      var spot=randomCellWhere(function(){ return true; });
      if(spot) spawnWeatherSystem(pickWeatherType(spot.lat),spot.lat,spot.lon);
    }
  }
  for(var k=weatherSystems.length-1;k>=0;k--){
    var w=weatherSystems[k];
    w.age+=dt; w.life-=dt; w.spin+=dt*(w.type==="viento"?2.2:1.1);
    /* Ciclo de vida: nace débil, aprieta en su madurez y se disipa */
    var frac=w.age/Math.max(1,w.totalLife);
    var envelope=frac<0.18?0.35+frac/0.18*0.65:frac>0.72?Math.max(0.12,1-(frac-0.72)/0.28*0.88):1;
    var gust=0.86+0.26*Math.sin(time*0.9+w.gustPhase)+0.10*Math.sin(time*2.7+w.gustPhase*2);
    w.intensity=w.peak*envelope*gust;
    /* Vientos dominantes: alisios hacia el oeste en el trópico,
       oestes hacia el este en latitudes medias */
    var prevailing=Math.abs(w.lat)<0.45?-Math.PI/2:Math.PI/2;
    var wantHead=prevailing+(w.lat>0?-0.35:0.35)*(Math.abs(w.lat)<0.45?1:-1);
    w.heading+=clamp(wrapLon(wantHead-w.heading),-1,1)*dt*0.05+rand(-0.16,0.16)*dt;
    if(Math.abs(w.lat)>1.08) w.heading=bearing(w.lat,w.lon,0,w.lon);
    var moveSpeed=(w.type==="viento"?0.032:0.017)*(0.6+w.intensity*0.6);
    w.lat=clamp(w.lat+Math.cos(w.heading)*moveSpeed*dt,-1.28,1.28);
    w.lon=wrapLon(w.lon+Math.sin(w.heading)*moveSpeed*dt/Math.max(0.35,Math.cos(w.lat)));
    w.effectTimer-=dt;
    if(w.effectTimer<=0){
      w.effectTimer=0.5;
      (function(sys){
        brushCells(sys.lat,sys.lon,sys.radius,function(ci,weight){
          var f=weight*sys.intensity*0.5;
          if(sys.type==="lluvia"){
            moist[ci]=clamp(moist[ci]+0.11*f,0,1);
            if(isLand(ci)){
              if(lifeStarted&&veg[ci]>0.01) veg[ci]=clamp(veg[ci]+0.018*f,0,1);
              /* Aguacero prolongado: se encharca y daña la cosecha */
              if(sys.intensity>1.15&&moist[ci]>0.92) farm[ci]*=(1-0.05*f);
              else farm[ci]=clamp(farm[ci]+0.02*f,0,1);
              if(snowCover[ci]>0) snowCover[ci]=Math.max(0,snowCover[ci]-0.06*f);
            }
            tempAnom[ci]-=0.7*f;
          }else if(sys.type==="nieve"){
            tempAnom[ci]-=2.6*f; moist[ci]=clamp(moist[ci]+0.05*f,0,1);
            if(isLand(ci)){
              snowCover[ci]=clamp(snowCover[ci]+0.16*f,0,1); /* se acumula y se ve */
              veg[ci]*=(1-0.02*f); farm[ci]*=(1-0.05*f);
            }
          }else if(sys.type==="granizo"){
            moist[ci]=clamp(moist[ci]+0.07*f,0,1); tempAnom[ci]-=1.6*f;
            if(isLand(ci)){ veg[ci]*=(1-0.09*f); farm[ci]*=(1-0.16*f); }
          }else if(sys.type==="sequia"){
            moist[ci]=clamp(moist[ci]-0.09*f,0,1); tempAnom[ci]+=1.1*f;
            if(isLand(ci)){ veg[ci]*=(1-0.035*f); farm[ci]*=(1-0.07*f); }
          }else if(sys.type==="calor"){
            tempAnom[ci]+=2.2*f; moist[ci]=clamp(moist[ci]-0.05*f,0,1);
            if(isLand(ci)&&veg[ci]>0.5&&moist[ci]<0.32&&Math.random()<0.004*f) startFire(ci);
          }else if(sys.type==="frio"){
            tempAnom[ci]-=2.8*f;
            if(isLand(ci)){ veg[ci]*=(1-0.025*f); farm[ci]*=(1-0.06*f); }
          }else if(sys.type==="viento"){
            moist[ci]=clamp(moist[ci]-0.03*f,0,1);
            if(isLand(ci)) veg[ci]*=(1-0.010*f);
            /* El vendaval aviva los incendios y puede tumbar cosechas */
            if(isLand(ci)&&sys.intensity>1.15) farm[ci]*=(1-0.03*f);
          }else if(sys.type==="niebla"){
            moist[ci]=clamp(moist[ci]+0.045*f,0,1); tempAnom[ci]-=0.35*f;
          }
        });
      })(w);
      textureDirty=true;
    }
    /* Precipitación repartida por todo el frente, más densa en el centro */
    var samples=w.type==="lluvia"||w.type==="nieve"||w.type==="granizo"?3:2;
    for(var sm=0;sm<samples;sm++){
      var ang=rand(0,Math.PI*2), dist=Math.sqrt(Math.random())*w.radius*0.92;
      var pp=offsetLatLon(w.lat,w.lon,ang,0,dist);
      var localI=w.intensity*(1-dist/w.radius*0.55);
      spawnPrecipitation(pp.lat,pp.lon,w.type,localI,w.heading,dt/samples);
    }
    /* Rayos ocasionales en aguaceros y granizadas */
    if((w.type==="lluvia"&&w.intensity>1.1||w.type==="granizo")&&Math.random()<dt*0.16*w.intensity){
      lightning(w.lat+rand(-w.radius,w.radius)*0.6,w.lon+rand(-w.radius,w.radius)*0.6);
    }
    if(w.life<=0) weatherSystems.splice(k,1);
  }
  if(time<auroraUntil&&Math.random()<dt*22){
    var pole=Math.random()<0.5?1:-1;
    spawnParticle(pole*rand(1.05,1.38),rand(-Math.PI,Math.PI),rand(0.16,0.30),{
      color:choice(["#2ee6b8","#7dffcb","#c77dff","#5b8cff"]),life:rand(1.2,2.4),
      size:rand(3,5.5),vAlt:rand(-0.01,0.02),vLon:rand(-0.02,0.02)
    });
  }
  if(started){
    timers.rare-=dt;
    if(timers.rare<=0){
      timers.rare=rand(260,520);
      rareEvent();
    }
  }
}
function rareEvent(forceId){
  var options=[
    {id:"lluviaMeteoros",w:10},{id:"meteoritoGigante",w:6},
    {id:"eraHielo",w:7},{id:"calentamiento",w:7},
    {id:"inviernoVolcanico",w:5},{id:"pandemia",w:stats.cities>0?8:0},
    {id:"eclipse",w:9},{id:"aurora",w:9},
    {id:"edadDorada",w:stats.cities>0?8:3},{id:"avance",w:stats.cities>0?8:0},
    {id:"natalidad",w:stats.pop>200?6:0},{id:"cometa",w:8},
    {id:"superVolcan",w:4},{id:"megaTsunami",w:5},
    {id:"diluvio",w:6},{id:"sequiaSiglo",w:6},
    {id:"revolucion",w:stats.cities>=2?6:0}
  ].filter(function(o){ return o.w>0; });
  var pick=forceId||null;
  if(!pick){
    var total=0; options.forEach(function(o){ total+=o.w; });
    var roll=Math.random()*total;
    for(var i=0;i<options.length;i++){ roll-=options[i].w; if(roll<=0){ pick=options[i].id; break; } }
    if(!pick) pick="cometa";
  }
  var spot=randomCellWhere(function(){ return true; })||{lat:0,lon:0};
  switch(pick){
    case "lluviaMeteoros": {
      var n=6+Math.floor(rand(0,5));
      for(var m=0;m<n;m++){
        pendingMeteors.push({
          lat:clamp(spot.lat+rand(-0.55,0.55),-1.35,1.35),
          lon:wrapLon(spot.lon+rand(-0.7,0.7)),
          power:rand(0.55,1.15),delay:m*rand(0.7,1.6)
        });
      }
      logEvent("¡Lluvia de meteoros! El cielo se llena de rocas en llamas sobre el planeta.","bad");
      toast("☄☄ ¡Lluvia de meteoros!");
      sfx.boom();
      break;
    }
    case "meteoritoGigante":
      launchMeteor(spot.lat,spot.lon,2.25);
      logEvent("Un meteorito gigante, de los que cambian eras, se acerca al planeta.","bad");
      toast("☄ ¡Meteorito gigante!");
      break;
    case "eraHielo":
      setClimate("eraHielo","Era de hielo",-13,0.72,rand(150,230),0.12,
        "Comienza una era de hielo: los casquetes avanzan, los mares se congelan y la vida migra hacia el ecuador.");
      break;
    case "calentamiento":
      setClimate("calentamiento","Calentamiento global",6.5,0.78,rand(150,220),0,
        "El planeta se calienta: los desiertos avanzan, la sed aprieta y las cosechas sufren.");
      break;
    case "inviernoVolcanico": {
      var landSpot=randomCellWhere(function(ci){ return isLand(ci)&&height[ci]-seaLevel>0.15; });
      if(landSpot) eruptVolcano(landSpot.lat,landSpot.lon,1.5,true);
      setClimate("inviernoVolcanico","Invierno volcánico",-8,0.85,rand(110,170),0.38,
        "La ceniza cubre el cielo: llega un invierno volcánico y el sol se ve pálido durante años.");
      break;
    }
    case "superVolcan": {
      var svSpot=randomCellWhere(function(ci){ return isLand(ci)&&height[ci]-seaLevel>0.12; });
      if(svSpot) eruptVolcano(svSpot.lat,svSpot.lon,2.1,true);
      setClimate("inviernoVolcanico","Invierno volcánico",-9,0.82,rand(130,190),0.45,
        "¡Supervolcán! La erupción más grande de la historia del planeta oscurece el cielo.");
      toast("🌋 ¡Supervolcán!");
      break;
    }
    case "pandemia":
      activeEvent={id:"pandemia",name:"pandemia mundial",until:time+rand(70,115)};
      logEvent("Una pandemia se extiende entre las naciones: los hospitales y médicos marcan la diferencia, y el comercio se detiene.","bad");
      toast("☠ Pandemia mundial");
      noiseBurst(0.8,0.12,280);
      break;
    case "eclipse":
      eclipseUntil=time+20;
      logEvent("Eclipse total: el día se vuelve noche, las aves se posan y los habitantes salen a mirar el cielo.","major");
      toast("🌑 ¡Eclipse total!");
      flags.rareSurvived=true;
      sfx.bless();
      break;
    case "aurora":
      auroraUntil=time+46;
      gainFaith(14);
      logEvent("Auroras gigantes bailan sobre ambos polos. Los sabios lo toman como un presagio (+26 fe).","major");
      toast("✦ Auroras polares");
      flags.rareSurvived=true;
      sfx.bless();
      break;
    case "edadDorada":
      activeEvent={id:"edadDorada",name:"edad dorada",until:time+rand(80,130)};
      cities.forEach(function(c){
        c.happiness=clamp(c.happiness+0.22,0.1,1);
        c.tech=clamp(c.tech+1,0,100);
      });
      tribes.forEach(function(t){ t.treasury=(t.treasury||0)+220; });
      logEvent("Comienza una edad dorada: cosechas, arte, comercio y nacimientos en todas las naciones.","major");
      toast("✦ ¡Edad dorada!");
      celebrate(); sfx.era();
      break;
    case "avance": {
      var best=null;
      cities.forEach(function(c){ if(!best||c.tech>best.tech) best=c; });
      if(best){
        best.tech=clamp(best.tech+2.5,0,100);
        burst(best.lat,best.lon,"#ffd166",36,0.06,0.07);
        logEvent("Avance científico en "+best.name+": sus sabios dan un salto que cambia a su nación.","major");
        toast("💡 Avance científico en "+best.name);
        buildingsDirty=true;
      }
      flags.rareSurvived=true;
      break;
    }
    case "natalidad":
      activeEvent={id:"natalidad",name:"explosión de nacimientos",until:time+rand(70,110)};
      logEvent("Una generación enorme nace en todas las naciones: habrá bocas que alimentar y manos para trabajar.","major");
      toast("👶 Explosión de nacimientos");
      break;
    case "cometa": {
      for(var cp=0;cp<46;cp++){
        spawnParticle(clamp(spot.lat+cp*0.012,-1.4,1.4),wrapLon(spot.lon-cp*0.02),0.34-cp*0.004,{
          color:choice(["#bfe6ff","#ffffff","#8ecbff"]),life:rand(1.4,2.6),
          size:rand(2.6,4.6),vLon:0.05,vLat:0.018
        });
      }
      gainFaith(10);
      logEvent("Un cometa brillante cruza el cielo durante noches enteras. Todas las culturas le ponen nombre (+20 fe).","major");
      toast("☄ Un cometa cruza el cielo");
      flags.rareSurvived=true;
      sfx.bless();
      break;
    }
    case "megaTsunami":
      waves.push({lat:spot.lat,lon:spot.lon,radius:0.03,life:13});
      logEvent("Un megatsunami se levanta en el océano y viaja hacia todas las costas.","bad");
      toast("🌊 ¡Megatsunami!");
      noiseBurst(1.2,0.2,420);
      break;
    case "diluvio":
      setClimate("diluvio","Época de diluvios",-1.2,1.85,rand(110,170),0.10,
        "Llega una época de diluvios: ríos crecidos, pantanos nuevos y cosechas que se pudren o prosperan.");
      break;
    case "sequiaSiglo":
      setClimate("sequiaGlobal","Sequía del siglo",4.5,0.42,rand(120,190),0,
        "La sequía del siglo: la tierra se agrieta, los ríos bajan y las naciones guardan cada gota.");
      break;
    case "revolucion": {
      var unstable=null,worst=2;
      tribes.forEach(function(t){
        var agg=nationAggregates(t);
        if(agg.cities>0&&(t.stability||0.7)<worst){ worst=t.stability||0.7; unstable=t; }
      });
      if(unstable){
        unstable.gov=unstable.culture.aggression>0.62?"dictadura":"republica";
        unstable.stability=clamp((unstable.stability||0.5)+0.22,0,1);
        unstable.treasury*=0.7;
        ensureLeader(unstable,"Revolución histórica entre los "+unstable.name);
        toast("Revolución en los "+unstable.name);
        buildingsDirty=true;
      }
      flags.rareSurvived=true;
      break;
    }
  }
  renderClimatePanel();
  renderNations();
}
var STORM_NAMES=["Aitana","Bruno","Caribe","Dalia","Elias","Fiona","Gonzalo","Helena",
  "Ivan","Julia","Katia","Lorenzo","Marina","Nestor","Ofelia","Pablo","Renata","Samuel",
  "Tamara","Ulises","Valeria","Wilmer","Ximena","Yolanda","Zafiro"];
var stormNameIdx=Math.floor(rand(0,STORM_NAMES.length));
function stormCategory(intensity){
  return intensity<1.25?0:clamp(1+Math.floor((intensity-1.25)*3.4),1,5);
}
function spawnStorm(lat,lon,big){
  if(storms.length>7) return null;
  var intensity=big?rand(1.32,1.78):rand(0.7,1.18);
  var hemi=lat>=0?1:-1;
  var s={
    lat:clamp(lat,-1.12,1.12),lon:wrapLon(lon),
    /* Nace en el trópico y viaja hacia el oeste, curvándose al polo */
    heading:-Math.PI/2+hemi*rand(0.15,0.5),
    life:rand(30,52)*(big?1.6:1),age:0,
    intensity:intensity,category:stormCategory(intensity),
    peakCategory:stormCategory(intensity),
    name:intensity>1.02?STORM_NAMES[stormNameIdx++%STORM_NAMES.length]:null,
    radius:0.16+intensity*0.085,
    strikeTimer:rand(0.5,1.8),spin:rand(0,6.28),
    overLand:false,landfallAnnounced:false,surgeTimer:rand(4,9),
    tornadoTimer:rand(6,14),gustPhase:rand(0,6.28)
  };
  storms.push(s);
  return s;
}
function onStormStart(big,s){
  if(s&&s.category>=1){
    logEvent("Se forma el huracán "+s.name+", categoría "+s.category+
      ", sobre el océano. Su ojo y sus bandas de lluvia ya giran en espiral.","bad");
    toast("🌀 Huracán "+s.name+" · categoría "+s.category);
    flags.firstStorm=true;
  }else if(!flags.firstStorm){
    flags.firstStorm=true;
    toast("⚡ Una tormenta se forma sobre el planeta");
    logEvent("Los cielos rugen: se forma la primera tormenta eléctrica.","bad");
  }else if(big){
    logEvent("Un huracán gigante azota el planeta.","bad");
    toast("🌀 ¡Huracán!");
  }else logEvent("Una tormenta eléctrica azota el planeta.","bad");
}
function lightning(lat,lon){
  bolts.push({lat:lat,lon:lon,life:0.26,seed:Math.random()*100});
  if(Math.random()<0.35) bolts.push({lat:lat+rand(-0.01,0.01),lon:lon+rand(-0.01,0.01),
    life:0.18,seed:Math.random()*100});
  sfx.thunder();
  burst(lat,lon,"#ffe89a",9,0.05,0.03);
  spawnParticle(lat,lon,0.05,{color:"#fff6d8",life:0.3,size:6,vAlt:0.01});
  var i=cellAt(lat,lon);
  if(isLand(i)&&veg[i]>0.45&&moist[i]<0.75&&Math.random()<0.5){
    startFire(i);
    logEvent("Un rayo prende fuego a la vegetación.","bad");
  }
  damageCreatures(lat,lon,0.05,55);
  damageCities(lat,lon,0.06,0.03);
}
function startFire(i){
  for(var k=0;k<fires.length;k++) if(fires[k].i===i) return;
  if(fires.length>90) return;
  fires.push({i:i,life:rand(6,13),spread:rand(0.5,1.4)});
}
function updateWeather(dt){
  updateClimateWeather(dt);
  var i,s;
  for(i=storms.length-1;i>=0;i--){
    s=storms[i];
    s.age+=dt; s.life-=dt;
    var hemi=s.lat>=0?1:-1;
    s.spin+=dt*(2.2+s.intensity*1.6)*hemi; /* gira según el hemisferio */
    var ciStorm=cellAt(s.lat,s.lon);
    var onLand=isLand(ciStorm);
    var seaTemp=cellTemp(ciStorm,s.lat);
    /* Se alimenta del océano cálido; en tierra o agua fría se apaga */
    if(!onLand&&seaTemp>23) s.intensity=clamp(s.intensity+dt*0.010*(seaTemp-22)/6,0.5,2.35);
    else if(onLand) s.intensity=clamp(s.intensity-dt*0.020,0.45,2.35);
    else if(seaTemp<17) s.intensity=clamp(s.intensity-dt*0.012,0.45,2.35);
    var prevCat=s.category;
    s.category=stormCategory(s.intensity);
    s.peakCategory=Math.max(s.peakCategory,s.category);
    s.radius=0.16+s.intensity*0.085;
    if(s.category>prevCat&&s.category>=2&&s.name){
      logEvent("El huracán "+s.name+" se intensifica a categoría "+s.category+".","bad");
      toast("🌀 "+s.name+" sube a categoría "+s.category);
    }
    if(onLand&&!s.overLand){
      s.overLand=true;
      var nearC=nearestCity(s.lat,s.lon,0.5);
      if(s.category>=1&&!s.landfallAnnounced){
        s.landfallAnnounced=true;
        logEvent("¡El huracán "+s.name+" toca tierra"+(nearC?" cerca de "+nearC.name:"")+
          " con categoría "+s.category+": marejada, vientos que tumban árboles y lluvia torrencial.","bad");
        toast("🌀 "+s.name+" toca tierra"+(nearC?" en "+nearC.name:""));
        if(!reducedMotion) shake=Math.max(shake,3);
      }
    }else if(!onLand) s.overLand=false;
    /* Trayectoria: oeste en el trópico, recurva hacia el polo y el este */
    var poleward=clamp((Math.abs(s.lat)-0.35)*1.4,0,1);
    var wantHeading=lerp(-Math.PI/2+hemi*0.38,Math.PI/2+hemi*0.55,poleward);
    s.heading+=clamp(wrapLon(wantHeading-s.heading),-1,1)*dt*0.045+rand(-0.12,0.12)*dt;
    if(Math.abs(s.lat)>1.12) s.heading=bearing(s.lat,s.lon,0,s.lon);
    var stormSpeed=0.020*(1.25-s.intensity*0.22);
    s.lat=clamp(s.lat+Math.cos(s.heading)*stormSpeed*dt,-1.25,1.25);
    s.lon=wrapLon(s.lon+Math.sin(s.heading)*stormSpeed*dt/Math.max(0.35,Math.cos(s.lat)));
    /* Lluvia de las bandas en espiral + pared del ojo */
    for(var band=0;band<3;band++){
      var bAng=s.spin*hemi+band*Math.PI*2/3+rand(-0.4,0.4);
      var bDist=s.radius*rand(0.22,0.98);
      var bp=offsetLatLon(s.lat,s.lon,bAng,0,bDist);
      spawnPrecipitation(bp.lat,bp.lon,"lluvia",s.intensity*(1.15-bDist/s.radius*0.5),
        bAng+Math.PI/2*hemi,dt/3);
    }
    /* Escombros y hojas girando en el viento cuando es huracán */
    if(s.intensity>1.2&&Math.random()<dt*10*precipDensity(s.lat,s.lon)){
      var dAng=rand(0,Math.PI*2), dDist=s.radius*rand(0.25,0.8);
      var dp=offsetLatLon(s.lat,s.lon,dAng,0,dDist);
      spawnParticle(dp.lat,dp.lon,rand(0.008,0.045),{
        color:choice(["#8a6a48","#5a7a3d","#c9b8a3","#e8ecf0"]),
        life:rand(0.7,1.4),size:rand(2,3.6),
        vLat:Math.cos(dAng+Math.PI/2*hemi)*0.09*s.intensity,
        vLon:Math.sin(dAng+Math.PI/2*hemi)*0.09*s.intensity,
        vAlt:rand(0.01,0.05)});
    }
    brushCells(s.lat,s.lon,s.radius,function(ci,w){
      moist[ci]=clamp(moist[ci]+dt*0.12*w*s.intensity,0,1);
      if(isLand(ci)){
        if(s.intensity>1.25){ veg[ci]*=(1-dt*0.03*w); farm[ci]*=(1-dt*0.05*w); }
        if(snowCover[ci]>0) snowCover[ci]=Math.max(0,snowCover[ci]-dt*0.05*w);
      }
      if(fires.length&&moist[ci]>0.8){
        for(var f=fires.length-1;f>=0;f--) if(fires[f].i===ci) fires.splice(f,1);
      }
    });
    s.strikeTimer-=dt;
    if(s.strikeTimer<=0){
      s.strikeTimer=rand(1.1,3.0)/s.intensity;
      var eyeR=s.radius*rand(0.24,0.42);
      var eAng=rand(0,Math.PI*2);
      var ep=offsetLatLon(s.lat,s.lon,eAng,0,eyeR);
      lightning(ep.lat,ep.lon);
    }
    /* La pared del ojo es lo que destruye; el ojo mismo es calma */
    if(s.intensity>1.18){
      damageCreatures(s.lat,s.lon,s.radius*0.42,dt*8*s.intensity);
      damageCities(s.lat,s.lon,s.radius*0.45,dt*0.010*s.intensity);
    }
    /* Marejada ciclónica contra las costas */
    s.surgeTimer-=dt;
    if(s.category>=1&&s.surgeTimer<=0){
      s.surgeTimer=rand(7,13);
      var surgeCity=null;
      cities.forEach(function(c){
        if(c.coastal&&angDist(s.lat,s.lon,c.lat,c.lon)<s.radius*1.5) surgeCity=c;
      });
      if(surgeCity){
        waves.push({lat:s.lat,lon:s.lon,radius:0.03,life:7});
        surgeCity.pop*=rand(0.94,0.985);
        surgeCity.infra=clamp((surgeCity.infra||0.55)-0.06,0.12,1);
        surgeCity.happiness=clamp(surgeCity.happiness-0.08,0.1,1);
        logEvent("La marejada del huracán "+s.name+" inunda el puerto de "+surgeCity.name+".","bad");
        burst(surgeCity.lat,surgeCity.lon,"#8ecbff",26,0.06,0.04);
        buildingsDirty=true;
      }
    }
    /* Tornados hijos al tocar tierra */
    s.tornadoTimer-=dt;
    if(s.tornadoTimer<=0){
      s.tornadoTimer=rand(9,20);
      if(onLand&&s.intensity>1.15&&tornadoes.length<3&&Math.random()<0.55){
        var tp=offsetLatLon(s.lat,s.lon,rand(0,6.28),0,s.radius*rand(0.3,0.7));
        tornadoes.push({lat:tp.lat,lon:tp.lon,heading:s.heading+rand(-0.5,0.5),
          life:rand(7,14),intensity:rand(0.8,1.5),spin:rand(0,6.28)});
        logEvent("Un tornado se desprende del huracán "+(s.name||"")+" y arrasa el campo.","bad");
        toast("🌪 ¡Tornado!");
      }
    }
    if(s.life<=0||s.intensity<=0.48){
      storms.splice(i,1);
      if(s.peakCategory>=1&&s.name)
        logEvent("El huracán "+s.name+" se disipa (llegó a categoría "+s.peakCategory+"). Las naciones reconstruyen.","major");
      if(started&&cities.length>0&&!flags.stormSurvived){
        flags.stormSurvived=true;
        logEvent("La tormenta pasa y tus naciones siguen en pie.","major");
      }
    }
  }
  /* Tornados: embudo que camina, levanta escombros y daña a su paso */
  for(i=tornadoes.length-1;i>=0;i--){
    var tor=tornadoes[i];
    tor.life-=dt; tor.spin+=dt*9;
    tor.heading+=rand(-0.5,0.5)*dt;
    tor.lat=clamp(tor.lat+Math.cos(tor.heading)*0.028*tor.intensity*dt,-1.3,1.3);
    tor.lon=wrapLon(tor.lon+Math.sin(tor.heading)*0.028*tor.intensity*dt/Math.max(0.35,Math.cos(tor.lat)));
    damageCreatures(tor.lat,tor.lon,0.045,dt*26*tor.intensity);
    damageCities(tor.lat,tor.lon,0.05,dt*0.03*tor.intensity);
    brushCells(tor.lat,tor.lon,0.04,function(ci,w){
      if(isLand(ci)){ veg[ci]*=(1-dt*0.4*w); farm[ci]*=(1-dt*0.5*w); }
    });
    if(Math.random()<dt*16*precipDensity(tor.lat,tor.lon)){
      var tAng=rand(0,6.28);
      var tpp=offsetLatLon(tor.lat,tor.lon,tAng,0,rand(0.008,0.035));
      spawnParticle(tpp.lat,tpp.lon,rand(0.004,0.06),{
        color:choice(["#c9b8a3","#8a6a48","#e8ecf0","#5a7a3d"]),
        life:rand(0.6,1.2),size:rand(2,3.8),
        vLat:Math.cos(tAng+1.57)*0.08,vLon:Math.sin(tAng+1.57)*0.08,
        vAlt:rand(0.03,0.09)});
    }
    if(tor.life<=0) tornadoes.splice(i,1);
  }
  /* Incendios */
  for(i=fires.length-1;i>=0;i--){
    var fire=fires[i], ci=fire.i;
    var fx=ci%GW, fy=Math.floor(ci/GW);
    var flat=cellLat(fy), flon=cellLon(fx);
    fire.life-=dt;
    veg[ci]=Math.max(0,veg[ci]-dt*0.06);
    moist[ci]=Math.max(0,moist[ci]-dt*0.05);
    scorch[ci]=clamp(scorch[ci]+dt*0.25,0,1);
    if(Math.random()<dt*7){
      spawnParticle(flat+rand(-0.015,0.015),flon+rand(-0.015,0.015),0.02,{
        color:choice(["#ff8a3d","#ffb02e","#ff5d3d","#8a8a9a"]),life:rand(0.7,1.5),
        size:rand(3,6),vAlt:rand(0.02,0.05),vLat:rand(-0.01,0.01),vLon:rand(-0.01,0.01)
      });
    }
    damageCreatures(flat,flon,0.035,dt*22);
    damageCities(flat,flon,0.045,dt*0.02);
    fire.spread-=dt;
    if(fire.spread<=0){
      fire.spread=rand(0.7,1.7);
      var ni=idx(fx+(Math.random()<0.5?-1:1),clamp(fy+(Math.random()<0.5?-1:1),0,GH-1));
      if(isLand(ni)&&veg[ni]>0.45&&moist[ni]<0.7&&Math.random()<0.65) startFire(ni);
    }
    if(fire.life<=0||moist[ci]>0.85){ fires.splice(i,1); textureDirty=true; }
  }
  /* Meteoritos en vuelo */
  for(i=meteors.length-1;i>=0;i--){
    var m=meteors[i];
    m.t+=dt/m.dur;
    m.lat=lerp(m.fromLat,m.lat0,m.t);
    m.lon=m.fromLon+lonDiff(m.lon0,m.fromLon)*m.t;
    m.alt=lerp(0.75,0.01,m.t*m.t);
    spawnParticle(m.lat,m.lon,m.alt,{
      color:choice(["#ffb02e","#ff8a3d","#ffffff"]),life:rand(0.4,0.9),size:rand(3,6)
    });
    if(m.t>=1){
      meteors.splice(i,1);
      meteorImpact(m.lat0,m.lon0,m.power);
    }
  }
  /* Tsunamis */
  for(i=waves.length-1;i>=0;i--){
    var w=waves[i];
    w.radius+=dt*0.16; w.life-=dt;
    cities.forEach(function(c){
      var d=angDist(w.lat,w.lon,c.lat,c.lon);
      if(Math.abs(d-w.radius)<0.035&&!c._waveHit){
        c._waveHit=true;
        c.pop*=rand(0.82,0.93);
        c.happiness=clamp(c.happiness-0.15,0.1,1);
        logEvent("El tsunami golpea "+c.name+".","bad");
        burst(c.lat,c.lon,"#8ecbff",24,0.06,0.04);
      }
    });
    brushCells(w.lat,w.lon,Math.min(w.radius,1.2),function(ci,weight,clat,clon){
      var d=angDist(w.lat,w.lon,clat,clon);
      if(Math.abs(d-w.radius)<0.03&&isLand(ci)&&height[ci]-seaLevel<0.12){
        moist[ci]=1; veg[ci]*=0.92; farm[ci]*=0.85;
      }
    });
    if(w.life<=0||w.radius>1.25){
      waves.splice(i,1);
      cities.forEach(function(c){ c._waveHit=false; });
      textureDirty=true;
    }
  }
  for(i=bolts.length-1;i>=0;i--){
    bolts[i].life-=dt;
    if(bolts[i].life<=0) bolts.splice(i,1);
  }
  /* Desastres naturales */
  if(started){
    timers.disaster-=dt;
    if(timers.disaster<=0){
      timers.disaster=rand(55,110)/Math.max(0.5,rainfall);
      naturalEvent();
    }
  }
}
function naturalEvent(){
  var roll=Math.random();
  var spot=randomCellWhere(function(){ return true; });
  if(!spot) return;
  if(roll<0.42){
    var big=Math.random()<0.3;
    var newStorm=spawnStorm(spot.lat,spot.lon,big);
    if(newStorm) onStormStart(big,newStorm);
  }else if(roll<0.58){
    var land=randomCellWhere(function(i){ return isLand(i)&&height[i]-seaLevel>0.18; });
    if(land) eruptVolcano(land.lat,land.lon,rand(0.7,1.2),true);
  }else if(roll<0.72){
    earthquake(spot.lat,spot.lon,rand(0.7,1.1),true);
  }else if(roll<0.84){
    launchMeteor(spot.lat,spot.lon,rand(0.6,1.1));
    logEvent("¡Un meteorito se acerca al planeta!","bad");
  }else{
    /* Edad dorada / bonanza */
    gainFaith(18);
    cities.forEach(function(c){ c.happiness=clamp(c.happiness+0.18,0.1,1); c.tech=clamp(c.tech+2,0,100); });
    logEvent("Una época de bonanza bendice al mundo (+35 fe).","major");
    toast("✦ Época de bonanza");
    celebrate();
  }
}
function damageCreatures(lat,lon,radius,dmg){
  var i;
  for(i=animals.length-1;i>=0;i--){
    var a=animals[i];
    if(a.kind==="fish"||a.kind==="bird") continue;
    if(angDist(lat,lon,a.lat,a.lon)<radius){
      a.energy-=dmg/Math.max(0.6,a.genes.resilience);
      if(a.energy<=0){
        burst(a.lat,a.lon,"#ffb3ab",10,0.04,0.025);
        speciesEvo[a.kind].deaths++;
        animals.splice(i,1);
      }else{
        a.heading=bearing(lat,lon,a.lat,a.lon);
        a.memDanger={lat:lat,lon:lon};
        a.task="flee"; a.state="huyendo del desastre"; a.decide=Math.max(a.decide,0.8);
      }
    }
  }
  for(i=humans.length-1;i>=0;i--){
    var hu=humans[i];
    if(angDist(lat,lon,hu.lat,hu.lon)<radius){
      /* El desastre no puede matar a El Primero. */
      if(hu.isFirst){
        if(typeof sustainFirst==="function") sustainFirst(hu);
        hu.memDanger={lat:lat,lon:lon}; hu.task="flee";
        hu.state="a salvo del desastre: El Primero no puede morir";
        hu.targetLat=hu.homeLat; hu.targetLon=hu.homeLon;
        continue;
      }
      hu.energy-=dmg/Math.max(0.6,hu.genes.resilience);
      if(hu.energy<=0){
        burst(hu.lat,hu.lon,"#ffd1dc",11,0.04,0.03);
        speciesEvo.human.deaths++;
        logEvent(hu.name+" muere en el desastre.","bad");
        humans.splice(i,1);
      }else{
        hu.heading=bearing(lat,lon,hu.lat,hu.lon);
        hu.memDanger={lat:lat,lon:lon};
        hu.task="flee"; hu.state="huyendo del desastre";
        hu.targetLat=hu.homeLat; hu.targetLon=hu.homeLon;
        hu.decide=Math.max(hu.decide,0.8);
      }
    }
  }
}
function damageCities(lat,lon,radius,fraction){
  cities.forEach(function(c){
    if(angDist(lat,lon,c.lat,c.lon)<radius){
      c.pop*=Math.max(0.05,1-fraction);
      c.happiness=clamp(c.happiness-fraction*0.7,0.1,1);
      c.infra=clamp((c.infra||0.55)-fraction*0.8,0.12,1);
      buildingsDirty=true;
    }
  });
}
function eruptVolcano(lat,lon,power,natural){
  brushCells(lat,lon,0.14*power,function(i,w){
    height[i]=clamp(height[i]+(0.34*w+0.10)*power*(w>0.72?-0.35:1),-0.85,1.05);
    scorch[i]=clamp(scorch[i]+w*1.3,0,1);
    veg[i]*=(1-w*0.95); farm[i]=0; moist[i]*=(1-w*0.7);
    fert[i]=clamp(fert[i]+w*0.35,0,1);
    tempAnom[i]+=w*16;
  });
  for(var k=0;k<70;k++){
    spawnParticle(lat+rand(-0.02,0.02),lon+rand(-0.02,0.02),0.05,{
      color:choice(["#ff5d3d","#ffb02e","#6b6b7a","#3a3a44"]),life:rand(1.2,2.8),
      size:rand(3,7),vLat:rand(-0.05,0.05),vLon:rand(-0.05,0.05),vAlt:rand(0.06,0.17),grav:0.07
    });
  }
  damageCreatures(lat,lon,0.13*power,80);
  damageCities(lat,lon,0.15*power,0.22);
  if(!reducedMotion) shake=Math.max(shake,4);
  sfx.boom();
  textureDirty=true; terrainDirty=true; buildingsDirty=true;
  logEvent(natural?"¡Un volcán entra en erupción!":"Desatas la furia de un volcán.","bad");
  toast("🌋 ¡Erupción volcánica!");
}
function launchMeteor(lat,lon,power){
  meteors.push({
    lat0:lat,lon0:lon,lat:lat+0.55,lon:lon-0.7,alt:0.75,
    fromLat:clamp(lat+0.55,-1.4,1.4),fromLon:wrapLon(lon-0.7),
    t:0,dur:1.15,power:power||1
  });
}
function meteorImpact(lat,lon,power){
  brushCells(lat,lon,0.17*power,function(i,w){
    var rim=Math.sin(w*Math.PI);
    height[i]=clamp(height[i]+(rim*0.16-w*w*0.42)*power,-0.85,1.0);
    scorch[i]=clamp(scorch[i]+w*1.5,0,1);
    veg[i]*=(1-w); farm[i]=0; moist[i]*=(1-w*0.8);
    tempAnom[i]+=w*13;
  });
  burst(lat,lon,"#ffb02e",55,0.11,0.04);
  burst(lat,lon,"#ffffff",26,0.08,0.06);
  burst(lat,lon,"#6b6b7a",34,0.06,0.08);
  damageCreatures(lat,lon,0.20*power,120);
  damageCities(lat,lon,0.22*power,0.38);
  if(height[cellAt(lat,lon)]<=seaLevel) waves.push({lat:lat,lon:lon,radius:0.03,life:8});
  if(!reducedMotion) shake=Math.max(shake,6);
  sfx.boom();
  textureDirty=true; terrainDirty=true; buildingsDirty=true;
  if(power>1.6){
    if(stats.pop>0||animals.length>0) flags.rareSurvived=true;
    setClimate("inviernoVolcanico","Invierno de impacto",-6,0.85,rand(80,130),0.34,
      "El polvo del impacto oscurece el cielo: un invierno de impacto enfría el planeta.");
  }
  logEvent("¡Impacto de meteorito! Queda un cráter humeante.","bad");
  toast("☄ ¡Impacto de meteorito!");
}
function earthquake(lat,lon,power,natural){
  var dir=rand(0,Math.PI);
  for(var s=-1;s<=1;s+=0.08){
    var fLat=lat+Math.cos(dir)*s*0.34;
    var fLon=lon+Math.sin(dir)*s*0.34/Math.max(0.35,Math.cos(lat));
    brushCells(clamp(fLat,-1.4,1.4),wrapLon(fLon),0.055,function(i,w){
      height[i]=clamp(height[i]+(Math.random()<0.5?-1:1)*0.05*w*power,-0.85,1.0);
      scorch[i]=clamp(scorch[i]+w*0.25,0,1);
    });
  }
  burst(lat,lon,"#c9b8a3",36,0.07,0.03);
  damageCreatures(lat,lon,0.24*power,45);
  damageCities(lat,lon,0.28*power,0.20);
  if(height[cellAt(lat,lon)]<=seaLevel){
    waves.push({lat:lat,lon:lon,radius:0.03,life:8});
    logEvent("El terremoto submarino genera un tsunami.","bad");
  }
  if(!reducedMotion) shake=Math.max(shake,5.5);
  noiseBurst(1.0,0.22,180);
  textureDirty=true; terrainDirty=true; buildingsDirty=true;
  logEvent(natural?"¡Terremoto! La tierra se abre en una falla.":"Sacudes la tierra con un terremoto.","bad");
  toast("🌍 ¡Terremoto!");
}
