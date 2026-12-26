/* ============================================================
 * Mundo Vivo 3D · 04 · Audio, generacion del planeta y textura
 * ------------------------------------------------------------
 * Sonido y musica calmada procedural, avisos y cronica, generacion
 * del planeta por semilla, pintado de la textura mundial (1K-4K),
 * estadisticas, eras y objetivos.
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Sonido y música =================
   «El Umbral en calma», la música del juego: una pieza original,
   calmada y relajante, generada en vivo con WebAudio. Ocho acordes
   cálidos (Si menor → Sol → Re → La…) respiran ocho segundos cada
   uno bajo un piano suave que deja caer notas con mucha reverberación,
   un bajo redondo, aire casi inaudible y, cuando el mundo verdea,
   pájaros lejanos. Nunca se repite igual del todo: cada vuelta
   cambia el arpegio y, al subir de era, aparecen destellos nuevos.
   Nace solo tras el primer toque (política del navegador), se apaga
   en Opciones → Música relajante y baja sola durante la cinemática
   de origen y la caída por el portal. */
var audioCtx=null, muted=false, masterGain=null;
var musicGain=null, musicBus=null, musicReverbIn=null, musicDelayIn=null;
var musicTimer=null, musicNextBar=0, musicBar=0, musicSources=[];
var musicAnnounced=false, arrivalDuck=false;
var MUSIC_BAR=8; /* segundos por acorde: respiración lenta */
var MUSIC_CHORDS=[
  {root:47,pad:[59,62,66,73],arp:[66,69,73,76],
   melody:[[1.2,74,1],[3.4,71,.85],[5.6,69,.8]]},              /* Si menor 9 */
  {root:43,pad:[55,59,62,66],arp:[62,66,71,74],
   melody:[[1.6,71,.9],[4.0,74,.95],[6.2,71,.75]]},            /* Sol mayor 7 */
  {root:38,pad:[57,62,64,66],arp:[66,69,74,76],
   melody:[[1.2,76,.85],[3.8,74,.95],[6.0,69,.8]]},            /* Re add9 */
  {root:45,pad:[57,61,64,71],arp:[64,69,73,76],
   melody:[[2.0,73,.9],[4.6,71,.85],[6.4,69,.75]]},            /* La add9 */
  {root:40,pad:[55,59,62,66],arp:[62,66,71,74],
   melody:[[1.4,71,.9],[3.6,74,.95],[5.8,71,.8]]},             /* Mi menor 9 */
  {root:42,pad:[57,61,64,66],arp:[64,69,73,76],
   melody:[[1.8,73,.9],[4.2,69,.85],[6.2,66,.75]]},            /* Fa# menor 7 */
  {root:43,pad:[55,59,62,66],arp:[59,62,66,71],
   melody:[[1.2,74,.95],[3.4,71,.85],[5.6,66,.75]]},           /* Sol mayor 7 */
  {root:45,pad:[57,61,64,71],arp:[61,64,69,73],
   melody:[[2.2,69,.85],[4.8,66,.8]]}                          /* La add9 → vuelve */
];
function ensureAudio(){
  if(!audioCtx){
    var AC=window.AudioContext||window.webkitAudioContext;
    if(AC){
      audioCtx=new AC();
      masterGain=audioCtx.createGain();
      masterGain.gain.value=SETTINGS.volume/100;
      masterGain.connect(audioCtx.destination);
    }
  }
  if(audioCtx&&audioCtx.state==="suspended") audioCtx.resume();
  if(audioCtx&&SETTINGS.sound&&!muted) startMusic();
}
function midiHz(m){ return 440*Math.pow(2,(m-69)/12); }
function buildMusicGraph(){
  if(musicGain||!audioCtx) return;
  var comp=audioCtx.createDynamicsCompressor();
  comp.threshold.value=-20; comp.knee.value=24; comp.ratio.value=3;
  comp.attack.value=0.08; comp.release.value=0.6;
  musicGain=audioCtx.createGain(); musicGain.gain.value=0;
  comp.connect(musicGain); musicGain.connect(masterGain);
  musicBus=audioCtx.createGain(); musicBus.gain.value=1;
  musicBus.connect(comp);
  /* Reverberación de catedral suave: ruido que se apaga en 3,8 s */
  var verb=audioCtx.createConvolver();
  var len=Math.floor(audioCtx.sampleRate*3.8);
  var impulse=audioCtx.createBuffer(2,len,audioCtx.sampleRate);
  for(var ch=0;ch<2;ch++){
    var data=impulse.getChannelData(ch), smooth=0;
    for(var i=0;i<len;i++){
      var white=Math.random()*2-1;
      smooth+=0.22*(white-smooth); /* oscurece la cola */
      data[i]=smooth*Math.pow(1-i/len,2.4)*1.6;
    }
  }
  verb.buffer=impulse;
  var verbWet=audioCtx.createGain(); verbWet.gain.value=0.55;
  verb.connect(verbWet); verbWet.connect(musicBus);
  musicReverbIn=audioCtx.createGain(); musicReverbIn.gain.value=0.5;
  musicReverbIn.connect(verb);
  /* Eco lento y oscuro, como gotas en una cueva */
  var delay=audioCtx.createDelay(2); delay.delayTime.value=0.72;
  var delayFilter=audioCtx.createBiquadFilter();
  delayFilter.type="lowpass"; delayFilter.frequency.value=1500;
  var feedback=audioCtx.createGain(); feedback.gain.value=0.34;
  var delayWet=audioCtx.createGain(); delayWet.gain.value=0.22;
  delay.connect(delayFilter); delayFilter.connect(feedback);
  feedback.connect(delay); delay.connect(delayWet); delayWet.connect(musicBus);
  musicDelayIn=audioCtx.createGain(); musicDelayIn.gain.value=0.35;
  musicDelayIn.connect(delay);
  /* Aire: un soplo casi inaudible que sube y baja muy despacio */
  var windLen=audioCtx.sampleRate*5;
  var windBuf=audioCtx.createBuffer(1,windLen,audioCtx.sampleRate);
  var windData=windBuf.getChannelData(0), last=0;
  for(var w=0;w<windLen;w++){
    last+=0.03*((Math.random()*2-1)-last);
    windData[w]=last*3.2;
  }
  var wind=audioCtx.createBufferSource();
  wind.buffer=windBuf; wind.loop=true;
  var windFilter=audioCtx.createBiquadFilter();
  windFilter.type="lowpass"; windFilter.frequency.value=420;
  var windGain=audioCtx.createGain(); windGain.gain.value=0.006;
  var windLfo=audioCtx.createOscillator(), windLfoGain=audioCtx.createGain();
  windLfo.frequency.value=0.06; windLfoGain.gain.value=0.0028;
  windLfo.connect(windLfoGain); windLfoGain.connect(windGain.gain);
  wind.connect(windFilter); windFilter.connect(windGain);
  windGain.connect(musicBus);
  wind.start(); windLfo.start();
}
function musicTargetGain(){
  if(!SETTINGS.music||!SETTINGS.sound||muted||document.hidden) return 0;
  var vol=(typeof SETTINGS.musicVolume==="number"?SETTINGS.musicVolume:65)/100;
  var target=0.55*vol;
  if(arrivalDuck) target*=0.22;
  else if(typeof loreScreen!=="undefined"&&loreScreen&&!loreScreen.hidden) target*=0.3;
  return target;
}
function updateMusicFader(fast){
  if(!musicGain||!audioCtx) return;
  var t=audioCtx.currentTime;
  musicGain.gain.cancelScheduledValues(t);
  musicGain.gain.setTargetAtTime(musicTargetGain(),t,fast?0.12:0.8);
}
function trackMusicSource(src){
  musicSources.push(src);
  src.onended=function(){
    var i=musicSources.indexOf(src);
    if(i>=0) musicSources.splice(i,1);
  };
}
function musicPad(chord,t){
  var filter=audioCtx.createBiquadFilter();
  filter.type="lowpass"; filter.frequency.value=850; filter.Q.value=0.3;
  var padGain=audioCtx.createGain(); padGain.gain.value=0.9;
  filter.connect(padGain); padGain.connect(musicBus);
  var padVerb=audioCtx.createGain(); padVerb.gain.value=0.16;
  padGain.connect(padVerb); padVerb.connect(musicReverbIn);
  chord.pad.forEach(function(midi){
    [-5,5].forEach(function(detune){
      var osc=audioCtx.createOscillator(), g=audioCtx.createGain();
      osc.type="triangle"; osc.frequency.value=midiHz(midi);
      osc.detune.value=detune;
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(0.021,t+2.6);
      g.gain.linearRampToValueAtTime(0.017,t+MUSIC_BAR-1.2);
      g.gain.linearRampToValueAtTime(0,t+MUSIC_BAR+2.4);
      osc.connect(g); g.connect(filter);
      osc.start(t); osc.stop(t+MUSIC_BAR+2.6);
      trackMusicSource(osc);
    });
  });
  /* Bajo redondo: raíz y su octava, para que se oiga en el celular */
  [[chord.root,0.085],[chord.root+12,0.032]].forEach(function(pair){
    var osc=audioCtx.createOscillator(), g=audioCtx.createGain();
    osc.type="sine"; osc.frequency.value=midiHz(pair[0]);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(pair[1],t+1.4);
    g.gain.linearRampToValueAtTime(pair[1]*0.8,t+MUSIC_BAR-1);
    g.gain.linearRampToValueAtTime(0,t+MUSIC_BAR+1.8);
    osc.connect(g); g.connect(musicBus);
    osc.start(t); osc.stop(t+MUSIC_BAR+2);
    trackMusicSource(osc);
  });
}
/* Piano suave: golpe breve de triángulo con su octava, cola larga */
function musicPluck(midi,t,vel,dur){
  var g=audioCtx.createGain();
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(vel,t+0.014);
  g.gain.exponentialRampToValueAtTime(0.0001,t+(dur||3.6));
  g.connect(musicBus); g.connect(musicReverbIn); g.connect(musicDelayIn);
  [[midi,"triangle",1],[midi+12,"sine",0.32]].forEach(function(pair){
    var osc=audioCtx.createOscillator(), og=audioCtx.createGain();
    osc.type=pair[1]; osc.frequency.value=midiHz(pair[0]);
    og.gain.value=pair[2];
    osc.connect(og); og.connect(g);
    osc.start(t); osc.stop(t+(dur||3.6)+0.1);
    trackMusicSource(osc);
  });
}
function musicBird(t){
  var base=rand(2200,2900);
  [[0,base,base*1.24,0.09],[0.16,base*1.1,base*0.94,0.08]].forEach(function(note){
    var osc=audioCtx.createOscillator(), g=audioCtx.createGain();
    var at=t+note[0];
    osc.type="sine";
    osc.frequency.setValueAtTime(note[1],at);
    osc.frequency.exponentialRampToValueAtTime(note[2],at+note[3]);
    g.gain.setValueAtTime(0,at);
    g.gain.linearRampToValueAtTime(0.011,at+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001,at+note[3]+0.05);
    osc.connect(g); g.connect(musicBus); g.connect(musicReverbIn);
    osc.start(at); osc.stop(at+note[3]+0.1);
    trackMusicSource(osc);
  });
}
function scheduleMusicBar(bar,t){
  var chord=MUSIC_CHORDS[bar%MUSIC_CHORDS.length];
  var loop=Math.floor(bar/MUSIC_CHORDS.length)%2;
  musicPad(chord,t);
  var arpNotes=loop?chord.arp.slice().reverse():chord.arp;
  [0.8,2.4,4.0,5.6].forEach(function(off,i){
    musicPluck(arpNotes[i],t+off,0.042+0.008*((i+bar)%3),3.2);
  });
  if(loop) musicPluck(chord.arp[2],t+7.0,0.03,2.6);
  chord.melody.forEach(function(note){
    musicPluck(note[1],t+note[0],0.125*note[2],3.8);
    /* Armonía grave y lejana cuando la civilización ya despertó */
    if((typeof era!=="undefined"&&era>=2)||loop)
      musicPluck(note[1]-12,t+note[0]+0.04,0.032*note[2],3.4);
  });
  /* Destello de era avanzada: una nota alta, como una estrella */
  if(typeof era!=="undefined"&&era>=3&&bar%2===0)
    musicPluck(chord.arp[3]+12,t+6.7,0.022,3.0);
  /* Pájaros lejanos solo si el mundo ya verdea */
  if(typeof started!=="undefined"&&started&&typeof stats!=="undefined"&&
     stats.vegPct>0.08&&Math.random()<0.3)
    musicBird(t+rand(1,6.5));
}
function musicScheduler(){
  if(!audioCtx) return;
  updateMusicFader(false);
  if(musicNextBar<audioCtx.currentTime-0.25)
    musicNextBar=audioCtx.currentTime+0.12;
  while(musicNextBar<audioCtx.currentTime+1.2){
    scheduleMusicBar(musicBar,musicNextBar);
    musicBar++; musicNextBar+=MUSIC_BAR;
  }
}
function startMusic(){
  if(!audioCtx||muted||!SETTINGS.sound||!SETTINGS.music) return;
  buildMusicGraph();
  if(musicTimer){ updateMusicFader(false); return; }
  musicNextBar=audioCtx.currentTime+0.15;
  musicScheduler();
  musicTimer=setInterval(musicScheduler,300);
  updateMusicFader(false);
  if(!musicAnnounced){
    musicAnnounced=true;
    if(typeof started!=="undefined"&&started)
      setTimeout(function(){
        toast("♪ «El Umbral en calma»: tu música relajante ya suena");
      },700);
  }
}
function stopMusic(){
  if(musicTimer){ clearInterval(musicTimer); musicTimer=null; }
  updateMusicFader(true);
  var pending=musicSources.slice();
  setTimeout(function(){
    if(!musicTimer) pending.forEach(function(src){
      try{ src.stop(); }catch(e){}
    });
  },950);
}
function setMusic(on){
  SETTINGS.music=!!on;
  var sw=document.querySelector('[data-switch="music"]');
  if(sw) sw.setAttribute("aria-checked",on?"true":"false");
  if(on){
    if(!SETTINGS.sound||muted) setSound(true);
    else { ensureAudio(); startMusic(); }
  }else stopMusic();
}
function setMusicVolume(){ updateMusicFader(true); }
/* Nombre histórico: el ambiente ahora es la música completa */
function setAmbient(on){ if(on) startMusic(); else stopMusic(); }
/* La música nace con el primer toque en cualquier parte del juego */
document.addEventListener("pointerdown",function(){
  if(SETTINGS.sound&&!muted) ensureAudio();
},{passive:true});
document.addEventListener("keydown",function(){
  if(SETTINGS.sound&&!muted) ensureAudio();
});
document.addEventListener("visibilitychange",function(){
  updateMusicFader(true);
  if(!document.hidden&&SETTINGS.sound&&!muted) ensureAudio();
});
function tone(freq,dur,type,vol,slideTo,delay){
  if(muted||!audioCtx) return;
  var t=audioCtx.currentTime+(delay||0);
  var osc=audioCtx.createOscillator(), g=audioCtx.createGain();
  osc.type=type||"sine";
  osc.frequency.setValueAtTime(freq,t);
  if(slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30,slideTo),t+dur);
  g.gain.setValueAtTime(vol||0.09,t);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  osc.connect(g); g.connect(masterGain||audioCtx.destination);
  osc.start(t); osc.stop(t+dur+0.03);
}
function noiseBurst(dur,vol,freq){
  if(muted||!audioCtx) return;
  var t=audioCtx.currentTime;
  var len=Math.floor(audioCtx.sampleRate*dur);
  var buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate);
  var data=buf.getChannelData(0);
  for(var i=0;i<len;i++) data[i]=(Math.random()*2-1)*(1-i/len);
  var src=audioCtx.createBufferSource(); src.buffer=buf;
  var filter=audioCtx.createBiquadFilter(); filter.type="lowpass"; filter.frequency.value=freq||500;
  var g=audioCtx.createGain(); g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(filter); filter.connect(g); g.connect(masterGain||audioCtx.destination);
  src.start(t);
}
function setSound(on){
  SETTINGS.sound=!!on;
  muted=!on;
  var btn=$("soundBtn");
  if(btn){
    btn.setAttribute("aria-pressed",muted?"true":"false");
    btn.setAttribute("aria-label",muted?"Activar el sonido":"Silenciar el sonido");
    btn.querySelectorAll(".sound-waves").forEach(function(p){ p.style.display=muted?"none":""; });
  }
  var sw=document.querySelector('[data-switch="sound"]');
  if(sw) sw.setAttribute("aria-checked",on?"true":"false");
  if(on) ensureAudio();
  setAmbient(!!on);
}
var sfx={
  seed:function(){ tone(rand(700,950),0.16,"sine",0.05,rand(1100,1400)); },
  sculpt:function(){ noiseBurst(0.25,0.05,420); },
  rain:function(){ noiseBurst(0.5,0.045,1500); },
  thunder:function(){ noiseBurst(0.8,0.18,320); tone(58,0.6,"sine",0.13,38); },
  boom:function(){ noiseBurst(1.1,0.28,230); tone(46,1.0,"sine",0.2,28); },
  pop:function(){ tone(rand(520,680),0.1,"triangle",0.06,rand(760,920)); },
  bless:function(){ tone(784,0.25,"sine",0.07); tone(1046,0.35,"sine",0.06,null,0.12); },
  era:function(){ [587.33,739.99,880,1174.66].forEach(function(f,i){ tone(f,0.4,"triangle",0.08,null,i*0.13); }); },
  denied:function(){ tone(180,0.16,"sine",0.07,140); },
  objective:function(){ tone(880,0.18,"triangle",0.08); tone(1318,0.3,"triangle",0.07,null,0.11); },
  launch:function(){ noiseBurst(1.6,0.16,700); tone(120,1.4,"sawtooth",0.04,520); },
  ui:function(){ tone(660,0.05,"sine",0.018,760); },
  step:function(){
    tone(739.99,0.16,"triangle",0.07); tone(880,0.22,"triangle",0.07,null,0.10);
    tone(1174.66,0.3,"sine",0.05,null,0.20);
  },
  warning:function(){ tone(523,0.14,"triangle",0.07); tone(392,0.2,"triangle",0.07,null,0.15); },
  first:function(){
    [493.88,587.33,739.99].forEach(function(f,i){ tone(f,0.5,"sine",0.05,null,i*0.12); });
  },
  /* Cada categoría de poder suena a lo que es */
  power:function(tool){
    if(!tool) return;
    if(tool.cat==="terreno"){ noiseBurst(0.35,0.07,300); tone(72,0.3,"sine",0.06,48); }
    else if(tool.cat==="vida"){
      tone(rand(760,920),0.18,"sine",0.05,rand(1180,1420));
      tone(1568,0.24,"sine",0.03,null,0.09);
    }
    else if(tool.cat==="clima"){ noiseBurst(0.6,0.05,1100); }
    else if(tool.cat==="desastres"){
      noiseBurst(0.9,0.16,240); tone(52,0.8,"sine",0.14,32);
    }
    else if(tool.cat==="civilizacion"){
      tone(587,0.3,"triangle",0.06); tone(880,0.38,"triangle",0.05,null,0.12);
    }
  }
};
var lastPowerSfxAt=0;
function powerFeedback(tool,instant){
  var now=performance.now();
  if(instant||now-lastPowerSfxAt>420){
    lastPowerSfxAt=now;
    sfx.power(tool);
  }
  if(instant){
    vibrate(tool.cat==="desastres"?[28,40,55]:
      tool.cat==="vida"?[12,30,12]:16);
  }
}

