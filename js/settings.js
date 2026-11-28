"use strict";
/* ================================================================
   settings.js — 设置抽屉（主题 / 动画 / 周起始 / 卡片显隐）
   依赖：storage.js（S / save / LS_KEY）
          theme.js（applyTheme）
          clock.js（buildClock / renderClock）
          calendar.js（renderCal）
   全局导出：syncSettingsUI() / openDrawer() / closeDrawer()
   ================================================================ */
const drawer=document.getElementById("drawer"), mask=document.getElementById("mask");
function openDrawer(){ drawer.classList.add("on"); mask.classList.add("on"); syncSettingsUI(); }
function closeDrawer(){ drawer.classList.remove("on"); mask.classList.remove("on"); }
document.getElementById("btnSettings").onclick=openDrawer;
document.getElementById("drawerClose").onclick=closeDrawer;
mask.onclick=closeDrawer;
function syncSettingsUI(){
  document.querySelectorAll("#segTheme button").forEach(b=>b.classList.toggle("on",b.dataset.v===S.theme));
  document.querySelectorAll("#segAnim button").forEach(b=>b.classList.toggle("on",b.dataset.v===S.anim));
  document.querySelectorAll("#segWeek button").forEach(b=>b.classList.toggle("on",+b.dataset.v===S.weekStart));
  document.querySelectorAll(".chk input").forEach(c=>c.checked=!!S.cards[c.dataset.card]);
  syncWxCityUI();
}
/* ============ 天气城市手动设置 ============ */
const _wxCityList=document.getElementById("wxCityList");
function syncWxCityUI(){
  const inp=document.getElementById("wxCityInput");
  inp.value = S.wxLoc? S.wxLoc.name : "";
  if(S.wxLoc){
    _wxCityList.innerHTML='<div class="wx-city-cur">当前手动城市：'+escHtml(S.wxLoc.name)+"（"+S.wxLoc.lat+", "+S.wxLoc.lon+"）</div>";
  }else{
    _wxCityList.innerHTML='<div class="wx-city-cur">自动定位（浏览器定位 → IP 定位）</div>';
  }
}
function _wxCitySearch(){
  const inp=document.getElementById("wxCityInput");
  const q=inp.value.trim();
  if(!q){ syncWxCityUI(); return; }
  _wxCityList.innerHTML='<div class="wx-city-cur">搜索中…</div>';
  fetch("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(q)+"&count=6&language=zh&format=json")
    .then(r=>r.json()).then(j=>{
      const rs=j.results||[];
      if(!rs.length){ _wxCityList.innerHTML='<div class="wx-city-cur">未找到匹配城市</div>'; return; }
      _wxCityList.innerHTML="";
      rs.forEach(r=>{
        const el=document.createElement("div"); el.className="wx-city-item";
        el.textContent=(r.name||"")+(r.admin1?" · "+r.admin1:"")+(r.country?" · "+r.country:"")+
          "  ("+(+r.latitude).toFixed(2)+", "+(+r.longitude).toFixed(2)+")";
        el.onclick=()=>{
          S.wxLoc={name:r.name||q, lat:+r.latitude.toFixed(3), lon:+r.longitude.toFixed(3)};
          save(); syncWxCityUI();
          if(typeof fetchWeather==="function") fetchWeather();
        };
        _wxCityList.appendChild(el);
      });
    }).catch(()=>{ _wxCityList.innerHTML='<div class="wx-city-cur">搜索失败，请重试</div>'; });
}
document.getElementById("wxCitySearch").onclick=_wxCitySearch;
document.getElementById("wxCityInput").onkeydown=e=>{ if(e.key==="Enter") _wxCitySearch(); };
document.getElementById("wxCityAuto").onclick=()=>{
  S.wxLoc=null; save(); syncWxCityUI();
  if(typeof fetchWeather==="function") fetchWeather();
};
function segBind(id,fn){
  document.querySelectorAll("#"+id+" button").forEach(b=>b.onclick=()=>{
    fn(b.dataset.v); save(); syncSettingsUI();   // 点击后立即刷新选中态
  });
}
segBind("segTheme",v=>{ S.theme=v; applyTheme(); });
segBind("segAnim",v=>{ S.anim=v; document.body.dataset.anim=v; buildClock(); renderClock(); });
segBind("segWeek",v=>{ S.weekStart=+v; renderCal(); });
document.querySelectorAll(".chk input").forEach(c=>c.onchange=()=>{
  S.cards[c.dataset.card]=c.checked; save();
  document.getElementById("card-"+c.dataset.card).classList.toggle("hidden",!c.checked);
});
document.getElementById("btnReset").onclick=()=>{
  if(confirm("确定清除所有本地数据（设置、日历标记）？此操作不可撤销。")){
    localStorage.removeItem(LS_KEY); localStorage.removeItem("dash-marks"); location.reload();
  }
};
