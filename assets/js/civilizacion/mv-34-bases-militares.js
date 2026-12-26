/* ============================================================
 * Mundo Vivo 3D · 34 · Bases militares y arsenal de las ciudades
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20): «Las ciudades deben de tener
 * bases militares junto a aviones de guerra, lanza misil,
 * incluso poderío nuclear para poder darle algo de batalla».
 *
 * Hasta ahora la defensa urbana (mv-21) era un número con
 * murallas y baterías dibujadas, y en batalla (mv-29) unas
 * trazadoras abstractas. Ahora cada ciudad arma un ARSENAL
 * real, por era y sin saltarse la escalera de sabiduría
 * (mv-17: nadie vuela sin aviación 82 ni lanza cohetes sin
 * cohetería 88):
 *
 *  - BASE MILITAR (tecnología 66, fortificación industrial):
 *    pista, hangares, torre de control y cuarteles junto a la
 *    ciudad. Con aviación (82) la base mantiene AVIONES DE
 *    GUERRA: cazas que se fabrican, se mantienen y se pierden.
 *  - BATERÍA DE LANZAMISILES (85, redes y sensores): lanzadores
 *    antiaéreos con radar y un almacén de misiles que se gasta
 *    en batalla y se repone en paz.
 *  - SILO NUCLEAR (88, cohetería): ojivas de disuasión. El
 *    poderío nuclear disuade invasiones vecinas y, en batalla,
 *    es el último recurso: la ciudad decide sola según la
 *    doctrina que elijas (nunca / disuasión / temprana), su
 *    sabiduría y su agresividad. Detonar cuesta felicidad,
 *    preparación y reservas: no es gratis ni infinito.
 *
 * Las obras las decide y construye cada ciudad sola (catálogo
 * CITY_PROJECTS, como el resto), el arsenal se fabrica con
 * industria, población y tesoro, paga mantenimiento y viaja
 * en el guardado dentro de city.defense.arsenal.
 *
 * En batalla: los cazas despegan de sus bases y hostigan a la
 * flota, los lanzamisiles disparan salvas reales que consumen
 * el almacén, y todo eso suma fuego de verdad al DPS (mv-29).
 * Los cazas caen y los lanzadores se rompen: dar batalla
 * cuesta. En la guerra contra la colonia solo disparan las
 * ciudades del radio del encuentro y NADIE lanza una ojiva
 * nuclear ahí: arrasaría tus propias ciudades y su enclave,
 * y ellos distinguen lo suyo de lo tuyo (mv-29/mv-30).
 * Ámbito compartido: scripts clásicos en orden numérico.
 * Mapa completo: README-arquitectura.md (raíz, no servido)
 * ============================================================ */
"use strict";

/* ---------- Puertas del arsenal (escalera mv-17) ---------- */
var ARSENAL_GATES={
  base:{tech:66,pop:3000},
  jets:{tech:82},
  launchers:{tech:85,pop:5000},
  nukes:{tech:88,pop:9000}
};
function arsenalHas(c,id){
  return !!(c&&(c.structures||[]).indexOf(id)>=0);
}
function arsenalCaps(c){
  if(!c) return {jets:0,launchers:0,missiles:0,nukes:0};
  var jets=(arsenalHas(c,"baseMilitar")&&c.tech>=ARSENAL_GATES.jets.tech)?
    clamp(2+Math.floor((c.pop||0)/4500),2,12):0;
  var launchers=arsenalHas(c,"bateriaMisiles")?
    clamp(2+Math.floor((c.pop||0)/6000),2,8):0;
  var nukes=arsenalHas(c,"siloNuclear")?
    clamp(1+Math.floor((c.pop||0)/14000),1,4):0;
  return {jets:jets,launchers:launchers,
    missiles:launchers*8,nukes:nukes};
}
function ensureArsenal(c){
  if(!c) return null;
  var d=(typeof ensureCityDefense==="function")?
    ensureCityDefense(c):(c.defense=c.defense||{});
  if(!d) return null;
  if(!d.arsenal||typeof d.arsenal!=="object"){
    /* Partidas antiguas: una ciudad que ya tenía las obras
       entra con parte del arsenal listo, no desde cero. */
    var caps=arsenalCaps(c);
    d.arsenal={
      jets:Math.floor(caps.jets*0.6),
      launchers:Math.floor(caps.launchers*0.7),
      missiles:Math.floor(caps.missiles*0.7),
      nukes:caps.nukes>0?1:0,
      jetProgress:0,missileProgress:0,nukeProgress:0,
      announced:{}
    };
  }
  var a=d.arsenal;
  ["jets","launchers","missiles","nukes",
   "jetProgress","missileProgress","nukeProgress"].forEach(function(k){
    if(!isFinite(a[k])||a[k]<0) a[k]=0;
  });
  if(!a.announced||typeof a.announced!=="object") a.announced={};
  var caps2=arsenalCaps(c);
  a.jets=Math.min(a.jets,caps2.jets);
  a.launchers=Math.min(a.launchers,caps2.launchers);
  a.missiles=Math.min(a.missiles,Math.max(caps2.missiles,a.launchers*8));
  a.nukes=Math.min(a.nukes,caps2.nukes);
  return a;
}
function arsenalState(c){
  var a=ensureArsenal(c);
  if(!a) return null;
  var caps=arsenalCaps(c);
  var d=c.defense||{};
  var readiness=clamp((d.readiness===undefined?50:d.readiness)/100,0.1,1);
  return {
    arsenal:a,caps:caps,
    base:arsenalHas(c,"baseMilitar"),
    battery:arsenalHas(c,"bateriaMisiles"),
    silo:arsenalHas(c,"siloNuclear"),
    jets:a.jets,launchers:a.launchers,missiles:a.missiles,
    nukes:a.nukes,readiness:readiness,
    jetsReady:a.jets*readiness,
    launchersReady:(a.missiles>0?a.launchers:0)*readiness,
    score:clamp(a.jets*2.2+a.launchers*2.6+a.nukes*9,0,90),
    next:arsenalNextStep(c)
  };
}
/* Lo siguiente que le falta a la ciudad, en palabras claras */
function arsenalNextStep(c){
  if(!c) return "";
  if(!arsenalHas(c,"baseMilitar")){
    if(c.tech<ARSENAL_GATES.base.tech)
      return "base militar con tecnología "+ARSENAL_GATES.base.tech+
        " (fortificación industrial)";
    if((c.pop||0)<ARSENAL_GATES.base.pop)
      return "base militar con "+fmt(ARSENAL_GATES.base.pop)+" habitantes";
    if(!arsenalHas(c,"zonaMilitar")&&c.tech<76)
      return "primero su zona militar";
    return "su base militar está por construirse";
  }
  if(c.tech<ARSENAL_GATES.jets.tech)
    return "aviones de guerra con aviación ("+ARSENAL_GATES.jets.tech+")";
  if(!arsenalHas(c,"bateriaMisiles")){
    if(c.tech<ARSENAL_GATES.launchers.tech)
      return "lanzamisiles con redes y sensores ("+
        ARSENAL_GATES.launchers.tech+")";
    if((c.pop||0)<ARSENAL_GATES.launchers.pop)
      return "lanzamisiles con "+fmt(ARSENAL_GATES.launchers.pop)+
        " habitantes";
    return "su batería de lanzamisiles está por construirse";
  }
  if(!arsenalHas(c,"siloNuclear")){
    if(c.tech<ARSENAL_GATES.nukes.tech)
      return "poderío nuclear con cohetería ("+ARSENAL_GATES.nukes.tech+")";
    if((c.pop||0)<ARSENAL_GATES.nukes.pop)
      return "silo nuclear con "+fmt(ARSENAL_GATES.nukes.pop)+" habitantes";
    return "su silo nuclear está por construirse";
  }
  return "arsenal completo: base, cazas, lanzamisiles y disuasión nuclear";
}
function arsenalSummary(list){
  var out={cities:0,bases:0,batteries:0,silos:0,jets:0,launchers:0,
    missiles:0,nukes:0,score:0,jetsReady:0,launchersReady:0};
  (list||[]).forEach(function(c){
    var st=arsenalState(c);
    if(!st) return;
    out.cities++;
    if(st.base) out.bases++;
    if(st.battery) out.batteries++;
    if(st.silo) out.silos++;
    out.jets+=st.jets; out.launchers+=st.launchers;
    out.missiles+=st.missiles; out.nukes+=st.nukes;
    out.score+=st.score;
    out.jetsReady+=st.jetsReady;
    out.launchersReady+=st.launchersReady;
  });
  out.score=clamp(out.score,0,90);
  return out;
}
function arsenalText(st){
  if(!st) return "";
  if(!st.base&&!st.battery&&!st.silo)
    return "sin base militar todavía · "+st.next;
  var parts=[];
  if(st.base) parts.push("base militar");
  if(st.caps.jets>0||st.jets>0)
    parts.push(st.jets+"/"+st.caps.jets+" aviones de guerra");
  if(st.battery)
    parts.push(st.launchers+" lanzamisiles · "+st.missiles+" misiles");
  if(st.silo)
    parts.push("☢ "+st.nukes+"/"+st.caps.nukes+" ojivas nucleares");
  return parts.join(" · ")+" · "+st.next;
}

