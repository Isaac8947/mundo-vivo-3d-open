/* ============================================================
 * Mundo Vivo 3D · 15 · Benchmark de rendimiento
 * ------------------------------------------------------------
 * Mide el juego real durante 10 segundos mientras el jugador se
 * mueve por el planeta: FPS medio, peor tramo, tiempo de
 * fotograma, draw calls, triangulos, instancias vivas, personajes
 * activos por nivel LOD, sectores urbanos y memoria GPU/JS cuando
 * el navegador la expone.
 *
 * No cambia la calidad ni fuerza una escena artificial: si el
 * gobernador automatico actua durante la medicion, el informe lo
 * muestra. Sirve para saber exactamente cuando una mejora visual
 * empieza a perjudicar un celular concreto.
 *
 * Ambito compartido: script clasico, orden numerico, sin let/const
 * de nivel superior. Mapa: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

var BENCHMARK_DURATION_MS=10000;
var benchmarkState={
  running:false,raf:0,startedAt:0,lastAt:0,lastRenderFrame:-1,
  frameMs:[],drawCalls:[],triangles:[],characters:[],instances:[],
  startSnapshot:null,result:null,report:"",hideTimer:null
};

function benchmarkAverage(values){
  if(!values.length) return 0;
  var sum=0;
  values.forEach(function(v){ sum+=v; });
  return sum/values.length;
}
function benchmarkMax(values){
  var max=0;
  values.forEach(function(v){ if(v>max) max=v; });
  return max;
}
function benchmarkPercentile(values,p){
  if(!values.length) return 0;
  var sorted=values.slice().sort(function(a,b){ return a-b; });
  var index=Math.min(sorted.length-1,Math.max(0,Math.ceil(p*sorted.length)-1));
  return sorted[index];
}
function benchmarkMb(bytes){
  return (bytes/1048576).toFixed(1).replace(".",",")+" MB";
}

/* Foto instantanea del render. renderer.info se reinicia en cada
   render, asi que draw calls/triangulos son los del ultimo fotograma
   dibujado (planeta o sistema solar, segun la vista). */
function collectPerfSnapshot(){
  if(typeof three==="undefined"||!three.ready) return null;
  var info=three.renderer.info;
  var render=info.render||{};
  var memory=info.memory||{};
  var activeInstances=0,capacityInstances=0;
  [three.treeParts,three.cityParts,three.creatureParts,
   three.vehicleParts,three.fxParts].forEach(function(parts){
    if(typeof walkParts==="function") walkParts(parts,function(part){
      activeInstances+=part.count||0;
      capacityInstances+=part.cap||0;
    });
  });
  var characters=three.characterLodInfo||{
    registered:animals.length+humans.length,full:0,simple:0,far:0,
    animated:0,impostor:animals.length+humans.length,budget:0
  };
  var dpr=three.renderer.getPixelRatio();
  var heapMb=(window.performance&&performance.memory&&
    performance.memory.usedJSHeapSize)
    ?performance.memory.usedJSHeapSize/1048576:null;
  return {
    fps:perf.fps,
    frameMs:perf.emaMs,
    drawCalls:render.calls||0,
    triangles:render.triangles||0,
    points:render.points||0,
    lines:render.lines||0,
    geometries:memory.geometries||0,
    textures:memory.textures||0,
    programs:info.programs?info.programs.length:0,
    activeInstances:activeInstances,
    capacityInstances:capacityInstances,
    instanceBufferBytes:capacityInstances*19*4,
    characters:characters,
    cityLod:three.lodInfo||null,
    qualityMode:SETTINGS.quality,
    tier:effectiveTier(),
    tierName:TIER_NAMES[effectiveTier()],
    renderScale:SETTINGS.quality==="auto"?perf.renderScale:1,
    dpr:dpr,
    resolution:Math.round(stage.clientWidth*dpr)+"×"+
      Math.round(stage.clientHeight*dpr),
    textureSize:TEX_W,
    facadeSize:three.facadeTextureSize||qualityParams().facade,
    shadows:shadowsAllowed()?qualityParams().shadow:0,
    geometryTier:three.geometryTier,
    view:(typeof viewMode!=="undefined"&&viewMode==="system")?"sistema solar":"planeta",
    altitude:camDist-1,
    cities:cities.length,
    humans:humans.length,
    animals:animals.length,
    heapMb:heapMb
  };
}

