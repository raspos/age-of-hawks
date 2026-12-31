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
clip.muted=true;audio.volume=1;
if(!clip.canPlayType('video/mp4; codecs="avc1.640028"'))clip.src='media/flight.webm?v=close4';
clip.onerror=()=>{if(!clip.src.includes('flight.webm'))clip.src='media/flight.webm?v=close4'};
function hint(s){clearTimeout(tipTimer);ui('hint',s);tipTimer=setTimeout(()=>ui('hint',''),2500)}
function playIcons(){
 $('play').innerHTML=playing?sym('M8 5v14M16 5v14'):t>=len?sym('M4 4v6h6M5 9a8 8 0 1 1 0 6'):sym('M6 4l13 8-13 8Z');
 $('play').ariaLabel=playing?'일시정지':t>=len?'다시 재생':'재생';
 $('mute').innerHTML=sym('M3 9h4l5-4v14l-5-4H3z'+((mute||lost)?'M16 9l6 6m0-6l-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14'));
 $('mute').ariaLabel=(mute||lost)?'소리 켜기':'소리 끄기';$('mute').setAttribute('aria-pressed',String(!mute&&!lost));$('mute').title=$('mute').ariaLabel
}
function size(){
 const r=canvas.getBoundingClientRect();w=r.width;h=r.height;
 const k=exporting?1:Math.min(window.devicePixelRatio||1,w<650?2:1.55,Math.sqrt(3600000/(w*h)));
 canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);paint()
}
function paint(){
 const i=b.index(t),c=b.chapters[i],cue=b.cue(t);
 const text=HawksVisuals.draw(ctx,w,h,t,state,motion.matches&&!exporting,cover);
 body.classList.toggle('cover',cover);body.classList.toggle('blackout',!cover&&playing&&((t>=12&&t<16)||t>372.95&&t<len));
 body.classList.toggle('title-only',!cover&&((t>=12&&t<16)||t>=373));body.classList.toggle('paper',(t>=321&&t<335)||(t>=352&&t<362));ui('tag',text);ui('cc',cover?'':cue[1]);
 ui('part',cover?'챕터':w<680?(i===0?'프롤로그':i===7?'에필로그':'CH. 0'+i):((i>0&&i<7)?'0'+i+'　':'')+c[1]);
 const label=slate()==='ledger'?'월별 가계부':c[4],span=$('inspect').querySelector('span');if(span.textContent!==label)span.textContent=label;
 const alt=cover?'고금리, 얼마나 오래갈까':t>=373?'매의 시대. THE AGE OF HAWKS. 기획·제작 김원':c[1]+'. '+cue[2]+'. '+cue[1];
 if(canvas.getAttribute('aria-label')!==alt)canvas.setAttribute('aria-label',alt);
 ui('time',fmt(t));$('progress').style.width=t/len*100+'%';if(!dragging)range.value=t;
 range.setAttribute('aria-valuetext',fmt(t)+' '+c[1]);
}
const song=audio.getAttribute('src');
const backup='https://d36rxzl6rwko40.cloudfront.net/media/score.mp3?v=close4&backup=1';
const repairSound=document.createElement('button');
repairSound.type='button';repairSound.id='recoverSound';
repairSound.textContent='소리 켜기';repairSound.hidden=true;
repairSound.style.cssText='position:absolute;z-index:15;top:15%;left:50%;transform:translateX(-50%);background:#102130f5;color:#fff9ed;border:1px solid #ffffff70;padding:12px 21px;border-radius:24px;font:600 15px Pretendard,sans-serif;white-space:nowrap;cursor:pointer';
const showSoundHelp=show=>{
 repairSound.hidden=!show;
 repairSound.style.display=show?'inline-flex':'none'
};
showSoundHelp(false);
$('screen').appendChild(repairSound);
let lost=false,retried=false,request=0,watchdog=0,align=false;
function stopSoundCheck(){
 ++request;clearTimeout(watchdog);align=false;showSoundHelp(false)
}
function soundFailure(){
 stopSoundCheck();lost=true;audio.pause();anchor=performance.now()-t*1000;
 showSoundHelp(playing&&!mute);playIcons()
}
function retryTrack(){
 if(!playing||mute||lost||exporting)return;
 if(retried||location.protocol==='file:'){soundFailure();return}
 retried=true;startAudio(backup)
}
function guardTrack(){
 if(!playing||mute||lost||exporting)return;
 clearTimeout(watchdog);
 watchdog=setTimeout(retryTrack,6000)
}
function alignTrack(){
 if(align&&audio.readyState>0&&!audio.error){
  align=false;
  if(Math.abs(audio.currentTime-t)>.02)audio.currentTime=t
 }
}
function startAudio(src){
 if(mute||!playing||exporting)return;
 stopSoundCheck();lost=false;
 const id=request;
 audio.muted=false;
 if(audio.error&&!src){
  if(!retried&&location.protocol!=='file:'){src=backup;retried=true}
  else{src=song;retried=false}
 }
 const failed=err=>{
  if(id!==request||!playing||mute||exporting)return;
  if(err?.name==='NotAllowedError'||err?.name==='AbortError')soundFailure();
  else retryTrack()
 };
 try{
  if(src){audio.src=src;audio.load()}
  align=true;alignTrack();guardTrack();
  // Keep play() in the user's gesture, even while metadata is loading.
  const result=audio.play();
  if(result)result.catch(failed)
 }catch(err){failed(err)}
}
audio.addEventListener('loadedmetadata',alignTrack);
audio.addEventListener('error',()=>{if(audio.error)retryTrack()});
audio.addEventListener('waiting',guardTrack);
audio.addEventListener('seeking',guardTrack);
audio.addEventListener('playing',()=>{
 if(!playing||mute||audio.paused||exporting)return;
 clearTimeout(watchdog);lost=false;showSoundHelp(false);playIcons()
});
audio.addEventListener('timeupdate',()=>{
 if(!audio.paused&&audio.readyState>=3&&!audio.seeking)clearTimeout(watchdog)
});
audio.addEventListener('pause',()=>{
 if(playing&&!mute&&!lost&&!audio.error&&!audio.ended&&audio.paused&&!exporting)soundFailure()
});
function volume(){
 if(lost||mute||audio.muted){
  mute=false;lost=false;audio.muted=false;audio.volume=1;
  if(playing)startAudio()
 }else{
  mute=true;stopSoundCheck();audio.muted=true;audio.pause()
 }
 playIcons()
}
repairSound.onclick=volume;

