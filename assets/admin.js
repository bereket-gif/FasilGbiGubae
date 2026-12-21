/* ---------- admin ---------- */
function viewAdmin(){
  if(!state.admin) return '<div class="card empty"><span class="big">🔒</span>ይህ ገጽ ለአስተዳዳሪ ብቻ ነው።</div>';
  var c=state.content;
  return '<div class="sec-head"><h2>👑 የአስተዳዳሪ ገጽ</h2></div>'+
  '<p class="mut small" style="margin:2px 2px 0">እዚህ የምትቀይረው ነገር ለሁሉም ተጠቃሚዎች ኦንላይን ይደርሳል።</p>'+
  (state.published===false?'<div class="err" style="margin-top:12px">⚠️ እባክዎ እንደገና ይሞክሩ።</div>':"")+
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
  document.querySelectorAll("[data-admin]").forEach(function(b){
    b.onclick=function(){adminPanel(b.dataset.admin)};
  });
}
function afterSave(msg){
  saveContent().then(function(ok){if(ok)toast(msg)});
  closeFullPage();
  render();
}

/* ---- optional file attachment for a ማስታወቂያ ----
   No link is ever asked for: title + detail post on their own.
   If the admin picks a file it uploads straight to the ጉባኤ's
   Google Drive folder only — no link/URL is ever asked for — then
   syncs to members and shows first in the announcement, image
   first when it is an image. */

/* ---- ማስታወቂያ expiry: default 2 days, or 1/3/7 days, or a picked
   date. After the expiry the announcement hides itself from members
   (home, list, full-screen pop-up); it stays in the admin history
   with its expiry date so it can be edited/revived or deleted. */
function expiryFieldHtml(){
  return '<div class="field"><label>የሚያልቅበት ጊዜ (Expiry)</label><select id="f-exp">'+
    '<option value="2" selected>ከ2 ቀን በኋላ (default)</option>'+
    '<option value="1">ከ1 ቀን በኋላ</option>'+
    '<option value="3">ከ3 ቀን በኋላ</option>'+
    '<option value="7">ከ7 ቀን በኋላ</option>'+
    '<option value="pick">ቀን ምረጥ…</option>'+
    '<option value="0">አያልቅም</option></select></div>'+
    '<div class="field hidden" id="f-exp-date-wrap"><label>የሚያልቅበት ቀን</label>'+
    '<input id="f-exp-date" type="date"></div>';
}
function dateInputValue(ts){
  var d=new Date(ts);
  function pad(n){return (n<10?"0":"")+n}
  return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
}
function bindExpiry(){
  var sel=$("#f-exp"),wrap=$("#f-exp-date-wrap"),inp=$("#f-exp-date");
  if(!sel||!wrap||!inp)return;
  if(!inp.value)inp.value=dateInputValue(Date.now()+2*86400000);
  inp.min=dateInputValue(Date.now());
  sel.onchange=function(){wrap.classList.toggle("hidden",sel.value!=="pick")};
}
/* Returns expiry timestamp, 0 = never, or null = picked date invalid. */
function getExpiry(){
  var sel=$("#f-exp");if(!sel)return Date.now()+2*86400000;
  if(sel.value==="pick"){
    var v=($("#f-exp-date")||{}).value||"";
    var m=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(!m)return null;
    var d=new Date(+m[1],+m[2]-1,+m[3],23,59,59,999);
    return isNaN(d.getTime())?null:d.getTime();
  }
  var days=parseInt(sel.value,10);
  return days?Date.now()+days*86400000:0;
}
function setExpiry(expires){
  var sel=$("#f-exp"),wrap=$("#f-exp-date-wrap"),inp=$("#f-exp-date");
  if(!sel)return;
  if(expires){
    sel.value="pick";
    if(inp)inp.value=dateInputValue(expires);
    if(wrap)wrap.classList.remove("hidden");
  }else{
    sel.value="0";
    if(wrap)wrap.classList.add("hidden");
  }
}
function expiryText(entry){
  if(!entry||!entry.expires)return "አያልቅም";
  return (entry.expires>Date.now()?"እስከ ":"አልቋል · ")+fmtDate(entry.expires);
}

