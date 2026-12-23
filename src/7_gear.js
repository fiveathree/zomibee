/* ================= 裝備 ================= */
/* w = 重量（力量要夠先發揮全效），aff = 專精角色（效果 ×1.5） */
const ITEMS={
 bat:{n:'棒球棍',slot:'weapon',w:6,k:'club',job:{guard:.15,scav:.05},d:'順手又耐用'},
 axe:{n:'消防斧',slot:'weapon',w:11,k:'axe',job:{guard:.25,scav:.1,repair:.05},aff:['r_lee','u_han'],d:'劈門劈頭都得'},
 katana:{n:'武士刀',slot:'weapon',w:8,k:'blade',job:{guard:.3,scav:.15},aff:['u_mio','r_rin'],d:'博物館展品，仲好利'},
 cleaver:{n:'斬骨刀',slot:'weapon',w:4,k:'knife',job:{guard:.08,cook:.15},aff:['s_lin','c_igor','c_chan'],d:'廚房同戰場兩用'},
 spear:{n:'自製長矛',slot:'weapon',w:7,k:'spear',job:{guard:.18,patrol:.1},d:'晾衫竹綁住菜刀，隔住閘都刺到'},
 pistol:{n:'手槍',slot:'weapon',w:5,k:'gun',job:{guard:.2},def:4,aff:['r_dale','c_david'],d:'警署搵返嚟嘅配槍'},
 rifle:{n:'狙擊步槍',slot:'weapon',w:12,k:'rifle',job:{guard:.35,patrol:.1},def:8,aff:['s_hawk','u_shen'],d:'好重，但喺天台一槍一隻'},
 crowbar:{n:'撬棍',slot:'weapon',w:8,k:'bar',job:{scav:.15,repair:.1,guard:.08},aff:['r_lee','c_keung'],d:'撬門、撬窗、撬喪屍'},
 shield:{n:'防暴盾',slot:'armor',w:14,k:'shield',job:{guard:.2},bite:.6,aff:['r_dale','u_han','r_hung'],d:'防暴隊留低，重到要用兩隻手'},
 leather:{n:'電單車皮褸',slot:'armor',w:5,k:'jacket',bite:.75,risk:.9,aff:['s_sofia','c_cheung'],d:'厚皮咬唔入'},
 armguard:{n:'雜誌護臂',slot:'armor',w:2,k:'arm',bite:.6,d:'用膠紙將雜誌綁喺手臂'},
 firesuit:{n:'消防衣',slot:'armor',w:12,k:'suit',risk:.7,bite:.6,aff:['r_lee','u_han'],d:'防火防咬，但好焗'},
 pack:{n:'登山背包',slot:'tool',w:6,k:'pack',loot:.25,aff:['s_sofia','c_cheung','s_fei'],d:'搜括時帶得多啲嘢返嚟'},
 toolbox:{n:'工具箱',slot:'tool',w:9,k:'box',job:{repair:.3},aff:['s_olga','c_keung','r_lee'],d:'扳手、螺絲批、電鑽'},
 medkit:{n:'急救包',slot:'tool',w:3,k:'med',job:{medic:.25},aff:['s_park','u_grace','r_mei','r_zhou'],d:'繃帶、縫針、止痛藥'},
 binoc:{n:'望遠鏡',slot:'tool',w:1,k:'bino',job:{patrol:.25,guard:.05},aff:['s_hawk','c_minho'],d:'遠遠就睇到屍群'},
 walkie:{n:'對講機',slot:'tool',w:1,k:'walkie',job:{patrol:.1},risk:.85,aff:['r_kenji'],d:'出事即刻叫救兵'},
 shoes:{n:'跑鞋',slot:'tool',w:1,k:'shoe',job:{scav:.1},risk:.8,aff:['s_fei','c_cheung'],d:'跑得快就係最好嘅防具'},
 wok:{n:'大鐵鑊',slot:'tool',w:7,k:'wok',job:{cook:.3},aff:['s_lin','c_chan','c_ana'],d:'一鑊炒晒全據點嘅飯'}
};
const SLOTS={weapon:'武器',armor:'防具',tool:'道具'};
const LOCITEM={store:['bat','shoes','pack'],market:['cleaver','wok','spear'],estate:['bat','armguard','wok','cleaver'],hardware:['crowbar','toolbox','axe','spear'],clinic:['medkit','armguard'],police:['pistol','shield','walkie','leather'],metro:['walkie','firesuit','crowbar','axe'],school:['bat','binoc','medkit','pack'],museum:['katana'],barracks:['rifle','shield','binoc','pistol'],lab:['medkit','firesuit']};
const canEquip=u=>!isAnimal(u);
function addItem(id,n=1){G.inv[id]=(G.inv[id]||0)+n}
function eqScore(u,it,j){
  const f=eqF(u,it);let s=((it.job&&it.job[j])||0)*f*10;
  if(j==='guard')s+=(it.def||0)*f*.6+(1-(it.bite||1))*4;
  if(j==='scav')s+=(it.loot||0)*f*10+(1-(it.risk||1))*8+(1-(it.bite||1))*6;
  if(j==='patrol')s+=(1-(it.risk||1))*3+(1-(it.bite||1))*2;
  const st=stat(u,'str');if(it.w>st)s-=(it.w-st)*.4;
  return s;
}
function eqSummary(u){
  if(!canEquip(u))return '<span class="muted">動物唔用裝備</span>';
  const e=u.eq||{},s=eqS(u);
  return Object.keys(SLOTS).map(sl=>`<span class="eqs ${e[sl]?'':'none'}">${SLOTS[sl]}：${e[sl]?esc(ITEMS[e[sl]].n):'—'}</span>`).join('')+`<span class="eqs ${s.over?'heavy':''}">負重 ${s.w}/${stat(u,'str')}</span>`;
}

