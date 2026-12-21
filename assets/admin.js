/* ---------- admin ---------- */
function viewAdmin(){
  if(!state.admin) return '<div class="card empty"><span class="big">🔒</span>ይህ ገጽ ለአስተዳዳሪ ብቻ ነው።</div>';
  var c=state.content;
  return '<div class="sec-head"><h2>👑 የአስተዳዳሪ ገጽ</h2></div>'+
  '<p class="mut small" style="margin:2px 2px 0">እዚህ የምትቀይረው ነገር ለሁሉም ተጠቃሚዎች ኦንላይን ይደርሳል።</p>'+
  (state.published===false?'<div class="err" style="margin-top:12px">⚠️ <b>አንድ Firebase rule ይጎድላል።</b> ለውጦችዎ ተቀምጠዋል፣ ግን ለአባላት እስኪደርሱ ድረስ በ Firebase Console → Firestore → Rules ውስጥ ይህን ይጨምሩ፦'+
    '<pre id="rule-text" style="white-space:pre-wrap;background:rgba(0,0,0,.08);padding:10px;border-radius:10px;font-size:.78rem;direction:ltr;text-align:left">'+
    "match /fasilGbiGubae/{doc} {\n  allow read: if request.auth != null;\n  allow write: if request.auth != null &amp;&amp; request.auth.token.email == 'admin@fasil-gbi-gubae.app';\n}\nmatch /fasilUsers/{uid} {\n  allow read: if request.auth != null &amp;&amp; request.auth.token.email == 'admin@fasil-gbi-gubae.app';\n  allow write: if request.auth != null &amp;&amp; request.auth.uid == uid;\n}"+
    '</pre><button class="btn sm gold" id="copy-rule">Rule ኮፒ አድርግ</button></div>':"")+
  '<div class="admin-grid">'+
    '<button class="admin-tile" data-admin="news"><span class="ic">📣</span><b>ማስታወቂያ ጨምር / አርትዕ</b><span>'+(c.news||[]).length+' ማስታወቂያዎች</span></button>'+
    '<button class="admin-tile green" data-admin="ann"><span class="ic">📣</span><b>ማስታወቂያ ላክ</b><span>'+(c.announcements||[]).length+' ማስታወቂያዎች</span></button>'+
    '<button class="admin-tile gold" data-admin="files"><span class="ic">📁</span><b>ፋይል ጨምር</b><span>'+(c.files||[]).length+' ፋይሎች</span></button>'+
    '<button class="admin-tile" data-admin="lyrics"><span class="ic">🎵</span><b>መዝሙር ጨምር</b><span>'+(c.lyricsExtra||[]).length+' የተጨመሩ</span></button>'+
    '<button class="admin-tile green" data-admin="users"><span class="ic">👥</span><b>ተጠቃሚዎች</b><span>የተመዘገቡ አባላት</span></button>'+
    '<button class="admin-tile gold" data-admin="about"><span class="ic">⛪</span><b>ስለ እኛ አርትዕ</b><span>የጉባኤ መረጃ</span></button>'+
  '</div>';
}
function bindAdmin(){
  var cr=$("#copy-rule");
  if(cr)cr.onclick=function(){
    var t=$("#rule-text").textContent;
    if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){toast("Rule ተኮፕቷል ✓")});
  };
  document.querySelectorAll("[data-admin]").forEach(function(b){
    b.onclick=function(){adminPanel(b.dataset.admin)};
  });
}
function afterSave(msg){
  saveContent().then(function(ok){if(ok)toast(msg)});
  closeFullPage();
  render();
}
/* Every admin tile opens its panel as a full-screen page. */
function adminPanel(kind){
  var c=state.content;
  var titles={news:"📣 ማስታወቂያ ጨምር / አርትዕ",ann:"📣 ማስታወቂያ ላክ",files:"📁 ፋይል ጨምር",
    lyrics:"🎵 መዝሙር ጨምር",users:"👥 ተጠቃሚዎች",about:"⛪ ስለ እኛ አርትዕ"};
  openFullPage('<div id="admin-panel"></div>',{title:titles[kind]||"አስተዳዳሪ"});
  var p=$("#admin-panel");if(!p)return;
  if(kind==="news"){
    p.innerHTML='<div class="card"><h3>📣 አዲስ ማስታወቂያ</h3>'+
      '<div class="field"><label>ርዕስ</label><input id="f-title" placeholder="የማስታወቂያ ርዕስ"></div>'+
      '<div class="field"><label>ጽሑፍ</label><textarea id="f-body" placeholder="የማስታወቂያውን ዝርዝር ይጻፉ…"></textarea></div>'+
      '<div class="field"><label>የምስል ሊንክ (ካለ)</label><input id="f-image" placeholder="https://…"></div>'+
      '<button class="btn block" id="f-save" style="margin-top:14px">ማስታወቂያውን አትም ✓</button></div>'+
      (c.news||[]).map(function(n){
        return '<div class="row-item"><div class="grow"><b>'+esc(n.title)+'</b><div class="mut small">'+fmtDate(n.date)+'</div></div>'+
        '<button class="btn ghost sm" data-edit-news="'+esc(n.id)+'">አርትዕ</button>'+
        '<button class="btn danger sm" data-del-news="'+esc(n.id)+'">ሰርዝ</button></div>';
      }).join("");
    $("#f-save").onclick=function(){
      var t=$("#f-title").value.trim(),b=$("#f-body").value.trim();
      if(!t||!b)return toast("ርዕስ እና ጽሑፍ ይጻፉ።");
      c.news.unshift({id:uid(),title:t,body:b,image:$("#f-image").value.trim(),date:Date.now()});
      afterSave("ማስታወቂያው ታትሟል ✓");
    };
    p.querySelectorAll("[data-del-news]").forEach(function(b){b.onclick=function(){
      c.news=c.news.filter(function(n){return n.id!==b.dataset.delNews});afterSave("ማስታወቂያው ተሰርዟል።");
    }});
    p.querySelectorAll("[data-edit-news]").forEach(function(b){b.onclick=function(){
      var n=c.news.filter(function(x){return x.id===b.dataset.editNews})[0];if(!n)return;
      $("#f-title").value=n.title;$("#f-body").value=n.body;$("#f-image").value=n.image||"";
      $("#f-save").textContent="ለውጡን አስቀምጥ ✓";
      $("#f-save").onclick=function(){
        n.title=$("#f-title").value.trim();n.body=$("#f-body").value.trim();n.image=$("#f-image").value.trim();
        afterSave("ማስታወቂያው ተቀይሯል ✓");
      };
      var sc=$("#full-scroll");if(sc)sc.scrollTop=0;
    }});
  }
  else if(kind==="ann"){
    p.innerHTML='<div class="card"><h3>📣 ማስታወቂያ ላክ</h3>'+
      '<p class="mut small">አዲሱ ማስታወቂያ ለሁሉም አባላት አንድ ጊዜ ሙሉ ገጽ ሆኖ ይታያል።</p>'+
      '<div class="field"><label>ርዕስ</label><input id="f-title" placeholder="የማስታወቂያ ርዕስ"></div>'+
      '<div class="field"><label>ጽሑፍ</label><textarea id="f-body" placeholder="ማስታወቂያውን ይጻፉ…"></textarea></div>'+
      '<div class="field"><label>የሚያልቅበት ጊዜ</label><select id="f-exp">'+
      '<option value="2">ከ2 ቀን በኋላ</option><option value="1">ከ1 ቀን በኋላ</option>'+
      '<option value="7">ከ7 ቀን በኋላ</option><option value="0">አያልቅም</option></select></div>'+
      '<button class="btn green block" id="f-save" style="margin-top:14px">ለሁሉም ላክ 📣</button></div>'+
      (c.announcements||[]).map(function(a){
        return '<div class="row-item"><div class="grow"><b>'+esc(a.title)+'</b><div class="mut small">'+fmtDate(a.date)+'</div></div>'+
        '<button class="btn danger sm" data-del-ann="'+esc(a.id)+'">ሰርዝ</button></div>';
      }).join("");
    $("#f-save").onclick=function(){
      var t=$("#f-title").value.trim(),b=$("#f-body").value.trim(),days=parseInt($("#f-exp").value,10);
      if(!t||!b)return toast("ርዕስ እና ጽሑፍ ይጻፉ።");
      c.announcements.unshift({id:uid(),title:t,body:b,date:Date.now(),
        expires:days?Date.now()+days*86400000:0});
      afterSave("ማስታወቂያው ተልኳል 📣");
    };
    p.querySelectorAll("[data-del-ann]").forEach(function(b){b.onclick=function(){
      c.announcements=c.announcements.filter(function(a){return a.id!==b.dataset.delAnn});
      afterSave("ማስታወቂያው ተሰርዟል።");
    }});
  }
  else if(kind==="files"){
    p.innerHTML='<div class="card"><h3>📁 ፋይል ጨምር</h3>'+
      '<div class="field"><label>የፋይሉ ስም</label><input id="f-title" placeholder="ለምሳሌ፡ የጸሎት መጽሐፍ PDF"></div>'+
      '<div class="field"><label>መግለጫ (ካለ)</label><input id="f-desc" placeholder="ስለ ፋይሉ አጭር መግለጫ"></div>'+
      '<div class="field"><label>የፋይሉ ሊንክ (URL)</label><input id="f-url" placeholder="https://…"></div>'+
      '<div class="field"><label>ወይም ትንሽ ፋይል ከስልክዎ ይምረጡ (ከ600KB በታች)</label><input id="f-file" type="file"></div>'+
      '<button class="btn gold block" id="f-save" style="margin-top:14px">ፋይሉን ጨምር ✓</button></div>'+
      (c.files||[]).map(function(f){
        return '<div class="row-item"><div class="grow"><b>'+esc(f.title)+'</b><div class="mut small">'+fmtDate(f.date)+'</div></div>'+
        '<button class="btn green sm" data-open-file="'+esc(f.id)+'">ክፈት ›</button>'+
        '<button class="btn danger sm" data-del-file="'+esc(f.id)+'">ሰርዝ</button></div>';
      }).join("");
    $("#f-save").onclick=function(){
      var t=$("#f-title").value.trim(),url=$("#f-url").value.trim(),file=$("#f-file").files[0];
      if(!t)return toast("የፋይሉን ስም ይጻፉ።");
      if(file){
        if(file.size>600000)return toast("ፋይሉ ትልቅ ነው። ሊንክ (URL) ይጠቀሙ።");
        var rd=new FileReader();
        rd.onload=function(){
          c.files.unshift({id:uid(),title:t,desc:$("#f-desc").value.trim(),dataUrl:rd.result,fileName:file.name,date:Date.now()});
          afterSave("ፋይሉ ተጨምሯል ✓");
        };
        rd.readAsDataURL(file);
      }else if(url){
        if(!/^https?:\/\//i.test(url))return toast("ሊንኩ https:// ጀምሮ መሆን አለበት።");
        c.files.unshift({id:uid(),title:t,desc:$("#f-desc").value.trim(),url:url,date:Date.now()});
        afterSave("ፋይሉ ተጨምሯል ✓");
      }else toast("ሊንክ ይጻፉ ወይም ፋይል ይምረጡ።");
    };
    p.querySelectorAll("[data-open-file]").forEach(function(b){b.onclick=function(){
      openFile(b.dataset.openFile);
    }});
    p.querySelectorAll("[data-del-file]").forEach(function(b){b.onclick=function(){
      c.files=c.files.filter(function(f){return f.id!==b.dataset.delFile});afterSave("ፋይሉ ተሰርዟል።");
    }});
  }
  else if(kind==="lyrics"){
    p.innerHTML='<div class="card"><h3>🎵 መዝሙር ጨምር</h3>'+
      '<div class="field"><label>የመዝሙሩ ስም</label><input id="f-title" placeholder="የመዝሙር ርዕስ"></div>'+
      '<div class="field"><label>ዘማሪ</label><input id="f-artist" placeholder="የዘማሪ ስም"></div>'+
      '<div class="field"><label>ግጥም</label><textarea id="f-plain" style="min-height:160px" placeholder="ግጥሙን እዚህ ይጻፉ…"></textarea></div>'+
      '<div class="field"><label>ከጊዜ ጋር ግጥም / Synced LRC (ካለ)</label><textarea id="f-synced" placeholder="[00:12.00] የመጀመሪያ መስመር"></textarea></div>'+
      '<button class="btn block" id="f-save" style="margin-top:14px">መዝሙሩን ጨምር ✓</button></div>'+
      (c.lyricsExtra||[]).map(function(l){
        return '<div class="row-item"><div class="grow"><b>'+esc(l.title)+'</b><div class="mut small">'+esc(l.artist||"")+'</div></div>'+
        '<button class="btn danger sm" data-del-lyr="'+esc(l.id)+'">ሰርዝ</button></div>';
      }).join("");
    $("#f-save").onclick=function(){
      var t=$("#f-title").value.trim(),pl=$("#f-plain").value.trim();
      if(!t||!pl)return toast("የመዝሙሩን ስም እና ግጥም ይጻፉ።");
      c.lyricsExtra.unshift({id:"x"+uid(),title:t,artist:$("#f-artist").value.trim(),
        plain:pl,synced:$("#f-synced").value.trim()});
      afterSave("መዝሙሩ ተጨምሯል 🎵");
    };
    p.querySelectorAll("[data-del-lyr]").forEach(function(b){b.onclick=function(){
      c.lyricsExtra=c.lyricsExtra.filter(function(l){return l.id!==b.dataset.delLyr});
      afterSave("መዝሙሩ ተሰርዟል።");
    }});
  }
  else if(kind==="about"){
    p.innerHTML='<div class="card"><h3>⛪ ስለ እኛ አርትዕ</h3>'+
      '<div class="field"><label>ርዕስ</label><input id="f-title" value="'+esc(c.about.title)+'"></div>'+
      '<div class="field"><label>ጽሑፍ</label><textarea id="f-body" style="min-height:200px">'+esc(c.about.body)+'</textarea></div>'+
      '<button class="btn gold block" id="f-save" style="margin-top:14px">አስቀምጥ ✓</button></div>';
    $("#f-save").onclick=function(){
      c.about={title:$("#f-title").value.trim()||c.about.title,body:$("#f-body").value.trim()};
      afterSave("የስለ እኛ ገጽ ተቀይሯል ✓");
    };
  }
  else if(kind==="users"){
    p.innerHTML='<div class="card empty">👥 በመጫን ላይ…</div>';
    loadUsers().then(function(users){
      if(!document.contains(p))return;
      p.innerHTML='<div class="sec-head"><h2>👥 ተጠቃሚዎች ('+users.length+')</h2></div>'+
        (users.length?users.map(function(u){
          return '<div class="row-item"><div class="avatar" style="width:46px;height:46px;flex-basis:46px;font-size:1.1rem">'+
            esc((u.name||u.email||"?").charAt(0).toUpperCase())+'</div>'+
            '<div class="grow"><b>'+esc(u.name||"—")+'</b><div class="mut small" style="word-break:break-all">'+esc(u.email||"")+'</div>'+
            '<div class="mut small">የመጨረሻ መግባት: '+(u.lastSeen?fmtDate(u.lastSeen):"—")+'</div></div></div>';
        }).join(""):'<div class="card empty">እስካሁን የተመዘገበ አባል የለም።</div>');
    }).catch(function(){if(document.contains(p))p.innerHTML='<div class="card empty">👥 የተጠቃሚ ዝርዝር ገና አይታይም።<br>ከላይ ያለውን Firebase rule ሲጨምሩ እዚህ ይታያል።</div>'});
  }
}
