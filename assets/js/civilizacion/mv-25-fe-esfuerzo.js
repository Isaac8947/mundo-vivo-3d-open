/* ============================================================
 * Mundo Vivo 3D · 25 · La fe se gana con esfuerzo
 * ------------------------------------------------------------
 * Pedido del dueño (2026-12-20), corregido por él mismo el
 * mismo día: «se supone que hay que jugar un poco para que se
 * sienta atraído a comprar y así poder monetizar, pero tampoco
 * siendo injusto con el jugador, no en los precios sino en la
 * forma en que se ganen la fe». Traducción de diseño: los
 * precios de las herramientas NO se tocan; lo que se corrige
 * es cómo se gana la fe. Primero se juega, se progresa y se
 * siente el poder; comprar es el acelerador tentador para
 * crear a lo grande ya, nunca el rescate de un muro injusto.
 *
 * Reglas del sistema (fe justa):
 *  - Jugar rinde siempre: el ingreso pasivo parte de ×0,75
 *    del antiguo incluso en equilibrio, y comprometerse con
 *    un lado —bueno o malo— lo sube hasta ×1,20. Como las
 *    herramientas cuestan ~50-60 % más (mv-06), la fe sigue
 *    siendo valiosa y los paquetes de la Tienda (mv-18)
 *    siguen tentando, pero nadie se queda mirando un contador
 *    que gotea: con pueblo, cada minuto de juego se nota.
 *  - Tu conducta mueve una balanza moral (−100…+100) que se
 *    enfría despacio (0,06/s): tu estilo se recuerda, no hay
 *    que repetir actos caros cada pocos minutos para no
 *    perderlo. Bendecir, sembrar, dar paz, fundar, inspirar
 *    y escuchar oraciones te inclinan al bien; plagas,
 *    meteoritos, guerras e incendios, al miedo.
 *  - Los actos devuelven fe al momento si hay pueblo que lo
 *    viva: gratitud 22 % si ayudas, tributo 26 % si castigas
 *    (el miedo paga un poco más hoy, pero entristece a las
 *    ciudades y a la larga su culto rinde menos). Pintar
 *    poderes continuos con pueblo también devuelve un 15 %
 *    de su coste: actuar se siente recompensado, no peaje.
 *    Ayudar en una oración devuelve el 45 % (mv-24).
 *  - Sin población ni ciudades no hay fe pasiva de pueblo:
 *    solo la resonancia del ancla de El Primero, ahora justa
 *    (+0,45/+0,32/+0,22 por segundo hasta 90, mv-01): moldear
 *    tu hogar unos minutos basta para la primera tribu (55).
 *  - En Creativo ∞ nada de esto limita: la fe sigue infinita.
 *
 * Estado en guideState.moral (viaja en el guardado, una
 * balanza por modo). Se engancha envolviendo
 * faithIncomePerSecond (mv-01, ya envuelto por tienda mv-18
 * y Senda mv-19), applyInstant/applyContinuous (mv-06),
 * prayerResolve (mv-24) y tickGuide (mv-02).
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

var MORAL_BASE_MULT=0.75;      /* base justa: jugar rinde incluso en equilibrio */
var MORAL_COMMIT_BONUS=0.60;   /* compromiso total: ×1,20 del ingreso antiguo */
var MORAL_DECAY=0.06;          /* la balanza recuerda tu estilo (~28 min) */
var MORAL_GOOD_RETURN=0.22;    /* gratitud inmediata de un acto bueno */
var MORAL_EVIL_RETURN=0.26;    /* tributo de miedo: un poco más, con coste social */
var MORAL_PAINT_RETURN=0.15;   /* pintar con pueblo devuelve parte del coste */
var _moralPanelSig="";
var _moralToastAt=-99;

/* Qué poderes inclinan la balanza y hacia dónde. El terreno
   neutro (elevar, hundir, aplanar...) no juzga: esculpir no
   es ni bueno ni malo. */
var MORAL_GOOD={seed:1,forest:1,meadow:1,river:1,lake:1,rain:1,
  bless:1,animals:1,humans:1,city:1,tech:1,peace:1,prosperity:1};
var MORAL_EVIL={plague:1,meteor:1,volcano:1,quake:1,tsunami:1,
  fire:1,war:1,drought:1,freeze:1,iceage:1,hurricane:1,
  storm:1,eclipse:1,meteorshower:1,desert:1,drywater:1};

