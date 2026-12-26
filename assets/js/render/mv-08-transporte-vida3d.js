/* ============================================================
 * Mundo Vivo 3D · 08 · Transporte, seres 2D, minimapa y LOD de vista
 * ------------------------------------------------------------
 * Vehiculos segun tecnologia y proporcionados a sus carreteras,
 * seres 2D pequenos en proporcion a la ciudad, marcadores lejanos,
 * minimapa, inspector y updateLOD(): que grupos
 * se ven segun la altitud de la camara.
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Transporte según la inteligencia =================
   Cada vehiculo existe solo tras desbloquear su habilidad en la
   rama Inteligencia y Sabiduria (mv-17): canoas, veleros (42),
   cargueros (66), autos (76), aviones (82) y autos voladores
   (95, levitacion urbana). Nada aparece antes de su puerta. */
var vehicleTimer=0;
var VEHICLE_COLORS=["#e8ecf0","#c93b3b","#2e7ab8","#ffb02e","#2e9e57","#39424e","#ff8fab","#7a4a9e"];
function enemyCityOf(c){
  var tribe=tribes[c.tribe];
  if(!tribe||!tribe.atWar.length) return null;
  var best=null,bestD=9;
  cities.forEach(function(o){
    if(tribe.atWar.indexOf(o.tribe)<0) return;
    var d=angDist(c.lat,c.lon,o.lat,o.lon);
    if(d<bestD){ bestD=d; best=o; }
  });
  return best;
}
function desiredVehicles(){
  var specs=[];
  var connections=three.ready&&three.connections.length?three.connections:computeCityConnections();
  var roadPairs={},seaPairs={},airPairs={};
  connections.forEach(function(conn){
    if(conn.road){ (roadPairs[conn.a.name]=roadPairs[conn.a.name]||[]).push(conn); (roadPairs[conn.b.name]=roadPairs[conn.b.name]||[]).push(conn); }
    if(conn.sea){ (seaPairs[conn.a.name]=seaPairs[conn.a.name]||[]).push(conn); (seaPairs[conn.b.name]=seaPairs[conn.b.name]||[]).push(conn); }
    if(conn.air){ (airPairs[conn.a.name]=airPairs[conn.a.name]||[]).push(conn); (airPairs[conn.b.name]=airPairs[conn.b.name]||[]).push(conn); }
  });
  cities.forEach(function(c){
    var tribe=tribes[c.tribe];
    var accent=tribe?tribe.color:"#ffffff";
    if(c.tech>=76){ /* automovil */
      var carCount=clamp(3+Math.floor(c.pop/3500)+(c.tech>=86?2:0),3,8);
      for(var k=0;k<carCount;k++){
        var roads=roadPairs[c.name]||[];
        if(roads.length&&k<carCount-2){
          var conn=roads[k%roads.length];
          specs.push({key:"car:"+c.name+":"+k,type:"car",city:c,other:conn.a===c?conn.b:conn.a,accent:accent});
        }else{
          specs.push({key:"carlocal:"+c.name+":"+k,type:"car",city:c,other:null,accent:accent});
        }
      }
      if(c.tech>=78){
        var truckRoad=(roadPairs[c.name]&&roadPairs[c.name][0])||null;
        specs.push({key:"truck:"+c.name,type:"truck",city:c,
          other:truckRoad?(truckRoad.a===c?truckRoad.b:truckRoad.a):null,accent:accent});
        if(c.pop>9000&&roadPairs[c.name]&&roadPairs[c.name][1]){
          var tr2=roadPairs[c.name][1];
          specs.push({key:"truck2:"+c.name,type:"truck",city:c,
            other:tr2.a===c?tr2.b:tr2.a,accent:accent});
        }
      }
    }
    if(c.coastal&&c.tech>=12&&c.tech<48){
      for(var cn=0;cn<2;cn++) specs.push({key:"canoe:"+c.name+":"+cn,type:"canoe",city:c,other:null,accent:accent});
    }
    if(c.coastal&&c.tech>=42){ /* navegacion a vela */
      var seas=seaPairs[c.name]||[];
      var shipType=c.tech>=66?"cargo":"sail"; /* vapor */
      if(seas.length){
        var sconn=seas[0];
        if(c.name<sconn.a.name||c.name<sconn.b.name||sconn.a===c){
          specs.push({key:"ship:"+[sconn.a.name,sconn.b.name].sort().join("-"),
            type:shipType,city:sconn.a,other:sconn.b,accent:accent});
        }
      }else{
        specs.push({key:"shiplocal:"+c.name,type:shipType,city:c,other:null,accent:accent});
      }
    }
    if(c.tech>=82){ /* aviacion */
      var airs=airPairs[c.name]||[];
      if(airs.length){
        var aconn=airs[0];
        if(aconn.a===c||c.name<aconn.b.name){
          specs.push({key:"plane:"+[aconn.a.name,aconn.b.name].sort().join("-"),
            type:"plane",city:aconn.a,other:aconn.b,accent:accent});
          if(Math.max(aconn.a.pop,aconn.b.pop)>7000){
            specs.push({key:"plane2:"+[aconn.a.name,aconn.b.name].sort().join("-"),
              type:"plane",city:aconn.b,other:aconn.a,accent:accent});
          }
        }
      }
    }
    /* Autos voladores: solo tras levitacion urbana (95) */
    if(c.tech>=95){
      var hoverCount=clamp(2+Math.floor(c.pop/9000),2,5);
      for(var hv=0;hv<hoverCount;hv++)
        specs.push({key:"hover:"+c.name+":"+hv,type:"hover",city:c,other:null,accent:accent});
    }
    /* Máquinas de guerra: solo existen si la nación está en guerra */
    var enemy=enemyCityOf(c);
    if(enemy){
      if(c.tech>=64&&routeWaterFrac(c,enemy)<0.42)
        specs.push({key:"tank:"+c.name,type:"tank",city:c,other:enemy,accent:accent});
      if(c.tech>=88) /* coheteria: reactores militares */
        specs.push({key:"jet:"+c.name,type:"jet",city:c,other:enemy,accent:accent});
      if(c.coastal&&enemy.coastal&&c.tech>=72) /* electricidad: buques modernos */
        specs.push({key:"warship:"+c.name,type:"warship",city:c,other:enemy,accent:accent});
    }
  });
  var seen={},out=[];
  specs.forEach(function(s){
    if(seen[s.key]||out.length>=175) return;
    seen[s.key]=true; out.push(s);
  });
  return out;
}
function maintainVehicles(){
  var specs=desiredVehicles();
  var byKey={};
  vehicles.forEach(function(v){ byKey[v.key]=v; });
  var next=[];
  specs.forEach(function(spec){
    var v=byKey[spec.key];
    if(!v){
      v={
        key:spec.key,type:spec.type,city:spec.city,other:spec.other,accent:spec.accent,
        t:Math.random(),dir:Math.random()<0.5?1:-1,angle:rand(0,Math.PI*2),
        lat:spec.city.lat,lon:spec.city.lon,heading:rand(0,Math.PI*2),alt:0,
        color:choice(VEHICLE_COLORS),seed:rand(1,9999),bank:0,pitch:0,
        speedCur:0,cruiseFactor:rand(0.82,1.18),reckless:rand(0.5,1.7),
        brake:0,crashed:0,crashSpin:0,phase:null,phaseT:rand(1,5),
        fromCity:spec.city,toCity:spec.other,gear:1,holds:0,holdAnnounced:false,
        laneDir:Math.random()<0.5?1:-1,wakeTimer:rand(0,1),shotTimer:rand(2,6)
      };
      if(spec.type==="plane"){
        v.phase="parked"; v.phaseT=rand(0.5,7);
        var ap=airportOf(spec.city);
        if(ap){ var gate=runwayPoint(ap,ap.heading,-0.018,0.016);
          v.lat=gate.lat; v.lon=gate.lon; v.heading=ap.heading-Math.PI/2; }
        v.alt=0.0012;
      }
    }else{
      v.city=spec.city; v.accent=spec.accent;
      if(v.type!=="plane"&&v.type!=="jet") v.other=spec.other;
      if(v.type!==spec.type){ v.type=spec.type; v.phase=null; v.crashed=0; }
      if(v.type==="plane"&&(!v.fromCity||cities.indexOf(v.fromCity)<0||
         !v.toCity||cities.indexOf(v.toCity)<0)){
        v.fromCity=spec.city; v.toCity=spec.other; v.phase="parked"; v.phaseT=rand(1,4);
      }
    }
    next.push(v);
  });
  vehicles=next;
}
function vehicleEndpoints(v){
  if(v.type==="plane"){
    var a=airportOf(v.city)||v.city;
    var b=v.other?(airportOf(v.other)||v.other):v.city;
    return {a:a,b:b};
  }
  if(v.type==="sail"||v.type==="cargo"||v.type==="warship"){
    var pa=portOf(v.city)||v.city;
    var pb=v.other?(portOf(v.other)||v.other):pa;
    return {a:pa,b:pb};
  }
  return {a:v.city,b:v.other||v.city};
}
/* Punto de la pista: along = a lo largo del eje (-0.048..0.048),
   side = desplazamiento lateral (positivo a la izquierda del rumbo) */
