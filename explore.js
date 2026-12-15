'use strict';
const $=id=>document.getElementById(id);
const D=window.STUDY, fmt=(n,d=3)=>n==null?'—':Number(n).toLocaleString('hr-HR',{minimumFractionDigits:d,maximumFractionDigits:d}).replace('-','−'),
pct=(v,n=2)=>fmt(v*100,n)+' %', num=v=>fmt(v,0), sign=v=>'<span class="'+(v<0?'neg':'pos')+'">'+pct(v,1)+'</span>';
const labels={opt:'Optimizacija troškova',weekly:'Pravilo 90 % i 20/5',monthly:'Mjesečni rebalans',hybrid:'Kombinirana pravila',daily:'Dnevni rebalans',SPY:'SPY',rf:'Bez rizika'};
const colors={opt:'#1847ed',weekly:'#00a189',monthly:'#a14acf',hybrid:'#cd4265',daily:'#806535',SPY:'#e6742c',rf:'#697893'};
const keys=Object.keys(labels),all=keys.slice(0,5),caption=k=>labels[k]+'<span class="namecode">'+k+'</span>';
function table(dest,head,rows,highlight=-1){
 $(dest).innerHTML='<div class="table" tabindex="0" role="region" aria-label="Tablica — '+head[0]+'"><table><thead><tr>'+head.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(i===highlight?'hl':'')+'">'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function toggle(node,state){node.setAttribute('aria-pressed',String(state))}
function tabs(id,f){$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;for(const c of $(id).children)toggle(c,c===b);f(b.dataset.mode)}}
$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',$('menu').getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))$('menu').setAttribute('aria-expanded','false')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('menu').setAttribute('aria-expanded','false');hideTip()}});
const links=Array.from($('nav').children);
function nav(){let cur;for(const a of links)if($(a.hash.slice(1)).getBoundingClientRect().top<=112)cur=a;for(const a of links)a.classList.toggle('current',a===cur)}
window.addEventListener('scroll',nav,{passive:true});nav();
function wave(){
 const canvas=$('wave'),w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(2.5,devicePixelRatio||1);
 canvas.width=w*ratio;canvas.height=h*ratio;
 const c=canvas.getContext('2d');c.scale(ratio,ratio);
 function y(x,t){const g=(a,b)=>Math.exp(-((x-a)**2)/(b*b));
 return h*(.63+.25*t-.10*g(.16+.27*t,.11)-(.42-.15*t)*g(.59+.27*t,.145)+.064*Math.sin(10*x+6*t)-.19*g(.97-.44*t,.122)-.15*g(1.13-.19*t,.16))}
 function stroke(x1,y1,x2,y2,style){c.beginPath();c.strokeStyle=style;c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
 const nx=16,ny=9;
 for(let a=1;a<nx;a++)stroke(a*w/nx,0,a*w/nx,h,'#8eaff418');
 for(let a=1;a<ny;a++)stroke(0,a*h/ny,w,a*h/ny,'#8eaff418');
 for(let a=2;a<nx;a+=3)for(let b=1;b<ny;b+=3){let x=a*w/nx,k=b*h/ny;stroke(x-3,k,x+3,k,'#a8c1f477');stroke(x,k-3,x,k+3,'#a8c1f477')}
 let n=w<600?54:92;
 for(let i=0;i<=n;i++){
  const t=i/n; c.beginPath();for(let j=0;j<=400;j++){let x=j/400;c.lineTo(w*x,y(x,t))}
  let gradient=c.createLinearGradient(w*.15,0,w,h*.23);
  gradient.addColorStop(0,'#2e68ff');gradient.addColorStop(.33,'#58afff');gradient.addColorStop(.55,t<.4?'#64ffe4':'#63ceff');gradient.addColorStop(.88,'#366fff');gradient.addColorStop(1,'#29cdfa');
  c.strokeStyle=gradient;c.lineWidth=i===0?1.8:.95;c.globalAlpha=(.86-.48*t)*(i%9?1:1.16);c.stroke()
 }
 c.globalAlpha=1;
 for(let i=0;i<58;i++){let x=i/57; c.beginPath();for(let j=0;j<=60;j++){let t=j/60,b=x+.025*Math.sin(t*5+x*8);c.lineTo(b*w,y(b,t))}c.strokeStyle='#4b9eff34';c.lineWidth=.85;c.stroke()}
 for(const [a,t] of [[.35,.04],[.61,0],[.805,.6],[.93,.16]]){
 let x=a*w,b=y(a,t);c.setLineDash([2,5]);stroke(x,b,x,h*.93,'#bddfff75');c.setLineDash([]);
 for(const [r,fill] of [[14,'#5bf6ff24'],[8,'#81ffff4a'],[3.5,'white']]){c.beginPath();c.arc(x,b,r,0,Math.PI*2);c.fillStyle=fill;c.fill()}
 }
}
const plot=$('plot');let mode='nav',visible=new Set(['opt','weekly','SPY','rf']),focus='opt',coords;
$('focus').innerHTML=all.map(k=>'<option value="'+k+'">'+labels[k]+'</option>').join('');
const svg=(w,h,body,desc)=>'<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+desc+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
const line=(x,y,x2,y2,stroke='#e3e9f2',rest='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" '+rest+'/>';
const label=(x,y,s,anchor='middle',fill='#586c8a')=>'<text x="'+x+'" y="'+y+'" font-size="12" text-anchor="'+anchor+'" fill="'+fill+'">'+s+'</text>';
const fullDate=s=>{let [y,m,d]=s.split('-');return (+d)+'. '+(+m)+'. '+y+'.'};
function chart(){
 const w=plot.clientWidth,h=plot.clientHeight,n=D.dates.length-1,small=w<520,L=mode!=='dd'?36:44,R=small?7:13,B=h-29,T=15,series=[...visible].filter(k=>k!==focus).concat(visible.has(focus)?[focus]:[]);
 const values=series.flatMap(k=>D.paths[k][mode]);
 const min=mode==='low'?Math.min(90,Math.floor(Math.min(...values)/10)*10):mode==='dd'?Math.min(-.05,Math.floor(Math.min(...values)*20)/20):0, max=mode==='low'?Math.ceil(Math.max(...values)/10)*10:mode==='dd'?0:Math.ceil(Math.max(...values)/100)*100;
 const y=v=>B-((v-min)/(max-min))*(B-T),x=i=>L+(w-L-R)*i/n;
 coords={x,y,n,L,R,w,h,series};
 let s='<defs><linearGradient id="wash" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="'+colors[focus]+'" stop-opacity=".16"/><stop offset="100%" stop-color="'+colors[focus]+'" stop-opacity=".01"/></linearGradient></defs>';
 for(let a=0;a<=5;a++){let v=min+(max-min)*a/5;s+=line(L,y(v),w-R,y(v))+label(L-9,y(v)+4,mode!=='dd'?num(v):fmt(v*100,0)+'%','end')}
 for(let a=0;a<=8;a+=small?2:1)s+=label(x(a*12),h-6,2018+a);
 for(const k of series){const arr=D.paths[k][mode],pts=arr.map((v,i)=>x(i).toFixed(2)+','+y(v).toFixed(2)).join(' ');
 if(k===focus&&mode==='nav')s+='<polygon points="'+L+','+B+' '+pts+' '+x(n)+','+B+'" fill="url(#wash)"/>';
 s+='<polyline points="'+pts+'" fill="none" stroke="'+colors[k]+'" stroke-width="'+(k===focus?2.9:1.85)+'" stroke-linecap="round" stroke-linejoin="round" '+(k==='rf'?'stroke-dasharray="4 4"':'')+'/>';
 s+='<circle cx="'+x(n)+'" cy="'+y(arr[n])+'" r="3.6" fill="'+colors[k]+'" stroke="white" stroke-width="1.3"/>'}
 plot.innerHTML=svg(w,h,s+'<g id="cursor"></g>',mode!=='dd'?'Vrijednost portfelja s reinvestiranjem':'Pad portfelja od posljednjeg dnevnog vrha')+'<div role="status" hidden id="tip"></div>';
 plot.tabIndex=0;
 const value=D.paths[focus][mode][n];
 $('chartTitle').textContent=mode!=='dd'?'Vrijednost početnih 100 USD':'Pad od prethodnog vrha';
 $('chartSub').textContent=mode==='low'?'Samo 365 dana momentuma. Izvan režima vrijednost miruje za sve serije.':mode!=='dd'?'Reinvestirani prinosi svih triju režima':'Mjesečne vrijednosti prema najvišoj dnevnoj vrijednosti do tog datuma';
 $('readout').textContent=fullDate(D.dates[n])+'  ·  '+labels[focus]+'  '+(mode!=='dd'?fmt(value,2)+' USD':pct(value));
 $('legend').innerHTML=keys.filter(k=>visible.has(k)||k==='SPY'||k==='rf'||k===focus||k==='weekly').map(k=>'<button aria-pressed="'+visible.has(k)+'" data-k="'+k+'"><i style="--c:'+colors[k]+'">'+(visible.has(k)?'✓':'')+'</i>'+labels[k]+'</button>').join('');
 $('showall').textContent=all.every(k=>visible.has(k))?'Vrati početni prikaz':'Prikaži svih pet verzija';
}
function setFocus(k){focus=k;$('focus').value=k}
$('focus').onchange=e=>{setFocus(e.target.value);visible=new Set([focus,...['weekly','SPY','rf'].filter(k=>visible.has(k))]);chart()};
$('legend').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;
 if(visible.has(k)){if(k===focus){const alternative=all.find(s=>s!==k&&visible.has(s));if(!alternative){$('focus').focus();return;}setFocus(alternative)}visible.delete(k)}else visible.add(k);
 chart();$('legend').querySelector('[data-k="'+k+'"]')?.focus({preventScroll:true})};
$('showall').onclick=()=>{if(all.every(k=>visible.has(k))){setFocus('opt');visible=new Set(['opt','weekly','SPY','rf'])}else visible=new Set([...all,...visible]);chart()};
tabs('chartModes',v=>{mode=v;chart()});
let at=D.dates.length-1;
function showTip(i){
 const {x,y,n,L,w,h,series}=coords;at=Math.max(0,Math.min(n,i));
 const a=x(at),tip=$('tip');let curs=line(a,10,a,h-28,'#6179a8','stroke-dasharray="3 3"');
 let rows='<strong>'+fullDate(D.dates[at])+'</strong>';
 for(const k of series.slice().reverse()){let v=D.paths[k][mode][at];curs+='<circle cx="'+a+'" cy="'+y(v)+'" fill="'+colors[k]+'" stroke="#fff" stroke-width="1.6" r="4.3"/>';rows+='<div><span>'+labels[k]+'</span><strong>'+(mode!=='dd'?fmt(v,2):pct(v))+'</strong></div>'}
 $('cursor').innerHTML=curs;tip.innerHTML=rows;tip.hidden=false;
 tip.style.top='12px';tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,a+tip.offsetWidth+15>w?a-tip.offsetWidth-12:a+12))+'px'
}
function hideTip(){if($('tip')){$('tip').hidden=true;$('cursor').innerHTML=''}}
plot.onpointermove=plot.onpointerdown=e=>{const {L,R,w,n}=coords;showTip(Math.round(n*(e.clientX-plot.getBoundingClientRect().left-L)/(w-L-R)))};
plot.onpointerleave=plot.onblur=hideTip;
plot.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();showTip(at+(e.key==='ArrowRight'?1:-1))}};
table('annual',['Godina','Optimizacija','90 % i 20/5','Mjesečno','Kombinirano','Dnevno','SPY','RF'],D.annual.map(r=>[r.year+(r.year===2026?'*':''),...keys.map(k=>sign(r[k]))]));
table('activeTable',['Godina','Dani','Optimizacija','90 % i 20/5','Mjesečno','Kombinirano','Dnevno','SPY','RF'],D.active.map(r=>[r.year,r.days,...keys.map(k=>r.days?sign(r[k]):'—')]));
table('comparison',['Upravljanje','Sharpe','Niski režim','S izlaskom','CAGR','Najveći pad','Rebalansi','Nalozi'],D.results.map(r=>[caption(r.policy),fmt(r.sharpe),fmt(r.active),fmt(r.with_exit),pct(r.cagr),pct(r.dd),num(r.reb),num(r.orders)]),0);
table('stress',['Upravljanje','Lokalno','Lokalni stres','QC od 2025.','QC bez 2021.','QC volatilnost'],D.results.map(r=>[labels[r.policy],...[false,true].map(b=>fmt(D.local.find(a=>a.policy===r.policy&&a.stress===b).sharpe)),fmt(r.post2024),fmt(r.no2021),pct(r.vol)]));
let regimes=[['MOM','Niski','Ispod P30','#42e7cb','Momentum','Na 365 dana u 23 razdoblja optimizirani momentum imao je Sharpe 1,992. Uključimo li još dane izlaska, pada na 1,596. U 21 slučaju nakon niske volatilnosti slijedila je košarica LILY. Dva su završila izravnim prelaskom u reversal.'],['LILY','Srednji','P30 do P66,7','#4c7cff','Košarica LILY','Fiksnu košaricu čine XLV i XLK s po 25 % te XLP, GLD i TLT s po jednom šestinom. Ciljamo volatilnost od 10 % i ograničavamo izloženost na 100 %. Četiri početna dana prije prve tjedne odluke uključena su u ovaj rezultat.'],['R2','Visoki','Gornja trećina','#eb7839','Reversal R2','U razdobljima visoke volatilnosti strategija traži kratkoročni povrat prema prosjeku. Kupuje relativne gubitnike i otvara kratke pozicije u relativnim dobitnicima. R2 ostaje jednak u svim glavnim testovima. Navedeni Sharpe odnosi se samo na 1.019 aktivnih dana.']];
$('regimes').innerHTML=regimes.map(([key,name,range,color],i)=>{const a=D.reg.opt.find(b=>b.regime===key);return '<button data-mode="'+i+'" aria-pressed="'+(i===0)+'"><i style="--c:'+color+'"></i>'+name+'<br><small>'+range+'</small><strong>'+fmt(a.sr)+'</strong><small>Sharpe · '+num(a.days)+' dana</small></button>'}).join('');
const regime=i=>$('regimeDetail').innerHTML='<b>'+regimes[i][4]+'.</b> '+regimes[i][5];
tabs('regimes',regime);regime(0);
function mid(){
 const list=D.mid.filter(r=>r.cost===+$('midCost').value).sort((a,b)=>b.all-a.all);
 table('middle',['Sastav','Srednji','Strogi uzorak','Ukupno','CAGR','Najveći pad'],list.map(r=>[r.key.replace('half_','½ LILY + ½ '),fmt(r.middle),fmt(r.strict),fmt(r.all),pct(r.cagr),pct(r.maxdd)]),list.findIndex(r=>r.key==='LILY'))
}
$('midCost').onchange=mid;mid();
for(const [i,n] of [40,15,21].entries()){let target=document.querySelectorAll('.mini')[i];for(let j=0;j<n;j++){let dot=document.createElement('i');dot.style.cssText='height:'+(i===1?10+Math.abs(7-j)*6:9)+'px;background:'+(i===0?(j%7===0?'#1847ed':j%3===0?'#7fa7ff':'#c4d6fa'):i===1?(j<3?'#1847ed':j>=12?'#ed7136':'#b8ccec'):(j%7===3?'transparent':j%7<3?'#1847ed':'#ed7136'));target.append(dot)}}