/* ---------- Obras autónomas: la ciudad se arma sola ---------- */
(function installArsenalProjects(){
  function find(id){
    return CITY_PROJECTS.filter(function(p){ return p.id===id; })[0];
  }
  if(!find("baseMilitar")){
    CITY_PROJECTS.push({id:"baseMilitar",
      name:"una base militar con pista, hangares y torre de control",
      need:function(c){
        return c.tech>=ARSENAL_GATES.base.tech&&
          c.pop>=ARSENAL_GATES.base.pop&&
          (arsenalHas(c,"zonaMilitar")||c.tech>=76)&&
          !arsenalHas(c,"baseMilitar");
      },
      apply:function(c){
        var t=tribes[c.tribe];
        if(t){ t.military=(t.military||0)+c.pop*0.04;
          t.stability=clamp((t.stability||0.7)+0.02,0.03,1); }
        var d=ensureCityDefense(c);
        d.built=clamp(d.built+0.55,0,7);
        d.readiness=clamp(d.readiness+10,5,98);
        d.stockpile=clamp(d.stockpile+0.14,0,1);
        ensureArsenal(c);
        if(typeof logEvent==="function")
          logEvent(c.name+" ya tiene base militar: pista, hangares y "+
            "cuarteles junto a la ciudad. Con aviación mantendrá "+
            "aviones de guerra listos en paz.","major");
      }});
  }
  if(!find("bateriaMisiles")){
    CITY_PROJECTS.push({id:"bateriaMisiles",
      name:"una batería de lanzamisiles antiaéreos con radar",
      need:function(c){
        return c.tech>=ARSENAL_GATES.launchers.tech&&
          c.pop>=ARSENAL_GATES.launchers.pop&&
          arsenalHas(c,"baseMilitar")&&
          !arsenalHas(c,"bateriaMisiles");
      },
      apply:function(c){
        var d=ensureCityDefense(c);
        d.built=clamp(d.built+0.55,0,7);
        d.readiness=clamp(d.readiness+11,5,98);
        d.stockpile=clamp(d.stockpile+0.16,0,1);
        var a=ensureArsenal(c),caps=arsenalCaps(c);
        a.launchers=Math.max(a.launchers,Math.min(2,caps.launchers));
        a.missiles=Math.max(a.missiles,Math.min(10,caps.missiles));
        if(typeof logEvent==="function")
          logEvent(c.name+" despliega lanzamisiles antiaéreos con radar: "+
            "su cielo ya no está indefenso.","major");
      }});
  }
  if(!find("siloNuclear")){
    CITY_PROJECTS.push({id:"siloNuclear",
      name:"un silo nuclear de disuasión",
      need:function(c){
        return c.tech>=ARSENAL_GATES.nukes.tech&&
          c.pop>=ARSENAL_GATES.nukes.pop&&
          arsenalHas(c,"bateriaMisiles")&&
          !arsenalHas(c,"siloNuclear");
      },
      apply:function(c){
        var d=ensureCityDefense(c);
        d.built=clamp(d.built+0.45,0,7);
        d.readiness=clamp(d.readiness+8,5,98);
        var a=ensureArsenal(c);
        a.nukeProgress=Math.max(a.nukeProgress,0.35);
        if(typeof logEvent==="function")
          logEvent("☢ "+c.name+" entra en el club nuclear: silo de "+
            "disuasión operativo. Su poderío nuclear hará pensárselo "+
            "a cualquier invasor… y su gente lo sabe.","major");
        if(typeof toast==="function")
          toast("☢ "+c.name+" ya tiene poderío nuclear de disuasión.");
      }});
  }
})();
/* La defensa urbana reconoce las obras nuevas como suyas */
var _arsenalDefenseStateBase=(typeof cityDefenseState==="function")?
  cityDefenseState:null;
