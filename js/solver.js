/* solver.js：答えがいくつあるかを数える（出題前のチェック用）
   limit 個見つかった時点で打ち切る。答えが1つ＝limit 2 で数えて 1。 */
"use strict";
function makeGrid(cells){
  const list=cells.map(c=>[...c]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  const id=new Map(list.map((c,i)=>[K(...c),i]));
  const nb=list.map(([x,y])=>DIRS.map(([dx,dy])=>id.get(K(x+dx,y+dy))).filter(v=>v!==undefined));
  return {list,id,nb,N:list.length};
}
/** 向きごとに「走査順で最初のマス」を基準にした相対座標（CHECK の全向き） */
function relOris(shape){
  return orientations(shape,CHECK).map(o=>o.map(([x,y])=>[x-o[0][0],y-o[0][1]]));
}
/** 空きマスを、与えた形（全向き）でちょうど敷きつめる方法を数える */
function exactCover(g,free,left,oris,limit){
  if(left===0) return 1;
  let i=0; while(!free[i]) i++;
  const [x0,y0]=g.list[i];
  let cnt=0;
  for(const o of oris){
    const ids=[];
    let ok=true;
    for(const [dx,dy] of o){ const j=g.id.get(K(x0+dx,y0+dy)); if(j===undefined||!free[j]){ok=false;break;} ids.push(j); }
    if(!ok) continue;
    for(const j of ids) free[j]=0;
    cnt+=exactCover(g,free,left-ids.length,oris,limit-cnt);
    for(const j of ids) free[j]=1;
    if(cnt>=limit) break;
  }
  return cnt;
}
/** 形がヒミツの場合：k マスのつながった形なら何でもよいとして、全部の分け方を数える */
function countAnyShape(cells,n,k,limit=2){
  const g=makeGrid(cells);
  let cnt=0;
  const free=new Uint8Array(g.N);
  const compOk=()=>{ // 残りの島がどれも k の倍数か
    const seen=new Uint8Array(g.N);
    for(let s=0;s<g.N;s++){ if(!free[s]||seen[s]) continue;
      let size=0; const st=[s]; seen[s]=1;
      while(st.length){ const v=st.pop(); size++; for(const u of g.nb[v]) if(free[u]&&!seen[u]){seen[u]=1;st.push(u);} }
      if(size%k) return false; }
    return true;
  };
  const tryPiece=sub=>{
    free.fill(1); for(const v of sub) free[v]=0;
    if(!compOk()) return false;
    const shape=sub.map(v=>g.list[v]);
    cnt+=exactCover(g,free,g.N-k,relOris(shape),limit-cnt);
    return cnt>=limit;
  };
  // マス0（左上）を含む、つながった k マスをもれなく1回ずつ列挙（ESU 法）
  const extend=(sub,ext,nset)=>{
    if(sub.length===k) return tryPiece(sub);
    const e=ext.slice();
    while(e.length){
      const w=e.pop();
      const ne=e.slice(), ns=new Set(nset);
      for(const u of g.nb[w]){ if(!nset.has(u)) ne.push(u); ns.add(u); }
      sub.push(w);
      if(extend(sub,ne,ns)) return true;
      sub.pop();
    }
    return false;
  };
  extend([0],[...g.nb[0]],new Set([0,...g.nb[0]]));
  return cnt;
}

/** 形がヒミツで、ピースが離れていてもよい場合（スペシャル）：
    マス0を含む k マスの組み合わせを全部ためし、その形で残りを敷きつめられるか数える */
function countAnyShapeLoose(cells,n,k,limit=2){
  const g=makeGrid(cells);
  let cnt=0;
  const free=new Uint8Array(g.N), pick=[0];
  const rec=start=>{
    if(pick.length===k){
      free.fill(1); for(const v of pick) free[v]=0;
      cnt+=exactCover(g,free,g.N-k,relOris(pick.map(v=>g.list[v])),limit-cnt);
      return cnt>=limit;
    }
    for(let v=start; v<=g.N-(k-pick.length); v++){
      pick.push(v);
      if(rec(v+1)) return true;
      pick.pop();
    }
    return false;
  };
  rec(1);
  return cnt;
}