/* ================= Avisos y crónica =================
   Un solo carril de mensajes sobre el planeta: nunca dos avisos a la
   vez ni el mismo aviso repetido. Cada mensaje se clasifica solo:
   - ambiente: clima menor, accidentes, inventos, evolución… En el
     modo «importantes» no interrumpe: queda en la Crónica/Reportes.
   - importante: desbloqueos, capítulos, ciudades, guerras, eras.
   - respuesta: lo que pasa por un toque tuyo (bloqueado, sin fe…).
   - alerta: peligro real para tu mundo o para El Primero.
   Lo importante espera en una cola corta (máx. 2) si ya hay un aviso
   o estás pintando/con un panel abierto; lo ambiente se descarta si
   llegaría tarde. En Opciones → Avisos se elige cuánto se muestra. */
var toastTimer=null, toastQueue=[], toastCurrent=null;
var toastLastShownAt=0, toastRecent={};
function toastPriority(msg,opts){
  if(opts&&opts.priority){
    var named={ambiente:0,importante:1,respuesta:2,alerta:3};
    return named[opts.priority]!==undefined?named[opts.priority]:1;
  }
  var m=String(msg);
  if(/en peligro|flota hostil|ha muerto|pandemia|supervolcán|meteorito gigante|megatsunami|toca tierra|¡tornado|⚠|☠/i.test(m))
    return 3;
  if(/🔒|modo observador|no puedes|no tienes fe|te falta|todavía no|duermen|hacen falta|demasiado cerca|se pasa de esencia|no cabe|rechaza el contacto|necesita al menos|no hay (ninguna|ningún|un buen|una nación)|solo hay una|solo eres el dios|en historia (no|ya|la semilla)|ya tienes tu único planeta|escribe una semilla|no es una partida válida|no soporta webgl|pantalla completa no está|semilla copiada|partida (descargada|cargada)|foto del planeta guardada|opciones restablecidas|sector mejorado|especie diseñada|diseño cargado|nueva especie imaginada|colonos en camino|materiales vendidos|^modo (historia|solitario|creativo)|ya estás en modo|creativo: todo desbloqueado|tu preferencia:|planeta al azar:|activo ·|santuario nivel|civilización .* alcanzada|: \d+ %$/i.test(m))
    return 2;
  if(/accidente|evolución:|segunda generación|ha domesticado|descubre|nación próspera|época de bonanza|auroras|un cometa|eclipse|explosión de nacimientos|avance científico|una tormenta se forma|sube a categoría|objetivo (del capítulo )?.*cumplido|🌦|♪|peces creados|animales creados|listo: toca tu planeta|volando a|minimapa (visible|oculto)|fronteras (entre naciones visibles|ocultas)|el día dura|vista del planeta entero/i.test(m))
    return 0;
  return 1;
}
function arrivalCineOn(){
  /* La caída es pantalla completa y sin HUD: ningún aviso, ni
     siquiera uno de respuesta a un toque como «Modo Historia:
     elige tu apariencia…», puede mostrarse encima de «Saltar
     la caída» ni del subtítulo. Espera en cola o se descarta. */
  return document.body.classList.contains("arriving")||
    document.body.classList.contains("arrival-returning");
}
function toastBusySurface(){
  /* Con panel, diálogo, lobby o cinemática abiertos, lo que no es
     respuesta a un toque espera o se descarta: no tapa la lectura. */
  if(document.body.classList.contains("panel-open")) return true;
  if(document.body.classList.contains("lore-open")||
     document.body.classList.contains("arriving")) return true;
  if(typeof overlay!=="undefined"&&overlay&&!overlay.hidden) return true;
  var dlgs=document.querySelectorAll(".dialog:not([hidden])");
  return dlgs.length>0;
}
function showToastNow(item){
  toastCurrent=item;
  toastLastShownAt=performance.now();
  toastRecent[item.msg]=toastLastShownAt;
  toastEl.textContent=item.msg;
  toastEl.dataset.priority=["ambiente","importante","respuesta","alerta"][item.pri];
  toastEl.classList.add("show");
  document.body.classList.add("toast-on");
  liveStatus.textContent=item.msg;
  var base=[1900,2600,3000,3400][item.pri];
  var dur=base+Math.min(900,Math.max(0,item.msg.length-46)*9);
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer=setTimeout(hideToastNow,dur);
}
function hideToastNow(){
  toastEl.classList.remove("show");
  document.body.classList.remove("toast-on");
  toastCurrent=null;
  if(toastTimer){ clearTimeout(toastTimer); toastTimer=null; }
  /* Respiro entre avisos: la pantalla se queda limpia un instante. */
  setTimeout(nextToast,480);
}
function nextToast(){
  if(toastCurrent||!toastQueue.length) return;
  if(arrivalCineOn()){ setTimeout(nextToast,900); return; }
  var now=performance.now();
  while(toastQueue.length&&toastQueue[0].expires<now) toastQueue.shift();
  if(!toastQueue.length) return;
  var item=toastQueue[0];
  var banner=document.getElementById("sysBanner");
  var bannerOn=banner&&!banner.hidden;
  if(item.pri<2&&(toastBusySurface()||bannerOn||
     (typeof painting!=="undefined"&&painting))){
    setTimeout(nextToast,1400);
    return;
  }
  toastQueue.shift();
  showToastNow(item);
}
function clearToastQueue(){
  toastQueue.length=0;
  if(toastCurrent) hideToastNow();
}
function toast(msg,opts){
  msg=String(msg||"").trim();
  if(!msg) return;
  var pri=toastPriority(msg,opts);
  var mode=(typeof SETTINGS!=="undefined"&&SETTINGS.notices)||"importantes";
  if(mode==="importantes"&&pri===0) return;
  if(mode==="minimos"&&pri<2) return;
  var now=performance.now();
  /* El mismo aviso no se repite: tocar diez veces un poder bloqueado
     o una ley dormida no llena la pantalla. */
  if(toastRecent[msg]&&now-toastRecent[msg]<10000) return;
  Object.keys(toastRecent).forEach(function(k){
    if(now-toastRecent[k]>30000) delete toastRecent[k];
  });
  var item={msg:msg,pri:pri,expires:now+14000};
  if(arrivalCineOn()){
    /* Ni respuesta ni alerta pisan la caída: lo importante
       espera en la cola corta y sale al volver el HUD. */
    if(pri>=1&&toastQueue.length<2&&
       !toastQueue.some(function(q){ return q.msg===msg; })){
      toastQueue.push(item);
      setTimeout(nextToast,900);
    }
    return;
  }
  var banner=document.getElementById("sysBanner");
  var bannerOn=banner&&!banner.hidden;
  if(toastCurrent){
    if(pri>toastCurrent.pri&&pri>=2){ showToastNow(item); return; }
    if(pri===0) return;
    if(toastQueue.length<2&&
       !toastQueue.some(function(q){ return q.msg===msg; }))
      toastQueue.push(item);
    return;
  }
  if(pri===0&&now-toastLastShownAt<9000) return;
  if(pri<2&&(toastBusySurface()||bannerOn||
     (typeof painting!=="undefined"&&painting))){
    if(pri===1&&toastQueue.length<2) toastQueue.push(item);
    return;
  }
  showToastNow(item);
}
function logEvent(msg,kind){
  var li=document.createElement("li");
  if(kind) li.className=kind;
  var when=document.createElement("span");
  when.className="when"; when.textContent="Año "+(Math.floor(yearFloat)+1);
  var span=document.createElement("span"); span.textContent=msg;
  li.appendChild(when); li.appendChild(span);
  chronicleEl.insertBefore(li,chronicleEl.firstChild);
  while(chronicleEl.children.length>44) chronicleEl.removeChild(chronicleEl.lastChild);
}

/* ================= Generación del planeta ================= */
var WORLD_CFG={
  equilibrado:{land:0.34,freq:1.36,amp:1,temp:16,rain:1},
  archipielago:{land:0.20,freq:2.15,amp:0.85,temp:19,rain:1.15},
  supercontinente:{land:0.46,freq:0.94,amp:0.95,temp:16,rain:0.9},
  oceanico:{land:0.13,freq:1.68,amp:0.8,temp:18,rain:1.25},
  volcanico:{land:0.30,freq:1.58,amp:1.45,temp:21,rain:0.75},
  glacial:{land:0.36,freq:1.34,amp:1,temp:2,rain:0.85},
  desertico:{land:0.40,freq:1.3,amp:0.95,temp:27,rain:0.35}
};
function generateWorld(type,seed){
  var cfg=WORLD_CFG[type]||WORLD_CFG.equilibrado;
  worldType=type; worldSeed=seed||rand(1,9999);
  var raw=new Float32Array(GN);
  var x,y,i,lat,lon,d;
  for(y=0;y<GH;y++){
    lat=cellLat(y);
    for(x=0;x<GW;x++){
      lon=cellLon(x); d=dirFromLatLon(lat,lon);
      var n=fbm(d[0]*cfg.freq+worldSeed,d[1]*cfg.freq,d[2]*cfg.freq,worldSeed);
      var detail=fbm(d[0]*cfg.freq*3.4,d[1]*cfg.freq*3.4+worldSeed,d[2]*cfg.freq*3.4,worldSeed+40);
      var micro=noise3(d[0]*cfg.freq*13+worldSeed,d[1]*cfg.freq*13,d[2]*cfg.freq*13,worldSeed+71)*0.65
               +noise3(d[0]*cfg.freq*27,d[1]*cfg.freq*27+worldSeed,d[2]*cfg.freq*27,worldSeed+97)*0.35;
      /* Crestas afiladas donde el continente ya es alto: cordilleras de verdad */
      var ridge=Math.pow(1-Math.abs(detail*2-1),3)*clamp((n-0.56)*2.4,0,1);
      raw[y*GW+x]=(n-0.5)*1.7*cfg.amp+(detail-0.5)*0.44+ridge*0.34*cfg.amp+(micro-0.5)*0.085;
    }
  }
  var sorted=Array.prototype.slice.call(raw).sort(function(a,b){return a-b;});
  var offset=sorted[clamp(Math.floor(GN*(1-cfg.land)),0,GN-1)];
  for(y=0;y<GH;y++){
    lat=cellLat(y);
    for(x=0;x<GW;x++){
      i=y*GW+x; lon=cellLon(x); d=dirFromLatLon(lat,lon);
      height[i]=clamp(raw[i]-offset,-0.85,0.95);
      var mNoise=fbm(d[0]*2.2+50,d[1]*2.2,d[2]*2.2+worldSeed,worldSeed+80);
      moist[i]=clamp(0.25+mNoise*0.75-Math.abs(Math.sin(lat))*0.12,0.05,1);
      fert[i]=clamp(0.3+fbm(d[0]*3,d[1]*3+90,d[2]*3,worldSeed+120)*0.7,0.1,1);
      veg[i]=0; microbe[i]=0; scorch[i]=0; farm[i]=0; tempAnom[i]=0; owner[i]=-1;
    }
  }
  animals=[];humans=[];cities=[];tribes=[];storms=[];fires=[];particles=[];
  if(typeof resetLifeArchive==="function") resetLifeArchive();
  meteors=[];waves=[];bolts=[];rockets=[];vehicles=[];
  weatherSystems=[];pendingMeteors=[];relations={};relationMeta={};battleSites=[];tornadoes=[];activeEvent=null;
  snowCover.fill(0); trafficAccidents=0; lastAccidentAt=-999;
  if(typeof manualWater!=="undefined") manualWater.fill(0);
  climate={id:"normal",name:"Clima normal",tempOffset:0,targetOffset:0,rainFactor:1,targetRain:1,until:0,dim:0};
  eclipseUntil=0;auroraUntil=0;sunLon=0.9;
  timers.rare=rand(110,190);timers.weatherSpawn=7;timers.nation=2.5;
  usedTribeNames={}; usedCityNames={};
  faith=80; era=0; yearFloat=0; shake=0; launched=false; satelliteCount=0;
  faithEconomy=defaultFaithEconomy(); faithRateCache=0.035; faithEconomySignature="";
  seaLevel=0; globalTemp=cfg.temp; rainfall=cfg.rain;
  flags={firstStorm:false,stormSurvived:false,firstWar:false,firstTrade:false,
    sculpted:false,secondGen:false,domesticated:false,splinter:false,
    firstPresident:false,rareSurvived:false,prosperous:false};
  resetEvolution();
  lifeStarted=false; lifeSource="";
  creatureDNA=creatureDNAFor(worldSeed,type);
  featuredAgent=null; nextAgentId=1; followFirstMode=false;
  timers.disaster=rand(60,100);
  objectives.forEach(function(o){ o.done=false; });
  renderObjectives(); renderNations(); renderEvolution();
  chronicleEl.innerHTML="";
  logEvent("Un nuevo planeta gira en el vacío, esperando a su dios.","major");
  syncPlanetControls();
  if(typeof markRiversDirty==="function") markRiversDirty();
  textureDirty=true; terrainDirty=true; buildingsDirty=true;
  computeStats(true); updateHud();
  if(three.ready){ rebuildSettlements(); refreshTrees(); }
}

/* ================= Colores del terreno / textura 4K =================
   Como Google Earth, el detalle se reparte por niveles (LOD):
   · De lejos manda esta textura equirectangular de 4096×2048 con
     mipmaps y filtrado anisotrópico: continentes, costas, biomas y
     parcelas nítidos en la vista planetaria.
   · De cerca el shader procedural (makeTerrainMaterial) añade el
     microdetalle que ninguna textura fija puede dar: dosel de bosque,
     dunas, estratos de roca, olas y espuma que no se borran al zoom.
   · Y encima viven los modelos 3D reales: árboles, criaturas,
     edificios, carreteras y vehículos.
   Los mapas auxiliares (datos, relieve y brillo) alimentan el shader. */
var TEX_W=effectiveTextureSize(), TEX_H=TEX_W/2;
var texCanvas=document.createElement("canvas");
texCanvas.width=TEX_W; texCanvas.height=TEX_H;
var texCtx=texCanvas.getContext("2d");
var texImage=texCtx.createImageData(TEX_W,TEX_H);
var dataCanvas=document.createElement("canvas"); dataCanvas.width=TEX_W/4; dataCanvas.height=TEX_H/4;
var bumpCanvas=document.createElement("canvas"); bumpCanvas.width=TEX_W/2; bumpCanvas.height=TEX_H/2;
var specCanvas=document.createElement("canvas"); specCanvas.width=TEX_W/4; specCanvas.height=TEX_H/4;
/* Copia pequeña para el minimapa: evita escalar la textura 4K en cada refresco */
var miniBase=document.createElement("canvas"); miniBase.width=392; miniBase.height=196;
var miniBaseCtx=miniBase.getContext("2d");
var dataCtx=dataCanvas.getContext("2d"), bumpCtx=bumpCanvas.getContext("2d"), specCtx=specCanvas.getContext("2d");
function makeGridCanvas(){
  var c=document.createElement("canvas"); c.width=GW; c.height=GH;
  return {canvas:c,ctx:c.getContext("2d"),img:c.getContext("2d").createImageData(GW,GH)};
}
var gridData=makeGridCanvas(), gridBump=makeGridCanvas(), gridSpec=makeGridCanvas();
/* Campos de ruido sin costura (1024×512) para el microdetalle */
function makeNoiseField(gw,gh,seed){
  var grid=new Float32Array(gw*gh), x, y;
  for(y=0;y<gh;y++) for(x=0;x<gw;x++) grid[y*gw+x]=hash2(x*3.71+seed,y*9.13-seed);
  var W=1024,H=512,out=new Uint8Array(W*H);
  for(y=0;y<H;y++){
    var gy=y/H*gh-0.5, y0=Math.floor(gy);
    var fy=gy-y0; if(y0<0){y0=0;fy=0;} if(y0>gh-2){y0=gh-2;fy=1;}
    for(x=0;x<W;x++){
      var gx=x/W*gw-0.5, x0=Math.floor(gx), fx=gx-x0;
      var xa=((x0%gw)+gw)%gw, xb=(xa+1)%gw;
      var a=grid[y0*gw+xa], b=grid[y0*gw+xb], c=grid[(y0+1)*gw+xa], d=grid[(y0+1)*gw+xb];
      out[y*W+x]=((a+(b-a)*fx)+((c+(d-c)*fx)-(a+(b-a)*fx))*fy)*255;
    }
  }
  return out;
}
var noiseA=makeNoiseField(72,36,11), noiseB=makeNoiseField(168,84,47);
function mix3(a,b,t,out){
  out[0]=lerp(a[0],b[0],t); out[1]=lerp(a[1],b[1],t); out[2]=lerp(a[2],b[2],t);
  return out;
}
var C={
  deep:[6,34,84], ocean:[13,76,150], shallow:[34,140,188], reef:[58,198,180],
  beach:[236,216,164], grass:[96,172,84], meadow:[138,200,92], forest:[30,112,60],
  jungle:[18,98,54], savanna:[198,178,100], desert:[234,188,108], dune:[246,208,140],
  tundra:[148,156,138], rock:[124,114,108], peak:[170,164,160], snow:[246,250,255],
  ice:[214,238,252], swamp:[68,124,82], lava:[255,92,36], ash:[52,48,54], farm:[216,192,92]
};
var tmpC=[0,0,0], tmpC2=[0,0,0];
function hexToRgb(hex){
  return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
}
/* Tiñe el color base de una celda con la paleta del planeta en su
   sistema solar (la misma con la que se pinta su textura orbital).
   La nieve, las parcelas, la lava y las fronteras se aplican después
   y conservan su color, para que el detalle siga leyéndose. */
