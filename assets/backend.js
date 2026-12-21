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
    : "ይቅርታ፣ አልተሳካም። እባክዎ እንደገና ይሞክሩ።";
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
  if(typeof c.driveClientId!=="string"||!c.driveClientId.trim())c.driveClientId=DRIVE_DEFAULT_CLIENT_ID;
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
  return m[code]||"ይቅርታ፣ አልተሳካም። እባክዎ እንደገና ይሞክሩ።";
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
var contentSaveInFlight=0;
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
    var changed=false;
    if(found){
      /* Never let a stale read wipe newer local content: a poll that
         started before the admin published can return after the save
         with the old doc, and replacing state.content with it made
         the just-added file vanish. Only a strictly newer server
         copy (or one while nothing is saving) may replace local. */
      var localAt=state.content.updatedAt||0, foundAt=found.updatedAt||0;
      var adminPanelOpen=state.admin&&typeof fullPageOpen!=="undefined"&&fullPageOpen;
      /* A server copy carrying an entry this device has never seen
         (a newly published file/ማስታወቂያ) is new even if the admin
         phone's clock made its updatedAt look older — apply it. A
         merely stale copy has no unseen ids, so it cannot wipe. */
      var hasUnseen=["files","news","announcements","lyricsExtra"].some(function(k){
        var seen={};(state.content[k]||[]).forEach(function(x){if(x&&x.id!=null)seen[String(x.id)]=1});
        return (found[k]||[]).some(function(x){return x&&x.id!=null&&!seen[String(x.id)]});
      });
      if((foundAt>localAt||hasUnseen)&&!adminPanelOpen){
        var next=normalizeContent(found);
        changed=JSON.stringify(next)!==JSON.stringify(state.content);
        state.content=next;lsSet("fasil-content-cache",state.content);
      }
    }
    state.sync=readable?"on":"err";renderSync();
    /* Live for members: when a poll actually brings new content
       (e.g. a file the admin just published) re-render at once,
       even on a silent poll — unless a full-screen page is open. */
    if(changed&&typeof fullPageOpen!=="undefined"&&fullPageOpen)state.contentDirty=true;
    if(!silent||(changed&&!(typeof fullPageOpen!=="undefined"&&fullPageOpen))) render();
    checkAnnouncement();
    return readable;
  });
}
/* Read the published docs back and confirm a file entry is really
   there for members, so "published" is never claimed on a save that
   landed only in local cache. Resolves true/false, or null when the
   read-back itself could not be done. */
