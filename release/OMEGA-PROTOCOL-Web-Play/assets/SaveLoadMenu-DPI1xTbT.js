var N=Object.defineProperty;var $=a=>{throw TypeError(a)};var w=(a,e,s)=>e in a?N(a,e,{enumerable:!0,configurable:!0,writable:!0,value:s}):a[e]=s;var b=(a,e,s)=>w(a,typeof e!="symbol"?e+"":e,s),u=(a,e,s)=>e.has(a)||$("Cannot "+s);var l=(a,e,s)=>(u(a,e,"read from private field"),s?s.call(a):e.get(a)),m=(a,e,s)=>e.has(a)?$("Cannot add the same private member more than once"):e instanceof WeakSet?e.add(a):e.set(a,s),p=(a,e,s,t)=>(u(a,e,"write to private field"),t?t.call(a,s):e.set(a,s),s),n=(a,e,s)=>(u(a,e,"access private method"),s);import{U as I,T as f}from"./engine-BFADti2q.js";import{L as C}from"./audio-IK8BABDJ.js";const H=new C("SaveLoadMenu");var v,r,h,o,y,T,E,A,L,g,O,M,S;class U extends I{constructor(s,t="load",i=null){super();m(this,o);b(this,"game");m(this,v,"load");m(this,r,[]);m(this,h);this.game=s,p(this,v,t),p(this,h,typeof i=="function"?i:null)}createElement(){p(this,r,this.game.saveManager?.listSaves()||[]);const s=document.createElement("div");return s.className="save-load-overlay",s.innerHTML=`
      <div class="save-load-backdrop"></div>
      <div class="save-load-container">
        <div class="save-load-header">
          <h1 class="save-load-title">${l(this,v)==="load"?"ARCHIVE // LOAD SESSION":"ARCHIVE // WRITE SESSION"}</h1>
          <button class="save-load-close" data-action="close">✕</button>
        </div>
        <div class="save-load-content">
          ${n(this,o,y).call(this)}
          ${n(this,o,T).call(this)}
        </div>
      </div>
    `,n(this,o,E).call(this,s),s}}v=new WeakMap,r=new WeakMap,h=new WeakMap,o=new WeakSet,y=function(){return`
      <section class="save-section">
        <h2 class="save-section-title">MANUAL ARCHIVES</h2>
        <div class="save-slots">
          ${[0,1,2].map(t=>{const i=l(this,r).find(c=>c.slot===t&&c.type==="manual");return i?`
          <div class="save-slot save-slot-filled" data-slot="${t}" data-type="manual">
            <div class="save-slot-header">
              <span class="save-slot-number">SLOT ${String(t+1).padStart(2,"0")}</span>
              <span class="save-slot-type">MANUAL</span>
            </div>
            <div class="save-slot-info">
              <div class="save-slot-name">${i.name}</div>
              <div class="save-slot-meta">
                <span>Ch.${i.chapter}</span>
                <span>·</span>
                <span>${f.format(i.playTime)}</span>
                <span>·</span>
                <span>${new Date(i.timestamp).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</span>
              </div>
            </div>
            <div class="save-slot-actions">
              ${l(this,v)==="load"?`<button class="save-slot-btn save-slot-btn-load" data-action="load" data-slot="${t}">LOAD</button>`:`<button class="save-slot-btn save-slot-btn-save" data-action="save" data-slot="${t}">OVERWRITE</button>
                   <button class="save-slot-btn save-slot-btn-delete" data-action="delete" data-slot="${t}">DELETE</button>`}
            </div>
          </div>
        `:`
          <div class="save-slot save-slot-empty" data-slot="${t}">
            <div class="save-slot-header">
              <span class="save-slot-number">SLOT ${String(t+1).padStart(2,"0")}</span>
              <span class="save-slot-type">EMPTY</span>
            </div>
            <div class="save-slot-info">
              <div class="save-slot-empty-text">[ EMPTY SLOT ]</div>
            </div>
            ${l(this,v)==="save"?`<div class="save-slot-actions">
                   <button class="save-slot-btn save-slot-btn-save" data-action="save" data-slot="${t}">WRITE</button>
                 </div>`:""}
          </div>
        `}).join("")}
        </div>
      </section>
    `},T=function(){const s=l(this,r).filter(t=>t.type==="auto").sort((t,i)=>i.timestamp-t.timestamp).slice(0,10);return s.length===0?`
        <section class="save-section">
          <h2 class="save-section-title">AUTO SNAPSHOTS</h2>
          <div class="save-empty">NO AUTO SNAPSHOTS</div>
        </section>
      `:`
      <section class="save-section">
        <h2 class="save-section-title">AUTO SNAPSHOTS</h2>
        <div class="save-list">
          ${s.map(t=>`
            <div class="save-list-item" data-slot="${t.slot}" data-type="auto">
              <div class="save-list-info">
                <div class="save-list-name">${t.name}</div>
                <div class="save-list-meta">
                  <span>Ch.${t.chapter}</span>
                  <span>·</span>
                  <span>${f.format(t.playTime)}</span>
                </div>
              </div>
              <div class="save-list-actions">
                <button class="save-slot-btn save-slot-btn-load" data-action="load" data-slot="${t.slot}">LOAD</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `},E=function(s){s.querySelectorAll("[data-action]").forEach(t=>{t.addEventListener("click",()=>n(this,o,A).call(this,t))})},A=function(s){const t=s.dataset.action,i=s.dataset.slot,c=s.closest("[data-type]")?.dataset.type,d=c==="auto"?i:parseInt(i,10);switch(H.info(`SaveLoadMenu action: ${t}, slot: ${d}, type: ${c}`),t){case"load":n(this,o,L).call(this,d,c);break;case"save":n(this,o,O).call(this,d);break;case"delete":confirm("确定要删除这个存档吗？")&&(this.game.saveManager?.deleteSave(d),n(this,o,S).call(this));break;case"close":n(this,o,g).call(this),this.game.eventBus?.emit("save-load:close");break}},L=function(s,t){const i=t==="auto"?String(s):Number(s);if(this.game.saveManager?.load(i)){this.game.eventBus?.emit("toast:show",{title:"✓ 存档已加载",message:"正在恢复进度..."}),n(this,o,g).call(this);const d=this.game.variables.get("current_chapter",1);this.game.sceneManager.switchTo("game",{chapter:d})}else this.game.eventBus?.emit("toast:show",{title:"✗ 加载失败",message:"存档可能已损坏"})},g=function(){if(l(this,h)){l(this,h).call(this);return}this.destroy()},O=function(s){this.game.saveManager?.save(s,n(this,o,M).call(this))&&(this.game.eventBus?.emit("toast:show",{title:"✓ 已保存",message:`槽位 ${s+1}`}),n(this,o,S).call(this))},M=function(){const s=this.game.variables.get("current_chapter",1),t=new Date;return`Ch.${s} - ${t.getMonth()+1}/${t.getDate()} ${t.getHours()}:${String(t.getMinutes()).padStart(2,"0")}`},S=function(){if(!this.element)return;const s=this.createElement();this.element.replaceWith(s),this.element=s};export{U as SaveLoadMenu};
//# sourceMappingURL=SaveLoadMenu-DPI1xTbT.js.map