function applyWorldPalette(elev,temp,vegV){
  if(!worldPalette) return;
  var pal=worldPalette.pal, pc;
  if(elev<=0) pc=mix3(pal[1],pal[0],clamp(-elev/0.45,0,1),tmpC2);
  else if(elev>0.52) pc=pal[5];
  else if(elev>0.36) pc=mix3(pal[4],pal[5],(elev-0.36)/0.16,tmpC2);
  else if(vegV>0.45) pc=mix3(pal[3],pal[2],clamp((vegV-0.45)*0.8,0,0.4),tmpC2);
  else pc=mix3(pal[2],pal[3],clamp(elev/0.36,0,1)*0.65+vegV*0.35,tmpC2);
  var pb=worldPalette.blend;
  if(elev>0&&temp<0.5) pb*=0.35; /* las cumbres nevadas siguen blancas */
  tmpC[0]=lerp(tmpC[0],pc[0],pb);
  tmpC[1]=lerp(tmpC[1],pc[1],pb);
  tmpC[2]=lerp(tmpC[2],pc[2],pb);
}
function computeCellColors(){
  if(typeof ensureRivers==="function") ensureRivers();
  var x,y,i,lat,temp,elev,depth;
  /* Division por ciudad dentro de cada pais: ciudades por nacion
     para pintar cada celda con el tono de su ciudad mas cercana. */
  var citiesByTribe={};
  if(bordersVisible) cities.forEach(function(c){
    (citiesByTribe[c.tribe]=citiesByTribe[c.tribe]||[]).push(c);
  });
  for(y=0;y<GH;y++){
    lat=cellLat(y);
    for(x=0;x<GW;x++){
      i=y*GW+x;
      temp=cellTemp(i,lat);
      elev=height[i]-seaLevel;
      var vary=0.97+hash2(x*3.1,y*2.7)*0.06;
      var sand=0, snow=0;
      if(elev<=0){
        depth=-elev;
        if(temp<-2.5){ mix3(C.ice,C.snow,clamp((temp+9)/7,0,1),tmpC); snow=1; }
        else if(depth<0.035) mix3(C.reef,C.shallow,depth/0.035,tmpC);
        else if(depth<0.16) mix3(C.shallow,C.ocean,(depth-0.035)/0.125,tmpC);
        else mix3(C.ocean,C.deep,clamp((depth-0.16)/0.5,0,1),tmpC);
        if(microbe[i]>0.25&&temp>=-2.5){
          mix3(tmpC,[42,158,128],clamp((microbe[i]-0.25)*0.55,0,0.34),tmpC2);
          tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
        }
        applyWorldPalette(elev,temp,veg[i]);
      }else{
        if(temp<0.5||elev>0.52){
          mix3(C.peak,C.snow,clamp(Math.max((0.5-temp)/9,(elev-0.52)*2.4),0,1),tmpC);
          snow=clamp(Math.max((0.5-temp)/8,(elev-0.52)*2.6),0,1);
        }
        else if(elev>0.36) mix3(C.rock,C.peak,(elev-0.36)/0.16,tmpC);
        else if(elev<0.018&&temp>7) mix3(C.beach,C.meadow,clamp(elev/0.018,0,1)*0.55,tmpC);
        else if(temp<6) mix3(C.tundra,C.grass,clamp(temp/6,0,1)*0.6,tmpC);
        else if(moist[i]<0.24&&temp>17) mix3(C.desert,C.dune,hash2(x,y),tmpC);
        else if(moist[i]<0.42&&temp>15) mix3(C.savanna,C.grass,veg[i]*0.8,tmpC);
        else if(moist[i]>0.82&&veg[i]>0.4) mix3(C.swamp,C.jungle,veg[i]*0.5,tmpC);
        else{
          mix3(C.meadow,C.grass,clamp(veg[i]*1.4,0,1),tmpC);
          if(veg[i]>0.45){
            var forestC=(temp>23&&moist[i]>0.6)?C.jungle:C.forest;
            mix3(tmpC,forestC,clamp((veg[i]-0.45)*1.7,0,0.92),tmpC2);
            tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
          }
        }
        applyWorldPalette(elev,temp,veg[i]);
        if(!lifeStarted&&temp>=0.5&&elev<=0.52){
          /* Roca, arena y polvo: un mundo fértil en potencia, pero
             todavía sin una sola planta. El verde llega contigo. */
          var lum=tmpC[0]*0.36+tmpC[1]*0.44+tmpC[2]*0.20;
          tmpC[0]=lerp(tmpC[0],lum*1.06,0.74);
          tmpC[1]=lerp(tmpC[1],lum*0.97,0.74);
          tmpC[2]=lerp(tmpC[2],lum*0.86,0.74);
        }
        if(snowCover[i]>0.04){
          var coverF=clamp(snowCover[i],0,1)*0.92;
          mix3(tmpC,C.snow,coverF,tmpC2);
          tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
          snow=Math.max(snow,coverF);
        }
        if(temp>14) sand=clamp((0.44-moist[i])/0.44,0,1)*clamp((temp-14)/9,0,1);
        if(elev<0.018&&temp>7) sand=Math.max(sand,0.75);
        sand*=1-snow;
        if(farm[i]>0.3){
          var checker=(((x>>1)+(y>>1))%2===0)?0.75:0.45;
          mix3(tmpC,C.farm,farm[i]*checker,tmpC2);
          tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
        }
        if(scorch[i]>0.55) mix3(C.ash,C.lava,clamp((scorch[i]-0.55)*1.4,0,0.75),tmpC);
        else if(scorch[i]>0.08){
          mix3(tmpC,C.ash,scorch[i]*0.85,tmpC2);
          tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
        }
        if(bordersVisible&&owner[i]>=0&&tribes[owner[i]]){
          /* Mapa politico: TODO el territorio va del color de su
             pais (como Colombia azul en un atlas), dividido por el
             tono propio de cada ciudad, con el limite terrestre en
             el color nacional oscurecido y la costa reforzada para
             que las fronteras se distingan de una mirada. El relieve
             y los biomas se siguen insinuando bajo el color. */
          var nationHere=tribes[owner[i]];
          var tc=hexToRgb(nationHere.color);
          var ownCities=citiesByTribe[owner[i]]||[];
          if(ownCities.length&&typeof cityShadeColor==="function"){
            var lonHere=cellLon(x),bestCity=null,bestD=1e9;
            for(var ci2=0;ci2<ownCities.length;ci2++){
              var cc=ownCities[ci2];
              var dLat=cc.lat-lat,dLon=lonDiff(cc.lon,lonHere)*Math.cos(lat);
              var dd=dLat*dLat+dLon*dLon;
              if(dd<bestD){ bestD=dd; bestCity=cc; }
            }
            if(bestCity) tc=hexToRgb(cityShadeColor(bestCity));
          }
          var rightI=idx(x+1,y),downI=y+1<GH?idx(x,y+1):i;
          var isBorderCell=(height[rightI]>seaLevel&&owner[rightI]!==owner[i])||
            (height[downI]>seaLevel&&owner[downI]!==owner[i]);
          var isCoastCell=height[rightI]<=seaLevel||height[downI]<=seaLevel;
          var fill=isBorderCell?0.90:isCoastCell?0.68:0.50;
          if(snow>0.55) fill*=0.45;        /* cumbres y hielo se leen */
          else if(elev>0.40) fill*=0.72;   /* cordillera bajo el color */
          if(isBorderCell){
            var dark=[tc[0]*0.42,tc[1]*0.42,tc[2]*0.42];
            mix3(tmpC,dark,fill,tmpC2);
          }else mix3(tmpC,tc,fill,tmpC2);
          tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
        }
      }
      /* Ríos, lagos y ribera (mv-22): el cauce se pinta sobre el
         mapa político, como en un atlas; la ribera tiñe de verde
         fértil y el lago llena su depresión de azul quieto. */
      if(elev>0&&typeof riverVis!=="undefined"){
        if(riverBank[i]>0.5&&riverVis[i]<=0.3&&temp>2&&snow<0.4){
          mix3(tmpC,[84,178,96],0.38,tmpC2);
          tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
        }
        if(riverLake[i]>0.5){
          mix3(tmpC,temp<0?[196,228,246]:[52,148,205],0.90,tmpC2);
          tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
        }else if(riverVis[i]>0.3){
          var riverC=temp<0?[196,228,246]:riverDelta[i]?[64,164,178]:[38,132,196];
          mix3(tmpC,riverC,clamp(0.55+riverVis[i]*0.45,0,0.96),tmpC2);
          tmpC[0]=tmpC2[0];tmpC[1]=tmpC2[1];tmpC[2]=tmpC2[2];
        }
      }
      cellSand[i]=sand; cellSnow[i]=snow;
      cellR[i]=clamp(tmpC[0]*vary,0,255);
      cellG[i]=clamp(tmpC[1]*vary,0,255);
      cellB[i]=clamp(tmpC[2]*vary,0,255);
    }
  }
}
/* Búferes de remuestreo separable (horizontal por filas, luego vertical) */
var rowCh=[], tmpCh=[], texX0=null, texFx=null, prevH=null;
function allocTexBuffers(){
  rowCh=[]; tmpCh=[];
  for(var k=0;k<9;k++){ rowCh.push(new Float32Array(GH*TEX_W)); tmpCh.push(new Float32Array(TEX_W)); }
  texX0=new Int32Array(TEX_W); texFx=new Float32Array(TEX_W);
  for(var px=0;px<TEX_W;px++){
    var gx=px/TEX_W*GW-0.5, x0=Math.floor(gx);
    texX0[px]=((x0%GW)+GW)%GW; texFx[px]=gx-x0;
  }
  prevH=new Float32Array(TEX_W);
}
allocTexBuffers();
/* Cambia la resolución de la textura del planeta (4K/2K/1K) sin reiniciar */
function setTextureSize(w){
  if(w===TEX_W) return;
  TEX_W=w; TEX_H=w/2;
  texCanvas.width=w; texCanvas.height=TEX_H;
  texImage=texCtx.createImageData(w,TEX_H);
  dataCanvas.width=w/4; dataCanvas.height=TEX_H/4;
  bumpCanvas.width=w/2; bumpCanvas.height=TEX_H/2;
  specCanvas.width=w/4; specCanvas.height=TEX_H/4;
  allocTexBuffers();
  if(three.ready){
    [three.terrainTex,three.dataTex,three.bumpTex,three.specTex].forEach(function(t){
      if(t) t.dispose();
    });
  }
  paintTexture();
  updatePerfReadout();
}
function paintAuxMaps(){
  var dD=gridData.img.data, bD=gridBump.img.data, sD=gridSpec.img.data;
  for(var i=0;i<GN;i++){
    var elev=height[i]-seaLevel, p=i*4;
    dD[p]=clamp((height[i]+0.85)/1.9,0,1)*255;
    dD[p+1]=(elev>0?veg[i]:microbe[i]*0.65)*255;
    dD[p+2]=cellSand[i]*255;
    dD[p+3]=255;
    var bump=clamp(118+elev*300+(elev>0?veg[i]*20:0),0,255);
    bD[p]=bump; bD[p+1]=bump; bD[p+2]=bump; bD[p+3]=255;
    var spec=elev<=0?clamp(235+elev*260,120,245):(typeof riverVis!=="undefined"&&riverVis[i]>0.3?215:(cellSnow[i]>0.5?95:16));
    sD[p]=spec; sD[p+1]=spec; sD[p+2]=spec; sD[p+3]=255;
  }
  gridData.ctx.putImageData(gridData.img,0,0);
  gridBump.ctx.putImageData(gridBump.img,0,0);
  gridSpec.ctx.putImageData(gridSpec.img,0,0);
  dataCtx.imageSmoothingEnabled=true; bumpCtx.imageSmoothingEnabled=true; specCtx.imageSmoothingEnabled=true;
  dataCtx.drawImage(gridData.canvas,0,0,dataCanvas.width,dataCanvas.height);
  bumpCtx.drawImage(gridBump.canvas,0,0,bumpCanvas.width,bumpCanvas.height);
  specCtx.drawImage(gridSpec.canvas,0,0,specCanvas.width,specCanvas.height);
}
function paintTexture(){
  var paintStart=performance.now();
  computeCellColors();
  var W=TEX_W,H=TEX_H,data=texImage.data;
  var x,y,px,py,i0,i1,fx;
  /* 1) Remuestreo horizontal de los 8 canales por fila de la rejilla */
  for(y=0;y<GH;y++){
    var base=y*GW, ob=y*W;
    for(px=0;px<W;px++){
      var x0=texX0[px], x1=x0+1===GW?0:x0+1;
      fx=texFx[px]; i0=base+x0; i1=base+x1;
      rowCh[0][ob+px]=cellR[i0]+(cellR[i1]-cellR[i0])*fx;
      rowCh[1][ob+px]=cellG[i0]+(cellG[i1]-cellG[i0])*fx;
      rowCh[2][ob+px]=cellB[i0]+(cellB[i1]-cellB[i0])*fx;
      rowCh[3][ob+px]=height[i0]+(height[i1]-height[i0])*fx;
      rowCh[4][ob+px]=veg[i0]+(veg[i1]-veg[i0])*fx;
      rowCh[5][ob+px]=cellSand[i0]+(cellSand[i1]-cellSand[i0])*fx;
      rowCh[6][ob+px]=cellSnow[i0]+(cellSnow[i1]-cellSnow[i0])*fx;
      rowCh[7][ob+px]=farm[i0]+(farm[i1]-farm[i0])*fx;
      rowCh[8][ob+px]=(typeof riverVis!=="undefined"?riverVis[i0]+(riverVis[i1]-riverVis[i0])*fx:0);
    }
  }
  /* 2) Vertical + sombreado de relieve + detalle por bioma */
  for(py=0;py<H;py++){
    var gy=py/H*GH-0.5, y0=Math.floor(gy);
    var fy=gy-y0;
    if(y0<0){y0=0;fy=0;} if(y0>GH-2){y0=GH-2;fy=1;}
    var o0=y0*W, o1=(y0+1)*W;
    for(px=0;px<W;px++){
      tmpCh[0][px]=rowCh[0][o0+px]+(rowCh[0][o1+px]-rowCh[0][o0+px])*fy;
      tmpCh[1][px]=rowCh[1][o0+px]+(rowCh[1][o1+px]-rowCh[1][o0+px])*fy;
      tmpCh[2][px]=rowCh[2][o0+px]+(rowCh[2][o1+px]-rowCh[2][o0+px])*fy;
      tmpCh[3][px]=rowCh[3][o0+px]+(rowCh[3][o1+px]-rowCh[3][o0+px])*fy;
      tmpCh[4][px]=rowCh[4][o0+px]+(rowCh[4][o1+px]-rowCh[4][o0+px])*fy;
      tmpCh[5][px]=rowCh[5][o0+px]+(rowCh[5][o1+px]-rowCh[5][o0+px])*fy;
      tmpCh[6][px]=rowCh[6][o0+px]+(rowCh[6][o1+px]-rowCh[6][o0+px])*fy;
      tmpCh[7][px]=rowCh[7][o0+px]+(rowCh[7][o1+px]-rowCh[7][o0+px])*fy;
      tmpCh[8][px]=rowCh[8][o0+px]+(rowCh[8][o1+px]-rowCh[8][o0+px])*fy;
    }
    var nRow=(py>>2)<<10, pbase=py*W*4;
    for(px=0;px<W;px++){
      var r=tmpCh[0][px], g=tmpCh[1][px], b=tmpCh[2][px];
      var h=tmpCh[3][px], vegD=tmpCh[4][px], sand=tmpCh[5][px], snow=tmpCh[6][px], farmD=tmpCh[7][px], riverD=tmpCh[8][px];
      var elev=h-seaLevel;
      var gx=tmpCh[3][px+1<W?px+1:0]-tmpCh[3][px>0?px-1:W-1];
      var gy2=py===0?0:h-prevH[px];
      var shade=1+clamp(gx*7.5+gy2*11,-0.40,0.40);
      if(elev<=0) shade=1+(shade-1)*0.32;
      var nA=noiseA[nRow+(px>>2)]*0.0039216;
      var nB=noiseB[nRow+(px>>2)]*0.0039216;
      var grain=noiseA[(((py>>2)+197)&511)<<10|(((px>>2)+389)&1023)]*0.0039216;
      var m=shade*(0.905+nA*0.085+nB*0.055+grain*0.04);
      var rM=m, gM=m, bM=m, foam=0;
      if(elev<=0){
        var wave=nB*0.65+nA*0.35;
        var wm=0.955+wave*0.075;
        rM*=wm; gM*=wm; bM*=0.97+wave*0.06;
        var depth=-elev;
        if(depth<0.018) foam=(1-depth/0.018)*clamp((nB+wave*0.45-0.62)*2.4,0,1)*0.8;
      }else{
        if(vegD>0.42){
          var can=clamp((vegD-0.42)*1.9,0,1);
          var blob=nB*0.62+nA*0.38;
          var cf=1+((0.72+blob*0.62)-1)*can;
          rM*=cf*0.96; gM*=cf*1.04; bM*=cf*0.94;
        }else if(vegD>0.12){
          var patch=(nA-0.5)*0.5;
          rM*=1+patch*0.22; gM*=1+patch*0.06; bM*=1-patch*0.30;
        }
        if(sand>0.25){
          var duneFrac=(py*0.021+nA*2.7)%1; var dune=duneFrac<0.5?duneFrac*2:2-duneFrac*2;
          var df=1+((0.88+dune*0.24)-1)*sand;
          rM*=df; gM*=df; bM*=df*0.99;
        }
        if(elev>0.30){
          var rock=clamp((elev-0.30)*2.6,0,1)*(1-snow);
          var strataFrac=(elev*14+nA*1.8)%1; var strata=strataFrac<0.5?strataFrac*2:2-strataFrac*2;
          var rf=1+((0.80+strata*0.38)-1)*rock;
          rM*=rf; gM*=rf; bM*=rf;
        }
        if(farmD>0.30){
          var ph=((Math.imul((px>>5)+7,2654435761)^Math.imul((py>>5)+3,40503))>>>8)&255;
          var rows=(((ph&1)?px:py)>>2)&1?0.85:0.25;
          var ff=1+(((0.86+ph*0.0011)*(0.94+rows*0.10))-1)*clamp(farmD,0,1);
          rM*=ff; gM*=ff; bM*=ff;
        }
        if(snow>0.4&&(((Math.imul(px+1,374761393)^Math.imul(py+1,668265263))>>>8)&255)>253){
          rM*=1.25; gM*=1.25; bM*=1.30;
        }
        /* Cauce nítido a resolución de textura: el río no se
           borra al acercar; brilla con el ruido del agua. */
        if(riverD>0.16){
          var rt=clamp((riverD-0.16)/0.5,0,1)*0.93;
          var spark=0.90+nB*0.20;
          var rc=snow>0.55?[205,232,248]:[34,128,198];
          r=lerp(r,rc[0],rt); g=lerp(g,rc[1],rt); b=lerp(b,rc[2],rt);
          rM=lerp(rM,spark,rt); gM=lerp(gM,spark,rt); bM=lerp(bM,spark*1.02,rt);
        }
      }
      var p=pbase+px*4;
      if(foam>0){
        data[p]=lerp(r*rM,240,foam);
        data[p+1]=lerp(g*gM,248,foam);
        data[p+2]=lerp(b*bM,252,foam);
      }else{
        data[p]=r*rM; data[p+1]=g*gM; data[p+2]=b*bM;
      }
      data[p+3]=255;
    }
    prevH.set(tmpCh[3]);
  }
  texCtx.putImageData(texImage,0,0);
  miniBaseCtx.drawImage(texCanvas,0,0,392,196);
  paintAuxMaps();
  lastTexPaint=performance.now();
  lastPaintMs=lastTexPaint-paintStart;
  if(three.ready){
    if(three.terrainTex) three.terrainTex.needsUpdate=true;
    if(three.dataTex) three.dataTex.needsUpdate=true;
    if(three.bumpTex) three.bumpTex.needsUpdate=true;
    if(three.specTex) three.specTex.needsUpdate=true;
  }
}
function biomeName(lat,lon){
  /* Clasificador completo de biomas (mv-22): río, lago, delta,
     manglar, taiga, estepa, ribera… Lo que se lee es lo que vive. */
  if(typeof biomeAt==="function") return biomeAt(lat,lon).name;
  var i=cellAt(lat,lon);
  return height[i]<=seaLevel?"Océano":"Tierra";
}

