/* ============================================================
 * Mundo Vivo 3D · 09 · Zoom, entrada, bucle principal e interfaz
 * ------------------------------------------------------------
 * Zoom profundo y escala, entrada tactil/raton/teclado, controles de
 * la interfaz, bucle principal frame() y paneles/dialogos/opciones.
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Zoom profundo y escala =================
   El zoom actúa sobre la altitud (camDist-1), así se puede bajar desde
   la vista planetaria hasta casi rozar el suelo, entre las criaturas,
   sin saltos. Cerca de la superficie cada gesto se amortigua: el
   mismo pellizco o rueda mueve menos altitud y el encuadre se
   ajusta con precisión, sin pasarse de largo. */
var CAM_MIN=1.022, CAM_MAX=5.4;
function zoomAltitude(factor){
  /* Siguiendo una estación/nave minera (mv-16), el zoom la acerca
     a ella; alejar del todo devuelve la vista del planeta. */
  if(typeof orbitalZoom==="function"&&orbitalZoom(factor)) return;
  /* Deshacer el zoom hasta el final saca al sistema solar entero:
     el planeta queda en su órbita, evolucionando, y puedes bajar a otro. */
  if(factor>1.005&&started&&viewMode==="planet"&&camTargetDist>=CAM_MAX-0.005){
    zoomOutToSystem();
    return;
  }
  var alt=camTargetDist-1;
  var damp=alt<0.30?lerp(0.62,1,clamp(alt/0.30,0,1)):1;
  factor=Math.pow(factor,damp);
  camTargetDist=clamp(1+alt*factor,CAM_MIN,CAM_MAX);
  if(SETTINGS.reduceMotion) camDist=camTargetDist;
  updateScaleBadge();
}
var lastBadgeTxt="";
function updateScaleBadge(){
  if(!scaleBadge) return;
  var alt=camTargetDist-1;
  var zoom=2.3/Math.max(alt,0.01);
  var label=alt>=CAM_MAX-1-0.02&&started?"Aleja más: todo el sistema solar":
    alt>1.6?"Vista planetaria":alt>0.85?"Vista continental":alt>0.42?"Vista regional":
    alt>0.18?"Vista local":alt>0.07?"Entre las calles":"A ras del suelo · cielo y atmósfera";
  var zoomTxt="zoom ×"+zoom.toFixed(zoom<10?1:0);
  var txt=label+" · "+zoomTxt;
  if(txt!==lastBadgeTxt){
    lastBadgeTxt=txt;
    scaleBadge.innerHTML=label+" · <strong>"+zoomTxt+"</strong>";
  }
  syncBrushLabel();
}

/* ================= Entrada: girar, zoom y pintar ================= */
var pointers=new Map();
var dragState=null, pinchState=null, painting=false, lastPaintAt=0, lastPaintPoint=null;
/* En celular vertical el juego se dibuja girado 90° (ya en horizontal,
   sin aviso): el toque llega en coordenadas de pantalla y hay que
   pasarlo a coordenadas del juego. El tamaño útil es el de layout
   (clientWidth/Height), no el rectángulo girado. */
var forcedLandscapeQuery=window.matchMedia("(orientation: portrait) and (pointer: coarse) and (max-width: 640px)");
function localPoint(el,e){
  var rect=el.getBoundingClientRect();
  if(forcedLandscapeQuery.matches){
    return {x:e.clientY-rect.top,y:rect.right-e.clientX,w:el.clientWidth,h:el.clientHeight};
  }
  return {x:e.clientX-rect.left,y:e.clientY-rect.top,w:rect.width,h:rect.height};
}
function stagePoint(e){ return localPoint(stage,e); }
function pickLatLon(px,py,w,h){
  if(!three.ready) return null;
  var ndc=new THREE.Vector2((px/w)*2-1,-(py/h)*2+1);
  three.raycaster.setFromCamera(ndc,three.camera);
  var hit=new THREE.Vector3();
  var sphere=new THREE.Sphere(new THREE.Vector3(0,0,0),1.0);
  if(!three.raycaster.ray.intersectSphere(sphere,hit)) return null;
  var local=three.globe.worldToLocal(hit).normalize();
  return {lat:Math.asin(clamp(local.y,-1,1)),lon:Math.atan2(-local.z,local.x)};
}
function focusOn(lat,lon,dur){
  if(!three.ready) return;
  /* Durante la caída cinematográfica manda su cámara dirigida */
  if(typeof arrivalActive!=="undefined"&&arrivalActive&&
     typeof arrivalCine!=="undefined"&&arrivalCine) return;
  var dir=dirFromLatLon(lat,lon);
  var fromQ=three.globe.quaternion.clone();
  var toQ=new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(dir[0],dir[1],dir[2]),new THREE.Vector3(0,0,1));
  three.focusAnim={from:fromQ,to:toQ,t:0,dur:dur||1.15};
}
function syncYawPitchFromGlobe(){
  var e=new THREE.Euler().setFromQuaternion(three.globe.quaternion,"YXZ");
  yaw=e.y; pitch=clamp(e.x,-1.25,1.25);
}
function beginPaint(point){
  hideInspector();
  var tool=toolById(currentTool);
  if(!tool||!started) return;
  if(typeof observerMode==="function"&&observerMode()){
    toast("No puedes interferir en la evolución de un planeta ajeno.");
    selectTool("explore"); return;
  }
  if(!toolUnlocked(tool.id)){
    toast(powerLockMessage(tool));
    selectTool("explore"); return;
  }
  painting=true;
  lastPaintAt=performance.now();
  lastPaintPoint=point;
  strokeTargetH=null;
  if(tool.cont){
    if(faith<1){ spendFaith(9999); painting=false; return; }
    applyContinuous(tool,point.lat,point.lon,0.16);
    var paintCost=Math.min(faith,powerFaithCost(tool.cost*0.16*brushPower));
    faith-=paintCost; ensureFaithEconomy().spent+=paintCost;
    powerFeedback(tool,false);
  }else{
    if(spendFaith(tool.cost)){
      var faithBefore=faith;
      applyInstant(tool,point.lat,point.lon);
      /* Si el poder se reembolsó (sitio inválido), no celebrarlo */
      if(faith<faithBefore||(typeof isCreative==="function"&&isCreative()))
        powerFeedback(tool,true);
    }
    painting=false;
  }
  /* Pintar no abre el inspector: el poder ya se ve en el planeta. */
}
function continuePaint(point){
  var tool=toolById(currentTool);
  if(!tool||!tool.cont||!painting) return;
  if(!toolUnlocked(tool.id)){ painting=false; selectTool("explore"); return; }
  var now=performance.now();
  var dt=clamp((now-lastPaintAt)/1000,0.008,0.12);
  lastPaintAt=now;
  var cost=powerFaithCost(tool.cost*dt*brushPower);
  if(faith<cost){ spendFaith(9999); painting=false; return; }
  faith-=cost; ensureFaithEconomy().spent+=cost;
  /* Interpolar entre el punto anterior y el actual para trazos suaves */
  var steps=3;
  for(var s=1;s<=steps;s++){
    var lat=lerp(lastPaintPoint.lat,point.lat,s/steps);
    var lon=lastPaintPoint.lon+lonDiff(point.lon,lastPaintPoint.lon)*(s/steps);
    applyContinuous(tool,lat,wrapLon(lon),dt/steps);
  }
  lastPaintPoint=point;
}
var lastTap={t:0,x:0,y:0}, longPressTimer=null, selectionTimer=null;
/* Giro proporcional a la altitud: de lejos el planeta rota
   con el dedo; a ras del suelo el mismo arrastre recorre
   justo lo que se ve, para encuadrar una casa o un animal
   sin que la vista salga disparada. */
function rotFactor(){
  return 0.0052*clamp((camDist-1)/1.9,0.011,1)*
    SETTINGS.rotateSens*(SETTINGS.invertRotate?-1:1);
}
stage.addEventListener("pointerdown",function(e){
  if(viewMode==="system"){ sysPointerDown(e); return; }
  if(e.target.closest("button,input,.zoom-ctl,.minimap-wrap,.inspector,.hint-chip,.overlay .start-card")) return;
  followFirstMode=false;
  ensureAudio();
  try{ stage.setPointerCapture(e.pointerId); }catch(err){}
  var p=stagePoint(e);
  pointers.set(e.pointerId,{x:p.x,y:p.y});
  inertiaYaw=0; inertiaPitch=0;
  if(longPressTimer){ clearTimeout(longPressTimer); longPressTimer=null; }
  if(pointers.size===2){
    /* Dos dedos: pellizco para zoom + arrastre para girar, con cualquier poder */
    painting=false; dragState=null; hideInspector();
    if(selectionTimer){ clearTimeout(selectionTimer); selectionTimer=null; }
    var pts=Array.from(pointers.values());
    pinchState={
      dist:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),
      camDist:camDist,
      midX:(pts[0].x+pts[1].x)/2, midY:(pts[0].y+pts[1].y)/2,
      yaw:yaw,pitch:pitch
    };
    if(three.ready) three.focusAnim=null;
    e.preventDefault();
    return;
  }
  var rotate=e.button===2||e.button===1||currentTool==="explore"||!started;
  if(rotate){
    dragState={x:p.x,y:p.y,yaw:yaw,pitch:pitch,moved:false,
      lastX:p.x,lastY:p.y,lastT:performance.now(),yawVel:0,pitchVel:0,
      startT:performance.now(),
      craftAz:(typeof orbitalCraftCamAz!=="undefined")?orbitalCraftCamAz:0,
      craftEl:(typeof orbitalCraftCamEl!=="undefined")?orbitalCraftCamEl:0};
    if(three.ready) three.focusAnim=null;
    if(started&&currentTool==="explore"&&e.pointerType==="touch"){
      var lpX=p.x,lpY=p.y,lpW=p.w,lpH=p.h;
      longPressTimer=setTimeout(function(){
        longPressTimer=null;
        if(dragState&&!dragState.moved){
          var craft=(typeof pickOrbitalCraft==="function")
            ?pickOrbitalCraft(lpX,lpY,lpW,lpH):null;
          if(craft){ selectOrbitalCraft(craft,true); }
          else{
            var point=pickLatLon(lpX,lpY,lpW,lpH);
            if(point){ updateInspector(point.lat,point.lon); vibrate(12); }
          }
        }
      },500);
    }
  }else{
    var point=pickLatLon(p.x,p.y,p.w,p.h);
    if(point){ hoverPoint=point; beginPaint(point); }
  }
  e.preventDefault();
});
stage.addEventListener("pointermove",function(e){
  if(viewMode==="system"){ sysPointerMove(e); return; }
  var p=stagePoint(e);
  if(pointers.has(e.pointerId)) pointers.set(e.pointerId,{x:p.x,y:p.y});
  if(pinchState&&pointers.size>=2){
    var pts=Array.from(pointers.values());
    var dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
    var ratio=dist/Math.max(20,pinchState.dist);
    if(typeof selectedOrbitalCraft!=="undefined"&&selectedOrbitalCraft&&
       typeof orbitalCraftFollowing!=="undefined"&&orbitalCraftFollowing){
      if(pinchState.craftDist===undefined)
        pinchState.craftDist=orbitalCraftFocusDist;
      orbitalCraftFocusDist=clamp(pinchState.craftDist/Math.pow(ratio,SETTINGS.zoomSens),0.20,1.55);
      if(ratio<0.45&&orbitalCraftFocusDist>=1.54){
        orbitalCraftFollowing=false; camTargetDist=2.9; updateScaleBadge();
      }
      return;
    }
    var desiredDist=1+(pinchState.camDist-1)/Math.pow(ratio,SETTINGS.zoomSens);
    if(desiredDist>CAM_MAX*1.08&&started){
      pinchState=null; pointers.clear(); painting=false;
      zoomOutToSystem();
      return;
    }
    /* Suavizado: la altitud persigue al pellizco sin temblar,
       clave para detenerse justo entre las criaturas. */
    desiredDist=clamp(desiredDist,CAM_MIN,CAM_MAX);
    camDist+=(desiredDist-camDist)*(SETTINGS.reduceMotion?1:0.62);
    if(Math.abs(desiredDist-camDist)<0.0006) camDist=desiredDist;
    camTargetDist=camDist;
    var midX=(pts[0].x+pts[1].x)/2, midY=(pts[0].y+pts[1].y)/2;
    var rk=rotFactor();
    yaw=pinchState.yaw+(midX-pinchState.midX)*rk;
    pitch=clamp(pinchState.pitch+(midY-pinchState.midY)*rk,-1.25,1.25);
    updateScaleBadge();
    return;
  }
  if(dragState&&pointers.has(e.pointerId)){
    var dx=p.x-dragState.x, dy=p.y-dragState.y;
    if(Math.abs(dx)+Math.abs(dy)>4){
      if(!dragState.moved) hideInspector();
      dragState.moved=true;
      if(longPressTimer){ clearTimeout(longPressTimer); longPressTimer=null; }
      if(selectionTimer){ clearTimeout(selectionTimer); selectionTimer=null; }
    }
    if(typeof selectedOrbitalCraft!=="undefined"&&selectedOrbitalCraft&&
       typeof orbitalCraftFollowing!=="undefined"&&orbitalCraftFollowing){
      orbitalCraftCamAz=dragState.craftAz+dx*0.008;
      orbitalCraftCamEl=clamp(dragState.craftEl+dy*0.006,-0.25,1.05);
      dragState.lastX=p.x; dragState.lastY=p.y; dragState.lastT=performance.now();
      return;
    }
    var rotK=rotFactor();
    yaw=dragState.yaw+dx*rotK;
    pitch=clamp(dragState.pitch+dy*rotK,-1.25,1.25);
    var now=performance.now(), dtMove=Math.max(8,now-dragState.lastT)/1000;
    dragState.yawVel=dragState.yawVel*0.55+((p.x-dragState.lastX)*rotK/dtMove)*0.45;
    dragState.pitchVel=dragState.pitchVel*0.55+((p.y-dragState.lastY)*rotK/dtMove)*0.45;
    dragState.lastX=p.x; dragState.lastY=p.y; dragState.lastT=now;
    return;
  }
  var point=pickLatLon(p.x,p.y,p.w,p.h);
  if(point){
    hoverPoint=point;
    if(painting) continuePaint(point);
    /* Pasar el ratón nunca abre mensajes: solo el clic selecciona. */
    updateBrushRing();
  }else{
    hoverPoint=null;
    updateBrushRing();
  }
});
function endPointer(e){
  if(viewMode==="system"){ sysPointerUp(e); return; }
  if(longPressTimer){ clearTimeout(longPressTimer); longPressTimer=null; }
  pointers.delete(e.pointerId);
  if(pinchState&&pointers.size===1){
    /* Queda un dedo: seguir girando sin salto */
    pinchState=null;
    var rem=Array.from(pointers.values())[0];
    dragState={x:rem.x,y:rem.y,yaw:yaw,pitch:pitch,moved:true,
      lastX:rem.x,lastY:rem.y,lastT:performance.now(),yawVel:0,pitchVel:0,
      startT:performance.now()};
    painting=false;
    return;
  }
  if(pointers.size<2) pinchState=null;
  if(pointers.size===0){
    if(dragState&&e.type==="pointerup"){
      var p=stagePoint(e);
      var isTap=!dragState.moved&&performance.now()-dragState.startT<420;
      if(isTap&&currentTool==="explore"&&started){
        var craftTap=(typeof pickOrbitalCraft==="function")
          ?pickOrbitalCraft(p.x,p.y,p.w,p.h):null;
        if(craftTap){
          if(selectionTimer){ clearTimeout(selectionTimer); selectionTimer=null; }
          lastTap={t:0,x:0,y:0};
          selectOrbitalCraft(craftTap,true);
          dragState=null; painting=false; strokeTargetH=null;
          return;
        }
        var point=pickLatLon(p.x,p.y,p.w,p.h);
        var now=performance.now();
        var doubleTap=now-lastTap.t<380&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<52;
        if(doubleTap&&point){
          lastTap={t:0,x:0,y:0};
          if(selectionTimer){ clearTimeout(selectionTimer); selectionTimer=null; }
          hideInspector();
          if(e.shiftKey){ zoomAltitude(2.1); }
          else{ focusOn(point.lat,point.lon); zoomAltitude(0.42); }
          vibrate(10);
        }else{
          lastTap={t:now,x:p.x,y:p.y};
          /* Espera breve: si era doble toque para zoom, no sale
             ningún mensaje de selección. */
          if(point){
            if(selectionTimer) clearTimeout(selectionTimer);
            selectionTimer=setTimeout(function(){
              selectionTimer=null;
              updateInspector(point.lat,point.lon);
            },300);
          }
        }
      }else if(dragState.moved&&!SETTINGS.reduceMotion){
        inertiaYaw=clamp(dragState.yawVel,-2.4,2.4);
        inertiaPitch=clamp(dragState.pitchVel,-1.6,1.6);
      }
    }
    dragState=null; painting=false; strokeTargetH=null;
  }
}
stage.addEventListener("pointerup",endPointer);
stage.addEventListener("pointercancel",endPointer);
stage.addEventListener("pointerleave",function(e){
  if(e.pointerType==="mouse"&&pointers.size===0){ hoverPoint=null; updateBrushRing(); }
});
stage.addEventListener("contextmenu",function(e){ e.preventDefault(); });
stage.addEventListener("wheel",function(e){
  if(viewMode==="system"){ sysWheel(e); return; }
  if(e.target.closest(".overlay")) return;
  hideInspector();
  e.preventDefault();
  var delta=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?420:1);
  /* Rueda más fina y hacia el cursor: al acercar, el punto
     bajo el ratón viene al centro, como en un mapa. */
  if(delta<0&&started&&camTargetDist<2.6){
    var p=stagePoint(e), point=pickLatLon(p.x,p.y,p.w,p.h);
    if(point){
      var front=frontLatLon();
      var d=angDist(front.lat,front.lon,point.lat,point.lon);
      if(d>0.015&&d<0.85) focusOn(point.lat,point.lon,0.6);
    }
  }
  zoomAltitude(Math.exp(clamp(delta,-180,180)*0.0009*SETTINGS.zoomSens));
},{passive:false});
minimap.addEventListener("pointerdown",function(e){
  e.stopPropagation();
  var mp=localPoint(minimap,e);
  var lon=(mp.x/mp.w)*Math.PI*2-Math.PI;
  var lat=Math.PI/2-(mp.y/mp.h)*Math.PI;
  ensureAudio();
  focusOn(clamp(lat,-1.35,1.35),wrapLon(lon));
  /* El minimapa solo vuela: sin mensaje de coordenadas ni destino. */
  vibrate(10);
});
document.addEventListener("keydown",function(e){
  var tag=e.target&&e.target.tagName;
  if(tag==="INPUT"||tag==="SELECT"||tag==="TEXTAREA") return;
  var openDlg=document.querySelector(".dialog.open");
  if(openDlg){
    if(e.key==="Escape") closeDialog(openDlg);
    return;
  }
  if(e.key==="y"||e.key==="Y"){ ensureAudio(); locateFirst(); return; }
  if(e.key==="l"||e.key==="L"){ ensureAudio(); openGuide(); return; }
  if(e.key==="n"||e.key==="N"){ ensureAudio(); openReports(); return; }
  if(e.key==="g"||e.key==="G"){
    ensureAudio();
    setViewMode(viewMode==="system"?"planet":"system");
    return;
  }
  if(viewMode==="system"&&e.code!=="Space"){
    if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A") sysAz+=0.14*SETTINGS.rotateSens;
    else if(e.key==="ArrowRight"||e.key==="d"||e.key==="D") sysAz-=0.14*SETTINGS.rotateSens;
    else if(e.key==="ArrowUp"||e.key==="w"||e.key==="W"){ sysEl=clamp(sysEl+0.1,-1.35,1.45); sysAutoFit=false; }
    else if(e.key==="ArrowDown"||e.key==="s"||e.key==="S"){ sysEl=clamp(sysEl-0.1,-1.35,1.45); sysAutoFit=false; }
    else if(e.key==="+"||e.key==="=") zoomStep(1);
    else if(e.key==="-") zoomStep(-1);
    else if(e.key==="m"||e.key==="M") setSysMenuOpen(!sysMenuOpen);
    else if(e.key==="i"||e.key==="I") setSysDetailOpen(!sysDetailOpen);
    else if(e.key==="u"||e.key==="U") setSysUiHidden(!sysUiHidden);
    else if(e.key==="Escape"){
      if(sysUiHidden) setSysUiHidden(false);
      else if(sysMenuOpen) setSysMenuOpen(false);
      else if(sysDetailOpen) setSysDetailOpen(false);
      else if(sysFollow){
        sysFollow=false; sysViewName="sistema";
        renderSysDetail(); syncSysChrome();
      }else setViewMode("planet");
    }
    else return;
    return;
  }
  if(e.code==="Space"){
    if(e.target.closest&&e.target.closest("button")) return;
    e.preventDefault();
    ensureAudio(); togglePause();
  }
  else if(e.key==="Escape"){
    if(panelState.open) closePanel();
    else if(currentTool!=="explore") selectTool("explore");
  }
  else if(e.key>="0"&&e.key<="5"){
    var n=parseInt(e.key,10);
    if(n===0) selectTool("explore");
    else{
      var cat=CATEGORIES[n-1];
      selectCategory(cat.id,{user:true});
    }
  }
  else if(e.key==="q"||e.key==="Q"||e.key==="e"||e.key==="E"){
    var dir=(e.key==="e"||e.key==="E")?1:-1;
    brushDeg=clamp(Math.round((brushDeg+dir*0.5)*2)/2,0.5,18);
    $("brushSize").value=brushDeg;
    syncBrushLabel(); updateBrushRing();
  }
  else if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A"){ yaw+=0.18*SETTINGS.rotateSens; inertiaYaw=0; }
  else if(e.key==="ArrowRight"||e.key==="d"||e.key==="D"){ yaw-=0.18*SETTINGS.rotateSens; inertiaYaw=0; }
  else if(e.key==="ArrowUp"||e.key==="w"||e.key==="W") pitch=clamp(pitch+0.14,-1.25,1.25);
  else if(e.key==="ArrowDown"||e.key==="s"||e.key==="S") pitch=clamp(pitch-0.14,-1.25,1.25);
  else if(e.key==="+"||e.key==="=") zoomStep(1);
  else if(e.key==="-") zoomStep(-1);
  else if(e.key==="r"||e.key==="R") setAutoRotate(!autoRotate);
  else if(e.key==="f"||e.key==="F"){ var fb=$("followBtn"); if(fb&&!fb.disabled) fb.click(); }
  else if(e.key==="p"||e.key==="P") togglePanel();
  else if(e.key==="c"||e.key==="C"){ ensureAudio(); openPanel("objetivos"); }
  else if(e.key==="m"||e.key==="M"){
    SETTINGS.minimap=!SETTINGS.minimap;
    applyQuality(); syncSettingsUI(); renderTools();
  }
  else if(e.key==="o"||e.key==="O") openDialog($("settingsDialog"));
  else if(e.key==="h"||e.key==="H") openDialog($("helpDialog"));
});
function zoomStep(dir){
  if(viewMode==="system"){
    if(dir>0&&sysFollow&&SYS&&sysDistT<=sysDescendDist(SYS.planets[sysSel])+0.05){
      visitSysPlanet(SYS.planets[sysSel],{fromZoom:true});
      return;
    }
    sysAutoFit=false;
    sysDistT=clamp(sysDistT*Math.pow(dir>0?0.68:1.47,SETTINGS.zoomSens),4.5,150);
    if(sysFollow&&sysDistT>52){
      sysFollow=false; sysViewName="sistema";
      updateSysLiveText(); syncSysViewButtons();
    }
    return;
  }
  /* Paso según la altura: amplio de lejos para llegar pronto,
     fino de cerca para no pasarse del animal o la casa. */
  var alt=camTargetDist-1;
  var step=alt>0.85?0.70:alt>0.30?0.78:alt>0.10?0.83:0.87;
  zoomAltitude(Math.pow(dir>0?step:1/step,SETTINGS.zoomSens));
}
function resizeStage(){
  /* Mientras el escenario se expande a pantalla completa o regresa,
     el lienzo conserva su tamaño final y solo se escala por CSS:
     redimensionar el búfer WebGL en cada fotograma tiraría la fluidez */
  if(typeof arrivalStageAnimating!=="undefined"&&arrivalStageAnimating) return;
  var w=stage.clientWidth,h=stage.clientHeight;
  if(three.ready){
    three.renderer.setSize(w,h,false);
    three.camera.aspect=w/Math.max(1,h);
    three.camera.updateProjectionMatrix();
    updatePointScale();
  }
  if(typeof sysCam!=="undefined"&&sysCam){
    sysCam.aspect=w/Math.max(1,h);
    sysCam.updateProjectionMatrix();
  }
}
window.addEventListener("resize",resizeStage);