function runwayPoint(ap,dir,along,side){
  return offsetLatLon(ap.lat,ap.lon,dir,side,along);
}
function turnToward(v,want,rate,dt){
  v.heading+=clamp(wrapLon(want-v.heading),-rate*dt,rate*dt);
}
function moveToward(v,point,speed,dt,turnRate){
  var dist=angDist(v.lat,v.lon,point.lat,point.lon);
  turnToward(v,bearing(v.lat,v.lon,point.lat,point.lon),turnRate||1.6,dt);
  var step=Math.min(dist,speed*dt);
  v.lat=clamp(v.lat+Math.cos(v.heading)*step,-1.42,1.42);
  v.lon=wrapLon(v.lon+Math.sin(v.heading)*step/Math.max(0.3,Math.cos(v.lat)));
  return dist<0.006;
}
function airportWeatherBad(city){
  var ap=airportOf(city)||city;
  var w=weatherAt(ap.lat,ap.lon);
  return w.severity>0.88||w.type==="huracan"||w.type==="granizo"||
    (w.type==="nieve"&&w.severity>0.7);
}
function rushFactor(lon){
  var h=localHour(lon);
  if((h>6.8&&h<9.6)||(h>16.8&&h<19.8)) return 0.60;   /* hora pico */
  if(h>12&&h<14) return 0.84;
  if(h>22.5||h<4.5) return 1.08;                        /* calles vacías */
  return 1;
}
function updatePlane(v,dt){
  var from=v.fromCity,to=v.toCity;
  if(!from||!to){ v.phase="parked"; return; }
  var apFrom=airportOf(from)||from, apTo=airportOf(to)||to;
  var distAB=Math.max(0.08,angDist(apFrom.lat,apFrom.lon,apTo.lat,apTo.lon));
  var cruiseAlt=clamp(0.050+distAB*0.035,0.052,0.088);
  var wHere=weatherAt(v.lat,v.lon);
  v.phaseT-=dt;
  switch(v.phase){
    case "parked": {
      var sideS=Math.cos((v.runwayDir||apFrom.heading)-apFrom.heading)>=0?1:-1;
      var gate=runwayPoint(apFrom,apFrom.heading,-0.018,0.016);
      v.lat=gate.lat; v.lon=gate.lon; v.alt=0.0012; v.pitch=0; v.gear=1;
      turnToward(v,apFrom.heading-Math.PI/2,1.2,dt);
      v.speedCur=0;
      if(v.phaseT<=0){
        if(airportWeatherBad(from)){
          v.phaseT=rand(3,6);
          if(!v.holdAnnounced){
            v.holdAnnounced=true;
            logEvent("Vuelo "+from.name+" → "+to.name+" retrasado: el temporal cierra la pista de "+from.name+".");
          }
        }else{
          v.holdAnnounced=false; v.holds=0;
          var wantDir=bearing(apFrom.lat,apFrom.lon,apTo.lat,apTo.lon);
          v.runwayDir=Math.cos(wantDir-apFrom.heading)>=0?apFrom.heading:apFrom.heading+Math.PI;
          v.phase="taxiOut"; v.phaseT=30;
        }
      }
      break;
    }
    case "taxiOut": {
      var sgn=Math.cos(v.runwayDir-apFrom.heading)>=0?1:-1;
      var taxiPt=runwayPoint(apFrom,v.runwayDir,-0.038,0.0095*sgn);
      var thresh=runwayPoint(apFrom,v.runwayDir,-0.048,0);
      var target=angDist(v.lat,v.lon,taxiPt.lat,taxiPt.lon)>0.008?taxiPt:thresh;
      v.alt=0.0012; v.gear=1; v.pitch=0;
      if(moveToward(v,target,0.0075,dt,1.1)&&target===thresh){
        v.phase="lineup"; v.phaseT=rand(0.7,1.4); v.along=-0.048; v.speedCur=0;
      }
      if(v.phaseT<=0){ v.phase="lineup"; v.phaseT=0.8; v.along=-0.048; }
      break;
    }
    case "lineup": {
      var lp=runwayPoint(apFrom,v.runwayDir,-0.048,0);
      v.lat=lp.lat; v.lon=lp.lon; v.alt=0.0012;
      turnToward(v,v.runwayDir,1.8,dt);
      if(Math.random()<dt*6) spawnParticle(v.lat,v.lon,0.004,{
        color:"#e8ecf0",life:0.7,size:2.4,vAlt:0.01,
        vLat:-Math.cos(v.heading)*0.02,vLon:-Math.sin(v.heading)*0.02});
      if(v.phaseT<=0){ v.phase="takeoff"; }
      break;
    }
    case "takeoff": {
      v.speedCur=Math.min(0.082,v.speedCur+dt*0.030);
      v.along+=v.speedCur*dt;
      var tp=runwayPoint(apFrom,v.runwayDir,v.along,0);
      v.lat=tp.lat; v.lon=tp.lon; v.heading=v.runwayDir;
      if(v.along>0.002){
        v.pitch=clamp(v.pitch+dt*0.55,0,0.30);       /* rotación */
        v.alt+=dt*(0.010+v.speedCur*0.35)*(v.along>0.02?1.6:1);
      }else{ v.pitch=0; v.alt=0.0012; }
      if(v.alt>0.014) v.gear=Math.max(0,v.gear-dt*1.4);
      if(v.along>0.075||v.alt>0.030){
        v.phase="climb"; v.cruiseT=clamp(0.075/distAB,0.03,0.22);
        v.blendLat=v.lat; v.blendLon=v.lon; v.blendT=0;
      }
      break;
    }
    case "climb": {
      v.speedCur=Math.min(0.092,v.speedCur+dt*0.02);
      v.pitch=clamp(0.22-(v.alt/cruiseAlt)*0.20,0.02,0.24);
      v.alt=Math.min(cruiseAlt,v.alt+dt*0.016);
      v.gear=Math.max(0,v.gear-dt*1.4);
      v.cruiseT+=dt*v.speedCur/distAB;
      var cl=lerp(apFrom.lat,apTo.lat,v.cruiseT);
      var co=apFrom.lon+lonDiff(apTo.lon,apFrom.lon)*v.cruiseT;
      if(v.blendT<1){
        v.blendT=Math.min(1,v.blendT+dt/2.6);
        var bf=v.blendT*v.blendT*(3-2*v.blendT);
        cl=lerp(v.blendLat,cl,bf);
        co=v.blendLon+lonDiff(co,v.blendLon)*bf;
      }
      turnToward(v,bearing(v.lat,v.lon,cl,co),0.7,dt);
      v.lat=cl; v.lon=wrapLon(co);
      if(v.alt>=cruiseAlt-0.002) v.phase="cruise";
      break;
    }
    case "cruise": {
      var headwind=1-clamp(wHere.wind,0,1.4)*0.16-clamp(wHere.severity,0,1.2)*0.12;
      v.speedCur=0.092*headwind;
      v.cruiseT+=dt*v.speedCur/distAB;
      v.pitch=clamp(v.pitch-dt*0.3,0,0.3);
      /* Desvío alrededor de tormentas + turbulencia */
      var detour=0;
      storms.forEach(function(st){
        var sd=angDist(v.lat,v.lon,st.lat,st.lon);
        if(sd<st.radius*1.25) detour+=Math.sin(time*0.7+v.seed)*0.035;
      });
      var crLat=lerp(apFrom.lat,apTo.lat,v.cruiseT);
      var crLon=wrapLon(apFrom.lon+lonDiff(apTo.lon,apFrom.lon)*v.cruiseT);
      var routeHead=bearing(apFrom.lat,apFrom.lon,apTo.lat,apTo.lon);
      var dp=offsetLatLon(crLat,crLon,routeHead,detour,0);
      turnToward(v,bearing(v.lat,v.lon,dp.lat,dp.lon),0.8,dt);
      v.lat=dp.lat; v.lon=dp.lon;
      v.alt=cruiseAlt+Math.sin(time*1.3+v.seed)*0.0016*(1+wHere.severity*2.2);
      v.bank=Math.sin(time*0.9+v.seed)*0.08+detour*2.2;
      /* Estelas de condensación */
      if(Math.random()<dt*14*precipDensity(v.lat,v.lon)){
        var tail=offsetLatLon(v.lat,v.lon,v.heading,0,-0.014);
        spawnParticle(tail.lat,tail.lon,v.alt,{color:"#ffffff",life:rand(1.2,2.2),
          size:rand(2.2,3.6),vAlt:-0.002});
      }
      if(v.cruiseT>0.84){ v.phase="descent"; v.holds=0; }
      break;
    }
    case "holding": {
      /* Patrón de espera circular hasta que la pista se despeje */
      v.holdAngle=(v.holdAngle||0)+dt*0.55;
      var hp=offsetLatLon(apTo.lat,apTo.lon,v.holdAngle,0,0.085);
      turnToward(v,bearing(v.lat,v.lon,hp.lat,hp.lon),0.9,dt);
      v.lat=hp.lat; v.lon=hp.lon;
      v.alt=clamp(v.alt+(0.042-v.alt)*dt,0.03,0.06);
      v.bank=0.38; v.pitch=0.03; v.gear=0;
      if(v.phaseT<=0){
        if(airportWeatherBad(to)&&v.holds<2){
          v.holds++; v.phaseT=rand(6,10);
        }else if(airportWeatherBad(to)&&v.holds>=2){
          logEvent("El vuelo a "+to.name+" se desvía de vuelta a "+from.name+" por el temporal.","bad");
          var tmp=v.fromCity; v.fromCity=v.toCity; v.toCity=tmp;
          v.phase="descent";
        }else v.phase="descent";
      }
      break;
    }
    case "descent": {
      var inDir=bearing(apFrom.lat,apFrom.lon,apTo.lat,apTo.lon);
      v.landDir=Math.cos(inDir-apTo.heading)>=0?apTo.heading:apTo.heading+Math.PI;
      if(airportWeatherBad(to)&&v.alt>0.02){
        v.phase="holding"; v.phaseT=rand(6,10); v.holdAngle=rand(0,6.28);
        logEvent("Un avión entra en espera sobre "+to.name+": la pista está bajo el temporal.");
        break;
      }
      var approach=runwayPoint(apTo,v.landDir,-0.17,0);
      var dApp=angDist(v.lat,v.lon,approach.lat,approach.lon);
      v.gear=Math.min(1,v.gear+dt*1.2);
      v.pitch=clamp(v.pitch+dt*0.2,-0.06,0.10);
      v.bank*=0.92;
      if(dApp>0.012){
        moveToward(v,approach,0.070,dt,0.75);
        var wantAlt=clamp(0.010+dApp*0.28,0.012,cruiseAlt);
        v.alt+=(wantAlt-v.alt)*clamp(dt*1.4,0,1);
      }else v.phase="final";
      break;
    }
    case "final": {
      /* Senda de planeo alineada con la pista hasta la zona de contacto */
      var touch=runwayPoint(apTo,v.landDir,-0.034,0);
      var dTouch=angDist(v.lat,v.lon,touch.lat,touch.lon);
      v.gear=1;
      v.pitch=dTouch<0.035?0.16:0.05;    /* flare antes de tocar */
      moveToward(v,touch,0.052,dt,1.5);
      turnToward(v,v.landDir,1.6,dt);
      v.alt=Math.max(0.0012,Math.min(v.alt,dTouch*0.30+0.0012));
      if(dTouch<0.007){
        v.phase="landing"; v.along=-0.034; v.speedCur=0.052;
        /* Humo de neumáticos al tocar */
        for(var sm=0;sm<7;sm++) spawnParticle(v.lat,v.lon,0.003,{
          color:"#e8ecf0",life:rand(0.6,1.2),size:rand(2.4,4),
          vLat:rand(-0.01,0.01),vLon:rand(-0.01,0.01),vAlt:0.012});
        if(wHere.severity>0.7&&Math.random()<0.4)
          logEvent("Aterrizaje duro en "+to.name+" bajo la lluvia: el avión frena derrapando en la pista mojada.");
      }
      break;
    }
    case "landing": {
      v.speedCur=Math.max(0.009,v.speedCur-dt*0.020);  /* frenada + reversa */
      v.along+=v.speedCur*dt;
      var rp=runwayPoint(apTo,v.landDir,v.along,0);
      v.lat=rp.lat; v.lon=rp.lon; v.heading=v.landDir;
      v.alt=0.0012; v.pitch=clamp(v.pitch-dt*0.5,0,0.2); v.gear=1;
      if(v.speedCur>0.03&&Math.random()<dt*10) spawnParticle(v.lat,v.lon,0.004,{
        color:"#dfe8f2",life:0.6,size:2.6,vAlt:0.014,
        vLat:Math.cos(v.heading)*0.03,vLon:Math.sin(v.heading)*0.03});
      if(v.along>0.034||v.speedCur<=0.0105){ v.phase="taxiIn"; v.phaseT=30; }
      break;
    }
    case "taxiIn": {
      var sgn2=Math.cos(v.landDir-apTo.heading)>=0?1:-1;
      var taxi2=runwayPoint(apTo,v.landDir,0.038,0.0095*sgn2);
      var gate2=runwayPoint(apTo,apTo.heading,-0.018,0.016);
      var tgt=angDist(v.lat,v.lon,taxi2.lat,taxi2.lon)>0.010?taxi2:gate2;
      v.alt=0.0012; v.gear=1; v.pitch=0;
      if(moveToward(v,tgt,0.0075,dt,1.1)&&tgt===gate2){
        var tmp2=v.fromCity; v.fromCity=v.toCity; v.toCity=tmp2;
        v.phase="parked"; v.phaseT=rand(4,9);   /* desembarque y combustible */
        v.runwayDir=null;
        to.happiness=clamp(to.happiness+0.004,0.1,1);
        var tribeTo=tribes[to.tribe];
        if(tribeTo) tribeTo.treasury=(tribeTo.treasury||0)+6;
      }
      if(v.phaseT<=0){
        var tmp3=v.fromCity; v.fromCity=v.toCity; v.toCity=tmp3;
        v.phase="parked"; v.phaseT=rand(3,7); v.runwayDir=null;
      }
      break;
    }
    default:
      v.phase="parked"; v.phaseT=rand(1,4);
  }
}
function triggerAccident(v,other){
  v.crashed=rand(9,18);
  v.crashSpin=rand(-0.9,0.9);
  trafficAccidents++; lastAccidentAt=time;
  var w=weatherAt(v.lat,v.lon);
  var cause=w.type==="nieve"?"el hielo en la calzada":
    w.type==="lluvia"||w.type==="tormenta"||w.type==="huracan"?"la pista mojada":
    w.type==="niebla"?"la niebla cerrada":
    isNightAt(v.lon)?"la noche y el cansancio":
    rushFactor(v.lon)<0.7?"el tráfico de la hora pico":"un despiste al volante";
  var place=v.other?("en la carretera "+v.city.name+" – "+v.other.name):
    ("en una avenida de "+v.city.name);
  logEvent("Accidente de tráfico "+place+" por "+cause+
    ": la vía queda bloqueada y se forma el atasco.","bad");
  if(Math.random()<0.75) toast("🚗 Accidente "+place);
  burst(v.lat,v.lon,"#ffb02e",16,0.04,0.02);
  burst(v.lat,v.lon,"#8a8a9a",12,0.03,0.035);
  sfx.boom();
  v.city.happiness=clamp(v.city.happiness-0.02,0.1,1);
  v.city.infra=clamp((v.city.infra||0.55)-0.015,0.12,1);
  if(other&&!other.crashed&&Math.random()<0.55){
    other.crashed=rand(8,15); other.crashSpin=rand(-0.8,0.8);
    logEvent("Un segundo vehículo choca contra el primero: accidente en cadena.","bad");
  }
}
function updateVehicles(dt){
  vehicleTimer-=dt;
  if(vehicleTimer<=0){ vehicleTimer=2.2; maintainVehicles(); }
  /* Grupos de carretera para seguir al de delante y formar atascos */
  var roadGroups={};
  vehicles.forEach(function(v){
    if((v.type==="car"||v.type==="truck"||v.type==="tank")&&v.other){
      var key=[v.city.name,v.other.name].sort().join("-")+"|"+v.dir;
      (roadGroups[key]=roadGroups[key]||[]).push(v);
    }
  });
  Object.keys(roadGroups).forEach(function(key){
    roadGroups[key].sort(function(a,b){ return a.t*a.dir-b.t*b.dir; });
  });
  vehicles.forEach(function(v){
    var wHere=weatherAt(v.lat,v.lon);
    if(v.type==="plane"){ updatePlane(v,dt); return; }
    if(v.type==="jet"){
      var target=v.other||v.city;
      v.angle+=dt*0.85;
      var jp=offsetLatLon(target.lat,target.lon,v.angle,0,0.075);
      turnToward(v,bearing(v.lat,v.lon,jp.lat,jp.lon),1.6,dt);
      v.lat=jp.lat; v.lon=jp.lon;
      v.alt=0.048+Math.sin(time*0.8+v.seed)*0.008;
      v.bank=0.55; v.pitch=0.02;
      v.shotTimer-=dt;
      if(v.shotTimer<=0){
        v.shotTimer=rand(3.5,7);
        burst(target.lat+rand(-0.02,0.02),target.lon+rand(-0.02,0.02),"#ff8a5c",18,0.05,0.03);
        target.pop*=rand(0.985,0.995);
        target.infra=clamp((target.infra||0.55)-0.02,0.12,1);
        battleSites.push({lat:target.lat,lon:target.lon,heading:v.heading,
          life:rand(5,9),seed:rand(0,9)});
        if(battleSites.length>14) battleSites.shift();
        buildingsDirty=true;
      }
      return;
    }
    if(v.type==="hover"){
      /* Carril aereo: orbita la ciudad a dos alturas, sin tocar
         el trafico de abajo. Solo existe tras levitacion (95). */
      var hR=cityRadius(v.city)*(0.55+0.16*(Math.abs(Math.sin(v.seed))>0.5?1:0)+0.10*Math.sin(v.seed*3));
      v.angle+=v.laneDir*dt*0.55/Math.max(0.02,hR)*0.030;
      var hp=offsetLatLon(v.city.lat,v.city.lon,v.city.orientation,
        Math.cos(v.angle)*hR,Math.sin(v.angle)*hR);
      v.lat=hp.lat; v.lon=hp.lon;
      v.heading=v.city.orientation+v.angle+(v.laneDir>0?Math.PI/2:-Math.PI/2);
      v.alt=0.026+0.010*(Math.sin(v.seed*7)>0?1:0)+Math.sin(time*1.6+v.seed)*0.0012;
      v.bank=v.laneDir*0.18; v.speedCur=0.030;
      return;
    }
    var isRoad=v.type==="car"||v.type==="truck"||v.type==="tank";
    var baseSpeed=v.type==="car"?0.031:v.type==="truck"?0.025:v.type==="tank"?0.019:
      v.type==="cargo"||v.type==="warship"?0.016:v.type==="sail"?0.013:0.010;
    var desired=baseSpeed*v.cruiseFactor;
    desired*=1-clamp(wHere.severity,0,1.3)*(isRoad?0.42:0.30)
      -clamp(wHere.wind,0,1.2)*0.12;
    if(wHere.type==="nieve") desired*=0.62;
    if(wHere.type==="niebla") desired*=0.70;
    if(isRoad){
      desired*=rushFactor(v.lon);
      if(isNightAt(v.lon)) desired*=0.88;
    }
    if(v.type==="sail"&&wHere.wind>0.25&&wHere.severity<0.7) desired*=1.18;
    if(v.crashed>0){
      v.crashed-=dt; desired=0;
      if(Math.random()<dt*5) spawnParticle(v.lat,v.lon,0.008,{
        color:Math.random()<0.3?"#ff8a3d":"#6b6b7a",life:rand(0.8,1.6),
        size:rand(2.6,4.4),vAlt:rand(0.02,0.045)});
      if(v.crashed<=0){
        v.crashSpin=0;
        logEvent("La grúa retira el vehículo accidentado cerca de "+v.city.name+" y el tráfico vuelve a fluir.");
      }
    }
    /* Seguir al vehículo de delante: distancia de seguridad y atasco */
    var ahead=null;
    if(isRoad&&v.other){
      var gkey=[v.city.name,v.other.name].sort().join("-")+"|"+v.dir;
      var group=roadGroups[gkey]||[];
      var idx=group.indexOf(v);
      if(idx>=0&&idx<group.length-1) ahead=group[idx+1];
      if(ahead){
        var ends0=vehicleEndpoints(v);
        var dist0=Math.max(0.05,angDist(ends0.a.lat,ends0.a.lon,ends0.b.lat,ends0.b.lon));
        var gap=Math.abs(ahead.t-v.t)*dist0;
        /* Distancia de seguridad a la escala del auto (largo CAR_L):
           frena al acercarse a dos largos del de delante. */
        if(gap<CAR_L*1.9){
          desired=Math.min(desired,ahead.speedCur*clamp(gap/(CAR_L*1.9),0,1));
          if(gap<CAR_L*1.2) desired=Math.min(desired,0.002);
        }
        v.gapAhead=gap;
      }else v.gapAhead=9;
      /* Curiosos en el sentido contrario frenan al pasar el accidente */
      vehicles.forEach(function(o){
        if(o.crashed>0&&o!==v&&o.other&&
           ((o.city===v.city&&o.other===v.other)||(o.city===v.other&&o.other===v.city))&&
           Math.abs(o.t-v.t)<0.05) desired*=0.55;
      });
    }
    /* Aceleración y frenada suaves, con luz de freno */
    var accel=desired>v.speedCur?0.016:0.045;
    var prevSpeed=v.speedCur;
    v.speedCur+=clamp(desired-v.speedCur,-accel*dt,accel*dt);
    v.brake=clamp((prevSpeed-v.speedCur)/Math.max(dt,0.001)*22,0,1);
    if(v.crashed>0) v.brake=0;
    /* Accidentes: velocidad, clima, noche, hora pico y conductor */
    if((v.type==="car"||v.type==="truck")&&!v.crashed&&v.speedCur>0.013){
      var weatherRisk=wHere.type==="nieve"?3.2:wHere.type==="niebla"?2.5:
        wHere.type==="lluvia"?2.1:wHere.severity>0.8?3.4:1;
      var closeRisk=v.gapAhead<CAR_L*1.6?1.9:1;
      var risk=0.0015*v.reckless*weatherRisk*closeRisk*
        (isNightAt(v.lon)?1.5:1)*(rushFactor(v.lon)<0.7?1.7:1)*
        Math.pow(v.speedCur/0.031,2);
      if(Math.random()<dt*risk) triggerAccident(v,ahead);
    }
    if(v.other){
      var ends=vehicleEndpoints(v);
      var dist=Math.max(0.05,angDist(ends.a.lat,ends.a.lon,ends.b.lat,ends.b.lon));
      v.t+=v.dir*dt*v.speedCur/dist;
      if(v.t>1){
        v.t=1; v.dir=-1;
        if(v.type==="tank"&&v.other){
          battleSites.push({lat:v.other.lat,lon:v.other.lon,heading:v.heading,
            life:rand(6,10),seed:rand(0,9)});
          if(battleSites.length>14) battleSites.shift();
          v.other.pop*=rand(0.975,0.99);
          v.other.infra=clamp((v.other.infra||0.55)-0.03,0.12,1);
          buildingsDirty=true;
        }
      }
      if(v.t<0){ v.t=0; v.dir=1; }
      var lat=lerp(ends.a.lat,ends.b.lat,v.t);
      var lon=ends.a.lon+lonDiff(ends.b.lon,ends.a.lon)*v.t;
      var head=bearing(ends.a.lat,ends.a.lon,ends.b.lat,ends.b.lon);
      if(isRoad){
        var rp=routePoint(ends.a,ends.b,v.t);
        var rp2=routePoint(ends.a,ends.b,clamp(v.t+v.dir*0.012,0,1));
        var rp0=routePoint(ends.a,ends.b,clamp(v.t-v.dir*0.012,0,1));
        head=bearing(rp.lat,rp.lon,rp2.lat,rp2.lon);
        var curve=Math.abs(wrapLon(head-bearing(rp0.lat,rp0.lon,rp.lat,rp.lon)));
        if(curve>0.25) v.speedCur*=1-clamp(curve-0.25,0,0.6)*dt*2.2;
        lat=rp.lat; lon=rp.lon;
        /* Carril derecho según el sentido de marcha: el centro del
           carril está a un cuarto del ancho de la carretera, así el
           auto (38% de la avenida) nunca se sale de la calzada. */
        var lane=offsetLatLon(lat,wrapLon(lon),head,-LANE_OFFSET,0);
        v.lat=lane.lat; v.lon=lane.lon; v.alt=0.0009;
        v.heading=head+(v.crashed>0?v.crashSpin:0);
      }else{
        if(v.dir<0) head+=Math.PI;
        v.heading=head;
        v.lat=lat; v.lon=wrapLon(lon);
        v.alt=0.0012+Math.sin(time*1.7+v.seed)*0.0005;
        v.bank=Math.sin(time*1.3+v.seed)*(0.05+wHere.severity*0.10);
        /* Estela en el agua */
        v.wakeTimer-=dt;
        if(v.wakeTimer<=0&&v.speedCur>0.004){
          v.wakeTimer=0.35;
          var stern=offsetLatLon(v.lat,v.lon,v.heading,0,-0.012);
          spawnParticle(stern.lat,stern.lon,0.003,{kind:"splash",color:"#cfeaff",
            life:0.7,size:2.2,vAlt:0.004});
        }
        if(v.type==="warship"){
          v.shotTimer-=dt;
          var enemyPort=v.other;
          if(v.shotTimer<=0&&enemyPort&&angDist(v.lat,v.lon,enemyPort.lat,enemyPort.lon)<0.30){
            v.shotTimer=rand(4,8);
            burst(enemyPort.lat+rand(-0.015,0.015),enemyPort.lon+rand(-0.015,0.015),
              "#ff8a5c",16,0.05,0.03);
            enemyPort.pop*=rand(0.988,0.996);
            battleSites.push({lat:enemyPort.lat,lon:enemyPort.lon,heading:v.heading,
              life:rand(5,8),seed:rand(0,9)});
            if(battleSites.length>14) battleSites.shift();
            buildingsDirty=true;
          }
        }
      }
    }else if(isRoad){
      /* Tráfico urbano: sobre el anillo de avenidas que dibuja mv-07
         (radio 0,72·R, ancho ROAD_W.ring), un carril por sentido a
         ±LANE_OFFSET del centro de la calzada, con semáforos. Antes
         los radios eran 0,66·R y 0,80·R y los autos circulaban
         fuera de la carretera en cuanto la ciudad crecía. */
      var R=cityRadius(v.city)*0.72+(v.laneDir>0?-LANE_OFFSET:LANE_OFFSET);
      var lightPhase=(time*0.14+v.city.seed*0.37)%1;
      var nearLight=Math.abs(((v.angle%(Math.PI/2))+Math.PI/2)%(Math.PI/2))<0.10;
      if(nearLight&&lightPhase>0.55&&!v.crashed){
        desired=0;
        v.speedCur=Math.max(0,v.speedCur-dt*0.05);
        v.brake=1;
      }
      v.angle+=v.laneDir*dt*v.speedCur/Math.max(0.012,R);
      var p=offsetLatLon(v.city.lat,v.city.lon,v.city.orientation,Math.cos(v.angle)*R,Math.sin(v.angle)*R);
      v.lat=p.lat; v.lon=p.lon;
      v.heading=v.city.orientation+v.angle+(v.laneDir>0?Math.PI/2:-Math.PI/2)+
        (v.crashed>0?v.crashSpin:0);
      v.alt=0.0007;
    }else{
      var port=portOf(v.city)||v.city;
      var radius=v.type==="canoe"?0.020:0.030;
      v.angle+=dt*v.speedCur/Math.max(0.012,radius);
      var sp=offsetLatLon(port.lat,port.lon,0,Math.cos(v.angle)*radius,Math.sin(v.angle)*radius);
      if(heightAt(sp.lat,sp.lon)>seaLevel){ v.angle+=dt*1.8; }
      else{ v.lat=sp.lat; v.lon=sp.lon; }
      v.heading=v.angle+Math.PI/2;
      v.alt=0.0012+Math.sin(time*1.7+v.seed)*0.0005;
      v.bank=Math.sin(time*1.4+v.seed)*0.06;
    }
  });
  /* Los frentes de batalla se apagan solos */
  for(var bi=battleSites.length-1;bi>=0;bi--){
    battleSites[bi].life-=dt;
    if(battleSites[bi].life<=0) battleSites.splice(bi,1);
  }
}
function syncVehicles(){
  if(!three.ready) return;
  var parts=three.vehicleParts,frame=_frame;
  resetParts(parts);
  vehicles.forEach(function(v){
    /* Sin factor de escala extra: las medidas de cada vehículo ya
       son absolutas y derivan del ancho de su vía (mv-06). */
    setFrame(frame,v.lat,v.lon,v.heading,v.alt,1);
    var body=shadeColor(v.color,1);
    var accent=shadeColor(v.accent,1);
    if(v.type==="hover"){
      /* Mismo tamaño que un auto de calle: vuela sobre su carril. */
      addPart(parts.carBody,frame,0,0.0006,0,CAR_W,CAR_H*0.72,CAR_L,body);
      addPart(parts.carCabin,frame,0,0.0013,-0.0002,CAR_W*0.82,0.0008,CAR_L*0.46,[0.55,0.95,0.90]);
      addPart(parts.light,frame,0,-0.0006,0,CAR_W*1.25,0.00028,CAR_L*1.08,[0.20,0.85,0.75]);
      addPart(parts.light,frame,-CAR_W*0.30,0.0006,CAR_L/2,0.0004,0.0003,0.0002,"#dffcff");
      addPart(parts.light,frame,CAR_W*0.30,0.0006,CAR_L/2,0.0004,0.0003,0.0002,"#dffcff");
      addPart(parts.light,frame,0,0.0006,-CAR_L/2,0.0008,0.0003,0.0002,[1.2,0.25,0.35]);
      if(Math.sin(time*5+v.seed)>0.2)
        addPart(parts.light,frame,0,0.0021,-0.0009,0.00045,0.00045,0.00045,"#2ee6b8");
    }else if(v.type==="car"||v.type==="truck"){
      /* Proporcionado a su carretera (escala en mv-06): el auto ocupa
         el 38% del ancho de la avenida y el camión el 43%, así dos
         vehículos se cruzan dentro de la calzada y ninguno tapa una
         casa. Todo lo demás —ruedas, faros, conos— cuelga de esas
         medidas. */
      var isTruck=v.type==="truck";
      var vehW=isTruck?TRUCK_W:CAR_W, vehL=isTruck?TRUCK_L:CAR_L;
      var vehH=isTruck?TRUCK_H:CAR_H;
      if(isTruck){
        addPart(parts.truckCab,frame,0,vehH*0.62,vehL*0.36,vehW*0.94,vehH*0.82,vehL*0.26,accent);
        addPart(parts.carCabin,frame,0,vehH*0.86,vehL*0.38,vehW*0.86,vehH*0.42,vehL*0.18,[0.75,0.88,1.0]);
        addPart(parts.truckBox,frame,0,vehH*0.72,-vehL*0.14,vehW,vehH*1.05,vehL*0.68,shadeColor("#e8ecf0",1));
        [[-0.46,0.34],[0.46,0.34],[-0.46,-0.16],[0.46,-0.16],[-0.46,-0.40],[0.46,-0.40]].forEach(function(w){
          addPart(parts.wheel,frame,w[0]*vehW,0.00042,w[1]*vehL,0.00034,0.00084,0.00084,shadeColor("#22262c",1),0,0,Math.PI/2);
        });
      }else{
        addPart(parts.carBody,frame,0,vehH*0.52,0,vehW,vehH*0.62,vehL,body);
        addPart(parts.carCabin,frame,0,vehH*0.98,-vehL*0.06,vehW*0.86,vehH*0.55,vehL*0.48,[0.75,0.88,1.0]);
        [[-0.46,0.32],[0.46,0.32],[-0.46,-0.32],[0.46,-0.32]].forEach(function(w){
          addPart(parts.wheel,frame,w[0]*vehW,0.00036,w[1]*vehL,0.00030,0.00072,0.00072,shadeColor("#22262c",1),0,0,Math.PI/2);
        });
      }
      var frontZ=vehL/2, backZ=-vehL/2;
      var wCar=weatherAt(v.lat,v.lon);
      var lightsOn=isNightAt(v.lon)||wCar.type==="niebla"||wCar.severity>0.55;
      addPart(parts.light,frame,-vehW*0.30,vehH*0.55,frontZ,0.0004,0.00034,0.0002,"#fff3cf");
      addPart(parts.light,frame,vehW*0.30,vehH*0.55,frontZ,0.0004,0.00034,0.0002,"#fff3cf");
      if(lightsOn&&!v.crashed){
        /* Haz de los faros sobre la calzada, dos largos de auto */
        addPart(parts.light,frame,-vehW*0.30,vehH*0.42,frontZ+vehL*0.55,0.0008,0.0003,vehL*1.1,[0.42,0.38,0.24]);
        addPart(parts.light,frame,vehW*0.30,vehH*0.42,frontZ+vehL*0.55,0.0008,0.0003,vehL*1.1,[0.42,0.38,0.24]);
      }
      /* Luz de freno: brilla al frenar de verdad */
      var brakeGlow=0.45+(v.brake||0)*1.5;
      addPart(parts.light,frame,-vehW*0.30,vehH*0.55,backZ,0.00044,0.00034,0.0002,[brakeGlow,0.16,0.22]);
      addPart(parts.light,frame,vehW*0.30,vehH*0.55,backZ,0.00044,0.00034,0.0002,[brakeGlow,0.16,0.22]);
      if(v.crashed>0){
        /* Intermitentes de emergencia + conos + sirenas */
        var blink=Math.sin(time*7+v.seed)>0;
        if(blink){
          addPart(parts.light,frame,-vehW*0.48,vehH*0.6,frontZ,0.0004,0.00036,0.00024,"#ffb02e");
          addPart(parts.light,frame,vehW*0.48,vehH*0.6,frontZ,0.0004,0.00036,0.00024,"#ffb02e");
          addPart(parts.light,frame,-vehW*0.48,vehH*0.6,backZ,0.0004,0.00036,0.00024,"#ffb02e");
          addPart(parts.light,frame,vehW*0.48,vehH*0.6,backZ,0.0004,0.00036,0.00024,"#ffb02e");
        }
        for(var cone=0;cone<3;cone++){
          addPart(parts.flame,frame,(cone-1)*vehW*0.55,0.00045,backZ-0.0016-cone*0.0016,
            0.0007,0.0009,0.0007,"#ff7a2e");
        }
        var siren=Math.sin(time*10+v.seed)>0;
        addPart(parts.light,frame,-vehW*0.24,vehH*1.32,0,0.0006,0.0005,0.0006,siren?"#ff3b4e":"#5b2a30");
        addPart(parts.light,frame,vehW*0.24,vehH*1.32,0,0.0006,0.0005,0.0006,siren?"#2a3a5b":"#3b8cff");
      }
    }else if(v.type==="plane"||v.type==="jet"){
      var bank=v.bank||0, pitch=v.pitch||0, isJet=v.type==="jet";
      var fus=isJet?shadeColor("#9aa6b4",1):shadeColor("#f4f6ff",1);
      var sc=isJet?0.72:1;
      addPart(parts.planeBody,frame,0,0,0,0.0034*sc,0.019*sc,0.0034*sc,fus,Math.PI/2-pitch,0,bank);
      addPart(parts.planeNose,frame,0,Math.sin(pitch)*0.0115,Math.cos(pitch)*0.0115,
        0.0032*sc,0.0052*sc,0.0032*sc,fus,Math.PI/2-pitch,0,bank);
      if(!isJet){
        addPart(parts.planeStripe,frame,-0.00175,0.0007,0.001,0.0004,0.0011,0.013,[0.35,0.55,0.85],-pitch,0,bank);
        addPart(parts.planeStripe,frame,0.00175,0.0007,0.001,0.0004,0.0011,0.013,[0.35,0.55,0.85],-pitch,0,bank);
      }
      var sweep=isJet?0.55:0.16;
      addPart(parts.planeWing,frame,-0.0062*sc,-0.0006,-0.001,0.0105*sc,0.00055,0.0038*sc,accent,-pitch,sweep,bank+0.10);
      addPart(parts.planeWing,frame,0.0062*sc,-0.0006,-0.001,0.0105*sc,0.00055,0.0038*sc,accent,-pitch,-sweep,bank-0.10);
      addPart(parts.planeTail,frame,-0.0028*sc,0.0008,-0.0092*sc,0.0052*sc,0.0005,0.0022*sc,accent,-pitch,0.14,bank);
      addPart(parts.planeTail,frame,0.0028*sc,0.0008,-0.0092*sc,0.0052*sc,0.0005,0.0022*sc,accent,-pitch,-0.14,bank);
      addPart(parts.planeTail,frame,0,0.0028*sc,-0.0094*sc,0.00055,0.0048*sc,0.0026*sc,accent,-pitch,0,bank);
      addPart(parts.planeEngine,frame,-0.0048*sc,-0.0018,0.0012,0.0019*sc,0.0038*sc,0.0019*sc,shadeColor("#39424e",1),Math.PI/2-pitch,0,bank);
      addPart(parts.planeEngine,frame,0.0048*sc,-0.0018,0.0012,0.0019*sc,0.0038*sc,0.0019*sc,shadeColor("#39424e",1),Math.PI/2-pitch,0,bank);
      if(isJet){
        /* Posquemador y misiles bajo las alas */
        addPart(parts.flame,frame,0,0,-0.0115,0.0022,0.0075,0.0022,"#ffb02e",-Math.PI/2,0,bank);
        addPart(parts.planeEngine,frame,-0.0068,-0.0016,-0.001,0.0011,0.005,0.0011,shadeColor("#e8ecf0",1),Math.PI/2,0,bank);
        addPart(parts.planeEngine,frame,0.0068,-0.0016,-0.001,0.0011,0.005,0.0011,shadeColor("#e8ecf0",1),Math.PI/2,0,bank);
      }
      /* Tren de aterrizaje: fuera en pista y en la aproximación */
      if(!isJet&&(v.gear||0)>0.35){
        [[0,0.0075],[-0.0022,-0.001],[0.0022,-0.001]].forEach(function(g){
          addPart(parts.wheel,frame,g[0],-0.0034,g[1],0.0007,0.0017,0.0017,
            shadeColor("#22262c",1),0,0,Math.PI/2);
          addPart(parts.planeEngine,frame,g[0],-0.0022,g[1],0.00045,0.0022,0.00045,
            shadeColor("#c8d0da",1),0,0,0);
        });
      }
      if(Math.sin(time*6+v.seed)>0.35){
        addPart(parts.light,frame,0,0.0022,-0.001,0.0011,0.0011,0.0011,"#ff5d73");
      }
      addPart(parts.light,frame,-0.0112*sc,0.0002,-0.0022,0.0009,0.0009,0.0009,"#ff5d73");
      addPart(parts.light,frame,0.0112*sc,0.0002,-0.0022,0.0009,0.0009,0.0009,"#2ee6b8");
      if(!isJet&&(v.phase==="parked")){
        /* Carrito de equipaje y escalera junto a la puerta */
        addPart(parts.container,frame,0.0052,-0.0012,0.002,0.0032,0.0022,0.0052,shadeColor("#e8ecf0",1));
        addPart(parts.container,frame,0.0052,0.0006,0.002,0.0028,0.0014,0.0044,accent);
        addPart(parts.planeTail,frame,-0.0042,-0.0016,0.0068,0.0022,0.0032,0.0012,shadeColor("#c8d0da",1),0.5,0,0);
      }
    }else if(v.type==="tank"){
      /* También cabe en su carril: ancho de camión, algo más corto. */
      var olive=shadeColor("#5a6b46",1), darkT=shadeColor("#39422e",1);
      addPart(parts.tankHull,frame,0,0.00085,0,TRUCK_W*0.82,0.0011,TRUCK_L*0.78,olive);
      addPart(parts.tankHull,frame,-TRUCK_W*0.42,0.00055,0,0.00062,0.00095,TRUCK_L*0.82,darkT);
      addPart(parts.tankHull,frame,TRUCK_W*0.42,0.00055,0,0.00062,0.00095,TRUCK_L*0.82,darkT);
      addPart(parts.tankTurret,frame,0,0.00165,-0.0003,TRUCK_W*0.62,0.00085,TRUCK_L*0.36,olive);
      addPart(parts.tankBarrel,frame,0,0.00178,TRUCK_L*0.42,0.0003,TRUCK_L*0.55,0.0003,darkT,Math.PI/2,0,0);
      addPart(parts.planeTail,frame,TRUCK_W*0.30,0.0025,-0.0011,0.0011,0.0008,0.0002,accent);
      addPart(parts.light,frame,-TRUCK_W*0.28,0.0010,TRUCK_L*0.40,0.00034,0.0003,0.0002,"#fff3cf");
      addPart(parts.light,frame,TRUCK_W*0.28,0.0010,TRUCK_L*0.40,0.00034,0.0003,0.0002,"#fff3cf");
    }else if(v.type==="warship"){
      var hullW=shadeColor("#5b6672",1);
      addPart(parts.shipHull,frame,0,0.0024,0,0.0058,0.0042,0.023,hullW,0,0,v.bank);
      addPart(parts.shipBow,frame,0,0.0024,0.0142,0.0056,0.0060,0.0042,hullW,Math.PI/2,0,v.bank);
      addPart(parts.tankTurret,frame,0,0.0056,0.0068,0.0038,0.0020,0.0042,hullW,0,0,v.bank);
      addPart(parts.tankBarrel,frame,-0.0011,0.0060,0.0118,0.0006,0.0068,0.0006,shadeColor("#39424e",1),Math.PI/2,0,v.bank);
      addPart(parts.tankBarrel,frame,0.0011,0.0060,0.0118,0.0006,0.0068,0.0006,shadeColor("#39424e",1),Math.PI/2,0,v.bank);
      addPart(parts.shipCabin,frame,0,0.0072,-0.0042,0.0046,0.0062,0.0042,shadeColor("#e8ecf0",1),0,0,v.bank);
      addPart(parts.shipMast,frame,0,0.0135,-0.0042,0.0006,0.010,0.0006,shadeColor("#39424e",1),0,0,v.bank);
      addPart(parts.planeTail,frame,0.0016,0.0172,-0.0042,0.0032,0.0020,0.0004,accent,0,0,v.bank);
      addPart(parts.light,frame,0,0.0112,-0.0042,0.0012,0.0012,0.0012,"#ffd166");
    }else if(v.type==="sail"){
      addPart(parts.shipHull,frame,0,0.0016,0,0.0042,0.0028,0.0135,shadeColor("#7a4a30",1),0,0,v.bank);
      addPart(parts.shipBow,frame,0,0.0016,0.0086,0.0040,0.0052,0.0028,shadeColor("#7a4a30",1),Math.PI/2,0,v.bank);
      addPart(parts.shipCabin,frame,0,0.0038,-0.0038,0.0034,0.0022,0.0036,shadeColor("#e8dcc2",1),0,0,v.bank);
      addPart(parts.shipMast,frame,0,0.0082,0.0018,0.0007,0.0135,0.0007,shadeColor("#5b3a22",1),0,0,v.bank);
      addPart(parts.shipSail,frame,0,0.0034,0.0016,1,0.0105,0.0088,shadeColor("#ffffff",0.98),0,0,v.bank);
      addPart(parts.shipSail,frame,0,0.0036,0.0020,1,0.0072,-0.0052,mixColor("#ffffff",v.accent,0.45),0,0,v.bank);
      addPart(parts.light,frame,0,0.0154,0.0018,0.0011,0.0011,0.0011,"#ffd166");
    }else if(v.type==="cargo"){
      addPart(parts.shipHull,frame,0,0.0024,0,0.0062,0.0044,0.024,shadeColor("#37424e",1),0,0,v.bank);
      addPart(parts.shipBow,frame,0,0.0024,0.0148,0.0060,0.0062,0.0044,shadeColor("#37424e",1),Math.PI/2,0,v.bank);
      var contColors=["#c93b3b","#2e7ab8","#2e9e57","#e08a2e","#7a4a9e","#2ee6b8"];
      for(var ct=0;ct<9;ct++){
        addPart(parts.container,frame,(ct%3-1)*0.0021,0.0062+Math.floor(ct/3)*0.0026,0.0045-(ct%3)*0.0004,
          0.0019,0.0024,0.0075,shadeColor(contColors[(ct+Math.floor(v.seed))%contColors.length],1),0,0,v.bank);
      }
      addPart(parts.shipCabin,frame,0,0.0078,-0.0092,0.0052,0.0072,0.0042,shadeColor("#f0f3f6",1),0,0,v.bank);
      addPart(parts.planeStripe,frame,0,0.0108,-0.0072,0.0046,0.0014,0.0006,[0.25,0.42,0.62],0,0,v.bank);
      addPart(parts.light,frame,0,0.0122,-0.0092,0.0012,0.0012,0.0012,"#ffd166");
    }else if(v.type==="canoe"){
      addPart(parts.canoeHull,frame,0,0.0004,0,0.0013,0.0008,0.0052,shadeColor("#8a5a34",1),0,0,v.bank);
      addPart(parts.shipCabin,frame,0,0.0010,-0.0006,0.0009,0.0010,0.0009,accent,0,0,v.bank);
    }
  });
  finishParts(parts);
}
/* ================= Seres en 2D, pulguitas de la ciudad =================
   Pedido del dueño: los seres van en 2D y mas pequenos, en proporcion
   a la ciudad, aunque se vean como pulguitas. Cada ser es una lamina
   plana (una sola instancia) orientada a la camara y anclada al
   suelo, con su sombra de contacto: un adulto mide BEING_H (0,0021),
   menos que un piso de edificio y menos de la mitad del largo de un
   auto. La identidad no se pierde: humanos y criaturas van en
   pixel como los animales (mv-23), en capas de rasgos de su forma
   (alas, cresta, cola, antenas), cuerpo con su tono de piel y
   uniforme con la herramienta de su oficio —ladron, medico,
   bombero y el resto—; El Primero lleva corona, capa y aura.
   Su vida completa (familia, oficio, necesidades) sigue en la
   simulacion (mv-05/mv-14), separada del render. */
