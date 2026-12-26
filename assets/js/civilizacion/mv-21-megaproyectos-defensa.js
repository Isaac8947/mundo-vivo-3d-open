/* ============================================================
 * Mundo Vivo 3D · 21 · Megaproyectos orbitales y defensa urbana
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20): las estaciones espaciales y las
 * naves se construían demasiado fácil. Desbloquear el conocimiento
 * ya no crea el objeto: cada civilización debe fabricar módulos,
 * lanzarlos, ensamblarlos en órbita, probarlos y tripularlos con
 * población, ciudades, industria, recursos y tiempo. Una sola obra
 * orbital principal avanza a la vez en cada mundo; si faltan
 * recursos o la guerra golpea la infraestructura, se frena.
 *
 * Las ciudades tampoco esperan a saber cuándo vendrá una invasión:
 * arman su defensa según su tecnología (vigilancia, murallas,
 * cuarteles, zonas militares, refugios/radar/baterías y escudos
 * urbanos), mantienen preparación y reservas, y pierden eficacia
 * si se descuidan. La llegada de una flota hostil se estima con un
 * margen según sensores y sigilo, nunca con una cuenta exacta.
 * Ámbito compartido: scripts clásicos en orden numérico.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

var CITY_DEFENSE_TIERS=[
  {tech:0,name:"vigilancia y milicia",desc:"centinelas, hogueras de aviso y refugios improvisados"},
  {tech:12,name:"empalizada y torres",desc:"defensa perimetral, torres de vigilancia y milicia organizada"},
  {tech:36,name:"murallas y cuarteles",desc:"murallas, puertas fortificadas, cuarteles y reservas"},
  {tech:66,name:"fortificación industrial",desc:"depósitos, artillería, comunicaciones y logística de guerra"},
  {tech:76,name:"refugios y defensa aérea",desc:"refugios, radar, baterías antiaéreas y evacuación entrenada"},
  {tech:85,name:"red defensiva conectada",desc:"sensores en red, drones, defensa automatizada y mando distribuido"},
  {tech:93,name:"escudo urbano orbital",desc:"escudo de ciudad, nodos orbitales y coordinación con la flota"},
  {tech:97,name:"escudo de fusión",desc:"escudo alimentado por fusión y defensa planetaria integrada"}
];
var ORBITAL_BUILD_DEFS={
  satellites:{label:"lote de satélites",tech:8.8,work:150,resources:320,add:3},
  station:{label:"estación espacial",tech:9.3,work:640,resources:1900,add:1},
  ship:{label:"nave interplanetaria",tech:9.4,work:370,resources:980,add:1},
  warship:{label:"fragata de defensa",tech:9.5,work:520,resources:1450,add:1},
  shield:{label:"red de escudo planetario",tech:9.5,work:560,resources:1600,add:1},
  weapon:{label:"plataforma orbital pesada",tech:9.6,work:780,resources:2400,add:1},
  galactic:{label:"nave galáctica",tech:9.9,work:980,resources:3400,add:1}
};
var ORBITAL_BUILD_PHASES=[
  "diseño y cadena de suministro",
  "fabricación de módulos",
  "lanzamiento por piezas",
  "ensamblaje en órbita",
  "pruebas, tripulación y puesta en servicio"
];

function constructionModeMult(){
  if(typeof isCreative==="function"&&isCreative()) return 6;
  if(typeof isSolo==="function"&&isSolo()) return 1.35;
  return 1;
}
function orbitalPhaseLabel(progress){
  var idx=clamp(Math.floor(clamp(progress||0,0,0.999)*ORBITAL_BUILD_PHASES.length),
    0,ORBITAL_BUILD_PHASES.length-1);
  return ORBITAL_BUILD_PHASES[idx];
}
function orbitalEtaText(workLeft,rate){
  if(!(rate>0.01)) return "sin avance: falta industria o recursos";
  var secs=workLeft/rate;
  if(secs<90) return "termina en menos de 2 min de juego";
  if(secs<3600) return "termina en unos "+Math.max(2,Math.round(secs/60))+
    " min de juego";
  return "termina en unas "+(secs/3600).toFixed(1).replace(".",",")+
    " h de juego";
}

/* ---------- Defensa construida por cada ciudad ---------- */
function cityDefenseTierForTech(tech){
  var idx=0;
  CITY_DEFENSE_TIERS.forEach(function(t,i){ if(tech>=t.tech) idx=i; });
  return idx;
}
function cityDefenseTarget(c){
  if(!c) return 0;
  var byTech=c.tech<12?0.7:c.tech<36?1.7:c.tech<66?2.7:c.tech<76?3.5:
    c.tech<85?4.3:c.tech<93?5.1:c.tech<97?5.9:6.6;
  var byPop=1.1+Math.log10(Math.max(10,c.pop||0))*0.92;
  var byInfra=2.4+(c.infra===undefined?0.55:c.infra)*4.4;
  return clamp(Math.min(byTech,byPop,byInfra),0.35,6.8);
}
function ensureCityDefense(c){
  if(!c) return null;
  if(!c.defense||typeof c.defense!=="object"){
    var structures=c.structures||[];
    var built=0.25;
    if(structures.indexOf("muralla")>=0) built+=0.75;
    if(structures.indexOf("cuartel")>=0) built+=0.65;
    if(structures.indexOf("zonaMilitar")>=0) built+=0.8;
    if(structures.indexOf("redDefensa")>=0) built+=0.9;
    if(structures.indexOf("escudoCiudad")>=0) built+=1.0;
    built=Math.min(cityDefenseTarget(c),built+c.tech/38);
    c.defense={built:built,readiness:clamp(34+built*6,25,82),
      stockpile:clamp(0.35+(c.food||0.5)*0.35,0.1,1),damage:0};
  }
  var d=c.defense;
  if(!isFinite(d.built)) d.built=0;
  if(!isFinite(d.readiness)) d.readiness=40;
  if(!isFinite(d.stockpile)) d.stockpile=0.4;
  if(!isFinite(d.damage)) d.damage=0;
  d.built=clamp(d.built,0,7);
  d.readiness=clamp(d.readiness,5,98);
  d.stockpile=clamp(d.stockpile,0,1);
  d.damage=clamp(d.damage,0,1);
  return d;
}
function cityDefenseState(c){
  var d=ensureCityDefense(c);
  if(!d) return null;
  var tier=CITY_DEFENSE_TIERS[cityDefenseTierForTech(c.tech)];
  var target=cityDefenseTarget(c);
  var score=clamp(d.built*11+d.readiness*0.34+d.stockpile*12+
    Math.min(12,Math.log10(Math.max(10,c.pop||0))*2.2)-
    d.damage*18,0,100);
  return {defense:d,tier:tier,tierName:tier.name,desc:tier.desc,
    built:d.built,readiness:d.readiness,stockpile:d.stockpile,
    damage:d.damage,target:target,score:score,
    project:(c.project&&["muralla","cuartel","zonaMilitar","redDefensa",
      "escudoCiudad"].indexOf(c.project.id)>=0)?
      {id:c.project.id,name:c.project.name,
       progress:c.projectProgress||0}:null,
    label:score>=78?"muy bien defendida":score>=60?"bien defendida":
      score>=42?"defensa aceptable":score>=24?"defensa débil":"casi indefensa",
    deficit:Math.max(0,target-d.built)};
}
function cityDefenseProjectFor(c){
  if(!c||c.project||c.pop<=180) return null;
  var structures=c.structures||[];
  var options=[
    {id:"muralla",tech:12,pop:240},
    {id:"cuartel",tech:24,pop:650},
    {id:"zonaMilitar",tech:48,pop:1800},
    {id:"redDefensa",tech:72,pop:3200},
    {id:"escudoCiudad",tech:93,pop:6500}
  ];
  for(var i=0;i<options.length;i++){
    var o=options[i];
    if(c.tech>=o.tech&&c.pop>=o.pop&&structures.indexOf(o.id)<0){
      return CITY_PROJECTS.filter(function(p){ return p.id===o.id; })[0]||null;
    }
  }
  return null;
}
function repairCityProject(c){
  if(c&&c.project&&typeof c.project.apply!=="function"){
    var found=CITY_PROJECTS.filter(function(p){
      return p.id===c.project.id;
    })[0];
    if(found) c.project=found;
    else { c.project=null; c.projectProgress=0; }
  }
}
function maybeAssignCityDefenseProject(c,dt){
  repairCityProject(c);
  if(!c||c.project||c.pop<=180) return false;
  var state=cityDefenseState(c);
  if(!state||state.deficit<0.22) return false;
  var project=cityDefenseProjectFor(c);
  if(!project) return false;
  var tribe=tribes[c.tribe];
  var threat=(typeof SYS!=="undefined"&&SYS&&typeof ensureProgram==="function"&&
    ensureProgram())?ensureProgram().threat||0:0;
  var urgency=0.006+state.deficit*0.010;
  if(tribe&&tribe.atWar&&tribe.atWar.length) urgency+=0.055;
  if(tribe&&tribe.policy==="militar") urgency+=0.028;
  if(tribe&&tribe.culture&&tribe.culture.aggression>0.62) urgency+=0.012;
  if(threat>=45) urgency+=0.035;
  if(Math.random()>=dt*urgency*constructionModeMult()) return false;
  c.project=project;
  c.projectProgress=0;
  if(!(typeof observerMode==="function"&&observerMode()))
    logEvent(c.name+" arma su ciudad sin esperar una invasión: decide construir "+
      project.name+".");
  return true;
}
function tickCityDefenses(dt){
  if(dt<=0||typeof cities==="undefined") return;
  var threat=(typeof SYS!=="undefined"&&SYS&&typeof ensureProgram==="function"&&
    ensureProgram())?ensureProgram().threat||0:0;
  cities.forEach(function(c){
    var d=ensureCityDefense(c);
    var tribe=tribes[c.tribe];
    var target=cityDefenseTarget(c);
    var capacity=(0.35+Math.log10(Math.max(10,c.pop||0))*0.16)*
      (0.55+(c.infra===undefined?0.55:c.infra)*0.75)*
      (0.65+(c.prosperity||0.45)*0.65);
    if(tribe&&tribe.policy==="militar") capacity*=1.45;
    if(tribe&&tribe.atWar&&tribe.atWar.length) capacity*=1.35;
    if(threat>=45) capacity*=1.30;
    if(tribe&&(tribe.treasury||0)<0) capacity*=0.45;
    if(c.project&&["muralla","cuartel","zonaMilitar","redDefensa",
      "escudoCiudad"].indexOf(c.project.id)>=0) capacity*=1.8;
    var beforeFloor=Math.floor(d.built);
    if(d.built<target){
      d.built=Math.min(target,d.built+
        dt*0.00155*capacity*constructionModeMult());
    }else if((c.infra||0.55)<0.28||c.happiness<0.30){
      /* Una ciudad colapsada no puede mantener lo que construyó. */
      d.built=Math.max(0.2,d.built-dt*0.00045);
    }
    if(Math.floor(d.built)!==beforeFloor) buildingsDirty=true;
    var readinessTarget=30+d.built*6.2+d.stockpile*9+
      ((c.structures||[]).indexOf("cuartel")>=0?5:0)+
      ((c.structures||[]).indexOf("zonaMilitar")>=0?7:0)+
      ((c.structures||[]).indexOf("redDefensa")>=0?8:0)+
      ((c.structures||[]).indexOf("escudoCiudad")>=0?9:0);
    if(tribe&&tribe.policy==="militar") readinessTarget+=10;
    if(tribe&&tribe.atWar&&tribe.atWar.length) readinessTarget+=16;
    if(threat>=58) readinessTarget+=14;
    else if(threat>=35) readinessTarget+=7;
    if(tribe&&(tribe.treasury||0)<0) readinessTarget-=14;
    if(c.food<0.35) readinessTarget-=10;
    readinessTarget=clamp(readinessTarget,12,96);
    d.readiness=clamp(d.readiness+
      (readinessTarget-d.readiness)*Math.min(1,dt*0.010),5,98);
    var stockTarget=clamp(0.22+c.food*0.42+(c.prosperity||0.45)*0.28+
      (threat>=45?0.12:0),0.08,1);
    d.stockpile=clamp(d.stockpile+
      (stockTarget-d.stockpile)*Math.min(1,dt*0.006),0,1);
    d.damage=Math.max(0,d.damage-dt*0.0015*(0.5+(c.infra||0.55)));
  });
  updateHomeDefenseSummary();
}
function aggregateCityDefense(list){
  var totalPop=0,score=0,built=0,readiness=0,stockpile=0,weakest=null;
  (list||[]).forEach(function(c){
    var st=cityDefenseState(c);
    if(!st) return;
    var w=Math.max(40,c.pop||0);
    totalPop+=w;
    score+=st.score*w;
    built+=st.defense.built*w;
    readiness+=st.defense.readiness*w;
    stockpile+=st.defense.stockpile*w;
    if(!weakest||st.score<weakest.state.score)
      weakest={city:c,state:st,name:c.name,score:st.score};
  });
  if(!totalPop) return {cities:0,score:0,built:0,readiness:0,
    stockpile:0,weakest:null,label:"sin ciudades que defender"};
  score/=totalPop; built/=totalPop; readiness/=totalPop;
  stockpile/=totalPop;
  return {cities:list.length,score:score,built:built,readiness:readiness,
    stockpile:stockpile,weakest:weakest,
    label:score>=78?"defensa urbana formidable":score>=60?"ciudades bien armadas":
      score>=42?"defensa urbana aceptable":score>=24?"ciudades vulnerables":
      "ciudades casi indefensas"};
}
function nationCityDefenseState(tribe){
  if(!tribe) return aggregateCityDefense([]);
  return aggregateCityDefense(cities.filter(function(c){
    return c.tribe===tribe.id;
  }));
}
function updateHomeDefenseSummary(){
  if(typeof SYS==="undefined"||!SYS||typeof ensureProgram!=="function") return;
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  if(cur&&!cur.isHome) return;
  var prog=ensureProgram();
  if(!prog) return;
  var agg=aggregateCityDefense(cities);
  prog.cityDefenseSummary={cities:agg.cities,score:agg.score,
    built:agg.built,readiness:agg.readiness,stockpile:agg.stockpile,
    weakestName:agg.weakest?agg.weakest.city.name:null,
    weakestScore:agg.weakest?agg.weakest.state.score:0};
}
function homeCityDefenseState(){
  var cur=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  if(!cur||cur.isHome) return aggregateCityDefense(
    typeof cities!=="undefined"?cities:[]);
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var s=prog&&prog.cityDefenseSummary;
  if(s) return {cities:s.cities||0,score:s.score||0,built:s.built||0,
    readiness:s.readiness||0,stockpile:s.stockpile||0,weakest:null,
    label:(s.score||0)>=60?"ciudades bien armadas":
      (s.score||0)>=42?"defensa urbana aceptable":"ciudades vulnerables"};
  var home=homePlanet();
  var built=home?clamp(home.tech*0.62,0,6.4):0;
  return {cities:home?home.citiesCount||0:0,score:built*10,
    built:built,readiness:42+built*5,stockpile:0.45,weakest:null,
    label:"defensa urbana en formación"};
}
function boostCityDefense(level){
  var amount=0.10+(level||1)*0.035;
  cities.forEach(function(c){
    var d=ensureCityDefense(c);
    d.readiness=clamp(d.readiness+7+(level||1)*2,5,98);
    d.stockpile=clamp(d.stockpile+amount,0,1);
    if(c.project&&["muralla","cuartel","zonaMilitar","redDefensa",
      "escudoCiudad"].indexOf(c.project.id)>=0)
      c.projectProgress=Math.min(71,(c.projectProgress||0)+10+(level||1)*3);
  });
  updateHomeDefenseSummary();
}
function applyInvasionDamageToCities(damage,alert){
  var list=(typeof cities!=="undefined"?cities:[]).slice();
  if(!list.length||damage<=0)
    return {hardestCity:null,heldCity:null,text:""};
  var weighted=list.map(function(c){
    var st=cityDefenseState(c);
    var vulnerability=clamp(1.25-st.score/95,0.28,1.25);
    return {city:c,state:st,weight:Math.max(80,c.pop||0)*vulnerability};
  });
  var total=weighted.reduce(function(sum,x){ return sum+x.weight; },0)||1;
  var hardest=null,held=null;
  weighted.forEach(function(x){
    var share=x.weight/total;
    var local=damage*share*list.length;
    var d=x.state.defense;
    var stockShield=clamp(d.stockpile*0.38+d.readiness/260,0,0.62);
    var popLoss=clamp(local*0.0055*(1-stockShield),0,0.34);
    x.city.pop*=1-popLoss;
    x.city.happiness=clamp(x.city.happiness-local*0.0045,0.08,0.98);
    x.city.infra=clamp((x.city.infra||0.55)-local*0.0042,0.08,1);
    d.built=Math.max(0.15,d.built-local*0.010);
    d.readiness=clamp(d.readiness-local*0.55,5,98);
    d.stockpile=clamp(d.stockpile-local*0.012,0,1);
    d.damage=clamp(d.damage+local*0.012,0,1);
    if(!hardest||local>hardest.local) hardest={city:x.city,local:local};
    if(!held||x.state.score>held.state.score) held=x;
  });
  buildingsDirty=true;
  updateHomeDefenseSummary();
  return {
    hardestCity:hardest?hardest.city.name:null,
    heldCity:held?held.city.name:null,
    text:damage<5&&held?
      " "+held.city.name+" y sus defensas aguantaron el primer golpe.":
      hardest?" La ciudad más castigada fue "+hardest.city.name+
        "; sus reservas y su preparación decidieron cuánto daño entró.":""
  };
}

