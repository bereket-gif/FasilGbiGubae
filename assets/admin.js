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
    var driveReady=!!(c.driveClientId||"").trim();
    var setupSteps='<ol class="setup-steps">'+
      '<li><a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer">console.cloud.google.com</a> ክፈት → አዲስ <b>Project</b> ፍጠር።</li>'+
      '<li><b>APIs &amp; Services → Library</b> → <b>Google Drive API</b> ፈልግ → <b>Enable</b>።</li>'+
      '<li><b>OAuth consent screen</b> → <b>External</b> → የapp ስምና ኢሜይልህን ሙላ → Save። ከዚያ <b>Test users</b> ውስጥ የራስህን Gmail ጨምር።</li>'+
      '<li><b>Credentials → Create credentials → OAuth client ID</b> → <b>Web application</b>።</li>'+
      '<li><b>Authorized JavaScript origins</b> ውስጥ የድረ-ገጹን አድራሻ ጨምር (ለምሳሌ <span dir="ltr">https://bereket-gif.github.io</span> — በመጨረሻው / አታድርግ)።</li>'+
      '<li>የተፈጠረውን <b>Client ID</b> ኮፒ አድርገህ ከታች ለጥፈህ <b>አስቀምጥ</b> የሚለውን ጫን። አንድ ጊዜ ብቻ ነው።</li></ol>'+
      '<p class="mut small">ከዚያ በኋላ ፋይል ስትመርጥ Google መግባት ይጠይቅሃል — የጉባኤው Drive folder ባለቤት የሆነውን የራስህን Google መለያ ተጠቀም። «Google hasn\'t verified this app» ካለ <b>Advanced → Go to … (unsafe)</b> የሚለውን ጫን (የራስህ app ነው)።</p>';
    p.innerHTML=
    (driveReady?"":'<div class="card"><h3>☁️ Google Drive ዝግጅት (አንድ ጊዜ ብቻ)</h3>'+
      '<p class="mut small">ፋይሎች በቀጥታ ወደ ጉባኤው Google Drive folder እንዲቀመጡ መጀመሪያ ይህን ዝግጅት አድርግ።</p>'+setupSteps+'</div>')+
    '<div class="card"><h3>📁 ፋይል ከስልክ / ኮምፒውተር ጨምር</h3>'+
      '<p class="mut small">ፋይሉ በቀጥታ ወደ <a href="https://drive.google.com/drive/folders/1TAn977rQFmGojAAmF5O9yz9M3wEe7n8L" target="_blank" rel="noopener noreferrer">የጉባኤው Google Drive folder</a> ይቀመጣል፤ ሊንኩ ለሁሉም አባላት ራሱ ይደርሳል (sync)። እስከ <b>100 MB</b>።</p>'+
      '<div class="field"><label>የፋይሉ ስም</label><input id="f-title" placeholder="ለምሳሌ፡ የጸሎት መጽሐፍ PDF"></div>'+
      '<div class="field"><label>መግለጫ (ካለ)</label><input id="f-desc" placeholder="ስለ ፋይሉ አጭር መግለጫ"></div>'+
      '<div class="field"><label>ፋይል ምረጥ (እስከ 100 MB)</label><input id="f-file" type="file">'+
      '<div class="mut small" id="f-file-info" style="margin-top:6px"></div></div>'+
      '<div id="f-progress" class="hidden"><div class="up-progress"><i id="f-progress-bar"></i></div>'+
      '<p class="mut small" id="f-progress-msg" style="margin:6px 0 0"></p></div>'+
      '<button class="btn gold block" id="f-drive" style="margin-top:14px">☁️ ወደ Google Drive ስቀልና ለአባላት ላክ</button>'+
      '<button class="btn ghost block" id="f-fallback" style="margin-top:10px">ወይም በFirebase doc አስቀምጥ (እስከ 10 MB)</button>'+
      '<div class="field" style="margin-top:18px"><label>ወይም የፋይሉ ሊንክ (URL) ጨምር</label><input id="f-url" placeholder="https://…"></div>'+
      '<button class="btn green block" id="f-link" style="margin-top:12px">በሊንክ ጨምር ✓</button></div>'+
    '<details class="card"'+(driveReady?"":" open")+'>'+
      '<summary style="font-weight:800;cursor:pointer">⚙️ Google Drive Client ID '+(driveReady?"(ተቀምጧል ✓)":"")+'</summary>'+
      (driveReady?setupSteps:"")+
      '<div class="field"><label>Client ID</label><input id="f-client" dir="ltr" placeholder="1234567890-abc….apps.googleusercontent.com" value="'+esc(c.driveClientId||"")+'"></div>'+
      '<button class="btn block" id="f-client-save" style="margin-top:12px">Client ID አስቀምጥ ✓</button></details>'+
    (c.files||[]).map(function(f){
      var where=f.stored==="drive"?"☁️ Google Drive":isStoredFile(f)?"Firebase doc":f.dataUrl?"Firebase doc":"🔗 ሊንክ";
      return '<div class="row-item"><div class="grow"><b>'+esc(f.title)+'</b>'+
      '<div class="mut small">'+fmtDate(f.date)+(f.size?" · "+fmtSize(f.size):"")+' · '+where+'</div></div>'+
      '<button class="btn green sm" data-open-file="'+esc(f.id)+'">ክፈት ›</button>'+
      '<button class="btn danger sm" data-del-file="'+esc(f.id)+'">ሰርዝ</button></div>';
    }).join("");
    var busy=false,pendingEntry=null,pendingDocId=null;
    function setBusy(on){
      busy=on;
      ["#f-drive","#f-fallback","#f-link"].forEach(function(s){
        var b=$(s);if(b)b.disabled=on;
      });
    }
    function setProgress(pct,msg){
      var box=$("#f-progress");if(!box)return;
      box.classList.remove("hidden");
      var bar=$("#f-progress-bar");if(bar)bar.style.width=Math.max(0,Math.min(100,pct))+"%";
      var m=$("#f-progress-msg");if(m)m.textContent=msg;
    }
    function publishEntry(entry,msg){
      if(!pendingEntry){c.files.unshift(entry);pendingEntry=entry}
      setProgress(100,"ለአባላት በማድረስ ላይ (sync)…");
      return saveContent().then(function(ok){
        if(ok&&state.published!==false){
          toast(msg);closeFullPage();render();
        }else if(ok){
          toast("⚠️ ፋይሉ ተቀምጧል፣ ግን ለአባላት ገና አልደረሰም — የአስተዳዳሪ ገጹን ይመልከቱ።");
          closeFullPage();render();
        }else{
          setBusy(false);
          setProgress(100,"⚠️ ፋይሉ ተቀምጧል፣ ግን ለአባላት መላክ አልተሳካም። ኢንተርኔትዎን ፈትሹ እና እንደገና ይጫኑ።");
        }
      });
    }
    function pickedFile(){
      var file=$("#f-file").files[0],t=$("#f-title").value.trim();
      if(!t){toast("የፋይሉን ስም ይጻፉ።");return null}
      if(!file){toast("መጀመሪያ ፋይል ይምረጡ።");return null}
      return {file:file,title:t,desc:$("#f-desc").value.trim()};
    }
    $("#f-file").onchange=function(){
      var file=this.files[0],info=$("#f-file-info");
      if(!file){info.textContent="";return}
      if(!$("#f-title").value.trim())
        $("#f-title").value=file.name.replace(/\.[^.]+$/,"");
      info.textContent=file.name+" · "+fmtSize(file.size)+
        (file.size>DRIVE_MAX_BYTES?" — ከ100 MB በላይ ነው፤ ሊንክ ይጠቀሙ።":
         file.size>FILE_MAX_BYTES?" — ለGoogle Drive ይሆናል (ለFirebase doc ከ10 MB በላይ ነው)።":"");
    };
    $("#f-client-save").onclick=function(){
      var v=$("#f-client").value.trim();
      if(v&&!/\.apps\.googleusercontent\.com$/.test(v))
        return toast("Client ID ትክክል አይመስልም — …apps.googleusercontent.com መጨረስ አለበት።");
      c.driveClientId=v;
      saveContent().then(function(ok){
        if(ok){toast(v?"Client ID ተቀምጧል ✓ አሁን ፋይል መስቀል ትችላለህ።":"Client ID ተሰርዟል።");adminPanel("files")}
      });
    };
    $("#f-drive").onclick=function(){
      if(busy)return;
      if(pendingEntry){setBusy(true);publishEntry(pendingEntry,"ፋይሉ ለአባላት ደርሷል ✓");return}
      var pick=pickedFile();if(!pick)return;
      if(pick.file.size>DRIVE_MAX_BYTES)
        return toast("ፋይሉ ከ100 MB በላይ ነው። ሊንክ (URL) ይጠቀሙ።");
      var clientId=(c.driveClientId||"").trim();
      if(!clientId){
        toast("መጀመሪያ ከላይ ያለውን Google Drive ዝግጅት አድርግ (Client ID)።");
        var sc=$("#full-scroll");if(sc)sc.scrollTop=0;
        return;
      }
      setBusy(true);
      setProgress(0,"ወደ Google Drive በመላክ ላይ… Google መግባት ከጠየቀ ግባ።");
      driveUploadFile(pick.file,clientId,function(sent,total){
        var pct=total?Math.round(sent/total*100):0;
        setProgress(pct,"ወደ Google Drive በመላክ ላይ… "+fmtSize(sent)+" / "+fmtSize(total)+" ("+pct+"%)");
      }).then(function(res){
        var entry={id:uid(),title:pick.title,desc:pick.desc,stored:"drive",
          driveId:res.id,driveFolderId:DRIVE_FOLDER_ID,
          url:res.webViewLink,downloadUrl:res.webContentLink,
          fileName:pick.file.name,mime:pick.file.type||"",size:pick.file.size,
          date:Date.now()};
        return publishEntry(entry,res.shared
          ?"ፋይሉ ወደ Google Drive ተቀምጦ ለአባላት ደርሷል ✓"
          :"⚠️ ፋይሉ ወደ Drive ተቀምጧል፣ ግን ሊንኩ ለሁሉም እንዲከፈት ማድረግ አልተሳካም — በDrive ውስጥ Share → Anyone with the link አድርግ።");
      }).catch(function(err){
        setBusy(false);
        var code=String((err&&err.message)||err);
        var msg=/oauth|access_denied|popup|closed/i.test(code)
          ?"Google መግባቱ አልተሳካም። የfolder ባለቤቱን መለያ ተጠቅመህ እንደገና ሞክር።"
          :/gis-load|network|timeout/i.test(code)
          ?"ወደ Google መገናኘት አልተቻለም። ኢንተርኔትዎን ፈትሹ እና እንደገና ይሞክሩ።"
          :/drive-session 4|drive-upload 4/.test(code)
          ?"Drive እምቢ አለ። Drive API Enable መሆኑን፣ Client ID ትክክል መሆኑን እና የድረ-ገጹ አድራሻ በAuthorized JavaScript origins መኖሩን ፈትሽ።"
          :"ወደ Google Drive መስቀል አልተሳካም። እንደገና ሞክር።";
        setProgress(0,"⚠️ "+msg+" ("+code+")");
        toast(msg);
      });
    };
    $("#f-fallback").onclick=function(){
      if(busy)return;
      if(pendingEntry){setBusy(true);publishEntry(pendingEntry,"ፋይሉ ለአባላት ደርሷል ✓");return}
      var pick=pickedFile();if(!pick)return;
      if(pick.file.size>FILE_MAX_BYTES)
        return toast("ለFirebase doc ፋይሉ እስከ 10 MB ብቻ ነው። Google Drive ወይም ሊንክ ይጠቀሙ።");
      setBusy(true);
      setProgress(0,"ፋይሉን በማንበብ ላይ…");
      var rd=new FileReader();
      rd.onerror=function(){setBusy(false);toast("ፋይሉን ማንበብ አልተቻለም።")};
      rd.onload=function(){
        var b64=String(rd.result).split(",").slice(1).join(",");
        var mime=pick.file.type||(String(rd.result).match(/^data:([^;,]+)/)||[])[1]||"";
        if(!pendingDocId)pendingDocId=uid();
        uploadFileChunks(pendingDocId,b64,function(done,total){
          var pct=total?Math.round(done/total*100):0;
          setProgress(pct,"ወደ Firebase doc በመላክ ላይ… "+done+"/"+total+" ("+pct+"%)");
        }).then(function(total){
          return publishEntry({id:pendingDocId,title:pick.title,desc:pick.desc,
            stored:"doc",chunks:total,fileName:pick.file.name,mime:mime,
            size:pick.file.size,date:Date.now()},
            "ፋይሉ ተቀምጦ ለአባላት ደርሷል ✓");
        }).catch(function(err){
          setBusy(false);
          setProgress(0,"⚠️ ወደ Firebase doc መላክ አልተሳካም። ኢንተርኔትዎን ፈትሹ እና እንደገና ይጫኑ። ("+String((err&&err.message)||err)+")");
        });
      };
      rd.readAsDataURL(pick.file);
    };
    $("#f-link").onclick=function(){
      if(busy)return;
      var t=$("#f-title").value.trim(),url=$("#f-url").value.trim();
      if(!t)return toast("የፋይሉን ስም ይጻፉ።");
      if(!/^https?:\/\//i.test(url))return toast("ሊንኩ https:// ጀምሮ መሆን አለበት።");
      c.files.unshift({id:uid(),title:t,desc:$("#f-desc").value.trim(),url:url,date:Date.now()});
      afterSave("ፋይሉ ተጨምሯል ✓");
    };
    p.querySelectorAll("[data-open-file]").forEach(function(b){b.onclick=function(){
      openFile(b.dataset.openFile);
    }});
    p.querySelectorAll("[data-del-file]").forEach(function(b){b.onclick=function(){
      var f=c.files.filter(function(x){return x.id===b.dataset.delFile})[0];
      c.files=c.files.filter(function(x){return x.id!==b.dataset.delFile});
      if(f&&isStoredFile(f))deleteFileChunks(f);
      afterSave("ፋይሉ ተሰርዟል።");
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
