/* ---------- about / more ---------- */
function viewAbout(){
  var a=state.content.about;
  return '<section class="hero"><img src="assets/hero.jpg" alt="ቤተ ክርስቲያን">'+
    '<div class="hero-cap"><h2>'+esc(a.title)+'</h2></div></section>'+
    '<div class="card"><div class="body-text" style="margin-top:0">'+esc(a.body)+'</div></div>'+
    telegramAboutCard();
}
function viewMore(){
  var s=state.session;
  var initial=(s.name||s.email||"?").trim().charAt(0).toUpperCase();
  var h='<div class="card"><div class="profile-head"><div class="avatar">'+esc(initial)+'</div>'+
    '<div style="min-width:0"><h2 style="font-size:1.2rem">'+esc(state.admin?"አስተዳዳሪ":(s.name||"ተጠቃሚ"))+'</h2>'+
    '<p class="mut small" style="margin:2px 0;word-break:break-all">'+esc(s.email)+'</p>'+
    (state.admin?'<span class="chip">👑 Admin</span>':'<span class="chip">አባል · Member</span>')+'</div></div></div>';
  if(state.admin) h+='<button class="menu-item" data-go="admin"><span class="ic">👑</span>የአስተዳዳሪ ገጽ<span class="arr">›</span></button>';
  h+='<button class="menu-item" data-go="about"><span class="ic">⛪</span>ስለ ፋሲል ግቢ ጉባኤ<span class="arr">›</span></button>'+
     '<button class="menu-item" data-go="news"><span class="ic">📣</span>ማስታወቂያዎች<span class="arr">›</span></button>'+
     '<button class="menu-item" id="signout-btn"><span class="ic">🚪</span>ውጣ · Sign out<span class="arr">›</span></button>'+
     '<p class="mut small" style="text-align:center;margin-top:18px">ፋሲል ግቢ ጉባኤ · እግዚአብሔር ይመስገን 🙏</p>';
  return h;
}