/* ================= Controles de la interfaz ================= */
function syncPlanetControls(){
  var obs=typeof observerMode==="function"&&observerMode();
  var laws=typeof planetLawsUnlocked!=="function"||planetLawsUnlocked();
  ["seaLevel","globalTemp","rainfall"].forEach(function(id){
    var input=$(id); if(!input) return;
    input.disabled=obs||!laws;
    var ctl=input.closest?input.closest(".planet-ctl"):null;
    if(ctl) ctl.classList.toggle("locked",obs||!laws);
  });
  var lockNote=$("planetLawLock");
  if(lockNote) lockNote.hidden=obs||laws;
  var intro=$("planetPaneIntro");
  if(intro) intro.textContent=obs?
    "Estás observando un planeta ajeno: nivel del mar, temperatura y lluvias están bloqueados. Su evolución no depende de ti.":
    !laws?
    "Las leyes de tu mundo aún duermen en tu resonancia. Moldea y siembra con tus 3 habilidades: al despertar el planeta podrás ajustar mar, temperatura y lluvias.":
    "Ajusta las leyes de tu único mundo. Todo reacciona solo: costas, biomas, cosechas y naciones. En un planeta ajeno estos controles se bloquean: solo observas.";
  $("seaLevel").value=seaLevel;
  $("globalTemp").value=globalTemp;
  $("rainfall").value=rainfall;
  $("seaOut").textContent=Math.round(seaLevel*4200)+" m";
  $("tempOut").textContent=Math.round(globalTemp)+"°";
  $("rainOut").textContent=rainfall<0.55?"Muy seco":rainfall<0.85?"Seco":rainfall<1.25?"Normal":rainfall<1.7?"Lluvioso":"Diluvio";
}
$("seaLevel").addEventListener("input",function(e){
  if(typeof observerMode==="function"&&observerMode()){ syncPlanetControls(); return; }
  if(typeof planetLawsUnlocked==="function"&&!planetLawsUnlocked()){
    syncPlanetControls();
    toast("🔒 Las leyes del planeta duermen: despiertan al despertar el planeta (7% verde o 6% de océano vivo), junto a Lluvia.");
    if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
    return;
  }
  seaLevel=parseFloat(e.target.value);
  syncPlanetControls();
  textureDirty=true; textureUrgent=true; terrainDirty=true; buildingsDirty=true;
});
$("globalTemp").addEventListener("input",function(e){
  if(typeof observerMode==="function"&&observerMode()){ syncPlanetControls(); return; }
  if(typeof planetLawsUnlocked==="function"&&!planetLawsUnlocked()){
    syncPlanetControls();
    toast("🔒 Las leyes del planeta duermen: despiertan al despertar el planeta (7% verde o 6% de océano vivo), junto a Lluvia.");
    if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
    return;
  }
  globalTemp=parseFloat(e.target.value);
  syncPlanetControls();
  textureDirty=true;
});
$("rainfall").addEventListener("input",function(e){
  if(typeof observerMode==="function"&&observerMode()){ syncPlanetControls(); return; }
  if(typeof planetLawsUnlocked==="function"&&!planetLawsUnlocked()){
    syncPlanetControls();
    toast("🔒 Las leyes del planeta duermen: despiertan al despertar el planeta (7% verde o 6% de océano vivo), junto a Lluvia.");
    if(typeof sfx!=="undefined"&&sfx.denied) sfx.denied();
    return;
  }
  rainfall=parseFloat(e.target.value);
  syncPlanetControls();
});
$("brushSize").addEventListener("input",function(e){
  brushDeg=parseFloat(e.target.value);
  syncBrushLabel();
  updateBrushRing();
});
$("brushPower").addEventListener("input",function(e){
  brushPower=parseFloat(e.target.value);
  $("brushPowerOut").textContent=brushPower.toFixed(1)+"×";
});
$("followBtn").addEventListener("click",function(){
  ensureAudio();
  renderEvolution();
  if(!featuredAgent) return;
  focusOn(featuredAgent.lat,featuredAgent.lon);
  if(camTargetDist>1.26) camTargetDist=1.26;
  updateScaleBadge();
  updateInspector(featuredAgent.lat,featuredAgent.lon);
  toast(featuredAgent.name?
    "Siguiendo a "+featuredAgent.name+": está "+featuredAgent.state:
    "Siguiendo al "+SPECIES[featuredAgent.kind].singular.toLowerCase()+" más evolucionado: está "+featuredAgent.state);
});
$("firstLocator").addEventListener("click",function(){ ensureAudio(); locateFirst(); });
$("firstPin").addEventListener("click",function(){ ensureAudio(); locateFirst(); });
/* Botones +/−: un toque da un paso fino y mantener pulsado
   acerca o aleja de forma continua y suave, para detenerse
   justo donde quieres sin tocar diez veces. */
function bindZoomButton(id,dir){
  var btn=$(id),holdTimer=null,holdInterval=null,suppressClick=false;
  function stopHold(){
    if(holdTimer){ clearTimeout(holdTimer); holdTimer=null; }
    if(holdInterval){ clearInterval(holdInterval); holdInterval=null; }
  }
  btn.addEventListener("pointerdown",function(e){
    if(e.button!==undefined&&e.button!==0) return;
    ensureAudio();
    suppressClick=true;
    zoomStep(dir);
    stopHold();
    holdTimer=setTimeout(function(){
      var ticks=0;
      holdInterval=setInterval(function(){
        ticks++;
        if(viewMode==="system"){ if(ticks%3===0) zoomStep(dir); return; }
        zoomAltitude(Math.pow(dir>0?0.955:1/0.955,SETTINGS.zoomSens));
      },70);
    },380);
  });
  ["pointerup","pointerleave","pointercancel"].forEach(function(ev){
    btn.addEventListener(ev,stopHold);
  });
  btn.addEventListener("click",function(){
    if(suppressClick){ suppressClick=false; return; }
    zoomStep(dir);
  });
}
bindZoomButton("zoomInBtn",1);
bindZoomButton("zoomOutBtn",-1);
function setAutoRotate(on){
  autoRotate=!!on;
  SETTINGS.autoRotate=autoRotate;
  $("rotateBtn").setAttribute("aria-pressed",autoRotate?"true":"false");
  var sw=document.querySelector('[data-switch="autoRotate"]');
  if(sw) sw.setAttribute("aria-checked",autoRotate?"true":"false");
}
$("rotateBtn").addEventListener("click",function(){ setAutoRotate(!autoRotate); });
setAutoRotate(autoRotate);
var autoPaused=false;
function setPaused(on){
  paused=!!on;
  $("pauseBtn").setAttribute("aria-pressed",paused?"true":"false");
  $("pauseBtn").textContent=paused?"▶":"❚❚";
  $("pauseBtn").setAttribute("aria-label",paused?"Reanudar el tiempo":"Pausar el tiempo");
}
function togglePause(){ autoPaused=false; setPaused(!paused); }
$("pauseBtn").addEventListener("click",function(){ ensureAudio(); togglePause(); });
document.querySelectorAll("[data-speed]").forEach(function(btn){
  btn.addEventListener("click",function(){
    speedMult=parseFloat(btn.dataset.speed);
    document.querySelectorAll("[data-speed]").forEach(function(b){
      b.setAttribute("aria-pressed",b===btn?"true":"false");
    });
    if(paused) togglePause();
  });
});
$("soundBtn").addEventListener("click",function(){
  setSound(!SETTINGS.sound);
});
document.querySelectorAll("[data-world]").forEach(function(btn){
  btn.addEventListener("click",function(){
    if(typeof isStory==="function"&&isStory()){
      toast("En Historia no eliges el planeta ni sus biomas: caerás al azar. Solo tu apariencia es tuya.");
      sfx.denied(); return;
    }
    if(typeof SYS!=="undefined"&&SYS){
      var homeW=typeof homePlanet==="function"?homePlanet():null;
      toast("Ya tienes tu único planeta"+(homeW?": "+homeW.name:"")+". Para elegir otra preferencia crea un sistema solar nuevo.");
      return;
    }
    preferredWorldType=btn.dataset.world;
    document.querySelectorAll("[data-world]").forEach(function(b){
      b.setAttribute("aria-pressed",b===btn?"true":"false");
    });
    detachToStandalone();
    generateWorld(preferredWorldType);
    if(isCreative()) faith=999999;
    var pref=WORLD_LABELS[preferredWorldType];
    toast("Tu preferencia: mundo "+(pref?pref.name:preferredWorldType)+
      (pref?" · "+pref.trait:"")+". Así nacerá tu planeta en "+GAME_MODES[gameMode].label+".");
    refreshStartCard();
  });
});
/* ---------- La caída cinematográfica por el portal ----------
   Al crear tu personaje y entrar, antes de estar en el planeta,
   vives una cinemática real en Three.js sobre tu propio mundo:
   plano general del planeta, el Umbral se abre en órbita baja con
   anillos rúnicos y un remolino de luz, caes como un haz de luz
   sin cuerpo, con tu aura y tu acento (estela, relámpagos, líneas de velocidad,
   cámara que te sigue y FOV que respira), impactas con ondas de
   choque que abrazan la curvatura del planeta y la cámara se
   asienta hasta entregarte el control sin corte. Recién al
   impactar existes en el planeta: solo, antes que nadie y siempre
   señalado. Saltable con botón, Esc o Enter; con movimiento
   reducido es una versión breve y serena, sin sacudida ni destello
   fuerte. Si WebGL no está disponible, cae la animación CSS de
   reserva. La calidad (partículas, fragmentos, segmentos) sigue
   al nivel gráfico elegido o automático. */
var arrivalActive=false, arrivalTimers=[], arrivalImpacted=false;
var arrivalOnImpact=null, arrivalSpot=null, arrivalPrevAutoRotate=null;
var arrivalCine=null;
/* Pantalla completa de la caída: el escenario se expande desde su
   hueco en la rejilla hasta cubrir todo el viewport y al final
   regresa a ese hueco, para que la animación nunca se vea pequeña
   ni recortada por la barra superior, el riel o el dock. */
var arrivalStageTimer=null, arrivalStageAnimating=false;
function arrivalWrap(){ return stage.parentElement; }
function arrivalSetWrapRect(wrap,r){
  wrap.style.left=r.left+"px"; wrap.style.top=r.top+"px";
  wrap.style.width=r.width+"px"; wrap.style.height=r.height+"px";
  wrap.style.right="auto"; wrap.style.bottom="auto";
}
function arrivalClearWrapRect(wrap){
  wrap.style.left=""; wrap.style.top=""; wrap.style.width="";
  wrap.style.height=""; wrap.style.right=""; wrap.style.bottom="";
  wrap.style.transition="";
}
function arrivalWrapRect(wrap){
  return {left:wrap.offsetLeft,top:wrap.offsetTop,
    width:wrap.offsetWidth,height:wrap.offsetHeight};
}
/* El hueco del escenario en la rejilla, calculado desde el layout
   vivo (sirve igual en PC, celular horizontal y vertical girado,
   donde las medidas offset ya vienen en coordenadas del juego) */