/* Nuevas obras defensivas en el catálogo autónomo de ciudades. */
(function installCityDefenseProjects(){
  function findProject(id){
    return CITY_PROJECTS.filter(function(p){ return p.id===id; })[0]||null;
  }
  var muralla=findProject("muralla");
  if(muralla){
    muralla.name="una muralla con torres de vigilancia";
    muralla.need=function(c){
      return c.tech>=12&&c.pop>=240&&
        c.structures.indexOf("muralla")<0;
    };
    muralla.apply=function(c){
      var d=ensureCityDefense(c);
      d.built=clamp(d.built+0.55,0,7);
      d.readiness=clamp(d.readiness+7,5,98);
      c.happiness=clamp(c.happiness+0.05,0.1,1);
    };
  }
  var cuartel=findProject("cuartel");
  if(cuartel){
    cuartel.need=function(c){
      return c.tech>=24&&c.pop>=650&&
        c.structures.indexOf("cuartel")<0;
    };
    var oldCuartelApply=cuartel.apply;
    cuartel.apply=function(c){
      oldCuartelApply(c);
      var d=ensureCityDefense(c);
      d.built=clamp(d.built+0.45,0,7);
      d.readiness=clamp(d.readiness+9,5,98);
    };
  }
  var zona=findProject("zonaMilitar");
  if(zona){
    zona.need=function(c){
      return c.tech>=48&&c.pop>=1800&&
        c.structures.indexOf("zonaMilitar")<0;
    };
    var oldZonaApply=zona.apply;
    zona.apply=function(c){
      oldZonaApply(c);
      var d=ensureCityDefense(c);
      d.built=clamp(d.built+0.55,0,7);
      d.readiness=clamp(d.readiness+10,5,98);
      d.stockpile=clamp(d.stockpile+0.16,0,1);
    };
  }
  if(!findProject("redDefensa")){
    CITY_PROJECTS.push({id:"redDefensa",
      name:"una red de defensa con refugios, radar y baterías",
      need:function(c){
        return c.tech>=72&&c.pop>=3200&&
          c.structures.indexOf("redDefensa")<0;
      },
      apply:function(c){
        var d=ensureCityDefense(c);
        d.built=clamp(d.built+0.70,0,7);
        d.readiness=clamp(d.readiness+13,5,98);
        d.stockpile=clamp(d.stockpile+0.18,0,1);
        c.infra=clamp((c.infra||0.55)+0.04,0,1);
      }});
  }
  if(!findProject("escudoCiudad")){
    CITY_PROJECTS.push({id:"escudoCiudad",
      name:"un escudo urbano con nodos orbitales",
      need:function(c){
        return c.tech>=93&&c.pop>=6500&&
          c.structures.indexOf("escudoCiudad")<0;
      },
      apply:function(c){
        var d=ensureCityDefense(c);
        d.built=clamp(d.built+0.80,0,7);
        d.readiness=clamp(d.readiness+15,5,98);
        d.stockpile=clamp(d.stockpile+0.12,0,1);
      }});
  }
})();

