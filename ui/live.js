/* Настоящая программа: установленные приложения, запуск, копии, погода, курсы и новости. */
/* имя в Yupi, буквы, цвет, группа, на главной; образец сравнивается со строкой «название|id» */
const KNOW=[[/^Google Chrome\|/,0],[/^Telegram( Desktop)?\|/,1],[/^(Mozilla )?Firefox\|/,2],[/^KeePassXC\|/,3],[/\|Microsoft\.Windows\.Explorer$/,4],[/WindowsCalculator_/,5],[/\|Microsoft\.WindowsTerminal_/,6],[/\|Microsoft\.VisualStudioCode$/,7],[/OUTLOOK\.EXE/,8],[/WINWORD\.EXE/,9],[/\.EXCEL\.EXE/,10],[/WindowsNotepad_/,11],[/^Adobe Premiere Pro/,12],[/^Adobe Photoshop/,13],[/^DaVinci Resolve\|/,14],[/^Steam\|/,15],[/^Spotify\|/,16],[/^VLC media player\|/,17]];
function takeApps(list){const names=new Set,out=[],rest=[];list=[...list].sort((a,b)=>a.name.localeCompare(b.name)||(a.id<b.id?-1:1));
 const left=new Set(list);for(const[re,i]of KNOW){const p=list.find(p=>left.has(p)&&!p.id.startsWith('file:')&&re.test(p.name+'|'+p.id)),a=SAMPLE[i];if(p&&a){left.delete(p);names.add(a[0]);out.push([a[0],a[1],a[2],a[3],a[4],p.id,p.icon,p.name])}}
 for(const p of left){let n=p.name,k=2;while(names.has(n))n=`${p.name} (${k++})`;names.add(n);rest.push([n,[...n].slice(0,2).join(''),pal[[...n].reduce((s,c)=>s+c.charCodeAt(0),0)%pal.length],p.id.startsWith('file:')?'Добавленные':'Остальные',0,p.id,p.icon,p.name])}
 rest.sort((a,b)=>(a[3]=='Остальные')-(b[3]=='Остальные'));apps=[...out,...rest];favN=get('favs',apps.filter(a=>a[4]).map(a=>a[0]));drawFav();groups();drawSets();if($('wiz').open)wiz()}
async function loadApps(){if(CACHED.length)takeApps(CACHED);let L;try{L=await call('programs')}catch{return say('Не удалось получить список программ')}
 const old=new Map(CACHED.map(a=>[a.id,a.icon]));L.forEach(a=>a.icon??=old.get(a.id));takeApps(L);
 const need=L.filter(a=>a.icon==null).sort((a,b)=>(apps.findIndex(x=>x[5]==a.id))-(apps.findIndex(x=>x[5]==b.id)));
 for(let i=0;i<need.length;i+=12){const part=need.slice(i,i+12);let r;try{r=await call('program_icons',part.map(a=>a.id))}catch{return}part.forEach(a=>{a.icon=r[a.id]||'';const x=apps.find(x=>x[5]==a.id);if(x)x[6]=a.icon});drawFav();groups();if(!$('dlg').open)drawSets()}}
/* программы, которые выбрали файлом; новые сразу попадают на главную */
async function addOwn(){let r;try{r=await call('add_programs')}catch{return say('Не удалось добавить программу')}if(!r)return;takeApps(r.apps);
 const n=apps.filter(a=>r.ids.includes(a[5])).map(a=>a[0]);favN=[...new Set([...favN,...n])];put('favs',favN);drawFav();if($('pl'))$('pf').oninput();say(n.length==1?'Добавлено на главную: '+n[0]:'Добавлено на главную программ: '+n.length)}