function arrivalGameRect(){
  var shell=$("shell"), top=document.querySelector(".topbar"),
    dock=document.querySelector(".dock"), panel=$("panel"),
    cat=document.querySelector(".cat-row");
  var rail=(cat&&getComputedStyle(cat).position==="fixed")?cat.offsetWidth:0;
  var panelW=0;
  if(panel&&document.body.classList.contains("panel-open")&&
     getComputedStyle(panel).position!=="fixed") panelW=panel.offsetWidth;
  var W=shell?shell.offsetWidth:window.innerWidth;
  var H=shell?shell.offsetHeight:window.innerHeight;
  var topH=top?top.offsetHeight:0, dockH=dock?dock.offsetHeight:0;
  return {left:rail,top:topH,
    width:Math.max(0,W-rail-panelW),
    height:Math.max(0,H-topH-dockH)};
}
function arrivalAnimateWrap(wrap,from,to,ms,done){
  if(arrivalStageTimer){ clearTimeout(arrivalStageTimer); arrivalStageTimer=null; }
  arrivalStageAnimating=true;
  arrivalSetWrapRect(wrap,from);
  void wrap.offsetWidth; /* asienta el rectángulo inicial */
  var ease="cubic-bezier(.22,.75,.25,1)";
  wrap.style.transition="left "+ms+"ms "+ease+",top "+ms+"ms "+ease+
    ",width "+ms+"ms "+ease+",height "+ms+"ms "+ease;
  arrivalSetWrapRect(wrap,to);
  arrivalStageTimer=setTimeout(function(){
    arrivalStageTimer=null;
    arrivalStageAnimating=false;
    if(done) done();
  },ms+50);
}
function arrivalExpandStage(reduced){
  var wrap=arrivalWrap(); if(!wrap) return;
  if(arrivalStageTimer){ clearTimeout(arrivalStageTimer); arrivalStageTimer=null; }
  arrivalStageAnimating=false;
  arrivalClearWrapRect(wrap);
  document.body.classList.remove("arrival-returning");
  var from=arrivalWrapRect(wrap);
  document.body.classList.add("arriving");
  var full=arrivalWrapRect(wrap);
  resizeStage(); /* el lienzo nace ya a pantalla completa */
  if(reduced||(Math.abs(from.width-full.width)<2&&
     Math.abs(from.height-full.height)<2)) return;
  arrivalAnimateWrap(wrap,from,full,800,function(){
    arrivalClearWrapRect(wrap);
    resizeStage();
  });
}
function arrivalReturnStage(skipped,reduced){
  var wrap=arrivalWrap();
  if(!wrap){ document.body.classList.remove("arriving"); return; }
  var current=arrivalWrapRect(wrap);
  document.body.classList.remove("arriving");
  document.body.classList.add("arrival-returning");
  var target=arrivalGameRect();
  var ms=reduced?0:(skipped?380:650);
  var finish=function(){
    arrivalClearWrapRect(wrap);
    document.body.classList.remove("arrival-returning");
    resizeStage();
  };
  if(!ms||(Math.abs(current.width-target.width)<2&&
     Math.abs(current.height-target.height)<2)){
    if(arrivalStageTimer){ clearTimeout(arrivalStageTimer); arrivalStageTimer=null; }
    arrivalStageAnimating=false;
    finish();
    return;
  }
  arrivalAnimateWrap(wrap,current,target,ms,finish);
}
function arrivalLater(ms,fn){
  arrivalTimers.push(setTimeout(fn,ms));
}
function arrivalCaption(text){
  var cap=$("arrivalCaption");
  if(!cap||cap.textContent===text) return;
  cap.textContent=text;
  cap.classList.remove("swap");
  void cap.offsetWidth;
  cap.classList.add("swap");
}
function arrivalPhase(phase){
  var screen=$("arrivalScreen");
  if(!screen) return;
  screen.classList.remove("phase-portal","phase-fall","phase-impact");
  if(phase) screen.classList.add("phase-"+phase);
}
/* Color válido o respaldo: sin esto la caída ni arrancaba */
function arrHex(value,fallback){
  return /^#[0-9a-f]{6}$/i.test(String(value||""))?value:fallback;
}
function arrSeg(t,a,b){ return clamp((t-a)/(b-a),0,1); }
function arrEaseOut(t){ return 1-Math.pow(1-t,3); }
function arrEaseIn(t){ return t*t*t; }
function arrEaseInOut(t){ return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }
function arrEaseOutBack(t){
  var c=1.70158;
  return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);
}
function arrSmooth(t){ return t*t*(3-2*t); }
function buildArrivalFx(){
  var sparks=$("arrivalSparks"), streaks=$("arrivalStreaks");
  if(sparks&&!sparks.children.length){
    var html="";
    for(var i=0;i<34;i++){
      var ang=(i/34)*Math.PI*2+rand(-0.12,0.12);
      var dist=rand(70,190);
      html+='<span class="arr-spark" style="--sx:'+Math.round(Math.cos(ang)*dist)+
        'px;--sy:'+Math.round(Math.sin(ang)*dist*0.62-rand(10,70))+
        'px;animation-delay:'+rand(0,0.22).toFixed(2)+'s"></span>';
    }
    sparks.innerHTML=html;
  }
  if(streaks&&!streaks.children.length){
    var lines="";
    for(var j=0;j<22;j++){
      lines+='<span class="arr-streak" style="left:'+rand(6,94).toFixed(1)+
        '%;animation-delay:'+rand(0,0.6).toFixed(2)+
        's;animation-duration:'+rand(0.45,0.8).toFixed(2)+'s"></span>';
    }
    streaks.innerHTML=lines;
  }
}
/* Ruido con filtro que se mueve: el aire de la caída y el golpe */
function cineNoise(dur,vol,f0,f1,type,delay){
  if(muted||!audioCtx) return;
  var t=audioCtx.currentTime+(delay||0);
  var len=Math.floor(audioCtx.sampleRate*dur);
  var buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate);
  var data=buf.getChannelData(0), last=0;
  for(var i=0;i<len;i++){
    var white=Math.random()*2-1;
    last=(last+0.24*white)/1.24;
    data[i]=(type==="lowpass"?last*3.2:white)*Math.sin(Math.PI*i/len);
  }
  var src=audioCtx.createBufferSource(); src.buffer=buf;
  var filter=audioCtx.createBiquadFilter();
  filter.type=type||"bandpass"; filter.Q.value=type==="lowpass"?0.6:1.1;
  filter.frequency.setValueAtTime(Math.max(40,f0),t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);
  var g=audioCtx.createGain();
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol),t+dur*0.28);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(filter); filter.connect(g);
  g.connect(masterGain||audioCtx.destination);
  src.start(t);
}
function arrivalSoundPortal(){
  tone(174.61,2.2,"sine",0.05,349.23);
  tone(261.63,2.2,"triangle",0.032,523.25,null,0.16);
  tone(440,1.9,"sine",0.022,880,null,0.34);
  tone(87.31,2.4,"sine",0.04,174.61,null,0.05);
  cineNoise(1.8,0.05,300,2400,"bandpass",0.1);
}
function arrivalSoundFall(){
  cineNoise(1.9,0.16,500,5200,"bandpass",0);
  cineNoise(1.9,0.07,180,900,"lowpass",0.1);
  tone(1174.66,1.5,"sine",0.035,293.66,null,0.05);
  tone(880,1.7,"triangle",0.02,220,null,0.12);
}
function arrivalSoundImpact(){
  cineNoise(1.1,0.24,900,70,"lowpass",0);
  noiseBurst(0.5,0.14,2400);
  tone(65.41,1.4,"sine",0.18,32.7);
  tone(130.81,1.1,"sine",0.08,65.41,null,0.03);
  tone(523.25,1.3,"sine",0.03,null,0.18);
  tone(783.99,1.4,"sine",0.026,null,0.34);
  tone(1046.5,1.6,"triangle",0.022,null,0.52);
}

/* El frente del haz: no caes como un personaje, caes como un haz
   de luz. Sin cuerpo ni silueta: filamentos finos y continuos que
   bajan del portal (conos que se afinan hacia arriba, nunca una
   cápsula), con un destello ancho y plano en el frente. El origen
   del grupo es la punta del haz. Tu cuerpo, con tu apariencia,
   solo existe al impactar. */
function buildArrivalBeamHead(accent,aura){
  var mats=[];
  function basic(color,opacity){
    var m=new THREE.MeshBasicMaterial({
      color:new THREE.Color(color),transparent:true,opacity:opacity,
      depthWrite:false,blending:THREE.AdditiveBlending,
      side:THREE.DoubleSide
    });
    m.userData.baseOpacity=opacity;
    mats.push(m);
    return m;
  }
  var head=new THREE.Group();
  var cone=new THREE.ConeGeometry(0.5,1,24,1,true);
  function filament(mat,width,height,x,z){
    var mesh=new THREE.Mesh(cone,mat);
    mesh.position.set(x||0,height/2,z||0);
    mesh.scale.set(width,height,width);
    head.add(mesh);
    return mesh;
  }
  /* Envoltura, acento y núcleo blanco: tres filamentos concéntricos */
  filament(basic(aura,0.30),0.42,2.1,0,0);
  filament(basic(accent,0.36),0.28,1.85,0,0);
  var core=filament(basic("#ffffff",0.92),0.14,1.55,0,0);
  /* Hilos laterales que fluyen junto al núcleo */
  [[0.13,0.05,aura,1.7],[-0.12,-0.06,accent,1.9],
   [0.05,-0.14,aura,1.45],[-0.06,0.13,accent,1.6]].forEach(function(spec){
    filament(basic(spec[2],0.5),0.045,spec[3],spec[0],spec[1]);
  });
  /* El frente: destello ancho y plano donde el haz perfora el aire */
  var flare=new THREE.Mesh(new THREE.SphereGeometry(0.5,24,12),
    basic("#ffffff",0.85));
  flare.scale.set(0.85,0.14,0.85);
  head.add(flare);
  var flareAura=new THREE.Mesh(new THREE.SphereGeometry(0.5,24,12),
    basic(aura,0.45));
  flareAura.scale.set(1.35,0.20,1.35);
  flareAura.position.y=0.03;
  head.add(flareAura);
  head.traverse(function(obj){ obj.renderOrder=13; });
  return {group:head,core:core,coreHeight:1.55,mats:mats};
}

function cineSpawn(c,x,y,z,vx,vy,vz,life,size,color,grav,drag){
  var p=c.particles, i=p.cursor;
  p.cursor=(p.cursor+1)%p.max;
  p.pos[i*3]=x; p.pos[i*3+1]=y; p.pos[i*3+2]=z;
  p.vel[i*3]=vx; p.vel[i*3+1]=vy; p.vel[i*3+2]=vz;
  p.life[i]=life; p.maxLife[i]=life;
  p.size[i]=size; p.grav[i]=grav||0; p.drag[i]=drag||0;
  p.base[i*3]=color.r; p.base[i*3+1]=color.g; p.base[i*3+2]=color.b;
}
function cineShockRing(segments,color){
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",
    new THREE.BufferAttribute(new Float32Array((segments+1)*2*3),3));
  var idx=[];
  for(var i=0;i<segments;i++){
    var a=i*2;
    idx.push(a,a+1,a+2,a+1,a+3,a+2);
  }
  geo.setIndex(idx);
  var mat=new THREE.MeshBasicMaterial({
    color:new THREE.Color(color),transparent:true,opacity:0,
    side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending
  });
  var mesh=new THREE.Mesh(geo,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=11;
  mesh.visible=false;
  return {mesh:mesh,segments:segments};
}
/* La onda abraza la esfera: cada vértice vive sobre la superficie */
function cineUpdateShockRing(c,ring,alpha,width,opacity){
  var pos=ring.mesh.geometry.attributes.position;
  var surf=c.surfR+0.0045;
  for(var i=0;i<=ring.segments;i++){
    var th=i/ring.segments*Math.PI*2;
    var cos=Math.cos(th), sin=Math.sin(th);
    var aIn=Math.max(0.0001,alpha-width), aOut=alpha;
    pos.setXYZ(i*2,
      Math.sin(aIn)*cos*surf,(surf)*Math.cos(aIn)-c.surfR,Math.sin(aIn)*sin*surf);
    pos.setXYZ(i*2+1,
      Math.sin(aOut)*cos*surf,(surf)*Math.cos(aOut)-c.surfR,Math.sin(aOut)*sin*surf);
  }
  pos.needsUpdate=true;
  ring.mesh.material.opacity=opacity;
  ring.mesh.visible=opacity>0.004&&alpha>0.002;
}

