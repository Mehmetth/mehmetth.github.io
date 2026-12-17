/* InkChord site: ?lang= language switcher (instant, no reload), light/dark theme, phone scene player, gallery, menus.
   No dependencies and no network requests except this site's own language files. */
(function(){
  "use strict";
  var d=document, root=d.documentElement, T=window.INK, cache={}, cur="en", token=0, timer=null, userTouched=false;
  var KEY="ink-site-lang", TKEY="ink-theme";
  var ALIAS={"pt-br":"pt","pt-pt":"pt","in":"id","iw":"he","es-419":"es","zh":"zh-tw","zh-hant":"zh-tw","zh-hk":"zh-tw","zh-mo":"zh-tw"};
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  function store(k,v){try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch(e){return null}}
  function known(c){c=(c||"").toLowerCase();c=ALIAS[c]||c;return c&&Object.prototype.hasOwnProperty.call(T.langs,c)?c:null}
  function fromBrowser(){
    var want=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""]);
    for(var i=0;i<want.length;i++){
      var w=(want[i]||"").toLowerCase(), base=w.split("-")[0];
      if(/^zh-(tw|hk|mo|hant)/.test(w)) return "zh-tw";
      if(base==="zh") continue; /* Simplified Chinese is not offered: fall through to the next language */
      if(known(w)) return known(w);
      if(known(base)) return known(base);
    }
    return null;
  }
  function wanted(){
    var q=new URLSearchParams(location.search).get("lang");
    return known(q)||known(store(KEY))||fromBrowser()||"en";
  }
  function meta(sel,attr,val){var el=d.querySelector(sel);if(el)el.setAttribute(attr,val)}
  /* T.root: "../" on pages in a sub-folder (ios/index.html); T.ldir: the iOS pages' own language files (ID-109) */
  function load(code){
    if(cache[code]) return Promise.resolve(cache[code]);
    return fetch((T.root||"")+(T.ldir||"assets/lang/")+code+".json?v="+T.v).then(function(r){if(!r.ok)throw new Error(code+" "+r.status);return r.json()}).then(function(j){cache[code]=j;return j});
  }
  function withLang(href,code){
    if(!href||/^(mailto:|https?:|#)/.test(href)) return href;
    var h=href.indexOf("#"), hash=h<0?"":href.slice(h), path=h<0?href:href.slice(0,h);
    path=path.replace(/[?&]lang=[^&#]*/,"");
    if(code!=="en") path+=(path.indexOf("?")<0?"?":"&")+"lang="+code;
    return (path||"./")+hash;
  }
  function apply(code,frag){
    stopAuto();
    root.lang=frag.lang; root.dir=frag.dir; root.setAttribute("data-lang",code);
    d.title=frag.title;
    meta('meta[name="description"]',"content",frag.desc);
    meta('meta[property="og:title"]',"content",frag.ogTitle); meta('meta[name="twitter:title"]',"content",frag.ogTitle);
    meta('meta[property="og:description"]',"content",frag.ogDesc); meta('meta[name="twitter:description"]',"content",frag.ogDesc);
    meta('meta[property="og:locale"]',"content",T.langs[code].og);
    var url=T.base+T.page+(code==="en"?"":"?lang="+code);
    meta('link[rel="canonical"]',"href",url); meta('meta[property="og:url"]',"content",url);
    meta('meta[property="og:image"]',"content",T.base+"assets/og/"+code+".jpg"); meta('meta[name="twitter:image"]',"content",T.base+"assets/og/"+code+".jpg");
    [].forEach.call(d.querySelectorAll('script[type="application/ld+json"]'),function(s,i){if(frag.ld[i])s.textContent=JSON.stringify(frag.ld[i])});
    d.getElementById("app").innerHTML=frag.body;
    cur=code;
    decorate();
  }
  /* theme */
  function setTheme(t,save){root.setAttribute("data-theme",t);if(save)store(TKEY,t);
    var b=d.querySelector("[data-theme-toggle]");if(b)b.setAttribute("aria-pressed",t==="dark"?"true":"false")}
  /* phone scenes */
  function scenes(){return [].slice.call(d.querySelectorAll(".scene"))}
  function show(i,focusTab){
    var list=scenes(), tabs=[].slice.call(d.querySelectorAll(".tab"));
    if(!list.length) return;
    i=(i+list.length)%list.length;
    list.forEach(function(s,k){s.classList.toggle("on",k===i)});
    tabs.forEach(function(t,k){t.setAttribute("aria-selected",k===i?"true":"false");t.tabIndex=k===i?0:-1});
    var out=d.querySelector("[data-lcd-out]"); if(out&&tabs[i]) out.textContent=tabs[i].getAttribute("data-lcd");
    if(tabs[i]){
      var strip=tabs[i].closest(".tabs"), li=tabs[i].parentNode;
      if(strip){var left=li.offsetLeft-(strip.clientWidth-li.clientWidth)/2;strip.scrollTo({left:left,behavior:reduce?"auto":"smooth"})}
      if(focusTab) tabs[i].focus({preventScroll:true});
    }
  }
  function current(){var on=d.querySelector(".scene.on");return on?+on.getAttribute("data-i"):0}
  function stopAuto(){if(timer){clearInterval(timer);timer=null}}
  function startAuto(){
    stopAuto();
    if(reduce||userTouched||!d.querySelector(".scene")) return;
    timer=setInterval(function(){if(!d.hidden) show(current()+1)},4200);
  }
  function onScroll(){var top=d.querySelector(".top");if(top)top.classList.toggle("scrolled",window.scrollY>4)}
  function decorate(){
    /* keep the chosen language on links between this site's pages */
    [].forEach.call(d.querySelectorAll("a[data-keep]"),function(a){a.setAttribute("href",withLang(a.getAttribute("href"),cur))});
    /* ID-120: "Get the app" opens the App Store on iPhone and iPad (iPadOS reports itself as a Mac with touch) */
    var ua=navigator.userAgent, ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
    if(ios)[].forEach.call(d.querySelectorAll("a[data-ios]"),function(a){a.href=a.getAttribute("data-ios")});
    onScroll();
    setTheme(root.getAttribute("data-theme")||"light",false);
    var menus=[].slice.call(d.querySelectorAll("details.menu"));
    menus.forEach(function(m){m.addEventListener("toggle",function(){if(m.open)menus.forEach(function(o){if(o!==m)o.open=false})})});
    var track=d.querySelector(".gal-track");
    if(track){[].forEach.call(d.querySelectorAll(".gal-btn"),function(btn){btn.addEventListener("click",function(){
      var dirn=(btn.classList.contains("next")?1:-1)*(root.dir==="rtl"?-1:1);
      track.scrollBy({left:track.clientWidth*0.8*dirn,behavior:reduce?"auto":"smooth"})})})}
    var screen=d.querySelector(".phone-screen");
    if(screen){
      var x0=null;
      screen.addEventListener("pointerdown",function(e){x0=e.clientX});
      screen.addEventListener("pointerup",function(e){
        if(x0===null) return; var dx=e.clientX-x0; x0=null;
        if(Math.abs(dx)>36){userTouched=true;stopAuto();show(current()+((dx<0)!==(root.dir==="rtl")?1:-1))}
      });
      ["mouseenter","focusin"].forEach(function(ev){screen.closest(".hero-art").addEventListener(ev,stopAuto)});
      startAuto();
    }
    if(location.hash){var t=d.getElementById(decodeURIComponent(location.hash.slice(1)));if(t)t.scrollIntoView()}
  }
  function go(code,push){
    var my=++token;
    if(code==="en"&&cur==="en"&&!push) return Promise.resolve();
    return load(code).then(function(j){
      if(my!==token) return;
      var frag=j[T.kind]; if(!frag) throw new Error("no "+T.kind+" in "+code);
      apply(code,frag);
      if(push){var u=new URL(location.href);if(code==="en")u.searchParams.delete("lang");else u.searchParams.set("lang",code);history.replaceState(null,"",u.pathname+u.search+u.hash)}
    }).catch(function(e){if(window.console)console.warn("Language load failed:",e.message)});
  }
  d.addEventListener("click",function(e){
    var t=e.target.closest?e.target:null; if(!t) return;
    var a=t.closest("a[data-lang]");
    if(a){
      e.preventDefault(); var c=a.getAttribute("data-lang"); store(KEY,c);
      var m=a.closest("details");if(m)m.open=false;
      go(c,true); return;
    }
    if(t.closest("[data-theme-toggle]")){setTheme(root.getAttribute("data-theme")==="dark"?"light":"dark",true);return}
    var tab=t.closest(".tab"); if(tab){userTouched=true;stopAuto();show(+tab.getAttribute("data-scene"));return}
    var step=t.closest("[data-scene-step]"); if(step){userTouched=true;stopAuto();show(current()+(+step.getAttribute("data-scene-step")));return}
    [].forEach.call(d.querySelectorAll("details.menu"),function(m){if(m.open&&!m.contains(e.target))m.open=false});
  });
  d.addEventListener("keydown",function(e){
    if(e.key==="Escape")[].forEach.call(d.querySelectorAll("details.menu"),function(m){if(m.open){m.open=false;var s=m.querySelector("summary");if(s)s.focus()}});
    var tab=e.target.closest&&e.target.closest(".tab");
    if(tab&&(e.key==="ArrowRight"||e.key==="ArrowLeft"||e.key==="Home"||e.key==="End")){
      e.preventDefault(); userTouched=true; stopAuto();
      var fwd=(e.key==="ArrowRight")!==(root.dir==="rtl"), n=scenes().length;
      show(e.key==="Home"?0:e.key==="End"?n-1:current()+(fwd?1:-1),true);
    }
  });
  window.addEventListener("scroll",onScroll,{passive:true});
  if(window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(m){if(!store(TKEY))setTheme(m.matches?"dark":"light",false)});
  var first=wanted(); decorate();
  if(first!=="en") go(first,false);
  window.addEventListener("popstate",function(){go(wanted(),false)});
})();
