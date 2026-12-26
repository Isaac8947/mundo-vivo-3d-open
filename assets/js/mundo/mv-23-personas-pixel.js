/* ============================================================
 * Mundo Vivo 3D · 23 · Personas y criaturas pixel por oficio
 * ------------------------------------------------------------
 * Pedido del dueño: los humanos y las criaturas también en estilo
 * pixel, como los animales (mv-22), y cada profesión —ladrones,
 * médicos, bomberos y el resto— reconocible de una mirada.
 *
 * Cada ser es una lámina pixel 20×30 en tres capas instanciadas:
 *   1. rasgos de criatura (alas, cresta, cola, antenas, aletas)
 *      teñidos con el acento de su diseño de especie;
 *   2. cuerpo de su forma (humanoide, reptiliano, aviar, robot…)
 *      teñido con su tono de piel;
 *   3. uniforme y herramienta de su oficio, en color propio y con
 *      un toque del color de su nación.
 * Así un médico reptiliano con alas y un bombero humanoide se
 * distinguen sin multiplicar texturas: una lámina por forma, una
 * por rasgo y una por oficio (mv-06 crea las piezas, mv-08 las
 * coloca). Los niños llevan su ropa, los ancianos su bastón y
 * El Primero su corona y capa sobre el oficio de su arquetipo.
 * El ladrón es un oficio real de la simulación (mv-03/mv-05):
 * acecha mercados, roba a los ricos y huye de la policía.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* Formas de criatura del Taller de especies (mv-02): la misma
   lista, con la paleta de muestra para el catálogo. */
var PEOPLE_PIXEL_FORMS=[
  {id:"humanoide",label:"Humanoide",desc:"Orejas pequeñas, manos hábiles y mirada expresiva.",skin:"#c98a5e",hair:"#3a2a1c",accent:"#2ee6b8"},
  {id:"alienigena",label:"Alienígena grácil",desc:"Cabeza alta, ojos grandes y orejas largas.",skin:"#9fd8c9",hair:"#173f5f",accent:"#c77dff"},
  {id:"reptiliano",label:"Reptiliano",desc:"Hocico, cresta de pinchos y cola gruesa.",skin:"#7da05a",hair:"#31451f",accent:"#ffb02e"},
  {id:"aviar",label:"Aviar",desc:"Pico, plumas en la cresta, alas y cola de ave.",skin:"#e8dcc4",hair:"#5b8cff",accent:"#ff8fab"},
  {id:"insectoide",label:"Insectoide",desc:"Antenas con luz, ojos enormes y alas de colmena.",skin:"#c99a63",hair:"#241708",accent:"#ffd166"},
  {id:"cristalino",label:"Cristalino",desc:"Corona y hombros de cristal que guardan luz.",skin:"#b8c8ff",hair:"#e8f2ff",accent:"#8ecbff"},
  {id:"acuatico",label:"Acuático",desc:"Aletas en las orejas, aleta dorsal y cola nadadora.",skin:"#6fc7c2",hair:"#173f5f",accent:"#8ecbff"},
  {id:"robotico",label:"Robótico amable",desc:"Cabeza cuadrada, antena y luz en el pecho.",skin:"#c8ccd2",hair:"#39424e",accent:"#ffb02e"}
];
/* Cada oficio con su silueta: sombrero o casco, uniforme y
   herramienta. El orden es el del catálogo de Evolución. */
var PEOPLE_PIXEL_ROLES=[
  {id:"habitante",label:"Habitante",desc:"Túnica sencilla y morral de su nación."},
  {id:"infante",label:"Niño/a",desc:"Ropa de colores, gorra y mochila de escuela."},
  {id:"colono",label:"Colono/a",desc:"Capa de viaje, petate y bastón de camino."},
  {id:"recolector",label:"Recolector/a",desc:"Sombrero de hojas y cesta de frutos."},
  {id:"cazador",label:"Cazador/a",desc:"Capucha verde, arco y carcaj."},
  {id:"agricultor",label:"Agricultor/a",desc:"Sombrero de paja, peto y azada."},
  {id:"pescador",label:"Pescador/a",desc:"Chubasquero amarillo, caña y pez."},
  {id:"constructor",label:"Constructor/a",desc:"Casco amarillo, chaleco naranja y martillo."},
  {id:"herrero",label:"Herrero/a",desc:"Delantal oscuro, cinta y martillo de forja."},
  {id:"minero",label:"Minero/a",desc:"Casco con lámpara, pico y gema."},
  {id:"ingeniero",label:"Ingeniero/a",desc:"Casco azul, plano enrollado y llave inglesa."},
  {id:"explorador",label:"Explorador/a",desc:"Capucha turquesa, mochila y mapa."},
  {id:"comerciante",label:"Comerciante",desc:"Turbante, abrigo dorado y bolsa de monedas."},
  {id:"maestro",label:"Maestro/a",desc:"Gafas, chaqueta y libro bajo el brazo."},
  {id:"sabio",label:"Sabio/a",desc:"Sombrero puntiagudo, barba y tomo antiguo."},
  {id:"sanador",label:"Sanador/a",desc:"Túnica menta, hierbas y cruz verde."},
  {id:"medico",label:"Médico/a",desc:"Bata blanca, cruz roja, estetoscopio y maletín."},
  {id:"guerrero",label:"Guerrero/a",desc:"Yelmo con cresta, escudo y espada."},
  {id:"militar",label:"Militar",desc:"Uniforme verde oliva, gorra y fusil."},
  {id:"policia",label:"Policía",desc:"Uniforme azul, gorra con placa y porra."},
  {id:"bombero",label:"Bombero/a",desc:"Casco rojo, traje con franjas y hacha."},
  {id:"politico",label:"Político/a",desc:"Traje, corbata, banda y pergamino."},
  {id:"ladron",label:"Ladrón/a",desc:"Capucha, antifaz y saco de botín: huye de la policía."}
];
var PEOPLE_PIXEL_W=20,PEOPLE_PIXEL_H=30;

