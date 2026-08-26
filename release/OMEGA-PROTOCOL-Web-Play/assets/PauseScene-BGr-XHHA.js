const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./SaveLoadMenu-DPI1xTbT.js","./engine-BFADti2q.js","./audio-IK8BABDJ.js","./SettingsMenu-SIT1zZwB.js"])))=>i.map(i=>d[i]);
var S=a=>{throw TypeError(a)};var g=(a,n,s)=>n.has(a)||S("Cannot "+s);var e=(a,n,s)=>(g(a,n,"read from private field"),s?s.call(a):n.get(a)),d=(a,n,s)=>n.has(a)?S("Cannot add the same private member more than once"):n instanceof WeakSet?n.add(a):n.set(a,s),l=(a,n,s,i)=>(g(a,n,"write to private field"),i?i.call(a,s):n.set(a,s),s),o=(a,n,s)=>(g(a,n,"access private method"),s);import{_ as w}from"./engine-BFADti2q.js";import{B as _}from"./BaseScene-BkiN2xJR.js";import{L as M}from"./audio-IK8BABDJ.js";const y=new M("PauseScene");var u,m,c,r,p,h,t,E,L,f,v,b,T;class I extends _{constructor(s){super(s,"pause");d(this,t);d(this,u);d(this,m);d(this,c,null);d(this,r,null);d(this,p,null);d(this,h,null)}async onEnter(){y.info("Pause scene entered"),this.game.loop?.pause(),l(this,u,document.createElement("div")),e(this,u).className="pause-overlay",e(this,u).innerHTML=`
      <div class="pause-backdrop"></div>
      <div class="pause-container">
        <h1 class="pause-title">SESSION HALTED</h1>
        <div class="pause-menu">
          <button class="pause-btn pause-btn-resume" data-action="resume">
            <span class="pause-btn-icon">[01]</span>
            <span class="pause-btn-text">RESUME</span>
            <span class="pause-btn-hint">ESC</span>
          </button>
          <button class="pause-btn" data-action="save">
            <span class="pause-btn-icon">[02]</span>
            <span class="pause-btn-text">WRITE ARCHIVE</span>
          </button>
          <button class="pause-btn" data-action="load">
            <span class="pause-btn-icon">[03]</span>
            <span class="pause-btn-text">LOAD ARCHIVE</span>
          </button>
          <button class="pause-btn" data-action="settings">
            <span class="pause-btn-icon">[04]</span>
            <span class="pause-btn-text">SYSTEM SETTINGS</span>
          </button>
          <button class="pause-btn pause-btn-danger" data-action="quit">
            <span class="pause-btn-icon">[05]</span>
            <span class="pause-btn-text">TERMINATE SESSION</span>
          </button>
        </div>
        <div class="pause-footer">
          <span>OMEGA PROTOCOL v1.0.0</span>
        </div>
      </div>
    `,document.body.appendChild(e(this,u)),e(this,u).querySelectorAll("[data-action]").forEach(s=>{s.addEventListener("click",()=>o(this,t,E).call(this,s.dataset.action))}),l(this,m,s=>{s.key==="Escape"&&(s.preventDefault(),e(this,p)?o(this,t,v).call(this):e(this,c)?o(this,t,b).call(this):o(this,t,E).call(this,"resume"))}),window.addEventListener("keydown",e(this,m)),this.game.eventBus?.emit("audio:pause",{})}onPause(){}onResume(){}async onExit(){this.game.loop?.resume(),e(this,m)&&(window.removeEventListener("keydown",e(this,m)),l(this,m,null)),o(this,t,b).call(this),o(this,t,v).call(this),e(this,u)?.remove(),l(this,u,null),this.game.eventBus?.emit("audio:resume",{})}onUpdate(s){}onRender(s,i){s.fillStyle="rgba(10, 10, 20, 0.85)",s.fillRect(0,0,1280,720)}}u=new WeakMap,m=new WeakMap,c=new WeakMap,r=new WeakMap,p=new WeakMap,h=new WeakMap,t=new WeakSet,E=async function(s){switch(y.info(`Pause action: ${s}`),s){case"resume":await this.game.sceneManager.pop();break;case"save":await this.game.saveManager.save(0,`手动存档 - ${new Date().toLocaleString("zh-CN")}`),o(this,t,T).call(this,"ARCHIVE WRITTEN // SLOT 00");break;case"load":await o(this,t,L).call(this);break;case"settings":await o(this,t,f).call(this);break;case"quit":confirm(`确定要退出到主菜单吗？
（未保存进度会丢失）`)&&await this.game.sceneManager.switchTo("menu");break}},L=async function(){const{SaveLoadMenu:s}=await w(async()=>{const{SaveLoadMenu:i}=await import("./SaveLoadMenu-DPI1xTbT.js");return{SaveLoadMenu:i}},__vite__mapDeps([0,1,2]),import.meta.url);o(this,t,b).call(this),l(this,c,new s(this.game,"load",()=>o(this,t,b).call(this))),e(this,c).show(),l(this,r,document.createElement("div")),e(this,r).className="overlay-host",document.body.appendChild(e(this,r)),requestAnimationFrame(()=>e(this,r)?.appendChild(e(this,c).element))},f=async function(){const{SettingsMenu:s}=await w(async()=>{const{SettingsMenu:i}=await import("./SettingsMenu-SIT1zZwB.js");return{SettingsMenu:i}},__vite__mapDeps([3,1,2]),import.meta.url);o(this,t,v).call(this),l(this,p,new s(this.game,()=>o(this,t,v).call(this))),e(this,p).show(),l(this,h,document.createElement("div")),e(this,h).className="overlay-host",document.body.appendChild(e(this,h)),requestAnimationFrame(()=>e(this,h)?.appendChild(e(this,p).element))},v=function(){e(this,p)?.destroy(),l(this,p,null),e(this,h)?.remove(),l(this,h,null)},b=function(){e(this,c)?.destroy(),l(this,c,null),e(this,r)?.remove(),l(this,r,null)},T=function(s){if(!e(this,u))return;let i=e(this,u).querySelector(".pause-toast");i||(i=document.createElement("div"),i.className="pause-toast",e(this,u).querySelector(".pause-container").appendChild(i)),i.textContent=s,i.classList.add("visible"),setTimeout(()=>i.classList.remove("visible"),2e3)};export{I as PauseScene};
//# sourceMappingURL=PauseScene-BGr-XHHA.js.map