/* LOD de seres por distancia real a la camara y presupuesto segun
   calidad. Como cada ser cuesta una lamina (antes ~15 piezas 3D),
   el presupuesto sube y caben mas pulguitas a la vez:
     LOD 0/1 cerca/media  lamina completa con cabeza y sombra.
     LOD 2 lejos          lamina sin sombra de contacto.
     LOD 3 fuera          sin lamina: impostor (punto) si esta en el
                          hemisferio visible; su vida sigue igual.
   El Primero siempre va primero. */
var CHARACTER_LOD_PARAMS=[
  {full:20,simple:60,far:140,reach:0.72},   /* Ahorro */
  {full:36,simple:100,far:220,reach:0.86},  /* Baja */
  {full:64,simple:160,far:340,reach:1.00},  /* Media */
  {full:96,simple:220,far:460,reach:1.16}   /* Alta */
];
var characterLodEntries=[];
function planCharacterLOD(){
  var alt=camDist-1,tier=effectiveTier(),cfg=CHARACTER_LOD_PARAMS[tier];
  var front=frontLatLon();
  var horizon=Math.acos(clamp(1/Math.max(camDist,1.001),0,1));
  var registered=animals.length+humans.length;
  var entryCount=0;
  function consider(ent,isHuman){
    var d=angDist(front.lat,front.lon,ent.lat,ent.lon);
    if(d>horizon+0.12||alt>1.28){ ent._renderLod=3; ent._renderOrder=9999; return; }
    var dist=Math.sqrt(alt*alt+Math.pow(d*0.92,2));
    var desired=dist<0.20*cfg.reach?0:dist<0.46*cfg.reach?1:dist<0.95*cfg.reach?2:3;
    if(alt>1.02&&desired<2) desired=2;
    if(ent.isFirst) desired=0; /* tu viva imagen, siempre si se ve */
    var entry=characterLodEntries[entryCount]||(characterLodEntries[entryCount]={});
    entry.ent=ent; entry.desired=desired;
    entry.priority=(ent.isFirst?-10:isHuman?-0.03:0)+dist;
    entryCount++;
  }
  animals.forEach(function(a){ consider(a,false); });
  humans.forEach(function(hu){ consider(hu,true); });
  var entries=characterLodEntries.slice(0,entryCount);
  entries.sort(function(a,b){ return a.priority-b.priority; });
  var counts=[0,0,0];
  entries.forEach(function(entry,index){
    var lod=entry.desired;
    if(lod===0&&counts[0]>=cfg.full) lod=1;
    if(lod===1&&counts[1]>=cfg.simple) lod=2;
    if(lod===2&&counts[2]>=cfg.far) lod=3;
    entry.ent._renderLod=lod;
    entry.ent._renderOrder=index;
    if(lod<3) counts[lod]++;
  });
  var animated=counts[0]+counts[1]+counts[2];
  three.characterLodInfo={
    registered:registered,full:counts[0],simple:counts[1],far:counts[2],
    animated:animated,impostor:Math.max(0,registered-animated),
    budget:cfg.full+cfg.simple+cfg.far,tier:tier,alt:alt
  };
  return three.characterLodInfo;
}
function lodAnimationPhase(ent,lod){
  if(lod===0) return ent.phase;
  var steps=lod===1?6:3;
  return Math.floor(ent.phase*steps)/steps;
}
/* Base de pantalla en el espacio local del globo: la lamina mira a
   la camara y su "arriba" es el arriba de la pantalla, como un
   personaje 2D puesto sobre la ciudad 3D. Se calcula una vez por
   sincronizacion y la comparten todos los seres. */