if(_arsenalDefenseStateBase){
  cityDefenseState=function(c){
    var st=_arsenalDefenseStateBase(c);
    if(st&&c&&c.project&&["baseMilitar","bateriaMisiles",
        "siloNuclear"].indexOf(c.project.id)>=0)
      st.project={id:c.project.id,name:c.project.name,
        progress:c.projectProgress||0};
    return st;
  };
}

/* ---------- Fabricación y mantenimiento en paz ---------- */
function arsenalAnnounce(c,key,msg,major){
  var a=ensureArsenal(c);
  if(!a||a.announced[key]) return;
  a.announced[key]=true;
  if(typeof observerMode==="function"&&observerMode()) return;
  if(typeof logEvent==="function") logEvent(msg,major?"major":undefined);
}
function tickArsenal(dt){
  if(dt<=0||typeof cities==="undefined") return;
  var threat=0;
  try{
    var prog=(typeof ensureProgram==="function")?ensureProgram():null;
    threat=prog?(prog.threat||0):0;
  }catch(e){ threat=0; }
  var modeMult=(typeof constructionModeMult==="function")?
    constructionModeMult():1;
  cities.forEach(function(c){
    var a=ensureArsenal(c);
    if(!a) return;
    var caps=arsenalCaps(c);
    if(!caps.jets&&!caps.launchers&&!caps.nukes) return;
    var tribe=tribes[c.tribe];
    var industry=(0.45+Math.log10(Math.max(10,c.pop||0))*0.22)*
      (0.5+(c.infra===undefined?0.55:c.infra)*0.8)*
      (0.65+(c.prosperity||0.45)*0.6);
    if(tribe&&tribe.policy==="militar") industry*=1.5;
    if(tribe&&tribe.atWar&&tribe.atWar.length) industry*=1.4;
    if(threat>=45) industry*=1.35;
    if(tribe&&(tribe.treasury||0)<0) industry*=0.35;
    if(c.food<0.3) industry*=0.6;
    var rate=industry*modeMult;
    /* Aviones de guerra: se fabrican uno a uno en la base */
    if(a.jets<caps.jets){
      a.jetProgress+=dt*0.0042*rate;
      if(a.jetProgress>=1){
        a.jetProgress=0; a.jets++;
        arsenalAnnounce(c,"firstJet",
          "✈ "+c.name+" recibe su primer avión de guerra en la base "+
          "militar: cazas listos para despegar en paz y en batalla.",true);
        buildingsDirty=true;
      }
    }else a.jetProgress=0;
    /* Lanzadores y su almacén de misiles */
    if(a.launchers<caps.launchers){
      a.missileProgress+=dt*0.0035*rate;
      if(a.missileProgress>=1){
        a.missileProgress=0; a.launchers++;
        arsenalAnnounce(c,"firstLauncher",
          c.name+" despliega un lanzamisiles más: su batería crece.",false);
        buildingsDirty=true;
      }
    }else if(a.missiles<caps.missiles){
      a.missileProgress+=dt*0.045*rate*Math.max(1,a.launchers);
      while(a.missileProgress>=1&&a.missiles<caps.missiles){
        a.missileProgress-=1; a.missiles++;
      }
      if(a.missiles>=caps.missiles) a.missileProgress=0;
    }else a.missileProgress=0;
    /* Ojivas nucleares: lentas, caras y contadas */
    if(a.nukes<caps.nukes){
      a.nukeProgress+=dt*0.00072*rate;
      if(a.nukeProgress>=1){
        a.nukeProgress=0; a.nukes++;
        arsenalAnnounce(c,"firstNuke",
          "☢ La primera ojiva nuclear de "+c.name+" queda lista en su "+
          "silo. Disuasión real: nadie ataca a la ligera a una ciudad "+
          "que puede responder así.",true);
        if(typeof toast==="function"&&
           !(typeof observerMode==="function"&&observerMode()))
          toast("☢ "+c.name+": ojiva nuclear lista en el silo.");
        buildingsDirty=true;
      }
    }else a.nukeProgress=0;
  });
}
var _arsenalTickDefensesBase=(typeof tickCityDefenses==="function")?
  tickCityDefenses:null;
if(_arsenalTickDefensesBase){
  tickCityDefenses=function(dt){
    _arsenalTickDefensesBase(dt);
    tickArsenal(dt);
  };
}
/* Mantenimiento: el arsenal cuesta tesoro cada día */
var _arsenalNationTickBase=(typeof nationTick==="function")?
  nationTick:null;
if(_arsenalNationTickBase){
  nationTick=function(dt){
    _arsenalNationTickBase(dt);
    if(typeof tribes==="undefined"||typeof cities==="undefined") return;
    tribes.forEach(function(t){
      var own=cities.filter(function(c){ return c.tribe===t.id; });
      if(!own.length) return;
      var sum=arsenalSummary(own);
      var upkeep=dt*(sum.jets*0.012+sum.launchers*0.010+sum.nukes*0.040);
      if(upkeep>0)
        t.treasury=clamp((t.treasury||0)-upkeep,-600,100000);
    });
  };
}
/* Poderío militar de la nación: el arsenal cuenta */
var _arsenalMilLabelBase=(typeof militaryPowerLabel==="function")?
  militaryPowerLabel:null;
