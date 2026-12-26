/* ============================================================
 * Mundo Vivo 3D · 22 · Ríos, biomas completos y fauna pixel
 * ------------------------------------------------------------
 * El agua dulce manda sobre el mapa: cada celda de tierra drena
 * hacia la vecina más baja (con las depresiones rellenadas como
 * lagos) y acumula la lluvia de su cuenca. De ahí nacen arroyos,
 * ríos y ríos grandes con nombre propio, deltas en la costa y
 * riberas fértiles donde la vida —y las ciudades— prosperan.
 * Sobre ese relieve se clasifica el bioma completo de cada celda
 * (temperatura, humedad, altura, costa y agua dulce) y cada
 * bioma trae su fauna: gallinas, patos, vacas, ovejas, cerdos,
 * caballos, conejos y el resto del catálogo, dibujados como
 * sprites pixel-art 2D pequeños, en proporción a la ciudad.
 * Los animales siguen siendo herb/pred/bird/fish para la
 * simulación y la evolución; la especie concreta vive en
 * a.species y decide aspecto, tamaño, hábitat y domesticación.
 * Ámbito compartido: scripts clásicos en orden numérico.
 * ============================================================ */
"use strict";

/* ================= Biomas completos =================
   Un solo clasificador para textura, inspector, árboles y fauna:
   lo que se ve, lo que se lee y lo que vive allí coinciden. */
var BIOMES={
  oceano:{name:"Océano profundo",desc:"Aguas abiertas y frías en la superficie; abajo, la calma de las ballenas.",tint:[13,76,150]},
  someras:{name:"Aguas someras",desc:"Mar claro sobre la plataforma: luz, plancton y peces de colores.",tint:[34,140,188]},
  arrecife:{name:"Arrecife de coral",desc:"Jardines de coral en agua cálida y transparente.",tint:[58,198,180]},
  marHelado:{name:"Mar helado",desc:"Hielo marino que se abre y se cierra con las estaciones.",tint:[214,238,252]},
  rio:{name:"Río",desc:"Agua dulce que baja de las alturas al mar, con su ribera verde.",tint:[38,132,196]},
  lago:{name:"Lago",desc:"Agua dulce quieta en una depresión del terreno; beben patos y rebaños.",tint:[52,148,205]},
  delta:{name:"Delta fluvial",desc:"El río se abre en brazos y deposita la tierra más fértil del planeta.",tint:[70,160,140]},
  playa:{name:"Playa",desc:"Arena y espuma entre la tierra y el mar.",tint:[236,216,164]},
  manglar:{name:"Manglar",desc:"Raíces en el agua salobre: guardería de peces y refugio de aves.",tint:[46,128,92]},
  pantano:{name:"Pantano y humedal",desc:"Agua lenta, juncos y niebla; patos, cerdos y cocodrilos en casa.",tint:[68,124,82]},
  selva:{name:"Selva tropical",desc:"Calor y lluvia todo el año: el dosel más denso y ruidoso del mundo.",tint:[18,98,54]},
  bosqueNiebla:{name:"Bosque de niebla",desc:"Selva alta entre nubes, con musgo en cada rama.",tint:[34,118,80]},
  bosque:{name:"Bosque templado",desc:"Robles y claros con estaciones marcadas; ciervos y búhos.",tint:[30,112,60]},
  taiga:{name:"Taiga · bosque boreal",desc:"Pinos hasta el horizonte y inviernos largos; lobos y osos.",tint:[38,104,78]},
  pradera:{name:"Pradera",desc:"Hierba alta y cielo abierto: el gran comedor de vacas, caballos y conejos.",tint:[110,186,92]},
  estepa:{name:"Estepa",desc:"Pradera seca de viento constante; caballos y ovejas la recorren.",tint:[178,182,104]},
  sabana:{name:"Sabana",desc:"Hierba dorada con árboles sueltos; leones, búfalos y flamencos.",tint:[198,178,100]},
  matorral:{name:"Matorral mediterráneo",desc:"Arbustos aromáticos y veranos secos; cabras y zorros.",tint:[128,160,96]},
  desierto:{name:"Desierto",desc:"Dunas y sol sin piedad; solo camellos y zorros lo cruzan tranquilos.",tint:[234,188,108]},
  tundra:{name:"Tundra",desc:"Musgo, líquenes y suelo helado; renos en verano, silencio en invierno.",tint:[148,156,138]},
  cordillera:{name:"Cordillera rocosa",desc:"Roca, viento y cabras que desafían la gravedad.",tint:[124,114,108]},
  cumbre:{name:"Cumbre nevada",desc:"Nieve eterna: aquí nacen los ríos cuando el sol la derrite.",tint:[246,250,255]},
  lava:{name:"Campo de lava",desc:"Tierra joven y caliente, todavía sin vida.",tint:[255,92,36]},
  cultivo:{name:"Tierras de cultivo",desc:"Parcelas trabajadas por tus habitantes; gallinas entre los surcos.",tint:[216,192,92]},
  ribera:{name:"Ribera fluvial",desc:"La franja verde y fértil junto al río: agua, pasto y sombra.",tint:[84,178,96]}
};
function coastNeighbor(i){
  var x=i%GW,y=(i/GW)|0;
  return height[idx(x+1,y)]<=seaLevel||height[idx(x-1,y)]<=seaLevel||
    (y+1<GH&&height[idx(x,y+1)]<=seaLevel)||(y>0&&height[idx(x,y-1)]<=seaLevel);
}
function biomeIdAt(i,lat){
  ensureRivers();
  var temp=cellTemp(i,lat),elev=height[i]-seaLevel;
  if(elev<=0){
    if(temp<-2.5) return "marHelado";
    if(-elev<0.035) return (temp>21&&microbe[i]>0.25)?"arrecife":"someras";
    if(-elev<0.09) return "someras";
    return "oceano";
  }
  if(scorch[i]>0.55) return "lava";
  if(riverLake[i]>0.5) return "lago";
  if(riverVis[i]>0.55) return riverDelta[i]?"delta":"rio";
  if(temp<0.5||elev>0.52) return "cumbre";
  if(elev>0.36) return "cordillera";
  if(farm[i]>0.35) return "cultivo";
  var coast=coastNeighbor(i);
  if(elev<0.018&&temp>7){
    if(temp>20&&moist[i]>0.55&&veg[i]>0.25) return "manglar";
    return "playa";
  }
  if(riverBank[i]>0.5&&temp>2) return "ribera";
  if(temp<5.5) return (moist[i]>0.42&&veg[i]>0.3)?"taiga":"tundra";
  if(moist[i]<0.22&&temp>16) return "desierto";
  if(moist[i]>0.80&&elev<0.16&&temp>8) return "pantano";
  if(temp>22.5&&moist[i]>0.58) return elev>0.24?"bosqueNiebla":"selva";
  if(moist[i]<0.40&&temp>14.5) return "sabana";
  if(moist[i]<0.34&&temp>9) return temp>15?"matorral":"estepa";
  if(veg[i]>0.55) return temp<9?"taiga":"bosque";
  if(veg[i]>0.24) return "pradera";
  return moist[i]<0.4?"estepa":"pradera";
}
function biomeAt(lat,lon){
  var i=cellAt(lat,lon),id=biomeIdAt(i,lat);
  return {id:id,name:BIOMES[id].name,desc:BIOMES[id].desc,cell:i};
}

/* ================= Ríos, lagos y deltas =================
   Acumulación de flujo sobre la rejilla real del planeta.
   Se recalcula solo cuando el relieve, el mar o las lluvias
   cambian de verdad (firma muestreada), nunca por fotograma. */
