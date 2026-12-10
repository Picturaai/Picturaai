"""Pictura Studio launch film. Exact UI captures + independently animated elements."""
import json
from pathlib import Path

STYLE = """
@font-face{font-family:'DM Sans';src:url('assets/dm-regular.ttf')}@font-face{font-family:'DM Sans';src:url('assets/dm-bold.ttf');font-weight:700}@font-face{font-family:'Space Mono';src:url('assets/space-mono.ttf')}
:root{--bg:oklch(0.98 0.005 75);--fg:oklch(0.25 0.02 50);--card:oklch(0.995 0.002 75);--copper:oklch(0.62 0.14 45);--soft:oklch(0.94 0.01 75);--border:oklch(0.91 0.015 75)}
*{box-sizing:border-box}body{margin:0;color:var(--fg);font-family:'DM Sans',sans-serif}#root{position:relative;overflow:hidden;background:var(--bg)}.scene{position:absolute;inset:0;overflow:hidden;background:var(--bg)}h1,h2,p{margin:0}.wordmark{font-weight:700;letter-spacing:-.05em}.mono{font-family:'Space Mono',monospace}.screen{position:absolute;left:0;top:0;width:1920px;height:auto;transform-origin:0 0}.subshot{position:absolute;inset:0;overflow:hidden;background:var(--bg)}.label{position:absolute;left:96px;top:62px;padding:16px 25px;font-size:43px;line-height:1.1;font-weight:700;letter-spacing:-1.5px;border:2px solid var(--border);border-radius:18px;background:var(--card);z-index:9}.label.small{font-size:34px}.chip{position:absolute;font-family:'Space Mono';font-size:62px;line-height:1;padding:27px 34px;background:var(--soft);border:3px solid var(--copper);border-radius:20px;z-index:12;white-space:nowrap}.pause{left:590px;top:590px}.whisper{left:1050px;top:720px}.sigh{left:1380px;top:560px}.wavebox{position:absolute;left:490px;top:825px;width:1260px;height:150px;padding:25px 34px;border:2px solid var(--border);border-radius:24px;background:var(--card);display:flex;align-items:center;gap:25px;z-index:15}.waveplay{font-size:37px;width:65px;height:65px;display:grid;place-items:center;background:var(--fg);color:var(--bg);border-radius:50%;flex:none}.wave{display:flex;align-items:center;gap:7px;width:100%;height:100px;overflow:hidden}.wave i{display:block;min-width:9px;width:9px;background:var(--copper);border-radius:6px;transform-origin:center}.intro{background:var(--bg)}.intro .brand{position:absolute;left:110px;top:90px;font-size:68px}.intro h1{position:absolute;left:104px;top:285px;width:950px;font-size:146px;font-weight:700;line-height:.99;letter-spacing:-9px;z-index:4}.intro h1 span{display:inline-block}.intro .products{position:absolute;left:114px;top:675px;font-size:43px;z-index:4}.introbase{position:absolute;left:0;bottom:0;width:1920px;height:260px;background:var(--copper)}.artcard{position:absolute;border:3px solid var(--border);border-radius:28px;overflow:hidden;width:500px;height:670px;background:var(--card);z-index:3}.artcard img{width:100%;height:550px;object-fit:cover;object-position:65% center}.artcard p{font-size:36px;font-weight:700;padding:24px}.art1{left:1050px;top:105px}.art2{left:1500px;top:250px}.introtrace{position:absolute;left:110px;top:820px;width:750px;height:6px;background:var(--fg);z-index:4;transform-origin:left}.methodcard{position:absolute;left:250px;top:255px;width:680px;border:3px solid var(--copper);border-radius:32px;overflow:hidden;z-index:10;background:var(--bg)}.methodcard img{width:100%;display:block}.method2{left:1020px;top:330px;width:670px;border-color:var(--border)}.reference{position:absolute;left:100px;top:190px;width:570px;height:690px;border:3px solid var(--border);border-radius:28px;overflow:hidden;z-index:10;background:var(--card)}.reference img{width:100%;height:100%;object-fit:cover}.reference-title{position:absolute;left:30px;top:28px;background:var(--card);border:2px solid var(--border);border-radius:99px;padding:12px 20px;font-size:27px}.prompt{position:absolute;left:805px;top:675px;z-index:12;font-size:56px;font-weight:700;letter-spacing:-2px;white-space:nowrap}.prompt span{display:inline-block}.thumbs{position:absolute;left:805px;top:800px;display:flex;gap:14px;z-index:12}.thumbs img{width:175px;height:135px;object-fit:cover;border:3px solid var(--border);border-radius:15px}.storytag{left:1110px;top:760px;font-size:53px}.counter{position:absolute;left:870px;top:330px;font-family:'Space Mono';font-size:115px;letter-spacing:-7px;background:var(--card);padding:14px 30px;z-index:12;min-width:480px;border-bottom:7px solid var(--copper)}.counter-label{position:absolute;left:906px;top:490px;z-index:12;font-size:35px;background:var(--card);padding:8px}.device-desktop{position:absolute;left:65px;top:245px;width:1220px;height:790px;border:3px solid var(--border);border-radius:22px;overflow:hidden;background:var(--card)}.device-desktop img{width:1220px;position:absolute;left:0;top:0}.phone{position:absolute;left:1390px;top:62px;width:390px;height:960px;border:5px solid var(--fg);border-radius:35px;overflow:hidden;background:var(--card)}.phone img{width:380px;position:absolute;left:0;top:0}.everywhere h2{position:absolute;left:96px;top:65px;font-size:105px;letter-spacing:-5px;line-height:1}.everywhere .devicechip{left:710px;top:670px;font-size:42px}.cursor{position:absolute;left:0;top:0;width:38px;height:49px;z-index:50;transform-origin:7px 4px}.cursor svg{width:100%;height:100%;display:block}.ripple{position:absolute;left:0;top:0;width:90px;height:90px;border:4px solid var(--copper);border-radius:50%;z-index:49;opacity:0}.cover{position:absolute;left:0;top:0;width:1920px;height:1080px;background:var(--copper);z-index:70;transform-origin:left}.outro{background:var(--copper)}.outro .wordmark{position:absolute;left:112px;top:140px;font-size:110px;z-index:3}.outro h1{position:absolute;left:104px;top:360px;max-width:1600px;font-size:143px;line-height:1.05;letter-spacing:-8px;z-index:3}.outro h1 span{display:inline-block}.outro .url{position:absolute;left:112px;top:725px;font-size:67px;letter-spacing:-2px;z-index:3}.outro .url span{display:inline-block}.outrobar{position:absolute;left:112px;top:875px;width:1696px;height:12px;background:var(--fg);transform-origin:left}.outroline{position:absolute;left:112px;top:925px;width:1200px;height:4px;background:var(--fg);transform-origin:right}.orbit{position:absolute;width:650px;height:650px;right:-250px;top:-300px;border:3px solid var(--fg);border-radius:50%}
"""