function peoplePixelFormInfo(id){
  for(var i=0;i<PEOPLE_PIXEL_FORMS.length;i++)
    if(PEOPLE_PIXEL_FORMS[i].id===id) return PEOPLE_PIXEL_FORMS[i];
  return PEOPLE_PIXEL_FORMS[0];
}
function peoplePixelRoleInfo(id){
  for(var i=0;i<PEOPLE_PIXEL_ROLES.length;i++)
    if(PEOPLE_PIXEL_ROLES[i].id===id) return PEOPLE_PIXEL_ROLES[i];
  return PEOPLE_PIXEL_ROLES[0];
}
/* Qué forma, rasgos y oficio viste este ser en pantalla. */
function personPixelForm(hu){
  var form=hu&&hu.traits&&hu.traits.form;
  return peoplePixelFormInfo(form).id;
}
function personPixelTraitKinds(hu){
  var tr=(hu&&hu.traits)||{},form=personPixelForm(hu),kinds=[form];
  if(form==="humanoide"&&((tr.crest||0)>0.3||(tr.tail||0)>0.16||(tr.ears||0)>0.45))
    kinds.push("exotico");
  if(tr.wings&&form!=="aviar") kinds.push("alado");
  return kinds;
}
function personPixelRole(hu){
  if(!hu||hu.age<12) return "infante";
  return peoplePixelRoleInfo(hu.role).id;
}

/* ---------- Dibujo pixel, capa a capa ---------- */
function peopleShade(hex,f){
  var rgb=hexToRgb(hex||"#ffffff");
  function part(v){
    var x=Math.round(clamp(v*f,0,255)).toString(16);
    return x.length<2?"0"+x:x;
  }
  return "#"+part(rgb[0])+part(rgb[1])+part(rgb[2]);
}
function peoplePalette(main){
  return {main:main,light:peopleShade(main,1.22),
    dark:peopleShade(main,0.72),deep:peopleShade(main,0.42),eye:"#26221f"};
}
/* Paletas en grises: la instancia tiñe la capa con piel o acento. */
var PEOPLE_GRAY_BASE={main:"#f2f2f2",light:"#ffffff",dark:"#b4b4b4",deep:"#5e5e5e",eye:"#26221f"};
var PEOPLE_GRAY_TRAIT={main:"#f0f0f0",light:"#ffffff",dark:"#acacac",deep:"#666666",eye:"#26221f"};

