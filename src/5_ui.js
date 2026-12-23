/* ================= 存檔 ================= */
function fresh(){
  G={v:1,day:1,ch:1,res:{food:24,water:24,med:6,parts:14,ammo:12,bat:1000,core:0,serum:0},fort:55,fac:{wall:1,beds:0,kitchen:0,clinic:0,rain:1,garden:0,radio:0},base:'store',clear:{},chDay:{1:1},dun:{},gpity:0,inv:{bat:1,cleaver:1,armguard:1},stash:{pill:0,manual:0},proj:'fort',prog:{},loc:'market',dep:{},units:[],dex:{},gone:{},log:[],flags:{},pulls:0,pity:0,queue:[],warn:1,research:0,kills:0,obj:{},over:null};
  ['c_chan','c_keung','c_cheung'].forEach(id=>addUnit(G,id));
  G.units.forEach(u=>u.job=bestJob(u));
  G.queue.push({id:'s_intro'});
  addLog('第一章「爆發」開始。');
  return G;
}
let SAVEBAD=false;
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(G));SAVEBAD=false}catch(e){SAVEBAD=true}
  $('#savewarn').hidden=!SAVEBAD;
}
function load(){
  let raw=null;try{raw=localStorage.getItem(KEY);const s=JSON.parse(raw);if(s&&s.units&&s.res)return s}catch(e){}
  if(raw)try{localStorage.setItem(KEY+'_bad',raw)}catch(e){}  // 讀唔到嘅存檔留底，唔好俾新局覆蓋
  return null;
}
/* 做到一半出錯就還原到之前，唔好將半日結果寫入存檔 */
function safely(what,fn){
  const snap=JSON.stringify(G);
  try{return fn()}catch(e){
    console.error(e);G=JSON.parse(snap);for(const k in FXC)delete FXC[k];capCache();save();showErr(e,what);
  }
}
function exportSave(){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'zomibee',save:G,meta:meta()})],{type:'application/json'}));
  a.download=`屍城日誌-第${G.day}日.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
/* 回傳錯誤訊息；null 即係得。數值要真係數字，因為會直接寫入畫面 */
function badSave(d){
  const s=d&&d.app==='zomibee'&&d.save,num=o=>o&&Object.values(o).every(Number.isFinite);
  if(!s)return '呢個唔係屍城日誌嘅存檔檔案。請揀用「匯出存檔」下載嘅 .json 檔。';
  if(![s.day,s.ch,s.fort].every(Number.isFinite)||!num(s.res)||!num(s.fac)||!num(s.clear)||!BASES[s.base]||!Array.isArray(s.units)||!Array.isArray(s.queue)||!Array.isArray(s.log)||!s.units.every(u=>u&&CH[u.id]&&[u.hp,u.sta,u.san,u.star].every(Number.isFinite)))return '存檔內容唔完整，冇匯入。你而家嘅進度冇變。';
  return null;
}
async function importSave(file){
  let d=null;try{d=JSON.parse(await file.text())}catch(e){}
  const bad=badSave(d);if(bad){toast(bad);return}
  modal(`<div class="modal dismiss"><h2>匯入存檔？</h2><p style="margin:0">會用檔案入面嘅第 ${d.save.day} 日（${d.save.units.length} 人），取代而家嘅第 ${G.day} 日。想留低而家嘅進度，請先匯出。</p>
    <div class="row"><button class="btn sm" id="cx">取消</button><button class="btn sm" id="ex">先匯出而家嘅進度</button><button class="btn pri" id="im" style="margin-left:auto">匯入</button></div></div>`,()=>{
    $('#cx').onclick=closeOv;$('#ex').onclick=exportSave;
    $('#im').onclick=()=>{
      try{localStorage.setItem(KEY,JSON.stringify(d.save));
        const m=meta(),n=d.meta||{};localStorage.setItem(MKEY,JSON.stringify({...m,ach:{...m.ach,...n.ach},wins:Math.max(+m.wins||0,+n.wins||0),unlock:m.unlock||n.unlock?1:0}));
      }catch(e){toast('儲存唔到，冇匯入');return}
      location.reload();
    };
  });
}

/* ================= 介面 ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let VIEW='base',SEL=null;
function toast(t,undo){
  const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;
  if(undo){const b=document.createElement('button');b.textContent='還原';b.onclick=()=>{d.remove();undo()};d.appendChild(b)}
  $('#toasts').appendChild(d);setTimeout(()=>d.remove(),undo?6000:2600);
}
const tip=t=>`<button class="ib" type="button" data-tip="${esc(t)}" aria-label="說明">ⓘ</button>`;
/* ⓘ：指住、撳或者用鍵盤揀到都會顯示 */
function showTip(b){
  const p=$('#tipbox');if(!b){p.hidden=true;return}
  p.textContent=b.dataset.tip;p.hidden=false;
  const r=b.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
  p.style.left=cl(r.left+r.width/2-w/2,8,innerWidth-w-8)+'px';
  p.style.top=(r.bottom+h+12>innerHeight?r.top-h-6:r.bottom+6)+'px';
}
['mouseover','focusin','click'].forEach(k=>document.addEventListener(k,e=>showTip(e.target.closest('[data-tip]'))));
function stars(n){return n?`<span class="stars">${'★'.repeat(n)}</span>`:''}
function bar(lbl,v,max,col){const p=cl(v/max*100,0,100);return `<div class="bar"><span>${lbl} ${Math.round(v)}</span><s><i style="width:${p}%;background:${col}"></i></s></div>`}
function statusChips(u){
  const c=[];
  if(u.crit)c.push('<span class="chip bad">重傷</span>');else if(u.inj)c.push('<span class="chip bad">受傷</span>');
  if(u.mut)c.push(`<span class="chip mut">變種·${MUT[u.mut.t].n}</span>`);
  if(u.inf)c.push(`<span class="chip inf">感染·${u.inf}日</span>`);
  if(u.iso)c.push('<span class="chip inf">隔離中</span>');
  if(u.sick)c.push('<span class="chip warn">發燒</span>');
  if(u.hungry)c.push('<span class="chip warn">肚餓</span>');
  if(u.sta<30&&!fxOf(u).noTired)c.push('<span class="chip warn">疲勞</span>');
  if(u.san<25)c.push('<span class="chip bad">恐慌</span>');else if(u.san>=85)c.push('<span class="chip good">振奮</span>');
  return c.join('');
}
/* 「更多」入面嘅三頁 */
const MORE={ach:'獎章',log:'日誌',menu:'存檔同說明'};
const moreTabs=()=>`<div class="subtabs">${Object.keys(MORE).map(k=>`<button data-more="${k}" aria-pressed="${VIEW===k}">${MORE[k]}</button>`).join('')}</div>`;
const bindMore=()=>document.querySelectorAll('[data-more]').forEach(b=>b.onclick=()=>go(b.dataset.more));
function renderHead(){
  const c=curChap(G);
  $('#daystamp').innerHTML=`第 <b>${G.day}</b> 日 · ${CNUM[G.ch-1]}章 ${c.t} · ${BS(G).n}`;
  const fc=forecast(G);
  const low={food:G.res.food<fc.food*2,water:G.res.water<fc.water*2,med:G.res.med<2,ammo:G.res.ammo<2};
  $('#supply').innerHTML=Object.keys(RES).map(k=>`<div class="sp ${low[k]?'low':''}" title="${RES[k].n}"><i style="background:${RES[k].c}">${RES[k].s}</i>${RES[k].n}<b>${G.res[k]}</b></div>`).join('');
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===(MORE[VIEW]?'more':VIEW)));
}
/* ---------- 據點 ---------- */
function uRow(u){
  const c=CH[u.id];
  return `<div class="urow ${u.iso?'off':''}">
    <button data-open="${u.id}" aria-label="睇${esc(c.n)}資料">${av(u.id)}</button>
    <div style="min-width:0">
      <div class="who"><b class="rn ${c.g}">${esc(c.n)}</b>${stars(u.star)}<span class="muted" style="font-size:12px">${esc(c.o)} · ${esc(c.job)}</span><div class="chips">${statusChips(u)}</div></div>
      <div class="bars">${bar('HP',u.hp,maxHp(u),u.hp<maxHp(u)*.35?'var(--blood)':'var(--calm)')}${bar('體力',u.sta,100,'var(--sodium)')}${bar('意志',u.san,100,'var(--steel)')}</div>
    </div>
    <div class="jobs">${JK.map(j=>{const a=apt(u,j),ok=canWork(u,j);const g=j==='rest'?'':grade(a*(fxOf(u).job[j]||1));return `<button class="jb" data-u="${u.id}" data-j="${j}" aria-pressed="${u.job===j}" ${ok?'':'disabled'} title="${esc(JOBS[j].d)}${g==='S'?' · S 級能力【'+SPERK[j].n+'】'+SPERK[j].d:''}">${JOBS[j].n}<em class="g${g}">${j==='rest'?'—':g==='S'?'S★':g}</em></button>`}).join('')}</div>
  </div>`;
}
/* ---------- 結算 ---------- */
function doEnd(){
  const A=act(G);if(!A.length){toast('據點冇人');return}
  const before={...G.res},r=endDay();if(!r)return;
  const n=r.night;
  const secs=[];r.rep.forEach(x=>{if(x.h)secs.push({h:x.h,ps:[]});else if(secs.length)secs[secs.length-1].ps.push(x)});
  const bad=secs.flatMap(x=>x.ps.filter(p=>p.c==='b')),line=x=>`<p>${esc(x.t)}</p>`;
  const diff=Object.keys(RES).map(k=>[k,G.res[k]-before[k]]).filter(x=>x[1]);
  modal(`<div class="modal report">
    <div class="rephead">
      <div><div class="eyebrow">第 ${G.day-1} 日報告</div><h2>${n.ok?'守住咗':'防線被衝破'}</h2></div>
      <div class="night"><div><b>${n.horde}</b><span class="muted">屍潮${n.raid?'＋'+n.raid.n:''}</span></div><div class="vs">對</div><div><b class="${n.ok?'good':'bad'}">${n.def}</b><span class="muted">防禦</span></div></div>
      <button class="btn pri" id="cont">${G.queue.length?'繼續（有事發生）':'迎接第 '+G.day+' 日'}</button>
    </div>
    <div class="repres">${diff.map(([k,v])=>`<span>${RES[k].n} <b class="${v<0?'bad':'good'}">${v>0?'+':''}${v}</b></span>`).join('')||'<span>物資冇變</span>'}</div>
    <div class="repbody">
      <section class="repbad"><h3>要留意${bad.length?`（${bad.length}）`:''}</h3>${bad.map(line).join('')||'<p class="muted">冇問題，大家平安。</p>'}</section>
      <section class="repall">${secs.map(sc=>[sc.h,sc.ps.filter(p=>p.c!=='b')]).filter(x=>x[1].length).map(([t,ps])=>`<h3>${t}</h3>${ps.map(line).join('')}`).join('')}</section>
    </div>
  </div>`,()=>{$('#cont').onclick=()=>{closeOv();showQueue()}});
  render();
}
function modal(html,bind){$('#ovroot').innerHTML=`<div class="ov" role="dialog" aria-modal="true">${html}</div>`;const ov=$('#ovroot .ov');ov.onclick=e=>{if(e.target===ov&&ov.querySelector('.modal.dismiss'))closeOv()};bind&&bind();const f=$('#ovroot button');f&&f.focus({preventScroll:true})}
function closeOv(){$('#ovroot').innerHTML='';render()}
function showQueue(){
  while(G.queue.length){
    const q=G.queue[0],e=EV[q.id];let c=q.c||{};
    if(!e){G.queue.shift();continue}
    if(['u','a','b'].some(k=>c[k]&&!uOf(c[k]))){G.queue.shift();continue}
    if(e.pre&&!e.w){c=e.pre(c);if(!c){G.queue.shift();continue}}
    showEvent(q.id,c);return;
  }
  save();render();
  if(G.over&&!G.flags.overShown){G.flags.overShown=1;save();if(G.over==='dead')modal(`<div class="modal paper"><div class="eyebrow">GAME OVER</div><h2>全滅</h2><div class="story">捲閘外面嘅聲音，終於冇再停過。\n\n你哋撐咗 ${G.day-1} 日，擊退咗 ${G.kills} 隻喪屍。</div><button class="btn pri" id="ng">開新一局</button></div>`,()=>{$('#ng').onclick=openNewGame})}
}
function showEvent(id,c){
  const e=EV[id];
  const lbl=o=>typeof o.l==='function'?o.l(c):o.l;
  modal(`<div class="modal paper">
    <div class="eyebrow">${e.story?'劇情':'事件'} · 第 ${G.day} 日</div>
    <h2>${esc(e.t)}</h2>
    <div class="story">${esc(e.txt(c))}</div>
    <div class="opts">${e.opts.map((o,i)=>{const ok=!o.req||o.req(c);return `<button class="opt" data-i="${i}" ${ok?'':'disabled'}>${esc(lbl(o))}${o.d?`<small>${esc(o.d)}</small>`:''}</button>`}).join('')}</div>
  </div>`,()=>{
    document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
      const o=e.opts[+b.dataset.i];
      const out=safely(`事件「${e.t}」`,()=>{const t=o.fx(c)||'';G.queue.shift();addLog(`【${e.t}】${lbl(o)}`);checkObj();save();return t});
      if(out===undefined){G.queue.shift();save();return}  // 出錯嘅事件跳過，唔好卡住隊列
      renderHead();
      modal(`<div class="modal paper"><div class="eyebrow">${esc(e.t)}</div><div class="result">${esc(out||'……')}</div><button class="btn pri" id="nx">繼續</button></div>`,()=>{$('#nx').onclick=()=>{closeOv();showQueue()}});
    });
  });
}

/* ---------- 倖存者 ---------- */
function tag(u,gone){
  const c=CH[u.id||u];
  if(gone){const g=G.gone[c.id];return `<div class="tag gone"><div class="tt">${av(c.id,'dead')}<div><b class="rn ${c.g}">${esc(c.n)}</b><small>${g.dead?'第 '+g.d+' 日犧牲':'第 '+g.d+' 日離開'}</small></div></div><small>${esc(g.why)}</small></div>`}
  return `<button class="tag ${u.act?'':'res'}" data-open="${c.id}"><div class="tt">${av(c.id)}<div><b class="rn ${c.g}">${esc(c.n)}</b>${stars(u.star)}<small>${esc(c.o)} · ${esc(c.job)}</small></div></div><div class="chips">${statusChips(u)||`<span class="chip">${u.act?JOBS[u.job].n:'後備'}</span>`}</div></button>`;
}
/* ---------- 廣播（抽卡） ---------- */
function roll(){let r=R()*100;for(const [g,p] of RATES){if((r-=p)<=0)return g}return 'C'}
function pull(n){
  const cost=n===10?900:100;
  if(G.res.bat<cost){toast('電池唔夠。搜括屋邨、地鐵站，或者撐過夜晚都會有');return}
  G.res.bat-=cost;
  const out=[];
  for(let i=0;i<n;i++){
    let g=roll();G.pity++;
    if(G.pity>=50&&g!=='UR')g='SSR';
    if(n===10&&i===9&&!out.some(o=>['UR','SSR','SR'].includes(CH[o.id].g))&&!['UR','SSR','SR'].includes(g))g='SR';
    if(g==='UR'||g==='SSR')G.pity=0;
    const id=pick(BY_G[g]);const r=addUnit(G,id);
    if(r.type==='dead')addRes({bat:30});if(r.type==='max')addRes({bat:50});
    out.push({id,type:r.type,act:r.u&&r.u.act});
  }
  G.pulls+=n;save();renderHead();
  const lab={new:'NEW',star:'突破 +1★',dead:'已犧牲 · 電池 +30',max:'滿星 · 電池 +50'};
  const grid=()=>modal(`<div class="modal dismiss" style="width:min(900px,100%)">
    <div class="eyebrow">廣播收到 ${n} 個回應</div>
    <div class="pullgrid ${n===1?'one':''}">${out.map((o,k)=>{const c=CH[o.id];return `<div class="pc g-${c.g}" data-k="${k}"><div class="in"><div class="back">· · ·</div><div class="front"><div class="tag" style="cursor:default;height:100%"><div class="tt">${av(o.id)}<div style="min-width:0"><b class="rn ${c.g}">${esc(c.n)}</b><small>${esc(c.job)}</small></div></div><span class="badge ${o.type==='new'?'':'dup'}">${lab[o.type]}</span>${o.type==='new'&&!o.act?'<small>床位滿，入咗後備</small>':''}</div></div></div></div>`}).join('')}</div>
    <div class="row" style="justify-content:center"><button class="btn" id="again">再廣播 ${n} 次（${n===10?900:100} 電池）</button><button class="btn pri" id="ok">收到</button></div>
  </div>`,()=>{
    const cards=[...document.querySelectorAll('.pc')];const t=cards.map((c,i)=>setTimeout(()=>c.classList.add('open'),250+i*180));
    $('#ok').onclick=()=>{t.forEach(clearTimeout);closeOv()};
    $('#again').onclick=()=>{t.forEach(clearTimeout);closeOv();pull(n)};
  });
  const fresh=out.filter(o=>o.type==='new').map(o=>({kind:'char',id:o.id,act:o.act}));
  typeof reveal==='function'&&fresh.length?reveal(fresh,grid):grid();
}
function spin(){const n=$('#needle');if(n)n.style.left=ri(8,90)+'%'}

/* ---------- 日誌 ---------- */
function rLog(){
  const by={};G.log.forEach(l=>{(by[l.d]=by[l.d]||[]).push(l.t)});
  const days=Object.keys(by).map(Number).sort((a,b)=>b-a),D=Object.keys(G.gone).length;
  $('#main').innerHTML=`${moreTabs()}<div class="secth"><h2>據點日誌</h2>${D?`<button class="btn sm" id="gonebtn">離開咗嘅人 ${D}</button>`:''}</div><div class="log">${days.map(d=>`<h4>第 ${d} 日</h4>${by[d].map(t=>`<p>${esc(t)}</p>`).join('')}`).join('')||'<p>未有紀錄。</p>'}</div>`;
  bindMore();const g=$('#gonebtn');if(g)g.onclick=openGone;
}

/* ---------- 設定 ---------- */
function rMenu(){
  $('#main').innerHTML=`${moreTabs()}<div class="menug">
    <section class="panel stack"><h3>存檔</h3><p>進度只儲存喺呢個瀏覽器。清除瀏覽器資料就會冇晒，建議間中匯出一份。</p><div class="row"><button class="btn" id="exp">匯出存檔</button><button class="btn" id="imp">匯入存檔</button><input type="file" id="impf" accept=".json,application/json" hidden></div></section>
    <section class="panel stack"><h3>開新一局</h3><p>由第 1 日再嚟，獎章會保留。</p><div><button class="btn" id="reset">開新一局</button></div></section>
    <section class="panel stack"><h3>兌換碼</h3><div class="row"><input class="sel" id="code" style="flex:1;min-width:0" placeholder="輸入兌換碼" aria-label="兌換碼" autocomplete="off"><button class="btn" id="redeem">兌換</button></div><p id="cmsg" role="status"></p></section>
    <section class="panel stack"><h3>點玩</h3><ul><li>每日派人做嘢，再撳「結束今日」。字母係適合程度，S 最好，D 最差。</li><li>搜括攞物資，但會受傷或者被咬。</li><li>巡邏減少屍潮，保安守夜，維修修圍牆同起設施。</li><li>煮飯慳食物兼提升意志，醫療醫傷者。</li><li>被咬嘅人三日內會屍變。</li><li>完成十三章劇情，撐過最後嘅屍潮之夜就贏。</li></ul></section>
  </div>`;
  bindMore();
  $('#exp').onclick=exportSave;$('#imp').onclick=()=>$('#impf').click();
  $('#impf').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importSave(f)};
  $('#redeem').onclick=()=>{const c=$('#code').value.trim().toUpperCase();let m='代碼無效';
    if(c==='BRAINS'&&!G.flags.c1){G.flags.c1=1;addRes({bat:1000});m='電池 +1000'}
    else if(c==='ZOMIBEE'&&!G.flags.c2){G.flags.c2=1;addRes({food:20,water:20,med:10,parts:20,ammo:20});m='物資大禮包已到'}
    else if(c==='ZOMIPLAY')m=unlockModes()?'已解鎖全部開局玩法：去「開新一局」揀':'全部開局玩法已經解鎖咗';
    else if(c==='ZOMI86'){const n=restoreAch(RESTORE86);m=n?`補返 ${n} 個舊局獎章（永久記錄，唔會再攞獎勵）`:'舊局獎章已經全部補返'}
    else if(['BRAINS','ZOMIBEE'].includes(c))m='呢個代碼已經用過';
    save();renderHead();$('#cmsg').textContent=m};
  $('#reset').onclick=openNewGame;
}

/* ---------- 平面圖 ---------- */
function openMove(){
  const mv=canMove(G);let armed=null;
  const all=Object.keys(BASES).filter(k=>!BASES[k].start&&k!==G.base);
  modal(`<div class="modal dismiss">
    <h2>搬據點</h2><p style="margin:0">而家：${esc(BS(G).n)}</p>
    <p class="muted" style="margin:0">床位 ${bedCap(G)}、圍牆上限 ${fortMax(G)}。搬走會留低約四分一食物、水同零件，所有設施各跌 1 級。去搜括一個地點就會累積清場進度。</p>
    <div class="stack" style="gap:8px">${all.map(k=>{const b=BASES[k],l=LOCS.find(x=>x.id===k),ok=mv.includes(k),cp=Math.round(G.clear[k]||0),lock=!reached(G,l.ch);
      return `<div class="panel row" style="background:var(--slab2);justify-content:space-between">
        <div style="min-width:0;flex:1"><b>${lock?'？？？':esc(b.n)}</b> <span class="muted" style="font-size:12px">${lock?`第${CNUM[l.ch-1]}章解鎖`:`${b.beds} 床 · 圍牆 ${b.wall}`}</span>
        ${lock?'':`<div class="muted" style="font-size:12px">${esc(b.d)} ${esc(b.pd)}</div>`}</div>
        ${ok?`<button class="btn pri sm" data-mv="${k}">搬過去</button>`:lock?'':`<span class="type muted" style="font-size:12px">清場 ${cp}%</span>`}
      </div>`}).join('')}</div>
    <button class="btn" id="cx">關閉</button>
  </div>`,()=>{
    $('#cx').onclick=closeOv;
    document.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>{
      if(armed!==b.dataset.mv){armed=b.dataset.mv;b.textContent='再撳一次確認';b.classList.add('danger');return}
      const out=relocate(b.dataset.mv);save();
      modal(`<div class="modal paper"><div class="eyebrow">搬遷</div><div class="result">${esc(out)}</div><button class="btn pri" id="nx">繼續</button></div>`,()=>{$('#nx').onclick=closeOv});
    });
  });
}

function peek(u){
  const c=CH[u.id],j=canWork(u,u.job)?u.job:'rest';
  return `<div class="peek">
    <div class="row" style="gap:10px;align-items:flex-start;flex-wrap:nowrap">
      ${av(u.id)}
      <div style="min-width:0;flex:1">
        <div class="who row" style="gap:6px"><b class="rn ${c.g}">${esc(c.n)}</b>${stars(u.star)}<span class="muted" style="font-size:12px">${esc(c.job)} · 而家：${JOBS[j].n}${isS(u,j)?`【${SPERK[j].n}】`:''}</span></div>
        <div class="chips" style="margin:3px 0">${statusChips(u)||'<span class="chip good">狀態正常</span>'}</div>
        <div class="bars">${bar('HP',u.hp,maxHp(u),u.hp<maxHp(u)*.35?'var(--blood)':'var(--calm)')}${bar('體力',u.sta,100,'var(--sodium)')}${bar('意志',u.san,100,'var(--steel)')}</div>
      </div>
      <button class="btn sm" id="pkmore">詳細</button>
    </div>
    <div class="pkst">${ST.map(k=>`<div><span>${STN[k]}</span><b>${stat(u,k)}</b></div>`).join('')}</div>
    <div class="pkst">${JK.filter(x=>x!=='rest').map(x=>{const g=canWork({...u,crit:0,iso:0},x)?grade(apt(u,x)*(fxOf(u).job[x]||1)):'—';return `<div><span>${JOBS[x].n}</span><b class="g${g}">${g}</b></div>`}).join('')}</div>
    <div class="muted" style="font-size:12px">專長【${esc(c.sk.n)}】${esc(c.sk.d)} · 撳區域派佢去，或者再撳頭像取消。</div>
  </div>`;
}
