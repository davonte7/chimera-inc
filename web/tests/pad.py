# Plays with a fake PS5 controller only, then measures frame time.
import os,sys
from playwright.sync_api import sync_playwright
url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
M="""window.GP={connected:true,mapping:'standard',id:'DualSense Wireless Controller',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0})),R:0,vibrationActuator:{playEffect(){GP.R++;return Promise.resolve()}}};navigator.getGamepads=()=>[GP,null];"""
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1920,'height':1080});errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.add_init_script(M);g.goto(url);g.wait_for_timeout(400)
    def d(i,v=1):g.evaluate(f"GP.buttons[{i}]={{pressed:{'true' if v else 'false'},value:{v}}}")
    def t(i,ms=90):d(i);g.wait_for_timeout(ms);d(i,0);g.wait_for_timeout(90)
    foc=lambda:g.evaluate("(document.activeElement.dataset.a||document.activeElement.tagName)")
    def seek(want,maxn=40):  # steer to a control using only the d-pad, by position
        for _ in range(maxn):
            r=g.evaluate("""w=>{const a=document.activeElement.getBoundingClientRect(),e=document.querySelector(`[data-a^="${w}"]`);if(!e)return'none';if(e===document.activeElement)return'ok';const m=e.closest('.list,.panel');const b=e.getBoundingClientRect(),x=b.x+b.width/2-a.x-a.width/2,y=b.y+b.height/2-a.y-a.height/2;return Math.abs(x)>Math.max(a.width,b.width)/2?(x>0?15:14):(y>0?13:12)}""",want)
            if r=='ok':return True
            if r=='none':break
            q=foc();t(r)
            if foc()==q:t({15:13,14:13,12:14,13:15}[r])
        print('could not reach',want,'at',foc());return False
    print('title focus',foc());t(0);g.wait_for_timeout(300);print('in game',g.evaluate("UI.run&&UI.S!==0"))
    t(0) if seek('lab:feed') else 0; t(0) if seek('use:kibble') else 0;print('goal',g.evaluate("DATA.GOALS[Engine.S.goal][0]"))
    m=g.evaluate("Engine.rat().mut");d(7,.4);g.wait_for_timeout(1500);r1=g.evaluate("Engine.rat().rads");g.screenshot(path=sys.argv[1]+'/pad-lab.jpg',type='jpeg');d(7,0);g.wait_for_timeout(300);print('R2 rads',round(r1,1),'beam off',g.evaluate("Stage.beam")==0)
    t(4);t(4);t(4);print('L1 x3 ->',g.evaluate("UI.tab"));t(0) if seek('site:0') else 0;print('modal',foc());g.screenshot(path=sys.argv[1]+'/pad-pre.jpg',type='jpeg');t(0);g.wait_for_timeout(300);print('fighting',g.evaluate("Fight.on"));t(2);g.wait_for_timeout(200);print('rage used',g.evaluate("document.querySelector('[data-a=\"cmd:rage\"]').disabled"));g.screenshot(path=sys.argv[1]+'/pad-fight.jpg',type='jpeg');t(11);g.wait_for_timeout(2500);print('result',foc());t(1);g.wait_for_timeout(200);print('mine open',g.evaluate("Engine.S.mines.m1.open"),'fight closed',not g.evaluate("!!Fight.on"))
    t(5);print('R1 ->',g.evaluate("UI.tab"));t(0) if seek('sendto:m1') else 0;print(foc());t(0);print('crew in mine',g.evaluate("Engine.S.mines.m1.crew.length"))
    t(9);print('menu open',g.evaluate("!document.querySelector('#modal').hidden"));t(5);t(5);t(5);g.screenshot(path=sys.argv[1]+'/pad-help.jpg',type='jpeg');t(1);t(1);print('back to',g.evaluate("UI.tab"),'rumbles',g.evaluate("GP.R"))
    for w in ['lab','craft','bay','world','crew','store']:
        # every control reachable from the first by d-pad?
        print(w,g.evaluate("""w=>{UI.go(w);const all=[...document.querySelectorAll('#app button')].filter(e=>e.getBoundingClientRect().width&&!e.disabled),seen=new Set([all[0]]),q=[all[0]],s=Sound.play;Sound.play=()=>{};while(q.length){const e=q.pop();for(const d of['up','down','left','right']){e.focus();Pad.move(d);const n=document.activeElement;if(!seen.has(n)){seen.add(n);q.push(n)}}}Sound.play=s;const miss=all.filter(e=>!seen.has(e));return all.length+' controls, unreachable: '+miss.map(e=>e.dataset.a).join()}""",w))
    g.evaluate("UI.go('lab')");print('draw ms',g.evaluate("(()=>{let t=performance.now();for(let i=0;i<60;i++)Stage.draw(.016);return ((performance.now()-t)/60).toFixed(2)})()"),'ui ms',g.evaluate("(()=>{let t=performance.now();for(let i=0;i<60;i++){UI.render();UI.live()}return ((performance.now()-t)/60).toFixed(2)})()"))
    g.evaluate("UI.save()");g.reload();g.wait_for_timeout(300);print('slot after reload:',g.inner_text('.slot >> nth=0').replace('\n',' | '));g.screenshot(path=sys.argv[1]+'/title2.jpg',type='jpeg')
    print('errors',errs);b.close()