function updateBenchmarkReadout(){
  var dialog=$("settingsDialog");
  if(!dialog||dialog.hidden) return;
  var snap=collectPerfSnapshot();
  if(!snap) return;
  setText($("perfDraw"),fmt(snap.drawCalls));
  setText($("perfTriangles"),fmt(snap.triangles));
  setText($("perfInstances"),fmt(snap.activeInstances)+" / "+fmt(snap.capacityInstances));
  setText($("perfCharacters"),
    snap.characters.animated+" 2D · "+snap.characters.full+"/"+
    snap.characters.simple+"/"+snap.characters.far+" · "+
    snap.characters.impostor+" fondo");
  setText($("perfMemory"),
    snap.geometries+" geo · "+snap.textures+" tex"+
    (snap.heapMb===null?"":" · JS "+snap.heapMb.toFixed(0)+" MB"));
}

function setBenchmarkPill(text,actionLabel,visible){
  var pill=$("benchmarkPill"),label=$("benchmarkPillText"),
      action=$("benchmarkPillAction");
  if(!pill) return;
  if(label) label.textContent=text||"";
  if(action) action.textContent=actionLabel||"Cancelar";
  pill.hidden=!visible;
}
function setBenchmarkStatus(text){
  var status=$("benchmarkStatus");
  if(status) status.textContent=text;
}

function startBenchmark(){
  if(benchmarkState.running) return;
  if(typeof three==="undefined"||!three.ready){
    toast("WebGL 3D no está disponible para medir.",{priority:"respuesta"});
    return;
  }
  if(benchmarkState.hideTimer){
    clearTimeout(benchmarkState.hideTimer);
    benchmarkState.hideTimer=null;
  }
  benchmarkState.running=true;
  benchmarkState.startedAt=performance.now();
  benchmarkState.lastAt=0;
  benchmarkState.lastRenderFrame=-1;
  benchmarkState.frameMs=[];
  benchmarkState.drawCalls=[];
  benchmarkState.triangles=[];
  benchmarkState.characters=[];
  benchmarkState.instances=[];
  benchmarkState.startSnapshot=collectPerfSnapshot();
  benchmarkState.result=null;
  benchmarkState.report="";
  var copyBtn=$("benchmarkCopyBtn");
  if(copyBtn) copyBtn.disabled=true;
  var report=$("benchmarkReport");
  if(report){ report.hidden=true; report.textContent=""; }
  setBenchmarkStatus("Midiendo durante 10 segundos. Mueve la cámara y haz zoom: la prueba usa tu partida real.");
  setBenchmarkPill("Benchmark · 10 s · mueve la cámara y haz zoom","Cancelar",true);
  closeDialog($("settingsDialog"));
  benchmarkState.raf=requestAnimationFrame(benchmarkFrame);
}

function benchmarkFrame(now){
  if(!benchmarkState.running) return;
  if(benchmarkState.lastAt){
    var ms=now-benchmarkState.lastAt;
    if(ms>0&&ms<250) benchmarkState.frameMs.push(ms);
  }
  benchmarkState.lastAt=now;
  var snap=collectPerfSnapshot();
  var renderFrame=three.renderer.info.render.frame;
  if(snap&&renderFrame!==benchmarkState.lastRenderFrame){
    benchmarkState.lastRenderFrame=renderFrame;
    benchmarkState.drawCalls.push(snap.drawCalls);
    benchmarkState.triangles.push(snap.triangles);
    benchmarkState.characters.push(snap.characters.animated);
    benchmarkState.instances.push(snap.activeInstances);
  }
  var elapsed=now-benchmarkState.startedAt;
  var remaining=Math.max(0,Math.ceil((BENCHMARK_DURATION_MS-elapsed)/1000));
  setBenchmarkPill(
    "Benchmark · "+remaining+" s · "+Math.round(perf.fps)+" FPS · "+
    fmt(snap?snap.drawCalls:0)+" draw calls",
    "Cancelar",true);
  if(elapsed>=BENCHMARK_DURATION_MS){
    finishBenchmark();
    return;
  }
  benchmarkState.raf=requestAnimationFrame(benchmarkFrame);
}

