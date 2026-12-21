/* ---------- files ---------- */
function fileItem(f){
  var href=f.dataUrl||f.url||"#";
  return '<div class="file-item"><div class="file-ic">📄</div>'+
    '<div style="flex:1;min-width:0"><h3 style="font-size:1rem;font-family:inherit">'+esc(f.title)+'</h3>'+
    (f.desc?'<p class="mut small" style="margin:2px 0">'+esc(f.desc)+'</p>':"")+
    '<span class="chip">'+fmtDate(f.date)+'</span></div>'+
    '<a class="btn green sm" href="'+esc(href)+'" '+(f.dataUrl?'download="'+esc(f.fileName||f.title)+'"':'target="_blank" rel="noopener"')+
    ' style="text-decoration:none">ክፈት ⬇</a></div>';
}
function viewFiles(){
  var files=state.content.files||[];
  var h='<div class="sec-head"><h2>📁 ፋይሎች</h2></div>'+
    '<p class="mut small" style="margin:2px 2px 6px">አስተዳዳሪው የጨመራቸው ሰነዶችና ፋይሎች</p>';
  if(!files.length) h+='<div class="card empty"><span class="big">📁</span>እስካሁን ፋይል የለም።</div>';
  h+=files.map(fileItem).join("");
  return h;
}
