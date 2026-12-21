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
  if(!c.userAdmin||typeof c.userAdmin!=="object"||Array.isArray(c.userAdmin))c.userAdmin={};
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
      var modChanged=foundAt>=localAt&&
        JSON.stringify(found.userAdmin||{})!==JSON.stringify(state.content.userAdmin||{});
      if((foundAt>localAt||hasUnseen||modChanged)&&!adminPanelOpen){
        var next=normalizeContent(found);
        changed=JSON.stringify(next)!==JSON.stringify(state.content);
        state.content=next;lsSet("fasil-content-cache",state.content);
      }
    }
    state.sync=readable?"on":"err";renderSync();
    /* Live for members: when a poll actually brings new content
       (e.g. a file the admin just published) re-render at once,
       even on a silent poll — but never as a page reload and never
       over what the member is doing. If a full-screen page is open,
       they are typing/searching, or audio/video is playing, the new
       content is held (contentDirty) and shown on the next 10-second
       poll once they are free, or when the full-screen page closes.
       An unchanged poll renders nothing, so there is no flicker. */
    var fullOpen=typeof fullPageOpen!=="undefined"&&fullPageOpen;
    var ae=document.activeElement;
    var busy=fullOpen||
      (ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))||
      Array.prototype.some.call(document.querySelectorAll("audio,video"),
        function(m){return !m.paused&&!m.ended});
    if(changed&&busy)state.contentDirty=true;
    if(enforceUserBlock())return false;
    if(!silent||((changed||state.contentDirty)&&!busy)){
      state.contentDirty=false;
      var scrollY=window.scrollY||0;
      render();
      if(silent&&scrollY)window.scrollTo(0,scrollY);
    }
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
  if(userBlockRec(state.session.uid)) return Promise.resolve(false);
  var prev=lsGet("fasil-registry")||{};
  var edited=userAdminRec(state.session.uid);
  var rec={uid:state.session.uid,name:(edited&&edited.name)||name||state.session.name||prev.name||"",email:state.session.email,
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
/* ---------- admin file upload (no sign-in prompt, ever) ----------
   The admin picks a file on phone/computer and it uploads through
   the upload proxy below, which stores it in the ጉባኤ's folder and
   returns its link. Only the link + name/size are saved in the
   content doc, so it syncs to every member. There is no account
   prompt on any device and no fallback prompt: if the upload
   fails, the admin just sees "try again".
   The request is a CORS simple request on purpose: POST with
   Content-Type text/plain and a JSON body, no custom headers, so
   the browser sends it directly with no preflight. */
var DRIVE_UPLOAD_PROXY_URL="https://script.google.com/macros/s/AKfycbyPXFMdGdkv8XvMsgS97-qRRmEhdWld2fJnlcv-jSa5NIo1Ziham5aI38em3lawY6-Y/exec";
var DRIVE_MAX_BYTES=100*1024*1024;
var DRIVE_FOLDER_ID="1TAn977rQFmGojAAmF5O9yz9M3wEe7n8L";
/* Any file type may be uploaded. Some phones report an empty or
   generic type for PDF/MP3/MP4 and friends, which would store the
   file as octet-stream and break preview/playback — so the real
   type is recovered from the file name whenever needed. */
var MIME_BY_EXT={
  pdf:"application/pdf",
  mp3:"audio/mpeg",m4a:"audio/mp4",wav:"audio/wav",ogg:"audio/ogg",
  oga:"audio/ogg",opus:"audio/opus",aac:"audio/aac",flac:"audio/flac",
  amr:"audio/amr",wma:"audio/x-ms-wma",aiff:"audio/aiff",mid:"audio/midi",
  midi:"audio/midi",
  mp4:"video/mp4",webm:"video/webm",mov:"video/quicktime",m4v:"video/mp4",
  mkv:"video/x-matroska",avi:"video/x-msvideo","3gp":"video/3gpp",
  mpg:"video/mpeg",mpeg:"video/mpeg",wmv:"video/x-ms-wmv",flv:"video/x-flv",
  png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",
  webp:"image/webp",bmp:"image/bmp",svg:"image/svg+xml",avif:"image/avif",
  heic:"image/heic",heif:"image/heif",tif:"image/tiff",tiff:"image/tiff",
  ico:"image/x-icon",
  txt:"text/plain",md:"text/markdown",csv:"text/csv",log:"text/plain",
  json:"application/json",xml:"application/xml",html:"text/html",htm:"text/html",
  doc:"application/msword",
  docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls:"application/vnd.ms-excel",
  xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt:"application/vnd.ms-powerpoint",
  pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt:"application/vnd.oasis.opendocument.text",
  ods:"application/vnd.oasis.opendocument.spreadsheet",
  odp:"application/vnd.oasis.opendocument.presentation",
  rtf:"application/rtf",epub:"application/epub+zip",
  zip:"application/zip",rar:"application/vnd.rar","7z":"application/x-7z-compressed",
  tar:"application/x-tar",gz:"application/gzip",bz2:"application/x-bzip2",
  xz:"application/x-xz",apk:"application/vnd.android.package-archive",
  exe:"application/octet-stream",dmg:"application/octet-stream",
  iso:"application/octet-stream",bin:"application/octet-stream"
};
function mimeForFileName(name){
  var m=String(name||"").match(/\.([a-z0-9]{1,10})$/i);
  return m?(MIME_BY_EXT[m[1].toLowerCase()]||""):"";
}
function bestFileMime(file){
  var t=String((file&&file.type)||"").toLowerCase();
  if(t&&t!=="application/octet-stream")return t;
  return mimeForFileName(file&&file.name)||t||"application/octet-stream";
}
function fileToBase64(file){
  return new Promise(function(resolve,reject){
    var r=new FileReader();
    r.onload=function(){
      var s=String(r.result||"");
      var i=s.indexOf(",");
      resolve(i>-1?s.slice(i+1):s);
    };
    r.onerror=function(){reject(new Error("read-file"))};
    r.readAsDataURL(file);
  });
}
/* POSTs {name,mimeType,base64} as text/plain JSON to the proxy and
   resolves {id,shared,webViewLink,webContentLink}. onProgress
   receives (bytesSent,totalBytes) in file bytes.
   CRITICAL: never attach an XMLHttpRequest upload-progress
   listener (x.upload.onprogress) here. A listener makes the
   browser treat the request as non-simple and send a CORS
   preflight first; the upload proxy does not answer preflights,
   so the browser blocks the POST before it is ever sent and
   every upload fails with "try again" — even a 69 KB PDF —
   while the same POST succeeds from curl and from fetch.
   Verified 2026-12-21 in a real browser against the live proxy:
   XHR with the listener fails 100%, XHR without it and fetch
   both succeed and return the file id. So the upload goes by
   fetch (XHR without any upload listener as a second transport),
   and progress is an estimate capped at 95% until the proxy
   confirms, then 100%. */
function parseProxyUpload(status,text){
  var d=null;try{d=JSON.parse(text)}catch(e){}
  var id=d&&(d.id||d.fileId||d.driveId||(d.file&&d.file.id));
  if(status>=200&&status<300&&d&&id&&d.ok!==false&&d.success!==false&&!d.error)
    return {id:id,shared:d.shared!==false,
      webViewLink:d.webViewLink||d.url||d.link||("https://drive.google.com/file/d/"+id+"/view"),
      webContentLink:d.webContentLink||d.downloadUrl||""};
  throw new Error("upload-proxy "+status);
}
function proxyUploadFile(file,onProgress){
  if(onProgress)onProgress(0,file.size);
  return fileToBase64(file).then(function(base64){
    var body=JSON.stringify({name:file.name,
      mimeType:bestFileMime(file),base64:base64});
    /* Estimated progress only (see above): eases toward 95% over
       a duration guessed from the file size, never claims done
       before the proxy answers. */
    var started=Date.now(),estMs=2000+file.size/150,ticker=null;
    if(onProgress)ticker=setInterval(function(){
      var pct=Math.min(95,Math.round(95*(1-Math.exp(-(Date.now()-started)/estMs))));
      onProgress(Math.round(file.size*pct/100),file.size);
    },400);
    function done(res){
      if(ticker)clearInterval(ticker);
      if(onProgress)onProgress(file.size,file.size);
      return res;
    }
    function failed(err){
      if(ticker)clearInterval(ticker);
      throw err;
    }
    function viaFetch(){
      var o={method:"POST",mode:"cors",credentials:"omit",cache:"no-store",
        redirect:"follow",
        headers:{"Content-Type":"text/plain;charset=utf-8"},body:body},timer=null;
      try{
        var ctrl=new AbortController();o.signal=ctrl.signal;
        timer=setTimeout(function(){ctrl.abort()},600000);
      }catch(e){}
      return fetch(DRIVE_UPLOAD_PROXY_URL,o).then(function(r){
        if(timer)clearTimeout(timer);
        return r.text().then(function(t){return parseProxyUpload(r.status,t)});
      },function(err){if(timer)clearTimeout(timer);throw err});
    }
    function viaXhr(){
      return new Promise(function(resolve,reject){
        var x=new XMLHttpRequest();
        x.open("POST",DRIVE_UPLOAD_PROXY_URL,true);
        x.setRequestHeader("Content-Type","text/plain;charset=utf-8");
        /* No x.upload listener — see the warning above. */
        x.onload=function(){
          try{resolve(parseProxyUpload(x.status,x.responseText))}
          catch(e){reject(e)}
        };
        x.onerror=function(){reject(new Error("upload-proxy-network"))};
        x.ontimeout=function(){reject(new Error("upload-proxy-timeout"))};
        x.timeout=600000;
        x.send(body);
      });
    }
    /* fetch first; if that transport is blocked on this browser,
       one retry over XHR. A retry can only duplicate the file in
       the folder if the first attempt reached the proxy but its
       answer could not be read — the published entry always
       points at the copy whose id was actually returned. */
    return viaFetch().catch(function(fetchErr){
      if(fetchErr&&/^upload-proxy \d+$/.test(String(fetchErr.message||"")))
        throw fetchErr; /* proxy answered and refused: retrying won't help */
      return viaXhr().catch(function(){throw fetchErr});
    }).then(done,failed);
  });
}
function driveUploadFile(file,onProgress){
  return proxyUploadFile(file,onProgress);
}
function loadUsers(){
  if(!state.session||!state.session.idToken)return Promise.reject(new Error("not signed in"));
  return fsFetch("fasilUsers?pageSize=300").then(function(r){
    if(!r.ok) throw new Error("fs "+r.status); return r.json();
  }).then(function(d){
    var byUid={};
    (d.documents||[]).map(docData).filter(Boolean).forEach(function(u){
      if(u.uid)byUid[String(u.uid)]=u;
    });
    Object.keys(state.content.userAdmin||{}).forEach(function(uid){
      if(!byUid[uid])byUid[uid]={uid:uid,name:"",email:"",lastSeen:0};
    });
    state.users=Object.keys(byUid).map(function(uid){
      return applyUserAdmin(byUid[uid]);
    }).filter(function(u){
      return String(u.email||"").toLowerCase()!=="admin@fasil-gbi-gubae.app";
    }).sort(function(a,b){return (b.lastSeen||0)-(a.lastSeen||0)});
    return state.users;
  });
}

/* ---------- admin user management (edit / delete / ban) ----------
   Moderation state lives in the published Firebase content doc
   (content.userAdmin, keyed by uid): the admin already writes that
   doc and every member already reads/syncs it, so a ban, delete or
   name edit reaches all devices through Firebase. The member's own
   fasilUsers record is also updated/deleted best-effort. A banned
   or deleted member is stopped at sign-in (before entering) and
   signed out by the sync poll if banned while using the app. */
function userAdminRec(uid){
  var m=(state.content&&state.content.userAdmin)||{};
  return (uid&&m[String(uid)])||null;
}
function userBlockRec(uid){
  var r=userAdminRec(uid);
  return (r&&(r.banned||r.deleted))?r:null;
}
function applyUserAdmin(u){
  var r=userAdminRec(u.uid)||{};
  var out=Object.assign({},u);
  if(r.name)out.name=r.name;
  out.banned=!!r.banned; out.deleted=!!r.deleted;
  return out;
}
function blockedMessage(rec){
  return rec&&rec.deleted
    ? "ይህ መለያ ተሰርዟል። መግባት አይችሉም።"
    : "ይህ መለያ ታግዷል። መግባት አይችሉም። ለዝርዝር አስተዳዳሪውን ያነጋግሩ።";
}
/* Sign a banned/deleted member out at once. Returns true if blocked. */
function enforceUserBlock(){
  if(state.admin||!state.session)return false;
  var rec=userBlockRec(state.session.uid);
  if(!rec)return false;
  signOut(blockedMessage(rec));
  return true;
}
/* Before entering after sign-in/sign-up: fetch the newest published
   moderation state from Firebase (no rendering yet) and report
   whether this account is banned/deleted. Unreachable Firebase
   never invents a ban — the sync poll enforces it once back online. */
function fetchUserBlock(){
  if(state.admin||!state.session||!state.session.idToken)
    return Promise.resolve(null);
  var found=null,chain=Promise.resolve();
  CONTENT_PATHS.forEach(function(path){
    chain=chain.then(function(){
      return fsFetch(path).then(function(r){
        return r.ok?r.json():null;
      }).then(function(doc){
        var c=docData(doc);
        if(c&&c.v&&(!found||(c.updatedAt||0)>=(found.updatedAt||0)))found=c;
      }).catch(function(){});
    });
  });
  return chain.then(function(){
    if(found&&(found.updatedAt||0)>=(state.content.updatedAt||0)){
      state.content.userAdmin=
        (found.userAdmin&&typeof found.userAdmin==="object")?found.userAdmin:{};
      lsSet("fasil-content-cache",state.content);
    }
    return userBlockRec(state.session.uid);
  });
}
/* Admin action: patch one user's moderation record, publish it to
   Firebase, and mirror it onto the user's registry record. Resolves
   true only when the publish really reached members. */
function saveUserAdmin(user,patch){
  if(!state.admin||!user||!user.uid)return Promise.resolve(false);
  var uid=String(user.uid);
  if(!state.content.userAdmin||typeof state.content.userAdmin!=="object")
    state.content.userAdmin={};
  var rec=Object.assign({},state.content.userAdmin[uid]||{},
    {name:patch.name||user.name||""},patch,{updatedAt:Date.now()});
  state.content.userAdmin[uid]=rec;
  var mirror;
  if(rec.deleted){
    mirror=fsFetch("fasilUsers/"+uid,{method:"DELETE"}).catch(function(){return null});
  }else{
    var reg={uid:uid,name:rec.name||user.name||"",email:user.email||"",
      createdAt:user.createdAt||Date.now(),lastSeen:user.lastSeen||0,
      seenAnn:user.seenAnn||"",banned:!!rec.banned};
    mirror=fsFetch("fasilUsers/"+uid,{method:"PATCH",
      body:JSON.stringify(packDoc(reg))}).catch(function(){return null});
  }
  return saveContent().then(function(){
    return mirror.then(function(){return !!state.published});
  });
}
