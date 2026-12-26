/* ============================================================
 * Mundo Vivo 3D · 31 · Universo privado conectable y tiempo
 * ------------------------------------------------------------
 * Decisión confirmada por el dueño (2026-12-20): universos
 * privados conectables y tiempo acelerado configurable. Cada
 * jugador tendrá su propio universo —su semilla, sus
 * civilizaciones y su historia— y podrá descubrir, visitar,
 * comerciar o luchar con universos de otros exiliados cuando
 * exista la versión con servidor, que conservará el estado
 * oficial y simulará la evolución aunque el jugador cierre el
 * navegador. Creativo ∞ queda sellado para siempre: nada suyo
 * se conecta ni pasa a otro universo, sería trampa.
 *
 * En esta versión estática no hay servidor ni otros jugadores,
 * y no se simulan jugadores falsos. Lo que sí manda ya:
 *   · La regla y tu preferencia de conexión viajan en el
 *     guardado (guideState.universe, mv-02), listas para que el
 *     servidor las adopte tal cual.
 *   · El ritmo del tiempo es configurable (Sin avance /
 *     Tranquilo / Recomendado / Acelerado) y se aplica de
 *     verdad al importar tu partida descargada: el tiempo real
 *     transcurrido desde que guardaste se convierte a años
 *     simulados a ese ritmo (con tope por regreso) y el mundo
 *     amanece avanzado con el mismo motor de segundo plano de
 *     mv-10 (materializeBackground), dejando el Informe del
 *     universo en Reportes y en la Crónica.
 *   · Con el servidor, este mismo ritmo gobernará el worker de
 *     simulación sin descargar nada.
 *
 * Se engancha envolviendo loadSaveText (mv-10).
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* Días simulados por minuto real según el ritmo elegido.
   Recomendado es el ejemplo confirmado: 1 minuto real = 1 día
   simulado; un día sin entrar ≈ 3,9 años y 15 días ≈ 59 años. */
var UNIVERSE_RATES={
  "sin-avance":{label:"Sin avance",daysPerMinute:0,
    perMinute:"tu universo te espera tal cual lo dejaste"},
  "tranquilo":{label:"Tranquilo",daysPerMinute:0.25,
    perMinute:"1 minuto real = 6 horas simuladas"},
  "recomendado":{label:"Recomendado",daysPerMinute:1,
    perMinute:"1 minuto real = 1 día simulado"},
  "acelerado":{label:"Acelerado",daysPerMinute:7,
    perMinute:"1 minuto real = 7 días simulados"}
};
var UNIVERSE_CATCHUP_CAP_YEARS=120;  /* tope de avance por regreso */
var UNIVERSE_CATCHUP_MIN_REAL_MS=20*60*1000;
var UNIVERSE_CATCHUP_MIN_YEARS=0.05;