var riverFlow=new Float32Array(GN);   /* caudal acumulado por celda */
var riverVis=new Float32Array(GN);    /* 0..1 para pintar el cauce */
var riverLake=new Float32Array(GN);   /* 1 = lago de depresión */
var riverBank=new Float32Array(GN);   /* 1 = ribera fértil */
var riverDelta=new Uint8Array(GN);    /* 1 = desembocadura */
var riverBasin=new Int16Array(GN);    /* cuenca con nombre, -1 ninguna */
var manualWater=new Uint8Array(GN);   /* agua creada por ti: 1=río, 2=lago */
var riverList=[];                     /* {name,cells,flow,lat,lon} */
var riverStats={rivers:0,lakes:0,streams:0,longest:null,landCells:0};
var _riverSig=null,_riverBusy=false,_riverCheckedAt=0;
var RIVER_NAMES_A=["Aurora","Brisa","Cóndor","Palma","Sol","Luna","Viento","Flor","Piedra","Cielo","Arena","Bosque","Estrella","Coral","Alba","Niebla","Jade","Ámbar","Perla","Trueno"];
var RIVER_NAMES_B=["Claro","Sereno","Profundo","Azul","Verde","Lento","Alto","Ancho","Cristal","de Plata","del Alba","de Jade","de Coral","de Niebla","de Ámbar"];
function riverSignature(){
  var s=[seaLevel,rainfall,worldSeed],sum=0;
  for(var i=0;i<GN;i+=251) sum+=height[i]*(1+((i/251)%7)*0.13);
  s.push(Math.round(sum*4000));
  return s.join("|");
}
function ensureRivers(){
  if(_riverBusy) return;
  var now=performance.now();
  if(_riverSig!==null&&now-_riverCheckedAt<700) return;
  _riverCheckedAt=now;
  var sig=riverSignature();
  if(sig===_riverSig) return;
  _riverSig=sig;
  computeRivers();
}
function markRiversDirty(){ _riverSig=null; _riverCheckedAt=0; }
function computeRivers(){
  _riverBusy=true;
  try{
    var i,x,y;
    if(!computeRivers._buf) computeRivers._buf={
      filled:new Float32Array(GN),order:new Int32Array(GN),
      done:new Uint8Array(GN),down:new Int32Array(GN),
      cells:new Int32Array(GN),packed:new Float64Array(GN)};
    var filled=computeRivers._buf.filled,order=computeRivers._buf.order;
    var done=computeRivers._buf.done;
    done.fill(0);
    /* Montículo binario por altura rellenada (priority-flood) */
    var heapI=[],heapV=[];
    function hpush(ii,v){
      heapI.push(ii);heapV.push(v);
      var c=heapI.length-1;
      while(c>0){ var p=(c-1)>>1;
        if(heapV[p]<=heapV[c]) break;
        var ti=heapI[p];heapI[p]=heapI[c];heapI[c]=ti;
        var tv=heapV[p];heapV[p]=heapV[c];heapV[c]=tv;c=p; }
    }
    function hpop(){
      var top=heapI[0],last=heapI.length-1;
      heapI[0]=heapI[last];heapV[0]=heapV[last];
      heapI.pop();heapV.pop();
      var c=0;
      for(;;){ var l=c*2+1,r=l+1,m=c;
        if(l<heapI.length&&heapV[l]<heapV[m]) m=l;
        if(r<heapI.length&&heapV[r]<heapV[m]) m=r;
        if(m===c) break;
        var ti=heapI[m];heapI[m]=heapI[c];heapI[c]=ti;
        var tv=heapV[m];heapV[m]=heapV[c];heapV[c]=tv;c=m; }
      return top;
    }
    for(i=0;i<GN;i++){
      riverFlow[i]=0;riverVis[i]=0;riverLake[i]=0;riverBank[i]=0;
      riverDelta[i]=0;riverBasin[i]=-1;order[i]=-1;
      if(height[i]<=seaLevel){ filled[i]=height[i]; done[i]=1; }
    }
    /* Semillas: solo el océano que toca tierra (la costa). El
       océano interior no drena nada y ahorra medio montículo. */
    for(y=0;y<GH;y++)for(x=0;x<GW;x++){
      i=y*GW+x;
      if(height[i]>seaLevel) continue;
      var xr=x+1===GW?0:x+1,xl=x===0?GW-1:x-1;
      if(height[y*GW+xr]>seaLevel||height[y*GW+xl]>seaLevel||
         (y+1<GH&&height[i+GW]>seaLevel)||(y>0&&height[i-GW]>seaLevel)){
        done[i]=0; hpush(i,height[i]);
      }
    }
    var seq=0;
    var DX=[1,-1,0,0,1,1,-1,-1],DY=[0,0,1,-1,1,-1,1,-1];
    while(heapI.length){
      var cur=hpop(); order[cur]=seq++;
      var cx=cur%GW,cy=(cur/GW)|0;
      for(var d=0;d<8;d++){
        var ny=cy+DY[d]; if(ny<0||ny>=GH) continue;
        var nx=cx+DX[d]; if(nx<0)nx+=GW; else if(nx>=GW)nx-=GW;
        var ni=ny*GW+nx;
        if(done[ni]) continue;
        done[ni]=1;
        filled[ni]=Math.max(height[ni],filled[cur]);
        hpush(ni,filled[ni]);
      }
    }
    /* Dirección de drenaje: la vecina más baja del relieve
       rellenado; en los lagos planos manda el orden de inundación,
       así el agua siempre encuentra salida hacia el mar. */
    var down=computeRivers._buf.down,landCells=0;
    for(y=0;y<GH;y++)for(x=0;x<GW;x++){
      i=y*GW+x;
      if(height[i]<=seaLevel){ down[i]=-1; continue; }
      landCells++;
      var best=-1,bestDrop=0;
      for(var d2=0;d2<8;d2++){
        var ny2=y+DY[d2]; if(ny2<0||ny2>=GH) continue;
        var nx2=x+DX[d2]; if(nx2<0)nx2+=GW; else if(nx2>=GW)nx2-=GW;
        var ni2=ny2*GW+nx2;
        var dist=(DX[d2]&&DY[d2])?1.414:1;
        var drop=(filled[i]-filled[ni2])/dist;
        if(drop>bestDrop||(drop===bestDrop&&best>=0&&order[ni2]<order[best])){
          if(drop>0||order[ni2]<order[i]){ bestDrop=Math.max(drop,0); best=ni2; }
        }
      }
      if(best<0){ /* cima plana: hacia la vecina que se inundó antes */
        var bo=1e9;
        for(var d3=0;d3<8;d3++){
          var ny3=y+DY[d3]; if(ny3<0||ny3>=GH) continue;
          var nx3=x+DX[d3]; if(nx3<0)nx3+=GW; else if(nx3>=GW)nx3-=GW;
          var ni3=ny3*GW+nx3;
          if(order[ni3]>=0&&order[ni3]<bo){ bo=order[ni3]; best=ni3; }
        }
      }
      down[i]=best;
    }
    /* Lluvia por celda y acumulación cuenca abajo, de arriba a abajo */
    var cellsBuf=computeRivers._buf.cells,nCells=0;
    for(y=0;y<GH;y++){
      var lat=cellLat(y);
      for(x=0;x<GW;x++){
        i=y*GW+x;
        if(height[i]<=seaLevel) continue;
        var temp=cellTemp(i,lat);
        var rain=(0.25+moist[i]*1.15)*rainfall;
        if(temp<0) rain*=0.35;                 /* nieve que espera */
        else if(temp>30&&moist[i]<0.3) rain*=0.45; /* se evapora */
        riverFlow[i]=rain;
        cellsBuf[nCells++]=i;
      }
    }
    var cells=Array.prototype.slice.call(cellsBuf.subarray(0,nCells));
    var packed=computeRivers._buf.packed.subarray(0,nCells);
    for(var pi2=0;pi2<nCells;pi2++){
      var pci=cellsBuf[pi2];
      var q=Math.round((filled[pci]+2)*100000);
      packed[pi2]=(q*GN+Math.max(0,order[pci]))*GN+pci;
    }
    packed.sort();
    for(var pj=packed.length-1;pj>=0;pj--){
      var ci2=packed[pj]%GN,dn2=down[ci2];
      if(dn2>=0&&height[dn2]>seaLevel) riverFlow[dn2]+=riverFlow[ci2];
    }
    /* Umbrales según el tamaño del continente: arroyo, río, río grande */
    var tStream=Math.max(12,landCells*0.0009);
    var tRiver=Math.max(45,landCells*0.004);
    var tMajor=Math.max(150,landCells*0.007);
    var streams=0,lakes=0;
    for(i=0;i<GN;i++){
      if(height[i]<=seaLevel) continue;
      var f=riverFlow[i];
      if(f>tStream){
        streams++;
        riverVis[i]=clamp(0.34+Math.log(f/tStream)/Math.log(tMajor/tStream)*0.66,0.34,1);
      }
      if(filled[i]-height[i]>0.002&&f>tStream*0.4){
        riverLake[i]=1; riverVis[i]=Math.max(riverVis[i],0.92); lakes++;
      }
      if(f>tRiver&&coastNeighbor(i)) riverDelta[i]=1;
    }
    /* Ribera: vecinas del cauce, fértiles y húmedas */
    for(y=0;y<GH;y++)for(x=0;x<GW;x++){
      i=y*GW+x;
      if(height[i]<=seaLevel||riverVis[i]>0.3) continue;
      for(var d4=0;d4<4;d4++){
        var ny4=y+DY[d4]; if(ny4<0||ny4>=GH) continue;
        var nx4=x+DX[d4]; if(nx4<0)nx4+=GW; else if(nx4>=GW)nx4-=GW;
        if(riverVis[ny4*GW+nx4]>0.45){ riverBank[i]=1; break; }
      }
      if(riverBank[i]){
        moist[i]=Math.max(moist[i],0.58);
        fert[i]=Math.max(fert[i],0.72);
      }
    }
    /* Cuencas con nombre: desde cada desembocadura, el cauce
       principal hereda el nombre río arriba. */
    riverList=[];
    var mouths=cells.filter(function(ci){
      return riverFlow[ci]>tMajor&&coastNeighbor(ci);
    }).sort(function(a,b){ return riverFlow[b]-riverFlow[a]; });
    var usedNames={};
    mouths.forEach(function(mouth,mi){
      if(riverBasin[mouth]>=0) return;
      var name=null,guard=0;
      while(!name&&guard++<60){
        var base=RIVER_NAMES_A[Math.floor(hash2(worldSeed*7+mi*31,guard*3.7)*RIVER_NAMES_A.length)];
        var cand="Río "+base+
          (hash2(mi,guard*9.1)>0.55?" "+RIVER_NAMES_B[Math.floor(hash2(mi*3,guard*5.3)*RIVER_NAMES_B.length)]:"");
        if(!usedNames[cand]&&!usedNames[base]){ name=cand; usedNames[base]=1; }
      }
      usedNames[name]=1;
      var id=riverList.length;
      riverList.push({name:name,flow:Math.round(riverFlow[mouth]),
        lat:cellLat((mouth/GW)|0),lon:cellLon(mouth%GW),cells:0});
      /* Subir por el afluente de mayor caudal */
      var cur2=mouth,steps=0;
      while(cur2>=0&&steps++<900){
        if(riverBasin[cur2]>=0&&cur2!==mouth) break;
        riverBasin[cur2]=id; riverList[id].cells++;
        var cx2=cur2%GW,cy2=(cur2/GW)|0,up=-1,upFlow=tStream;
        for(var d5=0;d5<8;d5++){
          var ny5=cy2+DY[d5]; if(ny5<0||ny5>=GH) continue;
          var nx5=cx2+DX[d5]; if(nx5<0)nx5+=GW; else if(nx5>=GW)nx5-=GW;
          var ni5=ny5*GW+nx5;
          if(down[ni5]===cur2&&riverFlow[ni5]>upFlow&&riverBasin[ni5]<0){
            upFlow=riverFlow[ni5]; up=ni5;
          }
        }
        cur2=up;
      }
    });
    /* Los afluentes heredan la cuenca de su río principal */
    /* De menor a mayor caudal reusando el orden empaquetado al revés
       no basta (es por altura): una pasada por caudal creciente con
       cubetas de mayor a menor caudal hereda la cuenca sin otra ordenación. */
    for(var pass=0;pass<3;pass++){
      var lo=pass===0?tMajor:pass===1?tRiver:tStream;
      var hi=pass===0?Infinity:pass===1?tMajor:tRiver;
      cells.forEach(function(ci){
        if(riverFlow[ci]<=lo||riverFlow[ci]>hi||riverBasin[ci]>=0) return;
        var dn=down[ci];
        if(dn>=0&&riverBasin[dn]>=0) riverBasin[ci]=riverBasin[dn];
      });
    }
    var manualMerge=mergeManualWater();
    lakes+=manualMerge.newLakeCells; streams+=manualMerge.newRiverCells;
    riverStats={rivers:riverList.length,lakes:lakes,streams:streams,
      landCells:landCells,
      longest:riverList.slice().sort(function(a,b){return b.cells-a.cells;})[0]||null};
  }finally{ _riverBusy=false; }
}
function riverAt(lat,lon){
  ensureRivers();
  var i=cellAt(lat,lon);
  if(riverVis[i]<=0.3&&!riverLake[i]) return null;
  var basin=riverBasin[i]>=0?riverList[riverBasin[i]]:null;
  return {cell:i,flow:Math.round(riverFlow[i]),lake:!!riverLake[i],
    delta:!!riverDelta[i],name:basin?basin.name:null,
    size:riverLake[i]?"lago":riverVis[i]>0.85?"río grande":riverVis[i]>0.6?"río":"arroyo"};
}
function nearFreshWater(lat,lon,radius){
  ensureRivers();
  var ci=cellAt(lat,lon);
  if(riverVis[ci]>0.3||riverBank[ci]>0) return true;
  var r=radius||0.05;
  var offs=[[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r]];
  for(var k=0;k<offs.length;k++){
    var i=cellAt(clamp(lat+offs[k][0],-1.45,1.45),lon+offs[k][1]);
    if(riverVis[i]>0.3||riverLake[i]) return true;
  }
  return false;
}

