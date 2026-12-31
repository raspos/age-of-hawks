/* Separate, read-only observations. The film's narrative, timelines and source frames never change. */
(() => {
'use strict';
const D=window.FILM_DATA;
const fmt=(v,d=2)=>Number(v).toLocaleString('ko-KR',{minimumFractionDigits:d,maximumFractionDigits:d});
const signed=(v,d=2)=>(v>0?'+':'')+fmt(v,d);
const pc=v=>fmt(v,Math.abs(v*100-Math.round(v*100))>0.00001 ? 3:2)+'%';
const old=Object.fromEntries(D.countries.map(c=>[c.area,c]));
const initial=()=>{
  const b=D.bok.at(-1), debt=D.refi, credit=D.debt.filter(r=>r.TC_H_pct!=null&&r.TC_G_pct!=null&&r.TC_N_pct!=null).at(-1);
  return {
    version:1,checked:D.asOf,mode:'archive',
    bok:{date:b.date,rate:b.rate_after_pct,bp:b.change_bp},
    bis:{period:credit.period,H:credit.TC_H_pct,N:credit.TC_N_pct,G:credit.TC_G_pct},
    debt:{asOf:debt.as_of_date,curve:debt.curve_date,rate:debt.grid[0].new_rate_pct,
      bn:[-100,0,100].map(s=>debt.grid[s].annual_increase_bn)},
    world:{index:D.ghi.filter(i=>i.universe==='changing').at(-1),
      rates:Object.fromEntries(D.countries.map(c=>[c.area,{date:c.last_date,rate:c.last_pct,updated:false}]))}
  };
};
const base=initial();
function valid(x){
  const n=(a,min,max)=>Number.isFinite(a)&&a>=min&&a<=max;
  const day=(v,low,high)=>typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v)&&v>=low&&v<=high&&
    new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  const now=new Date(Date.now()+9*36e5).toISOString().slice(0,10);
  if(x.version!==1||!['archive','network'].includes(x.mode)||!day(x.checked,D.asOf,now))return false;
  const {world:w,bok:b,bis:c,debt:r}=x, i=w.index, m=i.higher+i.lower+i.flat;
  return day(b.date,base.bok.date,x.checked)&&n(b.rate,-2,25)&&n(b.bp,-200,200)&&
    [c.H,c.G,c.N].every(v=>n(v,1,300))&&typeof c.period==='string'&&/^\d{4}-Q[1-4]$/.test(c.period)&&
    c.period>=base.bis.period&&c.period.slice(0,4)+'-'+String(3*Number(c.period[6])).padStart(2,'0')<x.checked.slice(0,7)&&
    day(r.curve,base.debt.curve,x.checked)&&day(r.asOf,base.debt.asOf,x.checked)&&n(r.rate,-3,30)&&
    Array.isArray(r.bn)&&r.bn.length===3&&r.bn.every(v=>n(v,-2000,2000))&&
    r.bn[2]>r.bn[1]&&r.bn[1]>r.bn[0]&&Math.abs(r.bn[2]+r.bn[0]-2*r.bn[1])<=.21&&
    typeof i.month==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(i.month)&&
    i.month>=base.world.index.month&&i.month<x.checked.slice(0,7)&&
    [i.higher,i.lower,i.flat].every(v=>Number.isInteger(v)&&v>=0)&&m>=35&&m<=38&&
    n(i.equal,-100,100)&&n(i.gdp2024,-100,100)&&Math.abs(i.equal-100*(i.higher-i.lower)/m)<.001&&
    Object.keys(w.rates).length===D.countries.length&&D.countries.every(({area,last_date})=>{
      const p=w.rates[area];
      return p&&n(p.rate,-5,125)&&day(p.date,last_date,x.checked)&&typeof p.updated==='boolean';
    });
}

// Same approximate central bank seats and equirectangular atlas used in geo.js.
const centers={
  AU:[151.21,-33.87], BR:[-47.88,-15.79], CA:[-75.70,45.42], CH:[8.54,47.37],
  CL:[-70.65,-33.45], CN:[116.38,39.91], CO:[-74.07,4.71], CZ:[14.42,50.08],
  DK:[12.57,55.68], GB:[-.09,51.51], HK:[114.16,22.28], HU:[19.05,47.5],
  ID:[106.82,-6.18], IL:[35.21,31.77], IN:[72.88,18.93], IS:[-21.94,64.15],
  JP:[139.77,35.68], KR:[126.98,37.56], KW:[47.98,29.38], MA:[-6.84,34.02],
  MK:[21.43,41.99], MX:[-99.14,19.43], MY:[101.69,3.15], NO:[10.75,59.91],
  NZ:[174.77,-41.28], PE:[-77.03,-12.05], PH:[120.98,14.58], PL:[21.01,52.23],
  RO:[26.10,44.43], RS:[20.46,44.81], RU:[37.62,55.76], SA:[46.68,24.71],
  SE:[18.07,59.33], TH:[100.50,13.76], TR:[32.86,39.93], US:[-77.04,38.89],
  XM:[8.70,50.11], ZA:[28.19,-25.75], TW:[121.52,25.03]
};
const css=`
.hw-live{font:inherit;font-variant-numeric:tabular-nums;word-break:keep-all;color:#f2f1ed}
.hw-live .hw-line{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
.hw-live .hw-kicker{font-size:12px;letter-spacing:.07em;color:#aec9de;font-weight:650}
.hw-live .hw-note{display:block;margin:7px 0 0;color:#b8c2ce;font-size:13px}
.hw-live .hw-section{margin-top:24px;padding-top:20px;border-top:1px solid #ffffff33}
.hw-live h3{margin:0;font-size:17px;color:inherit}
.hw-live a,.hw-live summary{color:#c5deef;font-size:14px;text-underline-offset:4px;cursor:pointer}
.hw-live .hw-values{display:flex;align-items:baseline;gap:24px;flex-wrap:wrap;margin:8px 0}
.hw-live .hw-values b{font-size:clamp(27px,5vw,42px);line-height:1.3;font-weight:540;letter-spacing:-.025em}
.hw-live .hw-levels{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:14px 0}
.hw-live .hw-levels b{display:block;font-size:clamp(18px,3.6vw,26px);font-weight:550;line-height:1.45}
.hw-live .hw-levels small{font-size:13px;color:#bdc8d4}
.hw-live .hw-bar{height:6px;display:flex;gap:2px;margin:12px 0 6px}
.hw-live .hw-plot{position:relative;isolation:isolate;overflow:hidden;background:#070b0f;margin:16px 0 12px;aspect-ratio:360/153}
.hw-live .hw-plot img{position:absolute;inset:-6.54% auto auto 0;width:100%;height:117.65%;max-width:none;filter:grayscale(1) brightness(.67);opacity:.88}
.hw-live .hw-plot svg{display:block;position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}
.hw-live .hw-plot circle{stroke:#151b21;stroke-width:.45}
.hw-live select{border:1px solid #657482;background:#1a2027;color:#f4f7fb;font:inherit;max-width:100%;padding:8px 12px;border-radius:4px;cursor:pointer}
.hw-live .hw-output{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14px}
.hw-live .hw-output b{font-size:22px}
.hw-live details{margin-top:13px}
.hw-live .hw-table{width:100%;text-align:right;font-size:13px;border-collapse:collapse}
.hw-live .hw-table :is(td,th){padding:8px 0;border-bottom:1px solid #ffffff22}
.hw-live .hw-table :is(td,th):first-child{text-align:left}
.hw-live .hw-up{color:#ff928d}.hw-live .hw-down{color:#94c5f1}
.hw-live :is(summary,a,select):focus-visible{outline:2px solid white;outline-offset:3px}
@media(max-width:470px){.hw-live .hw-values{gap:5px 15px}.hw-live .hw-levels{gap:5px}.hw-live .hw-levels small{font-size:12px}.hw-live .hw-line{gap:6px}.hw-live .hw-section{margin-top:18px;padding-top:15px}.hw-live .hw-output b{font-size:19px}}
`;
const tone=v=>v>0?'hw-up':v<0?'hw-down':'';
const amount=v=>signed(Math.round(10*v),0);
const link=(url,name)=>`<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${name} 새 탭에서 열기">${name} ↗</a>`;
function draw(root,x,label){
  const {bok:b,debt:r,bis:c,world:{index:i,rates}}=x;
  const n=i.higher+i.lower+i.flat;
  const sorted=[...D.countries].sort((a,b)=>a.ko.localeCompare(b.ko,'ko'));
  const compare=root.querySelector('.hw-period')?.value||'year';
  const delta=k=>Math.round(10000*(rates[k].rate-old[k][compare==='year'?'base_pct':'last_pct']))/100;
  const place=k=>[centers[k][0]+180,80-centers[k][1]];
  const provenance=k=>rates[k].updated?'BIS':(old[k].source||'원본');
  const cnt=sorted.filter(v=>rates[v.area].updated).length;
  const picked=root.querySelector('.hw-country')?.value||'KR';
  const opened=root.querySelector('details')?.open;
  const status=label===null?(x.mode==='network'?'공개 자료 확인':'보관 자료 검증'):label;
  root.innerHTML=`<style>${css}</style>
  <div class="hw-line"><span class="hw-kicker" role="status">${status} · ${x.checked}</span><span class="hw-note">ORIGINAL · ${D.asOf}</span></div>
  <p class="hw-note">통계마다 기준일이 다릅니다. 본편은 발행 당시의 수치와 해설을 그대로 재생합니다.</p>
  <div class="hw-section">
    <div class="hw-line"><h3>글로벌 매파 지수</h3><span class="hw-kicker">${i.month} 월말 · ${n}개 통화권</span></div>
    <div class="hw-values"><span><b class="${tone(i.equal)}">${signed(i.equal)}</b> 동일 가중</span><span>GDP 가중 ${signed(i.gdp2024)}</span></div>
    <div class="hw-bar" aria-hidden="true">${[i.higher,i.flat,i.lower].map((v,j)=>`<span style="flex:${v};background:${['#f67970','#8d9ba5','#75ace1'][j]}"></span>`).join('')}</div>
    <div class="hw-line"><span class="hw-up">상승 ${i.higher}</span><span>불변 ${i.flat}</span><span class="hw-down">하락 ${i.lower}</span></div>
    <p class="hw-note">3개월 전 월말보다 금리가 오른 곳의 비율에서 내린 곳의 비율을 뺍니다. GDP 가중치는 2024년 경상 달러 기준입니다.</p>
  </div>
  <div class="hw-section">
    <div class="hw-line"><h3>세계 정책금리</h3>${link('https://data.bis.org/topics/CBPOL','BIS')}</div>
    <div class="hw-line" style="margin-top:10px">
      <select class="hw-period" aria-label="정책금리 비교 시점"><option value="year">2025년 말 대비</option><option value="original">원본 확인값 대비</option></select>
      <div class="hw-note"><span class="hw-up">▲ 상승 ${sorted.filter(v=>delta(v.area)>0).length}</span>　동일 ${sorted.filter(v=>!delta(v.area)).length}　<span class="hw-down">▼ 하락 ${sorted.filter(v=>delta(v.area)<0).length}</span></div>
    </div>
    <div class="hw-plot"><svg viewBox="0 0 360 153" aria-hidden="true">
      ${sorted.map(({area:k})=>{
        const [u,v]=place(k),d=delta(k);
        return `<circle cx="${u}" cy="${v}" r="2.2" fill="${d>0?'#ff8a83':d<0?'#80c4f4':'#e3e7e9'}"><title>${old[k].ko} · ${pc(rates[k].rate)}</title></circle>`;
      }).join('')}
      <circle class="hw-ring" r="4.5" fill="none" style="stroke:#f9c67e;stroke-width:1" />
    </svg></div>
    <div class="hw-line"><select class="hw-country" aria-label="정책금리 통화권 선택">${sorted.map(({area:k,ko})=>`<option value="${k}">${ko}</option>`).join('')}</select>
      <div class="hw-output" aria-live="polite"></div></div>
    <div class="hw-note">${cnt?cnt+'곳은 원본 표의 확인일보다 최근 BIS 관측을 반영했습니다.':'모두 원본 표의 마지막 확인값입니다.'} 대만은 원본 값으로 고정하며 미국은 목표 범위 중간값을 씁니다.</div>
    <details ${opened?'open':''}><summary>39개 통화권 관측일과 금리</summary>
    <table class="hw-table"><thead><tr><th>통화권</th><th>확인일</th><th>연 금리</th><th>차이(bp)</th></tr></thead><tbody>
    ${sorted.map(({area:k,ko})=>`<tr><th scope="row">${ko}</th><td>${rates[k].date}</td><td>${pc(rates[k].rate)}</td><td class="${tone(delta(k))}">${signed(delta(k),delta(k)%1?1:0)}</td></tr>`).join('')}
    </tbody></table></details>
  </div>
  <div class="hw-section">
    <div class="hw-line"><h3>한국 기준금리</h3>${link('https://bok.databrew.co.kr/','BOK워치')}</div>
    <div class="hw-values"><b>${pc(b.rate)}</b><span class="${tone(b.bp)}">${b.bp?signed(b.bp,0)+'bp '+(b.bp>0?'인상':'인하'):'동결'}</span></div>
    <div class="hw-note">${b.date} 금통위 결정 · 직전 회의 대비</div>
  </div>
  <div class="hw-section">
    <div class="hw-line"><h3>한국 부문별 신용</h3>${link('https://data.bis.org/topics/TOTAL_CREDIT','BIS')}</div>
    <div class="hw-levels">${[['가계',c.H],['비금융기업',c.N],['일반정부',c.G]].map(([name,v])=>`<div><small>${name}</small><b>${fmt(v,1)}%</b></div>`).join('')}</div>
    <div class="hw-note">${c.period.replace('-Q','년 ')}분기 말 · 국내총생산 대비 · 시장가치 기준, 시계열 단절 보정. 가계는 가계에 봉사하는 비영리단체를 포함합니다.</div>
  </div>
  <div class="hw-section">
    <div class="hw-line"><h3>미 국채 차환 시나리오</h3>${link('https://debt.databrew.co.kr/','DEBT워치')}</div>
    <p class="hw-note">연간 이자 비용의 변화 · 억 달러</p>
    <div class="hw-levels">${r.bn.map((v,j)=>`<div><small>${pc(r.rate+j-1)}${j===1?' 기준':''}</small><b>${amount(v)}</b></div>`).join('')}</div>
    <p class="hw-note">${r.asOf} 기준 12개월 안에 만기가 돌아오는 금리 비교 가능 원금을 전부 10년물로 다시 발행한다고 가정했습니다. ${r.curve} 수익률과 ±1%p 조건을 비교한 추정치입니다. 실제 차환액은 만기표만으로 알 수 없습니다.</p>
  </div>`;
  const get=s=>root.querySelector(s);
  const selector=get('.hw-country'), svg=get('.hw-plot svg'), ring=get('.hw-ring');
  get('.hw-period').value=compare;
  get('.hw-period').addEventListener('change',()=>{
    draw(root,x,label);
    get('.hw-period').focus({preventScroll:true});
  });
  if(window.HawksLand){
    const image=window.HawksLand.cloneNode(false);
    image.alt='';
    get('.hw-plot').prepend(image);
  }
  function pick(k){
    const [u,v]=place(k), d=delta(k);
    selector.value=k;
    ring.setAttribute('cx',u);
    ring.setAttribute('cy',v);
    get('.hw-output').innerHTML=`<b>${pc(rates[k].rate)}</b><span class="${tone(d)}">${signed(d,d%1?1:0)}bp</span><span>${rates[k].date} · ${provenance(k)}</span>`;
  }
  selector.addEventListener('change',()=>pick(selector.value));
  svg.addEventListener('click',e=>{
    const b=svg.getBoundingClientRect();
    const x=(e.clientX-b.left)*360/b.width, y=(e.clientY-b.top)*153/b.height;
    const dist=k=>Math.hypot(place(k)[0]-x,place(k)[1]-y);
    const nearest=Object.keys(centers).sort((a,b)=>dist(a)-dist(b))[0];
    if(dist(nearest)<10)pick(nearest);
  });
  pick(picked);
}

async function render(container){
  const root=document.createElement('div');
  root.className='hw-live';
  container.replaceChildren(root);
  const canRead=/^https?:$/.test(location.protocol);
  draw(root,base,canRead?'갱신 자료 확인 중 · 원본':'로컬 재생 · 원본');
  if(!canRead)return;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),5000);
  try{
    const request=async file=>{
      const response=await fetch('live/'+file+'.json',{cache:'no-store',credentials:'omit',signal:controller.signal});
      if(!response.ok)throw Error('No snapshot');
      const source=await response.text();
      if(source.length>60000)throw Error('Over limit');
      const result=JSON.parse(source);
      if(!valid(result))throw Error('Invalid snapshot');
      return result;
    };
    let x,label=null;
    try{x=await request('snapshot');}
    catch{ x=await request('previous');label='갱신 자료 확인 실패 · 직전 검증본'; }
    if(container.contains(root))draw(root,x,label);
  }catch{
    if(container.contains(root))root.querySelector('[role="status"]').textContent='갱신 자료 확인 실패 · 원본 '+base.checked;
  }finally{ clearTimeout(timeout); }
}
window.HawksLive={render};
})();

