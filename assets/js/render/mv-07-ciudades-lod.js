/* ============================================================
 * Mundo Vivo 3D · 07 · Ciudades procedurales y LOD adaptativo
 * ------------------------------------------------------------
 * Fases 1, 2 y 4 del plan visual caricaturesco propio (diorama
 * low-poly: formas simples y rechonchas, tejados marcados con
 * alero y cumbrera, colores saturados que se leen desde lejos;
 * lenguaje visual nuestro, sin copiar ningún modelo ajeno):
 *   Fase 1 - generador de edificios: plantillas, pisos, techos,
 *            materiales, balcones, terrazas, chimeneas, vejez y dano.
 *   Fase 2 - generador urbano: calles, manzanas, barrios por zona
 *            (residencial/comercial/industrial/parques/administrativo)
 *            e identidad segun costa, montana, clima y cultura.
 *   Fase 4 - zoom inteligente: LOD por distancia y sectores; de lejos
 *            mancha urbana, de cerca geometria y personajes, con
 *            presupuesto de instancias segun la calidad adaptativa.
 *   Huella sin solapes: cada construccion reserva su caja real
 *            (cuerpo, alero, anexo, toldo, jardin, pieza CC0) y
 *            ninguna casa se monta sobre otra ni sobre el hito.
 * Arquitectura procedural instanciada por edad, combinada de
 * cerca con piezas seleccionadas de modelos CC0 (mv-20).
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Asentamientos 3D por evolución =================
   Campamento de tiendas → aldea de madera → pueblo de piedra con
   templo y muralla → ciudad con avenidas → gran ciudad con puerto y
   aeropuerto → metrópoli espacial con rascacielos y plataforma de
   lanzamiento. El trazado es determinista (semilla de la ciudad):
   crece sin que las casas salten de sitio.
   Sobre esa base, las Fases 1/2/4 (abajo, antes de
   rebuildSettlements): arquitectura procedural, ciudades con
   barrios e identidad, y LOD adaptativo por sectores. */
function cityStageIndex(c){
  /* Etapas tras su habilidad: aldea (herramientas 12), pueblo
     (escritura 36), ciudad (imprenta 60), gran ciudad
     (automovil 76), metropoli espacial (estaciones 93). */
  return c.tech>=93?5:c.tech>=76?4:c.tech>=60?3:c.tech>=36?2:c.tech>=12?1:0;
}
function cityRadius(c){
  /* Radio construido: crece con la era y la poblacion, y sigue de
     cerca al territorio urbano expansible (mv-05). Los edificios
     ocupan casi todo el suelo reclamado (88 %): cuando la ciudad
     expande su territorio, los barrios nuevos aparecen sobre el
     terreno recien ganado y la expansion se ve, no se queda en un
     disco de colores con las casas apiñadas en el centro. Solo
     queda una franja fina de suelo en expansion por delante. */
  var built=0.019+cityStageIndex(c)*0.0085+Math.sqrt(Math.max(0,c.pop))*0.00016;
  var territory=typeof cityTerritoryRadius==="function"?cityTerritoryRadius(c):built/0.88;
  return clamp(Math.max(built,territory*0.88),0.019,0.104);
}
function cityHash(c,k,salt){
  return hash2(c.seed*0.0137+k*17.31+(salt||0)*101.7,k*3.71+(salt||0)*7.13);
}
function searchSpot(c,angle,dist,wantWater){
  for(var t=0;t<14;t++){
    var a=angle+t*0.45*(t%2?1:-1);
    var p=offsetLatLon(c.lat,c.lon,a,0,dist);
    var i=cellAt(p.lat,p.lon);
    if(wantWater?!isLand(i):(isLand(i)&&height[i]-seaLevel<0.34)){
      p.heading=bearing(c.lat,c.lon,p.lat,p.lon);
      return p;
    }
  }
  return null;
}
function portOf(c){
  var coast=(typeof ensureCityCoast==="function")?ensureCityCoast(c):null;
  if(!coast||!coast.coastal) return null;
  return searchSpot(c,coast.bearing,Math.max(0.035,(coast.shoreDist||0.04)+0.022),true)||
    searchSpot(c,c.orientation,0.052,true);
}
function airportOf(c){
  if(c.tech<82) return null; /* aviacion */
  /* El pase de huellas elige el sitio libre y lo deja guardado */
  if(c._airportSpot!==undefined) return c._airportSpot;
  var p=searchSpot(c,c.orientation+2.35,0.092,false);
  if(p) p.heading=c.orientation+0.45;
  return p;
}
function launchPadOf(c){
  if(c.tech<88) return null; /* coheteria */
  if(c._padSpot!==undefined) return c._padSpot;
  return searchSpot(c,c.orientation+4.05,0.078,false);
}
function routeWaterFrac(a,b){
  var water=0,n=13;
  for(var s=0;s<n;s++){
    var t=s/(n-1);
    var lat=lerp(a.lat,b.lat,t);
    var lon=a.lon+lonDiff(b.lon,a.lon)*t;
    if(!isLand(cellAt(lat,lon))) water++;
  }
  return water/n;
}
function computeCityConnections(){
  var pairs=[],i,j;
  for(i=0;i<cities.length;i++) for(j=i+1;j<cities.length;j++){
    var a=cities[i],b=cities[j];
    var d=angDist(a.lat,a.lon,b.lat,b.lon);
    if(d>1.65||d<0.04) continue;
    var minTech=Math.min(a.tech,b.tech),maxTech=Math.max(a.tech,b.tech);
    var wf=routeWaterFrac(a,b);
    var road=d<1.0&&minTech>=30&&wf<0.52; /* rueda y caminos */
    var sea=a.coastal&&b.coastal&&minTech>=42&&wf>0.32; /* navegacion a vela */
    var air=maxTech>=82&&minTech>=76&&d>0.28; /* aviacion + automovil */
    if(road||sea||air) pairs.push({a:a,b:b,dist:d,waterFrac:wf,road:road,sea:sea,air:air,minTech:minTech});
  }
  pairs.sort(function(p,q){ return p.dist-q.dist; });
  var degree={},accepted=[];
  pairs.forEach(function(p){
    var ka=p.a.name,kb=p.b.name;
    var limit=p.air?3:3;
    if((degree[ka]||0)>=limit||(degree[kb]||0)>=limit) return;
    degree[ka]=(degree[ka]||0)+1;
    degree[kb]=(degree[kb]||0)+1;
    accepted.push(p);
  });
  return accepted;
}
function addRoadSegment(parts,aLat,aLon,bLat,bLon,width,paved,lift){
  var midLat=(aLat+bLat)/2,midLon=aLon+lonDiff(bLon,aLon)/2;
  var heading=bearing(aLat,aLon,bLat,bLon);
  var len=Math.max(0.004,angDist(aLat,aLon,bLat,bLon)*1.04);
  setFrame(_frame,midLat,wrapLon(midLon),heading,lift||0.00065,1);
  addPart(paved?parts.roadPaved:parts.roadDirt,_frame,0,0,0,width,len,1,
    paved?[1,1,1]:[0.96,0.90,0.82],-Math.PI/2,0,0);
}
function routePoint(a,b,t){
  var bow=(hash2(Math.min(a.seed,b.seed),Math.max(a.seed,b.seed))-0.5)*0.10*
    (a.seed<b.seed?1:-1);
  var lat=lerp(a.lat,b.lat,t);
  var lon=a.lon+lonDiff(b.lon,a.lon)*t;
  var perp=Math.sin(t*Math.PI)*bow;
  var head=bearing(a.lat,a.lon,b.lat,b.lon);
  return offsetLatLon(lat,wrapLon(lon),head,perp,0);
}
function addRouteRoad(parts,a,b,paved,bridgeTech,detail){
  /* Segmentos cortos: la calzada abraza el relieve sin flotar ni
     hundirse. De lejos (LOD bajo) bastan segmentos largos. */
  var segLen=detail===undefined||detail>=2?0.011:0.030;
  var segs=clamp(Math.round(angDist(a.lat,a.lon,b.lat,b.lon)/segLen),6,90);
  var head=bearing(a.lat,a.lon,b.lat,b.lon);
  var prev=null;
  for(var s=0;s<=segs;s++){
    var p=routePoint(a,b,s/segs);
    if(prev){
      var midLat=(prev.lat+p.lat)/2,midLon=prev.lon+lonDiff(p.lon,prev.lon)/2;
      var midWater=!isLand(cellAt(midLat,midLon));
      if(!midWater){
        addRoadSegment(parts,prev.lat,prev.lon,p.lat,p.lon,paved?ROAD_W.highway:ROAD_W.highwayDirt,paved,0.00065);
      }else if(bridgeTech>=45){
        /* Puente: calzada elevada con pilares */
        addRoadSegment(parts,prev.lat,prev.lon,p.lat,p.lon,ROAD_W.highway,true,0.0042);
        if(s%3===0){
          setFrame(_frame,midLat,wrapLon(midLon),head,0,1);
          addPart(parts.pillar,_frame,0,0.0018,0,0.0016,0.0044,0.0016,
            shadeColor("#9aa0a8",1));
        }
      }
    }
    prev=p;
  }
}
function arcLine(a,b,lift,color,opacity,dashed){
  var pts=[],segs=30;
  var d=angDist(a.lat,a.lon,b.lat,b.lon);
  for(var s=0;s<=segs;s++){
    var t=s/segs;
    var lat=lerp(a.lat,b.lat,t);
    var lon=a.lon+lonDiff(b.lon,a.lon)*t;
    var r=1.006+Math.sin(t*Math.PI)*(lift+d*0.05);
    var dir=dirFromLatLon(lat,wrapLon(lon));
    pts.push(new THREE.Vector3(dir[0]*r,dir[1]*r,dir[2]*r));
  }
  var geo=new THREE.BufferGeometry().setFromPoints(pts);
  var mat=dashed?
    new THREE.LineDashedMaterial({color:color,transparent:true,opacity:opacity,dashSize:0.014,gapSize:0.009}):
    new THREE.LineBasicMaterial({color:color,transparent:true,opacity:opacity});
  var line=new THREE.Line(geo,mat);
  if(dashed) line.computeLineDistances();
  line.renderOrder=5;
  return line;
}
function cityLabelKey(c){
  var t=tribes[c.tribe];
  var isCap=t&&t.capitalName===c.name;
  var ageIdx=(typeof ageIndexForTech==="function")?ageIndexForTech(c.tech):
    cityStageIndex(c);
  return c.name+"|"+c.tribe+"|"+ageIdx+"|"+Math.round(c.tech/4)+"|"+
    Math.round(Math.log10((c.pop||0)+10)*6)+"|"+(isCap?"cap":"")+"|"+
    (window.MV_LANG||"es");
}
/* Bandera nacional ondeando: patron y colores de la nacion
   (nationFlag, mv-04) recortados en una silueta con onda. */
function drawWavingFlag(g,tribe,fx,fy,fw,fh){
  if(!tribe||typeof nationFlag!=="function") return;
  var fl=nationFlag(tribe),fc=fl.colors;
  g.save();
  g.beginPath();
  g.moveTo(fx,fy);
  g.quadraticCurveTo(fx+fw*0.35,fy-fh*0.14,fx+fw*0.68,fy+fh*0.02);
  g.quadraticCurveTo(fx+fw*0.86,fy+fh*0.10,fx+fw,fy+fh*0.16);
  g.lineTo(fx+fw,fy+fh*0.84);
  g.quadraticCurveTo(fx+fw*0.65,fy+fh*0.72,fx+fw*0.34,fy+fh*0.92);
  g.quadraticCurveTo(fx+fw*0.16,fy+fh*1.02,fx,fy+fh);
  g.closePath();
  g.clip();
  var x=fx-2,y=fy-fh*0.16,w=fw+4,h=fh*1.32;
  if(fl.pattern==="verticales"){
    g.fillStyle=fc[0]; g.fillRect(x,y,w/3,h);
    g.fillStyle=fc[1]; g.fillRect(x+w/3,y,w/3,h);
    g.fillStyle=fc[2]; g.fillRect(x+2*w/3,y,w/3,h);
  }else if(fl.pattern==="cruz"){
    g.fillStyle=fc[0]; g.fillRect(x,y,w,h);
    g.fillStyle=fc[2]; g.fillRect(x+w*0.40,y,w*0.20,h);
    g.fillRect(x,y+h*0.35,w,h*0.30);
    g.fillStyle=fc[1]; g.fillRect(x+w*0.45,y,w*0.10,h);
    g.fillRect(x,y+h*0.425,w,h*0.15);
  }else if(fl.pattern==="diagonal"){
    g.fillStyle=fc[0]; g.fillRect(x,y,w,h);
    g.fillStyle=fc[1]; g.beginPath();
    g.moveTo(x,y+h); g.lineTo(x+w,y); g.lineTo(x+w,y+h);
    g.closePath(); g.fill();
    g.strokeStyle=fc[2]; g.lineWidth=6; g.beginPath();
    g.moveTo(x,y+h); g.lineTo(x+w,y); g.stroke();
  }else if(fl.pattern==="sol"){
    g.fillStyle=fc[0]; g.fillRect(x,y,w,h);
    g.fillStyle=fc[2]; g.beginPath();
    g.arc(x+w/2,y+h/2,fh*0.34,0,7); g.fill();
    g.fillStyle=fc[1]; g.beginPath();
    g.arc(x+w/2,y+h/2,fh*0.17,0,7); g.fill();
  }else if(fl.pattern==="triangulo"){
    g.fillStyle=fc[0]; g.fillRect(x,y,w,h/2);
    g.fillStyle=fc[1]; g.fillRect(x,y+h/2,w,h/2);
    g.fillStyle=fc[2]; g.beginPath();
    g.moveTo(x,y); g.lineTo(x+w*0.45,y+h/2); g.lineTo(x,y+h);
    g.closePath(); g.fill();
  }else{
    g.fillStyle=fc[0]; g.fillRect(x,y,w,h/3);
    g.fillStyle=fc[1]; g.fillRect(x,y+h/3,w,h/3);
    g.fillStyle=fc[2]; g.fillRect(x,y+2*h/3,w,h/3);
  }
  /* Sombra de la onda: que se lea como tela, no como pegatina */
  var grad=g.createLinearGradient(fx,0,fx+fw,0);
  grad.addColorStop(0,"rgba(255,255,255,0.20)");
  grad.addColorStop(0.38,"rgba(0,0,0,0.16)");
  grad.addColorStop(0.68,"rgba(255,255,255,0.14)");
  grad.addColorStop(1,"rgba(0,0,0,0.10)");
  g.fillStyle=grad; g.fillRect(x,y,w,h);
  g.restore();
  g.strokeStyle="rgba(255,255,255,.65)"; g.lineWidth=2.5;
  g.beginPath();
  g.moveTo(fx,fy);
  g.quadraticCurveTo(fx+fw*0.35,fy-fh*0.14,fx+fw*0.68,fy+fh*0.02);
  g.quadraticCurveTo(fx+fw*0.86,fy+fh*0.10,fx+fw,fy+fh*0.16);
  g.lineTo(fx+fw,fy+fh*0.84);
  g.quadraticCurveTo(fx+fw*0.65,fy+fh*0.72,fx+fw*0.34,fy+fh*0.92);
  g.quadraticCurveTo(fx+fw*0.16,fy+fh*1.02,fx,fy+fh);
  g.closePath(); g.stroke();
}
/* Rotulo de ciudad (pedido del dueno, 2026-12-20): encima del
   nombre, clara y visible, la BANDERA de su nacion ondeando en
   su mastil; debajo del nombre, sutil, el nivel de civilizacion
   (edad + puntos de nivel) y la poblacion. */
function drawCityLabel(city){
  var tribe=tribes[city.tribe];
  var canvas=city.labelSprite.userData.canvas;
  var g=canvas.getContext("2d");
  var W=canvas.width,H=canvas.height;
  g.clearRect(0,0,W,H);
  /* Pastilla sutil tras nombre y datos; la bandera va encima */
  var x=26,y=H*0.40,w=W-52,h=H*0.54,r=32;
  g.fillStyle="rgba(6,10,34,0.74)";
  g.strokeStyle=tribe?tribe.color:"#ffffff";
  g.lineWidth=4;
  g.beginPath();
  g.moveTo(x+r,y); g.lineTo(x+w-r,y); g.arcTo(x+w,y,x+w,y+r,r);
  g.lineTo(x+w,y+h-r); g.arcTo(x+w,y+h,x+w-r,y+h,r);
  g.lineTo(x+r,y+h); g.arcTo(x,y+h,x,y+h-r,r);
  g.lineTo(x,y+r); g.arcTo(x,y,x+r,y,r);
  g.closePath(); g.fill(); g.stroke();
  /* Mastil con remate dorado y bandera ondeando sobre el nombre */
  var poleX=W/2-52,poleTop=H*0.045,poleBot=y+10;
  g.strokeStyle="#e8ecf0"; g.lineWidth=5; g.lineCap="round";
  g.beginPath(); g.moveTo(poleX,poleTop); g.lineTo(poleX,poleBot); g.stroke();
  g.fillStyle="#ffd166";
  g.beginPath(); g.arc(poleX,poleTop-2,6,0,7); g.fill();
  drawWavingFlag(g,tribe,poleX+3,poleTop+4,104,H*0.27);
  /* Nombre, claro y centrado (★ si es la capital) */
  var isCap=tribe&&tribe.capitalName===city.name;
  var name=(isCap?"★ ":"")+city.name;
  var nameSize=46;
  g.textAlign="center";
  g.font="800 "+nameSize+"px Outfit, sans-serif";
  while(g.measureText(name).width>w-36&&nameSize>26){
    nameSize-=2;
    g.font="800 "+nameSize+"px Outfit, sans-serif";
  }
  g.shadowColor="rgba(0,0,0,0.55)"; g.shadowBlur=6; g.shadowOffsetY=2;
  g.fillStyle="#ffffff";
  g.fillText(name,W/2,y+h*0.44);
  g.shadowBlur=0; g.shadowOffsetY=0;
  /* Sutil: nivel de civilizacion y poblacion. En la ultima edad
     el rotulo lo dice sin rodeos y en dorado: nivel maximo de
     evolucion (pedido del dueno, 2026-12-20). */
  var age=(typeof ageForTech==="function")?ageForTech(city.tech):null;
  var ageIdx=(typeof ageIndexForTech==="function")?
    ageIndexForTech(city.tech):cityStageIndex(city);
  var ageTotal=(typeof CIVILIZATION_AGES!=="undefined")?
    CIVILIZATION_AGES.length:8;
  var atMax=ageIdx>=ageTotal-1;
  var civText=atMax?
    "★ Nivel máximo de evolución · "+fmt(city.pop)+" hab.":
    (age?age.name:techStage(city.tech))+
    " · nivel "+(ageIdx+1)+"/"+ageTotal+
    " · "+fmt(city.pop)+" hab.";
  if(window.MVLang) civText=window.MVLang.t(civText);
  var subSize=28;
  g.font=(atMax?"800 ":"600 ")+subSize+"px Outfit, sans-serif";
  while(g.measureText(civText).width>w-36&&subSize>19){
    subSize-=1;
    g.font=(atMax?"800 ":"600 ")+subSize+"px Outfit, sans-serif";
  }
  g.fillStyle=atMax?"#ffd166":"#c9d6ff";
  g.fillText(civText,W/2,y+h*0.72);
  /* Puntos de nivel: el ascenso se ve de un vistazo */
  var pipR=4.2,pipGap=17,pipY=y+h*0.88;
  var pipX=W/2-(ageTotal-1)*pipGap/2;
  for(var pi=0;pi<ageTotal;pi++){
    g.beginPath();
    g.arc(pipX+pi*pipGap,pipY,pipR,0,7);
    g.fillStyle=pi<=ageIdx?(tribe?tribe.color:"#ffd166"):
      "rgba(201,214,255,0.28)";
    g.fill();
  }
  city.labelSprite.material.map.needsUpdate=true;
  city.labelKey=cityLabelKey(city);
}
function syncCityLabels(){
  if(!three.ready) return;
  var group=three.labelGroup;
  for(var i=group.children.length-1;i>=0;i--){
    var child=group.children[i];
    if(cities.indexOf(child.userData.city)<0){
      group.remove(child);
      if(child.material.map) child.material.map.dispose();
      child.material.dispose();
    }
  }
  cities.forEach(function(c){
    if(!c.labelSprite||c.labelSprite.parent!==group){
      var canvas=document.createElement("canvas");
      canvas.width=512; canvas.height=216;
      var tex=new THREE.CanvasTexture(canvas);
      tex.encoding=THREE.sRGBEncoding;
      tex.anisotropy=4;
      var sprite=new THREE.Sprite(new THREE.SpriteMaterial({
        map:tex,transparent:true,depthWrite:false,opacity:0.95
      }));
      sprite.renderOrder=11;
      sprite.userData={city:c,canvas:canvas};
      c.labelSprite=sprite;
      c.labelKey="";
      group.add(sprite);
    }
    if(c.labelSprite.userData.canvas.height!==216){
      c.labelSprite.userData.canvas.height=216;
      c.labelKey="";
    }
    if(c.labelKey!==cityLabelKey(c)) drawCityLabel(c);
    var d=dirFromLatLon(c.lat,c.lon);
    var r=surfRadius(c.lat,c.lon)+0.036+cityStageIndex(c)*0.006;
    c.labelSprite.position.set(d[0]*r,d[1]*r,d[2]*r);
    var w=clamp(0.052+Math.sqrt(c.pop)*0.00010+cityStageIndex(c)*0.004,0.052,0.088);
    c.labelSprite.userData.baseW=w;
    c.labelSprite.scale.set(w,w*216/512,1);
  });
}
/* Fronteras dibujadas sobre el terreno: donde cambia la bandera,
   una línea del color de la nación marca el límite, como en un mapa
   político pero pegada a la superficie 3D. */
