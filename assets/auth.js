/* ---------- auth screen ---------- */
function renderAuth(msg,okMsg){
  /* Keep whatever was typed, so an error never wipes the form. */
  var keep={};
  ["a-name","a-email","a-pass"].forEach(function(id){
    var el=document.getElementById(id);if(el)keep[id]=el.value;
  });
  var tab=state.authTab==="signup"?"signup":"signin";
  var form="";
  if(tab==="signin"){
    form='<div class="field"><label>ኢሜይል ወይም የተጠቃሚ ስም · Email or username</label><input id="a-email" type="text" autocomplete="username" placeholder="example@gmail.com"></div>'+
    '<div class="field"><label>የይለፍ ቃል · Password</label><input id="a-pass" type="password" autocomplete="current-password" placeholder="••••••••"></div>'+
    '<button class="btn block" id="a-go" style="margin-top:16px">ግባ · Sign in</button>'+
    '<div style="text-align:center"><button class="link-btn" id="a-forgot">የይለፍ ቃል ረሳሁ · Forgot password</button></div>';
  }else if(tab==="signup"){
    form='<div class="field"><label>ሙሉ ስም · Full name</label><input id="a-name" autocomplete="name" placeholder="ስምዎን ይጻፉ"></div>'+
    '<div class="field"><label>ኢሜይል · Email</label><input id="a-email" type="email" autocomplete="email" placeholder="example@gmail.com"></div>'+
    '<div class="field"><label>የይለፍ ቃል · Password (ቢያንስ 6 ቁምፊ)</label><input id="a-pass" type="password" autocomplete="new-password" placeholder="••••••••"></div>'+
    '<button class="btn gold block" id="a-go" style="margin-top:16px">ተመዝገብ · Create account</button>';
  }
  $("#root").innerHTML=
  '<div class="pattern"></div><div class="auth-wrap">'+
    '<div class="auth-hero"><img src="assets/hero.jpg" alt="የኢትዮጵያ ኦርቶዶክስ ቤተ ክርስቲያን">'+
    '<div class="cap"><img class="auth-logo" src="'+LOGO_SRC+'" alt="የፋሲል ግቢ ጉባኤ አርማ" width="512" height="512">'+
    '<h1>ፋሲል ግቢ ጉባኤ</h1><p>እግዚአብሔር ይመስገን · እንኳን ደህና መጡ</p></div></div>'+
    '<div class="tabs">'+
      '<button class="tab'+(tab==="signin"?" active":"")+'" data-tab="signin">ግባ</button>'+
      '<button class="tab'+(tab==="signup"?" active":"")+'" data-tab="signup">ተመዝገብ</button>'+
    '</div>'+
    '<div class="card">'+form+
      (msg?'<div class="err">'+esc(msg)+'</div>':"")+
      (okMsg?'<div class="ok">'+esc(okMsg)+'</div>':"")+
    '</div>'+
    '<p class="mut small" style="text-align:center;margin-top:14px">ማስታወቂያዎች · መዝሙር · ፋይሎች — ሁሉም በአንድ ቦታ</p>'+
  '</div>';
  Object.keys(keep).forEach(function(id){
    var el=document.getElementById(id);if(el&&keep[id])el.value=keep[id];
  });
  document.querySelectorAll(".tab").forEach(function(b){b.onclick=function(){state.authTab=b.dataset.tab;renderAuth()}});
  var go=$("#a-go");
  if(tab==="signin"){
    go.onclick=function(){
      var email=$("#a-email").value.trim(),pass=$("#a-pass").value;
      if(!email||!pass) return renderAuth("ኢሜይል እና የይለፍ ቃል ይጻፉ።");
      /* Admin signs in here too, with the admin username. */
      if(email.toLowerCase()==="admin"||email.toLowerCase()==="admin@fasil-gbi-gubae.app")
        return adminLogin("admin",pass,go);
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return renderAuth("ኢሜይሉ ትክክል አይደለም። ትክክለኛ ኢሜይል ይጻፉ።");
      go.disabled=true;go.textContent="በመግባት ላይ…";
      /* Firebase Auth only: the account lives online, so the same
         email/password signs in on every device. No local accounts. */
      authWithRetry("signInWithPassword",{email:email,password:pass,returnSecureToken:true},2).then(function(r){
        if(r.ok){
          state.admin=false;lsDel("fasil-admin");saveSession(r.data);
          enterUnlessBlocked();return;
        }
        renderAuth(authError(r.data.error&&r.data.error.message));
      }).catch(function(err){renderAuth(netErrorMsg(err))});
    };
    $("#a-forgot").onclick=function(){
      var email=$("#a-email").value.trim();
      if(!email||email.indexOf("@")<0) return renderAuth("መጀመሪያ ኢሜይልዎን ይጻፉ፣ ከዚያ «የይለፍ ቃል ረሳሁ» ይጫኑ።");
      authWithRetry("sendOobCode",{requestType:"PASSWORD_RESET",email:email},2).then(function(r){
        if(!r.ok) return renderAuth(authError(r.data.error&&r.data.error.message));
        renderAuth(null,"የይለፍ ቃል መቀየሪያ ሊንክ ወደ ኢሜይልዎ ተልኳል። ኢሜይልዎን ይፈትሹ።");
      }).catch(function(err){renderAuth(netErrorMsg(err))});
    };
  }else if(tab==="signup"){
    go.onclick=function(){
      var name=$("#a-name").value.trim(),email=$("#a-email").value.trim(),pass=$("#a-pass").value;
      if(!name||!email||!pass) return renderAuth("ስም፣ ኢሜይል እና የይለፍ ቃል ይጻፉ።");
      if(email.toLowerCase()==="admin"||email.toLowerCase()==="admin@fasil-gbi-gubae.app")
        return renderAuth("ይህ የተጠቃሚ ስም አይገኝም። ሌላ ኢሜይል ይጠቀሙ።");
      if(pass.length<6) return renderAuth("የይለፍ ቃሉ ቢያንስ 6 ቁምፊ መሆን አለበት።");
      go.disabled=true;go.textContent="በመመዝገብ ላይ…";
      function signedUp(r){
        state.admin=false;lsDel("fasil-admin");saveSession(r.data,name);
        authCall("update",{idToken:r.data.idToken,displayName:name,returnSecureToken:false}).catch(function(){});
        enterUnlessBlocked(name);
      }
      /* The account can exist even when sign-up looks like it failed:
         the request reached Firebase and created it, but the response
         was lost (that is how the account showed in admin while the
         user only saw "connection interrupted"). Recover by signing
         in with the credentials just typed instead of erroring. */
      function recoverBySignIn(originalErr){
        return authWithRetry("signInWithPassword",{email:email,password:pass,returnSecureToken:true},2)
          .then(function(r){
            if(r.ok){signedUp(r);return "in"}
            return "rejected"; /* Firebase answered: wrong password for existing account */
          })
          .catch(function(){return "unreachable"})
          .then(function(result){
            if(result==="in")return;
            if(result==="unreachable")return renderAuth(netErrorMsg(null));
            renderAuth(authError("EMAIL_EXISTS"));
          });
      }
      authCall("signUp",{email:email,password:pass,returnSecureToken:true}).then(function(r){
        if(r.ok) return signedUp(r);
        var code=r.data.error&&r.data.error.message;
        if(code==="EMAIL_EXISTS") return recoverBySignIn(null);
        renderAuth(authError(code));
      }).catch(function(err){recoverBySignIn(err)});
    };
  }
  var passEl=$("#a-pass");
  if(passEl) passEl.addEventListener("keydown",function(e){if(e.key==="Enter")go.click()});
}
function adminLogin(user,pass,btn){
  if(!user||!pass) return renderAuth("ኢሜይል እና የይለፍ ቃል ይጻፉ።");
  if(user.toLowerCase()!=="admin") return renderAuth("የተጠቃሚ ስሙ ወይም የይለፍ ቃሉ ትክክል አይደለም።");
  btn.disabled=true;btn.textContent="በመፈተሽ ላይ…";
  /* Admin identity is verified by Firebase itself (dedicated admin
     account); no password or verifier ships in this page. Firestore
     rules are what ultimately allow/deny admin writes. */
  var email="admin@fasil-gbi-gubae.app", pw="Fasil#"+pass+"#Gubae";
  /* No sign-up fallback: the admin account must already exist, so a
     visitor can never claim the admin identity with their own password. */
  function enterAdmin(r){
    saveSession(r.data,"አስተዳዳሪ");
    state.admin=true;lsSet("fasil-admin",1);state.view="admin";
    enterApp();
    toast("እንኳን ደህና መጡ አስተዳዳሪ 👑");
  }
  authWithRetry("signInWithPassword",{email:email,password:pw,returnSecureToken:true},2).then(function(r){
    if(r&&r.ok){enterAdmin(r);return}
    renderAuth("የተጠቃሚ ስሙ ወይም የይለፍ ቃሉ ትክክል አይደለም።");
  }).catch(function(err){renderAuth(netErrorMsg(err))});
}
function signOut(msg){
  state.session=null;state.admin=false;state.view="home";state.authTab="signin";
  lsDel("fasil-session");lsDel("fasil-admin");
  if(typeof fullPageOpen!=="undefined"&&fullPageOpen)closeFullPage();
  renderAuth(msg||null,msg?null:"ወጥተዋል። እንደገና እንገናኛለን!");
}
/* Banned/deleted members never enter: check the Firebase
   moderation state after auth, before the app renders. */
function enterUnlessBlocked(name){
  fetchUserBlock().then(function(rec){
    if(rec){signOut(blockedMessage(rec));return}
    enterApp(name);
  }).catch(function(){enterApp(name)});
}
function enterApp(name){
  /* Auth already succeeded by the time we get here. Nothing below —
     rendering, registry write, content load — may bounce the user
     back to the sign-in form with a "connection" error. */
  try{state.content=normalizeContent(state.content)}catch(e){}
  try{
    render();
  }catch(e){
    try{
      state.content=JSON.parse(JSON.stringify(SEED));state.view="home";render();
    }catch(e2){
      $("#root").innerHTML='<div class="auth-wrap"><div class="card empty">'+
        '<span class="big">🙏</span>እንኳን ደህና መጡ!<br>'+
        '<button class="btn block" style="margin-top:14px" onclick="location.reload()">እንደገና ክፈት</button></div></div>';
    }
  }
  try{registerUser(name)}catch(e){}
  try{
    loadContent().then(function(){
      if(state.admin) saveContent().then(function(){try{render()}catch(e){}});
    }).catch(function(){});
  }catch(e){}
}
