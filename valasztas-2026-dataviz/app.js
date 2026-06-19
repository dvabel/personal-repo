/* 2026 Hungarian election — interactive portfolio (ECharts) */
(function(){
const E = window.ELECTION, GEO = window.HU_GEO;
const C = {T:'#1f78c8', F:'#ff8c1a', M:'#8a1f3d', D:'#1b3c8c', K:'#9aa0a6', O:'#c4c9d0', U:'#d23b57', G:'#7a8aa0'};
const NAME = {'TISZA':'TISZA','FIDESZ-KDNP':'Fidesz-KDNP','Mi Hazánk':'Mi Hazánk','DK':'DK','MKKP':'MKKP','Other':'Egyéb'};
const axisCol='#9aa6bd', splitCol='rgba(255,255,255,.06)';
const baseGrid={left:48,right:24,top:30,bottom:40};
function fmt(n){return n.toLocaleString('hu-HU');}
const charts=[];
function mk(id){const c=echarts.init(document.getElementById(id),null,{renderer:'canvas'});charts.push(c);return c;}
window.addEventListener('resize',()=>charts.forEach(c=>c.resize()));
const baseTooltip={backgroundColor:'#1d263b',borderColor:'#2a3450',textStyle:{color:'#eef2f9'}};

/* ---------- hero stats ---------- */
(function(){
  const s=E.summary;
  const items=[
    {c:'tisza',n:s.seats['TISZA']+' mandátum',l:'TISZA &mdash; kétharmados többség'},
    {c:'fidesz',n:s.seats['FIDESZ-KDNP']+' mandátum',l:'Fidesz-KDNP &mdash; ellenzékben'},
    {c:'',n:s.turnout+'%',l:'Részvétel &mdash; rekord 1990 óta'},
    {c:'',n:fmt(s.voted),l:'leadott szavazat ('+fmt(s.eligible)+' jogosultból)'}
  ];
  document.getElementById('heroStats').innerHTML=items.map(i=>
    '<div class="stat '+i.c+'"><div class="n">'+i.n+'</div><div class="l">'+i.l+'</div></div>').join('');
})();

/* ---------- 1. Parliament hemicycle ---------- */
function genArc(total){
  const rows=14, rIn=0.46, rOut=1.0, radii=[];
  for(let i=0;i<rows;i++) radii.push(rIn+(rOut-rIn)*(i/(rows-1)));
  const wsum=radii.reduce((a,b)=>a+b,0);
  let counts=radii.map(r=>Math.max(1,Math.round(total*r/wsum)));
  let s=counts.reduce((a,b)=>a+b,0),k=rows-1;
  while(s>total){ if(counts[k]>1){counts[k]--;s--;} k--; if(k<0)k=rows-1; }
  k=rows-1; while(s<total){ counts[k]++;s++; k--; if(k<0)k=rows-1; }
  let seats=[]; const m=0.085;
  for(let i=0;i<rows;i++){ const c=counts[i], R=radii[i];
    for(let j=0;j<c;j++){ const frac=c===1?0.5:(j/(c-1));
      const t=Math.PI*(1-m)-Math.PI*(1-2*m)*frac;
      seats.push({a:t,r:R,x:R*Math.cos(t),y:R*Math.sin(t)});}}
  seats.sort((a,b)=>b.a-a.a||a.r-b.r);
  return seats.slice(0,total);
}
const SEATS={
  2026:[['TISZA',141,C.T],['Mi Hazánk',6,C.M],['FIDESZ-KDNP',52,C.F]],
  2022:[['Egységben Mo. (ellenzék)',57,C.U],['Mi Hazánk',6,C.M],['Német nemz.',1,C.G],['Fidesz-KDNP',135,C.F]]
};
function drawParl(year){
  const coords=genArc(199); const groups=SEATS[year];
  let idx=0; const series=groups.map(g=>{
    const data=coords.slice(idx,idx+g[1]).map(p=>[p.x,p.y]); idx+=g[1];
    return {name:g[0]+' ('+g[1]+')',type:'scatter',symbolSize:11,data:data,itemStyle:{color:g[2],borderColor:'rgba(0,0,0,.25)',borderWidth:.5},emphasis:{scale:1.3}};
  });
  parl.setOption({
    tooltip:{show:false},
    legend:{top:6,textStyle:{color:'#eef2f9'},itemGap:16},
    grid:{left:'3%',right:'3%',top:60,bottom:4,containLabel:false},
    graphic:[{type:'text',left:'center',top:'60%',style:{text:'199',fill:'#eef2f9',font:'800 48px Inter'}},
             {type:'text',left:'center',top:'74%',style:{text:'mandátum · 100 kell a többséghez',fill:'#9aa6bd',font:'500 13px Inter'}}],
    xAxis:{show:false,min:-1.08,max:1.08,type:'value'},
    yAxis:{show:false,min:-0.04,max:1.08,type:'value'},
    series:series
  },true);
}
const parl=mk('parlChart'); drawParl('2026');
document.querySelectorAll('[data-year]').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('[data-year]').forEach(x=>x.classList.remove('active'));
  b.classList.add('active'); drawParl(b.dataset.year);
  document.getElementById('parlTake').innerHTML = b.dataset.year==='2026'
    ? 'A <b>Tisza 141</b> mandátummal kétharmadot meghaladó többséget szerzett; a Fidesz-KDNP 52-re, a Mi Hazánk 6-ra jött ki. Korábbi 135-ös kormánytöbbség → ellenzék.'
    : '<b>2022-ben</b> a Fidesz-KDNP 135 mandátummal negyedszer is kétharmadot szerzett; az egyesült ellenzék 57, a Mi Hazánk 6 helyet kapott. Négy évvel később ez fordult meg.';
}));
document.getElementById('parlTake').innerHTML='A <b>Tisza 141</b> mandátummal kétharmadot meghaladó többséget szerzett; a Fidesz-KDNP 52-re, a Mi Hazánk 6-ra jött ki.';

