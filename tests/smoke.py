"""煙霧測試：開遊戲、抽卡、倖存者地圖、一鍵分配、模擬 60 日，檢查有冇 JS 錯誤。

用法：
  pip install playwright && playwright install chromium
  sh build.sh && python3 tests/smoke.py
"""
import json, pathlib, re, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'index.html').as_uri()
ok = True

def check(name, cond, extra=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, extra)
    ok = ok and bool(cond)

# 同名函數：後面嗰個會靜靜雞蓋過前面，改錯舊版就冇效果
names = re.findall(r'(?m)^function (\w+)\(', ''.join(f.read_text(encoding='utf-8') for f in (ROOT / 'src').glob('*.js')))
dup = sorted({n for n in names if names.count(n) > 1})
check('冇重複函數（有就刪走舊嗰個）', not dup, dup)

with sync_playwright() as p:
    b = p.chromium.launch()
    for vw, vh in [(1440, 900), (390, 800)]:
        pg = b.new_page(viewport={'width': vw, 'height': vh})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(300)
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
        # 開局先播第一章過場畫面
        check(f'[{vw}] 第一章過場畫面', pg.locator('.chcard').count() == 1)
        pg.click('.chcard'); pg.wait_for_timeout(150)
        pg.click('.opt >> nth=0'); pg.click('#nx'); pg.wait_for_timeout(200)
        # 抽卡：真係撳掣（試過撞名令掣冇反應）
        pg.evaluate("G.res.bat+=20000;go('radio')"); pg.wait_for_timeout(150)
        pg.click('#p10'); pg.wait_for_timeout(1300)
        check(f'[{vw}] 抽卡 3D 登場', pg.locator('.rv').count() == 1)
        if pg.locator('#rvSkip').count(): pg.click('#rvSkip')
        elif pg.locator('#rvNext').count(): pg.click('#rvNext')
        pg.wait_for_timeout(200)
        check(f'[{vw}] 抽卡結果格', pg.locator('.pullgrid').count() == 1)
        pg.evaluate("closeOv()")
        pg.click('[data-rt="gear"]'); pg.click('#g10'); pg.wait_for_timeout(1300)
        check(f'[{vw}] 裝備空投', pg.locator('.rv').count() + pg.locator('.pullgrid').count() >= 1)
        pg.evaluate("closeOv()")
        # 倖存者地圖 + 一鍵分配
        pg.evaluate("""()=>{for(let i=0;i<5;i++){pull(10);closeOv()};G.queue=[];
          ['market','estate','hardware'].forEach(k=>G.clear[k]=100);
          G.outposts={market:{loy:60,last:''},estate:{loy:60,last:''}};save();go('crew')}""")
        pg.wait_for_timeout(200)
        for m in ['bal', 'main', 'def', 'fa']:
            r = pg.evaluate(f"autoDistribute('{m}')")
            check(f'[{vw}] 一鍵分配 {m}', r['main'] > 0, r)
        pg.evaluate("save();render()"); pg.wait_for_timeout(200)
        if vw > 760:
            ov = pg.evaluate("""(()=>{const n=[...document.querySelectorAll('.mnode')].map(n=>n.getBoundingClientRect());let c=0;
              for(let i=0;i<n.length;i++)for(let j=i+1;j<n.length;j++){const a=n[i],b=n[j];if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)c++}return c})()""")
            check(f'[{vw}] 地圖方塊冇重疊', ov == 0, ov)
        # 分部全部人最叻都係守夜（用家第 86 日撞到 reduce 空陣列，結束一日冇反應）
        r = pg.evaluate("""()=>{const _a=apt;apt=(u,j)=>j==='guard'?50:1;try{return opRoles(G.units.slice(0,4)).map(x=>x.j).join(',')}catch(e){return 'ERROR '+e.message}finally{apt=_a}}""")
        check(f'[{vw}] 分部全部守夜都分到工', 'ERROR' not in r and 'cook' in r, r)
        # 模擬 60 日
        pg.evaluate("""()=>{for(let d=0;d<60;d++){G.queue=[];if(G.over)break;autoAssign();endDay()}}""")
        check(f'[{vw}] 模擬 60 日', pg.evaluate('G.day') > 30, pg.evaluate('G.day'))
        for v in ['base', 'crew', 'radio', 'ach', 'log', 'menu']:
            pg.evaluate(f"go('{v}')"); pg.wait_for_timeout(80)
        # 出錯要完全還原：結算中途同事件選項
        r = pg.evaluate("""()=>{G.queue=[];save();const a=JSON.stringify(G),s=localStorage.zomibee_v1,o=simOutposts;
          simOutposts=()=>{throw new Error('測試')};go('base');doEnd();simOutposts=o;const dlg=!!$('.errbox');closeOv();
          return [dlg,JSON.stringify(G)===a,localStorage.zomibee_v1===s]}""")
        check(f'[{vw}] 結算出錯完全還原', all(r), r)
        errs[:] = [e for e in errs if '測試' not in e]
        # 儲存失敗要出警告，成功之後要消失
        r = pg.evaluate("""()=>{const f=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('滿')};save();const a=$('#savewarn').hidden;Storage.prototype.setItem=f;save();return [a,$('#savewarn').hidden]}""")
        check(f'[{vw}] 儲存失敗有警告', r == [False, True], r)
        # 角色面板直接調去分部（手機唔使拖）
        r = pg.evaluate("""()=>{const id=Object.keys(G.outposts)[0],u=G.units.find(x=>!isAnimal(x)&&!x.inf&&!x.iso);if(!id)return null;
          opMembers(G,id).forEach(x=>x.op=null);u.act=false;u.op=null;openUnit(u.id);const m=$('#mv');m.value=id;m.dispatchEvent(new Event('change'));const ok=u.op===id;closeOv();return ok}""")
        check(f'[{vw}] 角色面板調去分部', r in (True, None), r)
        # 角色面板可以喺新地點設立分部（手機唔使拖）
        r = pg.evaluate("""()=>{const k=Object.keys(BASES).find(k=>k!==G.base&&!G.outposts[k]);G.clear[k]=100;const u=G.units.find(x=>!isAnimal(x)&&!x.inf&&!x.iso);
          u.act=false;u.op=null;openUnit(u.id);const m=$('#mv');m.value='new:'+k;m.dispatchEvent(new Event('change'));const ok=!!G.outposts[k]&&u.op===k&&hops(G,k).base===1;closeOv();u.op=null;delete G.outposts[k];return ok}""")
        check(f'[{vw}] 角色面板設立分部', r, r)
        # 舊存檔嘅個人背包：物品要全部返倉庫，做兩次都唔會多計
        r = pg.evaluate("""()=>{const cu=Object.keys(CH).filter(id=>CH[id].fa.includes('仙'));const g={res:{food:1,water:1,med:1,ammo:1,serum:1,core:1},stash:{pill:2,manual:1},units:[{id:'c_chan',bag:{can:2,bottle:1,bandage:3,mag:2,serumv:1,core:1}},{id:cu[0],bag:{pill:7,manual:1}},{id:cu[1],cult:3,bag:{}}]};
          unpackBags(g);unpackBags(g);return JSON.stringify([g.res,g.stash,g.units.map(u=>[u.cult||0,'bag' in u])])}""")
        check(f'[{vw}] 舊背包物品全部返倉庫', r == '[{"food":3,"water":2,"med":4,"ammo":7,"serum":2,"core":2},{"pill":9},[[0,false],[2,false],[3,false]]]', r)
        # 轉分頁唔可以郁：開局視窗、分配人手、角色面板
        r = pg.evaluate("""()=>{const pos=(open,tabs)=>{open();const n=document.querySelectorAll(tabs).length,o=new Set();
            for(let i=0;i<n;i++){document.querySelectorAll(tabs)[i].click();const t=document.querySelector(tabs).getBoundingClientRect(),m=$('#ovroot .modal').getBoundingClientRect();o.add([t.top,m.height].map(Math.round).join())}closeOv();return o.size};
          return [pos(openNewGame,'[data-st]'),pos(openBulk,'[data-bt]'),pos(()=>openUnit(G.units[0].id),'[data-sht]')]}""")
        check(f'[{vw}] 彈窗轉分頁唔會郁', r == [1, 1, 1], r)
        # 字唔可以細過 12px、唔可以左右爆版
        for v in ['base', 'crew', 'radio', 'ach', 'log', 'menu']:
            r = pg.evaluate("""v=>{go(v);const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),o=[];while(w.nextNode()){const e=w.currentNode.parentElement;if(w.currentNode.textContent.trim()&&!e.closest('script,style,svg')&&e.offsetWidth&&parseFloat(getComputedStyle(e).fontSize)<12)o.push(e.className)}
              return [[...new Set(o)],document.documentElement.scrollWidth-innerWidth]}""", v)
            check(f'[{vw}] {v} 字級同闊度', not r[0] and r[1] <= 0, r)
        if vw > 900:
            # 一版睇晒：據點頁同倖存者頁唔可以捲（用家講過好多次）
            pg.evaluate("""()=>{const cap=bedCap(G);let n=act(G).filter(u=>!isAnimal(u)).length;G.units.forEach(u=>{if(!u.act&&!isAnimal(u)&&n<cap){u.act=true;u.op=null;u.job=bestJob(u);n++}});autoAssign()}""")
            for v in ['base', 'crew']:
                pg.evaluate(f"go('{v}')"); pg.wait_for_timeout(150)
                h = pg.evaluate("document.documentElement.scrollHeight")
                check(f'[{vw}] {v} 一版睇晒（滿床）', h <= vh, h)
        # 多周目：天崩開局 + 章節亂數，行最多 30 日（之後還原原本嗰局）
        r = pg.evaluate("""()=>{const keep=JSON.stringify(G);fresh({start:'lone',shuffle:true});G.queue=[];
          for(let d=0;d<30;d++){G.queue=[];if(G.over)break;autoAssign();endDay()}
          const out={day:G.day,ch:G.ch,order:!!G.order,lone:G.units.some(u=>u.id===LONE)};G=JSON.parse(keep);return out}""")
        check(f'[{vw}] 天崩開局 + 亂數章節', r['day'] >= 10 and r['order'], r)  # 自動跳過事件冇人加入，一個人會死，屬正常難度
        check(f'[{vw}] 冇 JS 錯誤', not errs, errs[:3])
        pg.close()
    b.close()
sys.exit(0 if ok else 1)
