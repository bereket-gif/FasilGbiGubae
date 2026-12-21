/* ---------- detail sheet ---------- */
function openSheet(html){
  $("#modal-root").innerHTML='<div class="sheet-bg" id="sheet-bg"><div class="sheet"><div class="grab"></div>'+html+'</div></div>';
  $("#sheet-bg").addEventListener("click",function(e){if(e.target.id==="sheet-bg")closeSheet()});
  var x=$("#sheet-x"); if(x) x.onclick=closeSheet;
}
function closeSheet(){stopPlayer();$("#modal-root").innerHTML=""}
function sheetHead(title){
  return '<div class="sheet-head"><h2>'+esc(title)+'</h2><button class="x-btn" id="sheet-x" aria-label="ዝጋ">✕</button></div>';
}
