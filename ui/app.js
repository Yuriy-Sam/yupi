const $=i=>document.getElementById(i),all=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pad=n=>String(n).padStart(2,'0'),key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const hm=m=>pad(Math.floor(m/60)%24)+':'+pad(m%60),mins=()=>{const d=new Date;return d.getHours()*60+d.getMinutes()};
const up=s=>s[0].toUpperCase()+s.slice(1),fmt=(d,o)=>d.toLocaleDateString(LOC[lang],o);
const press=(box,f)=>all('button',box).forEach(b=>b.setAttribute('aria-pressed',!!f(b)));
let tt;const say=s=>{$('toast').textContent=s;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,2600)};

const views={home:'Главная',apps:'Программы',calendar:'Календарь',notes:'Заметки',news:'Новости',money:'Погода и курсы',files:'PDF и файлы',admin:'Админ',clip:'Буфер и скриншот',system:'Система',trash:'Корзина',options:'Настройки'};
$('nav').insertAdjacentHTML('beforeend',Object.entries(views).map(([k,v])=>`<a href="#${k}" class="${k=='files'?'gap':k=='trash'?'end':''}" title="${v}" aria-label="${v}"><svg class="i"><use href="#i-${k}"/></svg><span>${v}</span></a>`).join(''));

/* имя, буквы, цвет, группа, избранное */
const SAMPLE=[['Chrome','Ch','#1a73e8','Интернет',1],['Telegram','Te','#1c8fc9','Интернет',1],['Firefox','Fi','#c2410c','Интернет'],['KeePassXC','KX','#3f7d20','Утилиты',1],['Проводник','Пр','#a16207','Утилиты',1],['Калькулятор','Ка','#475569','Утилиты'],['Терминал','>_','#27272a','Утилиты',1],['VS Code','VS','#0369a1','Работа',1],['Outlook','Ou','#0a62b8','Работа',1],['Word','W','#1d4ed8','Работа',1],['Excel','X','#15803d','Работа',1],['Блокнот','Бл','#0e7490','Работа'],['Premiere Pro','Pr','#6d28d9','Монтаж',1],['Photoshop','Ps','#0369a1','Монтаж',1],['DaVinci Resolve','Da','#be185d','Монтаж'],['Steam','St','#1e3a5f','Отдых'],['Spotify','Sp','#15803d','Отдых',1],['VLC','VL','#c2410c','Отдых']];
const DSITES=[['YouTube','https://www.youtube.com','Видео'],['Twitch','https://www.twitch.tv','Видео'],['Netflix','https://www.netflix.com','Видео'],['Кинопоиск','https://www.kinopoisk.ru','Видео'],['Telegram Web','https://web.telegram.org','Общение'],['WhatsApp','https://web.whatsapp.com','Общение'],['Discord','https://discord.com/app','Общение'],['Instagram','https://www.instagram.com','Общение'],['Facebook','https://www.facebook.com','Общение'],['Reddit','https://www.reddit.com','Общение'],['Google Drive','https://drive.google.com','Работа'],['OneDrive','https://onedrive.live.com','Работа'],['GitHub','https://github.com','Работа'],['Stack Overflow','https://stackoverflow.com','Работа'],['Figma','https://www.figma.com','Работа'],['Notion','https://www.notion.so','Работа'],['LinkedIn','https://www.linkedin.com','Работа'],['Claude','https://claude.ai','ИИ'],['ChatGPT','https://chatgpt.com','ИИ'],['Gemini','https://gemini.google.com','ИИ'],['Perplexity','https://www.perplexity.ai','ИИ'],['Amazon','https://www.amazon.com','Покупки'],['AliExpress','https://www.aliexpress.com','Покупки'],['eBay','https://www.ebay.com','Покупки'],['Википедия','https://ru.wikipedia.org','Справка'],['Переводчик','https://translate.google.com','Справка'],['Карты','https://maps.google.com','Справка'],['Booking','https://www.booking.com','Справка']];
let sites=get('sites',DSITES.map(x=>[...x]));
const eng={g:['Google','https://www.google.com/search?q='],y:['YouTube','https://www.youtube.com/results?search_query='],w:['Википедия','https://ru.wikipedia.org/w/index.php?search='],d:['DuckDuckGo','https://duckduckgo.com/?q='],t:['Переводчик','https://translate.google.com/?sl=auto&tl=ru&text=']};
let apps=LIVE?[]:SAMPLE;
const ic=a=>a[6]?`<span class="ic own"><img src="${esc(a[6])}" alt=""></span>`:Object.hasOwn(window.APPLOGOS||{},a[0])?`<span class="ic own"><img src="${APPLOGOS[a[0]]}" alt=""></span>`:`<span class="ic" style="background:${a[2]}">${esc(a[1])}</span>`,own1=a=>a[3]=='Остальные'||a[3]=='Добавленные'?'translate="no"':'',tile=a=>`<button class="app" data-run="${esc(a[0])}" ${own1(a)} title="${esc(a[0])}">${ic(a)}${esc(a[0])}</button>`;
let favN=get('favs',apps.filter(a=>a[4]).map(a=>a[0]));const drawFav=()=>{$('favs').innerHTML=apps.filter(a=>favN.includes(a[0])).map(tile).join('')||'<p class="dim">Выбери программы в разделе «Программы»</p>'};drawFav();
/* сайты: плитки по категориям, правка и перетаскивание */
const hue={YouTube:'#d90000',Twitch:'#7c3aed',Netflix:'#b20710','Кинопоиск':'#c2410c','Telegram Web':'#1c8fc9',WhatsApp:'#15803d',Discord:'#4f5bd5',Instagram:'#be185d',Facebook:'#1666d8',Reddit:'#d93a00',GitHub:'#27272a',Claude:'#b8552f',ChatGPT:'#0f766e',LinkedIn:'#0a62b8'},pal=['#1d4ed8','#0f766e','#a16207','#be185d','#475569','#6d28d9','#c2410c','#3f7d20'];
/* s[3] — логотип: data-URI, 0 — выбрана буква, пусто — взять готовый или загрузить */
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}},ready=u=>Object.hasOwn(window.LOGOS||{},host(u))?LOGOS[host(u)]:'';
const letter=n=>`<span class="ic" style="background:${Object.hasOwn(hue,n)?hue[n]:pal[[...n].reduce((a,c)=>a+c.charCodeAt(0),0)%pal.length]}">${esc(([...n][0]||'?').toUpperCase())}</span>`,pic=i=>`<span class="ic pic"><img src="${esc(i)}" alt=""></span>`;
const sic=s=>{const i=s[3]===0?'':s[3]||ready(s[1]);return i?pic(i):letter(s[0])};
const api=()=>window.pywebview?.api?.site_info,info=async u=>{try{return await api()(u)}catch{return{name:'',icons:[]}}};
const norm=v=>{v=v.trim();if(!v)return'';if(!/^https?:\/\//i.test(v))v='https://'+v;return host(v).includes('.')?v:''};
let sc=get('scat','Все'),sed=false,si=-1,drag=-1;
const drawS=()=>{const cs=[...new Set(sites.map(s=>s[2]))];if(!cs.includes(sc))sc='Все';
 $('scats').innerHTML=['Все',...cs].map(c=>`<button data-sc="${esc(c)}" aria-pressed="${c==sc}">${esc(c)}</button>`).join('');
 $('sbox').classList.toggle('edit',sed);$('sedit').textContent=sed?'Готово':'Изменить';
 $('sites').innerHTML=sites.map((s,i)=>sc!='Все'&&s[2]!=sc?'':sed?`<div class="site" draggable="true" data-i="${i}"><button data-sed="${i}" aria-label="Изменить ${esc(s[0])}">${sic(s)}<span translate="no">${esc(s[0])}</span></button><button class="x" data-sdel="${i}" aria-label="Удалить ${esc(s[0])}">✕</button></div>`:`<a class="site" href="${esc(s[1])}" target="_blank" rel="noopener" title="${esc(s[1])}">${sic(s)}<span translate="no">${esc(s[0])}</span></a>`).join('')||'<p class="dim">Добавь первый сайт</p>'};drawS();
let myIcon='',iconT=0,cat0=['',''];
/* категория в форме показана на языке интерфейса, а хранится как была */
const cats=()=>{const cs=[...new Set(sites.map(s=>s[2]))];$('catlist').innerHTML=cs.map(c=>`<option value="${esc(T(c))}">`).join('')},catOf=v=>v==cat0[1]?cat0[0]:sites.map(s=>s[2]).find(c=>T(c)==v)||v;
/* адрес особого вида, например calculator://, разрешён, если его не меняли */
const addr=()=>{const v=$('surl').value.trim();return v&&sites[si]?.[1]==v?v:norm(v)};
let icons=[],icon,own=false,ask=0,at0,busy=false;
const drawL=()=>{const n=$('sname').value.trim(),u=addr();$('logos').innerHTML=!u?'<small>Введи адрес: логотип и название подставятся сами</small>':icons.map((x,i)=>`<button type="button" data-logo="${i}" aria-pressed="${icon===x}" aria-label="Логотип ${i+1}">${pic(x)}</button>`).join('')+`<button type="button" data-logo="-1" aria-pressed="${icon===0||!icon&&!busy}" aria-label="Буква вместо логотипа">${letter(n||host(u))}</button><small>${busy?'Ищу логотип и название…':icons.length?'Выбери логотип или букву':api()?'Логотип не нашёлся, будет буква':'Логотип загрузится в самой программе'}</small>`};
const look=async()=>{const u=addr(),me=++ask;icons=myIcon?[myIcon]:[];icon=myIcon||undefined;busy=false;if(u&&ready(u)){icons.push(ready(u));icon??=icons[0]}
 if(u&&!own){const k=sites.find(s=>host(s[1])==host(u));if(!api())$('sname').value=k?k[0]:up(host(u).split('.')[0])}
 if(!host(u).includes('.')||!api())return drawL();busy=true;drawL();const r=await info(u);if(me!=ask)return;busy=false;icons=[...new Set([...icons,...r.icons])];icon??=icons[0];if(!own&&r.name)$('sname').value=r.name;drawL()};
$('surl').oninput=()=>{ask++;clearTimeout(at0);at0=setTimeout(look,600)};$('sname').oninput=()=>{own=!!$('sname').value.trim();drawL()};
const shut=()=>{ask++;clearTimeout(at0);busy=false;$('fsite').hidden=true};
const sform=i=>{shut();si=i;const s=sites[i]||['','',sc=='Все'?'':sc];$('sname').value=s[0];$('surl').value=s[1];cat0=[s[2],T(s[2])];$('scat').value=cat0[1];cats();myIcon='';$('sicon').value='';own=i>=0;$('fsite').hidden=false;$('surl').focus();
 icons=[];icon=undefined;if(i<0)return drawL();const keep=s[3];look().then(()=>{});if(keep===0)icon=0;else if(keep){icons=[keep,...icons.filter(x=>x!=keep)];icon=keep}drawL()};
/* своя иконка по ссылке; true, если ссылки нет или картинка загрузилась */
const takeIcon=async()=>{clearTimeout(iconT);const v=$('sicon').value.trim();if(!v){if(myIcon){icons=icons.filter(x=>x!=myIcon);if(icon==myIcon)icon=icons[0];myIcon='';drawL()}return true}
 if($('sicon').dataset.ok==v&&myIcon)return true;let r;if(LIVE){try{r=await call('icon_url',v)}catch{r={error:'Картинка не загрузилась. Проверь ссылку'}}}else r={ok:v};
 if($('sicon').value.trim()!=v)return false;if(r.error){say(r.error);return false}icons=[r.ok,...icons.filter(x=>x!=myIcon&&x!=r.ok)];myIcon=icon=r.ok;$('sicon').dataset.ok=v;drawL();return true};
$('sicon').oninput=()=>{clearTimeout(iconT);iconT=setTimeout(takeIcon,700)};
$('sadd').onclick=()=>sform(-1);$('scancel').onclick=shut;$('sedit').onclick=()=>{sed=!sed;shut();drawS()};
/* логотипы, которых ещё нет, загружаются в фоне */
const fill=async()=>{if(!api())return;for(const s of [...sites]){if(s[3]!==undefined&&s[3]!==null||ready(s[1]))continue;const r=await info(s[1]);if(r.icons[0]&&sites.includes(s)&&s[3]==null){s[3]=r.icons[0];put('sites',sites);drawS()}}};
$('fsite').onsubmit=async e=>{e.preventDefault();const u=addr();if(!u)return say('Проверь адрес сайта');if(!await takeIcon()||$('fsite').hidden)return;
 const old=sites[si],s=[$('sname').value.trim()||up(host(u).split('.')[0]),u,catOf($('scat').value.trim())||'Разное'];if(icon!==undefined)s[3]=icon;else if(old&&host(old[1])==host(u)&&old[3])s[3]=old[3];
 if(si<0)sites.push(s);else sites[si]=s;put('sites',sites);if(sc!='Все')sc=s[2];shut();drawS();fill();say('Сохранено: '+s[0])};
const at=e=>e.target.closest('.site[data-i]');
$('sites').ondragstart=e=>{const t=at(e);if(t){drag=+t.dataset.i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','')}};
$('sites').ondragover=e=>{const t=at(e);if(drag<0||!t)return;e.preventDefault();all('.over',$('sites')).forEach(x=>x.classList.remove('over'));t.classList.add('over')};
$('sites').ondrop=e=>{const t=at(e);if(drag<0||!t)return;e.preventDefault();sites.splice(+t.dataset.i,0,sites.splice(drag,1)[0]);put('sites',sites);drag=-1;drawS()};
$('sites').ondragend=()=>{drag=-1;all('.over',$('sites')).forEach(x=>x.classList.remove('over'))};

const found=(a,f)=>(T(a[0])+' '+a[0]+' '+(a[7]||'')).toLowerCase().includes(f);
const groups=()=>{const f=$('af').value.trim().toLowerCase(),m=apps.filter(a=>found(a,f));$('groups').innerHTML=[...new Set(m.map(a=>a[3]))].map(g=>`<div class="p" style="margin-top:14px"><div class="row"><h2>${g}</h2>${g=='Добавленные'?'<button class="soft push" data-own="1">Изменить</button>':''}</div><div class="apps">${m.filter(a=>a[3]==g).map(tile).join('')}</div></div>`).join('')||'<p style="margin-top:20px">Такой программы нет в списке.</p>'};
$('af').oninput=groups;groups();

/* строка команд */
let sel=0;
const hits=()=>{const v=$('q').value.trim(),l=v.toLowerCase(),h=$('hits');h.hidden=!v;if(!v)return;
 const p=v.match(/^([gywdt])\s+(.+)/i),out=[];
 const web=(k,t)=>`<a href="${esc(eng[k][1]+encodeURIComponent(t))}" target="_blank" rel="noopener"><svg class="i"><use href="#i-find"/></svg>${esc(t)}<small>${eng[k][0]}</small></a>`;
 if(p)out.push(web(p[1].toLowerCase(),p[2]));
 else{apps.filter(a=>found(a,l)).slice(0,4).forEach(a=>out.push(`<button data-run="${esc(a[0])}">${ic(a)}<span ${own1(a)}>${esc(a[0])}</span><small>Запустить</small></button>`));
 sites.filter(s=>s[0].toLowerCase().includes(l)).slice(0,3).forEach(s=>out.push(`<a href="${esc(s[1])}" target="_blank" rel="noopener">${sic(s)}${esc(s[0])}<small>Сайт</small></a>`));
 for(const k in eng)out.push(web(k,v).replace('</small>',` · ${k}</small>`))}
 h.innerHTML=out.join('');sel=0;mark()};
const mark=()=>[...$('hits').children].forEach((e,i)=>{e.classList.toggle('on',i==sel);if(i==sel)e.scrollIntoView({block:'nearest'})});
$('q').oninput=hits;$('q').onfocus=hits;
$('q').onkeydown=e=>{const n=$('hits').children.length;if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();if(n){sel=(sel+(e.key=='ArrowDown'?1:n-1))%n;mark()}}if(e.key=='Enter'&&!$('hits').hidden)$('hits').children[sel]?.click();if(e.key=='Escape'){$('q').value='';hits()}};
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.code=='KeyK'){e.preventDefault();$('q').focus()}});