function moralState(){
  ensureGuideState();
  var m=guideState.moral;
  if(!m||typeof m!=="object") m=guideState.moral={};
  if(typeof m.score!=="number") m.score=0;
  ["goodDeeds","evilDeeds","gratitudeFaith","fearFaith"].forEach(function(k){
    if(typeof m[k]!=="number") m[k]=0;
  });
  m.score=clamp(m.score,-100,100);
  return m;
}
function moralLabel(score){
  if(score>=70) return "Dios bondadoso";
  if(score>=35) return "Bondadoso";
  if(score>=12) return "Inclinado al bien";
  if(score<=-70) return "Tirano temido";
  if(score<=-35) return "Temido";
  if(score<=-12) return "Inclinado al miedo";
  return "En equilibrio";
}
/* Multiplicador total del ingreso pasivo de fe. */
function moralFaithMult(){
  var m=moralState();
  return MORAL_BASE_MULT*(1+MORAL_COMMIT_BONUS*Math.abs(m.score)/100);
}
function moralPush(points){
  var m=moralState();
  m.score=clamp(m.score+points,-100,100);
  return m;
}
function moralOnHome(){
  return !(typeof observerMode==="function"&&observerMode());
}

/* Un acto instantáneo ya cobrado (sin reembolso): mueve la
   balanza y, si hay pueblo, devuelve gratitud o tributo. */
function moralInstantDeed(tool,lat,lon){
  if(!moralOnHome()) return;
  var good=!!MORAL_GOOD[tool.id], evil=!!MORAL_EVIL[tool.id];
  if(!good&&!evil) return;
  var points=clamp((tool.cost||10)/5,4,22);
  var m=moralPush(good?points:-points);
  if(good) m.goodDeeds++; else m.evilDeeds++;
  var pop=(typeof stats!=="undefined"&&stats)?stats.pop||0:0;
  if(pop<=0) return;               /* sin pueblo no hay quien rece ni tema */
  var popFactor=clamp(0.55+pop/600,0.55,1);
  var back=Math.round((tool.cost||10)*(good?MORAL_GOOD_RETURN:MORAL_EVIL_RETURN)*popFactor);
  if(back>0&&typeof gainFaith==="function"){
    gainFaith(back);
    if(good) m.gratitudeFaith+=back; else m.fearFaith+=back;
    if(time-_moralToastAt>20&&typeof toast==="function"){
      _moralToastAt=time;
      toast(good?
        "Gratitud de tu pueblo: +"+back+" de fe. Tu bondad vuelve a ti.":
        "Tributo de miedo: +"+back+" de fe. Te obedecen, pero te temen.");
    }
  }
  /* El acto se nota en la ciudad cercana: la bondad alegra,
     el castigo entristece pero impone obediencia. */
  if(typeof nearestCity==="function"){
    var city=nearestCity(lat,lon,0.6);
    if(city){
      if(good) city.happiness=clamp((city.happiness||0.6)+0.01,0.05,1);
      else{
        city.happiness=clamp((city.happiness||0.6)-0.015,0.05,1);
        var tribe=(typeof tribes!=="undefined")?tribes[city.tribe]:null;
        if(tribe) tribe.veneration=clamp((tribe.veneration||0)+0.008,0,1);
      }
    }
  }
}

/* ---------- Enganches ---------- */
var _moralIncomeBase=(typeof faithIncomePerSecond==="function")?
  faithIncomePerSecond:null;
if(_moralIncomeBase){
  faithIncomePerSecond=function(){
    /* Última palabra sobre la fe sin pueblo: resonancia del
       ancla exacta, sin que tienda/Senda/balanza la inflen. */
    if(!(typeof isCreative==="function"&&isCreative())&&
       typeof faithAnchorResonanceOnly==="function"&&
       faithAnchorResonanceOnly())
      return anchorResonanceRate();
    return _moralIncomeBase()*moralFaithMult();
  };
}
var _moralInstantBase=(typeof applyInstant==="function")?applyInstant:null;
if(_moralInstantBase){
  applyInstant=function(tool,lat,lon){
    var before=faith;
    var out=_moralInstantBase(tool,lat,lon);
    /* Si el poder se reembolsó (sitio inválido), no hubo acto. */
    if(faith<before||(typeof isCreative==="function"&&isCreative()))
      moralInstantDeed(tool,lat,lon);
    return out;
  };
}
var _moralContBase=(typeof applyContinuous==="function")?applyContinuous:null;
if(_moralContBase){
  applyContinuous=function(tool,lat,lon,dt){
    var out=_moralContBase(tool,lat,lon,dt);
    if(moralOnHome()&&dt>0){
      var good=!!MORAL_GOOD[tool.id], evil=!!MORAL_EVIL[tool.id];
      if(good) moralPush(1.6*dt);
      else if(evil) moralPush(-1.6*dt);
      /* Actuar con pueblo se recompensa al momento: tu gente
         responde mientras pintas y te devuelve parte del coste
         (nunca todo: crear sigue costando, pero no es un peaje). */
      var pop=(typeof stats!=="undefined"&&stats)?stats.pop||0:0;
      if((good||evil)&&pop>0&&typeof gainFaith==="function"&&
         !(typeof isCreative==="function"&&isCreative())){
        var brush=(typeof brushPower!=="undefined"&&brushPower>0)?brushPower:1;
        gainFaith((tool.cost||0)*dt*brush*MORAL_PAINT_RETURN*
          clamp(0.55+pop/600,0.55,1));
      }
    }
    return out;
  };
}
var _moralPrayerBase=(typeof prayerResolve==="function")?prayerResolve:null;
if(_moralPrayerBase){
  prayerResolve=function(outcome){
    var had=!!(guideState&&guideState.prayers&&guideState.prayers.pending);
    var out=_moralPrayerBase(outcome);
    if(had&&moralOnHome()){
      if(outcome==="ayudada"){ moralPush(12); moralState().goodDeeds++; }
      else if(outcome==="rechazada") moralPush(-3);
      else moralPush(-1);
    }
    return out;
  };
}