function cancelBenchmark(){
  if(!benchmarkState.running) return;
  benchmarkState.running=false;
  if(benchmarkState.raf) cancelAnimationFrame(benchmarkState.raf);
  setBenchmarkPill("","Cancelar",false);
  setBenchmarkStatus("Benchmark cancelado. Puedes repetirlo cuando quieras.");
}

function finishBenchmark(){
  benchmarkState.running=false;
  if(benchmarkState.raf) cancelAnimationFrame(benchmarkState.raf);
  var end=collectPerfSnapshot();
  var start=benchmarkState.startSnapshot||end;
  var frameMs=benchmarkState.frameMs;
  var avgFrame=benchmarkAverage(frameMs);
  var avgFps=avgFrame?1000/avgFrame:0;
  var p95Frame=benchmarkPercentile(frameMs,0.95);
  var p99Frame=benchmarkPercentile(frameMs,0.99);
  var result={
    avgFps:avgFps,
    p95Fps:p95Frame?1000/p95Frame:0,
    low1Fps:p99Frame?1000/p99Frame:0,
    avgFrameMs:avgFrame,
    p95FrameMs:p95Frame,
    avgDrawCalls:benchmarkAverage(benchmarkState.drawCalls),
    maxDrawCalls:benchmarkMax(benchmarkState.drawCalls),
    avgTriangles:benchmarkAverage(benchmarkState.triangles),
    maxTriangles:benchmarkMax(benchmarkState.triangles),
    avgCharacters:benchmarkAverage(benchmarkState.characters),
    avgInstances:benchmarkAverage(benchmarkState.instances),
    samples:frameMs.length,
    start:start,end:end
  };
  benchmarkState.result=result;
  benchmarkState.report=makeBenchmarkReport(result);
  var report=$("benchmarkReport");
  if(report){
    report.textContent=benchmarkState.report;
    report.hidden=false;
  }
  var copyBtn=$("benchmarkCopyBtn");
  if(copyBtn) copyBtn.disabled=false;
  setBenchmarkStatus(
    "Resultado: "+avgFps.toFixed(1).replace(".",",")+" FPS medios · "+
    fmt(result.avgDrawCalls)+" draw calls · "+fmt(result.avgTriangles)+
    " triángulos. El informe completo queda aquí para copiarlo.");
  setBenchmarkPill(
    "Benchmark listo · "+avgFps.toFixed(1).replace(".",",")+" FPS · "+
    fmt(result.avgDrawCalls)+" draw calls",
    "Ver informe",true);
  benchmarkState.hideTimer=setTimeout(function(){
    benchmarkState.hideTimer=null;
    if(!benchmarkState.running) setBenchmarkPill("","Ver informe",false);
  },14000);
  updateBenchmarkReadout();
}