/* ---------- 2. disproportionality ---------- */
(function(){
  const main=E.national.filter(n=>['TISZA','FIDESZ-KDNP','Mi Hazánk'].includes(n.party));
  const cats=main.map(n=>NAME[n.party]);
  const votePct=main.map(n=>+n.pct);
  const seatPct=main.map(n=>+(100*(+n.total_seats)/199).toFixed(1));
  const ch=mk('dispChart');
  ch.setOption({
    tooltip:{...baseTooltip,trigger:'axis',axisPointer:{type:'shadow'},valueFormatter:v=>v+'%'},
    legend:{top:0,textStyle:{color:'#eef2f9'}},
    grid:{...baseGrid,top:40},
    xAxis:{type:'category',data:cats,axisLine:{lineStyle:{color:axisCol}},axisLabel:{color:axisCol}},
    yAxis:{type:'value',name:'%',max:75,axisLabel:{color:axisCol,formatter:'{value}%'},splitLine:{lineStyle:{color:splitCol}}},
    series:[
      {name:'Listás szavazatarány',type:'bar',data:votePct,itemStyle:{color:'#5b6b86'},barGap:'10%',label:{show:true,position:'top',color:'#cdd6e6',formatter:'{c}%'}},
      {name:'Mandátumarány',type:'bar',data:seatPct,itemStyle:{color:C.T},label:{show:true,position:'top',color:'#cdd6e6',formatter:'{c}%'}}
    ]
  });
  document.getElementById('dispTake').innerHTML='A Tisza <b>53,2%</b> listás szavazatból a mandátumok <b>70,9%</b>-át szerezte meg &mdash; az egyéni körzetek (96/106) felnagyítják a győztes fölényét. A Fidesz 38,6%-ról 26,1% mandátumra esett vissza.';
})();

