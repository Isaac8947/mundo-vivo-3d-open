/* ============================================================
   mv-36 · Cuenta y progreso en la nube (Supabase)
   ------------------------------------------------------------
   Crear cuenta con correo + usuario único + contraseña,
   entrar, recuperar contraseña y autoguardado del progreso:
   cada minuto jugando, al cambiar de app/pestaña, al salir
   de la cuenta y al cerrar la página (intento final). Al
   entrar, tu universo vuelve tal como lo dejaste, con
   Historia, Solitario y Creativo aislados dentro de la
   misma instantánea que ya usa la partida descargable
   (makeSaveSnapshot / loadSaveText, mv-10). Nada se mezcla
   entre modos y nada de Creativo pasa a otro modo.

   Puesta en marcha (una sola vez, fuera del juego):
   1. GitHub: repositorio PRIVADO con este código (nadie
      recibe el código fuente; orden vigente de IML GAMES).
   2. Vercel: importar ese repo; el juego es estático
      (index.html + assets/), sin paso de compilación.
      Plantillas listas en assets/despliegue/ (vercel.json,
      .gitignore, .vercelignore y README-despliegue.md con
      el orden completo GitHub → Vercel → Supabase).
   3. Supabase: crear el proyecto, ejecutar
      assets/supabase/mundo-vivo-supabase.sql en el editor
      SQL (tablas profiles y game_saves con Row Level
      Security: cada jugador solo toca lo suyo), activar
      Auth → Email y poner la URL de Vercel como Site URL
      y en Redirect URLs.
   4. Rellenar MV_SUPABASE_CONFIG justo debajo con la URL
      del proyecto y su clave pública (anon / publishable).
      Esa clave es pública por diseño: la seguridad la dan
      las reglas RLS. La clave clave secreta NUNCA va aquí
      ni en GitHub: solo en variables secretas de Vercel si
      algún día hay servidor propio (pagos, simulación).

   Sin esa configuración el juego sigue como invitado y la
   pantalla de cuenta lo dice sin fingir: no se crean
   cuentas locales ni se guardan contraseñas en el equipo.
   Las contraseñas las custodia Supabase Auth, nunca el
   juego. Esto guarda tu progreso; el servidor que simula
   el universo con el teléfono apagado sigue siendo la
   fase siguiente, no se simula aquí.
   ============================================================ */