function buildArrivalCine(spot,look,design,aura,reduced){
  var tier=effectiveTier();
  var q=[0.45,0.7,1,1.35][tier]||1;
  var seg=tier<=1?40:64;
  var dir=dirFromLatLon(spot.lat,spot.lon);
  var normal=new THREE.Vector3(dir[0],dir[1],dir[2]);
  var east=new THREE.Vector3(-Math.sin(spot.lon),0,-Math.cos(spot.lon));
  if(east.lengthSq()<0.001) east.set(1,0,0);
  east.normalize();
  var south=new THREE.Vector3().crossVectors(east,normal).normalize();
  var surfR=surfRadius(spot.lat,spot.lon);
  var root=new THREE.Group();
  root.position.copy(normal).multiplyScalar(surfR+0.0012);
  var basis=new THREE.Matrix4().makeBasis(east,normal,south);
  root.quaternion.setFromRotationMatrix(basis);
  three.globe.add(root);

  var auraColor=new THREE.Color(aura);
  var tealColor=new THREE.Color("#2ee6b8");
  var whiteColor=new THREE.Color("#ffffff");
  var accentColor=new THREE.Color(arrHex(look.accent,"#2ee6b8"));
  var dotTex=three.particlePts.mat.uniforms.uMap.value;
  var portalY=0.54, portalR=0.19;

  function basicMat(color,opacity){
    return new THREE.MeshBasicMaterial({
      color:new THREE.Color(color),transparent:true,opacity:opacity,
      depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide
    });
  }

  /* --- El portal: remolino shader, anillos, runas y fragmentos --- */
  var portal=new THREE.Group();
  portal.position.y=portalY;
  root.add(portal);
  var discMat=new THREE.ShaderMaterial({
    uniforms:{
      uTime:{value:0},uOpen:{value:0},
      uAura:{value:auraColor},uTeal:{value:tealColor}
    },
    vertexShader:[
      "varying vec2 vUv;",
      "void main(){ vUv=uv;",
      "  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }"
    ].join("\n"),
    fragmentShader:[
      "uniform float uTime; uniform float uOpen;",
      "uniform vec3 uAura; uniform vec3 uTeal;",
      "varying vec2 vUv;",
      "void main(){",
      "  vec2 p=vUv*2.0-1.0;",
      "  float r=length(p);",
      "  float ang=atan(p.y,p.x);",
      "  float spiral=sin(ang*3.0-r*10.0+uTime*2.7)*0.5+0.5;",
      "  float spiral2=sin(ang*5.0+r*16.0-uTime*4.1)*0.5+0.5;",
      "  float core=smoothstep(0.58,0.0,r);",
      "  float edge=smoothstep(1.0,0.70,r);",
      "  float rim=smoothstep(0.15,0.0,abs(r-0.87));",
      "  vec3 col=mix(uTeal,uAura,spiral);",
      "  col=mix(col,vec3(1.0),core*0.85+rim*0.45);",
      "  float alpha=edge*(0.20+0.80*spiral2)*(0.35+0.65*core+rim*0.5);",
      "  gl_FragColor=vec4(col*(1.15+core*1.3),alpha*uOpen);",
      "}"
    ].join("\n"),
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending
  });
  var disc=new THREE.Mesh(new THREE.CircleGeometry(portalR,seg),discMat);
  disc.rotation.x=-Math.PI/2;
  disc.renderOrder=13;
  portal.add(disc);
  var rings=[];
  [[1,0.0062,aura,0.95],[0.84,0.0042,"#2ee6b8",0.85],[0.66,0.003,"#ffffff",0.8]]
    .forEach(function(spec){
      var ring=new THREE.Mesh(
        new THREE.TorusGeometry(portalR*spec[0],spec[1],10,seg),
        basicMat(spec[2],0));
      ring.rotation.x=Math.PI/2;
      ring.renderOrder=13;
      ring.userData.baseOpacity=spec[3];
      portal.add(ring);
      rings.push(ring);
    });
  var runeCount=Math.round(36*q);
  var runes=new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.016,0.0035,0.006),basicMat(aura,0),runeCount);
  runes.renderOrder=13;
  runes.frustumCulled=false;
  var dummy=new THREE.Object3D();
  for(var ri=0;ri<runeCount;ri++){
    var ra=ri/runeCount*Math.PI*2;
    dummy.position.set(Math.cos(ra)*portalR*1.14,0,Math.sin(ra)*portalR*1.14);
    dummy.rotation.set(0,-ra+(ri%3===0?0.5:0),0);
    var rs=ri%4===0?1.5:1;
    dummy.scale.set(rs,1,1);
    dummy.updateMatrix();
    runes.setMatrixAt(ri,dummy.matrix);
  }
  runes.instanceMatrix.needsUpdate=true;
  portal.add(runes);
  var shardCount=Math.max(10,Math.round(30*q));
  var shards=new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.011),
    new THREE.MeshPhongMaterial({
      color:auraColor,emissive:auraColor,emissiveIntensity:0.7,
      shininess:60,transparent:true,opacity:0.95
    }),shardCount);
  shards.renderOrder=13;
  shards.frustumCulled=false;
  portal.add(shards);
  var shardParams=[];
  for(var si=0;si<shardCount;si++){
    shardParams.push({
      angle:rand(0,Math.PI*2),radius:rand(1.12,1.55),
      speed:rand(0.5,1.25)*(si%2?1:-1),bob:rand(0,Math.PI*2),
      scale:rand(0.5,1.7),spin:rand(1,3.4)
    });
  }
  var portalGlow=new THREE.Sprite(new THREE.SpriteMaterial({
    map:dotTex,color:auraColor,transparent:true,opacity:0,
    depthWrite:false,blending:THREE.AdditiveBlending
  }));
  portalGlow.scale.set(0.62,0.62,1);
  portalGlow.renderOrder=12;
  portal.add(portalGlow);

  /* --- El rayo: núcleo, columna y cono de luz volumétrica --- */
  function beamMat(color,opacity){
    return new THREE.ShaderMaterial({
      uniforms:{
        uTime:{value:0},uOpacity:{value:0},
        uColor:{value:new THREE.Color(color)}
      },
      vertexShader:[
        "varying vec2 vUv; varying vec3 vNormal;",
        "void main(){ vUv=uv;",
        "  vNormal=normalize(normalMatrix*normal);",
        "  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }"
      ].join("\n"),
      fragmentShader:[
        "uniform float uTime; uniform float uOpacity; uniform vec3 uColor;",
        "varying vec2 vUv; varying vec3 vNormal;",
        "void main(){",
        "  float facing=abs(normalize(vNormal).z);",
        "  float soft=pow(facing,1.7);",
        "  float vertical=mix(0.30,1.0,vUv.y);",
        "  float streaks=0.82+0.18*sin(vUv.x*44.0+uTime*7.0);",
        "  gl_FragColor=vec4(uColor,soft*vertical*streaks*uOpacity);",
        "}"
      ].join("\n"),
      transparent:true,depthWrite:false,side:THREE.DoubleSide,
      blending:THREE.AdditiveBlending
    });
  }
  function beamMesh(rTop,rBottom,mat){
    var geo=new THREE.CylinderGeometry(rTop,rBottom,portalY,seg,1,true);
    geo.translate(0,-portalY/2,0);
    var mesh=new THREE.Mesh(geo,mat);
    mesh.position.y=portalY;
    mesh.renderOrder=12;
    mesh.frustumCulled=false;
    root.add(mesh);
    return mesh;
  }
  var beamOuter=beamMesh(0.085,0.11,beamMat(aura,0));
  var beamMid=beamMesh(0.05,0.065,
    beamMat(arrHex(look.accent,"#2ee6b8"),0));
  var beamCore=beamMesh(0.032,0.042,beamMat("#ffffff",0));
  var lightCone=beamMesh(0.03,0.21,beamMat(aura,0));
  lightCone.renderOrder=11;
  /* Pulsos de energía que bajan por la columna del haz */
  var beamPulses=[];
  for(var bp=0;bp<3;bp++){
    var pulse=new THREE.Mesh(
      new THREE.TorusGeometry(0.075,0.0045,8,48),
      basicMat(bp%2?arrHex(look.accent,"#2ee6b8"):aura,0));
    pulse.rotation.x=Math.PI/2;
    pulse.renderOrder=13;
    pulse.visible=false;
    root.add(pulse);
    beamPulses.push(pulse);
  }

  /* Relámpagos dentados del portal al suelo */
  var bolts=[];
  for(var bi=0;bi<4;bi++){
    var bGeo=new THREE.BufferGeometry();
    bGeo.setAttribute("position",
      new THREE.BufferAttribute(new Float32Array(14*3),3));
    var bolt=new THREE.Line(bGeo,new THREE.LineBasicMaterial({
      color:bi%2?auraColor:whiteColor,transparent:true,opacity:0,
      depthWrite:false,blending:THREE.AdditiveBlending
    }));
    bolt.frustumCulled=false;
    bolt.renderOrder=13;
    bolt.visible=false;
    root.add(bolt);
    bolts.push(bolt);
  }

  /* Diana de aterrizaje, resplandor del suelo y ondas de choque */
  var targetRing=new THREE.Mesh(
    new THREE.RingGeometry(0.86,1,seg),basicMat(aura,0));
  targetRing.rotation.x=-Math.PI/2;
  targetRing.position.y=0.003;
  targetRing.scale.set(0.055,0.055,1);
  targetRing.renderOrder=11;
  root.add(targetRing);
  var groundGlow=new THREE.Mesh(
    new THREE.CircleGeometry(0.20,seg),
    new THREE.MeshBasicMaterial({
      map:dotTex,color:auraColor,transparent:true,opacity:0,
      depthWrite:false,blending:THREE.AdditiveBlending
    }));
  groundGlow.rotation.x=-Math.PI/2;
  groundGlow.position.y=0.0025;
  groundGlow.renderOrder=11;
  root.add(groundGlow);
  var shockRings=[
    cineShockRing(seg,aura),cineShockRing(seg,"#2ee6b8"),
    cineShockRing(seg,"#ffffff")
  ];
  shockRings.forEach(function(r){ root.add(r.mesh); });

  /* El frente del haz y su luz: sin personaje, solo luz */
  var beamHead=buildArrivalBeamHead(
    arrHex(look.accent,"#2ee6b8"),aura);
  beamHead.group.visible=false;
  root.add(beamHead.group);
  var beamGlow=new THREE.Sprite(new THREE.SpriteMaterial({
    map:dotTex,color:auraColor,transparent:true,opacity:0,
    depthWrite:false,blending:THREE.AdditiveBlending
  }));
  beamGlow.scale.set(0.20,0.46,1);
  beamGlow.renderOrder=12;
  root.add(beamGlow);
  var light=new THREE.PointLight(auraColor,0,1.9,2);
  light.position.y=portalY;
  root.add(light);

  /* Partículas de la cinemática en el espacio local del punto */
  var pMax=Math.round(680*q);
  var pGeo=new THREE.BufferGeometry();
  var pPos=new Float32Array(pMax*3), pCol=new Float32Array(pMax*3);
  var pSize=new Float32Array(pMax);
  for(var pi=0;pi<pMax;pi++) pPos[pi*3+1]=-10;
  pGeo.setAttribute("position",new THREE.BufferAttribute(pPos,3));
  pGeo.setAttribute("aColor",new THREE.BufferAttribute(pCol,3));
  pGeo.setAttribute("aSize",new THREE.BufferAttribute(pSize,1));
  var pMat=new THREE.ShaderMaterial({
    uniforms:{uMap:{value:dotTex},uScale:{value:900}},
    vertexShader:[
      "attribute vec3 aColor; attribute float aSize;",
      "varying vec3 vColor; uniform float uScale;",
      "void main(){ vColor=aColor;",
      "  vec4 mv=modelViewMatrix*vec4(position,1.0);",
      "  gl_PointSize=clamp(aSize*uScale/max(0.05,-mv.z),1.0,240.0);",
      "  gl_Position=projectionMatrix*mv; }"
    ].join("\n"),
    fragmentShader:[
      "uniform sampler2D uMap; varying vec3 vColor;",
      "void main(){ vec4 tex=texture2D(uMap,gl_PointCoord);",
      "  float a=tex.a; if(a<0.02) discard;",
      "  gl_FragColor=vec4(tex.rgb*vColor,a); }"
    ].join("\n"),
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  });
  var points=new THREE.Points(pGeo,pMat);
  points.frustumCulled=false;
  points.renderOrder=13;
  root.add(points);

  /* Líneas de velocidad alrededor del rayo */
  var lineCount=Math.round(72*q);
  var linePos=new Float32Array(lineCount*6);
  var lineParams=[];
  for(var li=0;li<lineCount;li++){
    lineParams.push({
      angle:rand(0,Math.PI*2),radius:rand(0.11,0.42),
      y:rand(0,0.66),speed:rand(0.7,1.5),len:rand(0.035,0.09)
    });
  }
  var lineGeo=new THREE.BufferGeometry();
  lineGeo.setAttribute("position",new THREE.BufferAttribute(linePos,3));
  var speedLines=new THREE.LineSegments(lineGeo,new THREE.LineBasicMaterial({
    color:whiteColor,transparent:true,opacity:0,
    depthWrite:false,blending:THREE.AdditiveBlending
  }));
  speedLines.frustumCulled=false;
  speedLines.renderOrder=12;
  speedLines.visible=false;
  root.add(speedLines);

  /* Polvo del impacto que se abre sobre el suelo */
  var dust=[];
  var dustCount=Math.round(18*q);
  for(var di=0;di<dustCount;di++){
    var sprite=new THREE.Sprite(new THREE.SpriteMaterial({
      map:dotTex,transparent:true,opacity:0,depthWrite:false,
      color:new THREE.Color(aura).lerp(new THREE.Color("#9aa7c4"),0.55)
    }));
    sprite.renderOrder=11;
    sprite.visible=false;
    root.add(sprite);
    dust.push({
      sprite:sprite,angle:di/dustCount*Math.PI*2+rand(-0.15,0.15),
      speed:rand(0.10,0.24),rise:rand(0.015,0.05),scale:rand(0.10,0.20)
    });
  }

  var qEnd=new THREE.Quaternion().setFromUnitVectors(normal,
    new THREE.Vector3(0,0,1));
  var qStart=new THREE.Quaternion()
    .setFromEuler(new THREE.Euler(0.16,-0.52,0.05,"YXZ"))
    .multiply(qEnd);
  var T=reduced?
    {portal:0.12,portalFull:0.72,fall:0.88,impact:1.68,leave:2.08,end:2.5}:
    {portal:0.55,portalFull:2.05,fall:2.3,impact:4.35,leave:6.15,end:7.0};
  return {
    root:root,spot:spot,normal:normal,surfR:surfR,reduced:reduced,T:T,
    startAt:performance.now(),prevT:0,eventIdx:0,events:[],
    portalY:portalY,portalR:portalR,portal:portal,discMat:discMat,
    rings:rings,runes:runes,shards:shards,shardParams:shardParams,
    portalGlow:portalGlow,beamOuter:beamOuter,beamMid:beamMid,
    beamCore:beamCore,beamPulses:beamPulses,
    lightCone:lightCone,bolts:bolts,boltTimer:0,targetRing:targetRing,
    groundGlow:groundGlow,shockRings:shockRings,beamHead:beamHead,
    beamGlow:beamGlow,light:light,
    particles:{
      max:pMax,cursor:0,pos:pPos,col:pCol,size:pSize,geo:pGeo,mat:pMat,
      vel:new Float32Array(pMax*3),life:new Float32Array(pMax),
      maxLife:new Float32Array(pMax),grav:new Float32Array(pMax),
      drag:new Float32Array(pMax),base:new Float32Array(pMax*3)
    },
    speedLines:speedLines,lineParams:lineParams,linePos:linePos,
    dust:dust,qStart:qStart,qEnd:qEnd,
    auraColor:auraColor,tealColor:tealColor,whiteColor:whiteColor,
    accentColor:accentColor,look:look,design:design,
    beamY:portalY,prevBeamY:portalY,beamSpeed:0,emitAcc:0,
    name:String(design.name||"El Primero").trim().slice(0,36)||"El Primero"
  };
}
function cineRegenBolts(c,intensity){
  var active=intensity>0.55?4:intensity>0.25?3:2;
  c.bolts.forEach(function(bolt,bi){
    bolt.visible=bi<active;
    if(!bolt.visible) return;
    var pos=bolt.geometry.attributes.position;
    var ang=rand(0,Math.PI*2);
    var sx=Math.cos(ang)*c.portalR*rand(0.45,0.9);
    var sz=Math.sin(ang)*c.portalR*rand(0.45,0.9);
    var ex=rand(-0.035,0.035), ez=rand(-0.035,0.035);
    for(var i=0;i<14;i++){
      var f=i/13;
      var jitter=Math.sin(f*Math.PI)*0.045;
      pos.setXYZ(i,
        lerp(sx,ex,f)+rand(-jitter,jitter),
        lerp(c.portalY,Math.max(0.004,c.beamY),f),
        lerp(sz,ez,f)+rand(-jitter,jitter));
    }
    pos.needsUpdate=true;
    bolt.material.opacity=rand(0.45,0.95)*intensity;
  });
}
function cineEmit(c,dt,t){
  var T=c.T;
  var colors=[c.auraColor,c.whiteColor,c.tealColor,c.accentColor];
  function pick(){ return colors[Math.floor(Math.random()*colors.length)]; }
  var rate=0;
  if(t>T.portal&&t<T.impact) rate+=95;
  if(t>T.portalFull&&t<T.fall) rate+=35;
  if(t>=T.fall&&t<T.impact) rate+=240;
  if(t>=T.impact&&t<T.end) rate+=34;
  c.emitAcc+=rate*dt*(c.reduced?0.45:1);
  while(c.emitAcc>=1){
    c.emitAcc-=1;
    var roll=Math.random();
    if(t>=T.fall&&t<T.impact&&roll<0.72){
      /* Estela: chispas que giran alrededor del haz mientras cae */
      var a=rand(0,Math.PI*2), r=rand(0.01,0.055);
      cineSpawn(c,Math.cos(a)*r,c.beamY+rand(0,0.16),Math.sin(a)*r,
        Math.cos(a)*rand(0.01,0.04)-Math.sin(a)*rand(0.10,0.22),
        rand(0.22,0.52),
        Math.sin(a)*rand(0.01,0.04)+Math.cos(a)*rand(0.10,0.22),
        rand(0.35,0.75),rand(0.004,0.010),pick(),-0.05,1.4);
    }else if(t<T.impact&&roll<0.78){
      /* Remolino que alimenta el portal */
      var pa=rand(0,Math.PI*2), pr=rand(0.24,0.46);
      var inward=rand(0.16,0.34);
      cineSpawn(c,Math.cos(pa)*pr,c.portalY+rand(-0.05,0.05),Math.sin(pa)*pr,
        -Math.cos(pa)*inward-Math.sin(pa)*0.22,rand(-0.03,0.03),
        -Math.sin(pa)*inward+Math.cos(pa)*0.22,
        rand(0.55,1.0),rand(0.0035,0.008),pick(),0,0.4);
    }else if(t>=T.impact){
      /* Brasas que suben del punto de impacto */
      var ea=rand(0,Math.PI*2), er=rand(0,0.09);
      cineSpawn(c,Math.cos(ea)*er,rand(0.005,0.05),Math.sin(ea)*er,
        Math.cos(ea)*rand(0.005,0.03),rand(0.035,0.10),
        Math.sin(ea)*rand(0.005,0.03),
        rand(0.9,1.9),rand(0.003,0.0075),pick(),-0.012,0.8);
    }else{
      /* Polvo luminoso que asciende desde el suelo estéril */
      var ma=rand(0,Math.PI*2), mr=rand(0.02,0.20);
      cineSpawn(c,Math.cos(ma)*mr,rand(0,0.03),Math.sin(ma)*mr,
        Math.cos(ma)*0.012,rand(0.05,0.13),Math.sin(ma)*0.012,
        rand(0.8,1.6),rand(0.003,0.0065),pick(),-0.01,0.6);
    }
  }
}
function cineImpactBurst(c){
  var colors=[c.whiteColor,c.auraColor,c.auraColor,c.tealColor,c.accentColor];
  var count=c.reduced?70:280;
  for(var i=0;i<count;i++){
    var a=rand(0,Math.PI*2);
    var radial=rand(0.05,0.42)*(Math.random()<0.25?1.5:1);
    cineSpawn(c,Math.cos(a)*0.012,rand(0.004,0.03),Math.sin(a)*0.012,
      Math.cos(a)*radial,rand(0.05,0.42),Math.sin(a)*radial,
      rand(0.7,1.7),rand(0.004,0.011),
      colors[Math.floor(Math.random()*colors.length)],0.55,1.1);
  }
}
function cineUpdateParticles(c,dt){
  var p=c.particles;
  for(var i=0;i<p.max;i++){
    if(p.life[i]<=0) continue;
    p.life[i]-=dt;
    if(p.life[i]<=0){
      p.pos[i*3+1]=-10;
      p.col[i*3]=p.col[i*3+1]=p.col[i*3+2]=0;
      continue;
    }
    var dragF=Math.exp(-p.drag[i]*dt);
    p.vel[i*3]*=dragF; p.vel[i*3+2]*=dragF;
    p.vel[i*3+1]=p.vel[i*3+1]*dragF-p.grav[i]*dt;
    p.pos[i*3]+=p.vel[i*3]*dt;
    p.pos[i*3+1]+=p.vel[i*3+1]*dt;
    p.pos[i*3+2]+=p.vel[i*3+2]*dt;
    if(p.pos[i*3+1]<0.002&&p.vel[i*3+1]<0){
      p.pos[i*3+1]=0.002;
      p.vel[i*3+1]*=-0.32;
    }
    var f=p.life[i]/p.maxLife[i];
    var fade=Math.min(1,f*3.2)*Math.min(1,(1-f)*7+0.25);
    p.col[i*3]=p.base[i*3]*fade*1.6;
    p.col[i*3+1]=p.base[i*3+1]*fade*1.6;
    p.col[i*3+2]=p.base[i*3+2]*fade*1.6;
  }
  p.geo.attributes.position.needsUpdate=true;
  p.geo.attributes.aColor.needsUpdate=true;
  p.geo.attributes.aSize.needsUpdate=true;
}
/* Cámara dirigida: llaves de distancia, órbita, altura y FOV con
   interpolación suave; el planeta gira hasta dejar tu punto de
   caída de frente y la última llave es exactamente el encuadre
   de juego, así el control pasa a tus manos sin corte. */