/* ---------- 3. county map ---------- */
(function(){
  echarts.registerMap('HU', GEO);
  const cmap={}; E.counties.forEach(c=>cmap[c.maz]=c);
  const data=E.counties.map(c=>({name:c.maz,value:c.margin}));
  const ch=mk('mapChart');
  ch.setOption({
    tooltip:{...baseTooltip,formatter:p=>{const c=cmap[p.name];if(!c)return p.name;
      return '<b>'+c.county+'</b><br/>Tisza: '+c.TISZA_pct+'% &nbsp; Fidesz: '+c.FIDESZ_pct+'%<br/>Előny: <b>+'+c.margin+'</b> pont<br/>Részvétel: '+c.turnout+'%<br/>Mandátum: Tisza '+c.seats_TISZA+' / Fidesz '+c.seats_FIDESZ;}},
    visualMap:{min:0,max:35,left:12,bottom:18,calculable:true,text:['Nagy Tisza-előny','Szoros'],
      textStyle:{color:axisCol},inRange:{color:['#dfeaf6','#9cc3e8','#4a93d6','#1f78c8','#0d4a86']}},
    series:[{type:'map',map:'HU',nameProperty:'maz',roam:false,aspectScale:0.72,
      itemStyle:{borderColor:'#0e1320',borderWidth:1},
      emphasis:{itemStyle:{areaColor:'#ffce7a'},label:{show:false}},
      label:{show:false},data:data}]
  });
  document.getElementById('mapTake').innerHTML='A Tisza <b>mind a 20 területi egységben</b> vezetett az egyéni szavazatok összesítésében. Legnagyobb előny Budapesten és Pest megyében (+20 pont felett), legszorosabb a keleti megyékben (Szabolcs, Békés, Hajdú-Bihar).';
})();

/* ---------- 4. scatter turnout vs margin ---------- */
(function(){
  function pts(code){return E.constituencies.filter(c=>c.winner_code===code).map(c=>({
    value:[c.turnout,c.margin, Math.round(c.electors/1000)],
    cid:c.id,cty:c.county,win:c.winner,wp:c.winner_pct,rp:c.runner_pct}));}
  const ch=mk('scatterChart');
  ch.setOption({
    tooltip:{...baseTooltip,formatter:p=>{const d=p.data;
      return '<b>'+d.cty+' &mdash; '+d.cid+'</b><br/>Győztes: '+d.win+' ('+d.wp+'%)<br/>Részvétel: '+d.value[0]+'%<br/>Előny: +'+d.value[1]+' pont<br/>Választók: ~'+d.value[2]+' ezer';}},
    legend:{top:0,textStyle:{color:'#eef2f9'},data:['Tisza nyert (96)','Fidesz-KDNP nyert (10)']},
    grid:{...baseGrid,top:40,left:54},
    xAxis:{type:'value',name:'Részvétel (%)',nameLocation:'middle',nameGap:26,min:72,max:88,
      axisLabel:{color:axisCol,formatter:'{value}%'},axisLine:{lineStyle:{color:axisCol}},splitLine:{lineStyle:{color:splitCol}},nameTextStyle:{color:axisCol}},
    yAxis:{type:'value',name:'Győztes előnye (százalékpont)',nameLocation:'middle',nameGap:34,
      axisLabel:{color:axisCol},splitLine:{lineStyle:{color:splitCol}},nameTextStyle:{color:axisCol}},
    series:[
      {name:'Tisza nyert (96)',type:'scatter',data:pts('T'),itemStyle:{color:'rgba(31,120,200,.78)',borderColor:'#bcd8f5',borderWidth:.5},
        symbolSize:v=>Math.max(7,Math.min(26,v[2]/3.4))},
      {name:'Fidesz-KDNP nyert (10)',type:'scatter',data:pts('F'),itemStyle:{color:'rgba(255,140,26,.85)',borderColor:'#ffd9a8',borderWidth:.5},
        symbolSize:v=>Math.max(7,Math.min(26,v[2]/3.4))}
    ]
  });
  document.getElementById('scatterTake').innerHTML='A Fidesz mind a 10 egyéni győzelme <b>szoros</b> (1&ndash;7 pont) és kelet-magyarországi körzetben született. A magas részvételű körzetekben (Budapest, Nyugat-Dunántúl) jellemzően nagy Tisza-fölény.';
})();