if(_arsenalMilLabelBase){
  militaryPowerLabel=function(t,agg){
    var out=_arsenalMilLabelBase(t,agg);
    var own=(typeof cities!=="undefined")?
      cities.filter(function(c){ return c.tribe===t.id; }):[];
    var sum=arsenalSummary(own);
    out.score=Math.round(out.score+sum.jets*55+sum.launchers*70+
      sum.nukes*420);
    if(sum.nukes>0) out.label="potencia nuclear";
    else if(sum.jets>=6||sum.launchers>=6) out.label="potencia militar";
    return out;
  };
}

/* ---------- Disuasión: el arsenal se suma a la defensa ---------- */
var _arsenalDefensePowerBase=(typeof defensePower==="function")?
  defensePower:null;
if(_arsenalDefensePowerBase){
  defensePower=function(){
    var base=_arsenalDefensePowerBase();
    if(typeof cities==="undefined"||!cities.length) return base;
    return Math.round(base+arsenalSummary(cities).score);
  };
}
/* Y un vecino se lo piensa dos veces ante ojivas y cazas */
var _arsenalRiskBase=(typeof invasionRisk==="function")?
  invasionRisk:null;
if(_arsenalRiskBase){
  invasionRisk=function(){
    var out=_arsenalRiskBase();
    if(out&&out.candidate&&typeof cities!=="undefined"&&cities.length){
      var sum=arsenalSummary(cities);
      var deterrence=Math.round(clamp(sum.nukes*3+sum.jets*0.35+
        sum.launchers*0.3,0,10));
      if(deterrence>0){
        out.defenseCut+=deterrence;
        out.chance=clamp(out.base-out.defenseCut+out.relationMod,4,65);
        out.deterrence=deterrence;
      }
    }
    return out;
  };
}

/* ---------- Doctrina nuclear: tú marcas la línea ---------- */
function nuclearDoctrine(){
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  var d=prog?prog.nuclearDoctrine:null;
  if(["nunca","disuasion","temprana"].indexOf(d)<0&&
     typeof guideState!=="undefined"&&guideState)
    d=guideState.nuclearDoctrine;
  return ["nunca","disuasion","temprana"].indexOf(d)>=0?d:"disuasion";
}
function setNuclearDoctrine(d){
  if(["nunca","disuasion","temprana"].indexOf(d)<0)
    return nuclearDoctrine();
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(prog) prog.nuclearDoctrine=d;
  if(typeof guideState!=="undefined"&&guideState)
    guideState.nuclearDoctrine=d;
  return nuclearDoctrine();
}

/* ---------- En batalla: fuego real de cazas y lanzamisiles ---------- */
function arsenalBattleCities(){
  var B=(typeof _battle!=="undefined")?_battle:null;
  if(B&&B.alert&&B.alert.colonyWar&&
     typeof battleCitiesInRange==="function")
    return battleCitiesInRange();
  return (typeof cities!=="undefined")?cities.slice():[];
}
var _arsenalDpsBase=(typeof battleComputeDps==="function")?
  battleComputeDps:null;
if(_arsenalDpsBase){
  battleComputeDps=function(){
    _arsenalDpsBase();
    var B=(typeof _battle!=="undefined")?_battle:null;
    if(!B) return;
    var sum=arsenalSummary(arsenalBattleCities());
    var bonus=clamp(sum.jetsReady*0.016+sum.launchersReady*0.020,0,0.55);
    B.arsenal={jets:sum.jets,launchers:sum.launchers,
      missiles:sum.missiles,nukes:sum.nukes,bonus:bonus};
    if(bonus>0){
      if(B.dps>0) B.dps*=1+bonus;
      else B.dps=bonus*90;
      if(bonus>=0.16) B.capable=true;
      B.eta=B.dps>0.5?(B.hpMax-B.damage)/B.dps:Infinity;
    }
  };
}