/* ================= Agua creada por ti =================
   Además de los ríos que nacen solos del relieve, tú dibujas
   los tuyos: Crear río abre un cauce arrastrando, Crear lago
   llena una cuenca donde quieras y Secar cauce quita solo el
   agua que tú creaste. Tu agua vive en manualWater, se fusiona
   con la natural en cada recálculo (ribera fértil, delta si
   llega al mar, nombre propio por tramo) y se guarda en la
   partida como lista escasa de celdas. */
var _manualRiverTimer=0,_manualVisited=null;
function scheduleRiverRecompute(){
  if(_manualRiverTimer) return;
  _manualRiverTimer=setTimeout(function(){
    _manualRiverTimer=0; markRiversDirty(); textureDirty=true;
  },650);
}
function paintManualWater(kind,lat,lon,radius,dt,power){
  var changed=0;
  brushCells(lat,lon,radius,function(i,w){
    if(height[i]<=seaLevel){
      if(kind==="dry"&&manualWater[i]){ manualWater[i]=0; changed++; }
      return;
    }
    if(kind==="dry"){
      if(w>0.18&&manualWater[i]){
        manualWater[i]=0; riverVis[i]=0; riverLake[i]=0; changed++;
      }
      return;
    }
    var core=kind==="river"?w>0.30:w>0.22;
    moist[i]=Math.max(moist[i],core?0.9:0.68);
    fert[i]=Math.max(fert[i],core?0.8:0.72);
    if(core){
      var v=kind==="river"?1:2;
      if(manualWater[i]!==v){ manualWater[i]=v; changed++; }
      if(kind==="river") riverVis[i]=Math.max(riverVis[i],0.88);
      else{ riverLake[i]=1; riverVis[i]=Math.max(riverVis[i],0.94); }
      riverBank[i]=0; farm[i]=0; veg[i]*=0.55;
      /* El cauce se abre un poco, sin bajar nunca del mar:
         un río tuyo en la montaña baja tallando su valle. */
      var floorH=seaLevel+0.006;
      if(height[i]>floorH)
        height[i]=Math.max(floorH,height[i]-0.05*w*(power||1)*dt);
    }else if(riverVis[i]<=0.3) riverBank[i]=1;
  });
  if(changed){
    textureDirty=true; terrainDirty=true;
    scheduleRiverRecompute();
  }
  return changed;
}
function mergeManualWater(){
  var newRiverCells=0,newLakeCells=0,i,x,y;
  for(i=0;i<GN;i++){
    if(!manualWater[i]||height[i]<=seaLevel) continue;
    if(manualWater[i]===1){
      if(riverVis[i]<=0.3) newRiverCells++;
      riverVis[i]=Math.max(riverVis[i],0.88);
      if(coastNeighbor(i)) riverDelta[i]=1;
    }else{
      if(!riverLake[i]) newLakeCells++;
      riverLake[i]=1; riverVis[i]=Math.max(riverVis[i],0.94);
    }
    riverFlow[i]=Math.max(riverFlow[i],80);
    moist[i]=Math.max(moist[i],0.85);
    fert[i]=Math.max(fert[i],0.75);
  }
  /* Ribera fértil también alrededor de tu agua */
  for(y=0;y<GH;y++)for(x=0;x<GW;x++){
    i=y*GW+x;
    if(height[i]<=seaLevel||riverVis[i]>0.3||riverBank[i]) continue;
    var xr=x+1===GW?0:x+1,xl=x===0?GW-1:x-1;
    if(manualWater[y*GW+xr]||manualWater[y*GW+xl]||
       (y+1<GH&&manualWater[i+GW])||(y>0&&manualWater[i-GW])){
      riverBank[i]=1;
      moist[i]=Math.max(moist[i],0.58);
      fert[i]=Math.max(fert[i],0.72);
    }
  }
  /* Nombre propio por tramo continuo: tu río y tu lago se
     conocen al tocarlos, igual que los naturales. */
  if(!_manualVisited) _manualVisited=new Uint8Array(GN);
  _manualVisited.fill(0);
  var used={};
  riverList.forEach(function(r){ used[r.name]=1; });
  var DX=[1,-1,0,0,1,1,-1,-1],DY=[0,0,1,-1,1,-1,1,-1];
  for(i=0;i<GN;i++){
    if(!manualWater[i]||_manualVisited[i]||height[i]<=seaLevel) continue;
    var type=manualWater[i],stack=[i],cells=[];
    _manualVisited[i]=1;
    while(stack.length){
      var cur=stack.pop(); cells.push(cur);
      var cx=cur%GW,cy=(cur/GW)|0;
      for(var d=0;d<8;d++){
        var ny=cy+DY[d]; if(ny<0||ny>=GH) continue;
        var nx=cx+DX[d]; if(nx<0)nx+=GW; else if(nx>=GW)nx-=GW;
        var ni=ny*GW+nx;
        if(_manualVisited[ni]||manualWater[ni]!==type||
           height[ni]<=seaLevel) continue;
        _manualVisited[ni]=1; stack.push(ni);
      }
    }
    if(cells.length<(type===1?6:5)) continue;
    var free=cells.filter(function(ci){ return riverBasin[ci]<0; });
    if(free.length<cells.length*0.5) continue;
    var name=null,guard=0;
    while(!name&&guard++<80){
      var base=RIVER_NAMES_A[Math.floor(
        hash2(worldSeed*13+cells[0]*0.01,guard*3.1)*RIVER_NAMES_A.length)];
      var cand=(type===1?"Río ":"Lago ")+base+
        (hash2(cells[0],guard*7.7)>0.55?
          " "+RIVER_NAMES_B[Math.floor(
            hash2(cells[0]*3,guard*5.3)*RIVER_NAMES_B.length)]:"");
      if(!used[cand]) name=cand;
    }
    if(!name) continue;
    used[name]=1;
    var id=riverList.length,mid=cells[(cells.length/2)|0];
    riverList.push({name:name,flow:Math.round(cells.length*2.4),
      lat:cellLat((mid/GW)|0),lon:cellLon(mid%GW),
      cells:cells.length,manual:true});
    cells.forEach(function(ci){
      if(riverBasin[ci]<0) riverBasin[ci]=id;
    });
  }
  return {newRiverCells:newRiverCells,newLakeCells:newLakeCells};
}
/* ¿Hay agua dulce de verdad en ese punto? Para que los peces
   vivan en tu río y tu lago, no solo en el mar. Lee las
   rejillas ya calculadas: nunca recalcula por llamada. */
