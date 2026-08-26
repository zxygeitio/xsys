const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./SaveLoadMenu-DPI1xTbT.js","./engine-BFADti2q.js","./audio-IK8BABDJ.js","./SettingsMenu-SIT1zZwB.js"])))=>i.map(i=>d[i]);
var O=a=>{throw TypeError(a)};var L=(a,t,e)=>t.has(a)||O("Cannot "+e);var s=(a,t,e)=>(L(a,t,"read from private field"),e?e.call(a):t.get(a)),m=(a,t,e)=>t.has(a)?O("Cannot add the same private member more than once"):t instanceof WeakSet?t.add(a):t.set(a,e),o=(a,t,e,n)=>(L(a,t,"write to private field"),n?n.call(a,e):t.set(a,e),e),r=(a,t,e)=>(L(a,t,"access private method"),e);import{U as k,_ as S}from"./engine-BFADti2q.js";import{B as R}from"./BaseScene-BkiN2xJR.js";import{L as _}from"./audio-IK8BABDJ.js";class N extends k{constructor(t){super(),this.config=t}createElement(){const t=document.createElement("button");t.className=`ui-button ${this.config.className||""}`,t.textContent=this.config.text,this.config.disabled&&(t.disabled=!0),this.config.hint&&(t.title=this.config.hint);const e=()=>t.classList.add("pressed"),n=()=>t.classList.remove("pressed");return t.addEventListener("mousedown",e),t.addEventListener("mouseup",n),t.addEventListener("mouseleave",n),t.addEventListener("touchstart",e,{passive:!0}),t.addEventListener("touchend",n),t.addEventListener("click",()=>{t.disabled||(this.config.onClick?.(),window.dispatchEvent(new CustomEvent("omega:button-click")))}),t}setDisabled(t){this.config.disabled=t,this.element&&(this.element.disabled=t)}setText(t){this.config.text=t,this.element&&(this.element.textContent=t)}}const y=new _("MenuScene");var d,E,h,u,c,v,p,i,C,T,M,x,A,w,b,I;class B extends R{constructor(e){super(e,"menu");m(this,i);m(this,d);m(this,E,[]);m(this,h,null);m(this,u,null);m(this,c,null);m(this,v,null);m(this,p,null)}async onEnter(){y.info("Menu scene entered");try{r(this,i,C).call(this),this.game.audioManager?.init(),this.game.eventBus?.emit("audio:music:change",{mood:"menu"}),this.game.eventBus?.emit("state:menu"),y.info("Menu UI created")}catch(e){y.error("Menu onEnter error:",e)}}onExit(){var e;(e=s(this,p))==null||e.call(this),o(this,p,null),r(this,i,b).call(this),s(this,E).forEach(n=>n.destroy()),o(this,E,[]),s(this,d)?.remove(),o(this,d,null)}onUpdate(e){}onRender(e,n){}}d=new WeakMap,E=new WeakMap,h=new WeakMap,u=new WeakMap,c=new WeakMap,v=new WeakMap,p=new WeakMap,i=new WeakSet,C=function(){o(this,d,document.createElement("div")),s(this,d).className="menu-container",s(this,d).innerHTML=`
      <div class="menu-bg"></div>
      <div class="menu-content">
        <header class="menu-masthead">
          <div>
            <h1 class="menu-title">OMEGA PROTOCOL</h1>
            <p class="menu-subtitle">DECRYPTION SHELL // OPERATOR CONSOLE</p>
          </div>
          <p class="menu-session-badge">GUEST // NODE_01</p>
        </header>
        <div class="menu-workspace">
          <section class="menu-control-panel" aria-label="会话操作">
            <p class="menu-section-label">SESSION CONTROL</p>
            <div class="menu-buttons"></div>
          </section>
          <aside class="menu-readout" aria-label="系统状态">
            <p class="menu-section-label">SYSTEM READOUT</p>
            <dl>
              <div><dt>LINK</dt><dd><span class="menu-status-dot"></span>SECURE</dd></div>
              <div><dt>PROFILE</dt><dd>OPERATOR / GUEST</dd></div>
              <div><dt>ARCHIVE</dt><dd>LOCAL // READY</dd></div>
              <div><dt>PROTOCOL</dt><dd>OMEGA-01</dd></div>
            </dl>
            <p class="menu-readout-note">SELECT A COMMAND TO INITIALIZE A SESSION.</p>
          </aside>
        </div>
        <p class="menu-footer">BUILD 1.0.0 // LOCAL SESSION</p>
      </div>
    `,s(this,d).style.cssText=`
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #070907;
      z-index: 50;
      font-family: 'Courier New', monospace;
      animation: fadeIn 1s ease-out;
      pointer-events: none;
    `,s(this,d).setAttribute("aria-busy","true"),document.body.appendChild(s(this,d));const e=s(this,d).querySelector(".menu-buttons");o(this,p,this.game.eventBus?.on("scene:ready",({name:g})=>{var l;g==="menu"&&(s(this,d)?.style.setProperty("pointer-events","auto"),s(this,d)?.setAttribute("aria-busy","false"),(l=s(this,p))==null||l.call(this),o(this,p,null))})||null);const n=r(this,i,T).call(this);[{text:n?"继续游戏":"开始游戏",onClick:()=>r(this,i,M).call(this)},...n?[{text:"读取存档",onClick:()=>r(this,i,x).call(this)}]:[],{text:"设置",onClick:()=>r(this,i,A).call(this)},{text:"制作人员",onClick:()=>r(this,i,I).call(this)}].forEach(g=>{const l=new N(g);l.element=l.createElement(),l.element.classList.add("menu-button"),l.element.style.cssText=`
        display: block;
        width: 240px;
        margin: 8px auto;
        padding: 14px 24px;
        background: transparent;
        border: 0;
        color: inherit;
        font-family: inherit;
        font-size: 16px;
        letter-spacing: 0.15em;
        cursor: pointer;
        text-align: center;
        transition: all 0.2s;
      `,l.show(),e.appendChild(l.element),s(this,E).push(l)})},T=function(){return this.game.saveManager.listSaves().length>0},M=async function(){y.info("Starting game"),await this.game.sceneManager.switchTo("game",{chapter:1})},x=async function(){const{SaveLoadMenu:e}=await S(async()=>{const{SaveLoadMenu:n}=await import("./SaveLoadMenu-DPI1xTbT.js");return{SaveLoadMenu:n}},__vite__mapDeps([0,1,2]),import.meta.url);s(this,h)&&s(this,h).destroy(),o(this,h,new e(this.game,"load",()=>r(this,i,b).call(this))),r(this,i,w).call(this,s(this,h))},A=async function(){const{SettingsMenu:e}=await S(async()=>{const{SettingsMenu:n}=await import("./SettingsMenu-SIT1zZwB.js");return{SettingsMenu:n}},__vite__mapDeps([3,1,2]),import.meta.url);s(this,u)&&s(this,u).destroy(),o(this,u,new e(this.game,()=>r(this,i,b).call(this))),r(this,i,w).call(this,s(this,u))},w=function(e){s(this,c)&&s(this,c).remove(),e.show(),o(this,c,document.createElement("div")),s(this,c).className="overlay-host",document.body.appendChild(s(this,c)),requestAnimationFrame(()=>{s(this,c).appendChild(e.element)}),o(this,v,n=>{n.key==="Escape"&&r(this,i,b).call(this)}),window.addEventListener("keydown",s(this,v))},b=function(){s(this,c)&&(s(this,c).remove(),o(this,c,null)),s(this,h)&&(s(this,h).destroy(),o(this,h,null)),s(this,u)&&(s(this,u).destroy(),o(this,u,null)),s(this,v)&&(window.removeEventListener("keydown",s(this,v)),o(this,v,null))},I=function(){const e=document.createElement("div");e.className="credits-overlay",e.innerHTML=`
      <div class="credits-backdrop"></div>
      <div class="credits-container">
        <h2 class="credits-title">OMEGA PROTOCOL</h2>
        <p class="credits-subtitle">SYSTEM ARCHIVE // CREDITS</p>
        <div class="credits-section">
          <h3>开发</h3>
          <p>游戏设计 / 程序 / 美术 / 剧情</p>
        </div>
        <div class="credits-section">
          <h3>设计方向</h3>
          <p>命令行终端 · 数字档案 · 故障分析</p>
        </div>
        <div class="credits-section">
          <h3>技术栈</h3>
          <p>纯 JavaScript + HTML5 Canvas + Web Audio API</p>
        </div>
        <p class="credits-version">v1.0.0 · 2026</p>
        <button class="credits-close">关闭</button>
      </div>
    `,document.body.appendChild(e);const n=()=>{e.remove(),window.removeEventListener("keydown",f)};e.querySelector(".credits-close").addEventListener("click",n);const f=g=>{g.key==="Escape"&&n()};window.addEventListener("keydown",f)};export{B as MenuScene};
//# sourceMappingURL=MenuScene-msFHVWO9.js.map
