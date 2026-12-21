/* ---------- files: every file opens full-screen in the app ----------
   Tapping a file opens a full-screen viewer page (never a mini
   pop-up, never a straight download): PDF, image, audio, video
   and text preview inside; Google Drive/Docs links use their
   preview; Office documents use the Office viewer; any other
   link is framed full-screen with open/download buttons under
   it, since some sites refuse to be framed. */
function fileExt(f){
  var name=String(f.fileName||f.title||"");
  var m=name.match(/\.([a-z0-9]{2,5})$/i);
  if(m)return m[1].toLowerCase();
  if(f.url){
    var path=String(f.url).split(/[?#]/)[0];
    m=path.match(/\.([a-z0-9]{2,5})$/i);
    if(m)return m[1].toLowerCase();
  }
  return "";
}
function fileMime(f){
  if(f.mime)return String(f.mime).toLowerCase();
  var m=String(f.dataUrl||"").match(/^data:([^;,]+)/);
  return m?m[1].toLowerCase():"";
}
function fmtSize(n){
  n=Number(n)||0;
  if(n>=1024*1024)return (n/(1024*1024)).toFixed(n>=10*1024*1024?0:1)+" MB";
  if(n>=1024)return Math.round(n/1024)+" KB";
  return n+" B";
}
/* Uploaded by the admin straight from phone/computer: the bytes
   live in Firestore chunk docs, the content doc has only metadata. */
function isStoredFile(f){return f&&f.stored==="doc"&&(f.chunks||0)>0}
/* kind: pdf | image | audio | video | text | office | drive | link | other */
function fileKind(f){
  var mime=fileMime(f), ext=fileExt(f), url=String(f.url||"");
  /* A Google Drive file (uploaded by the admin, or linked) always
     previews through Drive's own full-screen preview. */
  if(url&&/drive\.google\.com|docs\.google\.com/.test(url))return "drive";
  if(mime==="application/pdf"||ext==="pdf")return "pdf";
  if(mime.indexOf("image/")===0||/^(png|jpe?g|gif|webp|bmp|svg)$/.test(ext))return "image";
  if(mime.indexOf("audio/")===0||/^(mp3|m4a|wav|ogg|aac)$/.test(ext))return "audio";
  if(mime.indexOf("video/")===0||/^(mp4|webm|mov|m4v)$/.test(ext))return "video";
  if(mime.indexOf("text/")===0||/^(txt|md)$/.test(ext))return "text";
  /* The Office viewer needs a public URL, so only linked docs use it;
     an uploaded Office file opens as download instead. */
  if(/^(doc|docx|xls|xlsx|ppt|pptx)$/.test(ext)&&url)return "office";
  if(/drive\.google\.com|docs\.google\.com/.test(url))return "drive";
  if(/^(zip|rar|7z|apk|exe|dmg|iso|tar|gz)$/.test(ext))return "other";
  if(url)return "link";
  return "other";
}
function fileIcon(f){
  return {pdf:"📕",image:"🖼️",audio:"🎧",video:"🎬",text:"📝",
    office:"📄",drive:"📄",link:"🔗",other:"📄"}[fileKind(f)]||"📄";
}
function fileItem(f){
  return '<button class="file-item" data-file="'+esc(f.id)+'">'+
    '<span class="file-ic">'+fileIcon(f)+'</span>'+
    '<span style="flex:1;min-width:0;text-align:left"><h3 style="font-size:1rem;font-family:inherit">'+esc(f.title)+'</h3>'+
    (f.desc?'<span class="mut small" style="display:block;margin:2px 0">'+esc(f.desc)+'</span>':"")+
    '<span class="chip">'+fmtDate(f.date)+'</span>'+
    (f.size?'<span class="chip" style="margin-left:6px">'+fmtSize(f.size)+'</span>':"")+'</span>'+
    '<span class="btn green sm" style="pointer-events:none">ክፈት ›</span></button>';
}
function viewFiles(){
  var files=state.content.files||[];
  var h='<div class="sec-head"><h2>📁 ፋይሎች</h2></div>'+
    '<p class="mut small" style="margin:2px 2px 6px">አስተዳዳሪው የጨመራቸው ሰነዶችና ፋይሎች — ፋይሉን ሲጫኑ ሙሉ ገጽ ሆኖ ይከፈታል</p>';
  if(!files.length) h+='<div class="card empty"><span class="big">📁</span>እስካሁን ፋይል የለም።</div>';
  h+=files.map(fileItem).join("");
  return h;
}
function bindFiles(){
  document.querySelectorAll("[data-file]").forEach(function(b){
    b.onclick=function(){openFile(b.dataset.file)};
  });
}
/* A data: URL in an iframe is refused by some browsers; a blob URL
   for the same bytes previews everywhere. Revoked on page close. */
function blobUrlFor(f){
  try{
    var parts=String(f.dataUrl).split(",");
    var mime=fileMime(f)||"application/octet-stream";
    var bin=atob(parts.slice(1).join(","));
    var bytes=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    var u=URL.createObjectURL(new Blob([bytes],{type:mime}));
    fullBlobUrls.push(u);
    return u;
  }catch(e){return f.dataUrl}
}
function drivePreviewUrl(url){
  var m=String(url).match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if(m)return "https://drive.google.com/file/d/"+m[1]+"/preview";
  m=String(url).match(/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([\w-]+)/);
  if(m)return "https://docs.google.com/"+m[1]+"/d/"+m[2]+"/preview";
  m=String(url).match(/[?&]id=([\w-]+)/);
  if(m&&/drive\.google\.com/.test(url))return "https://drive.google.com/file/d/"+m[1]+"/preview";
  return url;
}
/* Full-screen viewer body. src is what previews (blob URL for an
   uploaded file, the link itself for a linked/Drive file);
   downloadHref is what the ⬇ button saves. */
function fileBody(f,src,downloadHref,textContent){
  var kind=fileKind(f);
  var actions='<div class="file-actions">'+
    (downloadHref
      ?'<a class="btn green" href="'+esc(downloadHref)+'" download="'+esc(f.fileName||f.title)+'"'+
        (/^https?:/i.test(downloadHref)?' target="_blank" rel="noopener noreferrer"':"")+'>⬇ አውርድ</a>'
      :"")+
    (f.url?'<a class="btn ghost" href="'+esc(f.url)+'" target="_blank" rel="noopener noreferrer">በአሳሹ ክፈት ↗</a>':"")+
    '</div>';
  var head=(f.desc?'<p class="file-desc">'+esc(f.desc)+'</p>':"");
  var embed=kind==="drive"&&f.url?drivePreviewUrl(f.url)
    :kind==="office"&&f.url
      ?"https://view.officeapps.live.com/op/view.aspx?src="+encodeURIComponent(f.url)
      :(src||f.url||"");
  /* An entry posted with no file (file is optional) has nothing to
     embed — it falls through to the title/description view below. */
  if(embed&&(kind==="pdf"||kind==="drive"||kind==="office"||kind==="link"||(kind==="text"&&f.url&&!src))){
    return '<div class="file-view">'+head+
      '<iframe class="file-frame" src="'+esc(embed)+'" title="'+esc(f.title)+'" allowfullscreen></iframe>'+
      (kind==="link"?'<p class="file-note">ገጹ ባዶ ከሆነ «በአሳሹ ክፈት» የሚለውን ይጫኑ።</p>':"")+
      actions+'</div>';
  }
  if(kind==="image"&&src)
    return '<div class="file-view">'+head+
      '<div class="file-media"><img src="'+esc(src)+'" alt="'+esc(f.title)+'"></div>'+actions+'</div>';
  if(kind==="video"&&src)
    return '<div class="file-view">'+head+
      '<div class="file-media"><video src="'+esc(src)+'" controls playsinline></video></div>'+actions+'</div>';
  if(kind==="audio"&&src)
    return '<div class="file-view">'+head+
      '<div class="file-audio"><div style="font-size:3.4rem">🎧</div>'+
      '<audio src="'+esc(src)+'" controls></audio></div>'+actions+'</div>';
  if(kind==="text"&&(textContent!=null||src)){
    var text=textContent;
    if(text==null){
      text="";
      try{text=decodeURIComponent(escape(atob(String(f.dataUrl).split(",").slice(1).join(","))))}catch(e){}
    }
    return '<div class="file-view">'+head+
      '<div class="file-text">'+esc(text||"ጽሑፍ አልተገኘም።")+'</div>'+actions+'</div>';
  }
  return '<div class="file-view"><div class="file-none">'+
    '<div style="font-size:3.6rem">'+fileIcon(f)+'</div>'+
    '<h2>'+esc(f.title)+'</h2>'+
    (f.desc?'<p class="mut">'+esc(f.desc)+'</p>':"")+
    '<p class="mut small">'+fmtDate(f.date)+(f.size?" · "+fmtSize(f.size):"")+'</p>'+
    ((f.url||f.dataUrl||f.downloadUrl||isStoredFile(f))
      ?'<p>ይህ ፋይል እዚህ በቀጥታ አይታይም — አውርደው ይክፈቱት።</p>':"")+'</div>'+actions+'</div>';
}
function openFile(id){
  var f=(state.content.files||[]).filter(function(x){return String(x.id)===String(id)})[0];
  if(f)openFileObject(f);
}
/* Same full-screen viewer for a file attached to a ማስታወቂያ. */
function openFileObject(f){
  if(!f)return;
  /* Fallback storage: bytes in Firestore chunk docs — download and
     reassemble, showing progress in the full-screen page. */
  if(isStoredFile(f)){
    openFullPage('<div class="file-view"><div class="file-none" id="file-loading">'+
      '<div style="font-size:3.2rem">'+fileIcon(f)+'</div><h2>'+esc(f.title)+'</h2>'+
      '<p class="mut" id="file-load-msg">ፋይሉ በመውረድ ላይ…'+(f.size?" ("+fmtSize(f.size)+")":"")+'</p>'+
      '<div class="up-progress"><i id="file-load-bar"></i></div>'+
      '<p class="mut small" id="file-load-pct">0%</p></div></div>',
      {title:f.title,flush:true});
    downloadFileChunks(f,function(done,total){
      var bar=$("#file-load-bar"),pct=$("#file-load-pct");
      if(bar)bar.style.width=Math.round(done/total*100)+"%";
      if(pct)pct.textContent=Math.round(done/total*100)+"%";
    }).then(function(b64){
      var box=$("#file-loading");
      if(!box||!fullPageOpen)return; /* member already went back */
      var mime=fileMime(f)||"application/octet-stream";
      var src=blobUrlFor({dataUrl:"data:"+mime+";base64,"+b64,mime:mime});
      var text=null;
      if(fileKind(f)==="text"){
        try{text=decodeURIComponent(escape(atob(b64)))}catch(e){text=""}
      }
      box.parentNode.outerHTML=fileBody(f,src,src,text);
    }).catch(function(){
      var msg=$("#file-load-msg");
      if(!msg)return;
      msg.textContent="ፋይሉን ማውረድ አልተቻለም። ኢንተርኔትዎን ፈትሹ እና እንደገና ይሞክሩ።";
      var pct=$("#file-load-pct");
      if(pct)pct.innerHTML='<button class="btn gold sm" id="file-retry">እንደገና ሞክር</button>';
      var rb=$("#file-retry");
      if(rb)rb.onclick=function(){openFileObject(f)};
    });
    return;
  }
  var src=f.dataUrl?blobUrlFor(f):"";
  openFullPage(fileBody(f,src,f.dataUrl||f.downloadUrl||f.url||""),
    {title:f.title,flush:true});
}