/* ---------- Infraestructura orbital construida, mundo a mundo ---------- */
function spaceBuildCaps(p,built){
  built=built||{};
  var popScale=Math.log10(Math.max(10,p&&p.pop||0));
  var warlike=p&&p.race&&(p.race.trait==="belicosos"||
    p.race.trait2==="belicosos");
  var stations=!p||p.tech<9.3?0:p.tech<9.5?1:p.tech<9.7?2:p.tech<9.9?3:
    4+((p.pop||0)>20000000?1:0)+((p.resources||0)>6500?1:0);
  return {
    satellites:!p||p.tech<8.8?0:Math.min(90,
      6+Math.floor((p.tech-8.8)*72)+Math.floor(popScale*2)),
    stations:Math.min(6,stations),
    ships:!p||p.tech<9.4?0:Math.min(28,Math.floor(
      1+(p.tech-9.4)*16+(built.stations||0)*1.2+
      Math.max(0,popScale-6)*2)),
    warships:!p||p.tech<9.5?0:Math.min(24,Math.floor(
      (1+(p.tech-9.5)*18+(built.stations||0)+
       (p.military||0)/130)*(warlike?1.35:1))),
    weapons:!p||p.tech<9.6?0:Math.min(5,1+Math.floor((p.tech-9.6)*10)),
    galactic:!p||p.tech<9.9?0:Math.min(3,1+Math.floor((p.tech-9.9)*20)),
    shield:!p||p.tech<9.5?0:clamp(0.16+(p.tech-9.5)*0.72+
      (built.stations||0)*0.045,0,0.88)
  };
}
function ensureSpaceBuild(p){
  if(!p) return null;
  if(!p.spaceBuild||typeof p.spaceBuild!=="object"){
    var built={satellites:0,stations:0,ships:0,warships:0,
      weapons:0,galactic:0,shield:0};
    if(p.race&&!p.isHome&&p.tech>=8.8){
      /* Una civilización previa ya tuvo historia antes de tu caída:
         puede empezar con parte de su infraestructura construida,
         pero nunca con la flota instantánea de la fórmula antigua. */
      var caps=spaceBuildCaps(p,built);
      var maturity=clamp((p.tech-8.8)/1.2,0,1);
      var seed=p.preExisting?clamp(0.22+maturity*0.62,0,0.84):
        clamp(maturity*0.42,0,0.42);
      built.satellites=Math.floor(caps.satellites*seed);
      built.stations=p.tech>=9.5?Math.min(caps.stations,
        1+Math.floor((p.tech-9.5)*4)):
        (p.tech>=9.3&&p.preExisting?1:0);
      caps=spaceBuildCaps(p,built);
      built.ships=p.tech>=9.6?Math.floor(caps.ships*0.45):
        (p.tech>=9.4&&p.preExisting&&built.stations>0?1:0);
      built.warships=p.tech>=9.65?Math.floor(caps.warships*0.42):
        (p.tech>=9.5&&p.preExisting&&built.stations>0?1:0);
      built.weapons=p.tech>=9.75?Math.floor(caps.weapons*0.5):0;
      built.galactic=p.tech>=9.95&&p.preExisting?1:0;
      built.shield=caps.shield*seed;
    }
    p.spaceBuild={built:built,project:null,defenseBuilt:
      p.race?clamp(p.tech*0.58,0,6.2):0,
      readiness:p.race?clamp(38+p.tech*3.4,25,82):0,
      stockpile:0.45,hullDamage:0,lastBottleneck:""};
  }
  var sb=p.spaceBuild;
  if(!sb.built) sb.built={satellites:0,stations:0,ships:0,warships:0,
    weapons:0,galactic:0,shield:0};
  ["satellites","stations","ships","warships","weapons","galactic"]
    .forEach(function(k){
      sb.built[k]=Math.max(0,Math.floor(sb.built[k]||0));
    });
  sb.built.shield=clamp(sb.built.shield||0,0,0.92);
  if(!isFinite(sb.defenseBuilt)) sb.defenseBuilt=0;
  if(!isFinite(sb.readiness)) sb.readiness=40;
  if(!isFinite(sb.stockpile)) sb.stockpile=0.45;
  if(!isFinite(sb.hullDamage)) sb.hullDamage=0;
  sb.defenseBuilt=clamp(sb.defenseBuilt,0,7);
  sb.readiness=clamp(sb.readiness,5,98);
  sb.stockpile=clamp(sb.stockpile,0,1);
  return sb;
}
function planetDefenseState(p){
  if(!p||!p.race) return {built:0,readiness:0,stockpile:0,score:0,
    label:"sin civilización que defender"};
  if(p.isHome){
    var homeAgg=homeCityDefenseState();
    var prog=(typeof ensureProgram==="function")?ensureProgram():null;
    var orbital=prog?prog.shield*7+prog.platforms*5+
      homeStationTierBuilt()*5:0;
    var score=clamp(homeAgg.score*0.72+orbital+
      (prog?prog.alloc.defense*1.6:0),0,100);
    return {built:homeAgg.built,readiness:homeAgg.readiness,
      stockpile:homeAgg.stockpile,score:score,
      label:score>=78?"planeta muy bien defendido":
        score>=60?"ciudades y órbita bien armadas":
        score>=42?"defensa planetaria aceptable":
        score>=24?"planeta vulnerable":"planeta casi indefenso"};
  }
  var sb=ensureSpaceBuild(p);
  var score2=clamp(sb.defenseBuilt*10+sb.readiness*0.32+
    sb.stockpile*10+sb.built.shield*22+sb.built.warships*1.8+
    sb.built.weapons*4,0,100);
  return {built:sb.defenseBuilt,readiness:sb.readiness,
    stockpile:sb.stockpile,score:score2,
    label:score2>=78?"planeta muy bien defendido":
      score2>=60?"ciudades y órbita bien armadas":
      score2>=42?"defensa planetaria aceptable":
      score2>=24?"planeta vulnerable":"planeta casi indefenso"};
}
function builtSpaceProgram(p){
  var stage=(typeof spaceStageIndex==="function")?spaceStageIndex(p):-1;
  var out={stage:stage,
    stageName:stage>=0?SPACE_STAGES[stage].name:"Sin programa espacial",
    next:stage+1<SPACE_STAGES.length?SPACE_STAGES[stage+1]:null,
    satellites:0,stations:0,ships:0,warships:0,weapons:0,galactic:0,
    shield:0,caps:null,project:null,defense:null,
    defenseScore:0,readiness:0,stockpile:0};
  if(!p||!p.race) return out;
  if(p.isHome){
    var prog=(typeof ensureProgram==="function")?ensureProgram():null;
    out.satellites=(typeof satelliteCount!=="undefined")?satelliteCount:0;
    out.stations=homeStationTierBuilt()>0?1:0;
    out.stationTier=homeStationTierBuilt();
    out.ships=prog?(prog.ships||0)+(prog.sondas||0):0;
    out.warships=prog?prog.platforms||0:0;
    out.shield=prog?clamp((prog.shield||0)/5*0.88,0,0.88):0;
    out.caps=spaceBuildCaps(p,out);
    var homeProject=prog&&prog.construction?prog.construction.current:null;
    out.project=homeProject?{id:homeProject.id,
      name:homeProject.label,label:homeProject.label,
      progress:clamp(homeProject.progress/Math.max(1,homeProject.work),0,1)*100,
      phase:orbitalPhaseLabel(homeProject.progress/
        Math.max(1,homeProject.work))}:null;
    out.defense=planetDefenseState(p);
    out.defenseScore=out.defense.score;
    out.readiness=out.defense.readiness;
    out.stockpile=out.defense.stockpile;
    return out;
  }
  var sb=ensureSpaceBuild(p);
  out.satellites=sb.built.satellites;
  out.stations=sb.built.stations;
  out.ships=sb.built.ships;
  out.warships=sb.built.warships;
  out.weapons=sb.built.weapons;
  out.galactic=sb.built.galactic;
  out.shield=sb.built.shield;
  out.caps=spaceBuildCaps(p,sb.built);
  out.project=sb.project?{kind:sb.project.kind,id:sb.project.kind,
    name:sb.project.label,label:sb.project.label,
    progress:clamp(sb.project.progress/Math.max(1,sb.project.work),0,1)*100,
    phase:orbitalPhaseLabel(sb.project.progress/
      Math.max(1,sb.project.work))}:null;
  out.defense=planetDefenseState(p);
  out.defenseScore=out.defense.score;
  out.readiness=out.defense.readiness;
  out.stockpile=out.defense.stockpile;
  return out;
}
function alienIndustrialCapacity(p,sb){
  var trait=p.race?p.race.trait:"",trait2=p.race?p.race.trait2:"";
  var capacity=0.38+Math.log10(Math.max(10,p.pop||0))*0.105+
    Math.min(0.42,(p.citiesCount||0)*0.035)+
    sb.built.stations*0.16+sb.built.ships*0.012;
  capacity*=0.62+(p.happiness||0.55)*0.62;
  if(trait==="ingenieros natos"||trait2==="ingenieros natos") capacity*=1.28;
  if(trait==="científicos"||trait2==="científicos") capacity*=1.14;
  if(trait==="comerciantes"||trait2==="comerciantes") capacity*=1.10;
  if(p.shockTimer>0) capacity*=0.52;
  if((p.resources||0)<180) capacity*=0.38;
  else if((p.resources||0)<650) capacity*=0.68;
  return clamp(capacity*constructionModeMult(),0.08,2.6);
}
function alienProjectNeed(p,sb,caps){
  var built=sb.built;
  var warlike=p.race&&(p.race.trait==="belicosos"||
    p.race.trait2==="belicosos"||p.race.trait==="expansionistas"||
    p.race.trait2==="expansionistas");
  var atWar=false;
  if(typeof interPairs==="function") interPairs().forEach(function(pair){
    if(pair.indexOf(p)<0) return;
    var rel=interRelation(pair[0],pair[1],false);
    if(rel&&rel.war) atWar=true;
  });
  if(p.tech>=8.8&&built.satellites<Math.min(6,caps.satellites))
    return "satellites";
  if(p.tech>=9.3&&built.stations<caps.stations&&built.satellites>=6)
    return "station";
  if(p.tech>=9.4&&built.ships<Math.min(2,caps.ships)&&built.stations>=1)
    return "ship";
  if(p.tech>=9.5&&built.warships<caps.warships&&built.stations>=1&&
     (warlike||atWar||built.warships<1))
    return "warship";
  if(p.tech>=9.5&&built.shield<caps.shield-0.03&&built.stations>=1)
    return "shield";
  if(p.tech>=9.4&&built.ships<caps.ships&&built.stations>=1)
    return "ship";
  if(p.tech>=9.6&&built.weapons<caps.weapons&&built.warships>=2)
    return "weapon";
  if(p.tech>=9.9&&built.galactic<caps.galactic&&built.stations>=2)
    return "galactic";
  if(p.tech>=8.8&&built.satellites<caps.satellites)
    return "satellites";
  if(p.tech>=9.5&&built.warships<caps.warships&&built.stations>=1)
    return "warship";
  return null;
}
function orbitalBuiltKey(kind){
  return {satellites:"satellites",station:"stations",ship:"ships",
    warship:"warships",shield:"shield",weapon:"weapons",
    galactic:"galactic"}[kind]||kind;
}
function startAlienOrbitalProject(p,sb,kind){
  var def=ORBITAL_BUILD_DEFS[kind];
  if(!def) return null;
  var builtCount=kind==="shield"?Math.round(sb.built.shield*10):
    sb.built[orbitalBuiltKey(kind)]||0;
  var work=def.work*(1+builtCount*0.10);
  if(kind==="station") work*=1+sb.built.stations*0.42;
  if(kind==="galactic") work*=1+sb.built.galactic*0.55;
  sb.project={kind:kind,label:def.label,work:work,progress:0,
    resourceCost:def.resources*(1+builtCount*0.08),spent:0};
  return sb.project;
}
function completeAlienOrbitalProject(p,sb){
  var project=sb.project;
  if(!project) return;
  var caps=spaceBuildCaps(p,sb.built);
  if(project.kind==="satellites")
    sb.built.satellites=Math.min(caps.satellites,
      sb.built.satellites+ORBITAL_BUILD_DEFS.satellites.add);
  else if(project.kind==="shield")
    sb.built.shield=Math.min(caps.shield,sb.built.shield+0.14);
  else {
    var builtKey=orbitalBuiltKey(project.kind);
    sb.built[builtKey]=(sb.built[builtKey]||0)+1;
  }
  sb.project=null;
  sb.lastBottleneck="";
  if(typeof sysSpaceSignature!=="undefined") sysSpaceSignature="";
  if(typeof announceInter==="function"&&p.race){
    var names={satellites:"nuevos satélites operativos",
      station:"una estación espacial terminada y tripulada",
      ship:"una nave interplanetaria lista para salir",
      warship:"una fragata de defensa en servicio",
      shield:"un tramo más de su escudo planetario",
      weapon:"una plataforma orbital pesada operativa",
      galactic:"una nave galáctica lista para el salto"};
    announceInter("<strong>Obra orbital terminada en "+p.name+".</strong> Los "+
      p.race.name+" ponen en servicio "+names[project.kind]+
      " tras fabricarla y ensamblarla por piezas.",project.kind==="station"||
      project.kind==="galactic");
  }
}
function tickAlienSpaceConstruction(dt){
  if(typeof SYS==="undefined"||!SYS||dt<=0) return;
  SYS.planets.forEach(function(p){
    if(!p.race||p.isHome) return;
    var sb=ensureSpaceBuild(p);
    var caps=spaceBuildCaps(p,sb.built);
    /* Sus ciudades se arman en segundo plano según su tecnología. */
    var defenseTarget=clamp(Math.min(p.tech*0.68,
      1.2+Math.log10(Math.max(10,p.pop||0))*0.72+
      Math.min(1.2,(p.citiesCount||0)*0.08)),0,6.8);
    var cityCapacity=(0.45+Math.log10(Math.max(10,p.pop||0))*0.08)*
      (0.6+(p.happiness||0.55)*0.6)*(p.shockTimer>0?0.45:1);
    if(sb.defenseBuilt<defenseTarget)
      sb.defenseBuilt=Math.min(defenseTarget,sb.defenseBuilt+
        dt*0.00135*cityCapacity*constructionModeMult());
    var readinessTarget=30+sb.defenseBuilt*6.4+sb.stockpile*8+
      sb.built.shield*10+Math.min(10,sb.built.warships*1.4);
    if(p.race.trait==="belicosos"||p.race.trait2==="belicosos")
      readinessTarget+=9;
    if(p.shockTimer>0) readinessTarget-=12;
    if((p.resources||0)<250) readinessTarget-=10;
    sb.readiness=clamp(sb.readiness+
      (clamp(readinessTarget,12,96)-sb.readiness)*Math.min(1,dt*0.008),5,98);
    sb.stockpile=clamp(sb.stockpile+
      ((p.resources||0)>900?dt*0.0012:-dt*0.0008),0.05,1);
    /* Mantenimiento: una flota grande sin recursos pierde preparación. */
    var upkeep=dt*(sb.built.stations*0.018+sb.built.ships*0.006+
      sb.built.warships*0.011+sb.built.weapons*0.020+
      sb.built.galactic*0.030+sb.built.satellites*0.0007);
    p.resources=Math.max(0,(p.resources||0)-upkeep);
    if(upkeep>0&&(p.resources||0)<=0)
      sb.readiness=clamp(sb.readiness-dt*0.018,5,98);
    if(!sb.project){
      var need=alienProjectNeed(p,sb,caps);
      if(need) startAlienOrbitalProject(p,sb,need);
    }
    if(sb.project){
      var rate=alienIndustrialCapacity(p,sb);
      var remainingCost=Math.max(0,sb.project.resourceCost-sb.project.spent);
      var costRate=remainingCost/Math.max(1,sb.project.work-sb.project.progress);
      var spend=Math.min(p.resources||0,dt*rate*costRate);
      if(spend<dt*rate*costRate*0.35){
        rate*=0.28;
        sb.lastBottleneck="faltan recursos para seguir fabricando módulos";
      }else sb.lastBottleneck=p.shockTimer>0?
        "la crisis frena astilleros y lanzamientos":"";
      p.resources=Math.max(0,(p.resources||0)-spend);
      sb.project.spent+=spend;
      sb.project.progress+=dt*rate;
      sb.project.rate=rate;
      if(sb.project.progress>=sb.project.work)
        completeAlienOrbitalProject(p,sb);
    }
  });
}
function damageSpaceFleet(p,amount){
  var none={warships:0,ships:0,weapons:0,stations:0,platforms:0,text:""};
  if(!p||amount<=0) return none;
  if(p.isHome){
    var prog=(typeof ensureProgram==="function")?ensureProgram():null;
    if(!prog) return none;
    var lostHome=[],lostPlatforms=0,lostShips=0;
    if(amount>55&&prog.platforms>0&&Math.random()<0.55){
      prog.platforms--; lostPlatforms++;
      lostHome.push("una plataforma de defensa");
    }
    if(amount>80&&prog.ships>0&&Math.random()<0.35){
      prog.ships--;
      prog.trips=prog.trips.filter(function(t,i){
        return !(t.kind==="nave"&&i===prog.trips.length-1);
      });
      lostShips++; lostHome.push("una nave minera");
    }
    if(prog.construction&&prog.construction.current&&amount>35){
      prog.construction.current.progress=Math.max(0,
        prog.construction.current.progress-amount*1.4);
      lostHome.push("avance de la obra orbital en curso");
    }
    if(lostHome.length&&typeof sysSpaceSignature!=="undefined")
      sysSpaceSignature="";
    return {warships:0,ships:lostShips,weapons:0,stations:0,
      platforms:lostPlatforms,
      text:lostHome.length?" Perdiste "+lostHome.join(" y ")+".":""};
  }
  var sb=ensureSpaceBuild(p);
  sb.hullDamage+=amount;
  sb.readiness=clamp(sb.readiness-amount*0.16,5,98);
  if(sb.project&&amount>25)
    sb.project.progress=Math.max(0,sb.project.progress-amount*1.1);
  var lost=[],counts={warships:0,ships:0,weapons:0,stations:0,
    platforms:0,text:""};
  while(sb.hullDamage>=85){
    sb.hullDamage-=85;
    if(sb.built.warships>0){ sb.built.warships--; counts.warships++;
      lost.push("una fragata"); }
    else if(sb.built.ships>0){ sb.built.ships--; counts.ships++;
      lost.push("una nave"); }
    else if(sb.built.weapons>0){ sb.built.weapons--; counts.weapons++;
      lost.push("una plataforma pesada"); }
    else if(sb.built.stations>0&&Math.random()<0.35){
      sb.built.stations--; counts.stations++;
      lost.push("una estación");
    }else break;
  }
  if(lost.length&&typeof sysSpaceSignature!=="undefined")
    sysSpaceSignature="";
  counts.text=lost.length?" Su flota perdió "+lost.join(", ")+".":"";
  return counts;
}
function spaceConstructionHTML(p){
  if(!p||!p.race) return "";
  var prog=builtSpaceProgram(p);
  var defense=planetDefenseState(p);
  var project=prog.project;
  var html="<p><strong style=\"color:var(--text)\">Construcción y defensa:</strong> "+
    defense.label+" · preparación "+Math.round(defense.readiness)+
    "% · reservas "+Math.round(defense.stockpile*100)+
    "% · defensa urbana construida "+defense.built.toFixed(1).replace(".",",")+
    " / 7. Sus ciudades se arman según su tecnología porque nadie sabe "+
    "cuándo puede llegar una invasión.</p>";
  if(p.isHome){
    var state=homeConstructionState();
    if(state.current){
      var pct=Math.round(clamp(state.current.progress/state.current.work,0,1)*100);
      html+="<p>Obra orbital en curso: <strong style=\"color:var(--text)\">"+
        state.current.label+"</strong> · "+pct+"% · "+
        orbitalPhaseLabel(state.current.progress/state.current.work)+
        " · "+orbitalEtaText(state.current.work-state.current.progress,
          state.rate)+".</p>";
    }else if(homeStationTierBuilt()===0&&p.tech>=9.3){
      html+="<p>Ya conocen la ingeniería de estaciones, pero la primera "+
        "todavía debe financiarse, fabricarse y ensamblarse en órbita.</p>";
    }
    return html;
  }
  var sb=ensureSpaceBuild(p);
  if(sb.project){
    var rawProject=sb.project;
    var pct2=Math.round(clamp(rawProject.progress/rawProject.work,0,1)*100);
    html+="<p>Obra orbital en curso: <strong style=\"color:var(--text)\">"+
      rawProject.label+"</strong> · "+pct2+"% · "+
      orbitalPhaseLabel(rawProject.progress/rawProject.work)+" · "+
      orbitalEtaText(rawProject.work-rawProject.progress,rawProject.rate||0)+
      (sb.lastBottleneck?" · <strong>"+sb.lastBottleneck+"</strong>":"")+
      ". Desbloquear la tecnología no la hizo aparecer: la están construyendo.</p>";
  }else if(p.tech>=9.3&&prog.stations===0){
    html+="<p>Conocen la ingeniería de estaciones, pero aún no han terminado "+
      "ninguna: faltan satélites, industria o recursos para ensamblarla.</p>";
  }else if(p.tech>=8.8){
    html+="<p>Su industria orbital mantiene lo construido y prepara la "+
      "siguiente obra cuando población y recursos lo sostengan.</p>";
  }
  return html;
}

