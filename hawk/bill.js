/* Printed figures are drawn in the paper's coordinate system. The plate contains no text. */
(()=>{
'use strict';
const picture=new Image();picture.src='media/notice.png';
const fmt=n=>Math.round(n).toLocaleString('ko-KR')+'원',pct=n=>'연 '+n.toFixed(2)+'%';
const cost=r=>r.principal_won*r.stock_loan_pct/1200;
const ink='#1e292f',navy='#163d53',faint='#505d65',pale='#b5bfc4';
const e=window.EXTRA,jan=e.monthly[17],nov=e.monthly[27],base=e.base;
const method={bullet:'만기일시상환',annuity:'원리금균등상환',equal_principal:'원금균등상환'};
function draw(c,w,h,t,state,low){
 const personal=t>=352,late=t>=326,compare=!personal&&t>=331;
 const sample=late?nov:jan,loan=personal?HawksLab.loan(state):null;
 const z=Math.max(w/1672,h/941),vw=w/z,vh=h/z,slim=vw<865,small=vw<590;
 const ox=slim?Math.min(0,Math.max(vw-1672,Math.min(-125,vw*.15-355))):(vw-1672)*.5;
 const scale=Math.min(1,vh/825);
 const oy=Math.min(0,(vh-900)/2);
 const right=Math.min(953,Math.floor(vw-ox-257-42)),left=slim?94:100;
 const wide=right-left,gap=small?9:19,fs=small?19:slim?22:25,mid=(right+left)/2;
 const head=personal?'대출 상환예정표':'대출이자 납입 안내';
 const date=personal?('기존 금리 '+pct(loan.rate)):('2023년 '+(late?'11':'1')+'월분');
 const main=personal?loan.firstPayment:cost(sample);
 const principal=personal?loan.principal:sample.principal_won;
 const description=personal?method[loan.method]:'만기일시상환';
 function type(s,x,y,size,weight=500,align='left',color=ink,width=wide,family='Pretendard'){
   c.font=weight+' '+size+'px '+family+',sans-serif';c.textBaseline='middle';c.textAlign=align;
   c.fillStyle=color;c.fillText(s,x,y,width)
 }
 function rule(y,color=pale,weight=1.25){c.fillStyle=color;c.fillRect(left,y,wide,weight)}
 function cell(a,b,y,heavy=false){
   type(a,left+gap,y,fs,heavy?660:510,'left',heavy?navy:faint,wide*.39);
   type(b,right-gap,y,fs*(heavy?1.15:1.04),heavy?720:590,'right',heavy?navy:ink,wide*.56)
 }
 function pen(x,y,len,when){
   const p=low?1:Math.max(0,Math.min(1,(t-when)*1.8));if(p<=0)return;
   c.save();c.beginPath();c.rect(x-len-6,y-11,(len+18)*p,36);c.clip();
   c.beginPath();c.moveTo(x-len,y+3);c.quadraticCurveTo(x-len*.38,y-3,x+3,y+1);
   c.quadraticCurveTo(x+6,y+3,x-len*.35,y+4);c.lineWidth=2.05;c.strokeStyle='#194c87d4';c.lineCap='round';c.stroke();c.restore()
 }
 c.save();c.scale(z,z);c.translate(ox,oy);
 if(picture.naturalWidth)c.drawImage(picture,0,0,1672,941);
 c.transform(1,-.041,.04,1,257,107);
 c.translate(0,Math.max(0,-oy-54));c.scale(1,scale);
 c.globalCompositeOperation='multiply';
 // The letterhead and key-value blocks stay in the same positions on both statements.
 type(head,left,74,small?28:slim?35:42,770,'left',navy,small?wide:wide*.66,'M');
 type(date,right,small?118:82,fs*.92,560,'right',navy,small?wide:wide*.34);
 rule(140,navy,3.1);
 if(small){
   type(personal?'첫 달 납입 예정액':'이번 달 납입이자',left+gap,186,fs,560);
   type(fmt(main),right-gap,237,41,740,'right',navy,wide-gap*2);
 }else{
   type(personal?'첫 달 납입 예정액':'이번 달 납입이자',left+gap,205,fs*1.12,620);
   type(fmt(main),right-gap,201,slim?50:63,730,'right',navy,wide*.60)
 }
 rule(277,navy,1.9);
 const items=[
   ['대출잔액',fmt(principal)],['상환방식',description],
   [personal?'첫 달 적용금리':'적용금리',pct(personal?loan.rows[0].rate:sample.stock_loan_pct)]
 ];
 if(!slim){
   c.fillStyle='#e4ecef';c.fillRect(left,279,198,190);
   c.fillStyle=pale;c.fillRect(left+198,279,1,190);
 }
 items.forEach(([label,value],i)=>{cell(label,value,310+i*64,i===2);rule(341+i*64,i===2?navy:pale)});
 if(personal){
   cell('만기까지 이자 차이',(Math.round(loan.totalExtra)>0?'+':'')+fmt(loan.totalExtra),508,true);
   rule(545,navy,1.7);
   type('※  '+(loan.floating?'시장금리 '+loan.months+'개월간 '+(loan.shockPP>0?'+':'')+loan.shockPP+'%p 변동 가정   ·   '+loan.reset+'개월마다 금리 재산정':'전 기간 고정금리 가정'),left,566,fs*.82,490,'left',faint,wide);
   if(loan.affected>0)pen(right-gap,530,Math.min(wide*.50,fs*6.9),357.2)
 }else{
   if(late&& !compare)pen(right-gap,460,fs*4.6,326.4);
   if(compare){
     cell('2021년 7월 대비','+'+fmt(nov.stock_extra_won),509,true);
     rule(545,navy,1.6);
     pen(right-gap,530,Math.min(wide*.52,fs*6.6),331.35)
   }else{
     type('※  예금은행 가계대출 잔액 기준 월평균 금리를 적용한 예시입니다.',left,511,fs*.82,490,'left',faint,wide)
   }
 }
 type(personal?'원리금 상환 예정 내역':'이자 납입 내역',left,614,fs*1.03,700,'left',navy);
 rule(643,navy,2);
 const cols=personal?['회차','적용금리','상환예정액']:['귀속월','적용금리','납입이자'];
 const rows=personal?loan.rows.slice(0,3).map(r=>[r.month+'회',pct(r.rate),fmt(r.payment)]):[base,jan,...(late?[nov]:[])].map(r=>[r.month.replace('-','.'),pct(r.stock_loan_pct),fmt(cost(r))]);
 [cols,...rows].forEach((row,i)=>{
   const y=671+i*48;
   row.forEach((item,j)=>type(item,[left+gap,mid-wide*.10,right-gap][j],y,fs*.84,i?480:650,['left','center','right'][j],ink,wide*[.244,.25,.40][j]));
   rule(y+24)
 });
 c.restore();
 const g=c.createLinearGradient(0,0,0,h);
 g.addColorStop(0,'#060a1040');g.addColorStop(.16,'#060a1000');g.addColorStop(.585,'#060a1000');
 g.addColorStop(.687,'#03070b46');g.addColorStop(.777,'#03070bb8');g.addColorStop(.92,'#03070be9');g.addColorStop(1,'#03070bf6');
 c.fillStyle=g;c.fillRect(0,0,w,h);
}
window.HawksBill={draw,picture};
})();