function universeState(){
  ensureGuideState();
  return guideState.universe;
}
function universeRate(){
  var u=universeState();
  return UNIVERSE_RATES[u.timeRate]||UNIVERSE_RATES.recomendado;
}
function universeYearsFor(realMs){
  var rate=universeRate();
  if(!rate.daysPerMinute||!(realMs>0)) return 0;
  var simDays=(realMs/60000)*rate.daysPerMinute;
  return Math.min(simDays/365,UNIVERSE_CATCHUP_CAP_YEARS);
}
function universeFmtYears(years){
  if(years<1) return Math.max(1,Math.round(years*365))+" días simulados";
  if(years<10) return years.toFixed(1).replace(".",",")+" años simulados";
  return Math.round(years)+" años simulados";
}
function universeFmtReal(ms){
  var min=ms/60000;
  if(min<90) return Math.round(min)+" minutos";
  var hours=min/60;
  if(hours<48) return (Math.round(hours*10)/10).toString().replace(".",",")+" horas";
  var days=hours/24;
  return (days<10?(Math.round(days*10)/10).toString().replace(".",","):Math.round(days))+" días";
}
function universeRatePreviewText(){
  var rate=universeRate();
  if(!rate.daysPerMinute)
    return "Sin avance: al importar tu partida, tu universo seguirá exactamente donde lo dejaste, pase el tiempo que pase.";
  var day=universeYearsFor(24*60*60*1000);
  var fortnight=universeYearsFor(15*24*60*60*1000);
  return "A ritmo "+rate.label.toLowerCase()+": "+rate.perMinute+
    ". Un día sin entrar ≈ "+universeFmtYears(day)+
    "; 15 días ≈ "+universeFmtYears(fortnight)+
    " (tope de "+UNIVERSE_CATCHUP_CAP_YEARS+" años por regreso, para que ninguna ausencia arrase tu historia de golpe).";
}
function syncUniverseUI(){
  var u=universeState();
  document.querySelectorAll("[data-universe-rate]").forEach(function(b){
    b.setAttribute("aria-pressed",
      b.dataset.universeRate===u.timeRate?"true":"false");
  });
  var preview=$("universeRatePreview");
  if(preview) preview.textContent=universeRatePreviewText();
  var sw=$("universeConnectableSwitch");
  var desc=$("universeConnectableDesc");
  var creative=(typeof isCreative==="function"&&isCreative());
  if(sw){
    sw.setAttribute("aria-checked",creative?"false":(u.connectable?"true":"false"));
    sw.disabled=creative;
  }
  if(desc){
    desc.textContent=creative?
      "Creativo ∞ está sellado: su universo no se conecta con ninguno ni nada suyo pasa a otro modo, sería trampa. Tu preferencia de conexión se guarda para Historia y Solitario.":
      u.connectable?
        "Tu universo aceptará conexiones cuando exista el servidor: otros exiliados podrán descubrirlo y tú los suyos. Apágalo y quedará sellado.":
        "Tu universo está sellado: nadie podrá descubrirlo ni visitarlo cuando exista el servidor. Enciéndelo para volver a ser conectable.";
  }
}

/* Los demás mundos de tu sistema también vivieron sin ti: su
   ficha avanza con las mismas tasas por año de mv-10 y los
   planetas visitados acumulan años que se materializan al
   bajar a ellos. Sin eventos aleatorios de relleno: el informe
   solo cuenta lo que el motor movió de verdad. */
function universeAdvanceSystem(years,current){
  if(typeof SYS==="undefined"||!SYS||!(years>0)) return;
  SYS.year+=years;
  SYS.planets.forEach(function(p){
    p.angle+=years*42*(p.speed||0);
    p.rot+=years*42*(p.rotSpeed||0);
    if(p===current) return;
    if(p.visited){
      p.bgYears=(p.bgYears||0)+years;
      p.bgSeconds=(p.bgSeconds||0)+years*42;
    }
    if(!p.race) return;
    var rate=0.00042*42*(0.5+p.happiness)*
      (p.race.trait==="científicos"?1.45:1)*
      ((p.dna&&p.dna.planetPace)?p.dna.planetPace:1)*
      (p.lifeSource==="chispa"?1.18:1)*(p.evoBonus||1);
    var left=years;
    while(left>0){
      var step=Math.min(1,left);
      var drag=p.tech>9?0.16:p.tech>8?0.34:p.tech>6.5?0.58:1;
      p.tech=clamp(p.tech+step*rate*(1.05-p.tech/12)*drag,0,10);
      var cap=Math.pow(10,7.4+p.tech*0.42);
      p.pop+=p.pop*step*0.00045*42*(0.4+p.happiness)*
        (p.evoBonus||1)*(1-p.pop/cap);
      if(!(p.pop>=0)) p.pop=0;
      p.military=clamp(p.military+
        step*42*(p.race.trait==="belicosos"?0.05:0.015)*p.tech,0,400);
      left-=step;
    }
    p.happiness=clamp(p.happiness+
      (0.66+(p.allyHappiness||0)-p.happiness)*
      Math.min(1,years*0.004*42),0.08,0.98);
    p.lastTechLevel=Math.floor(clamp(p.tech,0,10));
  });
}