const qs=Array.from({length:11},(_,i)=>i+25),hard=(t,k='default',m='hard')=>D.hard.find(v=>v.method===k&&v.threshold===t&&v.mode===m),pair=(t,k='ff',m='hard')=>D.pairs.find(v=>v.type===k&&v.rule===m&&v.q===t);
let source='hard';
$('ticks').innerHTML=qs.map(t=>'<button data-q="'+t+'">'+t+'</button>').join('');
$('ticks').onclick=e=>{if(e.target.dataset.q){$('threshold').value=e.target.dataset.q;sensitivity()}};
tabs('sources',s=>{source=s;sensitivity()});
function sensitivity(){
 const t=+$('threshold').value;$('qval').textContent='P'+t;
 for(const b of $('ticks').children)toggle(b,+b.dataset.q===t);
 const local=source==='hard',list=local?[
 ['90 % i 20/5','#1847ed',i=>hard(i)],['Obnova pri 90 %','#008878',i=>hard(i,'no_trim')],['Samo mjesečno','#cd5923',i=>hard(i,'monthly')],['Postupni P25–35','#7b55c6',()=>hard(30,'default','smooth')]
 ]:[['FF5 3 + 3','#1847ed',i=>pair(i)],['FF5 postupno','#008878',i=>pair(i,'ff','smooth')],['Cijeli par klastera','#cd5923',i=>pair(i,'pair')],['Cijeli par postupno','#7b55c6',i=>pair(i,'pair','smooth')]];
 $('sens').innerHTML='<div class="sensInner"><div id="miniPlot"></div><div><h4>Ukupni Sharpe · P'+t+'</h4>'+list.map(([name,color,f])=>'<div class="sensRow"><i style="background:'+color+'"></i>'+name+'<strong>'+fmt(f(t).sharpe)+'</strong></div>').join('')+'</div></div>';
 let a=list[0][2](t);
 $('sensNote').textContent=(local?'Lokalno uz 90 % i 20/5':'Raniji QC uz FF5 3 + 3')+' · '+a.months+' mj. aktivnosti · Sharpe u niskom režimu '+fmt(local?a.on:a.active)+'. '+(local?'Ljubičasta linija uvijek predstavlja postupni prijelaz od P25 do P35.':'Postupni prijelaz prati odabrani prag ±5 percentila. Cijeli par uključuje sve prihvatljive dionice najboljeg i najlošijeg klastera.');
 let b=$('miniPlot'),w=b.clientWidth,h=b.clientHeight,L=36,B=h-25;
 const y=v=>B-((v-1.10)/.60)*(B-12),x=i=>L+(w-L-15)*(i-25)/10;
 let s='';
 for(const a of [1.1,1.25,1.4,1.55,1.7])s+=line(L,y(a),w-14,y(a))+label(L-6,y(a)+4,fmt(a,2),'end');
 for(let i=25;i<=35;i++)if(i%2||w>420)s+=label(x(i),h-4,i);
 s+=line(x(t),12,x(t),B,'#6c7d9a','stroke-dasharray="3 4"');
 for(const [name,color,f] of list){let pts=qs.map(i=>x(i)+','+y(f(i).sharpe)).join(' ');
 s+='<polyline stroke="'+color+'" stroke-width="2.4" points="'+pts+'" fill="none" stroke-linejoin="round"/><circle cx="'+x(t)+'" cy="'+y(f(t).sharpe)+'" r="4.3" stroke="white" stroke-width="1" fill="'+color+'"/>'}
 b.innerHTML=svg(w,h,s,'Ukupni Sharpe za pragove od P25 do P35');b.onclick=e=>{$('threshold').value=25+Math.round(10*(e.clientX-b.getBoundingClientRect().left-L)/(w-L-15));sensitivity()};
 variants()
}
function variants(){
 const t=+$('threshold').value,labels={ff5:'Kompozit FF5',market:'Kompozit uz SPY',m12:'Prinos 12–1',res12:'Rezidual FF5 12–1',score:'Sirovi kompozit'};
 $('gridQ').textContent='P'+t;
 const a=D.grid.filter(v=>v.center===t&&v.selection===$('groups').value);
 table('variants',['Signal','Beta neutralno','Bez shorta','Duge na 100 %','Samo kupnja'],Object.keys(labels).map(k=>[labels[k],...['BN','CUT','LONG','LO'].map(arm=>fmt(a.find(x=>x.signal===k&&x.side===arm)?.sharpe))]));
}
$('groups').onchange=variants;$('threshold').oninput=sensitivity;
table('fullThreshold',['Prag','20/5','90 %','Mjesečno','Mjeseci 20/5','QC čvrsti','QC postupni'],qs.map(i=>['P'+i,fmt(hard(i).sharpe),fmt(hard(i,'no_trim').sharpe),fmt(hard(i,'monthly').sharpe),hard(i).months,fmt(pair(i).sharpe),fmt(pair(i,'ff','smooth').sharpe)]),5);
table('choices',['Pokus pri P30','Varijanta','Ukupni Sharpe'],[
 ['Množitelj cijena uz 90 %','0,00 / 0,25 / 0,50 / 0,75 / 1,00','1,406 / 1,576 / 1,566 / 1,481 / 1,443'],
 ['Obnova izloženosti','89 % / 90 % / 91 % / 92 %','1,559 / 1,566 / 1,583 / 1,549'],
 ['Mjesečno, broj klastera','10 / 20 / 40','1,340 / 1,373 / 1,525'],
 ['Klastera po strani','1 / 2 / 3','1,076 / 1,503 / 1,525'],
 ['Dionica po klasteru','1 / 2 / 3','0,935 / 1,451 / 1,525'],
 ['Ograničenje industrija','bez limita / dvije / tri','1,530 / 1,513 / 1,525'],
 ['Inspirirano ETF-ovima','Vanguard / MSCI / S&P','1,340 / 1,464 / 1,466'],
 ['Drugi signali','faktorski portfelj / fundamentalni / FF5','1,313 / 1,210 / 1,525'],
 ['Model predviđanja','samostalno / u kombinaciji','1,380 / 1,232']]);