var ARR_CAM_KEYS=[
  [0.00,3.65,-0.34,0.17,0.22,40],
  [0.17,3.02,-0.22,0.13,0.55,42],
  [0.33,2.45,-0.10,0.10,0.86,44],
  [0.46,2.04, 0.06,0.07,1.00,52],
  [0.62,1.78, 0.16,0.05,1.00,56],
  [0.67,1.96, 0.20,0.08,0.96,44],
  [0.80,2.18, 0.10,0.05,0.55,42],
  [1.00,2.30, 0.00,0.00,0.00,42]
];
function cineCamera(c,t,dt){
  var u=clamp(t/c.T.end,0,1);
  var keys=ARR_CAM_KEYS, k=keys[keys.length-1];
  for(var i=0;i<keys.length-1;i++){
    if(u>=keys[i][0]&&u<=keys[i+1][0]){
      var f=arrSmooth((u-keys[i][0])/(keys[i+1][0]-keys[i][0]));
      k=[u,
        lerp(keys[i][1],keys[i+1][1],f),lerp(keys[i][2],keys[i+1][2],f),
        lerp(keys[i][3],keys[i+1][3],f),lerp(keys[i][4],keys[i+1][4],f),
        lerp(keys[i][5],keys[i+1][5],f)];
      break;
    }
  }
  var aspect=stage.clientWidth/Math.max(1,stage.clientHeight);
  var portrait=aspect>=1?1:clamp(Math.pow(1/aspect,0.45),1,1.36);
  var dist=k[1]*lerp(portrait,1,arrSeg(t,c.T.leave-1.1,c.T.end));
  var az=k[2], el=k[3];
  var shakeAmp=0;
  if(!c.reduced){
    if(t>c.T.fall&&t<c.T.impact)
      shakeAmp=0.0045*arrSeg(t,c.T.fall,c.T.impact);
    else if(t>=c.T.impact)
      shakeAmp=0.020*Math.exp(-(t-c.T.impact)*3.1);
  }
  three.camera.position.set(
    Math.sin(az)*Math.cos(el)*dist+rand(-1,1)*shakeAmp,
    Math.sin(el)*dist+rand(-1,1)*shakeAmp,
    Math.cos(az)*Math.cos(el)*dist);
  var lookAlt;
  if(t<c.T.fall)
    lookAlt=lerp(0.26,c.portalY*0.86,arrEaseInOut(arrSeg(t,0,c.T.fall)));
  else if(t<c.T.impact)
    lookAlt=Math.max(0.035,c.beamY*0.92);
  else
    lookAlt=lerp(0.05,0.015,arrSeg(t,c.T.impact,c.T.end));
  var normalWorld=c.normal.clone().applyQuaternion(three.globe.quaternion);
  var spotWorld=normalWorld.clone().multiplyScalar(c.surfR+lookAlt);
  var look=spotWorld.multiplyScalar(k[4]);
  look.x+=rand(-1,1)*shakeAmp*0.6;
  look.y+=rand(-1,1)*shakeAmp*0.6;
  three.camera.lookAt(look);
  var fov=c.reduced?42:k[5];
  if(Math.abs(three.camera.fov-fov)>0.01){
    three.camera.fov=fov;
    three.camera.updateProjectionMatrix();
  }
  camDist=dist;
  camTargetDist=dist;
  c.particles.mat.uniforms.uScale.value=
    (three.renderer.domElement.height||600)/(2*Math.tan(fov*D2R/2));
}
function updateArrivalCine(dt){
  var c=arrivalCine;
  if(!c) return;
  var t=(performance.now()-c.startAt)/1000;
  var step=clamp(t-c.prevT,0,0.05);
  c.prevT=t;
  while(c.eventIdx<c.events.length&&t>=c.events[c.eventIdx].at){
    var ev=c.events[c.eventIdx++];
    ev.fn();
    if(arrivalCine!==c) return;
  }
  var T=c.T;
  /* El planeta gira hasta tu punto de caída, con una leve
     inclinación de encuadre durante el descenso */
  var globeK=arrEaseInOut(arrSeg(t,0,T.impact+1.1));
  var q=new THREE.Quaternion().copy(c.qStart).slerp(c.qEnd,globeK);
  var roll=c.reduced?0:
    -0.030*arrSeg(t,T.portal,T.fall)*(1-arrSeg(t,T.fall,T.impact))+
    0.045*arrSeg(t,T.fall,T.impact)*(1-arrSeg(t,T.impact,T.impact+0.7));
  three.globe.quaternion
    .setFromAxisAngle(new THREE.Vector3(0,0,1),roll)
    .multiply(q);
  syncYawPitchFromGlobe();

  /* Portal: nace, respira, implosiona tras el impacto */
  var open=arrEaseOutBack(arrSeg(t,T.portal,T.portalFull));
  var implode=arrEaseIn(arrSeg(t,T.impact+0.05,T.impact+0.85));
  var portalScale=Math.max(0.0001,open*(1-implode));
  var portalAlpha=clamp(open,0,1)*(1-implode);
  c.portal.scale.set(portalScale,1,portalScale);
  c.portal.rotation.y=t*0.22;
  c.portal.rotation.x=c.reduced?0:Math.sin(t*0.7)*0.035;
  c.portal.rotation.z=c.reduced?0:Math.cos(t*0.55)*0.03;
  c.portal.visible=portalAlpha>0.003;
  c.discMat.uniforms.uTime.value=t;
  c.discMat.uniforms.uOpen.value=portalAlpha;
  c.rings.forEach(function(ring,i){
    ring.material.opacity=ring.userData.baseOpacity*portalAlpha*
      (0.82+0.18*Math.sin(t*3.1+i*2.1));
    ring.rotation.z=t*(i%2?-0.85:0.6)*(0.35+portalAlpha);
  });
  c.runes.material.opacity=0.9*portalAlpha;
  c.runes.rotation.y=-t*0.55;
  c.portalGlow.material.opacity=0.72*portalAlpha;
  var dummy=new THREE.Object3D();
  c.shardParams.forEach(function(sp,i){
    var ang=sp.angle+t*sp.speed*(0.35+portalAlpha);
    var rad=c.portalR*sp.radius*(1.25-0.25*portalAlpha);
    dummy.position.set(Math.cos(ang)*rad,
      Math.sin(t*1.7+sp.bob)*0.028,Math.sin(ang)*rad);
    dummy.rotation.set(t*sp.spin,ang,t*sp.spin*0.7);
    var ss=sp.scale*portalScale;
    dummy.scale.set(ss,ss*1.7,ss);
    dummy.updateMatrix();
    c.shards.setMatrixAt(i,dummy.matrix);
  });
  c.shards.instanceMatrix.needsUpdate=true;
  c.shards.visible=portalAlpha>0.003;

  /* Tu caída como haz de luz: aceleración, cámara lenta al
     alinearte y, al impactar, el haz se aplana y te materializas */
  var emerge=arrEaseOut(arrSeg(t,T.fall-(c.reduced?0.18:0.34),T.fall));
  var fallK=arrSeg(t,T.fall,T.impact);
  var fallEase;
  if(c.reduced) fallEase=arrEaseInOut(fallK);
  else if(fallK<0.82) fallEase=Math.pow(fallK/0.82,2.15)*0.93;
  else fallEase=0.93+0.07*arrEaseOut((fallK-0.82)/0.18);
  c.prevBeamY=c.beamY;
  c.beamY=t<T.fall?
    lerp(c.portalY+0.035,c.portalY-0.015,emerge):
    lerp(c.portalY-0.015,0.010,fallEase);
  c.beamSpeed=step>0?Math.abs(c.beamY-c.prevBeamY)/step:0;
  var dissolve=arrEaseInOut(arrSeg(t,T.impact,T.impact+0.48));
  var headAlpha=emerge*(1-dissolve);

  /* La columna del haz: nace en el portal y su frente desciende
     contigo hasta tocar el suelo; se ensancha al acercarse y se
     expande al materializarte. Nada cae dentro del haz: tú eres
     el haz. */
  var strike=arrEaseOut(arrSeg(t,T.fall,T.fall+(c.reduced?0.35:0.24)));
  var beamFade=1-arrEaseInOut(arrSeg(t,T.impact+0.03,T.impact+0.62));
  var flicker=c.reduced?1:0.86+0.14*Math.sin(t*47)+rand(-0.05,0.05);
  var coneIn=arrEaseInOut(arrSeg(t,T.portal+0.35,T.portalFull));
  var beamWidth=(1+0.38*clamp(fallK,0,1))*(1+0.9*dissolve);
  var beamReach=clamp((c.portalY-c.beamY)/c.portalY,0,1);
  [[c.beamOuter,0.80*strike*beamFade*flicker,beamReach],
   [c.beamMid,0.55*strike*beamFade*flicker,beamReach],
   [c.beamCore,1.0*strike*beamFade*flicker,beamReach],
   [c.lightCone,0.16*coneIn*(t<T.impact?1:beamFade),coneIn]
  ].forEach(function(spec){
    var beam=spec[0];
    beam.scale.set(beamWidth,Math.max(0.0001,spec[2]),beamWidth);
    beam.material.uniforms.uTime.value=t;
    beam.material.uniforms.uOpacity.value=spec[1];
    beam.visible=spec[1]>0.003;
  });
  c.boltTimer-=step;
  if(t>T.fall&&t<T.impact&&!c.reduced&&c.boltTimer<=0){
    cineRegenBolts(c,arrSeg(t,T.fall,T.fall+0.5));
    c.boltTimer=rand(0.055,0.11);
  }else if(t>=T.impact||c.reduced){
    c.bolts.forEach(function(b){ b.visible=false; });
  }
  c.targetRing.material.opacity=
    0.75*arrSeg(t,T.portal,T.portalFull)*(t<T.impact?1:beamFade)*
    (0.7+0.3*Math.sin(t*4.2));
  var targetScale=0.055*(1+0.16*Math.sin(t*4.2));
  c.targetRing.scale.set(targetScale,targetScale,1);
  c.groundGlow.material.opacity=
    0.34*coneIn*(t<T.impact?0.65+0.35*strike:beamFade)+
    (t>=T.impact?0.55*Math.exp(-(t-T.impact)*2.2):0);

  /* El frente del haz desciende desde el portal; los filamentos
     se estiran entre el portal y la punta, así el haz es una sola
     columna continua. Al impactar se aplana y se expande en
     ondas: ahí aparece tu personaje. */
  var head=c.beamHead;
  head.group.visible=headAlpha>0.004;
  if(head.group.visible){
    var emergeScale=lerp(0.45,1,emerge);
    var filamentLen=clamp(c.portalY-c.beamY+0.07,0.09,0.62);
    head.group.position.y=c.beamY;
    head.group.scale.set(
      0.36*emergeScale*(1+1.5*dissolve),
      (filamentLen/2.1)*(1-0.72*dissolve),
      0.36*emergeScale*(1+1.5*dissolve));
    head.core.scale.y=head.coreHeight*
      (1+(c.reduced?0:0.08*Math.sin(t*23)));
    head.core.position.y=head.core.scale.y/2;
    head.mats.forEach(function(m){
      m.opacity=m.userData.baseOpacity*headAlpha;
    });
  }
  /* Pulsos que bajan por la columna hasta el suelo */
  c.beamPulses.forEach(function(pulse,i){
    var q=(t*0.62+i/c.beamPulses.length)%1;
    pulse.position.y=lerp(c.portalY,Math.max(0.01,c.beamY),q);
    var ps=(0.55+q*0.9)*beamWidth;
    pulse.scale.set(ps,ps,ps);
    pulse.material.opacity=
      0.75*strike*beamFade*Math.sin(q*Math.PI)*(c.reduced?0.4:1);
    pulse.visible=pulse.material.opacity>0.01;
  });
  c.beamGlow.position.y=c.beamY+0.01;
  c.beamGlow.material.opacity=0.80*headAlpha;
  var glowScale=0.26+clamp(c.beamSpeed*0.10,0,0.10);
  c.beamGlow.scale.set(glowScale*1.25,glowScale*0.5,1);

  /* Luz propia: el portal y tú ilumináis el terreno al caer */
  var flashK=t>=T.impact?Math.exp(-(t-T.impact)*3.6):0;
  c.light.position.y=t<T.fall?c.portalY:Math.max(0.05,c.beamY+0.06);
  c.light.intensity=
    1.5*portalAlpha+1.3*strike*(t<T.impact?1:beamFade)+
    4.6*flashK+(t>=T.impact?0.55*Math.exp(-(t-T.impact)*0.9):0);
  c.light.color.copy(c.auraColor).lerp(c.whiteColor,clamp(flashK,0,1)*0.85);

  /* Ondas de choque y polvo tras el impacto */
  c.shockRings.forEach(function(ring,i){
    var start=T.impact+i*(c.reduced?0.16:0.13);
    var k=arrEaseOut(arrSeg(t,start,start+(c.reduced?0.9:1.25)));
    cineUpdateShockRing(c,ring,0.015+k*(0.40-i*0.07),
      0.010+0.020*k,(1-k)*(i===0?0.95:0.7));
  });
  c.dust.forEach(function(d){
    var k=arrSeg(t,T.impact,T.impact+1.7);
    d.sprite.visible=k>0&&k<1;
    if(!d.sprite.visible) return;
    var dist=d.speed*arrEaseOut(k)*1.7;
    d.sprite.position.set(Math.cos(d.angle)*dist,
      0.012+d.rise*Math.sin(k*Math.PI),Math.sin(d.angle)*dist);
    var ds=d.scale*(0.5+k*1.9);
    d.sprite.scale.set(ds,ds*0.62,1);
    d.sprite.material.opacity=0.26*Math.sin(k*Math.PI)*(c.reduced?0.5:1);
  });

  /* Líneas de velocidad */
  var speedK=c.reduced?0:
    arrSeg(t,T.fall+0.08,T.fall+0.55)*(1-arrSeg(t,T.impact-0.22,T.impact));
  c.speedLines.visible=speedK>0.01;
  if(c.speedLines.visible){
    c.speedLines.material.opacity=0.5*speedK;
    c.lineParams.forEach(function(lp,i){
      lp.y+=lp.speed*step*(0.7+speedK*1.5);
      if(lp.y>0.68){ lp.y=rand(-0.03,0.06); lp.angle=rand(0,Math.PI*2); }
      var x=Math.cos(lp.angle)*lp.radius;
      var z=Math.sin(lp.angle)*lp.radius;
      c.linePos[i*6]=x; c.linePos[i*6+1]=lp.y; c.linePos[i*6+2]=z;
      c.linePos[i*6+3]=x; c.linePos[i*6+4]=lp.y+lp.len*(0.6+speedK);
      c.linePos[i*6+5]=z;
    });
    c.speedLines.geometry.attributes.position.needsUpdate=true;
  }

  cineEmit(c,step,t);
  cineUpdateParticles(c,step);
  cineCamera(c,t,step);
}
function teardownArrivalCine(){
  var c=arrivalCine;
  if(!c) return;
  arrivalCine=null;
  three.globe.quaternion.copy(c.qEnd);
  syncYawPitchFromGlobe();
  three.camera.fov=42;
  three.camera.updateProjectionMatrix();
  camDist=2.3;
  camTargetDist=clamp(camTargetDist,1.9,2.45);
  if(Math.abs(camTargetDist-2.3)<0.001) camTargetDist=2.3;
  three.camera.position.set(0,0,camDist);
  three.camera.lookAt(0,0,0);
  c.root.traverse(function(obj){
    if(obj.geometry) obj.geometry.dispose();
    if(obj.material){
      if(Array.isArray(obj.material))
        obj.material.forEach(function(m){ m.dispose(); });
      else obj.material.dispose();
    }
  });
  if(c.root.parent) c.root.parent.remove(c.root);
}