/* ---------- Tu programa: cola de construcción orbital ----------
   Una sola cuenta en todo el juego: máximo 3 obras encargadas
   en total = 1 en marcha + 2 esperando en cola. */
function ensureHomeConstruction(prog){
  prog=prog||((typeof ensureProgram==="function")?ensureProgram():null);
  if(!prog) return null;
  if(!prog.construction||typeof prog.construction!=="object"){
    var hs=(typeof homeStats==="function")?homeStats():{tech:0};
    var oldTier=(typeof satelliteCount!=="undefined"&&satelliteCount>=6&&
      hs.tech>=9.7)?3:(typeof satelliteCount!=="undefined"&&
      satelliteCount>=6&&hs.tech>=9.5)?2:
      (typeof satelliteCount!=="undefined"&&satelliteCount>=6&&
       hs.tech>=9.3)?1:0;
    /* Solo una partida vieja con historial conserva la estación que
       la fórmula antigua le había dado. Abrir el sistema por primera
       vez ya avanzado no la regala: hay que construirla. */
    var grandfather=(prog.ships||0)>0||(prog.platforms||0)>0||
      (prog.shield||0)>0||(oldTier>0&&(prog.clock||0)>30);
    prog.construction={stationTierBuilt:grandfather?oldTier:0,
      current:null,queue:[],completed:0};
  }
  var c=prog.construction;
  if(!isFinite(c.stationTierBuilt)) c.stationTierBuilt=0;
  c.stationTierBuilt=clamp(Math.floor(c.stationTierBuilt),0,3);
  if(!Array.isArray(c.queue)) c.queue=[];
  if(c.current&&(!isFinite(c.current.work)||!isFinite(c.current.progress)))
    c.current=null;
  return c;
}
function homeStationTierBuilt(){
  var prog=(typeof SYS!=="undefined"&&SYS&&
    typeof ensureProgram==="function")?ensureProgram():null;
  if(!prog) return 0;
  return ensureHomeConstruction(prog).stationTierBuilt;
}
function homeQueuedCount(id){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(!prog) return 0;
  var c=ensureHomeConstruction(prog),n=0;
  if(c.current&&c.current.id===id) n++;
  c.queue.forEach(function(q){ if(q.id===id) n++; });
  return n;
}
function homeConstructionRate(item){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(!prog||!item) return 0;
  var relevant=(item.id==="shield"||item.id==="platform")?
    (prog.alloc.defense||0)+(prog.alloc.science||0)*0.6:
    (prog.alloc.mining||0)+(prog.alloc.science||0)*0.6+
    (prog.alloc.defense||0)*0.25;
  var rate=0.30+relevant*0.17+(prog.labs||0)*0.045+
    (prog.infra||0)*0.035+homeStationTierBuilt()*0.10;
  if(relevant<0.5) rate*=0.42;
  if(prog.funds<=0) rate*=0.38;
  if(typeof programFaithMult==="function"&&programFaithMult()>1) rate*=1.35;
  if(prog.orbitalForge) rate*=1.35;
  return rate*constructionModeMult();
}
function homeConstructionState(){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(!prog) return {current:null,queue:[],rate:0,stationTier:0};
  var c=ensureHomeConstruction(prog);
  return {current:c.current,queue:c.queue,stationTier:c.stationTierBuilt,
    rate:c.current?homeConstructionRate(c.current):0};
}
function homeConstructionSpec(id){
  var prog=ensureProgram(),hs=homeStats(),c=ensureHomeConstruction(prog);
  var cityDef=homeCityDefenseState();
  var queueFull=(c.current?1:0)+c.queue.length>=3;
  function spec(label,cost,work,ok,reason,desc,extra){
    var out={id:id,label:label,cost:cost,work:work,desc:desc,
      ok:!!ok&&!queueFull&&canAfford(cost),
      reason:queueFull?"Cola orbital llena (3 obras en total: 1 en marcha + 2 esperando): termina una antes de encargar otra":
        (reason||(!canAfford(cost)?"Te faltan recursos":""))};
    if(extra) Object.keys(extra).forEach(function(k){ out[k]=extra[k]; });
    return out;
  }
  if(id==="station"){
    var tier=c.stationTierBuilt+homeQueuedCount("station")+1;
    if(tier>3) return spec("Estación Capital Tipo III",{},1,false,
      "Diseño máximo construido","Tu capital orbital ya está en servicio.",{tier:3});
    var techReq=[0,93,95,97][tier];
    var cost={funds:[0,1150,1950,3300][tier],
      materials:[0,155,265,440][tier],faith:[0,0,25,60][tier]};
    var ok=hs.tech*10>=techReq&&satelliteCount>=6&&hs.cities>=3&&
      hs.pop>=18000;
    var reason=hs.tech*10<techReq?"Tecnología "+techReq+" primero":
      satelliteCount<6?"Necesitas 6 satélites operativos ("+satelliteCount+"/6)":
      hs.cities<3?"Necesitas al menos 3 ciudades que sostengan la industria":
      hs.pop<18000?"Necesitas 18.000 habitantes para tripularla y mantenerla":"";
    return spec("Construir "+STATION_DESIGNS[tier-1].name,cost,
      [0,650,920,1320][tier],ok,reason,
      STATION_DESIGNS[tier-1].desc+" No aparece al desbloquearla: se fabrica "+
      "por módulos, se lanza por piezas y se ensambla en órbita. Asigna "+
      "ingenieros mineros y científicos para avanzar.",{tier:tier});
  }
  if(id==="sonda"){
    var n=(prog.sondas||0)+homeQueuedCount("sonda");
    return spec("Construir sonda minera · "+(prog.sondas||0)+"/3",
      {funds:430+n*170,materials:38+n*18},225+n*35,
      n<3&&hs.tech>=8.8&&(satelliteCount>=1||prog.telescope>=1),
      n>=3?"Máximo de sondas":hs.tech<8.8?
        "Cohetería (88) primero: nadie sale al espacio sin desbloquearla":
        satelliteCount<1&&prog.telescope<1?
        "Lanza primero un satélite o levanta un observatorio":"",
      "Minera Ligera sin tripulación. Se fabrica, se prueba y se lanza; "+
      "después extrae en el cinturón y vuelve con materiales y fondos.");
  }
  if(id==="nave"){
    var shipIndex=(prog.ships||0)+homeQueuedCount("nave");
    var shipTier=shipIndex<5?miningTierForFleetIndex(shipIndex):3;
    var stationReady=c.stationTierBuilt>0||homeQueuedCount("station")>0;
    return spec("Construir nave minera · "+(prog.ships||0)+"/5"+
      (shipIndex<5?" · "+MINING_DESIGNS[shipTier-1].name:""),
      {funds:[950,1580,2550][shipTier-1]+shipIndex*120,
       materials:[72,124,215][shipTier-1]},
      [390,560,820][shipTier-1],
      shipIndex<5&&hs.tech>=9.3&&stationReady,
      shipIndex>=5?"Flota minera completa":hs.tech<9.3?
        "Estaciones y minería espacial (93) primero":
        !stationReady?"Primero termina tu estación: sin muelle orbital no hay nave que ensamblar":"",
      (shipIndex<5?MINING_DESIGNS[shipTier-1].desc+" ":"")+
      "Se construye en la estación por secciones; no sale del astillero "+
      "hasta completar pruebas y tripulación.",{tier:shipTier});
  }
  if(id==="shield"){
    var level=(prog.shield||0)+homeQueuedCount("shield");
    var defenseReq=level<1?2.2:level<3?3.6:4.8;
    return spec("Construir escudo planetario · nivel "+(prog.shield||0),
      {funds:Math.round(340*Math.pow(level+1,1.35)),
       materials:48+level*36,faith:55+level*32},
      320+level*130,
      level<5&&hs.tech>=7.2&&hs.cities>=2&&cityDef.built>=defenseReq,
      level>=5?"Escudo máximo":hs.tech<7.2?
        "Electricidad (72) primero: el escudo es energía":
        hs.cities<2?"Necesitas al menos 2 ciudades":
        cityDef.built<defenseReq?
        "Tus ciudades deben armar primero su defensa (construida "+
          cityDef.built.toFixed(1).replace(".",",")+" de "+
          defenseReq.toFixed(1).replace(".",",")+")":"",
      "Generadores, nodos y red de control repartidos por tus ciudades. "+
      "Cada nivel es una obra larga, no un interruptor.");
  }
  if(id==="platform"){
    var pn=(prog.platforms||0)+homeQueuedCount("platform");
    return spec("Construir plataforma de defensa · "+(prog.platforms||0)+"/6",
      {funds:780+pn*360,materials:82+pn*46,faith:40},
      450+pn*75,
      pn<6&&hs.tech>=9.1&&(satelliteCount>=6||c.stationTierBuilt>0),
      pn>=6?"Defensa orbital completa":hs.tech<9.1?
        "Satélites y órbita (91) primero":
        satelliteCount<6&&c.stationTierBuilt===0?
        "Necesitas 6 satélites o una estación para guiarla y mantenerla":"",
      "Defensa orbital de tu mundo. Se fabrica y se ensambla por piezas; "+
      "protege tu planeta, no ataca mundos ajenos.");
  }
  return null;
}
function queueHomeConstruction(id){
  var prog=ensureProgram(),c=ensureHomeConstruction(prog);
  var item=homeConstructionSpec(id);
  if(!item) return false;
  if(!item.ok){ toast(item.reason||"Todavía no puedes construirlo.");
    sfx.denied(); return false; }
  if(!programSpend(item.cost)){ toast("Te faltan recursos.");
    sfx.denied(); return false; }
  var queued={id:id,label:item.label.replace(/^Construir /,""),
    tier:item.tier||0,work:item.work,progress:0};
  if(c.current) c.queue.push(queued);
  else c.current=queued;
  programAnnounce("<strong>Obra orbital encargada: "+queued.label+".</strong> "+
    "Empieza por diseño y fabricación de módulos; nadie la verá en órbita "+
    "hasta ensamblarla y probarla. Asigna ingenieros para que avance.");
  divineProgramSignature="";
  renderDivineProgram(true);
  if(viewMode==="system") renderSysDetail();
  updateHud(); vibrate(12);
  return true;
}
function completeHomeConstruction(item){
  var prog=ensureProgram(),home=homePlanet(),c=ensureHomeConstruction(prog);
  c.completed=(c.completed||0)+1;
  if(item.id==="station"){
    c.stationTierBuilt=Math.max(c.stationTierBuilt,item.tier||1);
    programAnnounce("<strong>"+STATION_DESIGNS[c.stationTierBuilt-1].name+
      " en servicio.</strong> Tras fabricarla y ensamblarla por piezas, tu "+
      "estación ya tiene tripulación permanente sobre "+home.name+".");
    if(typeof orbitalCraftSig!=="undefined") orbitalCraftSig="";
  }else if(item.id==="sonda"){
    prog.sondas++;
    prog.trips.push({kind:"sonda",tier:1,t:130+Math.random()*70,total:170});
    programAnnounce("<strong>Sonda minera lanzada.</strong> Terminó su "+
      "construcción y pruebas; ahora trabajará en el cinturón de asteroides.");
  }else if(item.id==="nave"){
    var tier=item.tier||miningTierForFleetIndex(prog.ships);
    prog.ships++;
    var total=(210+Math.random()*90)*miningTripMult(tier);
    prog.trips.push({kind:"nave",tier:tier,t:total*0.85,total:total});
    programAnnounce("<strong>"+MINING_DESIGNS[tier-1].name+
      " en servicio.</strong> Salió del astillero tras ensamblaje y pruebas; "+
      "ya puede extraer en el cinturón sin saquear a ninguna especie.");
    if(typeof orbitalCraftSig!=="undefined") orbitalCraftSig="";
  }else if(item.id==="shield"){
    prog.shield++;
    programAnnounce("<strong>Escudo planetario nivel "+prog.shield+
      " operativo.</strong> Sus generadores y nodos ya defienden "+home.name+".");
  }else if(item.id==="platform"){
    prog.platforms++;
    programAnnounce("<strong>Plataforma de defensa orbital operativa.</strong> "+
      "Protege tu mundo; no ataca planetas ajenos.");
  }
  if(typeof sysSpaceSignature!=="undefined") sysSpaceSignature="";
  divineProgramSignature="";
}
function tickHomeConstruction(dt){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(!prog||dt<=0) return;
  var c=ensureHomeConstruction(prog);
  if(!c.current&&c.queue.length) c.current=c.queue.shift();
  if(!c.current) return;
  c.current.progress+=dt*homeConstructionRate(c.current);
  if(c.current.progress>=c.current.work){
    var done=c.current;
    c.current=c.queue.length?c.queue.shift():null;
    completeHomeConstruction(done);
    renderDivineProgram(true);
    if(viewMode==="system") renderSysDetail();
  }
}
function homeConstructionHTML(){
  var state=homeConstructionState();
  var cityDef=homeCityDefenseState();
  var html='<div class="kardashev" style="margin-top:10px">'+
    '<div class="kardashev-head"><span>Defensa de tus ciudades</span><strong>'+
    Math.round(cityDef.score)+' / 100</strong></div>'+
    '<p style="margin:6px 0">'+cityDef.label+' · preparación '+
    Math.round(cityDef.readiness)+'% · reservas '+
    Math.round(cityDef.stockpile*100)+'% · defensa construida '+
    cityDef.built.toFixed(1).replace(".",",")+' / 7. Tus ciudades se arman '+
    'según su tecnología sin esperar a saber cuándo vendrá una invasión.</p>'+
    (typeof arsenalSummary==="function"?(function(){
      var ars=arsenalSummary(typeof cities!=="undefined"?cities:[]);
      return '<p style="margin:6px 0">Arsenal: <strong>'+ars.bases+
        ' base(s) militar(es)</strong> · <strong>'+ars.jets+
        ' aviones de guerra</strong> · <strong>'+ars.launchers+
        ' lanzamisiles</strong> ('+ars.missiles+' misiles)'+
        (ars.nukes?' · <strong>☢ '+ars.nukes+
          ' ojiva(s) nuclear(es)</strong> de disuasión':'')+
        '. En batalla despegan y disparan de verdad; el detalle y la '+
        'doctrina nuclear viven en Invasiones.</p>';
    })():"");
  if(state.current){
    var pct=Math.round(clamp(state.current.progress/state.current.work,0,1)*100);
    html+='<div class="kardashev-head"><span>Obra orbital en curso</span>'+
      '<strong>'+pct+'%</strong></div><p style="margin:6px 0"><strong>'+
      state.current.label+'</strong> · '+
      orbitalPhaseLabel(state.current.progress/state.current.work)+' · '+
      orbitalEtaText(state.current.work-state.current.progress,state.rate)+
      (state.queue.length?' · esperando ('+state.queue.length+'/2): '+
        state.queue.map(function(q){ return q.label; }).join(", "):"")+
      '. La fe inspira a los ingenieros; no hace aparecer la obra.</p>'+
      '<div class="kardashev-bar"><div class="kardashev-fill" style="width:'+
      clamp(pct,1,100)+'%"></div></div>';
  }else{
    html+='<p style="margin:6px 0">Sin obra orbital en curso (puedes encargar hasta 3 en total: 1 en marcha + 2 esperando). Desbloquear '+
      'una tecnología solo da el conocimiento: la estación o la nave deben '+
      'financiarse, fabricarse y ensamblarse.</p>';
  }
  return html+"</div>";
}