function isFreshWaterAt(lat,lon){
  if(typeof riverVis==="undefined") return false;
  var i=cellAt(lat,lon);
  return riverLake[i]>0.5||riverVis[i]>0.55;
}
function manualWaterSnapshot(){
  var out=[];
  for(var i=0;i<GN;i++) if(manualWater[i]) out.push([i,manualWater[i]]);
  return out;
}
function manualWaterRestore(data){
  manualWater=new Uint8Array(GN);
  if(Array.isArray(data)) data.forEach(function(pair){
    if(Array.isArray(pair)&&pair[0]>=0&&pair[0]<GN)
      manualWater[pair[0]]=pair[1]===2?2:1;
  });
  markRiversDirty();
}

/* ================= Catálogo de especies =================
   Qué especie vive dónde, para qué sirve y cómo se dibuja.
   kind = familia de simulación; biomes = dónde aparece;
   w/h = tamaño de su sprite pixel en el mundo (pulguitas,
   proporcionales a la ciudad: una gallina es diminuta junto
   a una vaca, y las dos junto a una casa). */
var FAUNA={
  /* --- Herbívoros y granja --- */
  vaca:{name:"Vaca",plural:"vacas",kind:"herb",biomes:["pradera","ribera","cultivo","sabana"],temp:[2,32],size:1.15,speed:0.72,w:0.0048,h:0.0028,domesticable:true,product:"leche y carne",desc:"Pasta en manada y da leche a quien la cuida."},
  oveja:{name:"Oveja",plural:"ovejas",kind:"herb",biomes:["pradera","estepa","ribera","cultivo"],temp:[-4,28],size:0.85,speed:0.8,w:0.0036,h:0.0024,domesticable:true,product:"lana y leche",desc:"Rebaños tranquilos de lana espesa."},
  cabra:{name:"Cabra",plural:"cabras",kind:"herb",biomes:["cordillera","matorral","estepa","pradera"],temp:[-2,34],size:0.8,speed:1.0,w:0.0034,h:0.0024,domesticable:true,product:"leche y queso",desc:"Trepa donde nadie más llega y come de todo."},
  cerdo:{name:"Cerdo",plural:"cerdos",kind:"herb",biomes:["bosque","pantano","cultivo","ribera"],temp:[4,34],size:0.85,speed:0.85,w:0.0038,h:0.0023,domesticable:true,product:"carne",desc:"Hocica la tierra buscando raíces y bellotas."},
  caballo:{name:"Caballo",plural:"caballos",kind:"herb",biomes:["pradera","estepa","sabana","ribera"],temp:[-2,34],size:1.2,speed:1.55,w:0.0050,h:0.0030,domesticable:true,product:"transporte y carga",desc:"Corre como el viento; domesticado, mueve a un pueblo entero."},
  conejo:{name:"Conejo",plural:"conejos",kind:"herb",biomes:["pradera","bosque","cultivo","matorral"],temp:[-2,30],size:0.45,speed:1.5,w:0.0020,h:0.0017,domesticable:true,product:"carne y piel",desc:"Pequeño, rápido y siempre alerta: la presa favorita del zorro."},
  ciervo:{name:"Ciervo",plural:"ciervos",kind:"herb",biomes:["bosque","taiga","pradera","bosqueNiebla"],temp:[-6,26],size:1.05,speed:1.35,w:0.0044,h:0.0031,domesticable:false,product:"carne y cuero",desc:"Cornamenta orgullosa entre los árboles."},
  bufalo:{name:"Búfalo",plural:"búfalos",kind:"herb",biomes:["sabana","pantano","pradera"],temp:[12,38],size:1.35,speed:0.9,w:0.0054,h:0.0030,domesticable:true,product:"leche, carne y tiro",desc:"Una muralla con cuernos; ni el león lo ataca solo."},
  camello:{name:"Camello",plural:"camellos",kind:"herb",biomes:["desierto","estepa","sabana"],temp:[14,44],size:1.25,speed:1.0,w:0.0050,h:0.0032,domesticable:true,product:"transporte del desierto",desc:"Cruza dunas sin beber durante días."},
  reno:{name:"Reno",plural:"renos",kind:"herb",biomes:["tundra","taiga"],temp:[-24,14],size:1.05,speed:1.15,w:0.0046,h:0.0031,domesticable:true,product:"leche, carne y tiro en la nieve",desc:"Migra con las estaciones sobre el suelo helado."},
  llama:{name:"Llama",plural:"llamas",kind:"herb",biomes:["cordillera","estepa","pradera"],temp:[-6,24],size:1.0,speed:0.95,w:0.0040,h:0.0032,domesticable:true,product:"lana y carga de montaña",desc:"Cuello alto y paso seguro en la cordillera."},
  /* --- Aves: corral, agua y cielo --- */
  gallina:{name:"Gallina",plural:"gallinas",kind:"bird",biomes:["cultivo","pradera","ribera","bosque"],temp:[2,36],size:0.42,speed:0.7,w:0.0019,h:0.0016,domesticable:true,product:"huevos y carne",ground:true,desc:"Picotea el corral y pone huevos para la familia."},
  pato:{name:"Pato",plural:"patos",kind:"bird",biomes:["rio","lago","pantano","ribera","delta","manglar"],temp:[-2,34],size:0.5,speed:0.95,w:0.0024,h:0.0016,domesticable:true,product:"huevos y carne",water:true,desc:"Nada en ríos y lagos con la cabeza verde al sol."},
  ganso:{name:"Ganso",plural:"gansos",kind:"bird",biomes:["lago","ribera","pradera","pantano"],temp:[-4,30],size:0.65,speed:1.0,w:0.0030,h:0.0021,domesticable:true,product:"huevos, carne y plumas",water:true,desc:"Guardián ruidoso de la orilla y del corral."},
  cisne:{name:"Cisne",plural:"cisnes",kind:"bird",biomes:["lago","rio","delta"],temp:[0,28],size:0.75,speed:0.9,w:0.0034,h:0.0024,domesticable:false,product:"belleza del lago",water:true,desc:"Cuello en S sobre el agua quieta."},
  flamenco:{name:"Flamenco",plural:"flamencos",kind:"bird",biomes:["playa","pantano","delta","manglar","someras"],temp:[16,40],size:0.8,speed:0.85,w:0.0032,h:0.0028,domesticable:false,product:"color de la costa",water:true,desc:"Rosa sobre patas de palillo en las aguas someras."},
  pinguino:{name:"Pingüino",plural:"pingüinos",kind:"bird",biomes:["tundra","playa","marHelado"],temp:[-30,8],size:0.55,speed:0.75,w:0.0019,h:0.0020,domesticable:false,product:"colonia de la costa fría",ground:true,water:true,desc:"No vuela: nada como una flecha y camina como un señor."},
  loro:{name:"Loro",plural:"loros",kind:"bird",biomes:["selva","manglar","bosqueNiebla"],temp:[16,38],size:0.45,speed:1.25,w:0.0022,h:0.0017,domesticable:true,product:"compañía y semillas",desc:"Grita en colores sobre el dosel de la selva."},
  golondrina:{name:"Golondrina",plural:"golondrinas",kind:"bird",biomes:["pradera","cultivo","ribera","sabana"],temp:[6,36],size:0.35,speed:1.7,w:0.0020,h:0.0012,domesticable:false,product:"caza insectos al vuelo",desc:"Flecha de cola partida que anuncia la primavera."},
  buho:{name:"Búho",plural:"búhos",kind:"bird",biomes:["bosque","taiga","bosqueNiebla"],temp:[-10,28],size:0.5,speed:1.0,w:0.0022,h:0.0020,domesticable:false,product:"caza ratones de noche",nocturnal:true,desc:"Ojos enormes para cazar cuando todos duermen."},
  aguila:{name:"Águila",plural:"águilas",kind:"bird",biomes:["cordillera","estepa","sabana","cumbre"],temp:[-8,34],size:0.8,speed:1.6,w:0.0038,h:0.0020,domesticable:false,product:"reina del cielo",desc:"Planea sobre la cordillera sin batir las alas."},
  /* --- Depredadores --- */
  lobo:{name:"Lobo",plural:"lobos",kind:"pred",biomes:["taiga","bosque","tundra","pradera"],temp:[-18,26],size:0.95,speed:1.3,w:0.0042,h:0.0025,domesticable:false,product:"caza en manada",desc:"La manada caza junta y aúlla a la luna."},
  zorro:{name:"Zorro",plural:"zorros",kind:"pred",biomes:["pradera","bosque","matorral","estepa"],temp:[-8,32],size:0.65,speed:1.35,w:0.0034,h:0.0020,domesticable:false,product:"caza conejos y gallinas",desc:"Astuto, silencioso y de cola blanca en la punta."},
  leon:{name:"León",plural:"leones",kind:"pred",biomes:["sabana","estepa"],temp:[14,40],size:1.25,speed:1.25,w:0.0050,h:0.0029,domesticable:false,product:"rey de la sabana",desc:"Melena al viento; su rugido ordena la sabana."},
  tigre:{name:"Tigre",plural:"tigres",kind:"pred",biomes:["selva","pantano","manglar","bosqueNiebla"],temp:[10,38],size:1.2,speed:1.3,w:0.0050,h:0.0028,domesticable:false,product:"sombra de la selva",desc:"Rayas entre la maleza: se le oye antes de verle."},
  oso:{name:"Oso",plural:"osos",kind:"pred",biomes:["taiga","bosque","tundra","cordillera"],temp:[-16,24],size:1.4,speed:1.05,w:0.0052,h:0.0031,domesticable:false,product:"pesca salmones y miel",desc:"Gigante tranquilo hasta que tiene hambre."},
  cocodrilo:{name:"Cocodrilo",plural:"cocodrilos",kind:"pred",biomes:["pantano","rio","manglar","delta","lago"],temp:[16,40],size:1.3,speed:0.85,w:0.0056,h:0.0018,domesticable:false,product:"emboscada en la orilla",water:true,desc:"Un tronco con dientes esperando en la orilla."},
  /* --- Agua --- */
  salmon:{name:"Salmón",plural:"salmones",kind:"fish",biomes:["someras","rio","delta"],temp:[-2,20],size:0.6,speed:1.3,w:0.0032,h:0.0015,domesticable:false,product:"pesca de río",desc:"Remonta la corriente para desovar donde nació."},
  atun:{name:"Atún",plural:"atunes",kind:"fish",biomes:["oceano","someras"],temp:[8,30],size:0.9,speed:1.6,w:0.0042,h:0.0018,domesticable:false,product:"pesca de altura",desc:"Torpedo azul de mar abierto."},
  payaso:{name:"Pez payaso",plural:"peces payaso",kind:"fish",biomes:["arrecife","someras"],temp:[20,34],size:0.35,speed:0.9,w:0.0019,h:0.0014,domesticable:false,product:"joya del arrecife",desc:"Naranja con franjas blancas entre las anémonas."},
  tiburon:{name:"Tiburón",plural:"tiburones",kind:"fish",biomes:["oceano","someras"],temp:[6,32],size:1.5,speed:1.45,w:0.0060,h:0.0022,domesticable:false,product:"depredador del océano",desc:"La aleta que ordena el mar."},
  tortuga:{name:"Tortuga marina",plural:"tortugas marinas",kind:"fish",biomes:["someras","arrecife","playa"],temp:[16,34],size:0.9,speed:0.7,w:0.0040,h:0.0020,domesticable:false,product:"abuela del arrecife",desc:"Nada despacio y vive más que las naciones."},
  ballena:{name:"Ballena",plural:"ballenas",kind:"fish",biomes:["oceano"],temp:[-4,26],size:2.2,speed:0.8,w:0.0080,h:0.0028,domesticable:false,product:"canto del océano",desc:"La gigante que canta bajo las olas."}
};
function faunaOf(a){ return a&&a.species?FAUNA[a.species]:null; }
function speciesLabel(a){
  var f=faunaOf(a);
  return f?f.name:SPECIES[a.kind].singular;
}
/* Elige la especie que de verdad vive en ese punto: bioma,
   temperatura y agua dulce cercana mandan; el azar desempata. */
