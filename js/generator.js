/* generator.js：問題づくり。難易度ごとのピース数・マス数は MODES で調整する */
"use strict";
function randPolyRaw(k){
  const cells=[[0,0]], set=new Set(["0,0"]);
  while(cells.length<k){
    const [x,y]=cells[rnd(cells.length)], [dx,dy]=DIRS[rnd(4)];
    const kk=K(x+dx,y+dy); if(!set.has(kk)){ set.add(kk); cells.push([x+dx,y+dy]); }
  }
  return normalize(cells);
}
function bbox(cells){ let w=0,h=0; for(const [x,y] of cells){w=Math.max(w,x+1);h=Math.max(h,y+1);} return [w,h]; }
function randPoly(k){
  for(let t=0;t<200;t++){
    const p=randPolyRaw(k), [w,h]=bbox(p);
    if(k>=4&&(w===1||h===1)) continue;   // 一直線はつまらないので除外
    return p;
  }
  return randPolyRaw(k);
}
/** 飛び地のある形：2つの部分を、ななめも含めて1マス以上はなして置く */
function randSplitPoly(k){
  for(let t=0;t<500;t++){
    const a=k>=5?2+rnd(k-3):1+rnd(k-1), b=k-a;
    const A=randPolyRaw(a), B=randPolyRaw(b);
    const dx=rnd(7)-3, dy=rnd(5)-1;
    const Bs=B.map(([x,y])=>[x+dx,y+dy]);
    const near=Bs.some(([x,y])=>A.some(([u,v])=>Math.abs(u-x)<=1&&Math.abs(v-y)<=1));
    if(near) continue;
    const shape=normalize([...A,...Bs]), [w,h]=bbox(shape);
    if(w>5||h>5) continue;
    return shape;
  }
  return normalize([[0,0],[1,0],[3,0],[3,1]]);
}
/** コピー（回転した向きも使う。裏返しは使わない）を n 個、くっつけて並べる */
function placeCopies(P0,n,compact){
  const oris=orientations(P0);
  const first=oris[rnd(oris.length)];
  const pieces=[first.map(c=>[...c])];
  const U=new Set(first.map(c=>K(...c)));
  for(let i=1;i<n;i++){
    const P=oris[rnd(oris.length)];
    const frontier=[];
    for(const s of U){ const [x,y]=s.split(",").map(Number);
      for(const [dx,dy] of DIRS){ const kk=K(x+dx,y+dy); if(!U.has(kk)) frontier.push([x+dx,y+dy]); } }
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const s of U){const [x,y]=s.split(",").map(Number);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    let best=null,bestScore=Infinity;
    const tried=new Set();
    for(const [fx,fy] of frontier) for(const [px,py] of P){
      const ox=fx-px, oy=fy-py, tk=K(ox,oy);
      if(tried.has(tk)) continue; tried.add(tk);
      const cells=P.map(([x,y])=>[x+ox,y+oy]);
      if(cells.some(c=>U.has(K(...c)))) continue;
      let contact=0, bx0=x0,bx1=x1,by0=y0,by1=y1;
      for(const [x,y] of cells){ for(const [dx,dy] of DIRS) if(U.has(K(x+dx,y+dy))) contact++;
        bx0=Math.min(bx0,x);bx1=Math.max(bx1,x);by0=Math.min(by0,y);by1=Math.max(by1,y); }
      const score=-contact*compact+Math.max(bx1-bx0,by1-by0)*0.8+Math.random()*3;
      if(score<bestScore){bestScore=score;best=cells;}
    }
    if(!best) return null;
    pieces.push(best); for(const c of best) U.add(K(...c));
  }
  let mx=Infinity,my=Infinity;
  for(const p of pieces) for(const [x,y] of p){mx=Math.min(mx,x);my=Math.min(my,y);}
  return pieces.map(p=>p.map(([x,y])=>[x-mx,y-my]));
}
const MODES={
  normal:{ label:"ふつう",     n:()=>3+rnd(2), k:()=>4+rnd(2) },
  hard:{   label:"むずかしい", n:()=>4+rnd(2), k:()=>6+rnd(2) },
  special:{label:"スペシャル", n:()=>3+rnd(2), k:()=>4+rnd(3) }
};
let lastStats=null;
function generate(mode){
  const t0=performance.now(); let tries=0;
  while(true){
    tries++;
    const m=MODES[mode];
    // 長くかかったら少し小さめにする
    const slow=performance.now()-t0>2500;
    const n=slow?3:m.n(), k=slow?Math.min(m.k(),5):m.k();
    // スペシャル：飛び地のある形とない形をまぜる（答えを見るまでどちらかわからない）
    const P=(mode==="special"&&Math.random()<0.6)?randSplitPoly(k):randPoly(k);
    const sol=placeCopies(P,n,mode==="special"?1.2:1.0);
    if(!sol) continue;
    const cells=sol.flat(), [W,H]=bbox(cells);
    if(W>11||H>11) continue;
    if(!connected(cells)) continue;   // 図形全体はひとまとまり（飛び地はピースだけ）
    const c=mode==="special"?countAnyShapeLoose(cells,n,k,2):countAnyShape(cells,n,k,2);
    if(c!==1) continue;
    lastStats={tries,ms:Math.round(performance.now()-t0)};
    return {mode,n,k,W,H,shape:P,solution:sol,region:new Set(cells.map(c=>K(...c)))};
  }
}
