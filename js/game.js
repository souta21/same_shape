/* game.js：画面・操作・正解判定・保存（localStorage） */
"use strict";
(() => {
const COLORS = ["#ff9f80","#7cc6fe","#a3e07c","#ffd166","#c9a7ff","#7ee0d2","#ff9ecb","#c8b28c","#9fb4ff"];
const $ = id => document.getElementById(id);

const store={get(k,d){try{const v=localStorage.getItem("onaji."+k);return v===null?d:JSON.parse(v);}catch{return d;}},
             set(k,v){try{localStorage.setItem("onaji."+k,JSON.stringify(v));}catch{}}};
let mode=store.get("mode","normal"); if(!MODES[mode]) mode="normal";
let P=null, assign=new Map(), cur=0, undoStack=[], solved=false, revealed=false, busy=false;
let t0=0, timer=null, hintCells=null, hintTimer=null;
const stageOf=m=>store.get("stage."+m,1), clearedOf=m=>store.get("cleared."+m,0);

const cv=$("cv"), ctx=cv.getContext("2d");
let cell=40; const pad=6;

function newPuzzle(){
  busy=true; clearInterval(timer);
  $("overlay").classList.remove("show"); $("loading").classList.add("show");
  cv.style.visibility="hidden"; setMsg("");
  for(const b of $("modes").children) b.classList.toggle("sel",b.dataset.mode===mode);
  $("stage").textContent=stageOf(mode); $("cleared").textContent=clearedOf(mode);
  setTimeout(()=>{
    P=generate(mode); busy=false;
    assign=new Map(); undoStack=[]; solved=false; revealed=false; cur=0; hintCells=null;
    $("loading").classList.remove("show"); cv.style.visibility="visible";
    const sp=mode==="special";
    $("task").classList.toggle("special",sp);
    $("taskText").innerHTML=`この図形（<b>${P.n*P.k}</b>マス）を <strong>${P.n}つ</strong> の同じ形に分けよう。1ピース <strong>${P.k}</strong> マス。`
      +(sp?`<br>★ ピースに<b>飛び地（離れた部分）があるかもしれない</b>よ。`:"");
    $("note").textContent="※ 答えは1つだけ。ピースは回転していることがありますが、左右反転（裏返し）はしていません。";
    buildPalette(); layout();
    t0=Date.now(); timer=setInterval(tick,250); tick();
  },30);
}
function tick(){ const s=Math.floor((Date.now()-t0)/1000); $("time").textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; }

function buildPalette(){
  const pal=$("palette"); pal.innerHTML="";
  for(let i=0;i<P.n;i++){
    const b=document.createElement("button"); b.className="chip"; b.dataset.i=i;
    b.innerHTML=`<span class="sw" style="background:${COLORS[i]}"></span><span class="cnt"></span>`;
    b.onclick=()=>select(i); pal.appendChild(b);
  }
  const e=document.createElement("button"); e.className="chip eraser"; e.dataset.i=-1;
  e.innerHTML=`<span class="sw"></span>けす`; e.onclick=()=>select(-1); pal.appendChild(e);
  updatePalette();
}
function select(i){ cur=i; updatePalette(); }
function counts(){ const c=Array(P.n).fill(0); for(const v of assign.values()) c[v]++; return c; }
function updatePalette(){
  const c=counts();
  for(const b of $("palette").children){
    const i=+b.dataset.i; b.classList.toggle("sel",i===cur);
    if(i>=0){ b.querySelector(".cnt").textContent=`${c[i]}/${P.k}`;
      b.classList.toggle("over",c[i]>P.k); b.classList.toggle("full",c[i]===P.k); }
  }
}

/* ---------- 描画 ---------- */
function css(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim();}
function setupCanvas(c,w,h){ const dpr=window.devicePixelRatio||1; c.width=w*dpr; c.height=h*dpr; c.style.width=w+"px"; c.style.height=h+"px";
  const x=c.getContext("2d"); x.setTransform(dpr,0,0,dpr,0,0); return x; }
function layout(){
  if(!P) return;
  const boardW=$("board").clientWidth-24;
  const maxH=Math.max(260,window.innerHeight*0.55);
  cell=Math.floor(Math.min(64,(boardW-2*pad)/P.W,(maxH-2*pad)/P.H));
  cell=Math.max(cell,22);
  setupCanvas(cv,P.W*cell+2*pad,P.H*cell+2*pad); draw();
}
function draw(){
  if(!P) return;
  ctx.clearRect(0,0,cv.width,cv.height);
  const cCell=css("--cell"), cGrid=css("--grid"), cOuter=css("--outer");
  for(const s of P.region){
    const [x,y]=s.split(",").map(Number), a=assign.get(s);
    ctx.fillStyle=a===undefined?cCell:COLORS[a];
    ctx.fillRect(pad+x*cell,pad+y*cell,cell,cell);
  }
  ctx.strokeStyle=cGrid; ctx.lineWidth=1; ctx.beginPath();
  for(const s of P.region){ const [x,y]=s.split(",").map(Number);
    ctx.rect(pad+x*cell+.5,pad+y*cell+.5,cell-1,cell-1); }
  ctx.stroke();
  const edge=(x1,y1,x2,y2)=>{ctx.moveTo(pad+x1*cell,pad+y1*cell);ctx.lineTo(pad+x2*cell,pad+y2*cell);};
  const outline=set=>{ for(const s of set){ const [x,y]=s.split(",").map(Number);
    if(!set.has(K(x-1,y))) edge(x,y,x,y+1);
    if(!set.has(K(x+1,y))) edge(x+1,y,x+1,y+1);
    if(!set.has(K(x,y-1))) edge(x,y,x+1,y);
    if(!set.has(K(x,y+1))) edge(x,y+1,x+1,y+1); } };
  ctx.lineCap="round";
  ctx.strokeStyle=cOuter; ctx.globalAlpha=.55; ctx.lineWidth=Math.max(2,cell*.07); ctx.beginPath();
  for(const s of P.region){ const [x,y]=s.split(",").map(Number), a=assign.get(s);
    if(a===undefined) continue;
    const r=assign.get(K(x+1,y)), d=assign.get(K(x,y+1));
    if(r!==undefined && r!==a) edge(x+1,y,x+1,y+1);
    if(d!==undefined && d!==a) edge(x,y+1,x+1,y+1);
  }
  ctx.stroke(); ctx.globalAlpha=1;
  ctx.lineWidth=Math.max(3,cell*.1); ctx.beginPath(); outline(P.region); ctx.stroke();
  if(hintCells){
    ctx.strokeStyle=css("--accent"); ctx.lineWidth=Math.max(3,cell*.12); ctx.setLineDash([cell*.25,cell*.15]);
    ctx.beginPath(); outline(new Set(hintCells.map(c=>K(...c)))); ctx.stroke(); ctx.setLineDash([]);
  }
}

/* ---------- 操作 ---------- */
let dragging=false, paintMode=null, strokeChanged=false;
function cellAt(e){
  const r=cv.getBoundingClientRect();
  const x=Math.floor((e.clientX-r.left-pad)/cell), y=Math.floor((e.clientY-r.top-pad)/cell);
  return P.region.has(K(x,y))?K(x,y):null;
}
function apply(k){
  if(!k) return;
  const before=assign.get(k);
  if(paintMode==="erase"){ if(before===undefined) return; assign.delete(k); }
  else { if(before===cur) return; assign.set(k,cur); }
  strokeChanged=true; draw(); updatePalette();
}
const locked=()=>busy||solved||revealed||!P;
cv.addEventListener("pointerdown",e=>{
  if(locked()) return;
  const k=cellAt(e); if(!k) return;
  e.preventDefault(); cv.setPointerCapture(e.pointerId);
  undoStack.push(new Map(assign)); if(undoStack.length>200) undoStack.shift();
  dragging=true; strokeChanged=false;
  paintMode=(cur===-1||e.button===2||assign.get(k)===cur)?"erase":"paint";
  apply(k);
});
cv.addEventListener("pointermove",e=>{ if(dragging) apply(cellAt(e)); });
const end=()=>{ if(!dragging) return; dragging=false; if(!strokeChanged) undoStack.pop(); else check(); };
cv.addEventListener("pointerup",end); cv.addEventListener("pointercancel",end);
cv.addEventListener("contextmenu",e=>e.preventDefault());

function setMsg(t,cls=""){ const m=$("msg"); m.textContent=t; m.className="msg "+cls; }
function check(){
  const c=counts();
  if(c.some(v=>v>P.k)){ setMsg(`1ピースは ${P.k} マスまで。多すぎる色があるよ。`,"bad"); return; }
  if(assign.size<P.region.size){ setMsg(`のこり ${P.region.size-assign.size} マス`); return; }
  const pieces=Array.from({length:P.n},()=>[]);
  for(const [s,v] of assign) pieces[v].push(s.split(",").map(Number));
  // スペシャルは飛び地のピースなので「つながっているか」は見ない
  if(P.mode!=="special" && pieces.some(p=>!connected(p))){ setMsg("つながっていないピースがあるよ。","bad"); return; }
  const shapes=new Set(pieces.map(canon));
  if(shapes.size>1){ setMsg(`${shapes.size}種類の形がまざってるよ。ぜんぶ同じ形にしよう。`,"bad"); return; }
  win();
}
function win(){
  solved=true; clearInterval(timer);
  const cl=clearedOf(mode)+1; store.set("cleared."+mode,cl); $("cleared").textContent=cl;
  setMsg("せいかい！","ok");
  $("clearText").textContent=`${MODES[mode].label} ステージ ${stageOf(mode)} を ${$("time").textContent} でクリア`;
  $("overlay").classList.add("show");
}
function next(){ store.set("stage."+mode,stageOf(mode)+1); newPuzzle(); }

$("nextBtn").onclick=next;
for(const b of $("modes").children) b.onclick=()=>{ if(busy) return; mode=b.dataset.mode; store.set("mode",mode); newPuzzle(); };
$("undoBtn").onclick=()=>{ if(locked()||!undoStack.length) return; assign=undoStack.pop(); draw(); updatePalette(); setMsg(""); };
$("clearBtn").onclick=()=>{ if(locked()||!assign.size) return; undoStack.push(new Map(assign)); assign=new Map(); draw(); updatePalette(); setMsg(""); };
$("hintBtn").onclick=()=>{
  if(locked()) return;
  const c=counts();
  const wrong=P.solution.filter(p=>{ const v=assign.get(K(...p[0])); return v===undefined||p.some(q=>assign.get(K(...q))!==v)||c[v]!==P.k; });
  const pool=wrong.length?wrong:P.solution;
  hintCells=pool[rnd(pool.length)]; draw(); setMsg("点線で囲んだマスが、答えのピース1つ分だよ。");
  clearTimeout(hintTimer); hintTimer=setTimeout(()=>{hintCells=null;draw();},2500);
};
$("ansBtn").onclick=()=>{
  if(locked()) return;
  revealed=true; clearInterval(timer); assign=new Map();
  P.solution.forEach((p,i)=>p.forEach(c=>assign.set(K(...c),i)));
  draw(); updatePalette(); setMsg("これが答えです（答えはこの1つだけ）。「別の問題」で次へ。");
};
$("skipBtn").onclick=()=>{ if(busy) return; if(solved) next(); else newPuzzle(); };
window.addEventListener("keydown",e=>{
  if(!P||busy) return;
  if(e.key>="1"&&e.key<="9"){ const i=+e.key-1; if(i<P.n) select(i); }
  else if(e.key==="0"||e.key==="e") select(-1);
  else if(e.key==="z"||e.key==="Z") $("undoBtn").click();
  else if(e.key==="Enter"&&solved) next();
});
let rt; window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(layout,100);});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",draw);

newPuzzle();
})();
