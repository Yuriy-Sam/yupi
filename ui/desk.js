/* Настоящая программа: плеер и громкость, нагрузка, буфер обмена, скриншот, напоминания. */
let S=null,grip=0,sig='';
const mss=s=>{s=Math.max(0,Math.floor(s));return(s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60):Math.floor(s/60))+':'+pad(s%60)};
/* название программы по её id или имени exe */
const appName=id=>{const x=id.toLowerCase(),a=apps.find(a=>a[5]&&(a[5].toLowerCase()==x||a[5].toLowerCase().endsWith('\\'+x)));return a?T(a[0]):id.replace(/\.exe$/i,'').split('!')[0].split('_')[0]};
function takeSound(r){S=r;const t=radIs(r.track)?null:r.track;quiet=t?0:1;if(t){play=t.playing;nowT={t:t.title,a:t.art,p:t.end?t.pos/t.end*100:0,s:[t.artist||appName(t.app),t.end?mss(t.pos)+' / '+mss(t.end):''].filter(Boolean).join(', ')}}
 if(Date.now()-grip<1500)return;vol=r.volume??0;mix=r.mix;DEV=r.devices.map(d=>d.name);dev=r.devices.findIndex(d=>d.id==r.device);
 const n=JSON.stringify([quiet,play,nowT.t,t?.artist,!!nowT.a,vol,mix,DEV,dev,lang]);
 if(n!=sig&&!document.activeElement?.matches('[data-devs]')){sig=n;drawM()}else if(!quiet&&!radT()&&$('mpos')){$('mpos').textContent=nowT.s;$('mbar').style.width=nowT.p+'%'}}
let soundT=0;async function askSound(){clearTimeout(soundT);const v=location.hash.slice(1)||'home';
 if(!document.hidden&&!asleep&&(v=='home'&&!off.includes('player')||v=='system'))try{takeSound(await call('sound'))}catch{}
 if(!document.hidden&&!asleep&&v=='system')try{const l=await call('load'),gb=b=>b/2**30,m=(n,a,b)=>[n,a/b*100,ru(gb(a),gb(b)<100?1:0)+' из '+ru(gb(b),0)+' ГБ'];drawLoad([['Процессор',l.cpu,Math.round(l.cpu)+'%'],m('Память',...l.mem),...l.disks.map(d=>m('Диск '+d[0],d[1],d[2]))])}catch{}
 clearTimeout(soundT);soundT=setTimeout(askSound,1500)}
async function pressM(d){if(d=='0'){play=!play;drawM()}try{await call('media',d=='0'?'toggle':d=='1'?'next':'prev')}catch{}setTimeout(askSound,400)}
/* пока ползунок двигают, отправляем только последнее значение */
let volQ=new Map,volBusy=false;async function sendVol(){if(volBusy)return;volBusy=true;while(volQ.size){const[n,v]=volQ.entries().next().value;volQ.delete(n);try{await call('set_volume',n,v)}catch{say('Не удалось изменить громкость')}}volBusy=false}
document.addEventListener('input',e=>{const d=e.target.dataset;if(d.vol||d.mx){grip=Date.now();sig='';volQ.set(d.vol?null:mix[d.mx][0],+e.target.value);sendVol()}});
document.addEventListener('change',async e=>{if(e.target.matches('[data-devs]')){const i=+e.target.value;e.target.blur();sig='';try{await call('set_device',S.devices[i].id)}catch{}askSound()}});
let asleep=false;window.sleeping=on=>{asleep=on;if(!on)askSound()};addEventListener('hashchange',askSound);document.addEventListener('visibilitychange',askSound);

/* буфер: закреплённые записи не вытесняются */
function clipped(t){const i=clips.findIndex(c=>c[0]==t),p=i<0?0:clips.splice(i,1)[0][1];clips.unshift([t,p]);let n=0;clips=clips.filter(c=>c[1]||++n<=100);put('clips',clips);drawC()}