/* ================= Estadísticas, eras y objetivos ================= */
var lastStatsMs=-9999;
function computeStats(force){
  var nowMs=performance.now();
  if(!force&&nowMs-lastStatsMs<450) return;
  lastStatsMs=nowMs;
  var land=0,vegSum=0,mic=0,tempSum=0,i,y;
  for(y=0;y<GH;y++){
    var lat=cellLat(y), w=Math.cos(lat);
    for(var x=0;x<GW;x++){
      i=y*GW+x;
      if(isLand(i)){ land+=w; vegSum+=veg[i]*w; }
      else if(microbe[i]>0.35) mic+=w;
      tempSum+=cellTemp(i,lat)*w;
    }
  }
  var totalW=0;
  for(y=0;y<GH;y++) totalW+=Math.cos(cellLat(y))*GW;
  stats.landPct=land/totalW;
  stats.vegPct=land?vegSum/land:0;
  stats.microbePct=mic/totalW;
  stats.meanTemp=tempSum/totalW;
  stats.herb=0;stats.pred=0;stats.fish=0;stats.birds=0;
  animals.forEach(function(a){
    if(a.kind==="herb")stats.herb++; else if(a.kind==="pred")stats.pred++;
    else if(a.kind==="fish")stats.fish++; else stats.birds++;
  });
  stats.cityPop=0; stats.maxTech=0;
  cities.forEach(function(c){ stats.cityPop+=c.pop; if(c.tech>stats.maxTech)stats.maxTech=c.tech; });
  stats.pop=Math.round(stats.cityPop)+humans.length;
  stats.cities=cities.length;
}
function currentEra(){
  if(launched) return 7;
  if(stats.cities>=4||stats.maxTech>=55) return 6;
  if(stats.cities>=1) return 5;
  if(humans.length>0||tribes.length>0) return 4;
  if(stats.herb>0) return 3;
  if(stats.vegPct>0.06) return 2;
  if(stats.microbePct>0.02||stats.fish>0) return 1;
  return 0;
}
function checkEra(){
  var e=currentEra();
  if(e>era){
    era=e;
    var msgs={
      1:"La vida primitiva despierta en los océanos.",
      2:"Los continentes se tiñen de verde: comienza la Era verde.",
      3:"Las primeras bestias caminan sobre la tierra.",
      4:"¡Han surgido los primeros habitantes! Ya no estás solo.",
      5:"Se funda la primera ciudad: nace la civilización.",
      6:"Las naciones prosperan y se reparten el mundo.",
      7:"Tu civilización llega a las estrellas: Era espacial."
    };
    toast("✦ "+ERAS[era]+" ✦");
    logEvent(msgs[era]||("Comienza la era: "+ERAS[era]),"major");
    gainFaith(18);
    sfx.era();
    celebrate();
  }
}
function celebrate(){
  for(var i=0;i<40;i++){
    spawnParticle(rand(-1.1,1.1),rand(-Math.PI,Math.PI),rand(0.05,0.3),{
      color:choice(["#ffd166","#2ee6b8","#ff8fab","#8ecbff"]),life:rand(1,2),size:rand(2,4),
      vAlt:rand(0.02,0.09),vLat:rand(-0.03,0.03),vLon:rand(-0.03,0.03)
    });
  }
}
var objectives=[
  {label:"Moldea tu primer continente o isla",reward:25,done:false,check:function(){return flags.sculpted;}},
  {label:"Siembra vida hasta cubrir el 10% de la tierra de verde",reward:30,done:false,check:function(){return stats.vegPct>=0.10;}},
  {label:"Haz que nazcan animales terrestres",reward:30,done:false,check:function(){return stats.herb>=5;}},
  {label:"Completa la cadena alimentaria con depredadores",reward:35,done:false,check:function(){return stats.pred>=2;}},
  {label:"Guía la evolución hasta la primera tribu",reward:45,done:false,check:function(){return tribes.length>=1;}},
  {label:"Deja que funden su primera ciudad",reward:50,done:false,check:function(){return stats.cities>=1;}},
  {label:"Alcanza 3 ciudades en el mundo",reward:60,done:false,check:function(){return stats.cities>=3;}},
  {label:"Llega a 1.000 habitantes",reward:80,done:false,check:function(){return stats.pop>=1000;}},
  {label:"Que una nación sobreviva a una gran tormenta",reward:55,done:false,check:function(){return flags.stormSurvived;}},
  {label:"Que nazca una segunda generación heredando rasgos",reward:45,done:false,check:function(){return flags.secondGen;}},
  {label:"Que las especies desbloqueen 3 adaptaciones a su ritmo",reward:70,done:false,check:function(){
    var n=0; Object.keys(speciesEvo).forEach(function(k){ n+=speciesEvo[k].adaptations.length; }); return n>=3;
  }},
  {label:"Que un habitante domestique un animal por su cuenta",reward:55,done:false,check:function(){return flags.domesticated;}},
  {label:"Que una nación elija a su primer presidente",reward:70,done:false,check:function(){return flags.firstPresident;}},
  {label:"Que una nación sea próspera y estable",reward:80,done:false,check:function(){return flags.prosperous;}},
  {label:"Que la vida sobreviva a un evento rarísimo",reward:90,done:false,check:function(){return flags.rareSurvived;}},
  {label:"Lleva una civilización hasta las estrellas",reward:180,done:false,check:function(){return launched;}},
  {label:"Que dos especies hagan primer contacto entre mundos",reward:220,done:false,check:function(){
    return typeof interSummary==="function"&&interSummary().contacts>=1; }},
  {label:"Que dos especies comercien o se alíen y compartan tecnología",reward:320,done:false,check:function(){
    if(typeof interSummary!=="function") return false;
    var s=interSummary(); return s.trades>=1||s.alliances>=1; }},
  {label:"Que una especie lance naves galácticas o nazca una federación",reward:650,done:false,check:function(){
    if(typeof interSummary!=="function") return false;
    var s=interSummary(); return s.galactic>=1||!!s.federation; }},
  {label:"Que nazca una coalición o una especie se vuelva dominante",reward:420,done:false,check:function(){
    if(typeof interSummary!=="function") return false;
    var s=interSummary(); return s.coalitions>=1||!!s.dominant; }},
  {label:"Completa la red energética: civilización Tipo I",reward:260,done:false,check:function(){return ensureFaithEconomy().megaStage>=1;}},
  {label:"Completa el enjambre estelar: civilización Tipo II",reward:520,done:false,check:function(){return ensureFaithEconomy().megaStage>=2;}},
  {label:"Sostén la red galáctica: civilización Tipo III",reward:1200,done:false,check:function(){return ensureFaithEconomy().megaStage>=3;}},
  {label:"Despierta el Tipo IV: reabre el Umbral y vuelve a casa",reward:2000,done:false,check:function(){
    return typeof guideState!=="undefined"&&!!guideState&&!!guideState.galaxy&&!!guideState.galaxy.type4; }}
];
/* ============================================================
   Capítulos con objetivos + árbol de tecnología claro.
   Historia se juega en seis capítulos: cada uno dice qué
   quieres lograr, cómo, cuánto llevas y qué ganas. Los
   objetivos con ref son los hitos divinos de siempre (su fe
   se paga una vez, como antes); los nuevos pagan su fe al
   cumplirse y completar un capítulo paga un bono una vez.
   Todo queda guardado en guideState.chapters, dentro del
   universo aislado de cada modo. En Solitario no hay
   capítulos ni presión: se muestra el árbol y los hitos
   opcionales. En Creativo los capítulos son el ensayo del
   laboratorio, sin avisos ni recompensas que importen.
   El árbol no inventa sistemas: ordena los que ya existen
   (resonancia que despierta, inventos por tecnología y
   ascenso/defensa) para ver qué viene y qué necesitas.
   ============================================================ */
