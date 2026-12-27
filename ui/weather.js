/* Погода. W — прогноз в том виде, в котором его отдаёт live.py; в макете он собирается из примера. */
/* день: макс, мин, облачность %, дождь %, мм, ветер м/с, порывы, УФ, гроза */
const WD=[[12,5,82,90,4.6,4,9,2],[14,6,20,5,0,3,6,3],[11,7,95,80,7.2,6,13,1],[10,4,88,75,12.4,8,17,1,1],[12,3,30,10,0,3,7,3],[13,4,65,20,.2,2,5,2],[15,6,10,0,0,2,4,3]];
const WR=[[35,5],[45,5],[78,30],[90,70,.6],[96,85,1.4],[98,90,1.8],[92,70,.8],[75,30],[60,15],[45,10],[30,5],[25,5]];
const SUNUP=7*60+7,SUNDN=16*60+18;
const wHour=i=>{const h=(new Date().getHours()+i)%24,d=WD[Math.floor((new Date().getHours()+i)/24)],r=WR[i]||[d[2]*.8+(i*7%5)*3|0,Math.round(d[3]*(i*3%4)/60)*5,0];
 const c=(1+Math.cos((h-14)/12*Math.PI))/2,rain=r[2]||0;return{h,t:Math.round(d[1]+(d[0]-d[1])*c),c:Math.min(100,r[0]),p:r[1],mm:rain,w:Math.round(d[5]*(.7+.5*c)),n:h*60<SUNUP-30||h*60>=SUNDN}};