PORTRAIT = """
.screen{width:1080px}.intro .brand{left:65px;top:270px;font-size:70px}.intro h1{left:58px;top:430px;font-size:130px;letter-spacing:-7px;width:930px}.intro .products{left:65px;top:730px;font-size:47px}.introbase{width:1080px;height:650px}.artcard{width:570px;height:720px;top:920px;border-radius:30px}.artcard img{height:600px}.art1{left:45px}.art2{left:640px;top:1030px}.introtrace{left:65px;top:837px;width:800px}.label{left:60px;top:120px;font-size:48px;padding:18px 24px}.label.small{font-size:43px}.pause{left:60px;top:1020px}.whisper{left:460px;top:1150px}.sigh{left:510px;top:910px}.chip{font-size:55px;padding:25px 29px}.wavebox{left:60px;top:1330px;width:880px;height:160px}.waveplay{font-size:33px}.wave{gap:6px}.wave i{min-width:7px;width:7px}.methodcard{left:75px;top:470px;width:840px}.method2{left:180px;top:1030px;width:760px}.reference{left:60px;top:280px;width:760px;height:850px}.reference-title{font-size:32px}.prompt{left:70px;top:1215px;font-size:68px}.thumbs{left:70px;top:1330px;gap:14px}.thumbs img{width:240px;height:180px}.storytag{left:530px;top:1110px;font-size:50px}.counter{left:70px;top:650px;font-size:150px;min-width:720px;padding:25px 35px}.counter-label{left:110px;top:880px;font-size:44px}.device-desktop{display:none}.phone{left:75px;top:80px;width:870px;height:1760px;border-radius:40px}.phone img{width:860px}.everywhere h2{left:65px;top:250px;font-size:97px;letter-spacing:-5px;z-index:12;background:var(--card);padding:18px}.everywhere .devicechip{left:90px;top:1220px;font-size:44px}.cover{width:1080px;height:1920px}.outro .wordmark{left:72px;top:380px;font-size:105px}.outro h1{left:65px;top:630px;max-width:840px;font-size:130px;letter-spacing:-7px}.outro .url{left:72px;top:1110px;font-size:66px;letter-spacing:-3px}.outrobar{left:72px;top:1315px;width:820px;height:13px}.outroline{left:72px;top:1390px;width:640px;height:4px}.orbit{width:900px;height:900px;right:-450px;top:-530px}
"""