function drawPixelPersonBase(g,form,pal){
  function px(x,y,w,h,c){ g.fillStyle=c; g.fillRect(x,y,w||1,h||1); }
  var M=pal.main,L=pal.light,D=pal.dark,E=pal.eye;
  function torso(x,y,w,h){
    px(x,y,w,h,M); px(x,y,2,h,L); px(x+w-2,y,2,h,D);
  }
  function arms(y,len,thick){
    thick=thick||2;
    px(6-thick,y,thick,len,M); px(14,y,thick,len,M);
    px(6-thick,y+len,thick,2,M); px(14,y+len,thick,2,M); /* manos */
  }
  function legs(y,len,gap){
    gap=gap||3;
    px(6,y,gap,len,M); px(14-gap,y,gap,len,M);
    px(6,y,1,len,L); px(13,y,1,len,D);
  }
  function shoes(c){
    px(5,28,4,2,c||D); px(11,28,4,2,c||D);
  }
  function face(eyeY,mouthY){
    px(8,eyeY,1,2,E); px(11,eyeY,1,2,E);
    px(9,mouthY,2,1,D);
  }
  switch(form){
    case "alienigena":
      px(6,2,8,6,M); px(6,2,2,6,L); px(12,2,2,6,D);
      px(8,8,4,2,M);                                   /* mentón fino */
      px(7,4,2,3,E); px(11,4,2,3,E);                   /* ojos grandes */
      px(9,8,2,1,D);
      px(9,10,2,2,M);
      torso(7,12,6,7); arms(12,9,1); legs(19,9,2); shoes();
      break;
    case "reptiliano":
      px(7,3,6,6,M); px(7,3,2,6,L);
      px(12,5,3,3,M); px(12,7,3,1,D);                  /* hocico */
      px(8,5,1,2,E); px(11,5,1,2,E);
      px(9,9,2,1,M);
      torso(5,10,10,9); arms(11,7,2); legs(19,9,3);
      px(5,28,4,2,D); px(11,28,4,2,D);
      px(4,29,1,1,L); px(15,29,1,1,L);                 /* garras */
      break;
    case "aviar":
      px(7,3,6,6,M); px(7,3,2,6,L); face(5,8);
      px(9,9,2,2,M);
      torso(6,11,8,8); arms(11,7,2); legs(19,9,2);
      px(5,28,4,1,D); px(11,28,4,1,D);
      px(5,29,1,1,D); px(8,29,1,1,D); px(11,29,1,1,D); px(14,29,1,1,D);
      break;
    case "insectoide":
      px(6,3,8,6,M); px(6,3,2,6,L); px(12,3,2,6,D);
      px(7,4,2,3,E); px(11,4,2,3,E);
      px(9,8,2,1,D); px(9,9,2,1,M);
      torso(6,10,8,9);
      px(6,13,8,1,D); px(6,16,8,1,D);                  /* segmentos */
      arms(11,7,2);
      px(3,15,3,1,M); px(14,15,3,1,M);                 /* bracitos */
      legs(19,9,3); shoes();
      break;
    case "cristalino":
      px(8,1,4,2,M); px(7,3,6,5,M); px(7,3,2,5,L); px(12,3,1,5,D);
      px(8,8,4,1,M); face(5,7);
      px(9,9,2,1,M);
      torso(6,10,8,9);
      px(8,12,1,5,L); px(11,11,1,6,D);                 /* facetas */
      arms(11,7,2); legs(19,9,3); shoes();
      break;
    case "acuatico":
      px(7,3,6,6,M); px(7,3,2,6,L); face(5,8);
      px(9,9,2,1,M);
      torso(6,10,8,9); arms(11,7,2); legs(19,9,3);
      px(4,28,5,2,D); px(11,28,5,2,D);                 /* pies palmeados */
      break;
    case "robotico":
      px(6,2,8,7,M); px(6,2,2,7,L); px(12,2,2,7,D);
      px(7,5,6,2,pal.deep);                           /* visor */
      px(8,5,1,2,L); px(11,5,1,2,L);
      px(8,8,4,1,D);
      px(9,9,2,1,D);
      torso(5,10,10,9);
      px(7,12,6,5,D); px(8,13,4,3,L);                  /* panel */
      arms(11,7,2);
      px(4,14,2,1,D); px(14,14,2,1,D);                 /* articulaciones */
      legs(19,9,3);
      px(6,23,3,1,D); px(11,23,3,1,D);
      px(5,28,4,2,D); px(11,28,4,2,D);
      break;
    default: /* humanoide */
      px(6,5,1,2,M); px(13,5,1,2,M);                   /* orejas */
      px(7,3,6,6,M); px(7,3,2,6,L); px(12,3,1,6,D);
      face(5,8);
      px(9,9,2,1,M);
      torso(6,10,8,9); arms(11,7,2); legs(19,9,3); shoes();
  }
}
function drawPixelPersonTrait(g,kind,pal){
  function px(x,y,w,h,c){ g.fillStyle=c; g.fillRect(x,y,w||1,h||1); }
  var M=pal.main,L=pal.light,D=pal.dark;
  function wings(){
    px(1,8,5,3,M); px(0,11,6,3,M); px(1,14,5,3,D); px(2,17,4,2,D);
    px(14,8,5,3,M); px(14,11,6,3,M); px(14,14,5,3,D); px(14,17,4,2,D);
    px(2,9,3,1,L); px(15,9,3,1,L);
  }
  switch(kind){
    case "humanoide": /* pelo */
      px(7,2,6,2,M); px(6,3,1,5,M); px(13,3,1,5,M);
      px(7,4,2,1,M); px(11,4,2,1,M);
      px(8,2,2,1,L);
      break;
    case "exotico":
      px(4,2,2,3,M); px(14,2,2,3,M);                   /* orejas puntiagudas */
      px(8,0,1,3,M); px(10,0,1,3,M); px(9,1,2,2,L);    /* cresta */
      px(2,20,3,2,M); px(1,22,3,2,D); px(1,24,2,3,D);  /* cola */
      break;
    case "alado":
      wings();
      px(7,26,2,4,D); px(11,26,2,4,D);                 /* plumas de cola */
      break;
    case "alienigena":
      px(4,2,2,4,M); px(14,2,2,4,M);                   /* orejas largas */
      px(9,0,2,2,M); px(8,1,4,1,L);                    /* cresta fina */
      px(5,13,1,2,L); px(14,13,1,2,L);
      break;
    case "reptiliano":
      px(7,1,2,2,M); px(10,0,2,3,M); px(12,2,2,2,D);   /* cresta */
      px(4,11,2,2,M); px(14,11,2,2,M);                 /* pinchos de hombro */
      px(1,19,4,3,M); px(0,22,4,3,D); px(0,25,3,3,D);  /* cola gruesa */
      break;
    case "aviar":
      px(8,0,1,3,M); px(10,0,1,3,L); px(11,1,1,2,M);   /* plumas */
      wings();
      px(13,5,3,2,M); px(15,7,1,1,D);                  /* pico */
      px(7,25,2,5,D); px(11,25,2,5,D);
      break;
    case "insectoide":
      px(7,0,1,3,D); px(12,0,1,3,D);                   /* antenas */
      px(6,0,2,2,M); px(12,0,2,2,M);
      px(1,9,5,2,L); px(0,12,6,2,L);                   /* alas de colmena */
      px(14,9,5,2,L); px(14,12,6,2,L);
      break;
    case "cristalino":
      px(6,0,2,3,M); px(9,0,2,2,L); px(12,0,2,3,M);    /* corona */
      px(3,9,3,3,M); px(14,9,3,3,M);                   /* hombros */
      px(4,13,2,3,D); px(14,13,2,3,D);
      break;
    case "acuatico":
      px(4,4,3,2,M); px(13,4,3,2,M);                   /* aletas oreja */
      px(4,6,2,2,D); px(14,6,2,2,D);
      px(9,0,2,3,M);                                   /* aleta dorsal */
      px(1,21,4,3,M); px(0,24,4,3,D); px(1,27,3,2,D);  /* cola nadadora */
      break;
    case "robotico":
      px(9,0,1,2,D); px(8,0,3,1,M);                    /* antena con luz */
      px(4,4,2,3,M); px(14,4,2,3,M);                   /* discos oreja */
      px(9,14,2,2,M);                                  /* luz del pecho */
      px(4,10,2,2,D); px(14,10,2,2,D);
      break;
  }
}
function drawPixelPersonRole(g,role){
  function px(x,y,w,h,c){ g.fillStyle=c; g.fillRect(x,y,w||1,h||1); }
  var K="#2b2622";
  function outfit(main,dark,light,pants,shoe,sleeve){
    sleeve=sleeve||main;
    px(4,11,2,6,sleeve); px(14,11,2,6,sleeve);         /* mangas */
    px(6,10,8,9,main); px(6,10,2,9,light||main); px(12,10,2,9,dark);
    px(6,18,8,1,dark);                                 /* cinturón */
    px(6,19,3,9,pants); px(11,19,3,9,pants);
    px(8,19,1,9,peopleShade(pants,0.72));
    px(5,28,4,2,shoe||K); px(11,28,4,2,shoe||K);
  }
  function robe(main,dark,light){
    px(4,11,2,7,main); px(14,11,2,7,main);
    px(6,10,8,8,main); px(6,10,2,8,light||main); px(12,10,2,8,dark);
    px(5,17,10,10,main); px(5,17,2,10,light||main); px(13,17,2,10,dark);
    px(5,26,10,1,dark);
    px(5,28,4,2,K); px(11,28,4,2,K);
  }
  function cap(color,dark,badge){
    px(7,1,6,2,color); px(6,3,8,1,dark);
    if(badge) px(9,1,2,2,badge);
  }
  function helmet(color,dark,stripe){
    px(6,1,8,3,color); px(5,4,10,1,dark);
    if(stripe) px(9,1,2,3,stripe);
  }
  function hood(color,dark){
    px(6,1,8,3,color); px(5,3,2,7,color); px(13,3,2,7,color);
    px(6,1,8,1,dark);
  }
  function straw(){
    px(7,1,6,2,"#e8c96a"); px(4,3,12,1,"#d9ae3e");
    px(7,2,6,1,"#b98a2e");
  }
  function bag(x,y,color,coin){
    px(x,y,4,5,color); px(x,y,4,1,peopleShade(color,0.7));
    px(x+1,y-1,2,1,peopleShade(color,0.7));
    if(coin){ px(x+1,y+2,2,2,"#ffd166"); }
  }
  function book(x,y,color){
    px(x,y,4,5,color); px(x+1,y+1,2,3,"#f6f1e4");
    px(x,y,1,5,peopleShade(color,0.65));
  }
  function staff(color,top){
    px(17,6,1,22,color);
    if(top) px(16,4,3,3,top);
  }
  function cross(x,y,color){
    px(x+1,y,2,5,color); px(x,y+1,4,2,color);
  }
  switch(role){
    case "infante":
      outfit("#f2b134","#d98a1e","#ffd166","#3b82c4",K,"#e4572e");
      cap("#2ee6b8","#159a7c");
      px(1,12,3,7,"#7a4a9e"); px(1,12,3,2,"#9a6ac0");  /* mochila */
      px(16,16,3,3,"#ff8fab");                         /* juguete */
      break;
    case "colono":
      robe("#7a5a3c","#5e442c","#9a7a52");
      hood("#5e7a4a","#47603a");
      px(1,10,3,4,"#b8563c"); px(1,10,3,1,"#e8dcc0");  /* petate */
      staff("#6e4a2c","#2ee6b8");
      bag(0,19,"#8a6238",false);
      break;
    case "recolector":
      outfit("#5e9e4a","#477a38","#82c46a","#7a5a3c");
      px(5,2,10,2,"#3e7a34"); px(8,0,4,2,"#5e9e4a");   /* sombrero de hojas */
      bag(0,16,"#b98a4e",false);
      px(1,14,2,2,"#e23b3b"); px(2,15,2,2,"#f59e0b");  /* frutos */
      px(16,12,1,8,"#6e4a2c"); px(15,11,3,2,"#82c46a");
      break;
    case "cazador":
      outfit("#6e5a3c","#54432c","#8a7550","#4e5a3a");
      hood("#3e5a34","#2e4428");
      px(16,5,1,18,"#8a5a34");                         /* arco */
      px(17,6,1,4,"#a87c4e"); px(17,14,1,4,"#a87c4e");
      px(15,13,4,1,"#d9c9a8");
      px(1,11,3,7,"#7a4a2c"); px(1,9,1,3,"#e8dcc0"); px(3,9,1,3,"#e8dcc0");
      break;
    case "agricultor":
      outfit("#4a7ab8","#38609a","#6a9ad4","#38609a");
      px(6,10,8,3,"#e8e0d0");                          /* camisa */
      px(7,13,1,5,"#38609a"); px(12,13,1,5,"#38609a"); /* tirantes */
      straw();
      px(17,8,1,20,"#8a5a34");                         /* azada */
      px(15,8,4,2,"#8a929c");
      px(1,15,2,6,"#e8c96a"); px(0,13,2,3,"#f2d98a");  /* trigo */
      break;
    case "pescador":
      outfit("#f2c230","#d9a41e","#ffd95e","#2e5a7a",K,"#f2c230");
      px(6,2,8,2,"#f2c230"); px(5,4,10,1,"#d9a41e");   /* gorro de lluvia */
      px(18,4,1,16,"#6e4a2c");                         /* caña */
      px(15,4,4,1,"#d9e2ea");
      px(14,20,4,2,"#5aa7d8"); px(14,19,2,1,"#8ecbff");/* pez */
      px(0,19,4,4,"#8a929c");                          /* cubo */
      break;
    case "constructor":
      outfit("#e87a2e","#c45e1e","#f79a4a","#4a5568");
      px(6,13,8,2,"#f6f1e4"); px(6,16,8,1,"#ffd166");  /* chaleco reflectante */
      helmet("#ffd166","#d9a41e");
      px(17,13,1,8,"#8a5a34"); px(15,11,5,3,"#8a929c");/* martillo */
      px(0,18,4,3,"#7a4a2c");                          /* cinturón de herramientas */
      break;
    case "herrero":
      outfit("#4a4038","#362e28","#63584c","#3a3630");
      px(7,11,6,12,"#6e4a2c"); px(7,11,6,2,"#8a6238"); /* delantal */
      px(6,3,8,2,"#c93b3b");                           /* cinta */
      px(17,12,1,9,"#6e4a2c"); px(15,10,5,3,"#5e666f");/* martillo de forja */
      px(0,22,4,3,"#3a3f46"); px(1,25,2,3,"#3a3f46");  /* yunque */
      px(1,20,2,2,"#ffb02e");
      break;
    case "minero":
      outfit("#8a5a34","#6e4426","#a87c4e","#5e4a34");
      helmet("#e8a33c","#c47f24");
      px(9,1,2,2,"#fff3cf");                           /* lámpara */
      px(17,9,1,18,"#8a5a34");                         /* pico */
      px(14,7,3,2,"#8a929c"); px(18,7,2,3,"#8a929c");
      px(1,19,3,3,"#2ee6b8"); px(2,18,1,1,"#b8ffe8");  /* gema */
      break;
    case "ingeniero":
      outfit("#2e6ea8","#1e5484","#4a92c8","#33424e");
      px(6,14,8,2,"#ffd166");
      helmet("#3b82c4","#2a62a0","#f6f1e4");
      px(16,11,3,9,"#e8f2f8"); px(16,11,3,2,"#8ecbff");/* plano */
      px(0,15,3,6,"#c9d2d8"); px(1,17,1,3,"#5e666f");  /* llave */
      px(9,11,2,2,"#ffd166");                          /* engranaje */
      break;
    case "explorador":
      robe("#1e7a7a","#14605f","#2ea8a0");
      hood("#14605f","#0e4a4a");
      px(0,11,4,8,"#b8563c"); px(0,11,4,2,"#d97a52");  /* mochila */
      staff("#6e4a2c","#ffd166");
      px(15,15,4,4,"#e8dcc0"); px(16,16,2,2,"#82c46a");/* mapa */
      break;
    case "comerciante":
      robe("#7a4a9e","#5e3680","#9a6ac0");
      px(6,12,8,2,"#ffd166"); px(9,14,2,4,"#ffd166");
      px(6,1,8,3,"#e8a33c"); px(7,0,6,1,"#ffd166");    /* turbante */
      px(12,2,2,2,"#2ee6b8");
      bag(15,16,"#b98a2e",true);
      px(0,13,4,1,"#8a929c"); px(1,14,2,3,"#c9d2d8");  /* balanza */
      px(1,14,2,1,"#ffd166");
      break;
    case "maestro":
      outfit("#8a4a5e","#6e384a","#a86a7e","#4a4038");
      px(7,11,6,5,"#f6f1e4");                          /* camisa */
      px(7,5,2,2,K); px(11,5,2,2,K); px(9,5,2,1,K);    /* gafas */
      book(15,14,"#2e6ea8");
      px(1,14,1,8,"#e8c96a");                          /* regla */
      break;
    case "sabio":
      robe("#4a3a8a","#382a6e","#6a58b8");
      px(8,0,4,2,"#4a3a8a"); px(7,2,6,2,"#4a3a8a");    /* sombrero puntiagudo */
      px(5,4,10,1,"#382a6e"); px(13,0,2,2,"#ffd166");
      px(7,7,6,5,"#e8e4da"); px(8,12,4,3,"#d9d2c4");   /* barba */
      book(15,15,"#7a2e3c");
      px(1,8,1,18,"#5e442c"); px(0,6,3,3,"#8ecbff");   /* báculo */
      break;
    case "sanador":
      robe("#7ac9a8","#5aa884","#a8e0c4");
      px(6,2,8,2,"#5aa884"); px(8,0,4,2,"#82c46a");
      cross(8,12,"#1e7a46");
      bag(15,16,"#8a6238",false);
      px(1,12,3,4,"#3e9e57"); px(0,10,2,3,"#82c46a");  /* hierbas */
      break;
    case "medico":
      outfit("#f4f6ff","#c9d2e8","#ffffff","#33424e",K,"#e8ecf8");
      px(8,10,4,7,"#2e8a9e");                          /* pijama bajo la bata */
      cross(6,12,"#e23b3b");
      px(7,8,1,4,"#2b2622"); px(12,8,1,4,"#2b2622");   /* estetoscopio */
      px(9,13,2,2,"#8a929c");
      cap("#f4f6ff","#c9d2e8","#e23b3b");
      bag(15,17,"#8a4a3c",false);
      cross(15,18,"#f6f1e4");
      break;
    case "guerrero":
      outfit("#8a929c","#666e78","#b4bcc4","#5e4a34");
      px(6,12,8,1,"#666e78"); px(6,15,8,1,"#666e78");
      helmet("#aab4be","#78828e");
      px(8,0,4,2,"#c93b3b");                           /* cresta */
      px(0,11,5,9,"#7a4a2c"); px(1,12,3,7,"#b8563c");  /* escudo */
      px(2,14,1,3,"#ffd166");
      px(17,6,2,12,"#d9e2ea"); px(16,18,4,1,"#8a6238"); /* espada */
      px(17,19,1,3,"#6e4a2c");
      break;
    case "militar":
      outfit("#5a6b46","#445236","#788a5e","#445236");
      px(6,12,2,2,"#ffd166"); px(12,12,2,2,"#ffd166");
      cap("#445236","#33402a","#ffd166");
      px(17,5,2,17,"#3a3630"); px(16,10,1,5,"#5e4a34"); /* fusil */
      px(0,12,3,6,"#6e7a52");                          /* mochila */
      break;
    case "policia":
      outfit("#24406e","#182c4e","#38609a","#182c4e");
      px(6,13,8,1,"#8ecbff");
      cap("#182c4e","#101e38","#ffd166");
      px(11,11,2,2,"#ffd166");                         /* placa */
      px(16,13,2,8,"#2b2622");                         /* porra */
      px(1,12,3,4,"#101e38"); px(2,13,1,1,"#8ecbff");  /* radio */
      break;
    case "bombero":
      outfit("#b8322a","#8f241e","#d94a3c","#3a3630",K,"#b8322a");
      px(6,13,8,2,"#ffd166"); px(6,17,8,1,"#ffd166");  /* franjas */
      px(4,15,2,1,"#ffd166"); px(14,15,2,1,"#ffd166");
      helmet("#e23b3b","#b8322a","#ffd166");
      px(5,4,10,2,"#b8322a");                          /* ala trasera */
      px(17,12,1,10,"#8a5a34");                        /* hacha */
      px(14,10,4,4,"#c93b3b"); px(14,10,2,2,"#d9e2ea");
      px(0,17,4,4,"#8a929c");                          /* manguera enrollada */
      px(1,18,2,2,"#5e666f");
      break;
    case "politico":
      outfit("#2e3440","#1e242e","#46505e","#1e242e");
      px(8,10,4,7,"#f6f1e4"); px(9,11,2,5,"#c93b3b");  /* camisa y corbata */
      px(6,14,8,2,"#ffd166");                          /* banda */
      px(7,2,6,1,"#1e242e");
      px(15,14,4,6,"#e8dcc0"); px(15,14,4,1,"#c9b896"); /* pergamino */
      px(1,15,3,4,"#8a6238");
      break;
    case "ladron":
      outfit("#3a3f4a","#282c34","#565e6e","#282c34",K,"#3a3f4a");
      px(6,12,8,2,"#565e6e"); px(6,16,8,2,"#565e6e");  /* rayas */
      hood("#282c34","#1a1d24");
      px(6,5,8,2,"#1a1d24");                           /* antifaz */
      px(7,5,2,1,"#f6f1e4"); px(11,5,2,1,"#f6f1e4");
      bag(0,15,"#8a7a5e",true);                        /* saco de botín */
      px(16,14,3,1,"#d9e2ea"); px(18,15,1,3,"#d9e2ea");/* ganzúa */
      px(15,18,2,2,"#ffd166");
      break;
    default: /* habitante */
      outfit("#b8a48f","#96826e","#d9c9b4","#6e5a48");
      px(6,13,8,2,"#8a6238");
      bag(0,16,"#8a6238",false);
  }
}
function drawPixelPersonOverlay(g,kind){
  function px(x,y,w,h,c){ g.fillStyle=c; g.fillRect(x,y,w||1,h||1); }
  if(kind==="primero"){
    px(2,10,3,15,"#7a2e5e"); px(15,10,3,15,"#7a2e5e"); /* capa */
    px(2,10,3,2,"#9a4a7e"); px(15,10,3,2,"#9a4a7e");
    px(6,0,2,3,"#ffd166"); px(9,0,2,3,"#ffd166"); px(12,0,2,3,"#ffd166");
    px(6,3,8,1,"#e8a33c");                             /* corona */
    px(9,12,2,2,"#ffd166");                            /* emblema solar */
    px(8,13,4,1,"#ffd166");
  }else if(kind==="anciano"){
    px(5,10,10,3,"#a89ab8");                           /* chal */
    px(17,12,1,16,"#8a6238"); px(16,11,3,2,"#a87c4e"); /* bastón */
  }
}