/* скриншот */
let pic1=null;
const setView=v=>{view=v;$('shot').setAttribute('viewBox',v.join(' '))};
const fullShot=()=>{if(pic1)setView([0,0,pic1.w,pic1.h])};
const shTool=k=>{sh=k;press($('shtools'),b=>b.dataset.sh==sh)};
function cropTo(x,y,a,b){const X=Math.max(view[0],Math.min(x,a)),Y=Math.max(view[1],Math.min(y,b)),w=Math.min(view[0]+view[2],Math.max(x,a))-X,h=Math.min(view[1]+view[3],Math.max(y,b))-Y;if(w<10||h<10)return;setView([X,Y,w,h].map(Math.round));shTool('arrow')}
function showShot(){$('shot').hidden=!pic1;$('shhint').hidden=!!pic1}
function takeShot(r){pic1=r;marks=[];$('shot').innerHTML=`<image href="${r.src}" width="${r.w}" height="${r.h}"/><g id="marks" font-family="Segoe UI,sans-serif"></g>`;fullShot();showShot();shTool('crop');drawSh()}
$('shot').innerHTML='<g id="marks"></g>';$('shot').insertAdjacentHTML('beforebegin','<p class="dim shempty" id="shhint">Нажми «Снять экран»: окно Yupi на секунду свернётся, потом обведи нужную часть</p>');showShot();
$('shnew').onclick=async()=>{let r;try{r=await call('shot')}catch{r={error:'Не удалось снять экран'}}if(r.error)return say(r.error);takeShot(r)};
const loadPic=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=src});
/* готовая картинка: видимая часть вместе с пометками; скрытое закрашено, под ним ничего не остаётся */
async function shotPng(){const[x,y,w,h]=view,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(await loadPic(pic1.src),-x,-y);
 if(marks.length)g.drawImage(await loadPic('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view.join(' ')}" font-family="Segoe UI,sans-serif">${marks.map(mk).join('')}</svg>`)),0,0);return c.toDataURL('image/png')}
const shotDo=(id,name,done,wait)=>{delete $(id).dataset.say;$(id).onclick=async()=>{if(!pic1)return say('Сначала сними экран');if(wait)say(wait);let r;try{r=await call(name,await shotPng())}catch{r={error:'Картинка не прочиталась'}}if(!r)return;if(r.error)return say(r.error);done(r.ok)}};
shotDo('shcopy','shot_copy',()=>say('Картинка скопирована'));shotDo('shsave','shot_save',n=>say('Сохранено: '+n));
shotDo('shocr','shot_text',t=>modal('Распознанный текст',`<label class="wide">Текст<textarea id="otx" rows="9" translate="no">${esc(t)}</textarea></label>`,()=>{navigator.clipboard.writeText($('otx').value).then(()=>say('Текст скопирован'),()=>say('Не удалось скопировать'))},'Копировать'),'Распознаю текст…');

/* напоминания: на экране одно, остальные ждут очереди */
let notesQ=[];
const nextNote=()=>{const n=notesQ[0];if(n&&$('note1').hidden)notify(n.t,n.s,n.ks?.length?'1':'')};
function noted(d){const n=notesQ.shift();if(d.nx=='s'&&n)(n.ks||[]).forEach(k=>call('snooze',k));nextNote()}
function remind(L){const one=n=>{const at=new Date(n.at),m=Math.round((at-Date.now())/6e4),h=hm(at.getHours()*60+at.getMinutes()),d=key(at)==key(today())?h:fmt(at,{day:'numeric',month:'short'})+', '+h;
  return{t:n.title,s:n.kind=='event'?(m>0&&m<=60?T(`Через ${m} мин, ${h}`):d)+(n.place?' · '+n.place:''):T('Дело')+', '+d,ks:[n.key]}};
 const a=L.length>3?[{t:T('Пропущено напоминаний')+': '+L.length,s:L.slice(0,4).map(n=>n.title).join(', ')+(L.length>4?'…':''),ks:L.map(n=>n.key)}]:L.map(one);
 a.forEach(n=>call('toast',n.t,n.s));notesQ.push(...a);nextNote()}

/* админ */
hosts.forEach(h=>{h.length=5;h[3]=3;h[4]=0});
const recheck=async()=>{await flush();try{await call('check_now')}catch{}};
/* приводит адрес к нужному виду, false — адрес не подходит */
function fixAddr(k,v){if(k=='host'&&v[2]=='Сайт'){v[1]=norm(v[1]);return!!v[1]}const i=k=='host'?1:2;v[i]=v[i].replace(/^[a-z]+:\/\//i,'').replace(/\/.*$/,'').trim();return/^([^\s@;]+@)?[^\s@:;-][^\s@:;]*(:\d{1,5})?$/.test(v[i])}
async function openConn(c){say('Подключение: '+c[0]);let e;try{e=await call('connect',c[1],c[2])}catch{e='Не удалось открыть подключение'}if(e)say(e)}
function monitored(r){for(const h of hosts){const s=r.hosts[h[2]+'|'+h[1]];if(s){h[3]=s.st;h[4]=s.ms;h[5]=s.beats}}
 const seen=new Set;XB=r.expiry.map(x=>[x.name,x.kind,x.until==null?null:Math.floor((x.until*1e3-Date.now())/864e5)]).filter(x=>!seen.has(x[0]+x[1])&&seen.add(x[0]+x[1])).sort((a,b)=>(a[2]??1e9)-(b[2]??1e9));
 if(['mon','exp'].includes(at1)&&!$('dlg').open)drawA();else drawMini()}
const inform=a=>{a.forEach(n=>call('toast',n.t,n.s));notesQ.push(...a);nextNote()};
function hostsDown(names){inform([{t:names.join(', ')+': '+T('не отвечает'),s:T('Две проверки подряд без ответа')}])}
function expiring(L){inform(L.map(x=>{const n=Math.floor((x.until*1e3-Date.now())/864e5);return{t:x.name,s:`${T(x.kind)}: ${n<0?T('срок истёк'):T('осталось дней: '+n)}`}}))}
call('monitor').then(monitored,()=>{});
askSound();