POLISH = """
.subshot{z-index:25}.create .label,.visual .label{display:none}
.method-matte{position:absolute;left:315px;top:145px;width:1500px;height:900px;background:var(--bg);z-index:8}
.prompt-matte{position:absolute;left:755px;top:630px;width:1000px;height:350px;background:var(--card);border:2px solid var(--border);border-radius:26px;z-index:11}
.balance-matte{position:absolute;left:700px;top:200px;width:1030px;height:500px;background:var(--card);border:2px solid var(--border);border-radius:30px;z-index:11}.counter-label{top:550px}
.visual-matte{position:absolute;left:320px;top:200px;width:1600px;height:880px;background:var(--bg);z-index:8}
.reference{left:370px;top:250px;width:570px;height:690px}
.prompt-matte{left:1010px;top:440px;width:780px;height:400px}
.prompt{left:1050px;top:490px;font-size:52px}.thumbs{left:1050px;top:625px}
.device-desktop{left:-260px;top:220px;width:1660px;height:900px}.device-desktop img{width:1660px}
.phone{left:1450px}
.cursor{opacity:0}
.navdemo{position:absolute;inset:0;z-index:30;overflow:hidden;background:var(--bg)}
.nav-canvas{position:absolute;left:0;top:0;width:1920px;height:1280px;transform-origin:0 0}
.nav-base{width:1920px;display:block}.more-menu{position:absolute;left:350.667px;top:712px;width:309.333px;height:194.667px;overflow:hidden}
.more-menu img{width:100%;height:100%;display:block}
.draft-card{position:absolute;left:470px;top:855px;width:1200px;z-index:12}
.draft-card img{width:100%;display:block}
.route-loader{position:absolute;inset:0;z-index:72;background:var(--bg);overflow:hidden}
.route-loader img{width:100%;height:100%;object-fit:cover}
.storytag{top:660px}
.story .tag-stage{position:absolute;left:1040px;top:620px;width:720px;height:180px;background:var(--card);border:2px solid var(--border);border-radius:24px;z-index:10}
.everywhere .devicechip{display:none}
"""

