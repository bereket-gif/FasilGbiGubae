/* ---------- announcements + optional attached file ----------
   A ማስታወቂያ needs only a title and detail text — no link is ever
   asked for. The admin may optionally attach one file (uploaded to
   the ጉባኤ's Google Drive folder, or saved in a Firebase doc as
   fallback). When a file is attached it is shown FIRST in the
   announcement — the image itself if it is an image — and the
   title/detail below it. No file = the announcement posts as-is. */
function attFile(entry){
  if(!entry)return null;
  if(entry.file&&typeof entry.file==="object")return entry.file;
  /* legacy posts that carried an image link still show their image */
  if(entry.image)return {id:entry.id+"-img",title:entry.title||"",fileName:"image",
    mime:"image/*",url:entry.image};
  return null;
}
function attIsImage(f){
  if(!f)return false;
  var mime=String(f.mime||"").toLowerCase();
  if(mime.indexOf("image/")===0)return true;
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(f.fileName||""));
}
function attImageSrc(f){
  if(!f||!attIsImage(f))return "";
  if(f.driveId)return "https://drive.google.com/thumbnail?id="+encodeURIComponent(f.driveId)+"&sz=w1400";
  if(f.dataUrl)return f.dataUrl;
  if(f.url&&!/drive\.google\.com|docs\.google\.com/.test(f.url))return f.url;
  return "";
}
/* First block of an announcement: the attached file.
   detail=true -> a tappable file card that opens full-screen. */
function attHtml(entry,detail){
  var f=attFile(entry);
  if(!f)return "";
  var src=attImageSrc(f);
  if(attIsImage(f)&&src)
    return '<img class="ann-att-img" src="'+esc(src)+'" alt="'+esc(f.title||f.fileName||"")+'">';
  if(attIsImage(f)&&isStoredFile(f))
    return '<div class="ann-att-img ann-att-loading" data-att-doc="'+esc(f.id)+'">🖼️ ምስሉ በመጫን ላይ…</div>';
  var label=fileIcon(f)+" "+esc(f.fileName||f.title||"ፋይል")+(f.size?" · "+fmtSize(f.size):"");
  if(detail)
    return '<button class="ann-att-file" data-att-open="'+esc(f.id)+'"><span>'+label+'</span><span class="ann-open">ፋይሉን ክፈት ›</span></button>';
  return '<span class="ann-att-file static"><span>'+label+'</span></span>';
}
function findAttachment(id){
  var lists=[state.content.news||[],state.content.announcements||[]];
  for(var i=0;i<lists.length;i++)
    for(var j=0;j<lists[i].length;j++){
      var f=attFile(lists[i][j]);
      if(f&&String(f.id)===String(id))return f;
    }
  return null;
}
var attCache={};
/* Images saved in Firebase docs: download chunks once, then show. */
function hydrateAttImages(root){
  (root||document).querySelectorAll("[data-att-doc]").forEach(function(el){
    var id=el.dataset.attDoc;
    function show(b64){
      var f=findAttachment(id);if(!f)return;
      var img=document.createElement("img");
      img.className=el.classList.contains("news-thumb")?"ann-att-thumb":"ann-att-img";
      img.alt=f.title||f.fileName||"";
      img.src="data:"+(fileMime(f)||"image/jpeg")+";base64,"+b64;
      if(el.parentNode)el.parentNode.replaceChild(img,el);
    }
    if(attCache[id]){show(attCache[id]);return}
    var f=findAttachment(id);
    if(!f||!isStoredFile(f)){el.textContent="🖼️";return}
    downloadFileChunks(f).then(function(b64){attCache[id]=b64;show(b64)})
      .catch(function(){el.textContent="🖼️ ምስሉን መጫን አልተቻለም።"});
  });
}
function bindAttachments(root){
  root=root||document;
  hydrateAttImages(root);
  root.querySelectorAll("[data-att-open]").forEach(function(b){
    b.onclick=function(){
      var f=findAttachment(b.dataset.attOpen);
      if(f)openFileObject(f);
    };
  });
}
function checkAnnouncement(){
  if(!state.session||state.admin) return;
  var a=latestAnn(); if(!a) return;
  var reg=lsGet("fasil-registry")||{};
  if(reg.seenAnn===a.id) return;
  showAnnouncement(a);
}
/* Tapping a sent announcement anywhere opens it full-screen.
   Unlike showAnnouncement this never touches the seen marker,
   so re-reading an old one cannot re-trigger the newest.
   Attached file/image first, then the detail. */
function openAnnouncementDetail(id){
  var a=(state.content.announcements||[]).filter(function(x){return String(x.id)===String(id)})[0];
  if(!a||(!state.admin&&a.expires&&a.expires<=Date.now()))return;
  openFullPage(attHtml(a,true)+sheetHead(a.title)+
    '<span class="chip" style="margin-top:8px">📣 '+fmtDate(a.date)+'</span>'+
    (a.expires?' <span class="chip" style="margin-top:8px">⏳ እስከ '+fmtDate(a.expires)+'</span>':"")+
    '<div class="body-text">'+esc(a.body)+'</div>');
  bindAttachments(document);
}
function showAnnouncement(a){
  var el=document.createElement("div");el.className="ann-full";el.id="ann-full";
  el.innerHTML='<div class="box">'+attHtml(a,false)+
    '<div style="font-size:2.4rem">📣</div>'+
    '<div class="chip">ማስታወቂያ · Announcement</div><h2>'+esc(a.title)+'</h2>'+
    '<div class="body-text">'+esc(a.body)+'</div>'+
    '<p class="small" style="opacity:.8">'+fmtDate(a.date)+'</p>'+
    '<button class="btn gold block" id="ann-ok" style="margin-top:14px">አየሁት ✓</button></div>';
  document.body.appendChild(el);
  hydrateAttImages(el);
  $("#ann-ok").onclick=function(){
    el.remove();
    var reg=lsGet("fasil-registry")||{}; reg.seenAnn=a.id; lsSet("fasil-registry",reg);
    registerUser();
  };
}
