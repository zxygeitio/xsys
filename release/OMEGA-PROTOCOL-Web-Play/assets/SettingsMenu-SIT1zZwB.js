var w=Object.defineProperty;var v=i=>{throw TypeError(i)};var V=(i,n,e)=>n in i?w(i,n,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[n]=e;var b=(i,n,e)=>V(i,typeof n!="symbol"?n+"":n,e),g=(i,n,e)=>n.has(i)||v("Cannot "+e);var s=(i,n,e)=>(g(i,n,"read from private field"),e?e.call(i):n.get(i)),r=(i,n,e)=>n.has(i)?v("Cannot add the same private member more than once"):n instanceof WeakSet?n.add(i):n.set(i,e),h=(i,n,e,a)=>(g(i,n,"write to private field"),a?a.call(i,e):n.set(i,e),e),c=(i,n,e)=>(g(i,n,"access private method"),e);import{U as M}from"./engine-BFADti2q.js";import"./audio-IK8BABDJ.js";var t,d,l,f,m,S,x,p,y,E,k;class T extends M{constructor(e,a=null){super();r(this,l);b(this,"game");r(this,t);r(this,d);this.game=e,h(this,d,typeof a=="function"?a:null),h(this,t,c(this,l,f).call(this))}createElement(){const e=document.createElement("div");return e.className="settings-overlay",e.innerHTML=`
      <div class="settings-backdrop"></div>
      <div class="settings-container">
        <div class="settings-header">
          <h1 class="settings-title">SYSTEM SETTINGS</h1>
          <div class="settings-header-actions">
            <span class="settings-exit-hint" aria-hidden="true">ESC // RETURN</span>
            <button class="settings-close" type="button" data-action="close" aria-label="关闭设置并返回">
              <span class="settings-close-icon" aria-hidden="true">×</span>
              <span class="settings-close-text">EXIT</span>
            </button>
          </div>
        </div>
        <div class="settings-body">
          <!-- 音频 -->
          <section class="settings-section">
            <h2 class="settings-section-title">AUDIO CHANNELS</h2>
            <div class="settings-row">
              <label>音乐音量</label>
              <input type="range" data-setting="musicVolume" min="0" max="1" step="0.05" value="${s(this,t).musicVolume}">
              <span class="settings-value" data-value="musicVolume">${Math.round(s(this,t).musicVolume*100)}%</span>
            </div>
            <div class="settings-row">
              <label>音效音量</label>
              <input type="range" data-setting="sfxVolume" min="0" max="1" step="0.05" value="${s(this,t).sfxVolume}">
              <span class="settings-value" data-value="sfxVolume">${Math.round(s(this,t).sfxVolume*100)}%</span>
            </div>
          </section>

          <!-- 显示 -->
          <section class="settings-section">
            <h2 class="settings-section-title">DISPLAY OUTPUT</h2>
            <div class="settings-row">
              <label>文字速度</label>
              <input type="range" data-setting="textSpeed" min="0.1" max="1" step="0.1" value="${s(this,t).textSpeed}">
              <span class="settings-value" data-value="textSpeed">${Math.round(s(this,t).textSpeed*10)}</span>
            </div>
            <div class="settings-row">
              <label>减少动画</label>
              <input type="checkbox" data-setting="reducedMotion" ${s(this,t).reducedMotion?"checked":""}>
            </div>
            <div class="settings-row">
              <label>全屏</label>
              <input type="checkbox" data-setting="fullscreen" ${s(this,t).fullscreen?"checked":""}>
            </div>
          </section>

          <!-- 辅助 -->
          <section class="settings-section">
            <h2 class="settings-section-title">ACCESSIBILITY</h2>
            <div class="settings-row">
              <label>色盲模式</label>
              <input type="checkbox" data-setting="colorblind" ${s(this,t).colorblind?"checked":""}>
            </div>
            <div class="settings-row">
              <label>显示提示按钮</label>
              <input type="checkbox" data-setting="showHints" ${s(this,t).showHints?"checked":""}>
            </div>
          </section>

          <!-- 游戏 -->
          <section class="settings-section">
            <h2 class="settings-section-title">SESSION OPTIONS</h2>
            <div class="settings-row">
              <label>自动存档</label>
              <input type="checkbox" data-setting="autoSave" ${s(this,t).autoSave?"checked":""}>
            </div>
            <div class="settings-row">
              <label>语言</label>
              <select data-setting="language">
                <option value="zh-CN" ${s(this,t).language==="zh-CN"?"selected":""}>简体中文</option>
                <option value="en-US" ${s(this,t).language==="en-US"?"selected":""}>English</option>
              </select>
            </div>
          </section>
        </div>
        <div class="settings-footer">
          <button class="settings-btn settings-btn-primary" data-action="save">SAVE CONFIG</button>
          <button class="settings-btn" data-action="reset">RESET DEFAULTS</button>
        </div>
      </div>
    `,c(this,l,S).call(this,e),e}onMount(){Object.keys(s(this,t)).forEach(e=>c(this,l,p).call(this,e))}}t=new WeakMap,d=new WeakMap,l=new WeakSet,f=function(){const e=this.game.storage?.get("settings")||{};return{musicVolume:e.musicVolume??.5,sfxVolume:e.sfxVolume??.7,textSpeed:e.textSpeed??.5,fullscreen:e.fullscreen??!1,colorblind:e.colorblind??!1,reducedMotion:e.reducedMotion??!1,language:e.language??"zh-CN",showHints:e.showHints??!0,autoSave:e.autoSave??!0}},m=function(){this.game.storage?.set("settings",s(this,t))},S=function(e){e.querySelectorAll("[data-setting]").forEach(a=>{const o=a.dataset.setting;a.addEventListener("input",()=>{const u=a.type==="checkbox"?a.checked:a.value;a.type==="range"?s(this,t)[o]=parseFloat(u):a.type==="checkbox"?s(this,t)[o]=u:s(this,t)[o]=u,c(this,l,x).call(this,e,o,a),c(this,l,p).call(this,o)})}),e.querySelectorAll("[data-action]").forEach(a=>{a.addEventListener("click",()=>c(this,l,y).call(this,a.dataset.action))})},x=function(e,a,o){const u=e.querySelector(`[data-value="${a}"]`);u&&o.type==="range"&&(a==="textSpeed"?u.textContent=Math.round(parseFloat(o.value)*10).toString():u.textContent=`${Math.round(parseFloat(o.value)*100)}%`)},p=function(e){const a=s(this,t)[e];switch(e){case"musicVolume":case"sfxVolume":this.game.audioManager?.setVolume(s(this,t).musicVolume,s(this,t).sfxVolume);break;case"fullscreen":if(a)try{document.documentElement.requestFullscreen?.()}catch{}else try{document.fullscreenElement&&document.exitFullscreen?.()}catch{}window.dispatchEvent(new Event("resize"));break;case"reducedMotion":document.body.classList.toggle("reduced-motion",a);break;case"colorblind":document.body.classList.toggle("colorblind",a);break}},y=function(e){switch(e){case"close":case"save":c(this,l,m).call(this),this.game.eventBus?.emit("settings:changed",s(this,t)),this.game.eventBus?.emit("settings:applied",s(this,t)),this.game.eventBus?.emit("toast:show",{title:"✓ 设置已保存",message:"设置已应用"}),e==="close"&&c(this,l,k).call(this);break;case"reset":confirm("确定要恢复默认设置吗？")&&c(this,l,E).call(this);break}},E=function(){h(this,t,{musicVolume:.5,sfxVolume:.7,textSpeed:.5,fullscreen:!1,colorblind:!1,reducedMotion:!1,language:"zh-CN",showHints:!0,autoSave:!0}),c(this,l,m).call(this);const e=this.createElement();this.element.replaceWith(e),this.element=e},k=function(){if(this.game.eventBus?.emit("settings:close"),s(this,d)){s(this,d).call(this);return}this.destroy()};export{T as SettingsMenu};
//# sourceMappingURL=SettingsMenu-SIT1zZwB.js.map