MOBILE_POLISH = """
.method-matte{left:25px;top:180px;width:1010px;height:2000px}
.methodcard{left:75px;top:400px;width:800px}.method2{left:110px;top:1170px;width:800px}
.prompt-matte{left:45px;top:1180px;width:900px;height:370px}
.balance-matte{left:30px;top:420px;width:960px;height:710px}
.counter-label{top:950px}
.visual-matte{left:25px;top:440px;width:1030px;height:1480px}
.reference{left:70px;top:480px;width:850px;height:850px}
.prompt-matte{left:65px;top:1390px;width:920px;height:360px}
.prompt{left:100px;top:1425px;font-size:68px}.thumbs{left:100px;top:1540px}
.everywhere .devicechip{display:none}.everywhere h2{left:75px;top:65px;font-size:88px;padding:0;background:var(--bg)}
.phone{left:75px;top:240px;height:1640px}
.outro .wordmark{top:560px}.outro h1{top:810px}.outro .url{top:1290px}.outrobar{top:1495px}.outroline{top:1570px}
.methodcard{width:760px;top:350px}.method2{top:1040px}
.draft-card{left:75px;top:1650px;width:900px}
.tag-stage{position:absolute;left:0;top:900px;width:1080px;height:1020px;background:var(--card);border-top:2px solid var(--border);z-index:10}
.pause{top:1060px}.sigh{top:960px}.whisper{top:1190px}
.story .tag-stage{left:0;top:1200px;width:1080px;height:720px;border-left:0;border-right:0;border-bottom:0;border-radius:0}
.storytag{top:1300px}.story .wavebox{top:1510px}
"""

def wave():
    return '<div class="wavebox"><div class="waveplay">Ⅱ</div><div class="wave">'+''.join(f'<i style="height:{18+(i*37)%78}px"></i>' for i in range(90))+'</div></div>'

def shot(name, cls, mobile):
    return f'<img class="screen {cls}" src="assets/{name}-{"393" if mobile else "1440"}.png" alt="" data-layout-ignore>'