function ownDlg(){const L=apps.filter(a=>a[3]=='Добавленные'),gone=new Set;modal('Добавленные программы','<ul class="li wide tall" id="ol"></ul><p class="dim wide">Если убрать программу из списка, сама она останется на компьютере.</p>',()=>{(async()=>{
  const names={};L.forEach((a,i)=>{if(!gone.has(i))names[a[5]]=$('on'+i).value.trim()||a[7]});let r;try{r=await call('edit_programs',names)}catch{return say('Не удалось сохранить')}
  takeApps(r);const to=new Map(L.map(a=>[a[0],apps.find(x=>x[5]==a[5])?.[0]])),mv=l=>l.map(n=>to.has(n)?to.get(n):n).filter(Boolean);favN=mv(favN);put('favs',favN);sets=sets.map(s=>({...s,i:mv(s.i)}));drawSets();drawFav();say('Сохранено')})()});
 $('ol').innerHTML=L.map((a,i)=>`<li>${ic(a)}<input class="nm" id="on${i}" value="${esc(a[7])}" title="${esc(a[5].slice(5))}" aria-label="Название"><button type="button" class="x" data-ox="${i}" aria-label="Убрать из списка">✕</button></li>`).join('');
 $('ol').onclick=e=>{const b=e.target.closest('[data-ox]');if(b){gone.add(+b.dataset.ox);b.closest('li').hidden=true}}}
$('aown').onclick=addOwn;document.addEventListener('click',e=>{if(e.target.closest('[data-own]'))ownDlg();if(e.target.closest('[data-aown]'))addOwn()});
async function runApp(n){const a=apps.find(a=>a[0]==n);if(!a)return say('Не найдено на этом компьютере: '+n);say('Запуск: '+T(n));
 let r;try{r=await call('launch',a[5])}catch{r='missing'}if(r=='shown')say('Уже открыто: '+T(n));if(r=='missing')say('Не удалось запустить: '+T(n))}
async function runSet(s){const items=[],no=[];for(const n of s.i){const a=apps.find(a=>a[0]==n),w=sites.find(x=>x[0]==n);if(a)items.push({app:a[5],name:n});else if(w)items.push({url:w[1],name:n});else no.push(n)}
 say('Запуск: '+s.n);let bad=[];if(items.length)try{bad=await call('launch_set',items)}catch{bad=items.map(x=>x.name)}no.push(...bad);if(no.length)say('Не найдено на этом компьютере: '+no.map(T).join(', '))}

