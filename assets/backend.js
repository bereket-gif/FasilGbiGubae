/* ---------- backend config ---------- */
var FB_API_KEY="AIzaSyDznyeIrFs5gqvtOx8uDR0qQBKJjhkUdgo";
var FB_PROJECT="study-app-a9146";

/* ---------- network helper: timeout + automatic retries ----------
   A single dropped packet on mobile data used to fail sign-in with a
   false "no internet" message. Every request now retries a few times
   before giving up, and a hung request times out instead of spinning. */
function delay(ms){return new Promise(function(res){setTimeout(res,ms)})}
function fetchRetry(url,opts,tries){
  tries=tries||3;
  function attempt(n){
    var o=Object.assign({},opts||{}),timer=null;
    try{
      var ctrl=new AbortController();
      o.signal=ctrl.signal;
      timer=setTimeout(function(){ctrl.abort()},15000);
    }catch(e){}
    return fetch(url,o).then(function(r){
      if(timer)clearTimeout(timer);
      return r;
    },function(err){
      if(timer)clearTimeout(timer);
      if(n>=tries)throw err;
      return delay(n===1?800:1800).then(function(){return attempt(n+1)});
    });
  }
  return attempt(1);
}
function netErrorMsg(err){
  /* Honest, friendly message only — never the raw browser error. */
  return navigator.onLine===false
    ? "ኢንተርኔት የለም። ግንኙነትዎን አብርተው እንደገና ይሞክሩ።"
    : "ወደ ሰርቨሩ መገናኘት አልተቻለም። ኢንተርኔትዎን ፈትሹ እና እንደገና ይሞክሩ።";
}

/* ---------- Firebase Auth (REST) ----------
   One authCall = one request, fetch first, XMLHttpRequest as a second
   transport if fetch itself is rejected (some in-app/preview browsers
   block one path but not the other). Retrying is the caller's job,
   because sign-up is NOT safe to blindly retry: if the first request
   created the account but its response was lost, a retry only earns
   EMAIL_EXISTS. The sign-up flow recovers by signing in instead. */
function authCall(endpoint,payload){
  var url="https://identitytoolkit.googleapis.com/v1/accounts:"+endpoint+"?key="+encodeURIComponent(FB_API_KEY);
  var body=JSON.stringify(payload);
  function parse(status,text){
    var d;try{d=JSON.parse(text)}catch(e){throw new Error("bad-response "+status)}
    return{ok:status>=200&&status<300,data:d};
  }
  function viaFetch(){
    var o={method:"POST",mode:"cors",credentials:"omit",cache:"no-store",
      headers:{"content-type":"application/json"},body:body},timer=null;
    try{
      var ctrl=new AbortController();o.signal=ctrl.signal;
      timer=setTimeout(function(){ctrl.abort()},15000);
    }catch(e){}
    return fetch(url,o).then(function(r){
      if(timer)clearTimeout(timer);
      return r.text().then(function(t){return parse(r.status,t)});
    },function(err){if(timer)clearTimeout(timer);throw err});
  }
  function viaXhr(){
    return new Promise(function(resolve,reject){
      var x=new XMLHttpRequest();
      x.open("POST",url,true);
      x.setRequestHeader("content-type","application/json");
      x.timeout=15000;
      x.onload=function(){try{resolve(parse(x.status,x.responseText))}catch(e){reject(e)}};
      x.onerror=function(){reject(new Error("xhr network error"))};
      x.ontimeout=function(){reject(new Error("xhr timeout"))};
      x.send(body);
    });
  }
  return viaFetch().catch(function(fetchErr){
    return viaXhr().catch(function(){throw fetchErr});
  });
}
/* Retry only idempotent calls (sign-in, password reset, admin sign-in). */
function authWithRetry(endpoint,payload,tries){
  tries=tries||3;
  function attempt(n){
    return authCall(endpoint,payload).catch(function(err){
      if(n>=tries)throw err;
      return delay(n===1?900:2000).then(function(){return attempt(n+1)});
    });
  }
  return attempt(1);
}
/* Content from cache/server must never crash the home screen: fill any
   missing piece from the seed shape before rendering. */