/* ---------- Texturas para el 3D y miniaturas para paneles ---------- */
var _peopleTexCache={};
function pixelPersonTexture(layer,id){
  var key=layer+"_"+id;
  if(_peopleTexCache[key]) return _peopleTexCache[key];
  var c=document.createElement("canvas");
  c.width=PEOPLE_PIXEL_W; c.height=PEOPLE_PIXEL_H;
  var g=c.getContext("2d");
  g.clearRect(0,0,PEOPLE_PIXEL_W,PEOPLE_PIXEL_H);
  if(layer==="base") drawPixelPersonBase(g,id,PEOPLE_GRAY_BASE);
  else if(layer==="trait") drawPixelPersonTrait(g,id,PEOPLE_GRAY_TRAIT);
  else if(layer==="overlay") drawPixelPersonOverlay(g,id);
  else drawPixelPersonRole(g,id);
  var tex=new THREE.CanvasTexture(c);
  tex.magFilter=THREE.NearestFilter;      /* pixel nítido, como la fauna */
  tex.minFilter=THREE.NearestFilter;
  tex.generateMipmaps=false;
  tex.encoding=THREE.sRGBEncoding;
  _peopleTexCache[key]=tex;
  return tex;
}
/* Miniatura compuesta: rasgos + cuerpo + oficio, en color. */
function pixelPersonCanvas(roleId,formId,scale,overlay){
  var form=peoplePixelFormInfo(formId||"humanoide");
  var c=document.createElement("canvas");
  c.width=PEOPLE_PIXEL_W; c.height=PEOPLE_PIXEL_H;
  c.style.width=(PEOPLE_PIXEL_W*(scale||2))+"px";
  c.style.height=(PEOPLE_PIXEL_H*(scale||2))+"px";
  c.style.imageRendering="pixelated";
  c.setAttribute("aria-hidden","true");
  var g=c.getContext("2d");
  var fake={traits:{form:form.id,
    crest:form.id==="reptiliano"||form.id==="cristalino"?0.9:0,
    tail:form.id==="reptiliano"||form.id==="acuatico"?0.9:0,
    ears:form.id==="alienigena"?0.9:0,
    wings:form.id==="aviar"||form.id==="insectoide"}};
  personPixelTraitKinds(fake).forEach(function(kind){
    drawPixelPersonTrait(g,kind,
      peoplePalette(kind==="humanoide"?form.hair:form.accent));
  });
  drawPixelPersonBase(g,form.id,peoplePalette(form.skin));
  drawPixelPersonRole(g,roleId||"habitante");
  if(overlay) drawPixelPersonOverlay(g,overlay);
  return c;
}

