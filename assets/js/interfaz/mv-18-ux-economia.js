/* ============================================================
 * Mundo Vivo 3D · 18 · UX calma, economía y monetización
 * ------------------------------------------------------------
 * Capa de experiencia y de economía del jugador. No toca la
 * simulación: se engancha a lo que ya existe.
 *
 * UX: retira el giro forzado a horizontal en celular vertical
 * (el toque vuelve a coordenadas normales), mueve el control
 * de velocidad al dock en vertical (zona del pulgar) y deja
 * la barra superior en marca · fe · esencia · sistema ·
 * opciones · nuevo. Guía y Reportes viven en el panel; si
 * Nara tiene algo nuevo, el botón del panel lleva un punto.
 *
 * ECONOMÍA (cuatro monedas, cada una con su trabajo):
 *   Fe        moneda blanda divina. Nace de la vida y de una
 *             población próspera; paga poderes e inversiones.
 *   Fondos    moneda de tu civilización (impuestos, comercio,
 *             minería). Paga expertos, copias y obras.
 *   Materiales se extraen en el espacio; construyen naves,
 *             escudos y estaciones.
 *   Esencia ◆ moneda premium del Umbral. Se gana jugando
 *             (encargos, capítulos y pase gratis) y, cuando el
 *             juego se publique en tiendas, también se podrá
 *             comprar. En esta versión no hay pagos reales:
 *             los paquetes se muestran como diseño con precio
 *             y el botón lo dice, sin fingir una compra.
 *
 * MONETIZACIÓN DE FE (pedida por el dueño, 2026-12-20, y
 * corregida por él el mismo día: jugar un rato debe enganchar
 * y dar ganas de comprar; ganar fe no puede ser injusto, y el
 * problema no eran los precios sino cómo se ganaba):
 *   · Los precios NO se tocan (herramientas ~50 % más caras que
 *     el diseño original, mv-06; paquetes igual que antes).
 *   · Ganar fe sí es justo (mv-25): ingreso base ×0,75 y hasta
 *     ×1,20 con compromiso, actos que devuelven 22-26 %, pintar
 *     que devuelve 15 %, oraciones que devuelven 45 % y ancla
 *     que rinde hasta 90 sin pueblo. Se progresa jugando.
 *   · La Tienda vende PAQUETES DE FE (Ofrenda menor/mayor,
 *     Cofre y Tesoro del Umbral) como ACELERADOR tentador para
 *     crear a lo grande ya, con Esencia ganada jugando y, al
 *     publicar, con dinero real (precio COP de diseño). Cada
 *     paquete dice a cuántos minutos de tu ritmo actual
 *     equivale: transparencia, no presión. La fe que no cabe
 *     queda como FE GUARDADA (faithBank) y rellena la reserva
 *     al gastar. Nunca obligatorio; en Creativo ∞ ni se vende.
 *   · Impulso sereno (×1,5 de ingreso, 15 min) y Triple
 *     Aurora (×3, 20 min) completan la vía de la fe.
 *
 * MONETIZACIÓN (ventajas reales, pedidas por el dueño):
 *   · Sin anuncios forzados y sin cajas sorpresa: siempre ves
 *     qué compras, cuánto cuesta y qué ventaja exacta te da.
 *   · La Esencia compra ventajas de verdad: reliquias
 *     permanentes por niveles (+fe, −coste de poderes,
 *     +investigación, +evolución, +fondos, +comida, +defensa,
 *     veneración), skins únicas de especie con bonificación
 *     propia, poderes instantáneos, artefactos únicos y cofres.
 *   · Las ventajas empujan tu civilización, pero no saltan las
 *     puertas de Inteligencia y Sabiduría: población, obras y
 *     dinero producido siguen mandando, así que nadie compra
 *     el espacio ni los autos voladores de golpe.
 *   · Pase del Umbral con vía gratis generosa y vía premium
 *     con skins y reliquias; se desbloquea con Esencia ganada
 *     o, al publicar, con dinero real.
 *   · Todo se puede conseguir sin pagar, jugando: encargos,
 *     capítulos y pase gratis dan la Esencia.
 *
 * El estado vive en guideState.uxEconomy, así que viaja en el
 * guardado descargable y en la instantánea de sesión.
 * Estilos: assets/css/game-ux.css · Mapa: README-arquitectura.md
 * ============================================================ */