window.MV_SUPABASE_CONFIG=window.MV_SUPABASE_CONFIG||{
  url:"",        /* p. ej. "https://TU-PROYECTO.supabase.co" */
  anonKey:"",    /* clave pública anon/publishable del proyecto */
  redirectUrl:"" /* opcional: URL pública del juego (Vercel) para
                    los correos de confirmación/recuperación;
                    vacío = manda la Site URL de Supabase */
};
(function(){
"use strict";
var CFG=window.MV_SUPABASE_CONFIG||{};
var configured=!!(CFG.url&&/^https:\/\//.test(CFG.url)&&
  CFG.anonKey&&String(CFG.anonKey).length>20&&
  window.supabase&&window.supabase.createClient);
var client=null,user=null,profile=null,accessToken=null;
var lastCloudSaveAt=0,lastSavedHash="",saving=false,busy=false;
var mode="signin",recovery=false,loadCheckedFor=null,signInWorkFor=null;

function el(id){ return document.getElementById(id); }
function say(msg,isError){
  var m=el("accountMsg");
  if(m){ m.textContent=msg||"";
    m.classList.toggle("error",!!isError); }
}
function timeText(ts){
  return new Date(ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
}
function usernameOf(){
  if(profile&&profile.username) return profile.username;
  if(user&&user.user_metadata&&user.user_metadata.username)
    return user.user_metadata.username;
  return "";
}
function statusText(){
  if(!configured)
    return "Juegas como invitado. La nube aún no está conectada, así que todavía no hay cuenta ni guardado en la nube: descarga tu partida en Opciones para continuarla después.";
  if(!user)
    return "Juegas como invitado en este dispositivo. Crea tu cuenta o entra para que tu progreso se guarde solo en la nube, cada minuto y al salir.";
  var who=usernameOf()||user.email||"tu cuenta";
  if(saving) return "Guardando tu progreso en la nube…";
  if(lastCloudSaveAt)
    return "Sesión de "+who+": progreso guardado en la nube a las "+
      timeText(lastCloudSaveAt)+". Se sigue guardando solo cada minuto y al salir.";
  return "Sesión de "+who+": tu progreso se guardará solo en la nube cada minuto y al salir.";
}
function render(){
  var label=el("overlayAccountLabel");
  if(label) label.textContent=user?(usernameOf()||"Mi cuenta"):"Invitado";
  var btn=el("overlayAccountBtn");
  if(btn) btn.setAttribute("aria-label",user?
    "Mi cuenta: "+(usernameOf()||user.email||""):"Cuenta: entrar o crear cuenta");
  var st=el("accountStatusSettings");
  if(st) st.textContent=statusText();
  var openBtn=el("openAccountBtn");
  if(openBtn) openBtn.textContent=user?"Mi cuenta":
    (configured?"Entrar o crear cuenta":"Invitado · descargar partida");
  var pending=el("accountPendingNote");
  if(pending) pending.hidden=configured;
  /* Sin nube conectada no se ofrece crear cuenta: solo el
     estado de invitado y descargar la partida. */
  var intro=el("accountIntro");
  if(intro) intro.hidden=!configured;
  var guest=el("accountGuest");
  if(guest) guest.hidden=configured||!!user;
  var out=el("accountSignedOut"),inn=el("accountSignedIn"),
      rec=el("accountRecovery");
  if(out) out.hidden=!configured||!!user||recovery;
  if(inn) inn.hidden=!user||recovery;
  if(rec) rec.hidden=!recovery;
  if(user){
    var who=el("accountWho");
    if(who) who.textContent=usernameOf()||"Tu cuenta";
    var mail=el("accountEmailShown");
    if(mail) mail.textContent=user.email||"";
    var cloud=el("accountCloudStatus");
    if(cloud) cloud.textContent=statusText();
  }
  ["accountUsername","accountEmail","accountPassword",
   "accountSubmit","accountForgot"].forEach(function(id){
    var f=el(id); if(f) f.disabled=!configured||busy;
  });
  if(typeof window.updateSaveStatus==="function"){
    try{ window.updateSaveStatus(); }catch(e){}
  }
}
function setMode(next){
  mode=next==="signup"?"signup":"signin";
  document.querySelectorAll("[data-account-tab]").forEach(function(b){
    var on=b.getAttribute("data-account-tab")===mode;
    b.setAttribute("aria-pressed",String(on));
    b.classList.toggle("on",on);
  });
  var wrap=el("accountUsernameWrap");
  if(wrap) wrap.hidden=mode!=="signup";
  var hint=el("accountUsernameHint");
  if(hint) hint.hidden=mode!=="signup";
  var submit=el("accountSubmit");
  if(submit) submit.textContent=mode==="signup"?"Crear mi cuenta":"Entrar";
  var forgot=el("accountForgot");
  if(forgot) forgot.hidden=mode!=="signin";
  var pw=el("accountPassword");
  if(pw) pw.setAttribute("autocomplete",
    mode==="signup"?"new-password":"current-password");
  say("");
}
function openAccount(){
  render();
  if(typeof window.openDialog==="function")
    window.openDialog(el("accountDialog"));
  setTimeout(function(){
    var f=user?el("accountSaveNowBtn"):
      (recovery?el("accountNewPassword"):el("accountEmail"));
    if(f&&configured) f.focus();
  },90);
}
function friendlyError(err){
  var m=String((err&&err.message)||err||"").toLowerCase();
  if(m.indexOf("invalid login")>=0)
    return "Correo o contraseña incorrectos. Revisa y vuelve a entrar.";
  if(m.indexOf("already registered")>=0||m.indexOf("already been registered")>=0)
    return "Ese correo ya tiene cuenta. Entra con tu contraseña o recupérala.";
  if(m.indexOf("email not confirmed")>=0)
    return "Tu correo aún no está confirmado: abre el enlace que te enviamos y luego entra.";
  if(m.indexOf("password")>=0&&(m.indexOf("least")>=0||m.indexOf("weak")>=0||m.indexOf("short")>=0))
    return "La contraseña es demasiado corta: usa al menos 8 caracteres.";
  if(m.indexOf("rate limit")>=0||m.indexOf("too many")>=0)
    return "Demasiados intentos seguidos: espera un minuto y vuelve a probar.";
  if(m.indexOf("duplicate")>=0||m.indexOf("unique")>=0)
    return "Ese usuario ya existe: elige otro nombre de usuario.";
  if(m.indexOf("failed to fetch")>=0||m.indexOf("network")>=0)
    return "Sin conexión con la nube ahora mismo. Tu mundo sigue en pantalla; vuelve a probar con internet.";
  if(m.indexOf("relation")>=0||m.indexOf("does not exist")>=0||m.indexOf("schema cache")>=0)
    return "La base de datos aún no está lista: falta ejecutar el SQL de Supabase (assets/supabase/mundo-vivo-supabase.sql).";
  return "Algo falló con tu cuenta. Vuelve a intentarlo en un momento.";
}
function validUsername(name){
  return /^[A-Za-z0-9_.-]{3,20}$/.test(name);
}

/* ---------- Perfil: usuario único ---------- */
function fetchProfile(){
  if(!client||!user) return Promise.resolve(null);
  return client.from("profiles").select("id,username")
    .eq("id",user.id).maybeSingle()
    .then(function(res){
      if(res.error) throw res.error;
      profile=res.data||null;
      return profile;
    });
}
function ensureProfile(){
  return fetchProfile().then(function(p){
    if(p||!user) return p;
    var name=(user.user_metadata&&user.user_metadata.username)||"";
    if(!validUsername(name)){
      name=String(user.email||"exiliado").split("@")[0]
        .replace(/[^A-Za-z0-9_.-]/g,"").slice(0,20);
      if(name.length<3) name="exiliado";
    }
    return client.from("profiles")
      .insert({id:user.id,username:name})
      .select("id,username").single()
      .then(function(res){
        if(res.error) throw res.error;
        profile=res.data;
        return profile;
      });
  });
}

/* ---------- Instantánea y autoguardado ---------- */
function buildPayload(){
  if(typeof window.makeSaveSnapshot!=="function") return null;
  var snapshot=window.makeSaveSnapshot();
  if(!snapshot) return null;
  var payload;
  try{ payload=JSON.parse(snapshot); }catch(e){ return null; }
  var modes={};
  if(typeof modeSaves!=="undefined"&&modeSaves){
    Object.keys(modeSaves).forEach(function(k){ modes[k]=modeSaves[k]; });
  }
  if(typeof gameMode!=="undefined") modes[gameMode]=snapshot;
  payload.modeSaves=modes;
  if(usernameOf()) payload.accountUsername=usernameOf();
  return payload;
}
function payloadHash(payload){
  var copy={};
  Object.keys(payload).forEach(function(k){
    if(k!=="savedAt") copy[k]=payload[k];
  });
  var text=JSON.stringify(copy),h=0;
  for(var i=0;i<text.length;i++){
    h=((h<<5)-h+text.charCodeAt(i))|0;
  }
  return text.length+":"+h;
}
function cloudSave(reason,force){
  if(!configured||!client||!user) return Promise.resolve(false);
  if(typeof started!=="undefined"&&!started&&
     (typeof SYS==="undefined"||!SYS))
    return Promise.resolve(false);
  var payload=buildPayload();
  if(!payload) return Promise.resolve(false);
  var hash=payloadHash(payload);
  if(!force&&hash===lastSavedHash) return Promise.resolve(true);
  if(saving) return Promise.resolve(false);
  saving=true; render();
  return client.from("game_saves").upsert({
      user_id:user.id,save_data:payload,
      updated_at:new Date().toISOString()
    },{onConflict:"user_id"})
    .then(function(res){
      saving=false;
      if(res.error) throw res.error;
      lastSavedHash=hash; lastCloudSaveAt=Date.now();
      render();
      if(reason==="manual"&&typeof window.toast==="function")
        window.toast("Progreso guardado en tu cuenta");
      return true;
    })
    .catch(function(err){
      saving=false; render();
      if((reason==="manual"||reason==="signout")&&
         typeof window.toast==="function")
        window.toast(friendlyError(err));
      return false;
    });
}
/* Último intento al cerrar: fetch con keepalive. El navegador
   limita ese envío a unos 64 KB, así que si la partida es
   mayor manda el autoguardado de cada minuto y el de al
   cambiar de app, que ya dejaron tu progreso en la nube. */
function cloudSaveOnExit(){
  if(!configured||!user||!accessToken) return;
  if(typeof started!=="undefined"&&!started&&
     (typeof SYS==="undefined"||!SYS)) return;
  var payload=buildPayload();
  if(!payload) return;
  var hash=payloadHash(payload);
  if(hash===lastSavedHash) return;
  var body=JSON.stringify({user_id:user.id,save_data:payload,
    updated_at:new Date().toISOString()});
  if(body.length>60000) return;
  try{
    fetch(String(CFG.url).replace(/\/+$/,"")+
      "/rest/v1/game_saves?on_conflict=user_id",{
      method:"POST",keepalive:true,
      headers:{
        "apikey":CFG.anonKey,
        "Authorization":"Bearer "+accessToken,
        "Content-Type":"application/json",
        "Prefer":"resolution=merge-duplicates,return=minimal"
      },
      body:body
    });
    lastSavedHash=hash; lastCloudSaveAt=Date.now();
  }catch(e){}
}
function loadCloudSave(manual){
  if(!configured||!client||!user) return Promise.resolve(false);
  return client.from("game_saves")
    .select("save_data,updated_at").eq("user_id",user.id)
    .maybeSingle()
    .then(function(res){
      if(res.error) throw res.error;
      var row=res.data;
      if(!row||!row.save_data){
        say("Tu cuenta aún no tiene progreso guardado: juega y se guardará solo.");
        if(typeof started!=="undefined"&&started)
          return cloudSave("manual",true);
        return false;
      }
      var apply=function(){
        try{
          window.loadSaveText(JSON.stringify(row.save_data));
          lastSavedHash=payloadHash(row.save_data);
          lastCloudSaveAt=row.updated_at?
            new Date(row.updated_at).getTime():Date.now();
          say("Progreso cargado: tu universo sigue donde lo dejaste.");
          render();
          if(typeof window.closeDialog==="function")
            window.closeDialog(el("accountDialog"));
        }catch(e){
          say("Tu progreso guardado no se pudo cargar. Descarga de respaldo sigue disponible en Opciones.",true);
        }
      };
      var localStarted=(typeof started!=="undefined"&&started)||
        (typeof SYS!=="undefined"&&!!SYS);
      if(localStarted&&(manual||loadCheckedFor!==user.id)&&
         typeof window.confirmAction==="function"){
        window.confirmAction("¿Cargar tu progreso de la nube?",
          "En pantalla hay un universo en curso y en tu cuenta hay otro guardado"+
          (row.updated_at?" del "+new Date(row.updated_at).toLocaleString():"")+
          ". Cargar el de la nube reemplaza el de pantalla; si no, el de pantalla se guardará en tu cuenta al seguir jugando.",
          apply);
        return true;
      }
      apply();
      return true;
    })
    .catch(function(err){ say(friendlyError(err),true); return false; });
}
function afterSignIn(){
  if(!user||signInWorkFor===user.id) return;
  signInWorkFor=user.id;
  var uid=user.id,firstCheck=loadCheckedFor!==uid;
  ensureProfile()
    .then(function(){ render(); return loadCloudSave(false); })
    .then(function(){ if(firstCheck) loadCheckedFor=uid; render(); })
    .catch(function(err){ say(friendlyError(err),true); render(); })
    .then(function(){ if(signInWorkFor===uid) signInWorkFor=null; });
}

/* ---------- Entrar / crear cuenta / salir ---------- */
function setBusy(on){
  busy=on;
  var submit=el("accountSubmit");
  if(submit) submit.textContent=on?"Un momento…":
    (mode==="signup"?"Crear mi cuenta":"Entrar");
  render();
}
function submitAccount(ev){
  ev.preventDefault();
  if(!configured){
    say("La nube aún no está conectada: falta crear el proyecto de Supabase y rellenar su configuración. Juegas como invitado mientras tanto.",true);
    return;
  }
  var email=String(el("accountEmail").value||"").trim();
  var password=String(el("accountPassword").value||"");
  var username=String(el("accountUsername").value||"").trim();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
    say("Escribe un correo válido, por ejemplo tu@correo.com.",true); return;
  }
  if(password.length<8){
    say("La contraseña necesita al menos 8 caracteres.",true); return;
  }
  if(mode==="signup"&&!validUsername(username)){
    say("El usuario debe tener de 3 a 20 caracteres: letras, números, punto, guion o guion bajo, sin espacios.",true);
    return;
  }
  setBusy(true); say("");
  var work;
  if(mode==="signup"){
    work=client.from("profiles").select("username")
      .eq("username_lower",username.toLowerCase()).maybeSingle()
      .then(function(res){
        if(res.error) throw res.error;
        if(res.data) throw new Error("duplicate username");
        var opts={data:{username:username}};
        if(CFG.redirectUrl) opts.emailRedirectTo=CFG.redirectUrl;
        return client.auth.signUp({email:email,password:password,options:opts});
      })
      .then(function(res){
        if(res.error) throw res.error;
        el("accountPassword").value="";
        if(res.data&&res.data.session&&res.data.user){
          user=res.data.user;
          accessToken=res.data.session.access_token;
          say("Cuenta creada. Bienvenido, "+username+". Tu progreso se guardará solo.");
          afterSignIn();
        }else{
          setMode("signin");
          say("Cuenta creada para "+username+". Revisa tu correo y confirma tu cuenta; luego entra aquí y tu progreso empezará a guardarse solo.");
        }
      });
  }else{
    work=client.auth.signInWithPassword({email:email,password:password})
      .then(function(res){
        if(res.error) throw res.error;
        el("accountPassword").value="";
        user=res.data.user;
        accessToken=res.data.session?res.data.session.access_token:null;
        say("Hola de nuevo. Cargando tu progreso…");
        afterSignIn();
      });
  }
  work.catch(function(err){ say(friendlyError(err),true); })
    .then(function(){ setBusy(false); render(); });
}
function forgotPassword(){
  if(!configured) return;
  var email=String(el("accountEmail").value||"").trim();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
    say("Escribe tu correo arriba y toca de nuevo «Olvidé mi contraseña».",true);
    return;
  }
  setBusy(true);
  var opts={};
  if(CFG.redirectUrl) opts.redirectTo=CFG.redirectUrl;
  client.auth.resetPasswordForEmail(email,opts)
    .then(function(res){
      if(res.error) throw res.error;
      say("Te enviamos un correo para crear una contraseña nueva. Abre el enlace y vuelve aquí.");
    })
    .catch(function(err){ say(friendlyError(err),true); })
    .then(function(){ setBusy(false); render(); });
}
function signOut(){
  if(!client||!user) return;
  setBusy(true);
  say("Guardando tu progreso antes de salir…");
  cloudSave("signout",true)
    .then(function(){ return client.auth.signOut(); })
    .then(function(){
      user=null; profile=null; accessToken=null;
      lastSavedHash=""; loadCheckedFor=null; recovery=false;
      say("Saliste de tu cuenta. Tu progreso quedó guardado y tu mundo sigue en pantalla como invitado.");
      if(typeof window.toast==="function")
        window.toast("Progreso guardado. Hasta pronto, exiliado");
    })
    .catch(function(err){ say(friendlyError(err),true); })
    .then(function(){ setBusy(false); render(); });
}
function submitRecovery(ev){
  ev.preventDefault();
  if(!client) return;
  var password=String(el("accountNewPassword").value||"");
  if(password.length<8){
    say("La contraseña nueva necesita al menos 8 caracteres.",true); return;
  }
  setBusy(true);
  client.auth.updateUser({password:password})
    .then(function(res){
      if(res.error) throw res.error;
      el("accountNewPassword").value="";
      recovery=false;
      say("Contraseña actualizada. Ya estás dentro de tu cuenta.");
      afterSignIn();
    })
    .catch(function(err){ say(friendlyError(err),true); })
    .then(function(){ setBusy(false); render(); });
}

/* ---------- Arranque ---------- */
function init(){
  document.querySelectorAll("[data-account-tab]").forEach(function(b){
    b.addEventListener("click",function(){
      setMode(b.getAttribute("data-account-tab")); vibrateSafe();
    });
  });
  var form=el("accountForm");
  if(form) form.addEventListener("submit",submitAccount);
  var recForm=el("accountRecoveryForm");
  if(recForm) recForm.addEventListener("submit",submitRecovery);
  var forgot=el("accountForgot");
  if(forgot) forgot.addEventListener("click",forgotPassword);
  var overlayBtn=el("overlayAccountBtn");
  if(overlayBtn) overlayBtn.addEventListener("click",function(){
    if(typeof window.ensureAudio==="function") window.ensureAudio();
    openAccount(); vibrateSafe();
  });
  var openBtn=el("openAccountBtn");
  if(openBtn) openBtn.addEventListener("click",function(){
    openAccount(); vibrateSafe();
  });
  var saveBtn=el("accountSaveNowBtn");
  if(saveBtn) saveBtn.addEventListener("click",function(){
    if(typeof started!=="undefined"&&!started&&
       (typeof SYS==="undefined"||!SYS)){
      say("Empieza tu mundo primero: en cuanto materialices, tu progreso se guardará solo.",true);
      return;
    }
    cloudSave("manual",true).then(function(ok){
      if(ok) say("Progreso guardado en tu cuenta a las "+timeText(Date.now())+".");
    });
  });
  var loadBtn=el("accountLoadBtn");
  if(loadBtn) loadBtn.addEventListener("click",function(){
    loadCloudSave(true);
  });
  var outBtn=el("accountSignOutBtn");
  if(outBtn) outBtn.addEventListener("click",signOut);
  var dlBtn=el("accountDownloadBtn");
  if(dlBtn) dlBtn.addEventListener("click",function(){
    var main=el("downloadSaveBtn");
    if(main) main.click();
  });

  setMode("signin");
  if(!configured){ render(); return; }
  client=window.supabase.createClient(CFG.url,CFG.anonKey);
  client.auth.onAuthStateChange(function(event,session){
    accessToken=session?session.access_token:null;
    if(event==="PASSWORD_RECOVERY"){
      user=session?session.user:null;
      recovery=true; render(); openAccount();
      say("Crea tu contraseña nueva para volver a entrar.");
      return;
    }
    if(event==="SIGNED_OUT"){
      user=null; profile=null; loadCheckedFor=null; render();
      return;
    }
    if(session&&session.user&&
       (!user||user.id!==session.user.id)){
      user=session.user; render(); afterSignIn();
    }else if(session&&session.user){
      user=session.user; render();
    }
  });
  client.auth.getSession().then(function(res){
    var session=res.data&&res.data.session;
    if(session&&session.user){
      user=session.user; accessToken=session.access_token;
      render(); afterSignIn();
    }else render();
  }).catch(function(){ render(); });

  /* Autoguardado: cada minuto, al esconder la app y al cerrar */
  setInterval(function(){ cloudSave("auto",false); },60*1000);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden) cloudSave("auto",false);
  });
  window.addEventListener("pagehide",cloudSaveOnExit);
}
function vibrateSafe(){
  if(typeof window.vibrate==="function") window.vibrate(8);
}
window.MVAccount={
  open:openAccount,
  saveNow:function(){ return cloudSave("manual",true); },
  isSignedIn:function(){ return !!user; },
  isConfigured:function(){ return configured; },
  statusText:statusText,
  username:usernameOf
};
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init);
else init();
})();