function chooseSpecies(kind,lat,lon){
  ensureRivers();
  var i=cellAt(lat,lon),temp=cellTemp(i,lat),bid=biomeIdAt(i,lat);
  var fresh=nearFreshWater(lat,lon,0.06);
  var best=null,bestScore=-1e9;
  Object.keys(FAUNA).forEach(function(id){
    var f=FAUNA[id];
    if(f.kind!==kind) return;
    var score=Math.random()*1.6;
    if(f.biomes.indexOf(bid)>=0) score+=6;
    if(fresh&&(f.water||f.biomes.indexOf("rio")>=0||f.biomes.indexOf("lago")>=0)) score+=3.2;
    if(temp<f.temp[0]||temp>f.temp[1]) score-=7;
    else score+=1.2;
    if(kind==="bird"&&f.ground&&bid!=="cultivo"&&bid!=="pradera"&&bid!=="tundra"&&bid!=="playa") score-=2;
    if(id==="ballena"||id==="tiburon"||id==="leon"||id==="tigre"||id==="oso") score-=3.5;
    if(score>bestScore){ bestScore=score; best=id; }
  });
  return best;
}
function ensureAnimalSpecies(a){
  if(!a.species||!FAUNA[a.species])
    a.species=chooseSpecies(a.kind,a.lat,a.lon);
  return a.species;
}
/* Grupo fundador según el bioma: en la pradera nacen vacas,
   ovejas, caballos y gallinas; junto al río, patos; en la
   selva, loros y cerdos; en el desierto, camellos. */
function spawnFaunaGroup(lat,lon){
  ensureRivers();
  var i=cellAt(lat,lon),bid=biomeIdAt(i,lat),created=[];
  function add(kind,n,spread,species){
    spread=faunaSpread(spread);
    for(var k=0;k<n;k++){
      var a=spawnAnimal(kind,lat+rand(-spread,spread),lon+rand(-spread,spread));
      if(species&&FAUNA[species]&&FAUNA[species].kind===kind) a.species=species;
      created.push(a.species);
    }
  }
  if(!isLand(i)){
    add("fish",5,0.06);
    if(Math.random()<0.5) add("fish",1,0.08,"tortuga");
    if(bid==="oceano"&&Math.random()<0.35) add("fish",1,0.10,"ballena");
    if(Math.random()<0.3) add("fish",1,0.08,"tiburon");
    return created;
  }
  var fresh=nearFreshWater(lat,lon,0.07);
  if(bid==="pradera"||bid==="cultivo"||bid==="ribera"){
    add("herb",2,0.05,"vaca"); add("herb",2,0.05,"oveja");
    add("herb",1,0.06,"caballo"); add("herb",2,0.04,"conejo");
    add("bird",3,0.04,"gallina");
    if(fresh) add("bird",2,0.05,"pato");
    if(Math.random()<0.55) add("pred",1,0.09,"zorro");
  }else if(bid==="sabana"||bid==="estepa"){
    add("herb",2,0.06,"bufalo"); add("herb",2,0.06,"caballo");
    add("herb",2,0.05,"oveja"); add("bird",2,0.07,"golondrina");
    if(Math.random()<0.6) add("pred",1,0.09,bid==="sabana"?"leon":"zorro");
  }else if(bid==="selva"||bid==="manglar"||bid==="bosqueNiebla"){
    add("herb",3,0.05,"cerdo"); add("bird",3,0.07,"loro");
    if(fresh) add("bird",2,0.05,"pato");
    if(Math.random()<0.5) add("pred",1,0.09,"tigre");
  }else if(bid==="bosque"||bid==="taiga"){
    add("herb",3,0.06,"ciervo"); add("herb",2,0.05,"conejo");
    add("bird",2,0.06,"buho");
    if(Math.random()<0.55) add("pred",1,0.09,bid==="taiga"?"lobo":"oso");
  }else if(bid==="desierto"){
    add("herb",3,0.07,"camello"); add("bird",2,0.08,"aguila");
    if(Math.random()<0.5) add("pred",1,0.09,"zorro");
  }else if(bid==="tundra"||bid==="cumbre"){
    add("herb",3,0.06,"reno"); add("bird",2,0.05,"pinguino");
    if(Math.random()<0.5) add("pred",1,0.09,"lobo");
  }else if(bid==="cordillera"){
    add("herb",3,0.05,"cabra"); add("herb",1,0.06,"llama");
    add("bird",2,0.08,"aguila");
  }else if(bid==="pantano"||bid==="delta"||bid==="lago"||bid==="rio"){
    add("bird",3,0.05,"pato"); add("bird",1,0.05,"ganso");
    add("herb",2,0.05,"cerdo"); add("herb",1,0.06,"bufalo");
    if(Math.random()<0.5) add("pred",1,0.07,"cocodrilo");
  }else if(bid==="playa"){
    add("bird",2,0.05,"flamenco"); add("bird",2,0.06,"golondrina");
    add("herb",2,0.05,"conejo");
  }else{
    add("herb",4,0.05); add("bird",3,0.07);
    if(Math.random()<0.6) add("pred",1,0.09);
  }
  return created;
}
function faunaSummaryText(created){
  var counts={};
  created.forEach(function(id){ if(id) counts[id]=(counts[id]||0)+1; });
  return Object.keys(counts).map(function(id){
    return counts[id]+" "+(counts[id]>1?FAUNA[id].plural:FAUNA[id].name.toLowerCase());
  }).join(", ");
}

/* ================= Tú eliges la especie =================
   Crear animales ya no decide por ti: el selector del dock
   deja elegir la especie exacta —gallinas, patos, vacas,
   ovejas, la que quieras— o dejar Automática, y entonces el
   bioma arma el grupo fundador como antes. Si la eliges fuera
   de su hábitat, nace igual (eres el dios) pero el aviso te
   dice dónde vive mejor: buscará comida, migrará o morirá
   según el ecosistema, sin trampas. */
