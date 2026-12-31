(()=>{
'use strict';
const $=id=>document.getElementById(id), canvas=$('frame'),ctx=canvas.getContext('2d',{alpha:false}),audio=$('score'),clip=$('flight'),dialog=$('dialog'),article=$('content'),range=$('seek');
const b=HawksBook,body=document.body,d=FILM_DATA,q=new URLSearchParams(location.search),exporting=q.has('export'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const state={krBP:25,fedSteps:2},len=378,bound=n=>Math.min(len,Math.max(0,Number(n)||0));
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
const names={world:'세계 금리와 매파지수',us:'미국 금리와 중립금리',fed:'연준의 금리 경로',bok:'한국은행의 선택',debt:'금리 충격과 부채',cycles:'긴축의 길이',ledger:'38개월의 가계부',loan:'내 대출 계산기',sources:'출처와 방법론',live:'LIVE  /  최신 자료',chapter:'챕터 선택',transcript:'내레이션 전문'};
const ui=(k,s)=>{if($(k).textContent!==s)$(k).textContent=s};
const sym=p=>'<svg viewBox="0 0 24 24"><path d="'+p+'"/></svg>';
const slate=()=>t>=321&&t<352?'ledger':b.chapters[b.index(t)][3];
let w,h,t=0,last=0,anchor=0,playing=false,cover=!exporting,mute=false,raf=0,allowResume=false,dragging=false,dragPlay=false,tipTimer,touch,accum=0;
body.classList.toggle('clean',exporting);
clip.muted=true;audio.volume=.83;
if(!clip.canPlayType('video/mp4; codecs="avc1.640028"'))clip.src='media/flight.webm';
clip.onerror=()=>{if(!clip.src.endsWith('webm'))clip.src='media/flight.webm'};
function hint(s){clearTimeout(tipTimer);ui('hint',s);tipTimer=setTimeout(()=>ui('hint',''),2500)}
function playIcons(){
 $('play').innerHTML=playing?sym('M8 5v14M16 5v14'):t>=len?sym('M4 4v6h6M5 9a8 8 0 1 1 0 6'):sym('M6 4l13 8-13 8Z');
 $('play').ariaLabel=playing?'일시정지':t>=len?'다시 재생':'재생';
 $('mute').innerHTML=sym('M3 9h4l5-4v14l-5-4H3z'+(mute?'M16 9l6 6m0-6l-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14'));
 $('mute').ariaLabel=mute?'소리 켜기':'소리 끄기';$('mute').setAttribute('aria-pressed',String(!mute))
}
function size(){
 const r=canvas.getBoundingClientRect();w=r.width;h=r.height;
 const k=exporting?1:Math.min(window.devicePixelRatio||1,w<650?2:1.55,Math.sqrt(3600000/(w*h)));
 canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);paint()
}
function paint(){
 const i=b.index(t),c=b.chapters[i],cue=b.cue(t);
 const nativeShot=!exporting&&playing&&t>=7&&t<12&&!clip.error&&clip.readyState>=2;
 clip.classList.toggle('screen-flight',nativeShot);
 if(nativeShot){
   clip.style.cssText='width:100%;height:100%;object-fit:cover;object-position:50% 52%;opacity:'+(.91*Math.max(.003,Math.min(1,(t-7)/.67,(12-t)/.55)))
 }else if(clip.style.length)clip.removeAttribute('style');
 const text=HawksVisuals.draw(ctx,w,h,t,state,motion.matches&&!exporting,cover);
 body.classList.toggle('cover',cover);body.classList.toggle('blackout',!cover&&playing&&((t>=12&&t<16)||t>372.95&&t<len));
 body.classList.toggle('title-only',!cover&&((t>=12&&t<16)||t>=373));body.classList.toggle('paper',(t>=321&&t<335)||(t>=352&&t<362));ui('tag',text);ui('cc',cover?'':cue[1]);
 ui('part',cover?'챕터':w<680?(i===0?'프롤로그':i===7?'에필로그':'CH. 0'+i):((i>0&&i<7)?'0'+i+'　':'')+c[1]);
 const label=slate()==='ledger'?'월별 가계부':c[4],span=$('inspect').querySelector('span');if(span.textContent!==label)span.textContent=label;
 const alt=cover?'금리에는 높이와 길이가 있다':c[1]+'. '+cue[2]+'. '+cue[1];
 if(canvas.getAttribute('aria-label')!==alt)canvas.setAttribute('aria-label',alt);
 ui('time',fmt(t));$('progress').style.width=t/len*100+'%';if(!dragging)range.value=t;
 range.setAttribute('aria-valuetext',fmt(t)+' '+c[1]);
}
function startAudio(){
 if(mute||!playing||exporting)return;
 try{if(Math.abs(audio.currentTime-t)>.02)audio.currentTime=t;audio.play().catch(err=>{if(playing&&!mute&&err.name!=='AbortError')hint('음악을 재생하지 못했습니다. 소리 버튼을 다시 눌러 주세요.')})}catch{}
}
const flightTime=()=>2.81+t-7;
function sync(force=false){
 const run=playing&&(mute||audio.error||audio.paused||(!audio.seeking&&audio.readyState>=3));
 if(!exporting)HawksBridge.sync(t,!!run,force);
 if(t>=2&&t<7&&!clip.error&&clip.readyState>0&&!clip.seeking&&Math.abs(clip.currentTime-2.81)>.03)clip.currentTime=2.81;
 if(t>=7&&t<12&&!clip.error){
  if((force||Math.abs(clip.currentTime-flightTime())>.16)&&clip.readyState>=1&&!clip.seeking)clip.currentTime=flightTime();
  if(run&&clip.paused&&!clip.error)clip.play().catch(()=>{});else if(!run&&!clip.paused)clip.pause()
 }else if(!clip.paused)clip.pause()
}
function tick(now){
 if(!playing)return;
 now=performance.now();
 // Keep the score continuous. Only deliberate navigation can seek the soundtrack.
 if(!mute&&!audio.error&&!audio.paused){
   if(!audio.seeking&&audio.readyState>=1)t=bound(audio.currentTime);
   anchor=now-t*1000
 }else if(!mute&&audio.ended&&t>len-1)t=len;
 else t=bound((now-anchor)/1000);
 if(t>=len){pause();paint();return}
 const earth=(t>=2.5&&t<7)||(t>=96&&t<99)||(t>=144&&t<148);
 if(now-last>=(earth?32:w<650?30:14)||t<.1){sync();paint();last=now}
 raf=requestAnimationFrame(tick)
}
function play(){
 if(dialog.open||playing||exporting)return;
 cover=false;if(t>=len)t=0;playing=true;anchor=performance.now()-t*1000;last=0;
 sync(true);startAudio();playIcons();paint();raf=requestAnimationFrame(tick)
}
function pause(){
 playing=false;cancelAnimationFrame(raf);clip.pause();HawksBridge.pause();audio.pause();if(clip.classList.contains('screen-flight'))paint();body.classList.remove('blackout');playIcons()
}
function seek(n){
 cover=false;t=bound(n);anchor=performance.now()-t*1000;
 if(t>=len)pause();
 if(!exporting&&audio.readyState>0&&Math.abs(audio.currentTime-t)>.09)audio.currentTime=t;
 sync(true);paint();playIcons()
}
function toggle(){if(playing)pause();else play()}
function volume(){mute=!mute;audio.muted=mute;if(!mute)startAudio();else audio.pause();playIcons()}
function close(){dialog.close()}
function jump(v){allowResume=false;close();seek(v);play()}
function navMenu(){
 article.innerHTML=b.chapters.map(([a,title,en],i)=>'<button class="entry '+(!cover&&b.index(t)===i?'current':'')+'" data-start="'+a+'"><small>'+fmt(a)+'</small><b>'+title+'</b><em>'+en+'</em></button>').join('')+
 '<div class="help">장면을 누르면 자료를 탐색할 수 있습니다. 스크롤이나 위아래 쓸기로 이동합니다. 스페이스바는 재생과 일시정지, 방향키는 5초 이동입니다.<br><button data-key="transcript">전체 내레이션</button><button data-key="ledger">월별 가계부</button><button data-key="loan">내 대출 계산</button><button data-key="sources">작품 정보</button></div>';
 article.querySelectorAll('[data-key]').forEach(el=>el.onclick=()=>open(el.dataset.key))
}
function open(key,code){
 if(!dialog.open){allowResume=playing;pause()}
 ui('title',names[key]);article.replaceChildren();
 if(key==='chapter')navMenu();
 else if(key==='transcript')article.innerHTML=b.cues.filter(a=>a[1]).map(([a,s])=>'<button class="transcript" data-start="'+a+'"><small>'+fmt(a)+'</small>'+s.replace('\n',' ')+'</button>').join('');
 else if(key==='live'){if(window.HawksLive)HawksLive.render(article);else article.textContent='갱신 모듈을 열지 못했습니다. 검증본은 '+d.asOf+' 기준입니다.'}
 else{
  HawksLab.render(article,key,d,state,code);
  if(key==='sources')article.insertAdjacentHTML('beforeend','<footer class="credits"><h3>영상과 음악</h3>활공 실사　<a target="_blank" rel="noopener" href="https://www.pexels.com/video/hawk-soaring-through-clear-blue-sky-36221445/">Petra Nesti · Hawk Soaring Through Clear Blue Sky</a>　<a target="_blank" rel="noopener" href="https://www.pexels.com/license/">Pexels License</a><br>원본 일부를 화면비에 맞게 자르고 색을 보정했습니다. 음성 트랙은 사용하지 않았습니다. 원본에 기재된 분류를 따랐으며 세부 종은 판정하지 않았습니다.<br>뉴욕 월가　<a href="https://www.pexels.com/video/vibrant-new-york-city-street-scene-at-wall-street-37558975/" target="_blank" rel="noopener">Andres Daza</a><br>뉴욕증권거래소　<a href="https://www.pexels.com/video/finance-nyse-wall-street-new-york-city-4319342/" target="_blank" rel="noopener">CityXcape</a><br>항만　<a href="https://www.pexels.com/video/container-ship-in-harbor-10452360/" target="_blank" rel="noopener">Glenn Langhorst</a><br>워싱턴 내셔널 몰　<a href="https://www.pexels.com/video/wide-angle-shot-of-washington-dc-6935677/" target="_blank" rel="noopener">Falk Puschmann</a><br>워싱턴 거리　<a href="https://www.pexels.com/video/street-in-washington-dc-6581274/" target="_blank" rel="noopener">Kelly</a><br>한국은행 앞　<a href="https://www.pexels.com/video/busy-seoul-street-traffic-aerial-view-37971708/" target="_blank" rel="noopener">FREE VIDEO HAPPY</a><br>서울 횡단보도　<a href="https://www.pexels.com/video/dynamic-cityscape-in-downtown-seoul-37998926/" target="_blank" rel="noopener">FREE VIDEO HAPPY</a><br>서울 야경　<a href="https://www.pexels.com/video/time-lapse-of-traffic-in-the-city-26690703/" target="_blank" rel="noopener">Timo Volz</a> · <a href="https://www.pexels.com/video/gangnam-on-a-rainy-night-16046512/" target="_blank" rel="noopener">Alex Grant</a> · <a href="https://www.pexels.com/video/scenic-seoul-cityscape-at-twilight-37522118/" target="_blank" rel="noopener">Jueon Kim 김주언</a> · <a href="https://www.pexels.com/video/evening-commute-in-urban-seoul-street-31695732/" target="_blank" rel="noopener">FREE VIDEO HAPPY</a><br>도시 자료 영상은 촬영 당시 거리 풍경이며 특정 차주와 관련이 없습니다.<br>매의 눈·회의실·서울 주거지·식탁·납입 안내서 배경은 OpenAI 이미지 생성 도구로 재현했습니다. 대출 서류는 가계대출 잔액 평균금리 또는 입력한 대출 조건으로 계산한 예시입니다. 워싱턴과 서울 거리 영상은 장소를 보여 주기 위한 자료입니다.<br>음악과 효과음　Sound로 생성한 오리지널 음원 편집·믹스<br>글꼴　Pretendard Variable · Noto Serif KR　/　SIL OFL<br>기획·데이터 분석　databrew　/　BREWMENTARY</footer>')
 }
 article.querySelectorAll('[data-start]').forEach(el=>el.onclick=()=>jump(Number(el.dataset.start)));
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;$('close').focus({preventScroll:true})
}
dialog.addEventListener('close',()=>{if(dialog.open)return;article.replaceChildren();paint();if(allowResume&&!document.hidden)play();allowResume=false});
dialog.addEventListener('click',ev=>{const r=dialog.getBoundingClientRect();if(ev.target===dialog&&(ev.clientX<r.x||ev.clientX>r.right||ev.clientY<r.y||ev.clientY>r.bottom))close()});
$('close').onclick=close;$('start').onclick=play;$('play').onclick=toggle;$('mute').onclick=volume;$('chap').onclick=()=>open('chapter');
$('source').onclick=()=>open('sources');$('live').onclick=()=>open('live');$('inspect').onclick=()=>open(slate());
async function full(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
  else if(document.webkitFullscreenElement)document.webkitExitFullscreen();
  else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
  else{body.classList.toggle('clean');if(body.classList.contains('clean'))hint('화면을 누르면 재생 도구가 돌아옵니다.')}
 }catch{hint('브라우저가 전체화면을 지원하지 않습니다.')}
}
$('full').onclick=full;
document.addEventListener('fullscreenchange',()=>{$('full').ariaLabel=document.fullscreenElement?'전체화면 종료':'전체화면';size()});
$('ticks').innerHTML=b.chapters.slice(1).map(([a])=>'<i style="left:'+100*a/len+'%"></i>').join('');
function begin(){dragPlay=playing;dragging=true;pause()}
function finish(){if(!dragging)return;dragging=false;if(dragPlay&&t<len)play();dragPlay=false}
range.onpointerdown=begin;range.oninput=()=>seek(range.value);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);
canvas.onpointerdown=ev=>{if(ev.isPrimary)touch={x:ev.clientX,y:ev.clientY,t,id:ev.pointerId,moved:false}};
canvas.onpointermove=ev=>{
 if(!touch||ev.pointerId!==touch.id)return;
 let dx=ev.clientX-touch.x,dy=touch.y-ev.clientY;
 if(!touch.moved&&Math.max(Math.abs(dx),Math.abs(dy))>9){touch.moved=true;canvas.setPointerCapture(ev.pointerId);begin()}
 if(touch.moved){seek(touch.t+(Math.abs(dx)>Math.abs(dy)?dx/w:dy/h)*85);range.value=t}
};
canvas.onpointercancel=()=>{touch=null;finish()};
canvas.onpointerup=ev=>{
 if(!touch||ev.pointerId!==touch.id)return;
 const moved=touch.moved;touch=null;if(moved)return;
 if(body.classList.contains('clean')&&!exporting){body.classList.remove('clean');return}
 if(cover||t>=len){play();return}
 if(t>=16&&t<43){open('world',HawksGeo.hit(ev.clientX,ev.clientY)||undefined);return}
 if(t>=16&&t<362)open(slate());else toggle()
};
window.addEventListener('wheel',ev=>{
 if(dialog.open||ev.ctrlKey||exporting)return;ev.preventDefault();
 accum+=ev.deltaY*(ev.deltaMode===1?18:ev.deltaMode===2?500:1);
 if(Math.abs(accum)>3){pause();seek(t+Math.max(-12,Math.min(12,accum*.041)));accum=0}
},{passive:false});
window.addEventListener('keydown',ev=>{
 if(dialog.open||ev.ctrlKey||ev.altKey||ev.metaKey||exporting)return;
 if(ev.target===range&&ev.key.startsWith('Arrow')){ev.preventDefault();seek(t+(['ArrowLeft','ArrowDown'].includes(ev.key)?-5:5));return}
 if(ev.key===' '&&ev.target.tagName==='BUTTON'&&ev.target.matches(':focus-visible')&&ev.target!==$('play'))return;
 const key=ev.key.toLowerCase(),act={' ':toggle,k:toggle,arrowleft:()=>seek(t-5),arrowright:()=>seek(t+5),home:()=>seek(0),end:()=>seek(len),m:volume,f:full,c:()=>open('chapter'),d:()=>open(slate()),escape:()=>body.classList.remove('clean')}[key];
 if(act){ev.preventDefault();act()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause();hint('재생이 일시정지됐습니다.')}});