function normalizeContent(c){
  if(!c||typeof c!=="object")return JSON.parse(JSON.stringify(SEED));
  ["news","announcements","files","lyricsExtra"].forEach(function(k){
    if(!Array.isArray(c[k]))c[k]=[];
  });
  if(!c.about||typeof c.about!=="object")c.about=JSON.parse(JSON.stringify(SEED.about));
  if(typeof c.about.title!=="string")c.about.title=SEED.about.title;
  if(typeof c.about.body!=="string")c.about.body=SEED.about.body;
  /* The old placeholder About text was removed at the owner's order:
     strip it from cached/online content too, so it never reappears.
     A real admin-written About text does not carry both markers. */
  if(c.about.body.indexOf("እዚህ ይጻፋሉ")>-1&&c.about.body.indexOf("በማንኛውም ጊዜ መቀየር ይችላል")>-1)c.about.body="";
  if(!c.about.body.trim())c.about.body="";
  c.news=c.news.filter(function(n){return n&&typeof n==="object"});
  c.announcements=c.announcements.filter(function(a){return a&&typeof a==="object"});
  c.files=c.files.filter(function(f){return f&&typeof f==="object"});
  return c;
}
function authError(code){
  var m={
    EMAIL_EXISTS:"ይህ ኢሜይል አስቀድሞ ተመዝግቧል። ግባ የሚለውን ይጠቀሙ።",
    EMAIL_NOT_FOUND:"ይህ ኢሜይል አልተመዘገበም።",
    INVALID_PASSWORD:"የይለፍ ቃሉ ትክክል አይደለም።",
    INVALID_LOGIN_CREDENTIALS:"ኢሜይሉ ወይም የይለፍ ቃሉ ትክክል አይደለም።",
    INVALID_EMAIL:"ኢሜይሉ ትክክል አይደለም።",
    WEAK_PASSWORD:"የይለፍ ቃሉ ቢያንስ 6 ቁምፊ መሆን አለበት።",
    USER_DISABLED:"ይህ መለያ ተዘግቷል።",
    TOO_MANY_ATTEMPTS_TRY_LATER:"ብዙ ሙከራዎች ተደርገዋል። ትንሽ ቆይተው እንደገና ይሞክሩ።"
  };
  return m[code]||"ችግር ተፈጥሯል። እንደገና ይሞክሩ። ("+(code||"network")+")";
}
function saveSession(d,name){
  state.session={idToken:d.idToken,refreshToken:d.refreshToken,uid:d.localId,email:d.email,
    name:name||d.displayName||(state.session&&state.session.name)||"",
    expiresAt:Date.now()+(parseInt(d.expiresIn||"3600",10)*1000)};
  lsSet("fasil-session",state.session);
}
/* Accounts live in Firebase Auth and user records in Firestore, so
   sign-in and data sync device to device. There is no local-account
   fallback: if Firebase cannot be reached, auth fails honestly. */