function updateBorderLines(){
  if(!three.ready||!three.borderLines) return;
  var pos=three.borderLines.geometry.attributes.position;
  var col=three.borderLines.geometry.attributes.color;
  var n=0,maxSeg=26000;
  function pushSeg(lat1,lon1,lat2,lon2,ownerId){
    if(n>=maxSeg) return;
    var rgb=ownerId>=0&&tribes[ownerId]?hexToRgb(tribes[ownerId].color):[255,255,255];
    [[lat1,lon1],[lat2,lon2]].forEach(function(pt,k){
      var d=dirFromLatLon(pt[0],pt[1]);
      var r=surfRadius(pt[0],pt[1])+0.0045;
      pos.setXYZ(n*2+k,d[0]*r,d[1]*r,d[2]*r);
      col.setXYZ(n*2+k,Math.min(1,rgb[0]/255*1.25+0.12),
        Math.min(1,rgb[1]/255*1.25+0.12),Math.min(1,rgb[2]/255*1.25+0.12));
    });
    n++;
  }
  for(var y=1;y<GH-1;y++){
    var lat=cellLat(y);
    for(var x=0;x<GW;x++){
      var i=y*GW+x, o=owner[i];
      if(o<0||height[i]<=seaLevel) continue;
      var right=idx(x+1,y), down=idx(x,y+1);
      if(owner[right]!==o){
        /* Limite terrestre con otro pais o costa del territorio */
        pushSeg(lat,cellLon(x),lat,cellLon((x+1)%GW),o);
      }
      if(owner[down]!==o){
        pushSeg(lat,cellLon(x),cellLat(y+1),cellLon(x),o);
      }
    }
  }
  three.borderLines.geometry.setDrawRange(0,n*2);
  pos.needsUpdate=true;
  col.needsUpdate=true;
}
/* ============================================================
   FASE 1 · Arquitectura procedural
   FASE 2 · Ciudades con logica e identidad
   FASE 4 · Zoom inteligente (LOD adaptativo por sectores)
   ------------------------------------------------------------
   Estilo elegido (el dueño, 2026-12-20): caricaturesco propio tipo
   diorama low-poly para las casas por edades —cuerpos rechonchos,
   tejados grandes con alero, cumbrera y buhardilla, puertas y
   ventanas grandes con marco grueso y colores saturados por edad
   (CARTOON_HOUSE)— recreado a nuestro modo, sin copiar el modelo
   de referencia ni ningún otro. Todo se genera aqui, determinista
   desde la semilla de cada ciudad, y se dibuja con InstancedMesh
   (una llamada de dibujo por tipo de pieza, mv-06): el estilo no
   añade ni una llamada de dibujo, solo reparte mejor las piezas.
   De cerca, lotes seleccionados usan piezas de modelos open
   source CC0 de Kenney por edad (mv-20): seleccionadas,
   optimizadas y coherentes, no cada edificio un modelo caro.
   Si un modelo no carga, el edificio procedural ocupa su sitio.

   Como se reparte el detalle (Fase 4), por distancia real de la
   camara a cada ciudad y con presupuesto segun calidad:
     detalle -1 sector descargado (tras el planeta: ni una instancia)
     detalle 0  mancha urbana + silueta (desde el espacio)
     detalle 1  edificios simplificados (continental)
     detalle 2  fachadas con ventanas y techos (regional)
     detalle 3  balcones, terrazas, toldos, farolas (local)
     detalle 4  geometria fina y personajes (entre las calles)
   Los sectores lejanos o tras el horizonte se descargan: no se
   emiten sus instancias. Al acercar el zoom se cargan solos
   (maybeRebuildSettlementsForLOD, llamado desde updateLOD).
   ============================================================ */

/* ---------- Fase 1: plantillas base de edificios ----------
   24 modelos base bien definidos; cada edificio es una plantilla
   con parametros propios (pisos, ancho, techo, material, balcon,
   terraza, chimenea, anexo, vejez y dano) derivados por hash de
   la semilla de la ciudad y del lote: estable entre redibujos. */
var ARCH_TEMPLATES=[
  /* Bronce y agricultura */
  {name:"casa de madera",style:"bronce",zone:"residencial",mat:"wood",roof:"prisma",floors:[1,2],w:[0.0072,0.0096],balcony:0.15,terrace:0,chimney:0.55,annex:0.30},
  {name:"casa de adobe",style:"bronce",zone:"residencial",mat:"adobe",roof:"terraza",floors:[1,2],w:[0.0074,0.0100],balcony:0.25,terrace:0.55,chimney:0.25,annex:0.35},
  {name:"granero",style:"bronce",zone:"industrial",mat:"wood",roof:"prisma",floors:[1,1],w:[0.0095,0.0125],balcony:0,terrace:0,chimney:0.10,annex:0.45},
  {name:"taller artesano",style:"bronce",zone:"comercial",mat:"wood",roof:"prisma",floors:[1,2],w:[0.0078,0.0102],balcony:0.10,terrace:0,chimney:0.65,annex:0.30},
  {name:"posada",style:"bronce",zone:"comercial",mat:"adobe",roof:"prisma",floors:[2,3],w:[0.0086,0.0110],balcony:0.45,terrace:0.20,chimney:0.40,annex:0.25},
  {name:"casa de patio",style:"bronce",zone:"residencial",mat:"adobe",roof:"plano",floors:[1,2],w:[0.0082,0.0106],balcony:0.20,terrace:0.65,chimney:0.20,annex:0.40},
  /* Medieval */
  {name:"casa entramada",style:"medieval",zone:"residencial",mat:"timber",roof:"prisma",floors:[2,3],w:[0.0074,0.0094],balcony:0.30,terrace:0,chimney:0.60,annex:0.20},
  {name:"casa de piedra",style:"medieval",zone:"residencial",mat:"stone",roof:"prisma",floors:[2,3],w:[0.0076,0.0098],balcony:0.20,terrace:0,chimney:0.55,annex:0.25},
  {name:"torreon",style:"medieval",zone:"admin",mat:"stone",roof:"aguja",floors:[3,5],w:[0.0058,0.0072],balcony:0.10,terrace:0,chimney:0.15,annex:0.10},
  {name:"templo de piedra",style:"medieval",zone:"admin",mat:"stone",roof:"cupula",floors:[2,3],w:[0.0092,0.0116],balcony:0,terrace:0,chimney:0,annex:0.15},
  {name:"mercado cubierto",style:"medieval",zone:"comercial",mat:"timber",roof:"prisma",floors:[1,2],w:[0.0094,0.0120],balcony:0.15,terrace:0,chimney:0.30,annex:0.35},
  {name:"fragua",style:"medieval",zone:"industrial",mat:"stone",roof:"prisma",floors:[1,2],w:[0.0084,0.0108],balcony:0,terrace:0,chimney:0.95,annex:0.40},
  /* Moderno */
  {name:"bloque residencial",style:"moderno",zone:"residencial",mat:"modern",roof:"plano",floors:[3,6],w:[0.0080,0.0104],balcony:0.75,terrace:0.25,chimney:0.05,annex:0.10},
  {name:"apartamentos",style:"moderno",zone:"residencial",mat:"modern",roof:"terraza",floors:[2,4],w:[0.0078,0.0100],balcony:0.85,terrace:0.45,chimney:0.05,annex:0.15},
  {name:"oficinas",style:"moderno",zone:"comercial",mat:"glass",roof:"plano",floors:[4,8],w:[0.0082,0.0106],balcony:0.10,terrace:0.30,chimney:0,annex:0.10},
  {name:"centro comercial",style:"moderno",zone:"comercial",mat:"modern",roof:"plano",floors:[1,3],w:[0.0100,0.0130],balcony:0.05,terrace:0.20,chimney:0,annex:0.30},
  {name:"nave industrial",style:"moderno",zone:"industrial",mat:"modern",roof:"plano",floors:[1,2],w:[0.0104,0.0136],balcony:0,terrace:0,chimney:0.80,annex:0.45},
  {name:"edificio civico",style:"moderno",zone:"admin",mat:"modern",roof:"cupula",floors:[2,4],w:[0.0094,0.0118],balcony:0.20,terrace:0.20,chimney:0,annex:0.20},
  {name:"rascacielos",style:"moderno",zone:"comercial",mat:"glass",roof:"plano",floors:[8,15],w:[0.0078,0.0098],balcony:0.05,terrace:0.35,chimney:0,annex:0.05},
  /* Industrial: ladrillo, vapor y produccion masiva */
  {name:"vivienda obrera",style:"industrial",zone:"residencial",mat:"brick",roof:"prisma",floors:[2,4],w:[0.0078,0.0098],balcony:0.25,terrace:0,chimney:0.70,annex:0.15},
  {name:"fabrica de ladrillo",style:"industrial",zone:"industrial",mat:"brick",roof:"prisma",floors:[2,3],w:[0.0102,0.0132],balcony:0,terrace:0,chimney:1,annex:0.45},
  {name:"almacen ferroviario",style:"industrial",zone:"industrial",mat:"brick",roof:"plano",floors:[1,2],w:[0.0106,0.0138],balcony:0,terrace:0,chimney:0.35,annex:0.50},
  {name:"mercado de hierro",style:"industrial",zone:"comercial",mat:"brick",roof:"cupula",floors:[1,2],w:[0.0096,0.0122],balcony:0.10,terrace:0,chimney:0.25,annex:0.30},
  {name:"tienda industrial",style:"industrial",zone:"comercial",mat:"brick",roof:"plano",floors:[2,3],w:[0.0082,0.0104],balcony:0.30,terrace:0,chimney:0.55,annex:0.20},
  {name:"ayuntamiento industrial",style:"industrial",zone:"admin",mat:"stone",roof:"aguja",floors:[3,4],w:[0.0090,0.0112],balcony:0.15,terrace:0,chimney:0.30,annex:0.15},
  /* Digital: cristal conectado, datos y automatizacion */
  {name:"torre conectada",style:"digital",zone:"residencial",mat:"data",roof:"terraza",floors:[5,9],w:[0.0078,0.0098],balcony:0.45,terrace:0.40,chimney:0,annex:0.08},
  {name:"centro de datos",style:"digital",zone:"industrial",mat:"data",roof:"plano",floors:[2,4],w:[0.0102,0.0132],balcony:0,terrace:0.25,chimney:0,annex:0.35},
  {name:"laboratorio robotico",style:"digital",zone:"industrial",mat:"glass",roof:"cupula",floors:[2,4],w:[0.0094,0.0118],balcony:0.10,terrace:0.30,chimney:0,annex:0.30},
  {name:"torre de red",style:"digital",zone:"comercial",mat:"data",roof:"aguja",floors:[8,14],w:[0.0078,0.0098],balcony:0.05,terrace:0.35,chimney:0,annex:0.05},
  {name:"nodo civico digital",style:"digital",zone:"admin",mat:"data",roof:"cupula",floors:[3,6],w:[0.0092,0.0116],balcony:0.15,terrace:0.30,chimney:0,annex:0.20},
  /* Espacial: hangares, habitats y plataformas */
  {name:"habitat cupula",style:"espacial",zone:"residencial",mat:"future",roof:"cupula",floors:[2,4],w:[0.0090,0.0114],balcony:0.30,terrace:0.30,chimney:0,annex:0.20},
  {name:"torre orbital",style:"espacial",zone:"comercial",mat:"future",roof:"aguja",floors:[8,13],w:[0.0078,0.0098],balcony:0.10,terrace:0.40,chimney:0,annex:0.05},
  {name:"hangar espacial",style:"espacial",zone:"industrial",mat:"future",roof:"plano",floors:[1,3],w:[0.0106,0.0138],balcony:0,terrace:0,chimney:0.20,annex:0.45},
  {name:"centro de mando",style:"espacial",zone:"admin",mat:"future",roof:"cupula",floors:[3,6],w:[0.0092,0.0116],balcony:0.15,terrace:0.35,chimney:0,annex:0.25},
  /* Futurista Tipo III-IV */
  {name:"torre residencial",style:"futurista",zone:"residencial",mat:"future",roof:"terraza",floors:[5,9],w:[0.0078,0.0098],balcony:0.65,terrace:0.55,chimney:0,annex:0.10},
  {name:"megatorre",style:"futurista",zone:"comercial",mat:"future",roof:"aguja",floors:[10,17],w:[0.0080,0.0100],balcony:0.10,terrace:0.40,chimney:0,annex:0.05},
  {name:"cupula habitat",style:"futurista",zone:"residencial",mat:"future",roof:"cupula",floors:[2,4],w:[0.0090,0.0114],balcony:0.30,terrace:0.30,chimney:0,annex:0.20},
  {name:"centro tecnologico",style:"futurista",zone:"admin",mat:"future",roof:"cupula",floors:[3,6],w:[0.0092,0.0116],balcony:0.15,terrace:0.35,chimney:0,annex:0.25},
  {name:"hangar orbital",style:"futurista",zone:"industrial",mat:"future",roof:"plano",floors:[1,3],w:[0.0106,0.0138],balcony:0,terrace:0,chimney:0.35,annex:0.45}
];
var ARCH_MAT_PART={wood:"houseWood",adobe:"houseAdobe",timber:"houseTimber",
  stone:"houseStone",modern:"houseModern",glass:"skyscraper",future:"houseFuture",
  brick:"houseBrick",data:"houseData"};
/* ---------- Estilo caricaturesco propio por edad ----------
   Diorama low-poly nuestro: paredes pastel saturadas, tejados de
   color marcado que se leen desde el cielo y remates (alero,
   cumbrera, buhardilla, chimenea rechoncha) de un tercer color.
   Cada edad tiene su paleta y su silueta: paja y piel en Piedra,
   terracota y turquesa en Bronce, tejado empinado de cuento en
   Medieval, ladrillo y pizarra en Industrial, casitas de colores
   con tejado en Moderna y cúpulas/capsulas de color en Digital,
   Espacial y Futurista. La identidad de la ciudad sigue mandando
   en el matiz (desierto cálido, costa blanca, frío empinado). */
var CARTOON_HOUSE={
  piedra:{walls:["#f2d8a8","#eebd8a","#f6e3b8","#e8b07e"],
    roofs:["#e09a3c","#c96f4a","#8a9a4d","#b85c38"],
    trims:["#8a5a34","#6e4a2c","#a8743c"]},
  bronce:{walls:["#f7e8c4","#f6cfa8","#cfe8c8","#c4e2ee","#f2d8b8"],
    roofs:["#d95f38","#2e9e94","#e8a83c","#9a5aa8","#c94a4a"],
    trims:["#8a5a34","#2e7a78","#b85c38"]},
  medieval:{walls:["#f7ecd2","#f6dfae","#f2c8c0","#cfe8d2","#f2e2bc"],
    roofs:["#c93b4a","#2e8a94","#3a5aa8","#8a4a9a","#e07a2e"],
    trims:["#5a3a22","#7a4a2c","#3a5a6a"]},
  industrial:{walls:["#e8a87e","#f2ddba","#c8d8b8","#eebd9a","#d8c8ae"],
    roofs:["#3a5a7a","#8a3a4a","#2e7a72","#4a4a68","#b85438"],
    trims:["#6e3a2c","#3a4a5a","#8a5a34"]},
  moderno:{walls:["#fdf6e8","#ffc8b0","#b0e8e0","#ffe8a0","#dcccf2","#c4e2f2"],
    roofs:["#f26a4a","#2eb8a8","#3a8ad9","#f2b83c","#e86a9a"],
    trims:["#ffffff","#2e7a78","#c94a3a"]},
  digital:{walls:["#d8f2fa","#e2dcfa","#c8f2dc","#fdf6e8","#c4e2f2"],
    roofs:["#2ec8d9","#8a6ae8","#f26a8a","#2ee6b8","#3a8ad9"],
    trims:["#7fe8d8","#ffffff","#8a6ae8"]},
  espacial:{walls:["#fdf6e8","#ffd8b8","#c8f2dc","#c4e2f2","#f2d8e8"],
    roofs:["#2eb8a8","#f26a4a","#8a6ae8","#3a8ad9","#f2b83c"],
    trims:["#bfe6ff","#ffffff","#2e7a78"]},
  futurista:{walls:["#f2ecfa","#dcccf2","#c8f2dc","#ffd8e2","#d8f2fa"],
    roofs:["#2ee6b8","#2ec8d9","#9a6ae8","#f26a9a","#ffd166"],
    trims:["#7fe8d8","#ffffff","#9a6ae8"]}
};
function cartoonPalette(style){ return CARTOON_HOUSE[style]||CARTOON_HOUSE.moderno; }
function archStylesForStage(stage,centerF,tech){
  /* La edad manda en la arquitectura (mv-20): Piedra <12, Bronce
     12, Medieval 36, Industrial 66, Moderna 76, Digital 85,
     Espacial 93, Futurista 97. El centro estrena la edad y las
     afueras conservan un tiempo el casco de la edad anterior;
     ningun estilo futuro aparece antes de su edad, ni siquiera
     copiando tecnologia ajena: la puerta de edad lo frena. */
  var t=tech===undefined?[0,18,42,66,82,96][stage]||0:tech;
  if(t<12) return ["piedra"];
  if(t<36) return ["bronce"];
  if(t<66) return centerF>0.45?["medieval"]:["medieval","bronce"];
  if(t<76) return centerF>0.45?["industrial"]:["industrial","medieval"];
  if(t<85) return centerF>0.45?["moderno"]:["moderno","industrial"];
  if(t<93) return centerF>0.45?["digital"]:["digital","moderno"];
  if(t<97) return centerF>0.45?["espacial"]:["espacial","digital"];
  return centerF>0.35?["futurista"]:["futurista","espacial"];
}
function archTemplateFor(stage,zone,centerF,h,tech){
  var styles=archStylesForStage(stage,centerF,tech);
  var pool=ARCH_TEMPLATES.filter(function(t){
    return styles.indexOf(t.style)>=0&&t.zone===zone;
  });
  if(!pool.length) pool=ARCH_TEMPLATES.filter(function(t){
    return styles.indexOf(t.style)>=0&&t.zone==="residencial";
  });
  /* El primer estilo de la lista manda: el segundo es el casco viejo
     o el barrio nuevo que todavia convive con el. */
  var main=pool.filter(function(t){ return t.style===styles[0]; });
  var pick=(main.length&&h<0.72)?main:pool;
  return pick[Math.floor(h*7.31)%pick.length]||pool[0];
}

/* ---------- Fase 2: identidad de cada ciudad ----------
   Una ciudad costera no se parece a una de montana: la geografia,
   el clima, los recursos y la cultura de su nacion fijan paleta,
   techos, trazado de calles y densidad. Se calcula una vez y se
   cachea; solo se rehace si cambia su especializacion o su clima. */
var CITY_IDENTITIES={
  costera:{label:"costera",pattern:"abanico",spacing:1.12,
    walls:["#f2ead8","#e8d9bc","#d9e4e2","#e6c9a8"],roofs:["#a8542f","#2e7a78","#8a5a3d","#5a6472"],tree:"#2e9e57"},
  montanosa:{label:"de montana",pattern:"terrazas",spacing:1.10,
    walls:["#cbbfa8","#b8ab98","#a89a86","#d8cdb8"],roofs:["#4a4238","#6e3b2c","#39424e","#7a4a34"],tree:"#1e7a46"},
  desertica:{label:"desertica",pattern:"reticula",spacing:1.00,
    walls:["#e8d5ae","#dfc294","#e3d3b4","#d9b98a"],roofs:["#c9a86e","#b8905a","#a87c4e","#8a6a48"],tree:"#7a9e4d"},
  fria:{label:"fria",pattern:"organico",spacing:1.04,
    walls:["#d8d2c4","#c4b49a","#e2dccf","#b09a7e"],roofs:["#5a3d2c","#39424e","#6e3b2c","#2e3d4a"],tree:"#2a6b4a"},
  selvatica:{label:"selvatica",pattern:"organico",spacing:1.02,
    walls:["#e0d0ae","#cbb086","#d9c9a3","#b89a6e"],roofs:["#6e4a2c","#3d6b3a","#8a5a3d","#4a5a3a"],tree:"#177a44"},
  agricola:{label:"agricola",pattern:"reticula",spacing:1.00,
    walls:["#f0e2c4","#e6d3ac","#eadfc6","#dcc49a"],roofs:["#a8542f","#8a5a3d","#96502e","#6e7a4a"],tree:"#3f9e4d"},
  minera:{label:"minera",pattern:"terrazas",spacing:1.06,
    walls:["#c9bda9","#b3a58f","#a89a86","#d3c6ae"],roofs:["#5a4a3c","#7a3a2c","#46505e","#6e3b2c"],tree:"#2e8f47"},
  artesana:{label:"artesana",pattern:"reticula",spacing:1.06,
    walls:["#f0e6d2","#e8d9bc","#dfe4da","#ecd9c4"],roofs:["#96502e","#7a4a34","#2e7a78","#5a6472"],tree:"#2e9e57"}
};
function cityIdentity(c){
  var temp=localTempAt(c.lat,c.lon);
  var coast=(typeof ensureCityCoast==="function")?ensureCityCoast(c):null;
  var key=c.spec+"|"+(c.coastal?1:0)+"|"+(coast?coast.kind:"")+"|"+Math.round(temp/7);
  if(c._identity&&c._identityKey===key) return c._identity;
  var land=0,water=0,elevSum=0,elevMax=0,vegSum=0,sandSum=0,moistSum=0;
  brushCells(c.lat,c.lon,0.14,function(i){
    if(!isLand(i)){ water++; return; }
    land++;
    var e=height[i]-seaLevel;
    elevSum+=e; if(e>elevMax)elevMax=e;
    vegSum+=veg[i]; sandSum+=cellSand[i]; moistSum+=moist[i];
  });
  var n=Math.max(1,land);
  var kind;
  if(elevMax>0.34||elevSum/n>0.20) kind="montanosa";
  else if(sandSum/n>0.42&&temp>19) kind="desertica";
  else if(temp<6) kind="fria";
  else if(c.coastal) kind="costera";
  else if(vegSum/n>0.52&&temp>20&&moistSum/n>0.48) kind="selvatica";
  else if(c.spec==="minera") kind="minera";
  else if(c.spec==="agrícola") kind="agricola";
  else kind="artesana";
  var base=CITY_IDENTITIES[kind];
  var tribe=tribes[c.tribe];
  var culture=tribe&&tribe.culture?tribe.culture:{trade:0.5,cooperation:0.5,aggression:0.5,wisdom:0.5};
  var identity={
    kind:kind,label:base.label,pattern:base.pattern,spacing:base.spacing,
    walls:base.walls,roofs:base.roofs,tree:base.tree,temp:temp,
    /* La cultura tiñe la ciudad: comerciantes = mas comercio y
       toldos; cooperativos = mas parques; sabios = cupulas y
       agujas; agresivos = torres y muralla mas presente. */
    trade:culture.trade,cooperation:culture.cooperation,
    aggression:culture.aggression,wisdom:culture.wisdom,coast:coast
  };
  c._identity=identity; c._identityKey=key;
  return identity;
}
function cityStyleLabel(c){
  var stage=cityStageIndex(c);
  var age=(typeof ageForTech==="function")?ageForTech(c.tech):null;
  if(age) return age.name.toLowerCase()+" · "+age.settlement;
  return ["campamento","aldea","pueblo medieval","ciudad industrial","gran ciudad","metrópoli espacial"][stage];
}

/* ---------- Fase 2: manzanas y barrios ----------
   Los lotes viven en una reticula local estable (gx,gy): al crecer
   la poblacion se construyen mas lotes desde el centro hacia fuera
   y ningun edificio cambia de sitio ni de aspecto. La zona de cada
   lote sale de su radio y su sector: centro administrativo,
   comercio junto a las avenidas, industria en un sector de las
   afueras, parques repartidos y barrios residenciales. */
/* Colores de zona del territorio urbano. Son los mismos en el
   planeta, la leyenda de Naciones y el inspector: violeta civica,
   celeste comercio, amarillo vivienda, naranja industria y verde
   parques. La franja exterior palida es suelo en expansion. */