/* Cazas en 3D despegando de sus bases y misiles en vuelo */
var _arsenalGroup=null;
var _arsenalJets=[];      /* {obj,city,angle,alt,seed,fireCd} */
var _arsenalMissiles=[];  /* {obj,from,to,t,dur,nuclear,city} */
var _arsenalClock=0;
var _arsenalVolleyCd=2;
var _arsenalAttritionCd=4;
var _arsenalNukeCd=0;
var _arsenalNukesUsed=0;
var _arsenalBattleKey=null;
var _arsenalJetLossLogAt=0;
function arsenalEnsureGroup(){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready||!three.globe) return null;
  if(!_arsenalGroup){
    _arsenalGroup=new THREE.Group();
    _arsenalGroup.frustumCulled=false;
    three.globe.add(_arsenalGroup);
  }
  return _arsenalGroup;
}
function arsenalBuildJet(accent){
  var g=new THREE.Group();
  var hull=new THREE.MeshStandardMaterial({color:0x9aa6b4,
    roughness:0.45,metalness:0.55});
  var wing=new THREE.MeshStandardMaterial({
    color:new THREE.Color(accent||"#ffb02e"),
    roughness:0.5,metalness:0.35});
  var dark=new THREE.MeshStandardMaterial({color:0x39424e,
    roughness:0.6,metalness:0.4});
  function box(mat,w,h,d,x,y,z,rx,ry,rz){
    var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);
    m.rotation.set(rx||0,ry||0,rz||0);
    m.frustumCulled=false;
    g.add(m); return m;
  }
  /* Fuselaje hacia +Z local, alas en flecha, cola y posquemador */
  box(hull,0.0026,0.0026,0.013,0,0,0);
  var nose=new THREE.Mesh(new THREE.ConeGeometry(0.0013,0.0045,8),hull);
  nose.position.set(0,0,0.0087); nose.rotation.x=Math.PI/2;
  nose.frustumCulled=false; g.add(nose);
  box(wing,0.0085,0.00045,0.0032,-0.0048,0,-0.0012,0,0.55,0.08);
  box(wing,0.0085,0.00045,0.0032,0.0048,0,-0.0012,0,-0.55,-0.08);
  box(wing,0.0042,0.0004,0.0018,-0.0022,0.0004,-0.0062,0,0.3,0);
  box(wing,0.0042,0.0004,0.0018,0.0022,0.0004,-0.0062,0,-0.3,0);
  box(wing,0.00045,0.0034,0.0020,0,0.0016,-0.0062);
  box(dark,0.0016,0.0012,0.0032,0,0.0013,0.0028);
  var flame=new THREE.Mesh(new THREE.ConeGeometry(0.0011,0.005,8),
    new THREE.MeshBasicMaterial({color:0xffb02e,transparent:true,
      opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false}));
  flame.position.set(0,0,-0.0088); flame.rotation.x=-Math.PI/2;
  flame.frustumCulled=false; g.add(flame);
  g.userData.flame=flame;
  g.frustumCulled=false;
  return g;
}
function arsenalBuildMissile(nuclear){
  var g=new THREE.Group();
  var body=new THREE.Mesh(new THREE.CylinderGeometry(
    nuclear?0.0016:0.0009,nuclear?0.0016:0.0009,
    nuclear?0.011:0.006,8),
    new THREE.MeshStandardMaterial({color:nuclear?0xf4f6ff:0xdfe6ee,
      roughness:0.4,metalness:0.5}));
  body.frustumCulled=false; g.add(body);
  var tip=new THREE.Mesh(new THREE.ConeGeometry(
    nuclear?0.0016:0.0009,nuclear?0.0035:0.002,8),
    new THREE.MeshStandardMaterial({color:nuclear?0xff5d3d:0xffb02e,
      roughness:0.45,metalness:0.4}));
  tip.position.y=(nuclear?0.011:0.006)/2+(nuclear?0.0035:0.002)/2;
  tip.frustumCulled=false; g.add(tip);
  var flame=new THREE.Mesh(new THREE.ConeGeometry(
    nuclear?0.0018:0.0011,nuclear?0.007:0.004,8),
    new THREE.MeshBasicMaterial({color:0xff8a3d,transparent:true,
      opacity:0.92,blending:THREE.AdditiveBlending,depthWrite:false}));
  flame.position.y=-(nuclear?0.011:0.006)/2-(nuclear?0.007:0.004)/2;
  flame.rotation.x=Math.PI;
  flame.frustumCulled=false; g.add(flame);
  g.frustumCulled=false;
  return g;
}
function arsenalClearVisuals(){
  if(_arsenalGroup){
    if(_arsenalGroup.parent)
      _arsenalGroup.parent.remove(_arsenalGroup);
    _arsenalGroup.traverse(function(o){
      if(o.geometry) o.geometry.dispose();
      if(o.material) o.material.dispose();
    });
  }
  _arsenalGroup=null;
  _arsenalJets=[];
  _arsenalMissiles=[];
}
function arsenalSyncJets(){
  var group=arsenalEnsureGroup();
  if(!group) return;
  var want=[];
  arsenalBattleCities().forEach(function(c){
    var st=arsenalState(c);
    if(!st) return;
    var n=Math.min(st.jets,6);
    for(var i=0;i<n;i++) want.push({city:c,idx:i});
  });
  want=want.slice(0,26);
  var key=want.map(function(w){ return w.city.name+":"+w.idx; }).join("|");
  if(key===_arsenalJetKey) return;
  _arsenalJetKey=key;
  _arsenalJets.forEach(function(j){ group.remove(j.obj); });
  _arsenalJets=want.map(function(w,i){
    var tribe=tribes[w.city.tribe];
    var obj=arsenalBuildJet(tribe?tribe.color:"#ffb02e");
    group.add(obj);
    var sr=(typeof surfRadius==="function")?
      surfRadius(w.city.lat,w.city.lon):1;
    obj.position.copy(fleetPos(w.city.lat,w.city.lon,sr+0.01));
    return {obj:obj,city:w.city,idx:w.idx,
      angle:rand(0,Math.PI*2),alt:0.055+rand(0,0.035),
      seed:rand(0,6.28),fireCd:rand(1,4),climb:0};
  });
}
var _arsenalJetKey="";
function arsenalLaunchMissile(city,nuclear){
  var group=arsenalEnsureGroup();
  var target=(typeof battleFlagshipPos==="function")?
    battleFlagshipPos():null;
  if(!nuclear&&typeof battleCurrentTarget==="function"&&
     typeof battleTargetPos==="function"){
    var unit=battleCurrentTarget();
    var tp=battleTargetPos(unit);
    if(tp) target=tp;
  }
  if(!target) return false;
  var sr=(typeof surfRadius==="function")?
    surfRadius(city.lat,city.lon):1;
  var from=(typeof fleetPos==="function")?
    fleetPos(city.lat,city.lon,sr+0.008):null;
  if(!from) return false;
  if(!group){
    /* Sin 3D el misil vuela en lógica: el daño llega igual */
    _arsenalMissiles.push({obj:null,from:from,to:target.clone(),
      t:0,dur:nuclear?4.2:1.1,nuclear:!!nuclear,city:city});
    return true;
  }
  var obj=arsenalBuildMissile(nuclear);
  obj.position.copy(from);
  group.add(obj);
  _arsenalMissiles.push({obj:obj,from:from,to:target.clone(),
    t:0,dur:nuclear?4.2:rand(0.9,1.3),nuclear:!!nuclear,city:city});
  if(typeof smokePuff==="function")
    for(var i=0;i<(nuclear?10:4);i++) smokePuff(from,{size:7,alpha:0.5});
  if(typeof firePuff==="function") firePuff(from,{size:8,life:0.4});
  return true;
}
function arsenalNukeDetonate(m){
  var B=(typeof _battle!=="undefined")?_battle:null;
  if(!B) return;
  var pos=m.to;
  if(typeof battleExplosion==="function"){
    battleExplosion(pos,true);
    battleExplosion(pos,true);
  }
  if(typeof battleEnsureFx==="function"&&battleEnsureFx()){
    for(var i=0;i<34;i++){
      var p=pos.clone();
      p.x+=rand(-0.03,0.03); p.y+=rand(-0.03,0.03); p.z+=rand(-0.03,0.03);
      if(typeof firePuff==="function")
        firePuff(p,{size:rand(16,30),life:rand(0.9,1.8)});
      if(typeof smokePuff==="function")
        smokePuff(p,{size:rand(14,24),alpha:0.6,life:rand(2.5,5)});
    }
  }
  if(typeof burst==="function"&&typeof battleLatLon==="function"){
    var ll=battleLatLon(pos);
    burst(ll.lat,ll.lon,"#fff3cf",60,0.14,Math.max(0.02,ll.alt));
    burst(ll.lat,ll.lon,"#ffb02e",46,0.11,Math.max(0.02,ll.alt));
  }
  if(typeof shake!=="undefined"&&!reducedMotion)
    shake=Math.max(shake,1.1);
  if(typeof vibrate==="function") vibrate([80,60,120]);
  /* Pulso electromagnético: la flota queda aturdida unos segundos */
  B.strikeCd=Math.max(B.strikeCd,7);
  var dmg=B.hpMax*0.13;
  if(typeof logEvent==="function")
    logEvent("☢ DETONACIÓN NUCLEAR sobre la flota invasora: la ojiva de "+
      m.city.name+" estalla en el cielo, el pulso electromagnético "+
      "aturde a las naves y la nodriza arde. Tu mundo acaba de "+
      "demostrar que puede dar batalla.","major");
  if(typeof toast==="function")
    toast("☢ ¡Detonación nuclear! La flota invasora queda aturdida.",
      {priority:"alerta"});
  if(typeof battleApplyDamage==="function") battleApplyDamage(dmg);
  if(typeof battleComputeDps==="function") battleComputeDps();
}
function arsenalMaybeLaunchNuke(dt){
  var B=(typeof _battle!=="undefined")?_battle:null;
  if(!B||B.phase!=="battle") return;
  _arsenalNukeCd-=dt;
  if(_arsenalNukeCd>0||_arsenalNukesUsed>=2) return;
  /* Contra la colonia jamás: arrasaría tus ciudades del radio
     y su enclave; ahí se lucha con cazas y misiles, no con ojivas */
  if(B.alert&&B.alert.colonyWar) return;
  var doctrine=nuclearDoctrine();
  if(doctrine==="nunca") return;
  var candidates=arsenalBattleCities().filter(function(c){
    var st=arsenalState(c);
    if(!st||st.nukes<=0) return false;
    if(typeof battleCityShielded==="function"&&battleCityShielded(c))
      return false;
    return true;
  });
  if(!candidates.length) return;
  candidates.sort(function(a,b){
    return arsenalState(b).nukes-arsenalState(a).nukes;
  });
  var city=candidates[0];
  var tribe=tribes[city.tribe];
  var wisdom=tribe&&tribe.culture?tribe.culture.wisdom:0.5;
  var aggression=tribe&&tribe.culture?tribe.culture.aggression:0.5;
  var losing=B.eta>B.tLeft*1.05;
  var should=false;
  if(doctrine==="temprana"){
    should=B.tLeft<BATTLE_SECONDS-18;
  }else{
    var windowT=aggression>0.65?210:(wisdom>0.72?90:170);
    should=(losing&&B.tLeft<windowT)||
      (B.tLeft<55&&B.flagshipHp>B.flagshipMax*0.18);
  }
  if(!should) return;
  var a=ensureArsenal(city);
  a.nukes--;
  _arsenalNukesUsed++;
  _arsenalNukeCd=50;
  /* El precio: miedo, caída de preparación y reservas quemadas */
  city.happiness=clamp(city.happiness-0.06,0.05,0.98);
  city.food=clamp(city.food-0.05,0.05,1.4);
  city.infra=clamp((city.infra||0.55)-0.03,0.05,1);
  var d=city.defense;
  if(d){
    d.readiness=clamp(d.readiness-18,5,98);
    d.stockpile=clamp(d.stockpile-0.25,0,1);
  }
  if(tribe) tribe.stability=clamp((tribe.stability||0.7)-0.03,0.03,1);
  buildingsDirty=true;
  if(typeof logEvent==="function")
    logEvent("☢ "+city.name+" lanza una ojiva nuclear contra la flota "+
      "invasora. Doctrina: "+
      (doctrine==="temprana"?"respuesta temprana":
        "disuasión, último recurso")+
      ". Su gente mira el cielo en silencio.","major");
  if(typeof toast==="function")
    toast("☢ "+city.name+" lanza una ojiva nuclear contra la flota.",
      {priority:"alerta"});
  arsenalLaunchMissile(city,true);
}
function arsenalBattleTick(dt){
  var B=(typeof _battle!=="undefined")?_battle:null;
  if(!B||(B.phase!=="battle"&&B.phase!=="arrive")){
    if(_arsenalGroup&&!_arsenalMissiles.length) arsenalClearVisuals();
    _arsenalBattleKey=null;
    return;
  }
  if(_arsenalBattleKey!==B.alert){
    _arsenalBattleKey=B.alert;
    _arsenalNukesUsed=0;
    _arsenalNukeCd=6;
    _arsenalVolleyCd=2.5;
    _arsenalJetKey="";
    var sum=arsenalSummary(arsenalBattleCities());
    if(sum.jets>0||sum.launchers>0||sum.nukes>0){
      if(typeof logEvent==="function")
        logEvent("Tus ciudades dan batalla con su arsenal: "+
          sum.bases+" base(s) militar(es), "+sum.jets+
          " aviones de guerra, "+sum.launchers+" lanzamisiles con "+
          sum.missiles+" misiles"+
          (sum.nukes?" y ☢ "+sum.nukes+" ojiva(s) nuclear(es) en silo":"")+
          ".","major");
      if(typeof toast==="function")
        toast("✈ Tus bases despegan: "+sum.jets+" cazas y "+
          sum.launchers+" lanzamisiles contra la flota.");
    }
  }
  if(B.phase!=="battle") return;
  if(typeof paused!=="undefined"&&paused) return;
  _arsenalClock+=dt;
  arsenalSyncJets();
  /* Salvas de lanzamisiles: consumen el almacén de verdad */
  _arsenalVolleyCd-=dt;
  if(_arsenalVolleyCd<=0){
    _arsenalVolleyCd=rand(3.2,5.2);
    arsenalBattleCities().forEach(function(c){
      var st=arsenalState(c);
      if(!st||st.launchers<=0||st.missiles<=0) return;
      var a=ensureArsenal(c);
      var shots=Math.min(a.missiles,Math.max(1,Math.ceil(a.launchers/2)));
      a.missiles-=shots;
      for(var i=0;i<Math.min(shots,3);i++) arsenalLaunchMissile(c,false);
    });
    if(typeof battleComputeDps==="function") battleComputeDps();
  }
  /* Atrición: la flota derriba cazas y rompe lanzadores */
  _arsenalAttritionCd-=dt;
  if(_arsenalAttritionCd<=0){
    _arsenalAttritionCd=rand(3.5,6);
    var fleetFrac=clamp(1-B.damage/B.hpMax,0.15,1);
    arsenalBattleCities().forEach(function(c){
      var a=ensureArsenal(c);
      if(!a) return;
      if(a.jets>0&&Math.random()<fleetFrac*0.055){
        a.jets--;
        _arsenalJetKey="";
        if(performance.now()-_arsenalJetLossLogAt>14000){
          _arsenalJetLossLogAt=performance.now();
          if(typeof logEvent==="function")
            logEvent("✈ Un avión de guerra de "+c.name+
              " cae ardiendo defendiendo su ciudad. Quedan "+a.jets+
              " en su base.","bad");
          if(typeof toast==="function")
            toast("✈ Caza de "+c.name+" derribado.");
        }
      }
      if(a.launchers>0&&Math.random()<fleetFrac*0.03){
        a.launchers--;
        a.missiles=Math.min(a.missiles,a.launchers*8);
        buildingsDirty=true;
        if(typeof logEvent==="function")
          logEvent("Un lanzamisiles de "+c.name+
            " queda destruido por el bombardeo.","bad");
      }
    });
  }
  arsenalMaybeLaunchNuke(dt);
  /* Cazas hostigando a la flota */
  var targetPos=(typeof battleCurrentTarget==="function"&&
    typeof battleTargetPos==="function")?
    battleTargetPos(battleCurrentTarget()):null;
  if(!targetPos&&typeof battleFlagshipPos==="function")
    targetPos=battleFlagshipPos();
  _arsenalJets.forEach(function(j){
    j.climb=Math.min(1,j.climb+dt*0.25);
    j.angle+=dt*(0.55+j.idx*0.07);
    var city=j.city;
    var orbitLat=city.lat,orbitLon=city.lon;
    if(targetPos&&typeof battleLatLon==="function"){
      var ll=battleLatLon(targetPos);
      orbitLat=ll.lat; orbitLon=ll.lon;
    }
    var p=offsetLatLon(orbitLat,orbitLon,j.angle,0,
      0.055+j.idx*0.012);
    var sr=(typeof surfRadius==="function")?surfRadius(p.lat,p.lon):1;
    var alt=0.012+(j.alt-0.012)*j.climb+
      Math.sin(_arsenalClock*1.3+j.seed)*0.004;
    j.obj.position.copy(fleetPos(p.lat,p.lon,sr+alt));
    fleetOrient(j.obj,p.lat,p.lon,j.angle+Math.PI/2);
    j.obj.rotateX(0.35);
    if(j.obj.userData.flame)
      j.obj.userData.flame.scale.setScalar(
        0.85+Math.sin(_arsenalClock*22+j.seed)*0.25);
    j.fireCd-=dt;
    if(j.fireCd<=0&&targetPos){
      j.fireCd=rand(2.2,4.5);
      if(typeof firePuff==="function") firePuff(targetPos,{size:6,life:0.3});
      if(typeof smokePuff==="function"&&Math.random()<0.5)
        smokePuff(targetPos,{size:7,alpha:0.4});
    }
  });
  /* Misiles en vuelo */
  for(var i=_arsenalMissiles.length-1;i>=0;i--){
    var m=_arsenalMissiles[i];
    m.t+=dt;
    var f=clamp(m.t/m.dur,0,1);
    if(f>=1){
      if(m.obj&&_arsenalGroup) _arsenalGroup.remove(m.obj);
      _arsenalMissiles.splice(i,1);
      if(m.nuclear) arsenalNukeDetonate(m);
      else if(typeof battleExplosion==="function")
        battleExplosion(m.to,false);
      continue;
    }
    if(m.obj&&typeof THREE!=="undefined"){
      var pos=m.from.clone().lerp(m.to,f);
      var lift=Math.sin(f*Math.PI)*(m.nuclear?0.16:0.045);
      pos.addScaledVector(pos.clone().normalize(),lift);
      var ahead=m.from.clone().lerp(m.to,Math.min(1,f+0.03));
      ahead.addScaledVector(ahead.clone().normalize(),
        Math.sin(Math.min(1,f+0.03)*Math.PI)*(m.nuclear?0.16:0.045));
      m.obj.position.copy(pos);
      var dir=ahead.sub(pos);
      if(dir.lengthSq()>0.0000001)
        m.obj.quaternion.setFromUnitVectors(
          new THREE.Vector3(0,1,0),dir.normalize());
      if(typeof smokePuff==="function"&&Math.random()<0.8)
        smokePuff(pos,{size:m.nuclear?8:5,alpha:0.4,
          life:rand(0.9,1.8),rise:0.003});
    }
  }
}
var _arsenalRenderBase=(typeof renderThree==="function")?
  renderThree:null;