/* ---------- Amenaza e invasión sin horario exacto ---------- */
function invasionCapability(p){
  if(!p||!p.race) return 0;
  var prog=builtSpaceProgram(p);
  return prog.warships*18+prog.weapons*36+prog.ships*5+
    prog.galactic*26+prog.stations*4;
}
function builtThreatInfo(){
  var home=homePlanet(),prog=ensureProgram();
  var out={threat:0,attacker:null,war:false,capability:0,intent:0};
  if(!home||!prog) return out;
  var homeDefense=Math.max(55,defensePower());
  SYS.planets.forEach(function(p){
    if(p.isHome||!p.race) return;
    var capability=invasionCapability(p);
    /* Sin fragatas, armas o una flota construida capaz de cruzar,
       conocer la tecnología no basta para invadirte. */
    if(capability<24) return;
    var rel=home.race?interRelation(home,p,false):null;
    var war=!!(rel&&rel.war);
    var blockade=!!(rel&&rel.war&&rel.blockadeBy!==null&&
      rel.blockadeBy!==undefined&&rel.blockadeBy!==home.id);
    var intent=8+(p.race.trait==="belicosos"||
      p.race.trait2==="belicosos"?18:0)+
      (p.race.trait==="expansionistas"||
       p.race.trait2==="expansionistas"?12:0)+
      (war?42:0)+(blockade?16:0)+
      (rel&&rel.score<-40?14:0)+(rel?(rel.grudge||0)*0.18:0)-
      (rel&&rel.alliance?48:0)-(rel&&rel.pact?24:0);
    var ratio=capability/homeDefense;
    var score=intent+ratio*34+Math.max(0,p.tech-home.tech)*7;
    if(score>out.threat){
      out.threat=score; out.attacker=p; out.war=war;
      out.capability=capability; out.intent=intent;
    }
  });
  out.threat=clamp(Math.round(out.threat),0,100);
  prog.threat=out.threat;
  return out;
}
function invasionWarningEstimate(alert){
  if(!alert) return "";
  if(alert.t<=18) return "contacto inminente; los sensores ya no dan margen";
  var low=Math.max(10,Math.round(alert.t*0.62/10)*10);
  var high=Math.max(low+10,Math.round(alert.t*1.38/10)*10);
  return "llegada estimada entre "+low+" y "+high+
    " s; nadie puede fijar el momento exacto";
}
function makeInvasionAlert(threat){
  var home=homePlanet(),attacker=threat.attacker;
  var prog=ensureProgram(),cityDef=homeCityDefenseState();
  var sensors=(typeof satelliteCount!=="undefined"?satelliteCount:0)*2.2+
    (prog?prog.telescope*5+prog.platforms*3:0)+
    homeStationTierBuilt()*7+cityDef.built*3.2;
  var stealth=Math.max(0,(attacker.tech-home.tech)*22)+
    (attacker.race.trait==="reservados"||
     attacker.race.trait2==="reservados"?12:0);
  var distance=Math.abs((attacker.lane||0)-(home.lane||0))*9;
  var warning=clamp(42+sensors+distance-stealth+
    (Math.random()*46-18),28,205);
  var fleet=builtSpaceProgram(attacker);
  return {fromName:attacker.name,fromRace:attacker.race.name,
    t:warning,warning:warning,
    power:Math.round((30+fleet.warships*16+fleet.weapons*30+
      fleet.ships*4+fleet.galactic*22)*(0.85+Math.random()*0.35)),
    capability:threat.capability,
    warships:fleet.warships,weapons:fleet.weapons,ships:fleet.ships};
}

