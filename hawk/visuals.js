(()=>{
'use strict';
const d=window.FILM_DATA,e=window.EXTRA,b=window.HawksBook,{f}=b,geo=window.HawksGeo;
const white='#fff9ed',silver='#b4cbd2',dim='#a4bcc5',red='#ff9676',blue='#98dccc',ink='#0d2030';
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),lerp=(a,z,p)=>a+(z-a)*p,smooth=v=>(v=clamp(v),v*v*(3-2*v)),pct=(v,n=2)=>v.toFixed(n)+'%',num=v=>Math.round(v).toLocaleString('ko-KR'),signed=v=>(v>0?'+':'')+v.toFixed(2);
const pics={};for(const key of ['eye','flight','board','seoul','dinner']){const i=pics[key]=new Image();i.src='media/'+key+(key==='flight'?'.jpg?v=close4':'.png')}
const vid=document.getElementById('flight');
const sheets=[];
function preloadFrames(){
 if(sheets.length)return;
 for(let n=1;n<=6;n++){const frame=new Image();frame.src='media/sky-'+n+'.jpg?v=close4';sheets.push(frame)}
}
if(!vid.canPlayType('video/mp4')&&!vid.canPlayType('video/webm'))preloadFrames();
vid.addEventListener('error',preloadFrames);
const marks=e.kr.map(r=>[(Date.parse(r.day)-Date.parse(f.kr.first_hike))/86400000,r.after_pct]);
const stars=['HLW','LW'].map(key=>d.star.filter(r=>r.area==='US'&&r.model===key&&r.quarter_start>='1990-01-01'));
const debt=d.debt.filter(r=>r.TC_H_pct!=null && r.TC_N_pct!=null && r.TC_G_pct!=null);
let c,W,H,S,L,M,sm,T,low,portrait,st,tag,cover;
const x=p=>p*W,y=p=>p*H,at=(start,length)=>smooth((T-start)/length);
function line(X,Y,X2,Y2,color,width=1){
 c.beginPath();c.moveTo(X,Y);c.lineTo(X2,Y2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function dot(X,Y,r,color,glow=0){
 c.fillStyle=color;c.beginPath();c.arc(X,Y,r,0,Math.PI*2);if(glow){c.shadowColor=color;c.shadowBlur=glow}c.fill();c.shadowBlur=0
}
function rect(X,Y,width,height,color){c.fillStyle=color;c.fillRect(X,Y,width,height)}
function txt(text,X,Y,size,color=white,weight=500,align='center',maxWidth=W*.91,font='Pretendard'){
 c.font=weight+' '+size+'px '+font+', sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
 c.fillText(String(text),X,Y,maxWidth)
}
function fade(a,fn){if(a<=0)return;c.save();c.globalAlpha*=clamp(a);fn();c.restore()}
function gradient(ax,ay,bx,by,stops){let g=c.createLinearGradient(ax,ay,bx,by);stops.forEach(([p,k])=>g.addColorStop(p,k));return g}
function black(a){if(a>0)rect(0,0,W,H,'rgba(0,0,0,'+clamp(a)+')')}
function image(key,fx=.5,fy=.5,cx=.5,cy=.5){
 if(key==='flight'){
  const local=(T-29)*5/6+.5;
  let src=vid,ox=0,oy=0,sw=vid.videoWidth,sh=vid.videoHeight;
  if(!sw||vid.readyState<2||vid.error||Math.abs(vid.currentTime-local)>.33){
   preloadFrames();
   const n=clamp(Math.floor(local*12),0,71),sheet=sheets[Math.floor(n/12)];
   if(sheet?.naturalWidth){
    src=sheet;sw=640;sh=360;ox=n%4*sw;oy=Math.floor(n/4)%3*sh;
   }else{
    src=pics.flight;sw=src.naturalWidth;sh=src.naturalHeight;
    if(!sw||!sh)return
   }
  }
  // Bound the crop so both the subject and the feather detail survive narrow screens.
  const bank=smooth((local-3.50)/1.35);
  const z=Math.max(W/sw,Math.min(H,W/(.94+.2*bank))/sh);
  const dx=clamp(W*.5-sw*z*((W/H<1.4?.46+.044*bank:.5)),W-sw*z,0),dy=(H-sh*z)*.5;
  if(dy>0){
   // The sky is unobstructed along both edges throughout the shot.
   c.drawImage(src,ox,oy+2,sw,6,dx,0,sw*z,dy+1);
   c.drawImage(src,ox,oy+sh-8,sw,6,dx,H-dy-1,sw*z,dy+1)
  }
  c.drawImage(src,ox,oy,sw,sh,dx,dy,sw*z,sh*z);
  if(dy>0)rect(0,0,W,H,gradient(0,0,0,H,[[0,'#061421ad'],[.32,'#06142100'],[.68,'#06142100'],[1,'#05121ed1']]));
  return
 }
 const i=pics[key];
 const w=i.videoWidth||i.naturalWidth,h=i.videoHeight||i.naturalHeight;if(!w||!h)return;
 const useH=portrait&&cover&&key==="eye"?.77*H:H;
 const z=Math.max(W/w,useH/h);
 c.drawImage(i,clamp(W*cx-fx*w*z,W-w*z,0),clamp(H*cy-fy*h*z,useH-h*z,0),w*z,h*z);
}
function still(k,fx=.5,shade=.22){
 tag='AI 재현 이미지';image(k,fx);black(shade);
 rect(0,0,W,H,gradient(0,0,0,H,[[0,'#0005'],[.44,'#0000'],[1,'#020406ef']]))
}
function heading(t,s){
 const X=portrait?W*.5:W*.08,align=portrait?'center':'left';txt(t,X,y(.155),M,silver,550,align,W*.85);
 if(s){c.save();if('letterSpacing' in c)c.letterSpacing=(-L*.05)+'px';txt(s,X,y(.226),L,white,690,align,W*.85,'M');c.restore()}
}
function note(s,Y=.696){txt(s,W/2,y(Y),sm,silver,470)}
function central(k,v,u,color=white,scale=1){
 txt(k,W/2,y(.266),M,silver,530);
 txt(v,W/2,y(.421),S*scale,color,580,'center',W*.85);
 if(u)txt(u,W/2,y(.557),M,silver,530)
}
function title(end=false){
 let reveal=end?1:at(35,.79);
 fade(reveal,()=>{
 const size=Math.min(W*.167,H*.14);
 const ty=H*.5-size*.215;

 c.save();c.translate(W/2,ty);c.letterSpacing=(-size*.061)+"px";
 txt('매의 시대',0,0,size,white,730,'center',W*.85,'M');c.restore();
 const en=size*.245,spacing=en*.195;
 c.save();c.letterSpacing=spacing+'px';
 txt('THE AGE OF HAWKS',(W+spacing)/2,ty+size*.855,en,'#d6ccbb',500,'center',W*.83);
 c.restore();
 if(end){
  const creditSize=Math.max(12,size*.174),tracking=creditSize*.045;
  const creditY=Math.min(H*.82,H-(H<=520?78:102));
  c.save();c.letterSpacing=tracking+'px';c.wordSpacing=creditSize*.32+'px';
  txt('기획·제작 김원',(W+tracking)/2,creditY,creditSize,'#d6ccbb',490,'center',W*.83);
  c.restore()
 }
 });
}
function prologue(){
 if(cover||T<6.9){
  const a=cover?1:at(1.2,2.7)*(1-at(5.1,1.8));
  black(1);
  if(a>.1)tag='AI 재현 이미지';
  fade(a,()=>{
   image('eye',.634,.48,portrait?.54:.64,portrait?(cover?.3:.39):.47);
   if(cover){
    const gr=portrait?gradient(0,0,0,H,[[0,'#08080911'],[.31,'#0505060a'],[.56,'#020304ae'],[.81,'#040506f3'],[1,'#06080a']]):gradient(0,0,W,0,[[0,'#050608ef'],[.3,'#060608aa'],[.68,'#07070806'],[1,'#080a0d2a']]);
    rect(0,0,W,H,gr);
   }
  });
  if(T<6||cover)return
 }
 if(T<30){
  const clock=T<=22?T:22+(T-22)*12/7.9;
  geo.draw(c,W,H,Math.min(34.94,clock),d,low);
  const yr=T<12?'2020':T<17?'2022':T<22?'2024 – 25':'2026',up=T>=12&&T<17||T>=22;
  const tx=portrait?.5:.207,ty=portrait?.129:.395;
  fade(at(6.2,1),()=>{
    txt(yr,x(tx),y(ty),portrait?L*1.12:S*.72,white,420,'center',portrait?W*.75:W*.35);
    txt(T<12?'팬데믹과 금리 인하':T<17?'물가와의 싸움':T<22?'다시 완화로':'긴축의 귀환',x(tx),y(ty+(portrait?.052:.093)),M,up?red:blue,580)
  });
 }
 if(T>=29&&T<35){
  tag='Gailhampshire  ·  CC BY 2.0';
  fade(at(29,.8),()=>image('flight'));
  black(at(34.35,.65));
 }else if(T>=35){black(1);title();black(at(39.4,.6))}
}
function trend(arr,val,min,max,X,Y,w,h,color,prog=1,filled=false){
 const pt=(row,i)=>[X+i*w/(arr.length-1),Y+h-h*(val(row)-min)/(max-min)];
 const len=Math.min(arr.length,Math.ceil(prog*arr.length));if(!len)return;
 c.beginPath();let start=true;
 for(let i=0;i<len;i++){
  if(val(arr[i])==null){start=true;continue}
  const p=pt(arr[i],i);if(start)c.moveTo(...p);else c.lineTo(...p);start=false
 }
 c.strokeStyle=color;c.lineWidth=Math.max(1.6,W/680);c.stroke();
 const last=pt(arr[len-1],len-1);
 if(filled){c.lineTo(last[0],Y+h);c.lineTo(X,Y+h);c.closePath();c.fillStyle=gradient(0,Y,0,Y+h,[[0,color+'58'],[1,color+'00']]);c.fill()}
 dot(...last,3.3,color,10)
}
function indexScene(){
 const a=f.g,k=a.at(-1),Y=y(.487),hh=y(.154),p=low?1:clamp((T-83)/10);
 heading('GLOBAL HAWKISH INDEX','세계 매파지수');
 for(let v of [-100,0,100]){let yy=Y-v*hh/100;line(x(.12),yy,x(.91),yy,v===0?'#cad5df88':'#aabbd52e');txt(v>0?'+'+v:v,x(.102),yy,sm,dim,460,'right')}
 c.save();c.beginPath();c.rect(0,0,W,Y);c.clip();trend(a,r=>r.equal,-100,100,x(.12),Y-hh,x(.79),hh*2,red,p,true);c.restore();
 c.save();c.beginPath();c.rect(0,Y,W,H-Y);c.clip();trend(a,r=>r.equal,-100,100,x(.12),Y-hh,x(.79),hh*2,blue,p,true);c.restore();
 for(let [i,v] of [[0,2006],[.33,2013],[.67,2020],[1,'2026.11']])txt(v,x(.12+.79*i),y(.676),sm,silver);
 let peak=a.findIndex(r=>r.month==='2022-07');
 if(p>=peak/a.length)txt('2022.07  '+signed(a[peak].equal),x(.12+.79*peak/(a.length-1)),y(.302),sm,red,590,'center',W*.32);
 if(T>93)txt(signed(k.equal),x(.918),y(.35),L*.88,red,660,'right');
 note('고정 '+k.n+'개 권역   ·   3개월 순인상 비율 − 순인하 비율   ·   동일 가중',.724)
}
/* Perspective projection of dated samples. Value = elevation, series = depth.
   Vertical curtains are extrusions of a single series, not synthetic observations. */
function terrain(rows,spec,lo,hi,focus,cameraAngle,zoom){
 const scale=Math.min(W*.38,H*.78),ct=Math.cos(cameraAngle),sn=Math.sin(cameraAngle);
 const project=(u,v,z)=>{
  const lx=(u-focus)*(W/scale)*.81*zoom;
  const ly=(v-lo)/(hi-lo)*H*.351/scale;
  const X=lx*ct+z*sn,Z=z*ct-lx*sn;
  let mag=scale*3.4/Math.max(1.2,3.4+Z);
  return [W*.5+X*mag,H*.66-(ly*.99+Z*.153)*mag]
 };
 for(let i=0;i<12;i++){
  const z=i*.086;line(...project(0,lo,z),...project(1,lo,z),'#b6cfed1e');
 }
 for(let i=0;i<=20;i++)line(...project(i/20,lo,0),...project(i/20,lo,1),'#b6cfed18');
 spec.forEach(([key,col,z],j)=>{
  c.save();c.beginPath();c.rect(0,H*.23,W,H*.485);c.clip();
  const pts=rows.map((r,i)=>r[key]==null?null:project(i/(rows.length-1),r[key],z));
  for(let i=1;i<pts.length;i++){
   const p=pts[i-1],q=pts[i];if(!p||!q||q[0]<-5||p[0]>W+5)continue;
   const u=(i-1)/(pts.length-1),v=i/(pts.length-1);
   const base=project(v,lo,z),base0=project(u,lo,z);
   c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineTo(...base);c.lineTo(...base0);c.closePath();
   c.fillStyle=col+(j===spec.length-1?'44':'23');c.fill();
   if(i%3===0)line(...q,...base,col+'55',.65);
   const a=project(u,rows[i-1][key],z+.095),bb=project(v,rows[i][key],z+.095);
   c.beginPath();c.moveTo(...p);c.lineTo(...q);c.lineTo(...bb);c.lineTo(...a);c.closePath();
   c.fillStyle=col+(p[1]>q[1]?'79':'42');c.fill()
  }
  c.beginPath();let start=true;for(let p of pts){if(!p){start=true;continue}if(start)c.moveTo(...p);else c.lineTo(...p);start=false}
  c.strokeStyle=col;c.lineWidth=j===spec.length-1?2:1.1;c.shadowColor=col;c.shadowBlur=6;c.stroke();c.restore()
 });
 return project
}
function america(){
 if(T<137){
  const names=[['CPI_yoy',blue,.78],['FEDFUNDS','#bdc9d7',.46],['GS10',red,.12]];
  const a=f.us,r=T<113?f.hi:T<124?f.lo:f.now;
  const u=a.indexOf(r)/(a.length-1),p=at(108,14);
  let focus=low?.5:lerp(.275,.74,p)-.24*at(125,7),zoom=low?1:1.66-.68*at(123,9);
  const pr=terrain(a,names,-3,17,focus,low?0:.16-.31*p,zoom);
  const pt=pr(u,r.GS10,.12);
  if(T<112||T>=119){dot(...pt,4,white,11);line(pt[0],pt[1],pt[0],H*.29,'#f9fffe75')}
  if(T>=112&&T<119)heading('미국 국채 10년물   /   월평균','1980 — 2026');
  else heading('미국 국채 10년물   /   '+r.month.replace('-','.'),pct(r.GS10));
  for(const [i,k] of ['10년물','연방기금 실효금리','소비자물가 전년비'].entries())txt(k,x(.22+i*.28),y(.713),sm,[red,silver,blue][i],560,'center',W*.265)
 }else{
  heading('미국   /   실질 중립금리 추정치','보이지 않는 금리  r*');
  const cols=[blue,'#e4b887'];
  for(let k of [0,2,4]){const yy=H*(.593-.27*k/5);line(.11*W,yy,W*.91,yy,'#ffffff24');txt(k+'%',W*.092,yy,sm,dim,450,'right')}
  stars.forEach((a,i)=>{
   trend(a,r=>r.rstar,-.5,4.5,W*.11,H*.35,W*.8,H*.27,cols[i],low?1:at(155,5));
   const r=a.at(-1);txt(r.model+'   '+pct(r.rstar),W*(.32+.36*i),y(.655),M,cols[i],600)
  });note('뉴욕 연은   ·   1990년~2026년 3분기   ·   모형별 추정값',.716)
 }
}
function dots(rows,top,span,n,entrance=1){
 const radius=Math.min(W*.019,H*.019),step=radius*2.85;
 let idx=0;
 rows.forEach(([val,k,col],i)=>{
   let yy=y(top+span*i);
   fade(entrance,()=>{line(x(.307),yy,x(.873),yy,'#ffffff25');txt(val,x(.267),yy,M,silver,470,'right',W*.22);txt(k+'개',x(.913),yy,sm,col,600,'right')});
   for(let j=0;j<k;j++){
    const a=2*Math.PI*idx++/n;
    dot(lerp(W*(.5+.35*Math.sin(a)),W*.57+(j-(k-1)/2)*step,entrance),lerp(H*(.53+.151*Math.cos(a)),yy,entrance),radius*.79,col,8)
   }
 })
}
function bar(label,v,max,yy,col,detail){
 const a=x(.13),w=x(.74);
 txt(label,a,y(yy),M,white,490,'left',W*.46);txt(detail||String(v),a+w,y(yy),M,col,610,'right',W*.32);
 rect(a,y(yy+.045),w,H*.012,'#ffffff20');rect(a,y(yy+.045),w*v/max,H*.012,col)
}
function fed(){
 if(T<194){still('board',.5,.22+.58*at(186,7))}
 if(T<187){central('WASHINGTON, D.C.   /   2026.12.09',d.fed.policy.target_pct.map(v=>v.toFixed(2)).join(' – ')+'%','미국 연방기금금리 목표 범위',white,.9);return}
 if(T<216){
  if(T<194){fade(at(187,2),()=>dots(f.dots.map(r=>[r.midpoint_pct+'%',r.participant_count,white]),.39,.103,f.all,0));return}
  const newer=T>=200;
  heading('2027년 말 금리 전망   /   참가자 '+f.all+'명',newer?'12월 점도표':'9월 점도표');
  const sep=Object.entries(e.sep?.september_2026_midpoint_pct_counts||{'3.125':1,'3.625':3,'4.125':6,'4.375':8}).sort((a,b)=>b[0]-a[0]).map(([r,n])=>[r+'%',n,r>4.125?white:r<4.125?blue:silver]);
  // Break between meetings, with no one-to-one assignment of anonymous dots.
  if(newer){
   fade(at(200,.65),()=>dots(f.dots.map(r=>[r.midpoint_pct+'%',r.participant_count,r.midpoint_pct>4.375?red:blue]),.369,.121,f.all));
   note('9월 최고 전망 4.375%를 넘은 점   '+d.fed.sep_2027_higher_count+'개   /   12월 중앙값 '+f.dots[1].midpoint_pct+'%')
  }else{
   dots(sep,.348,.092,f.all,low?1:at(194,2));note('9월 전망 중 가장 높은 값   4.375%')
  }
 }else if(T<229){
  heading('2026.12.29   /   미국 금리선물','2027년 1월 27일');
  let a=low?1:at(216,4);
  bar('0.25%p 인상',a*f.m,100,.38,red,pct(f.m));bar('동결',a*(100-f.m),100,.534,silver,pct(100-f.m));
  note('두 선택지만 가정한 시장 내재 확률   ·   위험 프리미엄 미조정')
 }else{
  const base=d.fed.policy.midpoint_pct,delta=st.fedSteps*.25;
  heading('독자 시나리오   /   1회 0.25%p','연준이 '+(delta===0?'동결한다면':Math.abs(st.fedSteps)+'회 '+(delta>0?'올린다면':'내린다면')));
  const X=W*.17,co=delta>0?red:delta<0?blue:silver;
  const p=low?1:at(229,2),a=H*.54,yy=a-H*delta*.24*p;
  line(X,a,W*.83,a,'#ffffff30');line(X,a,W*.83,yy,co,2.3);dot(X,a,5,silver);dot(W*.83,yy,6,co,13);
  txt(pct(base,3),X,a-H*.055,M);txt(pct(base+delta,3),x(.83),yy-H*.055,M,co);
  note('목표 범위 중간값   ·   2026년 12월 → 2027년 말 가정')
 }
}
function bok(){
 if(T<270){
  const latest=T>=264,may=d.bok.find(r=>r.date.startsWith('2026-05')),r=latest?f.v:may;
  if(T<257||latest){
   heading('BOK WATCH    /    '+r.date.replaceAll('-','.'),'기준금리 '+pct(r.rate_after_pct)+'   '+(latest?'인상':'동결'));
   for(let i=0;i<7;i++){
    const angle=-Math.PI*.975+i*Math.PI*.95/6;
    const hot=i<r.votes_for?latest:!latest,col=hot?red:silver;
    dot(W*(.5+.33*Math.cos(angle)),H*(.545+.165*Math.sin(angle)),Math.min(W*.031,H*.031),col,10)
   }
   txt((latest?'인상 ':'동결 ')+r.votes_for+'    /    '+(latest?'동결 ':'인상 ')+r.votes_other,W*.5,y(.576),L*.78);
   note('한국은행 금융통화위원회   ·   의결 결과')
  }else{
   heading('BOK WATCH    /    2026','세 번의 인상');
   let before=d.bok[0].rate_before_pct;
   d.bok.forEach((r,i)=>{
    const X=x(.1+i*.1),Y=v=>y(.605-(v-2.5)*.29);
    const a=r.rate_after_pct;
    fade(low?1:at(257+i*.57,.48),()=>{line(X,Y(before),X,Y(a),red,2.5);line(X,Y(a),X+W*.1,Y(a),silver,2);dot(X,Y(a),3.7,a>before?red:silver);if(a>before||!i)txt(pct(a),X+W*.035,Y(a)-H*.055,sm,a>before?red:silver);txt(Number(r.date.slice(5,7))+'월',X+W*.04,y(.672),sm,dim)});
    before=a
   })
  }
 }else if(T<282){
  heading('BOK WATCH    /    2026년 의사록','‘인상’이라는 말');
  f.language.forEach((r,i)=>bar((i?'하':'상')+'반기',r['인상_1k']*(low?1:at(270+i,3)),5,.39+.153*i,i?red:silver,r['인상_1k'].toFixed(3)+'회'));
  note('위원별 의견   ·   한글 1,000자당 빈도   ·   각 4회')
 }else if(T<293){
  heading('2026년 11월   /   한국은행','6개월 뒤 조건부 전망');
  dots(Object.entries(f.w.dist).reverse().map(([p,k])=>[p+'%',k,+p>f.v.rate_after_pct?red:silver]),.36,.12,f.w.n,low?1:at(282,2));
  note('위원 7명 × 3개   ·   기준금리 '+pct(f.v.rate_after_pct)+' 초과 '+f.w.above+'개')
 }else if(T<305){
  still('seoul',.43,.37);
  central(T<299?'인상 압력':'인상의 제약',T<299?'환율과 집값':'빚과 내수',T<299?'수입물가   ·   수도권 주택가격   ·   가계대출':'자영업자 연체   ·   가계 원리금   ·   소비',white,.69)
 }else{
  const v=st.krBP*.01;
  central('나의 금통위   /   가정',v===0?'동결':signed(v)+'%p',pct(f.v.rate_after_pct)+'    →    '+pct(f.v.rate_after_pct+v),v===0?silver:v>0?red:blue);
  note(document.body.classList.contains('clean')?'다음 결정의 예시   ·   한국은행 전망과 구분':'화면을 눌러 금리 결정 바꾸기')
 }
}
function compare(t,periods,labels,cols,arrays,units='%'){
 heading(t,periods);
 for(let i=0;i<labels.length;i++){
  let yy=.403+i*.162;
  txt(labels[i],x(.5),y(yy-.06),M,silver,530);
  const p=arrays[i],dif=p[1]-p[0];
  const a=y(yy+.022),z=a-clamp(dif*.005,-.045,.045)*H,k=low?1:at(365,1);
  line(x(.32),a,x(.68),lerp(a,z,k),cols[i],2.5);dot(x(.32),a,4,silver);dot(x(.68),lerp(a,z,k),4,cols[i],10);
  txt(p[0].toFixed(1)+units,x(.213),a,L*.73,silver,530,'center',W*.185);txt(p[1].toFixed(1)+units,x(.79),z,L*.73,cols[i],620,'center',W*.19)
 }
}
function koreaDebt(){
 const I=f.interest;
 if(T<326){
  if(T<319){
   const z=low?.8:.37+.44*at(315,3.2)+.85*at(318,1);txt('0.25%p',W/2,H*.43,S*z,red,580,'center',W*.975)
  }else central('한국은행 추정  /  연간 추가 이자 약',num(I.total.delta_25bp_tn*1e12)+'원','2026년 2분기 대출 잔액   ·   기준금리 3%에서 0.25%p 인상',red,portrait?.44:.84)
 }else if(T<338){
  heading('한국은행 추정   /   연간 이자 증가','약 '+I.total.delta_25bp_tn+'조원');
  bar('가계',I.household.delta_25bp_tn,4,.35,red,I.household.delta_25bp_tn+'조원');
  bar('기업',I.business.delta_25bp_tn,4,.503,'#edaa97',I.business.delta_25bp_tn+'조원');
  note(T<333?'각 부문별 반올림으로 합계와 차이 발생':'두 부문 중 자영업자 약 '+I.self_employed_subset.delta_25bp_tn+'조원   ·   중복 합산 제외',.665)
 }else if(T<346){
  const a=HawksLab.aggregate(st,d);
  central('내 선택    '+signed(a.bp/100)+'%p    /    '+a.months+'개월',signed(a.total)+'조원','가계 '+signed(a.household)+'조원     기업 '+signed(a.business)+'조원',a.bp>0?red:a.bp<0?blue:silver,.92);
  note('독자 모형   ·   전가율 '+a.pass+'%   ·   재산정 '+a.reset+'개월')
 }else if(T<359){
  heading('DEBT WATCH   /   BIS 부문별 신용 ÷ GDP',T<352?'한국의 부채 지형':'가계   '+f.dd.map(r=>pct(r.TC_H_pct,1)).join('   →   '));
  terrain(debt,[['TC_N_pct',silver,.86],['TC_H_pct',red,.4],['TC_G_pct',blue,.05]],0,128,.5,low?0:.12-.22*at(346,11),1);
  ['기업','가계','정부'].forEach((v,i)=>txt(v+' '+pct(f.dd[1][['TC_N_pct','TC_H_pct','TC_G_pct'][i]],1),x(.218+i*.282),y(.707),sm,[silver,red,blue][i],570,'center',W*.27))
 }else if(T<365){
  heading('한국은행   /   가계대출 중 주택 관련 비중','집에 묶인 대출');
  f.dd.forEach((r,i)=>bar(r.period.slice(0,4)+'년 2분기',r.housing_share_pct,100,.384+.155*i,i?red:silver,pct(r.housing_share_pct,1)))
 }else if(T<375){
  compare('예금은행   /   잔액 기준 변동금리 비중','2021.06    →    2026.06',['가계','기업'],[blue,red],['household','business'].map(k=>['2021-06','2026-06'].map(m=>f.rates[k][m])));
  note('한국은행 금융안정보고서   ·   각 긴축기 직전')
 }else if(T<388){
  heading('한국은행   /   2026년 3분기','자영업자 연체율');
  const a=e.arrears;
  bar('비취약',a.self_employed_nonvulnerable_arrears_pct,15,.381,silver,pct(a.self_employed_nonvulnerable_arrears_pct));
  bar('취약',a.self_employed_vulnerable_arrears_pct,15,.534,red,pct(a.self_employed_vulnerable_arrears_pct));
  note('전체 자영업자   '+pct(a.self_employed_arrears_pct))
 }else{
  if(T<394)still('seoul',.5,.48);
  for(let i=0;i<=40;i++){
    const xx=x(.1+.02*i);line(xx,y(.541),xx,y(i%5?.559:.58),i%5?'#9cabb756':silver)
  }
  const v=low?.51:.1+.8*at(388,11);
  line(x(.1),y(.54),x(v),y(.54),red,2);dot(x(v),y(.54),4,red,12);
  txt(T<394?'다음 달에도':'높이와 길이',W*.5,y(.381),S*.56,white,530,'center',W*.86,'M')
 }
}
function plateau(){
 const k=f.kr,front=T<411?k.A_days*(low?1:at(400,10)):k.A_days+k.B_days*(low?1:at(411,13));
 const wait=front>=k.A_days,full=T>=429;
 const proj=(a,r,z)=>{const u=a/k.C_days,A=low?.85:.96-.21*at(411,18),X=(u-.5)*.82;
  const q=1/(1+.3*z+.1*X);return [W*(.465+q*(X+z*.23)),H*(.649-q*((r-k.starting_pct)/3*.291+z*A*.24))]};
 const surface=(ps,color,edge)=>{c.beginPath();ps.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=color;c.fill();if(edge){c.lineWidth=1;c.strokeStyle=edge;c.stroke()}};
 for(let j=0;j<=8;j++)line(...proj(0,.5,j/16),...proj(k.C_days,.5,j/16),'#c8e1ee1b');
 for(let day=0;day<=k.C_days;day+=60)line(...proj(day,.5,0),...proj(day,.5,.5),'#c8e1ee24');
 let current=k.starting_pct;
 for(let i=0;i<marks.length;i++){
  const [a,r]=marks[i],next=Math.min(front,marks[i+1]?.[0]??k.C_days),hold=i===marks.length-1;
  if(a>front)break;
  const path=(z)=>[proj(a,r,z),proj(next,r,z)];
  const [A,B]=path(0),[C,D]=path(.37),col=hold?'#e4ebf6':red;
  surface([A,B,proj(next,.5,0),proj(a,.5,0)],gradient(0,A[1],0,y(.655),[[0,hold?'#586b80':'#8f3336'],[1,'#0d131e']]),'#b7bfca22');
  surface([A,C,D,B],hold?'#8797ad':'#ad4342','#f2ebec55');
  for(let day=a;day<next;day+=30.4375){
   line(...proj(day,r,0),...proj(day,r,.37),'#ffffff4a');
   line(...proj(day,r,0),...proj(day,.5,0),'#ddddee14')
  }
  line(...proj(a,current,0),...A,col,2.1);line(...A,...B,col,2.4);current=r
 }
 const P=proj(front,current,0);
 dot(...P,4.5,white,11);
 if(T>=424)line(...P,...proj(k.C_days,current-.25,0),blue,3);
 const elapsed=Math.floor(front),day=new Date(Date.parse(k.first_hike)+elapsed*86400000).toISOString().slice(0,10);
 txt(day.replaceAll('-','.')+'     /     한국은행 기준금리 '+pct(T>=424?k.peak_pct-.25:current),W/2,H*.161,M,silver,480);
 const label=full?'전체 '+num(k.C_days)+'일':wait&&T>=411?'고점 유지 '+num(elapsed-k.A_days)+'일':'인상 '+num(elapsed)+'일';
 txt(label,W/2,H*.25,L*1.27,wait?white:red,640);
 const px=proj(k.A_days,.5,0)[0];
 txt('2021.08.26',x(.058),y(.688),sm,silver,500,'left',W*.26);
 if(wait)txt('2023.01.13',px,y(.688),sm,red,580,'center',W*.26);
 if(T>=424)txt('2024.10.11',x(.894),y(.688),sm,blue,560,'right',W*.26)
}
function cycles(){
 if(T<434)return plateau();
 if(T<441){
  heading('2021~22년 시작   /   25개 권역','고점 유지 기간');
  e.recent.slice(0,5).forEach((r,i)=>{
   const yy=y(.339+i*.073),co=i===1?red:silver;
   const label=d.countries.find(k=>k.area===r.code)?.ko||r.code;
   txt(label,x(.23),yy,M*.95,co,550,'right',x(.185));
   const v=W*.467*r.B_days/e.recent[0].B_days*(low?1:at(434+i*.28,1.3));
   rect(x(.28),yy-H*.008,v,H*.016,co);txt(r.B_days+'일',x(.877),yy,M,co,550,'right')
  });note('인상보다 고점 유지가 길었던 곳은 '+e.recent.filter(k=>k.B_days>k.A_days).length+'곳')
 }else if(T<454){
  const p=e.periods;
  heading('동일 25개 권역   /   종료된 긴축기 '+p.reduce((v,r)=>v+r.cycles,0)+'건','첫 인상에서 첫 인하까지');
  p.forEach((r,i)=>bar(r.start_cohort.replace('-','–')+'년 시작',r.C_days*(low?1:at(441+i*.45,1.5)),1000,.336+i*.111,i===2?red:silver,r.C_days+'일'));
  note(T<447?'권역별 중앙값의 중앙값   ·   2회 이상 인상':'2010년대 대비 전체 기간이 길어진 곳 '+f.more+'곳   /   짧아진 곳 '+(e.recent.length-f.more)+'곳')
 }else{
  still('seoul',.32,.48);
  const s=T<460?['금리의 시차','대출 계약에 따라 달라지는 속도']:T<465?['빚의 딜레마','새로 늘어나는 빚과 이미 쌓인 빚']:['',''];
  txt(s[0],W*.5,y(.408),S*.55,white,570,'center',W*.84,'M');note(s[1],.516)
 }
}
function ledger(){
 const a=e.monthly,C=e.costs;
 if(T<492){
  const n=low?38:Math.min(38,Math.floor(T<481?1+17*at(475,6):T<487?18+20*at(481,6):38));
  const row=a[n-1],m=y(.647),w=W*.8/a.length;
  heading('가상 원금 4억원   /   '+row.month.replace('-','.')+'   /   잔액금리 '+pct(row.stock_loan_pct),'누적 추가 이자 '+num(row.stock_cumulative_won/10000)+'만원');
  const max=Math.max(...a.map(r=>r.stock_extra_won));
  for(let i=0;i<a.length;i++){
   const xx=x(.1)+i*w,hh=H*.273*a[i].stock_extra_won/max;
   rect(xx,m-hh,w*.77,hh,i<n?(i<18?'#aabacc':red):'#d9e7ff12')
  }
  const X=x(.1)+w*18;
  line(X-1,H*.339,X-1,m,'#f8fafc72');
  txt('마지막 인상',X-5,y(.335),sm,silver,520,'right');
  txt('2021.08',x(.1),m+H*.037,sm,silver,500,'left');
  txt('2023.02',X,m+H*.037,sm,red,500);txt('2024.09',x(.9),m+H*.037,sm,red,500,'right');
  note('월별 추가 이자   ·   2021년 7월 '+pct(e.base.stock_loan_pct)+' 대비   ·   원금 일정',.724)
 }else if(T<498){
  const w=W*.74,Y=y(.554),v=C.A/C.total;
  txt('마지막 인상 다음 달부터 쌓인 추가 이자',W*.5,H*.228,M,silver,540);
  txt(f.flat+'%',W*.5,H*.39,S*1.22,red,650);
  rect(x(.13),Y,w*v,H*.026,silver);rect(x(.13)+w*v+1,Y,w*(1-v)-1,H*.026,red);
  txt('18개월   '+num(C.A/1e4)+'만원',x(.13),y(.623),M,silver,540,'left',W*.35);
  txt('20개월   '+num(C.B/1e4)+'만원',x(.87),y(.623),M,red,540,'right',W*.35);
  note('2023년 2월~2024년 9월   /   월 단위로 계산',.695)
 }else{
  heading('2017년 시작 긴축기와 비교','추가 이자 증가분 '+num(e.split.difference_won/1e4)+'만원');
  bar('평균 금리 격차',e.split.height_pct,100,.37,red,pct(e.split.height_pct,1));
  bar('기간',e.split.length_pct,100,.521,silver,pct(e.split.length_pct,1));
  note('20개월과 38개월의 비용 차이를 두 요인으로 분해')
 }
}
function clocks(){
 const centers=[.293,.707],R=Math.min(W*.134,H*.14);
 centers.forEach((xx,i)=>{
  let X=x(xx),Y=y(.403),angle=(low?1:i?T-509:Math.min(2,T-509))*1.18;
  c.save();c.translate(X,Y);
  for(let j=0;j<60;j++){line(0,-R,0,-R*(j%5?.96:.89),j%5?'#aabaca66':silver,1);c.rotate(Math.PI/30)}
  c.rotate(.89);line(0,0,0,-R*.53,white,2.6);c.rotate(angle-.89);line(0,R*.15,0,-R*.84,i?red:silver,1.7);dot(0,0,3,white);c.restore();
  txt(i?'대출자의 시계':'한국은행의 시계',X,Y+R+H*.058,M,i?red:white,550,'center',W*.375)
 });
 note('기준금리 인하일과 내 대출금리 재산정일 사이',.7);
 black(at(513.3,2.8))
}
function home(){
 if(T<475){still('dinner',.58,.16);fade(at(471,1),()=>{txt('주택담보대출   /   납입일 알림',W/2,H*.31,M,white,540)})}
 else if(T<504)ledger();
 else if(T<509){
  const l=HawksLab.loan(st);
  central('나의 대출   /   '+l.months+'개월 동안 추가 이자',num(l.withinExtra)+'원','첫 달 상환액  '+num(l.firstPayment)+'원',red,.83);
  note('잔액 '+num(l.principal/10000)+'만원   ·   연 '+pct(l.rate)+'   ·   '+(l.floating?'변동':'고정')+'   ·   시장금리 '+signed(l.shockPP)+'%p')
 }else if(T<517)clocks();
 else {black(1);title(true)}
}
function draw(ctx,w,h,t,state,motion,isCover){
 c=ctx;W=w;H=h;const master=t;t=isCover?0:b.frame(t);T=t;low=motion;st=state;cover=isCover;tag='';portrait=W<H*1.05;
 S=Math.min(H*.139,W*.171);L=Math.min(H*.056,W*.078);M=clamp(Math.min(H*.027,W*.036),12,39);sm=clamp(Math.min(H*.02,W*.03),10,25);
 c.save();const wash=c.createRadialGradient(.17*W,0,1,.17*W,0,Math.max(W,H));
 wash.addColorStop(0,'#203d4c');wash.addColorStop(.74,'#0e2330');wash.addColorStop(1,'#0b1c29');
 rect(0,0,W,H,wash);
 if(HawksBridge.pos(master)>=0)tag=HawksBridge.draw(c,w,h,master);
 else if((master>=321&&master<335)||(master>=352&&master<362)){
   HawksBill.draw(c,W,H,master,state,motion);tag='모의 명세서  ·  AI 재현'
 }else if(cover||t<40)prologue();
 else if(t<83||t>=170&&t<180||t>=240&&t<251)geo.draw(c,W,H,t,d,low);
 else if(t<100)indexScene();
 else if(t<170)america();
 else if(t<240)fed();
 else if(t<315)bok();
 else if(t<400)koreaDebt();
 else if(t<470)cycles();
 else home();
 c.restore();
 return tag
}
window.HawksVisuals={draw,ready:()=>Promise.all(Object.values(pics).map(p=>p.decode().catch(()=>{})))};
})();