var chosenSpeciesId=null;   /* null = automática según el bioma */
var SPECIES_GROUPS=[
  {name:"Granja y corral",ids:["gallina","pato","ganso","vaca","oveja",
    "cabra","cerdo","caballo","conejo","bufalo","camello","reno","llama"]},
  {name:"Aves",ids:["cisne","flamenco","pinguino","loro","golondrina",
    "buho","aguila"]},
  {name:"Salvajes",ids:["ciervo","lobo","zorro","leon","tigre","oso",
    "cocodrilo"]},
  {name:"Agua",ids:["salmon","atun","payaso","tiburon","tortuga","ballena"]}
];
function speciesSuitableHere(id,lat,lon){
  var f=FAUNA[id]; if(!f) return false;
  ensureRivers();
  var i=cellAt(lat,lon),bid=biomeIdAt(i,lat);
  if(f.biomes.indexOf(bid)>=0) return true;
  if(f.water&&nearFreshWater(lat,lon,0.07)) return true;
  if(f.kind==="fish"&&isFreshWaterAt(lat,lon)) return true;
  return false;
}
function spawnChosenSpecies(id,lat,lon){
  var f=FAUNA[id]; if(!f) return [];
  var n=f.kind==="fish"?6:f.kind==="pred"?2:5;
  if(f.size>=1.35) n=3;
  if(id==="ballena") n=2;
  var created=[];
  for(var k=0;k<n;k++){
    var spread=faunaSpread(0.045);
    var a=spawnAnimal(f.kind,
      clamp(lat+rand(-spread,spread),-1.4,1.4),
      lon+rand(-spread,spread));
    var old=FAUNA[a.species];
    if(old&&old.size) a.size*=f.size/old.size;
    a.species=id;
    if(f.ground) a.alt=0.004;
    else if(f.water&&f.kind==="bird") a.alt=0.006;
    created.push(id);
  }
  return created;
}
/* Selector de especie flotante sobre el mundo: aparece solo
   con Crear animales elegido, con el dibujo pixel de cada
   especie. No encoge el planeta (flota encima del dock) y al
   elegir una especie se repliega a una barra fina para que
   el mundo quede entero al tocar dónde nace el grupo. */
var _speciesPickerBuilt=false;
var speciesPickerOpen=true,_speciesPickerWasShown=false;
/* Precisión al crear de cerca: el grupo nace junto al punto
   tocado, no desperdigado fuera de la vista. De lejos, la
   dispersión de siempre. */
function faunaSpread(base){
  var alt=(typeof camDist!=="undefined")?camDist-1:1;
  return base*clamp(alt/0.55,0.10,1);
}
function buildSpeciesPicker(){
  var box=document.getElementById("speciesGroups");
  if(!box||_speciesPickerBuilt) return;
  _speciesPickerBuilt=true;
  var toggle=document.getElementById("speciesPickerToggle");
  if(toggle) toggle.addEventListener("click",function(){
    ensureAudio();
    speciesPickerOpen=!speciesPickerOpen;
    syncSpeciesPicker();
    vibrate(6);
  });
  function chip(id){
    var b=document.createElement("button");
    b.type="button"; b.className="sp-chip"; b.dataset.species=id||"";
    if(id){
      b.appendChild(pixelSpeciesCanvas(id,1));
      var nm=document.createElement("span");
      nm.textContent=FAUNA[id].name; b.appendChild(nm);
      b.title=FAUNA[id].name+" · "+FAUNA[id].product+" · vive en "+
        FAUNA[id].biomes.map(function(x){
          return BIOMES[x]?BIOMES[x].name:x;
        }).slice(0,3).join(", ");
    }else{
      var nm2=document.createElement("span");
      nm2.textContent="Automática"; b.appendChild(nm2);
      var sub=document.createElement("small");
      sub.textContent="según el bioma"; b.appendChild(sub);
      b.title="El bioma decide el grupo fundador: gallinas en el "+
        "cultivo, patos junto al río, vacas y ovejas en la pradera";
    }
    b.addEventListener("click",function(){
      ensureAudio();
      chosenSpeciesId=id||null;
      /* Elegida la especie, el selector se repliega solo:
         el mundo entero queda libre para tocar el sitio. */
      speciesPickerOpen=false;
      syncSpeciesPicker();
      vibrate(8);
      if(typeof sfx!=="undefined"&&sfx.ui) sfx.ui();
    });
    return b;
  }
  var autoRow=document.createElement("div");
  autoRow.className="sp-row";
  autoRow.appendChild(chip(null));
  box.appendChild(autoRow);
  SPECIES_GROUPS.forEach(function(g){
    var h=document.createElement("p");
    h.className="sp-group-name"; h.textContent=g.name;
    box.appendChild(h);
    var row=document.createElement("div");
    row.className="sp-row";
    g.ids.forEach(function(id){ if(FAUNA[id]) row.appendChild(chip(id)); });
    box.appendChild(row);
  });
}
function syncSpeciesPicker(){
  var box=document.getElementById("speciesPicker");
  if(!box) return;
  buildSpeciesPicker();
  var show=typeof currentTool!=="undefined"&&currentTool==="animals";
  box.hidden=!show;
  if(!show){ _speciesPickerWasShown=false; return; }
  /* Al entrar en Crear animales se abre para elegir; si ya
     estabas dentro (elegiste y se replegó), respeta tu barra. */
  if(!_speciesPickerWasShown) speciesPickerOpen=true;
  _speciesPickerWasShown=true;
  box.classList.toggle("collapsed",!speciesPickerOpen);
  var toggle=document.getElementById("speciesPickerToggle");
  if(toggle){
    toggle.setAttribute("aria-expanded",speciesPickerOpen?"true":"false");
    toggle.textContent=speciesPickerOpen?"Ocultar":"Cambiar";
  }
  var name=document.getElementById("speciesPickerName");
  if(name){
    if(chosenSpeciesId&&FAUNA[chosenSpeciesId]){
      var f=FAUNA[chosenSpeciesId];
      name.textContent=f.name+" · "+f.product+" · vive en "+
        f.biomes.map(function(x){
          return BIOMES[x]?BIOMES[x].name:x;
        }).slice(0,3).join(", ");
    }else name.textContent="Automática según el bioma";
  }
  box.querySelectorAll(".sp-chip").forEach(function(b){
    b.setAttribute("aria-pressed",
      (b.dataset.species||null)===(chosenSpeciesId||null)?"true":"false");
  });
}

/* ================= Sprites pixel-art =================
   Cada especie se dibuja píxel a píxel en una rejilla 28×20 y
   se amplía sin suavizar (NearestFilter): pixel de verdad,
   legible como pulguita junto a las casas caricaturescas. */