/* ---------- Enganches con los sistemas existentes ---------- */
var _spaceProgramFormula=(typeof spaceProgram==="function")?spaceProgram:null;
spaceProgram=builtSpaceProgram;

var _defensePowerBase=(typeof defensePower==="function")?defensePower:null;
defensePower=function(){
  var base=_defensePowerBase?_defensePowerBase():0;
  var cityDef=homeCityDefenseState();
  return Math.round(base+cityDef.score*0.58+
    homeStationTierBuilt()*9);
};
threatInfo=builtThreatInfo;

var _programActionsBase=(typeof programActions==="function")?programActions:null;
programActions=function(){
  var actions=_programActionsBase?_programActionsBase():[];
  var constructionIds=["sonda","nave","shield","platform"];
  actions=actions.map(function(a){
    if(constructionIds.indexOf(a.id)<0) return a;
    var spec=homeConstructionSpec(a.id);
    return {id:a.id,title:spec.label,cost:spec.cost,desc:spec.desc+
      " Obra larga: "+Math.round(spec.work)+" puntos de ingeniería.",
      ok:spec.ok,reason:spec.reason};
  });
  var station=homeConstructionSpec("station");
  var insertAt=actions.findIndex(function(a){ return a.id==="sonda"; });
  var stationAction={id:"station",title:station.label,cost:station.cost,
    desc:station.desc+" Obra larga: "+Math.round(station.work)+
      " puntos de ingeniería.",ok:station.ok,reason:station.reason};
  if(insertAt>=0) actions.splice(insertAt,0,stationAction);
  else actions.push(stationAction);
  return actions;
};
var _programActionBase=(typeof programAction==="function")?programAction:null;
programAction=function(id,targetName){
  if(["station","sonda","nave","shield","platform"].indexOf(id)>=0){
    ensureAudio();
    queueHomeConstruction(id);
    return;
  }
  if(_programActionBase) _programActionBase(id,targetName);
};
var _tickDivineProgramBase=(typeof tickDivineProgram==="function")?
  tickDivineProgram:null;