/* события: d — сдвиг от сегодня, s и e — минуты */
const base=[[0,540,570,'Планёрка','o'],[0,690,750,'Созвон с командой','o'],[0,780,840,'Обед с Аней','g'],[0,960,1050,'Отчёт за месяц','o'],[0,1140,1230,'Спортзал','g'],[1,600,660,'Стоматолог','g'],[2,840,900,'Встреча с клиентом','o'],[4,1080,1200,'День рождения','g'],[7,540,570,'Планёрка','o'],[-3,660,720,'Звонок в банк','g'],[-6,900,960,'Обзор проекта','o'],[9,1140,1260,'Концерт','g']];
/* аккаунты Google: первый главный; у каждого свой цвет */
let cals=LIVE?[]:[{email:'Личный'},{email:'Рабочий'}];
const CC=['g','o','g2','g3','g4','g5'],ci=e=>Math.max(0,cals.findIndex(c=>c.email==e.a)),cc=e=>CC[ci(e)%6];
const calOpt=v=>cals.map(c=>`<option value="${esc(c.email)}" ${c.email==v?'selected':''}>${esc(c.email)}</option>`).join('');
const today=()=>plus(new Date,0);
let gev=[],mine=get('events',[]),gone=get('gone',[]);
const on=d=>{const k=key(d);return[...(LIVE?[]:base).map((b,i)=>({id:'b'+i,k:key(plus(today(),b[0])),s:b[1],e:b[2],t:b[3],c:'g',a:b[4]=='o'?'Рабочий':'Личный'})),...mine,...gev].filter(e=>e.k==k&&!gone.includes(e.id+e.k)).sort((a,b)=>a.s-b.s)};
let pick=today(),mode='month',mm=new Date(pick.getFullYear(),pick.getMonth(),1);
const mini=()=>{const sh=(mm.getDay()+6)%7,n=Math.ceil((sh+new Date(mm.getFullYear(),mm.getMonth()+1,0).getDate())/7)*7;
 $('miname').textContent=up(fmt(mm,{month:'long'}))+' '+mm.getFullYear();
 $('mini').innerHTML=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<small>${d}</small>`).join('')+Array.from({length:n},(_,i)=>{const d=plus(mm,i-sh),ev=on(d);return`<button data-mday="${i-sh}" class="${d.getMonth()!=mm.getMonth()?'out ':''}${ev.length?'has ':''}${key(d)==key(today())?'today':''}" title="${esc(ev.map(e=>(e.all?'':hm(e.s)+' ')+e.t).join('\n'))}" aria-label="${fmt(d,{day:'numeric',month:'long'})}, событий: ${ev.length}"><b>${d.getDate()}</b><span>${CC.filter(c=>ev.some(e=>cc(e)==c)).slice(0,4).map(c=>`<i class="${c}"></i>`).join('')}</span></button>`}).join('')};
const own2=LIVE?'translate="no"':'',span=e=>e.all?T('Весь день'):hm(e.s)+'–'+hm(e.e);
const dropEv=e=>{if(e.id[0]=='g')gDelete(e);else if(e.id[0]=='m'){mine=mine.filter(x=>x.id!=e.id);put('events',mine)}else{gone.push(e.id+e.k);put('gone',gone)}};
const cal=()=>{mini();const f=new Date(pick.getFullYear(),pick.getMonth(),1),mon=d=>plus(d,-((d.getDay()+6)%7)),wk=mode=='week',st=mon(wk?pick:f),n=Math.ceil(((f.getDay()+6)%7+new Date(f.getFullYear(),f.getMonth()+1,0).getDate())/7)*7,DN=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
 $('mname').textContent=up(fmt(pick,{month:'long'}))+' '+pick.getFullYear();press($('mode'),b=>b.dataset.m==mode);$('month').hidden=wk;$('week').hidden=!wk;
 if(!wk){$('month').innerHTML=DN.map(d=>`<small>${d}</small>`).join('')+Array.from({length:n},(_,i)=>{const d=plus(st,i),ev=on(d);return`<button data-day="${i}" class="${d.getMonth()!=pick.getMonth()?'out ':''}${key(d)==key(today())?'today':''}" aria-pressed="${key(d)==key(pick)}" aria-label="${fmt(d,{day:'numeric',month:'long'})}"><b>${d.getDate()}</b>${ev.slice(0,2).map(e=>`<i class="${cc(e)}" ${own2}>${esc(e.t)}</i>`).join('')}${ev.length>2?`<small>+${ev.length-2}</small>`:''}</button>`}).join('');
 all('[data-day]',$('month')).forEach(b=>b.onclick=()=>{pick=plus(st,+b.dataset.day);cal()})}
 else{const W1=DN.map((_,i)=>on(plus(st,i))),D=W1.map(d=>d.filter(e=>!e.all)),A=Math.min(8,...D.flat().map(e=>Math.floor(e.s/60))),Z=Math.max(21,...D.flat().map(e=>Math.ceil(e.e/60))),y=m=>(m/60-A)*44;
 $('week').innerHTML=`<div class="wkg"><div class="wkh" style="border-left:0"></div>${DN.map((d,i)=>`<div class="wkh ${key(plus(st,i))==key(today())?'t':''}"><span>${d}</span> <b>${plus(st,i).getDate()}</b>${W1[i].filter(e=>e.all).map(e=>`<i class="wall ${cc(e)}" title="${esc(e.t)}" ${own2}>${esc(e.t)}</i>`).join('')}</div>`).join('')}<div class="hrs num">${Array.from({length:Z-A},(_,i)=>`<span>${A+i}</span>`).join('')}</div>${D.map((ev,i)=>{const ends=[],L=ev.map(e=>{let r=ends.findIndex(t=>t<=e.s);if(r<0)r=ends.length;ends[r]=e.e;return r}),W=100/Math.max(1,ends.length);return`<div class="wkc" data-wd="${i}" style="height:${(Z-A)*44}px">${ev.map((e,k)=>`<button class="${cc(e)}" data-we="${k}" style="top:${y(e.s)}px;height:${Math.max(22,y(e.e)-y(e.s))}px;left:${L[k]*W}%;width:${W}%" title="${hm(e.s)}–${hm(e.e)}" ${own2}>${esc(e.t)}</button>`).join('')}${key(plus(st,i))==key(today())&&mins()>=A*60&&mins()<=Z*60?`<div class="nl" style="top:${y(mins())}px"></div>`:''}</div>`}).join('')}</div>`;
 all('.wkc',$('week')).forEach((c,i)=>c.onclick=e=>{pick=plus(st,i);const b=e.target.closest('button');if(b)evDlg(D[i][b.dataset.we]);else evDlg(0,pick,Math.floor((e.clientY-c.getBoundingClientRect().top)/44+A)*60);cal()})}
 const ag=on(pick);$('dname').textContent=up(fmt(pick,{weekday:'long',day:'numeric',month:'long'}));
 $('agenda').innerHTML=ag.map((e,i)=>`<li><button class="ev1" data-ae="${i}"><span class="tag ${cc(e)}"></span><span><span ${own2}>${esc(e.t)}</span><br><small class="num">${span(e)}, ${cals.length>1?esc(cals[ci(e)].email):'Google'}</small></span></button></li>`).join('')||'<li class="dim">Свободный день</li>';all('[data-ae]',$('agenda')).forEach(b=>b.onclick=()=>evDlg(ag[b.dataset.ae]))};
/* дата и время из текста на трёх языках */
const DW={'послезавтра':2,'завтра':1,'сегодня':0,prekosutra:2,preksjutra:2,sjutra:1,sutra:1,danas:0,'day after tomorrow':2,tomorrow:1,today:0};
/* время через n минут от этой: вверх до целой минуты, чтобы не напомнить раньше */
const soon=n=>{const x=new Date(Math.ceil(Date.now()/6e4+n)*6e4);return{d:plus(x,0),s:x.getHours()*60+x.getMinutes()}},soonT=n=>{const x=soon(n);return key(x.d)+'T'+hm(x.s)};
const when=t=>{const z=t.match(/(?:^|\s)(?:через|za|in)\s+(\d{1,4})\s*(мин[а-я]*|min[a-z]*|час[а-я]*|ч|sat[a-z]*|h|hours?)\.?(?=\s|$)/i);if(z&&+z[1]){const x=soon(z[1]*(/^m|^м/i.test(z[2])?1:60)),r=t.replace(z[0],' ').replace(/\s+/g,' ').trim();return{...x,any:true,day:true,t:r?up(r):T('Событие')}}
 let d=today(),any=false,s=540;const m=t.match(/послезавтра|завтра|сегодня|prekosutra|preksjutra|sjutra|sutra|danas|day after tomorrow|tomorrow|today/i);if(m){d=plus(d,DW[m[0].toLowerCase()]);t=t.replace(m[0],'');any=true}
 const h=t.match(/(?:^|\s)(?:(?:в|u|at)\s+)?([01]?\d|2[0-3])[:.]([0-5]\d)(?=\s|$)/i);if(h){s=h[1]*60+ +h[2];t=t.replace(h[0],' ');any=true}t=t.replace(/\s+/g,' ').trim();return{d,s,any,day:!!m,t:t?up(t):T('Событие')}};
$('fev').onsubmit=e=>{e.preventDefault();const v=$('quick').value.trim();if(!v)return;const w=when(v),d=w.day?w.d:pick;mine.push({id:'m'+Date.now(),k:key(d),s:w.s,e:Math.min(1439,w.s+60),t:w.t,c:'g',a:$('cal').value});put('events',mine);$('quick').value='';pick=d;cal();say('Сохранено')};

let todos=get('todos',LIVE?[]:[[T('Оплатить интернет'),0,key(plus(today(),1))+'T09:00','month'],[T('Продлить страховку'),0,key(plus(today(),4))+'T12:00',''],[T('Забрать посылку'),1]]);
/* следующая дата дела с повтором, уже в будущем */
const nextRep=t=>{const a=new Date(t[2]),now=new Date;let d=a,n=0;do{n++;d=t[3]=='day'||t[3]=='week'?new Date(a.getFullYear(),a.getMonth(),a.getDate()+n*(t[3]=='day'?1:7),a.getHours(),a.getMinutes()):(()=>{const m=a.getMonth()+n*(t[3]=='year'?12:1),z=new Date(a.getFullYear(),m+1,0).getDate();return new Date(a.getFullYear(),m,Math.min(a.getDate(),z),a.getHours(),a.getMinutes())})()}while(d<=now);return key(d)+'T'+hm(d.getHours()*60+d.getMinutes())};
const wh=t=>{if(!t[2])return'';const d=new Date(t[2]),k=Math.round((plus(d,0)-today())/864e5);return`<span class="when ${!t[1]&&d<new Date?'late':''}"><span>${k==0?'Сегодня':k==1?'Завтра':up(fmt(d,{day:'numeric',month:'short'}))}</span>, ${t[2].slice(11,16)}${t[3]?` · <span>${{day:'Каждый день',week:'Каждую неделю',month:'Каждый месяц',year:'Каждый год'}[t[3]]}</span>`:''}</span>`};
const liT=(t,i)=>`<li><label class="${t[1]?'done':''}"><input type="checkbox" data-todo="${i}" ${t[1]?'checked':''}><span><span translate="no">${esc(t[0])}</span>${wh(t)}</span></label><button class="x" data-tb="${i}" aria-label="Напоминание и правка"><svg class="i"><use href="#i-bell"/></svg></button><button class="x" data-tdel="${i}" aria-label="Удалить дело">✕</button></li>`;
/* на главной дела в своём порядке, на вкладке сначала несделанные */
const drawT=()=>{const L=todos.map((t,i)=>[t[1],liT(t,i)]);all('.todos').forEach(u=>u.innerHTML=(u.id?L:[...L].sort((a,b)=>a[0]-b[0])).map(x=>x[1]).join('')||'<li class="dim">Список пуст</li>');all('.left').forEach(e=>e.textContent='Осталось: '+todos.filter(t=>!t[1]).length);put('todos',todos)};drawT();
for(const k of['','2'])$('ftodo'+k).onsubmit=e=>{e.preventDefault();const f=$('todo'+k),q=$('tmin'+k),v=f.value.trim();const n=Math.round(+q.value);if(v){const w=when(v),at=n>0?soonT(n):w.any?key(w.d)+'T'+hm(w.s):'';todos.push(at?[w.t,0,at,'']:[v,0]);f.value=q.value='';drawT();if(n>0)say('Напомню в '+at.slice(11))}};

const E={USD:1.17,CAD:1.54,UAH:48.1},R={EUR:1},ser={};for(const c in E)R[c]=1/E[c];
Object.keys(E).forEach((c,k)=>ser[c]=Array.from({length:30},(_,i)=>E[c]*(1+(Math.sin(i/3.1+k*2)-Math.sin(29/3.1+k*2))*.006+(i-29)*(k-1)*.0005)));
const path=(a,w,h,p=2)=>{const lo=Math.min(...a),hi=Math.max(...a);return a.map((v,i)=>(i?'L':'M')+(i/(a.length-1)*w).toFixed(1)+' '+(h-p-(v-lo)/(hi-lo||1)*(h-2*p)).toFixed(1)).join('')};
const ru=(n,d=2)=>n.toLocaleString(LOC[lang],{minimumFractionDigits:d,maximumFractionDigits:d});
/* к евро: сколько валюты дают за 1 EUR; к гривне: сколько гривен стоит 1 EUR, USD, CAD */
const PAIRS={EUR:['USD','CAD','UAH'],UAH:['EUR','USD','CAD'],Kripto:['BTC','ETH','SOL']};
/* цены монет в долларах за 30 дней; пусто, пока не загрузились */
let cry=LIVE?{}:Object.fromEntries([['BTC',49900],['ETH',1600],['SOL',60]].map(([c,v],k)=>[c,ser.USD.map((x,i)=>v*(1+Math.sin(i/2.3+k)*.03-Math.sin(29/2.3+k)*.03))])),cryBad=false;let rbase=get('rbase','EUR'),cur='USD';if(!PAIRS[rbase])rbase='EUR';
const line=c=>rbase=='Kripto'?cry[c]:rbase=='EUR'?ser[c]:ser.UAH.map((v,i)=>c=='EUR'?v:v/ser[c][i]);
const drawBase=()=>{if(!PAIRS[rbase].includes(cur))cur=PAIRS[rbase][0];all('.rbase').forEach(e=>e.innerHTML=Object.keys(PAIRS).map(b=>`<button data-rb="${b}" aria-pressed="${b==rbase}">${b=='Kripto'?'Крипто':b}</button>`).join(''));$('cur').innerHTML=PAIRS[rbase].map(c=>`<button data-c="${c}">${c}</button>`).join('')};drawBase();
document.addEventListener('click',e=>{const b=e.target.closest('[data-rb]')?.dataset.rb;if(b){rbase=b;put('rbase',b);drawBase();money();chart()}});
const money=()=>{weather();document.querySelector('.rates').innerHTML=rbase=='Kripto'&&!cry.BTC?`<p class="dim">${cryBad?'Курс криптовалют не загрузился':'Загружаю…'}</p>`:PAIRS[rbase].map(c=>{const a=line(c),p=(a[29]/a[22]-1)*100;return`<div class="rate"><span>${rbase=='EUR'?c:'1 '+c}</span><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${path(a,100,30)}" fill="none" stroke="var(--ink)" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg><b class="num">${rbase=='Kripto'?'$ ':''}${ru(a[29])}<small>${p<0?'−':'+'}${ru(Math.abs(p))}% за неделю</small></b></div>`}).join('');};money();
const chart=()=>{const s=$('chart'),w=s.clientWidth,h=230,a=line(cur);if(!a){$('ctitle').textContent=cryBad?'Курс криптовалют не загрузился':'Загружаю…';s.innerHTML='';press($('cur'),b=>b.dataset.c==cur);return}$('ctitle').textContent=rbase=='Kripto'?`1 ${cur} = ${ru(a[29])} USD`:rbase=='EUR'?`1 EUR = ${ru(a[29])} ${cur}`:`1 ${cur} = ${ru(a[29])} UAH`;press($('cur'),b=>b.dataset.c==cur);if(!w)return;const hi=Math.max(...a),lo=Math.min(...a),t=(x,y,v,n='start')=>`<text x="${x}" y="${y}" text-anchor="${n}" font-size="13" fill="var(--dim)">${v}</text>`;
 s.innerHTML=t(0,14,T('Максимум')+' '+ru(hi))+t(0,h-26,T('Минимум')+' '+ru(lo))+t(0,h-4,fmt(plus(today(),-29),{day:'numeric',month:'short'}))+t(w,h-4,T('Сегодня'),'end')+`<g transform="translate(0 26)"><path d="${path(a,w-8,150,6)}" fill="none" stroke="var(--ink)" stroke-width="2.5"/><circle cx="${w-8}" cy="${path(a,w-8,150,6).split(' ').pop()}" r="6" fill="var(--go)"/></g>`};
const ro=new ResizeObserver(chart);ro.observe($('chart'));
/* монеты появляются в конвертере, когда известна их цена */
const curs=()=>{for(const c in cry)R[c]=cry[c][29]*R.USD;for(const[i,d]of[['from','EUR'],['to','USD']]){const v=$(i).value||d;$(i).innerHTML=Object.keys(R).map(c=>`<option>${c}</option>`).join('');$(i).value=v}};curs();
/* мелкие суммы вроде 0,00026 BTC не округляем до нуля */
const num1=(v,d)=>v&&Math.abs(v)<1?v.toLocaleString(LOC[lang],{maximumSignificantDigits:4}):ru(v,d);
const conv=()=>{const n=parseFloat($('amt').value.replace(/\s/g,'').replace(',','.')),f=$('from').value,t=$('to').value;$('res').textContent=isNaN(n)?'Введи сумму':num1(n*R[f]/R[t],2)+' '+t;$('res1').textContent=isNaN(n)?'':`1 ${f} = ${num1(R[f]/R[t],4)} ${t}`};
['amt','from','to'].forEach(i=>$(i).oninput=conv);$('swap').onclick=()=>{const a=$('from').value;$('from').value=$('to').value;$('to').value=a;conv()};conv();


let notes=get('notes',LIVE?[]:[[T('Идеи для Yupi'),'USB-C\nHDMI\nNAS'],[T('Покупки'),'AA, AAA\nUSB-C']]),ni=0;
const newNote=(t='',b='')=>[t,b,'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)];
const nl=()=>{notes.forEach(n=>n[2]??=newNote()[2]);const f=$('nf').value.toLowerCase();$('nlist').innerHTML=notes.map((n,i)=>(n[0]+' '+n[1]).toLowerCase().includes(f)?`<button data-n="${i}" aria-pressed="${i==ni}" translate="no">${esc(n[0]||T('Без названия'))}<small>${esc(plain(n[1])||T('Пусто'))}</small></button>`:'').join('')||'<p class="dim">Ничего не найдено</p>';put('notes',notes.filter(n=>n[0]||n[1]))};
/* nopen и первый показ: notes.js */
let nid='';
const no=i=>{if(!notes.length)notes.push(newNote());ni=i;$('ntitle').value=notes[i][0];$('note').value=notes[i][1];nl();nopen(nid!=notes[i][2]);nid=notes[i][2]};
$('nf').oninput=nl;$('ntitle').oninput=$('note').oninput=()=>{notes[ni]=[$('ntitle').value,$('note').value,notes[ni][2]];nl()};
$('nadd').onclick=()=>{$('nf').value='';notes.unshift(newNote());no(0);$('ntitle').focus()};
$('ndel').onclick=()=>{const x=notes.splice(ni,1)[0];if(x[0]||x[1])bin('note',x);no(0);say('Заметка в корзине')};

const drawLoad=a=>$('meters').innerHTML=a.map(m=>`<div class="meter"><div class="row">${m[0]}<span class="push num">${m[2]}</span></div><div class="bar"><i style="width:${m[1]}%"></i></div></div>`).join('');
if(!LIVE)drawLoad([['Процессор',23,'23%'],['Память',58,'9,3 из 16 ГБ'],['Диск C:',71,'338 из 476 ГБ'],['Диск D:',34,'317 из 931 ГБ']]);

let tl=1500,end=0;const tick=()=>{if(end){tl=Math.max(0,Math.round((end-Date.now())/1000));if(!tl){end=0;say('Время вышло');if(LIVE)call('toast',T('Таймер'),T('Время вышло'))}}$('tm').textContent=pad(Math.floor(tl/60))+':'+pad(tl%60);$('tgo').textContent=end?'Пауза':'Старт'};
$('tgo').onclick=()=>{if(end)end=0;else{if(!tl)tl=1500;end=Date.now()+tl*1000}tick()};

const th=v=>{if(v)document.documentElement.dataset.theme=v;press($('theme'),b=>b.dataset.th==v)};
th(get('theme',''));
const setTone=v=>{document.documentElement.dataset.tone=v;press($('tone'),b=>b.dataset.tone==v)};setTone(get('tone',''));
$('tone').onclick=e=>{const b=e.target.closest('button');if(b){put('tone',b.dataset.tone);setTone(b.dataset.tone)}};
const city=()=>all('.city').forEach(e=>e.textContent=$('city').value||'Город не выбран');$('city').value=get('city',T('Подгорица'));city();$('city').oninput=()=>{put('city',$('city').value);city()};
const B={sites:'Сайты',sets:'Наборы программ',apps:'Программы',cal:'Календарь',todo:'Дела',weather:'Погода',rates:'Курсы валют',news:'Новости',player:'Музыка',admin:'Админ'};let off=get('off',[]);
$('blocks').innerHTML=Object.entries(B).map(([k,v])=>`<li><label><input type="checkbox" data-blk="${k}" ${off.includes(k)?'':'checked'}>${v}</label></li>`).join('');
const blk=()=>all('[data-b]').forEach(e=>e.hidden=off.includes(e.dataset.b));blk();

document.addEventListener('change',e=>{const d=e.target.dataset;if(d.todo){const t=todos[d.todo];if(e.target.checked&&t[2]&&t[3]){t[2]=nextRep(t);say('Следующий раз: '+wh(t).replace(/<[^>]+>/g,'').split(' ·')[0])}else t[1]=+e.target.checked;drawT()}if(d.blk){off=off.filter(x=>x!=d.blk);if(!e.target.checked)off.push(d.blk);put('off',off);blk()}});
document.addEventListener('click',e=>{if(!e.target.closest('.cmd')||e.target.closest('#hits>*'))$('hits').hidden=true;
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.run)LIVE?runApp(d.run):say('Запуск: '+d.run);if(d.say)say(d.say);
 if(d.sc){sc=d.sc;put('scat',sc);drawS()}if(d.logo){icon=+d.logo<0?0:icons[d.logo];drawL()}if(d.sed)sform(+d.sed);if(d.sdel){const s=sites.splice(d.sdel,1)[0];bin('site',s);put('sites',sites);shut();drawS();say('Удалено: '+s[0])}
 
 if(d.mini){const k=+d.mini,t=today();mm=k?new Date(mm.getFullYear(),mm.getMonth()+k,1):new Date(t.getFullYear(),t.getMonth(),1);mini()}
 if(d.mday){pick=plus(mm,+d.mday);cal();location.hash='calendar'}
 if(d.m){mode=d.m;cal()}if(d.step){const s=+d.step;pick=!s?today():mode=='week'?plus(pick,7*s):new Date(pick.getFullYear(),pick.getMonth()+s,1);cal()}
 if(d.tdel){bin('todo',todos.splice(d.tdel,1)[0]);drawT();say('Дело в корзине')}
 if(d.cat){cat=d.cat;news()}if(d.c){cur=d.c;chart()}if(d.n)no(+d.n);if(d.t){tl=d.t*60;end=0;tick()}
 if('th' in d){if(!d.th)delete document.documentElement.dataset.theme;put('theme',d.th);th(d.th)}
 if(d.copy)navigator.clipboard.writeText(d.copy).then(()=>say('Скопировано'),()=>say('Не удалось скопировать'))});

/* PDF и файлы. Инструмент: [имя, название, вид файлов, коротко, подробно, кнопка, поля, особое]; поле: [имя, подпись, варианты или тип, подсказка, значение] */
const POS=['pos','Место',[['br','Внизу справа'],['bc','Внизу по центру'],['bl','Внизу слева'],['tr','Вверху справа'],['tc','Вверху по центру'],['tl','Вверху слева'],['mc','По центру']]],POSN=['pos','Место',[['bc','Внизу по центру'],['br','Внизу справа'],['tc','Вверху по центру'],['tr','Вверху справа']]];
const PW=[['password','Пароль','password','']],QL=['quality','Качество',[['85','Хорошее'],['95','Максимальное'],['65','Меньше размер']]],LAST=['pages','Страницы','text','Пусто: последняя'];
const G=[
['pdf','PDF','files','Страницы, размер, пароль',[
['merge','Объединить','pdf','Несколько файлов в один','Файлы склеятся в том порядке, в котором стоят в списке.','Объединить',[]],
['arrange','Страницы мышкой','pdf','Переставить, повернуть, удалить','Перетаскивай миниатюры, поворачивай и убирай лишние страницы.','Сохранить PDF',[],'pages'],
['extract','Разделить и извлечь','pdf','Взять нужные страницы','Сохранит нужные страницы или каждую страницу отдельно.','Извлечь',[['mode','Что сделать',[['pages','Взять страницы'],['each','Каждую страницу отдельно']]],['pages','Страницы','text','1-3, 5, 8-']]],
['compress','Сжать','pdf','Уменьшить размер файла','Уменьшит размер за счёт картинок внутри файла.','Сжать',[['level','Сжатие',[['mid','Среднее'],['light','Слабое, лучше качество'],['strong','Сильное, меньше размер']]]]],
['rotate','Повернуть','pdf','Весь файл или часть','Повернёт весь файл или отдельные страницы.','Повернуть',[['angle','Поворот',[['90','Вправо на 90°'],['270','Влево на 90°'],['180','На 180°']]],['pages','Страницы','text','Пусто: все']]],
['lock','Поставить пароль','pdf','Открывать только по паролю','Если пароль забыть, восстановить файл нельзя.','Защитить',PW],
['unlock','Снять пароль','pdf','Нужен действующий пароль','Сохранит копию файла без пароля.','Снять пароль',PW]]],
['sign','Подпись и сканы','scan','Подпись, номера, текст со скана',[
['ocr','Распознать текст','scan','Скан в PDF с поиском','Скан или фото превратится в PDF, где работают поиск и копирование.','Распознать',[['lang','Язык',[['rus+eng','Русский и английский'],['srp_latn+eng','Сербский латиницей и английский'],['srp+eng','Сербский кириллицей и английский'],['rus+srp+srp_latn+eng','Все сразу, медленнее']]],['out','Результат',[['pdf','PDF с поиском'],['txt','Только текст']]]]],
['sign','Подпись или печать','pdf','Вставить картинку подписи','Сфотографируй подпись на белой бумаге: фон уберётся сам. Это картинка, а не электронная подпись.','Поставить',[['image','Картинка подписи','file'],POS,['width','Ширина, % страницы','number','','25'],['white','Белый фон',[['yes','Убрать'],['no','Оставить']]],LAST]],
['stamp','Текст или дата','pdf','Строка в нужном месте','Напишет строку на странице.','Добавить текст',[['text','Текст','text','Подгорица, 27.12.2026','@today'],POS,['size','Размер букв','number','','12'],LAST]],
['number','Номера страниц','pdf','Пронумеровать файл','Поставит номер на каждой странице.','Пронумеровать',[['style','Вид',[['plain','1, 2, 3'],['total','1 / 10']]],POSN]],
['watermark','Водяной знак','pdf','Бледный текст по диагонали','Например «Черновик» или «Копия» на каждой странице.','Добавить знак',[['text','Текст','text','Черновик','Черновик'],['alpha','Заметность',[['15','Бледный'],['30','Средний'],['50','Яркий']]]]]]],
['conv','Конвертер','doc','Word, Excel, PDF, картинки',[
['doc2pdf','Office в PDF','doc','Word, Excel, PowerPoint','Переведёт документы в PDF через установленный Office.','Перевести в PDF',[]],
['pdf2word','PDF в Word','pdf','Чтобы править текст','Откроет PDF через Word и сохранит документ. Сложная вёрстка может сдвинуться. Может занять до минуты.','Перевести в Word',[]],
['pdf2img','PDF в картинки','pdf','PNG или JPG','Каждая страница станет отдельной картинкой.','Сделать картинки',[['format','Формат',[['png','PNG'],['jpg','JPG']]],['dpi','Чёткость',[['150','Обычная, 150 dpi'],['300','Для печати, 300 dpi'],['96','Для экрана, 96 dpi']]]]],
['pdf2text','PDF в текст','pdf','Файл .txt','Достанет текст из PDF. Для сканов возьми «Распознать текст».','Достать текст',[]],
['img2pdf','Картинки в PDF','img','Все в один файл','Соберёт картинки в один PDF по порядку.','Собрать PDF',[['page','Страница',[['a4','A4 с полями'],['fit','По размеру картинки']]]]]]],
['photo','Картинки','img','Формат, размер, фон',[
['convert','Сменить формат','img','JPG, PNG, WebP, HEIC','Понимает фото с iPhone (HEIC), WebP, TIFF и другие форматы.','Конвертировать',[['format','В какой формат',[['jpg','JPG'],['png','PNG'],['webp','WebP'],['ico','ICO, значок'],['bmp','BMP'],['tiff','TIFF']]],QL]],
['resize','Уменьшить','img','Для почты и сайта','Уменьшит до нужного размера, пропорции сохранятся.','Уменьшить',[['side','Длинная сторона, пикселей','number','','1920'],QL]],
['crop','Обрезать','img','Выделить область мышкой','Обведи нужную часть. Если файлов несколько, та же область вырежется из каждого.','Обрезать',[['aspect','Пропорции',[['0','Любые'],['1','Квадрат 1:1'],['1.33333','4:3'],['1.77778','16:9'],['0.8','4:5']]]],'crop'],
['nobg','Убрать фон','img','Человек или предмет','Лучше всего получается с одним чётким предметом.','Убрать фон',[['back','Вместо фона',[['none','Прозрачный'],['white','Белый']]]]],
['clean','Удалить личные данные','img','Место и дата съёмки','Уберёт из фото координаты, дату и модель телефона.','Очистить',[]]]],
['media','Видео и звук','video','Формат, сжатие, MP3',[
['shrink','Сжать видео','media','Чтобы отправить в чат','Уменьшит размер видео. Длинное может обрабатываться несколько минут.','Сжать',[['height','Качество',[['720','720p'],['1080','1080p'],['480','480p, самое маленькое']]]]],
['video','Сменить формат','media','MP4, WebM, GIF','MP4 открывается почти везде. GIF подходит для коротких видео.','Конвертировать',[['format','В какой формат',[['mp4','MP4'],['webm','WebM, медленнее'],['gif','GIF']]]]],
['sound','Достать звук','media','MP3 из видео','Работает и для смены формата музыки.','Достать звук',[['format','Формат',[['mp3','MP3'],['m4a','M4A'],['wav','WAV'],['ogg','OGG']]]]],
['trim','Вырезать фрагмент','media','От и до','Сохранит только нужный кусок.','Вырезать',[['start','Начало','text','0:00','0:00'],['end','Конец','text','Пусто: до конца']]]]],
['disk','Файлы и архивы','folder','Имена, дубликаты, ZIP',[
['rename','Переименовать много','any','По шаблону','{n} это номер, {name} старое имя. Здесь меняются сами файлы, но действие можно отменить.','Переименовать',[['tpl','Шаблон','text','Отпуск {n}','{name} {n}'],['from','Начать с номера','number','','1']],'rename'],
['dupes','Найти дубликаты','','Одинаковые файлы','Проверит папку со всеми вложенными. Ничего не удаляет, только показывает.','Искать',[],'folder'],
['pack','Собрать в ZIP','any','Несколько файлов в архив','Архив появится рядом с первым файлом.','Собрать архив',[['name','Имя архива','text','Как у первого файла']]],
['unpack','Распаковать ZIP','zip','В отдельную папку','Содержимое появится в папке рядом с архивом.','Распаковать',[]]]],
['qr','QR-коды','qr','Создать и прочитать',[
['qrmake','Создать QR','','Из ссылки или текста','Картинка сохранится в папку «Загрузки».','Создать',[['text','Текст или ссылка','text','https://'],['format','Формат',[['png','PNG'],['svg','SVG, для печати']]]],'none'],
['qrread','Прочитать QR','img','С фото или скриншота','Найдёт на картинке QR-код или штрихкод и покажет, что в нём.','Прочитать',[]]]]];
const IMGX='jpe?g|png|webp|bmp|gif|tiff?|hei[cf]',rx=x=>new RegExp('\\.('+x+')$','i'),EXT={pdf:rx('pdf'),img:rx(IMGX),scan:rx('pdf|'+IMGX),doc:rx('docx?|rtf|odt|xlsx?|xlsm|csv|ods|pptx?|odp'),media:rx('mp4|mkv|mov|avi|webm|wmv|m4v|mpe?g|3gp|ts|mp3|wav|m4a|aac|flac|ogg|opus|wma'),zip:rx('zip'),any:/./,'':/^$/};
const TA=G.flatMap(g=>g[4]),grp=t=>G.find(g=>g[4].includes(t));
let tool=TA.find(t=>t[0]==get('tool',''))||TA[0],fl=[],res=null,work=false,fopt={},pgs=[],pgOf='',box=null,crOf='',und=false;
const sz=b=>b>=1048576?ru(b/1048576,1)+' МБ':Math.max(1,Math.round(b/1024))+' КБ',fapi=()=>window.pywebview?.api?.run_tool&&window.pywebview.api,only='Файлы обрабатывает сама программа, в макете это не работает';
const oval=k=>$('o-'+k)?.value??'';
const names=()=>{const a=parseInt(oval('from'))||0,w=String(a+fl.length-1).length;return fl.map((f,i)=>oval('tpl').replaceAll('{name}',f.name.replace(/\.[^.]+$/,'')).replaceAll('{n}',String(a+i).padStart(w,'0')).trim())};
const drawR=()=>{const x=tool[7],can=x=='folder'?fopt.folder:x=='none'||fl.length;$('fgo').textContent=work?'Работаю…':tool[5];$('fgo').disabled=work||!can;$('fstop').hidden=!work;
 if(!work)$('fnote').textContent=x=='rename'?'Меняются сами файлы':x=='folder'?'Файлы не удаляются':x=='none'||tool[0]=='qrread'?'':'Исходные файлы не меняются, результат появится рядом с ними';
 $('fres').innerHTML=!res?'':(und?'<li><span class="nm">Имена изменены</span><button class="soft" data-undo="1">Отменить</button></li>':'')+res.done.map((d,i)=>d.group?`<li><span class="nm">${esc(d.group[0].split('\\').pop())}<small>Копий: ${d.group.length}, по ${sz(d.size)}</small></span></li>`+d.group.map((p,j)=>`<li><span class="nm"><small>${esc(p)}</small></span><button class="soft" data-fr="${i}" data-j="${j}">Показать</button></li>`).join(''):d.count?`<li><b>Групп одинаковых файлов: ${d.count}. Лишнее место: ${sz(d.waste)}</b></li>`:d.text!=null?`<li><span class="nm">${esc(d.text)}<small>${esc(d.name)}</small></span><button class="soft" data-copy="${esc(d.text)}">Копировать</button></li>`:`<li>${d.pic?`<img src="${esc(d.pic)}" alt="QR-код">`:''}<span class="nm">${esc(d.name)}<small>${d.folder?'Папка':sz(d.size)}</small></span><button class="soft" data-fo="${i}">Открыть</button><button class="soft" data-fr="${i}">Показать в папке</button></li>`).join('')+res.errors.map(e=>`<li class="bad">${esc(e.includes(": ")?e:up(e))}</li>`).join('')};
const drawP=()=>{$('wid').innerHTML=`<div id="pgs">${pgs.map((p,i)=>`<div class="pg" draggable="true" data-pi="${i}"><div><img src="${esc(p.src)}" alt="" draggable="false" style="transform:rotate(${p.r}deg)"></div><small>Страница ${p.i+1}</small><div class="row"><button class="x" data-pl="${i}" aria-label="Левее" ${i?'':'disabled'}>←</button><button class="x" data-pt="${i}" aria-label="Повернуть">↻</button><button class="x" data-px="${i}" aria-label="Убрать страницу">✕</button><button class="x" data-pr="${i}" aria-label="Правее" ${i<pgs.length-1?'':'disabled'}>→</button></div></div>`).join('')}</div>`};
const loadP=async()=>{const f=fl[0]?.path||'';if(f==pgOf)return drawP();pgOf=f;pgs=[];if(!f)return void($('wid').innerHTML='');$('wid').innerHTML='<p class="dim">Открываю страницы…</p>';
 for(let n=0,all=1;n<all;){let a;try{a=await fapi().thumbs(f,n)}catch{a={error:'не удалось открыть файл'}}if(pgOf!=f||tool[7]!='pages')return void(pgOf='');if(a.error){pgOf='';$('wid').innerHTML=`<p class="bad">${esc(up(a.error))}</p>`;return}
  all=a.total;a.pages.forEach((src,k)=>pgs.push({i:n+k,r:0,src}));n+=a.pages.length;if(!a.pages.length)break;drawP()}};
const loadC=async()=>{const f=fl[0]?.path||'';if(f==crOf&&$('cbox'))return;crOf=f;box=null;if(!f)return void($('wid').innerHTML='');let a;try{a=await fapi().preview(f)}catch{$('wid').innerHTML='<p class="bad">Не удалось открыть картинку</p>';return}if(crOf!=f||tool[7]!='crop')return void(crOf='');
 $('wid').innerHTML=`<div id="cbox"><img src="${esc(a.src)}" alt="Картинка для обрезки" draggable="false"><div id="csel" hidden></div></div><p><small id="csize">Обведи область мышкой. Размер картинки: ${a.w} × ${a.h}</small></p>`;
 const c=$('cbox');let s=null;const pt=e=>{const r=c.getBoundingClientRect(),k=v=>Math.max(0,Math.min(1,v));return[k((e.clientX-r.left)/r.width),k((e.clientY-r.top)/r.height)]};
 c.onpointerdown=e=>{s=pt(e);c.setPointerCapture(e.pointerId)};c.onpointerup=c.onpointercancel=()=>s=null;
 c.onpointermove=e=>{if(!s)return;const p=pt(e),q=+oval('aspect')*a.h/a.w;let w=Math.abs(p[0]-s[0]),h=Math.abs(p[1]-s[1]);const L=p[0]<s[0],T=p[1]<s[1];if(q){w=Math.min(Math.max(w,h*q),L?s[0]:1-s[0]);h=w/q;const mh=T?s[1]:1-s[1];if(h>mh){h=mh;w=h*q}}
  if(w<.005||h<.005)return;const x=L?s[0]-w:s[0],y=T?s[1]-h:s[1];box=[x,y,x+w,y+h];const d=$('csel');d.hidden=false;d.style.cssText=`left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%`;$('csize').textContent=`Выделено: ${Math.round(w*a.w)} × ${Math.round(h*a.h)}`}};
const drawF=()=>{const x=tool[7],nn=x=='rename'?names():0;$('flist').innerHTML=fl.map((f,i)=>`<li><span class="nm"><span translate="no">${esc(f.name)}</span><small>${nn?'→ '+esc(nn[i]+(f.name.match(/\.[^.]+$/)||[''])[0]):[sz(f.size),esc(f.info)].filter(Boolean).join(', ')}</small></span>${fl.length>1?`<button class="x" data-fu="${i}" aria-label="Выше" ${i?'':'disabled'}>↑</button><button class="x" data-fd="${i}" aria-label="Ниже" ${i<fl.length-1?'':'disabled'}>↓</button>`:''}<button class="x" data-fx="${i}" aria-label="Убрать">✕</button></li>`).join('');
 if(x=='pages')loadP();else if(x=='crop')loadC();else $('wid').innerHTML='';drawR()};
const setT=t=>{tool=t;put('tool',t[0]);res=null;und=false;fopt={};const g=grp(t),x=t[7];fl=fl.filter(f=>EXT[t[2]].test(f.name));if(x=='pages')fl=fl.slice(0,1);pgOf=crOf='';
 $('tname').textContent=t[1];$('thint').textContent=t[4];
 $('gcat').innerHTML=G.map(v=>`<button data-g="${v[0]}" aria-pressed="${v==g}"><span class="gi"><svg class="i"><use href="#i-${v[2]}"/></svg></span><span>${v[1]}<small>${v[3]}</small></span></button>`).join('');
 $('tools').innerHTML=`<h2>${g[1]}</h2>`+g[4].map(v=>`<button data-tool="${v[0]}" aria-pressed="${v==t}">${v[1]}<small>${v[3]}</small></button>`).join('');
 const td=new Date;$('fopts').innerHTML=(x=='folder'?'<div class="fo wide"><button class="soft" data-dir="1">Выбрать папку</button></div>':'')+t[6].map(o=>o[2]=='file'?`<div class="fo">${o[1]}<button class="soft" data-ff="${o[0]}">Выбрать картинку</button></div>`:`<label ${o[2]=='text'&&(o[0]=='text'||o[0]=='tpl')?'class="wide"':''}>${o[1]}${Array.isArray(o[2])?`<select id="o-${o[0]}">${o[2].map(v=>`<option value="${v[0]}">${v[1]}</option>`).join('')}</select>`:`<input id="o-${o[0]}" type="${o[2]}" autocomplete="${o[2]=='password'?'new-password':'off'}" placeholder="${o[3]||''}" value="${o[4]=='@today'?pad(td.getDate())+'.'+pad(td.getMonth()+1)+'.'+td.getFullYear():o[4]||''}">`}</label>`).join('');
 $('drop').hidden=$('hfile').hidden=x=='folder'||x=='none';$('hopt').hidden=!t[6].length&&x!='folder';$('hopt').textContent=x=='folder'?'Папка':'Настройки';$('fpick').textContent=x=='pages'?'Выбрать файл':'Выбрать файлы';
 const m=$('o-mode');if(m)m.onchange=()=>$('o-pages').parentNode.hidden=m.value=='each';if(x=='rename')$('o-tpl').oninput=$('o-from').oninput=drawF;if($('o-aspect'))$('o-aspect').onchange=()=>{box=null;if($('csel'))$('csel').hidden=true};drawF()};
const addF=a=>{if(work)return;const ok=a.filter(f=>EXT[tool[2]].test(f.name)),nw=ok.filter(f=>!fl.some(x=>x.path==f.path));if(ok.length<a.length)say('Часть файлов не подходит для этого инструмента');if(tool[7]=='pages'){if(ok[0])fl=[ok[0]]}else fl.push(...nw);res=null;drawF()};
window.yupiDrop=a=>{$('drop').classList.remove('over');addF(a)};
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')};$('drop').ondragleave=()=>$('drop').classList.remove('over');$('drop').addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('over');if(!fapi())say(only)});
$('fpick').onclick=async()=>fapi()?addF(await fapi().pick_files(tool[2])):say(only);
$('fstop').onclick=()=>{fapi().cancel();$('fnote').textContent='Останавливаю…'};
$('fgo').onclick=async()=>{if(!fapi())return say(only);if(work)return;const t=tool,o={...fopt};t[6].forEach(x=>{if(x[2]!='file')o[x[0]]=oval(x[0])});if(t[7]=='pages')o.order=pgs.map(p=>[p.i,p.r]);if(t[7]=='crop')o.box=box;if(t[7]=='rename')o.names=names();
 work=true;res=null;und=false;drawR();$('fnote').textContent='';const tm=setInterval(async()=>{const n=await fapi().progress();if(work&&n)$('fnote').textContent=up(n)},500);
 let a;try{a=await fapi().run_tool(t[0],fl.map(f=>f.path),o)}catch{a={done:[],errors:['Не получилось, попробуй ещё раз']}}clearInterval(tm);work=false;res=a;if(t[7]=='rename'&&a.done.length){und=true;fl=[]}if(a.done.length)say('Готово');t[7]=='rename'?drawF():drawR()};
$('v-files').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 const p=d.fo||d.fr;if(p){const r=res.done[p];if(!await fapi()[d.fo?'open_result':'reveal_result'](r.group?r.group[d.j]:r.path))say('Файл уже удалён или перемещён')}
 if(d.copy)return;if(work)return;if(d.g)setT(G.find(g=>g[0]==d.g)[4][0]);if(d.tool)setT(TA.find(t=>t[0]==d.tool));if(d.fx){fl.splice(d.fx,1);res=null;drawF()}
 const j=d.fu?+d.fu-1:d.fd?+d.fd:-1;if(j>=0){[fl[j],fl[j+1]]=[fl[j+1],fl[j]];drawF()}
 const k=d.pl?+d.pl-1:d.pr?+d.pr:-1;if(k>=0){[pgs[k],pgs[k+1]]=[pgs[k+1],pgs[k]];drawP()}if(d.pt){pgs[d.pt].r=(pgs[d.pt].r+90)%360;drawP()}if(d.px){if(pgs.length>1){pgs.splice(d.px,1);drawP()}else say('Нужна хотя бы одна страница')}
 if(d.ff||d.dir){if(!fapi())return say(only);if(d.dir){const f=await fapi().pick_folder();if(f){fopt.folder=f;b.textContent=f}}else{const f=(await fapi().pick_files('img'))[0];if(f){fopt[d.ff]=f.path;b.textContent=f.name}}drawR()}
 if(d.undo){if(await fapi().undo_rename()){und=false;res=null;drawR();say('Прежние имена возвращены')}else say('Не удалось вернуть имена')}});