var objectivesView=null; /* null = capítulos, en Solitario árbol */
var treeBranch="todo";
var chapterOpen={};
var objectivesHtmlCache="";
function chapterStore(){
  ensureGuideState();
  if(!guideState.chapters||typeof guideState.chapters!=="object")
    guideState.chapters={paid:{},done:{},seen:false};
  if(!guideState.chapters.paid) guideState.chapters.paid={};
  if(!guideState.chapters.done) guideState.chapters.done={};
  return guideState.chapters;
}
function chRatio(cur,target){ return clamp(target?cur/target:0,0,1); }
function chProg(pct,text){ return {pct:clamp(pct||0,0,1),text:text||""}; }
function homeTechLevel(ctx){ return Math.round((ctx?ctx.tech:stats.maxTech/10)*10); }
function adaptationsCount(){
  var n=0;
  Object.keys(speciesEvo).forEach(function(k){
    n+=(speciesEvo[k].adaptations||[]).length;
  });
  return n;
}
function defenseReady(ctx){
  var prog=ctx&&ctx.program;
  return !!((prog&&(prog.shield>0||prog.platforms>0||
    (prog.alloc&&prog.alloc.defense>=2)))||guideState.defenseBonus>0);
}
var CHAPTERS=[
  {id:"despertar",n:"I",title:"Despertar el planeta",bonus:60,
   intro:"Nara: «Estás solo y señalado en un mundo desnudo; los vecinos alienígenas ya existían antes de ti, pero aún no saben que llegaste. Tu resonancia dormida solo sostiene 3 habilidades: moldea, siembra y deja que la vida arraigue.»",
   outro:"El planeta ya respira: verde, animales y una cadena de vida que se sostiene sola.",
   objectives:[
    {id:"moldea",ref:0,label:"Moldea tu primer continente o isla",
     how:"Usa Elevar tierra o Hundir y dibuja tu hogar. Al moldear despiertan Suavizar, Crear río, Crear lago y Secar cauce: tu agua dulce la dibujas tú.",
     act:{type:"tool",tool:"raise",label:"Moldear tierra"},
     check:function(){ return !!flags.sculpted; },
     progress:function(){ return chProg(flags.sculpted?1:0,flags.sculpted?"Terreno moldeado":"Aún no moldeas el terreno"); }},
    {id:"despierta",reward:25,label:"Despierta el planeta: 7% de verde o 6% de océano vivo",
     how:"Pinta con Sembrar vida sobre tierra y océano. Al despertar se abren Crear animales, Lluvia, Aplanar, las leyes del planeta y el impulso evolutivo.",
     act:{type:"tool",tool:"seed",label:"Sembrar vida"},
     check:function(ctx){ return ctx.veg>=0.07||(ctx.microbe||0)>=0.06; },
     progress:function(ctx){ return chProg(Math.max(ctx.veg/0.07,(ctx.microbe||0)/0.06),
       Math.round(ctx.veg*100)+"% verde · "+Math.round((ctx.microbe||0)*100)+"% océano vivo"); }},
    {id:"verde10",ref:1,label:"Siembra vida hasta cubrir el 10% de la tierra de verde",
     how:"Sigue sembrando y deja que el verde se expanda solo; la lluvia, cuando despierte, también ayuda.",
     act:{type:"tool",tool:"seed",label:"Sembrar vida"},
     check:function(ctx){ return ctx.veg>=0.10; },
     progress:function(ctx){ return chProg(ctx.veg/0.10,Math.round(ctx.veg*100)+"% de tierra verde"); }},
    {id:"herbivoros",ref:2,label:"Haz que nazcan animales terrestres",
     how:"Crear animales se desbloquea al despertar el planeta. Toca una zona verde y nacerá tu primera manada.",
     act:{type:"tool",tool:"animals",label:"Crear animales"},
     check:function(){ return stats.herb>=5; },
     progress:function(ctx){ return chProg(stats.herb/5,stats.herb+" herbívoros · "+ctx.animals+" animales en tu mundo"); }},
    {id:"depredadores",ref:3,label:"Completa la cadena alimentaria con depredadores",
     how:"Con herbívoros de sobra la cadena se completa sola; también puedes crear más animales en zonas verdes.",
     act:{type:"tool",tool:"animals",label:"Crear animales"},
     check:function(){ return stats.pred>=2; },
     progress:function(){ return chProg(stats.pred/2,stats.pred+" depredadores"); }},
    {id:"adaptaciones",ref:10,optional:true,label:"Que las especies desbloqueen 3 adaptaciones a su ritmo",
     how:"Opcional: las especies se adaptan solas; el impulso evolutivo de Evolución lo acelera cuando el planeta despierta.",
     act:{type:"pane",pane:"evolucion",label:"Ver evolución"},
     check:function(){ return adaptationsCount()>=3; },
     progress:function(){ return chProg(adaptationsCount()/3,adaptationsCount()+" adaptaciones"); }}
   ]},
  {id:"civilizacion",n:"II",title:"Primera civilización",bonus:140,
   intro:"Nara: «Tu pueblo ya no es una manada: necesita ciudad, servicios y alguien que vigile los sectores. Yo te digo dónde invertir; tú decides.»",
   outro:"Hay ciudades, servicios y naciones que se gobiernan solas. Tu mundo ya es una civilización.",
   objectives:[
    {id:"tribu",ref:4,label:"Guía la evolución hasta la primera tribu",
     how:"Crear tribu despierta con 8 animales vivos. Toca tierra fértil cerca del agua y tu pueblo despertará.",
     act:{type:"tool",tool:"humans",label:"Crear tribu"},
     check:function(){ return tribes.length>=1; },
     progress:function(ctx){ return chProg(ctx.animals/8,ctx.animals+" animales · 8 despiertan Crear tribu"); }},
    {id:"pueblo15",reward:30,label:"Haz crecer tu pueblo hasta 15 habitantes",
     how:"Con 15 habitantes despiertan Fundar ciudad, Tormenta e Incendio. Comida, verde y Bendición ayudan a crecer.",
     act:{type:"tool",tool:"humans",label:"Crear tribu"},
     check:function(ctx){ return ctx.humans>=15||ctx.cities>=1; },
     progress:function(ctx){ return chProg(ctx.humans/15,ctx.humans+" habitantes"); }},
    {id:"ciudad1",ref:5,label:"Deja que funden su primera ciudad",
     how:"Funda junto al agua y la tierra fértil: nacerán casas y, al crecer, hospitales, escuelas, policía y bomberos.",
     act:{type:"tool",tool:"city",label:"Fundar ciudad"},
     check:function(ctx){ return ctx.cities>=1; },
     progress:function(ctx){ return chProg(ctx.cities,ctx.cities+" ciudades"); }},
    {id:"primer-reporte",reward:35,label:"Lee tu primer reporte de Nara e invierte en un sector",
     how:"En Reportes, Nara marca el sector prioritario con datos reales. Invertir en sectores despierta con tu primera ciudad.",
     act:{type:"reportes",label:"Leer a Nara"},
     check:function(){ return !!guideState.lastReport&&guideState.sectorInvestments>=1; },
     progress:function(){ return chProg((guideState.lastReport?0.5:0)+(guideState.sectorInvestments>=1?0.5:0),
       (guideState.lastReport?"Reporte leído":"Falta el reporte")+" · "+
       (guideState.sectorInvestments>=1?"sector reforzado":"falta invertir")); }},
    {id:"ciudades3",ref:6,label:"Alcanza 3 ciudades en el mundo",
     how:"Envía colonos desde Reportes o funda otra ciudad: más ciudades significan más fe, fondos y expertos.",
     act:{type:"tool",tool:"city",label:"Fundar ciudad"},
     check:function(ctx){ return ctx.cities>=3; },
     progress:function(ctx){ return chProg(ctx.cities/3,ctx.cities+" de 3 ciudades"); }},
    {id:"pop1000",ref:7,label:"Llega a 1.000 habitantes",
     how:"Comida, hospitales y felicidad hacen crecer las ciudades; Nara te dice qué sector frena el crecimiento.",
     act:{type:"reportes",label:"Invertir en sectores"},
     check:function(ctx){ return ctx.pop>=1000; },
     progress:function(ctx){ return chProg(ctx.pop/1000,fmt(ctx.pop)+" habitantes"); }},
    {id:"segunda-gen",ref:9,optional:true,label:"Que nazca una segunda generación heredando rasgos",
     how:"Opcional: deja que tu pueblo forme familias; El Primero y su linaje también cuentan esta historia.",
     act:{type:"guia",section:"primero",label:"Ver a El Primero"},
     check:function(){ return !!flags.secondGen; },
     progress:function(){ return chProg(flags.secondGen?1:0,flags.secondGen?"Segunda generación nacida":"Aún no nace la segunda generación"); }},
    {id:"domestica",ref:11,optional:true,label:"Que un habitante domestique un animal por su cuenta",
     how:"Opcional: pasa solo cuando pueblo y animales conviven cerca el tiempo suficiente.",
     act:{type:"pane",pane:"evolucion",label:"Ver especies"},
     check:function(){ return !!flags.domesticated; },
     progress:function(){ return chProg(flags.domesticated?1:0,flags.domesticated?"Animal domesticado":"Todavía ningún animal domesticado"); }}
   ]},
  {id:"tipo1",n:"III",title:"Tipo I · la energía de tu planeta",bonus:320,
   intro:"Nara: «Las naciones crecen y el cielo deja de ser inocente. Defiende tu mundo y domina la energía de tu planeta: eso es el Tipo I.»",
   outro:"La red energética planetaria está completa: tu civilización domina la energía de su mundo. Tipo I.",
   objectives:[
    {id:"tech30",reward:60,label:"Lleva una ciudad a tecnología 30",
     how:"Escuelas, bibliotecas e Inspiración empujan; Ciencia sostenida en Evolución duplica la investigación un rato.",
     act:{type:"pane",pane:"evolucion",label:"Invertir en ciencia"},
     check:function(ctx){ return homeTechLevel(ctx)>=30; },
     progress:function(ctx){ return chProg(homeTechLevel(ctx)/30,"Tecnología "+homeTechLevel(ctx)+" de 30"); }},
    {id:"defensa",reward:80,label:"Prepara la defensa de tu planeta",
     how:"Asigna al menos 2 expertos de defensa o levanta el escudo planetario (tecnología 32) en Evolución. Tu planeta nunca se borra sin aviso, pero defender cuesta menos que reconstruir.",
     act:{type:"pane",pane:"evolucion",label:"Preparar defensa"},
     check:function(ctx){ return defenseReady(ctx); },
     progress:function(ctx){ var prog=ctx.program;
       return chProg(defenseReady(ctx)?1:(prog&&prog.alloc?prog.alloc.defense/2:0),
         "Defensa "+Math.round(ctx.defense||0)+(prog?" · escudo nivel "+prog.shield+" · "+prog.platforms+" plataformas":"")); }},
    {id:"ciudades4",reward:70,label:"Ten 4 ciudades en tu mundo",
     how:"La red energética del Tipo I necesita 4 ciudades que la sostengan y la paguen.",
     act:{type:"tool",tool:"city",label:"Fundar ciudad"},
     check:function(ctx){ return ctx.cities>=4; },
     progress:function(ctx){ return chProg(ctx.cities/4,ctx.cities+" de 4 ciudades"); }},
    {id:"prepara-tipo1",reward:90,label:"Prepara el Tipo I: redes (85) y 20.000 habitantes",
     how:"Universidad, distrito tecnológico, sector Tecnología y copiar tecnología ajena con expertos aceleran el salto.",
     act:{type:"pane",pane:"evolucion",label:"Acelerar ciencia"},
     check:function(ctx){ return homeTechLevel(ctx)>=85&&ctx.pop>=20000; },
     progress:function(ctx){ return chProg(Math.min(homeTechLevel(ctx)/85,ctx.pop/20000),
       "Tecnología "+homeTechLevel(ctx)+"/85 · "+fmt(ctx.pop)+"/20.000 hab."); }},
    {id:"mega1",ref:20,label:"Completa la red energética: civilización Tipo I",
     how:"Invierte fe por tramos en Evolución (900 fe en total) cuando cumplas redes (tecnología 85), 20.000 habitantes y 4 ciudades.",
     act:{type:"pane",pane:"evolucion",label:"Invertir en la red"},
     check:function(){ return ensureFaithEconomy().megaStage>=1; },
     progress:function(){ var eco=ensureFaithEconomy();
       return chProg(eco.megaStage>=1?1:eco.mega[0]/1300,fmt(eco.mega[0])+" de 1.300 fe invertidas"); }},
    {id:"prospera",ref:13,optional:true,label:"Que una nación sea próspera y estable",
     how:"Opcional: comercio, servicios y paz suben prosperidad y estabilidad; Nara vigila los sectores débiles.",
     act:{type:"reportes",label:"Ver sectores"},
     check:function(){ return !!flags.prosperous; },
     progress:function(ctx){ return chProg(flags.prosperous?1:ctx.prosperity,
       "Prosperidad "+Math.round(ctx.prosperity*100)+"% · estabilidad "+Math.round(ctx.stability*100)+"%"); }},
    {id:"presidente",ref:12,optional:true,label:"Que una nación elija a su primer presidente",
     how:"Opcional: al crecer, las naciones cambian de gobierno solas y eligen líderes.",
     act:{type:"pane",pane:"naciones",label:"Ver naciones"},
     check:function(){ return !!flags.firstPresident; },
     progress:function(){ return chProg(flags.firstPresident?1:0,flags.firstPresident?"Presidente elegido":"Aún sin presidente"); }},
    {id:"tormenta",ref:8,optional:true,label:"Que una nación sobreviva a una gran tormenta",
     how:"Opcional: las tormentas llegan solas; una nación con bomberos y servicios las sobrevive mejor.",
     act:{type:"reportes",label:"Reforzar emergencias"},
     check:function(){ return !!flags.stormSurvived; },
     progress:function(){ return chProg(flags.stormSurvived?1:0,flags.stormSurvived?"Tormenta sobrevivida":"Aún no sobreviven una gran tormenta"); }}
   ]},
  {id:"tipo2",n:"IV",title:"Tipo II · la energía de tu estrella",bonus:700,
   intro:"Nara: «Tu civilización mira las estrellas. Cohetes, satélites y colonias: dominar la energía de tu estrella es el Tipo II.»",
   outro:"El enjambre estelar aprovecha la energía de tu estrella. Tipo II: ya no sois solo un planeta.",
   objectives:[
    {id:"estrellas",ref:15,label:"Lleva tu civilización a las estrellas",
     how:"Tras desbloquear cohetería (tecnología 88, con su puerta de nación cumplida), una ciudad con más de 7.000 habitantes lanzará su primer cohete por sí sola. Sin esa habilidad nadie llega al espacio.",
     act:{type:"pane",pane:"evolucion",label:"Impulsar tecnología"},
     check:function(){ return !!launched; },
     progress:function(ctx){ return chProg(launched?1:homeTechLevel(ctx)/88,
       launched?"Cohetes lanzados":"Tecnología "+homeTechLevel(ctx)+" de 88 para cohetería"); }},
    {id:"satelites",reward:150,label:"Pon 6 satélites en órbita o funda 1 colonia en tu sistema",
     how:"Tras el primer cohete, las ciudades avanzadas lanzan satélites; colonizar otro mundo de tu sistema también cuenta para el Tipo II.",
     act:{type:"system",label:"Ver sistema solar"},
     check:function(){ return satelliteCount>=6||systemProgress().colonies>=1; },
     progress:function(){ var col=systemProgress().colonies;
       return chProg(Math.max(satelliteCount/6,col?1:0),
         satelliteCount+" satélites · "+col+" colonias en tu sistema"); }},
    {id:"prepara-tipo2",reward:180,label:"Prepara el Tipo II: levitación (95) y 45.000 habitantes",
     how:"Ciencia sostenida, sector Tecnología, expertos científicos y copiar tecnología ajena acortan el camino.",
     act:{type:"pane",pane:"evolucion",label:"Acelerar ciencia"},
     check:function(ctx){ return homeTechLevel(ctx)>=95&&ctx.pop>=45000; },
     progress:function(ctx){ return chProg(Math.min(homeTechLevel(ctx)/95,ctx.pop/45000),
       "Tecnología "+homeTechLevel(ctx)+"/95 · "+fmt(ctx.pop)+"/45.000 hab."); }},
    {id:"mega2",ref:21,label:"Completa el enjambre estelar: civilización Tipo II",
     how:"Invierte 3.600 fe por tramos en Evolución cuando cumplas Tipo I, levitación (tecnología 95), 45.000 habitantes y cohetes con 6 satélites o 1 colonia.",
     act:{type:"pane",pane:"evolucion",label:"Invertir en el enjambre"},
     check:function(){ return ensureFaithEconomy().megaStage>=2; },
     progress:function(){ var eco=ensureFaithEconomy();
       return chProg(eco.megaStage>=2?1:eco.mega[1]/4800,fmt(eco.mega[1])+" de 4.800 fe invertidas"); }},
    {id:"contacto",ref:16,optional:true,label:"Que dos especies hagan primer contacto entre mundos",
     how:"Observa a las civilizaciones previas y copia su tecnología con paciencia; en un mundo que siga desnudo puedes sembrar la chispa una vez.",
     act:{type:"system",label:"Ver sistema solar"},
     check:function(){ return typeof interSummary==="function"&&interSummary().contacts>=1; },
     progress:function(){ var n=typeof interSummary==="function"?interSummary().contacts:0;
       return chProg(n?1:0,n+" contactos entre especies"); }},
    {id:"rarisimo",ref:14,optional:true,label:"Que la vida sobreviva a un evento rarísimo",
     how:"Opcional: lluvia de meteoros, supernova o era de hielo… si tu vida lo sobrevive, es un hito de tu historia.",
     act:{type:"tree",label:"Ver árbol de tecnología"},
     check:function(){ return !!flags.rareSurvived; },
     progress:function(){ return chProg(flags.rareSurvived?1:0,flags.rareSurvived?"Evento rarísimo sobrevivido":"Aún no sobreviven un evento rarísimo"); }}
   ]},
  {id:"tipo3",n:"V",title:"Tipo III · la red galáctica",bonus:1400,
   intro:"Nara: «Ya no es un planeta: es una red. Comercio, federaciones y colonias sostienen el Tipo III, el penúltimo escalón.»",
   outro:"La red galáctica comparte energía, ciencia y fe entre mundos. Tipo III: solo falta reabrir el Umbral.",
   objectives:[
    {id:"galacticas",ref:18,label:"Que una especie lance naves galácticas o nazca una federación",
     how:"Las especies avanzadas se alían, comercian y lanzan naves galácticas; obsérvalas y copia su tecnología con paciencia.",
     act:{type:"system",label:"Ver sistema solar"},
     check:function(){ if(typeof interSummary!=="function") return false;
       var s=interSummary(); return s.galactic>=1||!!s.federation; },
     progress:function(){ var s=typeof interSummary==="function"?interSummary():{galactic:0,federation:null};
       return chProg(s.galactic>=1||s.federation?1:0,
         s.galactic+" especies galácticas"+(s.federation?" · federación activa":"")); }},
    {id:"prepara-tipo3",reward:300,label:"Prepara el Tipo III: propulsión interestelar (99), 80.000 hab. y red galáctica",
     how:"Necesitas además 2 colonias de tu civilización o una federación con tu mundo, y 7.000 fe invertida en total.",
     act:{type:"pane",pane:"evolucion",label:"Preparar la red"},
     check:function(ctx){ var sp=systemProgress(), eco=ensureFaithEconomy();
       return homeTechLevel(ctx)>=99&&ctx.pop>=80000&&(sp.colonies>=2||sp.federation)&&eco.invested>=4500; },
     progress:function(ctx){ var sp=systemProgress(), eco=ensureFaithEconomy();
       return chProg(Math.min(homeTechLevel(ctx)/99,ctx.pop/80000,eco.invested/4500),
         "Tecnología "+homeTechLevel(ctx)+"/99 · "+fmt(ctx.pop)+"/80.000 hab. · "+
         sp.colonies+" colonias · "+fmt(eco.invested)+"/7.000 fe invertida"); }},
    {id:"mega3",ref:22,label:"Sostén la red galáctica: civilización Tipo III",
     how:"Invierte 18.000 fe por tramos en Evolución cuando cumplas todos los requisitos de preparación.",
     act:{type:"pane",pane:"evolucion",label:"Invertir en la red galáctica"},
     check:function(){ return ensureFaithEconomy().megaStage>=3; },
     progress:function(){ var eco=ensureFaithEconomy();
       return chProg(eco.megaStage>=3?1:eco.mega[2]/18000,fmt(eco.mega[2])+" de 18.000 fe invertidas"); }},
    {id:"comercio-inter",ref:17,optional:true,label:"Que dos especies comercien o se alíen y compartan tecnología",
     how:"Opcional: el comercio entre mundos acelera a todos; la fe acelera el proceso, pero no reemplaza la paciencia.",
     act:{type:"system",label:"Ver sistema solar"},
     check:function(){ if(typeof interSummary!=="function") return false;
       var s=interSummary(); return s.trades>=1||s.alliances>=1; },
     progress:function(){ var s=typeof interSummary==="function"?interSummary():{trades:0,alliances:0};
       return chProg(s.trades>=1||s.alliances>=1?1:0,s.trades+" rutas de comercio · "+s.alliances+" alianzas"); }},
    {id:"coalicion",ref:19,optional:true,label:"Que nazca una coalición o una especie se vuelva dominante",
     how:"Opcional: la política galáctica se mueve sola; tu defensa decide si tu mundo la sobrevive.",
     act:{type:"system",label:"Ver sistema solar"},
     check:function(){ if(typeof interSummary!=="function") return false;
       var s=interSummary(); return s.coalitions>=1||!!s.dominant; },
     progress:function(){ var s=typeof interSummary==="function"?interSummary():{coalitions:0,dominant:null};
       return chProg(s.coalitions>=1||s.dominant?1:0,s.coalitions+" coaliciones"+(s.dominant?" · especie dominante":"")); }}
   ]},
  {id:"tipo4",n:"VI",title:"Tipo IV · volver a casa",bonus:1500,
   intro:"Nara: «Tres colonias galácticas y el Tipo III sostenido: la resonancia bastará para reabrir el Umbral. Vuelve a casa… o quédate como guardián.»",
   outro:"El Umbral está abierto. Eres Tipo IV otra vez: vuelve a tu dimensión o quédate como guardián del mundo que creaste.",
   objectives:[
    {id:"colonia-gal1",reward:400,label:"Coloniza tu primer sistema vecino",
     how:"Con Tipo III, en Guía → Modos, semilla y galaxia puedes colonizar o someter sistemas vecinos pagando fe, fondos y materiales.",
     act:{type:"guia",section:"modos",label:"Ver galaxia"},
     check:function(){ return typeof galaxyColonies==="function"&&galaxyColonies()>=1; },
     progress:function(){ var n=typeof galaxyColonies==="function"?galaxyColonies():0;
       return chProg(Math.min(n,1),n+" de 3 colonias galácticas"); }},
    {id:"colonias-gal3",reward:800,label:"Sostén 3 colonias galácticas",
     how:"Cada colonia suma resonancia a la red. Defiende tu mundo mientras tu civilización se expande.",
     act:{type:"guia",section:"modos",label:"Ver galaxia"},
     check:function(){ return typeof galaxyColonies==="function"&&galaxyColonies()>=3; },
     progress:function(){ var n=typeof galaxyColonies==="function"?galaxyColonies():0;
       return chProg(n/3,n+" de 3 colonias galácticas"); }},
    {id:"tipo4-final",ref:23,label:"Despierta el Tipo IV: reabre el Umbral y vuelve a casa",
     how:"Con 3 colonias galácticas y el Tipo III sostenido, tu resonancia reabre el Umbral. Tú eliges: volver o quedarte como guardián.",
     act:{type:"guia",section:"modos",label:"Ver galaxia"},
     check:function(){ return !!(guideState.galaxy&&guideState.galaxy.type4); },
     progress:function(){ var n=typeof galaxyColonies==="function"?galaxyColonies():0;
       return chProg(guideState.galaxy&&guideState.galaxy.type4?1:n/3*0.9,
         guideState.galaxy&&guideState.galaxy.type4?"Umbral abierto":"Resonancia "+Math.round(n/3*100)+"%"); }}
   ]}
];
function chapterObjectiveDone(o,ctx){
  var store=chapterStore();
  if(store.done[o.id]) return true;
  if(o.ref!==undefined&&objectives[o.ref]&&objectives[o.ref].done) return true;
  try{ return !!o.check(ctx); }catch(e){ return false; }
}
function chapterObjectiveReward(o){
  return o.ref!==undefined&&objectives[o.ref]?objectives[o.ref].reward:(o.reward||0);
}
function chapterProgress(ch,ctx){
  ctx=ctx||guideHomeContext();
  var req=0,reqDone=0,opt=0,optDone=0;
  ch.objectives.forEach(function(o){
    var done=chapterObjectiveDone(o,ctx);
    if(o.optional){ opt++; if(done) optDone++; }
    else{ req++; if(done) reqDone++; }
  });
  return {req:req,reqDone:reqDone,opt:opt,optDone:optDone,
    complete:req>0&&reqDone>=req,pct:req?reqDone/req:0};
}
function currentChapter(ctx){
  if(typeof CHAPTERS==="undefined"||!CHAPTERS) return null;
  ctx=ctx||guideHomeContext();
  for(var i=0;i<CHAPTERS.length;i++)
    if(!chapterProgress(CHAPTERS[i],ctx).complete) return CHAPTERS[i];
  return CHAPTERS[CHAPTERS.length-1];
}
function nextChapterObjective(ctx){
  ctx=ctx||guideHomeContext();
  var ch=currentChapter(ctx);
  if(!ch||chapterProgress(ch,ctx).complete) return null;
  for(var i=0;i<ch.objectives.length;i++){
    var o=ch.objectives[i];
    if(!o.optional&&!chapterObjectiveDone(o,ctx))
      return {chapter:ch,objective:o,progress:o.progress(ctx)};
  }
  return null;
}
function checkChapters(){
  if(typeof isSolo==="function"&&isSolo()) return;
  if(!started) return;
  if(typeof observerMode==="function"&&observerMode()) return;
  var store=chapterStore(), ctx=guideHomeContext();
  var baseline=!store.seen, changed=false;
  var quiet=baseline||(typeof isCreative==="function"&&isCreative());
  CHAPTERS.forEach(function(ch,idx){
    ch.objectives.forEach(function(o){
      if(o.ref!==undefined||store.done[o.id]) return;
      var ok=false;
      try{ ok=!!o.check(ctx); }catch(e){ ok=false; }
      if(!ok) return;
      store.done[o.id]=true; changed=true;
      if(!store.paid[o.id]){
        store.paid[o.id]=true;
        if(!quiet){
          gainFaith(o.reward||0);
          toast("Objetivo del Capítulo "+ch.n+" cumplido: +"+(o.reward||0)+" de fe");
          logEvent("Objetivo del Capítulo "+ch.n+" cumplido: "+o.label.toLowerCase()+
            " (+"+(o.reward||0)+" fe).","major");
          sfx.objective();
        }
      }
    });
    var cp=chapterProgress(ch,ctx);
    if(cp.complete&&!store.done["chapter-"+ch.id]){
      store.done["chapter-"+ch.id]=true; changed=true;
      if(!store.paid["chapter-"+ch.id]){
        store.paid["chapter-"+ch.id]=true;
        if(!quiet){
          gainFaith(ch.bonus);
          toast("✦ Capítulo "+ch.n+" completado: "+ch.title+" · +"+ch.bonus+" fe ✦");
          logEvent("Capítulo "+ch.n+" completado: "+ch.title+". "+ch.outro+
            " (+"+ch.bonus+" fe)","major");
          var next=CHAPTERS[idx+1];
          advisorSay("capitulo","Capítulo "+ch.n+" completado: "+ch.title,
            ch.outro+" Recibes +"+ch.bonus+" de fe."+
            (next?" Sigue el Capítulo "+next.n+": "+next.title+".":""),
            {type:"pane",pane:"objetivos"},false);
          celebrate(); sfx.era(); vibrate([24,50,24]);
        }
      }
    }
  });
  store.seen=true;
  if(changed){
    if(paneVisible("objetivos")) renderObjectives(true);
    updateHint();
  }
}
/* ---------- Árbol de tecnología: ramas reales del juego ---------- */
var POWER_TIERS=[
  {title:"Tus 3 habilidades iniciales",req:"Despiertas desde la caída: lo mínimo para moldear un hogar y sembrar vida.",
   tools:["raise","lower","seed"]},
  {title:"Moldea tu hogar",req:"Moldea el terreno una vez con Elevar tierra o Hundir.",
   tools:["smooth"]},
  {title:"La vida arraiga",req:"3% de tierra verde o 3% de océano con vida primitiva.",
   tools:["forest","meadow"]},
  {title:"El planeta despierta",req:"7% de tierra verde o 6% de océano con vida primitiva.",
   tools:["animals","rain","flatten"],
   extra:"También despiertan las leyes del planeta (mar, temperatura y lluvias) y el impulso evolutivo."},
  {title:"Fauna establecida",req:"8 animales vivos en tu planeta.",
   tools:["humans","bless","mountain"]},
  {title:"Climas extremos",req:"16 animales, una tribu o 12% de verde, según el poder.",
   tools:["desert","snow","swamp"]},
  {title:"Un pueblo crece",req:"15 habitantes en tu pueblo.",
   tools:["city","storm","fire"],
   extra:"También despiertan la inversión en sectores, enviar colonos y el escudo de fe de emergencia."},
  {title:"Primera ciudad",req:"Funda tu primera ciudad.",
   tools:["tech","prosperity","drought"]},
  {title:"Ciudades que se conocen",req:"2 ciudades en tu mundo.",
   tools:["peace","plague","freeze","meteor"]},
  {title:"Naciones rivales",req:"3 ciudades, o tecnología 20–25 según el poder.",
   tools:["war","volcano","quake","hurricane","eclipse"]},
  {title:"Poderes de era",req:"Tecnología 50–55 o una población enorme.",
   tools:["tsunami","iceage","meteorshower"]}
];
var INVENTION_WHY={
  "el fuego controlado":"La tribu se reúne, cocina y se defiende: empieza la cultura.",
  "las herramientas y la caza organizada":"Aldeas de madera y oficios que se enseñan.",
  "la agricultura y los graneros":"Cultivos y comida guardada para crecer sin hambre.",
  "la alfarería y el agua canalizada":"Acueductos: el agua llega a las casas.",
  "la rueda y los caminos":"Carreteras entre ciudades y comercio terrestre.",
  "la escritura y las escuelas":"La memoria se escribe: escuelas, bibliotecas y laboratorios.",
  "la navegación a vela":"Puertos con veleros y rutas marítimas.",
  "la metalurgia y las forjas":"Hierro, minas rentables y materiales en tierra.",
  "la medicina y los hospitales":"La población deja de caer con cada plaga.",
  "la imprenta y las universidades":"El saber se multiplica; avenidas y edificios modernos tempranos.",
  "el vapor y las fábricas":"Industria pesada, cargueros y ciudades que humean.",
  "la electricidad y el alumbrado":"Farolas, cristal y acero, y el escudo planetario.",
  "el automóvil":"Autos y camiones por las carreteras, con su tráfico.",
  "la aviación":"Aeropuertos y aviones entre ciudades.",
  "las telecomunicaciones y las redes":"Datos al instante y distritos tecnológicos.",
  "la cohetería":"La primera puerta del espacio: cohetes de verdad.",
  "los satélites y la órbita":"Constelaciones, sondas mineras y defensa orbital.",
  "las estaciones y la minería espacial":"Estación Anillo, flota minera y edificios futuristas.",
  "la levitación urbana: autos voladores":"Carriles aéreos sobre la megaciudad.",
  "la energía de fusión":"Megaciudades luminosas y la Capital Tipo III.",
  "la propulsión interestelar":"Colonias galácticas y el Umbral a la vista."
};
function treeNextUnlocks(ctx){
  var out={};
  for(var i=0;i<POWER_TIERS.length;i++){
    var locked=POWER_TIERS[i].tools.filter(function(id){
      return typeof toolUnlocked!=="function"||!toolUnlocked(id);
    });
    if(locked.length){ out.tier=POWER_TIERS[i]; break; }
  }
  var tech=homeTechLevel(ctx);
  if(typeof INVENTIONS!=="undefined")
    for(var j=0;j<INVENTIONS.length;j++)
      if(tech<INVENTIONS[j].tech){ out.invention=INVENTIONS[j]; break; }
  var eco=ensureFaithEconomy();
  if(eco.megaStage<3&&typeof MEGA_PROJECTS!=="undefined")
    out.mega=MEGA_PROJECTS[eco.megaStage];
  return out;
}
function chapterActionButton(act,primary){
  if(!act) return "";
  return '<button type="button" class="guide-btn-action'+(primary?" primary":"")+
    '" data-ch-action="'+escapeGuideHtml(act.type)+'"'+
    (act.tool?' data-tool="'+escapeGuideHtml(act.tool)+'"':"")+
    (act.pane?' data-pane="'+escapeGuideHtml(act.pane)+'"':"")+
    (act.section?' data-section="'+escapeGuideHtml(act.section)+'"':"")+
    ">"+escapeGuideHtml(act.label)+"</button>";
}
function renderChaptersHtml(ctx){
  var solo=typeof isSolo==="function"&&isSolo();
  var creative=typeof isCreative==="function"&&isCreative();
  var observer=typeof observerMode==="function"&&observerMode();
  var ch=currentChapter(ctx);
  var cp=chapterProgress(ch,ctx);
  var nxt=nextChapterObjective(ctx);
  var totalReq=0,totalDone=0;
  CHAPTERS.forEach(function(c){
    var p=chapterProgress(c,ctx); totalReq+=p.req; totalDone+=p.reqDone;
  });
  var html="";
  if(observer)
    html+='<div class="guide-lock">Estás observando otro mundo: los capítulos y el árbol son de tu planeta hogar, y solo avanzan allí. '+
      '<button type="button" class="guide-btn-action primary" data-ch-action="home">Volver a mi mundo</button></div>';
  html+='<section class="ch-hero"><div class="ch-hero-top"><span class="ch-kicker">'+
    (creative?"Laboratorio ∞ · ensayo del regreso":"Historia · seis capítulos")+
    '</span><span class="ch-pill">'+totalDone+" de "+totalReq+' objetivos</span></div>'+
    "<h3>Capítulo "+ch.n+" · "+escapeGuideHtml(ch.title)+"</h3>"+
    "<p>"+escapeGuideHtml(ch.intro)+"</p>"+
    '<div class="ch-bar" aria-hidden="true"><span style="width:'+Math.round(cp.pct*100)+'%"></span></div>'+
    (nxt?'<p class="ch-next"><strong>Siguiente objetivo:</strong> '+escapeGuideHtml(nxt.objective.label)+
      (nxt.progress.text?' <span>· '+escapeGuideHtml(nxt.progress.text)+"</span>":"")+"</p>"
      :'<p class="ch-next"><strong>Tipo IV alcanzado.</strong> El Umbral está abierto: vuelve a casa o quédate como guardián.</p>')+
    '<div class="guide-actions">'+
    (nxt?chapterActionButton(nxt.objective.act,true):"")+
    '<button type="button" class="guide-btn-action" data-obj-view="arbol">Ver árbol de tecnología</button>'+
    "</div></section>";
  html+='<div class="ch-nav" role="group" aria-label="Capítulos o árbol de tecnología">'+
    '<button type="button" data-obj-view="capitulos" aria-pressed="true">Capítulos</button>'+
    '<button type="button" data-obj-view="arbol" aria-pressed="false">Árbol de tecnología</button></div>';
  CHAPTERS.forEach(function(c){
    var p=chapterProgress(c,ctx);
    var isCurrent=c===ch&&!p.complete;
    var state=p.complete?"done":isCurrent?"current":"future";
    var stateLabel=p.complete?"Completado ✓":isCurrent?"En curso":"Más adelante";
    var open=chapterOpen[c.id]!==undefined?chapterOpen[c.id]:isCurrent;
    html+='<section class="ch-card '+state+'">'+
      '<button type="button" class="ch-head" data-ch-toggle="'+c.id+'" aria-expanded="'+(open?"true":"false")+'">'+
      '<span class="ch-num" aria-hidden="true">'+c.n+"</span>"+
      '<span class="ch-sum-main"><strong>'+escapeGuideHtml(c.title)+"</strong>"+
      "<small>"+p.reqDone+" de "+p.req+" objetivos"+
      (p.opt?" · "+p.optDone+" de "+p.opt+" opcionales":"")+
      " · bono +"+fmt(c.bonus)+" fe al completar</small></span>"+
      '<span class="ch-state">'+stateLabel+"</span></button>";
    if(open){
      html+='<div class="ch-body"><p class="ch-intro">'+escapeGuideHtml(c.intro)+"</p>"+
        '<div class="ch-bar" aria-hidden="true"><span style="width:'+Math.round(p.pct*100)+'%"></span></div>';
      var num=0;
      c.objectives.forEach(function(o){
        var done=chapterObjectiveDone(o,ctx);
        var prog=o.progress(ctx);
        var isNext=nxt&&nxt.objective===o;
        if(!o.optional) num++;
        html+='<div class="ch-obj'+(done?" done":"")+(isNext?" current":"")+(o.optional?" optional":"")+'">'+
          '<span class="ch-check" aria-hidden="true">'+(done?"✓":o.optional?"☆":num)+"</span>"+
          '<div class="ch-obj-main"><strong>'+escapeGuideHtml(o.label)+"</strong>"+
          (o.optional?' <span class="ch-opt-pill">Opcional</span>':"")+
          "<p>"+escapeGuideHtml(o.how)+"</p>"+
          '<div class="ch-obj-bar" aria-hidden="true"><span style="width:'+
            Math.round((done?1:prog.pct)*100)+'%"></span></div>'+
          (prog.text?'<span class="ch-obj-prog">'+escapeGuideHtml(prog.text)+"</span>":"")+
          "</div>"+
          '<div class="ch-obj-side"><span class="ch-reward">'+
            (done?"Hecho · ":"")+"+"+fmt(chapterObjectiveReward(o))+" fe</span>"+
            (done?"":chapterActionButton(o.act,isNext))+
          "</div></div>";
      });
      html+="</div>";
    }
    html+="</section>";
  });
  return html;
}
function renderTreeHtml(ctx){
  var solo=typeof isSolo==="function"&&isSolo();
  var creative=typeof isCreative==="function"&&isCreative();
  var observer=typeof observerMode==="function"&&observerMode();
  var tech=homeTechLevel(ctx);
  var eco=ensureFaithEconomy();
  var prog=ctx.program||null;
  var next=treeNextUnlocks(ctx);
  var html="";
  if(observer)
    html+='<div class="guide-lock">Estás observando otro mundo: este árbol es de tu planeta hogar. Tus poderes solo funcionan allí. '+
      '<button type="button" class="guide-btn-action primary" data-ch-action="home">Volver a mi mundo</button></div>';
  html+='<section class="ch-hero tree-hero"><div class="ch-hero-top"><span class="ch-kicker">'+
    (solo?"A tu ritmo · sin capítulos":creative?"Laboratorio ∞ · todo despierto aquí":"Qué viene y qué necesitas")+
    '</span><span class="ch-pill">Tecnología '+tech+"</span></div>"+
    "<h3>Árbol de tecnología</h3>"+
    "<p>Tres ramas que se alimentan entre sí: tu <strong>resonancia</strong> despierta poderes, la <strong>Inteligencia y Sabiduría</strong> de tus naciones aprende habilidades puerta a puerta —según población, obras y el dinero que produzcan— y tu <strong>ascenso</strong> defiende el planeta hasta el Tipo IV. Nada se salta: sin cohetería no hay espacio y sin levitación no hay autos voladores.</p>"+
    '<div class="tree-next">'+
    "<span><small>Próxima resonancia</small><strong>"+
      (next.tier?escapeGuideHtml(next.tier.title):"Toda tu resonancia despierta")+"</strong></span>"+
    "<span><small>Próximo invento</small><strong>"+
      (next.invention?escapeGuideHtml(next.invention.name)+" · tecnología "+next.invention.tech:"Todos los inventos")+"</strong></span>"+
    "<span><small>Próximo ascenso</small><strong>"+
      (next.mega?escapeGuideHtml(next.mega.name)+" ("+next.mega.type+")":"Tipo IV: coloniza sistemas vecinos")+"</strong></span>"+
    "</div>"+
    (solo?'<div class="guide-actions"><button type="button" class="guide-btn-action" data-obj-view="hitos">Ver hitos opcionales</button></div>':
      '<div class="guide-actions"><button type="button" class="guide-btn-action" data-obj-view="capitulos">Ver capítulos</button></div>')+
    "</section>";
  html+='<div class="ch-nav tree-filter" role="group" aria-label="Rama del árbol">'+
    [["todo","Todo"],["resonancia","Tu resonancia"],["civilizacion","Inteligencia y Sabiduría"],["ascenso","Ascenso y defensa"]]
    .map(function(pair){
      return '<button type="button" data-tree-filter="'+pair[0]+'" aria-pressed="'+
        (treeBranch===pair[0]?"true":"false")+'">'+pair[1]+"</button>";
    }).join("")+"</div>";
  /* Rama 1: resonancia */
  if(treeBranch==="todo"||treeBranch==="resonancia"){
    var openCount=typeof unlockedPowerCount==="function"?unlockedPowerCount():0;
    html+='<section class="tree-branch"><h3>Tu resonancia · '+
      (creative?"todo despierto en Creativo":openCount+" de "+TOOLS.length+" habilidades despiertas")+
      "</h3><p>Empiezas con 3 habilidades; el resto despierta al avanzar tu mundo y es tuyo para siempre en ese mundo. Toca una habilidad despierta para usarla.</p>"+
      '<div class="tree-chain">';
    var nextTierSeen=false;
    POWER_TIERS.forEach(function(tier){
      var tools=tier.tools.map(function(id){ return toolById(id); }).filter(Boolean);
      var unlocked=tools.filter(function(t){ return toolUnlocked(t.id); });
      var state=unlocked.length===tools.length?"done":!nextTierSeen?"next":"locked";
      if(state==="next") nextTierSeen=true;
      var firstLocked=tools.filter(function(t){ return !toolUnlocked(t.id); })[0];
      var info=firstLocked&&typeof powerUnlockInfo==="function"?powerUnlockInfo(firstLocked.id):null;
      html+='<article class="tree-node '+state+'"><span class="tree-dot" aria-hidden="true">'+
        (state==="done"?"✓":state==="next"?"✦":"🔒")+"</span>"+
        '<div class="tree-node-main"><div class="tree-node-head"><strong>'+
        escapeGuideHtml(tier.title)+"</strong>"+
        '<span class="tree-state">'+(state==="done"?"Despierto":state==="next"?"Siguiente":"Bloqueado")+"</span></div>"+
        "<p>"+escapeGuideHtml(tier.req)+
        (info&&info.progress?' <span class="tree-prog">'+escapeGuideHtml(info.progress)+".</span>":"")+
        (tier.extra?" "+escapeGuideHtml(tier.extra):"")+"</p>"+
        '<div class="tree-tools">'+tools.map(function(t){
          var un=toolUnlocked(t.id);
          var ti=un?null:powerUnlockInfo(t.id);
          return '<button type="button" class="tree-tool'+(un?"":" locked")+
            '" data-power-use="'+t.id+'" aria-label="'+
            escapeGuideHtml(t.name+(un?", cuesta "+t.cost+" de fe":", bloqueada. "+(ti?ti.need:"")))+'">'+
            iconSvg(t.icon)+"<span>"+escapeGuideHtml(t.name)+"</span><small>"+
            (un?t.cost+" fe"+(t.cont?"/s":""):"🔒 "+(ti?ti.short:"bloqueada"))+
            "</small></button>";
        }).join("")+"</div></div></article>";
    });
    html+="</div></section>";
  }
  /* Rama 2: Inteligencia y Sabiduria (mv-17). Cada habilidad es
     una puerta de la nacion mas avanzada: poblacion, ciudades,
     obras, sabiduria y dinero producido. Si falta algo, la
     tecnologia se frena justo antes y aqui se dice que falta. */
  if(treeBranch==="todo"||treeBranch==="civilizacion"){
    var bestTribe=null,bestTech=-1;
    tribes.forEach(function(t){
      var a=nationAggregates(t);
      if(a.cities&&a.tech>bestTech){ bestTech=a.tech; bestTribe=t; }
    });
    var wis=bestTribe&&typeof wisdomSummaryForTribe==="function"?
      wisdomSummaryForTribe(bestTribe):null;
    html+='<section class="tree-branch"><h3>Inteligencia y Sabiduría · tecnología '+tech+
      '</h3><p>'+escapeGuideHtml(typeof difficultyLabel==="function"?difficultyLabel():"")+
      '. Tus naciones aprenden <strong>puerta a puerta</strong>: cada habilidad pide tecnología, población, obras y <strong>dinero producido por la nación</strong>. La empujan escuelas, bibliotecas, universidad y distrito tecnológico, tu Inspiración, Ciencia sostenida y los sectores de Nara — pero ningún atajo salta una puerta cerrada.</p>'+
      (wis&&wis.next?'<p class="tree-prog"><strong>Siguiente puerta:</strong> '+
        escapeGuideHtml(wis.next.name)+' (tecnología '+wis.next.tech+')'+
        (wis.missing.length?' · falta: '+escapeGuideHtml(wis.missing.join(" · "))+
          '. La tecnología se frena justo antes hasta cumplirlo.':
          ' · puerta abierta: solo falta investigar hasta el umbral.')+'</p>':"")+
      '<div class="guide-actions"><button type="button" class="guide-btn-action" data-ch-action="pane" data-pane="evolucion">Invertir en ciencia</button>'+
      '<button type="button" class="guide-btn-action" data-ch-action="reportes">Sectores de Nara</button></div>'+
      '<div class="tree-chain">';
    var nextInvSeen=false;
    (typeof WISDOM_ABILITIES!=="undefined"?WISDOM_ABILITIES:[]).forEach(function(ab){
      var state=tech>=ab.tech?"done":!nextInvSeen?"next":"locked";
      if(state==="next") nextInvSeen=true;
      var name=ab.name.charAt(0).toUpperCase()+ab.name.slice(1);
      var miss=state==="next"&&wis?wis.missing:[];
      html+='<article class="tree-node '+state+'"><span class="tree-dot" aria-hidden="true">'+
        (state==="done"?"✓":state==="next"?"✦":"🔒")+"</span>"+
        '<div class="tree-node-main"><div class="tree-node-head"><strong>'+
        escapeGuideHtml(name)+'</strong><span class="tree-state">'+
        escapeGuideHtml(WISDOM_BRANCHES[ab.branch]||ab.branch)+' · tecnología '+ab.tech+"</span></div>"+
        "<p>"+escapeGuideHtml(ab.desc)+" <strong>Se ve:</strong> "+
        escapeGuideHtml(ab.unlock)+
        (state==="next"?' <span class="tree-prog">Ahora: tecnología '+tech+" de "+ab.tech+
          (miss.length?". Falta: "+escapeGuideHtml(miss.join(" · "))+".":" · puerta abierta.")+"</span>":"")+
        "</p>"+
        (state==="next"?'<div class="ch-obj-bar" aria-hidden="true"><span style="width:'+
          Math.round(chRatio(tech,ab.tech)*100)+'%"></span></div>':"")+
        "</div></article>";
    });
    html+="</div></section>";
  }
  /* Rama 3: ascenso y defensa */
  if(treeBranch==="todo"||treeBranch==="ascenso"){
    var cap=typeof expertCapacity==="function"?expertCapacity():0;
    var assigned=typeof expertsAssigned==="function"?expertsAssigned():0;
    var colonies=systemProgress().colonies;
    var gal=typeof galaxyColonies==="function"?galaxyColonies():0;
    var type4=!!(guideState.galaxy&&guideState.galaxy.type4);
    function node(state,title,req,body,act){
      return '<article class="tree-node '+state+'"><span class="tree-dot" aria-hidden="true">'+
        (state==="done"?"✓":state==="next"?"✦":"🔒")+"</span>"+
        '<div class="tree-node-main"><div class="tree-node-head"><strong>'+
        escapeGuideHtml(title)+'</strong><span class="tree-state">'+escapeGuideHtml(req)+"</span></div>"+
        "<p>"+body+"</p>"+
        (act?'<div class="guide-actions">'+chapterActionButton(act,false)+"</div>":"")+
        "</div></article>";
    }
    function lvlState(level,max,reqOk){
      if(level>=max) return "done";
      if(level>0||reqOk) return "next";
      return "locked";
    }
    html+='<section class="tree-branch"><h3>Ascenso y defensa</h3>'+
      "<p>Expertos, escudo y minería se pagan con fondos y materiales de tu civilización; la fe acelera. Los megaproyectos se pagan por tramos de fe en Evolución.</p>"+
      '<div class="tree-chain">';
    html+=node(cap>0?"next":"locked","Expertos de tu mundo",
      assigned+" de "+cap+" asignados",
      "Observadores, científicos, minería y defensa. Capacidad: primera ciudad, 200 habitantes y tecnología; los laboratorios la amplían. Ahora: "+assigned+" asignados de "+cap+".",
      {type:"pane",pane:"evolucion",label:"Repartir expertos"});
    html+=node(lvlState(prog?prog.labs:0,5,tech>=36),"Laboratorios · nivel "+(prog?prog.labs:0),
      "Escritura y escuelas · tecnología 36",
      "Más expertos y científicos más rápidos copiando tecnología ajena. Ahora: tecnología "+tech+" de 36.",
      {type:"pane",pane:"evolucion",label:"Ver programa"});
    html+=node(lvlState(prog?prog.telescope:0,5,ctx.cities>=1),"Observatorio · nivel "+(prog?prog.telescope:0),
      "Primera ciudad",
      "Datos de mundos ajenos sin tocarlos: la base para copiar su tecnología con paciencia.",
      {type:"pane",pane:"evolucion",label:"Ver programa"});
    html+=node(lvlState(prog?prog.shield:0,5,tech>=72&&ctx.cities>=1),
      "Escudo planetario · nivel "+(prog?prog.shield:0),"Electricidad · tecnología 72 · 1 ciudad",
      "Defiende tu único planeta de flotas hostiles: el escudo es energía, por eso espera a la electricidad. Ahora: tecnología "+tech+" de 72 · defensa total "+Math.round(ctx.defense||0)+".",
      {type:"pane",pane:"evolucion",label:"Levantar escudo"});
    html+=node(lvlState(prog?prog.sondas:0,3,tech>=88),
      "Sondas mineras · "+(prog?prog.sondas:0)+"/3","Cohetería · tecnología 88",
      "Mineras Ligeras sin tripulación: materiales y fondos del cinturón de asteroides, sin saquear a ninguna especie. Nadie sale al espacio antes de la cohetería. Ahora: tecnología "+tech+" de 88.",
      {type:"pane",pane:"evolucion",label:"Ver minería"});
    html+=node(lvlState(prog?prog.platforms:0,6,tech>=91),
      "Plataformas de defensa · "+(prog?prog.platforms:0)+"/6","Satélites y órbita · tecnología 91",
      "Defensa orbital que protege tu mundo; no ataca planetas ajenos. Ahora: tecnología "+tech+" de 91.",
      {type:"pane",pane:"evolucion",label:"Ver defensa orbital"});
    html+=node(lvlState(prog?prog.ships:0,5,tech>=93),
      "Naves mineras · "+(prog?prog.ships:0)+"/5","Estaciones y minería espacial · tecnología 93",
      "Tu flota crece por diseño: Minera Ligera, Carguero Industrial y la Nodriza con refinería y drones. Al alejar el zoom las ves en órbita y puedes tocarlas para ver su compañía y nacionalidad. Ahora: tecnología "+tech+" de 93.",
      {type:"pane",pane:"evolucion",label:"Ver minería"});
    html+=node(prog&&prog.copy?"next":tech>=11?"next":"locked","Copiar tecnología ajena",
      "Tecnología 11 · 2 científicos",
      "Observar no es comprender: datos, fondos, materiales y paciencia. Adaptar adaptaciones de un mundo con vida pide tecnología 8 y 1 científico."+
      (prog&&prog.copy?" <strong>Copia en marcha.</strong>":""),
      {type:"system",label:"Elegir mundo a observar"});
    if(typeof MEGA_PROJECTS!=="undefined") MEGA_PROJECTS.forEach(function(p,i){
      var state=eco.megaStage>i?"done":eco.megaStage===i?"next":"locked";
      html+=node(state,p.name+" · "+p.type,
        fmt(eco.mega[i])+" de "+fmt(p.cost)+" fe",
        escapeGuideHtml(p.desc)+" Requisitos: "+escapeGuideHtml(p.reqText)+
        ". Se paga por tramos de hasta 750 fe.",
        {type:"pane",pane:"evolucion",label:"Invertir fe"});
    });
    html+=node(type4?"done":eco.megaStage>=3?"next":"locked",
      "Tipo IV · reabrir el Umbral",gal+" de 3 colonias galácticas",
      "Con Tipo III sostenido y 3 colonias galácticas, tu resonancia reabre el Umbral: volver a casa o quedarte como guardián. Colonias en tu sistema: "+colonies+".",
      {type:"guia",section:"modos",label:"Ver galaxia"});
    html+="</div></section>";
  }
  return html;
}
function renderMilestonesHtml(ctx){
  var done=objectives.filter(function(o){ return o.done; }).length;
  var html='<section class="ch-hero"><div class="ch-hero-top"><span class="ch-kicker">Solitario · a tu ritmo</span>'+
    '<span class="ch-pill">'+done+" de "+objectives.length+' hitos</span></div>'+
    "<h3>Hitos opcionales</h3>"+
    "<p>Sin capítulos ni obligación: estos hitos solo celebran lo que tu mundo logre, y cada uno paga fe una vez si llega.</p>"+
    '<div class="guide-actions"><button type="button" class="guide-btn-action primary" data-obj-view="arbol">Ver árbol de tecnología</button></div></section>'+
    '<div class="ch-nav" role="group" aria-label="Árbol o hitos">'+
    '<button type="button" data-obj-view="arbol" aria-pressed="false">Árbol de tecnología</button>'+
    '<button type="button" data-obj-view="hitos" aria-pressed="true">Hitos opcionales</button></div>'+
    '<ul class="objectives">';
  objectives.forEach(function(o){
    html+='<li class="'+(o.done?"done":"")+'"><span class="box" aria-hidden="true">'+
      (o.done?"✓":"")+"</span><span>"+escapeGuideHtml(o.label)+
      '</span><span class="reward">+'+o.reward+" fe</span></li>";
  });
  html+="</ul>";
  return html;
}
function renderObjectives(force){
  var host=objectivesEl;
  if(!host) return;
  ensureGuideState();
  var ctx=guideHomeContext();
  var solo=typeof isSolo==="function"&&isSolo();
  var view=objectivesView||(solo?"arbol":"capitulos");
  if(solo&&view==="capitulos") view="arbol";
  if(!solo&&view==="hitos") view="capitulos";
  var html=view==="arbol"?renderTreeHtml(ctx):
    view==="hitos"?renderMilestonesHtml(ctx):renderChaptersHtml(ctx);
  if(!force){
    if(html===objectivesHtmlCache) return;
    var active=document.activeElement;
    if(active&&active!==host&&host.contains(active)) return;
  }
  objectivesHtmlCache=html;
  host.innerHTML=html;
}
function checkObjectives(){
  if(typeof observerMode==="function"&&observerMode()) return;
  var changed=false;
  objectives.forEach(function(o){
    if(!o.done&&o.check()){
      o.done=true; changed=true;
      gainFaith(o.reward);
      toast("Objetivo cumplido: +"+o.reward+" de fe");
      logEvent("Objetivo divino cumplido: "+o.label.toLowerCase()+" (+"+o.reward+" fe).","major");
      sfx.objective();
    }
  });
  if(changed) renderObjectives(true);
  checkChapters();
}
/* Acciones de capítulos y árbol: un solo oyente delegado */
if(objectivesEl){
  objectivesEl.addEventListener("click",function(ev){
    var el=ev.target.closest?ev.target.closest("[data-obj-view],[data-tree-filter],[data-ch-toggle],[data-power-use],[data-ch-action]"):null;
    if(!el) return;
    ensureAudio();
    if(el.hasAttribute("data-obj-view")){
      objectivesView=el.getAttribute("data-obj-view");
      renderObjectives(true);
      var navBtn=objectivesEl.querySelector('[data-obj-view="'+objectivesView+'"]');
      if(navBtn) navBtn.focus();
      var body=document.querySelector(".panel-body");
      if(body) body.scrollTop=0;
      vibrate(6); return;
    }
    if(el.hasAttribute("data-tree-filter")){
      treeBranch=el.getAttribute("data-tree-filter");
      renderObjectives(true);
      var chip=objectivesEl.querySelector('[data-tree-filter="'+treeBranch+'"]');
      if(chip) chip.focus();
      vibrate(6); return;
    }
    if(el.hasAttribute("data-ch-toggle")){
      var id=el.getAttribute("data-ch-toggle");
      chapterOpen[id]=el.getAttribute("aria-expanded")!=="true";
      renderObjectives(true);
      var head=objectivesEl.querySelector('[data-ch-toggle="'+id+'"]');
      if(head) head.focus();
      vibrate(6); return;
    }
    if(el.hasAttribute("data-power-use")){
      var toolId=el.getAttribute("data-power-use");
      if(typeof observerMode==="function"&&observerMode()){
        toast("Modo observador: tus poderes solo funcionan en tu planeta hogar.");
        sfx.denied(); return;
      }
      if(selectTool(toolId,{user:true})){
        closePanel();
        var t=toolById(toolId);
        toast((t?t.name:toolId)+" listo: toca tu planeta para usarlo");
      }
      return;
    }
    var type=el.getAttribute("data-ch-action");
    if(type==="tool"){
      if(typeof observerMode==="function"&&observerMode()){
        toast("Modo observador: vuelve a tu planeta hogar para actuar.");
        sfx.denied(); return;
      }
      if(selectTool(el.getAttribute("data-tool"),{user:true})) closePanel();
    }
    else if(type==="pane") openPanel(el.getAttribute("data-pane"));
    else if(type==="reportes") openReports();
    else if(type==="guia") openGuide(el.getAttribute("data-section"));
    else if(type==="system"){ closePanel(); setViewMode("system"); }
    else if(type==="tree"){ objectivesView="arbol"; renderObjectives(true); }
    else if(type==="home"){
      var home=typeof homePlanet==="function"?homePlanet():null;
      if(home) visitSysPlanet(home);
    }
    vibrate(6);
  });
}
function nationAggregates(t){
  var pop=0,cs=0,tech=0,capital=null,happy=0,food=0,infra=0;
  var territoryLevel=0,expandingCities=0;
  cities.forEach(function(c){
    if(c.tribe===t.id){
      pop+=c.pop; cs++; happy+=c.happiness; food+=c.food; infra+=(c.infra===undefined?0.55:c.infra);
      if(c.tech>tech) tech=c.tech;
      if(!capital||c.pop>capital.pop) capital=c;
      if(typeof cityTerritoryState==="function"){
        var territory=cityTerritoryState(c);
        if(territory.level>territoryLevel) territoryLevel=territory.level;
        if(territory.expanding) expandingCities++;
      }
    }
  });
  var members=0;
  humans.forEach(function(hu){ if(hu.tribe===t.id) members++; });
  return {pop:pop,cities:cs,tech:tech,capital:capital,members:members,
    territoryLevel:territoryLevel,expandingCities:expandingCities,
    happiness:cs?happy/cs:0.65,food:cs?food/cs:0.55,infra:cs?infra/cs:0.5};
}
function leaderTitle(t,agg){
  agg=agg||nationAggregates(t);
  if(t.firstCrowned) return "Rey eterno";
  if(t.gov==="republica") return "Presidente/a";
  if(t.gov==="federacion") return "Presidente/a federal";
  if(t.gov==="imperio") return "Emperador/a";
  if(t.gov==="dictadura") return "Dictador/a";
  if(t.gov==="reino") return "Monarca";
  if(t.gov==="consejo") return "Consejo de sabios";
  if(t.gov==="jefatura") return "Jefe/a supremo/a";
  return "Cacique";
}
function govLabel(t){
  return {tribu:"tribu",jefatura:"jefatura",reino:"reino",republica:"república",
    federacion:"federación",imperio:"imperio",dictadura:"dictadura",consejo:"consejo"}[t.gov]||"tribu";
}
function renderNations(){
  if(!paneVisible("naciones")){ nationsDirty=true; return; }
  nationsDirty=false;
  nationsEl.innerHTML="";
  var active=tribes.filter(function(t){
    var agg=nationAggregates(t);
    return agg.cities>0||agg.members>0;
  });
  if(!active.length){
    var li0=document.createElement("li"); li0.className="empty";
    li0.textContent="Aún no hay naciones. Siembra vida y espera la evolución, o crea habitantes con tus poderes: elegirán líder, oficio y territorio por sí mismos.";
    nationsEl.appendChild(li0); return;
  }
  active.sort(function(a,b){ return nationAggregates(b).pop-nationAggregates(a).pop; });
  active.forEach(function(t){
    ensureLeader(t);
    var agg=nationAggregates(t);
    var li=document.createElement("li");
    var sw=document.createElement("span"); sw.className="swatch flag-swatch";
    sw.innerHTML=(typeof nationFlagSvg==="function")?nationFlagSvg(t,34,23):"";
    sw.title="Bandera de los "+t.name+" · toca la ficha para ver todo el país";
    var main=document.createElement("span"); main.className="n-main";
    var name=document.createElement("span"); name.className="n-name";
    name.textContent=t.name+(t.atWar.length?" ⚔ en guerra":"")+(t.allies.length?" · aliada":"");
    main.appendChild(name);
    var sub=document.createElement("span"); sub.className="n-sub";
    var leaderTxt=t.leader?leaderTitle(t,agg)+" "+t.leader.name:"sin líder";
    sub.textContent=govLabel(t)+" · "+leaderTxt+
      (agg.capital?" · capital "+agg.capital.name:" · sin capital aún")+
      " · cultura "+cultureLabel(t)+" · política de "+(t.policy||"equilibrio");
    main.appendChild(sub);
    var sub2=document.createElement("span"); sub2.className="n-sub";
    sub2.textContent="Prosperidad "+Math.round((t.prosperity||0.5)*100)+"% · estabilidad "+
      Math.round((t.stability||0.7)*100)+"% · tesoro "+fmt(Math.max(0,t.treasury||0))+
      " · ejército "+fmt(t.military||0)+" · territorio nacional "+
      Math.round((t.territoryPct||0)*100)+"% de la tierra"+
      (agg.territoryLevel?" · territorio urbano máx. nivel "+agg.territoryLevel:"")+
      (agg.expandingCities?" · "+agg.expandingCities+
        (agg.expandingCities===1?" ciudad expandiéndose":" ciudades expandiéndose"):"");
    main.appendChild(sub2);
    if(typeof nationCityDefenseState==="function"){
      var defLine=document.createElement("span"); defLine.className="n-sub";
      var ndef=nationCityDefenseState(t);
      defLine.textContent="Ciudades armadas: "+Math.round(ndef.score)+
        " · preparación "+Math.round(ndef.readiness)+
        "% · reservas "+Math.round(ndef.stockpile*100)+
        "% · defensa permanente según su tecnología"+
        (ndef.weakest?" · más vulnerable: "+ndef.weakest.name:"");
      main.appendChild(defLine);
    }
    var venLine=document.createElement("span"); venLine.className="n-sub ven-line";
    var altarCount=cities.filter(function(c){
      return c.tribe===t.id&&c.structures.indexOf("altar")>=0;
    }).length;
    venLine.textContent=(t.firstCrowned?"👑 El Primero es su Rey eterno · ":"")+
      "Veneración a El Primero "+Math.round((t.veneration||0)*100)+"%"+
      (altarCount?" · "+altarCount+" altar(es) en su honor":" · aún sin altar")+
      " · color nacional y bandera propios · toca «Ficha» para ver ciudadanos, tecnología, ejército y presidente";
    main.appendChild(venLine);
    if(typeof wisdomSummaryForTribe==="function"){
      var wisLine=document.createElement("span"); wisLine.className="n-sub";
      var wsum=wisdomSummaryForTribe(t);
      wisLine.textContent="Inteligencia y Sabiduría: "+wsum.unlocked+" de "+wsum.total+
        " habilidades · dinero producido "+fmt(Math.max(0,t.incomeTotal||0))+
        (wsum.next?" · siguiente puerta: "+wsum.next.name+" (tec. "+wsum.next.tech+")"+
          (wsum.missing.length?" · falta: "+wsum.missing.join(" · "):" · puerta abierta"):"");
      main.appendChild(wisLine);
    }
    if(typeof lifeNationSummary==="function"){
      var lifeSum=lifeNationSummary(t);
      if(lifeSum.people){
        var lifeLine=document.createElement("span"); lifeLine.className="n-sub life-line";
        lifeLine.textContent="Vida individual: "+lifeSum.people+" personas conocidas · "+
          lifeSum.families+" familias · "+lifeSum.children+" niños · salud "+
          Math.round(lifeSum.health*100)+"% · felicidad "+Math.round(lifeSum.happiness*100)+
          "% · educación "+Math.round(lifeSum.education*100)+"% · empleo "+
          Math.round(lifeSum.employment*100)+"% · riqueza media "+fmt(lifeSum.wealth)+
          " monedas"+(lifeSum.businesses?" · "+lifeSum.businesses+" negocio(s) familiar(es)":"")+
          (lifeSum.elders?" · "+lifeSum.elders+" anciano(s) memoria viva":"");
        main.appendChild(lifeLine);
        var families=typeof lifeNotableFamilies==="function"?lifeNotableFamilies(t,3):[];
        if(families.length){
          var famLine=document.createElement("span"); famLine.className="n-sub life-line";
          famLine.textContent="Familias con historia: "+families.map(function(f){
            return "Casa "+f.surname+" ("+f.members.length+" vivos"+
              (f.children?", "+f.children+" niños":"")+
              (f.business?", "+f.business:"")+")";
          }).join(" · ");
          main.appendChild(famLine);
        }
      }
    }
    var others=tribes.filter(function(o){
      return o.id!==t.id&&nationAggregates(o).cities>0;
    });
    if(others.length){
      var sortedRel=others.slice().sort(function(x,y){
        return getRelation(t.id,x.id)-getRelation(t.id,y.id);
      });
      var worst=sortedRel[0],bestRel=sortedRel[sortedRel.length-1];
      var sub3=document.createElement("span"); sub3.className="n-sub";
      var warTxt=t.atWar.map(function(id){
        var m=relationMetaFor(t.id,id);
        return "⚔ "+(tribes[id]?tribes[id].name:"?")+
          (m.war?" ("+m.war.name+", "+fmt(m.war.casualties)+" bajas)":"");
      }).join(" · ");
      sub3.textContent=(warTxt?warTxt+" · ":"")+
        "Con los "+worst.name+": "+relationLabel(t,worst)+" ("+Math.round(getRelation(t.id,worst.id))+")"+
        (bestRel!==worst?" · con los "+bestRel.name+": "+relationLabel(t,bestRel)+
          " ("+Math.round(getRelation(t.id,bestRel.id))+")":"");
      main.appendChild(sub3);
    }
    var bar=document.createElement("div"); bar.className="prosperity-bar";
    var fill=document.createElement("div"); fill.className="prosperity-fill";
    fill.style.width=clamp((t.prosperity||0.5)*100,2,100)+"%";
    bar.appendChild(fill); main.appendChild(bar);
    var meta=document.createElement("span"); meta.className="n-meta";
    meta.textContent=agg.cities+" ciud. · "+fmt(agg.pop)+" hab. · tec. "+Math.round(agg.tech);
    var ficha=document.createElement("button");
    ficha.type="button"; ficha.className="nation-ficha-btn";
    ficha.textContent="Ficha";
    ficha.setAttribute("aria-label","Ver toda la información de los "+t.name);
    (function(tribeRef){
      ficha.addEventListener("click",function(){
        if(typeof openTerritoryCard==="function") openTerritoryCard(tribeRef,null,true);
      });
    })(t);
    li.appendChild(sw); li.appendChild(main); li.appendChild(meta); li.appendChild(ficha);
    nationsEl.appendChild(li);
  });
}
/* ---------- Ficha completa de un territorio ----------
   Al tocar un territorio (o una ciudad, o «Ficha» en Naciones)
   sale TODA su informacion: bandera y color, presidente o Rey
   eterno, ciudadanos, ciudades, nivel tecnologico, poderio
   militar, tesoro, prosperidad, estabilidad, cultura, politica,
   territorio, relaciones, guerras, veneracion a El Primero y la
   vida individual de su gente. */
