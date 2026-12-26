/* ============================================================
 * Mundo Vivo 3D · 19 · Senda de la Vida
 * ------------------------------------------------------------
 * Nuestro sistema de evolución y civilización, a nuestro modo.
 * Referencia de género (sin copiar): los simuladores de dios
 * donde guías un planeta desde la vida primitiva hasta una
 * civilización espacial. Aquí la regla es del dueño: eres El
 * Primero inmortal, la vida de tu mundo nace de tu siembra,
 * las civilizaciones alienígenas ya existían y la rama de
 * Inteligencia y Sabiduría manda puerta a puerta.
 *
 * El bucle propio de la Senda:
 *   1. EQUILIBRIO DEL ECOSISTEMA. Verde, océano vivo,
 *      diversidad de especies, cadena alimentaria y clima
 *      forman un índice 0-100. Un planeta en equilibrio
 *      evoluciona hasta ×1,25 más rápido; uno roto, ×0,85.
 *      Terraformar y cuidar la vida tiene recompensa real.
 *   2. MEMORIA GENÉTICA. Cada adaptación, era y salto de
 *      civilización deja memoria. Se gasta en tres ramas
 *      evolutivas (Cuerpo, Mente, Comunidad) de tres niveles:
 *      tú eliges hacia dónde evoluciona tu especie, en vez de
 *      mirar cómo el azar decide solo.
 *   3. DOCTRINA DE CIVILIZACIÓN. Cuando hay ciudades, eliges
 *      el rumbo de tu civilización (guardianes, sabios,
 *      mercaderes, defensores, sembradores de estrellas).
 *      No gobiernas cada ciudad: inspiras una dirección y tus
 *      naciones la viven a su manera.
 *   4. SIGUIENTE SALTO. Siempre visible: la próxima etapa o
 *      la próxima puerta de sabiduría y qué falta para abrirla.
 *
 * Todo el estado vive en guideState.senda (viaja en el guardado
 * y cada modo tiene su propia Senda). En planetas ajenos solo
 * observas: la Senda no interfiere en su evolución.
 * Estilos: assets/css/game-ux.css · Mapa: README-arquitectura.md
 * ============================================================ */