/* Al volver, tu universo no te esperó congelado: el tiempo real
   desde el guardado se convierte a años simulados a tu ritmo y
   se materializa con el motor de segundo plano. Devuelve el
   informe o null si no tocaba avanzar. */
function universeCatchUp(savedAtIso){
  if(!started) return null;
  var savedAt=Date.parse(savedAtIso||"");
  if(!isFinite(savedAt)) return null;
  var realMs=Date.now()-savedAt;
  if(realMs<UNIVERSE_CATCHUP_MIN_REAL_MS) return null;
  var rate=universeRate();
  var rawYears=(realMs/60000)*rate.daysPerMinute/365;
  var years=universeYearsFor(realMs);
  if(years<UNIVERSE_CATCHUP_MIN_YEARS) return null;
  var current=(typeof currentSysPlanet==="function")?currentSysPlanet():null;
  var result=null;
  if(current){
    current.bgYears=(current.bgYears||0)+years;
    current.bgSeconds=(current.bgSeconds||0)+years*42;
    result=materializeBackground(current);
  }else{
    result=materializeBackground(
      {isHome:true,bgYears:years,bgSeconds:years*42});
  }
  universeAdvanceSystem(years,current);
  var u=universeState();
  u.lastCatchUpAt=new Date().toISOString();
  u.catchUps=(u.catchUps||0)+1;
  var capped=rawYears>UNIVERSE_CATCHUP_CAP_YEARS;
  var body="Volviste tras "+universeFmtReal(realMs)+
    " y tu universo privado avanzó "+universeFmtYears(years)+
    " a ritmo "+rate.label.toLowerCase()+" ("+rate.perMinute+")"+
    (capped?", con el tope de "+UNIVERSE_CATCHUP_CAP_YEARS+
      " años por regreso aplicado":"")+".";
  if(result){
    body+=" Ahora: población visible "+
      Math.round(result.pop).toLocaleString("es")+
      ", "+result.cities+(result.cities===1?" ciudad":" ciudades")+
      " y tecnología máxima "+Math.round(result.tech)+".";
    if(result.founded)
      body+=" Mientras no estabas se fundó "+result.founded+".";
  }
  body+=" El ritmo se cambia en Opciones → Tu universo.";
  if(typeof advisorSay==="function")
    advisorSay("info","Informe del universo",body,null,false);
  if(typeof logEvent==="function")
    logEvent("Informe del universo: tras "+universeFmtReal(realMs)+
      " fuera, tu universo avanzó "+universeFmtYears(years)+
      " a ritmo "+rate.label.toLowerCase()+".","major");
  toast("Tu universo avanzó "+universeFmtYears(years)+
    " sin ti. Informe en Reportes.");
  return {years:years,realMs:realMs,result:result};
}

var _universeOrigLoadSaveText=
  (typeof loadSaveText==="function")?loadSaveText:null;
if(_universeOrigLoadSaveText){
  loadSaveText=function(text){
    var m=/"savedAt":"([^"]+)"/.exec(String(text||""));
    _universeOrigLoadSaveText(text);
    syncUniverseUI();
    if(m) universeCatchUp(m[1]);
  };
}

document.querySelectorAll("[data-universe-rate]").forEach(function(btn){
  btn.addEventListener("click",function(){
    var u=universeState();
    u.timeRate=btn.dataset.universeRate;
    syncUniverseUI();
    toast("Ritmo del tiempo: "+universeRate().label+" · "+
      universeRate().perMinute);
    vibrate(8);
  });
});
var _universeSwitch=$("universeConnectableSwitch");
if(_universeSwitch){
  _universeSwitch.addEventListener("click",function(){
    var u=universeState();
    u.connectable=!u.connectable;
    syncUniverseUI();
    toast(u.connectable?
      "Tu universo es privado y conectable: aceptará conexiones cuando exista el servidor.":
      "Tu universo queda sellado: nadie podrá descubrirlo ni visitarlo.");
    vibrate(8);
  });
}
["settingsBtn","overlaySettingsBtn"].forEach(function(id){
  var btn=$(id);
  if(btn) btn.addEventListener("click",syncUniverseUI);
});
syncUniverseUI();