let pd=-1;const pgAt=e=>e.target.closest('.pg');$('wid').ondragstart=e=>{const t=pgAt(e);if(t){pd=+t.dataset.pi;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','')}};
$('wid').ondragover=e=>{const t=pgAt(e);if(pd<0||!t)return;e.preventDefault();all('.over',$('wid')).forEach(x=>x.classList.remove('over'));t.classList.add('over')};
$('wid').ondrop=e=>{const t=pgAt(e);if(pd<0||!t)return;e.preventDefault();pgs.splice(+t.dataset.pi,0,pgs.splice(pd,1)[0]);pd=-1;drawP()};$('wid').ondragend=()=>{pd=-1;all('.over',$('wid')).forEach(x=>x.classList.remove('over'))};
setT(tool);

const route=()=>{const h=location.hash.slice(1),k=views[h]?h:'home';for(const v in views)$('v-'+v).hidden=v!=k;all('nav a').forEach(a=>a.hash=='#'+k?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));document.querySelector('main').scrollTop=0};
addEventListener('hashchange',route);route();
const clock=()=>{const d=new Date;$('clock').innerHTML=pad(d.getHours())+':'+pad(d.getMinutes())+`<small>${up(fmt(d,{weekday:'long',day:'numeric',month:'long'}))}</small>`};
let last=-1;const beat=()=>{if(end)tick();if(mins()!=last){last=mins();clock()}};beat();cal();setInterval(beat,1000);
/* черновики полей переживают обновление страницы */
['quick','todo','amt'].forEach(i=>{const v=get('d.'+i,'');if(v)$(i).value=v;$(i).addEventListener('input',()=>put('d.'+i,$(i).value))});conv();
['fev','ftodo'].forEach(i=>$(i).addEventListener('submit',()=>{put('d.quick',$('quick').value);put('d.todo',$('todo').value)}));