(function(){
"use strict";

/* ---------- Vertical real: el toque deja de girar ---------- */
if(typeof forcedLandscapeQuery!=="undefined"){
  forcedLandscapeQuery={
    matches:false,
    addEventListener:function(){},
    addListener:function(){}
  };
}

/* ---------- Iconos propios (SVG, sin emoji) ---------- */
function svgIcon(path,fill){
  return '<svg viewBox="0 0 24 24" fill="'+(fill?"currentColor":"none")+
    '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '+
    'stroke-linejoin="round" aria-hidden="true">'+path+"</svg>";
}
var ICON={
  esencia:svgIcon('<path d="M12 3l5.5 6.2L12 21 6.5 9.2z"/><path d="M6.5 9.2h11M12 3L9.6 9.2 12 21l2.4-11.8z"/>'),
  fe:svgIcon('<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/>'),
  fondos:svgIcon('<circle cx="12" cy="12" r="8.4"/><path d="M12 7.2v9.6M9.4 9.4c.7-.8 1.6-1.2 2.6-1.2 1.5 0 2.6.9 2.6 2 0 2.9-5.2 1.6-5.2 4 0 1.1 1.1 2 2.6 2 1 0 1.9-.4 2.6-1.2"/>'),
  materiales:svgIcon('<path d="M4 20 9.5 8.5 13 13l2.5-3.5L20 20z"/><path d="M9.5 8.5 12 5l2.8 3.4"/>'),
  check:svgIcon('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  calma:svgIcon('<path d="M4 14c2.7 0 2.7-2 5.3-2S12 14 14.7 14s2.6-2 5.3-2"/><path d="M4 19c2.7 0 2.7-2 5.3-2S12 19 14.7 19s2.6-2 5.3-2"/>'),
  escudo:svgIcon('<path d="M12 3.5 19 6v6c0 4.4-2.9 7.2-7 8.5C7.9 19.2 5 16.4 5 12V6z"/><path d="m9 12 2.2 2.2L15.4 10"/>'),
  regalo:svgIcon('<rect x="4" y="10" width="16" height="4"/><path d="M6 14v7h12v-7M12 10v11M12 10a3 3 0 1 1 3-3c0 2-3 3-3 3zm0 0a3 3 0 1 0-3-3c0 2 3 3 3 3z"/>'),
  corona:svgIcon('<path d="M4 18h16M5 18 3.5 8l5.5 4L12 5l3 7 5.5-4L19 18z"/>'),
  libro:svgIcon('<path d="M5 4h13v16H5zM5 4v16M9 8h6M9 12h6"/>'),
  semilla:svgIcon('<path d="M12 21v-8"/><path d="M12 13C12 9 9 6 5 6c0 4 3 7 7 7zm0-3c0-4 3-6 7-6 0 4-3 6-7 6z"/>'),
  manos:svgIcon('<path d="M7 11V6.5a1.8 1.8 0 0 1 3.6 0V10m0-5.5v-1a1.8 1.8 0 0 1 3.6 0V10m0-4.5a1.8 1.8 0 0 1 3.6 0V14a7 7 0 0 1-7 7h-.6A7 7 0 0 1 4 14v-2.2A1.8 1.8 0 0 1 7 10.6z"/>'),
  corazon:svgIcon('<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/>'),
  ojo:svgIcon('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/>'),
  forja:svgIcon('<path d="M4 20h16M6 20v-5l6-3 6 3v5M12 12V5m-3 0h6"/>'),
  pacto:svgIcon('<path d="M8 12l3 3 5-6"/><circle cx="12" cy="12" r="9"/>'),
  arca:svgIcon('<path d="M4 17h16l-2.5 4h-11zM12 17V7m0 0 6 6H6z"/>'),
  puerta:svgIcon('<path d="M6 21V5a6 6 0 0 1 12 0v16M3 21h18"/><circle cx="15" cy="12" r="1" fill="currentColor"/>'),
  cofre:svgIcon('<path d="M4 10a8 5 0 0 1 16 0v2H4zM4 12h16v8H4zM10 12h4v4h-4z"/>'),
  piel:svgIcon('<circle cx="12" cy="7" r="3.4"/><path d="M5 21c.8-4 3.6-6 7-6s6.2 2 7 6"/>'),
  rayo:svgIcon('<path d="M13 2 5 13h5l-1 9 8-11h-5z"/>'),
  trigo:svgIcon('<path d="M12 22V10M12 10C12 7 10 5 7 5c0 3 2 5 5 5zm0 0c0-3 2-5 5-5 0 3-2 5-5 5zm0 6c0-3-2-5-5-5 0 3 2 5 5 5zm0 0c0-3 2-5 5-5 0 3-2 5-5 5z"/>')
};

/* ---------- Estado de la cartera ---------- */
function defaultUxEconomy(){
  return {
    esencia:40,            /* +60 del bono de tienda renovada = 100 al entrar */
    earned:40,spent:0,
    owned:{},              /* cosméticos, temas y skins comprados */
    theme:"aurora",
    aura:null,             /* aura equipada desde la tienda */
    reserveLvl:0,          /* +60 de reserva de fe por nivel, máx. 5 */
    boostUntil:0,          /* impulso de fe hasta esta hora */
    boostMult:1.5,         /* ×1,5 sereno o ×3 Triple Aurora */
    researchBoostUntil:0,  /* Mente Despierta: investigación ×2 */
    evoBoostUntil:0,       /* Mente Despierta: evolución ×2 */
    relics:{},             /* reliquias permanentes: id -> nivel */
    artifacts:{},          /* artefactos únicos ya comprados */
    skin:null,             /* skin de especie equipada (con ventaja) */
    preSkinDesign:null,    /* tu diseño anterior, para poder quitar la skin */
    shopV2Bonus:false,     /* bono único de la tienda renovada */
    passPremium:false,
    passClaimed:{},        /* "free-1" / "premium-1" … */
    questsClaimed:{},
    chaptersCredited:0,    /* capítulos ya pagados en Esencia */
    faithBank:0,           /* fe comprada que espera: rellena la reserva al gastar */
    faithBought:0          /* fe total conseguida en paquetes */
  };
}
var uxEco=defaultUxEconomy();
var lastGuideRef=null;

function chaptersDoneCount(){
  try{
    var done=guideState&&guideState.chapters&&guideState.chapters.done;
    return done?Object.keys(done).filter(function(k){return done[k];}).length:0;
  }catch(e){ return 0; }
}
function cloneUx(obj){
  try{ return JSON.parse(JSON.stringify(obj)); }catch(e){ return obj; }
}
function syncUxEconomy(){
  /* Si el guardado se importó o cambió de modo, adopta su cartera */
  if(typeof guideState!=="undefined"&&guideState&&guideState!==lastGuideRef){
    lastGuideRef=guideState;
    if(guideState.uxEconomy&&typeof guideState.uxEconomy==="object"&&
       guideState.uxEconomy!==uxEco){
      /* Fusiona sin retroceder: la cartera es del jugador, no de un
         modo; cambiar de universo o importar nunca te quita Esencia,
         reliquias, skins ni artefactos ya conseguidos. */
      var d=defaultUxEconomy(),saved=guideState.uxEconomy;
      Object.keys(d).forEach(function(k){ if(saved[k]===undefined) saved[k]=d[k]; });
      saved.esencia=Math.max(saved.esencia||0,uxEco.esencia||0);
      saved.earned=Math.max(saved.earned||0,uxEco.earned||0);
      saved.spent=Math.max(saved.spent||0,uxEco.spent||0);
      saved.reserveLvl=Math.max(saved.reserveLvl||0,uxEco.reserveLvl||0);
      saved.boostUntil=Math.max(saved.boostUntil||0,uxEco.boostUntil||0);
      saved.researchBoostUntil=Math.max(saved.researchBoostUntil||0,uxEco.researchBoostUntil||0);
      saved.evoBoostUntil=Math.max(saved.evoBoostUntil||0,uxEco.evoBoostUntil||0);
      saved.passPremium=!!(saved.passPremium||uxEco.passPremium);
      saved.shopV2Bonus=!!(saved.shopV2Bonus||uxEco.shopV2Bonus);
      saved.chaptersCredited=Math.max(saved.chaptersCredited||0,uxEco.chaptersCredited||0);
      saved.faithBank=Math.max(saved.faithBank||0,uxEco.faithBank||0);
      saved.faithBought=Math.max(saved.faithBought||0,uxEco.faithBought||0);
      ["owned","passClaimed","questsClaimed","artifacts"].forEach(function(k){
        saved[k]=saved[k]||{};
        Object.keys(uxEco[k]||{}).forEach(function(key){ saved[k][key]=uxEco[k][key]; });
      });
      saved.relics=saved.relics||{};
      Object.keys(uxEco.relics||{}).forEach(function(key){
        saved.relics[key]=Math.max(saved.relics[key]||0,uxEco.relics[key]||0);
      });
      if(!saved.skin&&uxEco.skin) saved.skin=uxEco.skin;
      uxEco=saved;
      applyTheme(); applyAura();
      /* Tu skin equipada te sigue a cada universo: se viste sobre
         el diseño de este modo y ese diseño queda guardado para
         cuando te la quites. */
      if(uxEco.skin&&typeof SKINS!=="undefined"&&guideState.custom&&
         guideState.custom._shopSkin!==uxEco.skin){
        var sk=skinById(uxEco.skin);
        if(sk){
          uxEco.preSkinDesign=cloneUx(guideState.custom);
          applySkinDesign(sk);
        }
      }
    }
  }
  if(typeof guideState!=="undefined"&&guideState) guideState.uxEconomy=uxEco;
  /* Bono único de la tienda renovada: 60 de Esencia para probar
     tu primera ventaja sin esperar. */
  if(!uxEco.shopV2Bonus){
    uxEco.shopV2Bonus=true;
    uxEco.esencia=(uxEco.esencia||0)+60;
    uxEco.earned=(uxEco.earned||0)+60;
  }
  return uxEco;
}
function saveUx(){ syncUxEconomy(); refreshWallet(); }

/* ---------- Ventajas activas: reliquias + skin + impulsos ---------- */
function relicLevel(id){
  var eco=syncUxEconomy();
  return (eco.relics&&eco.relics[id])||0;
}
function skinById(id){
  if(typeof SKINS==="undefined") return null;
  return SKINS.filter(function(s){ return s.id===id; })[0]||null;
}
function equippedSkin(){
  var eco=syncUxEconomy();
  return eco.skin?skinById(eco.skin):null;
}
function skinBonus(key){
  var sk=equippedSkin();
  return sk&&sk.bonus&&sk.bonus[key]?sk.bonus[key]:0;
}
function shopOnHome(){
  /* En un planeta ajeno solo observas: tus ventajas no interfieren
     en su evolución. En el sistema solar y en tu mundo sí mandan. */
  return !(typeof observerMode==="function"&&observerMode());
}
function faithIncomeMult(){
  if(!shopOnHome()) return 1;
  var eco=syncUxEconomy();
  var mult=1+relicLevel("corazon")*0.15+skinBonus("faith");
  if(Date.now()<eco.boostUntil) mult*=eco.boostMult||1.5;
  return mult;
}
function powerCostMult(){
  return shopOnHome()?1-relicLevel("manos")*0.07:1;
}
function researchMult(){
  if(!shopOnHome()) return 1;
  var eco=syncUxEconomy();
  var mult=1+relicLevel("biblioteca")*0.15+skinBonus("research");
  if(Date.now()<eco.researchBoostUntil) mult*=2;
  return mult;
}
function evoMult(){
  if(!shopOnHome()) return 1;
  var eco=syncUxEconomy();
  var mult=1+relicLevel("semilla")*0.18+skinBonus("evo");
  if(Date.now()<eco.evoBoostUntil) mult*=2;
  return mult;
}
function fundsMult(){
  return shopOnHome()?1+relicLevel("tesoro")*0.15+skinBonus("funds"):1;
}
function foodMult(){
  return shopOnHome()?1+relicLevel("abundancia")*0.12+skinBonus("food"):1;
}
function shopDefenseBonus(){
  return shopOnHome()?relicLevel("bastion")*20+skinBonus("defense"):0;
}
function activeBonusLines(){
  var lines=[];
  var fi=faithIncomeMult(),pc=powerCostMult(),rm=researchMult(),
      em=evoMult(),fm=fundsMult(),fo=foodMult(),def=shopDefenseBonus();
  if(fi>1.001) lines.push("Fe ×"+fi.toFixed(2).replace(".",","));
  if(pc<0.999) lines.push("Poderes −"+Math.round((1-pc)*100)+" % de fe");
  if(rm>1.001) lines.push("Investigación ×"+rm.toFixed(2).replace(".",","));
  if(em>1.001) lines.push("Evolución ×"+em.toFixed(2).replace(".",","));
  if(fm>1.001) lines.push("Fondos ×"+fm.toFixed(2).replace(".",","));
  if(fo>1.001) lines.push("Comida ×"+fo.toFixed(2).replace(".",","));
  if(def>0) lines.push("Defensa +"+def);
  var corona=relicLevel("corona");
  if(corona>0) lines.push("Corona del Rey Eterno nivel "+corona);
  var sk=equippedSkin();
  if(sk) lines.push("Skin: "+sk.name);
  return lines;
}

/* ---------- Enganches a la simulación: la ventaja se nota ---------- */
if(typeof maxFaith==="function"){
  var baseMaxFaith=maxFaith;
  maxFaith=function(){
    var v=baseMaxFaith();
    return v>=999999?v:v+syncUxEconomy().reserveLvl*60+skinBonus("maxFaith");
  };
}
if(typeof faithIncomePerSecond==="function"){
  var baseFaithIncome=faithIncomePerSecond;
  faithIncomePerSecond=function(){
    return baseFaithIncome()*faithIncomeMult();
  };
}
if(typeof powerFaithCost==="function"){
  var basePowerFaithCost=powerFaithCost;
  powerFaithCost=function(amount){
    return basePowerFaithCost(amount)*powerCostMult();
  };
}
if(typeof spendFaith==="function"){
  var baseSpendFaith=spendFaith;
  spendFaith=function(amount){
    /* 9999 es el aviso de «no tienes fe»: pasa sin descuento */
    if(amount>=9999) return baseSpendFaith(amount);
    return baseSpendFaith(powerFaithCost(amount));
  };
}
if(typeof researchBlessingMult==="function"){
  var baseResearchMult=researchBlessingMult;
  researchBlessingMult=function(){ return baseResearchMult()*researchMult(); };
}
if(typeof evoBlessingMult==="function"){
  var baseEvoMult=evoBlessingMult;
  evoBlessingMult=function(){ return baseEvoMult()*evoMult(); };
}
if(typeof cityFood==="function"){
  var baseCityFood=cityFood;
  cityFood=function(c){
    var v=baseCityFood(c)*foodMult();
    return v>1.4?1.4:v;
  };
}
if(typeof programFundsRate==="function"){
  var baseFundsRate=programFundsRate;
  programFundsRate=function(){
    var r=baseFundsRate();
    r.gross*=fundsMult();
    r.net=r.gross-r.upkeep;
    return r;
  };
}
if(typeof defensePower==="function"){
  var baseDefensePower=defensePower;
  defensePower=function(){ return baseDefensePower()+shopDefenseBonus(); };
}
if(typeof applySpeciesDesign==="function"){
  var baseApplySpeciesDesign=applySpeciesDesign;
  applySpeciesDesign=function(fromButton){
    var ok=baseApplySpeciesDesign(fromButton);
    /* Rediseñar tu especie a mano te quita la skin: manda tu diseño */
    if(ok&&syncUxEconomy().skin){
      uxEco.skin=null; uxEco.preSkinDesign=null; saveUx();
    }
    return ok;
  };
}
function grantEsencia(amount,reason){
  if(!(amount>0)) return;
  var eco=syncUxEconomy();
  eco.esencia+=amount; eco.earned+=amount;
  saveUx();
  if(reason&&typeof toast==="function")
    toast("+"+amount+" de Esencia ◆ · "+reason);
}
function spendEsencia(amount){
  var eco=syncUxEconomy();
  if(eco.esencia<amount){
    if(typeof toast==="function")
      toast("Te faltan "+(amount-eco.esencia)+" de Esencia. Los encargos y el pase gratis la dan jugando.");
    if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
    return false;
  }
  eco.esencia-=amount; eco.spent+=amount;
  saveUx();
  return true;
}
/* Cada capítulo completado paga Esencia, una sola vez */
function creditChapters(){
  var eco=syncUxEconomy(),done=chaptersDoneCount();
  if(done>eco.chaptersCredited){
    var fresh=done-eco.chaptersCredited;
    eco.chaptersCredited=done;
    grantEsencia(fresh*20,fresh===1?"capítulo completado":"capítulos completados");
  }
}

/* ---------- Catálogo ---------- */
var AURAS=[
  {id:"aura-menta",name:"Aura menta",color:"#7fd8be",price:30,
   desc:"Tu señal en el planeta, en verde agua sereno."},
  {id:"aura-cielo",name:"Aura cielo",color:"#8fc7e8",price:30,
   desc:"Azul de mañana despejada sobre tu gente."},
  {id:"aura-lavanda",name:"Aura lavanda",color:"#c9b8ec",price:45,
   desc:"El color del Umbral, en tu haz de luz."},
  {id:"aura-arena",name:"Aura arena",color:"#e6c584",price:45,
   desc:"Dorado suave, como la fe de tus altares."},
  {id:"aura-eclipse",name:"Aura eclipse",color:"#a78bfa",price:70,
   desc:"Violeta profundo con borde de corona: imposible no verte."},
  {id:"aura-supernova",name:"Aura supernova",color:"#fb7185",price:85,
   desc:"Rosa estelar de una estrella que renace. Tu firma en el cielo."}
];
var THEMES=[
  {id:"aurora",name:"Aurora calma",price:0,
   desc:"Noche de mar profundo y menta. El tema de la casa."},
  {id:"oceano",name:"Océano hondo",price:60,
   desc:"Azules profundos para sesiones nocturnas largas."},
  {id:"amanecer",name:"Amanecer",price:60,
   desc:"Ciruela y arena: el cielo justo antes del sol."},
  {id:"vacio",name:"Vacío violeta",price:90,
   desc:"El otro lado del Umbral: violeta, plata y silencio."},
  {id:"forja",name:"Forja carmesí",price:90,
   desc:"Brasa y cobre para quien gobierna un imperio en marcha."}
];
var RESERVE_PRICES=[50,85,135,195,280];
var BOOST_PRICE=25,ALIENTO_PRICE=20,PASS_PRICE=290;
var PACKS=[
  {amount:120,price:"$9.900",note:"Tu primera reliquia y un poder instantáneo."},
  {amount:320,price:"$24.900",note:"El favorito: una skin única y niveles de reliquia.",tag:"Más vendido"},
  {amount:800,price:"$59.900",note:"Pase premium, skin legendaria y cofres."},
  {amount:1800,price:"$119.900",note:"Para coleccionar reliquias hasta el nivel máximo.",tag:"Mejor valor"}
];

/* ---------- Paquetes de fe: la monetización de la fe ----------
   Precio en Esencia (se gana jugando) para esta versión y precio
   COP de diseño para tiendas. La fe comprada que no cabe en la
   reserva queda guardada (faithBank) y la rellena al gastar:
   nunca pagas por fe que se evapora. */
var FAITH_PACKS=[
  {id:"ofrenda-menor",name:"Ofrenda menor",amount:120,esencia:35,price:"$4.900",
   note:"Un empujón para fundar y bendecir a lo grande ya."},
  {id:"ofrenda-mayor",name:"Ofrenda mayor",amount:350,esencia:90,price:"$11.900",
   note:"Una ciudad, una inspiración y margen para crear sin pausa.",tag:"Más vendido"},
  {id:"cofre-fe",name:"Cofre de fe",amount:900,esencia:210,price:"$24.900",
   note:"Megaproyectos y grandes actos en una sola sesión."},
  {id:"tesoro-umbral",name:"Tesoro del Umbral",amount:2400,esencia:480,price:"$49.900",
   note:"Fe guardada para eras enteras de creación.",tag:"Mejor valor"}
];
function faithPackById(id){
  return FAITH_PACKS.filter(function(f){ return f.id===id; })[0]||null;
}
/* Tu ritmo real de fe por minuto jugando: la tienda lo muestra
   para que cada paquete se compare con jugar, sin presión. */
function faithPacePerMinute(){
  if(!shopOnHome()) return 0;
  if(typeof isCreative==="function"&&isCreative()) return 0;
  if(typeof faithIncomePerSecond!=="function") return 0;
  return faithIncomePerSecond()*60;
}
/* La fe guardada rellena tu reserva en cuanto gastas. Solo en tu
   mundo y fuera de Creativo (allí la fe ya es infinita). */
function fillFaithBank(){
  var eco=syncUxEconomy();
  if(!(eco.faithBank>0)||!shopOnHome()) return 0;
  if(typeof isCreative==="function"&&isCreative()) return 0;
  if(typeof faith==="undefined"||typeof maxFaith!=="function") return 0;
  var room=maxFaith()-faith;
  if(room<=0) return 0;
  var move=Math.min(eco.faithBank,room);
  eco.faithBank-=move;
  faith+=move;
  return move;
}

/* ---------- Reliquias permanentes: ventaja que nunca se gasta ---------- */
var RELICS=[
  {id:"corazon",name:"Corazón del Umbral",icon:"corazon",rarity:"Épica",max:5,
   prices:[55,85,125,180,250],
   desc:"Tu mundo te adora con más fuerza, para siempre.",
   effect:function(l){ return "+"+(l*15)+" % de ingreso de fe"; }},
  {id:"manos",name:"Manos del Creador",icon:"manos",rarity:"Épica",max:4,
   prices:[65,100,150,215],
   desc:"Crear cuesta menos: poderes y bendiciones rebajados en el botón.",
   effect:function(l){ return "−"+(l*7)+" % de coste de fe"; }},
  {id:"biblioteca",name:"Biblioteca Infinita",icon:"libro",rarity:"Épica",max:5,
   prices:[50,80,120,170,240],
   desc:"Tus sabios aprenden más rápido en cada era.",
   effect:function(l){ return "+"+(l*15)+" % de investigación"; }},
  {id:"semilla",name:"Semilla Primordial",icon:"semilla",rarity:"Rara",max:5,
   prices:[40,65,100,145,200],
   desc:"La vida se adapta y evoluciona con más prisa.",
   effect:function(l){ return "+"+(l*18)+" % de evolución"; }},
  {id:"tesoro",name:"Tesoro Viviente",icon:"fondos",rarity:"Épica",max:5,
   prices:[50,80,120,170,240],
   desc:"Impuestos, comercio y minería rinden más fondos.",
   effect:function(l){ return "+"+(l*15)+" % de fondos"; }},
  {id:"abundancia",name:"Cuerno de la Abundancia",icon:"trigo",rarity:"Rara",max:5,
   prices:[45,70,105,150,210],
   desc:"Cosechas y pesca generosas: ciudades que crecen sin hambre.",
   effect:function(l){ return "+"+(l*12)+" % de comida urbana"; }},
  {id:"bastion",name:"Bastión del Umbral",icon:"escudo",rarity:"Épica",max:5,
   prices:[55,85,125,175,240],
   desc:"Defensa planetaria permanente y escudo que se repara solo.",
   effect:function(l){ return "+"+(l*20)+" de defensa planetaria"; }},
  {id:"corona",name:"Corona del Rey Eterno",icon:"corona",rarity:"Legendaria",max:4,
   prices:[70,110,160,230],
   desc:"Te reconocen antes, te adoran más y las ofrendas te sacian: tu hambre y tu sed pesan cada vez menos.",
   effect:function(l){ return "Veneración acelerada · hambre y sed máx. "+(70-l*10)+" %"; }}
];
function relicById(id){
  return RELICS.filter(function(r){ return r.id===id; })[0]||null;
}

/* ---------- Skins únicas de especie: se ven y dan ventaja ---------- */
var SKINS=[
  {id:"skin-bosque",name:"Bosque Ancestral",rarity:"Rara",price:110,
   bonusText:"+25 % evolución · +10 % comida",
   bonus:{evo:0.25,food:0.10},
   desc:"Plumas de dosel y alas de hoja: tu gente nace del bosque y lo cuida.",
   design:{form:"aviar",skin:"#d9e8c8",hair:"#2f6b3a",accent:"#7fd8be",cloth:"#3e7d4e",
     height:0.96,build:0.78,ears:0.5,crest:0.58,tail:0.55,wings:true,glow:false,
     pattern:"plumas",temperament:"curioso",climate:0.55,
     traits:{intel:0,social:1,curiosity:1,strength:0,speed:1,fertility:0,resilience:0},
     abilities:["raices","tormentas"]}},
  {id:"skin-marea",name:"Marea Profunda",rarity:"Épica",price:140,
   bonusText:"+25 % comida · +5 % fe",
   bonus:{food:0.25,faith:0.05},
   desc:"Piel de marea luminosa y cola nadadora: el océano alimenta a tu pueblo.",
   design:{form:"acuatico",skin:"#6fc7c2",hair:"#0b3556",accent:"#8ecbff",cloth:"#0a7a8c",
     height:1.02,build:0.9,ears:0.62,crest:0.38,tail:1,wings:false,glow:true,
     pattern:"mareas",temperament:"festivo",climate:0.58,
     traits:{intel:0,social:1,curiosity:0,strength:0,speed:0,fertility:1,resilience:1},
     abilities:["coral","empatia"]}},
  {id:"skin-forja",name:"Forja Carmesí",rarity:"Épica",price:150,
   bonusText:"+45 defensa · +10 % fondos",
   bonus:{defense:45,funds:0.10},
   desc:"Escamas de brasa y cresta de guerra: nadie toca tu mundo sin pensarlo.",
   design:{form:"reptiliano",skin:"#b8563a",hair:"#3a1408",accent:"#ffb02e",cloth:"#6e2413",
     height:1.06,build:1.2,ears:0.18,crest:0.86,tail:0.92,wings:false,glow:false,
     pattern:"escamas",temperament:"valiente",climate:0.78,
     traits:{intel:0,social:0,curiosity:0,strength:2,speed:0,fertility:0,resilience:1},
     abilities:["valentia","artesanos"]}},
  {id:"skin-alba",name:"Alba Dorada",rarity:"Legendaria",price:180,
   bonusText:"+20 % fe · +50 de fe máxima",
   bonus:{faith:0.20,maxFaith:50},
   desc:"Alas de amanecer y oro en la piel: tu pueblo te ve como el sol que vuelve.",
   design:{form:"humanoide",skin:"#f2c894",hair:"#fff3c4",accent:"#ffd166",cloth:"#fff7e0",
     height:1.05,build:0.95,ears:0.45,crest:0.65,tail:0,wings:true,glow:false,
     pattern:"luminoso",temperament:"festivo",climate:0.5,
     traits:{intel:1,social:1,curiosity:0,strength:0,speed:0,fertility:1,resilience:0},
     abilities:["coral","empatia"]}},
  {id:"skin-vacio",name:"Vacío Violeta",rarity:"Legendaria",price:210,
   bonusText:"+20 % investigación · +10 % evolución",
   bonus:{research:0.20,evo:0.10},
   desc:"Hijos del otro lado del Umbral: ojos de galaxia y mente que no duerme.",
   design:{form:"alienigena",skin:"#b9a7e8",hair:"#241243",accent:"#c77dff",cloth:"#3b2a6e",
     height:1.18,build:0.78,ears:0.72,crest:0.42,tail:0.25,wings:true,glow:true,
     pattern:"luminoso",temperament:"sabio",climate:0.42,
     traits:{intel:2,social:0,curiosity:1,strength:0,speed:0,fertility:0,resilience:0},
     abilities:["memoria"]}},
  {id:"skin-cristal",name:"Cristal del Umbral",rarity:"Legendaria",price:230,
   bonusText:"+20 % fondos · +10 % fe · +10 % investigación",
   bonus:{funds:0.20,faith:0.10,research:0.10},
   desc:"Piel mineral que guarda luz y canta con el viento: riqueza y saber en un cuerpo.",
   design:{form:"cristalino",skin:"#b8c8ff",hair:"#e8f2ff",accent:"#8ecbff",cloth:"#6a5acd",
     height:1.1,build:0.86,ears:0.3,crest:0.95,tail:0.12,wings:false,glow:true,
     pattern:"cristal",temperament:"estoico",climate:0.34,
     traits:{intel:1,social:0,curiosity:0,strength:0,speed:0,fertility:0,resilience:2},
     abilities:["memoria","artesanos"]}}
];
function applySkinDesign(skin){
  if(typeof guideState==="undefined"||!guideState) return;
  if(typeof ensureGuideState==="function") ensureGuideState();
  var design=cloneUx(skin.design);
  design.name=(guideState.custom&&guideState.custom.name)||"Habitantes del Alba";
  design.applied=true;
  design.appliedYear=(typeof yearFloat!=="undefined")?Math.floor(yearFloat)+1:null;
  design._shopSkin=skin.id;
  guideState.custom=cloneUx(design);
  guideState.customDraft=cloneUx(design);
  if(typeof applySpeciesDesignToDNA==="function") applySpeciesDesignToDNA(design);
  if(typeof humans!=="undefined"&&typeof individualTraitsFromDesign==="function"){
    humans.forEach(function(hu){
      hu.traits=individualTraitsFromDesign(design,null);
      if(hu.isFirst&&guideState.firstDesign) hu.traits.accent=guideState.firstDesign.aura;
    });
  }
  if(typeof animals!=="undefined"&&typeof individualTraitsFromDesign==="function"){
    animals.forEach(function(a){ a.traits=individualTraitsFromDesign(design,null); });
  }
  if(typeof buildingsDirty!=="undefined") buildingsDirty=true;
  if(typeof textureDirty!=="undefined") textureDirty=true;
  if(typeof guideDirty!=="undefined") guideDirty=true;
}
function equipSkin(skin){
  var eco=syncUxEconomy();
  if(!eco.skin&&typeof guideState!=="undefined"&&guideState&&guideState.custom)
    eco.preSkinDesign=cloneUx(guideState.custom);
  eco.skin=skin.id;
  applySkinDesign(skin);
  saveUx();
}
function unequipSkin(){
  var eco=syncUxEconomy();
  var back=eco.preSkinDesign;
  eco.skin=null; eco.preSkinDesign=null;
  if(back&&typeof guideState!=="undefined"&&guideState){
    delete back._shopSkin;
    guideState.custom=cloneUx(back);
    guideState.customDraft=cloneUx(back);
    if(typeof applySpeciesDesignToDNA==="function") applySpeciesDesignToDNA(back);
    if(typeof humans!=="undefined"&&typeof individualTraitsFromDesign==="function"){
      humans.forEach(function(hu){
        hu.traits=individualTraitsFromDesign(back,null);
        if(hu.isFirst&&guideState.firstDesign) hu.traits.accent=guideState.firstDesign.aura;
      });
    }
    if(typeof animals!=="undefined"&&typeof individualTraitsFromDesign==="function"){
      animals.forEach(function(a){ a.traits=individualTraitsFromDesign(back,null); });
    }
    if(typeof buildingsDirty!=="undefined") buildingsDirty=true;
    if(typeof guideDirty!=="undefined") guideDirty=true;
  }
  saveUx();
}

/* ---------- Poderes instantáneos: ventaja en el momento justo ---------- */
function shopCities(){ return (typeof cities!=="undefined")?cities:[]; }
function shopTribes(){ return (typeof tribes!=="undefined")?tribes:[]; }
function clampUx(v,a,b){ return v<a?a:v>b?b:v; }
function refreshWorldUi(){
  try{ if(typeof updateHud==="function") updateHud(); }catch(e){}
  try{ if(typeof renderTools==="function") renderTools(); }catch(e){}
  try{ if(typeof renderNations==="function") renderNations(); }catch(e){}
  try{ if(typeof renderFaithEconomy==="function") renderFaithEconomy(true); }catch(e){}
  try{ if(typeof renderDivineProgram==="function") renderDivineProgram(true); }catch(e){}
  try{ if(typeof renderGuide==="function") renderGuide(true); }catch(e){}
}
function pushCitiesTech(amount){
  shopCities().forEach(function(c){
    c.tech=clampUx(c.tech+amount,0,100);
    if(typeof wisdomGateCity==="function") wisdomGateCity(c);
  });
  if(typeof buildingsDirty!=="undefined") buildingsDirty=true;
}
var CONSUMABLES=[
  {id:"banquete-rey",name:"Banquete del Rey Eterno",icon:"corona",rarity:"Rara",price:25,
   desc:"Ofrendas dignas de ti: hambre y sed a cero, energía llena y +60 de fe.",
   can:function(){ return typeof firstEntity==="function"&&!!firstEntity(); },
   reason:"Entra a tu planeta primero",
   apply:function(){
     var f=firstEntity();
     f.hunger=0; f.thirst=0; f.energy=100;
     if(typeof gainFaith==="function") gainFaith(60);
     return "Comes y bebes como Rey eterno: hambre y sed a cero";
   }},
  {id:"aliento-mayor",name:"Aliento Mayor",icon:"fe",rarity:"Rara",price:40,
   desc:"Llena tu fe hasta el máximo al instante, sin esperar a tu pueblo.",
   can:function(){ return typeof faith!=="undefined"&&typeof maxFaith==="function"&&faith<maxFaith()-1; },
   reason:"Tu fe ya está llena",
   apply:function(){
     var falta=maxFaith()-faith;
     if(typeof gainFaith==="function") gainFaith(falta);
     return "Fe llena: +"+Math.round(falta)+" de fe";
   }},
  {id:"semillas-alba",name:"Semillas del Alba",icon:"trigo",rarity:"Épica",price:55,
   desc:"Todas tus ciudades: comida llena, +300 de reservas, +12 % felicidad y +4 % población.",
   can:function(){ return shopCities().length>0; },
   reason:"Funda una ciudad primero",
   apply:function(){
     shopCities().forEach(function(c){
       c.food=1.3; c.stores=(c.stores||0)+300;
       c.happiness=clampUx(c.happiness+0.12,0.1,1);
       c.pop=clampUx(c.pop*1.04,0,60000);
     });
     return "Graneros llenos en "+shopCities().length+" ciudades";
   }},
  {id:"mente-despierta",name:"Mente Despierta",icon:"libro",rarity:"Épica",price:60,
   desc:"Investigación y evolución ×2 durante 20 minutos, y +1,5 de tecnología en cada ciudad.",
   can:function(){ return shopCities().length>0||(typeof lifeStarted!=="undefined"&&lifeStarted); },
   reason:"Siembra vida primero",
   apply:function(){
     var eco=syncUxEconomy(),until=Date.now()+20*60*1000;
     eco.researchBoostUntil=Math.max(eco.researchBoostUntil||0,until);
     eco.evoBoostUntil=Math.max(eco.evoBoostUntil||0,until);
     pushCitiesTech(1.5);
     return "Mente Despierta: ciencia y evolución ×2 por 20 minutos";
   }},
  {id:"triple-aurora",name:"Triple Aurora",icon:"rayo",rarity:"Épica",price:65,
   desc:"Ingreso de fe ×3 durante 20 minutos. El momento de crear sin mirar el contador.",
   can:function(){ return true; },
   apply:function(){
     var eco=syncUxEconomy();
     eco.boostMult=3;
     eco.boostUntil=Math.max(eco.boostUntil||0,Date.now()+20*60*1000);
     return "Triple Aurora activa: fe ×3 por 20 minutos";
   }},
  {id:"edicto-prosperidad",name:"Edicto de Prosperidad",icon:"fondos",rarity:"Épica",price:70,
   desc:"Fondos al instante, tesoros nacionales llenos y dinero producido que empuja las puertas de sabiduría.",
   can:function(){ return shopCities().length>0; },
   reason:"Funda una ciudad primero",
   apply:function(){
     var pop=(typeof stats!=="undefined")?stats.pop:0;
     var fondos=Math.round(clampUx(500+pop*0.03,500,2500));
     var prog=(typeof ensureProgram==="function")?ensureProgram():null;
     if(prog){ prog.funds=(prog.funds||0)+fondos; prog.totalFunds=(prog.totalFunds||0)+fondos; }
     shopTribes().forEach(function(t){
       if(!t||t.id===undefined) return;
       t.treasury=(t.treasury||0)+450;
       t.incomeTotal=(t.incomeTotal||0)+1400;
       t.prosperity=clampUx((t.prosperity||0.5)+0.08,0.03,1);
     });
     shopCities().forEach(function(c){ c.happiness=clampUx(c.happiness+0.06,0.1,1); });
     return "Edicto firmado: +"+fondos+" fondos y tesoros llenos";
   }},
  {id:"calma-planetaria",name:"Calma Planetaria",icon:"calma",rarity:"Épica",price:75,
   desc:"Apaga todos los incendios, disipa las tormentas y repara tus ciudades: +15 % infraestructura y felicidad.",
   can:function(){ return shopCities().length>0; },
   reason:"Funda una ciudad primero",
   apply:function(){
     if(typeof fires!=="undefined") fires.length=0;
     if(typeof storms!=="undefined") storms.length=0;
     shopCities().forEach(function(c){
       c.infra=clampUx((c.infra||0.55)+0.15,0,1);
       c.happiness=clampUx(c.happiness+0.15,0.1,1);
       c.food=clampUx(c.food+0.2,0,1.4);
     });
     if(typeof textureDirty!=="undefined") textureDirty=true;
     return "Calma planetaria: sin fuego, sin tormentas, ciudades reparadas";
   }},
  {id:"revelacion",name:"Revelación",icon:"ojo",rarity:"Legendaria",price:80,
   desc:"Te muestras tal como eres: +20 % de veneración en todas las naciones, altares más cerca y +120 de fe.",
   can:function(){ return shopCities().length>0; },
   reason:"Funda una ciudad primero",
   apply:function(){
     shopTribes().forEach(function(t){
       if(!t) return;
       t.veneration=clampUx((t.veneration||0)+0.20,0,1);
       t.stability=clampUx((t.stability||0.7)+0.06,0.03,1);
     });
     shopCities().forEach(function(c){ c.happiness=clampUx(c.happiness+0.08,0.1,1); });
     if(typeof gainFaith==="function") gainFaith(120);
     return "Revelación: tu pueblo te reconoce y te adora más";
   }},
  {id:"cofre-espacial",name:"Cofre Espacial",icon:"materiales",rarity:"Épica",price:85,
   desc:"+180 materiales, +120 datos de observación y +500 fondos para tu programa espacial.",
   can:function(){ return shopCities().length>0&&(typeof ensureProgram==="function")&&!!ensureProgram(); },
   reason:"Funda una ciudad primero",
   apply:function(){
     var prog=ensureProgram();
     prog.materials=(prog.materials||0)+180;
     prog.data=(prog.data||0)+120;
     prog.funds=(prog.funds||0)+500;
     return "Cofre espacial abierto: materiales, datos y fondos";
   }},
  {id:"archivo-umbral",name:"Archivo del Umbral",icon:"puerta",rarity:"Legendaria",price:95,
   desc:"Sabiduría cultural +6 %, dinero producido histórico y +2 de tecnología: las puertas se abren si tu nación ya cumple lo demás.",
   can:function(){ return shopCities().length>0; },
   reason:"Funda una ciudad primero",
   apply:function(){
     var tech=(typeof stats!=="undefined")?stats.maxTech:0;
     shopTribes().forEach(function(t){
       if(!t) return;
       if(t.culture) t.culture.wisdom=clampUx((t.culture.wisdom||0.5)+0.06,0.05,1);
       t.incomeTotal=(t.incomeTotal||0)+Math.round(2000+tech*35);
     });
     pushCitiesTech(2);
     return "Archivo del Umbral: tu nación recuerda lo que aún no vivió";
   }}
];
function consumableById(id){
  return CONSUMABLES.filter(function(c){ return c.id===id; })[0]||null;
}

/* ---------- Artefactos únicos: uno por partida, para siempre ---------- */
var ARTIFACTS=[
  {id:"arca-especies",name:"Arca de las Especies",icon:"arca",rarity:"Épica",price:170,
   desc:"Tus seres y animales recuperan energía y calman hambre y sed sin parar. Para siempre.",
   can:function(){ return typeof lifeStarted!=="undefined"&&lifeStarted; },
   reason:"Siembra vida primero",
   apply:function(){ return "Arca de las Especies: tu vida se sostiene sola"; }},
  {id:"ojo-umbral",name:"Ojo del Umbral",icon:"ojo",rarity:"Legendaria",price:180,
   desc:"Observatorio +2, laboratorios +1, +150 datos al instante y datos que llegan solos para siempre.",
   can:function(){ return shopCities().length>0&&(typeof ensureProgram==="function")&&!!ensureProgram(); },
   reason:"Funda una ciudad primero",
   apply:function(){
     var prog=ensureProgram();
     prog.telescope=(prog.telescope||0)+2;
     prog.labs=(prog.labs||0)+1;
     prog.data=(prog.data||0)+150;
     return "Ojo del Umbral abierto: ves más lejos que nadie";
   }},
  {id:"pacto-naciones",name:"Pacto de las Naciones",icon:"pacto",rarity:"Legendaria",price:190,
   desc:"Fin de todas las guerras de tu planeta, relaciones +35 y estabilidad y felicidad en alza.",
   can:function(){ return shopCities().length>=2; },
   reason:"Necesitas 2 ciudades",
   apply:function(){
     shopTribes().forEach(function(t){
       if(!t) return;
       t.atWar=[];
       t.stability=clampUx((t.stability||0.7)+0.15,0.03,1);
     });
     if(typeof relations!=="undefined"){
       Object.keys(relations).forEach(function(k){
         relations[k]=clampUx(relations[k]+35,-100,100);
       });
     }
     shopCities().forEach(function(c){ c.happiness=clampUx(c.happiness+0.12,0.1,1); });
     return "Pacto de las Naciones: paz en todo tu planeta";
   }},
  {id:"forja-orbital",name:"Forja Orbital",icon:"forja",rarity:"Legendaria",price:220,
   desc:"+260 materiales, integridad al 100 %, ciudades más preparadas y construcción orbital permanente ×1,35. No crea estaciones, naves, escudos ni plataformas de la nada: tus ingenieros aún deben construirlos.",
   can:function(){ return shopCities().length>0&&(typeof ensureProgram==="function")&&!!ensureProgram(); },
   reason:"Funda una ciudad primero",
   apply:function(){
     var prog=ensureProgram();
     prog.orbitalForge=true;
     prog.materials=(prog.materials||0)+260;
     prog.integrity=100;
     if(typeof boostCityDefense==="function") boostCityDefense(3);
     return "Forja Orbital en marcha: tus obras orbitales avanzan ×1,35";
   }},
  {id:"puerta-menor",name:"Puerta Menor del Umbral",icon:"puerta",rarity:"Legendaria",price:260,
   desc:"+18 % de progreso en tu megaproyecto actual (Tipo I, II o III), sin gastar fe.",
   can:function(){
     return shopCities().length>0&&typeof ensureFaithEconomy==="function"&&
       ensureFaithEconomy().megaStage<3;
   },
   reason:"Necesitas una ciudad y un megaproyecto en marcha",
   apply:function(){
     var ecoF=ensureFaithEconomy(),stage=ecoF.megaStage;
     var project=(typeof MEGA_PROJECTS!=="undefined")?MEGA_PROJECTS[stage]:null;
     if(!project) return "Puerta Menor abierta";
     var add=Math.round(clampUx(project.cost*0.18,150,900));
     ecoF.mega[stage]=Math.min(project.cost-1,(ecoF.mega[stage]||0)+add);
     return "Puerta Menor: "+project.name+" avanza +"+add+" sin gastar fe";
   }}
];
function artifactById(id){
  return ARTIFACTS.filter(function(a){ return a.id===id; })[0]||null;
}

/* ---------- Cofres: lo mejor junto, más barato que por separado ---------- */
var BUNDLES=[
  {id:"cofre-despertar",name:"Cofre del Despertar",icon:"cofre",rarity:"Épica",price:150,
   value:215,desc:"Skin Bosque Ancestral + Triple Aurora + Aliento Mayor.",
   can:function(){ return !syncUxEconomy().owned["skin-bosque"]; },
   reason:"Ya tienes la skin del cofre",
   apply:function(){
     var eco=syncUxEconomy();
     eco.owned["skin-bosque"]=true;
     equipSkin(skinById("skin-bosque"));
     consumableById("triple-aurora").apply();
     consumableById("aliento-mayor").apply();
     return "Cofre del Despertar: skin equipada y fe a raudales";
   }},
  {id:"cofre-civilizacion",name:"Cofre de la Civilización",icon:"cofre",rarity:"Legendaria",price:170,
   value:240,desc:"Semillas del Alba + Edicto de Prosperidad + Archivo del Umbral.",
   can:function(){ return shopCities().length>0; },
   reason:"Funda una ciudad primero",
   apply:function(){
     consumableById("semillas-alba").apply();
     consumableById("edicto-prosperidad").apply();
     consumableById("archivo-umbral").apply();
     return "Cofre de la Civilización: comida, dinero y sabiduría";
   }},
  {id:"cofre-rey",name:"Cofre del Rey Eterno",icon:"corona",rarity:"Legendaria",price:190,
   value:280,desc:"Corona del Rey Eterno +1 nivel, Revelación, Banquete y Aura eclipse equipada.",
   can:function(){
     return shopCities().length>0&&relicLevel("corona")<4&&
       typeof firstEntity==="function"&&!!firstEntity();
   },
   reason:"Necesitas ciudad, estar en tu planeta y Corona sin máximo",
   apply:function(){
     var eco=syncUxEconomy();
     eco.relics.corona=relicLevel("corona")+1;
     eco.owned["aura-eclipse"]=true;
     var aura=AURAS.filter(function(a){ return a.id==="aura-eclipse"; })[0];
     if(aura){ eco.aura=aura.color; applyAura(); }
     consumableById("revelacion").apply();
     consumableById("banquete-rey").apply();
     return "Cofre del Rey Eterno: corona, adoración y aura de eclipse";
   }}
];
function bundleById(id){
  return BUNDLES.filter(function(b){ return b.id===id; })[0]||null;
}
var QUESTS=[
  {id:"vida",name:"Primera vida",reward:15,target:1,
   desc:"Siembra vida en tu planeta y deja que despierte.",
   value:function(){ return (typeof lifeStarted!=="undefined"&&lifeStarted)?1:0; }},
  {id:"animales",name:"Un mundo que se mueve",reward:15,target:12,
   desc:"Ten 12 animales vivos a la vez.",
   value:function(){ return typeof animals!=="undefined"?animals.length:0; }},
  {id:"tribu",name:"Primeras voces",reward:20,target:50,
   desc:"Alcanza 50 habitantes entre tribus y ciudades.",
   value:function(){ return typeof stats!=="undefined"?Math.floor(stats.pop):0; }},
  {id:"ciudad",name:"Primera ciudad",reward:25,target:1,
   desc:"Funda tu primera ciudad y mira cómo se organiza sola.",
   value:function(){ return typeof cities!=="undefined"?cities.length:0; }},
  {id:"pop500",name:"Un pueblo que crece",reward:30,target:500,
   desc:"Alcanza 500 habitantes.",
   value:function(){ return typeof stats!=="undefined"?Math.floor(stats.pop):0; }},
  {id:"ciudades3",name:"Tres hogares",reward:35,target:3,
   desc:"Ten 3 ciudades vivas en tu planeta.",
   value:function(){ return typeof cities!=="undefined"?cities.length:0; }},
  {id:"tech25",name:"Sabiduría en marcha",reward:35,target:25,
   desc:"Lleva tu civilización a tecnología 25, puerta a puerta.",
   value:function(){ return typeof stats!=="undefined"?Math.floor(stats.maxTech):0; }},
  {id:"pop5000",name:"Una nación de verdad",reward:45,target:5000,
   desc:"Alcanza 5.000 habitantes.",
   value:function(){ return typeof stats!=="undefined"?Math.floor(stats.pop):0; }},
  {id:"tech55",name:"Mirando las estrellas",reward:50,target:55,
   desc:"Tecnología 55: tu gente ya puede observar otros mundos.",
   value:function(){ return typeof stats!=="undefined"?Math.floor(stats.maxTech):0; }},
  {id:"ciudades6",name:"Seis hogares",reward:55,target:6,
   desc:"Ten 6 ciudades vivas: una civilización de verdad.",
   value:function(){ return typeof cities!=="undefined"?cities.length:0; }},
  {id:"pop20000",name:"Un mundo poblado",reward:60,target:20000,
   desc:"Alcanza 20.000 habitantes.",
   value:function(){ return typeof stats!=="undefined"?Math.floor(stats.pop):0; }},
  {id:"tech75",name:"Era de las máquinas",reward:60,target:75,
   desc:"Tecnología 75: electricidad, fábricas y redes.",
   value:function(){ return typeof stats!=="undefined"?Math.floor(stats.maxTech):0; }},
  {id:"tech90",name:"Puerta del espacio",reward:80,target:90,
   desc:"Tecnología 90: cohetes y satélites, ganados puerta a puerta.",
   value:function(){ return typeof stats!=="undefined"?Math.floor(stats.maxTech):0; }}
];
var PASS_TIERS=[
  {name:"Despierta el planeta",desc:"Siembra la primera vida.",
   done:function(){ return typeof lifeStarted!=="undefined"&&lifeStarted; },
   free:{esencia:15},premium:{esencia:40}},
  {name:"Primera ciudad",desc:"Funda una ciudad en tu mundo.",
   done:function(){ return typeof cities!=="undefined"&&cities.length>=1; },
   free:{fe:90},premium:{esencia:35,consumable:"semillas-alba"}},
  {name:"500 habitantes",desc:"Tu civilización ya se sostiene sola.",
   done:function(){ return typeof stats!=="undefined"&&stats.pop>=500; },
   free:{esencia:25},premium:{skin:"skin-bosque"}},
  {name:"Tecnología 25",desc:"La rama de Sabiduría avanza puerta a puerta.",
   done:function(){ return typeof stats!=="undefined"&&stats.maxTech>=25; },
   free:{fe:220},premium:{relic:"biblioteca"}},
  {name:"5.000 habitantes",desc:"Naciones, familias y oficios en marcha.",
   done:function(){ return typeof stats!=="undefined"&&stats.pop>=5000; },
   free:{esencia:40},premium:{theme:"amanecer",relic:"tesoro"}},
  {name:"Tecnología 55",desc:"Observar otros mundos ya es posible.",
   done:function(){ return typeof stats!=="undefined"&&stats.maxTech>=55; },
   free:{esencia:60},premium:{esencia:70,consumable:"archivo-umbral"}},
  {name:"20.000 habitantes",desc:"Tu mundo ya es una civilización mayor.",
   done:function(){ return typeof stats!=="undefined"&&stats.pop>=20000; },
   free:{esencia:70},premium:{skin:"skin-vacio"}},
  {name:"Tecnología 90",desc:"Cohetes y satélites, ganados sin atajos.",
   done:function(){ return typeof stats!=="undefined"&&stats.maxTech>=90; },
   free:{esencia:100},premium:{relic:"corazon",esencia:80}}
];

/* ---------- Aplicar cosméticos ---------- */
function applyTheme(){
  document.documentElement.setAttribute("data-mv-theme",syncUxEconomy().theme||"aurora");
}
function applyAura(){
  var eco=syncUxEconomy();
  if(!eco.aura) return;
  try{
    if(typeof guideState!=="undefined"&&guideState&&guideState.firstDesign)
      guideState.firstDesign.aura=eco.aura;
    var stageEl=document.getElementById("stage");
    if(stageEl) stageEl.style.setProperty("--first-aura",eco.aura);
  }catch(e){}
}

/* ---------- Cartera en la barra superior ---------- */
var walletBtn=null;
function refreshWallet(){
  if(!walletBtn) return;
  var eco=syncUxEconomy();
  var amount=walletBtn.querySelector(".mv-wallet-amount");
  if(amount) amount.textContent=eco.esencia;
  walletBtn.setAttribute("aria-label",
    "Tienda del Umbral. Tienes "+eco.esencia+" de Esencia");
  walletBtn.classList.toggle("has-reward",hasClaimable());
}
function hasClaimable(){
  var eco=syncUxEconomy();
  for(var i=0;i<QUESTS.length;i++){
    var q=QUESTS[i];
    if(!eco.questsClaimed[q.id]&&q.value()>=q.target) return true;
  }
  for(var t=0;t<PASS_TIERS.length;t++){
    if(!PASS_TIERS[t].done()) continue;
    if(!eco.passClaimed["free-"+t]) return true;
    if(eco.passPremium&&!eco.passClaimed["premium-"+t]) return true;
  }
  return false;
}
function buildWallet(){
  var statsEl=document.querySelector(".top-stats");
  if(!statsEl||document.getElementById("mvWallet")) return;
  walletBtn=document.createElement("button");
  walletBtn.type="button";
  walletBtn.id="mvWallet";
  walletBtn.className="mv-wallet";
  walletBtn.title="Tienda del Umbral: Esencia, pase y encargos (T)";
  walletBtn.innerHTML=ICON.esencia+
    '<span class="mv-wallet-amount">40</span>'+
    '<span class="mv-wallet-plus" aria-hidden="true">+</span>'+
    '<span class="mv-dot" aria-hidden="true"></span>';
  walletBtn.addEventListener("click",function(){ openShop("tienda"); });
  statsEl.appendChild(walletBtn);
  /* Acceso también desde el inicio, junto a las utilidades */
  var utils=document.querySelector(".overlay-utilities");
  if(utils&&!document.getElementById("overlayShopBtn")){
    var b=document.createElement("button");
    b.type="button"; b.className="ghost-btn"; b.id="overlayShopBtn";
    b.innerHTML=ICON.esencia+"<span>Tienda</span>";
    b.setAttribute("aria-label","Tienda del Umbral: Esencia, pase y encargos");
    b.addEventListener("click",function(){ openShop("tienda"); });
    utils.appendChild(b);
  }
  refreshWallet();
}

/* ---------- Velocidad al dock en vertical; punto de Nara ---------- */
var portraitQuery=window.matchMedia(
  "(orientation: portrait) and (max-width: 820px), (max-width: 560px)");
function placeSpeedGroup(){
  var speed=document.querySelector(".speed-group");
  var head=document.querySelector(".tool-head");
  var actions=document.querySelector(".top-actions");
  if(!speed||!head||!actions) return;
  if(portraitQuery.matches){
    if(speed.parentNode!==head) head.appendChild(speed);
  }else if(speed.parentNode!==actions){
    actions.insertBefore(speed,actions.firstChild);
  }
}
if(portraitQuery.addEventListener) portraitQuery.addEventListener("change",placeSpeedGroup);
else if(portraitQuery.addListener) portraitQuery.addListener(placeSpeedGroup);

function syncPanelDot(){
  var badge=document.getElementById("reportsBadge");
  var panelBtn=document.getElementById("panelBtn");
  if(!badge||!panelBtn) return;
  panelBtn.classList.toggle("has-reward",!badge.hidden);
}

/* ---------- Pantalla completa sin forzar horizontal ---------- */
function calmFullscreen(){
  var old=document.getElementById("fullscreenBtn");
  if(!old||old.dataset.mvCalm) return;
  var btn=old.cloneNode(true);
  btn.dataset.mvCalm="1";
  old.parentNode.replaceChild(btn,old);
  function label(){
    btn.textContent=document.fullscreenElement?"Salir":"Activar";
  }
  btn.addEventListener("click",function(){
    if(typeof ensureAudio==="function") ensureAudio();
    if(document.fullscreenElement){
      if(document.exitFullscreen) document.exitFullscreen();
    }else if(document.documentElement.requestFullscreen){
      var req=document.documentElement.requestFullscreen();
      if(req&&req.catch) req.catch(function(){
        if(typeof toast==="function") toast("La pantalla completa no está disponible aquí.");
      });
    }
    setTimeout(label,400);
  });
  document.addEventListener("fullscreenchange",label);
  label();
}

/* ---------- Tienda del Umbral ---------- */
var shopDlg=null,shopTab="tienda";
function buildShop(){
  if(shopDlg) return shopDlg;
  shopDlg=document.createElement("div");
  shopDlg.className="dialog";
  shopDlg.id="mvShopDialog";
  shopDlg.setAttribute("role","dialog");
  shopDlg.setAttribute("aria-modal","true");
  shopDlg.setAttribute("aria-labelledby","mvShopTitle");
  shopDlg.hidden=true;
  shopDlg.innerHTML=
    '<div class="dialog-card mv-shop-card">'+
      '<div class="dialog-head"><div class="mv-shop-head"><div>'+
        '<h2 id="mvShopTitle">Tienda del Umbral</h2>'+
        '<p>Ventajas reales, skins únicas y reliquias permanentes. '+
        'Cada compra se nota en tu mundo, y todo se puede conseguir jugando.</p>'+
      '</div></div>'+
      '<button type="button" class="dialog-close" data-mv-close '+
        'aria-label="Cerrar la tienda">'+
        svgIcon('<path d="M6 6l12 12M18 6L6 18"/>')+
      '</button></div>'+
      '<div class="mv-balances" id="mvBalances"></div>'+
      '<div class="mv-tabs" role="tablist" aria-label="Secciones de la tienda">'+
        '<button type="button" role="tab" data-mv-tab="tienda">Tienda<span class="mv-dot"></span></button>'+
        '<button type="button" role="tab" data-mv-tab="pase">Pase<span class="mv-dot"></span></button>'+
        '<button type="button" role="tab" data-mv-tab="encargos">Encargos<span class="mv-dot"></span></button>'+
        '<button type="button" role="tab" data-mv-tab="economia">Economía<span class="mv-dot"></span></button>'+
      '</div>'+
      '<div id="mvShopBody"></div>'+
    '</div>';
  document.body.appendChild(shopDlg);
  shopDlg.addEventListener("click",function(e){
    if(e.target===shopDlg) closeShop();
    var close=e.target.closest("[data-mv-close]");
    if(close){ closeShop(); return; }
    var tab=e.target.closest("[data-mv-tab]");
    if(tab){ shopTab=tab.dataset.mvTab; renderShop(); return; }
    var act=e.target.closest("[data-mv-action]");
    if(act) shopAction(act.dataset.mvAction,act.dataset.mvId);
  });
  return shopDlg;
}
function openShop(tab){
  buildShop();
  if(tab) shopTab=tab;
  if(typeof ensureAudio==="function") ensureAudio();
  if(typeof openDialog==="function") openDialog(shopDlg);
  else{ shopDlg.hidden=false; shopDlg.classList.add("open"); }
  renderShop();
}
function closeShop(){
  if(!shopDlg) return;
  if(typeof closeDialog==="function") closeDialog(shopDlg);
  else{ shopDlg.classList.remove("open"); shopDlg.hidden=true; }
}
function progBalances(){
  try{
    var prog=(typeof ensureProgram==="function")?ensureProgram():null;
    if(prog) return {funds:Math.floor(prog.funds||0),materials:Math.floor(prog.materials||0)};
  }catch(e){}
  return null;
}
function renderBalances(){
  var el=document.getElementById("mvBalances");
  if(!el) return;
  var eco=syncUxEconomy();
  var fe=(typeof faith!=="undefined")?Math.floor(faith):0;
  var feMax=(typeof maxFaith==="function")?maxFaith():0;
  var prog=progBalances();
  el.innerHTML=
    '<span class="mv-balance fe">'+ICON.fe+fe+
      (feMax>=999999?"":' <small>/ '+feMax+"</small>")+
      (eco.faithBank>0?' <small>+'+Math.floor(eco.faithBank)+" guardada</small>":"")+"</span>"+
    '<span class="mv-balance esencia">'+ICON.esencia+eco.esencia+
      " <small>Esencia</small></span>"+
    (prog?
      '<span class="mv-balance">'+ICON.fondos+prog.funds+" <small>fondos</small></span>"+
      '<span class="mv-balance">'+ICON.materiales+prog.materials+" <small>materiales</small></span>"
      :"");
}
function priceBtn(price,label,action,id,extraClass,disabled){
  return '<button type="button" class="mv-buy '+(extraClass||"")+'" '+
    'data-mv-action="'+action+'" data-mv-id="'+id+'"'+(disabled?" disabled":"")+">"+
    (label||(ICON.esencia+price))+"</button>";
}
function rarityClass(rarity){
  return rarity==="Legendaria"?"legendaria":rarity==="Épica"?"epica":"rara";
}
function rarityBadge(rarity){
  return '<span class="mv-rarity '+rarityClass(rarity)+'">'+rarity+"</span>";
}
function levelPips(level,max){
  var out='<span class="mv-pips" aria-label="Nivel '+level+" de "+max+'">';
  for(var i=0;i<max;i++) out+='<i class="'+(i<level?"on":"")+'"></i>';
  return out+"</span>";
}
function sectionHead(title,sub){
  return '<h3 class="mv-section-title">'+title+"</h3>"+
    (sub?'<p class="mv-section-sub">'+sub+"</p>":"");
}
function renderTienda(){
  var eco=syncUxEconomy(),html="";
  var observer=!shopOnHome();
  if(observer)
    html+='<p class="mv-note mv-observer-note">Estás en un planeta ajeno: puedes '+
      'comprar reliquias y skins, pero los poderes se usan en tu mundo.</p>';

  /* Ventajas ya activas: que se vea lo que tu Esencia ya hizo */
  var lines=activeBonusLines();
  if(lines.length){
    html+='<div class="mv-active"><strong>Tus ventajas activas</strong><div>'+
      lines.map(function(l){ return "<span>"+l+"</span>"; }).join("")+"</div></div>";
  }

  /* Fe del Umbral: paquetes de fe, la monetización central */
  var creative=typeof isCreative==="function"&&isCreative();
  var faithPace=faithPacePerMinute();
  html+=sectionHead("Fe del Umbral · paquetes de fe",
    "Tu pueblo ya produce fe jugando"+(faithPace>=2?
      " (ahora mismo, <strong>+"+Math.round(faithPace)+" por minuto</strong>)":"")+
    ": estos paquetes son el acelerador para crear a lo grande ya, no un peaje para avanzar. "+
    "La fe que no cabe en tu reserva queda <strong>guardada</strong> y la rellena sola al gastar: "+
    "nunca se pierde. Precio en Esencia ganada jugando; el precio en pesos es el diseño "+
    "para tiendas, sin pagos reales en esta versión.");
  if(eco.faithBank>0)
    html+='<p class="mv-note">Tienes <strong>'+Math.floor(eco.faithBank)+
      ' de fe guardada</strong>: tu reserva se rellena sola en cuanto gastas.</p>';
  if(creative)
    html+='<p class="mv-note">En Creativo ∞ tu fe ya es infinita: aquí no se vende fe.</p>';
  html+='<div class="mv-grid">';
  FAITH_PACKS.forEach(function(f){
    var can=!observer&&!creative;
    html+='<div class="mv-item mv-feature rarity-'+(f.tag?"epica":"rara")+'">'+
      '<span class="mv-item-icon">'+ICON.fe+"</span>"+
      (f.tag?rarityBadge(f.tag==="Mejor valor"?"Legendaria":"Épica"):rarityBadge("Rara"))+
      "<h4>"+f.name+"</h4><p>"+f.note+"</p>"+
      '<span class="mv-effect">+'+f.amount.toLocaleString("es-CO")+
        " de fe · diseño "+f.price+" COP"+
        (faithPace>=2?" · ≈ "+Math.max(1,Math.round(f.amount/faithPace))+
          " min de tu ritmo actual":"")+"</span>"+
      (can?priceBtn(f.esencia,ICON.esencia+f.esencia+" · +"+f.amount.toLocaleString("es-CO")+" fe",
            "faith-pack",f.id,"",eco.esencia<f.esencia)
          :priceBtn(0,creative?"Fe infinita en Creativo":"Vuelve a tu planeta",
            "faith-pack",f.id,"ghost",true))+
      "</div>";
  });
  /* Impulso sereno: ingreso de fe acelerado, sin comprar fe directa */
  var boostLeft=Math.max(0,Math.ceil(((eco.boostUntil||0)-Date.now())/60000));
  html+='<div class="mv-item rarity-rara">'+
    '<span class="mv-item-icon">'+ICON.rayo+"</span>"+rarityBadge("Rara")+
    "<h4>Impulso sereno</h4><p>Ingreso de fe ×1,5 durante 15 minutos: "+
    "tu pueblo reza con más fuerza mientras actúas.</p>"+
    '<span class="mv-effect">'+(boostLeft>0&&eco.boostMult<=1.5?
      "Activo: quedan "+boostLeft+" min":"Fe ×1,5 · 15 min")+"</span>"+
    (observer||creative
      ?priceBtn(0,creative?"Fe infinita en Creativo":"Vuelve a tu planeta","boost","","ghost",true)
      :priceBtn(BOOST_PRICE,null,"boost","","",eco.esencia<BOOST_PRICE))+
    "</div>";
  html+="</div>";

  /* Cofres destacados */
  html+=sectionHead("Cofres del Umbral","Lo mejor junto, más barato que por separado.");
  html+='<div class="mv-grid mv-bundles">';
  BUNDLES.forEach(function(b){
    var can=b.can()&&!observer;
    html+='<div class="mv-item mv-feature rarity-'+rarityClass(b.rarity)+'">'+
      '<span class="mv-item-icon">'+ICON[b.icon]+"</span>"+rarityBadge(b.rarity)+
      "<h4>"+b.name+"</h4><p>"+b.desc+"</p>"+
      '<span class="mv-effect">Valor '+b.value+" ◆ · ahorras "+(b.value-b.price)+" ◆</span>"+
      (can?priceBtn(b.price,null,"bundle",b.id,"",eco.esencia<b.price)
          :priceBtn(0,b.reason||"No disponible ahora","bundle",b.id,"ghost",true))+
      "</div>";
  });
  html+="</div>";

  /* Reliquias permanentes por niveles + reserva de fe */
  html+=sectionHead("Ventajas permanentes",
    "Reliquias por niveles: pagas una vez y la ventaja se queda para siempre.");
  html+='<div class="mv-grid">';
  RELICS.forEach(function(r){
    var lvl=relicLevel(r.id),next=r.prices[lvl];
    html+='<div class="mv-item rarity-'+rarityClass(r.rarity)+'">'+
      '<span class="mv-item-icon">'+ICON[r.icon]+"</span>"+rarityBadge(r.rarity)+
      "<h4>"+r.name+"</h4>"+levelPips(lvl,r.max)+
      "<p>"+r.desc+"</p>"+
      '<span class="mv-effect">'+(lvl>0?r.effect(lvl):"Sin nivel todavía")+
        (next!==undefined?" → "+r.effect(lvl+1):"")+"</span>"+
      (next===undefined
        ?priceBtn(0,ICON.check+" Nivel máximo","relic",r.id,"equipped",true)
        :priceBtn(next,ICON.esencia+next+" · Nivel "+(lvl+1),"relic",r.id,"",eco.esencia<next))+
      "</div>";
  });
  var reserveNext=RESERVE_PRICES[eco.reserveLvl];
  html+='<div class="mv-item rarity-rara">'+
    '<span class="mv-item-icon">'+ICON.fe+"</span>"+rarityBadge("Rara")+
    "<h4>Reserva de fe</h4>"+levelPips(eco.reserveLvl,RESERVE_PRICES.length)+
    "<p>Guarda más fe para los grandes momentos: megaproyectos y bendiciones.</p>"+
    '<span class="mv-effect">+'+(eco.reserveLvl*60)+" de fe máxima"+
      (reserveNext!==undefined?" → +"+((eco.reserveLvl+1)*60):"")+"</span>"+
    (reserveNext===undefined
      ?priceBtn(0,ICON.check+" Nivel máximo","reserve","","equipped",true)
      :priceBtn(reserveNext,ICON.esencia+reserveNext+" · Nivel "+(eco.reserveLvl+1),
          "reserve","","",eco.esencia<reserveNext))+
    "</div>";
  html+="</div>";

  /* Skins únicas de especie con bonificación */
  html+=sectionHead("Skins únicas de especie",
    "Cambian el cuerpo, los colores y los dones de tu gente, y cada una da su ventaja mientras la llevas puesta.");
  html+='<div class="mv-grid">';
  SKINS.forEach(function(s){
    var owned=!!eco.owned[s.id],equipped=eco.skin===s.id;
    var d=s.design;
    html+='<div class="mv-item mv-skin rarity-'+rarityClass(s.rarity)+'">'+
      '<span class="mv-skin-preview" style="background:'+
        "radial-gradient(circle at 50% 32%,"+d.accent+" 0 18%,transparent 19%),"+
        "radial-gradient(circle at 50% 78%,"+d.cloth+" 0 30%,transparent 31%),"+
        "linear-gradient(160deg,"+d.skin+","+d.hair+')"></span>'+
      rarityBadge(s.rarity)+
      "<h4>"+s.name+"</h4><p>"+s.desc+"</p>"+
      '<span class="mv-effect">'+s.bonusText+"</span>"+
      (equipped?priceBtn(0,ICON.check+" Puesta · quitar","unequip-skin",s.id,"equipped")
        :owned?priceBtn(0,"Ponérsela a mi especie","skin",s.id,"ghost")
        :priceBtn(s.price,null,"skin",s.id,"",eco.esencia<s.price))+
      "</div>";
  });
  html+="</div>";

  /* Poderes instantáneos */
  html+=sectionHead("Poderes instantáneos",
    "Ventaja en el momento justo: comida, dinero, sabiduría, paz y fe al instante.");
  html+='<div class="mv-grid">';
  CONSUMABLES.forEach(function(c){
    var can=c.can()&&!observer;
    html+='<div class="mv-item rarity-'+rarityClass(c.rarity)+'">'+
      '<span class="mv-item-icon">'+ICON[c.icon]+"</span>"+rarityBadge(c.rarity)+
      "<h4>"+c.name+"</h4><p>"+c.desc+"</p>"+
      (can?priceBtn(c.price,null,"consumable",c.id,"",eco.esencia<c.price)
          :priceBtn(0,c.reason||"No disponible ahora","consumable",c.id,"ghost",true))+
      "</div>";
  });
  html+="</div>";

  /* Artefactos únicos */
  html+=sectionHead("Artefactos únicos",
    "Uno por partida y para siempre: de los que cambian una civilización.");
  html+='<div class="mv-grid">';
  ARTIFACTS.forEach(function(a){
    var owned=!!eco.artifacts[a.id];
    var can=a.can()&&!observer;
    html+='<div class="mv-item rarity-'+rarityClass(a.rarity)+'">'+
      '<span class="mv-item-icon">'+ICON[a.icon]+"</span>"+rarityBadge(a.rarity)+
      "<h4>"+a.name+"</h4><p>"+a.desc+"</p>"+
      (owned?priceBtn(0,ICON.check+" Tuyo para siempre","artifact",a.id,"equipped",true)
        :can?priceBtn(a.price,null,"artifact",a.id,"",eco.esencia<a.price)
        :priceBtn(0,a.reason||"No disponible ahora","artifact",a.id,"ghost",true))+
      "</div>";
  });
  html+="</div>";

  /* Aura y temas */
  html+=sectionHead("Aura de El Primero","Tu señal en el planeta, inconfundible.");
  html+='<div class="mv-grid">';
  AURAS.forEach(function(a){
    var owned=!!eco.owned[a.id],equipped=eco.aura===a.color;
    html+='<div class="mv-item"><span class="mv-swatch" style="background:'+a.color+'"></span>'+
      "<h4>"+a.name+"</h4><p>"+a.desc+"</p>"+
      (equipped?priceBtn(0,ICON.check+" Equipada","aura",a.id,"equipped",true)
        :owned?priceBtn(0,"Equipar","aura",a.id,"ghost")
        :priceBtn(a.price,null,"buy-aura",a.id,"",eco.esencia<a.price))+
      "</div>";
  });
  html+='</div>'+sectionHead("Temas de interfaz","La misma calma, otro cielo.");
  html+='<div class="mv-grid">';
  THEMES.forEach(function(t){
    var owned=t.price===0||!!eco.owned["theme-"+t.id],equipped=eco.theme===t.id;
    html+='<div class="mv-item"><h4>'+t.name+"</h4><p>"+t.desc+"</p>"+
      (equipped?priceBtn(0,ICON.check+" En uso","theme",t.id,"equipped",true)
        :owned?priceBtn(0,"Usar tema","theme",t.id,"ghost")
        :priceBtn(t.price,null,"buy-theme",t.id,"",eco.esencia<t.price))+
      "</div>";
  });
  html+="</div>";

  /* Paquetes de Esencia (diseño de lanzamiento) */
  html+=sectionHead("Paquetes de Esencia",
    "Diseño para el lanzamiento en tiendas: precios en pesos, sin cajas sorpresa y sabiendo siempre qué compras. En esta versión no hay pagos reales; la Esencia se gana en Encargos, capítulos y el pase gratis.");
  html+='<div class="mv-packs">';
  PACKS.forEach(function(p){
    html+='<div class="mv-pack">'+(p.tag?'<span class="mv-pack-tag">'+p.tag+"</span>":"")+
      '<span class="mv-pack-amount">'+p.amount+" ◆</span>"+
      "<p>"+p.note+'</p><span class="mv-price">'+p.price+" COP</span>"+
      '<button type="button" class="mv-buy ghost" disabled>Al publicar en tiendas</button></div>';
  });
  html+="</div>";
  return html;
}
function rewardText(r){
  var parts=[];
  if(r.esencia) parts.push(r.esencia+" de Esencia");
  if(r.fe) parts.push("+"+r.fe+" de fe");
  if(r.aura){
    var a=AURAS.filter(function(x){return x.id===r.aura;})[0];
    parts.push(a?a.name:"Aura especial");
  }
  if(r.theme){
    var t=THEMES.filter(function(x){return x.id===r.theme;})[0];
    parts.push(t?("Tema "+t.name):"Tema especial");
  }
  if(r.skin){
    var s=skinById(r.skin);
    parts.push(s?("Skin "+s.name+" ("+s.bonusText+")"):"Skin única");
  }
  if(r.relic){
    var rel=relicById(r.relic);
    parts.push(rel?("Reliquia "+rel.name+" +1 nivel"):"Reliquia +1 nivel");
  }
  if(r.consumable){
    var c=consumableById(r.consumable);
    parts.push(c?c.name:"Poder instantáneo");
  }
  return parts.join(" + ")||"Recompensa";
}
function renderPase(){
  var eco=syncUxEconomy(),html="";
  html+='<div class="mv-pass-hero"><div>'+
    "<h3>Pase del Umbral · Temporada del despertar</h3>"+
    "<p>Ocho hitos de tu propia historia. La vía gratis ya da Esencia y fe; "+
    "la premium suma dos skins únicas, niveles de reliquia y poderes "+
    "instantáneos. Sin caducidad agresiva: avanza a tu ritmo.</p></div>"+
    (eco.passPremium
      ?'<button type="button" class="mv-buy equipped" disabled>'+ICON.check+" Premium activo</button>"
      :priceBtn(PASS_PRICE,ICON.esencia+PASS_PRICE+" · Activar premium","pass","",
          "",eco.esencia<PASS_PRICE))+
    "</div>"+
    '<p class="mv-note">Al publicar en tiendas, el pase también se podrá comprar '+
    'con dinero real (diseño: $19.900 COP). Aquí se desbloquea con Esencia ganada jugando.</p>';
  PASS_TIERS.forEach(function(tier,i){
    var unlocked=tier.done();
    var freeClaimed=!!eco.passClaimed["free-"+i];
    var premClaimed=!!eco.passClaimed["premium-"+i];
    html+='<div class="mv-tier'+(unlocked?" unlocked":"")+'">'+
      '<span class="mv-tier-no">'+(i+1)+"</span>"+
      "<div><h4>"+tier.name+"</h4><p>"+tier.desc+"<br>Gratis: <strong>"+
        rewardText(tier.free)+"</strong> · Premium: <strong>"+
        rewardText(tier.premium)+"</strong></p></div>"+
      "<div>"+
      (freeClaimed
        ?'<button type="button" class="mv-claim done" disabled>'+ICON.check+" Gratis</button>"
        :'<button type="button" class="mv-claim" data-mv-action="claim-free" data-mv-id="'+i+'"'+
          (unlocked?"":" disabled")+">Gratis</button>")+
      " "+
      (premClaimed
        ?'<button type="button" class="mv-claim done" disabled>'+ICON.check+" Premium</button>"
        :'<button type="button" class="mv-claim" data-mv-action="claim-premium" data-mv-id="'+i+'"'+
          (unlocked&&eco.passPremium?"":" disabled")+">Premium</button>")+
      "</div></div>";
  });
  return html;
}
function renderEncargos(){
  var eco=syncUxEconomy(),html=
    '<p class="mv-note" style="margin-top:0">Metas tranquilas de tu propio mundo. '+
    "Al completarlas reclamas Esencia para reliquias, skins y cofres: "+
    "todo lo de la tienda se puede conseguir sin pagar.</p>";
  QUESTS.forEach(function(q){
    var value=Math.min(q.value(),q.target);
    var claimed=!!eco.questsClaimed[q.id];
    var ready=!claimed&&q.value()>=q.target;
    html+='<div class="mv-quest"><div class="mv-quest-main">'+
      "<h4>"+q.name+"</h4><p>"+q.desc+" · "+value.toLocaleString("es-CO")+
      " / "+q.target.toLocaleString("es-CO")+"</p>"+
      '<div class="mv-progress"><i style="width:'+
        Math.round(value/q.target*100)+'%"></i></div></div>'+
      (claimed
        ?'<button type="button" class="mv-claim done" disabled>'+ICON.check+" Hecho</button>"
        :'<button type="button" class="mv-claim" data-mv-action="quest" data-mv-id="'+q.id+'"'+
          (ready?"":" disabled")+">"+ICON.esencia+q.reward+"</button>")+
      "</div>";
  });
  return html;
}
function renderEconomia(){
  var eco=syncUxEconomy();
  var fe=(typeof faith!=="undefined")?Math.floor(faith):0;
  var rate=(typeof faithRateCache!=="undefined")?faithRateCache:0;
  var prog=progBalances();
  var lines=activeBonusLines();
  var html='<div class="mv-flow">'+
    '<div class="mv-flow-card"><h4 style="color:var(--amber)">'+ICON.fe+"Fe</h4>"+
      '<span class="mv-flow-amount">'+fe+"</span>"+
      "<p>Ingreso +"+rate.toFixed(2).replace(".",",")+"/s con tus ventajas. Cuesta ganarla: "+
      "nace de un pueblo feliz o temido y de tu balanza; paga poderes, evolución y "+
      "megaproyectos."+(eco.faithBank>0?" Fe guardada: <strong>"+
      Math.floor(eco.faithBank)+"</strong>, rellena tu reserva al gastar.":"")+
      "</p></div>"+
    '<div class="mv-flow-card"><h4>'+ICON.fondos+"Fondos</h4>"+
      '<span class="mv-flow-amount">'+(prog?prog.funds:"—")+"</span>"+
      "<p>La moneda de tu civilización: impuestos, comercio y minería. "+
      "Paga expertos, copias tecnológicas y obras.</p></div>"+
    '<div class="mv-flow-card"><h4>'+ICON.materiales+"Materiales</h4>"+
      '<span class="mv-flow-amount">'+(prog?prog.materials:"—")+"</span>"+
      "<p>Se extraen del cinturón y de mundos sin vida. Construyen naves, "+
      "escudos y estaciones.</p></div>"+
    '<div class="mv-flow-card"><h4 style="color:var(--violet)">'+ICON.esencia+"Esencia ◆</h4>"+
      '<span class="mv-flow-amount">'+eco.esencia+"</span>"+
      "<p>Moneda premium del Umbral. Se gana en encargos, capítulos y pase; "+
      "compra ventajas reales, skins únicas y reliquias permanentes.</p></div>"+
    "</div>"+
    '<h3 class="mv-section-title">Tus ventajas activas</h3>'+
    (lines.length
      ?'<div class="mv-active"><div>'+lines.map(function(l){
          return "<span>"+l+"</span>"; }).join("")+"</div></div>"
      :'<p class="mv-note">Todavía ninguna. Tu primera reliquia cuesta 40 ◆ '+
        'y se nota desde el primer minuto.</p>')+
    '<h3 class="mv-section-title">Cómo respira la economía</h3>'+
    '<p class="mv-note">Pueblo comprometido → <strong>fe</strong> para crear y acelerar '+
    '(o paquetes de fe en la tienda, con fe guardada que nunca se pierde). '+
    'Ciudades con empleo → <strong>fondos</strong> para expertos y obras. '+
    'Minería espacial → <strong>materiales</strong> para construir. '+
    'Hitos de tu historia → <strong>Esencia</strong> para ventajas que empujan '+
    'todo lo demás: más fe, investigación más rápida, ciudades con comida, '+
    'defensa y una especie con identidad propia.</p>'+
    '<h3 class="mv-section-title">Ventajas con reglas claras</h3>'+
    '<ul class="mv-principles">'+
    "<li>"+ICON.rayo+"<span><strong>Ventaja real y visible:</strong> cada "+
      "reliquia, skin y artefacto dice su número exacto y lo cumple en la simulación.</span></li>"+
    "<li>"+ICON.escudo+"<span><strong>Las puertas de sabiduría mandan:</strong> "+
      "población, obras y dinero producido siguen exigiendo su parte; la tienda "+
      "te ayuda a cumplirlos, no compra el espacio de golpe.</span></li>"+
    "<li>"+ICON.regalo+"<span><strong>Todo se gana jugando:</strong> encargos, "+
      "capítulos y pase gratis dan Esencia para reliquias, skins y cofres.</span></li>"+
    "<li>"+ICON.calma+"<span><strong>Sin anuncios forzados ni cajas sorpresa:</strong> "+
      "precios claros en pesos cuando el juego llegue a tiendas; en esta versión "+
      "no hay pagos reales.</span></li>"+
    "</ul>";
  return html;
}
function renderShop(){
  if(!shopDlg) return;
  syncUxEconomy(); creditChapters();
  renderBalances();
  shopDlg.querySelectorAll("[data-mv-tab]").forEach(function(b){
    b.setAttribute("aria-selected",b.dataset.mvTab===shopTab?"true":"false");
    b.classList.toggle("has-reward",
      (b.dataset.mvTab==="encargos"||b.dataset.mvTab==="pase")&&hasClaimable());
  });
  var body=document.getElementById("mvShopBody");
  body.innerHTML=
    shopTab==="pase"?renderPase():
    shopTab==="encargos"?renderEncargos():
    shopTab==="economia"?renderEconomia():renderTienda();
  refreshWallet();
}
function giveReward(r){
  var eco=syncUxEconomy();
  if(r.esencia) grantEsencia(r.esencia,"recompensa del pase");
  if(r.fe&&typeof gainFaith==="function"){
    gainFaith(r.fe);
    if(typeof toast==="function") toast("+"+r.fe+" de fe · recompensa del pase");
  }
  if(r.aura){
    var a=AURAS.filter(function(x){return x.id===r.aura;})[0];
    if(a){ eco.owned[a.id]=true; eco.aura=a.color; applyAura();
      if(typeof toast==="function") toast(a.name+" equipada"); }
  }
  if(r.theme){
    eco.owned["theme-"+r.theme]=true; eco.theme=r.theme; applyTheme();
    if(typeof toast==="function") toast("Tema nuevo aplicado");
  }
  if(r.skin){
    var s=skinById(r.skin);
    if(s){
      if(eco.owned[s.id]) grantEsencia(80,"skin repetida del pase");
      else{
        eco.owned[s.id]=true; equipSkin(s);
        if(typeof toast==="function")
          toast("Skin "+s.name+" equipada: "+s.bonusText);
      }
    }
  }
  if(r.relic){
    var rel=relicById(r.relic);
    if(rel){
      if(relicLevel(rel.id)>=rel.max) grantEsencia(80,"reliquia al máximo");
      else{
        eco.relics[rel.id]=relicLevel(rel.id)+1;
        if(typeof toast==="function")
          toast(rel.name+" nivel "+eco.relics[rel.id]+": "+rel.effect(eco.relics[rel.id]));
      }
    }
  }
  if(r.consumable){
    var c=consumableById(r.consumable);
    if(c&&shopOnHome()){
      var msg=c.apply();
      if(typeof toast==="function") toast(msg||c.name);
    }else if(c) grantEsencia(40,"poder del pase guardado en Esencia");
  }
  saveUx();
  refreshWorldUi();
}
function shopAction(action,id){
  var eco=syncUxEconomy();
  if(typeof ensureAudio==="function") ensureAudio();
  if(action==="buy-aura"||action==="aura"){
    var a=AURAS.filter(function(x){return x.id===id;})[0];
    if(!a) return;
    if(action==="buy-aura"){
      if(!spendEsencia(a.price)) return;
      eco.owned[a.id]=true;
    }
    eco.aura=a.color; applyAura(); saveUx();
    if(typeof toast==="function") toast(a.name+" equipada: así te señala tu mundo");
  }else if(action==="buy-theme"||action==="theme"){
    var t=THEMES.filter(function(x){return x.id===id;})[0];
    if(!t) return;
    if(action==="buy-theme"){
      if(!spendEsencia(t.price)) return;
      eco.owned["theme-"+t.id]=true;
    }
    eco.theme=t.id; applyTheme(); saveUx();
    if(typeof toast==="function") toast("Tema "+t.name+" aplicado");
  }else if(action==="reserve"){
    var price=RESERVE_PRICES[eco.reserveLvl];
    if(price===undefined||!spendEsencia(price)) return;
    eco.reserveLvl++; saveUx();
    if(typeof toast==="function")
      toast("Reserva de fe nivel "+eco.reserveLvl+": +"+(eco.reserveLvl*60)+" de fe máxima");
  }else if(action==="relic"){
    var rel=relicById(id);
    if(!rel) return;
    var lvl=relicLevel(rel.id),rPrice=rel.prices[lvl];
    if(rPrice===undefined||!spendEsencia(rPrice)) return;
    eco.relics[rel.id]=lvl+1; saveUx();
    if(typeof toast==="function")
      toast(rel.name+" nivel "+(lvl+1)+": "+rel.effect(lvl+1)+" · para siempre");
    if(typeof logEvent==="function")
      logEvent("Consigues la reliquia "+rel.name+" nivel "+(lvl+1)+
        " ("+rel.effect(lvl+1)+") en la Tienda del Umbral.","major");
    if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
  }else if(action==="skin"){
    var sk=skinById(id);
    if(!sk) return;
    if(!eco.owned[sk.id]){
      if(!spendEsencia(sk.price)) return;
      eco.owned[sk.id]=true;
    }
    equipSkin(sk);
    if(typeof toast==="function")
      toast("Skin "+sk.name+" puesta: "+sk.bonusText);
    if(typeof logEvent==="function")
      logEvent("Tu especie viste la skin "+sk.name+": "+sk.bonusText+".","major");
    if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
    if(sk.rarity==="Legendaria"&&typeof celebrate==="function") celebrate();
  }else if(action==="unequip-skin"){
    var sk2=equippedSkin();
    unequipSkin();
    if(typeof toast==="function")
      toast(sk2?("Skin "+sk2.name+" quitada: vuelve tu diseño"):"Skin quitada");
  }else if(action==="consumable"){
    var con=consumableById(id);
    if(!con) return;
    if(!shopOnHome()){
      if(typeof toast==="function") toast("Vuelve a tu planeta para usar ese poder.");
      return;
    }
    if(!con.can()){
      if(typeof toast==="function") toast(con.reason||"Todavía no puedes usarlo.");
      return;
    }
    if(!spendEsencia(con.price)) return;
    var conMsg=con.apply(); saveUx();
    if(typeof toast==="function") toast(conMsg||con.name);
    if(typeof logEvent==="function") logEvent(conMsg||con.name,"major");
    if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
  }else if(action==="artifact"){
    var art=artifactById(id);
    if(!art||eco.artifacts[art.id]) return;
    if(!shopOnHome()){
      if(typeof toast==="function") toast("Vuelve a tu planeta para despertar ese artefacto.");
      return;
    }
    if(!art.can()){
      if(typeof toast==="function") toast(art.reason||"Todavía no puedes conseguirlo.");
      return;
    }
    if(!spendEsencia(art.price)) return;
    eco.artifacts[art.id]=true;
    var artMsg=art.apply(); saveUx();
    if(typeof toast==="function") toast(artMsg||art.name);
    if(typeof logEvent==="function") logEvent(artMsg||art.name,"major");
    if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
    if(typeof celebrate==="function") celebrate();
  }else if(action==="bundle"){
    var bun=bundleById(id);
    if(!bun) return;
    if(!shopOnHome()){
      if(typeof toast==="function") toast("Vuelve a tu planeta para abrir ese cofre.");
      return;
    }
    if(!bun.can()){
      if(typeof toast==="function") toast(bun.reason||"Ese cofre no está disponible ahora.");
      return;
    }
    if(!spendEsencia(bun.price)) return;
    var bunMsg=bun.apply(); saveUx();
    if(typeof toast==="function") toast(bunMsg||bun.name);
    if(typeof logEvent==="function") logEvent(bunMsg||bun.name,"major");
    if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
    if(typeof celebrate==="function") celebrate();
  }else if(action==="faith-pack"){
    var fp=faithPackById(id);
    if(!fp) return;
    if(!shopOnHome()){
      if(typeof toast==="function") toast("Vuelve a tu planeta: la fe comprada es para tu mundo.");
      return;
    }
    if(typeof isCreative==="function"&&isCreative()){
      if(typeof toast==="function") toast("En Creativo ∞ tu fe ya es infinita.");
      return;
    }
    if(!spendEsencia(fp.esencia)) return;
    eco.faithBank=(eco.faithBank||0)+fp.amount;
    eco.faithBought=(eco.faithBought||0)+fp.amount;
    var moved=fillFaithBank(); saveUx();
    if(typeof toast==="function")
      toast(fp.name+": +"+fp.amount.toLocaleString("es-CO")+" de fe"+
        (eco.faithBank>0?" ("+Math.floor(eco.faithBank)+" guardada, rellena al gastar)":""));
    if(typeof logEvent==="function")
      logEvent("Consigues "+fp.name+" en la Tienda del Umbral: +"+
        fp.amount.toLocaleString("es-CO")+" de fe"+
        (eco.faithBank>0?", con "+Math.floor(eco.faithBank)+" guardada para rellenar tu reserva":"")+".","major");
    if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
    if(typeof celebrate==="function") celebrate();
  }else if(action==="boost"){
    if(!spendEsencia(BOOST_PRICE)) return;
    eco.boostMult=Math.max(eco.boostMult||1.5,1.5);
    eco.boostUntil=Math.max(eco.boostUntil||0,Date.now()+15*60*1000); saveUx();
    if(typeof toast==="function") toast("Impulso sereno activo: +50 % de fe por 15 minutos");
  }else if(action==="aliento"){
    if(!spendEsencia(ALIENTO_PRICE)) return;
    if(typeof gainFaith==="function") gainFaith(60);
    if(typeof toast==="function") toast("Aliento del Umbral: +60 de fe");
  }else if(action==="pass"){
    if(!spendEsencia(PASS_PRICE)) return;
    eco.passPremium=true; saveUx();
    if(typeof toast==="function")
      toast("Pase premium activo: skins, reliquias y poderes te esperan");
  }else if(action==="claim-free"||action==="claim-premium"){
    var tier=PASS_TIERS[parseInt(id,10)];
    if(!tier||!tier.done()) return;
    var key=(action==="claim-free"?"free-":"premium-")+id;
    if(eco.passClaimed[key]) return;
    if(action==="claim-premium"&&!eco.passPremium) return;
    eco.passClaimed[key]=true; saveUx();
    giveReward(action==="claim-free"?tier.free:tier.premium);
  }else if(action==="quest"){
    var q=QUESTS.filter(function(x){return x.id===id;})[0];
    if(!q||eco.questsClaimed[q.id]||q.value()<q.target) return;
    eco.questsClaimed[q.id]=true; saveUx();
    grantEsencia(q.reward,"encargo «"+q.name+"»");
  }
  if(typeof vibrate==="function") vibrate(8);
  refreshWorldUi();
  renderShop();
}

/* ---------- Efectos permanentes que laten cada 3 segundos ---------- */
function shopTick(){
  if(typeof started==="undefined"||!started) return;
  if(typeof paused!=="undefined"&&paused) return;
  if(!shopOnHome()) return;
  /* Fe guardada: rellena la reserva en cuanto gastas */
  if(fillFaithBank()>0){
    try{ if(typeof updateHud==="function") updateHud(); }catch(e){}
    try{ if(typeof refreshToolAfford==="function") refreshToolAfford(); }catch(e){}
    if(shopDlg&&!shopDlg.hidden) renderBalances();
  }
  var eco=syncUxEconomy();
  /* Corona del Rey Eterno: te adoran más rápido y las ofrendas
     mantienen tu hambre y tu sed bajo control. */
  var corona=relicLevel("corona");
  if(corona>0){
    shopTribes().forEach(function(t){
      if(t&&(t.veneration!==undefined))
        t.veneration=clampUx(t.veneration+0.0016*corona*(1-t.veneration),0,1);
    });
    if(typeof firstEntity==="function"){
      var f=firstEntity();
      if(f){
        var cap=70-corona*10;
        f.hunger=Math.min(f.hunger||0,cap);
        f.thirst=Math.min(f.thirst||0,cap);
        f.energy=clampUx((f.energy||0)+1.5*corona,0,100);
      }
    }
  }
  /* Arca de las Especies: tu vida recupera energía y calma sus
     necesidades sin que tengas que mirar. */
  if(eco.artifacts&&eco.artifacts["arca-especies"]){
    if(typeof humans!=="undefined") humans.forEach(function(hu){
      hu.energy=clampUx((hu.energy||0)+2,0,100);
      hu.hunger=Math.max(0,(hu.hunger||0)-2);
      hu.thirst=Math.max(0,(hu.thirst||0)-2);
    });
    if(typeof animals!=="undefined") animals.forEach(function(a){
      a.energy=clampUx((a.energy||0)+2,0,100);
      a.hunger=Math.max(0,(a.hunger||0)-2);
      a.thirst=Math.max(0,(a.thirst||0)-2);
    });
  }
  /* Bastión: el escudo se repara solo. Ojo: los datos llegan solos. */
  var prog=(typeof ensureProgram==="function")?ensureProgram():null;
  if(prog){
    var bastion=relicLevel("bastion");
    if(bastion>0) prog.integrity=clampUx((prog.integrity||100)+0.4*bastion,0,100);
    if(eco.artifacts&&eco.artifacts["ojo-umbral"]&&shopCities().length)
      prog.data=(prog.data||0)+0.5;
  }
}

/* ---------- Arranque de la capa ---------- */
function init(){
  syncUxEconomy();
  applyTheme(); applyAura();
  buildWallet();
  placeSpeedGroup();
  calmFullscreen();
  syncPanelDot();
  document.addEventListener("keydown",function(e){
    if(e.key!=="t"&&e.key!=="T") return;
    var tag=(e.target&&e.target.tagName)||"";
    if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT") return;
    if(shopDlg&&!shopDlg.hidden) closeShop();
    else openShop("tienda");
  });
  setInterval(function(){
    syncUxEconomy();
    creditChapters();
    shopTick();
    refreshWallet();
    syncPanelDot();
    if(shopDlg&&!shopDlg.hidden) renderBalances();
  },3000);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init);
else init();

/* API pequeña para depurar y para futuros módulos */
window.MVEconomia={
  state:function(){ return syncUxEconomy(); },
  grantEsencia:grantEsencia,
  openShop:openShop,
  bonuses:activeBonusLines,
  faithPacks:function(){ return FAITH_PACKS; },
  fillFaithBank:fillFaithBank,
  faithIncomeMult:faithIncomeMult,
  powerCostMult:powerCostMult,
  researchMult:researchMult,
  evoMult:evoMult
};
})();
