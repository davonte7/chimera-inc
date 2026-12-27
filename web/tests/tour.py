# python3 tests/tour.py out_dir : opens every screen on phone and desktop and reports errors
import sys,os
from playwright.sync_api import sync_playwright
o=sys.argv[1];os.makedirs(o,exist_ok=True);url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
RICH="""()=>{const E=Engine,S=E.S;S.goal=12;S.credits=84210;S.champ=3;S.seen=[1,2,3,4,5];S.best=162;const r=E.rat();r.lvl=162;r.prim=[62,54,48];r.parts.forEach((p,i)=>{p.g=[34,40,30,38,33,31,36][i];p.t=[1,1,3,1,1,2,1][i]});r.mut=640;r.rads=22;r.tox=38;r.food=71;r.hp=88;r.en=80;r.imp=[{id:'skull',cond:100},null,null,{id:'muscle2',cond:100},null,{id:'bones',cond:50}];['m1','m2','m3','m4'].forEach(k=>S.mines[k].open=true);S.crew.slice(2,4).forEach(c=>E.assign(c,'m1'));E.assign(S.crew[4],'m2');Object.assign(S.inv,{rubble:44,ore:31,bone:18,wire:9,alloy:6,crystal:8,leaf:12,poly:5,tonic:4,mutagen:7,antitox:9,mender:4,kibble:16,muscle1:1,nerve:2,ribs:1,flesh:5,bio:22,pig_red:2,ironblood:1});[40,88,120].forEach((l,i)=>S.rats.push(E.spawn(l,[[3],[7],[2,4]][i])));S.raid={reg:2,lvl:180,t:S.time+300};E.queue('wire',4);E.queue('alloy',2);UI.hush=1;UI.paint();UI.render(true)}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files'])
    for nm,w,h in [('d',1440,860),('m',390,844)]:
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=nm=='m');g=c.new_page();g.on('console',lambda m:print(nm,m.type,m.text) if m.type in('error','warning') else None);g.on('pageerror',lambda e:print(nm,'ERR',e));n=[0]
        def s(k):
            g.wait_for_timeout(350);g.screenshot(path=f'{o}/{nm}-{k}.jpg',type='jpeg',quality=80);bad=g.evaluate("()=>{const r=[];const W=innerWidth;document.querySelectorAll('#screen *,#modal *,#top *,#fight *').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&b.right>W+2&&!e.closest('.seg')&&getComputedStyle(e).position!=='absolute')r.push(e.tagName+'.'+e.className)});return r.slice(0,4)}");
            if bad:print(nm,k,'overflow',bad)
        g.goto(url);s('0title');g.click('[data-a="slotgo:0"]');s('1start');g.evaluate(RICH);g.wait_for_timeout(600);s('2lab')
        for t in ['craft','bay','world','crew','store']:
            g.evaluate(f"UI.go('{t}')");s('3'+t)
        g.evaluate("UI.go('lab');UI.ACT.lab('implant')");s('4implant');g.evaluate("UI.go('world');UI.ACT.site('1')");s('4shop');g.evaluate("UI.ACT.back();UI.ACT.site('4')");s('5pit')
        g.evaluate("UI.ACT.champ(3)");s('6pre');g.evaluate("UI.ACT.fight()");g.wait_for_timeout(1500);s('7fight');g.evaluate("UI.ACT.fskip()");g.wait_for_timeout(1800);s('8result');g.evaluate("UI.close();UI.ACT.menu()");s('9menu');g.evaluate("UI.close();UI.ACT.photo()");s('9photo');g.evaluate("UI.close();UI.ACT.fuse(String(Engine.S.rats[1].id))");s('9fuse');c.close()
    b.close()