var PIXEL_W=28,PIXEL_H=20;
function drawPixelSpecies(g,id){
  function px(x,y,w,h,c){ g.fillStyle=c; g.fillRect(x,y,w||1,h||1); }
  var K="#26221f"; /* ojo / contorno oscuro */
  function quadruped(o){
    /* patas */
    px(6,13,2,6,o.leg); px(10,13,2,6,o.leg2||o.leg);
    px(18,13,2,6,o.leg); px(21,13,2,6,o.leg2||o.leg);
    px(6,18,2,1,K); px(10,18,2,1,K); px(18,18,2,1,K); px(21,18,2,1,K);
    /* cola */
    if(o.tail==="larga"){ px(2,7,2,8,o.tailC||o.dark); px(2,14,3,3,o.tailC||o.dark); }
    else if(o.tail==="corta"){ px(3,8,2,4,o.tailC||o.dark); }
    else if(o.tail==="rizada"){ px(2,7,2,2,o.main); px(3,6,2,2,o.main); }
    else if(o.tail==="algodon"){ px(2,9,3,3,"#ffffff"); }
    /* cuerpo */
    px(5,7,17,7,o.main); px(5,7,17,2,o.back||o.main);
    px(6,12,15,2,o.belly||o.main);
    if(o.wool){ for(var wx=5;wx<22;wx+=3){ px(wx,6,3,2,o.main); px(wx+1,13,2,2,o.main); } }
    if(o.hump){ px(9,4,6,4,o.main); px(16,5,5,3,o.main); }
    if(o.humpOne){ px(11,4,7,4,o.main); }
    if(o.spots){ px(8,8,4,3,o.spotC); px(15,10,5,3,o.spotC); px(19,7,3,2,o.spotC); }
    if(o.stripes){ for(var sx=8;sx<21;sx+=4) px(sx,7,2,7,o.spotC); }
    if(o.mane){ px(19,3,4,9,o.dark); }
    /* cuello y cabeza mirando a la derecha */
    var hy=o.headY===undefined?4:o.headY;
    if(o.longNeck){ px(20,hy+3,3,7,o.main); }
    else px(20,hy+2,3,5,o.main);
    px(21,hy,6,5,o.head||o.main);
    px(25,hy+2,3,3,o.snout||o.belly||o.main);      /* hocico */
    px(26,hy+4,1,1,K);                              /* nariz */
    px(24,hy+1,1,1,K);                              /* ojo */
    if(o.ears==="punta"){ px(21,hy-2,2,2,o.dark); px(24,hy-2,2,2,o.dark); }
    else if(o.ears==="larga"){ px(21,hy-6,2,6,o.main); px(24,hy-6,2,6,o.main);
      px(22,hy-5,1,4,"#f2a7bb"); px(25,hy-5,1,4,"#f2a7bb"); }
    else if(o.ears==="redonda"){ px(21,hy-2,3,3,o.dark); px(25,hy-2,2,2,o.dark); }
    else { px(21,hy-1,2,2,o.dark); }
    if(o.horns){ px(20,hy-2,2,2,"#e8dcc0"); px(25,hy-2,2,2,"#e8dcc0"); }
    if(o.hornsWide){ px(18,hy,3,2,"#e8dcc0"); px(26,hy-1,2,2,"#e8dcc0"); }
    if(o.antlers){
      px(21,hy-5,1,5,"#8a6a48"); px(19,hy-5,3,1,"#8a6a48"); px(19,hy-7,1,3,"#8a6a48");
      px(25,hy-5,1,5,"#8a6a48"); px(25,hy-5,3,1,"#8a6a48"); px(27,hy-7,1,3,"#8a6a48");
    }
    if(o.beard){ px(24,hy+5,2,3,o.dark); }
    if(o.udder){ px(8,14,4,2,"#f2a7bb"); }
    if(o.blaze){ px(25,hy,2,3,"#ffffff"); }
    if(o.maneFront){ px(19,hy-2,4,3,o.dark); px(19,hy+4,4,5,o.dark); px(18,hy,2,7,o.dark); }
    if(o.bulk){ px(5,5,16,3,o.main); px(20,hy+4,5,3,o.main); }
  }
  function bird(o){
    if(o.upright){ /* pingüino / búho: de pie */
      px(10,16,3,2,o.feet||"#f59e0b"); px(16,16,3,2,o.feet||"#f59e0b");
      px(8,4,12,13,o.main); px(11,8,7,9,o.belly||"#ffffff");
      px(6,7,3,8,o.dark); px(19,7,3,8,o.dark);       /* aletas/ alas */
      px(11,6,2,2,K); px(16,6,2,2,K);
      if(o.tufts){ px(8,1,2,3,o.dark); px(18,1,2,3,o.dark); }
      px(13,8,3,2,o.beak||"#f59e0b");
      return;
    }
    /* patas (largas en flamenco) */
    var legY=o.longLegs?12:15;
    px(12,legY,1,19-legY,o.leg||"#e08a3c"); px(16,legY,1,19-legY,o.leg||"#e08a3c");
    px(11,18,3,1,o.leg||"#e08a3c"); px(15,18,3,1,o.leg||"#e08a3c");
    /* cola */
    if(o.tailUp){ px(3,5,4,3,o.dark); px(4,3,3,3,o.dark); }
    else if(o.tailFork){ px(1,9,5,2,o.dark); px(1,12,5,2,o.dark); }
    else if(o.tailLong){ px(2,10,6,3,o.dark); px(1,13,5,2,o.dark); }
    else px(3,9,5,3,o.dark);
    /* cuerpo */
    px(7,8,15,7,o.main); px(8,13,12,2,o.belly||o.main);
    px(9,9,9,4,o.wing||o.dark);                      /* ala */
    if(o.wingStripe) px(9,11,9,1,o.wingStripe);
    /* cuello y cabeza */
    var hy=o.headY===undefined?4:o.headY;
    if(o.longNeck){ px(19,hy+3,3,7,o.main); }
    else if(o.sNeck){ px(19,hy+4,3,5,o.main); px(20,hy+2,3,3,o.main); }
    else px(19,hy+2,4,5,o.main);
    px(20,hy,6,5,o.head||o.main);
    px(23,hy+1,1,1,K);
    if(o.comb){ px(21,hy-2,2,2,"#e23b3b"); px(23,hy-3,2,3,"#e23b3b"); px(25,hy-2,2,2,"#e23b3b");
      px(22,hy+5,2,2,"#e23b3b"); }
    if(o.bill){ px(25,hy+2,3,2,o.beak||"#f59e0b"); }
    else if(o.hook){ px(25,hy+1,3,2,o.beak||"#f2c94c"); px(27,hy+3,1,2,o.beak||"#f2c94c"); }
    else { px(25,hy+2,3,1,o.beak||"#e08a3c"); px(25,hy+3,2,1,o.beak||"#e08a3c"); }
    if(o.crest){ px(20,hy-2,4,2,o.dark); }
  }
  function fish(o){
    if(o.turtle){
      px(4,9,4,3,o.dark); px(20,13,4,3,o.dark);      /* aletas */
      px(6,6,15,9,o.main); px(8,4,11,3,o.main);      /* caparazón */
      px(9,7,3,3,o.dark); px(14,9,3,3,o.dark); px(11,11,3,2,o.dark);
      px(21,7,5,4,o.head||o.dark); px(24,8,1,1,K);
      return;
    }
    /* cola */
    px(1,6,5,4,o.dark); px(1,12,5,4,o.dark); px(4,9,3,4,o.dark);
    /* cuerpo */
    px(6,7,17,8,o.main); px(7,12,15,3,o.belly||"#e8f2f8");
    if(!o.noDorsal) px(11,4,6,4,o.dark);             /* aleta dorsal */
    px(13,13,5,3,o.dark);                            /* aleta baja */
    if(o.stripes){ px(10,7,3,8,"#ffffff"); px(16,7,3,8,"#ffffff"); }
    if(o.stripe) px(7,10,15,2,o.stripe);
    px(20,9,1,1,K);
    if(o.teeth){ px(23,13,1,2,"#ffffff"); px(25,13,1,2,"#ffffff"); }
    if(o.fluke){ px(0,4,6,4,o.dark); px(0,14,6,4,o.dark); }
  }
  switch(id){
    case "vaca": quadruped({main:"#f4efe6",back:"#ffffff",belly:"#e8e0d0",dark:"#8a7a66",
      leg:"#e8e0d0",leg2:"#d8cdb8",spots:true,spotC:"#4a3a30",horns:true,udder:true,
      snout:"#f2b8c6",tail:"larga",tailC:"#4a3a30"}); break;
    case "oveja": quadruped({main:"#f6f1e4",back:"#ffffff",belly:"#e6ddca",dark:"#5a4a42",
      leg:"#5a4a42",head:"#5a4a42",snout:"#6e5a50",wool:true,tail:"corta"}); break;
    case "cabra": quadruped({main:"#c9b8a6",back:"#dccbb8",belly:"#efe6d8",dark:"#7a6650",
      leg:"#a89078",horns:true,beard:true,tail:"corta",tailC:"#7a6650"}); break;
    case "cerdo": quadruped({main:"#f2a7b8",back:"#f7bcc9",belly:"#f9ccd6",dark:"#d97f96",
      leg:"#e08aa0",snout:"#e87f9c",ears:"punta",tail:"rizada"}); break;
    case "caballo": quadruped({main:"#9a6238",back:"#b07a48",belly:"#c99a68",dark:"#4e3421",
      leg:"#7d4f2c",mane:true,blaze:true,tail:"larga",tailC:"#4e3421"}); break;
    case "conejo": quadruped({main:"#cbb9a8",back:"#ddcdbd",belly:"#ffffff",dark:"#8a7663",
      leg:"#b8a48f",ears:"larga",tail:"algodon",headY:7}); break;
    case "ciervo": quadruped({main:"#b07a48",back:"#c48f58",belly:"#e8d3ae",dark:"#6e4a2c",
      leg:"#8a5c34",antlers:true,tail:"corta",tailC:"#ffffff",headY:5}); break;
    case "bufalo": quadruped({main:"#5a4a42",back:"#6e5a50",belly:"#7d6a5e",dark:"#3a2f2a",
      leg:"#4a3d36",humpOne:true,hornsWide:true,beard:true,tail:"larga"}); break;
    case "camello": quadruped({main:"#d9a860",back:"#e8bc78",belly:"#f0d3a0",dark:"#a87c40",
      leg:"#c2944e",hump:true,longNeck:true,headY:2,tail:"larga",tailC:"#a87c40"}); break;
    case "reno": quadruped({main:"#8a7663",back:"#a08a73",belly:"#e8e0d0",dark:"#5e4c3d",
      leg:"#6e5a48",antlers:true,tail:"corta",tailC:"#ffffff",headY:5}); break;
    case "llama": quadruped({main:"#e6ddca",back:"#f4efe0",belly:"#ffffff",dark:"#a89478",
      leg:"#cbbca2",longNeck:true,ears:"punta",headY:1,tail:"corta"}); break;
    case "gallina": bird({main:"#f6f1e4",belly:"#ffffff",dark:"#d9c9a8",wing:"#e8dcc0",
      comb:true,tailUp:true,headY:5}); break;
    case "pato": bird({main:"#9aa5ad",belly:"#e8ecef",dark:"#5e6a72",wing:"#7d8a94",
      wingStripe:"#3b82c4",head:"#1e7a46",bill:true,tailUp:false,headY:5}); break;
    case "ganso": bird({main:"#f4f6f8",belly:"#ffffff",dark:"#c9d2d8",wing:"#dde4ea",
      longNeck:true,bill:true,headY:2}); break;
    case "cisne": bird({main:"#ffffff",belly:"#ffffff",dark:"#dfe6ec",wing:"#eef2f6",
      sNeck:true,beak:"#f59e0b",headY:1}); break;
    case "flamenco": bird({main:"#f78fb8",belly:"#f9b8d0",dark:"#e56a9c",wing:"#ef7fae",
      longLegs:true,leg:"#e56a9c",sNeck:true,bill:true,beak:"#f6f1e4",headY:2}); break;
    case "pinguino": bird({upright:true,main:"#2e3440",dark:"#1e242e",belly:"#ffffff"}); break;
    case "loro": bird({main:"#2eaa5c",belly:"#f2d13c",dark:"#1e7a46",wing:"#e23b3b",
      tailLong:true,hook:true,beak:"#f6f1e4",headY:4}); break;
    case "golondrina": bird({main:"#2e4a7a",belly:"#f4efe6",dark:"#1e3254",wing:"#3b5f96",
      tailFork:true,headY:6}); break;
    case "buho": bird({upright:true,main:"#8a6238",dark:"#6e4a2c",belly:"#e8d3ae",
      tufts:true,feet:"#c9a24c",beak:"#c9a24c"}); break;
    case "aguila": bird({main:"#6e4a2c",belly:"#8a6238",dark:"#4e3421",wing:"#5e4028",
      head:"#ffffff",hook:true,tailUp:false,headY:4}); break;
    case "lobo": quadruped({main:"#8a929c",back:"#a5adb8",belly:"#dde2e8",dark:"#5e666f",
      leg:"#767f8a",ears:"punta",tail:"larga",tailC:"#5e666f"}); break;
    case "zorro": quadruped({main:"#e07a2e",back:"#ef8f42",belly:"#ffffff",dark:"#4a3428",
      leg:"#4a3428",ears:"punta",tail:"larga",tailC:"#e07a2e"}); break;
    case "leon": quadruped({main:"#d9a860",back:"#e8bc78",belly:"#f0d3a0",dark:"#8a5c1e",
      leg:"#c2944e",mane:true,maneFront:true,tail:"larga",tailC:"#8a5c1e"}); break;
    case "tigre": quadruped({main:"#ef8f2e",back:"#f7a44a",belly:"#ffffff",dark:"#3a2c22",
      leg:"#e07a2e",stripes:true,spotC:"#3a2c22",ears:"redonda",tail:"larga",tailC:"#ef8f2e"}); break;
    case "oso": quadruped({main:"#6e4a2c",back:"#7d5836",belly:"#8a6238",dark:"#4e3421",
      leg:"#5e4028",ears:"redonda",snout:"#c9a878",tail:"corta",headY:5,bulk:true}); break;
    case "cocodrilo":
      px(1,11,7,3,"#4e7a3c"); px(0,10,3,2,"#3e6330");          /* cola */
      px(7,9,13,6,"#5c8a46"); px(8,13,11,2,"#c9d6a8");        /* cuerpo y panza */
      for(var cx=8;cx<19;cx+=3) px(cx,7,2,2,"#3e6330");       /* cresta */
      px(6,14,3,4,"#4e7a3c"); px(16,14,3,4,"#4e7a3c");        /* patas */
      px(19,9,9,4,"#5c8a46"); px(24,12,4,1,"#ffffff");        /* hocico y dientes */
      px(21,7,2,2,"#5c8a46"); px(22,7,1,1,K);                 /* ojo en alto */
      break;
    case "salmon": fish({main:"#b8c9d4",belly:"#f2e8e4",dark:"#7d99ad",stripe:"#f28f7a"}); break;
    case "atun": fish({main:"#2e6ea8",belly:"#e8f2f8",dark:"#1e4e78"}); break;
    case "payaso": fish({main:"#f5821e",belly:"#f79a4a",dark:"#e06a10",stripes:true}); break;
    case "tiburon": fish({main:"#8a99a8",belly:"#ffffff",dark:"#5e6e7e",teeth:true}); break;
    case "tortuga": fish({turtle:true,main:"#4e8a5c",dark:"#35663f",head:"#6eaa7c"}); break;
    case "ballena": fish({main:"#3b6ea8",belly:"#bcd6ea",dark:"#2a5484",fluke:true,noDorsal:true}); break;
    default: quadruped({main:"#c9b8a6",belly:"#efe6d8",dark:"#7a6650",leg:"#a89078",tail:"corta"});
  }
}
var _pixelTexCache={};
function pixelSpeciesTexture(id){
  if(_pixelTexCache[id]) return _pixelTexCache[id];
  var c=document.createElement("canvas");
  c.width=PIXEL_W; c.height=PIXEL_H;
  var g=c.getContext("2d");
  g.clearRect(0,0,PIXEL_W,PIXEL_H);
  drawPixelSpecies(g,id);
  var tex=new THREE.CanvasTexture(c);
  tex.magFilter=THREE.NearestFilter;      /* pixel nítido, sin suavizar */
  tex.minFilter=THREE.NearestFilter;
  tex.generateMipmaps=false;
  tex.encoding=THREE.sRGBEncoding;
  _pixelTexCache[id]=tex;
  return tex;
}
/* Miniatura pixel para paneles (canvas HTML, misma rejilla) */
function pixelSpeciesCanvas(id,scale){
  var c=document.createElement("canvas");
  c.width=PIXEL_W; c.height=PIXEL_H;
  c.style.width=(PIXEL_W*(scale||2))+"px";
  c.style.height=(PIXEL_H*(scale||2))+"px";
  c.style.imageRendering="pixelated";
  c.setAttribute("aria-hidden","true");
  drawPixelSpecies(c.getContext("2d"),id);
  return c;
}

