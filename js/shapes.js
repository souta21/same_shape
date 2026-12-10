/* shapes.js：形のあつかい（向きの変換・「同じ形」の判定・つながり判定）
   どの形を「同じ形」とみなすかは ALLOWED で決まる。 */
"use strict";
const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
const K = (x,y) => x + "," + y;
const rnd = n => Math.floor(Math.random()*n);

/* ルール：回転（90・180・270度）した形は「同じ形」。裏返し（左右反転）した形は「別の形」。 */
const ALLOWED = [ ([x,y])=>[x,y], ([x,y])=>[-y,x], ([x,y])=>[-x,-y], ([x,y])=>[y,-x] ];
/* 出題チェック用：90度回転や裏返しまで認めても答えが1つになるか確かめる。
   こうしておけば、ルールを勘ちがいして裏返しを使っても「別の正解」は見つからない。 */
const CHECK = [
  ([x,y])=>[x,y], ([x,y])=>[-y,x], ([x,y])=>[-x,-y], ([x,y])=>[y,-x],
  ([x,y])=>[-x,y], ([x,y])=>[x,-y], ([x,y])=>[y,x], ([x,y])=>[-y,-x]
];
function normalize(cells){
  let mx=Infinity,my=Infinity;
  for(const [x,y] of cells){ if(x<mx)mx=x; if(y<my)my=y; }
  return cells.map(([x,y])=>[x-mx,y-my]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}
const key = cells => cells.map(c=>c.join(",")).join(";");
/** 同じ形かどうかの代表形（回転は同一視、裏返しは区別） */
function canon(cells){
  let best=null;
  for(const t of ALLOWED){ const s=key(normalize(cells.map(t))); if(best===null||s<best) best=s; }
  return best;
}
function orientations(cells,trans=ALLOWED){
  const seen=new Map();
  for(const t of trans){ const n=normalize(cells.map(t)); seen.set(key(n),n); }
  return [...seen.values()];
}
function connected(cells){
  if(!cells.length) return false;
  const set=new Set(cells.map(([x,y])=>K(x,y)));
  const st=[cells[0]], seen=new Set([K(...cells[0])]);
  while(st.length){
    const [x,y]=st.pop();
    for(const [dx,dy] of DIRS){ const k=K(x+dx,y+dy); if(set.has(k)&&!seen.has(k)){seen.add(k);st.push([x+dx,y+dy]);} }
  }
  return seen.size===cells.length;
}