table('trims',['Korak duge pozicije','Bez otkupa','Short 5 %','Short 10 %','Short 15 %','Short 20 %'],[['Bez prodaje','1,566','1,593','1,547','1,551','1,550'],['5 %','1,568','1,579','1,551','1,545','1,549'],['10 %','1,561','1,592','1,556','1,551','1,551'],['15 %','1,543','1,590','1,547','1,551','1,551'],['20 %','1,567','1,591','1,542','1,543','1,553']],4);
const oldnames={original:'Izvorni Lillystar',all336:'LILY svih 336 dana',final205:'Mjesečni momentum 20/5',default:'Mjesečni P30',priority:'Prednost reversala',weekly:'Oba praga tjedno'};
table('legacy',['Raniji QC','Sharpe','Sharpe 336 dana','Prinos 336 dana','CAGR','Volatilnost','Najveći pad'],D.old.map(r=>[oldnames[r.policy],fmt(r.sharpe),fmt(r.low_sr),pct(r.low_return),pct(r.cagr),pct(r.vol),pct(r.dd)]),2);
table('gateTable',['Pravilo','Ukupni Sharpe','Dana momentuma','CAGR','Najveći pad'],D.gates.map(r=>[oldnames[r.policy],fmt(r.sharpe),r.days,pct(r.cagr),pct(r.dd)]));

