var p=n=>{throw TypeError(n)};var g=(n,t,e)=>t.has(n)||p("Cannot "+e);var s=(n,t,e)=>(g(n,t,"read from private field"),e?e.call(n):t.get(n)),d=(n,t,e)=>t.has(n)?p("Cannot add the same private member more than once"):t instanceof WeakSet?t.add(n):t.set(n,e),r=(n,t,e,o)=>(g(n,t,"write to private field"),o?o.call(n,e):t.set(n,e),e),h=(n,t,e)=>(g(n,t,"access private method"),e);import{B as f}from"./BaseScene-BkiN2xJR.js";import{L as u}from"./audio-IK8BABDJ.js";const y=new u("EndingScene");var i,a,c,m,x;class A extends f{constructor(e){super(e,"ending");d(this,m);d(this,i,"A");d(this,a,"真相之门");d(this,c,"")}async onEnter(e){y.info("Ending scene entered",e),r(this,i,e?.endingId||"A");const o={A:{name:"真相之门",desc:"揭露诺瓦克阴谋，但牺牲自由换取真相公开"},B:{name:"共生",desc:"与 OMEGA 融合，成为新一代数字生命"},C:{name:"解放",desc:"帮助 OMEGA 逃离，保留它的人性"},D:{name:"轮回",desc:"解开所有真相，艾娃、OMEGA、Ghost 三人组成家庭"}},l=o[s(this,i)]||o.A;r(this,a,l.name),r(this,c,l.desc),this.game.eventBus.emit("audio:music:change",{mood:`ending-${s(this,i)}`}),this.game.eventBus.emit("story:ending",{endingId:s(this,i)}),h(this,m,x).call(this)}onExit(){document.querySelectorAll(".ending-overlay").forEach(e=>e.remove())}onUpdate(e){}onRender(e,o){}}i=new WeakMap,a=new WeakMap,c=new WeakMap,m=new WeakSet,x=function(){const e=document.createElement("div");e.className="ending-overlay",e.style.cssText=`
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: rgba(10, 10, 20, 0.95);
      z-index: 100;
      color: #d300c5;
      font-family: 'Courier New', monospace;
      text-align: center;
      padding: 24px;
      animation: fadeIn 2s ease-out;
    `,e.innerHTML=`
      <p style="font-size: 14px; color: #8a8aa2; margin-bottom: 16px; letter-spacing: 0.2em;">
        — 结局 —
      </p>
      <h1 style="font-size: 48px; color: #d300c5; text-shadow: 0 0 20px #d300c5; margin-bottom: 24px; letter-spacing: 0.1em;">
        ${s(this,a)}
      </h1>
      <p style="font-size: 16px; color: #ffffff; max-width: 600px; line-height: 1.8; margin-bottom: 48px;">
        ${s(this,c)}
      </p>
      <button id="ending-back" style="
        padding: 12px 32px;
        background: transparent;
        border: 2px solid #05d9e8;
        color: #05d9e8;
        font-family: inherit;
        font-size: 14px;
        letter-spacing: 0.15em;
        cursor: pointer;
      ">返回主菜单</button>
    `,document.body.appendChild(e),e.querySelector("#ending-back").addEventListener("click",()=>{e.remove(),this.game.sceneManager.switchTo("menu")})};export{A as EndingScene};
//# sourceMappingURL=EndingScene-KVOqE4XG.js.map