function militaryPowerLabel(t,agg){
  var score=(t.military||0)*(0.6+agg.tech/100)+agg.cities*60;
  var maxScore=1;
  tribes.forEach(function(o){
    var oa=nationAggregates(o);
    var os=(o.military||0)*(0.6+oa.tech/100)+oa.cities*60;
    if(os>maxScore) maxScore=os;
  });
  var f=score/maxScore;
  return {score:Math.round(score),
    label:f>0.75?"potencia militar":f>0.45?"fuerte":f>0.22?"moderado":"débil"};
}
function territoryDossierHTML(t,city){
  ensureLeader(t);
  var agg=nationAggregates(t);
  var esc=(typeof escapeGuideHtml==="function")?escapeGuideHtml:function(v){return String(v);};
  var L=t.leader||{};
  var mil=militaryPowerLabel(t,agg);
  var life=(typeof lifeNationSummary==="function")?lifeNationSummary(t):null;
  var ownCities=cities.filter(function(c){ return c.tribe===t.id; })
    .sort(function(a,b){ return b.pop-a.pop; });
  var altarCount=ownCities.filter(function(c){
    return c.structures.indexOf("altar")>=0; }).length;
  var coastalCities=ownCities.filter(function(c){
    return typeof ensureCityCoast==="function"?ensureCityCoast(c).coastal:c.coastal;
  }).length;
  function row(k,v){ return '<div class="td-row"><span>'+k+'</span><strong>'+v+'</strong></div>'; }
  function pct(v){ return Math.round(clamp(v||0,0,1)*100)+"%"; }
  var html='<div class="td-head" style="--nation:'+t.color+'">'+
    ((typeof nationFlagSvg==="function")?nationFlagSvg(t,58,39):"")+
    '<div><h3>Los '+esc(t.name)+'</h3><p>'+esc(govLabel(t))+
    (agg.capital?" · capital "+esc(agg.capital.name):" · sin capital aún")+
    " · fundados en el año "+(t.bornYear||1)+"</p></div></div>";
  var nationDef=(typeof nationCityDefenseState==="function")?
    nationCityDefenseState(t):null;
  if(city){
    var coast=(typeof ensureCityCoast==="function")?ensureCityCoast(city):null;
    var terr=(typeof cityTerritoryState==="function")?cityTerritoryState(city):null;
    var cityDef=(typeof cityDefenseState==="function")?
      cityDefenseState(city):null;
    html+='<div class="td-city"><strong>'+esc(city.name)+
      (agg.capital&&agg.capital.name===city.name?" ★ capital":"")+"</strong> · "+
      esc(techStage(city.tech))+" · "+fmt(city.pop)+" hab. · tec. "+
      Math.round(city.tech)+" · felicidad "+pct(city.happiness)+
      " · comida "+pct(Math.min(1,city.food))+
      (coast&&coast.coastal?" · ciudad costera ("+esc(coast.kind)+
        ", índice costero "+coast.index.toFixed(2)+", puerto y malecón)":
        " · ciudad de interior")+
      ((typeof isMaxEvolution==="function"&&isMaxEvolution(city.tech))?
        " · <strong>★ nivel máximo de evolución</strong>":"")+
      (terr?" · territorio urbano nivel "+terr.level+" ("+esc(terr.label)+")"+
        (terr.expanding?", expandiéndose sobre el terreno":""):"")+
      (city.structures.length?" · obras: "+esc(city.structures.map(function(id){
        return {baseMilitar:"base militar",bateriaMisiles:"lanzamisiles",
          siloNuclear:"silo nuclear ☢",zonaMilitar:"zona militar",
          redDefensa:"red de defensa",escudoCiudad:"escudo urbano",
          centroTecnologico:"distrito tecnológico"}[id]||id;
      }).join(", ")):"")+
      (cityDef?"<br><strong>Defensa de la ciudad:</strong> "+
        esc(cityDef.tierName||cityDef.label)+" ("+esc(cityDef.label)+") — "+
        esc(cityDef.desc)+". Construida "+cityDef.built.toFixed(1).replace(".",",")+
        " / objetivo "+Math.round(cityDef.target)+
        " · preparación "+Math.round(cityDef.readiness)+
        " % · reservas "+Math.round(cityDef.stockpile*100)+" %"+
        (cityDef.project?" · obra en curso: "+esc(cityDef.project.name)+
          " ("+Math.round(city.projectProgress||0)+" %)":"")+
        ". Se mantiene en paz porque nadie sabe cuándo llegará una invasión.":"")+
      (typeof arsenalState==="function"?
        "<br><strong>Arsenal:</strong> "+
        esc(arsenalText(arsenalState(city)))+".":"")+
      "</div>";
  }
  html+='<div class="td-grid">'+
    row(t.firstCrowned?"Rey eterno":"Presidente / líder",
      esc(leaderTitle(t,agg))+" "+esc(L.name||"sin líder")+
      (L.age?" · "+Math.round(L.age)+" años":"")+
      (L.sinceYear?" · desde el año "+L.sinceYear:"")+
      " · popularidad "+pct(L.popularity))+
    row("Ciudadanos",fmt(agg.pop)+" habitantes en "+agg.cities+
      " ciudad(es) · "+agg.members+" personas conocidas"+
      (life&&life.people?" · "+life.families+" familias · "+life.children+
        " niños · "+life.elders+" ancianos":""))+
    row("Nivel tecnológico",Math.round(agg.tech)+" / 100 · "+
      esc(agg.capital?techStage(agg.capital.tech):"sin ciudades")+
      (agg.capital?" · "+agg.capital.inventions+" inventos en la capital":""))+
    row("Poderío militar",fmt(t.military||0)+" soldados · poder "+
      mil.label+" ("+fmt(mil.score)+")"+
      (t.atWar.length?" · ⚔ en guerra con "+
        t.atWar.map(function(id){return tribes[id]?esc(tribes[id].name):"?";}).join(", ")
        :" · en paz"))+
    (nationDef?row("Ciudades armadas",Math.round(nationDef.score)+
      " de defensa construida · preparación "+Math.round(nationDef.readiness)+
      " % · reservas "+Math.round(nationDef.stockpile*100)+" %"+
      (nationDef.weakest?" · ciudad más vulnerable: "+
        esc(nationDef.weakest.name):"")+
      " · se arman en paz según su tecnología, sin saber cuándo vendrá una invasión"):"")+
    (typeof arsenalSummary==="function"?(function(){
      var ars=arsenalSummary(ownCities);
      return row("Arsenal militar",ars.bases+" base(s) militar(es) · "+
        ars.jets+" aviones de guerra · "+ars.launchers+
        " lanzamisiles ("+ars.missiles+" misiles)"+
        (ars.nukes?" · ☢ "+ars.nukes+" ojiva(s) nuclear(es) en "+
          ars.silos+" silo(s): poderío nuclear de disuasión":
          " · sin poderío nuclear todavía"));
    })():"")+
    row("Territorio",Math.round((t.territoryPct||0)*100)+
      "% de la tierra del planeta · color nacional propio, dividido por ciudad"+
      (agg.expandingCities?" · "+agg.expandingCities+" ciudad(es) expandiendo su territorio":""))+
    row("Economía","tesoro "+fmt(Math.max(0,t.treasury||0))+
      " · dinero producido en su historia "+fmt(Math.max(0,t.incomeTotal||0))+
      " · prosperidad "+pct(t.prosperity)+" · estabilidad "+pct(t.stability)+
      " · política de "+esc(t.policy||"equilibrio"))+
    (typeof nationAgeState==="function"?(function(){
      var na=nationAgeState(t);
      if(!na||!na.agg.cities) return "";
      return row("Edad de la civilización",esc(na.age.name)+
        " · inteligencia "+na.intelligence+"/100 · sabiduría "+
        na.wisdomScore+"/100"+
        (na.next?" · siguiente: "+esc(na.next.name)+
          (na.missing.length?" · falta: "+esc(na.missing.join(" · "))
                            :" · puerta abierta")
                :" · ★ nivel máximo de evolución, rumbo al Tipo IV"));
    })():"")+
    (typeof wisdomSummaryForTribe==="function"?(function(){
      var w=wisdomSummaryForTribe(t);
      return row("Inteligencia y Sabiduría",w.unlocked+" de "+w.total+
        " habilidades aprendidas"+
        (w.next?" · siguiente puerta: "+esc(w.next.name)+" (tecnología "+w.next.tech+")"+
          (w.missing.length?" · falta: "+esc(w.missing.join(" · ")):" · puerta abierta")
          :" · rama completa"));
    })():"")+
    row("Bienestar","felicidad "+pct(agg.happiness)+" · comida "+
      pct(Math.min(1,agg.food))+" · infraestructura "+pct(agg.infra)+
      (life&&life.people?" · salud "+pct(life.health)+" · educación "+
        pct(life.education)+" · empleo "+pct(life.employment)+
        " · riqueza media "+fmt(life.wealth)+" monedas":""))+
    row("Cultura","cultura "+esc(cultureLabel(t))+
      " · ciudades costeras "+coastalCities+" de "+agg.cities)+
    row("El Primero",(t.firstCrowned?"👑 es su Rey eterno, inmortal y adorado":
      "veneración "+pct(t.veneration))+
      (typeof recognitionLevel==="function"?" · "+esc(recognitionLevel(t).label):"")+
      (altarCount?" · "+altarCount+" altar(es) en su honor":" · aún sin altar"))+
    "</div>";
  var others=tribes.filter(function(o){
    return o.id!==t.id&&nationAggregates(o).cities>0;
  });
  if(others.length){
    html+='<p class="td-rel">'+others.map(function(o){
      return "Con los "+esc(o.name)+": "+esc(relationLabel(t,o))+
        " ("+Math.round(getRelation(t.id,o.id))+")";
    }).join(" · ")+"</p>";
  }
  if(ownCities.length){
    html+='<h4 class="td-sub">Sus ciudades</h4><ul class="td-cities">'+
      ownCities.map(function(c){
        var cc=(typeof ensureCityCoast==="function")?ensureCityCoast(c):null;
        var ct=(typeof cityTerritoryState==="function")?cityTerritoryState(c):null;
        var cd=(typeof cityDefenseState==="function")?cityDefenseState(c):null;
        return '<li><i style="background:'+
          ((typeof cityShadeColor==="function")?cityShadeColor(c):t.color)+
          '"></i><strong>'+esc(c.name)+"</strong>"+
          (agg.capital&&agg.capital.name===c.name?" ★":"")+" · "+
          fmt(c.pop)+" hab. · tec. "+Math.round(c.tech)+" · "+
          esc(techStage(c.tech))+
          (cc&&cc.coastal?" · costera ("+esc(cc.kind)+")":"")+
          ((typeof isMaxEvolution==="function"&&isMaxEvolution(c.tech))?
            " · ★ nivel máximo de evolución":"")+
          (ct?" · territorio nivel "+ct.level+
            (ct.expanding?", expandiéndose":""):"")+
          (cd?" · defensa "+esc(cd.tierName||cd.label)+" "+
            cd.built.toFixed(1).replace(".",",")+
            " · preparación "+Math.round(cd.readiness)+" %":"")+
          (c.structures.indexOf("altar")>=0?" · 🛕 altar":"")+"</li>";
      }).join("")+"</ul>";
  }
  return html;
}
function renderClimatePanel(){
  if(!paneVisible("mundo")){ climateDirty=true; return; }
  climateDirty=false;
  var el=$("climateNow");
  if(!el) return;
  var front=frontLatLon();
  var hour=localHour(front.lon);
  var hh=Math.floor(hour), mm=Math.floor((hour-hh)*60);
  var w=weatherAt(front.lat,front.lon);
  var txt="<strong>"+dayPhase(hour)+" · "+(hh<10?"0":"")+hh+":"+(mm<10?"0":"")+mm+"</strong> en el centro de tu vista ("+
    seasonName(front.lat).toLowerCase()+" en ese hemisferio). Clima global: <strong>"+climate.name.toLowerCase()+"</strong>"+
    (Math.abs(climate.tempOffset)>0.6?" ("+(climate.tempOffset>0?"+":"")+climate.tempOffset.toFixed(0)+"° sobre lo normal)":"")+
    ". Frentes activos: "+weatherSystems.length+" · tormentas: "+storms.length+
    (w.label?". Aquí ahora: <strong>"+w.label+"</strong>":"")+".";
  var hurricanes=storms.filter(function(st){ return st.category>=1; });
  if(hurricanes.length) txt+='<span class="event-line">'+hurricanes.map(function(st){
    return "🌀 Huracán "+st.name+" · categoría "+st.category+(st.overLand?" · en tierra":" · sobre el océano");
  }).join("<br>")+"</span>";
  if(tornadoes.length) txt+='<span class="event-line">🌪 Tornado activo arrasando el campo</span>';
  var warPairs=[];
  tribes.forEach(function(t){ t.atWar.forEach(function(oid){
    if(t.id<oid&&tribes[oid]) warPairs.push(t.name+" ⚔ "+tribes[oid].name);
  }); });
  if(warPairs.length) txt+='<span class="event-line">Guerras: '+warPairs.join(" · ")+"</span>";
  var crashedNow=vehicles.filter(function(v){ return v.crashed; }).length;
  if(crashedNow) txt+='<span class="event-line">🚗 Accidente de tráfico: '+crashedNow+
    " vehículo(s) bloqueando la vía</span>";
  if(activeEvent) txt+='<span class="event-line">Evento raro en curso: '+activeEvent.name+"</span>";
  else if(time<eclipseUntil) txt+='<span class="event-line">Evento raro en curso: eclipse total</span>';
  else if(time<auroraUntil) txt+='<span class="event-line">Evento raro en curso: auroras polares</span>';
  if(el.innerHTML!==txt) el.innerHTML=txt;
}
function cultureLabel(t){
  if(!t||!t.culture) return "recién nacida";
  var c=t.culture;
  var best="cooperativa",bestV=c.cooperation;
  if(c.aggression>bestV){ best="guerrera"; bestV=c.aggression; }
  if(c.curiosity>bestV){ best="exploradora"; bestV=c.curiosity; }
  if(c.wisdom>bestV){ best="sabia"; bestV=c.wisdom; }
  if(c.trade>bestV){ best="comerciante"; bestV=c.trade; }
  return best;
}
function speciesPop(kind){
  if(kind==="human") return humans.length;
  return animals.filter(function(a){return a.kind===kind;}).length;
}
function renderEvolution(){
  var list=$("evolution");
  if(!list) return;
  if(!paneVisible("evolucion")){ evolutionDirty=true; renderFeatured(); return; }
  evolutionDirty=false;
  list.innerHTML="";
  Object.keys(SPECIES).forEach(function(kind){
    var sp=SPECIES[kind], ev=speciesEvo[kind], pop=speciesPop(kind);
    var li=document.createElement("li");
    var head=document.createElement("div"); head.className="evo-head";
    var dot=document.createElement("span"); dot.className="evo-dot";
    dot.style.background=(lifeStarted&&creatureDNA)?
      "hsl("+Math.round(creatureDNA.hue2*360)+",75%,62%)":sp.color;
    var name=document.createElement("span"); name.className="evo-name";
    name.textContent=(lifeStarted&&creatureDNA&&creatureDNA.names[kind])?
      creatureDNA.names[kind]:sp.name;
    var meta=document.createElement("span"); meta.className="evo-meta";
    meta.textContent=pop+" vivos · gen. "+ev.gen+" · "+ev.born+" nacidos";
    head.appendChild(dot); head.appendChild(name); head.appendChild(meta);
    li.appendChild(head);
    var adapt=document.createElement("div");
    if(ev.adaptations.length){
      adapt.className="evo-adapt";
      adapt.textContent="Adaptación: "+ev.adaptations[ev.adaptations.length-1].name+
        (ev.adaptations.length>1?" (+"+(ev.adaptations.length-1)+" más)":"");
    }else{
      adapt.className="evo-none";
      adapt.textContent=pop?"Aún sin adaptaciones: la presión del entorno las irá forjando.":
        lifeStarted?"Todavía no aparece en tu planeta.":
        "Sin vida todavía: aparecerá solo si tú inicias la vida en este mundo.";
    }
    li.appendChild(adapt);
    var pace=speciesPace(kind);
    var paceEl=document.createElement("div"); paceEl.className="evo-pace";
    var genYears=(creatureDNA&&creatureDNA.generationYears)?creatureDNA.generationYears[kind]:Math.round(18/pace);
    paceEl.textContent="Ritmo evolutivo "+paceLabel(pace)+" · ×"+pace.toFixed(2).replace(".",",")+
      " · generación ≈ "+genYears+" años · próxima adaptación "+
      Math.round(clamp(ev.points/ev.nextAt*100,0,100))+" %"+
      (evoBlessingMult()>1?" · impulso de fe activo":"");
    li.appendChild(paceEl);
    var evoBar=document.createElement("div"); evoBar.className="evo-progress";
    var evoFill=document.createElement("span");
    evoFill.style.width=clamp(ev.points/ev.nextAt*100,0,100)+"%";
    evoBar.appendChild(evoFill); li.appendChild(evoBar);
    [["Velocidad",ev.avgSpeed],["Inteligencia",ev.avgIntel],["Adaptación",ev.avgAdapt]].forEach(function(row){
      var tr=document.createElement("div"); tr.className="trait-row";
      var lab=document.createElement("span"); lab.textContent=row[0];
      var bar=document.createElement("div"); bar.className="trait-bar";
      var fill=document.createElement("div"); fill.className="trait-fill";
      fill.style.width=clamp((row[1]-0.5)/1.1*100,3,100)+"%";
      bar.appendChild(fill); tr.appendChild(lab); tr.appendChild(bar);
      li.appendChild(tr);
    });
    list.appendChild(li);
  });
  renderFaithEconomy(false);
  renderFeatured();
}
function bestAgent(){
  var best=null,bestScore=-1;
  function consider(ent,kind){
    var score=geneScore(ent.genes)*2+ent.gen*0.35+(ent.xp||0)*0.02+Math.min(ent.age,300)/300;
    if(score>bestScore){ bestScore=score; best={ent:ent,kind:kind}; }
  }
  animals.forEach(function(a){ consider(a,a.kind); });
  humans.forEach(function(hu){ consider(hu,"human"); });
  return best;
}
function renderFeatured(){
  var box=$("featured");
  if(!box) return;
  var found=bestAgent();
  var firstEnt=(typeof firstEntity==="function"&&guideOnHomePlanet()&&!guideObserverLocked())?firstEntity():null;
  if(firstEnt) found={ent:firstEnt,kind:"human"};
  featuredAgent=found?found.ent:null;
  var btn=$("followBtn");
  if(!found){
    box.querySelector(".f-name").textContent="Sin personajes todavía";
    box.querySelector("p").textContent="Siembra vida en tierra y océano. Cuando nazca la primera criatura, aquí podrás seguir al individuo más evolucionado del planeta.";
    btn.disabled=true;
    return;
  }
  var ent=found.ent;
  var title=found.kind==="human"
    ? ent.name+" · "+(ROLE_LABEL[ent.role]||"Habitante")
    : SPECIES[found.kind].singular+" de generación "+ent.gen;
  box.querySelector(".f-name").textContent=title;
  box.querySelector("p").textContent=
    (found.kind==="human"&&typeof lifeFeaturedText==="function"?
      lifeFeaturedText(ent)+" ":"")+
    (ent.isFirst?"Tu viva imagen inmortal en este mundo, respetado y adorado por tus civilizaciones. ":"")+
    "Ahora mismo está "+ent.state+". Personalidad "+personalityOf(ent.genes)+
    ", rasgos "+Math.round(geneScore(ent.genes)*100)+"% del promedio fundacional"+
    (found.kind==="human"&&tribes[ent.tribe]?", de la tribu "+tribes[ent.tribe].name:"")+".";
  btn.disabled=false;
}
var lastFaithPct=-1;
function updateHud(){
  setText(eraVal,ERAS[era]);
  setText(yearVal,fmt(Math.floor(yearFloat)+1));
  var front=frontLatLon(), hour=localHour(front.lon);
  var hh=Math.floor(hour), mm=Math.floor((hour-hh)*60);
  var clockEl=$("clockVal");
  if(clockEl) setText(clockEl,(hh<10?"0":"")+hh+":"+(mm<10?"0":"")+mm+
    (window.innerWidth>=1540?" · "+seasonName(front.lat):""));
  renderClimatePanel();
  faithRateCache=faithIncomePerSecond();
  setText(faithVal,(typeof isCreative==="function"&&isCreative())?"∞":fmt(faith));
  setText($("faithMax"),fmt(maxFaith()));
  setText($("faithRate"),"+"+faithRateCache.toFixed(2).replace(".",",")+"/s");
  if(paneVisible("evolucion")) renderFaithEconomy(false);
  var pct=clamp(faith/maxFaith()*100,0,100);
  if(Math.abs(pct-lastFaithPct)>0.4){ lastFaithPct=pct; faithFill.style.width=pct+"%"; }
  setText(popVal,fmt(stats.pop));
  setText(animalVal,fmt(animals.length));
  setText(cityVal,String(stats.cities));
  setText(landVal,Math.round(stats.landPct*100)+"% · "+Math.round(stats.meanTemp)+"°");
  updateHint();
}