var _bbRight=null,_bbUp=null,_bbView=null,_bbInvQ=null;
var _bbRightNeg=null,_bbViewNeg=null;
function beginBeingBillboards(){
  if(!_bbRight){
    _bbRight=new THREE.Vector3(); _bbUp=new THREE.Vector3();
    _bbView=new THREE.Vector3(); _bbInvQ=new THREE.Quaternion();
    _bbRightNeg=new THREE.Vector3(); _bbViewNeg=new THREE.Vector3();
  }
  _bbInvQ.copy(three.globe.quaternion).invert();
  _bbRight.set(1,0,0).applyQuaternion(_bbInvQ);
  _bbUp.set(0,1,0).applyQuaternion(_bbInvQ);
  _bbView.set(0,0,1).applyQuaternion(_bbInvQ);
  _bbRightNeg.copy(_bbRight).multiplyScalar(-1);
  _bbViewNeg.copy(_bbView).multiplyScalar(-1);
}
/* Coloca una lamina 2D: su base queda en el punto del suelo
   (lat/lon/alt) y crece hacia el arriba de la pantalla.
   centerOff = altura del centro sobre la base (por defecto h/2;
   la cabeza se centra a 0,88 del alto del cuerpo). Espejar gira la
   lamina media vuelta sobre su vertical en vez de escalar en
   negativo, para que la luz no se invierta. */