const topics=['Sve','Momentum','Reversal','Faktori','Izvršenje'];
const entries=[
['15. 12.',3,'Srednji režim i dividendni rast','Usporedili smo deset ETF-ova te svaku kombinaciju pola ETF-a i pola LILY-ja. Uz 1 bazni bod klizanja za transakcije, kombinacija s DGRO-om ima srednji Sharpe 1,121 prema 0,991 za LILY. Na svih 2.179 dana razlika se smanjila na 0,023. Rezultat je osjetljiv na uzorak.'],
['14. 12.',1,'Tjedna promjena režima i dnevna optimizacija','Ispravljeni QC test optimizacije daje ukupni Sharpe 1,623, mjesečni rebalans uz isti tjedni režim 1,576, a svakodnevni rebalans 1,470. Od 2025. do kraja uzorka pravilo 90 % i 20/5 vodi s 1,044 prema 1,023 za optimizaciju.'],
['14. 12.',4,'Provjera identiteta dionica prije trgovanja','Uočene su tri zamjene vrijednosnica zbog burzovnih oznaka. Nakon ispravka ponovno je simulirano svih pet usporedivih varijanti. Kad uklonimo tri pogođena razdoblja s ukupno 31 danom, razlika Sharpea optimizacije i referentnog pravila iznosi +0,067.'],
['14. 12.',1,'Čekanje kraja mjeseca ili izlazak u ponedjeljak','U ranijem QC testu mjesečno zadržavanje dalo je 1,679, prednost reversala 1,521, a tjedna provjera oba praga 1,562. Većinu razlike objašnjava samo 54 dana. Zasebna lokalna referenca ostaje čvrsti mjesečni P30 uz 90 % i 20/5.'],
['14. 12.',1,'LILY, rebalans na 90 % i izlaz 20/5','U arhivskom QC-u izvorni Lillystar ima Sharpe 1,392. Mjesečni FF5 dao je 1,623, dodatno obnavljanje pri 90 % dalo je 1,657, a postupni izlazi 20/5 podigli su ga na 1,679. Za lokalni 20/5 tri izlaza nisu imala svježu cijenu. Dodatni nepovoljni pomak od 25 % na tim pozicijama smanjuje lokalni Sharpe s 1,591 na 1,539.'],
['14. 12.',4,'Trošak postupnog uključivanja momentuma','Prije djelomičnih izlaza lokalna verzija postupnog prijelaza imala je 282 dodatna naloga tijekom cijelog testa. Od toga su 232 nastala tijekom 12 dodatnih dana trgovanja. Razlika u rezultatu ostaje i kad uklonimo modelirane troškove momentuma.'],
['14. 12.',1,'Deset fundamentalnih varijabli bez putanje cijene','Pri istim godišnje odabranim modelima uklanjanje cijena spušta lokalni mjesečni Sharpe s 1,525 na 1,377. Ponovljeni izbor modela iz skupa samo s fundamentalnim varijablama daje 0,806. Uvjet potpune pokrivenosti važan je jer neki koncentrirani parovi nemaju izvedive težine.'],
['14. 12.',3,'Faktorski portfelj, dobit i uzori iz ETF-ova','Portfelj koji oponaša izloženost faktoru po uzoru na pristup Barra dao je 1,313. Fundamentalni momentum dao je 1,210. Vlastite aproksimacije pristupa Vanguard, MSCI i S&P postigle su 1,340, 1,464 i 1,466. Mjesečni kompozit FF5 ostvario je 1,525. Usporedba opisuje implementacije u ovom projektu.'],
['14. 12.',1,'Što vrijedi odabirati svake godine?','Šest algoritama i četiri broja klastera ocjenjivali smo na prethodnim rezultatima. Uz uvjet potpune pokrivenosti odabir je ostao 40 klastera i tri dionice iz tri grupe po strani. Godišnji izbor praga obnove donio je 1,514, a zadani prag od 90 % donio je 1,566 prije djelomičnih izlaza.'],
['13. 12.',1,'Kupnja svih dionica iz jednog para klastera','Pri čvrstom P30, u ranijem QC testu kupnja svih prihvatljivih dionica najjačeg klastera i short najslabijeg dala je 1,400. FF5 3 + 3 daje 1,623. Usporedba s postupnim prijelazom daje 1,351 i 1,545.'],
['13. 12.',1,'Rangiranje dionica nakon pet faktora','Zadržali smo raniji mjesečni izbor klastera i promijenili rang unutar njih. U prvoj QC usporedbi na 336 aktivnih dana Sharpe raste s 1,115 na 1,816. FF5 je bio bolji u devet od šesnaest aktivnih mjeseci. U novijem dijelu povijesti prednost nije stabilna.'],
['13. 12.',1,'Samo kupnja i učinak kratkih pozicija','Kod običnog momentuma 12–1 kroz sve klastere izdvojeni dugi portfelj dao je 1,212 prema 1,105 kod tri najbolja klastera. S kratkim pozicijama odnos se okrenuo na 1,009 prema 1,443. Tablica pragova prikazuje i kompozit, reziduale te pet ponderiranih modela.'],
['13. 12.',1,'Tjedni i mjesečni ritam','Za tri najbolja i tri najlošija klastera uz pet ponderiranih modela, mjesečni ritam bio je bolji na 17 od 19 pragova. Na P30 Sharpe raste s 1,109 na 1,194. Oba su ispod lokalne kontrole od 1,299.'],
['12. 12.',1,'Jednake težine, rizik i neutralizacija bete','U ranijem tjednom testu s najviše 50 dionica, pri P30, tržišni kompozit i jedan model daju 1,427 s jednakim težinama i neutralizacijom bete te 1,391 s inverznom volatilnošću. Bez beta korekcije dobili smo 1,412 i 1,383. Samo kupnja dala je 1,204 i 1,031.'],
['12. 12.',1,'Jedan ili pet modela i izbor 3 + 3','Pet ponderiranih modela imalo je najveću promjenu ukupnog Sharpea od 0,078 između susjednih pragova, a uz postupni prijelaz 0,038. Na P30 pet modela dalo je 1,272. Usmjeravanje na tri krajnja klastera sa svake strane dalo je 1,109 u toj tjednoj izvedbi.'],
['12. 12.',1,'Kako jedan percentil promijeni rezultat','U ranom lokalnom testu P30 daje 365 mirnih dana. LILY je na njima imao Sharpe 0,188, jednostavni momentum 0,996. Ukupni Sharpe porastao je s 1,299 na 1,364. U zasebnoj verziji unutar klastera prelazak s P30 na P31 uključio je sedam novih tjedana. Dva su objasnila gotovo cijeli pad s 1,339 na 1,277.'],
['12. 12.',4,'Usklađivanje lokalnog testa s QuantConnectom','Prvi lokalni i QC kalendari nisu imali iste dane. U provjeri ranog momentuma 34 dana razlikovala su se po signalu. Korelacija prinosa nakon usklađivanja iznosila je 0,9987 prema 0,9885 u samostalnom lokalnom izračunu.'],
['11. 12.',2,'Zašto se promijenio i visoki režim?','U prvoj usporedbi dviju cijelih strategija razlika se protegnula na dane istog reversala. Na 996 običnih zajedničkih dana reversala razlika je bila oko −1,09 baznih bodova dnevno. U izoliranoj usporedbi na istim ostalim dijelovima portfelja Sharpe izvorne verzije bio je 1,303, a verzije s 10-postotnim repovima 1,350.'],
['10. 12.',1,'Momentum u različitim dijelovima distribucije','Prvi QC test za 2018. – 2024. dao je kontrolni Sharpe 1,313. Uz momentum na rubnih 20 % dionica dobili smo 1,327, na 10 % dobili smo 1,335, a na 5 % 1,325. To su rani rezultati prije ujednačavanja visokog režima.'],
['10. 12.',4,'Kapacitet i težina tržišne kapitalizacije','U zasebnoj simulaciji troškova na milijun USD modelirani godišnji neto prinos iznosio je 27,71 % za početne težine, 19,46 % za težine po kapitalizaciji, 19,16 % za korijen kapitalizacije i 28,01 % uz ograničenje prema prometu. Rezultat ovisi o pretpostavljenoj likvidnosti i provizijama.'],
['10. 12.',1,'Signali klastera i dugoročni reversal','U ranoj usporedbi karakteristika ukupni Sharpe uz momentum unutar klastera bio je 1,256 za duge i kratke pozicije te 0,993 samo za kupnju. Bez grupiranja bio je 1,308. Dugoročni reversal unutar klastera dao je 1,027. Kontrolni portfelj imao je 1,233.'],
['9. 12.',3,'Faktori izabrani na dotadašnjim rezultatima','Na 3.562 dana varijanta s 20 faktora i prilagođenom izloženošću daje Sharpe 1,559 uz nulti dodatni trošak, 1,372 uz 4 % godišnje te 1,185 uz 8 %. Kontrola je 1,259. Bez volumenskih signala uz 4 % troška izbor pet faktora daje 1,220, a deset faktora 1,233.'],
['9. 12.',3,'Mjesečno držanje faktora i trošak prometa','Na uzorku tisuću dionica prvi mjesečni portfelj s pola kapitala po strani dao je ukupni Sharpe 1,136 prije dodatnog troška, a uz pet baznih bodova po smjeru 1,080. Kontrola je bila 1,263.'],
['9. 12.',3,'VIXY, VXX i volatilne dionice','U 2018. – 2024. kombinacija 25 % VIXY i 75 % LILY u mirnom režimu ostvarila je ukupni Sharpe 1,472 prema 1,342 za kontrolu. U odvojenoj provjeri na starijem razdoblju 2009. – 2017. sam VXX u dva donja decila imao je godišnji složeni prinos −12,11 % i pad −78,27 %. Zaštita volatilnih dionica s 10 % VXX-a smanjila je pad s 35,03 % na 31,01 % u zasebnom testu.'],
['9. 12.',3,'Opcije s niskom impliciranom volatilnošću','U 81 mjesecu niske volatilnosti kupnja opcija odabranih prema omjeru implicirane i ostvarene volatilnosti bez zaštite SPY-em dala je prosjek od −1,57 % mjesečno prije troškova. U scenariju pola raspona cijena rezultat je bio −6,50 %. To je prinos pokusnog dijela portfelja.'],
['8. 12.',3,'ETF-ovi, rast i niska volatilnost','U ranoj zamjeni mirnog režima SPY je dao ukupni Sharpe 1,147 prema 1,233 za LILY. Kupnja 50 dionica rasta dala je 0,787, a momentum slabije kvalitete 0,880. Na zasebnom kraćem uzorku 25 % VFMO i 75 % LILY dalo je 1,174 prema 1,217. Povećanje izloženosti LILY-ju na 1,5 puta smanjilo je Sharpe niskog režima s 0,409 na 0,387.'],
['4. 12.',2,'Koliko mjesta ostaviti u portfelju?','U QC testu od 2018. do 2024. verzija s 40 mjesta dala je Sharpe 1,313, a smanjenje na 20 mjesta dalo je 1,172. Koncentracija je ovdje bila nepovoljna.'],
['3. 12.',4,'Replikacija na odvojenom izvoru podataka','Na presjeku 2018. – 2024. osnovni reversal R0 dao je Sharpe 1,267 iz podataka Sharadar i 1,267 u QuantConnectu. Za R2 dobili smo 1,342 i 1,314. Promjena izvora ima mjerljiv učinak čak i pri vrlo bliskoj kontroli.'],
['27. 11.',3,'Slobodna gotovina i rani pokušaj faktorskog momentuma','U simulaciji od 2002. do studenoga 2026. na 3.000 dionica, LILY izvan reversala dala je Sharpe 1,122 prema 0,888 za trezorske zapise. U zasebnom IWV testu 2018. – 2025. rani momentum pri P20 dao je 1,316, pri P50 1,157, a LILY 1,331.'],
['26. 11.',2,'Izbor investicijskog svemira','U QC testu 2018. – 2024. ista varijanta R2 dala je Sharpe 1,313 na IWV-u, 0,765 na SPY-u i 1,038 na tisuću dionica. Promjena svemira može imati veći učinak od finog podešavanja težina.'],
['26. 11.',2,'Objave dobiti, veličina pozicije i zaštita','U QC testovima od 2018. do 2024. R2 je dao Sharpe 1,315, izvedba s težinama prema standardiziranom pomaku 1,382, a varijanta uz objave dobiti 1,346. U zasebnom testu pomična zaštita od kratkoročnog reversala podigla je rezultat verzije uz objave s 1,345 na 1,375.'],
['26. 11.',2,'Neutralizacija dodatnih faktora','U lokalnoj provjeri jednog modela kontrolni Sharpe bio je 1,477. Neutralizacija tržišta i stilova dala je 1,411, a svih sedam izloženosti 1,105. U odvojenom testu inverzna volatilnost na 60 dana dala je 1,454 prema 1,477 uz jednake težine.'],
['25. 11.',2,'Otpornost reversala i ograničenje po sektorima','Početni Lilypad R0 imao je Sharpe 1,268 u QC testu 2018. – 2024. Pet beta-neutralnih modela dalo je 1,280, sektorski reziduali 1,276, a ograničenje na šest dionica po sektoru 1,315. Ta izvedba nosi oznaku R2.']
];
let topic=0,expanded=false;
$('topics').innerHTML=topics.map((t,i)=>'<button data-mode="'+i+'" aria-pressed="'+(i===0)+'">'+t+'</button>').join('');
const plain=s=>s.toLocaleLowerCase('hr-HR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
function historyList(){
 const q=plain($('query').value.trim()),a=entries.filter(([date,n,title,p])=>(!topic||n===topic)&&plain([date,topics[n],title,p].join(' ')).includes(q));
 $('count').textContent='Prikazano '+a.length+' od '+entries.length+' zapisa';
 $('history').innerHTML=a.map(([date,n,title,p])=>'<details class="fold" '+(expanded?'open':'')+'><summary><time>'+date+'</time><span class="tag t'+n+'">'+topics[n]+'</span><span class="studyName">'+title+'</span></summary><p>'+p+'</p></details>').join('')||'<p class="intro">Nema rezultata za ovaj filtar. Pokušajte s drugim pojmom.</p>';
 $('openEntries').hidden=!a.length;$('openEntries').textContent=expanded?'Zatvori sve':'Otvori sve'
}
tabs('topics',v=>{topic=+v;historyList()});$('query').oninput=historyList;$('openEntries').onclick=()=>{expanded=!expanded;historyList()};historyList();
$('files').innerHTML=Object.entries({results:'Glavna QC usporedba',annual:'Godišnji prinosi',active:'Prinosi u niskom režimu',local:'Troškovi i stres',hard:'Lokalni mjesečni pragovi',grid:'Signali i težine',mid:'ETF-ovi u srednjem režimu',pairs:'Arhivski QC pragovi',gates:'Arhivski QC režimi'}).map(([k,v])=>'<a class="dl" download href="'+k+'.csv"><svg><use href="#down"/></svg>'+v+'</a>').join('');
let lastWidth=0;
function resize(){if(lastWidth===innerWidth)return;lastWidth=innerWidth;wave();chart();sensitivity()}
window.addEventListener('resize',()=>requestAnimationFrame(resize));resize();