/* ---------- Panel en Evolución: tu balanza, a la vista ---------- */
function moralRenderPanel(force){
  var box=document.getElementById("moralPanel");
  if(!box) return;
  var m=moralState();
  var mult=moralFaithMult();
  var noBelievers=typeof faithAnchorResonanceOnly==="function"&&
    faithAnchorResonanceOnly()&&
    !(typeof isCreative==="function"&&isCreative());
  var pace=(typeof faithIncomePerSecond==="function")?
    faithIncomePerSecond()*60:0;
  var sig=[Math.round(m.score),m.goodDeeds,m.evilDeeds,
    m.gratitudeFaith,m.fearFaith,noBelievers?1:0,
    noBelievers&&faith<ANCHOR_RESONANCE_CAP?1:0,
    Math.round(pace)].join("|");
  if(!force&&sig===_moralPanelSig) return;
  _moralPanelSig=sig;
  var pct=((m.score+100)/2).toFixed(1);
  var side=noBelievers?
    (faith<ANCHOR_RESONANCE_CAP?
      "sin población ni ciudades manda la resonancia del ancla de El Primero (hasta 90): moldea tu hogar unos minutos y crea tu pueblo para que la fe nazca de creyentes":
      "sin población ni ciudades la fe no sube sola por encima de 90: la resonancia del ancla ya está en su tope, crea tu pueblo"):
    m.score>=12?"tu pueblo reza agradecido":
    m.score<=-12?"tu pueblo obedece por miedo":
    "en equilibrio ya rindes bien; comprometerte con un lado rinde aún más";
  box.innerHTML=
    '<h3>Tu balanza: la fe se gana jugando</h3>'+
    '<p>Jugar rinde de forma justa: tu pueblo produce fe cada minuto y tus actos te '+
    'devuelven parte de lo que cuestan. Ser <strong>bueno</strong> (bendecir, sembrar, dar paz, '+
    'escuchar oraciones: gratitud del 22 % y del 45 % en oraciones) o <strong>malo</strong> '+
    '(plagas, meteoritos, guerra: tributo del 26 %) hace rendir aún más, y tu estilo se '+
    'recuerda sin tener que repetir actos caros. Los precios no cambian: si un día quieres '+
    'crear a lo grande ya, la <strong>Tienda del Umbral</strong> vende paquetes de fe como '+
    'acelerador, nunca como obligación.</p>'+
    '<div class="moral-head"><span class="moral-evil">Miedo</span>'+
    '<strong>'+moralLabel(m.score)+' · '+Math.round(m.score)+'</strong>'+
    '<span class="moral-good">Bondad</span></div>'+
    '<div class="moral-bar" role="img" aria-label="Balanza moral en '+
    Math.round(m.score)+' de -100 a 100: '+moralLabel(m.score)+'">'+
    '<span class="moral-marker" style="left:'+pct+'%"></span></div>'+
    '<p>Tu ritmo ahora: <strong>+'+Math.round(pace)+' de fe por minuto</strong> '+
    (noBelievers?'(resonancia del ancla) — ':
      '(balanza ×'+mult.toFixed(2).replace(".",",")+') — ')+side+'. '+
    'Actos buenos: <strong>'+m.goodDeeds+'</strong> (gratitud +' +
    m.gratitudeFaith+' fe) · actos de miedo: <strong>'+m.evilDeeds+
    '</strong> (tributo +'+m.fearFaith+' fe). '+
    'El miedo paga un poco más al momento, pero entristece a tus ciudades; '+
    'la bondad construye un pueblo feliz que reza más cada día.</p>';
}

var _moralTickGuideBase=(typeof tickGuide==="function")?tickGuide:null;
if(_moralTickGuideBase){
  tickGuide=function(dt){
    _moralTickGuideBase(dt);
    if(dt>0&&moralOnHome()){
      var m=moralState();
      if(m.score>0) m.score=Math.max(0,m.score-MORAL_DECAY*dt);
      else if(m.score<0) m.score=Math.min(0,m.score+MORAL_DECAY*dt);
    }
    if(typeof paneVisible==="function"&&paneVisible("evolucion"))
      moralRenderPanel(false);
  };
}
var _moralPanelTimer=setInterval(function(){
  if(typeof paneVisible==="function"&&paneVisible("evolucion"))
    moralRenderPanel(false);
},2400);
