/* ============ ፋሲል ግቢ ጉባኤ ============ */
var $=function(s,r){return (r||document).querySelector(s)};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function fmtDate(ts){try{return new Date(ts).toLocaleDateString("am-ET",{year:"numeric",month:"long",day:"numeric"})}catch(e){return new Date(ts).toLocaleDateString()}}
function toast(msg){var t=document.createElement("div");t.className="toast";t.textContent=msg;$("#toast-root").appendChild(t);setTimeout(function(){t.remove()},3400)}
function lsGet(k){try{var v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function lsDel(k){try{localStorage.removeItem(k)}catch(e){}}

var SEED={
  v:1,
  news:[{id:"welcome",title:"እንኳን ወደ ፋሲል ግቢ ጉባኤ በደህና መጡ",body:"እንኳን ደህና መጡ! ይህ የፋሲል ግቢ ጉባኤ መተግበሪያ ነው።\n\nእዚህ ማስታወቂያዎችን፣ ፋይሎችን እና የመዝሙር ግጥሞችን ያገኛሉ።\n\n(ይህ የመጀመሪያ ጽሑፍ ነው — አስተዳዳሪው ከአስተዳዳሪ ገጽ መቀየር ወይም መሰረዝ ይችላል።)",image:"",date:Date.now()}],
  announcements:[],
  files:[],
  lyricsExtra:[],
  userAdmin:{},
  about:{title:"ስለ ፋሲል ግቢ ጉባኤ",body:""},
  updatedAt:0
};
var state={
  session:lsGet("fasil-session"),       /* {idToken,refreshToken,uid,email,name,expiresAt} */
  admin:!!lsGet("fasil-admin"),
  content:lsGet("fasil-content-cache")||JSON.parse(JSON.stringify(SEED)),
  view:"home", authTab:"signin", sync:"off", users:null
};
if(!state.session) state.admin=false;
/* A stale admin flag on a normal user's session must never show
   admin signs or access: admin only with the admin account itself. */
if(state.session&&String(state.session.email||"").toLowerCase()!=="admin@fasil-gbi-gubae.app"){state.admin=false;lsDel("fasil-admin")}
/* Drop any pre-Firebase-only local session/account left on this
   device by an older build: access is Firebase Auth only now. */
if(state.session&&!state.session.idToken){state.session=null;state.admin=false;lsDel("fasil-session");lsDel("fasil-admin")}
lsDel("fasil-local-users");lsDel("fasil-local-dirty");