function playArrival(onImpact){
  if(arrivalActive){ if(onImpact) onImpact(null); return; }
  var screen=$("arrivalScreen");
  if(!screen){ if(onImpact) onImpact(null); return; }
  arrivalActive=true; arrivalImpacted=false;
  arrivalOnImpact=onImpact||null;
  arrivalTimers=[];
  /* La caída empieza limpia: el aviso que hubiera en pantalla
     (p. ej. «Modo Historia: elige tu apariencia…» al cambiar
     de modo justo antes de materializarte) y el inspector se
     retiran ya, no cuando expire su temporizador, para que
     nunca tapen «Saltar la caída» ni el subtítulo. */
  if(typeof clearToastQueue==="function") clearToastQueue();
  if(typeof hideInspector==="function") hideInspector();
  ensureGuideState();
  var design=guideState.firstDesign||{};
  var aura=arrHex(design.aura,"#ffd166");
  screen.style.setProperty("--arr-aura",aura);
  var look=guideState.custom.applied?guideState.custom:guideState.customDraft;
  screen.style.setProperty("--arr-accent",
    arrHex(look.accent,"#2ee6b8"));
  var reduced=!!SETTINGS.reduceMotion||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  screen.classList.toggle("reduced",reduced);
  screen.classList.remove("leaving");
  var nameEl=$("arrivalName"), epithetEl=$("arrivalEpithet");
  var card=$("arrivalNamecard");
  if(nameEl) nameEl.textContent=
    String(design.name||"El Primero").trim().slice(0,36)||"El Primero";
  if(epithetEl) epithetEl.textContent=
    String(design.epithet||"el que despertó primero").trim().slice(0,70);
  if(card) card.classList.remove("show");
  arrivalSpot=(typeof findFirstSpot==="function")?findFirstSpot():null;
  overlay.hidden=true;
  closePanel();
  arrivalExpandStage(reduced);
  /* El destino ya se reveló: fuera el velo borroso del lobby */
  document.body.classList.remove("fate-sealed");
  arrivalPrevAutoRotate=autoRotate;
  autoRotate=false;
  arrivalDuck=true; updateMusicFader(false);
  screen.hidden=false;
  arrivalPhase(null);
  arrivalCaption("El Umbral se abre sobre tu planeta…");
  var skip=$("arrivalSkip");
  if(skip) skip.textContent="Saltar la caída";

  var cine=null;
  if(three.ready&&arrivalSpot&&typeof THREE!=="undefined"){
    try{
      cine=buildArrivalCine(arrivalSpot,look,design,aura,reduced);
    }catch(err){
      cine=null;
      if(arrivalCine) teardownArrivalCine();
    }
  }
  if(cine){
    arrivalCine=cine;
    screen.classList.add("cine3d");
    var T=cine.T;
    cine.events=[
      {at:T.portal,fn:function(){
        arrivalPhase("portal");
        arrivalSoundPortal();
        vibrate(reduced?10:[16,40,24]);
      }},
      {at:T.fall,fn:function(){
        arrivalPhase("fall");
        arrivalCaption("Caes como un haz de luz…");
        arrivalSoundFall();
        vibrate(reduced?12:[35,45,70]);
      }},
      {at:T.impact,fn:function(){
        cineImpactBurst(cine);
        arrivalImpact();
      }},
      {at:T.leave,fn:function(){
        screen.classList.add("leaving");
      }},
      {at:T.end,fn:function(){ finishArrival(false); }}
    ];
    updateArrivalCine(0);
    arrivalLater((T.end+3)*1000,function(){
      if(arrivalActive) finishArrival(false);
    });
  }else{
    /* Reserva sin WebGL: la caída dibujada de siempre */
    screen.classList.remove("cine3d");
    buildArrivalFx(); /* sin personaje: caes como haz de luz */
    if(arrivalSpot) focusOn(arrivalSpot.lat,arrivalSpot.lon);
    camTargetDist=2.3; updateScaleBadge();
    arrivalSoundPortal();
    vibrate(18);
    var tFall=reduced?380:1080;
    var tImpact=reduced?820:2160;
    var tEnd=reduced?1500:3450;
    arrivalLater(30,function(){ arrivalPhase("portal"); });
    arrivalLater(tFall,function(){
      arrivalPhase("fall");
      arrivalCaption("Caes como un haz de luz…");
      arrivalSoundFall();
      vibrate([35,45,70]);
    });
    arrivalLater(tImpact,arrivalImpact);
    arrivalLater(tEnd,function(){ finishArrival(false); });
  }
  requestAnimationFrame(function(){
    screen.classList.add("on");
    if(!arrivalCine) arrivalPhase("portal");
    if(skip) skip.focus({preventScroll:true});
  });
}
function arrivalImpact(){
  if(!arrivalActive||arrivalImpacted) return;
  arrivalImpacted=true;
  arrivalPhase("impact");
  ensureGuideState();
  var name=String(guideState.firstDesign.name||"El Primero")
    .trim().slice(0,36)||"El Primero";
  arrivalCaption("Ya estás en tu planeta, "+name+". Empieza tu exilio.");
  var card=$("arrivalNamecard");
  if(card) card.classList.add("show");
  var skip=$("arrivalSkip");
  if(skip) skip.textContent="Entrar →";
  arrivalSoundImpact();
  vibrate([60,40,90]);
  /* Recién ahora existes en el planeta: empieza el juego */
  var cb=arrivalOnImpact, spot=arrivalSpot;
  arrivalOnImpact=null;
  if(cb) cb(spot);
}
function finishArrival(skipped){
  if(!arrivalActive) return;
  arrivalTimers.forEach(clearTimeout);
  arrivalTimers=[];
  if(!arrivalImpacted) arrivalImpact();
  arrivalTimers.forEach(clearTimeout);
  arrivalTimers=[];
  if(arrivalCine) teardownArrivalCine();
  var screen=$("arrivalScreen");
  arrivalActive=false;
  arrivalDuck=false; updateMusicFader(false);
  arrivalReturnStage(skipped,!!(screen&&screen.classList.contains("reduced")));
  if(arrivalPrevAutoRotate!==null) autoRotate=arrivalPrevAutoRotate;
  arrivalPrevAutoRotate=null;
  if(screen){
    screen.classList.add("leaving");
    screen.classList.remove("on");
    setTimeout(function(){
      if(!arrivalActive){
        screen.hidden=true;
        screen.classList.remove("leaving","cine3d");
        arrivalPhase(null);
        arrivalCaption("");
        var card=$("arrivalNamecard");
        if(card) card.classList.remove("show");
      }
    },skipped?220:480);
  }
}
$("arrivalSkip").addEventListener("click",function(){
  ensureAudio();
  finishArrival(true);
  vibrate(8);
});
document.addEventListener("keydown",function(e){
  if(arrivalActive&&(e.key==="Escape"||e.key==="Enter")){
    e.preventDefault();
    finishArrival(true);
  }
});

$("startBtn").addEventListener("click",function(){
  ensureAudio();
  if(typeof SYS!=="undefined"&&SYS&&typeof homePlanet==="function"&&homePlanet()){
    visitSysPlanet(homePlanet());
    return;
  }
  var begin=function(fateType,spot){
    started=true;
    document.body.classList.add("started");
    document.body.classList.remove("fate-sealed");
    overlay.hidden=true;
    closePanel();
    selectTool("seed");
    /* Antes que todos: tú ya estás en el planeta, solo y señalado.
       Todavía no hay otra vida; sembrar sigue siendo tu decisión. */
    var meFirst=materializeFirstAlone({focus:true,announce:false,spot:spot});
    if(fateType){
      var fate=WORLD_LABELS[fateType]||{name:fateType,trait:""};
      /* Un solo mensaje de llegada, breve: el objetivo manda arriba
         y el detalle vive en la Guía. */
      setInspector("<strong>Caíste al azar en un mundo "+fate.name+"</strong>"+
        (meFirst?" · ya estás en el planeta, solo y señalado (botón TÚ).":"")+
        (isCreative()?" Todas tus habilidades están despiertas."
          :" Empiezas con 3 habilidades: Elevar tierra, Hundir y Sembrar vida."));
      logEvent("El exiliado se materializa al azar en un mundo "+fate.name+
        " ("+fate.trait+"). No lo eligió: solo su apariencia era suya.","major");
    }else{
      var pref=WORLD_LABELS[preferredWorldType];
      setInspector("<strong>Tu planeta "+(pref?pref.name:"")+" te espera.</strong>"+
        (meFirst?" Ya estás en él, solo y señalado (botón TÚ).":"")+
        (isCreative()?" Todas tus habilidades están despiertas."
          :" Empiezas con 3 habilidades: Elevar tierra, Hundir y Sembrar vida."));
      logEvent("El dios despierta en su mundo "+(pref?pref.name:"")+", elegido a su preferencia.","major");
    }
    vibrate(20);
    updateHint(true);
    refreshStartCard();
    sfx.era();
  };
  if(typeof isStory==="function"&&isStory()){
    /* Historia: el destino se sortea ahora, al materializarte.
       Antes de este instante el mundo estaba sellado. Después el
       portal se abre y caes como un haz de luz sobre ese mundo. */
    withLoading("Materializándote… el Umbral elige tu mundo al azar",function(){
      var fate=rollStoryFate();
      /* La caída no empieza detrás de la pantalla de carga: espera
         a que se vaya del todo para verse nítida desde el plano
         general, sin perder el primer segundo de la obra */
      var boot=$("bootScreen");
      if(boot&&!boot.hidden){
        var launched=false;
        var launch=function(){
          if(launched) return;
          launched=true;
          playArrival(function(spot){ begin(fate,spot); });
        };
        window.addEventListener("mv:boot-done",launch,{once:true});
        setTimeout(launch,2600);
      }else{
        playArrival(function(spot){ begin(fate,spot); });
      }
    });
  }else{
    playArrival(function(spot){ begin(null,spot); });
  }
});
$("newBtn").addEventListener("click",function(){ if(viewMode==="system") setViewMode("planet"); requestNewPlanet(); });
$("randomBtn").addEventListener("click",function(){ requestRandomPlanet(); });
$("bordersBtn").addEventListener("click",function(){
  bordersVisible=!bordersVisible;
  this.setAttribute("aria-checked",bordersVisible?"true":"false");
  buildingsDirty=true;
  textureDirty=true; textureUrgent=true;
  toast(bordersVisible?"Mapa político visible: cada país de su color":"Mapa político oculto: solo el terreno");
  vibrate(8);
});
var territoryCloseBtn=$("territoryClose");
if(territoryCloseBtn) territoryCloseBtn.addEventListener("click",function(){
  if(typeof closeTerritoryCard==="function") closeTerritoryCard();
  vibrate(6);
});
document.querySelectorAll("[data-day]").forEach(function(btn){
  btn.addEventListener("click",function(){
    daySpeedMult=parseFloat(btn.dataset.day);
    document.querySelectorAll("[data-day]").forEach(function(b){
      b.setAttribute("aria-pressed",b===btn?"true":"false");
    });
    toast(daySpeedMult===1?"El día dura lo normal":
      daySpeedMult>1?"El sol corre: rutinas a toda velocidad":"El sol va despacio: días largos");
    vibrate(8);
  });
});
$("photoBtn").addEventListener("click",function(){
  ensureAudio();
  if(!three.ready){ toast("Tu navegador no soporta WebGL 3D."); return; }
  renderThree(0);
  var canvas=glCanvas;
  /* Captura en el mismo gesto, justo tras renderizar: no hace falta
     preserveDrawingBuffer copiando el buffer en cada fotograma. */
  if(canvas.toBlob){
    canvas.toBlob(function(blob){
      if(!blob) return;
      var url=URL.createObjectURL(blob);
      var a=document.createElement("a");
      a.href=url;
      a.download="mundo-vivo-ano-"+(Math.floor(yearFloat)+1)+".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); },4000);
      toast("📸 Foto del planeta guardada");
    },"image/png");
  }
});
/* Sin vida de vista previa: tras el cristal se ve un mundo desnudo,
   con continentes y océanos, esperando a que su dios inicie la vida. */

/* ================= Bucle principal ================= */
var lastFrame=performance.now();
function renderThree(dt){
  if(!three.ready) return;
  var cineActive=typeof arrivalCine!=="undefined"&&!!arrivalCine;
  if(cineActive){
    three.focusAnim=null;
    updateArrivalCine(dt);
  }else if(three.focusAnim){
    var fa=three.focusAnim;
    fa.t+=dt/(fa.dur||1.15);
    var t=clamp(fa.t,0,1);
    var eased=t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    three.globe.quaternion.slerpQuaternions(fa.from,fa.to,eased);
    if(fa.t>=1){ three.focusAnim=null; syncYawPitchFromGlobe(); }
  }else{
    three.globe.rotation.y=yaw;
    three.globe.rotation.x=pitch;
  }
  three.clouds.rotation.y+=dt*0.006;
  three.clouds2.rotation.y-=dt*0.0042;
  three.stars.rotation.y+=dt*0.0016;
  /* Sol viajero + terminador día/noche + eclipse + cielo de ceniza */
  var sd=sunDir();
  three.sun.position.set(sd[0]*4.6,sd[1]*4.6,sd[2]*4.6);
  var front=frontLatLon(), fd=dirFromLatLon(front.lat,front.lon);
  three.sun.target.position.set(fd[0]*0.98,fd[1]*0.98,fd[2]*0.98);
  var frontDay=daylightAt(front.lat,front.lon);
  var eclipseF=time<eclipseUntil?0.16:1;
  var dimF=1-clamp(climate.dim||0,0,0.6);
  three.sun.intensity=1.42*eclipseF*dimF;
  three.sun.color.setHSL(0.10,0.55,lerp(0.62,0.88,frontDay)*dimF+0.08);
  three.hemi.intensity=lerp(0.20,0.44,frontDay)*eclipseF+(cineActive?0.30:0);
  three.ambient.intensity=lerp(0.11,0.19,frontDay)+(cineActive?0.14:0);
  three.rim.intensity=lerp(0.38,0.20,frontDay)+(cineActive?0.35:0);
  three.stars.material.opacity=lerp(0.95,0.38,frontDay);
  var cloudShade=lerp(0.42,1,frontDay)*dimF;
  three.clouds.material.color.setRGB(cloudShade,cloudShade,cloudShade*1.04);
  three.clouds2.material.color.setRGB(cloudShade,cloudShade,cloudShade*1.04);
  if(three.mats){
    var nightF=1-frontDay;
    three.mats.modern.emissive.setRGB(0.16*nightF,0.10*nightF,0.035*nightF);
    three.mats.glass.emissive.setRGB(0.10*nightF+0.03,0.075*nightF+0.05,0.03*nightF+0.07);
    three.mats.wood.emissive.setRGB(0.10*nightF,0.055*nightF,0.015*nightF);
    three.mats.stone.emissive.setRGB(0.08*nightF,0.05*nightF,0.02*nightF);
  }
  var shakeX=0,shakeY=0;
  if(shake>0.05){
    shakeX=rand(-1,1)*shake*0.006;
    shakeY=rand(-1,1)*shake*0.006;
  }
  /* Inclinación tipo Google Earth, un poco inmersiva: de lejos
     el planeta se ve entero; al bajar, la cámara se inclina
     cada vez más y abre el campo de visión para ver fachadas,
     copas de árboles y criaturas de lado, con el horizonte, el
     cielo y la atmósfera al fondo, no solo suelo desde arriba. */
  var alt=camDist-1;
  var tiltT=clamp((0.72-alt)/0.60,0,1);
  tiltT=tiltT*tiltT*(3-2*tiltT);
  var deepT=clamp((0.16-alt)/0.13,0,1);
  deepT=deepT*deepT*(3-2*deepT);
  var tilt=tiltT*lerp(0.44,0.60,deepT);
  /* La cámara nunca atraviesa el suelo del centro: sobre una
     cumbre se aparta lo justo; sobre llanura, costa o ciudad
     baja hasta casi rozar a las criaturas. */
  var effDist=camDist;
  if(camDist<1.25&&typeof surfRadius==="function")
    effDist=Math.max(camDist,surfRadius(front.lat,front.lon)+0.0135);
  if(three._effDist===undefined) three._effDist=effDist;
  three._effDist+=(effDist-three._effDist)*(1-Math.exp(-Math.max(dt,0.001)*10));
  effDist=three._effDist;
  if(!cineActive){
    var orbitalCam=(typeof orbitalCameraOverride==="function")
      ?orbitalCameraOverride(shakeX,shakeY):false;
    if(!orbitalCam){
      three.camera.position.set(
        shakeX,
        Math.sin(tilt)*effDist+shakeY,
        Math.cos(tilt)*effDist
      );
      three.camera.lookAt(0,lerp(-tiltT*0.02,0.012,deepT),
        lerp(tiltT*0.985,0.995,deepT));
    }
  }
  /* Campo de visión y planos según la altura: amplio y cercano
     a ras del suelo (inmersión), sereno desde la órbita. */
  var immT=clamp((0.62-alt)/0.50,0,1);
  var immersion=immT*immT*(3-2*immT);
  var targetFov=42+9*immersion;
  var targetNear=clamp(alt*0.09,0.0018,0.05);
  if(Math.abs(three.camera.fov-targetFov)>0.02||
     Math.abs(three.camera.near-targetNear)>0.0004){
    three.camera.fov+=(targetFov-three.camera.fov)*0.18;
    three.camera.near=targetNear;
    three.camera.far=75;
    three.camera.updateProjectionMatrix();
  }
  /* Cielo, atmósfera y niebla según la hora local del punto
     que miras: de día el horizonte es azul pálido, al
     atardecer se calienta hacia el sol y de noche queda un
     resplandor tenue con las estrellas. */
  var dusk=clamp(1-Math.abs(frontDay-0.42)/0.42,0,1)*dimF;
  if(three.sky){
    var su=three.sky.material.uniforms;
    su.uImmersion.value=immersion*(cineActive?0.35:1);
    su.uDay.value=frontDay*dimF;
    su.uDusk.value=dusk;
    su.uUp.value.copy(three.camera.position).normalize();
    if(!three._skySun) three._skySun=new THREE.Vector3();
    three._skySun.set(sd[0],sd[1],sd[2])
      .applyQuaternion(three.globe.quaternion);
    su.uSunDir.value.copy(three._skySun);
    three.sky.visible=immersion>0.01;
  }
  if(three.atmosphere&&three.atmosphere.material.uniforms){
    var au=three.atmosphere.material.uniforms;
    au.uBoost.value=1+2.3*immersion;
    au.uDay.value=frontDay*dimF;
    au.uDusk.value=dusk;
  }
  if(three.scene&&three.scene.fog){
    var fog=three.scene.fog;
    if(immersion>0.02&&!cineActive){
      fog.near=Math.max(0.035,alt*1.7);
      fog.far=fog.near+lerp(2.6,0.60,immersion);
      var fr=lerp(0.008,0.52,frontDay),fg=lerp(0.020,0.68,frontDay),
          fb=lerp(0.070,0.83,frontDay);
      fr=lerp(fr,0.80,dusk*0.45); fg=lerp(fg,0.42,dusk*0.45);
      fb=lerp(fb,0.26,dusk*0.45);
      fog.color.setRGB(fr*dimF,fg*dimF,fb*dimF);
    }else{ fog.near=100; fog.far=101; }
  }
  /* De día y de cerca, el cielo manda y las estrellas se retiran */
  three.stars.material.opacity*=1-immersion*frontDay*0.85;
  var glowScale=effDist*1.02;
  three.glow.scale.set(glowScale,glowScale,1);
  if(three.terrainMat&&three.terrainMat.userData.shader){
    var sh=three.terrainMat.userData.shader;
    sh.uniforms.uTime.value=time;
    sh.uniforms.uSea.value=seaLevel;
  }
  three.renderer.render(three.scene,three.camera);
}
function frame(now){
  requestAnimationFrame(frame);
  var fpsCap=qualityParams().fpsCap;
  if(fpsCap&&now-perf.lastRenderAt<1000/fpsCap-2) return;
  perf.lastRenderAt=now;
  perfTick(now);
  var rawDt=clamp((now-lastFrame)/1000,0,0.05);
  lastFrame=now;
  time+=rawDt;
  shake=Math.max(0,shake-rawDt*7);
  /* Inercia al soltar el planeta y zoom suave hacia el objetivo
     (en pausa durante la caída cinematográfica: manda su cámara) */
  var cineDriving=typeof arrivalCine!=="undefined"&&!!arrivalCine;
  if(!cineDriving&&!dragState&&!pinchState&&(Math.abs(inertiaYaw)>0.002||Math.abs(inertiaPitch)>0.002)){
    yaw+=inertiaYaw*rawDt;
    pitch=clamp(pitch+inertiaPitch*rawDt,-1.25,1.25);
    var decay=Math.exp(-rawDt*3.4);
    inertiaYaw*=decay; inertiaPitch*=decay;
  }
  if(!cineDriving&&Math.abs(camTargetDist-camDist)>0.0004){
    camDist+=(camTargetDist-camDist)*(1-Math.exp(-rawDt*9));
    if(Math.abs(camTargetDist-camDist)<=0.0004) camDist=camTargetDist;
    syncBrushLabel();
  }

  if(autoRotate&&!painting&&!dragState&&!pinchState&&!(three.ready&&three.focusAnim)&&
     !(typeof orbitalCraftFollowing!=="undefined"&&orbitalCraftFollowing&&selectedOrbitalCraft)){
    yaw+=rawDt*(started?0.016:0.045)*clamp((camDist-1)/1.8,0.08,1);
  }

  if(started&&!paused){
    var dt=rawDt*speedMult;
    yearFloat+=dt/42;
    sunLon=wrapLon(sunLon-dt*daySpeedMult*Math.PI*2/DAY_LENGTH);
    /* Fe divina: moneda producida por vida, población y prosperidad */
    if(typeof observerMode==="function"&&observerMode()){
      faithRateCache=0; /* la fe solo nace en tu planeta */
    }else{
      faithRateCache=faithIncomePerSecond();
      gainFaith(dt*faithRateCache);
    }

    timers.eco-=dt;
    if(timers.eco<=0){ timers.eco=0.4; updateEcology(0.4); }
    updateAnimals(dt);
    updateHumans(dt);
    if(typeof lifeTick==="function") lifeTick(dt);
    updateCivilization(dt);
    timers.nation-=dt;
    if(timers.nation<=0){ timers.nation=2.6; nationTick(2.6); }
    updateVehicles(dt);
    updateWeather(dt);
    updateParticles(dt);
    updateRockets(dt);
    timers.evo-=dt;
    if(timers.evo<=0){ timers.evo=1.3; computeStats(); evolutionTick(); checkEra(); }
    timers.obj-=dt;
    if(timers.obj<=0){ timers.obj=1; computeStats(); checkObjectives(); }
    timers.guide=(timers.guide||0)-rawDt;
    if(timers.guide<=0){ var guideDt=1-timers.guide; timers.guide=1; tickGuide(guideDt); }
  }else{
    /* Tras el cristal del inicio, el planeta ya gira con su día y su noche */
    if(!started) sunLon=wrapLon(sunLon-rawDt*Math.PI*2/(DAY_LENGTH*2.2));
    updateParticles(rawDt*0.4);
  }

  if(textureDirty){
    var nowMs=performance.now();
    if(nowMs-lastTexPaint>(textureUrgent?clamp(lastPaintMs*2.2,140,420):clamp(lastPaintMs*18,1050,3200))){
      paintTexture();
      textureDirty=false;
      textureUrgent=false;
    }
  }
  timers.geo-=rawDt;
  if(terrainDirty&&timers.geo<=0){
    timers.geo=0.16;
    updateTerrainGeometry();
  }
  /* Reconstrucciones caras con cadencia segun distancia/calidad:
     bosques y ciudades cambian despacio; de lejos no hace falta
     reescribir miles de instancias cada pocos segundos. Un cambio
     real (buildingsDirty/pendingTrees) sigue entrando al momento. */
  timers.trees-=rawDt;
  if(timers.trees<=0){
    var treeAlt=camDist-1;
    timers.trees=treeAlt<0.42?6:treeAlt<0.9?10:16;
    if(effectiveTier()<=1) timers.trees*=1.5;
    if(treeAlt<1.35) refreshTrees(); else pendingTrees=true;
  }
  if(pendingTrees&&camDist-1<1.35){ pendingTrees=false; refreshTrees(); }
  timers.buildings-=rawDt;
  if((buildingsDirty||timers.buildings<=0)&&three.ready){
    var cityAlt=camDist-1;
    if(cityAlt<1.95){
      timers.buildings=cityAlt<0.35?4:cityAlt<0.9?7:12;
      if(effectiveTier()<=1) timers.buildings*=1.5;
      rebuildSettlements();
    }else timers.buildings=0.8;
  }
  timers.hud-=rawDt;
  if(timers.hud<=0){
    timers.hud=0.3;
    computeStats();
    if(typeof SYS!=="undefined"&&SYS) syncPlanetRecord(currentSysPlanet());
    updateHud();
    updateScaleBadge();
    refreshToolAfford();
    if(SETTINGS.showFps||paneVisible("mundo")) updatePerfReadout();
  }
  timers.mini-=rawDt;
  if(timers.mini<=0){
    timers.mini=qualityParams().mini;
    drawMinimap();
  }
  timers.evoPanel-=rawDt;
  if(timers.evoPanel<=0){
    timers.evoPanel=paneVisible("evolucion")?1.1:2.4;
    updateSpeciesAverages();
    renderEvolution();
    if(SETTINGS.showFps) updatePerfReadout();
  }

  if(typeof SYS!=="undefined"&&SYS&&!paused)
    tickSystemBackground(rawDt*(started?speedMult:1));

  if(three.ready){
    if(viewMode==="system") renderSystem(rawDt);
    else{
      syncEntities();
      renderThree(rawDt);
    }
  }
  updateFirstMarker();
}