const sampleW=()=>{const hs=Array.from({length:24},(_,i)=>wHour(i)),n=hs[0];return{hs,up:SUNUP,dn:SUNDN,now:{...n,f:n.t-2,g:WD[0][6],dir:180,hum:78,dew:5,press:1014,trend:-1,vis:9,uv:WD[0][7],aqi:32},days:WD.map((d,i)=>({date:key(plus(today(),i)),hi:d[0],lo:d[1],c:d[2],p:d[3],mm:d[4],w:d[5],g:d[6],uv:d[7],code:d[8]?95:0}))}};
let W=null;
const SNOW=[71,73,75,77,85,86],wKind=(x,min=.2)=>x.code>=95?'storm':SNOW.includes(x.code)&&x.mm?'snow':x.mm>=min?'rain':x.code==45||x.code==48?'fog':x.c>70?'cloud':x.c>25?'part':'sun';
const lvl=(v,a)=>T(a.find(x=>v<=x[0])[1]),SIDE=['Северный','Северо-восточный','Восточный','Юго-восточный','Южный','Юго-западный','Западный','Северо-западный'];
const WN={storm:'Гроза',rain:'Дождь',snow:'Снег',fog:'Туман',cloud:'Облачно',part:'Местами облачно',sun:'Ясно'};
const wIc=(k,n)=>{const sun=(x,y,r)=>n?`<path d="M${x+r*.9} ${y+r*.55}A${r} ${r} 0 1 1 ${x-r*.1} ${y-r}A${r*.8} ${r*.8} 0 0 0 ${x+r*.9} ${y+r*.55}z" fill="var(--moon)"/>`:`<circle cx="${x}" cy="${y}" r="${r}" fill="var(--sun)"/><g stroke="var(--sun)" stroke-width="2" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a=>`<path d="M${x} ${y-r-2.5}v-2.5" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>`;
 const cl=(y,f='var(--cloud)')=>`<path transform="translate(0 ${y})" d="M9 23a5.5 5.5 0 0 1-.3-11A7.5 7.5 0 0 1 23 10.5 6.3 6.3 0 0 1 23.5 23z" fill="${f}"/>`;
 return`<svg class="wi" viewBox="0 0 32 32" role="img" aria-label="${T(k=='sun'&&n?'Ясная ночь':WN[k])}">${{sun:sun(16,16,7),part:(n?sun(22,9,7):sun(21,11,5))+cl(3),cloud:cl(-1,'var(--cloud2)').replace('translate(0 -1)','translate(7 -3) scale(.8)')+cl(3),rain:cl(-3)+'<path d="M11 23l-1.5 4.500M16.5 23l-1.5 4.500M22 23l-1.5 4.5" stroke="var(--rain)" stroke-width="2.4" stroke-linecap="round"/>',snow:cl(-3)+'<path d="M10 25h.01M16 24h.01M22 25h.01M13 29h.01M19 29h.01" stroke="var(--rain)" stroke-width="3.2" stroke-linecap="round"/>',fog:cl(-4,'var(--cloud2)')+'<path d="M7 24h18M10 28.500h14" stroke="var(--cloud2)" stroke-width="2.4" stroke-linecap="round"/>',storm:cl(-3,'var(--cloud2)')+'<path d="M17 18l-5 6.500h4l-1.5 5 5.5-7h-4z" fill="var(--sun)"/>'}[k]}</svg>`};
const wNow=()=>{const n=W.now,hs=W.hs,a=hs.findIndex(x=>x.mm>=.2);let b=a;while(b>=0&&hs[b+1]&&hs[b+1].mm>=.2)b++;
 return{...n,k:wKind(n),hs,rain:a<0?T('Сутки без дождя'):`${T(wKind(hs[a])=='snow'?'Снег с':'Дождь с')} ${pad(hs[a].h)}:00 ${T('до')} ${pad((hs[b].h+1)%24)}:00`,mm:hs.reduce((s,x)=>s+x.mm,0),pmax:Math.max(...hs.map(x=>x.p))}};
const wDay=(d,i,t='Сегодня')=>i?up(fmt(new Date(d.date+'T00:00'),{weekday:'short'})):T(t);
const mmT=v=>v?ru(v,1):'0';
let wmode='h';
function weather(){if(!W){if(LIVE)return;W=sampleW()}const WD=W.days,n=wNow(),st=(l,v)=>`<div><small>${T(l)}</small><b>${v}</b></div>`,ms=T('м/с'),desc=T(n.k=='sun'&&n.n?'Ясная ночь':WN[n.k]);
 const cell=(a,ic,t,p,x='')=>`<li><small>${a}</small>${ic}<b>${t}</b><span class="pp${p>=50?' hi':''}">${p}%</span>${x}</li>`;
 $('wxhome').innerHTML=`<div class="wnow">${wIc(n.k,n.n)}<span class="big num">${n.t}°</span><span class="wd">${desc}<small>${T('Ощущается как 7°').replace(/\d+/,n.f)}</small></span></div>
 <p class="wrain">${drop}${n.rain}<a class="more" href="#money">${T('Подробнее')}</a></p>
 <div class="wst num">${st('Облачность',n.c+'%')}${st('Дождь',n.pmax+'%')}${st('Ветер',n.w+' '+ms)}${st('Влажность',n.hum+'%')}</div>
 <ul class="wstrip num">${wmode=='h'?n.hs.slice(1,8).map(x=>cell(pad(x.h),wIc(wKind(x),x.n),x.t+'°',x.p)).join(''):WD.map((d,i)=>cell(wDay(d,i,'Сег'),wIc(wKind(d,.5)),`${d.hi}° <i>${d.lo}°</i>`,d.p)).join('')}</ul>`;
 all('#wmode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.wm==wmode));
 const m=(l,v,s)=>`<div><small>${T(l)}</small><b>${v}</b><small>${s}</small></div>`;
 $('wxnow').innerHTML=`<div class="wnow">${wIc(n.k,n.n)}<span class="big num">${n.t}°</span><span class="wd">${desc}<small>${T('Ощущается как 7°').replace(/\d+/,n.f)}</small></span></div><p class="wrain">${drop}${n.rain}, ${mmT(n.mm)} ${T('мм')}</p>
 <div class="wm num">${m('Облачность',n.c+'%',T(n.c>70?'Почти всё небо':n.c>25?'Часть неба':'Небо чистое'))}${m('Осадки за 24 часа',mmT(n.mm)+' '+T('мм'),T('Вероятность')+' '+n.pmax+'%')}${m('Ветер',n.w+' '+ms,T(SIDE[Math.round(n.dir/45)%8])+', '+T('порывы')+' '+n.g)}${m('Влажность',n.hum+'%',T('Точка росы')+' '+n.dew+'°')}${m('Давление',n.press+' '+T('гПа'),T(n.trend<0?'Падает':n.trend>0?'Растёт':'Без изменений'))}${m('Видимость',n.vis==null?'—':n.vis+' '+T('км'),n.vis==null?'':lvl(n.vis,[[2,'Плохая'],[8,'Средняя'],[1e9,'Хорошая']]))}${m('УФ-индекс',n.uv,lvl(n.uv,[[2,'Низкий'],[5,'Средний'],[7,'Высокий'],[1e9,'Очень высокий']]))}${m('Воздух',n.aqi==null?'—':n.aqi+' AQI',n.aqi==null?'':lvl(n.aqi,[[40,'Хороший'],[60,'Средний'],[80,'Плохой'],[1e9,'Очень плохой']]))}${m('Солнце',hm(W.up)+' – '+hm(W.dn),T('Восход и закат'))}</div>`;
 const H=n.hs,ts=H.map(x=>x.t),lo=Math.min(...ts),hi=Math.max(...ts),y=t=>74-(t-lo)/(hi-lo||1)*44,row=(l,f,c='')=>`<tr class="${c}"><th scope="row">${T(l)}</th>${H.map(f).join('')}</tr>`;
 $('wxhours').innerHTML=`<table class="num"><thead><tr><th>${T('Время')}</th>${H.map((x,i)=>`<th scope="col">${i?pad(x.h):T('Сейчас')}</th>`).join('')}</tr></thead><tbody>
 <tr><th scope="row">${T('Небо')}</th>${H.map(x=>`<td>${wIc(wKind(x),x.n)}</td>`).join('')}</tr>
 <tr><th scope="row">${T('Температура')}</th><td colspan="24" class="wt"><svg viewBox="0 0 240 90" preserveAspectRatio="none" aria-hidden="true"><path d="${H.map((x,i)=>(i?'L':'M')+(i*10+5)+' '+y(x.t)).join('')}" fill="none" stroke="var(--go)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>${H.map((x,i)=>`<b style="left:${(i+.5)/24*100}%;top:${y(x.t)-24}px">${x.t}°</b>`).join('')}</td></tr>
 ${row('Облачность',x=>`<td><i class="cc" style="opacity:${.12+x.c/115}"></i>${x.c}%</td>`)}
 ${row('Вероятность дождя',x=>`<td class="rp"><span><i style="height:${x.p}%"></i></span>${x.p}%</td>`)}
 ${row('Осадки, мм',x=>`<td class="${x.mm?'':'dim'}">${x.mm?ru(x.mm,1):'0'}</td>`)}
 ${row('Ветер, м/с',x=>`<td>${x.w}</td>`)}</tbody></table>`;
 const mn=Math.min(...WD.map(d=>d.lo)),mx=Math.max(...WD.map(d=>d.hi));
 $('wxdays').innerHTML=`<table class="num"><thead><tr><th>${T('День')}</th><th></th><th>${T('Температура')}</th><th>${T('Облачность')}</th><th>${T('Дождь')}</th><th>${T('Осадки')}</th><th>${T('Ветер')}</th><th>${T('УФ-индекс')}</th></tr></thead><tbody>${WD.map((d,i)=>{const k=wKind(d,.5);return`<tr><th scope="row">${wDay(d,i)}</th><td class="wk">${wIc(k)}<span>${T(WN[k])}</span></td><td><div class="wr2"><small>${d.lo}°</small><div class="bar"><i class="hot" style="left:${(d.lo-mn)/(mx-mn||1)*100}%;width:${(d.hi-d.lo)/(mx-mn||1)*100}%"></i></div><b>${d.hi}°</b></div></td><td>${d.c}%</td><td><div class="wr2 w1"><div class="bar"><i style="width:${d.p}%;background:var(--rain)"></i></div><b>${d.p}%</b></div></td><td>${mmT(d.mm)} ${T('мм')}</td><td>${d.w} ${ms}<small> ${T('до')} ${d.g}</small></td><td>${d.uv}</td></tr>`}).join('')}</tbody></table>`}
const drop='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1.500C10.5 5 12.5 7.5 12.5 10a4.5 4.5 0 0 1-9 0C3.5 7.5 5.5 5 8 1.500z" fill="var(--rain)"/></svg>';
document.addEventListener('click',e=>{const m=e.target.closest('[data-wm]');if(m){wmode=m.dataset.wm;weather()}});