/* копия и восстановление */
const drawBak=()=>{const t=get('bak',0);$('bakt').textContent=t?'Последняя: '+fmt(new Date(t),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Копий пока нет'};drawBak();
SHOW.backup=async()=>{if(!await flush())return;const r=await call('backup');if(!r)return;if(r.error)return say(r.error);put('bak',Date.now());drawBak();say('Копия сохранена')};
SHOW.restore=()=>modal('Восстановить из копии?','<p class="wide">Текущие данные сначала сохранятся в отдельную копию.</p>',()=>{(async()=>{if(!await flush())return;holdSave=true;let r;try{r=await call('restore')}catch{r={error:'Не удалось восстановить данные'}}if(r?.ok)return location.reload();holdSave=false;flush();if(r?.error)say(r.error)})()},'Выбрать файл');

/* версия, обновление, автозапуск, трей */
let updating1=false;
const updDlg=u=>modal('Доступна версия '+esc(u.version),`<ul class="dots wide" translate="no">${u.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul><small class="wide">Перед установкой Yupi сделает копию данных</small>`,()=>{(async()=>{if(updating1)return;updating1=true;say('Загружаю обновление…');let r;try{if(!await flush())throw 0;r=await call('update_install')}catch{r={error:'Не удалось загрузить обновление'}}updating1=false;$('updt').textContent='Проверка при запуске';if(r?.error)say(r.error)})()},'Обновить');
async function checkUpd(loud){if(updating1)return;let r;try{r=await call('update_check')}catch{r={error:'Нет связи с GitHub'}}
 if(r.error||!r.ok){if(loud)say(r.error||'У тебя последняя версия');return}
 $('updt').textContent='Доступна версия '+r.ok.version;if(loud||get('updseen','')!=r.ok.version&&!$('dlg').open&&!$('wiz').open){put('updseen',r.ok.version);updDlg(r.ok)}}
SHOW.upd=()=>checkUpd(true);
window.updating=p=>{$('updt').textContent=`Загружаю обновление: ${p} %`;if(p==100)say('Устанавливаю обновление. Yupi откроется сам')};
window.trayed=()=>call('toast',T('Yupi работает в трее'),T('Напоминания продолжают приходить. Закрыть совсем: правая кнопка на значке, «Выйти».'));
$('auto').onchange=async()=>{$('auto').checked=await call('autostart',$('auto').checked)};

/* погода, курсы, новости */
const asked={},stamps={};
/* force: по кнопке, даже если ответ ещё свежий. Возвращает ошибку или пустоту */
async function net(kind,arg,g,use,old,force=false){const me=asked[kind]=(asked[kind]||0)+1;
 const show=r=>{if(!r.data||Date.now()/1e3-r.at>old)return false;use(r.data);stamps[kind]=[r.at,!!r.error];state('',g);return true};let r;
 try{r=await call('live',kind,arg,true);if(me!=asked[kind])return;if(!show(r))state('load',g);r=await call('live',kind,arg,false,force)}catch{r={error:'err'}}
 if(me!=asked[kind])return;if(!show(r))state(r.error||'err',g);drawStamp();return r.error||(r.data?'':'err')}
const drawStamp=()=>{const f=(k)=>{const s=stamps[k];if(!s)return'';const d=new Date(s[0]*1e3),t=(key(d)==key(new Date)?'':fmt(d,{day:'numeric',month:'short'})+', ')+hm(d.getHours()*60+d.getMinutes());return s[1]?'Нет связи, данные на '+t:'Обновлено: '+t};$('mstamp').textContent=f('weather');$('nstamp').textContent=f('news')};
const netW=f=>{const c=$('city').value.trim();if(!c){asked.weather=(asked.weather||0)+1;return state('Город не выбран','w')}return net('weather',[c,lang],'w',d=>{W=d;weather()},3*3600,f===true)};
const netR=f=>net('rates',null,'r',d=>{for(const c in d.ser){ser[c]=d.ser[c];E[c]=ser[c][29];R[c]=1/E[c]}curs();money();chart();conv()},9e9,f);
const netC=async f=>{const drawC1=()=>{curs();money();chart();conv()};const bad=await net('crypto',null,'c',d=>{cry=d;cryBad=false;drawC1()},86400,f);if(!cry.BTC){cryBad=true;drawC1()}return bad};
const netN=()=>net('news',nmy.filter(s=>s[5]),'n',d=>{NEWS=d.items;news()},9e9);
const netP=async()=>{for(const c of[true,false]){let r;try{r=await call('live','popular',null,c)}catch{return}if(r.data&&key(new Date(r.at*1e3))==key(today())){for(const k in r.data)NPOP[k][3]=r.data[k];npop()}}};
const FRESHEN={n:()=>{netP();return[netN()]},r:()=>[netR(true),netC(true)],rw:()=>[netW(true),netR(true),netC(true)]};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-fresh]');if(!b||b.disabled)return;b.disabled=true;let bad;
 try{bad=(await Promise.all(FRESHEN[b.dataset.fresh]())).find(x=>x)}finally{b.disabled=false}
 say(bad=='off'?'Нет интернета':bad=='err'?'Не удалось обновить':bad||(b.dataset.fresh=='n'?'Новости обновлены':b.dataset.fresh=='r'?'Курсы обновлены':'Погода и курсы обновлены'))});
const netAll=()=>{netW();netR();netC();netN();netP()};
let cityT;$('city').addEventListener('input',()=>{clearTimeout(cityT);cityT=setTimeout(netW,900)});
addEventListener('online',netAll);
async function addFeed(u,topic){say('Ищу ленту новостей…');let r;try{r=await call('find_feed',u)}catch{r={error:'Сайт не открылся. Проверь адрес'}}if(r.error)return say(r.error);
 if(nsrc().some(s=>s[5]==r.feed))return say('Такой источник уже есть');nmy.push(['+'+Date.now(),r.name,r.url,topic,r.icon,r.feed]);put('nmy',nmy);news();say('Источник добавлен');netN()}
let day0=key(today()),ticks=0;setInterval(()=>{ticks++;if(key(today())!=day0){day0=key(today());cal();drawT();netAll()}if(ticks%15==0)netW();if(ticks%10==0){netN();netP()}if(ticks%5==0)netC();if(ticks%60==0)netR()},6e4);
window.remind=remind;window.clipped=clipped;window.monitored=monitored;window.hostsDown=hostsDown;window.expiring=expiring;netAll();loadApps();fill();if(FIRST){ws=0;wiz()}
call('started').then(r=>{sleeping(r.hidden);$('ver').textContent='Версия '+r.version;$('auto').checked=r.autostart;if(r.returned)say('Обновление не удалось. Вернулась прежняя версия');else checkUpd()});setInterval(checkUpd,216e5);