function refreshSession(){
  var s=state.session; if(!s||!s.refreshToken) return Promise.resolve(!!s);
  if(s.expiresAt-Date.now()>120000) return Promise.resolve(true);
  return fetchRetry("https://securetoken.googleapis.com/v1/token?key="+encodeURIComponent(FB_API_KEY),
    {method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},
     body:"grant_type=refresh_token&refresh_token="+encodeURIComponent(s.refreshToken)},2)
    .then(function(r){return r.json()}).then(function(d){
      if(!d.id_token) return false;
      s.idToken=d.id_token; s.refreshToken=d.refresh_token||s.refreshToken;
      s.expiresAt=Date.now()+(parseInt(d.expires_in||"3600",10)*1000);
      lsSet("fasil-session",s); return true;
    }).catch(function(){return false});
}
/* ---------- Firestore (REST) — separate namespace for this app ---------- */
function fsUrl(path){return "https://firestore.googleapis.com/v1/projects/"+FB_PROJECT+"/databases/(default)/documents/"+path}
function fsFetch(path,opts){
  return refreshSession().then(function(){
    opts=opts||{}; opts.headers=Object.assign({"content-type":"application/json"},
      state.session?{authorization:"Bearer "+state.session.idToken}:{},opts.headers||{});
    return fetchRetry(fsUrl(path),opts,3);
  });
}
function docData(doc){
  var f=(doc&&doc.fields)||{};
  if(f.data&&f.data.stringValue){try{return JSON.parse(f.data.stringValue)}catch(e){}}
  return null;
}
function packDoc(obj){
  return {fields:{data:{stringValue:JSON.stringify(obj)},updatedAt:{integerValue:String(Date.now())}}};
}
var CONTENT_PATHS=["fasilGbiGubae/content","reduogAdmin/fasil-gbi-gubae"];
function loadContent(silent){
  if(!state.session||!state.session.idToken){state.sync="err";renderSync();return Promise.resolve(false)}
  var found=null, readable=false;
  var chain=Promise.resolve();
  CONTENT_PATHS.forEach(function(path){
    chain=chain.then(function(){
      return fsFetch(path).then(function(r){
        if(r.status===404){readable=true;return null}
        if(!r.ok) return null;
        readable=true;return r.json();
      }).then(function(doc){
        var c=docData(doc);
        if(c&&c.v&&(!found||(c.updatedAt||0)>(found.updatedAt||0))) found=c;
      }).catch(function(){});
    });
  });
  return chain.then(function(){
    if(state.admin&&!found){
      return fsFetch("users/"+state.session.uid).then(function(r){return r.ok?r.json():null})
        .then(function(doc){var d=docData(doc);if(d&&d.fasilContent)found=d.fasilContent}).catch(function(){});
    }
  }).then(function(){
    if(found){state.content=normalizeContent(found);lsSet("fasil-content-cache",state.content)}
    state.sync=readable?"on":"err";renderSync();
    if(!silent) render();
    checkAnnouncement();
    return readable;
  });
}
function saveContent(){
  state.content.updatedAt=Date.now();
  lsSet("fasil-content-cache",state.content);
  if(!state.session||!state.session.idToken){
    state.sync="err";renderSync();
    toast("ወደ ኦንላይን መላክ አልተሳካም — እንደገና ይግቡ።");
    return Promise.resolve(false);
  }
  var body=JSON.stringify(packDoc(state.content));
  function attempt(i){
    if(i>=CONTENT_PATHS.length){
      /* last resort: admin's own doc, so work is never lost */
      return fsFetch("users/"+state.session.uid,{method:"PATCH",
        body:JSON.stringify(packDoc({fasilContent:state.content}))})
        .then(function(r){return r.ok}).catch(function(){return false})
        .then(function(saved){state.published=false;return saved});
    }
    return fsFetch(CONTENT_PATHS[i],{method:"PATCH",body:body})
      .then(function(r){if(r.ok){state.published=true;return true}return attempt(i+1)})
      .catch(function(){return attempt(i+1)});
  }
  return attempt(0).then(function(saved){
    state.sync=saved?"on":"err";renderSync();
    if(saved&&!state.published)
      toast("⚠️ ተቀምጧል፣ ግን ለአባላት ገና አልደረሰም — የአስተዳዳሪ ገጹን ይመልከቱ።");
    if(!saved)toast("ወደ ኦንላይን መላክ አልተሳካም — ኢንተርኔትዎን ይፈትሹ።");
    return saved;
  });
}
function registerUser(name,retried){
  if(!state.session||state.admin||!state.session.idToken) return Promise.resolve(false);
  var prev=lsGet("fasil-registry")||{};
  var rec={uid:state.session.uid,name:name||state.session.name||prev.name||"",email:state.session.email,
    createdAt:prev.createdAt||Date.now(),lastSeen:Date.now(),seenAnn:prev.seenAnn||""};
  lsSet("fasil-registry",rec);
  /* Secondary bookkeeping only: a failure here must never block entry.
     Retry once in the background instead. */
  return fsFetch("fasilUsers/"+state.session.uid,{method:"PATCH",body:JSON.stringify(packDoc(rec))})
    .then(function(r){return r.ok})
    .catch(function(){return false})
    .then(function(ok){
      if(!ok&&!retried)setTimeout(function(){registerUser(name,true)},12000);
      return ok;
    });
}
function loadUsers(){
  if(!state.session||!state.session.idToken)return Promise.reject(new Error("not signed in"));
  return fsFetch("fasilUsers?pageSize=300").then(function(r){
    if(!r.ok) throw new Error("fs "+r.status); return r.json();
  }).then(function(d){
    state.users=(d.documents||[]).map(docData).filter(Boolean)
      .sort(function(a,b){return (b.lastSeen||0)-(a.lastSeen||0)});
    return state.users;
  });
}