if(_arsenalRenderBase){
  renderThree=function(dt){
    arsenalBattleTick(clamp(dt||0.016,0,0.05));
    return _arsenalRenderBase(dt);
  };
}
var _arsenalFallbackTimer=setInterval(function(){
  if(typeof THREE==="undefined"||typeof three==="undefined"||
     !three.ready)
    arsenalBattleTick(0.05);
},50);

/* ---------- Panel en Evolución: arsenal a la vista ---------- */
function arsenalDoctrineHTML(doctrine){
  var html="<p><strong>Doctrina nuclear:</strong> "+
    (doctrine==="nunca"?
      "nunca lanzar. Las ojivas solo disuaden; en batalla no se usan.":
     doctrine==="temprana"?
      "respuesta temprana. En cuanto la flota se pone a tiro, la "+
      "ciudad con ojivas lanza la primera.":
      "disuasión, último recurso. Solo se lanza si la batalla se "+
      "está perdiendo y queda poco lapso; una nación sabia espera "+
      "más, una agresiva se adelanta.")+
    " Contra la colonia del Destructor jamás se lanza una ojiva: "+
    "arrasaría tus propias ciudades del encuentro y su enclave.</p>";
  [["nunca","Nunca lanzar","Solo disuasión: el poderío nuclear espanta invasores, pero no detona."],
   ["disuasion","Disuasión · último recurso","La ciudad decide sola si la batalla se pierde. Recomendado."],
   ["temprana","Respuesta temprana","Ojiva en cuanto la flota entra en alcance."]].forEach(function(o){
    html+='<button type="button" class="invest-btn" data-doctrine="'+o[0]+
      '" aria-pressed="'+(doctrine===o[0])+'"><span class="i-head"><span>'+
      (doctrine===o[0]?"● ":"○ ")+o[1]+'</span></span>'+
      '<span class="i-desc">'+o[2]+"</span></button>";
  });
  return html;
}
function arsenalPanelHTML(){
  var list=(typeof cities!=="undefined")?cities:[];
  var sum=arsenalSummary(list);
  var doctrine=nuclearDoctrine();
  var esc=(typeof escapeGuideHtml==="function")?escapeGuideHtml:
    function(v){ return String(v); };
  var html="<h3>🛡 Bases militares y arsenal</h3>";
  if(!list.length){
    html+="<p>Sin ciudades todavía no hay base que defender. Cuando tu "+
      "civilización crezca, cada ciudad armará su defensa por era: "+
      "murallas y cuarteles, <strong>base militar</strong> (tecnología "+
      "66), <strong>aviones de guerra</strong> con aviación (82), "+
      "<strong>lanzamisiles</strong> con redes y sensores (85) y "+
      "<strong>poderío nuclear</strong> con cohetería (88).</p>"+
      arsenalDoctrineHTML(doctrine);
    return html;
  }
  html+="<p>Tus ciudades no esperan a la invasión: se arman en paz "+
    "según su tecnología. Ahora mismo: <strong>"+sum.bases+
    " base(s) militar(es)</strong>, <strong>"+sum.jets+
    " aviones de guerra</strong>, <strong>"+sum.launchers+
    " lanzamisiles</strong> con <strong>"+sum.missiles+
    " misiles</strong> en almacén y <strong>☢ "+sum.nukes+
    " ojiva(s) nuclear(es)</strong> en "+sum.silos+" silo(s). "+
    "En batalla los cazas despegan, los lanzamisiles disparan salvas "+
    "reales que gastan el almacén y todo suma fuego contra la flota; "+
    "los cazas caen y los lanzadores se rompen, y reponerlos cuesta "+
    "industria y tesoro.</p>";
  var rows=list.slice().sort(function(a,b){ return b.pop-a.pop; })
    .slice(0,8).map(function(c){
      var st=arsenalState(c);
      return "<li><strong>"+esc(c.name)+"</strong> · tec. "+
        Math.round(c.tech)+" · "+esc(arsenalText(st))+"</li>";
    }).join("");
  html+='<ul class="patrol-list">'+rows+"</ul>";
  html+=arsenalDoctrineHTML(doctrine);
  return html;
}
var _arsenalPanelBase=(typeof invasionRenderPanel==="function")?
  invasionRenderPanel:null;