/* ---------- 5. polling time-series ---------- */
(function(){
  const polls=E.polls.slice().sort((a,b)=>a.date<b.date?-1:1);
  function line(party,aff,color,dashed){
    return {name:party+(aff==='Gov'?' (kormányközeli)':' (független)'),type:'line',smooth:true,showSymbol:true,symbolSize:5,
      lineStyle:{color:color,width:2,type:dashed?'dashed':'solid'},itemStyle:{color:color},
      data:polls.filter(p=>p.aff===aff).map(p=>[p.date, p[party==='Tisza'?'TISZA':'FIDESZ']])};
  }
  const ch=mk('pollChart');
  ch.setOption({
    tooltip:{...baseTooltip,trigger:'axis',valueFormatter:v=>v==null?'–':v+'%'},
    legend:{top:0,textStyle:{color:'#eef2f9'},itemGap:14},
    grid:{...baseGrid,top:42,left:50},
    xAxis:{type:'time',axisLabel:{color:axisCol},axisLine:{lineStyle:{color:axisCol}},splitLine:{show:false}},
    yAxis:{type:'value',name:'%',min:30,max:62,axisLabel:{color:axisCol,formatter:'{value}%'},splitLine:{lineStyle:{color:splitCol}}},
    series:[
      line('Tisza','Ind',C.T,false),
      line('Tisza','Gov','#7fb2e0',true),
      line('Fidesz','Ind',C.F,false),
      line('Fidesz','Gov','#ffc488',true),
      {name:'Tényleges eredmény (hazai)',type:'line',data:[],markLine:{symbol:'none',label:{color:'#cdd6e6',formatter:'Tisza 55,8% / Fidesz 36,3%'},
        lineStyle:{color:'#7a8aa0',type:'dotted'},data:[{yAxis:55.76},{yAxis:36.33}]}}
    ]
  });
  document.getElementById('pollTake').innerHTML='A <b>független</b> intézetek 12&ndash;19 pontos Tisza-vezetést mértek, a <b>kormányközeli</b> intézetek viszont végig Fidesz-előnyt vagy szoros versenyt jeleztek. A valóság a függetlenek képéhez állt közel.';
})();

/* ---------- 6. pollster accuracy ---------- */
(function(){
  const pa=E.pollster_accuracy.slice().sort((a,b)=>(+b.avg_dev)-(+a.avg_dev));
  const ch=mk('accChart');
  ch.setOption({
    tooltip:{...baseTooltip,trigger:'axis',axisPointer:{type:'shadow'},
      formatter:p=>{const d=pa[p[0].dataIndex];return '<b>'+d.pollster+'</b> ('+(d.affiliation==='Government'?'kormányközeli':'független')+')<br/>Átlagos eltérés: <b>'+d.avg_dev+'</b> pont<br/>Tisza '+d.err_TISZA+' · Fidesz '+d.err_FIDESZ+' · Mi Hazánk '+d.err_MH;}},
    grid:{left:150,right:30,top:14,bottom:34},
    xAxis:{type:'value',name:'átlagos eltérés (pont)',nameLocation:'middle',nameGap:24,axisLabel:{color:axisCol},splitLine:{lineStyle:{color:splitCol}},nameTextStyle:{color:axisCol}},
    yAxis:{type:'category',data:pa.map(d=>d.pollster),axisLabel:{color:axisCol},axisLine:{lineStyle:{color:axisCol}}},
    series:[{type:'bar',data:pa.map(d=>({value:+d.avg_dev,itemStyle:{color:d.affiliation==='Government'?C.F:C.T}})),
      label:{show:true,position:'right',color:'#cdd6e6',formatter:'{c}'}}]
  });
  document.getElementById('accTake').innerHTML='A három <b>kormányközeli</b> intézet (narancs) 7,4&ndash;7,7 ponttal tévedett, a Tiszát 11&ndash;13 ponttal alábecsülve. A <b>független</b> intézetek (kék) többsége 1&ndash;2 ponton belül maradt; a legpontosabb a Publicus (0,73).';
})();

