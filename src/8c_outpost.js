/* ================= 分部：後備人員駐守其他據點，電腦自動模擬 ================= */
const OPJOB=['scav','patrol','guard','cook','medic','repair'];
function opMembers(g,id){return g.units.filter(u=>!u.act&&u.op===id)}
function reserveFree(g){return g.units.filter(u=>!u.act&&!u.op)}
function opRoles(M){
  // 電腦按能力分工：每人揀自己最叻嘅；冇人守夜就派最大力嗰個
  const r=M.map(u=>{let b='scav',v=-1;OPJOB.forEach(j=>{if(!canWork({...u,crit:0,iso:0},j))return;const a=apt(u,j)*(fxOf(u).job[j]||1);if(a>v){v=a;b=j}});return{u,j:b}});
  if(r.length>=2&&!r.some(x=>x.j==='guard')){const g=r.reduce((a,b)=>apt(b.u,'guard')>apt(a.u,'guard')?b:a);g.j='guard'}
  // 全部人都揀咗守夜時，留最識守夜嗰個，其餘人入面揀一個煮飯（之前喺度 reduce 空陣列令結束一日出錯）
  if(r.length>=3&&!r.some(x=>x.j==='cook')){
    const best=r.reduce((a,b)=>apt(b.u,'guard')>apt(a.u,'guard')?b:a),pool=r.some(x=>x.j!=='guard')?r.filter(x=>x.j!=='guard'):r.filter(x=>x!==best);
    pool.reduce((a,b)=>apt(b.u,'cook')>apt(a.u,'cook')?b:a).j='cook';
  }
  return r;
}
const opLeader=id=>opMembers(G,id).filter(talker).reduce((a,b)=>!a||stat(b,'wil')>stat(a,'wil')?b:a,null)||opMembers(G,id)[0];
const opOk=c=>G.outposts&&G.outposts[c.op]&&opMembers(G,c.op).length?c:null;
Object.assign(EV,{
 op_trade:{t:'分部交易',pre:opOk,txt:c=>{const b=BASES[c.op],l=opLeader(c.op);return `${b.n}分部嘅 ${nm(l)} 用無線電聯絡：「我哋呢邊有啲嘢多咗，想同你換。」`},opts:[
  {l:'10 彈藥 → 18 食物',req:()=>G.res.ammo>=10,fx:c=>{G.outposts[c.op].loy+=3;return addRes({ammo:-10,food:18})}},
  {l:'15 食物 → 8 零件 + 4 藥品',req:()=>G.res.food>=15,fx:c=>{G.outposts[c.op].loy+=3;return addRes({food:-15,parts:8,med:4})}},
  {l:'免費送 10 食物過去',d:'忠誠 +15',req:()=>G.res.food>=10,fx:c=>{addRes({food:-10});const o=G.outposts[c.op];o.loy=Math.min(100,o.loy+15);return `${BASES[c.op].n}分部好感激。忠誠 ${o.loy}`}},
  {l:'唔換',fx:()=>'對方話「下次啦」。'}]},
 op_help:{t:'分部求援',pre:opOk,txt:c=>`${BASES[c.op].n}分部被屍群圍住，${nm(opLeader(c.op))} 喺無線電入面大叫：「頂唔順喇！有冇彈藥？有冇藥？」`,opts:[
  {l:'派 8 發彈藥過去',req:()=>G.res.ammo>=8,fx:c=>{addRes({ammo:-8});const o=G.outposts[c.op];o.loy=Math.min(100,o.loy+15);return `佢哋頂住咗。忠誠 ${o.loy}`}},
  {l:'派 3 份藥品過去',req:()=>G.res.med>=3,fx:c=>{addRes({med:-3});opMembers(G,c.op).forEach(u=>{u.inj=0;u.hp=Math.min(maxHp(u),u.hp+20)});const o=G.outposts[c.op];o.loy=Math.min(100,o.loy+10);return `傷者得救。忠誠 ${o.loy}`}},
  {l:'自己諗辦法',fx:c=>{const o=G.outposts[c.op];o.loy=Math.max(0,o.loy-15);const v=pick(opMembers(G,c.op));const d=hurt(v,ri(15,35));let t=`${nm(v)} 受重傷（-${d}）。`;if(v.hp<=0){killUnit(v,`喺${BASES[c.op].n}分部求援無果，戰死。`);t=`${nm(v)} 戰死。`}return `${t}\n分部對你好失望。忠誠 ${o.loy}`}}]},
 op_raid:{t:'聯合突襲',pre:opOk,txt:c=>`${BASES[c.op].n}分部發現附近有個無人看守嘅物資倉，但門口有一大群喪屍。佢哋問主據點要唔要一齊行動。`,opts:[
  {l:'派主據點最勁嘅人一齊去',d:'收穫大，有受傷風險',req:()=>able().length>0,fx:c=>{const u=bestBy(x=>eff(x,'guard'));const p=eff(u,'guard')+opMembers(G,c.op).reduce((s,x)=>s+apt(x,'guard')*.5,0);let t=`${nm(u)} 同分部嘅人一齊殺入去。\n`;if(p*rf(.7,1.3)>=22){const it=rollItem(pick(['SR','SSR']));addItem(it);t+=`大豐收：${addRes({food:15,ammo:12,parts:10})}，仲有一件${ITEMS[it].n}（${ITEMS[it].r}）`;G.outposts[c.op].loy+=8}else{const d=hurt(u,ri(12,28));t+=`喪屍太多，撤退。${nm(u)} 受傷（-${d}）。帶返 ${addRes({food:5})}`}return t}},
  {l:'由分部自己去',fx:c=>{const v=pick(opMembers(G,c.op));if(R()<.55){return `${nm(v)} 帶隊成功：${addRes({food:8,ammo:6})}`}const d=hurt(v,ri(10,25));return `${nm(v)} 受傷撤退（-${d}）。`}},
  {l:'太危險，唔去',fx:c=>{G.outposts[c.op].loy-=3;return '分部有啲失望。'}}]},
 op_rebel:{t:'分部叛變',pre:opOk,txt:c=>{const l=opLeader(c.op),b=BASES[c.op];return `${b.n}分部嘅無線電傳嚟 ${nm(l)} 把聲：

「我哋喺度捱餓捱凍，你哋喺主據點食好住好。由今日起，${b.n}自己話事。」

分部 ${opMembers(G,c.op).length} 個人都站喺佢嗰邊。`},opts:[
  {l:'送物資安撫',d:'食物 -15、彈藥 -10，忠誠回升',req:()=>G.res.food>=15&&G.res.ammo>=10,fx:c=>{addRes({food:-15,ammo:-10});G.outposts[c.op].loy=60;return '物資送到，對方收貨。\n分部忠誠回升到 60。'}},
  {l:'親自去談判',d:'派主據點意志最強嘅人',req:()=>able().some(talker),fx:c=>{const b=bestTalker(x=>stat(x,'wil')+(fxOf(x).deal?4:0)),l=opLeader(c.op);if(stat(b,'wil')+(fxOf(b).deal?4:0)+rf(0,10)>=stat(l,'wil')+8){G.outposts[c.op].loy=65;return `${nm(b)} 同 ${nm(l)} 傾咗成晚。\n大家都係為咗生存。分部忠誠回升到 65。`}return `${nm(b)} 講唔掂。\n${nm(l)} 收咗線。（分部仲未正式脫離，但忠誠好低）`}},
  {l:'由佢哋獨立',fx:c=>{const M=opMembers(G,c.op);M.forEach(u=>leaveUnit(u,`隨${BASES[c.op].n}分部獨立。`));delete G.outposts[c.op];return `${BASES[c.op].n}分部宣佈獨立，${M.length} 個人離開咗。`}},
  {l:'武力鎮壓',d:'用主據點保安實力對抗分部',req:()=>able().length>0,fx:c=>{const M=opMembers(G,c.op);const mine=act(G).reduce((s,u)=>s+eff(u,'guard'),0)*.5,theirs=M.reduce((s,u)=>s+apt(u,'guard'),0);const l=opLeader(c.op);if(mine*rf(.8,1.2)>theirs){killUnit(l,'帶頭叛變，被鎮壓。');G.outposts[c.op].loy=55;allSan(-5);return `叛亂平息。${nm(l)} 死咗。\n其他人低頭。全隊意志 -5`}const v=bestBy(x=>eff(x,'guard'));if(v){const d=hurt(v,ri(15,30))}M.forEach(u=>leaveUnit(u,'叛變後離開。'));delete G.outposts[c.op];return '鎮壓失敗，分部全部人走晒，仲有人受傷。'}}]}
});
/* 搬據點：舊據點可以做分部；搬入分部會解散 */
{const _rel=relocate;relocate=function(id){const prev=G.base;G.oldBases=G.oldBases||[];if(!G.oldBases.includes(prev))G.oldBases.push(prev);
  if(G.outposts&&G.outposts[id]){opMembers(G,id).forEach(u=>{u.op=null});delete G.outposts[id]}
  return _rel(id)}}
/* ---------- 介面 ---------- */