var CITY_ZONE_META={
  admin:{label:"Centro cívico",color:"#a78bfa"},
  comercial:{label:"Comercio",color:"#38bdf8"},
  residencial:{label:"Vivienda",color:"#facc15"},
  industrial:{label:"Industria",color:"#fb923c"},
  parque:{label:"Parques",color:"#4ade80"}
};
function cityZoneAt(c,lx,lz,identity){
  var territory=cityTerritoryRadius(c);
  var dist=Math.hypot(lx,lz), f=dist/Math.max(0.001,territory);
  var ang=Math.atan2(lz,lx);
  var stage=cityStageIndex(c);
  var tribe=tribes[c.tribe];
  var culture=identity||(tribe&&tribe.culture)||{};
  var trade=culture.trade===undefined?0.5:culture.trade;
  var cooperation=culture.cooperation===undefined?0.5:culture.cooperation;
  var wisdom=culture.wisdom===undefined?0.5:culture.wisdom;
  var gx=Math.round(lx/0.0085), gy=Math.round(lz/0.0085);
  var h=hash2(c.seed*0.0173+gx*13.73,gy*7.91+gx*0.37);
  /* Ciudad costera: el frente al mar es paseo y comercio, la
     industria va al lado del puerto y la vivienda tierra adentro.
     lz>0 mira al mar porque el trazado se orienta con el indice
     costero (ensureCityCoast). */
  var coast=identity&&identity.coast;
  if(coast&&coast.coastal&&coast.shoreDist){
    var shoreF=lz/Math.max(0.02,coast.shoreDist);
    var portSide=cityHash(c,517,9)<0.5?-1:1;
    if(f>=0.20){
      if(shoreF>0.70) return h<0.52?"parque":"comercial";
      if(stage>=2&&lx*portSide>territory*0.30&&shoreF>0.18&&h<0.78)
        return "industrial";
      if(shoreF>0.36&&h<0.42+trade*0.36) return "comercial";
      if(shoreF<-0.55&&h<0.10+cooperation*0.08) return "parque";
    }
  }
  var industrialAng=cityHash(c,991,7)*Math.PI*2;
  var industrialSector=Math.abs(lonDiff(ang,industrialAng));
  if(f<0.20) return h<0.68+wisdom*0.18?"admin":"comercial";
  if(stage>=2&&f<0.38&&h<0.30+wisdom*0.22) return "admin";
  if(stage>=3&&f>0.56&&industrialSector<0.64) return "industrial";
  if(stage>=1&&f>0.72&&industrialSector<0.52&&h<0.72) return "industrial";
  if(f>0.24&&h<0.075+cooperation*0.10) return "parque";
  var avenue=Math.abs(lx)<0.0085||Math.abs(lz)<0.0085;
  if(avenue&&h<0.42+trade*0.45) return "comercial";
  if(f<0.42&&h<0.36+trade*0.38) return "comercial";
  if(stage>=3&&f>0.84&&h>0.88) return "industrial";
  return "residencial";
}
function cityLocalPoint(c,lat,lon){
  var north=lat-c.lat;
  var east=lonDiff(lon,c.lon)*Math.cos(c.lat);
  var lx=north*Math.sin(c.orientation)-east*Math.cos(c.orientation);
  var lz=north*Math.cos(c.orientation)+east*Math.sin(c.orientation);
  return {lx:lx,lz:lz,dist:Math.hypot(lx,lz)};
}
function desiredCityLots(c){
  var stage=cityStageIndex(c);
  var territoryLevel=typeof cityTerritoryState==="function"?cityTerritoryState(c).level:1;
  var territory=typeof cityTerritoryRadius==="function"?cityTerritoryRadius(c):0.030;
  /* Menos edificios y mas suelo entre ellos: la ciudad crece
     hacia fuera (territorio por niveles), no apiñando manzanas.
     El suelo reclamado manda lotes: cada anillo de expansion trae
     sus barrios, para que el radio nuevo no quede vacio. */
  var count=Math.round(7+Math.sqrt(Math.max(0,c.pop))/3.8+c.tech*0.42+
    Math.max(0,territoryLevel-1)*8+
    Math.max(0,territory-0.030)*520);
  if(c.coastal) count=Math.round(count*1.15); /* se estira por la costa */
  if(stage===0) return clamp(count,7,28);
  if(stage===1) return clamp(count,9,64);
  return clamp(count,11,168);
}
function lotSpacing(stage,R,identity){
  /* Manzana con aire: la separacion manda sobre la cantidad.
     Antes el edificio era mas ancho que su lote y todo se veia
     apiñado; ahora la huella cabe con calle y jardin alrededor. */
  var spacing=(stage>=3?0.0138:0.0148)*identity.spacing;
  return Math.min(spacing,Math.max(0.0086,R/3.8));
}
function urbanLots(c,stage,R,identity){
  var spacing=lotSpacing(stage,R,identity);
  var coast=identity.coast;
  var isCoastal=!!(coast&&coast.coastal);
  /* Anti-apinamiento costero: la mancha urbana se estira a lo
     largo de la orilla (lx x1.42), se retira del agua (centro
     tierra adentro) y las manzanas respiran con mas separacion.
     Ningun lote nace en el mar ni se comprime hacia el centro. */
  var stretchX=isCoastal?1.42:1;
  var range=Math.ceil(R*1.06*stretchX/spacing);
  var plazaR=stage>=2?0.0125:0.0090;
  var jitter=stage<2?0.0032:identity.pattern==="organico"?0.0028:
    isCoastal?0.0011:0.0016;
  /* La variacion organica escala con la manzana: en una ciudad
     joven y pequena no puede empujar dos casas una contra otra. */
  jitter=Math.min(jitter,spacing*(stage<1?0.10:0.07));
  var lots=[];
  for(var gx=-range;gx<=range;gx++) for(var gy=-range;gy<=range;gy++){
    var seed=(gx+24)*49+(gy+24);
    var lx=(gx*spacing+(cityHash(c,seed,21)-0.5)*2*jitter)*stretchX;
    var lz=gy*spacing+(cityHash(c,seed,22)-0.5)*2*jitter;
    if(isCoastal) lz=lz*0.94-R*0.17;
    var dist=Math.hypot(lx/stretchX,lz+(isCoastal?R*0.17:0));
    if(dist>R*1.02||dist<plazaR) continue;
    if(isCoastal&&coast.shoreDist&&lz>coast.shoreDist-0.007) continue;
    var lotPoint=offsetLatLon(c.lat,c.lon,c.orientation,lx,lz);
    if(!isLand(cellAt(lotPoint.lat,lotPoint.lon))) continue;
    /* Las avenidas principales quedan libres de edificios */
    if(stage>=2&&(Math.abs(lx)<0.0038||Math.abs(lz)<0.0038)) continue;
    if(stage>=5&&Math.abs(Math.abs(lx)-Math.abs(lz))<0.0038&&dist>R*0.3) continue;
    /* Lotes vacios repartidos: patios, huertos y respiro urbano.
       El centro se construye; las afueras respiran mas. */
    var distF=dist/Math.max(0.001,R);
    if(distF>0.30&&cityHash(c,seed,26)<0.04+distF*0.08) continue;
    var ang=Math.atan2(lz,lx);
    /* Misma zonificacion que pinta el suelo: el edificio nace en
       la zona de su color y la expansion ya viene planificada. */
    var zone=cityZoneAt(c,lx,lz,identity);
    var heading;
    if(stage===0||(stage===1&&cityHash(c,seed,27)<0.45))
      heading=cityHash(c,seed,24)*Math.PI*2;
    else if(Math.abs(lx)>Math.abs(lz)) heading=c.orientation+(lx>0?Math.PI/2:-Math.PI/2);
    else heading=c.orientation+(lz>0?Math.PI:0);
    lots.push({lx:lx,lz:lz,dist:dist,ang:ang,zone:zone,seed:seed,spacing:spacing,
      heading:heading,centerF:1-clamp(dist/R,0,1),
      sortKey:dist+cityHash(c,seed,25)*0.006});
  }
  lots.sort(function(a,b){ return a.sortKey-b.sortKey; });
  return lots;
}

/* ---------- Territorio urbano visible por zonas ----------
   Mosaico instanciado sobre el suelo, recortado por la costa y por
   la ciudad mas cercana cuando dos territorios se tocan. De lejos
   las celdas son grandes; de cerca se afina el mapa sin gastar una
   llamada de dibujo por barrio. */
function emitCityTerritory(parts,c,identity,tribeColor,detail){
  if(!bordersVisible||detail<0||!parts.zonePatch||!parts.zoneBorder) return;
  var frame=_frame;
  var state=cityTerritoryState(c);
  var T=state.radius;
  var tier=effectiveTier();
  var spacing=[0.023,0.018,0.0145,0.012,0.0108][detail]*
    [1.32,1.16,1,0.92][tier];
  var range=Math.ceil(T/spacing);
  function belongsHere(p){
    var own=angDist(p.lat,p.lon,c.lat,c.lon);
    for(var i=0;i<cities.length;i++){
      var other=cities[i];
      if(other!==c&&angDist(p.lat,p.lon,other.lat,other.lon)<own-0.0035)
        return false;
    }
    return true;
  }
  for(var gx=-range;gx<=range;gx++) for(var gy=-range;gy<=range;gy++){
    var lx=gx*spacing,lz=gy*spacing;
    var dist=Math.hypot(lx,lz);
    if(dist>T-spacing*0.16) continue;
    var p=offsetLatLon(c.lat,c.lon,c.orientation,lx,lz);
    if(!isLand(cellAt(p.lat,p.lon))||!belongsHere(p)) continue;
    var frontier=dist>T*0.84;
    var h=hash2(c.seed*0.031+gx*17.13,gy*9.71+gx*0.43);
    if(frontier&&state.expanding&&h<0.30) continue;
    var zone=cityZoneAt(c,lx,lz,identity);
    var meta=CITY_ZONE_META[zone]||CITY_ZONE_META.residencial;
    var color=frontier?
      mixColor(meta.color,"#ffffff",state.expanding?0.48:0.28):
      shadeColor(meta.color,0.96);
    setFrame(frame,p.lat,p.lon,c.orientation,0.00062,1);
    addPart(parts.zonePatch,frame,0,0,0,spacing*0.94,spacing*0.94,1,
      color,-Math.PI/2,0,0);
  }
  /* Borde del territorio: continuo si esta asentado, punteado si
     la ciudad todavia esta empujando su frontera urbana. */
  var segs=detail>=3?64:detail>=1?48:36;
  var segLen=Math.PI*2*T/segs*1.04;
  var thickness=detail>=2?0.0017:0.0022;
  for(var s=0;s<segs;s++){
    if(state.expanding&&s%4===3) continue;
    var a=(s+0.5)/segs*Math.PI*2;
    var bp=offsetLatLon(c.lat,c.lon,c.orientation,Math.cos(a)*T,Math.sin(a)*T);
    if(!isLand(cellAt(bp.lat,bp.lon))||!belongsHere(bp)) continue;
    setFrame(frame,bp.lat,bp.lon,c.orientation+a,0.00088,1);
    addPart(parts.zoneBorder,frame,0,0,0,thickness,segLen,1,
      shadeColor(tribeColor,1.08),-Math.PI/2,0,0);
  }
}

/* ---------- Fase 2: calles con logica ----------
   Avenidas principales segun el trazado de la identidad, anillos,
   calles secundarias entre manzanas y farolas. De lejos (detalle
   1) solo quedan avenidas y anillo: la mancha urbana se lee igual
   sin gastar instancias. */
function streetLocal(parts,c,x1,z1,x2,z2,width,paved,lift){
  var a=offsetLatLon(c.lat,c.lon,c.orientation,x1,z1);
  var b=offsetLatLon(c.lat,c.lon,c.orientation,x2,z2);
  var midLat=(a.lat+b.lat)/2,midLon=a.lon+lonDiff(b.lon,a.lon)/2;
  if(!isLand(cellAt(midLat,wrapLon(midLon)))) return;
  addRoadSegment(parts,a.lat,a.lon,b.lat,b.lon,width,paved,lift||0.0006);
}
function streetLine(parts,c,x1,z1,x2,z2,width,paved,step){
  var len=Math.hypot(x2-x1,z2-z1);
  var segs=Math.max(1,Math.round(len/(step||0.011)));
  for(var s=0;s<segs;s++){
    var t0=s/segs,t1=(s+1)/segs;
    streetLocal(parts,c,lerp(x1,x2,t0),lerp(z1,z2,t0),
      lerp(x1,x2,t1),lerp(z1,z2,t1),width,paved);
  }
}
function streetRing(parts,c,radius,width,paved,segs,lamps,identity){
  var prev=null;
  for(var s=0;s<=segs;s++){
    var a=s/segs*Math.PI*2;
    var p=offsetLatLon(c.lat,c.lon,c.orientation,Math.cos(a)*radius,Math.sin(a)*radius);
    if(prev&&isLand(cellAt((prev.lat+p.lat)/2,prev.lon+lonDiff(p.lon,prev.lon)/2))){
      addRoadSegment(parts,prev.lat,prev.lon,p.lat,p.lon,width,paved,0.0006);
      if(lamps&&s%4===0&&isLand(cellAt(p.lat,p.lon))){
        setFrame(_frame,p.lat,p.lon,c.orientation+a,0,1);
        addPart(parts.column,_frame,0.0032,0.0041,0,0.00055,0.0082,0.00055,shadeColor("#39424e",1));
        addPart(parts.lightBall,_frame,0.0032,0.0086,0,0.0015,0.0015,0.0015,"#ffe9a8");
      }
    }
    prev=p;
  }
}
function addCityStreets(parts,c,stage,R,identity,detail){
  var frame=_frame;
  if(stage>=2&&detail>=2){
    setFrame(frame,c.lat,c.lon,c.orientation,0.00055,1);
    addPart(parts.plaza,frame,0,0,0,R*0.42,R*0.42,1,[1,1,1],-Math.PI/2,0,0);
  }
  if(stage<1||detail<1) return;
  var paved=c.tech>=55;
  var avenueW=paved?ROAD_W.avenue:ROAD_W.avenueDirt;
  /* Las avenidas ya llegan a la franja de expansion: primero se
     abre el territorio por zonas y despues se llena de barrios. */
  var territoryR=cityTerritoryRadius(c);
  var avenueR=Math.max(R*1.04,territoryR*0.96);
  var pattern=stage>=5?"radial":identity.pattern;
  var lamps=detail>=3&&stage>=2;
  if(pattern==="reticula"){
    streetLine(parts,c,-avenueR,0,avenueR,0,avenueW,paved);
    streetLine(parts,c,0,-avenueR,0,avenueR,avenueW,paved);
  }else if(pattern==="radial"){
    for(var sp=0;sp<6;sp++){
      var sa=sp*Math.PI/3+0.35;
      streetLine(parts,c,0,0,Math.cos(sa)*avenueR,Math.sin(sa)*avenueR,avenueW,paved);
    }
  }else if(pattern==="abanico"){
    /* Ciudad costera: avenidas en abanico hacia el puerto, dos
       avenidas paralelas a la costa y el malecon siguiendo la
       orilla real, con farolas y palmeras. Nada apiñado contra
       el agua: el frente es paseo, no una pared de casas. */
    for(var fa=-2;fa<=2;fa++){
      var fang=Math.PI/2+fa*0.52;
      streetLine(parts,c,0,0,Math.cos(fang)*avenueR,Math.sin(fang)*avenueR,avenueW,paved);
    }
    streetLine(parts,c,-avenueR*1.35,-R*0.18,avenueR*1.35,-R*0.18,avenueW*0.95,paved);
    streetLine(parts,c,-avenueR*1.25,-R*0.62,avenueR*1.25,-R*0.62,avenueW*0.85,paved);
    if(detail>=2){
      var prevShore=null;
      for(var mx=-10;mx<=10;mx++){
        var mlx=mx/10*avenueR*1.38, shoreLz=null;
        for(var scan=R*1.15;scan>-R*0.4;scan-=0.007){
          var sp2=offsetLatLon(c.lat,c.lon,c.orientation,mlx,scan);
          if(isLand(cellAt(sp2.lat,sp2.lon))){ shoreLz=scan-0.009; break; }
        }
        if(shoreLz===null){ prevShore=null; continue; }
        if(prevShore) streetLocal(parts,c,prevShore.lx,prevShore.lz,mlx,shoreLz,
          avenueW*1.05,paved);
        if(mx%2===0){
          var pp=offsetLatLon(c.lat,c.lon,c.orientation,mlx,shoreLz+0.004);
          if(isLand(cellAt(pp.lat,pp.lon))){
            setFrame(frame,pp.lat,pp.lon,c.orientation,0,1);
            addPart(parts.column,frame,0,0.0034,0,0.0009,0.0068,0.0009,
              shadeColor("#7a5c3a",1));
            addPart(parts.awning,frame,0,0.0086,0,0.0072,0.0042,0.0072,
              shadeColor("#2e9e57",1));
            if(lamps) addPart(parts.lightBall,frame,0.003,0.0078,0,
              0.0014,0.0014,0.0014,"#ffe9a8");
          }
        }
        prevShore={lx:mlx,lz:shoreLz};
      }
    }
  }else if(pattern==="terrazas"){
    /* Ciudad de montana: calles de contorno en terrazas y dos
       subidas en zigzag */
    [0.38,0.60,0.82,1.0].forEach(function(f){
      if(detail>=2||f>0.8) streetRing(parts,c,R*f,avenueW*0.9,paved,detail>=2?36:22,false,identity);
    });
    for(var zz=0;zz<2;zz++){
      var baseAng=zz*Math.PI+0.6,px=0,pz=0;
      for(var zs=1;zs<=7;zs++){
        var zr=avenueR*zs/7,zang=baseAng+(zs%2?0.20:-0.20);
        var zx=Math.cos(zang)*zr,zy=Math.sin(zang)*zr;
        streetLocal(parts,c,px,pz,zx,zy,avenueW*0.9,paved);
        px=zx;pz=zy;
      }
    }
  }else{ /* organico: radiales curvos que siguen el terreno */
    for(var rd=0;rd<4;rd++){
      var rHead=rd*Math.PI/2+0.35+cityHash(c,rd,31)*0.4;
      var bow=(cityHash(c,rd,32)-0.5)*R*0.55;
      var prevX=0,prevZ=0;
      for(var st=1;st<=8;st++){
        var t=st/8,rr=avenueR*t;
        var ox=Math.cos(rHead)*rr-Math.sin(rHead)*Math.sin(t*Math.PI)*bow;
        var oz=Math.sin(rHead)*rr+Math.cos(rHead)*Math.sin(t*Math.PI)*bow;
        streetLocal(parts,c,prevX,prevZ,ox,oz,avenueW,paved);
        prevX=ox;prevZ=oz;
      }
    }
  }
  if(stage>=2) streetRing(parts,c,R*0.72,paved?ROAD_W.ring:ROAD_W.ringDirt,paved,detail>=2?40:24,lamps,identity);
  /* Anillo de la franja de expansion: la calle llega al suelo
     recien reclamado antes que las casas, y se mueve con el. */
  if(stage>=2&&territoryR>R*1.05)
    streetRing(parts,c,territoryR*0.90,paved?ROAD_W.outerRing:ROAD_W.outerRingDirt,paved,detail>=2?44:26,lamps,identity);
  if(stage>=3&&detail>=2) streetRing(parts,c,R*0.45,ROAD_W.outerRing,paved,32,false,identity);
  /* Edad Industrial: anillo ferroviario de doble via alrededor
     de los barrios de fabricas; la locomotora CC0 vive en los
     lotes industriales cercanos */
  if(c.tech>=66&&detail>=3){
    streetRing(parts,c,R*0.585,0.0011,false,40,false,identity);
    streetRing(parts,c,R*0.615,0.0011,false,40,false,identity);
  }
  /* Calles secundarias entre manzanas */
  if(stage>=2&&detail>=2){
    var spacing=lotSpacing(stage,R,identity);
    var secW=paved?ROAD_W.secondary:ROAD_W.secondaryDirt;
    for(var o=-8;o<=8;o++){
      var off=(o+0.5)*spacing;
      if(Math.abs(off)>R*0.98) continue;
      var half=Math.sqrt(Math.max(0,R*R-off*off))*0.99;
      streetLine(parts,c,off,-half,off,half,secW,paved,spacing);
      streetLine(parts,c,-half,off,half,off,secW,paved,spacing);
    }
  }
  /* Farolas de las avenidas principales */
  if(lamps){
    for(var li=-3;li<=3;li++){
      if(!li) continue;
      var lp=offsetLatLon(c.lat,c.lon,c.orientation,li*R*0.26,0.0036);
      if(isLand(cellAt(lp.lat,lp.lon))){
        setFrame(frame,lp.lat,lp.lon,c.orientation,0,1);
        addPart(parts.column,frame,0,0.0041,0,0.00055,0.0082,0.00055,shadeColor("#39424e",1));
        addPart(parts.lightBall,frame,0,0.0086,0,0.0015,0.0015,0.0015,"#ffe9a8");
      }
    }
  }
}