function verifyPublishedFile(id){
  var newest=null,readable=false,chain=Promise.resolve();
  CONTENT_PATHS.forEach(function(path){
    chain=chain.then(function(){
      return fsFetch(path).then(function(r){
        if(!r.ok)return null;readable=true;return r.json();
      }).then(function(doc){
        var c=docData(doc);
        if(c&&c.v&&(!newest||(c.updatedAt||0)>(newest.updatedAt||0)))newest=c;
      }).catch(function(){});
    });
  });
  return chain.then(function(){
    if(!readable||!newest)return null;
    return (newest.files||[]).some(function(f){return f&&String(f.id)===String(id)});
  });
}
function saveContent(){
  state.content.updatedAt=Date.now();
  lsSet("fasil-content-cache",state.content);
  if(!state.session||!state.session.idToken){
    state.sync="err";renderSync();
    toast("ይቅርታ፣ አልተሳካም። እባክዎ እንደገና ይሞክሩ።");
    return Promise.resolve(false);
  }
  var body=JSON.stringify(packDoc(state.content));
  contentSaveInFlight++;
  /* Write BOTH published docs, not just the first that accepts:
     members read whichever their rules allow and take the newest,
     so a file written to only one doc could stay invisible to a
     member who can only read the other. */
  var chain=Promise.resolve(),anyPublished=false;
  CONTENT_PATHS.forEach(function(path){
    chain=chain.then(function(){
      return fsFetch(path,{method:"PATCH",body:body})
        .then(function(r){if(r.ok)anyPublished=true})
        .catch(function(){});
    });
  });
  return chain.then(function(){
    if(anyPublished){state.published=true;return true}
    /* last resort: admin's own doc, so work is never lost */
    return fsFetch("users/"+state.session.uid,{method:"PATCH",
      body:JSON.stringify(packDoc({fasilContent:state.content}))})
      .then(function(r){return r.ok}).catch(function(){return false})
      .then(function(saved){state.published=false;return saved});
  }).then(function(saved){
    contentSaveInFlight--;
    state.sync=saved?"on":"err";renderSync();
    if(saved&&!state.published)
      toast("⚠️ ተቀምጧል፣ ግን ለአባላት ገና አልደረሰም። እባክዎ እንደገና ይሞክሩ።");
    if(!saved)toast("ይቅርታ፣ አልተሳካም። እባክዎ እንደገና ይሞክሩ።");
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
/* ---------- direct file upload: bytes saved in Firestore docs ----------
   When the admin picks a file from phone/computer, the file itself
   is saved directly into Firestore — split into chunk docs in the
   same fasilGbiGubae collection (so the existing rule already
   covers them: members read, only the admin writes). The content
   doc carries only the file's name/size/chunk count, so it stays
   small and syncs to every member as before; a member opening the
   file downloads its chunk docs and reassembles it full-screen.
   One Firestore doc holds at most ~1 MiB, so each chunk keeps
   600,000 base64 characters (~450 KB of file) — safely under the
   limit even wrapped in JSON. Legacy only: new admin uploads go
   straight to Google Drive (see below), never by link/URL. */
var FILE_MAX_BYTES=10*1024*1024;
var FILE_CHUNK_B64=600000;
function fileChunkPath(id,i){return "fasilGbiGubae/file-"+id+"-"+i}
function splitBase64(b64){
  var out=[];
  for(var i=0;i<b64.length;i+=FILE_CHUNK_B64)out.push(b64.slice(i,i+FILE_CHUNK_B64));
  return out.length?out:[""];
}
/* Uploads chunks one by one (gentle on mobile data, and progress is
   exact). Re-running with the same id overwrites the same docs, so
   a retry after a dropped connection is always safe. */
function uploadFileChunks(id,b64,onProgress){
  var chunks=splitBase64(b64),total=chunks.length;
  function step(i){
    if(onProgress)onProgress(i,total);
    if(i>=total)return Promise.resolve(total);
    return fsFetch(fileChunkPath(id,i),{method:"PATCH",
      body:JSON.stringify(packDoc({v:1,fileId:id,index:i,total:total,data:chunks[i]}))})
      .then(function(r){
        if(!r.ok)throw new Error("chunk "+r.status);
        return step(i+1);
      });
  }
  return step(0);
}
/* Downloads a stored file's chunks (a few at a time) and returns
   the reassembled base64. */
function downloadFileChunks(f,onProgress){
  var total=f.chunks||0;
  if(!total)return Promise.reject(new Error("no chunks"));
  var parts=new Array(total),done=0,next=0;
  function worker(){
    if(next>=total)return Promise.resolve();
    var i=next++;
    return fsFetch(fileChunkPath(f.id,i)).then(function(r){
      if(!r.ok)throw new Error("chunk "+r.status);
      return r.json();
    }).then(function(doc){
      var d=docData(doc);
      if(!d||typeof d.data!=="string")throw new Error("bad chunk");
      parts[i]=d.data;done++;
      if(onProgress)onProgress(done,total);
      return worker();
    });
  }
  var workers=[];
  for(var w=0;w<Math.min(4,total);w++)workers.push(worker());
  return Promise.all(workers).then(function(){return parts.join("")});
}
/* Best-effort cleanup when the admin deletes an uploaded file. */
function deleteFileChunks(f){
  var total=(f&&f.chunks)||0,chain=Promise.resolve();
  for(var i=0;i<total;i++)(function(i){
    chain=chain.then(function(){
      return fsFetch(fileChunkPath(f.id,i),{method:"DELETE"}).catch(function(){});
    });
  })(i);
  return chain;
}
/* ---------- Google Drive upload (the main way files are added) ----------
   The admin picks a file on phone/computer; it uploads straight to
   the admin's Google Drive, is shared "anyone with the link can
   view", and only its Drive link + name/size are saved in the
   Firebase content doc — so it syncs to every member, who opens it
   full-screen through Drive's preview. The one-time Google
   setup is DONE: the OAuth Client ID below is embedded as the
   default, so the admin never pastes anything. It was created
   for origin https://bereket-gif.github.io; the admin signs
   in with the folder owner's Google account when uploading.
   The Client ID is a public
   identifier, not a secret. Every upload lands in the ጉባኤ's
   Drive folder below. Saving into a folder the app did not create
   needs the full Drive scope (drive.file cannot write into a
   pre-existing folder), so only the admin ever signs in, with the
   Google account that owns that folder. */
var DRIVE_MAX_BYTES=100*1024*1024;
var DRIVE_FOLDER_ID="1TAn977rQFmGojAAmF5O9yz9M3wEe7n8L";
var DRIVE_DEFAULT_CLIENT_ID="948251269853-jrqts3snveu6hegbrccmcmi5fpvnp1mv.apps.googleusercontent.com";
/* Embedded default wins unless a different ID was saved in the
   content doc; either way the admin never has to paste one. */
function driveClientId(){
  var stored=(state.content&&state.content.driveClientId||"").trim();
  return stored||DRIVE_DEFAULT_CLIENT_ID;
}
var DRIVE_SCOPE="https://www.googleapis.com/auth/drive";
var driveToken="",driveTokenExp=0,gisPromise=null;
function loadGis(){
  if(window.google&&google.accounts&&google.accounts.oauth2)return Promise.resolve();
  if(gisPromise)return gisPromise;
  gisPromise=new Promise(function(resolve,reject){
    var s=document.createElement("script");
    s.src="https://accounts.google.com/gsi/client";
    s.async=true;
    s.onload=function(){resolve()};
    s.onerror=function(){gisPromise=null;reject(new Error("gis-load"))};
    document.head.appendChild(s);
  });
  return gisPromise;
}
function driveAccessToken(clientId){
  if(driveToken&&driveTokenExp-Date.now()>60000)return Promise.resolve(driveToken);
  return loadGis().then(function(){
    return new Promise(function(resolve,reject){
      var settled=false;
      var client=google.accounts.oauth2.initTokenClient({
        client_id:clientId,scope:DRIVE_SCOPE,
        callback:function(resp){
          if(settled)return;settled=true;
          if(resp&&resp.access_token){
            driveToken=resp.access_token;
            driveTokenExp=Date.now()+(parseInt(resp.expires_in||"3600",10)*1000);
            resolve(driveToken);
          }else reject(new Error((resp&&resp.error)||"oauth"));
        },
        error_callback:function(err){
          if(settled)return;settled=true;
          reject(new Error((err&&err.type)||"oauth-closed"));
        }
      });
      client.requestAccessToken({prompt:""});
    });
  });
}
function driveFetch(token,url,opts){
  opts=opts||{};
  opts.headers=Object.assign({authorization:"Bearer "+token},opts.headers||{});
  return fetch(url,opts);
}
/* One resumable-upload chunk via XHR, so upload progress is real. */
function drivePutChunk(sessionUrl,file,start,end,onBytes){
  return new Promise(function(resolve,reject){
    var x=new XMLHttpRequest();
    x.open("PUT",sessionUrl,true);
    x.setRequestHeader("Content-Range","bytes "+start+"-"+(end-1)+"/"+file.size);
    if(x.upload)x.upload.onprogress=function(e){
      if(e.lengthComputable&&onBytes)onBytes(start+e.loaded);
    };
    x.onload=function(){
      if(x.status===308){resolve({done:false});return}
      if(x.status>=200&&x.status<300){
        var d=null;try{d=JSON.parse(x.responseText)}catch(e){}
        resolve({done:true,file:d});return;
      }
      reject(new Error("drive-upload "+x.status));
    };
    x.onerror=function(){reject(new Error("drive-network"))};
    x.ontimeout=function(){reject(new Error("drive-timeout"))};
    x.timeout=180000;
    x.send(file.slice(start,end));
  });
}
/* Uploads the file to Drive in 8 MiB resumable chunks, shares it
   anyone-with-link view-only, and returns its links. onProgress
   receives (bytesSent,totalBytes). */
function driveUploadFile(file,clientId,onProgress){
  var token="";
  return driveAccessToken(clientId).then(function(t){
    token=t;
    return driveFetch(token,
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink,webContentLink",
      {method:"POST",
       headers:{"content-type":"application/json",
         "x-upload-content-type":file.type||"application/octet-stream",
         "x-upload-content-length":String(file.size)},
       body:JSON.stringify({name:file.name,mimeType:file.type||"application/octet-stream",
         parents:[DRIVE_FOLDER_ID]})});
  }).then(function(r){
    if(!r.ok)throw new Error("drive-session "+r.status);
    var session=r.headers.get("location")||r.headers.get("Location");
    if(!session)throw new Error("drive-session-nolocation");
    var CHUNK=8*1024*1024,start=0;
    function step(){
      var end=Math.min(start+CHUNK,file.size);
      return drivePutChunk(session,file,start,end,function(sent){
        if(onProgress)onProgress(Math.min(sent,file.size),file.size);
      }).then(function(res){
        if(onProgress)onProgress(end,file.size);
        if(res.done)return res.file;
        start=end;
        if(start>=file.size)throw new Error("drive-upload-incomplete");
        return step();
      });
    }
    if(file.size===0){
      return drivePutChunk(session,file,0,0,null).then(function(res){return res.file});
    }
    return step();
  }).then(function(created){
    if(!created||!created.id)throw new Error("drive-nofile");
    var id=created.id;
    return driveFetch(token,"https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"/permissions",
      {method:"POST",headers:{"content-type":"application/json"},
       body:JSON.stringify({role:"reader",type:"anyone"})})
      .then(function(r){return r.ok})
      .catch(function(){return false})
      .then(function(shared){
        return driveFetch(token,"https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+
          "?fields=id,name,webViewLink,webContentLink,size,mimeType")
          .then(function(r){return r.ok?r.json():created})
          .catch(function(){return created})
          .then(function(meta){
            return {id:id,shared:shared,
              webViewLink:meta.webViewLink||created.webViewLink||("https://drive.google.com/file/d/"+id+"/view"),
              webContentLink:meta.webContentLink||created.webContentLink||""};
          });
      });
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