const flightTime=()=>0.5+t-7;
function sync(force=false){
 const run=playing&&(mute||audio.error||audio.paused||(!audio.seeking&&audio.readyState>=3));
 if(!exporting)HawksBridge.sync(t,!!run,force);
 if(t>=2&&t<6.5&&!clip.error&&clip.readyState>0&&!clip.seeking&&Math.abs(clip.currentTime)>.03)clip.currentTime=0;
 if(t>=6.5&&t<12&&!clip.error){
  if((force||Math.abs(clip.currentTime-flightTime())>.20)&&clip.readyState>=1&&!clip.seeking)clip.currentTime=flightTime();
  if(run&&clip.paused&&!clip.error)clip.play().catch(()=>{});else if(!run&&!clip.paused)clip.pause()
 }else if(!clip.paused)clip.pause()
}
function tick(now){
 if(!playing)return;
 now=performance.now();
 // Keep the score continuous. Only deliberate navigation can seek the soundtrack.
 if(!mute&&!lost&&!audio.error&&!audio.paused){
   if(!align&&!audio.seeking&&audio.readyState>=1)t=bound(audio.currentTime);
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
 startAudio();sync(true);playIcons();paint();raf=requestAnimationFrame(tick)
}
function pause(){
 playing=false;stopSoundCheck();cancelAnimationFrame(raf);clip.pause();HawksBridge.pause();audio.pause();body.classList.remove('blackout');playIcons()
}
function seek(n){
 cover=false;t=bound(n);anchor=performance.now()-t*1000;
 if(t>=len)pause();
 if(!exporting&&audio.readyState>0&&Math.abs(audio.currentTime-t)>.09)audio.currentTime=t;
 sync(true);paint();playIcons()
}
function toggle(){if(playing)pause();else play()}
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
  if(key==='sources')article.insertAdjacentHTML('beforeend','<footer class="credits"><h3>영상과 음악</h3>기획·제작 김원<br><br>황조롱이 비행 실사　<a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:Hen_Kestrel_hunting._Falco_tinnunculus_video.webm">Gailhampshire (gails_pictures) · Hen Kestrel hunting. Falco tinnunculus</a>　<a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> · <a target="_blank" rel="noopener" href="https://www.flickr.com/photos/gails_pictures/22581333804">촬영 원본</a><br>일부 구간을 발췌해 구도와 색을 조정하고 초당 25프레임을 24프레임으로 재생했습니다. 원음은 사용하지 않았습니다.<br><br>이하 실사 영상　<a target="_blank" rel="noopener" href="https://www.pexels.com/license/">Pexels License</a><br>뉴욕 월가　<a href="https://www.pexels.com/video/vibrant-new-york-city-street-scene-at-wall-street-37558975/" target="_blank" rel="noopener">Andres Daza</a><br>뉴욕증권거래소　<a href="https://www.pexels.com/video/finance-nyse-wall-street-new-york-city-4319342/" target="_blank" rel="noopener">CityXcape</a><br>항만　<a href="https://www.pexels.com/video/container-ship-in-harbor-10452360/" target="_blank" rel="noopener">Glenn Langhorst</a><br>워싱턴 내셔널 몰　<a href="https://www.pexels.com/video/wide-angle-shot-of-washington-dc-6935677/" target="_blank" rel="noopener">Falk Puschmann</a><br>워싱턴 거리　<a href="https://www.pexels.com/video/street-in-washington-dc-6581274/" target="_blank" rel="noopener">Kelly</a><br>한국은행 앞　<a href="https://www.pexels.com/video/busy-seoul-street-traffic-aerial-view-37971708/" target="_blank" rel="noopener">FREE VIDEO HAPPY</a><br>서울 횡단보도　<a href="https://www.pexels.com/video/dynamic-cityscape-in-downtown-seoul-37998926/" target="_blank" rel="noopener">FREE VIDEO HAPPY</a><br>서울 야경　<a href="https://www.pexels.com/video/time-lapse-of-traffic-in-the-city-26690703/" target="_blank" rel="noopener">Timo Volz</a> · <a href="https://www.pexels.com/video/gangnam-on-a-rainy-night-16046512/" target="_blank" rel="noopener">Alex Grant</a> · <a href="https://www.pexels.com/video/scenic-seoul-cityscape-at-twilight-37522118/" target="_blank" rel="noopener">Jueon Kim 김주언</a> · <a href="https://www.pexels.com/video/evening-commute-in-urban-seoul-street-31695732/" target="_blank" rel="noopener">FREE VIDEO HAPPY</a><br>도시 자료 영상은 촬영 당시 거리 풍경이며 특정 차주와 관련이 없습니다.<br>매의 눈·회의실·서울 주거지·식탁·납입 안내서 배경은 OpenAI 이미지 생성 도구로 재현했습니다. 대출 서류는 가계대출 잔액 평균금리 또는 입력한 대출 조건으로 계산한 예시입니다. 워싱턴과 서울 거리 영상은 장소를 보여 주기 위한 자료입니다.<br>음악과 효과음　Sound로 생성한 오리지널 음원 편집·믹스<br>글꼴　Pretendard Variable · Noto Serif KR　/　SIL OFL<br>기획·데이터 분석　databrew　/　BREWMENTARY</footer>')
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