function attachFieldHtml(){
  return '<div class="field"><label>ፋይል አያይዝ (ካለ ብቻ · ማንኛውም ፋይል)</label>'+
    '<p class="mut small" style="margin:0 0 8px">PDF, MP3, MP4, ምስል — ማንኛውም የፋይል አይነት ይቻላል። '+
    'ፋይል ከሌለ ባዶ ተወው — ማስታወቂያው በርዕስና በዝርዝር ብቻ ይለጠፋል። '+
    'ፋይል ካያያዝክ መጀመሪያ ፋይሉ ይታያል (ምስል ከሆነ ምስሉ ራሱ)፣ ከዚያ ዝርዝሩ ከታች ይመጣል።</p>'+
    '<input id="f-attach" type="file" accept="*/*">'+
    '<div class="mut small" id="f-attach-info" style="margin-top:6px"></div>'+
    '<div id="f-attach-preview"></div>'+
    '<button type="button" class="btn ghost sm hidden" id="f-attach-remove" style="margin-top:8px">የተያያዘውን ፋይል አስወግድ</button></div>'+
    '<div id="f-att-progress" class="hidden"><div class="up-progress"><i id="f-att-bar"></i></div>'+
    '<p class="mut small" id="f-att-msg" style="margin:6px 0 0"></p></div>';
}
function attProgress(pct,msg){
  var box=$("#f-att-progress");if(!box)return;
  box.classList.remove("hidden");
  var bar=$("#f-att-bar");if(bar)bar.style.width=Math.max(0,Math.min(100,pct))+"%";
  var m=$("#f-att-msg");if(m)m.textContent=msg;
}
function newAttState(){return {existing:null,remove:false,pending:null,pendingKey:"",docId:null,busy:false}}
function bindAttach(st){
  var input=$("#f-attach"),info=$("#f-attach-info"),prev=$("#f-attach-preview"),rm=$("#f-attach-remove");
  if(!input)return;
  input.onchange=function(){
    var file=input.files[0];
    st.pending=null;st.pendingKey="";st.docId=null;st.remove=false;
    if(!file){info.textContent="";prev.innerHTML="";return}
    info.textContent="📎 "+file.name+" · "+fmtSize(file.size)+
      (file.size>DRIVE_MAX_BYTES?" — ከ100 MB በላይ ነው፤ ትንሽ ፋይል ምረጥ።":"");
    prev.innerHTML="";
    if(/^image\//.test(bestFileMime(file))){
      var img=document.createElement("img");
      img.className="attach-preview";img.alt=file.name;
      img.src=URL.createObjectURL(file);
      prev.appendChild(img);
    }
    rm.classList.remove("hidden");
  };
  rm.onclick=function(){
    if(input.files[0]){input.value="";st.pending=null;st.pendingKey="";st.docId=null;
      info.textContent=st.existing?"የነበረው ፋይል ይቀራል።":"";prev.innerHTML="";
      if(!st.existing)rm.classList.add("hidden");return}
    if(st.existing){st.remove=true;info.textContent="ፋይሉ ይወገዳል።";prev.innerHTML="";rm.classList.add("hidden")}
  };
}
function setExistingAttach(st,entry){
  st.existing=(entry&&entry.file&&typeof entry.file==="object")?entry.file:null;
  st.remove=false;st.pending=null;st.pendingKey="";st.docId=null;
  var input=$("#f-attach"),info=$("#f-attach-info"),prev=$("#f-attach-preview"),rm=$("#f-attach-remove");
  if(input)input.value="";
  if(!info)return;
  if(st.existing){
    info.textContent="📎 የተያያዘ ፋይል፦ "+(st.existing.fileName||st.existing.title||"ፋይል")+
      (st.existing.size?" · "+fmtSize(st.existing.size):"")+" — ለመቀየር አዲስ ፋይል ምረጥ።";
    var src=attImageSrc(st.existing);
    prev.innerHTML=src?'<img class="attach-preview" src="'+esc(src)+'" alt="">':"";
    rm.classList.remove("hidden");
  }else{info.textContent="";prev.innerHTML="";rm.classList.add("hidden")}
}
function uploadAttachment(st,file,title){
  var key=file.name+"|"+file.size+"|"+file.lastModified;
  if(st.pending&&st.pendingKey===key)return Promise.resolve(st.pending);
  if(file.size>DRIVE_MAX_BYTES)return Promise.reject(new Error("too-big"));
  attProgress(0,"ፋይሉን በመላክ ላይ…");
  return driveUploadFile(file,function(sent,total){
    var pct=total?Math.round(sent/total*100):0;
    attProgress(pct,"ፋይሉን በመላክ ላይ… "+fmtSize(sent)+" / "+fmtSize(total)+" ("+pct+"%)");
  }).then(function(res){
    var att={id:uid(),title:title,fileName:file.name,mime:bestFileMime(file),
      size:file.size,stored:"drive",driveId:res.id,driveFolderId:DRIVE_FOLDER_ID,
      url:res.webViewLink,downloadUrl:res.webContentLink,date:Date.now()};
    st.pending=att;st.pendingKey=key;return att;
  });
}
/* Posts the announcement: with no file it posts straight away;
   with a file it uploads first, then posts. If the upload fails
   nothing is posted and the form stays, so the admin can retry —
   or remove the file and post the detail on its own. */