tickDivineProgram=function(dt){
  if(_tickDivineProgramBase) _tickDivineProgramBase(dt);
  tickHomeConstruction(dt);
};
var _tickSystemBackgroundBase=(typeof tickSystemBackground==="function")?
  tickSystemBackground:null;
tickSystemBackground=function(dt){
  if(_tickSystemBackgroundBase) _tickSystemBackgroundBase(dt);
  tickAlienSpaceConstruction(dt);
};
var _updateCivilizationBase=(typeof updateCivilization==="function")?
  updateCivilization:null;
updateCivilization=function(dt){
  if(typeof cities!=="undefined")
    cities.forEach(function(c){ maybeAssignCityDefenseProject(c,dt); });
  if(_updateCivilizationBase) _updateCivilizationBase(dt);
  tickCityDefenses(dt);
};
var _nationTickBase=(typeof nationTick==="function")?nationTick:null;
nationTick=function(dt){
  if(_nationTickBase) _nationTickBase(dt);
  if(typeof tribes==="undefined") return;
  tribes.forEach(function(t){
    var agg=nationAggregates(t);
    if(!agg.cities) return;
    var def=nationCityDefenseState(t);
    var upkeep=dt*(agg.cities*0.10+def.built*0.16+
      def.readiness*0.004);
    t.treasury=clamp((t.treasury||0)-upkeep,-600,100000);
  });
};
var _completeJointProjectBase=(typeof completeJointProject==="function")?
  completeJointProject:null;
