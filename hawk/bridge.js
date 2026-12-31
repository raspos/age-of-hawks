/* The same timecode drives both the local H.264 cut and its browser fallback. */
(()=>{
const segments=[
 [52.5,62,0,'뉴욕 월가','WALL STREET'],
 [79.5,87,9.5],
 [99,109,17,'워싱턴 D.C.','WASHINGTON'],
 [148,157,27,'서울 중구','SEOUL'],
 [240,252,0],
 [300,318,12]
];
function reel(id,slots,count,shots){
 const v=document.getElementById(id),sheets=[];
 let invalid=false,playing=false,started=false,last=-1;
 const slot=t=>slots.find(a=>t>=a[0]&&t<a[1]);
 const pos=t=>{const a=slot(t);return a?t-a[0]+a[2]:-1};
 const refresh=()=>{if(!playing)document.dispatchEvent(new Event('cityframe'))};
 function sheet(i){
   if(i<0||i>=count)return;
   if(!sheets[i]){
     const im=sheets[i]=new Image();im.onload=refresh;im.src='media/'+id+'-'+(i+1)+'.jpg'
   }
   return sheets[i]
 }
 function preload(){
   if(started)return;started=true;
   if(!v.canPlayType('video/mp4')){invalid=true;sheet(0);return}
   v.preload='auto';v.load()
 }
 v.muted=true;
 v.addEventListener('error',()=>{invalid=true;sheet(Math.max(0,Math.floor(last/2)))});
 function sync(t,on,force=false){
   const q=pos(t);playing=on&&q>=0;
   if(t>=slots[0][0]-9&&t<slots.at(-1)[1])preload();
   last=q;
   if(q<0){if(!v.paused)v.pause();return}
   if(invalid||v.readyState<2){sheet(Math.floor(q/2));sheet(Math.floor(q/2)+1)}
   if(invalid)return;
   if(v.readyState>=1&&!v.seeking&&(force||Math.abs(v.currentTime-q)>.14))v.currentTime=q;
   if(playing&&v.paused)v.play().catch(()=>{});
   if(!playing&&!v.paused)v.pause()
 }
 function pause(){playing=false;v.pause()}
 v.addEventListener('loadedmetadata',()=>{if(last>=0&&!v.seeking)v.currentTime=last});
 v.addEventListener('loadeddata',refresh);
 v.addEventListener('seeked',()=>{
   if(!playing&&last>=0&&!invalid){
     if(Math.abs(last-v.currentTime)>.07){v.currentTime=last;return}
     refresh()
   }
 });
 function wait(event){
   return new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error(id+' timeout '+event)),8000);
     v.addEventListener(event,()=>{clearTimeout(timer);resolve()},{once:true})
   })
 }
 async function capture(t){
   const q=pos(t);if(q<0)return;
   preload();last=-1;
   if(v.readyState<2)await wait('loadeddata');
   if(Math.abs(v.currentTime-q)>.001){const ready=wait('seeked');v.currentTime=q;await ready}
 }
 function draw(c,w,h,t){
   const a=slot(t),q=pos(t),[_,cx,credit]=shots.findLast(s=>s[0]<=q);
   let sx=0,sy=0,sw=1280,sh=720,im=v;
   if(invalid||v.readyState<2||Math.abs(v.currentTime-q)>.3){
     const f=Math.min(count*16-1,Math.floor(q*8)),seg=Math.floor(f/16);
     im=sheet(seg);sheet(seg+1);
     if(!im.naturalWidth)return '';
     sw=400;sh=226;sx=(f%4)*sw;sy=(Math.floor(f/4)%4)*sh
   }
   const z=Math.max(w/sw,h/sh);
   c.drawImage(im,sx,sy,sw,sh,(w-sw*z)*cx,(h-sh*z)*.5,sw*z,sh*z);
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#02050a52');g.addColorStop(.35,'#02050a14');g.addColorStop(.55,'#02050a28');g.addColorStop(1,'#02050acb');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   const elapsed=t-a[0],fade=Math.max(0,1-Math.min(elapsed*4,(a[1]-t)*2.8));
   if(a[3]&&elapsed<3.35){
     const s=Math.min(w*.074,h*.061),x=w*.08,y=h*.31;
     c.save();c.globalAlpha=Math.max(0,Math.min(1,(elapsed-.18)*2.5,(3.35-elapsed)*1.8));
     c.textAlign='left';c.textBaseline='alphabetic';c.shadowColor='#020812';c.shadowBlur=s*.32;
     c.fillStyle='#fdf8ef';c.font='680 '+s+'px M,serif';c.fillText(a[3],x,y);
     c.font='600 '+(s*.33)+'px Pretendard,sans-serif';c.letterSpacing=(s*.057)+'px';c.fillText(a[4],x+1,y+s*.64);
     c.restore()
   }
   if(fade){c.fillStyle='rgba(3,6,10,'+fade+')';c.fillRect(0,0,w,h)}
   return '실사  ·  '+credit+'  /  Pexels'
 }
 return {pos,sync,pause,draw,capture,preload}
}
const cross=reel('cross',segments.slice(0,4),18,[[0,.48,'Andres Daza'],[5,.49,'CityXcape'],[9.5,.49,'Glenn Langhorst'],[17,.50,'Falk Puschmann'],[21.5,.5,'Kelly'],[27,.24,'FREE VIDEO HAPPY'],[31.5,.5,'FREE VIDEO HAPPY']]);
const city=reel('city',segments.slice(4),15,[[0,.48,'Timo Volz'],[7,.47,'Alex Grant'],[12,.59,'Jueon Kim 김주언'],[20,.5,'FREE VIDEO HAPPY']]);
const at=t=>t<200?cross:city;
window.HawksBridge={segments,pos:t=>at(t).pos(t),sync(...args){cross.sync(...args);city.sync(...args)},pause(){cross.pause();city.pause()},capture:t=>at(t).capture(t),preload(){cross.preload();city.preload()},draw:(c,w,h,t)=>at(t).draw(c,w,h,t)};
})();