function addBeing2D(part,lat,lon,alt,w,h,color,flip,tilt,centerOff){
  if(!part||part.count>=part.cap) return;
  var d=dirFromLatLon(lat,lon),r=surfRadius(lat,lon)+(alt||0);
  _posV.set(d[0]*r,d[1]*r,d[2]*r)
    .addScaledVector(_bbUp,centerOff===undefined?h/2:centerOff);
  _basisM.makeBasis(flip?_bbRightNeg:_bbRight,_bbUp,flip?_bbViewNeg:_bbView);
  _quat.setFromRotationMatrix(_basisM);
  if(tilt){
    _euler.set(0,0,tilt);
    _quat2.setFromEuler(_euler);
    _quat.multiply(_quat2);
  }
  _scaleV.set(w,h,1);
  _mat4.compose(_posV,_quat,_scaleV);
  part.mesh.setMatrixAt(part.count,_mat4);
  if(color===null||color===undefined) _colorTmp.setRGB(1,1,1);
  else if(typeof color==="number"||typeof color==="string"){
    _colorTmp.set(color);
    if(_colorTmp.convertSRGBToLinear) _colorTmp.convertSRGBToLinear();
  }
  else if(color.isColor) _colorTmp.copy(color);
  else _colorTmp.setRGB(color[0],color[1],color[2]);
  part.mesh.setColorAt(part.count,_colorTmp);
  part.count++;
}
function syncCreatureModels(){
  var parts=three.creatureParts,frame=_frame;
  planCharacterLOD();
  resetParts(parts);
  beginBeingBillboards();
  /* ADN unico de este planeta: colores que no se repiten en ningun
     otro mundo del sistema, tambien en las pulguitas 2D. */
  var dna=creatureDNA||creatureDNAFor(worldSeed,worldType);
  function dnaCol(arr,f){
    f=f||1;
    return [Math.pow(clamp(arr[0]*f,0,1),2.2),
            Math.pow(clamp(arr[1]*f,0,1),2.2),
            Math.pow(clamp(arr[2]*f,0,1),2.2)];
  }
  function mixArr(a,b,t){
    return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
  }
  var dnaCoat=dnaCol(dna.coat),dnaBelly=dnaCol(dna.belly),
      dnaAccent=dnaCol(dna.accent),dnaDark=dnaCol(dna.dark);
  function flipFor(lat,lon,heading){
    setFrame(frame,lat,lon,heading,0,1);
    return frame.forward.dot(_bbRight)<0;
  }
  function groundShadow(lat,lon,heading,w){
    setFrame(frame,lat,lon,heading,0.00022,1);
    addPart(parts.shadow,frame,0,0,0,w*1.25,w*0.62,1,[0,0,0],-Math.PI/2,0,0);
  }
  var renderAnimals=animals.slice().sort(function(a,b){
    return (a._renderOrder||0)-(b._renderOrder||0);
  });
  renderAnimals.forEach(function(a){
    var lod=a._renderLod===undefined?1:a._renderLod;
    if(lod>=3||!parts[a.kind]) return;
    var phase=lodAnimationPhase(a,lod);
    var moving=a.task!=="rest";
    var scale=clamp(a.size*dna.sizeMul,0.40,1.45);
    var warm=a.genes.climate;
    var vigor=clamp(geneScore(a.genes),0.75,1.3);
    var flip=flipFor(a.lat,a.lon,a.heading);
    var bob=moving?Math.abs(Math.sin(phase))*0.00010:0;
    /* Fauna pixel (mv-22): cada especie con su sprite y su tamaño
       real junto a la ciudad —la gallina diminuta, la vaca grande,
       la ballena gigante—; el color ya viene en el pixel. */
    var fauna=typeof faunaOf==="function"?(ensureAnimalSpecies(a),faunaOf(a)):null;
    var spPart=fauna?parts["sp_"+a.species]:null;
    if(spPart){
      var rel=clamp((a.size/fauna.size)*dna.sizeMul,0.38,1.30);
      var sw=fauna.w*rel,sh=fauna.h*rel;
      var swimOff=(a.kind==="herb"||a.kind==="pred")&&heightAt(a.lat,a.lon)<=seaLevel?-sh*0.42:0;
      if(lod<2&&!swimOff&&a.kind!=="fish") groundShadow(a.lat,a.lon,a.heading,sw);
      var tint=clamp(vigor,0.82,1);
      addBeing2D(spPart,a.lat,a.lon,a.alt+bob+swimOff,sw,sh,[tint,tint,tint],flip,
        moving?Math.sin(phase)*(a.kind==="bird"?0.14:0.05):0);
    }else if(a.kind==="herb"||a.kind==="pred"){
      var w=(a.kind==="herb"?0.0044:0.0042)*scale;
      var h=(a.kind==="herb"?0.0025:0.0023)*scale;
      var coat=a.kind==="herb"
        ? mixArr(mixColor("#9a8a76","#c99a63",warm),dnaCoat,0.74)
        : mixArr(mixColor("#7d7484","#9a7d68",warm),dnaDark,0.62);
      coat=[coat[0]*vigor,coat[1]*vigor,coat[2]*vigor];
      var swim=heightAt(a.lat,a.lon)<=seaLevel?-h*0.42:0;
      if(lod<2&&!swim) groundShadow(a.lat,a.lon,a.heading,w);
      addBeing2D(parts[a.kind],a.lat,a.lon,a.alt+bob+swim,w,h,coat,flip,
        moving?Math.sin(phase)*0.05:0);
    }else if(a.kind==="bird"){
      var bw=0.0038*scale,bh=0.0021*scale;
      var bcoat=mixArr(mixColor("#c8d6e8","#ffffff",warm),dnaBelly,0.62);
      addBeing2D(parts.bird,a.lat,a.lon,a.alt+bob*1.6,bw,bh,bcoat,flip,
        moving?Math.sin(phase*2.1)*0.16:0.03);
    }else if(a.kind==="fish"){
      var fw=0.0038*scale,fh=0.0019*scale;
      var fcoat=mixArr(mixColor("#5aa7d8","#ffb02e",
        clamp(warm*0.85+hash2(a.id,3)*0.3,0,1)),dnaCoat,0.68);
      fcoat=[fcoat[0]*vigor,fcoat[1]*vigor,fcoat[2]*vigor];
      addBeing2D(parts.fish,a.lat,a.lon,
        a.alt+Math.sin(time*2+a.id)*0.0004,fw,fh,fcoat,flip,
        Math.sin(phase*1.6)*0.10);
    }
  });
  var skinTones=["#8a5a3b","#a96b45","#c98a5e","#e0aa7e","#f2c79b"];
  var renderHumans=humans.slice().sort(function(a,b){
    return (a._renderOrder||0)-(b._renderOrder||0);
  });
  renderHumans.forEach(function(hu){
    var lod=hu._renderLod===undefined?1:hu._renderLod;
    if(lod>=3) return;
    var phase=lodAnimationPhase(hu,lod);
    var moving=hu.task!=="rest";
    var onWater=heightAt(hu.lat,hu.lon)<=seaLevel;
    var sailing=onWater&&isSailing(hu);
    var swimming=onWater&&!sailing;
    /* Adulto: BEING_H de alto. Nino o diseno alto/bajo: su size.
       La lamina pixel es 20x30: algo mas ancha que la silueta
       antigua para que quepan sombrero, herramienta y alas. */
    var scale=clamp(hu.size*(0.92+dna.sizeMul*0.12),0.42,1.16);
    if(hu.isFirst) scale=Math.min(1.22,scale*1.08); /* apenas mayor */
    var tribe=tribes[hu.tribe];
    var tr=hu.traits||null;
    var buildF=clamp(0.88+(((tr&&tr.build)||1)-1)*0.38,0.78,1.14);
    var h=BEING_H*scale,w=h*(20/30)*buildF;
    var cloth=tribe?shadeColor(tribe.color,1.02):[0.9,0.9,0.9];
    if(tr&&tr.cloth) cloth=mixArr(cloth,shadeColor(tr.cloth,1),0.62);
    var skin=mixArr(shadeColor(skinTones[Math.floor(hash2(hu.id,7)*skinTones.length)],1),
      dnaCol(dna.skin),0.72);
    if(tr&&tr.skin) skin=mixArr(skin,shadeColor(tr.skin,1.04),0.82);
    var hairTones=["#241708","#3a2a1c","#6e4a2c","#a87c4e","#d9c9a8","#8a929c"];
    var hair=hu.age>240&&!hu.isFirst?shadeColor("#c9ccd2",1)
      :shadeColor((tr&&tr.hair)||
        hairTones[Math.floor(hash2(hu.id,11)*hairTones.length)],1.04);
    var accent=tr&&tr.accent?shadeColor(tr.accent,1.05):dnaAccent;
    var flip=flipFor(hu.lat,hu.lon,hu.heading);
    var bob=moving&&!swimming?Math.abs(Math.sin(phase))*0.00008:0;
    var baseAlt=(swimming?-h*0.48:sailing?0.00055:0.00012)+bob;
    if(sailing){
      /* Su barca, tambien a la escala del ser: ~3 altos de largo. */
      setFrame(frame,hu.lat,hu.lon,hu.heading,0.0002,1);
      addPart(parts.boatHull,frame,0,0.00035,0,0.0016,0.0008,0.0060,shadeColor("#8a5a34",1));
      addPart(parts.boatBow,frame,0,0.00045,0.0036,0.0014,0.0024,0.0011,shadeColor("#8a5a34",1),Math.PI/2,0,0);
    }else if(lod<2&&!swimming){
      groundShadow(hu.lat,hu.lon,hu.heading,w*1.15);
    }
    if(hu.isFirst||(tr&&tr.glow)){
      addBeing2D(parts.aura,hu.lat,hu.lon,baseAlt,w*3.4,h*1.45,
        hu.isFirst?guideState.firstDesign.aura:tr.accent,false,0,h*0.75);
    }
    var tilt=moving?Math.sin(phase)*0.07:0;
    /* Personas y criaturas pixel (mv-23): rasgos de su forma,
       cuerpo con su piel y uniforme con la herramienta de su
       oficio —ladron, medico, bombero y el resto—. De lejos
       (LOD 2) caen los rasgos y quedan cuerpo y uniforme. */
    var pixelForm=typeof personPixelForm==="function"?personPixelForm(hu):null;
    var basePart=pixelForm?parts["personBase_"+pixelForm]:null;
    if(basePart){
      if(lod<2||hu.isFirst){
        personPixelTraitKinds(hu).forEach(function(kind){
          addBeing2D(parts["personTrait_"+kind],hu.lat,hu.lon,baseAlt,w,h,
            kind==="humanoide"?hair:accent,flip,tilt);
        });
      }
      addBeing2D(basePart,hu.lat,hu.lon,baseAlt,w,h,skin,flip,tilt);
      var roleTint=mixArr([1,1,1],cloth,0.16);
      addBeing2D(parts["personRole_"+personPixelRole(hu)],
        hu.lat,hu.lon,baseAlt,w,h,roleTint,flip,tilt);
      if(hu.age>240&&!hu.isFirst&&lod<2)
        addBeing2D(parts.personOverlay_anciano,hu.lat,hu.lon,baseAlt,w,h,
          [1,1,1],flip,tilt);
      if(hu.isFirst)
        addBeing2D(parts.personOverlay_primero,hu.lat,hu.lon,baseAlt,w,h,
          [1,1,1],flip,tilt);
    }else{
      var bodyPart=tr&&tr.wings?parts.humanWinged
        : tr&&((tr.crest||0)>0.3||(tr.tail||0)>0.16||(tr.ears||0)>0.45)
          ? parts.humanExotic : parts.human;
      addBeing2D(bodyPart,hu.lat,hu.lon,baseAlt,BEING_W*scale,h,cloth,flip,tilt);
      var headD=h*0.34;
      addBeing2D(parts.head,hu.lat,hu.lon,baseAlt,headD,headD,skin,flip,tilt,
        h*0.88);
    }
  });
  finishParts(parts);
}
function syncImpostorsAndParticles(){
  var sys=three.impostorPts,n=0,alt=camDist-1;
  /* Impostor solo para quien no tiene lamina 2D en este fotograma
     (LOD 3): nada de puntos flotando sobre seres ya dibujados. */
  if(alt>0.30) humans.forEach(function(hu){
    if(n>=sys.max||(alt<1.45&&hu._renderLod!==3)) return;
    setPoint(sys,n,hu.lat,hu.lon,surfRadius(hu.lat,hu.lon)+0.0055);
    sys.size[n]=(hu.isFirst?0.016:0.0032)*clamp(hu.size,0.45,1.3);
    var rgb=hu.isFirst?hexToRgb(guideState.firstDesign.aura||"#ffd166"):
      tribes[hu.tribe]?hexToRgb(tribes[hu.tribe].color):[255,255,255];
    sys.col[n*3]=rgb[0]/255; sys.col[n*3+1]=rgb[1]/255; sys.col[n*3+2]=rgb[2]/255;
    n++;
  });
  if(alt>0.30) animals.forEach(function(a){
    if(n>=sys.max||(alt<1.45&&a._renderLod!==3)) return;
    setPoint(sys,n,a.lat,a.lon,surfRadius(a.lat,a.lon)+a.alt+0.005);
    sys.size[n]=0.0042*clamp(a.size,0.45,1.4);
    var rgb=hexToRgb(SPECIES[a.kind].color);
    sys.col[n*3]=rgb[0]/255; sys.col[n*3+1]=rgb[1]/255; sys.col[n*3+2]=rgb[2]/255;
    n++;
  });
  sys.geo.setDrawRange(0,n);
  sys.geo.attributes.position.needsUpdate=true;
  sys.geo.attributes.aColor.needsUpdate=true;
  sys.geo.attributes.aSize.needsUpdate=true;

  var glow=three.cityGlowPts,gn=0;
  if(alt>0.14) cities.forEach(function(c){
    if(gn>=glow.max) return;
    setPoint(glow,gn,c.lat,c.lon,surfRadius(c.lat,c.lon)+0.016);
    glow.size[gn]=clamp(0.020+Math.sqrt(c.pop)*0.00035+c.tech*0.00022,0.020,0.052);
    var rgb=tribes[c.tribe]?hexToRgb(tribes[c.tribe].color):[255,220,150];
    var night=1-daylightAt(c.lat,c.lon);
    var glowF=0.18+night*1.15;
    glow.col[gn*3]=lerp(rgb[0]/255,1,0.45)*glowF;
    glow.col[gn*3+1]=lerp(rgb[1]/255,0.88,0.45)*glowF;
    glow.col[gn*3+2]=lerp(rgb[2]/255,0.62,0.45)*glowF;
    gn++;
  });
  glow.geo.setDrawRange(0,gn);
  glow.geo.attributes.position.needsUpdate=true;
  glow.geo.attributes.aColor.needsUpdate=true;
  glow.geo.attributes.aSize.needsUpdate=true;

  var ps=three.particlePts,pn=0;
  var colCache={};
  particles.forEach(function(p){
    if(pn>=ps.max) return;
    if(p.kind==="rain"||p.kind==="snow"||p.kind==="hail"||p.kind==="wind"||p.kind==="splash") return;
    setPoint(ps,pn,p.lat,p.lon,1.002+p.alt*0.35);
    ps.size[pn]=0.005+p.size*0.0022;
    var rgb=colCache[p.color];
    if(!rgb){
      if(p.color.charAt(0)==="#"){
        var hex=hexToRgb(p.color);
        rgb=[hex[0],hex[1],hex[2],1];
      }else{
        /* rgba(...) del humo y las ráfagas: color y alfa reales */
        var parts=p.color.match(/[\d.]+/g);
        rgb=parts&&parts.length>=3
          ? [+parts[0],+parts[1],+parts[2],parts.length>3?+parts[3]:1]
          : [235,240,255,1];
      }
      colCache[p.color]=rgb;
    }
    /* El color no se toca al apagarse: solo baja el alfa, con
       entrada y salida suaves. Oscurecer el color convertía el
       dorado de ciudades y personajes en un marrón sucio. */
    var t01=clamp(p.age/p.life,0,1);
    var fade=Math.sin(Math.PI*Math.min(1,t01*1.12));
    ps.col[pn*3]=rgb[0]/255;
    ps.col[pn*3+1]=rgb[1]/255;
    ps.col[pn*3+2]=rgb[2]/255;
    ps.alpha[pn]=rgb[3]*Math.pow(Math.max(0,fade),0.65);
    pn++;
  });
  ps.geo.setDrawRange(0,pn);
  ps.geo.attributes.position.needsUpdate=true;
  ps.geo.attributes.aColor.needsUpdate=true;
  ps.geo.attributes.aSize.needsUpdate=true;
  ps.geo.attributes.aAlpha.needsUpdate=true;
}
function syncFx(){
  var parts=three.fxParts,frame=_frame;
  resetParts(parts);
  /* Precipitación instanciada: rayas de lluvia, copos, granizo, viento */
  particles.forEach(function(p){
    if(p.kind==="rain"){
      var headR=Math.atan2(p.vLon,p.vLat);
      setFrame(frame,p.lat,p.lon,headR,p.alt,1);
      addPart(parts.rainStreak,frame,0,0,0,0.00042,0.017,0.00042,
        [0.55,0.75,1.0],p.slant,0,0);
    }else if(p.kind==="hail"){
      setFrame(frame,p.lat,p.lon,0,p.alt,1);
      var hs=0.0011+p.size*0.00035;
      addPart(parts.snowFlake,frame,0,0,0,hs,hs,hs,[0.92,0.97,1.0]);
    }else if(p.kind==="snow"){
      setFrame(frame,p.lat,p.lon,p.seed+p.age*1.5,p.alt,1);
      var fs=0.0013+p.size*0.00055;
      addPart(parts.snowFlake,frame,0,0,0,fs,fs*0.55,fs,[1,1,1],0,p.age*2,0);
    }else if(p.kind==="wind"){
      setFrame(frame,p.lat,p.lon,p.slant,p.alt,1);
      addPart(parts.rainStreak,frame,0,0,0,0.0004,0.0004,0.016,
        [0.75,0.88,1.0]);
    }else if(p.kind==="splash"){
      setFrame(frame,p.lat,p.lon,0,0.0015,1);
      var ss=0.0022+p.age*0.010;
      addPart(parts.splash,frame,0,0,0,ss,ss,1,[0.65,0.85,1.0],-Math.PI/2,0,0);
    }
  });
  storms.forEach(function(s){
    var hemi=s.lat>=0?1:-1;
    var R=s.radius||0.24;
    var dark=clamp(1.08-s.intensity*0.30,0.42,0.9);
    /* Bandas en espiral: brazos de penachos en dos capas, base oscura
       y copas blancas, girando con el hemisferio correcto */
    for(var arm=0;arm<4;arm++){
      for(var k=0;k<8;k++){
        var t=k/7;
        var ang=s.spin+arm*Math.PI/2+t*2.9*hemi;
        var dist=R*(0.20+0.80*t);
        var p=offsetLatLon(s.lat,s.lon,ang,0,dist);
        var scale=R*(0.34+0.42*t);
        setFrame(frame,p.lat,p.lon,ang,0.040+Math.sin(t*Math.PI)*0.022*s.intensity,1);
        addPart(parts.stormPuff,frame,0,0,0,scale,scale*0.30,scale*0.72,
          [dark*0.82,dark*0.88,dark*1.02],0,ang,0);
        setFrame(frame,p.lat,p.lon,ang,0.058+Math.sin(t*Math.PI)*0.026*s.intensity,1);
        addPart(parts.stormPuff,frame,0,0,0,scale*0.82,scale*0.34,scale*0.62,
          [0.94,0.96,1.0],0,ang+0.4,0);
      }
    }
    /* Pared del ojo: anillo alto y denso; el ojo queda despejado */
    var eyeR=R*0.30;
    for(var e=0;e<12;e++){
      var eAng=s.spin*1.25+e/12*Math.PI*2;
      var ep=offsetLatLon(s.lat,s.lon,eAng,0,eyeR);
      setFrame(frame,ep.lat,ep.lon,eAng,0.052*s.intensity,1);
      var es=R*0.36;
      addPart(parts.stormPuff,frame,0,0,0,es,es*0.62,es*0.8,
        [dark*0.9,dark*0.95,dark*1.05],0,eAng,0);
      setFrame(frame,ep.lat,ep.lon,eAng,0.075*s.intensity,1);
      addPart(parts.stormPuff,frame,0,0,0,es*0.8,es*0.4,es*0.66,
        [0.97,0.98,1.0],0,eAng,0);
    }
    /* Cirros finos sobre el ojo y velo exterior */
    setFrame(frame,s.lat,s.lon,s.spin,0.088*s.intensity,1);
    addPart(parts.stormPuff,frame,0,0,0,eyeR*1.5,0.006,eyeR*1.5,[0.98,0.99,1.0]);
    for(var o=0;o<8;o++){
      var oAng=s.spin*0.7+o/8*Math.PI*2;
      var op=offsetLatLon(s.lat,s.lon,oAng,0,R*1.12);
      setFrame(frame,op.lat,op.lon,oAng,0.062,1);
      addPart(parts.stormPuff,frame,0,0,0,R*0.55,R*0.10,R*0.34,[0.92,0.95,1.0],0,oAng,0);
    }
  });
  weatherSystems.forEach(function(w){
    var colors={lluvia:[0.52,0.60,0.78],nieve:[0.95,0.97,1.0],sequia:[0.93,0.81,0.59],
      calor:[0.98,0.85,0.61],frio:[0.83,0.92,1.0],viento:[0.87,0.92,1.0],
      niebla:[0.91,0.94,1.0],granizo:[0.48,0.56,0.62]};
    var col=colors[w.type]||[0.85,0.9,1];
    var puffs=w.type==="niebla"?13:w.type==="lluvia"||w.type==="nieve"?11:8;
    var baseAlt=w.type==="niebla"?0.012:w.type==="sequia"||w.type==="calor"?0.034:0.046;
    for(var k=0;k<puffs;k++){
      var ang=w.gustPhase+k/puffs*Math.PI*2+hash2(k,Math.floor(w.gustPhase*10))*0.5;
      var dist=w.radius*(k===0?0:0.38+hash2(k*3.1,w.gustPhase)*0.58);
      var p=offsetLatLon(w.lat,w.lon,ang,0,dist);
      var scale=w.radius*(k===0?0.85:0.46+hash2(k,w.gustPhase*7)*0.30)*clamp(w.intensity,0.4,1.5);
      var flat=w.type==="niebla"?0.13:w.type==="viento"?0.18:0.27;
      setFrame(frame,p.lat,p.lon,w.heading,baseAlt+hash2(k*7,w.gustPhase)*0.014,1);
      addPart(parts.stormPuff,frame,0,0,0,
        w.type==="viento"?scale*0.55:scale,scale*flat,
        w.type==="viento"?scale*1.35:scale*0.82,col,0,0,0);
      /* Copa iluminada encima de la base */
      if(w.type==="lluvia"||w.type==="nieve"||w.type==="granizo"){
        setFrame(frame,p.lat,p.lon,w.heading,baseAlt+0.020,1);
        addPart(parts.stormPuff,frame,0,0,0,scale*0.78,scale*0.30,scale*0.66,
          [Math.min(1,col[0]+0.34),Math.min(1,col[1]+0.32),Math.min(1,col[2]+0.26)],0,0.5,0);
      }
    }
  });
  tornadoes.forEach(function(tor){
    /* Embudo: anillos que se estrechan hacia el suelo + polvo en la base */
    for(var lv=0;lv<7;lv++){
      var lt=lv/6;
      var sway=Math.sin(tor.spin*0.7+lv*1.3)*0.006*lt;
      var tp=offsetLatLon(tor.lat,tor.lon,tor.heading,sway,sway*0.6);
      setFrame(frame,tp.lat,tp.lon,tor.spin+lv,0.004+lt*0.052*tor.intensity,1);
      var rs=0.010+lt*0.030*tor.intensity;
      addPart(parts.stormPuff,frame,0,0,0,rs,0.011,rs,
        [0.62+lt*0.2,0.64+lt*0.2,0.70+lt*0.2],0,tor.spin,0);
    }
    setFrame(frame,tor.lat,tor.lon,tor.spin,0.003,1);
    addPart(parts.stormPuff,frame,0,0,0,0.038*tor.intensity,0.008,0.038*tor.intensity,
      [0.72,0.64,0.52]);
  });
  battleSites.forEach(function(bs){
    /* Humo que sube, fogonazos y trazadoras cruzando el frente */
    for(var sm=0;sm<5;sm++){
      var ph=(time*0.35+sm*0.23+bs.seed)%1;
      var sp=offsetLatLon(bs.lat,bs.lon,bs.heading,Math.sin(bs.seed+sm*2.1)*0.02,Math.cos(bs.seed+sm)*0.02);
      setFrame(frame,sp.lat,sp.lon,bs.heading,0.006+ph*0.045,1);
      var ss2=0.016+ph*0.034;
      addPart(parts.stormPuff,frame,0,0,0,ss2,ss2*0.55,ss2,
        [0.30+ph*0.25,0.30+ph*0.25,0.34+ph*0.25]);
    }
    var flick=0.7+Math.sin(time*13+bs.seed*9)*0.5;
    if(flick>0.75){
      setFrame(frame,bs.lat,bs.lon,bs.heading,0.002,1);
      addPart(parts.fireFlame,frame,0,0.006*flick,0,0.012,0.016*flick,0.012,"#ffb02e");
    }
    for(var tr=0;tr<4;tr++){
      var tph=(time*1.7+tr*0.27+bs.seed)%1;
      var dirT=tr%2?1:-1;
      var tp2=offsetLatLon(bs.lat,bs.lon,bs.heading,
        (tr-1.5)*0.012,dirT*(tph-0.5)*0.11);
      setFrame(frame,tp2.lat,tp2.lon,bs.heading+(dirT<0?Math.PI:0),
        0.006+Math.sin(tph*Math.PI)*0.012,1);
      addPart(parts.rainStreak,frame,0,0,0,0.0005,0.0005,0.013,
        tr%2?[1.0,0.62,0.30]:[1.0,0.85,0.45]);
    }
  });
  fires.forEach(function(f){
    var fx=f.i%GW,fy=Math.floor(f.i/GW);
    var lat=cellLat(fy),lon=cellLon(fx);
    var flicker=0.8+Math.sin(time*11+f.i)*0.25;
    setFrame(frame,lat,lon,hash2(f.i,3)*3,0.001,1);
    addPart(parts.fireFlame,frame,0,0.0042*flicker,0,0.0075,0.010*flicker,0.0075,"#ff8a3d");
    addPart(parts.fireFlame,frame,0,0.0030*flicker,0,0.0048,0.007*flicker,0.0048,"#ffd166");
    setFrame(frame,lat,lon,0,0.016+Math.sin(time*2+f.i)*0.004,1);
    addPart(parts.stormPuff,frame,0,0,0,0.016,0.009,0.016,[0.34,0.34,0.38]);
  });
  meteors.forEach(function(m){
    setFrame(frame,m.lat,m.lon,0,m.alt,1);
    addPart(parts.meteorRock,frame,0,0,0,0.016,0.014,0.016,shadeColor("#8a6a52",1),
      time*2.1,time*1.7,0);
  });
  finishParts(parts);

  three.boltPool.forEach(function(bolt,i){
    if(i>=bolts.length){ bolt.visible=false; return; }
    var b=bolts[i];
    bolt.visible=true;
    bolt.material.opacity=clamp(b.life/0.22,0,1);
    var pos=bolt.geometry.attributes.position;
    for(var s=0;s<12;s++){
      var t=s/11;
      var jitter=(hash2(b.seed,s*3.1)-0.5)*0.026*(1-t*0.6);
      var p=offsetLatLon(b.lat,b.lon,hash2(b.seed,9)*6.28,jitter,0);
      var d=dirFromLatLon(p.lat,p.lon);
      var r=surfRadius(p.lat,p.lon)+lerp(0.075,0.002,t);
      pos.setXYZ(s,d[0]*r,d[1]*r,d[2]*r);
    }
    pos.needsUpdate=true;
  });
  three.wavePool.forEach(function(ring,i){
    if(i>=waves.length){ ring.visible=false; return; }
    var w=waves[i];
    ring.visible=true;
    var d=dirFromLatLon(w.lat,w.lon);
    var r=surfRadius(w.lat,w.lon)+0.004;
    ring.position.set(d[0]*r,d[1]*r,d[2]*r);
    ring.quaternion.setFromUnitVectors(
      new THREE.Vector3(0,0,1),new THREE.Vector3(d[0],d[1],d[2]));
    var scale=Math.sin(Math.min(w.radius,1.45))*1.02;
    ring.scale.set(scale,scale,1);
    ring.material.opacity=clamp(w.life/8,0,1)*0.75;
  });
}
function makeRocketModel(){
  var group=new THREE.Group();
  var white=new THREE.MeshLambertMaterial({color:0xf4f6ff});
  var red=new THREE.MeshLambertMaterial({color:0xff5d73});
  var body=new THREE.Mesh(new THREE.CylinderGeometry(0.0032,0.0032,0.024,12),white);
  body.position.y=0.012;
  group.add(body);
  var nose=new THREE.Mesh(new THREE.ConeGeometry(0.0032,0.009,12),red);
  nose.position.y=0.0285;
  group.add(nose);
  var win=new THREE.Mesh(new THREE.SphereGeometry(0.0016,10,8),
    new THREE.MeshPhongMaterial({color:0x2c5f86,shininess:120}));
  win.position.set(0,0.019,0.0028);
  group.add(win);
  for(var f=0;f<3;f++){
    var fin=new THREE.Mesh(new THREE.BoxGeometry(0.0009,0.008,0.0042),red);
    var ang=f/3*Math.PI*2;
    fin.position.set(Math.sin(ang)*0.0038,0.0035,Math.cos(ang)*0.0038);
    fin.rotation.y=ang;
    group.add(fin);
  }
  var flame=new THREE.Mesh(new THREE.ConeGeometry(0.0028,0.013,10),
    new THREE.MeshBasicMaterial({color:0xffb02e,transparent:true,opacity:0.92}));
  flame.rotation.x=Math.PI;
  flame.position.y=-0.006;
  flame.name="flame";
  group.add(flame);
  return group;
}
function makeSatelliteModel(){
  var group=new THREE.Group();
  var body=new THREE.Mesh(new THREE.BoxGeometry(0.008,0.008,0.011),
    new THREE.MeshLambertMaterial({color:0xd8dee8}));
  group.add(body);
  var panelMat=new THREE.MeshLambertMaterial({color:0x2c5f9e});
  [-1,1].forEach(function(side){
    var panel=new THREE.Mesh(new THREE.BoxGeometry(0.020,0.0008,0.008),panelMat);
    panel.position.x=side*0.0145;
    group.add(panel);
  });
  var dish=new THREE.Mesh(new THREE.ConeGeometry(0.004,0.004,10),
    new THREE.MeshLambertMaterial({color:0xf4f6ff}));
  dish.rotation.x=Math.PI;
  dish.position.y=-0.006;
  group.add(dish);
  group.userData={phase:rand(0,6.28),tilt:rand(-0.7,0.7),speed:rand(0.25,0.5)};
  return group;
}
function syncRocketsAndSatellites(){
  while(three.rocketModels.length<rockets.length){
    var model=makeRocketModel();
    three.rocketGroup.add(model);
    three.rocketModels.push(model);
  }
  three.rocketModels.forEach(function(model,i){
    if(i>=rockets.length){ model.visible=false; return; }
    var r=rockets[i];
    model.visible=true;
    var d=dirFromLatLon(r.lat,r.lon);
    var rad=surfRadius(r.lat,r.lon)+r.alt;
    model.position.set(d[0]*rad,d[1]*rad,d[2]*rad);
    model.quaternion.setFromUnitVectors(
      new THREE.Vector3(0,1,0),new THREE.Vector3(d[0],d[1],d[2]));
    var flame=model.getObjectByName("flame");
    if(flame) flame.scale.set(1,0.85+Math.sin(time*23+i)*0.30,1);
  });
  while(three.satModels.length<satelliteCount){
    var sat=makeSatelliteModel();
    three.satelliteGroup.add(sat);
    three.satModels.push(sat);
  }
  three.satModels.forEach(function(sat){
    var u=sat.userData;
    var ang=time*u.speed+u.phase;
    sat.position.set(Math.cos(ang)*1.42,Math.sin(ang)*Math.sin(u.tilt)*1.42,Math.sin(ang)*Math.cos(u.tilt)*1.42);
    sat.rotation.y=ang;
    sat.rotation.z=u.tilt;
  });
  /* Diseños aprobados en órbita de tu planeta (mv-16): estación
     por nivel y flota minera, visibles al alejar el zoom,
     tocables con Explorar y con ficha de compañía/nacionalidad. */
  if(typeof syncOrbitalCrafts==="function") syncOrbitalCrafts();
}
function syncSymbolsAndFeatured(){
  var alt=camDist-1;
  var idx=0;
  if(alt<0.62){
    var ents=humans.concat(animals);
    for(var i=0;i<ents.length&&idx<three.symbolPool.length;i++){
      var ent=ents[i];
      var kind=null;
      if(ent.task==="flee") kind="flee";
      else if(ent.task==="rest") kind="rest";
      else if(ent.task==="mate"||ent.task==="partner") kind="mate";
      else if(ent.task==="hunt"||ent.task==="fight") kind="fight";
      if(!kind) continue;
      var sp=three.symbolPool[idx++];
      sp.visible=true;
      sp.material.map=three.symbolTex[kind];
      var d=dirFromLatLon(ent.lat,ent.lon);
      var r=surfRadius(ent.lat,ent.lon)+(ent.alt||0.001)+BEING_H*1.45*clamp(ent.size,0.5,1.3);
      sp.position.set(d[0]*r,d[1]*r,d[2]*r);
    }
  }
  for(var j=idx;j<three.symbolPool.length;j++) three.symbolPool[j].visible=false;

  var ring=three.featuredRing;
  if(featuredAgent&&(animals.indexOf(featuredAgent)>=0||humans.indexOf(featuredAgent)>=0)){
    ring.visible=true;
    var fd=dirFromLatLon(featuredAgent.lat,featuredAgent.lon);
    var fr=surfRadius(featuredAgent.lat,featuredAgent.lon)+(featuredAgent.alt||0.004)+0.0016;
    ring.position.set(fd[0]*fr,fd[1]*fr,fd[2]*fr);
    ring.quaternion.setFromUnitVectors(
      new THREE.Vector3(0,0,1),new THREE.Vector3(fd[0],fd[1],fd[2]));
    var scale=0.0030+Math.sin(time*4)*0.00045;
    ring.scale.set(scale,scale,1);
  }else{
    ring.visible=false;
  }
  syncFirstBeacon();
}
function firstAuraColor(){
  ensureGuideState();
  var aura=guideState.firstDesign.aura||"#ffd166";
  return /^#[0-9a-f]{6}$/i.test(aura)?aura:"#ffd166";
}
function syncFirstBeacon(){
  var beacon=three.firstBeacon;
  if(!beacon) return;
  var hu=started?firstEntity():null;
  var show=!!hu&&guideOnHomePlanet()&&!guideObserverLocked();
  beacon.visible=show;
  if(!show) return;
  var alt=camDist-1;
  var d=dirFromLatLon(hu.lat,hu.lon);
  var r=surfRadius(hu.lat,hu.lon)+0.0022;
  beacon.position.set(d[0]*r,d[1]*r,d[2]*r);
  beacon.quaternion.setFromUnitVectors(
    new THREE.Vector3(0,1,0),new THREE.Vector3(d[0],d[1],d[2]));
  var calm=typeof SETTINGS!=="undefined"&&SETTINGS.reduceMotion;
  var pulse=calm?1:1+Math.sin(time*3.2)*0.09;
  var base=clamp(0.010+alt*0.030,0.011,0.075);
  var u=beacon.userData;
  u.ring.scale.set(base*pulse,base*pulse,1);
  u.ring2.scale.set(base*1.5*(2-pulse),base*1.5*(2-pulse),1);
  var height=clamp(0.035+alt*0.14,0.04,0.32);
  u.pillar.scale.set(base*0.22,height,base*0.22);
  u.pillar.position.y=height/2;
  u.diamond.scale.set(base*0.38,base*0.52,base*0.38);
  u.diamond.position.y=height*0.84+(calm?0:Math.sin(time*2.2)*base*0.12);
  u.diamond.rotation.y=calm?0.6:time*1.5;
  var aura=firstAuraColor();
  u.mats.forEach(function(m){ m.color.set(aura); });
  u.mats[2].opacity=calm?0.30:0.26+Math.sin(time*3.2)*0.07;
}
var firstMarkerSig="";
function updateFirstMarker(force){
  var pin=$("firstPin"),loc=$("firstLocator");
  if(!pin||!loc) return;
  ensureGuideState();
  var hu=started?firstEntity():null;
  var showLoc=!!started&&(!!hu||!!guideState.first.created);
  loc.hidden=!showLoc;
  stage.style.setProperty("--first-aura",firstAuraColor());
  if(!showLoc){ pin.hidden=true; firstMarkerSig=""; return; }
  var inSystem=typeof viewMode!=="undefined"&&viewMode==="system";
  var away=inSystem||guideObserverLocked()||!guideOnHomePlanet();
  var facing=null,pinX=0,pinY=0,edge=false,arrowDeg=0;
  var canPin=!!hu&&!away&&three.ready&&overlay.hidden;
  if(canPin){
    var w=stage.clientWidth,h=stage.clientHeight;
    var d=dirFromLatLon(hu.lat,hu.lon);
    var rr=surfRadius(hu.lat,hu.lon)+0.02;
    var world=new THREE.Vector3(d[0]*rr,d[1]*rr,d[2]*rr)
      .applyQuaternion(three.globe.quaternion);
    three.camera.updateMatrixWorld();
    var camDir=three.camera.position.clone().normalize();
    var worldDir=world.clone().normalize();
    facing=worldDir.dot(camDir)>1/Math.max(camDist,1.05)+0.005;
    var proj=world.clone().project(three.camera);
    pinX=(proj.x*0.5+0.5)*w;
    pinY=(-proj.y*0.5+0.5)*h;
    var onScreen=facing&&pinX>=42&&pinX<=w-42&&pinY>=72&&pinY<=h-42;
    if(!onScreen){
      edge=true;
      var camSpace=world.clone().applyMatrix4(three.camera.matrixWorldInverse);
      var dx=camSpace.x,dy=-camSpace.y;
      if(Math.abs(dx)<0.0001&&Math.abs(dy)<0.0001){ dx=0; dy=-1; }
      var len=Math.hypot(dx,dy); dx/=len; dy/=len;
      var scale=Math.min(
        Math.abs(dx)>0.001?(w/2-52)/Math.abs(dx):1e9,
        Math.abs(dy)>0.001?(h/2-58)/Math.abs(dy):1e9);
      pinX=w/2+dx*scale;
      pinY=h/2+dy*scale;
      arrowDeg=Math.atan2(dy,dx)*180/Math.PI;
    }
    pin.hidden=false;
    pin.classList.toggle("edge",edge);
    pin.style.left=pinX.toFixed(1)+"px";
    pin.style.top=pinY.toFixed(1)+"px";
    var arrow=$("firstPinArrow");
    if(arrow&&edge) arrow.style.transform="rotate("+arrowDeg.toFixed(0)+"deg)";
  }else{
    pin.hidden=true;
  }
  var crowned=hu&&tribes[hu.tribe]&&tribes[hu.tribe].firstCrowned;
  var vitalTxt=crowned?" · 👑 Rey eterno":" · inmortal";
  var ageTxt=hu?" · "+Math.floor(hu.yearsLived||0)+" años vividos":"";
  var stateTxt=!hu?"Regresando a tu planeta":
    followFirstMode?"Siguiéndote"+ageTxt+vitalTxt:
    away?"En tu planeta"+ageTxt+vitalTxt:
    facing===false?"Al otro lado"+ageTxt+vitalTxt:
    "Señalado aquí"+ageTxt+vitalTxt;
  loc.classList.toggle("danger",!!(hu&&guideState.first.inDanger));
  var nameTxt="TÚ · "+(hu?hu.name:guideState.firstDesign.name);
  var sig=nameTxt+"|"+stateTxt+"|"+(followFirstMode&&hu?"1":"0");
  if(force||sig!==firstMarkerSig){
    firstMarkerSig=sig;
    $("firstLocatorName").textContent=nameTxt;
    $("firstLocatorState").textContent=stateTxt;
    loc.setAttribute("aria-pressed",followFirstMode&&hu?"true":"false");
    loc.setAttribute("aria-label",hu?
      "Localizarme: volar hasta "+hu.name+", tu viva imagen. "+stateTxt:
      "El Primero está regresando: no puede morir");
    pin.setAttribute("aria-label",hu?
      "Tú estás aquí: "+hu.name+". Toca para volar hasta él":"Tú");
  }
  /* Seguimiento: la cámara vuelve a ti si te mueves o el planeta gira */
  if(followFirstMode&&hu&&!away&&three.ready&&!three.focusAnim&&
     !dragState&&!pinchState&&!painting){
    var front=frontLatLon();
    if(angDist(front.lat,front.lon,hu.lat,hu.lon)>0.035)
      focusOn(hu.lat,hu.lon);
  }
}
var hoverPoint=null;
function updateBrushRing(){
  if(!three.ready) return;
  var show=currentTool!=="explore"&&hoverPoint&&started;
  three.brushRing.visible=!!show;
  three.brushDisc.visible=!!show;
  if(!show) return;
  var lat=hoverPoint.lat, lon=hoverPoint.lon;
  var d=dirFromLatLon(lat,lon);
  var r=surfRadius(lat,lon)+0.006;
  var pos=new THREE.Vector3(d[0]*r,d[1]*r,d[2]*r);
  three.brushRing.position.copy(pos);
  three.brushDisc.position.copy(pos);
  var normal=new THREE.Vector3(d[0],d[1],d[2]);
  var quat=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
  three.brushRing.quaternion.copy(quat);
  three.brushDisc.quaternion.copy(quat);
  var scale=Math.sin(effectiveBrushDeg()*D2R)*1.02;
  three.brushRing.scale.set(scale,scale,1);
  three.brushDisc.scale.set(scale,scale,1);
}
/* Nivel de detalle según la altitud de la cámara */
function updateLOD(){
  if(!three.ready) return;
  var alt=camDist-1;
  /* Fase 4: si la camara cambio de sector o de banda de zoom, las
     ciudades se recargan con el detalle que les toca (mv-07). */
  if(typeof maybeRebuildSettlementsForLOD==="function")
    maybeRebuildSettlementsForLOD(performance.now());
  var level=alt>1.25?0:alt>0.58?1:alt>0.24?2:3;
  var lodInfo=three.lodInfo;
  var lodKey=level+"|"+(lodInfo?lodInfo.counts.join(",")+"|"+lodInfo.used:"");
  if(lodKey!==three.lodBadgeKey){
    three.lodLevel=level;
    three.lodBadgeKey=lodKey;
    var badge=$("lodBadge");
    if(badge){
      var sectors=lodInfo&&cities.length?
        " · "+lodInfo.loaded+"/"+cities.length+" sectores cargados":"";
      badge.innerHTML=[
        "Textura <strong>"+(TEX_W>=4096?"4K":TEX_W>=2048?"2K":"1K")+"</strong> · mancha urbana y noche"+sectors,
        "LOD <strong>simplificado</strong> · siluetas y avenidas"+sectors,
        "LOD <strong>regional</strong> · ventanas, techos y sombras"+sectors,
        "LOD <strong>detallado</strong> · balcones, calles y rutinas"+sectors
      ][level];
    }
  }
  three.treeGroup.visible=alt<1.30;
  three.cityGroup.visible=alt<1.85;
  three.creatureGroup.visible=alt<1.45;
  three.vehicleGroup.visible=alt<1.55;
  three.labelGroup.visible=alt<2.35;
  /* Marcadores de vida de lejos; laminas 2D de cerca */
  three.impostorPts.mat.uniforms.uOpacity.value=clamp((alt-0.34)/0.55,0,1)*0.92;
  three.impostorPts.points.visible=alt>0.36;
  var frontL=frontLatLon();
  var frontNight=1-daylightAt(frontL.lat,frontL.lon);
  three.cityGlowPts.mat.uniforms.uOpacity.value=
    clamp(Math.max(clamp((alt-0.55)/0.9,0,1)*0.85,
      frontNight*0.80*clamp((alt-0.16)/0.42,0,1)),0,0.95);
  three.cityGlowPts.points.visible=alt>0.20;
  if(three.borderLines){
    three.borderLines.visible=bordersVisible&&alt>0.10;
    three.borderLines.material.opacity=alt>1.5?0.62:alt>0.42?0.92:0.55;
  }
  /* Etiquetas de ciudad: bandera sobre el nombre, nivel de
     civilizacion y poblacion sutiles (mv-07). Claras y visibles
     desde regional hasta continental; solo se retiran entre las
     calles, y crecen un poco con la distancia para leerse sin
     tapar el planeta. */
  var labelOpacity=(SETTINGS.labels?1:0)*clamp((alt-0.07)/0.16,0,1)*clamp((2.35-alt)/0.55,0,1)*0.97;
  var labelScale=clamp(0.72+alt*0.52,0.78,1.80);
  three.labelGroup.children.forEach(function(sprite){
    sprite.material.opacity=labelOpacity;
    sprite.visible=labelOpacity>0.03;
    var bw=sprite.userData.baseW;
    if(bw) sprite.scale.set(bw*labelScale,bw*labelScale*216/512,1);
  });
  /* Nubes y atmósfera acompañan la bajada: las nubes se
     atenúan al cruzar su capa (y de cerca se ven por debajo,
     sobre la cabeza) y la atmósfera ya no desaparece en el
     zoom: de cerca es el velo azul del horizonte que manda
     renderThree con uBoost según la hora local. */
  three.clouds.material.opacity=0.20+0.68*clamp((alt-0.10)/0.75,0,1);
  three.clouds2.material.opacity=0.10+0.24*clamp((alt-0.14)/0.9,0,1);
  three.atmosphere.visible=true;
  three.glow.material.opacity=clamp((alt-0.32)/0.9,0,1);
  /* Sombras en tiempo real solo donde se aprecian (ahorra GPU de lejos) */
  var shadowsWanted=alt<0.92&&shadowsAllowed();
  if(shadowsWanted!==three.shadowState){
    three.shadowState=shadowsWanted;
    [three.treeParts,three.cityParts,three.creatureParts,three.vehicleParts].forEach(function(parts){
      (function walk(p){
        Object.keys(p).forEach(function(k){
          var part=p[k];
          if(part&&part.mesh) part.mesh.castShadow=shadowsWanted&&part.mesh.userData.castWanted;
          else if(part) walk(part);
        });
      })(parts);
    });
  }
  if(shadowsWanted){
    var bounds=clamp(alt*1.45,0.075,1.25);
    var sc=three.sun.shadow.camera;
    if(Math.abs(sc.right-bounds)>0.01){
      sc.left=-bounds; sc.right=bounds; sc.top=bounds; sc.bottom=-bounds;
      sc.updateProjectionMatrix();
    }
  }
  if(three.terrainMat.userData.shader){
    three.terrainMat.userData.shader.uniforms.uCamAlt.value=alt;
  }
}
var entitySyncFrame=0;
function syncEntities(){
  if(!three.ready) return;
  ensureTemps();
  var alt=camDist-1;
  var frameIndex=entitySyncFrame++;
  var tier=effectiveTier();
  /* Animacion segun distancia: de cerca cada fotograma; en vista
     regional/continental los modelos instanciados se reescriben a
     20-30 Hz, suficiente para siluetas pequenas, y la simulacion de
     fondo sigue a su ritmo sin depender del render. */
  var creatureInterval=alt<0.42?1:alt<0.85?(tier<=1?2:1):(tier<=1?3:2);
  var vehicleInterval=alt<0.55?1:(tier<=1?3:2);
  if(alt<1.45){
    if(frameIndex%creatureInterval===0) syncCreatureModels();
  }else{
    var registered=animals.length+humans.length;
    three.characterLodInfo={registered:registered,full:0,simple:0,far:0,
      animated:0,impostor:registered,
      budget:CHARACTER_LOD_PARAMS[tier].full+CHARACTER_LOD_PARAMS[tier].simple+
        CHARACTER_LOD_PARAMS[tier].far,tier:tier,alt:alt};
  }
  if(alt<1.6&&frameIndex%vehicleInterval===0) syncVehicles();
  syncImpostorsAndParticles();
  syncFx();
  syncRocketsAndSatellites();
  syncSymbolsAndFeatured();
  updateLOD();
}