/* ================= Interfaz: panel, diálogos, opciones, sugerencias ================= */
var lastDialogFocus=null, pendingConfirm=null;
function openDialog(dlg){
  if(!dlg) return;
  document.querySelectorAll(".dialog.open").forEach(function(d){
    if(d!==dlg){ d.classList.remove("open"); d.hidden=true; }
  });
  lastDialogFocus=document.activeElement;
  dlg.hidden=false;
  requestAnimationFrame(function(){ dlg.classList.add("open"); });
  if(dlg.id==="settingsDialog"){ syncSettingsUI(); updatePerfReadout(); }
  var focusable=dlg.querySelector(".dialog-close")||dlg.querySelector("button");
  if(focusable) setTimeout(function(){ focusable.focus(); },60);
}
function closeDialog(dlg){
  if(!dlg) return;
  dlg.classList.remove("open");
  setTimeout(function(){ dlg.hidden=true; },SETTINGS.reduceMotion?0:220);
  if(lastDialogFocus&&lastDialogFocus.focus) lastDialogFocus.focus();
}
function confirmAction(title,text,onOk){
  if(!SETTINGS.confirmNew){ onOk(); return; }
  $("confirmTitle").textContent=title;
  $("confirmText").textContent=text;
  pendingConfirm=onOk;
  openDialog($("confirmDialog"));
}
function switchPane(name){
  panelState.pane=name;
  document.querySelectorAll("[data-pane-btn]").forEach(function(b){
    b.setAttribute("aria-selected",b.dataset.paneBtn===name?"true":"false");
  });
  document.querySelectorAll("[data-pane]").forEach(function(pane){
    pane.hidden=pane.dataset.pane!==name;
  });
  if(name==="guia"){
    renderGuide(true); updateGuideBadges();
  }
  else if(name==="reportes"){
    guideState.messages.forEach(function(m){m.unread=false;});
    guideState.unread=0; guideDirty=true;
    renderGuide(true); updateGuideBadges();
  }
  else if(name==="mundo") renderClimatePanel();
  else if(name==="evolucion") renderEvolution();
  else if(name==="naciones") renderNations();
  else if(name==="objetivos") renderObjectives();
}
function openPanel(pane){
  panelState.open=true;
  document.body.classList.add("panel-open");
  $("panelBtn").setAttribute("aria-pressed","true");
  switchPane(pane||panelState.pane);
}
function closePanel(){
  panelState.open=false;
  document.body.classList.remove("panel-open");
  $("panelBtn").setAttribute("aria-pressed","false");
}
function togglePanel(){
  if(panelState.open) closePanel(); else openPanel();
  vibrate(8);
}
function exploreAction(id){
  if(id==="view-planet"){
    camTargetDist=3.35;
    if(SETTINGS.reduceMotion) camDist=camTargetDist;
    updateScaleBadge();
    toast("Vista del planeta entero");
  }else if(id==="follow"){
    var fb=$("followBtn");
    if(fb&&!fb.disabled) fb.click();
    else toast("Todavía no hay personajes: siembra vida primero.");
  }else if(id==="photo"){
    $("photoBtn").click();
  }else if(id==="panel"){
    openPanel("mundo");
  }else if(id==="minimap"){
    SETTINGS.minimap=!SETTINGS.minimap;
    applyQuality(); syncSettingsUI(); renderTools();
    toast(SETTINGS.minimap?"Minimapa visible":"Minimapa oculto");
  }
  vibrate(8);
}
/* Sugerencia contextual: el siguiente paso según el estado del mundo.
   La tarjeta se presenta entera cuando cambia el objetivo y a los
   pocos segundos se encoge a una píldora de una línea para dejar
   jugar; tocarla la vuelve a abrir. La alerta de defensa no se
   encoge nunca. */