/* ---------- Fase 1: parametros de cada edificio ---------- */
function buildingSpec(c,lot,stage,identity,tribeColor){
  var seed=lot.seed;
  var h1=cityHash(c,seed,1),h2=cityHash(c,seed,2),h3=cityHash(c,seed,3),
      h4=cityHash(c,seed,4),h5=cityHash(c,seed,5),h6=cityHash(c,seed,6);
  var tpl=archTemplateFor(stage,lot.zone,lot.centerF,h1,c.tech);
  var floors=tpl.floors[0]+Math.floor(h2*(tpl.floors[1]-tpl.floors[0]+1));
  if(tpl.style==="moderno"||tpl.style==="digital"||
     tpl.style==="espacial"||tpl.style==="futurista")
    floors=Math.max(tpl.floors[0],Math.round(floors*(0.72+lot.centerF*0.65)));
  if(lot.zone==="admin") floors+=1;
  var floorH=tpl.style==="bronce"?0.0034:tpl.style==="medieval"?0.0032:
    tpl.style==="industrial"?0.0033:tpl.style==="futurista"||
    tpl.style==="espacial"?0.0031:0.0029;
  var w=lerp(tpl.w[0],tpl.w[1],h3);
  var d=w*(0.82+h4*0.36);
  /* Caricatura propia: la casa baja es rechoncha (ancha y un poco
     mas baja de planta) para que su silueta se lea de lejos; la
     torre conserva su esbeltez. */
  var chunky=(floors<=3||(tpl.style==="moderno"&&floors<=4))&&
    (lot.zone==="residencial"||lot.zone==="comercial");
  if(chunky){ w*=1.14; d*=1.10; floorH*=0.94; }
  /* La huella nunca invade la calle ni al vecino: maximo el 62%
     de la manzana en la casa rechoncha (57% el resto), con jardin
     y acera alrededor: caricaturesco si, apiñado no. El pase de
     huellas (abajo) garantiza ademas que ni el alero, ni el anexo,
     ni el toldo toquen jamas a la casa de al lado. */
  var lotMax=(lot.spacing||0.0138)*(chunky?0.62:0.57);
  if(w>lotMax){ d*=lotMax/w; w=lotMax; }
  if(d>lotMax) d=lotMax;
  var roof=tpl.roof;
  /* El clima manda en el techo: plano/terraza en el desierto,
     prisma empinado donde llueve o nieva */
  if(identity.kind==="desertica"&&roof==="prisma"&&h5<0.72) roof=h5<0.4?"terraza":"plano";
  if((identity.kind==="montanosa"||identity.kind==="fria"||identity.kind==="selvatica")&&
     (roof==="plano"||roof==="terraza")&&h5<0.75) roof="prisma";
  if(identity.wisdom>0.68&&lot.zone==="admin"&&h5<0.4) roof="cupula";
  /* Moderna caricaturesca: la casita baja recupera el tejado a dos
     aguas de color; el bloque alto conserva su azotea. */
  if(tpl.style==="moderno"&&lot.zone==="residencial"&&floors<=4&&
     (roof==="plano"||roof==="terraza")&&h5<0.58) roof="prisma";
  /* Colores del diorama: paleta saturada de la edad, matizada por
     la identidad de la ciudad (desierto calido, costa blanca). */
  var pal=cartoonPalette(tpl.style);
  var wallHex=pal.walls[Math.floor(h6*pal.walls.length)%pal.walls.length];
  if(identity.kind==="desertica"&&(tpl.style==="bronce"||tpl.style==="medieval"))
    wallHex=["#f6e3b8","#f2c894","#eebd8a","#f7ecd2"][Math.floor(h6*4)%4];
  /* Frente al mar: edificios mas bajos, blancos y con toldo, para
     que la costa respire y el malecon se vea desde el agua. */
  if(identity.kind==="costera"&&lot.lz>0){
    floors=Math.max(1,Math.min(floors,stage>=4?4:3));
    if(h6<0.55) wallHex="#fdf6e8";
  }
  var roofHex=h5<0.10?tribeColor:
    pal.roofs[Math.floor(h4*pal.roofs.length)%pal.roofs.length];
  if(identity.kind==="desertica"&&(roof==="plano"||roof==="terraza"))
    roofHex=["#d98a4a","#c97a3c","#e8a83c"][Math.floor(h4*3)%3];
  if((identity.kind==="fria"||identity.kind==="montanosa")&&roof==="prisma")
    roofHex=["#c93b4a","#2e8a94","#3a5aa8","#8a3a4a"][Math.floor(h4*4)%4];
  var trimHex=pal.trims[Math.floor(h5*pal.trims.length)%pal.trims.length];
  var tribe=tribes[c.tribe];
  var damage=h3*0.35+(tribe&&tribe.atWar.length?0.28:0)+
    (c.happiness<0.42?0.16:0)+(scorch[cellAt(c.lat,c.lon)]>0.3?0.45:0);
  return {
    tpl:tpl,zone:lot.zone,floors:floors,floorH:floorH,
    w:w,d:d,h:Math.max(0.0058,floors*floorH),roof:roof,
    wallHex:wallHex,roofHex:roofHex,trimHex:trimHex,
    spacing:lot.spacing||0.0138,
    /* El tinte tiñe la fachada sin apagarla: textura oscura
       (madera, ladrillo, piedra, cristal) recibe un tinte claro;
       textura clara (adobe, entramado, moderno) recibe el color
       pastel de la edad casi entero. */
    tint:mixColor("#ffffff",wallHex,
      (tpl.mat==="adobe"||tpl.mat==="timber"||tpl.mat==="modern")?0.58:0.26),
    aging:0.94+h6*0.10,
    balcony:h2<tpl.balcony&&floors>=2,
    beachfront:identity.kind==="costera"&&lot.lz>0,
    terrace:h3<tpl.terrace,chimney:h4<tpl.chimney,
    annex:h5<tpl.annex,awning:(lot.zone==="comercial"&&stage>=2&&h6<0.75)||(identity.kind==="costera"&&lot.lz>0&&stage>=1),
    damage:damage,night:1-daylightAt(c.lat,c.lon),
    centerF:lot.centerF,seed:seed,tribeColor:tribeColor,identity:identity,tech:c.tech,
    ageStyle:tpl.style,ageIndex:(typeof ageIndexForTech==="function")
      ?ageIndexForTech(c.tech):stage
  };
}
function emitRoof(parts,frame,spec,detail,y){
  var w=spec.w,d=spec.d;
  var roofCol=shadeColor(spec.roofHex,spec.aging);
  var trimCol=shadeColor(spec.trimHex||"#8a5a34",spec.aging);
  var tilt=spec.damage>0.78?0.05:0;
  if(spec.roof==="prisma"){
    /* Tejado de cuento: grande, con alero que sobresale, franja de
       alero de otro color, cumbrera marcada y buhardilla de cerca.
       Es la silueta que se lee desde el cielo. */
    var roofH=0.0064+spec.floorH*0.55;
    addPart(parts.roofSlab,frame,0,y+0.0004,0,w*1.38,0.0009,d*1.34,trimCol,0,0,tilt);
    /* Cumbrera de izquierda a derecha: la falda de color mira a la
       calle y la buhardilla vive sobre ella. */
    addPart(parts.roofPrism,frame,0,y+0.0006,0,d*1.30,roofH,w*1.34,roofCol,0,Math.PI/2,tilt);
    if(detail>=2)
      addPart(parts.roofSlab,frame,0,y+0.0006+roofH*0.52,0,
        w*1.38,0.0013,0.0017,trimCol,0,0,tilt);
    if(detail>=3&&(spec.zone==="residencial"||spec.zone==="comercial")){
      /* Buhardilla: casita mini sobre la falda del tejado */
      var dw=w*0.27;
      addPart(parts.roofSlab,frame,0,y+roofH*0.30,d*0.34,
        dw,roofH*0.52,d*0.30,shadeColor(spec.wallHex,spec.aging));
      addPart(parts.roofPrism,frame,0,y+roofH*0.55,d*0.34,
        d*0.40,roofH*0.34,dw*1.34,trimCol,0,Math.PI/2,0);
      addPart(parts.windowGlow,frame,0,y+roofH*0.32,d*0.34+d*0.155,
        dw*0.52,roofH*0.34,1,spec.night>0.45?"#ffd98a":"#bfe6ff");
    }
  }else if(spec.roof==="cupula"){
    addPart(parts.roofSlab,frame,0,y+0.0005,0,w*1.14,0.0011,d*1.14,trimCol);
    addPart(parts.dome,frame,0,y+0.0009,0,w*1.04,w*0.76,d*1.04,
      shadeColor(spec.tpl.style==="futurista"?"#2ee6b8":spec.roofHex,1.02));
    if(detail>=2) addPart(parts.lightBall,frame,0,y+w*0.42,0,0.0019,0.0019,0.0019,"#ffd166");
  }else if(spec.roof==="aguja"){
    addPart(parts.roofSlab,frame,0,y+0.0005,0,w*1.12,0.0011,d*1.12,trimCol);
    addPart(parts.spire,frame,0,y+0.0068,0,w*0.94,0.0136,d*0.94,roofCol);
    if(detail>=2) addPart(parts.lightBall,frame,0,y+0.0144,0,0.0019,0.0019,0.0019,
      spec.tpl.style==="futurista"?"#2ee6b8":"#ffd166");
  }else if(spec.roof==="cono"){
    addPart(parts.roofSlab,frame,0,y+0.0004,0,w*1.42,0.0009,d*1.42,trimCol);
    addPart(parts.hutRoof,frame,0,y+0.0038,0,w*1.44,0.0076,d*1.44,roofCol);
    if(detail>=3) addPart(parts.lightBall,frame,0,y+0.0082,0,0.0015,0.0015,0.0015,"#ffd166");
  }else{ /* plano o terraza: gorra gruesa de color con pretil */
    addPart(parts.roofSlab,frame,0,y+0.0007,0,w*1.18,0.0018,d*1.18,roofCol,0,0,tilt);
    if(detail>=2){
      /* Pretil marcado del color de remate */
      var ph=0.0014,pt=0.0006;
      addPart(parts.roofSlab,frame,0,y+0.0019,d*0.56,w*1.18,ph,pt,trimCol);
      addPart(parts.roofSlab,frame,0,y+0.0019,-d*0.56,w*1.18,ph,pt,trimCol);
      addPart(parts.roofSlab,frame,w*0.56,y+0.0019,0,pt,ph,d*1.18,trimCol);
      addPart(parts.roofSlab,frame,-w*0.56,y+0.0019,0,pt,ph,d*1.18,trimCol);
    }
    if(detail>=3){
      if(spec.terrace){
        /* Pergola y deposito de agua: la azotea se vive */
        [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){
          addPart(parts.column,frame,s[0]*w*0.34,y+0.0022,s[1]*d*0.30,
            0.0007,0.0044,0.0007,shadeColor("#6b4a2e",1));
        });
        for(var sl=0;sl<3;sl++)
          addPart(parts.balcony,frame,0,y+0.0046,-d*0.30+sl*d*0.30,
            w*0.76,0.0004,0.0016,shadeColor("#8a6a48",1));
        addPart(parts.silo,frame,w*0.36,y+0.0022,-d*0.34,0.0026,0.0044,0.0026,shadeColor("#c8ccd2",1));
      }else if(spec.tpl.style==="moderno"||spec.tpl.style==="futurista"){
        addPart(parts.balcony,frame,w*0.22,y+0.0018,-d*0.20,w*0.34,0.0026,d*0.30,shadeColor("#8a929c",1));
        addPart(parts.column,frame,-w*0.30,y+0.0042,d*0.24,0.0005,0.0084,0.0005,shadeColor("#39424e",1));
        addPart(parts.lightBall,frame,-w*0.30,y+0.0088,d*0.24,0.0013,0.0013,0.0013,"#ff5d73");
      }
    }
  }
  if(spec.chimney&&detail>=2&&spec.roof!=="cupula"&&spec.roof!=="aguja"){
    /* Chimenea rechoncha con sombrero: se ve desde la calle */
    var chH=spec.zone==="industrial"?0.014:0.0052;
    var chW=spec.zone==="industrial"?0.0026:0.0022;
    addPart(parts.chimney,frame,w*0.30,y+chH*0.34,0,chW,chH,chW,
      shadeColor("#b85438",spec.aging));
    addPart(parts.roofSlab,frame,w*0.30,y+chH*0.34+chH*0.52,0,
      chW*1.5,0.0009,chW*1.5,trimCol);
  }
}
/* Remate visible de cada edad sobre el edificio, sea procedural
   o pieza CC0: estandartes medievales, depositos y humo
   industrial, pantallas digitales, anillo de habitat espacial. */
function emitAgeDetail(parts,frame,spec,detail,h){
  if(detail<3) return;
  var style=spec.ageStyle||(spec.tpl?spec.tpl.style:"");
  var w=spec.w||0.009,d=spec.d||w;
  if(style==="medieval"&&spec.zone==="admin"){
    addPart(parts.column,frame,w*0.42,h*0.55,d*0.55,0.0006,h*1.1,0.0006,
      shadeColor("#6b4a2e",1));
    addPart(parts.craneArm,frame,w*0.42+0.0018,h*1.02,d*0.55,
      0.0036,0.0024,0.0004,shadeColor(spec.tribeColor,1.12));
  }else if(style==="industrial"){
    if(spec.zone==="industrial"){
      /* Deposito dentro de la huella: proporcional a la casa */
      addPart(parts.silo,frame,-w*0.52,0.005,-d*0.3,w*0.34,0.010,w*0.34,
        shadeColor("#a8aeb6",spec.aging));
      addPart(parts.dome,frame,-w*0.52,0.010,-d*0.3,w*0.36,0.0028,w*0.36,
        shadeColor("#7a828c",1));
      addPart(parts.fireGlow,frame,w*0.30,h+0.008,0,0.0026,0.0034,0.0026,
        "#cfd6dd");
    }else if(spec.zone==="comercial"){
      addPart(parts.balcony,frame,0,0.0052,d*0.56,w*0.8,0.0016,0.0005,
        shadeColor(spec.tribeColor,1.05));
    }
  }else if(style==="digital"){
    addPart(parts.windowGlow,frame,0,h*0.62,d/2+0.0004,w*0.62,h*0.30,1,
      "#7fe8d8");
    addPart(parts.lightBall,frame,w*0.36,h+0.004,-d*0.3,0.0014,0.0014,0.0014,
      "#2ee6b8");
  }else if(style==="espacial"||style==="futurista"){
    addPart(parts.lightBall,frame,0,h+0.0026,0,w*0.72,0.0008,d*0.72,
      style==="futurista"?"#7fe8d8":"#bfe6ff");
    if(spec.zone==="admin")
      addPart(parts.lightBall,frame,0,h+0.007,0,0.0018,0.0018,0.0018,"#ffd166");
  }else if(style==="bronce"&&spec.zone==="industrial"){
    addPart(parts.container,frame,w*0.46,0.0016,d*0.58,w*0.42,0.0032,d*0.28,
      shadeColor("#c9a86e",1));
    addPart(parts.awning,frame,w*0.46,0.0044,d*0.58,w*0.44,0.0024,d*0.40,
      shadeColor("#8a6a3d",1));
  }
}
function emitBuilding(parts,frame,spec,detail){
  var w=spec.w,d=spec.d,h=spec.h;
  if(detail>=2&&typeof emitAgeModel==="function"&&
     emitAgeModel(parts,frame,spec,detail)){
    /* Pieza CC0 de su edad sobre su losa de diorama; la era se
       remata con el detalle propio (antena digital, luz espacial)
       y, de cerca, dos arbolitos caricaturescos en el jardin. */
    addPart(parts.roofSlab,frame,0,0.0004,0,w*1.34,0.0008,d*1.34,
      mixColor(spec.trimHex||"#8a5a34","#ffffff",0.45));
    if(detail>=3&&spec.zone==="residencial"){
      /* Arbolitos dentro de la huella reservada, nunca sobre el
         tejado del vecino */
      var gx=Math.min((spec.spacing||0.0138)*0.30,w*0.52);
      var canopy=Math.min((spec.spacing||0.0138)*0.34,w*0.58);
      [-1,1].forEach(function(s){
        addPart(parts.column,frame,s*gx,0.0024,d*0.34,
          canopy*0.16,0.0048,canopy*0.16,shadeColor("#7a4a2c",1));
        addPart(parts.awning,frame,s*gx,0.0072,d*0.34,
          canopy,0.0062,canopy,shadeColor(spec.identity.tree,1.06));
      });
    }
    emitAgeDetail(parts,frame,spec,detail,Math.max(h,0.008));
    return;
  }
  if(detail<=1){
    /* Simplificado: volumen y techo, sin fachada */
    addPart(parts.massing,frame,0,h/2,0,w,h,d,shadeColor(spec.wallHex,spec.aging));
    emitRoof(parts,frame,spec,1,h);
    return;
  }
  /* Losa de diorama del color de remate, pegada al terreno */
  addPart(parts.roofSlab,frame,0,0.0004,0,w*1.32,0.0008,d*1.32,
    mixColor(spec.trimHex||"#8a5a34","#ffffff",0.45));
  var bodyPart=parts[ARCH_MAT_PART[spec.tpl.mat]]||parts.houseModern;
  var tint=[spec.tint[0]*spec.aging,spec.tint[1]*spec.aging,spec.tint[2]*spec.aging];
  addPart(bodyPart,frame,0,h/2,0,w,h,d,tint);
  if(spec.annex){
    /* Anexo pegado pero dentro de la huella reservada (su tejadito
       incluido): asimetria de cuento sin invadir al vecino. */
    var aw=w*0.34,ah=h*0.55;
    addPart(bodyPart,frame,w*0.58,ah/2,d*0.10,aw,ah,d*0.72,tint);
    if(spec.roof==="prisma")
      addPart(parts.roofPrism,frame,w*0.58,ah,d*0.10,
        d*0.80,0.0046,aw*1.34,shadeColor(spec.roofHex,spec.aging),0,Math.PI/2,0);
    else
      addPart(parts.roofSlab,frame,w*0.58,ah+0.0005,d*0.10,aw*1.16,0.0012,d*0.84,
        shadeColor(spec.roofHex,spec.aging));
  }
  emitRoof(parts,frame,spec,detail,h);
  if(spec.awning){
    /* Toldo y puesto sobre la acera propia, sin cruzar a la casa
       de enfrente */
    addPart(parts.awning,frame,0,0.0048,d*0.58,w*0.92,0.0026,d*0.40,
      shadeColor(spec.tribeColor,1.05),0.35,0,0);
    addPart(parts.stall,frame,0,0.0018,d*0.60,w*0.66,0.0036,d*0.34,[1,1,1]);
  }
  emitAgeDetail(parts,frame,spec,detail,h);
  /* La era se lee en la azotea: paneles tras la electricidad
     (72), antena y luz de red tras las telecomunicaciones (85),
     plataforma de levitacion tras los autos voladores (95). */
  if(detail>=2&&spec.tech>=72&&(spec.roof==="plano"||spec.roof==="terraza")){
    addPart(parts.balcony,frame,-w*0.18,h+0.0016,-d*0.16,w*0.52,0.0005,d*0.42,
      shadeColor("#1d4e6b",1.05),0.32,0,0);
  }
  if(detail>=2&&spec.tech>=85){
    addPart(parts.column,frame,w*0.34,h+0.0045,-d*0.30,0.00045,0.009,0.00045,
      shadeColor("#39424e",1));
    addPart(parts.lightBall,frame,w*0.34,h+0.0094,-d*0.30,0.0013,0.0013,0.0013,"#2ee6b8");
  }
  if(detail>=2&&spec.tech>=95&&spec.floors>=4){
    addPart(parts.lightBall,frame,0,h+0.0028,0,w*0.55,0.0007,d*0.55,"#7fe8d8");
  }
  if(detail<3) return;
  /* ---- Detalle local: lo que se ve entre las calles ---- */
  var frontZ=d/2+0.00016;
  /* Puerta grande con marco grueso y tejadito propio en la casa
     baja; ventanas grandes con marco, encendidas segun la hora. */
  addPart(parts.windowGlow,frame,0,0.0021,frontZ,w*0.26,0.0042,1,
    shadeColor(spec.trimHex||"#4a3421",0.92));
  addPart(parts.windowGlow,frame,0,0.0020,frontZ+0.00008,w*0.19,0.0038,1,
    shadeColor(spec.roofHex,0.82));
  if(spec.floors<=3&&(spec.zone==="residencial"||spec.zone==="comercial"))
    addPart(parts.roofPrism,frame,0,0.0043,frontZ+0.0009,
      0.0026,0.0022,w*0.40,shadeColor(spec.roofHex,spec.aging),0,Math.PI/2,0);
  var winRows=Math.min(spec.floors,detail>=4?6:3);
  var winCols=detail>=4?3:2;
  for(var r=0;r<winRows;r++) for(var col=0;col<winCols;col++){
    if(cityHash({seed:spec.seed},r*7+col,41)<0.30) continue;
    var lit=spec.night>0.45&&cityHash({seed:spec.seed},r*7+col,42)>0.35;
    var wx=(col-(winCols-1)/2)*w*0.30,wy=(r+0.62)*spec.floorH;
    addPart(parts.windowGlow,frame,wx,wy,frontZ,
      w*0.21,spec.floorH*0.66,1,shadeColor(spec.trimHex||"#4a3421",0.95));
    addPart(parts.windowGlow,frame,wx,wy,frontZ+0.00008,
      w*0.16,spec.floorH*0.56,1,
      lit?"#ffd98a":(spec.tpl.style==="futurista"||spec.tech>=85)?"#7fe8d8":"#bfe6ff");
    if(r===0&&spec.zone==="residencial")
      /* Jardinera de flores bajo la ventana de planta baja */
      addPart(parts.balcony,frame,wx,wy-spec.floorH*0.40,frontZ+0.0007,
        w*0.20,0.0009,0.0013,
        shadeColor(["#f26a9a","#f2b83c","#e84a4a"][Math.abs(spec.seed+col)%3],1.05));
  }
  if(spec.balcony){
    var by=spec.floorH*1.02;
    addPart(parts.balcony,frame,0,by,frontZ+0.0008,w*0.64,0.00045,0.0017,
      shadeColor(spec.roofHex,0.95));
    addPart(parts.balcony,frame,0,by+0.0008,frontZ+0.0016,w*0.64,0.0011,0.00035,
      shadeColor("#39424e",1));
    [-1,1].forEach(function(s){
      addPart(parts.column,frame,s*w*0.30,by+0.0005,frontZ+0.0015,
        0.00045,0.0014,0.00045,shadeColor("#39424e",1));
    });
    if(detail>=4){
      /* Plantas del balcon y segundo balcon si hay pisos */
      addPart(parts.awning,frame,-w*0.20,by+0.0011,frontZ+0.0012,0.0022,0.0018,0.0022,
        shadeColor("#2e9e57",1));
      if(spec.floors>=4){
        var by2=spec.floorH*2.02;
        addPart(parts.balcony,frame,0,by2,frontZ+0.0008,w*0.64,0.00045,0.0017,
          shadeColor(spec.roofHex,0.95));
        addPart(parts.balcony,frame,0,by2+0.0008,frontZ+0.0016,w*0.64,0.0011,0.00035,
          shadeColor("#39424e",1));
      }
    }
  }
  if(spec.zone==="comercial"){
    /* Letrero con el color de la nacion y cajas en la puerta */
    addPart(parts.balcony,frame,0,0.0044,frontZ+0.0004,w*0.72,0.0013,0.0004,
      shadeColor(spec.tribeColor,1.12));
    addPart(parts.container,frame,w*0.40,0.0014,d*0.62,w*0.34,0.0028,d*0.26,
      shadeColor("#a87c4e",1));
    if(detail>=4) addPart(parts.container,frame,w*0.40,0.0040,d*0.62,w*0.28,0.0024,d*0.22,
      shadeColor("#8a6a48",1));
  }else if(spec.zone==="industrial"){
    var contColors=["#c93b3b","#2e7ab8","#2e9e57","#e08a2e"];
    for(var ct=0;ct<3;ct++)
      addPart(parts.container,frame,-w*0.28+ct*w*0.28,0.0016,d*0.62,
        w*0.40,0.0032,d*0.26,shadeColor(contColors[(spec.seed+ct)%4],1));
    addPart(parts.silo,frame,w*0.52,0.0044,-d*0.3,w*0.32,0.0088,w*0.32,shadeColor("#c8ccd2",1));
    addPart(parts.dome,frame,w*0.52,0.0088,-d*0.3,w*0.34,0.0026,w*0.34,shadeColor("#8a929c",1));
  }else if(spec.zone==="admin"){
    /* Columnata de entrada */
    for(var cc=-1.5;cc<=1.5;cc++)
      addPart(parts.column,frame,cc*w*0.22,0.0028,frontZ+0.0016,
        0.0009,0.0056,0.0009,shadeColor("#e8e0cc",1));
    addPart(parts.balcony,frame,0,0.0059,frontZ+0.0016,w*0.86,0.0006,0.0022,
      shadeColor(spec.roofHex,1));
  }else{
    /* Residencial: seto o valla baja y un arbol de jardin, todo
       dentro de la huella reservada de la casa */
    addPart(parts.wall,frame,0,0.0013,d*0.74,w*1.12,0.0026,0.0011,
      shadeColor(spec.identity.tree,1.02));
    if(detail>=4){
      addPart(parts.column,frame,-w*0.40,0.0024,d*0.54,w*0.12,0.0048,w*0.12,shadeColor("#7a4a2c",1));
      addPart(parts.awning,frame,-w*0.40,0.0074,d*0.54,w*0.62,0.0068,w*0.62,
        shadeColor(spec.identity.tree,1.08));
      /* Farol de la puerta */
      addPart(parts.lightBall,frame,w*0.20,0.0032,frontZ+0.0006,0.0011,0.0011,0.0011,"#ffe9a8");
    }
  }
  /* Dano visible: mancha de humo, y fuego si la guerra aprieta */
  if(spec.damage>0.72){
    addPart(parts.windowGlow,frame,w*0.18,h*0.55,frontZ+0.00005,w*0.42,h*0.5,1,
      shadeColor("#241d18",1));
    if(spec.damage>0.95)
      addPart(parts.fireGlow,frame,0,h+0.0022,0,0.0034,0.0042,0.0034,"#ff7a3c");
  }
}
function emitParkLot(parts,frame,c,lot,identity,detail,scale){
  /* El parque entero escala con su manzana y con el ajuste de
     huella: ninguna copa se monta sobre el tejado vecino. */
  var ps=clamp((lot.spacing||0.0138)/0.0138,0.62,1.1)*(scale||1);
  if(detail<=1){
    addPart(parts.stain,frame,0,0.0007,0,0.013*ps,0.013*ps,1,
      shadeColor(identity.tree,0.9),-Math.PI/2,0,0);
    return;
  }
  addPart(parts.plaza,frame,0,0.0006,0,0.0125*ps,0.0125*ps,1,[0.52,0.82,0.52],-Math.PI/2,0,0);
  var trees=detail>=3?5:3;
  for(var t=0;t<trees;t++){
    var ta=cityHash(c,lot.seed+t,51)*Math.PI*2;
    var tr=(0.0020+cityHash(c,lot.seed+t,52)*0.0020)*ps;
    var tx=Math.cos(ta)*tr,tz=Math.sin(ta)*tr;
    addPart(parts.column,frame,tx,0.0024*ps,tz,0.0013*ps,0.0048*ps,0.0013*ps,shadeColor("#7a4a2c",1));
    addPart(parts.awning,frame,tx,0.0076*ps,tz,0.0072*ps,0.0070*ps,0.0072*ps,
      shadeColor(identity.tree,1.0+cityHash(c,lot.seed+t,53)*0.22));
  }
  if(detail>=3){
    addPart(parts.lightBall,frame,0,0.0026*ps,0,0.0028*ps,0.0028*ps,0.0028*ps,"#8ecbff"); /* fuente */
    addPart(parts.balcony,frame,0.0038*ps,0.0012,0.0028*ps,0.0034*ps,0.0009,0.0012*ps,shadeColor("#8a6a48",1));
    addPart(parts.column,frame,-0.0042*ps,0.0042*ps,-0.003*ps,0.00055,0.0084*ps,0.00055,shadeColor("#39424e",1));
    addPart(parts.lightBall,frame,-0.0042*ps,0.0088*ps,-0.003*ps,0.0016,0.0016,0.0016,"#ffe9a8");
  }
}
function emitCampLot(parts,frame,c,lot,stage,tribeColor,detail,scale){
  /* Tienda y choza escalan con su manzana y con el ajuste de
     huella: en el campamento joven nadie duerme sobre el vecino. */
  var s=scale||1;
  var h1=cityHash(c,lot.seed,61),h2=cityHash(c,lot.seed,62);
  if(detail>=2&&typeof emitAgeModel==="function"&&emitAgeModel(parts,frame,{
      ageStyle:"piedra",zone:lot.zone,w:0.0092*s,d:0.0092*s,h:0.007*s,
      seed:lot.seed,aging:0.95+h2*0.15,tribeColor:tribeColor},detail)){
    if(detail>=3&&h2<0.45)
      addPart(parts.fireGlow,frame,0.0062*s,0.0014,0.0042*s,0.0024*s,0.0020,0.0024*s,"#ffb02e");
    return;
  }
  var pal=cartoonPalette("piedra");
  var hutWall=pal.walls[Math.floor(h2*pal.walls.length)%pal.walls.length];
  var hutRoof=pal.roofs[Math.floor(h1*pal.roofs.length)%pal.roofs.length];
  if(detail<=1){
    /* De lejos ya se lee la choza: cuerpo rechoncho y cono de color */
    addPart(parts.massing,frame,0,0.0030*s,0,0.0082*s,0.0060*s,0.0082*s,
      shadeColor(hutWall,0.98));
    addPart(parts.hutRoof,frame,0,0.0082*s,0,0.0118*s,0.0068*s,0.0118*s,
      shadeColor(hutRoof,0.98));
    return;
  }
  if(stage===0&&h1<0.52){
    addPart(parts.tent,frame,0,0.0062*s,0,0.0104*s,0.0124*s,0.0104*s,
      mixColor("#f2d8a8",tribeColor,0.34+h2*0.22),0,h1*3,0);
    if(detail>=3)
      addPart(parts.windowGlow,frame,0,0.0022*s,0.0046*s,0.0026*s,0.0044*s,1,
        shadeColor("#5a3a22",1));
  }else{
    addPart(parts.hutWall,frame,0,0.0032*s,0,0.0086*s,0.0064*s,0.0086*s,
      shadeColor(hutWall,0.96+h2*0.10));
    addPart(parts.roofSlab,frame,0,0.0066*s,0,0.0122*s,0.0009,0.0122*s,
      shadeColor("#8a5a34",1));
    addPart(parts.hutRoof,frame,0,0.0102*s,0,0.0124*s,0.0076*s,0.0124*s,
      shadeColor(hutRoof,0.96+h1*0.10));
    if(detail>=3){
      addPart(parts.windowGlow,frame,0,0.0022*s,0.00435*s,0.0028*s,0.0044*s,1,
        shadeColor("#5a3a22",1));
      addPart(parts.windowGlow,frame,0.0028*s,0.0042*s,0.00405*s,0.0018*s,0.0018*s,1,
        h2<0.5?"#ffd98a":"#bfe6ff");
    }
    if(detail>=3&&lot.zone==="admin"){
      /* Dolmen: dos piedras y dintel, el primer templo */
      addPart(parts.wall,frame,-0.0032*s,0.0034*s,0.0058*s,0.0018*s,0.0068*s,0.0026*s,
        shadeColor("#9a8d7a",1));
      addPart(parts.wall,frame,0.0032*s,0.0034*s,0.0058*s,0.0018*s,0.0068*s,0.0026*s,
        shadeColor("#8a7d68",1));
      addPart(parts.wall,frame,0,0.0074*s,0.0058*s,0.0092*s,0.0018*s,0.0032*s,
        shadeColor("#a89a86",1));
    }
    if(detail>=3&&h2<0.5)
      addPart(parts.fireGlow,frame,0.0058*s,0.0014,0.0042*s,0.0024*s,0.0020,0.0024*s,"#ffb02e");
  }
}

