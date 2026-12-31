/* BREWMENTARY. Local, dependency-free drill-downs. All financial inputs stay in JS memory. */
(() => {
  'use strict';
  const won = x => Math.round(x).toLocaleString('ko-KR')+'원';
  const num = (x, digits=2) => x==null || !Number.isFinite(+x) ? '—' : (+x).toLocaleString('ko-KR',{maximumFractionDigits:digits});
  const sign = (x, digits=2) => (x>0?'+':'')+num(x,digits);
  const date = s => String(s || '—').replaceAll('-','.');
  const pct = x => x==null?'—':num(x,3)+'%';
  const paint = n => n>0?'hot':n<0?'cold':'';
  const escape = s => String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  const link = (url,text) => /^https:\/\//.test(url)?`<a href="${escape(url)}" rel="noreferrer noopener" target="_blank">${escape(text)}<span aria-hidden="true"> ↗</span></a>`:'';
  const refs = {
    bis:'https://data.bis.org/topics/CBPOL', total:'https://data.bis.org/topics/TOTAL_CREDIT', dsr:'https://data.bis.org/topics/DSR',
    tw:'https://www.cbc.gov.tw/en/lp-695-2.html', hu:'https://www.mnb.hu/en/Jegybanki_alapkamat_alakulasa?datefrom=2025.+01.+01.&datetill=2026.+12.+31.&order=0',
    rba:'https://www.rba.gov.au/statistics/cash-rate/', ecb:'https://www.ecb.europa.eu/press/pr/date/2026/html/ecb.mp261217~97b834c192.en.html',
    india:'https://rbi.org.in/scripts/NotificationUser.aspx?Id=13775&Mode=0', gdp:'https://data.worldbank.org/indicator/NY.GDP.MKTP.CD',
    stars:'https://www.newyorkfed.org/research/policy/rstar', sep:'https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20261209.htm',
    minutes:'https://www.federalreserve.gov/monetarypolicy/fomcminutes20261209.htm', fomc:'https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm',
    cme:'https://www.cmegroup.com/articles/2023/understanding-the-cme-group-fedwatch-tool-methodology.html',
    settle:'https://www.cmegroup.com/markets/interest-rates/stirs/30-day-federal-fund/settlements',
    sep09:'https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20260916.htm',
    ap:'https://apnews.com/article/0251181728131a5f5d53b2f2fbecf9ad',
    spill:'https://www.bis.org/speeches/20231121-global-linkages-supply-spillovers-and-common-challenge',
    fsr:'https://www.bok.or.kr/portal/bbs/P0000593/view.do?menuNo=200769&nttId=11068040',
    ecos:'https://ecos.bok.or.kr/', meetings:'https://www.bok.or.kr/portal/singl/crncyPolicyDrcMtg/listYear.do?mtgSe=A&menuNo=200755&pYear=2026',
    report:'https://www.bok.or.kr/fileSrc/portal/bde596c45643494c8fe83fd493680a12/13/53c7351628e04036b1acaa92cd1a3f8c.pdf#page=45',
    watch:'https://bok.databrew.co.kr/', debt:'https://debt.databrew.co.kr/report'
  };
  const foot = (...pairs) => `<div class="hl-links">${pairs.map(([key,text])=>link(refs[key]||key,text)).filter(Boolean).join('')}</div>`;
  const note = s => '<p class="hl-note">'+s+'</p>';
  const head = (tag,title) => `<div class="hl-kicker">${tag}</div><h3>${title}</h3>`;
  const details = (title,body,open=false) => `<details${open?' open':''}><summary>${title}</summary>${body}</details>`;
  const table = (columns,rows) => `<div class="hl-scroll" role="region" aria-label="${escape(columns[0])} 표" tabindex="0"><table><thead><tr>${columns.map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map((t,j)=>j?'<td>'+t+'</td>':'<th scope="row">'+t+'</th>').join('')+'</tr>').join('')}</tbody></table></div>`;
  const options = (list,selected) => list.map(([k,t])=>`<option value="${escape(k)}"${String(k)===String(selected)?' selected':''}>${escape(t)}</option>`).join('');
  const select = (id,label,list,value) => `<label class="hl-field"><span>${label}</span><select data-el="${id}">${options(list,value)}</select></label>`;
  const range = (id,label,value,min,max,step=1) => `<label class="hl-range"><span>${label}</span><b data-el="${id}-value"></b><input type="range" data-el="${id}" min="${min}" max="${max}" value="${value}" step="${step}"></label>`;
  const choice = (id,label,list,value) => `<div class="hl-choice" data-el="${id}" role="group" aria-label="${label}">${list.map(([k,t])=>`<button type="button" data-value="${escape(k)}" aria-pressed="${String(k)===String(value)}">${escape(t)}</button>`).join('')}</div>`;
  const choose = (el,callback) => {
    for (const b of el.querySelectorAll('button')) b.onclick=()=>{
      for(const sib of el.querySelectorAll('button'))sib.setAttribute('aria-pressed',String(b===sib));
      callback(b.dataset.value);
    };
  };
  const value = (title,amount,subtitle,klass='') => `<div class="hl-lead"><span>${title}</span><strong class="${klass}">${amount}</strong><span>${subtitle}</span></div>`;
  const field = (root,id) => root.querySelector('[data-el="'+id+'"]');
  const display = (root,id,t) => {
    field(root,id+'-value').textContent=t;
    field(root,id).setAttribute('aria-valuetext',t);
  };
  const signal = () => document.dispatchEvent(new Event('scenario'));
  const text = (root,id,s) => { field(root,id).innerHTML=s; };
  const avg = a => a.reduce((x,y)=>x+y,0)/a.length;
  const unitName = (d,c) => d.countries.find(x=>x.area===c)?.ko||c;
  function trend(root,series,legend,format=pct,stepped=false,startIndex,onProbe) {
    const n=series.length;
    const points=series.map(row=>row[1]).filter(x=>x!=null&&Number.isFinite(x));
    if(!points.length){ root.innerHTML=note('이 기간에 공개된 관측값이 없습니다.');return; }
    const floor=Math.min(...points,0), ceil=Math.max(...points,0), scale=ceil-floor||1;
    const x=i=>5+(n>1?590*i/(n-1):295);
    const y=v=>8+123*(ceil-v)/scale;
    let path='',move=true;
    series.forEach(([,v],i)=>{
      if(v==null){move=true;return;}
      path+=move?'M'+x(i)+' '+y(v):stepped?'H'+x(i)+' V'+y(v):'L'+x(i)+' '+y(v);
      move=false;
    });
    let selected=startIndex??n-1;
    root.innerHTML=`<div class="hl-probe"><b>${legend}</b><output aria-live="off"></output></div>
      <div class="hl-trend"><svg viewBox="0 0 600 140" preserveAspectRatio="none" aria-hidden="true">
      <path d="M5 ${y(0)}H595" class="hl-hair"/><path d="${path}" class="hl-line"/><line y1="3" y2="138" class="hl-scan"/><circle r="4.5"/></svg></div>
      <div class="hl-axis"><span>${date(series[0][0])}</span><span>${date(series[n-1][0])}</span></div>
      <input type="range" class="hl-scrub" aria-label="${escape(legend)} 관측 시점" min="0" max="${n-1}" value="${selected}">`;
    const input=root.querySelector('input'), dot=root.querySelector('circle'), cursor=root.querySelector('line'), svg=root.querySelector('svg');
    function update(i) {
      selected=Math.min(n-1,Math.max(0,i));
      const [t,v]=series[selected],label=date(t)+'　'+(v==null?'관측 없음':format(v));
      root.querySelector('output').textContent=label;
      input.setAttribute('aria-valuetext',label);
      input.value=selected;
      cursor.setAttribute('x1',x(selected));cursor.setAttribute('x2',x(selected));
      dot.setAttribute('cx',x(selected));dot.setAttribute('cy',v!=null?y(v):0);
      dot.style.display=v==null?'none':'';
      if(onProbe)onProbe(selected);
    }
    input.oninput=()=>update(+input.value);
    function locate(e) {
      const box=svg.getBoundingClientRect();
      update(Math.round(((e.clientX-box.left)/box.width*600-5)/590*(n-1)));
    }
    svg.onpointerdown=e=>{if(e.pointerId!==undefined)svg.setPointerCapture(e.pointerId);locate(e);};
    svg.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons) locate(e);};
    update(selected);
  }

  // The loan calculation mirrors debt/loans.py, without rounding monthly cash flows.
  const initial = {principal:400000000,rate:4,term:360,method:'bullet',floating:true,shockPP:1,months:12,reset:6,wait:0};
  const loanCache=new WeakMap(),aggCache=new WeakMap();
  function calculateLoan(a) {
    const {principal,rate,term,method,floating,shockPP,months,reset,wait}=a;
    if(![principal,rate,term,shockPP,months,reset,wait].every(Number.isFinite)||!(principal>0&&term>=1&&term<=1200&&months>=0&&months<=term&&wait>=0&&wait<reset&&rate>=0&&rate+shockPP>=0)||
       ![term,months,reset,wait].every(Number.isInteger)||!['bullet','equal_principal','annuity'].includes(method))throw new RangeError('대출 조건을 확인해 주세요.');
    const balances=[principal,principal];
    let coupon=rate,totalExtra=0,withinExtra=0,affected=0;
    const rows=[];
    for(let m=0;m<term;m++) {
      if(floating&&m>=wait&&(m-wait)%reset===0)coupon=rate+(m<months?shockPP:0);
      if(coupon!==rate)affected++;
      const [b,s]=balances.map((balance,i)=>{
        const left=term-m,r=(i?coupon:rate)/1200;
        const interest=balance*r;
        let amort=0;
        if(left===1)amort=balance;
        else if(method==='equal_principal')amort=principal/term;
        else if(method==='annuity')amort=r?balance*r / -Math.expm1(-left*Math.log1p(r))-interest:balance/left;
        balances[i]-=amort;
        return {interest,payment:amort+interest};
      });
      totalExtra+=s.interest-b.interest;
      if(m<months)withinExtra=totalExtra;
      rows.push({month:m+1,rate:coupon,extra:s.payment-b.payment,base:b.payment,payment:s.payment,interest:s.interest,cumulative:totalExtra});
    }
    return {...a,firstPayment:rows[0].payment,firstExtra:rows[0].extra,totalExtra,withinExtra,affected,rows};
  }
  function loan(state) {
    const ref=state.loanInputs||initial;
    if(loanCache.get(state)?.ref!==ref)loanCache.set(state,{ref,result:calculateLoan({...initial,...ref})});
    return loanCache.get(state).result;
  }
  const defaults=(data)=>({pass:100,months:12,reset:1,custom:false,
    hh:data.bokReport.FSR_note9_variable_rate_share_pct.household['2026-06'],
    co:data.bokReport.FSR_note9_variable_rate_share_pct.business['2026-06']});
  function aggregate(state,data) {
    const ref=state.aggInputs,bp=state.krBP??25;
    const prev=aggCache.get(state);
    if(prev&&prev.bp===bp&&prev.ref===ref&&prev.data===data)return prev.result;
    const a={...defaults(data),...ref};
    const {pass,months,reset,hh,co,custom}=a;
    // Uniform cohorts reprice at months 1...reset. Each cohort samples the coupon until its next repricing.
    const exposure=avg(Array.from({length:reset},(_,i)=>Math.max(0,months-i)));
    const k=bp/25*(pass/100)*exposure/12;
    const base=data.bokReport.BOK_nov_p38_annual_interest_estimate;
    const household=(custom?1891*(hh/100)*.0025:base.household.delta_25bp_tn)*k;
    const business=(custom?2000*(co/100)*.0025:base.business.delta_25bp_tn)*k;
    const total=custom?household+business:base.total.delta_25bp_tn*k;
    const result={bp,...a,household,business,total,exposure};
    aggCache.set(state,{bp,ref,data,result});
    return result;
  }

  function world(el,d,state,code) {
    const sorted=[...d.countries].sort((a,b)=>a.ko.localeCompare(b.ko,'ko'));
    const c0=d.countries.find(x=>x.area===code)?.area||state.area||'KR';
    el.innerHTML=head('01　/　POLICY RATES','어느 나라에서 움직였나')+
      select('area','통화권',sorted.map(x=>[x.area,x.ko]),c0)+
      '<div data-el="story"></div><div data-el="area-chart"></div><div data-el="events"></div>'+
      '<hr>'+head('GLOBAL HAWKISH INDEX','인상과 인하의 폭은 얼마나 넓었나')+
      '<div class="hl-grid">'+select('sample','비교 대상',[['fixed_2006','고정 표본'],['changing','관측 가능한 표본']],'fixed_2006')+
      select('weight','가중치',[['equal','동일 가중'],['gdp2024','2024년 GDP 가중']],'equal')+'</div><div data-el="ghi-chart"></div>'+
      note('3개월 전 월말보다 금리가 높은 통화권의 비중에서 낮은 통화권의 비중을 뺐다. 범위는 −100~+100이다. GDP는 세계은행의 2024년 달러 기준이다. 대만은 지수에 포함하지 않았다.')+
      foot(['bis','BIS 정책금리'],['tw','대만 재할인율'],['gdp','세계은행 GDP']);
    const area=field(el,'area');
    function refresh() {
      const r=d.countries.find(x=>x.area===area.value);
      state.area=r.area;
      const all=d.moves.filter(x=>x.area===r.area);
      const source=({TW:'tw',HU:'hu',XM:'ecb',IN:'india',AU:'rba',KR:'meetings',US:'fomc'})[r.area];
      const background={
        KR:'11월 금융통화위원회는 물가가 목표를 웃돌 가능성, 성장세 확대와 금융불균형 위험을 함께 짚었다.',
        US:'표시값은 연준 목표 범위의 중간값이다. 12월 결정은 9일 발표돼 10일부터 적용됐다.',
        XM:'유로존은 단일 통화권이다. 예금금리를 쓰며, 12월의 결정은 17일 발표돼 23일부터 적용됐다.',
        CN:'BIS가 중국 대표 계열로 채택한 1년 만기 대출우대금리(LPR)다.',
        TW:'BIS 표본 밖에 있는 대만은 중앙은행 재할인율 변경표로 보충했다.',
        HU:'6월 25일 BIS 계열의 일시 반등은 현지 중앙은행 변경 이력에 없어 제외했다.',
        HK:'미국 달러 연동 환율 제도에 따라 기준금리가 움직일 수 있다.',
        PH:'연중 인하와 인상이 모두 있었다. 한 방향만 센 횟수와 연간 순변동을 구분해 보자.',
        AU:'호주 중앙은행이 공표하는 현금금리 목표 이력을 사용했다.',
        IN:'BIS가 마지막으로 관측한 10월 이후 12월 4일의 금리 인상을 인도 중앙은행 발표로 보완했다.'
      }[r.area];
      text(el,'story',value(date(r.last_date)+' 확인',pct(r.last_pct),'전년 말 '+pct(r.base_pct)+'　·　연중 순변동 '+sign(r.net_bp)+'bp',paint(r.net_bp))+
        note('인상 '+r.hikes+'회 · '+num(r.up_bp)+'bp　/　인하 '+r.cuts+'회 · '+num(Math.abs(r.down_bp))+'bp'));
      const hist=r.history||[];
      const present=hist.filter(row=>row[1]!=null);
      if(present.length>1)trend(field(el,'area-chart'),hist,'월말 정책금리',pct,true,hist.findLastIndex(x=>x[1]!=null));
      else text(el,'area-chart',note('연속된 월말 금리 이력이 없어 추세선은 생략했다.'));
      text(el,'events',(background?'<p>'+background+'</p>':'')+
        (all.length?details('2026년 변경 이력 · '+all.length+'회',table(['시행·관측일','변경 전','변경 후','변동폭'],all.map(x=>[date(x.effective),pct(x.before),pct(x.after),sign(x.change_bp)+'bp']))):'')+
        note('최근 수치는 마지막 관측 또는 확인 시점이다. 월말 추세선과 기준일이 다를 수 있다. 기준금리 수단이 바뀐 과거 계열은 그대로 이어 표시했다. 100bp는 1%포인트다.')+
        (source?foot([source,'중앙은행 원문']):''));
    }
    area.onchange=refresh;refresh();
    function showGhi() {
      const subset=d.ghi.filter(x=>x.universe===field(el,'sample').value);
      const metric=field(el,'weight').value;
      trend(field(el,'ghi-chart'),subset.map(x=>[x.month,x[metric]]),'매파 지수',v=>sign(v,1));
    }
    field(el,'sample').onchange=field(el,'weight').onchange=showGhi;showGhi();
  }

  const economy = [
    ['세계화와 무역 장벽','생산망이 연결되면 해외의 남는 생산능력이 국내 물가 압력을 누그러뜨린다. 반대로 다른 나라의 생산 차질이 수입 부품을 통해 빠르게 번지기도 한다.',[['https://www.bis.org/publications/working-paper-602-globalisation-inflation-growing-importance-global-value-chains','BIS 국제 생산망 연구']]],
    ['중국의 노동력과 고령화','중국산 제품과의 경쟁은 과거 미국 일부 품목의 가격을 낮췄다. 생산연령 인구의 비중이 줄면 물가 압력이 커질 수 있지만 은퇴를 준비하는 저축은 실질 중립금리를 낮출 수 있다.',[['https://www.federalreserve.gov/econres/feds/what-are-the-price-effects-of-trade-evidence-from-the-us-and-implications-for-quantitative-trade-models.htm','연준 무역·가격 연구'],['https://www.bis.org/publications/working-paper-722-enduring-link-between-demography-and-inflation','BIS 인구구조 연구'],['https://www.imf.org/en/blogs/articles/2023/04/10/interest-rates-likely-to-return-towards-pre-pandemic-levels-when-inflation-is-tamed','IMF 실질 중립금리']]],
    ['공급망 효율과 경제안보','조달처를 분산하면 평소에는 원가가 높아질 수 있다. 대체하기 힘든 부품의 공급이 한곳에서 끊겼을 때는 손실을 줄인다. 한 번의 가격 상승과 지속적인 인플레이션을 구분해야 한다.',[['https://www.imf.org/en/Publications/WP/Issues/2025/05/23/Supply-Chain-Diversification-and-Resilience-567065','IMF 조달처 다변화'],['https://www.ecb.europa.eu/press/economic-bulletin/articles/2025/html/ecb.ebart202505_01~c93c71e372.en.html','ECB 핵심 투입재']]],
    ['지정학적 충격과 에너지','에너지 공급이 막히면 수입국의 연료비와 생산비가 오른다. 한편 실질소득이 줄면 소비도 약해진다. 임금과 기대인플레이션으로 얼마나 번지는지에 따라 정책 대응이 달라진다.',[['https://www.ecb.europa.eu/press/key/date/2026/html/ecb.sp260513~5b14c78806.en.html','ECB 에너지 공급 충격']]],
    ['AI와 전력 인프라','데이터센터가 몰린 지역에서는 전력 수요가 빠르게 늘어난다. 시간이 지나 생산성이 오르면 비용이 낮아질 수 있다. 과거 기술 혁신 때는 기간 프리미엄이 떨어져 장기금리가 하락한 모형 결과도 있다.',[['https://www.iea.org/reports/energy-and-ai/executive-summary','IEA 전력 수요'],['https://www.federalreserve.gov/monetarypolicy/files/fomcminutes20260617.pdf#page=8','연준 6월 의사록'],['https://www.federalreserve.gov/econres/notes/feds-notes/when-productivity-booms-do-interest-rates-rise-20261120.html','연준 생산성 연구']]],
    ['재정적자와 국채 공급','재정지출은 민간 수요를 지지할 수 있다. 적자 확대 전망과 국채 발행 증가는 장기금리를 밀어 올릴 수 있다. 같은 발행량도 어떤 투자자가 얼마만큼 사들이는지에 따라 효과가 달라진다.',[['https://www.imf.org/en/Blogs/Articles/2023/04/03/fiscal-policy-can-help-tame-inflation-and-protect-the-most-vulnerable','IMF 재정지출과 물가'],['https://www.federalreserve.gov/pubs/feds/2003/200312/200312abs.html','연준 재정적자 연구'],['https://www.federalreserve.gov/econres/ifdp/estimating-yield-impacts-of-treasury-demand-and-supply-changes.htm','연준 국채 수급 연구']]]
  ];
  const transmission = [
    ['서비스 물가가 늦게 식는 이유','서비스업은 인건비가 차지하는 비중이 높다. 유럽중앙은행은 임금 상승세가 이어지면서 2024년 유로 지역의 서비스 물가상승률도 더디게 낮아졌다고 분석했다. 한국에 같은 속도를 적용할 수는 없다.',[['https://www.ecb.europa.eu/pub/pdf/annrep/ecb.ar2024~8402d8191f.en.pdf#page=20','ECB 연차보고서']]],
    ['고정금리와 재산정일','고정 기간이 길면 대출 이자는 천천히 바뀐다. 차환을 앞둔 가계는 실제 납입액이 오르기 전에 지출을 줄이기도 한다.',[['https://www.imf.org/-/media/files/publications/weo/2024/april/english/ch2.pdf','IMF 주택과 통화정책'],['https://www.bankofengland.co.uk/quarterly-bulletin/2024/2024/about-a-rate-of-general-interest-how-monetary-policy-transmits','영란은행 기대와 소비']]],
    ['장기 차입과 회사채 만기','낮은 금리로 장기 회사채를 발행한 기업은 차환 시기가 돼야 새 금리의 영향을 본격적으로 받는다. 변동금리로 운영자금을 빌린 기업의 자금 사정은 더 빨리 달라질 수 있다.',[['https://www.federalreserve.gov/econres/notes/feds-notes/monetary-policy-tightening-and-debt-servicing-costs-of-nonfinancial-companies-20231201.html','연준 기업부채 연구']]],
    ['상환액과 소비','한국의 금리 인하기에 변동금리 주택담보대출 차주는 이자가 줄자 소비를 늘렸다. 빚이 많은 차주는 원금을 갚는 쪽으로 더 많이 움직였다. 금리 인상 때의 소비 감소 폭은 이 결과만으로 알 수 없다.',[['https://www.bok.or.kr/portal/bbs/P0002456/view.do?depth=201670&menuNo=201670&nttId=10053025&oldMenuNo=201150&programType=newsData&relate=Y','한은 국내 차주 연구'],['https://www.bok.or.kr/portal/main/contents.do?menuNo=200289','한은 통화정책 경로'],['https://www.bankofengland.co.uk/working-paper/2026/how-do-interest-rates-affect-consumption-household-debt-and-the-role-of-asset-prices','영란은행 가계 연구']]],
    ['부채의 두 방향','빚이 많은 곳은 같은 인상에도 상환 부담이 커져 수요가 빠르게 식을 수 있다. 반대로 금리를 내리면 담보가치와 새 대출이 함께 늘 수 있어 완화에 신중해진다. 어느 쪽이 긴축 기간을 결정할지는 단정하기 어렵다.',[['https://www.bis.org/publications/qr-201712/there-debt-service-channel-monetary-transmission','BIS 원리금 상환 경로'],['https://www.imf.org/-/media/files/publications/weo/2024/april/english/ch2.pdf','IMF 국가 비교']]]
  ];
  const articles=items=>items.map(([title,body,links])=>details(title,'<p>'+body+'</p>'+foot(...links))).join('');
  function us(el,d) {
    const plots=[
      ['GS10','10년 만기 미 국채금리','시장 참가자가 예상하는 미래 단기금리와 장기 채권 보유 위험의 보상인 기간 프리미엄이 함께 반영된다.'],
      ['FEDFUNDS','실효 연방기금금리','은행 등 금융기관 간 초단기 자금 거래에서 형성된 실효금리의 월평균이다. 연준 목표 범위 중간값과 다를 수 있다.'],
      ['CPI_yoy','소비자물가 상승률','미국의 계절조정 전 소비자물가지수(CPI)를 1년 전 같은 달과 비교했다.'],
      ['HLW','실질 중립금리 추정 · HLW','뉴욕 연은의 홀스턴·라우바흐·윌리엄스 모형이 분기 단위로 추정한다.'],
      ['LW','실질 중립금리 추정 · LW','미국의 성장과 물가 흐름 등을 이용한 라우바흐·윌리엄스 모형의 분기 추정치다.']
    ];
    el.innerHTML=head('02　/　THE COST OF MONEY','금리의 산맥을 따라가면')+
        select('series','미국 장기 시계열',plots,'GS10')+'<div data-el="plot"></div><div data-el="read"></div>'+
        details('중립금리는 어떻게 읽나','<p>물가가 안정되고 경제가 잠재 수준에서 움직일 때의 실질 단기금리다. 직접 관측할 수 없어 모형마다 값이 달라진다. 두 추정치의 차이는 신뢰구간이 아니다.</p>'+
        note('분기별 단측 추정치를 사용했다. 최신 통계로 다시 계산한 값이므로 당시 실시간 전망과 다를 수 있다. 실질 단기금리는 모형의 명목금리에서 기대 인플레이션을 뺐다.'))+
        foot(['https://fred.stlouisfed.org/series/GS10','미 국채'],['https://fred.stlouisfed.org/series/FEDFUNDS','실효금리'],['https://fred.stlouisfed.org/series/CPIAUCNS','미국 물가'],['stars','뉴욕 연은 r*'])+
        '<hr>'+head('SIX FORCES','저금리 시대는 끝났을까')+
        note('물가와 금리를 움직이는 여섯 가지 힘은 때로 서로 반대 방향으로 작용한다.')+articles(economy);
    const selectEl=field(el,'series');
    function update() {
      const [k,title,description]=plots.find(x=>x[0]===selectEl.value);
      const isRstar=k==='HLW'||k==='LW';
      const list=isRstar?d.star.filter(x=>x.area==='US'&&x.model===k).map(x=>[x.quarter_start.slice(0,7),x.rstar]):d.us.map(x=>[x.month,x[k]]);
      const valid=list.filter(x=>x[1]!=null).sort((x,y)=>x[1]-y[1]);
      const lowest=valid[0],highest=valid.at(-1);
      trend(field(el,'plot'),list,title,v=>num(v,2)+'%');
      text(el,'read','<p>'+description+'</p>'+note((isRstar?'분기 시작월':'월별')+' 기준 · 최저 '+date(lowest[0])+' '+num(lowest[1])+'%　/　최고 '+date(highest[0])+' '+num(highest[1])+'%'));
    }
    selectEl.onchange=update;update();
  }

  const dotRows=(distribution,unit,baseline) => '<div class="hl-dots">'+distribution.map(([v,count])=>
    `<div><span>${pct(+v)}</span><span class="${paint(+v-baseline)}" aria-hidden="true">${'<i></i>'.repeat(count)}</span><b>${count}${unit}</b></div>`).join('')+'</div>';
  function fed(el,d,state) {
    const mid=d.fed.policy.midpoint_pct;
    const groups=[...new Set(d.dots.map(x=>String(x.horizon)))];
    const market=window.EXTRA.market;
    const jan=market.recalculated;
    el.innerHTML=head('03　/　THE FED','2027년, 어떤 경로를 걷게 될까')+
      note('미국의 현 목표 범위 '+d.fed.policy.target_pct.map(x=>x.toFixed(2)).join('~')+'%에서 한 차례에 0.25%포인트씩 바뀐다고 가정한다.')+
      choice('steps','2027년 정책금리 경로',[[-1,'1회 인하'],[0,'동결'],[1,'1회 인상'],[2,'2회 인상'],[3,'3회 인상']],state.fedSteps??2)+
      '<div data-el="result" aria-live="polite"></div>'+
      details('달러와 원화, 한국 채권에는 어떤 영향이 있을까',
        '<p>시장이 예상한 것보다 강한 긴축은 달러 강세, 원화 약세와 미국 단기금리 상승 압력으로 이어질 수 있다. 미국 장기금리가 오르면 한국 장기금리에도 상승 압력이 생긴다. 경기 둔화 기대는 장기금리를 오히려 낮출 수 있다.</p>'+
        '<p>한국은행이 분석한 2000년 이후 미국 장기금리 상승기 11번 중 두 나라가 함께 긴축한 시기에는 미국 10년물 금리가 100bp 오를 때 한국 10년물 금리가 평균 72bp 올랐다.</p>'+
        note('장기금리의 과거 동행 정도다. 연준 정책금리 변동 폭에 이 비율을 곱해 원화나 한국 금리를 예측할 수 없다.')+
        foot(['fsr','한은 금융안정보고서 · 참고 2'],['spill','BIS 달러 파급 경로']))+
      '<hr>'+head('DOT PLOT','연준 참여자들이 본 적정금리')+
      select('horizon','2026년 12월 전망',groups.map(x=>[x,x==='Longer run'?'장기':x+'년 말']),'2027')+'<div data-el="dots"></div>'+
      details('석 달 사이에 높아진 2027년 말 전망',
        table(['목표 범위 중간값','9월 전망','12월 전망'],[['4.875%','0명','8명'],['4.625%','0명','9명'],['4.375%','8명','0명'],['4.125%','6명','0명'],['3.625%','3명','1명'],['3.125%','1명','0명']])+
        note('9월 분포에서 가장 높은 점은 4.375%였다. 12월에는 18명 중 17명이 그보다 높은 수준을 적절하다고 봤다. 12월 중앙값은 4.625%다. 연준 요약표는 소수점 첫째 자리로 반올림해 4.6%로 표시한다.')+
        foot(['sep09','9월 전망'],['sep','12월 전망']))+
      note('점 한 개는 참여자 한 명의 익명 판단이다. 현재 중간값보다 높으면 붉은색, 낮으면 파란색이다. 점의 개수로 인상 확률을 계산하지 않는다.')+
      '<hr>'+head('MARKET PRICING','시장이 가격에 반영한 첫 회의')+
      value(date(market.meeting)+' · 25bp 인상 추정','약 '+num(jan.hike_25bp_pct,0)+'%',date(market.trade_date_us)+' 미국 거래일 · CME 선물 정산가')+
      '<p>동결과 25bp 인상 두 경우만 가정한 1월 회의의 추정 확률이다. 연중 한 차례라도, 또는 두 차례 올릴 확률은 여기서 알 수 없다.</p>'+
      details('1월물과 2월물로 계산하는 법',
        note('선물 가격을 100에서 빼면 그달의 내재 평균 실효금리가 된다. 2월에는 회의가 없어 2월물 금리를 1월 회의 직후 수준으로 가정한다.')+
        table(['선물','정산가','내재 금리'],[['2027년 1월물','95.8350','4.165%'],['2월물','95.6500','4.350%']])+
        '<p>1월 회의 전 금리는 (31 × 4.165 − 4 × 4.350) ÷ 27로 계산한 '+num(jan.implied_start_effr_pct,5)+'%다. 1월 28일부터 나흘간 적용될 금리와의 차이 '+num(jan.implied_change_bp)+'bp를 25bp로 나누면 '+num(jan.hike_25bp_pct)+'%다.</p>'+
        note('출발점을 직전 실효금리 4.14%로 고정하면 '+pct(jan.alternate_hike_pct_fixing_start_at_observed_effr)+'다. 위험 프리미엄은 조정하지 않았다. AP의 12월 30일 CME 인용치 85%와 대조했다. 실시간 시세와는 차이가 날 수 있다.'))+
      foot(['sep','점도표 원문'],['minutes','의사록'],['settle','CME 정산표'],['cme','선물 계산법'],['ap','AP 보도']);
    function update(v) {
      const after=d.fed.policy.target_pct.map(x=>(x+v*.25).toFixed(2)).join('~')+'%';
      const difference=v*25-d.fed.sep_2027_median_net_change_bp;
      const desc=difference===0?'12월 점도표의 2027년 말 중앙값과 같다.':'12월 점도표의 2027년 말 중앙값보다 '+num(Math.abs(difference))+'bp '+(difference>0?'높다.':'낮다.');
      const levels=Array.from({length:Math.max(1,Math.abs(v))+1},(_,i)=>mid+Math.sign(v)*.25*i);
      text(el,'result',value('선택한 경로의 연말 목표 범위',after,'현재 대비 '+sign(v*25)+'bp',paint(v))+
        '<div class="hl-path">'+levels.map(x=>'<span>'+pct(x)+'</span>').join('<i>→</i>')+'</div>'+note('목표 범위 중간값을 순서대로 표시했다. '+desc+' 금리 변화가 이미 가격에 반영됐다면 시장의 반응은 작을 수 있다.'));
    }
    choose(field(el,'steps'),v=>{state.fedSteps=+v;update(+v);signal();});
    update(state.fedSteps??2);
    const horizon=field(el,'horizon');
    function draw() {
      const dots=d.dots.filter(x=>String(x.horizon)===horizon.value).map(x=>[x.midpoint_pct,x.participant_count]);
      text(el,'dots',dotRows(dots,'명',mid));
    }
    horizon.onchange=draw;draw();
  }

  function bok(el,d,state) {
    const all=d.bok,latest=all.at(-1);
    const tags=['인상','인하','물가','성장','환율','금융안정','가계대출','가계부채','반도체','불확실성'];
    const docs=[['minutes','의사록 위원별 의견'],['press','총재 모두발언'],['statement','결정문 본문']];
    el.innerHTML=head('04　/　BOK WATCH','당신이 금통위원이라면')+
      note('마지막 결정 금리 '+pct(latest.rate_after_pct)+'에서 다음 회의의 선택을 가정한다. 선택값은 부채 실험에 이어진다.')+
      choice('vote','기준금리 결정',[[-25,'0.25%p 인하'],[0,'동결'],[25,'0.25%p 인상']],state.krBP??25)+
      '<div data-el="ballot" aria-live="polite"></div>'+
      '<hr>'+head('MONETARY POLICY BOARD','표결과 전망은 어떻게 바뀌었나')+
      select('meeting','2026년 회의 이력',[...all].reverse().map(x=>[x.date,date(x.date)+'　'+(x.change_bp?'인상':'동결')]),latest.date)+
      '<div data-el="meeting-body"></div>'+
      '<hr>'+head('TEXT ANALYSIS','한은이 주목한 단어들')+
      select('document','비교할 원문',docs,'minutes')+'<div data-el="words"></div>'+
      note('공백과 독립된 쪽번호를 빼고 문서별 1천 자당 등장 횟수를 구한 뒤 반기별 네 건의 평균을 냈다. ‘인상’은 국내 기준금리 외에 해외 금리나 임금도 가리킨다. 단어 수만으로 위원의 성향을 판정할 수 없다.')+
      foot(['watch','BOK워치'],['meetings','한은 회의 자료']);
    function update(bp) {
      const s=bp>0?'물가·수도권 주택가격의 오름세를 누르는 효과를 기대할 수 있다. 변동금리 차주의 상환 부담이 커질 수 있다.':
        bp<0?'재산정일이 지난 변동금리 차주의 이자 부담이 줄 수 있다. 가계대출이 다시 늘거나 수입물가 압력이 커질 위험도 있다.':
        '기존 인상의 효과를 살필 시간을 번다. 그사이 이전 금리 상승분이 대출 재산정을 통해 뒤늦게 반영될 수 있다.';
      text(el,'ballot',value('가상 결정 후 기준금리',pct(latest.rate_after_pct+bp/100),sign(bp)+'bp · 연준과는 독립적인 선택',paint(bp))+'<p>'+s+'</p>');
    }
    choose(field(el,'vote'),v=>{state.krBP=+v;state.aggInputs=undefined;update(+v);signal();});
    update(state.krBP??25);
    const meeting=field(el,'meeting');
    function inspect() {
      const row=all.find(x=>x.date===meeting.value);
      const people=d.members.filter(x=>x.date===row.date);
      const watch=(d.watch||[]).find(x=>x.date===row.date);
      const dissents=(watch?.vote?.dissent||[]).map(x=>escape(x.name)+' '+escape(x.view)).join(', ');
      const seats=Array.from({length:row.votes_for+row.votes_other},(_,i)=>'<i class="'+((i<row.votes_for)===(row.change_bp>0)?'hot':'')+'"></i>').join('');
      const dp=watch?.dotplot;
      const linkSet=watch?.links;
      text(el,'meeting-body',`<div class="hl-seats" aria-hidden="true">${seats}</div><p><strong>${pct(row.rate_before_pct)} → ${pct(row.rate_after_pct)}</strong>　${row.change_bp>0?'인상':'동결'} ${row.votes_for}표${row.votes_other?' · '+(row.change_bp>0?'동결':'인상')+' '+row.votes_other+'표':' · 만장일치'}</p>`+
        (dissents?note('소수의견　'+dissents):'')+
        note('출석　'+people.map(x=>escape(x.name)).join(' · '))+
        (dp?'<h4>6개월 후 조건부 전망</h4>'+dotRows(Object.entries(dp.dist),'개',row.rate_after_pct)+
          note('위원 한 명이 전망에 따라 세 점씩 제시한다. 총 '+dp.n+'점 중 당시 금리보다 높은 점은 '+dp.above+'개였다. 실제 표결과 구분한다.'):
          note('이 회의의 조건부 전망 분포는 현재 탐색 자료에 포함되지 않았다.'))+
        (row.watch_score!=null?note('BOK워치 어조 점수　'+row.watch_score.toFixed(3)+' · 결정문과 선별한 기자회견 인용 '+row.watch_quotes_n+'건에서 매파·비둘기파 표현의 가중치 차를 문장 수로 나눈 보조 지표다.'):'' )+
        foot([linkSet?.statement?.url||row.source,'결정문'],[linkSet?.press?.url,'기자회견'],[people[0]?.source,'의사록 · '+date(people[0]?.posted)]));
    }
    meeting.onchange=inspect;inspect();
    const doc=field(el,'document');
    function words() {
      const both=window.EXTRA.language.filter(x=>x.document===doc.value).sort((a,b)=>a.half-b.half);
      text(el,'words',table(['표현','상반기','하반기'],tags.map(key=>[key,...both.map(r=>r[key+'_1k'].toFixed(3))])));
    }
    doc.onchange=words;words();
  }

  function debt(el,d,state) {
    const a=aggregate(state,d);
    const annual=d.bokReport.BOK_nov_p38_annual_interest_estimate;
    const benchmark=d.debt.filter(x=>['2021-Q2','2026-Q2'].includes(x.period));
    const refi=d.refi;
    const delinquency=window.EXTRA.arrears;
    el.innerHTML=head('05　/　DEBT WATCH','가계와 기업에 남는 이자')+
      note('마지막 금통위 실험의 결과를 가져왔다. 여기서 금리 변동 폭을 조절해도 금통위 선택이 함께 바뀐다.')+
      '<div data-el="sum" aria-live="polite"></div>'+
      range('bp','기준금리 변동',a.bp,-25,25,25)+
      range('pass','대출금리 전가율',a.pass,0,100,5)+
      range('months','금리 변동 유지 기간',a.months,1,60)+
      select('reset','금리 재산정 주기',[[1,'매달'],[3,'3개월'],[6,'6개월'],[12,'12개월'],[24,'24개월']],a.reset)+
      '<h4>계산에 사용할 기준</h4>'+
      choice('basis','모형 선택',[[0,'한은 시산 기준'],[1,'변동 비중 직접 적용']],+a.custom)+
      '<div data-el="fractions">'+range('hh','가계 변동금리 대출 비중',a.hh,0,100,.1)+range('co','기업 변동금리 대출 비중',a.co,0,100,.1)+'</div>'+
      '<div data-el="method"></div>'+
      '<button type="button" class="hl-action" data-el="default">기본 가정으로 돌아가기</button>'+
      details('공식 시산과 이 실험의 차이',
        '<p>한국은행은 2026년 2분기 대출 잔액과 기준금리 연 3.00%를 가정했다. 25bp 인상에 따른 연간 추가 이자는 총 '+annual.total.delta_25bp_tn.toFixed(1)+'조원, 가계 '+num(annual.household.delta_25bp_tn)+'조원, 기업 '+num(annual.business.delta_25bp_tn)+'조원이다. 자영업자 '+num(annual.self_employed_subset.delta_25bp_tn)+'조원은 두 부문에 포함된다.</p>'+
        note('이 실험은 금리 재산정 시점을 주기에 걸쳐 매월 고르게 나눈다. 6개월 주기라면 첫 달에 6분의 1, 둘째 달에 6분의 2가 반영된다. 금리가 달라진 기간 안에 발생한 이자만 집계한다. 새 대출, 원금 상환, 기간 종료 후 남는 부담은 제외했다. 인하의 효과도 같은 비율로 가정했다.')+
        foot(['report','한은 11월 회의자료 Ⅱ-14']))+
      details('두 긴축기 직전의 부채 구조',table(['지표','2021년 2분기','2026년 2분기'],
       [['가계대출','loans_tn','조원'],['주택관련 대출','housing_tn','조원'],['주택관련 비중','housing_share_pct','%'],['가계 신용 / GDP','TC_H_pct','%'],['기업 신용 / GDP','TC_N_pct','%'],['정부 신용 / GDP','TC_G_pct','%'],['가계 원리금 / 소득','DSR_H_pct','%']].map(([label,k,u])=>[label,...benchmark.map(x=>num(x[k],1)+u)]).concat([['은행 가계 변동금리','73.3%','56.1%'],['은행 기업 변동금리','60.3%','68.6%']]))+
       note('예금은행 잔액 기준 변동금리 비중은 2026년 11월 가계 58.5%, 기업 75.2%가 됐다. 한은의 가계대출 통계와 위 시산의 대출 잔액은 집계 범위가 다르다. BIS 가계 신용은 가계봉사 비영리단체를 포함한다. 소득 대비 원리금은 가계 부문 추정치다.'))+
      details('누구에게 부담이 더 클까',
        table(['2026년 3분기','연체율'],[['은행 가계대출',delinquency.household_bank_arrears_pct],['비은행 가계대출',delinquency.household_nonbank_arrears_pct],['자영업자 전체',delinquency.self_employed_arrears_pct],['취약 자영업자',delinquency.self_employed_vulnerable_arrears_pct],['비취약 자영업자',delinquency.self_employed_nonvulnerable_arrears_pct]].map(([name,x])=>[name,pct(x)]))+
        note('금융기관과 차주 집단에 따라 연체율은 다르다. 이 차이만으로 금리 인상이 연체에 미친 영향을 가려낼 수 없다.'))+
      (refi?details('DEBT워치에서 미국 국채 차환도 비교하기',
        select('refi','기준 수익률 대비 변화',Object.keys(refi.grid).sort((a,b)=>a-b).map(k=>[k,sign(+k)+'bp']),'0')+
        '<div data-el="refi-output"></div>'+
        note(date(refi.as_of_date)+' 원금 · '+date(refi.curve_date)+' 수익률. 만기 도래 미국 국채를 10년물로 재발행하는 DEBT워치의 가정이다. 물가연동채와 변동금리채는 제외한다. 한국 대출과 별도로 계산한다.')):'')+
      foot(['debt','DEBT워치'],['fsr','금융안정보고서'],['dsr','BIS 상환 부담'])+
      '<hr>'+head('TRANSMISSION','이자와 소비의 시차')+articles(transmission);
    let custom=a.custom;
    function update(commit=true) {
      const p={custom};
      for(const k of ['bp','months','pass','reset','hh','co']) {
        const f=field(el,k);
        p[k]=Number(f.value);
        if(k!=='reset')display(el,k,k==='bp'?sign(p[k]/100)+'%p':num(p[k])+(k==='months'?'개월':'%'));
      }
      if(commit) {
        state.krBP=p.bp;delete p.bp;state.aggInputs=p;
      }
      const z=aggregate(state,d);
      field(el,'fractions').hidden=!custom;
      const tn=x=>sign(x,2)+'조원';
      text(el,'sum',value(z.months+'개월 누적 이자 변동',tn(z.total),'가계 '+tn(z.household)+'　·　기업 '+tn(z.business),paint(z.total)));
      text(el,'method',note(custom?'가계 1,891조원과 기업 2,000조원에 직접 고른 변동금리 비중, 금리 변동 폭, 전가율, 노출 기간을 곱한다. 비중의 초깃값은 2026년 6월 예금은행 수치를 전체 대출에 적용한 가정이다.':
        '한은의 25bp당 연간 시산에 금리 변동 폭·전가율·노출 기간을 비례 적용한다. 변동 비중은 다시 곱하지 않는다. 원표에서 총액과 부문별 표시값 합이 0.1조원 달라 모의 계산에서도 차이가 날 수 있다.')+
        note('금리 변동이 반영되는 평균 기간은 '+num(z.exposure,2)+'개월이다.'));
      if(commit)signal();
    }
    for (const k of ['bp','months','pass','reset','hh','co'])field(el,k).oninput=()=>update();
    choose(field(el,'basis'),v=>{custom=!!+v;update();});
    field(el,'default').onclick=()=>{state.aggInputs=undefined;state.krBP=25;debt(el,d,state);field(el,'bp').focus();signal();};
    if(refi) {
      const control=field(el,'refi');
      control.onchange=()=>{
        const row=refi.grid[control.value];
        text(el,'refi-output',value('연간 추가 이자 · 미국 국채',sign(row.annual_increase_bn*10,1)+'억 달러','가정한 재발행 수익률 '+pct(row.new_rate_pct),paint(row.annual_increase_bn)));
      };
      control.onchange();
    }
    update(false);
  }

  function cycles(el,d,state,code) {
    const {recent,periods,panel,paired,matched}=window.EXTRA;
    const days=v=>num(v,1)+'일';
    const cohort=r=>r.start_cohort.replace('-','~');
    const panelTable=rows=>table(['첫 인상 연도','인상','고점 유지','전체'],rows.map(x=>[cohort(x)+' · '+x.cycles+'건',days(x.A_days),days(x.B_days),days(x.C_days)]));
    const fields=[['B_days','고점 유지'],['A_days','인상'],['C_days','전체 긴축'],['rise_bp','누적 인상 폭']];
    const rankOptions=recent.map(x=>[x.code,unitName(d,x.code)]).sort((a,b)=>a[1].localeCompare(b[1],'ko'));
    const startCode=recent.some(x=>x.code===code)?code:'KR';
    const options=[...new Set(d.cycles.map(x=>x.area))];
    const areas=options.map(c=>[c,unitName(d,c)]);
    const init=options.includes(code)?code:'KR';
    el.innerHTML=head('06　/　HIGHER FOR LONGER','637일, 얼마나 긴 시간이었나')+
      note('세 시기 모두 두 차례 이상 기준금리를 올리고 첫 인하까지 마친 사례가 있는 25개 통화권을 비교했다.')+
      '<div class="hl-grid">'+select('rankArea','통화권',rankOptions,startCode)+select('rankField','비교 기준',fields,'B_days')+'</div>'+
      '<div data-el="rank" aria-live="polite"></div>'+
      details('25개 권역의 최근 긴축기 순위','<div data-el="rankTable"></div>')+
      details('선택한 권역의 과거 긴축기','<div data-el="rankHistory"></div>')+
      details('4억원 가계부의 75.8% 들여다보기','<div data-el="past"></div>')+
      '<hr>'+head('115 CYCLES','긴축은 계속 길어지는가')+
      panelTable(periods)+
      note('각 시기 권역별 중앙값을 먼저 구하고, 25개 권역의 중앙값을 다시 구했다. 항목마다 따로 계산해 인상 기간과 고점 유지 기간을 더해도 전체와 다를 수 있다.')+
      '<p>전체 기간 중앙값은 2010년대 658일에서 최근 868일로 길어졌다. 18곳은 길어지고 7곳은 짧아졌다. 25곳 중 24곳에서 인상 폭도 커졌다.</p>'+
      details('인상 폭까지 고려하면',
        table(['2010년대 대비','증가','감소'],fields.map(([k,name])=>{
          const r=paired.find(x=>x.field===k&&x.baseline==='2010-2019');
          return [name,num(r.higher)+'곳',num(r.lower)+'곳'];
        }))+
        '<p>권역별 차이와 누적 인상 폭을 반영한 회귀분석에서는 최근 긴축이 더 길어졌다는 효과가 뚜렷하지 않았다. 함께 겪은 물가 충격도 있다. 한 차례의 경험을 장기 추세로 단정하기 어렵다.</p>'+
        note('첫 인상 직전 분기의 신용과 GDP를 대조했다. 가계 신용은 19개 권역의 83건, 민간 전체는 19개 권역의 87건이다. 부채가 많을수록 긴축이 길어지는지 짧아지는지 인과관계는 확인할 수 없었다.'))+
      '<hr>'+head('OTHER CYCLES','진행 중인 긴축까지 펼쳐보면')+
      select('cycleArea','비교할 통화권',areas,init)+
      '<div class="hl-key"><span class="hot">■ 인상</span><span>■ 최고금리 유지</span><span>단위 · 일</span></div>'+
      '<div data-el="mountains"></div><div data-el="period"></div>'+
      note('막대를 선택하면 기간을 확인할 수 있다. 2002년 이후 시작한 사례다. 진행 중인 구간은 마지막 관측일까지만 표시하며, 정점이 바뀔 수 있다.')+
      '<hr>'+head('SENSITIVITY','별도 비교 · 주요 9개 권역')+
      select('criteria','비교 조건',[['all','모든 종료 사례'],['two_or_more','두 번 이상 인상'],['100bp','누적 1%포인트 이상 인상']],'all')+'<div data-el="check"></div>'+
      note('두 기간에 모두 종료 사례가 있는 9개 권역에서 첫 인상 연도로 묶었다. 표본과 시기가 위 25개 권역 비교와 다르다.')+
      foot(['bis','BIS 정책금리'],['rba','호주 목표금리'],['stars','미국·캐나다·유로존 r*']);
    const which=field(el,'rankArea'),metric=field(el,'rankField');
    function rank() {
      const key=metric.value,s=recent.find(x=>x.code===which.value);
      const order=[...recent].sort((x,y)=>y[key]-x[key]);
      const ordinal=x=>1+order.findIndex(r=>r[key]===x[key]);
      const label=fields.find(x=>x[0]===key)[1],unit=key==='rise_bp'?'bp':'일';
      const rate=x=>num(x[key],1)+unit;
      const earlier=matched.filter(x=>x.code===s.code).sort((a,b)=>a.first_hike.localeCompare(b.first_hike));
      text(el,'rank',value(unitName(d,s.code)+' · '+label+' '+ordinal(s)+'위 / 25곳',rate(s),date(s.first_hike)+' → '+date(s.last_hike_seen)+' → '+date(s.first_cut),'hot')+
        '<div class="hl-band" aria-hidden="true"><i style="width:'+100*s.A_days/s.C_days+'%"></i><i style="flex:1"></i></div>'+
        '<div class="hl-key"><span class="hot">인상 '+days(s.A_days)+'</span><span>고점 유지 '+days(s.B_days)+'</span><span>전체 '+days(s.C_days)+'</span></div>'+
        note(pct(s.starting_pct)+'에서 '+pct(s.peak_pct)+'까지 '+num(s.hikes)+'차례 올렸다. 고점 유지 기간이 인상 기간보다 긴 곳은 '+recent.filter(x=>x.B_days>x.A_days).length+'곳이었다.'));
      text(el,'rankTable',table(['순위','통화권',label],order.map(x=>[ordinal(x),unitName(d,x.code),rate(x)])));
      text(el,'rankHistory',panelTable(panel.filter(r=>r.code===s.code))+
        note('아래는 각 시기의 개별 긴축기다. 기준금리는 첫 인상 직전부터 정점까지의 변화다.')+
        table(['첫 인상','기준금리','고점 유지','전체'],earlier.map(x=>[date(x.first_hike),pct(x.starting_pct)+' → '+pct(x.peak_pct),days(x.B_days),days(x.C_days)])));
    }
    which.onchange=metric.onchange=rank;rank();
    ledger(field(el,'past'));
    const picker=field(el,'cycleArea');
    function draw() {
      const list=d.cycles.filter(x=>x.area===picker.value).sort((a,b)=>a.start.localeCompare(b.start));
      const max=Math.max(...list.map(x=>+x.C_days),1);
      const recent=list.findLastIndex(r=>r.status==='closed');
      const index=recent<0?list.length-1:recent;
      text(el,'mountains',list.map((r,i)=>
        `<button type="button" class="hl-mountain" aria-pressed="${i===index}" aria-label="${date(r.start)} 시작, 총 ${r.C_days}일${r.status==='closed'?'':' 관측 중'}"><span>${r.start.slice(0,4)}${r.status!=='closed'?'*':''}</span><span class="hl-band"><i style="width:${100*r.A_days/max}%"></i><i style="width:${100*r.B_days/max}%"></i></span><span>${num(r.C_days)}</span></button>`).join(''));
      const buttons=[...el.querySelectorAll('.hl-mountain')];
      function show(i) {
        const r=list[i];
        const closed=r.status==='closed';
        buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
        text(el,'period',
          value(date(r.start)+' 시작 · '+(closed?'종료':'관측 중'),pct(r.before)+' → '+pct(r.peak),r.hikes+'차례 인상 · '+sign(r.increase_bp)+'bp')+
          table(['구간','시점','기간'],[
            ['첫 인상 → 마지막 인상',date(r.last_hike),num(r.A_days)+'일'],
            [closed?'정점 → 첫 인하':'마지막 인상 → 관측일',date(r.first_cut||r.observed_to),num(r.B_days)+'일'],
            ['전체',num(r.C_months,1)+'개월',num(r.C_days)+'일']])+
          (r.D_HLW_days==null?'':note('실질 단기금리가 추정 중립금리를 웃돈 기간은 이 중 '+num(r.D_HLW_days)+'일이다. HLW 모형 분기 추정치로 총 '+num(r.HLW_covered_days)+'일을 대조했다.')));
      }
      buttons.forEach((b,i)=>b.onclick=()=>show(i));show(index);
    }
    picker.onchange=draw;draw();
    const c=field(el,'criteria');
    function check() {
      const rows=d.compare.filter(x=>x.sample==='matched'&&x.filter===c.value&&((x.start===2002&&x.end===2019)||(x.start===2020&&x.end===2023)));
      text(el,'check',table(['첫 인상 연도','사례 수','고점 유지','전체'],rows.map(r=>[r.start+'~'+r.end,r.n+'건',num(r.B)+'일',num(r.C)+'일'])));
    }
    c.onchange=check;check();
  }

  const numInput=(id,label,v,min,max,step=1)=>`<label class="hl-field"><span>${label}</span><input type="number" data-el="${id}" autocomplete="off" inputmode="${step===1?'numeric':'decimal'}" value="${v}" min="${min}" max="${max}" step="${step}" required></label>`;
  function ledger(el) {
    const {monthly,base,costs,split}=window.EXTRA;
    const man=x=>num(x/10000,1)+'만원';
    const earlier=monthly.filter(x=>x.phase==='hiking').length;
    el.innerHTML=head('THE LEDGER　/　2021 — 2024','마지막 인상 뒤에도 쌓인 이자')+
      value('추가 이자 중 동결기에 쌓인 몫',num(costs.share,1)+'%',man(costs.total)+' 중 '+man(costs.B)+' · 월별 계산','hot')+
      '<div class="hl-band" aria-hidden="true"><i style="flex:1;background:#b6c1cf"></i><i style="width:'+costs.share+'%;background:var(--up)"></i></div>'+
      '<div class="hl-key"><span>인상기 '+man(costs.A)+'</span><span class="hot">동결기 '+man(costs.B)+'</span></div>'+
      '<p>4억원을 빌려 원금을 그대로 둔 가정이다. 예금은행 가계대출 잔액금리가 2021년 7월의 2.75%에 머물렀을 때와 비교했다.</p>'+
      choice('historyView','그래프에 표시할 항목',[['stock_cumulative_won','누적 추가 이자'],['stock_extra_won','월 추가 이자'],['stock_loan_pct','대출금리']],'stock_cumulative_won')+
      '<div data-el="historyPlot"></div><div data-el="historyPoint"></div>'+
      note('그래프 아래에서 달을 바꿔 보자. 기준금리를 마지막으로 올린 2023년 1월 가계대출 금리는 4.84%였다. 11월에는 5.08%가 됐다.')+
      details('같은 대출도 일할 계산하면 78.2%인 이유',
        table(['계산 단위','인상기','동결기','총액'],[['월별','18개월','20개월',man(costs.total)],['일할','505일','637일',man(19836712)]])+
        '<p>월별 계산은 첫 인상 월인 2021년 8월부터 마지막 인상 월인 2023년 1월까지를 인상기로 잡는다. 그다음 달부터 첫 인하 직전인 2024년 9월까지가 동결기다. 매달 4억원에 연 금리 격차를 곱해 12로 나눈 뒤 반올림 전에 누적했다.</p>'+
        '<p>일할 계산은 2021년 8월 26일에 시작해 2023년 1월 13일부터 동결기로 보고 2024년 10월 10일까지 센다. 각 월의 같은 평균금리를 연 365일 기준으로 나누면 인상기 '+man(4320658)+', 동결기 '+man(15516055)+'이다. 이때 동결기 몫은 78.2%다.</p>'+
        note('개인별 금리 재산정 일정과 실제 상환 이력은 반영하지 않았다.'))+
      '<hr>'+head('HEIGHT × TIME','금리가 높아서일까, 오래가서일까')+
      '<p>75.8%는 이자가 쌓인 시점을 나타낸다. 높이와 길이의 영향을 나눠 보려면 앞선 긴축기와 비교해야 한다.</p>'+
      table(['비교 항목','2017~19년','2021~24년'],[['적용 기간',split.months_before+'개월',split.months_after+'개월'],['평균 금리 격차',num(split.mean_spread_before_pp,3)+'%p',num(split.mean_spread_after_pp,3)+'%p'],['추가 이자',man(split.before_won),man(split.after_won)]])+
      value('두 긴축기의 추가 이자 증가액',man(split.difference_won),'원금 4억원 · 각 시기 첫 인상 전월 금리가 기준')+
      '<div class="hl-band" aria-hidden="true"><i style="width:'+split.height_pct+'%"></i><i style="flex:1"></i></div>'+
      table(['늘어난 요인','기여액','증가액 중 비중'],[['평균 금리 격차',man(split.height_contribution_won),num(split.height_pct,1)+'%'],['기간',man(split.length_contribution_won),num(split.length_pct,1)+'%']])+
      note('두 기간의 평균 길이를 고정해 금리 차이의 기여액을 구하고, 두 기간의 평균 금리 격차를 고정해 기간의 기여액을 구했다. 반올림으로 합계가 다를 수 있다. 두 요소를 산술적으로 나눈 값이며 인과효과를 추정한 결과는 아니다.')+
      details('같은 이자를 만드는 두 가지 조합',
        '<p>4억원의 대출금리가 즉시 오른 뒤 원금이 그대로라면 1%포인트 올라 6개월 유지될 때와 0.25%포인트 올라 24개월 유지될 때 모두 추가 이자는 200만원이다.</p>'+
        range('equivalent','대출금리 상승 폭',1,.25,3,.25)+'<div data-el="equalCost"></div>')+
      foot(['ecos','한은 ECOS 121Y015'],['https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSe=B&menuNo=200643','기준금리 이력']);
    let idx=monthly.length-1;
    const views={stock_cumulative_won:'누적 추가 이자',stock_extra_won:'월 추가 이자',stock_loan_pct:'대출금리'};
    function show(key) {
      trend(field(el,'historyPlot'),monthly.map(r=>[r.month,r[key]]),views[key],key==='stock_loan_pct'?pct:man,false,idx,i=>{
        idx=i;
        const r=monthly[i];
        text(el,'historyPoint',table([date(r.month),i<earlier?'인상기':'동결기'],[['가계대출 금리',pct(r.stock_loan_pct)],['기준 월과 격차',sign(r.stock_loan_pct-base.stock_loan_pct)+'%p'],['이달 추가 이자',won(r.stock_extra_won)],['누적 추가 이자',won(r.stock_cumulative_won)]]));
      });
    }
    choose(field(el,'historyView'),show);show('stock_cumulative_won');
    const eq=field(el,'equivalent');
    eq.oninput=()=>{
      const pp=+eq.value;display(el,'equivalent',sign(pp)+'%p');
      text(el,'equalCost',note('추가 이자가 200만원에 이르기까지 약 '+num(6/pp,2)+'개월이 걸린다. 금리 변동이 즉시 전액 반영된다고 가정했다.'));
    };
    eq.oninput();
  }
  function household(el,d,state) {
    const a=loan(state);
    el.innerHTML=head('EPILOGUE　/　PERSONAL LEDGER','당신의 긴축은 언제 끝날까')+
      details('지난 긴축기 4억원의 가계부 · 75.8%','<div data-el="past"></div>')+
      note('예시는 잔액 4억원, 연 4%, 만기일시상환이다. 입력값은 현재 화면의 메모리에서만 계산한다. 서버로 보내거나 기기에 저장하지 않는다.')+
      '<div data-el="cost" aria-live="polite"></div>'+
      '<div class="hl-grid">'+numInput('principal','대출 잔액 · 만원',a.principal/10000,1,100000000)+numInput('rate','현재 대출금리 · 연 %',a.rate,0,100,.01)+
      select('floating','금리 유형',[[1,'변동금리'],[0,'만기까지 고정']],+a.floating)+numInput('term','잔여 만기 · 개월',a.term,1,1200)+
      select('method','상환 방식',[['bullet','만기일시상환'],['annuity','원리금균등'],['equal_principal','원금균등']],a.method)+
      select('reset','금리 재산정 주기',[[1,'매달'],[3,'3개월'],[6,'6개월'],[12,'12개월'],[24,'24개월'],[36,'36개월'],[60,'60개월']],a.reset)+'</div>'+
      range('wait','다음 재산정까지',a.wait,0,a.reset-1)+
      range('shockPP','예상 대출금리 상승 폭',a.shockPP,0,5,.05)+
      range('months','높은 금리 지속 기간',a.months,1,Math.min(a.term,1200))+
      '<div class="hl-presets">'+[6,12,24,36,60].map(m=>`<button type="button" data-months="${m}">${m<12?'6개월':m/12+'년'}</button>`).join('')+'</div>'+
      '<button class="hl-action" type="button" data-el="clear">입력값 지우고 예시로 복원</button>'+
      '<div data-el="clocks"></div><div data-el="cash"></div>'+
      details('계산 방법과 가정','<p>대출금리가 즉시 오르고 지정한 기간이 지나면 본래 수준으로 복귀한다고 가정한다. 변동금리는 재산정일마다 그때의 금리를 다음 재산정일까지 적용한다. 완전 고정금리는 만기까지 변하지 않는다.</p>'+
        note('월 이자는 월초 잔액 × 연이율 ÷ 12다. 만기일시상환은 마지막 달에 원금을 갚고, 원금균등은 매달 같은 원금을 갚는다. 원리금균등은 금리가 바뀔 때마다 남은 만기에 맞춰 월 상환액을 다시 계산한다. 중도상환과 수수료·세금은 제외한다. 원금 상환 속도가 달라져 금리가 정상화된 뒤에도 이자 차이가 남을 수 있다.'));
    ledger(field(el,'past'));
    const keys=['principal','rate','term','method','floating','wait','reset','shockPP','months'];
    const q=k=>field(el,k);
    function update(commit=true) {
      const floating=!!+q('floating').value;
      q('reset').disabled=!floating;
      const reset=+q('reset').value;
      q('wait').max=reset-1;
      q('wait').disabled=reset===1||!floating;
      const term=+q('term').value;
      for(const k of ['principal','rate','term'])if(!q(k).validity.valid) {
        text(el,'cost','<p class="hot">'+({principal:'대출 잔액은 만원 단위의 양의 정수로 입력해 주세요.',rate:'금리는 0~100% 사이에서 소수점 둘째 자리까지 입력해 주세요.',term:'남은 개월 수는 1~1,200 사이의 정수로 입력해 주세요.'}[k])+'</p>');
        text(el,'clocks','');text(el,'cash','');return;
      }
      q('months').max=Math.min(term,1200);
      const inputs=Object.fromEntries(keys.map(k=>[k,k==='method'?q(k).value:+q(k).value]));
      inputs.principal*=10000;inputs.floating=floating;
      if(commit) state.loanInputs=inputs;
      const l=loan(state);
      display(el,'wait',!floating?'해당 없음':inputs.wait?inputs.wait+'개월 뒤':'즉시');
      display(el,'shockPP','+'+l.shockPP.toFixed(2)+'%p');
      display(el,'months',l.months+'개월');
      el.querySelectorAll('[data-months]').forEach(b=>{
        b.disabled=+b.dataset.months>term;b.setAttribute('aria-pressed',String(+b.dataset.months===l.months));
      });
      text(el,'cost',value('만기까지 누적 추가 이자',won(l.totalExtra),'첫 달 상환액 '+won(l.firstPayment)+'　·　증가액 '+won(l.firstExtra),paint(l.totalExtra)));
      const last=l.affected?l.wait+l.affected:0;
      const after=Math.max(last-l.months,0);
      const finish=l.affected?(l.wait+1)+'개월째부터 '+last+'개월째까지 높은 금리가 적용된다.'+(after?' 시장금리가 돌아온 뒤에도 '+after+'개월간 이전 금리를 낸다.':''):
        !l.floating?'만기까지 고정금리여서 시장금리가 올라도 매달 적용 금리는 바뀌지 않는다.':!l.shockPP?'비교할 금리 상승 폭이 0이다.':'재산정 전에 금리가 원래 수준으로 돌아가 추가 이자가 없다.';
      const horizon=Math.max(l.months,last,1);
      text(el,'clocks','<hr>'+head('REPRICING','두 시계의 차이')+
        [[0,l.months,'시장금리'],[l.wait,l.affected,'내 대출']].map(([offset,n,name])=>
          `<div class="hl-clock"><span>${name}</span><span class="hl-band"><i style="margin-left:${Math.min(100,offset*100/horizon)}%;width:${100*n/horizon}%"></i></span><span>${n}개월</span></div>`).join('')+
        '<p>'+finish+'</p>'+
        table(['기간','추가 이자'],[['시장금리 상승 기간',won(l.withinExtra)],['복귀 후 만기까지',won(l.totalExtra-l.withinExtra)]])+
        '<h4>월별 상환 명세</h4>'+range('payment','상환 시점',Math.max(1,Math.min(term,l.wait+1)),1,term)+
        '<div data-el="payslip"></div>');
      const payment=q('payment');
      payment.oninput=()=>{
        const r=l.rows[+payment.value-1];
        display(el,'payment',num(r.month)+'개월째');
        text(el,'payslip',table(['적용 금리 '+pct(r.rate),'원'],[
          ['금리 변동 전 상환액',won(r.base)],['변동을 반영한 상환액',won(r.payment)],['그중 이자',won(r.interest)],['누적 추가 이자',won(r.cumulative)]
        ]));
      };
      payment.oninput();
      trend(q('cash'),l.rows.slice(0,horizon).map(r=>[r.month+'개월',r.cumulative]),'누적 비용',won);
      if(commit)signal();
    }
    keys.forEach(k=>q(k).oninput=()=>update());
    for(const b of el.querySelectorAll('[data-months]'))b.onclick=()=>{q('months').value=b.dataset.months;update();};
    q('clear').onclick=()=>{delete state.loanInputs;household(el,d,state);field(el,'principal').focus();signal();};
    update(false);
  }
  function sources(el,d) {
    el.innerHTML=head('DATA & METHODS','어떤 수치로 만들었나')+
      note('자료 기준일 '+date(d.asOf)+' · 원문은 새 탭에서 열린다. 공개 시차에 따라 통계별 마지막 관측일이 다르다.')+
      details('01　세계 정책금리와 매파 지수',
        '<p>BIS 일별 정책금리에서 전년 말과 올해 관측값이 있는 38개 권역을 골랐다. 헝가리의 일시 반등은 현지 중앙은행 변경표를 따라 제외했다. 인도·유로존의 후속 공시와 대만을 보완했다. 유로존은 한 곳이다.</p>'+
        note('연중 한 번이라도 인상한 권역과 전년 말보다 최근 금리가 높은 권역을 따로 셌다. 발표일과 적용일은 다를 수 있다. 자료 공백이 있어 세계 전체의 확정 집계로 보기는 어렵다. 지수는 월말의 3개월 순변동 방향을 −1·0·1로 표시해 가중평균한 뒤 100을 곱한다.')+
        foot(['bis','BIS WS_CBPOL'],['tw','대만'],['hu','헝가리'],['india','인도'],['ecb','유로존'],['rba','호주'],['gdp','GDP'],['https://www.naturalearthdata.com/about/terms-of-use/','Natural Earth 지도 · 퍼블릭 도메인']),true)+
      details('02　미국 금리와 물가',note('미국 10년물과 실효금리는 월평균이다. 소비자물가는 비계절조정 지수의 전년 동월 대비 상승률이다. 실질 중립금리는 뉴욕 연은의 LW·HLW 분기 모형 추정치다.')+
        foot(['https://fred.stlouisfed.org/series/GS10','GS10'],['https://fred.stlouisfed.org/series/FEDFUNDS','FEDFUNDS'],['https://fred.stlouisfed.org/series/CPIAUCNS','CPIAUCNS'],['stars','뉴욕 연은']))+
      details('03　연준 전망과 시장의 가격',note('점도표는 연준 참여자별 적정 금리 판단이다. 미 현지 12월 29일 CME 1월물과 2월물 정산가로 구한 1월 27일 회의의 25bp 인상 확률은 약 85%다. 동결과 인상만 가정했다. 연중 인상 가능성과 구분한다.')+
        foot(['fomc','성명'],['sep09','9월 점도표'],['sep','12월 점도표'],['minutes','의사록'],['settle','CME 정산표'],['https://fred.stlouisfed.org/series/EFFR','EFFR'],['cme','CME 계산 원리'],['ap','AP 보도']))+
      details('04　한국은행과 BOK워치',note('금통위 8회의 결정문·총재 모두발언·의사록 원문 24건을 체계적으로 비교했다. 어조 점수와 조건부 전망은 BOK워치가 제공한 자료다. 한은 금리 이력표의 2018년 4월 20일 값은 ECOS 722Y001을 따라 1.50%로 판정했다.')+foot(['watch','BOK워치'],['meetings','한은 결정회의'],['ecos','ECOS']))+
      details('05　가계와 기업의 이자비용',note('2026년 2분기 잔액에 대한 한은 시산과 독자가 설정한 가정에 따른 결과를 구분한다. 자영업자 대출은 가계·기업과 중복된다. DEBT워치의 미국 국채 차환 계산과 국내 대출 계산은 별개다.')+
        foot(['debt','DEBT워치'],['report','한은 11월 자료 Ⅱ-14'],['fsr','금융안정보고서'],['total','BIS 신용'],['dsr','BIS 원리금']))+
      details('06　긴축 기간과 가계부',note('첫 인상일부터 마지막 인상일까지, 마지막 인상일부터 첫 인하일까지의 날짜 차이다. 첫날을 포함하고 끝날은 뺐다. 각 시기 최소 두 차례 인상한 종료 사례가 있는 25개 권역의 115건을 비교했다. 2010년대와 최근의 전체 기간 중앙값은 각각 658일, 868일이다. 주요 9개 권역의 비교는 표본과 시기를 달리한 별도 분석이다.')+
        note('한은 ECOS 121Y015의 예금은행 가계대출 잔액금리에서 첫 인상 직전 월 금리를 뺐다. 4억원을 유지한 가정에서 2021년 8월부터 2024년 9월까지 38개월간 더 낸 이자 중 75.8%가 마지막 인상 다음 달부터 쌓였다. 실제 날짜를 적용한 연 365일 기준 일할 비중은 78.2%다. 69.7%와 30.3%는 두 긴축기 간 이자 증가액을 각각 평균 금리 격차와 기간 변화로 나눈 기여도다.')+
        foot(['bis','BIS 일별 금리'],['ecos','한국은행 ECOS'],['https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSe=B&menuNo=200643','한은 금리 이력']))+
      details('07　물가와 금리를 움직이는 여섯 요인',articles(economy))+
      details('08　파급 시차와 부채, 소비',articles(transmission))+
      note('자료 수집·분석　데이터브루　·　수수료와 세금, 개별 약정 조건은 개인 대출 실험에 반영되지 않는다.');
  }
  const panels={world,us,fed,bok,debt,cycles,ledger,loan:household,sources};
  function render(container,key,data,state,code) {
    const root=document.createElement('div');
    root.className='hawks-lab';
    root.dataset.panel=key;
    container.replaceChildren(root);
    (panels[key]||sources)(root,data,state,code);
  }
  window.HawksLab=Object.freeze({render,loan,aggregate});
})();