document.addEventListener('scenario',paint);window.addEventListener('resize',size);motion.addEventListener?.('change',paint);
clip.addEventListener('seeked',()=>{if(!playing&&t>=7&&t<12&&!exporting){if(Math.abs(clip.currentTime-flightTime())>.11)sync(true);paint()}});
clip.addEventListener('loadeddata',()=>{if(t>=7&&t<12){sync(true);paint()}});
document.addEventListener('cityframe',()=>{if(!playing&&HawksBridge.pos(t)>=0)paint()});
const ready=Promise.all([document.fonts.ready,HawksVisuals.ready(),HawksBill.picture.decode(),document.fonts.load('670 28px M','매의 시대'),document.fonts.load('640 22px Pretendard','기준금리')]);
async function capture(at){
 await ready;pause();cover=false;t=bound(at);await HawksBridge.capture(t);
 if(t>=7&&t<12&&Math.abs(clip.currentTime-flightTime())>.001){
  await new Promise((resolve,reject)=>{
   const done=()=>{clearTimeout(id);resolve()},id=setTimeout(()=>reject(Error('video seek timeout')),7000);
   clip.addEventListener('seeked',done,{once:true});clip.currentTime=flightTime()
  })
 }
 paint()
}
window.Hawks={ready,seek,pause,play,open,capture,get time(){return t},get playing(){return playing},get state(){return state}};
playIcons();size();ready.then(()=>{size();document.fonts.ready.then(paint)});
if(q.has('t'))seek(+q.get('t'));
})();