completeJointProject=function(project){
  if(_completeJointProjectBase) _completeJointProjectBase(project);
  if(!project||typeof SYS==="undefined"||!SYS) return;
  [SYS.planets[project.a],SYS.planets[project.b]].forEach(function(p){
    if(!p||!p.race||p.isHome) return;
    var sb=ensureSpaceBuild(p),caps=spaceBuildCaps(p,sb.built);
    if(project.station)
      sb.built.stations=Math.min(Math.max(1,caps.stations),
        sb.built.stations+1);
    if(project.shield)
      sb.built.shield=clamp(sb.built.shield+0.14,0,0.92);
  });
  if(typeof sysSpaceSignature!=="undefined") sysSpaceSignature="";
};
var _capturePlanetBase=(typeof capturePlanet==="function")?capturePlanet:null;
capturePlanet=function(attacker,defender,rel){
  var atk=builtSpaceProgram(attacker);
  var def=planetDefenseState(defender);
  if(atk.warships<2||(def.score>72&&atk.warships<5)){
    var sb=ensureSpaceBuild(defender);
    sb.readiness=clamp(sb.readiness-12,5,98);
    sb.stockpile=clamp(sb.stockpile-0.22,0,1);
    defender.pop*=0.985;
    defender.happiness=clamp(defender.happiness-0.08,0.05,0.98);
    damageSpaceFleet(attacker,55+def.score*0.45);
    if(rel){ rel.exhaustion=(rel.exhaustion||0)+90; rel.grudge=(rel.grudge||0)+24; }
    announceInter("<strong>Invasión rechazada en "+defender.name+".</strong> "+
      "Sus ciudades armadas, reservas y defensa orbital aguantaron hasta que "+
      "la flota de "+attacker.name+" tuvo que retirarse.",true);
    if(typeof sysSpaceSignature!=="undefined") sysSpaceSignature="";
    return;
  }
  if(_capturePlanetBase) _capturePlanetBase(attacker,defender,rel);
};
var _fireOrbitalWeaponBase=(typeof fireOrbitalWeapon==="function")?
  fireOrbitalWeapon:null;
fireOrbitalWeapon=function(attacker,target,rel){
  if(builtSpaceProgram(attacker).weapons<=0) return;
  if(_fireOrbitalWeaponBase) _fireOrbitalWeaponBase(attacker,target,rel);
};

window.MVMegaproyectos={
  cityDefenseState:cityDefenseState,
  nationCityDefenseState:nationCityDefenseState,
  planetDefenseState:planetDefenseState,
  builtSpaceProgram:builtSpaceProgram,
  homeConstructionState:homeConstructionState,
  homeStationTierBuilt:homeStationTierBuilt
};