var hintDismissed={}, hintCurrent=null, hintCompactTimer=null;
function scheduleHintCompact(key){
  if(hintCompactTimer){ clearTimeout(hintCompactTimer); hintCompactTimer=null; }
  if(key==="defense-alert") return;
  if(typeof SETTINGS!=="undefined"&&SETTINGS.notices==="todos") return;
  hintCompactTimer=setTimeout(function(){
    var chip=$("hintChip");
    if(chip&&hintCurrent&&hintCurrent.key===key)
      chip.classList.add("compact");
  },6200);
}
function expandHint(){
  var chip=$("hintChip");
  if(!chip||!hintCurrent) return;
  chip.classList.remove("compact");
  scheduleHintCompact(hintCurrent.key);
}
function clearCoachGlow(){
  document.querySelectorAll(".coach-glow").forEach(function(b){
    b.classList.remove("coach-glow");
  });
}
function updateCoachGlow(sug){
  clearCoachGlow();
  if(!sug||!sug.tool||currentTool===sug.tool) return;
  var tool=toolById(sug.tool);
  var btn=document.querySelector('[data-tool="'+sug.tool+'"]')||
    (tool?document.querySelector('[data-cat="'+tool.cat+'"]'):null);
  if(btn) btn.classList.add("coach-glow");
}
function updateHint(){
  var chip=$("hintChip");
  if(!chip) return;
  var sug=null;
  if(started&&typeof observerMode==="function"&&observerMode()){
    sug={key:"observer",eyebrow:"Modo observador · no es tu planeta",text:"Este mundo evoluciona solo. Obsérvalo, aprende de él y vuelve a cuidar el tuyo.",action:"home",label:"Volver a mi mundo"};
  }else if(started&&typeof SYS!=="undefined"&&SYS&&typeof ensureProgram==="function"&&ensureProgram().alert){
    sug={key:"defense-alert",eyebrow:"Alerta · defiende tu planeta",text:"¡Flota hostil en camino! Asigna defensa, levanta el escudo o guarda fe para proteger tu planeta.",pane:"evolucion",label:"Defender mi mundo"};
  }else if(started){
    /* Los mensajes de Nara no secuestran la tarjeta de objetivo:
       avisan con la insignia de Reportes y se leen cuando quieras. */
    /* Primeros 10 minutos: una sola meta visible, con progreso y el
       botón que toca latiendo. Al elegir el poder, la meta se vuelve
       instrucción de uso; al cumplirla, la siguiente aparece sola. */
    var seedProg=clamp(Math.max(stats.vegPct/0.07,stats.microbePct/0.06),0,1);
    if(stats.vegPct<0.07&&stats.microbePct<0.06)
      sug={key:"seed",step:"Paso 1 de 5",prog:seedProg,tool:"seed",label:"Sembrar vida",
        text:currentTool==="seed"
          ?"Pinta arrastrando sobre tierra verde y océano: ahí nacerá la vida"
          :"Siembra vida en tierra y océano para despertar el planeta"};
    else if(animals.length<8)
      sug={key:"animals",step:"Paso 2 de 5",prog:clamp(animals.length/8,0,1),
        tool:"animals",label:"Crear animales",
        text:currentTool==="animals"
          ?"Toca una zona verde (o el océano) y nacerá tu primera manada"
          :"Crea animales: formarán manadas y evolucionarán solos"};
    else if(otherHumansCount()===0)
      sug={key:"humans",step:"Paso 3 de 5",prog:clamp(animals.length/16,0,1),
        tool:"humans",label:"Crear tribu",
        text:currentTool==="humans"
          ?"Toca tierra fértil cerca del agua: ahí despertará tu pueblo"
          :"Crea una tribu y mira cómo se organiza por sí misma"};
    else if(cities.length===0&&humans.length<15)
      sug={key:"grow-tribe",step:"Paso 4 de 5",prog:clamp(humans.length/15,0,1),
        tool:"humans",label:"Crear tribu",
        text:"Tu pueblo crece: con 15 habitantes podrás fundar la primera ciudad"};
    else if(cities.length===0)
      sug={key:"city",step:"Paso 4 de 5",prog:1,tool:"city",label:"Fundar ciudad",
        text:currentTool==="city"
          ?"Toca un buen lugar junto al agua: nacerán casas y servicios"
          :"Funda la primera ciudad de tu civilización"};
    else if(!guideState.lastReport&&guideState.sectorInvestments<1)
      sug={key:"first-report",step:"Paso 5 de 5",prog:0.5,pane:"reportes",
        label:"Leer a Nara",
        text:"Tu ciudad vive: Nara te dice en qué sector invertir primero"};
    else if(cities.length>=1&&stats.pop>=250&&typeof SYS!=="undefined"&&SYS&&
            typeof expertCapacity==="function"&&expertCapacity()>0&&
            typeof expertsAssigned==="function"&&expertsAssigned()===0)
      sug={key:"program-experts",text:"Reparte expertos: observadores, científicos, minería espacial y defensa para tu mundo",pane:"evolucion",label:"Abrir programa"};
    else if(cities.length>=1&&stats.pop>=250&&ensureFaithEconomy().sanctuary===0)
      sug={key:"sanctuary",text:"Invierte fe en un santuario: tu economía divina rendirá más",pane:"evolucion",label:"Invertir fe"};
    else if(lifeStarted&&animals.length>=12&&ensureFaithEconomy().evoUses===0&&faith>=45)
      sug={key:"evo-invest",text:"La evolución es lenta: puedes acelerarla invirtiendo fe",pane:"evolucion",label:"Ver inversión"};
    else if(cities.length>=1){
      /* Una sola meta visible siempre: el siguiente objetivo del
         capítulo en curso. En Solitario, sin capítulos, el
         siguiente hito opcional acompaña sin empujar. */
      if(typeof isSolo==="function"&&isSolo()){
        var nxt=null;
        if(typeof objectives!=="undefined")
          for(var oi=0;oi<objectives.length;oi++)
            if(!objectives[oi].done){ nxt=objectives[oi]; break; }
        sug=nxt
          ?{key:"goal-"+nxt.label,eyebrow:"A tu ritmo · siguiente hito",
            text:nxt.label+" (+"+nxt.reward+" fe)",pane:"objetivos",label:"Ver hitos y árbol"}
          :{key:"goal-done",eyebrow:"Tipo IV alcanzado",
            text:"El Umbral está abierto: vuelve a tu dimensión o quédate como guardián de este mundo.",
            pane:"objetivos",label:"Ver hitos y árbol"};
      }else{
        var co=typeof nextChapterObjective==="function"?nextChapterObjective():null;
        sug=co
          ?{key:"chapter-"+co.objective.id,chapter:co.chapter,prog:co.progress.pct,
            text:co.objective.label+
              (co.progress.text?" · "+co.progress.text:"")+
              " (+"+chapterObjectiveReward(co.objective)+" fe)",
            pane:"objetivos",label:"Ver capítulo"}
          :{key:"goal-done",eyebrow:"Tipo IV alcanzado",
            text:"El Umbral está abierto: vuelve a tu dimensión o quédate como guardián de este mundo.",
            pane:"objetivos",label:"Ver capítulos"};
      }
    }
  }
  /* La tarjeta siempre dice en qué capítulo vas (menos en
     Solitario, donde no hay capítulos, y en alertas). */
  if(sug&&started&&!(typeof isSolo==="function"&&isSolo())&&
     sug.key!=="observer"&&sug.key!=="defense-alert"&&
     sug.key.indexOf("nara-")!==0&&!sug.chapter&&
     typeof currentChapter==="function"){
    var cc=currentChapter();
    if(cc) sug.chapter=cc;
  }
  /* En Solitario nadie empuja: fuera los empujones de inversión,
     quedan la creación inicial, el observador y la defensa. */
  if(sug&&typeof isSolo==="function"&&isSolo()&&
     (sug.key==="sanctuary"||sug.key==="evo-invest"||sug.key==="program-experts"||sug.key==="first-report"))
    sug=null;
  /* En Solitario la meta acompaña sin empujar. */
  /* Las habilidades despiertan solas cuando tu mundo avanza:
     aquí se guardan y se anuncia cada desbloqueo nuevo. */
  if(typeof syncPowerUnlocks==="function") syncPowerUnlocks();
  if(!sug||hintDismissed[sug.key]){
    chip.classList.remove("show","compact");
    hintCurrent=null;
    clearCoachGlow();
    return;
  }
  var eyebrow=sug.chapter?
    ((typeof isCreative==="function"&&isCreative())?"Laboratorio ∞ · ":"")+
      "Capítulo "+sug.chapter.n+" · "+sug.chapter.title+
      (sug.step?" · "+sug.step.replace(" de ","/"):"")
    :sug.eyebrow||(sug.step?"Objetivo · volver a casa · "+sug.step.replace(" de ","/"):"Siguiente paso");
  var fullText=sug.text+
    (typeof sug.prog==="number"&&sug.prog>0&&sug.prog<1
      ?" · "+Math.round(sug.prog*100)+"%":"");
  if(!hintCurrent||hintCurrent.key!==sug.key||hintCurrent._txt!==eyebrow+"|"+fullText){
    var newKey=!hintCurrent||hintCurrent.key!==sug.key;
    hintCurrent=sug;
    hintCurrent._txt=eyebrow+"|"+fullText;
    var eyebrowEl=$("hintEyebrow");
    if(eyebrowEl) eyebrowEl.textContent=eyebrow;
    $("hintText").textContent=fullText;
    $("hintAction").textContent=sug.label;
    if(newKey){
      chip.classList.remove("compact");
      scheduleHintCompact(sug.key);
    }
  }
  chip.classList.toggle("alert",sug.key==="defense-alert");
  var progEl=$("hintProgress"),fillEl=$("hintProgressFill");
  if(progEl&&fillEl){
    if(typeof sug.prog==="number"){
      progEl.hidden=false;
      fillEl.style.width=Math.round(clamp(sug.prog,0,1)*100)+"%";
    }else progEl.hidden=true;
  }
  chip.classList.add("show");
  updateCoachGlow(sug);
}
function detachToStandalone(){
  /* El planeta actual queda guardado en su sistema, evolucionando solo */
  saveCurrentPlanet(true);
  currentSysPlanetId=null;
  worldPalette=null;
  freshWorldArrays();
}
function requestNewPlanet(){
  /* Con universo nacido, este botón cierra ese universo y
     empieza otro en el mismo modo (confirmación en mv-10):
     en Historia es una nueva caída al azar —nunca elegir
     planeta ni semilla— y en Solitario/Creativo vuelves a
     elegir preferencia. La semilla no muta dentro de un
     universo; otra semilla es otro universo. */
  if(typeof SYS!=="undefined"&&SYS){
    var sysNew=$("sysNewBtn");
    if(sysNew){ sysNew.click(); return; }
    setViewMode("system");
    return;
  }
  if(typeof isStory==="function"&&isStory()){
    toast("En Historia el planeta no se elige: elige tu apariencia y materialízate; caerás al azar.");
    sfx.denied(); return;
  }
  var wasStartedNew=started;
  var doIt=function(){
    detachToStandalone();
    if(wasStartedNew) resetGuideWorld(true);
    started=false;
    document.body.classList.remove("started");
    generateWorld(preferredWorldType);
    if(isCreative()) faith=999999;
    overlay.hidden=false;
    refreshStartCard();
    selectTool("explore");
    closePanel();
    updateHint();
  };
  if(started) confirmAction("¿Otro planeta de preferencia?",
    "Tu universo aún no ha nacido, así que todavía puedes cambiar tu preferencia: tu mundo actual, con sus especies, naciones e historia, se perderá y elegirás otro tipo de planeta. Cuando el universo nazca, su semilla quedará fija.",doIt);
  else doIt();
}
function requestRandomPlanet(){
  /* Con universo nacido no se cambia de planeta dentro de él:
     este botón cierra el universo y empieza otro (en Historia,
     una nueva caída al azar sin elegir nada). Solo sin universo
     nacido, en Solitario/Creativo, sortea tu preferencia. */
  if(typeof SYS!=="undefined"&&SYS){
    var sysNewR=$("sysNewBtn");
    if(sysNewR){ sysNewR.click(); return; }
    setViewMode("system");
    return;
  }
  if(typeof isStory==="function"&&isStory()){
    toast("El azar de Historia no se ensaya antes: elige tu apariencia y materialízate; caerás donde el Umbral te deje.");
    sfx.denied(); return;
  }
  var wasStartedRandom=started;
  var doIt=function(){
    ensureAudio();
    if(wasStartedRandom) resetGuideWorld(true);
    var types=Object.keys(WORLD_CFG);
    var type=choice(types);
    preferredWorldType=type;
    document.querySelectorAll("[data-world]").forEach(function(b){
      b.setAttribute("aria-pressed",b.dataset.world===type?"true":"false");
    });
    detachToStandalone();
    generateWorld(type);
    if(isCreative()) faith=999999;
    toast("🎲 Preferencia al azar: "+(WORLD_LABELS[type]?WORLD_LABELS[type].name:type)+" (el universo aún no ha nacido)");
    refreshStartCard();
    logEvent("Un planeta nuevo y desconocido aparece en el vacío.","major");
  };
  if(started) confirmAction("¿Preferencia al azar?",
    "Tu universo aún no ha nacido: se sorteará otro tipo de planeta para tu preferencia y tu mundo actual se perderá. Cuando el universo nazca, su semilla quedará fija dentro de él.",doIt);
  else doIt();
}
/* ---- Opciones: sincronización y aplicación ---- */
var QUALITY_DESCS={
  auto:"Automática: resolución dinámica primero; si no basta, ajusta sombras, texturas y LOD de ciudades y personajes en vivo.",
  alta:"Alta: planeta 4K, fachadas 512, más seres 2D visibles y sombras detalladas. Para PC y móviles potentes.",
  media:"Media: planeta 2K, fachadas 256, sombras selectivas y LOD equilibrado. Recomendada para la mayoría de móviles.",
  baja:"Baja: planeta 1K, fachadas 128, sin sombras y menos seres 2D visibles. Fluida en dispositivos modestos.",
  ahorro:"Ahorro: resolución reducida, LOD agresivo y 30 FPS para gastar poca batería. La simulación es la misma."
};
function syncSettingsUI(){
  document.querySelectorAll("[data-seg]").forEach(function(seg){
    var key=seg.dataset.seg;
    seg.querySelectorAll("button").forEach(function(b){
      b.setAttribute("aria-pressed",String(SETTINGS[key])===b.dataset.value?"true":"false");
    });
  });
  document.querySelectorAll("[data-switch]").forEach(function(sw){
    sw.setAttribute("aria-checked",SETTINGS[sw.dataset.switch]?"true":"false");
  });
  document.querySelectorAll("[data-slider]").forEach(function(input){
    var key=input.dataset.slider;
    input.value=SETTINGS[key];
    var out=document.querySelector('[data-slider-out="'+key+'"]');
    if(out) out.textContent=(key==="volume"||key==="musicVolume")?Math.round(SETTINGS[key])+"%":Number(SETTINGS[key]).toFixed(1)+"×";
  });
  var qd=$("qualityDesc");
  if(qd) qd.textContent=QUALITY_DESCS[SETTINGS.quality]||QUALITY_DESCS.auto;
}
function applySetting(key){
  if(key==="quality"){
    if(SETTINGS.quality==="auto"){ qualityTier=autoTierMax; perf.cooldownUntil=performance.now()+4000; }
    applyQuality();
  }
  else if(key==="texture"||key==="shadows"||key==="clouds"||key==="labels"||
          key==="minimap"||key==="showFps") applyQuality();
  else if(key==="autoRotate") setAutoRotate(SETTINGS.autoRotate);
  else if(key==="sound") setSound(SETTINGS.sound);
  else if(key==="volume"){ if(masterGain) masterGain.gain.value=SETTINGS.volume/100; }
  else if(key==="music") setMusic(SETTINGS.music);
  else if(key==="musicVolume") setMusicVolume();
  else if(key==="uiSize"){
    document.documentElement.dataset.ui=SETTINGS.uiSize;
    setTimeout(resizeStage,60);
  }
  else if(key==="reduceMotion"){
    reducedMotion=SETTINGS.reduceMotion;
    document.body.classList.toggle("reduce-motion",reducedMotion);
    if(reducedMotion){ inertiaYaw=0; inertiaPitch=0; }
  }
  else if(key==="adaptiveBrush"){ syncBrushLabel(); updateBrushRing(); }
  else if(key==="notices"){
    if(typeof clearToastQueue==="function") clearToastQueue();
    expandHint();
  }
}
function initUI(){
  /* Estado inicial según dispositivo */
  document.documentElement.dataset.ui=SETTINGS.uiSize;
  document.body.classList.toggle("reduce-motion",SETTINGS.reduceMotion);
  if(IS_COARSE){
    $("hintKeys").textContent="Un dedo: girar o pintar · Pellizco: zoom · Dos dedos: girar con cualquier poder · Doble toque: acercarte · Mantén pulsado: conocer un lugar";
    inspectorTextEl.textContent="Un dedo gira el planeta · pellizco para zoom · doble toque para acercarte a un punto";
  }
  if(stage.clientWidth<stage.clientHeight){ camDist=3.3; camTargetDist=3.3; }
  syncSettingsUI();
  applyQuality();
  syncBrushLabel();
  if(window.innerWidth>=1280&&started) openPanel("mundo");
  /* Panel */
  $("panelBtn").addEventListener("click",togglePanel);
  bindGuideEvents();
  var guideBtnEl=$("guideBtn");
  if(guideBtnEl) guideBtnEl.addEventListener("click",function(){ ensureAudio(); openGuide(); vibrate(8); });
  var reportsBtnEl=$("reportsBtn");
  if(reportsBtnEl) reportsBtnEl.addEventListener("click",function(){ ensureAudio(); openReports(); vibrate(8); });
  var overlayGuideEl=$("overlayGuideBtn");
  if(overlayGuideEl) overlayGuideEl.addEventListener("click",function(){ ensureAudio(); openGuide("senda"); vibrate(8); });
  var overlayTasksEl=$("overlayTasksBtn");
  if(overlayTasksEl) overlayTasksEl.addEventListener("click",function(){ ensureAudio(); openGuide("senda"); vibrate(8); });
  var overlayAppearanceEl=$("overlayAppearanceBtn");
  if(overlayAppearanceEl) overlayAppearanceEl.addEventListener("click",function(){
    ensureAudio(); openGuide("taller"); vibrate(8);
    toast("Tu apariencia sí la eliges tú: forma, colores y rasgos al materializarte.");
  });
  var overlayFirstEl=$("overlayFirstBtn");
  if(overlayFirstEl) overlayFirstEl.addEventListener("click",function(){
    ensureAudio(); openGuide("primero"); vibrate(8);
  });
  updateGuideBadges();
  $("panelClose").addEventListener("click",closePanel);
  $("sheetBackdrop").addEventListener("click",closePanel);
  document.querySelectorAll("[data-pane-btn]").forEach(function(b){
    b.addEventListener("click",function(){ switchPane(b.dataset.paneBtn); vibrate(6); });
  });
  /* Diálogos */
  $("settingsBtn").addEventListener("click",function(){ openDialog($("settingsDialog")); });
  var helpBtn=$("helpBtn");
  if(helpBtn) helpBtn.addEventListener("click",function(){ openDialog($("helpDialog")); });
  $("overlaySettingsBtn").addEventListener("click",function(){ openDialog($("settingsDialog")); });
  $("overlayHelpBtn").addEventListener("click",function(){ openDialog($("helpDialog")); });
  document.querySelectorAll("[data-close-dialog]").forEach(function(b){
    b.addEventListener("click",function(){ closeDialog(b.closest(".dialog")); });
  });
  document.querySelectorAll(".dialog").forEach(function(dlg){
    dlg.addEventListener("pointerdown",function(e){
      if(e.target===dlg) closeDialog(dlg);
    });
  });
  $("confirmCancel").addEventListener("click",function(){
    pendingConfirm=null;
    closeDialog($("confirmDialog"));
  });
  $("confirmOk").addEventListener("click",function(){
    var fn=pendingConfirm;
    pendingConfirm=null;
    closeDialog($("confirmDialog"));
    if(fn) fn();
  });
  /* Sugerencia e inspector */
  $("hintChip").addEventListener("click",function(e){
    if(e.target.closest("button")) return;
    expandHint();
  });
  $("hintAction").addEventListener("click",function(){
    if(hintCurrent&&hintCurrent.action==="home"&&typeof homePlanet==="function"&&homePlanet())
      visitSysPlanet(homePlanet());
    else if(hintCurrent&&hintCurrent.pane) openPanel(hintCurrent.pane);
    else if(hintCurrent){ selectTool(hintCurrent.tool,{user:true}); }
    updateHint();
  });
  $("hintClose").addEventListener("click",function(){
    if(hintCurrent) hintDismissed[hintCurrent.key]=true;
    $("hintChip").classList.remove("show","compact");
  });
  $("inspectorClose").addEventListener("click",function(){
    hideInspector();
  });
  /* Pincel en móvil: fila desplegable */
  $("brushToggle").addEventListener("click",function(){
    var row=$("brushRow");
    var open=row.classList.toggle("open");
    this.setAttribute("aria-expanded",open?"true":"false");
    vibrate(6);
  });
  /* Opciones */
  document.querySelectorAll("[data-seg]").forEach(function(seg){
    var key=seg.dataset.seg;
    seg.querySelectorAll("button").forEach(function(b){
      b.addEventListener("click",function(){
        SETTINGS[key]=b.dataset.value;
        applySetting(key);
        syncSettingsUI();
        vibrate(8);
      });
    });
  });
  document.querySelectorAll("[data-switch]").forEach(function(sw){
    sw.addEventListener("click",function(){
      var key=sw.dataset.switch;
      SETTINGS[key]=!SETTINGS[key];
      applySetting(key);
      syncSettingsUI();
      vibrate(8);
    });
  });
  document.querySelectorAll("[data-slider]").forEach(function(input){
    input.addEventListener("input",function(){
      var key=input.dataset.slider;
      SETTINGS[key]=parseFloat(input.value);
      applySetting(key);
      var out=document.querySelector('[data-slider-out="'+key+'"]');
      if(out) out.textContent=(key==="volume"||key==="musicVolume")?Math.round(SETTINGS[key])+"%":Number(SETTINGS[key]).toFixed(1)+"×";
    });
  });
  $("resetSettingsBtn").addEventListener("click",function(){
    SETTINGS=Object.assign({},SETTINGS_DEFAULTS);
    qualityTier=autoTierMax;
    ["quality","uiSize","reduceMotion","autoRotate","sound","volume","music","musicVolume","adaptiveBrush"].forEach(applySetting);
    syncSettingsUI();
    toast("Opciones restablecidas");
    vibrate(10);
  });
  /* ---- Horizontal directo en celular, sin aviso ----
     En vertical el juego ya se dibuja girado en horizontal (ver CSS),
     así que no hay puerta que mostrar ni mundo que pausar: solo hay
     que reajustar el escenario cuando la orientación cambia. La
     pantalla completa de Opciones sí intenta bloquear la rotación
     en horizontal donde el navegador lo permite (Android). */
  function syncOrientation(){ setTimeout(resizeStage,60); }
  function tryOrientationLock(done){
    if(screen.orientation&&screen.orientation.lock){
      var p=null;
      try{ p=screen.orientation.lock("landscape"); }catch(e){ p=null; }
      if(p&&p.then){
        p.then(function(){ done(true); }).catch(function(){ done(false); });
        return;
      }
      done(true);
      return;
    }
    done(false);
  }
  function requestLandscape(){
    ensureAudio();
    vibrate(12);
    var finish=function(fullscreenFailed){
      if(fullscreenFailed) toast("La pantalla completa no está disponible aquí.");
      $("fullscreenBtn").textContent=document.fullscreenElement?"Salir":"Activar";
      syncOrientation();
    };
    if(document.fullscreenElement){
      tryOrientationLock(function(){ finish(false); });
    }else if(document.documentElement.requestFullscreen){
      var req=null;
      try{ req=document.documentElement.requestFullscreen(); }catch(e){ req=null; }
      if(req&&req.then){
        req.then(function(){
          tryOrientationLock(function(){ finish(false); });
        }).catch(function(){ finish(true); });
      }else{
        tryOrientationLock(function(){ finish(false); });
      }
    }else{
      finish(true);
    }
  }
  if(forcedLandscapeQuery.addEventListener) forcedLandscapeQuery.addEventListener("change",syncOrientation);
  else if(forcedLandscapeQuery.addListener) forcedLandscapeQuery.addListener(syncOrientation);
  $("fullscreenBtn").addEventListener("click",function(){
    if(document.fullscreenElement){
      if(screen.orientation&&screen.orientation.unlock){
        try{ screen.orientation.unlock(); }catch(e){}
      }
      document.exitFullscreen();
    }else{
      requestLandscape();
    }
    var btn=this;
    setTimeout(function(){
      btn.textContent=document.fullscreenElement?"Salir":"Activar";
    },400);
  });
  document.addEventListener("fullscreenchange",function(){
    $("fullscreenBtn").textContent=document.fullscreenElement?"Salir":"Activar";
    setTimeout(resizeStage,80);
    setTimeout(syncOrientation,120);
  });
  /* Pausa automática y tamaño del escenario */
  document.addEventListener("visibilitychange",function(){
    if(document.hidden){
      if(SETTINGS.autoPause&&started&&!paused){ autoPaused=true; setPaused(true); }
    }else if(autoPaused){
      autoPaused=false;
      setPaused(false);
      if(SETTINGS.sound) ensureAudio();
    }
  });
  if(window.ResizeObserver){
    var roTimer=null;
    new ResizeObserver(function(){
      if(roTimer) return;
      roTimer=requestAnimationFrame(function(){ roTimer=null; resizeStage(); });
    }).observe(stage);
  }
  window.addEventListener("orientationchange",function(){
    setTimeout(resizeStage,120);
    setTimeout(syncOrientation,160);
  });
}