/* ================= Minimapa (apoyo 2D) e inspector ================= */
function frontLatLon(){
  var x=-Math.sin(yaw);
  var y=Math.cos(yaw)*Math.sin(pitch);
  var z=Math.cos(yaw)*Math.cos(pitch);
  return {lat:Math.asin(clamp(y,-1,1)),lon:Math.atan2(-z,x)};
}
function drawMinimap(){
  if(!SETTINGS.minimap||document.hidden) return;
  var g=miniCtx, w=minimap.width, h=minimap.height;
  g.imageSmoothingEnabled=true;
  g.drawImage(miniBase,0,0,w,h);
  /* Terminador día/noche sobre el minimapa */
  for(var mx=0;mx<w;mx+=3){
    var mLon=mx/w*Math.PI*2-Math.PI;
    var mDay=daylightAt(0,mLon);
    if(mDay<0.92){
      g.fillStyle="rgba(4,8,34,"+(0.52*(1-mDay)).toFixed(3)+")";
      g.fillRect(mx,0,3,h);
    }
  }
  weatherSystems.forEach(function(ws){
    var wx=(wrapLon(ws.lon)+Math.PI)/(Math.PI*2)*w;
    var wy=(Math.PI/2-ws.lat)/Math.PI*h;
    g.strokeStyle=ws.type==="nieve"||ws.type==="frio"?"rgba(220,242,255,0.95)":
      ws.type==="sequia"||ws.type==="calor"?"rgba(255,196,96,0.95)":"rgba(150,210,255,0.95)";
    g.lineWidth=2;
    g.beginPath(); g.arc(wx,wy,7*ws.intensity+3,0.3,5.2); g.stroke();
    g.fillStyle=g.strokeStyle;
    g.font="800 11px Outfit, sans-serif"; g.textAlign="center";
    var sym={lluvia:"≋",nieve:"✻",niebla:"≡",viento:"≫",calor:"☀",frio:"❄",sequia:"☼",granizo:"⁂"}[ws.type]||"";
    if(sym) g.fillText(sym,wx,wy+4);
  });
  cities.forEach(function(c){
    var tribe=tribes[c.tribe];
    var x=(wrapLon(c.lon)+Math.PI)/(Math.PI*2)*w;
    var y=(Math.PI/2-c.lat)/Math.PI*h;
    if(bordersVisible&&typeof cityTerritoryRadius==="function"){
      /* Halo del territorio urbano: crece con la ciudad tambien
         en el minimapa, con el color de su nacion. */
      var territoryPx=Math.max(5,cityTerritoryRadius(c)*w/(Math.PI*2));
      [-w,0,w].forEach(function(dx){
        g.globalAlpha=0.20;
        g.fillStyle=tribe?tribe.color:"#ffffff";
        g.beginPath(); g.arc(x+dx,y,territoryPx,0,7); g.fill();
        g.globalAlpha=0.72;
        g.strokeStyle=tribe?tribe.color:"#ffffff"; g.lineWidth=1.4;
        g.beginPath(); g.arc(x+dx,y,territoryPx,0,7); g.stroke();
      });
      g.globalAlpha=1;
    }
    g.fillStyle=tribe?tribe.color:"#ffffff";
    g.strokeStyle="#ffffff"; g.lineWidth=1.6;
    g.beginPath(); g.arc(x,y,5,0,7); g.fill(); g.stroke();
    if(tribe&&tribe.capitalName===c.name){
      g.fillStyle="#ffd166";
      g.font="800 13px Outfit, sans-serif";
      g.textAlign="center";
      g.fillText("★",x,y-8);
    }
  });
  storms.forEach(function(s){
    var x=(wrapLon(s.lon)+Math.PI)/(Math.PI*2)*w;
    var y=(Math.PI/2-s.lat)/Math.PI*h;
    var rr=7+s.intensity*6;
    g.strokeStyle="rgba(255,255,255,0.95)"; g.lineWidth=2.4;
    for(var arm=0;arm<3;arm++){
      g.beginPath();
      for(var k=0;k<=10;k++){
        var tt=k/10, aa=s.spin+arm*Math.PI*2/3+tt*2.6;
        var px=x+Math.cos(aa)*rr*tt, py=y+Math.sin(aa)*rr*tt*0.72;
        if(k===0) g.moveTo(px,py); else g.lineTo(px,py);
      }
      g.stroke();
    }
    g.fillStyle="#ffffff";
    g.beginPath(); g.arc(x,y,2.6,0,7); g.fill();
    if(s.category>=1){
      g.fillStyle="#ffd166"; g.font="800 12px Outfit, sans-serif"; g.textAlign="center";
      g.fillText(String(s.category),x,y-rr-3);
    }
  });
  battleSites.forEach(function(bs){
    var bx=(wrapLon(bs.lon)+Math.PI)/(Math.PI*2)*w;
    var by=(Math.PI/2-bs.lat)/Math.PI*h;
    g.strokeStyle="#ff5d73"; g.lineWidth=2.6;
    g.beginPath();
    g.moveTo(bx-5,by-5); g.lineTo(bx+5,by+5);
    g.moveTo(bx+5,by-5); g.lineTo(bx-5,by+5);
    g.stroke();
  });
  vehicles.forEach(function(v){
    if(!v.crashed) return;
    var vx=(wrapLon(v.lon)+Math.PI)/(Math.PI*2)*w;
    var vy=(Math.PI/2-v.lat)/Math.PI*h;
    g.fillStyle="#ffb02e";
    g.beginPath(); g.moveTo(vx,vy-6); g.lineTo(vx+5,vy+4); g.lineTo(vx-5,vy+4);
    g.closePath(); g.fill();
  });
  animals.forEach(function(a){
    var x=(wrapLon(a.lon)+Math.PI)/(Math.PI*2)*w;
    var y=(Math.PI/2-a.lat)/Math.PI*h;
    g.fillStyle=SPECIES[a.kind].color;
    g.beginPath(); g.arc(x,y,2.2,0,7); g.fill();
  });
  humans.forEach(function(hu){
    if(hu.isFirst) return; /* tú llevas tu propia señal, abajo */
    var x=(wrapLon(hu.lon)+Math.PI)/(Math.PI*2)*w;
    var y=(Math.PI/2-hu.lat)/Math.PI*h;
    g.fillStyle=tribes[hu.tribe]?tribes[hu.tribe].color:"#ffffff";
    g.beginPath(); g.arc(x,y,2.8,0,7); g.fill();
  });
  var front=frontLatLon();
  var fx=(wrapLon(front.lon)+Math.PI)/(Math.PI*2)*w;
  var fy=(Math.PI/2-front.lat)/Math.PI*h;
  g.strokeStyle="#bcd2ff"; g.lineWidth=2.4;
  g.beginPath(); g.arc(fx,fy,13,0,7); g.stroke();
  g.fillStyle="#bcd2ff";
  g.beginPath(); g.arc(fx,fy,3,0,7); g.fill();
  /* Tú, siempre señalado en el minimapa: anillo con tu aura,
     diamante y etiqueta TÚ, por encima de todo lo demás. */
  var me=started?firstEntity():null;
  if(me&&guideOnHomePlanet()&&!guideObserverLocked()){
    var mx2=(wrapLon(me.lon)+Math.PI)/(Math.PI*2)*w;
    var my2=(Math.PI/2-me.lat)/Math.PI*h;
    var aura=firstAuraColor();
    var pulseR=10+Math.sin(time*3.2)*2.2;
    g.strokeStyle=aura; g.lineWidth=3;
    g.beginPath(); g.arc(mx2,my2,pulseR,0,7); g.stroke();
    g.fillStyle=aura;
    g.beginPath();
    g.moveTo(mx2,my2-6); g.lineTo(mx2+4.6,my2); g.lineTo(mx2,my2+6); g.lineTo(mx2-4.6,my2);
    g.closePath(); g.fill();
    g.fillStyle="#ffffff";
    g.beginPath(); g.arc(mx2,my2,2,0,7); g.fill();
    g.font="800 12px Outfit, sans-serif"; g.textAlign="center";
    var labelX=clamp(mx2,20,w-20),labelY=my2<22?my2+24:my2-15;
    g.lineWidth=4; g.strokeStyle="rgba(4,8,30,0.9)";
    g.strokeText("TÚ",labelX,labelY);
    g.fillStyle=aura;
    g.fillText("TÚ",labelX,labelY);
  }
}
function traitWord(v){
  return v>1.22?"excepcional":v>1.08?"alto":v>0.92?"normal":v>0.78?"bajo":"muy bajo";
}
/* Ficha completa del territorio: se abre al tocar un pais o una
   ciudad y se queda hasta que la cierras. El inspector breve sigue
   para personas, animales y tierra libre. */
