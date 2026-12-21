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
  var m=String(f.dataUrl||"").match(/^data:([^;,]+)/);
  return m?m[1].toLowerCase():"";
}
/* kind: pdf | image | audio | video | text | office | drive | link | other */
function fileKind(f){
  var mime=fileMime(f), ext=fileExt(f), url=String(f.url||"");
  if(mime==="application/pdf"||ext==="pdf")return "pdf";
  if(mime.indexOf("image/")===0||/^(png|jpe?g|gif|webp|bmp|svg)$/.test(ext))return "image";
  if(mime.indexOf("audio/")===0||/^(mp3|m4a|wav|ogg|aac)$/.test(ext))return "audio";
  if(mime.indexOf("video/")===0||/^(mp4|webm|mov|m4v)$/.test(ext))return "video";
  if(mime.indexOf("text/")===0||/^(txt|md)$/.test(ext))return "text";
  if(/^(doc|docx|xls|xlsx|ppt|pptx)$/.test(ext))return "office";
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
    '<span class="chip">'+fmtDate(f.date)+'</span></span>'+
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
function openFile(id){
  var f=(state.content.files||[]).filter(function(x){return String(x.id)===String(id)})[0];
  if(!f)return;
  var kind=fileKind(f);
  var src=f.dataUrl?blobUrlFor(f):(f.url||"");
  var actions='<div class="file-actions">'+
    (f.dataUrl
      ?'<a class="btn green" href="'+esc(f.dataUrl)+'" download="'+esc(f.fileName||f.title)+'">⬇ አውርድ</a>'
      :'<a class="btn green" href="'+esc(f.url)+'" target="_blank" rel="noopener noreferrer">በአሳሹ ክፈት ↗</a>'+
       '<a class="btn ghost" href="'+esc(f.url)+'" target="_blank" rel="noopener noreferrer" download>⬇ አውርድ</a>')+
    '</div>';
  var head=(f.desc?'<p class="file-desc">'+esc(f.desc)+'</p>':"");
  var body="";
  if(kind==="pdf"||kind==="drive"||kind==="office"||kind==="link"||(kind==="text"&&f.url)){
    var embed=kind==="drive"?drivePreviewUrl(f.url)
      :kind==="office"&&f.url
        ?"https://view.officeapps.live.com/op/view.aspx?src="+encodeURIComponent(f.url)
        :src;
    body='<div class="file-view">'+head+
      '<iframe class="file-frame" src="'+esc(embed)+'" title="'+esc(f.title)+'" allowfullscreen></iframe>'+
      (kind==="link"?'<p class="file-note">ገጹ ባዶ ከሆነ «በአሳሹ ክፈት» የሚለውን ይጫኑ።</p>':"")+
      actions+'</div>';
  }else if(kind==="image"){
    body='<div class="file-view">'+head+
      '<div class="file-media"><img src="'+esc(src)+'" alt="'+esc(f.title)+'"></div>'+actions+'</div>';
  }else if(kind==="video"){
    body='<div class="file-view">'+head+
      '<div class="file-media"><video src="'+esc(src)+'" controls playsinline></video></div>'+actions+'</div>';
  }else if(kind==="audio"){
    body='<div class="file-view">'+head+
      '<div class="file-audio"><div style="font-size:3.4rem">🎧</div>'+
      '<audio src="'+esc(src)+'" controls></audio></div>'+actions+'</div>';
  }else if(kind==="text"&&f.dataUrl){
    var text="";
    try{text=decodeURIComponent(escape(atob(String(f.dataUrl).split(",").slice(1).join(","))))}catch(e){}
    body='<div class="file-view">'+head+
      '<div class="file-text">'+esc(text||"ጽሑፍ አልተገኘም።")+'</div>'+actions+'</div>';
  }else{
    body='<div class="file-view"><div class="file-none">'+
      '<div style="font-size:3.6rem">'+fileIcon(f)+'</div>'+
      '<h2>'+esc(f.title)+'</h2>'+
      (f.desc?'<p class="mut">'+esc(f.desc)+'</p>':"")+
      '<p class="mut small">'+fmtDate(f.date)+'</p>'+
      '<p>ይህ ፋይል እዚህ በቀጥታ አይታይም — አውርደው ይክፈቱት።</p></div>'+actions+'</div>';
  }
  openFullPage(body,{title:f.title,flush:true});
}