function makeBenchmarkReport(result){
  var start=result.start,end=result.end;
  var city=end.cityLod
    ?end.cityLod.loaded+" sectores · "+end.cityLod.used+"/"+end.cityLod.budget+" lotes"
    :"sin ciudades cargadas";
  var lines=[
    "Mundo Vivo 3D · Benchmark de rendimiento",
    "Fecha: "+new Date().toLocaleString("es-CO"),
    "Duración: 10 s · muestras: "+result.samples,
    "",
    "FPS medio: "+result.avgFps.toFixed(1),
    "FPS p95 (tramo exigente): "+result.p95Fps.toFixed(1),
    "FPS 1% bajo aprox.: "+result.low1Fps.toFixed(1),
    "Fotograma medio: "+result.avgFrameMs.toFixed(2)+" ms",
    "Fotograma p95: "+result.p95FrameMs.toFixed(2)+" ms",
    "Draw calls: "+fmt(result.avgDrawCalls)+" medios · "+fmt(result.maxDrawCalls)+" máx.",
    "Triángulos: "+fmt(result.avgTriangles)+" medios · "+fmt(result.maxTriangles)+" máx.",
    "Instancias vivas: "+fmt(result.avgInstances)+" medias · "+
      fmt(end.activeInstances)+" al final / "+fmt(end.capacityInstances)+" capacidad",
    "Buffers instanciados reservados: "+benchmarkMb(end.instanceBufferBytes),
    "Personajes 3D activos: "+result.avgCharacters.toFixed(1)+" medios · "+
      end.characters.animated+" al final ("+end.characters.full+" cerca / "+
      end.characters.simple+" media / "+end.characters.far+" lejos / "+
      end.characters.impostor+" en fondo)",
    "LOD urbano: "+city,
    "",
    "Calidad: "+end.qualityMode+" · "+start.tierName+" → "+end.tierName,
    "Resolución interna: "+end.resolution+" · DPR "+end.dpr.toFixed(2)+
      " · escala "+Math.round(end.renderScale*100)+"%",
    "Texturas: planeta "+end.textureSize+" · fachadas "+end.facadeSize+
      " · sombras "+(end.shadows?end.shadows:"sin sombras"),
    "Memoria GPU registrada: "+end.geometries+" geometrías · "+
      end.textures+" texturas · "+end.programs+" programas",
    "Memoria JS: "+(end.heapMb===null?"no expuesta por el navegador":
      end.heapMb.toFixed(1)+" MB"),
    "Vista: "+end.view+" · altitud "+end.altitude.toFixed(2),
    "Mundo: "+end.cities+" ciudades · "+end.humans+" habitantes · "+
      end.animals+" animales",
    "Pantalla: "+window.innerWidth+"×"+window.innerHeight+
      " · DPR del dispositivo "+(window.devicePixelRatio||1)+
      " · núcleos "+(navigator.hardwareConcurrency||"—")+
      " · memoria del dispositivo "+
      (navigator.deviceMemory?navigator.deviceMemory+" GB aprox.":"—")
  ];
  return lines.join("\n");
}

function copyBenchmarkReport(){
  if(!benchmarkState.report) return;
  function done(){
    toast("Informe de rendimiento copiado.",{priority:"respuesta"});
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(benchmarkState.report).then(done).catch(function(){
      copyBenchmarkReportFallback(done);
    });
  }else{
    copyBenchmarkReportFallback(done);
  }
}
function copyBenchmarkReportFallback(done){
  var area=document.createElement("textarea");
  area.value=benchmarkState.report;
  area.setAttribute("readonly","");
  area.style.position="fixed";
  area.style.opacity="0";
  document.body.appendChild(area);
  area.select();
  try{ document.execCommand("copy"); done(); }
  catch(err){ toast("No se pudo copiar el informe.",{priority:"respuesta"}); }
  area.remove();
}

var benchmarkBtn=$("benchmarkBtn");
if(benchmarkBtn) benchmarkBtn.addEventListener("click",startBenchmark);
var benchmarkCopyBtn=$("benchmarkCopyBtn");
if(benchmarkCopyBtn) benchmarkCopyBtn.addEventListener("click",copyBenchmarkReport);
var benchmarkPillAction=$("benchmarkPillAction");
if(benchmarkPillAction) benchmarkPillAction.addEventListener("click",function(){
  if(benchmarkState.running){
    cancelBenchmark();
    return;
  }
  setBenchmarkPill("","Ver informe",false);
  openDialog($("settingsDialog"));
  setTimeout(function(){
    var box=$("benchmarkBox");
    if(box) box.scrollIntoView({block:"center",behavior:SETTINGS.reduceMotion?"auto":"smooth"});
  },80);
});
var benchmarkPillClose=$("benchmarkPillClose");
if(benchmarkPillClose) benchmarkPillClose.addEventListener("click",function(){
  if(benchmarkState.running) cancelBenchmark();
  else setBenchmarkPill("","Ver informe",false);
});