if(_arsenalPanelBase){
  invasionRenderPanel=function(force){
    _arsenalPanelBase(force);
    var box=document.getElementById("invasionPanel");
    if(!box||box.querySelector(".arsenal-panel")) return;
    var div=document.createElement("div");
    div.className="arsenal-panel patrol-panel";
    div.innerHTML=arsenalPanelHTML();
    box.appendChild(div);
    div.querySelectorAll("[data-doctrine]").forEach(function(btn){
      btn.addEventListener("click",function(){
        setNuclearDoctrine(btn.getAttribute("data-doctrine"));
        if(typeof toast==="function")
          toast("☢ Doctrina nuclear: "+
            btn.textContent.trim().split("\n")[0].replace(/^[●○]\s*/,""));
        invasionRenderPanel(true);
      });
    });
  };
}
var _arsenalPanelSig="";
var _arsenalPanelTimer=setInterval(function(){
  if(!(typeof paneVisible==="function"&&paneVisible("evolucion"))) return;
  var sum=arsenalSummary(typeof cities!=="undefined"?cities:[]);
  var sig=[sum.bases,sum.jets,sum.launchers,sum.missiles,sum.nukes,
    nuclearDoctrine()].join("|");
  if(sig===_arsenalPanelSig&&
     document.querySelector(".arsenal-panel")) return;
  _arsenalPanelSig=sig;
  invasionRenderPanel(true);
},6500);

window.MVArsenal={
  arsenalState:arsenalState,
  arsenalSummary:arsenalSummary,
  arsenalText:arsenalText,
  nuclearDoctrine:nuclearDoctrine,
  setNuclearDoctrine:setNuclearDoctrine
};