function openTerritoryCard(tribe,city,fly){
  var card=$("territoryCard"),body=$("territoryBody");
  if(!card||!body||!tribe) return false;
  if(typeof clearOrbitalCraftSelection==="function") clearOrbitalCraftSelection();
  hideInspector();
  body.innerHTML=(typeof territoryDossierHTML==="function")?
    territoryDossierHTML(tribe,city):"";
  card.hidden=false;
  card.scrollTop=0;
  document.body.classList.add("territory-on");
  if(fly){
    var agg=nationAggregates(tribe);
    var target=city||agg.capital;
    if(target){
      closePanel();
      focusOn(target.lat,target.lon);
      camTargetDist=Math.min(camTargetDist,1.85);
      updateScaleBadge();
    }
  }
  vibrate(10);
  return true;
}
function closeTerritoryCard(){
  if(typeof clearOrbitalCraftSelection==="function") clearOrbitalCraftSelection();
  var card=$("territoryCard");
  if(card) card.hidden=true;
  document.body.classList.remove("territory-on");
}
function updateInspector(lat,lon){
  /* Tocar un territorio abre su ficha completa; tocar una persona
     o un animal de cerca, su resumen breve; la tierra libre y el
     oceano, dos lineas discretas. */
  var pickR=clamp((camDist-1)*0.22,0.012,0.045);
  var nearHu=nearestHuman(lat,lon,pickR);
  var nearAnimal=null,nearAnimalD=pickR;
  animals.forEach(function(a){
    var d=angDist(lat,lon,a.lat,a.lon);
    if(d<nearAnimalD){ nearAnimalD=d; nearAnimal=a; }
  });
  if(nearHu&&(!nearAnimal||nearHu.dist<=nearAnimalD)){
    var hu=nearHu.ent;
    if(typeof lifeInspectorHTML==="function"){
      setInspector(lifeInspectorHTML(hu));
    }else{
      setInspector("<strong>"+hu.name+"</strong> · "+(ROLE_LABEL[hu.role]||"Habitante")+
        "<br>Está "+hu.state+".");
    }
    return;
  }
  if(nearAnimal){
    var a=nearAnimal;
    var faunaI=typeof faunaOf==="function"?(ensureAnimalSpecies(a),faunaOf(a)):null;
    setInspector("<strong>"+(faunaI?faunaI.name:SPECIES[a.kind].singular)+"</strong> · generación "+a.gen+
      (a.ownerTribe!==null&&tribes[a.ownerTribe]?" · de los "+tribes[a.ownerTribe].name:
        faunaI?(faunaI.domesticable?" · domesticable ("+faunaI.product+")":" · salvaje"):"")+
      "<br>Está "+a.state+"."+(faunaI?" "+faunaI.desc:""));
    return;
  }
  var i=cellAt(lat,lon);
  var temp=Math.round(localTempAt(lat,lon));
  var wHere=weatherAt(lat,lon);
  var city=nearestCity(lat,lon,0.22);
  var cityHere=null;
  if(city&&typeof cityLocalPoint==="function"&&typeof cityTerritoryState==="function"){
    var local=cityLocalPoint(city,lat,lon);
    if(local.dist<=Math.max(cityTerritoryState(city).radius,cityRadius(city)*1.15))
      cityHere=city;
  }
  var ownerTribe=(owner[i]>=0&&tribes[owner[i]])?tribes[owner[i]]:null;
  var territoryTribe=cityHere?tribes[cityHere.tribe]:ownerTribe;
  if(territoryTribe){
    openTerritoryCard(territoryTribe,cityHere,false);
    return;
  }
  closeTerritoryCard();
  var detail="";
  if(wHere.label) detail=wHere.label;
  else if(climate.id!=="normal") detail=climate.name;
  else if(isLand(i)) detail="Tierra libre, sin nación todavía";
  var riverHere=typeof riverAt==="function"?riverAt(lat,lon):null;
  var biomeHere=typeof biomeAt==="function"?biomeAt(lat,lon):null;
  setInspector("<strong>"+(riverHere&&riverHere.name?riverHere.name+" · ":"")+biomeName(lat,lon)+"</strong> · "+temp+"° · "+
    dayPhase(localHour(lon)).toLowerCase()+
    "<br>"+(riverHere?(riverHere.lake?"Lago de agua dulce":riverHere.delta?"Delta: el río entrega su tierra fértil al mar":
      "Agua dulce bajando al mar; su ribera es fértil y los patos lo saben"):
      biomeHere?biomeHere.desc:"")+
    (detail?"<br>"+detail:""));
}