/* ---------- 7. mail vs domestic ---------- */
(function(){
  const s=E.summary.mail;
  const cats=['TISZA','Fidesz-KDNP','Mi Hazánk'];
  const ch=mk('mailChart');
  ch.setOption({
    tooltip:{...baseTooltip,trigger:'axis',axisPointer:{type:'shadow'},valueFormatter:v=>v+'%'},
    legend:{top:0,textStyle:{color:'#eef2f9'}},
    grid:{...baseGrid,top:40},
    xAxis:{type:'category',data:cats,axisLabel:{color:axisCol},axisLine:{lineStyle:{color:axisCol}}},
    yAxis:{type:'value',name:'%',max:90,axisLabel:{color:axisCol,formatter:'{value}%'},splitLine:{lineStyle:{color:splitCol}}},
    series:[
      {name:'Hazai (urna) szavazat',type:'bar',data:[55.76,36.33,5.90],itemStyle:{color:C.T},label:{show:true,position:'top',color:'#cdd6e6',formatter:'{c}%'}},
      {name:'Levélszavazat (jellemzően határon túli)',type:'bar',data:[s.TISZA_pct,s.FIDESZ_pct,s.MH_pct],itemStyle:{color:C.F},label:{show:true,position:'top',color:'#cdd6e6',formatter:'{c}%'}}
    ]
  });
  document.getElementById('mailTake').innerHTML='A hazai urnákban a Tisza vezetett (55,8% vs 36,3%), a levélszavazatok viszont <b>84%-ban a Fideszre</b> érkeztek (Tisza csak 14%). A határon túli szavazók iránya továbbra is erősen kormánypárti.';
})();

/* ---------- 8. constituency table ---------- */
(function(){
  const rows=E.constituencies.map(c=>({id:c.id,county:c.county,turnout:c.turnout,winner:c.winner_code,
    wp:c.winner_pct,rp:c.runner_pct,margin:c.margin,electors:c.electors}));
  const cols=[['id','Körzet'],['county','Megye'],['electors','Választók'],['turnout','Részvétel %'],
    ['winner','Győztes'],['wp','Győztes %'],['rp','Második %'],['margin','Előny (pont)']];
  let sortKey='margin',asc=true;
  const t=document.getElementById('consTable');
  function render(){
    rows.sort((a,b)=>{let x=a[sortKey],y=b[sortKey];if(typeof x==='string'){return asc?(''+x).localeCompare(y,'hu'):(''+y).localeCompare(x,'hu');}return asc?x-y:y-x;});
    let h='<thead><tr>'+cols.map(c=>'<th data-k="'+c[0]+'">'+c[1]+(sortKey===c[0]?(asc?' ▲':' ▼'):'')+'</th>').join('')+'</tr></thead><tbody>';
    h+=rows.map(r=>'<tr><td>'+r.id+'</td><td>'+r.county+'</td><td>'+fmt(r.electors)+'</td><td>'+r.turnout+'%</td>'+
      '<td><span class="pill '+r.winner+'">'+(r.winner==='T'?'TISZA':'Fidesz')+'</span></td>'+
      '<td>'+r.wp+'%</td><td>'+r.rp+'%</td><td><b>+'+r.margin+'</b></td></tr>').join('')+'</tbody>';
    t.innerHTML=h;
    t.querySelectorAll('th').forEach(th=>th.addEventListener('click',()=>{const k=th.dataset.k;if(k===sortKey)asc=!asc;else{sortKey=k;asc=k==='county'||k==='id';}render();}));
  }
  render();
})();
})();