/* ================= Paneles: ríos, biomas y fauna ================= */
function biomeShares(){
  ensureRivers();
  var counts={},land=0;
  for(var y=0;y<GH;y+=2){
    var lat=cellLat(y),w=Math.cos(lat);
    for(var x=0;x<GW;x+=2){
      var i=y*GW+x;
      if(height[i]<=seaLevel) continue;
      var id=biomeIdAt(i,lat);
      counts[id]=(counts[id]||0)+w; land+=w;
    }
  }
  return Object.keys(counts).map(function(id){
    return {id:id,pct:land?counts[id]/land*100:0};
  }).sort(function(a,b){ return b.pct-a.pct; });
}
function renderRiosBiomasFauna(){
  var box=document.getElementById("biomasFauna");
  var rios=document.getElementById("riosResumen");
  if(!box&&!rios) return;
  ensureRivers();
  if(rios){
    var big=riverStats.longest;
    rios.innerHTML="<h3>Ríos y agua dulce</h3><p>"+
      (riverStats.rivers?
        "Tu planeta tiene <strong>"+riverStats.rivers+" ríos con nombre</strong>, "+
        riverStats.lakes+" celdas de lago y arroyos en "+fmt(riverStats.streams)+
        " celdas. El mayor es el <strong>"+big.name+"</strong>: nace en las alturas, "+
        "riega su ribera fértil y desemboca en un delta. Toca un río para ver su nombre; "+
        "los patos, el ganado y las ciudades prosperan junto al agua dulce. "+
        "Y tú también creas la tuya: en Terreno, <strong>Crear río</strong> y "+
        "<strong>Crear lago</strong> dibujan agua dulce donde quieras.":
        "Todavía no hay ríos grandes: eleva cordilleras y deja que la lluvia de las "+
        "cuencas encuentre el camino al mar, o dibuja el tuyo en Terreno con "+
        "<strong>Crear río</strong> y <strong>Crear lago</strong>.") +
      "</p>";
  }
  if(!box) return;
  var shares=biomeShares().filter(function(s){ return s.pct>=0.4; }).slice(0,10);
  var alive={};
  animals.forEach(function(a){ ensureAnimalSpecies(a); alive[a.species]=(alive[a.species]||0)+1; });
  var html="<h3>Biomas de tu planeta y su fauna pixel</h3>"+
    "<p class=\"senda-sub\">Cada bioma nace del relieve, la temperatura, la humedad y el agua dulce. "+
    "Al crear animales <strong>eliges tú la especie</strong> en el selector —gallinas, patos, "+
    "vacas, ovejas, lobos, salmones— o dejas Automática y el bioma decide el grupo fundador.</p>"+
    "<div class=\"biome-chips\">";
  shares.forEach(function(s){
    var b=BIOMES[s.id];
    html+="<span class=\"biome-chip\"><i style=\"background:rgb("+b.tint.join(",")+")\"></i>"+
      b.name+" · "+s.pct.toFixed(1).replace(".",",")+"%</span>";
  });
  html+="</div><div class=\"fauna-grid\" id=\"faunaGrid\"></div>";
  box.innerHTML=html;
  var grid=document.getElementById("faunaGrid");
  Object.keys(FAUNA).forEach(function(id){
    var f=FAUNA[id],n=alive[id]||0;
    var card=document.createElement("div");
    card.className="fauna-card"+(n?" alive":"");
    card.appendChild(pixelSpeciesCanvas(id,2));
    var body=document.createElement("div");
    body.innerHTML="<strong>"+f.name+"</strong>"+
      (n?" <span class=\"fauna-n\">×"+n+"</span>":"")+
      "<small>"+f.biomes.map(function(b){ return BIOMES[b]?BIOMES[b].name:b; }).slice(0,3).join(" · ")+"</small>"+
      "<small>"+(f.domesticable?"Domesticable · ":"Salvaje · ")+f.product+"</small>";
    card.appendChild(body);
    grid.appendChild(card);
  });
}
var _faunaPanelTimer=setInterval(function(){
  var box=document.getElementById("biomasFauna");
  var rios=document.getElementById("riosResumen");
  var visible=function(el){
    return el&&el.getClientRects().length>0&&
      !el.closest("[hidden]");
  };
  if(visible(box)||visible(rios)) renderRiosBiomasFauna();
},8000);
setTimeout(renderRiosBiomasFauna,1500);
