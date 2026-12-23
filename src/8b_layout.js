/* ================= 據點頁新版面：平面圖做主角、資料放右邊、可拖放 ================= */
let DRAGGED=false;
function rBase(){
  const c=curChap(G),P=G.ch,fc=forecast(G),A=act(G),res=G.units.filter(u=>!u.act&&!u.op),opn=G.units.filter(u=>!u.act&&u.op).length;
  const avail=allLocs(G);if(!avail.some(l=>l.id===G.loc))G.loc=avail[0].id;
  const danger=fc.def<fc.lo?'bad':fc.def>=fc.hi?'ok':'';
  const done=!!G.obj[c.n];
  const L=avail.find(x=>x.id===G.loc);
  const locHint=L?'主要：'+Object.keys(L.loot).sort((a,b)=>L.loot[b]-L.loot[a]).map(k=>RES[k].n).join('、')+(BASES[L.id]?`；清場後可做據點（${BASES[L.id].beds} 床）`:'')+(L.dun?`；${L.bonus.map(f=>FA[f]).join('、')}有加成，普通人風險 ×${L.mortal.risk}、意志 -${L.mortal.san}`:''):'';
  $('#main').innerHTML=`
  <div class="toprow">
    <section class="chap">
      <div class="chl"><span class="no">CH${P}</span><h2>${esc(c.t)}</h2><span class="src">${esc(c.src)}</span>
        <div class="goal ${done?'done':''}"><span class="chk">${done?'✓':''}</span><span>${esc(c.goal)}${c.n===7?`（研究 ${G.research.toFixed(0)}%）`:''}</span></div>
        <span class="nxt">${P<CHAPS.length?(done?`✓ 第 ${Math.max(G.day,(G.chDay[P]||1)+MINCH)} 日開始第${CNUM[P]}章`:`完成目標解鎖第${CNUM[P]}章 · 最遲第 ${(G.chDay[P]||1)+MAXCH} 日`):''}</span>
        <button class="linkbtn" id="story">劇情</button>
      </div>
      ${G.over?`<div class="row" style="margin-top:8px"><b style="color:var(--sodium)">${G.over==='dead'?'全滅。':'你已經完成咗呢一局。'}</b><button class="btn pri sm" id="newgame">開新一局</button></div>`:''}
    </section>
    <div class="opsbar">
    <div class="op"><label class="lbl" for="loc">搜括${tip(locHint)}</label>
      <select class="sel" id="loc">${avail.map(l=>`<option value="${l.id}" ${l.id===G.loc?'selected':''}>${l.script?'【劇本】':l.dun?'【副本】':''}${l.n.replace(/^(劇本|.+本) · /,'')} · 危險 ${'▮'.repeat(Math.ceil(l.dg*10))} · 存貨 ${Math.round((G.dep[l.id]??1)*100)}%${BASES[l.id]||l.dun||l.id==='dungeon'?` · ${(G.clear[l.id]||0)>=100?'已完成':(l.dun?'進度 ':'清場 ')+Math.round(G.clear[l.id]||0)+'%'}`:''}</option>`).join('')}</select></div>
    <div class="op"><label class="lbl" for="proj">維修</label>
      <select class="sel" id="proj"><option value="fort">修補圍牆（${G.fort}/${fortMax(G)}）</option>${FK.filter(k=>G.fac[k]<FAC[k].max).map(k=>`<option value="${k}" ${G.proj===k?'selected':''}>升級${FAC[k].n} → ${G.fac[k]+1} 級（${Math.round(G.prog[k]||0)}/${FAC[k].work(G.fac[k])} 工，${FAC[k].cost(G.fac[k])} 零件）</option>`).join('')}</select></div>
    </div>
    <section class="fcmini">
      <span class="fcl">今晚${tip('防禦 = 圍牆 ×0.4 + 保安 + 全員自衛。\n保安每人用 1 發彈藥，火力 ×1.5。\n巡邏減少屍潮；冇人巡邏，屍潮 +10%。')}</span>
      <div class="${danger}"><b>${fc.lo}–${fc.hi}</b><span>屍潮${raidTonight(G)?'＋'+raidTonight(G).n:''}${G.warn>1?' ⚠':''}</span></div>
      <div class="${danger}"><b>${fc.def}</b><span>防禦</span></div>
      <div class="${G.res.food<fc.food||G.res.water<fc.water?'bad':''}"><b>${fc.food}/${fc.water}</b><span>食物/水</span></div>
    </section>
  </div>
  <div class="planrow">${planHTML(A,res)}<aside class="panel sidep"><div class="sidein" id="sidep"></div></aside></div>`;
  $('#end').onclick=doEnd;
  $('#auto').onclick=()=>{autoAssign();const n=autoEquip();save();render();toast(`已安排今日工作${n?`，${n} 人換咗裝備`:'，裝備已經係最好配搭'}`)};
  $('#story').onclick=openStory;$('#binfo').onclick=openBaseInfo;
  $('#loc').onchange=e=>{G.loc=e.target.value;save();render()};
  $('#proj').onchange=e=>{G.proj=e.target.value;save();render()};
  bindPlan();
  const ng=$('#newgame');if(ng)ng.onclick=openNewGame;
}
function planHTML(A,res){
  const b=BS(G),loc=allLocs(G).find(l=>l.id===G.loc);
  const sel=SEL&&uOf(SEL),fr=G.fort/fortMax(G),mv=canMove(G);
  const zones=JK.map(k=>{
    const z=b.z[k];const us=A.filter(u=>(canWork(u,u.job)?u.job:'rest')===k);
    const cls=sel?(canWork(sel,k)?'drop':'no'):'';
    return `<div class="zone z-${k} ${cls}" style="grid-area:${k}" data-z="${k}" role="button" tabindex="0" aria-label="${esc(z[0])}（${z[1]}）">
      <div class="zh"><b>${esc(z[0])}</b><span>${z[1]}${k==='scav'&&loc?' → '+esc(loc.n):''}</span>${k==='scav'&&loc?`<span class="zhint">${esc('主要：'+Object.keys(loc.loot).sort((a,b)=>loc.loot[b]-loc.loot[a]).map(r=>RES[r].n).join('、')+(BASES[loc.id]?`；清場後可做據點（${BASES[loc.id].beds} 床）`:'')+(loc.dun?`；${loc.bonus.map(f=>FA[f]).join('、')}有加成，普通人風險 ×${loc.mortal.risk}`:''))}</span>`:''}<em class="zc">${us.length||''}</em></div>
      ${z[2]?`<div class="zp">${esc(z[2])}</div>`:''}
      <div class="toks">${us.map(tok).join('')||(k==='scav'||k==='patrol'?'':'<span class="zp">（冇人）</span>')}</div>
    </div>`}).join('');
  return `<section class="panel planwrap">
    <div class="planhead">
      <h2>${esc(b.n)}</h2><button class="btn sm" id="binfo">據點資料</button>
      <span class="bs">床位 <b>${beds(G)}/${bedCap(G)}</b></span>
      <span class="bs">圍牆 <b class="${fr<.3?'bad':''}">${G.fort}/${fortMax(G)}</b></span>
      ${sel?`<span class="hint">揀咗 <b class="rn ${CH[sel.id].g}">${esc(nm(sel))}</b>，撳區域派佢去</span>`:''}
      <div class="row acts">
        <button class="btn sm" id="move">搬據點${mv.length?` ${mv.length}`:''}</button>
        <button class="btn sm" id="auto">自動安排</button>
        <button class="btn pri" id="end" ${G.over?'disabled':''}>結束第 ${G.day} 日</button>
      </div>
    </div>
    <div class="plan ${A.length>14?'many':''}" style="grid-template-areas:${b.areas.map(r=>`'${r}'`).join(' ')};border-color:${fr<.3?'var(--blood)':fr<.6?'#8a6a3c':'#5b4c3c'}">${zones}</div>
  </section>`;
}
function assignTo(u,k){
  if(!u)return false;
  if(!canWork(u,k)){toast(u.crit?`${nm(u)} 重傷，只可以休息`:u.iso?`${nm(u)} 隔離緊`:`${nm(u)} 做唔到${JOBS[k].n}`);return false}
  u.job=k;save();return true;
}
function bindPlan(){
  document.querySelectorAll('[data-tok]').forEach(b=>{
    b.onclick=e=>{e.stopPropagation();if(DRAGGED){DRAGGED=false;return}SEL=SEL===b.dataset.tok?null:b.dataset.tok;INFO=b.dataset.tok;render()};
    b.onpointerdown=e=>startDrag(e,b);
  });
  document.querySelectorAll('.zone').forEach(z=>{
    const go=()=>{if(!SEL)return;const u=uOf(SEL);if(!u){SEL=null;return render()}if(assignTo(u,z.dataset.z)){SEL=null;render()}};
    z.onclick=go;z.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}};
  });
  $('#move').onclick=openMove;
}
function startDrag(e,b){
  if(e.button>0)return;
  const id=b.dataset.tok,u=uOf(id);if(!u)return;
  const sx=e.clientX,sy=e.clientY;let ghost=null,over=null;
  const zones=[...document.querySelectorAll('.zone')];
  const move=ev=>{
    const x=ev.clientX,y=ev.clientY;
    if(!ghost){
      if(Math.hypot(x-sx,y-sy)<6)return;
      ghost=b.cloneNode(true);ghost.classList.add('ghost');ghost.classList.remove('sel');document.body.appendChild(ghost);
      b.classList.add('dragging');$('#pop').hidden=true;
      zones.forEach(z=>z.classList.add(canWork(u,z.dataset.z)?'drop':'no'));
    }
    ev.preventDefault();
    ghost.style.left=x+'px';ghost.style.top=y+'px';
    const el=document.elementFromPoint(x,y);const z=el&&el.closest('.zone');
    if(z!==over){if(over)over.classList.remove('hover');over=z;if(over&&over.classList.contains('drop'))over.classList.add('hover')}
  };
  const up=()=>{
    removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
    if(!ghost)return;
    ghost.remove();DRAGGED=true;setTimeout(()=>DRAGGED=false,50);
    const k=over&&over.dataset.z;
    if(k&&k!==u.job){if(assignTo(u,k))toast(`${nm(u)} → ${BS(G).z[k][0]}（${JOBS[k].n}）`)}
    SEL=null;render();
  };
  addEventListener('pointermove',move,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',up);
}

/* 今日要處理：由最急到最唔急。c：b 急、w 留意、g 冇事 */
function todoList(){
  const T=[],add=(c,t,d,go,u)=>T.push({c,t,d,go,u}),A=act(G),fc=forecast(G),map=k=>()=>{SELLOC=k;go('crew')};
  const see=u=>()=>{INFO=SEL=u.id;render();if(innerWidth<=900)openUnit(u.id)};
  if(fc.def<fc.lo)add('b','今晚好大機會守唔住',`防禦 ${fc.def}，屍潮 ${fc.lo}–${fc.hi}。加保安、巡邏或者修圍牆`);
  else if(fc.def<fc.hi)add('w','今晚未必守得住',`防禦 ${fc.def}，屍潮最多 ${fc.hi}`);
  else add('g','今晚守得住',`防禦 ${fc.def}，屍潮 ${fc.lo}–${fc.hi}`);
  [['food',fc.food],['water',fc.water]].forEach(([k,n])=>{const d=n>0?Math.floor(G.res[k]/n):99;if(d<3)add(d<1?'b':'w',`${RES[k].n}${d<1?'今日唔夠':`得返 ${d} 日`}`,`每日要 ${n}，而家有 ${G.res[k]}`)});
  A.filter(u=>u.inf||u.crit||u.inj||u.sick||u.san<25||(u.sta<30&&u.job!=='rest'&&!fxOf(u).noTired)).sort((a,b)=>!!b.inf-!!a.inf||(b.crit||0)-(a.crit||0)).forEach(u=>
    add(u.inf||u.crit?'b':'w',`${nm(u)}${u.inf?`感染，仲有 ${u.inf} 日`:u.crit?'重傷':u.inj?'受傷':u.sick?'發燒':u.san<25?'恐慌':'好攰'}`,`而家：${JOBS[canWork(u,u.job)?u.job:'rest'].n}`,see(u),u));
  const on=j=>A.some(u=>u.job===j&&canWork(u,j)),miss=[['guard','保安'],['cook','煮飯'],['patrol','巡邏'],['repair','維修']].filter(([j])=>!on(j)).map(x=>x[1]);
  if(miss.length)add('w',`冇人${miss.join('、')}`,'撳「自動安排」或者自己派人');
  Object.keys(G.outposts||{}).forEach(k=>{
    const o=G.outposts[k],h=opMembers(G,k).filter(u=>!isAnimal(u)).length,n=opNeed(k),w=[h<n?`人手 ${h}/${n}`:'',o.loy<35?`忠誠得返 ${o.loy}`:'',hops(G,k).base===undefined?'冇補給線':''].filter(Boolean);
    if(w.length)add(h<n?'b':'w',`${BASES[k].n}分部有問題`,w.join('、'),map(k));
  });
  Object.entries(G.idle||{}).filter(([k,d])=>IDLE_LOST-d<=2&&opCands(G).includes(k)).forEach(([k,d])=>add('w',`${BASES[k].n}就快失守`,`再冇人駐守，${IDLE_LOST-d} 日後會被佔據`,map(k)));
  const free=bedCap(G)-beds(G),R=reserveFree(G).length;
  if(free>0&&R)add('w',`有 ${free} 張空床`,`後備有 ${R} 人可以加入`,map('base'));
  const ord={b:0,w:1,g:2};return T.sort((a,b)=>ord[a.c]-ord[b.c]);
}
function openStory(){
  const P=G.ch;
  modal(`<div class="modal dismiss fixed"><div class="mhead"><h2>劇情（${P}/${CHAPS.length} 章）</h2><button class="btn sm" id="cx">關閉</button></div><div class="mbody">${Array.from({length:P},(_,i)=>[i+1,CHAPS[stN(G,i+1)-1]]).reverse().map(([p,x])=>`<p><b>第${CNUM[p-1]}章 ${esc(x.t)}</b> <span class="muted">${p<P?(G.obj[x.n]?'已完成':'未完成'):'進行中'}</span><br>${esc(x.p)}</p>`).join('')}</div></div>`,()=>{$('#cx').onclick=closeOv});
}
function openBaseInfo(){
  const b=BS(G),syn=synList();
  modal(`<div class="modal dismiss fixed"><div class="mhead"><h2>${esc(b.n)}</h2><button class="btn sm" id="cx">關閉</button></div><div class="mbody"><p>${esc(b.pd)}</p>
    <h3>設施</h3>${FK.map(k=>`<p><b>${FAC[k].n} ${G.fac[k]}/${FAC[k].max} 級</b><br><span class="muted">${esc(FAC[k].d)}</span></p>`).join('')}
    <h3>陣營加成</h3>${syn.map(x=>`<p><b>${FA[x.f]} +${x.b}%</b><br><span class="muted">${x.m.map(u=>esc(nm(u))).join('、')}</span></p>`).join('')||'<p class="muted">同陣營兩個人或以上喺據點就有加成。</p>'}<p class="muted">同陣營做同一份工，每個拍檔再 +8%。</p>
    <h3>戰績</h3><p>擊退 ${G.kills} 隻喪屍，犧牲 ${Object.values(G.gone).filter(x=>x.dead).length} 人</p></div></div>`,()=>{$('#cx').onclick=closeOv});
}
/* 右邊欄：撳人睇狀態；冇揀人就列出今日要處理嘅事。手機版撳人用浮窗 */
let INFO=null;
function sideBase(){
  const s=$('#sidep');if(!s)return;
  const u=INFO&&uOf(INFO);
  if(u&&u.act){
    const c=CH[u.id];
    s.innerHTML=`<div class="pop sidepop">${popHTML(u)}</div>
      <div class="skillbox"><b>專長 · ${esc(c.sk.n)}</b> ${esc(c.sk.d)}<div class="chips" style="margin-top:4px">${c.tr.map(t=>`<span class="chip" title="${esc(TR[t].d)}">${TR[t].n}</span>`).join('')}</div></div>
      <button class="btn sm" id="sideback">← 今日要處理</button>`;
    $('#popx').onclick=$('#sideback').onclick=e=>{e.stopPropagation();INFO=null;SEL=null;render()};
    $('#popmore').onclick=e=>{e.stopPropagation();SEL=null;render();openUnit(u.id)};
    return;
  }
  INFO=null;const T=todoList();
  s.innerHTML=`<h3>今日要處理</h3><div class="todos">${T.map((t,i)=>`<button class="todo ${t.c}" data-todo="${i}" ${t.go?'':'disabled'}>${t.u?`<span class="chead r-${CH[t.u.id].g}">${fig(t.u,null,true)}</span>`:'<i></i>'}<span><b>${esc(t.t)}</b><small>${esc(t.d)}</small></span></button>`).join('')}</div>`;
  s.querySelectorAll('[data-todo]').forEach(b=>b.onclick=e=>{e.stopPropagation();T[+b.dataset.todo].go()});
}
// 覆寫 7_gear.js 嘅 showPop：桌面版據點頁改為填右邊狀態欄
function showPop(){
  const p=$('#pop');if(!p)return;
  if(VIEW==='base'&&innerWidth>900){p.hidden=true;if(SEL)INFO=SEL;sideBase();return}
  if(VIEW==='base'){INFO=null;sideBase()}
  const u=SEL&&uOf(SEL),a=u&&document.querySelector(`[data-tok="${SEL}"]`);
  if(!u||!a||VIEW!=='base'){p.hidden=true;return}
  p.innerHTML=popHTML(u);p.hidden=false;placePop();
  $('#popx').onclick=e=>{e.stopPropagation();SEL=null;render()};
  $('#popmore').onclick=e=>{e.stopPropagation();const id=SEL;SEL=null;render();openUnit(id)};
}
function fitPlan(){
  const p=document.querySelector('.planwrap .plan');if(!p||VIEW!=='base')return;
  p.style.height='';p.style.minHeight='';p.classList.remove('fit');
  if(innerWidth<=900)return;
  p.classList.add('fit');p.style.height='120px';
  const last=$('#main').lastElementChild,free=innerHeight-(last.getBoundingClientRect().bottom+scrollY)-10;
  p.style.height=Math.max(160,120+free)+'px';
}
{const _r=render;render=function(){_r();fitPlan()}}
addEventListener('resize',()=>{if(VIEW==='base')fitPlan()});

/* 結束一日出錯時唔好靜雞雞冇反應：彈出錯誤，俾玩家複製錯誤同存檔回報 */
function showErr(e,what){
  const msg=String(e&&e.message||e),st=String(e&&e.stack||'').split('\n').slice(0,6).join('\n');
  modal(`<div class="modal dismiss"><div class="eyebrow">出錯咗</div><h2 style="margin:0">${esc(what)}失敗</h2>
    <p class="muted" style="margin:0;font-size:12px">進度已經還原到出錯之前，存檔冇受影響。撳下面個掣複製錯誤同存檔，貼返俾開發者就可以搵到原因。</p>
    <pre class="errbox">${esc(msg)}\n${esc(st)}</pre>
    <div class="row"><button class="btn sm" id="errcp">複製錯誤同存檔</button><button class="btn pri sm" id="cx" style="margin-left:auto">關閉</button></div></div>`,()=>{
    $('#cx').onclick=closeOv;
    $('#errcp').onclick=()=>{let sv='';try{sv=localStorage.getItem('zomibee_v1')||''}catch(x){}
      const t=`【屍城日誌錯誤】${what}\n${msg}\n${st}\n\n【存檔】\n${sv}`;
      const ok=()=>toast('已複製，可以貼返俾開發者'),fb=()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(x){toast('複製唔到')}a.remove()};
      if(navigator.clipboard)navigator.clipboard.writeText(t).then(ok,fb);else fb()};
  });
}
{const _d=doEnd;doEnd=function(){
  if(G.over){toast(G.over==='dead'?'全滅咗，請開新一局':'呢一局已經完成，請開新一局');return}
  return safely(`結束第 ${G.day} 日`,()=>_d.apply(this,arguments));
}}