/* ---------- Fase 4: plan LOD por sectores ----------
   Presupuesto de lotes segun el nivel de calidad adaptativo y
   alcance de detalle: en ahorro el detalle fino llega mas tarde,
   en alta se ve desde mas lejos. Las ciudades cercanas se sirven
   primero; si el presupuesto no da, las lejanas bajan de nivel
   antes que trabar el planeta. */
var LOD_TIER_PARAMS=[
  {budget:650,reach:0.60},   /* Ahorro */
  {budget:1300,reach:0.80},  /* Baja */
  {budget:2400,reach:1.00},  /* Media */
  {budget:3800,reach:1.22}   /* Alta */
];
var LOD_DETAIL_NAMES=["mancha urbana","simplificado","ventanas y techos","detallado","entre las calles"];
function planCityLOD(){
  var alt=camDist-1;
  var tier=effectiveTier();
  var cfg=LOD_TIER_PARAMS[tier];
  var front=frontLatLon();
  var horizon=Math.acos(clamp(1/Math.max(camDist,1.001),0,1));
  var items=cities.map(function(c){
    var d=angDist(front.lat,front.lon,c.lat,c.lon);
    var dist=Math.sqrt(alt*alt+Math.pow(d*0.92,2));
    var detail;
    if(d>horizon+0.30) detail=-1;              /* tras el planeta: sector descargado */
    else if(dist<0.17*cfg.reach) detail=4;
    else if(dist<0.36*cfg.reach) detail=3;
    else if(dist<0.66*cfg.reach) detail=2;
    else if(dist<1.25*cfg.reach) detail=1;
    else detail=0;
    return {city:c,dist:dist,detail:detail,desired:desiredCityLots(c),lots:0};
  });
  items.sort(function(a,b){ return a.dist-b.dist; });
  var used=0,counts=[0,0,0,0,0],unloaded=0;
  items.forEach(function(it){
    if(it.detail<0){ it.lots=0; unloaded++; return; }
    var frac=[0,0.42,0.78,1,1][it.detail];
    var lots=Math.round(it.desired*frac);
    while(lots>0&&used+lots>cfg.budget&&it.detail>1){
      it.detail--;
      lots=Math.round(it.desired*[0,0.42,0.78,1,1][it.detail]);
    }
    if(used+lots>cfg.budget) lots=Math.max(0,cfg.budget-used);
    if(lots<4&&it.detail>0&&it.desired>=8&&used>=cfg.budget) it.detail=0;
    it.lots=lots;
    used+=lots;
    counts[it.detail]++;
  });
  var byName={};
  items.forEach(function(it){ byName[it.city.name]=it; });
  three.lodInfo={alt:alt,tier:tier,budget:cfg.budget,used:used,counts:counts,
    loaded:counts[1]+counts[2]+counts[3]+counts[4],
    stains:counts[0],unloaded:unloaded};
  return {byName:byName,alt:alt,tier:tier};
}
/* Al mover la camara a otro sector o cambiar de banda de zoom, las
   ciudades se recargan con su nuevo detalle (con freno para no
   reconstruir en cada fotograma durante el pellizco). */
var lodSectorKey="",lodRebuildAt=0;
function lodSectorSignature(){
  var alt=camDist-1;
  var cell=clamp(alt*0.5,0.045,0.45);
  var front=frontLatLon();
  return effectiveTier()+"|"+Math.round(alt/0.14)+"|"+
    Math.round(front.lat/cell)+"|"+Math.round(wrapLon(front.lon)/cell)+"|"+cities.length;
}
function maybeRebuildSettlementsForLOD(nowMs){
  if(!three.ready||camDist-1>=1.95) return;
  var sig=lodSectorSignature();
  if(sig!==lodSectorKey&&nowMs>=lodRebuildAt){
    lodSectorKey=sig;
    lodRebuildAt=nowMs+1100;
    buildingsDirty=true;
  }
}
/* Mancha urbana de lejos: disco tenido con la paleta y la silueta
   del skyline, para que la ciudad se lea desde el espacio. */
function emitCityStain(parts,c,stage,R,identity,tribeColor){
  var frame=_frame;
  setFrame(frame,c.lat,c.lon,c.orientation,0.00035,1);
  addPart(parts.stain,frame,0,0,0,R*2.2,R*2.2,1,
    mixColor(identity.walls[0],tribeColor,0.30),-Math.PI/2,0,0);
  if(stage<2) return;
  var silhouettes=stage>=4?9:6;
  var placedSil=[];
  for(var s=0;s<silhouettes;s++){
    var sa=cityHash(c,s,71)*Math.PI*2;
    var sr=R*(0.15+cityHash(c,s,72)*0.62);
    var p=offsetLatLon(c.lat,c.lon,c.orientation,Math.cos(sa)*sr,Math.sin(sa)*sr);
    if(!isLand(cellAt(p.lat,p.lon))) continue;
    /* Ni de lejos se montan: cada silueta guarda su aire */
    var clash=false;
    for(var q=0;q<placedSil.length;q++)
      if(angDist(p.lat,p.lon,placedSil[q].lat,placedSil[q].lon)<0.0115){ clash=true; break; }
    if(clash) continue;
    placedSil.push(p);
    var hh=(stage>=4?0.016:0.009)+cityHash(c,s,73)*(stage>=4?0.020:0.008);
    setFrame(frame,p.lat,p.lon,c.orientation,0,1);
    addPart(parts.massing,frame,0,hh/2,0,0.0082,hh,0.0082,
      shadeColor(identity.walls[s%identity.walls.length],0.98));
  }
  if(stage>=3){
    setFrame(frame,c.lat,c.lon,c.orientation,0,1);
    var towerH=stage===5?0.052:0.042;
    addPart(parts.massing,frame,0,towerH/2,0,0.0085,towerH,0.0085,
      mixColor("#ffffff",tribeColor,0.25));
    addPart(parts.spire,frame,0,towerH+0.005,0,0.0032,0.010,0.0032,shadeColor(tribeColor,1.1));
  }
}

/* Bandera ondeando en 3D: mastil y las tres franjas de colores de
   la bandera nacional, con una leve onda entre franja y franja. */
function emitNationFlag(parts,frame,tribe,x,z,poleH,flagW){
  var flag=(typeof nationFlag==="function")?nationFlag(tribe):
    {colors:[tribe?tribe.color:"#ffffff","#ffffff","#ffd166"]};
  addPart(parts.column,frame,x,poleH/2,z,0.0008,poleH,0.0008,shadeColor("#e8ecf0",1));
  addPart(parts.lightBall,frame,x,poleH+0.0012,z,0.0016,0.0016,0.0016,"#ffd166");
  var stripeH=flagW*0.24;
  for(var si=0;si<3;si++){
    addPart(parts.craneArm,frame,x+flagW/2+0.0006,
      poleH-stripeH*(si+0.5)-0.0012,z+(si%2?0.0006:-0.0002),
      flagW,stripeH,0.00045,shadeColor(flag.colors[si],1.10),0,0,(si-1)*0.05);
  }
}
/* ---------- Huella sin solapes: ninguna casa sobre otra ----------
   Cada construccion reserva su huella real —cuerpo, alero del
   tejado, anexo, toldo, seto, arbol de jardin y pieza CC0— como
   una caja orientada con su rumbo. Antes de dibujar, un pase de
   asignacion recorre todas las ciudades (hito, estructuras,
   puerto, aeropuerto, plataforma y lotes del centro hacia fuera)
   y cada casa se encoge lo justo para no tocar a su vecina, con
   una calleja de aire entre ambas; si ni encogida cabe, el lote
   queda como patio vacio. La asignacion no depende de la camara
   ni del LOD: la misma ciudad reserva siempre las mismas
   huellas, asi ninguna casa salta de sitio ni de tamano al
   acercar el zoom, y dos ciudades vecinas tampoco se invaden. */
var FOOTPRINT_MARGIN=0.0011;
var _footprintCells=null,_footprintList=null;
function footprintReset(){ _footprintCells={}; _footprintList=[]; }
function footprintXYZ(lat,lon){
  var cl=Math.cos(lat);
  return [cl*Math.cos(lon),Math.sin(lat),cl*Math.sin(lon)];
}
function footprintRegister(lat,lon,heading,box,kind){
  if(!_footprintCells) footprintReset();
  var e={lat:lat,lon:lon,heading:heading,kind:kind||"fijo",
    xPlus:box.xPlus,xMinus:box.xMinus,zPlus:box.zPlus,zMinus:box.zMinus,
    rb:Math.hypot(Math.max(box.xPlus,box.xMinus),
      Math.max(box.zPlus,box.zMinus)),
    xyz:footprintXYZ(lat,lon)};
  var cell=0.055;
  var key=Math.floor(e.xyz[0]/cell)+","+Math.floor(e.xyz[1]/cell)+","+
    Math.floor(e.xyz[2]/cell);
  (_footprintCells[key]||(_footprintCells[key]=[])).push(e);
  _footprintList.push(e);
  return e;
}
function footprintNeighbors(lat,lon,rb){
  var xyz=footprintXYZ(lat,lon),cell=0.055,out=[];
  var cx=Math.floor(xyz[0]/cell),cy=Math.floor(xyz[1]/cell),
      cz=Math.floor(xyz[2]/cell);
  for(var dx=-1;dx<=1;dx++) for(var dy=-1;dy<=1;dy++)
  for(var dz=-1;dz<=1;dz++){
    var bucket=_footprintCells[(cx+dx)+","+(cy+dy)+","+(cz+dz)];
    if(!bucket) continue;
    for(var i=0;i<bucket.length;i++){
      var e=bucket[i];
      var ddx=e.xyz[0]-xyz[0],ddy=e.xyz[1]-xyz[1],ddz=e.xyz[2]-xyz[2];
      var chord=Math.sqrt(ddx*ddx+ddy*ddy+ddz*ddz);
      if(chord<rb+e.rb+FOOTPRINT_MARGIN+0.002) out.push(e);
    }
  }
  return out;
}
/* Ejes locales en coordenadas (norte,este): izquierda y frente,
   el mismo convenio que setFrame/offsetLatLon (mv-06). */
function footprintAxes(heading){
  var s=Math.sin(heading),c=Math.cos(heading);
  return {lx:s,ly:-c,fx:c,fy:s};
}
function footprintInterval(box,axes,ux,uy){
  var dl=ux*axes.lx+uy*axes.ly,df=ux*axes.fx+uy*axes.fy;
  return [
    Math.min(dl*box.xPlus,-dl*box.xMinus)+
      Math.min(df*box.zPlus,-df*box.zMinus),
    Math.max(dl*box.xPlus,-dl*box.xMinus)+
      Math.max(df*box.zPlus,-df*box.zMinus)];
}
/* Mayor escala (0..1) a la que la caja candidata, encogida hacia
   su centro, no toca ninguna huella ya reservada. Ejes separadores
   de las dos cajas: si un eje separa, no hay solape. */
function footprintFit(lat,lon,heading,box,margin){
  var m=margin===undefined?FOOTPRINT_MARGIN:margin;
  if(!_footprintCells) return 1;
  var rb=Math.hypot(Math.max(box.xPlus,box.xMinus),
    Math.max(box.zPlus,box.zMinus));
  var near=footprintNeighbors(lat,lon,rb);
  if(!near.length) return 1;
  var axesA=footprintAxes(heading);
  var k=1;
  for(var i=0;i<near.length;i++){
    var e=near[i];
    /* Arco este real a la latitud media de ambas huellas */
    var dn=e.lat-lat;
    var de=lonDiff(e.lon,lon)*Math.max(0.05,Math.cos((lat+e.lat)/2));
    var axesB=footprintAxes(e.heading);
    var tests=[[axesA.lx,axesA.ly],[axesA.fx,axesA.fy],
      [axesB.lx,axesB.ly],[axesB.fx,axesB.fy]];
    var kBest=0;
    for(var t=0;t<4;t++){
      var ux=tests[t][0],uy=tests[t][1];
      var a=footprintInterval(box,axesA,ux,uy);
      var b=footprintInterval(e,axesB,ux,uy);
      var c=dn*ux+de*uy;
      var bLo=c+b[0],bHi=c+b[1],kAxis=-1;
      if(bLo>m&&a[1]>0) kAxis=(bLo-m)/a[1];
      else if(bHi<-m&&a[0]<0) kAxis=(bHi+m)/a[0];
      if(kAxis>kBest) kBest=kAxis;
    }
    if(kBest<k) k=kBest;
    if(k<=0) return 0;
  }
  return Math.min(1,k);
}
function footprintScaleBox(box,k){
  return {xPlus:box.xPlus*k,xMinus:box.xMinus*k,
    zPlus:box.zPlus*k,zMinus:box.zMinus*k};
}
function footprintPointClear(lat,lon,pad){
  return footprintFit(lat,lon,0,
    {xPlus:pad,xMinus:pad,zPlus:pad,zMinus:pad})>=0.999;
}
/* Huella completa de un edificio: lo que mas sobresale en cada
   direccion, sea procedural o pieza CC0 de su edad. */
function buildingBox(spec){
  var w=spec.w,d=spec.d;
  var roofX=spec.roof==="cono"?0.72:spec.roof==="prisma"?0.69:
    spec.roof==="plano"||spec.roof==="terraza"?0.59:
    spec.roof==="cupula"?0.57:0.56;
  var roofZ=spec.roof==="cono"?0.72:spec.roof==="prisma"?0.67:roofX;
  var box={xPlus:Math.max(roofX*w,0.67*w),
    xMinus:Math.max(roofX*w,0.67*w),
    zPlus:Math.max(roofZ*d,0.67*d),zMinus:Math.max(roofZ*d,0.67*d)};
  /* Pieza CC0: nunca mas ancha que 1.32 veces la casa (mv-20) */
  var modelHalf=0.66*Math.max(w,d);
  box.xPlus=Math.max(box.xPlus,modelHalf);
  box.xMinus=Math.max(box.xMinus,modelHalf);
  box.zPlus=Math.max(box.zPlus,modelHalf);
  box.zMinus=Math.max(box.zMinus,modelHalf);
  if(spec.annex){
    box.xPlus=Math.max(box.xPlus,0.808*w);
    box.zPlus=Math.max(box.zPlus,0.50*d);
    box.zMinus=Math.max(box.zMinus,0.30*d);
  }
  if(spec.awning){
    box.zPlus=Math.max(box.zPlus,0.78*d+0.0005);
    box.xPlus=Math.max(box.xPlus,0.46*w);
    box.xMinus=Math.max(box.xMinus,0.46*w);
  }
  if(spec.balcony) box.zPlus=Math.max(box.zPlus,d/2+0.0017);
  if(spec.zone==="residencial"){
    var sp=spec.spacing||0.0138;
    box.zPlus=Math.max(box.zPlus,0.74*d+0.0006); /* seto */
    box.xPlus=Math.max(box.xPlus,0.56*w);
    box.xMinus=Math.max(box.xMinus,0.71*w); /* arbol de jardin */
    box.zPlus=Math.max(box.zPlus,0.54*d+0.31*w);
    /* Arbolitos del jardin cuando la casa es pieza CC0 */
    var treeX=Math.min(0.47*sp,0.81*w);
    box.xPlus=Math.max(box.xPlus,treeX);
    box.xMinus=Math.max(box.xMinus,treeX);
    box.zPlus=Math.max(box.zPlus,0.34*d+Math.min(0.17*sp,0.29*w));
  }else if(spec.zone==="comercial"){
    box.xPlus=Math.max(box.xPlus,0.57*w); /* cajas de la puerta */
    box.zPlus=Math.max(box.zPlus,0.75*d);
  }else if(spec.zone==="industrial"){
    box.zPlus=Math.max(box.zPlus,0.75*d); /* contenedores */
    box.xPlus=Math.max(box.xPlus,0.69*w); /* silos laterales */
    box.xMinus=Math.max(box.xMinus,0.69*w);
  }else if(spec.zone==="admin"){
    box.zPlus=Math.max(box.zPlus,d/2+0.0027); /* columnata */
    box.xPlus=Math.max(box.xPlus,0.60*w); /* estandarte */
    box.zPlus=Math.max(box.zPlus,0.55*d);
  }
  return box;
}
/* Huella de cada obra construida: [semiancho, frente, fondo] */
var STRUCTURE_BOX={
  granero:[0.0105,0.005,0.005],biblioteca:[0.0063,0.0063,0.0052],
  mercado:[0.0119,0.0119,0.0119],altar:[0.0149,0.0103,0.008],
  templo:[0.005,0.005,0.005],observatorio:[0.0038,0.0068,0.0038],
  escuela:[0.0112,0.0107,0.005],hospital:[0.0078,0.0051,0.005],
  cuartel:[0.0112,0.0065,0.0049],fabrica:[0.0117,0.0091,0.0052],
  parque:[0.0110,0.0110,0.0110],farolas:[0.0099,0.0099,0.0099],
  universidad:[0.0065,0.0069,0.005],comisaria:[0.0068,0.005,0.005],
  bomberos:[0.0103,0.005,0.005],centroTecnologico:[0.0085,0.0035,0.0105],
  zonaMilitar:[0.0123,0.0093,0.0054],redDefensa:[0.0109,0.0120,0.006],
  escudoCiudad:[0.0119,0.0119,0.0119],acueducto:[0.021,0.0016,0.0016],
  baseMilitar:[0.0165,0.0135,0.0135],bateriaMisiles:[0.0135,0.0115,0.008],
  siloNuclear:[0.0135,0.0115,0.0115]
};
/* Nucleo fijo de la ciudad: hito central, mastil, cupula de la
   capital y puerto. Se reserva para todas las ciudades antes
   que cualquier lote, para que ni la ciudad vecina construya
   sobre el hito o los muelles de otra. */