function submitAnnouncement(st,btn,title,apply,msg){
  if(st.busy)return;
  var input=$("#f-attach"),file=input&&input.files[0];
  if(!file){apply(st.remove?null:(st.existing||null));afterSave(msg);return}
  st.busy=true;btn.disabled=true;
  var oldText=btn.textContent;btn.textContent="ፋይሉ በመላክ ላይ…";
  uploadAttachment(st,file,title).then(function(att){
    attProgress(100,"ለአባላት በማድረስ ላይ…");
    apply(att);afterSave(msg);
  }).catch(function(err){
    st.busy=false;btn.disabled=false;btn.textContent=oldText;
    var code=String((err&&err.message)||err);
    var m=code==="too-big"?"ፋይሉ ከ100 MB በላይ ነው። ትንሽ ፋይል ምረጥ፣ ወይም ፋይሉን አስወግደህ ማስታወቂያውን ብቻ ለጥፍ።"
      :"እባክዎ እንደገና ይሞክሩ።";
    attProgress(0,"⚠️ "+m);
    toast(m);
  });
}
function deleteAttachment(entry){
  var f=entry&&entry.file;
  if(f&&isStoredFile(f))deleteFileChunks(f);
}

/* Every admin tile opens its panel as a full-screen page. */
function adminPanel(kind){
  var c=state.content;
  var titles={news:"📣 ማስታወቂያ ጨምር / አርትዕ",ann:"📣 ማስታወቂያ ላክ",files:"📁 ፋይል ጨምር",
    lyrics:"🎵 መዝሙር ጨምር",users:"👥 ተጠቃሚዎች",about:"⛪ ስለ እኛ አርትዕ"};
  openFullPage('<div id="admin-panel"></div>',{title:titles[kind]||"አስተዳዳሪ"});
  var p=$("#admin-panel");if(!p)return;
  if(kind==="news"){
    var attSt=newAttState(),editing=null;
    p.innerHTML='<div class="card"><h3>📣 አዲስ ማስታወቂያ</h3>'+
      '<div class="field"><label>ርዕስ</label><input id="f-title" placeholder="የማስታወቂያ ርዕስ"></div>'+
      '<div class="field"><label>ዝርዝር ጽሑፍ</label><textarea id="f-body" placeholder="የማስታወቂያውን ዝርዝር ይጻፉ…"></textarea></div>'+
      attachFieldHtml()+expiryFieldHtml()+
      '<button class="btn block" id="f-save" style="margin-top:14px">ማስታወቂያውን አትም ✓</button></div>'+
      (c.news||[]).map(function(n){
        var f=attFile(n);
        return '<div class="row-item"><div class="grow"><b>'+esc(n.title)+'</b><div class="mut small">'+fmtDate(n.date)+
        (f?' · 📎 '+esc(f.fileName||f.title||"ፋይል"):"")+'<br>⏳ '+expiryText(n)+'</div></div>'+
        '<button class="btn ghost sm" data-edit-news="'+esc(n.id)+'">አርትዕ</button>'+
        '<button class="btn danger sm" data-del-news="'+esc(n.id)+'">ሰርዝ</button></div>';
      }).join("");
    bindAttach(attSt);bindExpiry();
    $("#f-save").onclick=function(){
      var t=$("#f-title").value.trim(),b=$("#f-body").value.trim();
      if(!t||!b)return toast("ርዕስ እና ዝርዝር ጽሑፍ ይጻፉ።");
      var expires=getExpiry();
      if(expires===null)return toast("የሚያልቅበትን ቀን በትክክል ምረጥ።");
      submitAnnouncement(attSt,this,t,function(att){
        if(editing){
          var old=editing.file;
          editing.title=t;editing.body=b;editing.expires=expires;delete editing.image;
          if(att)editing.file=att;else delete editing.file;
          if(old&&old!==att&&isStoredFile(old))deleteFileChunks(old);
        }else{
          var entry={id:uid(),title:t,body:b,date:Date.now(),expires:expires};
          if(att)entry.file=att;
          c.news.unshift(entry);
        }
      },editing?"ማስታወቂያው ተቀይሯል ✓":"ማስታወቂያው ታትሟል ✓");
    };
    p.querySelectorAll("[data-del-news]").forEach(function(b){b.onclick=function(){
      var n=c.news.filter(function(x){return x.id===b.dataset.delNews})[0];
      c.news=c.news.filter(function(x){return x.id!==b.dataset.delNews});
      deleteAttachment(n);
      afterSave("ማስታወቂያው ተሰርዟል።");
    }});
    p.querySelectorAll("[data-edit-news]").forEach(function(b){b.onclick=function(){
      var n=c.news.filter(function(x){return x.id===b.dataset.editNews})[0];if(!n)return;
      editing=n;
      $("#f-title").value=n.title;$("#f-body").value=n.body;
      setExistingAttach(attSt,n);setExpiry(n.expires||0);
      $("#f-save").textContent="ለውጡን አስቀምጥ ✓";
      var sc=$("#full-scroll");if(sc)sc.scrollTop=0;
    }});
  }
  else if(kind==="ann"){
    var annAttSt=newAttState();
    p.innerHTML='<div class="card"><h3>📣 ማስታወቂያ ላክ</h3>'+
      '<p class="mut small">አዲሱ ማስታወቂያ ለሁሉም አባላት አንድ ጊዜ ሙሉ ገጽ ሆኖ ይታያል።</p>'+
      '<div class="field"><label>ርዕስ</label><input id="f-title" placeholder="የማስታወቂያ ርዕስ"></div>'+
      '<div class="field"><label>ዝርዝር ጽሑፍ</label><textarea id="f-body" placeholder="ማስታወቂያውን ይጻፉ…"></textarea></div>'+
      attachFieldHtml()+expiryFieldHtml()+
      '<button class="btn green block" id="f-save" style="margin-top:14px">ለሁሉም ላክ 📣</button></div>'+
      (c.announcements||[]).map(function(a){
        var f=attFile(a);
        return '<div class="row-item"><div class="grow"><b>'+esc(a.title)+'</b><div class="mut small">'+fmtDate(a.date)+
        (f?' · 📎 '+esc(f.fileName||f.title||"ፋይል"):"")+'<br>⏳ '+expiryText(a)+'</div></div>'+
        '<button class="btn danger sm" data-del-ann="'+esc(a.id)+'">ሰርዝ</button></div>';
      }).join("");
    bindAttach(annAttSt);bindExpiry();
    $("#f-save").onclick=function(){
      var t=$("#f-title").value.trim(),b=$("#f-body").value.trim();
      if(!t||!b)return toast("ርዕስ እና ዝርዝር ጽሑፍ ይጻፉ።");
      var expires=getExpiry();
      if(expires===null)return toast("የሚያልቅበትን ቀን በትክክል ምረጥ።");
      submitAnnouncement(annAttSt,this,t,function(att){
        var entry={id:uid(),title:t,body:b,date:Date.now(),expires:expires};
        if(att)entry.file=att;
        c.announcements.unshift(entry);
      },"ማስታወቂያው ተልኳል 📣");
    };
    p.querySelectorAll("[data-del-ann]").forEach(function(b){b.onclick=function(){
      var a=c.announcements.filter(function(x){return x.id===b.dataset.delAnn})[0];
      c.announcements=c.announcements.filter(function(x){return x.id!==b.dataset.delAnn});
      deleteAttachment(a);
      afterSave("ማስታወቂያው ተሰርዟል።");
    }});
  }
  else if(kind==="files"){
    p.innerHTML=
    '<div class="card"><h3>📁 ፋይል ከስልክ / ኮምፒውተር ጨምር</h3>'+
      '<p class="mut small">PDF, MP3, MP4, ምስል, Word, ZIP — <b>ማንኛውም የፋይል አይነት</b> ይቻላል። ፋይል ካለ ለሁሉም አባላት ራሱ ይደርሳል። እስከ <b>100 MB</b>። ፋይል ከሌለ ባዶ ተወው — ስሙና መግለጫው ብቻ ይለጠፋል።</p>'+
      '<div class="field"><label>የፋይሉ ስም</label><input id="f-title" placeholder="ለምሳሌ፡ የጸሎት መጽሐፍ PDF"></div>'+
      '<div class="field"><label>መግለጫ (ካለ)</label><input id="f-desc" placeholder="ስለ ፋይሉ አጭር መግለጫ"></div>'+
      '<div class="field"><label>ፋይል ምረጥ (ማንኛውም አይነት · ካለ ብቻ · እስከ 100 MB)</label><input id="f-file" type="file" accept="*/*">'+
      '<div class="mut small" id="f-file-info" style="margin-top:6px"></div></div>'+
      '<div id="f-progress" class="hidden"><div class="up-progress"><i id="f-progress-bar"></i></div>'+
      '<p class="mut small" id="f-progress-msg" style="margin:6px 0 0"></p></div>'+
      '<button class="btn gold block" id="f-drive" style="margin-top:14px">አትምና ለአባላት ላክ ✓</button></div>'+
    (c.files||[]).map(function(f){
      var where=(f.stored||f.dataUrl)?"📎 ፋይል":f.url?"🔗 ሊንክ":"ያለ ፋይል";
      return '<div class="row-item"><div class="grow"><b>'+esc(f.title)+'</b>'+
      '<div class="mut small">'+fmtDate(f.date)+(f.size?" · "+fmtSize(f.size):"")+' · '+where+'</div></div>'+
      '<button class="btn green sm" data-open-file="'+esc(f.id)+'">ክፈት ›</button>'+
      '<button class="btn danger sm" data-del-file="'+esc(f.id)+'">ሰርዝ</button></div>';
    }).join("");
    var busy=false,pendingEntry=null;
    function setBusy(on){
      busy=on;
      ["#f-drive"].forEach(function(s){
        var b=$(s);if(b)b.disabled=on;
      });
    }
    function setProgress(pct,msg){
      var box=$("#f-progress");if(!box)return;
      box.classList.remove("hidden");
      var bar=$("#f-progress-bar");if(bar)bar.style.width=Math.max(0,Math.min(100,pct))+"%";
      var m=$("#f-progress-msg");if(m)m.textContent=msg;
    }
    function publishEntry(entry,msg,retried){
      /* Always add to the CURRENT state.content, never the object
         captured when the panel opened: a sync poll during a long
         Drive upload can replace state.content, and unshifting into
         the stale object saved a doc without the file while still
         reporting success — members never saw it. */
      var cur=state.content;
      if(!Array.isArray(cur.files))cur.files=[];
      if(!cur.files.some(function(f){return f&&String(f.id)===String(entry.id)}))
        cur.files.unshift(entry);
      pendingEntry=entry;
      setProgress(100,"ለአባላት በማድረስ ላይ…");
      return saveContent().then(function(ok){
        if(!ok){
          setBusy(false);
          setProgress(100,"⚠️ እባክዎ እንደገና ይሞክሩ።");
          return;
        }
        if(state.published===false){
          toast("⚠️ እባክዎ እንደገና ይሞክሩ።");
          closeFullPage();render();return;
        }
        /* Read it back from the published doc before claiming it
           reached members; re-save once if it is not there. */
        return verifyPublishedFile(entry.id).then(function(seen){
          if(seen===false&&!retried)return publishEntry(entry,msg,true);
          if(seen===false){
            setBusy(false);
            setProgress(100,"⚠️ እባክዎ እንደገና ይሞክሩ።");
            toast("⚠️ እባክዎ እንደገና ይሞክሩ።");
            return;
          }
          toast(msg);closeFullPage();render();
        });
      });
    }
    function pickedFile(){
      var file=$("#f-file").files[0]||null,t=$("#f-title").value.trim();
      if(!t){toast("የፋይሉን ስም ይጻፉ።");return null}
      return {file:file,title:t,desc:$("#f-desc").value.trim()};
    }
    $("#f-file").onchange=function(){
      var file=this.files[0],info=$("#f-file-info");
        if(!file){info.textContent="";return}
      if(!$("#f-title").value.trim())
        $("#f-title").value=file.name.replace(/\.[^.]+$/,"");
      info.textContent=file.name+" · "+fmtSize(file.size)+
        (file.size>DRIVE_MAX_BYTES?" — ከ100 MB በላይ ነው፤ ትንሽ ፋይል ምረጥ።":"");
    };
    $("#f-drive").onclick=function(){
      if(busy)return;
      if(pendingEntry){setBusy(true);publishEntry(pendingEntry,"ፋይሉ ለአባላት ደርሷል ✓");return}
      var pick=pickedFile();if(!pick)return;
      if(!pick.file){
        setBusy(true);
        publishEntry({id:uid(),title:pick.title,desc:pick.desc,date:Date.now()},
          "ለአባላት ደርሷል ✓");
        return;
      }
      if(pick.file.size>DRIVE_MAX_BYTES)
        return toast("ፋይሉ ከ100 MB በላይ ነው። ትንሽ ፋይል ምረጥ።");
      setBusy(true);
      setProgress(0,"ፋይሉን በመላክ ላይ…");
      driveUploadFile(pick.file,function(sent,total){
        var pct=total?Math.round(sent/total*100):0;
        setProgress(pct,"ፋይሉን በመላክ ላይ… "+fmtSize(sent)+" / "+fmtSize(total)+" ("+pct+"%)");
      }).then(function(res){
        var entry={id:uid(),title:pick.title,desc:pick.desc,stored:"drive",
          driveId:res.id,driveFolderId:DRIVE_FOLDER_ID,
          url:res.webViewLink,downloadUrl:res.webContentLink,
          fileName:pick.file.name,mime:bestFileMime(pick.file),size:pick.file.size,
          date:Date.now()};
        return publishEntry(entry,res.shared
          ?"ፋይሉ ተቀምጦ ለአባላት ደርሷል ✓"
          :"⚠️ እባክዎ እንደገና ይሞክሩ።");
      }).catch(function(err){
        setBusy(false);
        var msg="እባክዎ እንደገና ይሞክሩ።";
        setProgress(0,"⚠️ "+msg);
        toast(msg);
      });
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
      '<button class="btn block" id="f-save" style="margin-top:14px">መዝሙሩን ጨምር ✓</button></div>'+
      (c.lyricsExtra||[]).map(function(l){
        return '<div class="row-item"><div class="grow"><b>'+esc(l.title)+'</b><div class="mut small">'+esc(l.artist||"")+'</div></div>'+
        '<button class="btn danger sm" data-del-lyr="'+esc(l.id)+'">ሰርዝ</button></div>';
      }).join("");
    $("#f-save").onclick=function(){
      var t=$("#f-title").value.trim(),pl=$("#f-plain").value.trim();
      if(!t||!pl)return toast("የመዝሙሩን ስም እና ግጥም ይጻፉ።");
      c.lyricsExtra.unshift({id:"x"+uid(),title:t,artist:$("#f-artist").value.trim(),
        plain:pl});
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
    renderAdminUsers(p);
  }
}

/* ---------- admin: users (see / edit / delete / ban / unban) ----------
   Every action publishes through Firebase (saveUserAdmin), so it
   syncs to the member's devices: banned/deleted members cannot
   sign in or keep using the app, unban/restore lets them back in. */
function userStatusChip(u){
  if(u.deleted)return '<span class="chip status-deleted">ተሰርዟል</span>';
  if(u.banned)return '<span class="chip status-banned">ታግዷል</span>';
  return '<span class="chip status-active">ንቁ</span>';
}
function adminUserRow(u){
  var uid=esc(u.uid);
  var actions='<button class="btn ghost sm" data-user-edit="'+uid+'">✏️ አርትዕ</button>';
  if(u.deleted){
    actions+='<button class="btn green sm" data-user-restore="'+uid+'">♻️ መልስ</button>';
  }else{
    actions+=u.banned
      ? '<button class="btn green sm" data-user-unban="'+uid+'">✅ እገዳ አንሳ</button>'
      : '<button class="btn sm" data-user-ban="'+uid+'">🚫 እገድ</button>';
    actions+='<button class="btn danger sm" data-user-del="'+uid+'">🗑 ሰርዝ</button>';
  }
  return '<div class="row-item user-row"><div class="avatar" style="width:46px;height:46px;flex-basis:46px;font-size:1.1rem">'+
    esc((u.name||u.email||"?").charAt(0).toUpperCase())+'</div>'+
    '<div class="grow"><b>'+esc(u.name||"—")+'</b> '+userStatusChip(u)+
    '<div class="mut small" style="word-break:break-all">'+esc(u.email||"")+'</div>'+
    '<div class="mut small">የመጨረሻ መግባት: '+(u.lastSeen?fmtDate(u.lastSeen):"—")+'</div>'+
    '<div class="user-actions">'+actions+'</div></div></div>';
}
function renderAdminUsers(p){
  loadUsers().then(function(users){
    if(!document.contains(p))return;
    var active=users.filter(function(u){return !u.deleted&&!u.banned}).length;
    var banned=users.filter(function(u){return u.banned&&!u.deleted}).length;
    p.innerHTML='<div class="sec-head"><h2>👥 ተጠቃሚዎች ('+users.length+')</h2></div>'+
      '<p class="mut small" style="margin:2px 2px 0">ንቁ: '+active+' · የታገዱ: '+banned+
      ' · የታገደ ተጠቃሚ መግባትም መተግበሪያውን መጠቀምም አይችልም።</p>'+
      '<input class="search" id="user-search" type="search" placeholder="🔍 ተጠቃሚ ፈልግ… (ስም / ኢሜይል)">'+
      '<div id="user-list">'+(users.length?users.map(adminUserRow).join(""):
        '<div class="card empty">እስካሁን የተመዘገበ አባል የለም።</div>')+'</div>';
    bindAdminUsers(p,users);
    var input=$("#user-search",p);
    if(input)input.addEventListener("input",function(){
      var q=input.value.trim().toLowerCase();
      var list=users.filter(function(u){
        return !q||((u.name||"")+" "+(u.email||"")).toLowerCase().indexOf(q)>-1;
      });
      $("#user-list",p).innerHTML=list.length?list.map(adminUserRow).join(""):
        '<div class="card empty">🔍 «'+esc(input.value)+'» አልተገኘም።</div>';
      bindAdminUsers(p,users);
    });
  }).catch(function(){
    if(document.contains(p))p.innerHTML='<div class="card empty">👥 ዝርዝሩን ማምጣት አልተቻለም።<br>እባክዎ እንደገና ይሞክሩ።</div>';
  });
}
function bindAdminUsers(p,users){
  function find(uid){
    return users.filter(function(u){return String(u.uid)===String(uid)})[0];
  }
  function act(btn,user,patch,msg){
    btn.disabled=true;btn.textContent="በመላክ ላይ…";
    saveUserAdmin(user,patch).then(function(ok){
      if(ok)toast(msg);
      else toast("እባክዎ እንደገና ይሞክሩ።");
      renderAdminUsers(p);
    }).catch(function(){
      toast("እባክዎ እንደገና ይሞክሩ።");
      renderAdminUsers(p);
    });
  }
  /* Destructive actions ask once inline: first tap arms the button,
     second tap does it. */
  function confirmAct(btn,label,fn){
    if(btn.dataset.armed){fn();return}
    btn.dataset.armed="1";btn.textContent=label;
    setTimeout(function(){
      if(document.contains(btn)&&btn.dataset.armed){
        delete btn.dataset.armed;btn.textContent=btn.dataset.label;
      }
    },4000);
  }
  p.querySelectorAll("[data-user-edit]").forEach(function(b){
    b.onclick=function(){adminEditUser(p,find(b.dataset.userEdit))};
  });
  p.querySelectorAll("[data-user-ban]").forEach(function(b){
    b.dataset.label=b.textContent;
    b.onclick=function(){
      var u=find(b.dataset.userBan);
      confirmAct(b,"እርግጠኛ? እንደገና ጫን",function(){
        act(b,u,{banned:true},"ተጠቃሚው ታግዷል 🚫");
      });
    };
  });
  p.querySelectorAll("[data-user-unban]").forEach(function(b){
    b.onclick=function(){
      act(b,find(b.dataset.userUnban),{banned:false},"እገዳው ተነስቷል ✅");
    };
  });
  p.querySelectorAll("[data-user-del]").forEach(function(b){
    b.dataset.label=b.textContent;
    b.onclick=function(){
      var u=find(b.dataset.userDel);
      confirmAct(b,"እርግጠኛ? እንደገና ጫን",function(){
        act(b,u,{deleted:true,banned:false},"ተጠቃሚው ተሰርዟል 🗑");
      });
    };
  });
  p.querySelectorAll("[data-user-restore]").forEach(function(b){
    b.onclick=function(){
      act(b,find(b.dataset.userRestore),{deleted:false,banned:false},
        "ተጠቃሚው ተመልሷል ♻️");
    };
  });
}
function adminEditUser(p,u){
  if(!u)return;
  p.innerHTML='<div class="card"><h3>✏️ ተጠቃሚ አርትዕ</h3>'+
    '<div class="field"><label>ሙሉ ስም</label><input id="u-name" value="'+esc(u.name||"")+'"></div>'+
    '<div class="field"><label>ኢሜይል (የመግቢያ ኢሜይል)</label>'+
    '<input value="'+esc(u.email||"")+'" disabled></div>'+
    '<p class="mut small">ሁኔታ: '+(u.deleted?"ተሰርዟል":u.banned?"ታግዷል":"ንቁ")+
    ' · የመጨረሻ መግባት: '+(u.lastSeen?fmtDate(u.lastSeen):"—")+'</p>'+
    '<button class="btn block" id="u-save" style="margin-top:14px">አስቀምጥ ✓</button>'+
    '<button class="btn ghost block" id="u-back" style="margin-top:10px">ተመለስ</button></div>';
  $("#u-back",p).onclick=function(){renderAdminUsers(p)};
  $("#u-save",p).onclick=function(){
    var name=$("#u-name",p).value.trim();
    if(!name)return toast("የተጠቃሚውን ስም ይጻፉ።");
    var btn=$("#u-save",p);btn.disabled=true;btn.textContent="በመላክ ላይ…";
    saveUserAdmin(u,{name:name}).then(function(ok){
      toast(ok?"ተጠቃሚው ተቀይሯል ✓":"እባክዎ እንደገና ይሞክሩ።");
      renderAdminUsers(p);
    }).catch(function(){
      toast("እባክዎ እንደገና ይሞክሩ።");
      renderAdminUsers(p);
    });
  };
}