def build(path, mobile):
    W,H,D=(1080,1920,30) if mobile else (1920,1080,44)
    T=[0,3,10,15.5,21.25,26] if mobile else [0,4,15,21.8,29.2,38]
    create=7 if mobile else 11
    story=17.5 if mobile else 24
    devices=24 if mobile else 32
    intro='''<section class="scene intro"><div class="introbase"></div><div class="brand wordmark">Pictura</div><h1><span>Pictura</span> <span>Studio.</span></h1><p class="products">Voice. Image. Video.</p><div class="artcard art1"><img src="assets/voice_card_narrator_nigerian.jpg" alt=""><p>Narration</p></div><div class="artcard art2"><img src="assets/voice_card_podcast_nigerian.jpg" alt=""><p>Podcast</p></div><div class="introtrace"></div></section>'''
    voice=f'''<section class="scene voice">{shot("tts","tts-screen",mobile)}<div class="chip pause">[pause]</div><div class="chip whisper">[whisper]</div><div class="chip sigh">[sigh]</div>{wave()}<div class="subshot create">{shot("create-voice","create-screen",mobile)}<div class="label">Create Voice</div><div class="methodcard method1"><img src="assets/method-clone.png" alt="" data-layout-ignore></div><div class="methodcard method2"><img src="assets/method-find.png" alt="" data-layout-ignore></div></div></section>'''
    visual=f'''<section class="scene visual">{shot("image-video","image-screen",mobile)}<div class="label">Image & Video</div><div class="reference"><img src="assets/lagos-runner.jpg" alt=""><span class="reference-title">Image reference</span></div><div class="prompt"><span>Lagos</span> <span>sunset.</span></div><div class="thumbs">'''+''.join('<img src="assets/lagos-runner.jpg" alt="">' for _ in range(3))+'''</div></section>'''
    storyhtml=f'''<section class="scene narrative">{shot("audiobooks","books-screen",mobile)}<div class="subshot story">{shot("story-editor","story-screen",mobile)}<div class="chip storytag">[pause]</div>{wave()}</div></section>'''
    everywhere=f'''<section class="scene account">{shot("billing","billing-screen",mobile)}<div class="counter">0</div><div class="counter-label">Credits Remaining</div><div class="subshot everywhere"><h2>{"Your studio." if mobile else "Desktop to mobile."}</h2><div class="device-desktop"><img src="assets/tts-1440.png" alt="" data-layout-ignore></div><div class="phone"><img src="assets/{"navigation" if mobile else "tts"}-390.png" alt="" data-layout-ignore></div><div class="chip devicechip">[whisper]</div></div></section>'''
    outro='''<section class="scene outro"><div class="orbit"></div><div class="wordmark">Pictura</div><h1><span>Create</span> <span>with</span> <span>Pictura.</span></h1><div class="url"><span>picturaai.sbs</span> <span>↗</span></div><div class="outrobar"></div><div class="outroline"></div></section>'''
    cursor='''<div class="ripple" data-layout-ignore></div><div class="cursor" data-layout-ignore><svg viewBox="0 0 38 49"><path d="M4 3v37l10-9 7 15 7-4-7-15 13-2Z" fill="oklch(0.25 0.02 50)" stroke="oklch(0.995 0.002 75)" stroke-width="3"/></svg></div>'''
    voice=voice.replace('<div class="label">Create Voice</div>','<div class="label">Create Voice</div><div class="method-matte"></div>')
    if mobile:
        voice=voice.replace('<div class="chip pause">','<div class="tag-stage"></div><div class="chip pause">')
    storyhtml=storyhtml.replace('<div class="chip storytag">','<div class="tag-stage"></div><div class="chip storytag">')
    voice=voice.replace('</div></section>','<div class="draft-card"><img src="assets/voice-drafts.png" alt="" data-layout-ignore></div></div></section>')
    visual=visual.replace('<div class="reference">','<div class="visual-matte"></div><div class="reference">')
    visual=visual.replace('<div class="prompt">','<div class="prompt-matte"></div><div class="prompt">')
    everywhere=everywhere.replace('<div class="counter">','<div class="balance-matte"></div><div class="counter">')
    # Home is the same new native studio, not a simplified device illustration.
    everywhere=everywhere.replace('src="assets/tts-1440.png"', 'src="assets/home-1440.png"')
    everywhere=everywhere.replace(f'src="assets/{"navigation" if mobile else "tts"}-390.png"', 'src="assets/home-full-393.png"')
    loader=f'<div class="route-loader" data-layout-ignore><img src="assets/loader-{"393" if mobile else "1440"}.png" alt=""></div>'
    if not mobile:
        nav='<div class="navdemo"><div class="nav-canvas"><img class="nav-base" src="assets/history-1440.png" alt="" data-layout-ignore><div class="more-menu"><img src="assets/more-panel.png" alt="" data-layout-ignore></div></div></div>'
        everywhere=everywhere.replace('</div></section>', '</div>'+nav+'</section>')
    script=r"""
const tl=gsap.timeline({paused:true});window.__timelines={pictura:tl};
const T=TIMES, M=MOBILE, D=DURATION;
const CREATE=CREATE_TIME, STORY=STORY_TIME, DEVICES=DEVICES_TIME;
const scenes=['.intro','.voice','.visual','.narrative','.account','.outro'];
function enter(sel,t,d=.65){tl.fromTo(sel,{opacity:0},{opacity:1,duration:d,ease:'power3.out'},t)}
function cover(t){
 tl.fromTo('.cover',{xPercent:-102},{xPercent:0,duration:.3,ease:'power3.in'},t-.3);
 tl.to('.cover',{xPercent:102,duration:.38,ease:'power3.out'},t);
}
scenes.forEach((s,i)=>{
 if(i){tl.set(s,{opacity:0},0);tl.set(s,{opacity:1},T[i]);tl.set(scenes[i-1],{opacity:0},T[i]+.01);if(i!==1)cover(T[i]);}
});
function camera(sel,t,end,from,to){
 tl.fromTo(sel,from,{...to,duration:end-t,ease:'power1.inOut',immediateRender:true},t);
}
function tap(x,y,t){
 tl.to('.cursor',{opacity:1,duration:.15},t-.7);
 tl.to('.cursor',{x:x,y:y,duration:.65,ease:'power3.inOut'},t-.7);
 tl.to('.cursor',{scale:.72,duration:.12,yoyo:true,repeat:1,ease:'power2.inOut'},t);
 tl.fromTo('.ripple',{x:x-35,y:y-35,scale:.25,opacity:1},{scale:1.4,opacity:0,duration:.55,ease:'power2.out',immediateRender:false},t);
 tl.to('.cursor',{opacity:0,duration:.2},t+.55);
}
tl.fromTo('.intro .brand',{y:30},{y:0,duration:.8,ease:'power3.out'},0);
tl.fromTo('.intro h1 span',{y:110,opacity:0},{y:0,opacity:1,stagger:.15,duration:.85,ease:'expo.out'},.2);
enter('.intro .products',.5,.55);
tl.fromTo('.introbase',{yPercent:100},{yPercent:0,duration:1.15,ease:'power3.inOut'},.15);
tl.fromTo('.art1',{x:450,y:100,rotation:8},{x:0,y:0,rotation:-3,duration:1.05,ease:'power4.out'},.35);
tl.to('.art1',{x:M?-20:-70,y:M?-70:40,rotation:0,duration:T[1]-1.45,ease:'power1.inOut'},1.4);
tl.fromTo('.art2',{x:600,y:200,rotation:12},{x:0,y:0,rotation:4,duration:1.1,ease:'expo.out'},.55);
tl.to('.art2',{x:M?-180:-190,y:-55,rotation:0,duration:T[1]-1.7,ease:'power1.inOut'},1.65);
tl.fromTo('.introtrace',{scaleX:0},{scaleX:1,duration:T[1]-.9,ease:'power1.inOut'},.8);
tl.set('.route-loader',{opacity:0},0);
tl.set('.route-loader',{opacity:1},T[1]);
tl.fromTo('.route-loader img',{scale:1.4},{scale:1,duration:.52,ease:'power2.inOut'},T[1]);
tl.set('.route-loader',{opacity:0},T[1]+.52);
if(M){
 camera('.tts-screen',T[1],CREATE,{x:0,y:20,scale:1},{x:-55,y:-550,scale:1.14});
}else{
 camera('.tts-screen',T[1],T[1]+2.8,{x:0,y:-80,scale:1},{x:-330,y:-90,scale:1.45});
 tl.to('.tts-screen',{x:-500,y:-190,scale:1.65,duration:CREATE-T[1]-2.8,ease:'power1.inOut'},T[1]+2.8);
}
['.pause','.whisper','.sigh'].forEach((s,i)=>{
 tl.fromTo(s,{opacity:0,x:100,y:150,scale:.35,rotation:8-i*6},{opacity:1,x:0,y:0,scale:1,rotation:0,duration:.55,ease:'back.out(1.2)'},T[1]+.55+i*.48);
 tl.to(s,{x:i===1?-60:50,y:i===1?-45:-25,duration:1.3,ease:'power2.inOut'},T[1]+1.6+i*.48);
 tl.to(s,{x:M?-250:-100,y:-200,scale:.4,opacity:0,duration:.6,ease:'power3.in'},CREATE-.3);
});
tl.fromTo('.voice > .wavebox',{x:250,opacity:0},{x:0,opacity:1,duration:.7,ease:'expo.out'},T[1]+2.3);
tap(M?850:1650,M?1400:930,T[1]+2.2);
tl.set('.create',{opacity:0},0);tl.set('.create',{opacity:1},CREATE);cover(CREATE);
camera('.create-screen',CREATE,T[2],{x:0,y:0,scale:1},{x:0,y:0,scale:1});
tl.fromTo('.method1',{y:170,x:80,scale:.7,opacity:0,rotation:-4},{y:0,x:0,scale:1,opacity:1,rotation:0,duration:.7,ease:'expo.out'},CREATE+.3);
tl.to('.method1',{x:M?-25:20,y:M?-60:-25,duration:T[2]-CREATE-1,ease:'power1.inOut'},CREATE+1);
tl.fromTo('.method2',{y:200,x:150,scale:.7,opacity:0,rotation:5},{y:0,x:0,scale:1,opacity:1,rotation:0,duration:.6,ease:'power4.out'},CREATE+.4);
tl.to('.method2',{x:-50,y:-75,duration:T[2]-CREATE-1.3,ease:'power1.inOut'},CREATE+1.3);
tl.fromTo('.draft-card',{opacity:0,y:90},{opacity:1,y:0,duration:.6,ease:'power3.out'},CREATE+.75);
tl.to('.draft-card',{x:M?15:45,duration:T[2]-CREATE-1.35,ease:'power1.inOut'},CREATE+1.35);
tap(M?780:1560,M?1320:715,CREATE+1.4);
camera('.image-screen',T[2],T[3],{x:0,y:0,scale:1},{x:0,y:0,scale:1});
enter('.visual .label',T[2]+.3,.5);
tl.fromTo('.reference',{x:M?-450:-650,y:200,scale:.35,rotation:-8,opacity:0},{x:0,y:0,scale:1,rotation:0,opacity:1,duration:.95,ease:'expo.out'},T[2]+.65);
tl.to('.reference img',{scale:1.12,x:-18,duration:T[3]-T[2]-1.6,ease:'power1.inOut'},T[2]+1.6);
tl.fromTo('.prompt span',{opacity:0,y:45},{opacity:1,y:0,stagger:.18,duration:.6,ease:'power4.out'},T[2]+1.5);
tl.fromTo('.thumbs img',{x:300,y:120,scale:.2,opacity:0,rotation:12},{x:0,y:0,scale:1,opacity:1,rotation:0,duration:.75,stagger:.12,ease:'back.out(1.15)'},T[2]+2.4);
tl.to('.thumbs',{x:M?15:-35,duration:T[3]-T[2]-3.6,ease:'power1.inOut'},T[2]+3.6);
tap(M?840:1610,M?1460:900,T[2]+2.3);
camera('.books-screen',T[3],STORY,{x:0,y:M?-200:-50,scale:1},{x:M?-40:-450,y:M?-440:-210,scale:M?1.1:1.5});
tl.set('.story',{opacity:0},0);tl.set('.story',{opacity:1},STORY);cover(STORY);
camera('.story-screen',STORY,T[4],{x:M?-20:-380,y:M?-250:-140,scale:M?1.05:1.35},{x:M?-70:-620,y:M?-730:-390,scale:M?1.16:1.7});
tl.fromTo('.storytag',{opacity:0,x:100,y:100,scale:.4},{opacity:1,x:0,y:0,scale:1,duration:.65,ease:'back.out(1.1)'},STORY+.5);
tl.to('.storytag',{x:M?-40:-85,y:0,scale:.8,duration:T[4]-STORY-1.15,ease:'power1.inOut'},STORY+1.15);
tl.fromTo('.story .wavebox',{y:180,opacity:0},{y:0,opacity:1,duration:.75,ease:'expo.out'},STORY+.8);
tap(M?800:1520,M?1370:920,STORY+.6);
camera('.billing-screen',T[4],DEVICES,{x:0,y:M?-150:-30,scale:1},{x:M?-40:-700,y:M?-560:-180,scale:M?1.1:1.7});
tl.fromTo('.counter',{opacity:0,y:90,scale:.7},{opacity:1,y:0,scale:1,duration:.7,ease:'expo.out'},T[4]+.25);
enter('.counter-label',T[4]+.6,.4);
const count={n:0};tl.to(count,{n:9000,duration:DEVICES-T[4]-1.2,ease:'power1.inOut',onUpdate:()=>document.querySelector('.counter').textContent=Math.round(count.n).toLocaleString('en-US')},T[4]+.55);
tl.set('.everywhere',{opacity:0},0);tl.set('.everywhere',{opacity:1},DEVICES);cover(DEVICES);
enter('.everywhere h2',DEVICES,.2);
tl.fromTo('.device-desktop',{x:-1000,rotation:-3},{x:0,rotation:0,duration:1.1,ease:'expo.out'},DEVICES+.15);
tl.to('.device-desktop img',{y:-120,scale:1.08,duration:T[5]-DEVICES-1.3,ease:'power1.inOut'},DEVICES+1.3);
tl.fromTo('.phone',{x:900,y:220,rotation:9},{x:0,y:0,rotation:0,duration:1.1,ease:'power4.out'},DEVICES+.2);
tl.to('.phone img',{y:M?-650:-80,duration:T[5]-DEVICES-1.2,ease:'power1.inOut'},DEVICES+1.2);
tl.fromTo('.devicechip',{opacity:0,x:-80,y:90,scale:.5},{opacity:1,x:0,y:0,scale:1,duration:.65,ease:'back.out(1.1)'},DEVICES+.8);
tl.to('.devicechip',{x:M?30:85,y:-50,duration:T[5]-DEVICES-1.5,ease:'power1.inOut'},DEVICES+1.5);
if(!M){
 tl.set('.navdemo',{opacity:0},0);tl.set('.navdemo',{opacity:1},34.5);cover(34.5);
 camera('.nav-canvas',34.5,38,{x:0,y:-450,scale:1.5},{x:0,y:-650,scale:1.8});
 tl.fromTo('.more-menu',{clipPath:'inset(0 100% 0 0)',x:-20,opacity:0},{clipPath:'inset(0 0% 0 0)',x:0,opacity:1,duration:.55,ease:'power4.out'},35.05);
 tap(400,660,35);
}
tl.fromTo('.outro .wordmark',{y:60,opacity:0},{y:0,opacity:1,duration:.7,ease:'expo.out'},T[5]+.25);
tl.fromTo('.outro h1 span',{y:130,opacity:0},{y:0,opacity:1,duration:.7,stagger:.13,ease:'power4.out'},T[5]+.45);
enter('.outro .url',T[5]+.8,.5);
tl.fromTo('.outrobar',{scaleX:0},{scaleX:1,duration:D-T[5]-.5,ease:'power1.inOut'},T[5]+.5);
tl.fromTo('.outroline',{scaleX:0},{scaleX:1,duration:D-T[5]-1.2,ease:'power1.inOut'},T[5]+1.2);
tl.fromTo('.orbit',{scale:.7,rotation:0},{scale:1.35,rotation:90,duration:D-T[5],ease:'power1.inOut'},T[5]);
document.querySelectorAll('.wave i').forEach((e,i)=>tl.fromTo(e,{scaleY:.2},{scaleY:1,duration:.3,repeat:Math.max(0,Math.floor(D/.3)-1),yoyo:true,ease:'sine.inOut'},.1+i*.006));
tl.set('.cursor',{opacity:0},T[5]);
"""
    script=(script.replace("TIMES",json.dumps(T)).replace("MOBILE",str(mobile).lower()).replace("DURATION",str(D))
            .replace("CREATE_TIME",str(create)).replace("STORY_TIME",str(story)).replace("DEVICES_TIME",str(devices)))
    desktop_clearance = ".intro h1{font-size:126px}" if not mobile else ""
    html=f'''<!doctype html><html><head><meta charset="utf-8"><title>Pictura Studio</title><style>{STYLE}{PORTRAIT if mobile else ""}{POLISH}{MOBILE_POLISH if mobile else ""}{desktop_clearance}</style></head><body><div id="root" data-composition-id="pictura" data-start="0" data-duration="{D}" data-width="{W}" data-height="{H}" data-fps="30" style="width:{W}px;height:{H}px">{intro}{voice}{visual}{storyhtml}{everywhere}{outro}{cursor}{loader}<div class="cover" data-layout-ignore></div><audio id="music" src="assets/music.m4a" data-start="0" data-duration="{D}" data-track-index="10" data-volume="1" data-timeline-role="music"></audio><script src="assets/gsap.min.js"></script><script>{script}</script></div></body></html>'''
    path.mkdir(parents=True,exist_ok=True)
    (path/'index.html').write_text(html)
    (path/'index.motion.json').write_text(json.dumps({"duration":D,"assertions":[{"kind":"appearsBy","selector":".intro h1","bySec":1.2},{"kind":"keepsMoving","withinSelector":"#root","maxStaticSec":1.2}]},indent=2))

if __name__=="__main__":
    build(Path('desktop'),False)
    build(Path('mobile'),True)