function reserveCityCore(c,isCapital){
  var stage=cityStageIndex(c),orient=c.orientation;
  function reserveLocal(x,z,heading,box){
    var p=offsetLatLon(c.lat,c.lon,orient,x,z);
    footprintRegister(p.lat,p.lon,heading,box);
  }
  /* Hito central segun la etapa: las casas lo rodean, no lo pisan */
  var landmark=[
    {xPlus:0.010,xMinus:0.0143,zPlus:0.002,zMinus:0.0113},
    {xPlus:0.0035,xMinus:0.0035,zPlus:0.0035,zMinus:0.0035},
    {xPlus:0.0062,xMinus:0.0062,zPlus:0.005,zMinus:0.0072},
    {xPlus:0.0074,xMinus:0.0074,zPlus:0.0055,zMinus:0.0074},
    {xPlus:0.014,xMinus:0.0135,zPlus:0.008,zMinus:0.004},
    {xPlus:0.014,xMinus:0.0135,zPlus:0.008,zMinus:0.004}
  ][stage];
  footprintRegister(c.lat,c.lon,orient,landmark);
  if(stage>=1) reserveLocal(0.0105,-0.008,orient,
    {xPlus:0.0012,xMinus:0.0012,zPlus:0.0012,zMinus:0.0012});
  if(isCapital&&stage>=2) reserveLocal(-0.0155,0.013,orient,
    {xPlus:0.005,xMinus:0.005,zPlus:0.0045,zMinus:0.0045});
  /* El puerto manda su sitio: lo dicta la costa */
  var port=portOf(c);
  if(port&&stage>=1){
    var portHead=bearing(c.lat,c.lon,port.lat,port.lon);
    for(var dk=0;dk<5;dk++){
      var dp=offsetLatLon(c.lat,c.lon,portHead,0,0.020+dk*0.0085);
      footprintRegister(dp.lat,dp.lon,portHead,
        {xPlus:0.0038,xMinus:0.0038,zPlus:0.0042,zMinus:0.0042});
    }
    var lightSpot=offsetLatLon(c.lat,c.lon,portHead,0.016,0.038);
    if(isLand(cellAt(lightSpot.lat,lightSpot.lon)))
      footprintRegister(lightSpot.lat,lightSpot.lon,portHead,
        {xPlus:0.0026,xMinus:0.0026,zPlus:0.0026,zMinus:0.0026});
    if(stage>=3){
      var craneSpot=offsetLatLon(c.lat,c.lon,portHead,-0.020,0.030);
      footprintRegister(craneSpot.lat,craneSpot.lon,portHead,
        {xPlus:0.0159,xMinus:0.0134,zPlus:0.018,zMinus:0.0097});
    }
  }
  c._coreReserved=true;
}
/* Pase completo de huellas: nucleos, ciudades y campamentos. */
function allocateAllFootprints(capitalNames){
  footprintReset();
  cities.forEach(function(c){ c._coreReserved=false; });
  cities.forEach(function(c){
    reserveCityCore(c,!!(capitalNames&&capitalNames[c.name]));
  });
  var allocations={};
  cities.forEach(function(c){
    allocations[c.name]=allocateCityFootprints(c,
      !!(capitalNames&&capitalNames[c.name]));
  });
  return {allocations:allocations,tribeCamps:allocateTribeCamps()};
}
/* Asigna los lotes de la ciudad del centro hacia fuera sobre las
   huellas ya reservadas. Devuelve una entrada por lote deseado:
   {lot,spec} edificio, {lot,scale} parque o campamento,
   {lot,skip} patio vacio porque nada cabe sin solapar. */
function allocateCityFootprints(c,isCapital){
  var stage=cityStageIndex(c),R=cityRadius(c),orient=c.orientation;
  var identity=cityIdentity(c);
  var tribe=tribes[c.tribe];
  function reserve(lat,lon,heading,box,kind){
    footprintRegister(lat,lon,heading,box,kind);
  }
  /* Nucleo fijo (hito y puerto) reservado antes que cualquier
     lote de cualquier ciudad: ni la vecina pisa el hito ajeno. */
  if(!c._coreReserved) reserveCityCore(c,isCapital);
  /* Cuartel, especializacion y obras buscan hueco libre y dejan
     el sitio guardado para el dibujo: nada cae sobre nada. */
  function freeSpot(baseAngle,dist,headingFor,box){
    var best=null,bestFit=0;
    for(var t=0;t<14;t++){
      var ang=baseAngle+t*0.42*(t%2?1:-1);
      var distF=[1,1.12,0.88][t%3];
      var p=offsetLatLon(c.lat,c.lon,ang,0,dist*distF);
      if(!isLand(cellAt(p.lat,p.lon))) continue;
      p.heading=headingFor(ang);
      var fit=footprintFit(p.lat,p.lon,p.heading,box);
      if(fit>=0.999) return p;
      if(fit>bestFit){ bestFit=fit; best=p; }
    }
    /* Sin hueco digno no se dibuja encima de nadie */
    return bestFit>=0.97?best:null;
  }
  c._barSpot=null;
  if(stage>=2&&tribe&&(tribe.atWar.length>0||tribe.policy==="militar")){
    var barBox={xPlus:0.0106,xMinus:0.0106,zPlus:0.0062,zMinus:0.0043};
    c._barSpot=freeSpot(orient+2.6,R*0.92,
      function(){ return orient+0.5; },barBox);
    if(c._barSpot) reserve(c._barSpot.lat,c._barSpot.lon,orient+0.5,barBox);
  }
  c._specSpot=null;
  var specBox=null;
  if(c.spec==="agrícola"&&stage>=1)
    specBox={xPlus:0.0154,xMinus:0.0112,zPlus:0.0084,zMinus:0.0052};
  else if(c.spec==="minera"&&stage>=1)
    specBox={xPlus:0.0125,xMinus:0.0125,zPlus:0.0078,zMinus:0.003};
  else if(c.spec==="artesana"&&stage>=2)
    specBox={xPlus:0.0147,xMinus:0.0147,zPlus:0.0044,zMinus:0.0044};
  if(specBox){
    c._specSpot=freeSpot(orient+0.9-Math.atan2(0.62,0.34),
      R*Math.hypot(0.62,0.34),function(){ return orient+0.4; },specBox);
    if(c._specSpot) reserve(c._specSpot.lat,c._specSpot.lon,orient+0.4,specBox);
  }
  c._structureSpots={};
  (c.structures||[]).forEach(function(id,idx){
    var b=STRUCTURE_BOX[id]||[0.008,0.008,0.008];
    var sbox={xPlus:b[0],xMinus:b[0],zPlus:b[1],zMinus:b[2]};
    var spot=freeSpot(orient+idx*1.35+2.1,R*0.90,
      function(ang){ return ang+Math.PI/2; },sbox);
    if(!spot) return;
    c._structureSpots[idx]=spot;
    reserve(spot.lat,spot.lon,spot.heading,sbox);
  });
  /* Aeropuerto y plataforma buscan suelo libre: ni sobre las
     obras de la ciudad ni sobre las casas de la vecina. El sitio
     elegido queda guardado para el dibujo y el transporte. */
  c._airportSpot=null;
  if(c.tech>=82){
    var apBest=null,apBestFit=0;
    for(var at=0;at<24&&!c._airportSpot;at++){
      var ap=offsetLatLon(c.lat,c.lon,
        orient+2.35+at*0.45*(at%2?1:-1),0,
        [0.092,0.106,0.080][at%3]);
      var apCell=cellAt(ap.lat,ap.lon);
      if(!isLand(apCell)||height[apCell]-seaLevel>=0.34) continue;
      ap.heading=orient+0.45;
      var apFit=1;
      [-0.045,0,0.045].forEach(function(off){
        var rp=offsetLatLon(ap.lat,ap.lon,ap.heading,0,off);
        apFit=Math.min(apFit,footprintFit(rp.lat,rp.lon,ap.heading,
          {xPlus:0.0072,xMinus:0.0072,zPlus:0.013,zMinus:0.013}));
      });
      var tp0=offsetLatLon(ap.lat,ap.lon,ap.heading,0.016,-0.018);
      apFit=Math.min(apFit,footprintFit(tp0.lat,tp0.lon,ap.heading,
        {xPlus:0.0085,xMinus:0.0085,zPlus:0.0055,zMinus:0.0055}));
      if(apFit>=0.999) c._airportSpot=ap;
      else if(apFit>apBestFit){ apBestFit=apFit; apBest=ap; }
    }
    if(!c._airportSpot&&apBestFit>=0.97) c._airportSpot=apBest;
  }
  var airport=c._airportSpot;
  if(airport){
    [-0.045,0,0.045].forEach(function(off){
      var rp=offsetLatLon(airport.lat,airport.lon,airport.heading,0,off);
      reserve(rp.lat,rp.lon,airport.heading,
        {xPlus:0.0072,xMinus:0.0072,zPlus:0.013,zMinus:0.013});
    });
    var tp=offsetLatLon(airport.lat,airport.lon,airport.heading,0.016,-0.018);
    reserve(tp.lat,tp.lon,airport.heading,
      {xPlus:0.0085,xMinus:0.0085,zPlus:0.0055,zMinus:0.0055});
  }
  c._padSpot=null;
  if(c.tech>=88){
    var padBest=null,padBestFit=0;
    for(var pt=0;pt<24&&!c._padSpot;pt++){
      var pp=offsetLatLon(c.lat,c.lon,
        orient+4.05+pt*0.45*(pt%2?1:-1),0,
        [0.078,0.090,0.068][pt%3]);
      var ppCell=cellAt(pp.lat,pp.lon);
      if(!isLand(ppCell)||height[ppCell]-seaLevel>=0.34) continue;
      pp.heading=bearing(c.lat,c.lon,pp.lat,pp.lon);
      var ppFit=footprintFit(pp.lat,pp.lon,pp.heading,
        {xPlus:0.0175,xMinus:0.0175,zPlus:0.0175,zMinus:0.0175});
      if(ppFit>=0.999) c._padSpot=pp;
      else if(ppFit>padBestFit){ padBestFit=ppFit; padBest=pp; }
    }
    if(!c._padSpot&&padBestFit>=0.97) c._padSpot=padBest;
  }
  var pad=c._padSpot;
  if(pad) reserve(pad.lat,pad.lon,pad.heading,
    {xPlus:0.0175,xMinus:0.0175,zPlus:0.0175,zMinus:0.0175});
  /* Lotes: el centro manda; cada casa se encoge lo justo */
  var tribeColor=(typeof cityShadeColor==="function")?cityShadeColor(c):
    (tribe?tribe.color:"#ffffff");
  var lots=urbanLots(c,stage,R,identity);
  var count=Math.min(desiredCityLots(c),lots.length);
  var entries=[];
  for(var li=0;li<count;li++){
    var lot=lots[li];
    var bp=offsetLatLon(c.lat,c.lon,orient,lot.lx,lot.lz);
    if(!isLand(cellAt(bp.lat,bp.lon))){
      entries.push({lot:lot,skip:true}); continue;
    }
    /* Calleja de aire proporcional a la manzana */
    var lotMargin=Math.min(FOOTPRINT_MARGIN,(lot.spacing||0.0138)*0.06);
    if(stage>0&&lot.zone==="parque"){
      var ps=clamp((lot.spacing||0.0138)/0.0138,0.62,1.1);
      var pbox={xPlus:0.0078*ps,xMinus:0.0078*ps,
        zPlus:0.0078*ps,zMinus:0.0078*ps};
      var pk=footprintFit(bp.lat,bp.lon,lot.heading,pbox,lotMargin);
      if(pk<0.50){ entries.push({lot:lot,skip:true}); continue; }
      reserve(bp.lat,bp.lon,lot.heading,footprintScaleBox(pbox,pk),"lote");
      entries.push({lot:lot,scale:pk});
    }else if(stage===0){
      var s0=Math.min(1,(lot.spacing||0.0148)/0.0148);
      var chalf=(lot.zone==="admin"?0.0074:0.0064)*s0;
      var cbox={xPlus:chalf,xMinus:chalf,zPlus:chalf,zMinus:chalf};
      var ck=footprintFit(bp.lat,bp.lon,lot.heading,cbox,lotMargin);
      if(ck<0.50){ entries.push({lot:lot,skip:true}); continue; }
      reserve(bp.lat,bp.lon,lot.heading,footprintScaleBox(cbox,ck),"lote");
      entries.push({lot:lot,scale:s0*ck});
    }else{
      var spec=buildingSpec(c,lot,stage,identity,tribeColor);
      var totalK=1;
      for(var iter=0;iter<5;iter++){
        var k=footprintFit(bp.lat,bp.lon,lot.heading,buildingBox(spec),lotMargin);
        if(k>=0.999) break;
        totalK*=k; spec.w*=k; spec.d*=k;
        if(totalK<0.50) break;
      }
      if(totalK<0.50){ entries.push({lot:lot,skip:true}); continue; }
      reserve(bp.lat,bp.lon,lot.heading,buildingBox(spec),"lote");
      entries.push({lot:lot,spec:spec});
    }
  }
  return entries;
}
/* Campamentos de tribus sin ciudad: tiendas en anillo con aire
   entre ellas y sin caer sobre las casas de nadie. */