(function(){
"use strict";

var PATHS=[
  {id:"cuerpo",name:"Cuerpo",desc:"Sobrevivir a cualquier clima y cualquier era.",
   tiers:[
     {name:"Raíz profunda",cost:1,effect:"Comida urbana +8 %",
      desc:"Digieren lo que otros no pueden y aprovechan cada cosecha."},
     {name:"Sangre paciente",cost:2,effect:"Evolución +12 % · comida +8 %",
      desc:"Generaciones largas y cuerpos que aguantan hambre, frío y calor."},
     {name:"Piel de eras",cost:3,effect:"Defensa +30 · comida +8 %",
      desc:"Una especie hecha para durar: ni el clima ni el enemigo la mueven."}
   ]},
  {id:"mente",name:"Mente",desc:"Recordar, preguntar y entender el universo.",
   tiers:[
     {name:"Memoria de linaje",cost:1,effect:"Investigación +12 %",
      desc:"Los abuelos enseñan y nada de lo aprendido se pierde."},
     {name:"Curiosidad heredada",cost:2,effect:"Evolución +12 % · investigación +8 %",
      desc:"Cada cría nace preguntando qué hay tras la montaña."},
     {name:"Lenguaje de estrellas",cost:3,effect:"Investigación +12 % · fondos +12 %",
      desc:"Piensan en sistemas: ciencia, comercio y cielo en la misma frase."}
   ]},
  {id:"comunidad",name:"Comunidad",desc:"Crecer juntos y cuidar el mundo que los sostiene.",
   tiers:[
     {name:"Fogata común",cost:1,effect:"Fe +12 %",
      desc:"Se reúnen, cuentan tu historia y la fe crece sola."},
     {name:"Manos que comparten",cost:2,effect:"Fondos +10 % · comida +8 %",
      desc:"Graneros comunes, mercados justos y nadie pasa hambre solo."},
     {name:"Pacto con la tierra",cost:3,effect:"Fe +15 % · evolución +10 %",
      desc:"Cuidan bosques y mares como parte de su propio cuerpo."}
   ]}
];
var DOCTRINES=[
  {id:"guardianes",name:"Guardianes de la Tierra",
   desc:"El planeta primero: bosques, mares y cosechas antes que fábricas.",
   effect:"Comida +15 % · evolución +10 % · fondos −5 %"},
  {id:"sabios",name:"Buscadores del Saber",
   desc:"Escuelas, bibliotecas y laboratorios como templos de la nación.",
   effect:"Investigación +18 % · fe −5 %"},
  {id:"mercaderes",name:"Mercaderes del Alba",
   desc:"Rutas, puertos y mercados: la prosperidad como forma de fe.",
   effect:"Fondos +18 % · comida +8 %"},
  {id:"defensores",name:"Defensores del Umbral",
   desc:"Nadie toca el mundo de El Primero. Murallas, flota y altares.",
   effect:"Defensa +40 · fe +10 %"},
  {id:"sembradores",name:"Sembradores de Estrellas",
   desc:"Mirar al cielo y preparar el salto: ciencia, datos y colonias.",
   effect:"Investigación +12 % · fondos +10 % · datos solos",
   reqTech:55,reqText:"Tecnología 55"}
];
var STAGES=[
  {name:"Planeta desnudo",hint:"Siembra vida en tierra y océano: tú decides cuándo empieza."},
  {name:"Vida primitiva",hint:"Verde y océano vivo: despierta el ecosistema."},
  {name:"Ecosistema",hint:"Herbívoros, depredadores y aves: completa la cadena alimentaria."},
  {name:"Especie sapiente",hint:"Con ecosistema y generaciones, surgirá tu tribu."},
  {name:"Tribus",hint:"Deja que crezcan y funden su primera ciudad."},
  {name:"Ciudades",hint:"Naciones, obras y dinero producido abren la sabiduría."},
  {name:"Era espacial",hint:"Cohetes, estaciones y colonias: rumbo al Tipo IV."}
];

function ensureSenda(){
  if(typeof guideState==="undefined"||!guideState) return {paths:{},doctrine:null,changes:0};
  if(typeof ensureGuideState==="function") ensureGuideState();
  if(!guideState.senda||typeof guideState.senda!=="object")
    guideState.senda={paths:{},doctrine:null,changes:0};
  var s=guideState.senda;
  if(!s.paths||typeof s.paths!=="object") s.paths={};
  PATHS.forEach(function(p){
    s.paths[p.id]=Math.max(0,Math.min(3,Math.floor(s.paths[p.id]||0)));
  });
  if(s.changes===undefined) s.changes=0;
  return s;
}
function pathLevel(id){ return ensureSenda().paths[id]||0; }
function onHome(){
  return !(typeof observerMode==="function"&&observerMode());
}
function clampS(v,a,b){ return v<a?a:v>b?b:v; }

/* ---------- Equilibrio del ecosistema ---------- */
function ecosystem(){
  var st=(typeof stats!=="undefined")?stats:{};
  var veg=clampS((st.vegPct||0)/0.35,0,1);
  var mic=clampS((st.microbePct||0)/0.20,0,1);
  var kinds=0;
  if(st.fish>0)kinds++; if(st.herb>0)kinds++; if(st.pred>0)kinds++;
  if(st.birds>0)kinds++;
  if(typeof humans!=="undefined"&&humans.length)kinds++;
  var diversity=kinds/5;
  var chain=0;
  if(st.herb>0&&st.pred>0){
    var ratio=st.pred/Math.max(1,st.herb);
    chain=ratio<0.08?0.45:ratio<0.35?1:ratio<0.7?0.7:0.35;
  }else if(st.herb>0) chain=0.4;
  var temp=st.meanTemp===undefined?16:st.meanTemp;
  var climateScore=clampS(1-Math.abs(temp-17)/26,0,1);
  var score=Math.round(100*(veg*0.30+mic*0.18+diversity*0.24+chain*0.16+climateScore*0.12));
  var label=score>=78?"Ecosistema radiante":score>=58?"Ecosistema sano":
    score>=38?"Ecosistema frágil":score>=16?"Ecosistema herido":"Planeta en silencio";
  var advice;
  if(!(typeof lifeStarted!=="undefined"&&lifeStarted))
    advice="Siembra vida: bosque en tierra y vida en el océano.";
  else if(veg<0.45) advice="Falta verde: pinta bosque y pradera en tierra fértil.";
  else if(mic<0.4) advice="El océano está vacío: siembra vida en el agua.";
  else if(st.herb===0) advice="Aún no hay herbívoros: crea animales en zona verde.";
  else if(st.pred===0) advice="Sin depredadores la cadena está incompleta.";
  else if(st.birds===0) advice="Faltan aves: el cielo también es parte del equilibrio.";
  else if(climateScore<0.55) advice="El clima aprieta: lluvia y sombra ayudan a recuperarse.";
  else advice="Tu mundo respira en equilibrio: la evolución corre a tu favor.";
  return {score:score,label:label,advice:advice,
    mult:clampS(0.85+score/100*0.40,0.85,1.25)};
}

/* ---------- Memoria genética ---------- */
function adaptationsTotal(){
  var n=0;
  if(typeof speciesEvo!=="undefined")
    Object.keys(speciesEvo).forEach(function(k){
      n+=(speciesEvo[k].adaptations||[]).length;
    });
  return n;
}
function memoryEarned(){
  var st=(typeof stats!=="undefined")?stats:{};
  var n=adaptationsTotal();
  n+=(typeof era!=="undefined")?era:0;
  if(st.cities>=1)n+=1;
  if(st.cities>=3)n+=1;
  if(st.cities>=6)n+=1;
  n+=Math.floor((st.maxTech||0)/25);
  if(st.pop>=5000)n+=1;
  if(st.pop>=20000)n+=1;
  return n;
}
function memorySpent(){
  var s=ensureSenda(),n=0;
  PATHS.forEach(function(p){
    for(var i=0;i<(s.paths[p.id]||0);i++) n+=p.tiers[i].cost;
  });
  return n;
}
function memoryAvailable(){ return Math.max(0,memoryEarned()-memorySpent()); }

/* ---------- Etapa y siguiente salto ---------- */
function stageIndex(){
  if(typeof launched!=="undefined"&&launched) return 6;
  var st=(typeof stats!=="undefined")?stats:{};
  if(st.cities>=1) return 5;
  if((typeof tribes!=="undefined"&&tribes.length)||
     (typeof humans!=="undefined"&&humans.length)) return 4;
  if(st.herb>0||st.pred>0||st.birds>0) return 3;
  if((st.vegPct||0)>0.06) return 2;
  if((st.microbePct||0)>0.02||st.fish>0||
     (typeof lifeStarted!=="undefined"&&lifeStarted)) return 1;
  return 0;
}
function nextJump(){
  var st=(typeof stats!=="undefined")?stats:{};
  if(st.cities>=1&&typeof wisdomSummaryForTribe==="function"&&
     typeof tribes!=="undefined"){
    var best=null,bestTech=-1;
    (typeof cities!=="undefined"?cities:[]).forEach(function(c){
      if(c.tech>bestTech){ bestTech=c.tech; best=tribes[c.tribe]; }
    });
    if(best){
      var sum=wisdomSummaryForTribe(best);
      if(sum.next){
        return {title:"Siguiente puerta: "+sum.next.name,
          text:sum.missing.length
            ?"Falta: "+sum.missing.join(" · ")+". Al abrirla: "+sum.next.unlock
            :"Puerta abierta: tu nación está aprendiendo "+sum.next.name+"."};
      }
      return {title:"Sabiduría completa",
        text:"Todas las habilidades aprendidas: megaproyectos y Tipo IV te esperan."};
    }
  }
  var idx=stageIndex();
  var next=STAGES[Math.min(STAGES.length-1,idx+1)];
  return {title:"Siguiente etapa: "+next.name,text:STAGES[idx].hint};
}

/* ---------- Multiplicadores de la Senda ---------- */
function doctrine(){
  var id=ensureSenda().doctrine;
  return DOCTRINES.filter(function(d){ return d.id===id; })[0]||null;
}
function sendaMult(key){
  if(!onHome()) return 1;
  var c=pathLevel("cuerpo"),m=pathLevel("mente"),k=pathLevel("comunidad");
  var d=doctrine(),mult=1;
  if(key==="evo"){
    mult=ecosystem().mult;
    if(c>=2)mult*=1.12;
    if(m>=2)mult*=1.12;
    if(k>=3)mult*=1.10;
    if(d&&d.id==="guardianes")mult*=1.10;
  }else if(key==="research"){
    if(m>=1)mult*=1.12;
    if(m>=2)mult*=1.08;
    if(m>=3)mult*=1.12;
    if(d&&d.id==="sabios")mult*=1.18;
    if(d&&d.id==="sembradores")mult*=1.12;
  }else if(key==="faith"){
    if(k>=1)mult*=1.12;
    if(k>=3)mult*=1.15;
    if(d&&d.id==="sabios")mult*=0.95;
    if(d&&d.id==="defensores")mult*=1.10;
  }else if(key==="food"){
    if(c>=1)mult*=1.08;
    if(c>=2)mult*=1.08;
    if(c>=3)mult*=1.08;
    if(k>=2)mult*=1.08;
    if(d&&d.id==="guardianes")mult*=1.15;
    if(d&&d.id==="mercaderes")mult*=1.08;
  }else if(key==="funds"){
    if(m>=3)mult*=1.12;
    if(k>=2)mult*=1.10;
    if(d&&d.id==="guardianes")mult*=0.95;
    if(d&&d.id==="mercaderes")mult*=1.18;
    if(d&&d.id==="sembradores")mult*=1.10;
  }
  return mult;
}
function sendaDefense(){
  if(!onHome()) return 0;
  var n=0;
  if(pathLevel("cuerpo")>=3)n+=30;
  var d=doctrine();
  if(d&&d.id==="defensores")n+=40;
  return n;
}

/* Enganches: se suman a los de la tienda (mv-18) sin pisarlos */
if(typeof evoBlessingMult==="function"){
  var baseEvoSenda=evoBlessingMult;
  evoBlessingMult=function(){ return baseEvoSenda()*sendaMult("evo"); };
}
if(typeof researchBlessingMult==="function"){
  var baseResearchSenda=researchBlessingMult;
  researchBlessingMult=function(){ return baseResearchSenda()*sendaMult("research"); };
}
if(typeof faithIncomePerSecond==="function"){
  var baseFaithSenda=faithIncomePerSecond;
  faithIncomePerSecond=function(){ return baseFaithSenda()*sendaMult("faith"); };
}
if(typeof cityFood==="function"){
  var baseFoodSenda=cityFood;
  cityFood=function(c){
    var v=baseFoodSenda(c)*sendaMult("food");
    return v>1.45?1.45:v;
  };
}
if(typeof programFundsRate==="function"){
  var baseFundsSenda=programFundsRate;
  programFundsRate=function(){
    var r=baseFundsSenda();
    r.gross*=sendaMult("funds");
    r.net=r.gross-r.upkeep;
    return r;
  };
}
if(typeof defensePower==="function"){
  var baseDefenseSenda=defensePower;
  defensePower=function(){ return baseDefenseSenda()+sendaDefense(); };
}

/* ---------- Acciones del jugador ---------- */
function choosePath(id){
  var s=ensureSenda();
  var path=PATHS.filter(function(p){ return p.id===id; })[0];
  if(!path) return;
  var lvl=s.paths[id]||0;
  if(lvl>=3) return;
  var tier=path.tiers[lvl];
  if(memoryAvailable()<tier.cost){
    if(typeof toast==="function")
      toast("Te falta Memoria genética: se gana con adaptaciones, eras y saltos de civilización.");
    return;
  }
  s.paths[id]=lvl+1;
  if(typeof guideDirty!=="undefined") guideDirty=true;
  if(typeof toast==="function")
    toast("Evolución guiada: "+tier.name+" · "+tier.effect);
  if(typeof logEvent==="function")
    logEvent("Guías la evolución de tu especie por la rama "+path.name+
      ": «"+tier.name+"» ("+tier.effect+").","major");
  if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
  renderSenda(true);
}
function chooseDoctrine(id){
  var s=ensureSenda();
  var d=DOCTRINES.filter(function(x){ return x.id===id; })[0];
  if(!d||s.doctrine===id) return;
  var st=(typeof stats!=="undefined")?stats:{};
  if(!(st.cities>=1)){
    if(typeof toast==="function") toast("La doctrina nace con tu primera ciudad.");
    return;
  }
  if(d.reqTech&&(st.maxTech||0)<d.reqTech){
    if(typeof toast==="function") toast("Esa doctrina pide "+d.reqText+".");
    return;
  }
  if(s.doctrine&&typeof spendFaith==="function"&&!spendFaith(40)) return;
  s.doctrine=id; s.changes=(s.changes||0)+1;
  if(typeof guideDirty!=="undefined") guideDirty=true;
  if(typeof toast==="function") toast("Doctrina: "+d.name+" · "+d.effect);
  if(typeof logEvent==="function")
    logEvent("Inspiras a tu civilización con la doctrina «"+d.name+
      "» ("+d.effect+"). Tus naciones la viven a su manera.","major");
  if(typeof sfx!=="undefined"&&sfx.bless) sfx.bless();
  renderSenda(true);
}

/* ---------- Panel de la Senda ---------- */
function escS(v){
  return String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
var sendaSignature="";
function renderSenda(force){
  var box=document.getElementById("sendaVida");
  if(!box) return;
  if(typeof paneVisible==="function"&&!paneVisible("evolucion")&&!force) return;
  var eco=ecosystem(),idx=stageIndex(),jump=nextJump();
  var mem=memoryAvailable(),s=ensureSenda();
  var st=(typeof stats!=="undefined")?stats:{};
  var signature=[idx,eco.score,mem,s.paths.cuerpo,s.paths.mente,s.paths.comunidad,
    s.doctrine,st.cities,Math.floor(st.maxTech||0),jump.title].join("|");
  if(!force&&signature===sendaSignature) return;
  sendaSignature=signature;
  var html='<h3>Senda de la Vida</h3>'+
    '<p class="senda-sub">Tu sistema de evolución y civilización: cuida el '+
    'ecosistema, guía a tu especie con Memoria genética y da un rumbo a tu '+
    'civilización. Ellos viven su historia; tú marcas la dirección.</p>';
  html+='<div class="senda-stages">'+STAGES.map(function(stage,i){
    return '<span class="senda-stage'+(i<idx?" done":i===idx?" now":"")+'">'+
      escS(stage.name)+"</span>";
  }).join("")+"</div>";
  html+='<div class="senda-grid">'+
    '<div class="senda-card"><h4>Equilibrio del ecosistema</h4>'+
      '<span class="senda-big">'+eco.score+" / 100</span>"+
      '<div class="senda-meter"><i style="width:'+eco.score+'%"></i></div>'+
      "<p><strong>"+escS(eco.label)+".</strong> Evolución ×"+
      eco.mult.toFixed(2).replace(".",",")+". "+escS(eco.advice)+"</p></div>"+
    '<div class="senda-card"><h4>Memoria genética</h4>'+
      '<span class="senda-big">'+mem+"</span>"+
      "<p>Se gana con adaptaciones ("+adaptationsTotal()+"), eras y saltos de "+
      "civilización. Gástala en las ramas de abajo: tu especie evoluciona "+
      "hacia donde tú decidas.</p></div>"+
    "</div>";
  html+='<div class="senda-next"><strong>'+escS(jump.title)+"</strong><p>"+
    escS(jump.text)+"</p></div>";
  html+='<div class="senda-paths">'+PATHS.map(function(p){
    var lvl=s.paths[p.id]||0,next=p.tiers[lvl];
    var pips="";
    for(var i=0;i<3;i++) pips+='<i class="'+(i<lvl?"on":"")+'"></i>';
    return '<div class="senda-card"><h4>Rama '+escS(p.name)+"</h4>"+
      '<span class="mv-pips">'+pips+"</span>"+
      "<p>"+escS(p.desc)+
      (next?"<br><strong>Siguiente: "+escS(next.name)+"</strong> · "+
        escS(next.effect)+". "+escS(next.desc):"<br><strong>Rama completa.</strong>")+
      "</p>"+
      (next
        ?'<button type="button" class="senda-btn" data-senda-path="'+p.id+'"'+
          (mem<next.cost||!onHome()?" disabled":"")+">Evolucionar · "+
          next.cost+" de Memoria</button>"
        :'<button type="button" class="senda-btn ghost" disabled>Rama completa</button>')+
      "</div>";
  }).join("")+"</div>";
  html+='<h3 style="margin-top:16px">Doctrina de civilización</h3>'+
    '<p class="senda-sub">'+(st.cities>=1
      ?"El rumbo que inspiras a tus naciones. La primera es gratis; cambiarla cuesta 40 de fe."
      :"Nacerá con tu primera ciudad: el rumbo que inspirarás a tus naciones.")+"</p>";
  html+='<div class="senda-doctrines">'+DOCTRINES.map(function(d){
    var active=s.doctrine===d.id;
    var locked=!(st.cities>=1)||(d.reqTech&&(st.maxTech||0)<d.reqTech);
    return '<div class="senda-card"><h4>'+escS(d.name)+"</h4><p>"+escS(d.desc)+
      "<br><strong>"+escS(d.effect)+"</strong>"+
      (d.reqText?"<br>Pide "+escS(d.reqText)+".":"")+"</p>"+
      '<button type="button" class="senda-btn'+(active?" active":"")+
      '" data-senda-doctrine="'+d.id+'"'+(active||locked||!onHome()?" disabled":"")+">"+
      (active?"Doctrina activa":locked?"Aún no disponible":"Inspirar doctrina")+
      "</button></div>";
  }).join("")+"</div>";
  box.innerHTML=html;
}
function initSenda(){
  var box=document.getElementById("sendaVida");
  if(box&&!box.dataset.sendaBound){
    box.dataset.sendaBound="1";
    box.addEventListener("click",function(e){
      var p=e.target.closest("[data-senda-path]");
      if(p){ choosePath(p.dataset.sendaPath); return; }
      var d=e.target.closest("[data-senda-doctrine]");
      if(d) chooseDoctrine(d.dataset.sendaDoctrine);
    });
  }
  renderSenda(true);
  setInterval(function(){
    /* Sembradores de Estrellas: los datos llegan solos */
    var d=doctrine();
    if(d&&d.id==="sembradores"&&onHome()&&
       typeof started!=="undefined"&&started&&
       !(typeof paused!=="undefined"&&paused)&&
       typeof ensureProgram==="function"){
      var prog=ensureProgram();
      if(prog) prog.data=(prog.data||0)+0.4;
    }
    renderSenda(false);
  },3000);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",initSenda);
else initSenda();

window.MVSenda={
  state:ensureSenda,
  ecosystem:ecosystem,
  memory:memoryAvailable,
  stage:stageIndex,
  render:function(){ renderSenda(true); }
};
})();