/* ---------- Catálogo en Evolución: formas y oficios vivos ---------- */
function renderPeoplePixelPanel(){
  var box=document.getElementById("personasPixel");
  if(!box) return;
  var counts=Object.create(null),total=0; /* «constructor» es un oficio */
  humans.forEach(function(hu){
    var role=personPixelRole(hu);
    counts[role]=(counts[role]||0)+1; total++;
  });
  var currentForm=(typeof guideState!=="undefined"&&guideState.custom&&
    guideState.custom.applied)?guideState.custom.form:null;
  var html="<h3>Personas y criaturas pixel</h3>"+
    "<p class=\"senda-sub\">Como la fauna, cada ser se dibuja en pixel: su forma de "+
    "criatura pone orejas, cresta, alas, cola o antenas, y su oficio se reconoce por el "+
    "sombrero, el uniforme y la herramienta. Busca al <strong>ladrón</strong> de antifaz "+
    "cerca del mercado, al <strong>médico</strong> de bata blanca y al <strong>bombero</strong> "+
    "de casco rojo entre las calles.</p>"+
    "<p class=\"people-subhead\">Formas de criatura del Taller</p>"+
    "<div class=\"people-grid\" id=\"peopleFormsGrid\"></div>"+
    "<p class=\"people-subhead\">Oficios"+(total?" · "+total+" seres vivos":"")+"</p>"+
    "<div class=\"people-grid\" id=\"peopleRolesGrid\"></div>";
  box.innerHTML=html;
  var formsGrid=document.getElementById("peopleFormsGrid");
  PEOPLE_PIXEL_FORMS.forEach(function(form){
    var card=document.createElement("div");
    card.className="people-card"+(form.id===currentForm?" alive":"");
    card.appendChild(pixelPersonCanvas("habitante",form.id,2));
    var body=document.createElement("div");
    body.innerHTML="<strong>"+form.label+"</strong>"+
      (form.id===currentForm?" <span class=\"fauna-n\">tu especie</span>":"")+
      "<small>"+form.desc+"</small>";
    card.appendChild(body);
    formsGrid.appendChild(card);
  });
  var rolesGrid=document.getElementById("peopleRolesGrid");
  PEOPLE_PIXEL_ROLES.forEach(function(role){
    var n=counts[role.id]||0;
    var card=document.createElement("div");
    card.className="people-card"+(n?" alive":"");
    card.appendChild(pixelPersonCanvas(role.id,
      currentForm||"humanoide",2));
    var body=document.createElement("div");
    body.innerHTML="<strong>"+role.label+"</strong>"+
      (n?" <span class=\"fauna-n\">×"+n+"</span>":"")+
      "<small>"+role.desc+"</small>";
    card.appendChild(body);
    rolesGrid.appendChild(card);
  });
}
var _peoplePanelTimer=setInterval(function(){
  var box=document.getElementById("personasPixel");
  if(box&&box.getClientRects().length>0&&!box.closest("[hidden]"))
    renderPeoplePixelPanel();
},8000);
setTimeout(renderPeoplePixelPanel,1600);