function allocateTribeCamps(){
  var byTribe={};
  humans.forEach(function(hu){
    (byTribe[hu.tribe]||(byTribe[hu.tribe]=[])).push(hu);
  });
  var camps=[];
  tribes.forEach(function(t){
    var hasCity=cities.some(function(c){ return c.tribe===t.id; });
    if(hasCity) return;
    var members=byTribe[t.id]||[];
    if(members.length<3) return;
    var lat=0,lon=0;
    members.forEach(function(hu){
      lat+=hu.lat;
      lon+=members[0].lon+lonDiff(hu.lon,members[0].lon);
    });
    lat/=members.length; lon=wrapLon(lon/members.length);
    if(!isLand(cellAt(lat,lon))) return;
    if(footprintFit(lat,lon,0,
      {xPlus:0.003,xMinus:0.003,zPlus:0.003,zMinus:0.003})<0.999)
      return; /* el centro cae dentro de una ciudad ajena */
    var camp={tribe:t,lat:lat,lon:lon,tents:[]};
    footprintRegister(lat,lon,0,
      {xPlus:0.0018,xMinus:0.0018,zPlus:0.0018,zMinus:0.0018});
    var totem=offsetLatLon(lat,lon,0,0.006,-0.004);
    footprintRegister(totem.lat,totem.lon,0,
      {xPlus:0.0024,xMinus:0.0024,zPlus:0.0024,zMinus:0.0024});
    var count=clamp(Math.round(members.length*0.8),3,12);
    for(var k=0;k<count;k++){
      var hut=k%3===2;
      var half=hut?0.0049:0.0046;
      var box={xPlus:half,xMinus:half,zPlus:half,zMinus:half};
      var best=null;
      for(var attempt=0;attempt<10;attempt++){
        var ang=k/count*Math.PI*2+hash2(t.id,k)*0.6+attempt*0.73;
        var dist=0.011+hash2(k,t.id*3)*0.011+(attempt%3)*0.0055;
        var p=offsetLatLon(lat,lon,ang,0,dist);
        if(!isLand(cellAt(p.lat,p.lon))) continue;
        var fit=footprintFit(p.lat,p.lon,ang+Math.PI,box);
        if(fit>=0.999){
          best={lat:p.lat,lon:p.lon,ang:ang,hut:hut,scale:1,seed:k};
          break;
        }
        if(fit>=0.62&&(!best||fit>best.scale))
          best={lat:p.lat,lon:p.lon,ang:ang,hut:hut,scale:fit,seed:k};
      }
      if(!best) continue;
      footprintRegister(best.lat,best.lon,best.ang+Math.PI,
        footprintScaleBox(box,best.scale),"tienda");
      camp.tents.push(best);
    }
    camps.push(camp);
  });
  return camps;
}
function rebuildSettlements(){
  if(!three.ready) return;
  ensureTemps();
  var parts=three.cityParts,frame=_frame;
  resetParts(parts);
  var connections=computeCityConnections();
  three.connections=connections;
  /* Fase 4: que detalle merece cada ciudad segun la camara y el
     presupuesto de la calidad adaptativa (ver planCityLOD). */
  var lodPlan=planCityLOD();

  var capitalNames={};
  tribes.forEach(function(t){
    var agg=nationAggregates(t);
    if(agg.capital){ capitalNames[agg.capital.name]=true; t.capitalName=agg.capital.name; }
  });
  /* Huella sin solapes: primero se reserva el suelo de todas las
     ciudades y campamentos; despues se dibuja sobre esa reserva.
     Ninguna casa, choza o tienda se monta sobre otra. */
  var footprintPlan=allocateAllFootprints(capitalNames);
  var allocations=footprintPlan.allocations;
  var tribeCamps=footprintPlan.tribeCamps;

  /* Campamentos de tribus sin ciudad todavia (solo de cerca) */
  if(lodPlan.alt<0.95) tribeCamps.forEach(function(camp){
    var t=camp.tribe;
    camp.tents.forEach(function(tent){
      setFrame(frame,tent.lat,tent.lon,tent.ang+Math.PI,0,1);
      var s=tent.scale;
      if(tent.hut){
        addPart(parts.hutWall,frame,0,0.0030*s,0,0.0070*s,0.0060*s,0.0070*s,shadeColor("#c8a878",0.95));
        addPart(parts.hutRoof,frame,0,0.0084*s,0,0.0094*s,0.0054*s,0.0094*s,shadeColor("#8a6a3d",1));
      }else{
        addPart(parts.tent,frame,0,0.0056*s,0,0.0088*s,0.0112*s,0.0088*s,
          mixColor("#d8c49a",t.color,0.30),0,hash2(tent.seed,9)*3,0);
      }
    });
    setFrame(frame,camp.lat,camp.lon,0,0,1);
    addPart(parts.fireGlow,frame,0,0.0016,0,0.0032,0.0026,0.0032,"#ffb02e");
    addPart(parts.totem,frame,0.006,0.006,-0.004,0.0016,0.012,0.0016,shadeColor(t.color,1));
    addPart(parts.awning,frame,0.006,0.0132,-0.004,0.0042,0.0032,0.0042,shadeColor(t.color,1.1));
  });
  /* Territorio por zonas primero y de cerca a lejos: si el
     presupuesto de instancias aprieta, la ciudad que miras nunca
     se queda sin su mapa urbano. */
  cities.slice().sort(function(a,b){
    var da=lodPlan.byName[a.name]?lodPlan.byName[a.name].detail:-1;
    var db=lodPlan.byName[b.name]?lodPlan.byName[b.name].detail:-1;
    return db-da;
  }).forEach(function(c){
    var item=lodPlan.byName[c.name]||{detail:2};
    if(item.detail<0) return;
    var tribe=tribes[c.tribe];
    emitCityTerritory(parts,c,cityIdentity(c),
      (typeof cityShadeColor==="function")?cityShadeColor(c):
      (tribe?tribe.color:"#ffffff"),item.detail);
  });
  cities.forEach(function(c){
    var tribe=tribes[c.tribe];
    /* Tono propio de la ciudad dentro del color de su pais */
    var tribeColor=(typeof cityShadeColor==="function")?cityShadeColor(c):
      (tribe?tribe.color:"#ffffff");
    var isCapital=!!capitalNames[c.name];
    var stage=cityStageIndex(c);
    var R=cityRadius(c);
    var orient=c.orientation;
    var identity=cityIdentity(c);
    var roofColors=identity.roofs.concat(identity.roofs);
    var lodItem=lodPlan.byName[c.name]||{detail:2,lots:desiredCityLots(c)};
    var detail=lodItem.detail;
    c._lodDetail=detail;

    if(detail<0) return; /* sector descargado tras el planeta */
    if(detail===0){
      /* Visible pero lejos: mancha urbana y silueta, nada mas */
      emitCityStain(parts,c,stage,R,identity,tribeColor);
      return;
    }

    /* Fase 2: plaza, avenidas, anillos y calles secundarias */
    addCityStreets(parts,c,stage,R,identity,detail);

    /* Fases 1+2: lotes por barrio, del centro hacia fuera, sobre
       la huella ya reservada sin solapes. Al crecer la poblacion
       aparecen barrios nuevos en el borde sin que ningun edificio
       cambie de sitio ni de aspecto; lo que cae al agua no se
       construye y la ciudad crece a lo largo de la costa. */
    var alloc=allocations[c.name]||[];
    var lotCount=Math.min(lodItem.lots,alloc.length);
    for(var li=0;li<lotCount;li++){
      var entry=alloc[li];
      if(entry.skip) continue;
      var lot=entry.lot;
      var bp=offsetLatLon(c.lat,c.lon,orient,lot.lx,lot.lz);
      setFrame(frame,bp.lat,bp.lon,lot.heading,0,1);
      if(stage>0&&lot.zone==="parque")
        emitParkLot(parts,frame,c,lot,identity,detail,entry.scale);
      else if(stage===0)
        emitCampLot(parts,frame,c,lot,stage,tribeColor,detail,entry.scale);
      else emitBuilding(parts,frame,entry.spec,detail);
    }

    /* Hito central segun la etapa (completo solo con detalle) */
    if(detail>=2){
    setFrame(frame,c.lat,c.lon,orient,0,1);
    if(stage===0){
      addPart(parts.fireGlow,frame,0,0.0018,0,0.0036,0.0030,0.0036,"#ffb02e");
      addPart(parts.totem,frame,0.0075,0.0075,-0.005,0.0018,0.015,0.0018,shadeColor(tribeColor,1));
      addPart(parts.awning,frame,0.0075,0.0166,-0.005,0.0050,0.0038,0.0050,shadeColor(tribeColor,1.12));
      addPart(parts.tent,frame,-0.009,0.0055,-0.006,0.0105,0.0110,0.0105,
        mixColor("#e2d0a8",tribeColor,0.42));
    }else if(stage===1){
      /* Pozo con tejadillo */
      addPart(parts.hutWall,frame,0,0.0016,0,0.0046,0.0032,0.0046,shadeColor("#9a8d7a",1));
      addPart(parts.roofPrism,frame,0,0.0052,0,0.0062,0.0028,0.0052,shadeColor(roofColors[1],1));
      addPart(parts.column,frame,-0.0024,0.0028,0,0.0009,0.0056,0.0009,shadeColor("#6b4426",1));
      addPart(parts.column,frame,0.0024,0.0028,0,0.0009,0.0056,0.0009,shadeColor("#6b4426",1));
    }else if(stage===2){
      /* Templo con columnas y aguja */
      addPart(parts.houseStone,frame,0,0.0048,-0.002,0.0105,0.0096,0.0085,[1.02,1.0,0.96]);
      addPart(parts.roofPrism,frame,0,0.0096,-0.002,0.0120,0.0046,0.0100,shadeColor(tribeColor,0.92));
      for(var col=-1.5;col<=1.5;col++){
        addPart(parts.column,frame,col*0.0030,0.0042,0.0042,0.0013,0.0084,0.0013,shadeColor("#e8e0cc",1));
      }
      addPart(parts.tower,frame,0,0.0115,-0.006,0.0036,0.023,0.0036,[1,1,1]);
      addPart(parts.spire,frame,0,0.0265,-0.006,0.0048,0.0080,0.0048,shadeColor(tribeColor,1.05));
      addPart(parts.lightBall,frame,0,0.0315,-0.006,0.0018,0.0018,0.0018,"#ffd166");
    }else if(stage===3){
      /* Ayuntamiento con torre del reloj */
      addPart(parts.houseModern,frame,0,0.0075,-0.002,0.0135,0.015,0.0095,[1.03,1.02,1.0]);
      addPart(parts.roofSlab,frame,0,0.0156,-0.002,0.0145,0.0012,0.0105,shadeColor(roofColors[3],1));
      for(var col2=-2;col2<=2;col2++){
        addPart(parts.column,frame,col2*0.0028,0.0048,0.0046,0.0014,0.0096,0.0014,shadeColor("#e8e0cc",1));
      }
      addPart(parts.tower,frame,0,0.016,-0.007,0.0042,0.032,0.0042,[1,1,1]);
      addPart(parts.spire,frame,0,0.036,-0.007,0.0056,0.009,0.0056,shadeColor(tribeColor,1.05));
      addPart(parts.lightBall,frame,0,0.027,-0.0046,0.0032,0.0032,0.0012,"#fff3cf");
    }else{
      /* Torre insignia de cristal */
      var towerH=stage===5?0.052:0.042;
      addPart(parts.skyscraper,frame,0,towerH/2,0,0.0085,towerH,0.0085,
        mixColor("#ffffff",tribeColor,0.22));
      addPart(parts.spire,frame,0,towerH+0.005,0,0.0032,0.010,0.0032,shadeColor(tribeColor,1.1));
      addPart(parts.lightBall,frame,0,towerH+0.0108,0,0.0020,0.0020,0.0020,"#ff5d73");
      addPart(parts.houseModern,frame,0.009,0.006,0.004,0.010,0.012,0.008,[1,1,1]);
      addPart(parts.houseModern,frame,-0.009,0.005,0.004,0.009,0.010,0.008,[0.96,0.96,0.96]);
    }

    }else if(detail===1&&stage>=2){
      setFrame(frame,c.lat,c.lon,orient,0,1);
      var silH=stage>=4?0.046:stage===3?0.034:0.026;
      addPart(parts.massing,frame,0,silH/2,0,0.0085,silH,0.0085,
        mixColor("#ffffff",tribeColor,0.25));
      addPart(parts.spire,frame,0,silH+0.004,0,0.0042,0.008,0.0042,shadeColor(tribeColor,1.05));
    }

    /* Bandera nacional en cada ciudad; en la capital, la grande */
    if(stage>=1&&detail>=2){
      setFrame(frame,c.lat,c.lon,orient,0,1);
      var flagH=isCapital?(stage>=4?0.058:stage===3?0.044:stage===2?0.036:0.020):
        (stage>=3?0.030:0.022);
      emitNationFlag(parts,frame,tribe,0.0105,-0.008,flagH,isCapital?0.0082:0.0062);
      if(isCapital&&stage>=2){
        /* Cupula de la capital apartada del hito: ni se tocan */
        addPart(parts.dome,frame,-0.0155,0.0095,0.013,0.0090,0.0062,0.0090,shadeColor(tribeColor,0.95));
        addPart(parts.houseStone,frame,-0.0155,0.0042,0.013,0.0095,0.0084,0.0085,[1.02,1.0,0.96]);
      }
    }
    /* Cuartel visible si la nación está en guerra o es militarista */
    if(stage>=2&&detail>=2&&tribe&&(tribe.atWar.length>0||tribe.policy==="militar")){
      var barSpot=c._barSpot!==undefined?c._barSpot:
        offsetLatLon(c.lat,c.lon,orient+2.6,0,R*0.92);
      if(barSpot&&isLand(cellAt(barSpot.lat,barSpot.lon))){
        setFrame(frame,barSpot.lat,barSpot.lon,orient+0.5,0,1);
        addPart(parts.houseStone,frame,0,0.0036,0,0.0135,0.0072,0.0075,[0.96,0.94,0.90]);
        addPart(parts.roofPrism,frame,0,0.0072,0,0.0148,0.0036,0.0086,shadeColor("#4a5a48",1));
        addPart(parts.tower,frame,-0.0085,0.007,0,0.0042,0.014,0.0042,[1,1,1]);
        addPart(parts.tower,frame,0.0085,0.007,0,0.0042,0.014,0.0042,[1,1,1]);
        addPart(parts.column,frame,0,0.010,0.006,0.0007,0.020,0.0007,shadeColor("#e8ecf0",1));
        addPart(parts.craneArm,frame,0.0034,0.0182,0.006,0.0068,0.0038,0.00045,shadeColor(tribeColor,1.1));
      }
    }

    /* Muralla solo si la defensa construida ya la sostiene: la
       tecnología por sí sola no levanta piedra ni torres. */
    var tribeObj=tribes[c.tribe];
    var defenseBuilt=(typeof ensureCityDefense==="function")?
      ensureCityDefense(c).built:0;
    var wallCompleteness=clamp(defenseBuilt/38,0,1);
    var hasWall=c.tech<82&&stage>=2&&
      (c.structures.indexOf("muralla")>=0||defenseBuilt>=14);
    if(hasWall&&stage>=2&&detail>=2){
      var wallR=R*1.10,wallSegs=detail>=3?34:22,prevW=null;
      for(var ws=0;ws<=wallSegs;ws++){
        var wa=ws/wallSegs*Math.PI*2;
        var wp=offsetLatLon(c.lat,c.lon,orient,Math.cos(wa)*wallR,Math.sin(wa)*wallR);
        if(prevW&&ws%34!==17){
          var wmLat=(prevW.lat+wp.lat)/2,wmLon=prevW.lon+lonDiff(wp.lon,prevW.lon)/2;
          if(wallCompleteness>=0.92||((ws*7)%10)/10<wallCompleteness){
           /* La muralla rodea las casas: donde una casa del borde
              ya ocupa el paso, el tramo se abre en vez de cruzarla */
           if(isLand(cellAt(wmLat,wmLon))&&
              footprintPointClear(wmLat,wrapLon(wmLon),0.0016)){
            setFrame(frame,wmLat,wrapLon(wmLon),bearing(prevW.lat,prevW.lon,wp.lat,wp.lon),0,1);
            var segLen=angDist(prevW.lat,prevW.lon,wp.lat,wp.lon)*1.05;
            addPart(parts.wall,frame,0,0.0042,0,0.0022,0.0084,segLen,[0.98,0.96,0.92]);
           }
          }
        }
        if(ws%9===0&&isLand(cellAt(wp.lat,wp.lon))&&
           footprintPointClear(wp.lat,wp.lon,0.0032)){
          setFrame(frame,wp.lat,wp.lon,orient+wa,0,1);
          addPart(parts.tower,frame,0,0.0068,0,0.0046,0.0136,0.0046,[1,1,1]);
          addPart(parts.spire,frame,0,0.0162,0,0.0058,0.0060,0.0058,shadeColor(roofColors[stage],1));
        }
        prevW=wp;
      }
    }

    /* Edad Espacial/Futurista: anillo de escudo solo cuando los
       nodos urbanos están construidos, no al cruzar el nivel. */
    if(c.tech>=93&&detail>=3&&
       (c.structures.indexOf("escudoCiudad")>=0||defenseBuilt>=82)){
      var shieldSegs=detail>=4?36:24;
      for(var shI=0;shI<shieldSegs;shI++){
        var shA=shI/shieldSegs*Math.PI*2;
        var shP=offsetLatLon(c.lat,c.lon,orient,Math.cos(shA)*R*1.08,Math.sin(shA)*R*1.08);
        if(!isLand(cellAt(shP.lat,shP.lon))) continue;
        if(!footprintPointClear(shP.lat,shP.lon,0.0012)) continue;
        setFrame(frame,shP.lat,shP.lon,orient+shA,0,1);
        addPart(parts.lightBall,frame,0,0.010,0,0.0016,0.0016,0.0016,
          c.tech>=97?"#7fe8d8":"#bfe6ff");
        if(shI%3===0) addPart(parts.column,frame,0,0.004,0,0.0007,0.008,0.0007,
          shadeColor("#5a6a7a",1));
      }
    }
    /* Especializacion y obras que la ciudad decidio construir */
    var specSpot=c._specSpot!==undefined?c._specSpot:
      offsetLatLon(c.lat,c.lon,orient+0.9,R*0.62,R*0.34);
    if(detail>=2&&specSpot&&isLand(cellAt(specSpot.lat,specSpot.lon))){
      setFrame(frame,specSpot.lat,specSpot.lon,orient+0.4,0,1);
      if(c.spec==="agrícola"&&stage>=1){
        /* Molino de viento */
        addPart(parts.windmillTower,frame,0,0.008,0,0.0058,0.016,0.0058,[1,1,1]);
        addPart(parts.spire,frame,0,0.0185,0,0.0068,0.0055,0.0068,shadeColor(roofColors[1],1));
        for(var bl=0;bl<4;bl++){
          var ba=bl*Math.PI/2+0.5;
          addPart(parts.windmillBlade,frame,
            Math.sin(ba)*0.0058,0.0145+Math.cos(ba)*0.0058,0.0038,
            0.0024,0.0115,0.0005,shadeColor("#f2ead8",1),0,0,-ba);
        }
        addPart(parts.barn,frame,0.010,0.0042,0.004,0.0095,0.0084,0.0075,[1.05,0.72,0.66]);
        addPart(parts.roofPrism,frame,0.010,0.0084,0.004,0.0108,0.0044,0.0088,shadeColor("#7a3a2c",1));
        addPart(parts.silo,frame,-0.009,0.006,-0.003,0.0042,0.012,0.0042,shadeColor("#c8ccd2",1));
        addPart(parts.dome,frame,-0.009,0.012,-0.003,0.0044,0.0032,0.0044,shadeColor("#8a929c",1));
      }else if(c.spec==="minera"&&stage>=1){
        /* Mina: bocamina oscura y castillete */
        addPart(parts.stall,frame,0,0.0032,0,0.009,0.0064,0.006,shadeColor("#4a4038",1));
        addPart(parts.cranePost,frame,-0.004,0.009,0.004,0.0014,0.018,0.0014,shadeColor("#6b5a44",1),0,0,0.28);
        addPart(parts.cranePost,frame,0.004,0.009,0.004,0.0014,0.018,0.0014,shadeColor("#6b5a44",1),0,0,-0.28);
        addPart(parts.craneArm,frame,0,0.0175,0.004,0.010,0.0014,0.0014,shadeColor("#6b5a44",1));
        addPart(parts.container,frame,0.009,0.0022,0.006,0.007,0.0044,0.0036,shadeColor("#8a6a48",1));
        addPart(parts.container,frame,-0.009,0.0022,0.006,0.007,0.0044,0.0036,shadeColor("#5a6a72",1));
      }else if(c.spec==="artesana"&&stage>=2){
        for(var ch=0;ch<3;ch++){
          addPart(parts.houseStone,frame,(ch-1)*0.010,0.0048,0,0.0082,0.0096,0.0076,[0.98,0.95,0.92]);
          addPart(parts.roofPrism,frame,(ch-1)*0.010,0.0096,0,0.0094,0.0042,0.0088,shadeColor(roofColors[2],1));
          addPart(parts.chimney,frame,(ch-1)*0.010+0.002,0.014,0,0.0018,0.009,0.0018,shadeColor("#9a5a48",1));
        }
      }
    }
    if(detail>=2) c.structures.forEach(function(id,idx){
      var a2=orient+idx*1.35+2.1;
      var spot=(c._structureSpots&&c._structureSpots[idx])||
        offsetLatLon(c.lat,c.lon,a2,0,R*0.90);
      if(!isLand(cellAt(spot.lat,spot.lon))) return;
      setFrame(frame,spot.lat,spot.lon,
        spot.heading!==undefined?spot.heading:a2+Math.PI/2,0,1);
      if(id==="granero"){
        addPart(parts.barn,frame,0,0.0046,0,0.0105,0.0092,0.0085,[1.02,0.80,0.70]);
        addPart(parts.roofPrism,frame,0,0.0092,0,0.0120,0.0048,0.0098,shadeColor("#8a4a30",1));
        addPart(parts.silo,frame,0.008,0.007,0,0.0046,0.014,0.0046,shadeColor("#d2d6da",1));
        addPart(parts.dome,frame,0.008,0.014,0,0.0048,0.0034,0.0048,shadeColor("#98a0a8",1));
      }else if(id==="biblioteca"){
        addPart(parts.houseStone,frame,0,0.006,0,0.011,0.012,0.009,[1.04,1.02,0.98]);
        addPart(parts.roofPrism,frame,0,0.012,0,0.0126,0.0044,0.0104,shadeColor("#4a6a8a",1));
        for(var lc=-1.5;lc<=1.5;lc++) addPart(parts.column,frame,lc*0.0032,0.005,0.0056,0.0014,0.010,0.0014,shadeColor("#f0e8d8",1));
      }else if(id==="mercado"){
        for(var ms=0;ms<6;ms++){
          var ma=ms/6*Math.PI*2;
          addPart(parts.stall,frame,Math.cos(ma)*0.0085,0.0020,Math.sin(ma)*0.0085,0.0050,0.0040,0.0038,[1,1,1],0,-ma,0);
          addPart(parts.awning,frame,Math.cos(ma)*0.0085,0.0080,Math.sin(ma)*0.0085,0.0068,0.0030,0.0068,
            shadeColor([tribeColor,"#ffb02e","#2ee6b8","#ff8fab"][ms%4],1.05),0,-ma,0);
        }
      }else if(id==="altar"){
        /* Altar a El Primero: piramide escalonada con luz dorada,
           estandartes de la nacion y ofrendas. Te adoran aqui. */
        addPart(parts.houseStone,frame,0,0.0022,0,0.016,0.0044,0.016,[1.05,1.0,0.92]);
        addPart(parts.houseStone,frame,0,0.0058,0,0.012,0.0036,0.012,[1.06,1.02,0.94]);
        addPart(parts.houseStone,frame,0,0.0088,0,0.008,0.0032,0.008,[1.07,1.03,0.95]);
        addPart(parts.dome,frame,0,0.0106,0,0.0058,0.0046,0.0058,shadeColor("#ffd166",1.05));
        addPart(parts.lightBall,frame,0,0.0158,0,0.0026,0.0026,0.0026,"#ffd166");
        addPart(parts.column,frame,-0.0095,0.007,0.0075,0.0008,0.014,0.0008,shadeColor("#e8ecf0",1));
        addPart(parts.craneArm,frame,-0.0068,0.0124,0.0075,0.0054,0.0034,0.00045,shadeColor(tribeColor,1.12));
        addPart(parts.column,frame,0.0095,0.007,0.0075,0.0008,0.014,0.0008,shadeColor("#e8ecf0",1));
        addPart(parts.craneArm,frame,0.0122,0.0124,0.0075,0.0054,0.0034,0.00045,shadeColor("#ffd166",1.05));
        for(var of2=-1;of2<=1;of2++)
          addPart(parts.lightBall,frame,of2*0.004,0.0034,0.0095,0.0016,0.0016,0.0016,"#ffb02e");
      }else if(id==="templo"){
        addPart(parts.houseStone,frame,0,0.0055,0,0.0095,0.011,0.008,[1.03,1.01,0.97]);
        addPart(parts.dome,frame,0,0.011,0,0.0095,0.0065,0.0095,shadeColor(tribeColor,1.05));
        addPart(parts.lightBall,frame,0,0.0185,0,0.0020,0.0020,0.0020,"#ffd166");
      }else if(id==="observatorio"){
        addPart(parts.tower,frame,0,0.008,0,0.0062,0.016,0.0062,[1,1,1]);
        addPart(parts.dome,frame,0,0.016,0,0.0072,0.0058,0.0072,shadeColor("#dfe6ee",1));
        addPart(parts.cranePost,frame,0,0.0195,0.003,0.0018,0.010,0.0018,shadeColor("#3a4656",1),0.85,0,0);
      }else if(id==="escuela"){
        addPart(parts.houseModern,frame,0,0.0048,0,0.0115,0.0096,0.0085,[1.04,1.0,0.92]);
        addPart(parts.roofPrism,frame,0,0.0096,0,0.0128,0.0038,0.0098,shadeColor("#c96a3b",1));
        addPart(parts.column,frame,0.008,0.0075,0.005,0.0007,0.015,0.0007,shadeColor("#e8ecf0",1));
        addPart(parts.craneArm,frame,0.0108,0.0138,0.005,0.0056,0.0032,0.0004,shadeColor(tribeColor,1.1));
        for(var sc3=-1;sc3<=1;sc3++) addPart(parts.awning,frame,sc3*0.008,0.0080,0.0075,0.0064,0.0058,0.0064,shadeColor("#2e9e57",1));
      }else if(id==="hospital"){
        addPart(parts.houseModern,frame,0,0.0075,0,0.011,0.015,0.009,[1.06,1.06,1.04]);
        addPart(parts.roofSlab,frame,0,0.0156,0,0.0118,0.0012,0.0098,shadeColor("#c93b3b",1));
        addPart(parts.stall,frame,0,0.0115,0.0048,0.0048,0.0016,0.0006,shadeColor("#c93b3b",1));
        addPart(parts.stall,frame,0,0.0115,0.0048,0.0016,0.0048,0.0006,shadeColor("#c93b3b",1));
        addPart(parts.lightBall,frame,0.007,0.0168,0,0.0016,0.0016,0.0016,"#ff5d73");
      }else if(id==="cuartel"){
        addPart(parts.houseStone,frame,0,0.0046,0,0.014,0.0092,0.0085,[0.96,0.94,0.90]);
        addPart(parts.roofPrism,frame,0,0.0092,0,0.0154,0.0044,0.0098,shadeColor("#4a5a48",1));
        addPart(parts.tower,frame,-0.009,0.0075,0,0.0044,0.015,0.0044,[1,1,1]);
        addPart(parts.tower,frame,0.009,0.0075,0,0.0044,0.015,0.0044,[1,1,1]);
        addPart(parts.column,frame,0,0.011,0.0065,0.0007,0.022,0.0007,shadeColor("#e8ecf0",1));
        addPart(parts.craneArm,frame,0.0036,0.0198,0.0065,0.0072,0.0040,0.00045,shadeColor(tribeColor,1.1));
      }else if(id==="fabrica"){
        addPart(parts.barn,frame,0,0.0050,0,0.013,0.010,0.0095,[0.92,0.88,0.84]);
        addPart(parts.roofSlab,frame,0,0.0104,0,0.0138,0.0012,0.0103,shadeColor("#5a6472",1));
        for(var fc=0;fc<3;fc++) addPart(parts.chimney,frame,-0.004+fc*0.004,0.0135,-0.002,0.0019,0.016,0.0019,shadeColor("#9a5a48",1));
        for(var fct=0;fct<4;fct++) addPart(parts.container,frame,-0.009+fct*0.006,0.0028,0.0075,0.0054,0.0056,0.0032,
          shadeColor(["#c93b3b","#2e7ab8","#2e9e57","#e08a2e"][fct],1));
      }else if(id==="parque"){
        addPart(parts.plaza,frame,0,0.0006,0,0.020,0.020,1,[0.55,0.85,0.55],-Math.PI/2,0,0);
        for(var pk=0;pk<6;pk++){
          var pa=pk/6*Math.PI*2;
          addPart(parts.column,frame,Math.cos(pa)*0.0072,0.0028,Math.sin(pa)*0.0072,0.0011,0.0056,0.0011,shadeColor("#6b4426",1));
          addPart(parts.awning,frame,Math.cos(pa)*0.0072,0.0078,Math.sin(pa)*0.0072,0.0076,0.0058,0.0076,shadeColor("#2e9e57",1));
        }
        addPart(parts.lightBall,frame,0,0.0032,0,0.0026,0.0026,0.0026,"#8ecbff");
      }else if(id==="farolas"){
        for(var fl=0;fl<6;fl++){
          var fa2=fl/6*Math.PI*2;
          addPart(parts.column,frame,Math.cos(fa2)*0.009,0.0042,Math.sin(fa2)*0.009,0.0006,0.0084,0.0006,shadeColor("#39424e",1));
          addPart(parts.lightBall,frame,Math.cos(fa2)*0.009,0.0088,Math.sin(fa2)*0.009,0.0017,0.0017,0.0017,"#ffe9a8");
        }
      }else if(id==="universidad"){
        addPart(parts.houseStone,frame,0,0.0065,0,0.013,0.013,0.010,[1.05,1.02,0.96]);
        addPart(parts.dome,frame,0,0.013,0,0.0085,0.006,0.0085,shadeColor("#2e7ab8",1.05));
        for(var uc=-2;uc<=2;uc++) addPart(parts.column,frame,uc*0.0028,0.0055,0.0062,0.0013,0.011,0.0013,shadeColor("#f0e8d8",1));
        addPart(parts.lightBall,frame,0,0.0195,0,0.0019,0.0019,0.0019,"#8ecbff");
      }else if(id==="comisaria"){
        addPart(parts.houseModern,frame,0,0.0055,0,0.011,0.011,0.009,[0.94,0.97,1.05]);
        addPart(parts.roofSlab,frame,0,0.0114,0,0.0118,0.0012,0.0098,shadeColor("#24406e",1));
        addPart(parts.stall,frame,0,0.0088,0.0048,0.0046,0.0022,0.0006,shadeColor("#2e7ab8",1.1));
        addPart(parts.lightBall,frame,-0.006,0.0132,0,0.0016,0.0016,0.0016,"#ff5d73");
        addPart(parts.lightBall,frame,0.006,0.0132,0,0.0016,0.0016,0.0016,"#4da3ff");
      }else if(id==="bomberos"){
        addPart(parts.barn,frame,0,0.005,0,0.012,0.010,0.009,[1.04,0.92,0.88]);
        addPart(parts.roofSlab,frame,0,0.0104,0,0.0128,0.0012,0.0098,shadeColor("#b8322a",1));
        for(var bd=-1;bd<=1;bd++) addPart(parts.stall,frame,bd*0.0038,0.0034,0.0048,0.0032,0.0068,0.0006,shadeColor("#d63a2e",1.05));
        addPart(parts.tower,frame,0.0085,0.009,0,0.0036,0.018,0.0036,[1,1,1]);
        addPart(parts.lightBall,frame,0.0085,0.019,0,0.0018,0.0018,0.0018,"#ffb02e");
      }else if(id==="centroTecnologico"){
        addPart(parts.houseModern,frame,-0.005,0.008,0,0.007,0.016,0.007,shadeColor("#7fc4e8",1));
        addPart(parts.houseModern,frame,0.005,0.011,0,0.007,0.022,0.007,shadeColor("#9fd8f2",1));
        addPart(parts.dome,frame,0,0.007,-0.006,0.009,0.007,0.009,shadeColor("#2ee6b8",0.95));
        addPart(parts.cranePost,frame,0.005,0.026,0,0.0012,0.010,0.0012,shadeColor("#39424e",1));
        addPart(parts.lightBall,frame,0.005,0.0315,0,0.0019,0.0019,0.0019,"#2ee6b8");
      }else if(id==="zonaMilitar"){
        addPart(parts.houseStone,frame,0,0.0050,0,0.015,0.010,0.0095,[0.94,0.95,0.90]);
        addPart(parts.roofPrism,frame,0,0.010,0,0.0164,0.0046,0.0108,shadeColor("#3f4a3a",1));
        addPart(parts.tower,frame,-0.010,0.009,0.004,0.0046,0.018,0.0046,[1,1,1]);
        addPart(parts.tower,frame,0.010,0.009,0.004,0.0046,0.018,0.0046,[1,1,1]);
        addPart(parts.wall,frame,0,0.0034,0.0085,0.024,0.0068,0.0016,shadeColor("#6b7263",1));
        addPart(parts.column,frame,0,0.012,-0.006,0.0007,0.024,0.0007,shadeColor("#e8ecf0",1));
        addPart(parts.craneArm,frame,0.0038,0.0215,-0.006,0.0076,0.0042,0.00045,shadeColor(tribeColor,1.1));
      }else if(id==="redDefensa"){
        /* Refugios, radar y baterías: defensa conectada visible */
        addPart(parts.houseModern,frame,0,0.0042,0,0.015,0.0084,0.010,
          shadeColor("#5a6a72",1));
        addPart(parts.roofSlab,frame,0,0.0088,0,0.016,0.0012,0.011,
          shadeColor("#39424e",1));
        addPart(parts.dome,frame,-0.007,0.0098,-0.002,0.006,0.004,0.006,
          shadeColor("#8ecbff",0.95));
        addPart(parts.cranePost,frame,0.007,0.014,-0.002,0.0012,0.020,0.0012,
          shadeColor("#39424e",1));
        addPart(parts.lightBall,frame,0.007,0.0245,-0.002,0.002,0.002,0.002,
          "#7fe8d8");
        for(var rb=-1;rb<=1;rb++){
          addPart(parts.tower,frame,rb*0.009,0.006,0.007,0.0038,0.012,0.0038,[1,1,1]);
          addPart(parts.cranePost,frame,rb*0.009,0.014,0.009,0.001,0.009,0.001,
            shadeColor("#2e3d4a",1),0.72,0,0);
        }
      }else if(id==="escudoCiudad"){
        /* Nodos de escudo urbano coordinados con órbita */
        addPart(parts.houseModern,frame,0,0.006,0,0.013,0.012,0.010,
          shadeColor("#bfe6ff",0.95));
        addPart(parts.dome,frame,0,0.014,0,0.010,0.006,0.010,
          shadeColor("#7fe8d8",0.95));
        for(var sn=0;sn<6;sn++){
          var sa=sn/6*Math.PI*2;
          addPart(parts.column,frame,Math.cos(sa)*0.011,0.007,Math.sin(sa)*0.011,
            0.0008,0.014,0.0008,shadeColor("#5a6a7a",1));
          addPart(parts.lightBall,frame,Math.cos(sa)*0.011,0.015,Math.sin(sa)*0.011,
            0.0018,0.0018,0.0018,"#7fe8d8");
        }
        addPart(parts.lightBall,frame,0,0.020,0,0.0024,0.0024,0.0024,"#bfe6ff");
      }else if(id==="baseMilitar"){
        /* Base militar (mv-34): pista, hangares, torre de control
           y aviones de guerra estacionados si ya hay aviacion */
        addPart(parts.runway,frame,-0.006,0.0007,0,0.009,0.052,1,[1,1,1],-Math.PI/2,0,0);
        for(var rl2=0;rl2<5;rl2++){
          addPart(parts.lightBall,frame,-0.0115,0.0012,-0.022+rl2*0.011,0.0011,0.0011,0.0011,"#ffe9a8");
          addPart(parts.lightBall,frame,-0.0005,0.0012,-0.022+rl2*0.011,0.0011,0.0011,0.0011,"#ffe9a8");
        }
        for(var hg=0;hg<2;hg++){
          addPart(parts.barn,frame,0.009,0.0042,-0.011+hg*0.017,0.011,0.0084,0.013,
            shadeColor("#5a6b52",1));
          addPart(parts.roofPrism,frame,0.009,0.0084,-0.011+hg*0.017,0.0122,0.0042,0.0142,
            shadeColor("#3f4a3a",1));
          addPart(parts.stall,frame,0.0032,0.0034,-0.011+hg*0.017,0.0006,0.0068,0.009,
            shadeColor("#2e3d2a",1));
        }
        addPart(parts.tower,frame,0.010,0.009,0.014,0.0034,0.018,0.0034,[1,1,1]);
        addPart(parts.terminal,frame,0.010,0.0195,0.014,0.0056,0.0034,0.0056,[0.75,0.88,1.0]);
        addPart(parts.lightBall,frame,0.010,0.0222,0.014,0.0014,0.0014,0.0014,"#ff5d73");
        addPart(parts.column,frame,0.014,0.010,-0.016,0.0007,0.020,0.0007,shadeColor("#e8ecf0",1));
        addPart(parts.craneArm,frame,0.0172,0.0182,-0.016,0.0064,0.0036,0.00045,shadeColor(tribeColor,1.1));
        if(c.tech>=82){
          var jetCount=(typeof arsenalState==="function")?
            Math.min(3,arsenalState(c).jets):2;
          for(var jt=0;jt<jetCount;jt++){
            var jx=0.0015,jz=-0.014+jt*0.013;
            addPart(parts.planeBody,frame,jx,0.0022,jz,0.0022,0.011,0.0022,
              shadeColor("#9aa6b4",1),Math.PI/2,0,0);
            addPart(parts.planeWing,frame,jx-0.0042,0.0018,jz-0.001,0.0072,0.00045,0.0026,
              shadeColor(tribeColor,1),0,0.55,0.08);
            addPart(parts.planeWing,frame,jx+0.0042,0.0018,jz-0.001,0.0072,0.00045,0.0026,
              shadeColor(tribeColor,1),0,-0.55,-0.08);
            addPart(parts.planeTail,frame,jx,0.0036,jz-0.0052,0.00045,0.003,0.0016,
              shadeColor(tribeColor,1));
          }
        }
      }else if(id==="bateriaMisiles"){
        /* Lanzamisiles antiaereos (mv-34): lanzadores inclinados,
           radar girando en su mastil y almacen de misiles */
        addPart(parts.houseModern,frame,0,0.0036,-0.006,0.014,0.0072,0.008,
          shadeColor("#5a6a72",1));
        addPart(parts.roofSlab,frame,0,0.0076,-0.006,0.015,0.0012,0.009,
          shadeColor("#39424e",1));
        addPart(parts.cranePost,frame,-0.009,0.011,-0.006,0.0011,0.022,0.0011,
          shadeColor("#39424e",1));
        addPart(parts.dome,frame,-0.009,0.0225,-0.006,0.0058,0.0036,0.0058,
          shadeColor("#8ecbff",0.95));
        addPart(parts.lightBall,frame,-0.009,0.0252,-0.006,0.0016,0.0016,0.0016,"#7fe8d8");
        var launcherCount=(typeof arsenalState==="function")?
          clamp(arsenalState(c).launchers,1,4):3;
        for(var lm=0;lm<launcherCount;lm++){
          var lx=(lm-(launcherCount-1)/2)*0.0095;
          addPart(parts.container,frame,lx,0.0022,0.006,0.0068,0.0044,0.0042,
            shadeColor("#4a5a48",1));
          for(var tube=0;tube<3;tube++){
            addPart(parts.cranePost,frame,lx+(tube-1)*0.0022,0.0075,0.0075,
              0.0013,0.011,0.0013,shadeColor("#dfe6ee",1),0.72,0,0);
            addPart(parts.lightBall,frame,lx+(tube-1)*0.0022,0.0118,0.0112,
              0.0012,0.0012,0.0012,"#ffb02e");
          }
        }
        addPart(parts.wall,frame,0,0.0028,0.0135,0.026,0.0056,0.0014,
          shadeColor("#6b7263",1));
      }else if(id==="siloNuclear"){
        /* Silo nuclear (mv-34): compuerta blindada en el suelo,
           bunker de mando, luces de aviso y su simbolo de peligro */
        addPart(parts.launchPad,frame,0,0.0007,0.002,0.020,0.020,1,
          shadeColor("#4a525e",1),-Math.PI/2,0,0);
        addPart(parts.dome,frame,0,0.0022,0.002,0.011,0.0038,0.011,
          shadeColor("#8a929c",1));
        addPart(parts.stall,frame,0,0.0046,0.002,0.0058,0.0012,0.0058,
          shadeColor("#ffd166",1));
        addPart(parts.stall,frame,0,0.0047,0.002,0.0016,0.0013,0.0016,
          shadeColor("#39424e",1));
        addPart(parts.houseModern,frame,-0.010,0.0036,-0.007,0.009,0.0072,0.007,
          shadeColor("#5a6472",1));
        addPart(parts.roofSlab,frame,-0.010,0.0076,-0.007,0.010,0.0012,0.008,
          shadeColor("#39424e",1));
        addPart(parts.cranePost,frame,0.010,0.008,-0.007,0.001,0.016,0.001,
          shadeColor("#39424e",1));
        addPart(parts.lightBall,frame,0.010,0.0168,-0.007,0.0017,0.0017,0.0017,"#ff5d3d");
        for(var wn=0;wn<4;wn++){
          var wa2=wn/4*Math.PI*2+0.4;
          addPart(parts.lightBall,frame,Math.cos(wa2)*0.0105,0.0016,
            0.002+Math.sin(wa2)*0.0105,0.0013,0.0013,0.0013,"#ffb02e");
        }
        addPart(parts.wall,frame,0,0.0026,0.0145,0.028,0.0052,0.0014,
          shadeColor("#6b7263",1));
        addPart(parts.column,frame,0.012,0.008,0.010,0.0007,0.016,0.0007,
          shadeColor("#e8ecf0",1));
        addPart(parts.craneArm,frame,0.0152,0.0148,0.010,0.0064,0.0036,0.00045,
          shadeColor(tribeColor,1.1));
      }else if(id==="acueducto"){
        for(var aq=-3;aq<=3;aq++){
          addPart(parts.pillar,frame,aq*0.006,0.005,0,0.0022,0.010,0.0022,[0.98,0.95,0.90]);
        }
        addPart(parts.wall,frame,0,0.0108,0,0.0026,0.0022,0.042,[0.98,0.95,0.90],0,Math.PI/2,0);
      }
    });

    /* Puerto: muelles, faro, grúas y contenedores según la era */
    var port=portOf(c);
    if(port&&stage>=1&&detail>=1){
      addRouteRoad(parts,{lat:c.lat,lon:c.lon,seed:c.seed},
        {lat:port.lat,lon:port.lon,seed:c.seed+3},c.tech>=55,0);
      var portHead=bearing(c.lat,c.lon,port.lat,port.lon);
      for(var dk=0;dk<5;dk++){
        var dp=offsetLatLon(c.lat,c.lon,portHead,0,0.020+dk*0.0085);
        setFrame(frame,dp.lat,dp.lon,portHead,0.0012,1);
        addPart(parts.dock,frame,0,0,0,0.0075,0.0016,0.0084,shadeColor("#8a6a48",1));
        addPart(parts.pillar,frame,-0.0032,-0.0018,0.003,0.0012,0.0042,0.0012,shadeColor("#6b4e30",1));
        addPart(parts.pillar,frame,0.0032,-0.0018,0.003,0.0012,0.0042,0.0012,shadeColor("#6b4e30",1));
      }
      var lightSpot=offsetLatLon(c.lat,c.lon,portHead,0.016,0.038);
      if(isLand(cellAt(lightSpot.lat,lightSpot.lon))){
        setFrame(frame,lightSpot.lat,lightSpot.lon,portHead,0,1);
        addPart(parts.lighthouse,frame,0,0.009,0,0.0042,0.018,0.0042,[1,1,1]);
        addPart(parts.spire,frame,0,0.020,0,0.0050,0.0042,0.0050,shadeColor("#39424e",1));
        addPart(parts.lightBall,frame,0,0.0172,0,0.0026,0.0026,0.0026,"#ffe9a8");
      }
      if(stage>=3&&detail>=2){
        var craneSpot=offsetLatLon(c.lat,c.lon,portHead,-0.020,0.030);
        setFrame(frame,craneSpot.lat,craneSpot.lon,portHead,0,1);
        addPart(parts.cranePost,frame,0,0.011,0,0.0022,0.022,0.0022,shadeColor("#e08a2e",1));
        addPart(parts.craneArm,frame,0,0.022,0.008,0.0018,0.0018,0.020,shadeColor("#e08a2e",1));
        addPart(parts.cranePost,frame,0,0.018,0.016,0.0007,0.009,0.0007,shadeColor("#39424e",1));
        var contColors=["#c93b3b","#2e7ab8","#2e9e57","#e08a2e","#7a4a9e"];
        for(var ct=0;ct<8;ct++){
          addPart(parts.container,frame,-0.010+(ct%4)*0.0075,0.0024+Math.floor(ct/4)*0.0048,-0.008,
            0.0068,0.0046,0.0034,shadeColor(contColors[ct%contColors.length],1));
        }
      }
    }

    /* Aeropuerto y plataforma espacial en las eras altas */
    var airport=airportOf(c);
    if(airport&&detail>=1){
      addRouteRoad(parts,{lat:c.lat,lon:c.lon,seed:c.seed},
        {lat:airport.lat,lon:airport.lon,seed:c.seed+7},true,c.tech);
      setFrame(frame,airport.lat,airport.lon,airport.heading,0.0007,1);
      addPart(parts.runway,frame,0,0,0,0.013,0.115,1,[1,1,1],-Math.PI/2,0,0);
      /* Terminal y torre fuera de la pista, con su calle de aire */
      addPart(parts.terminal,frame,0.016,0.0035,-0.018,0.016,0.007,0.010,[1,1,1]);
      addPart(parts.roofSlab,frame,0.016,0.0076,-0.018,0.017,0.0012,0.011,shadeColor("#39424e",1));
      addPart(parts.tower,frame,0.016,0.009,0.006,0.0032,0.018,0.0032,[1,1,1]);
      addPart(parts.terminal,frame,0.016,0.0195,0.006,0.0052,0.0032,0.0052,[0.75,0.88,1.0]);
      for(var rl=0;rl<7;rl++){
        addPart(parts.lightBall,frame,-0.008,0.0008,-0.050+rl*0.0165,0.0013,0.0013,0.0013,"#ffe9a8");
        addPart(parts.lightBall,frame,0.008,0.0008,-0.050+rl*0.0165,0.0013,0.0013,0.0013,"#ffe9a8");
      }
    }
    var pad=launchPadOf(c);
    if(pad&&detail>=2){
      setFrame(frame,pad.lat,pad.lon,pad.heading,0.0007,1);
      addPart(parts.launchPad,frame,0,0,0,0.034,0.034,1,shadeColor("#4a525e",1),-Math.PI/2,0,0);
      addPart(parts.gantry,frame,0.008,0.014,0,0.0022,0.028,0.0022,shadeColor("#c93b3b",1));
      addPart(parts.gantry,frame,0.004,0.026,0,0.010,0.0018,0.0018,shadeColor("#c93b3b",1));
      addPart(parts.gantry,frame,0.008,0.018,0,0.0016,0.0016,0.010,shadeColor("#8a929c",1));
      addPart(parts.silo,frame,-0.011,0.0045,-0.006,0.005,0.009,0.005,shadeColor("#e8ecf0",1));
      addPart(parts.dome,frame,-0.011,0.009,-0.006,0.0052,0.0036,0.0052,shadeColor("#c93b3b",1));
      /* Cohete en la plataforma esperando su momento */
      addPart(parts.silo,frame,0,0.011,0,0.0046,0.022,0.0046,shadeColor("#f4f6ff",1));
      addPart(parts.spire,frame,0,0.0255,0,0.0046,0.007,0.0046,shadeColor("#ff5d73",1));
      addPart(parts.gantry,frame,-0.0032,0.0032,0,0.0022,0.0064,0.0008,shadeColor("#ff5d73",1),0,0,0.35);
      addPart(parts.gantry,frame,0.0032,0.0032,0,0.0022,0.0064,0.0008,shadeColor("#ff5d73",1),0,0,-0.35);
    }
  });

  /* Carreteras entre ciudades: si ambos extremos estan descargados
     (mancha urbana) la carretera tambien duerme */
  connections.forEach(function(conn){
    if(!conn.road) return;
    var da=lodPlan.byName[conn.a.name],db=lodPlan.byName[conn.b.name];
    var roadDetail=Math.max(da?da.detail:0,db?db.detail:0);
    if(roadDetail<1) return;
    addRouteRoad(parts,conn.a,conn.b,conn.minTech>=55,conn.minTech,roadDetail);
  });
  while(three.tradeGroup.children.length){
    var child=three.tradeGroup.children[0];
    three.tradeGroup.remove(child);
    if(child.geometry) child.geometry.dispose();
    if(child.material) child.material.dispose();
  }
  connections.forEach(function(conn){
    if(conn.sea) three.tradeGroup.add(arcLine(conn.a,conn.b,0.002,0x7fd4ff,0.55,true));
    if(conn.air) three.tradeGroup.add(arcLine(conn.a,conn.b,0.075,0xffffff,0.34,true));
  });
  for(var i=0;i<cities.length;i++) for(var j=i+1;j<cities.length;j++){
    var a=cities[i],b=cities[j];
    if(a.tribe===b.tribe) continue;
    var ta=tribes[a.tribe];
    if(ta&&ta.atWar.indexOf(b.tribe)>=0&&angDist(a.lat,a.lon,b.lat,b.lon)<0.95){
      three.tradeGroup.add(arcLine(a,b,0.035,0xff5d73,0.75,false));
    }
  }

  /* Torres de vigilancia en las fronteras (solo de cerca) */
  var fortSpots=[];
  if(lodPlan.alt<1.05)
  for(var fy=2;fy<GH-2&&fortSpots.length<110;fy+=2){
    for(var fx=0;fx<GW&&fortSpots.length<110;fx+=2){
      var fi=fy*GW+fx, fo=owner[fi];
      if(fo<0||height[fi]<=seaLevel) continue;
      var rightI=idx(fx+2,fy), downI=idx(fx,fy+2);
      var isBorder=(height[rightI]>seaLevel&&owner[rightI]>=0&&owner[rightI]!==fo)||
                   (height[downI]>seaLevel&&owner[downI]>=0&&owner[downI]!==fo);
      if(!isBorder) continue;
      if(hash2(fi*1.37,7.7)>0.30) continue;
      var flat=cellLat(fy), flon=cellLon(fx);
      var tooClose=false;
      for(var fs=0;fs<fortSpots.length;fs++){
        if(angDist(flat,flon,fortSpots[fs].lat,fortSpots[fs].lon)<0.085){ tooClose=true; break; }
      }
      if(tooClose) continue;
      /* Ni sobre una casa: la torre de frontera guarda su suelo */
      if(!footprintPointClear(flat,flon,0.0042)) continue;
      fortSpots.push({lat:flat,lon:flon});
      footprintRegister(flat,flon,hash2(fi,3)*Math.PI*2,
        {xPlus:0.0032,xMinus:0.0032,zPlus:0.006,zMinus:0.0032});
      var fTribe=tribes[fo];
      setFrame(frame,flat,flon,hash2(fi,3)*Math.PI*2,0,1);
      addPart(parts.tower,frame,0,0.0062,0,0.0048,0.0124,0.0048,[0.98,0.96,0.92]);
      addPart(parts.spire,frame,0,0.0152,0,0.0060,0.0062,0.0060,
        shadeColor(fTribe?fTribe.color:"#888888",0.95));
      emitNationFlag(parts,frame,fTribe,0.0042,0,0.018,0.0056);
      addPart(parts.lightBall,frame,0,0.0128,0.0028,0.0015,0.0015,0.0015,"#ffe9a8");
      addPart(parts.wall,frame,0,0.0022,0.0052,0.009,0.0044,0.0016,[0.96,0.94,0.90]);
    }
  }
  updateBorderLines();
  finishParts(parts);
  syncCityLabels();
  buildingsDirty=false;
}