/* ---------- 浮窗 ---------- */
function popHTML(u){
  const c=CH[u.id],j=canWork(u,u.job)?u.job:'rest',es=eqS(u);
  return `<div class="pop-h">${av(u.id)}<div style="min-width:0;flex:1"><b class="rn ${c.g}">${esc(c.n)}</b>${stars(u.star)}<div class="muted" style="font-size:12px">${esc(c.job)} · 而家：${JOBS[j].n}${isS(u,j)?`【${SPERK[j].n}】`:''}</div><div class="chips" style="margin-top:2px">${c.fa.map(f=>`<span class="chip">${FA[f]}</span>`).join('')}${synergy(u,j)?`<span class="chip good">陣營 +${Math.round(synergy(u,j)*100)}%</span>`:''}</div></div><button class="pop-x" id="popx" aria-label="關閉">×</button></div>
    <div class="chips">${statusChips(u)||'<span class="chip good">狀態正常</span>'}</div>
    <div class="bars">${bar('HP',u.hp,maxHp(u),u.hp<maxHp(u)*.35?'var(--blood)':'var(--calm)')}${bar('體力',u.sta,100,'var(--sodium)')}${bar('意志',u.san,100,'var(--steel)')}</div>
    <div class="pkst">${ST.map(k=>`<div><span>${STN[k]}</span><b>${stat(u,k)}</b></div>`).join('')}<div><span>效率</span><b>${j==='rest'?'—':Math.round(eff(u,j))}</b></div></div>
    <div class="pkst g6">${JK.filter(x=>x!=='rest').map(x=>{const g=canWork({...u,crit:0,iso:0},x)?grade(apt(u,x)*(fxOf(u).job[x]||1)):'—';const b=es.job[x]?`<em>+${Math.round(es.job[x]*100)}%</em>`:'';return `<div><span>${JOBS[x].n}</span><b class="g${g}">${g}</b>${b}</div>`}).join('')}</div>
    <div class="eqline">${eqSummary(u)}</div>${es.set?`<div class="setline">套裝【${esc(es.set.n)}】${esc(es.set.d)}</div>`:''}
    <div class="row" style="justify-content:space-between"><span class="muted" style="font-size:12px">撳區域派佢去做嘢</span><button class="btn sm" id="popmore">詳細／換裝備</button></div>`;
}
function placePop(){
  const p=$('#pop'),a=SEL&&document.querySelector(`[data-tok="${SEL}"]`);if(!a||p.hidden)return;
  const r=a.getBoundingClientRect(),W=innerWidth,H=innerHeight,pw=p.offsetWidth,ph=p.offsetHeight,m=8;
  let x=r.right+m,y=r.top-10;
  if(x+pw>W-m){x=r.left-pw-m}
  if(x<m){x=cl(r.left+r.width/2-pw/2,m,W-pw-m);y=r.bottom+6;if(y+ph>H-m)y=r.top-ph-6}
  y=cl(y,m,Math.max(m,H-ph-m));
  p.style.left=x+'px';p.style.top=y+'px';
}
addEventListener('scroll',()=>{if(SEL)placePop()},{passive:true});
addEventListener('resize',()=>{if(SEL)placePop()});
document.addEventListener('click',e=>{if(!SEL)return;if(e.target.closest('#pop,[data-tok],.zone,.ov'))return;SEL=null;render()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SEL){SEL=null;render()}});

/* ---------- 人物頁（加裝備） ---------- */
/* ---------- 倖存者頁（加裝備背包） ---------- */
