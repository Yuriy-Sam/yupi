/* Google: вход, календарь и синхронизация. */
let ACC={email:'',expired:false},signing=false,syncing=false,syncErr='',calErr='',dirtyT=0,calBusy=false;
const ready2=()=>ACC.email&&!ACC.expired;
const errT=r=>r.error=='off'?'Нет связи с Google':r.error;
const fail=r=>{ACC.expired=!!r.expired;drawAcc()};
function drawAcc(){const a=$('acct'),in1=!!ACC.email;a.translate=!in1;
 a.textContent=!in1?'Вход не выполнен. С аккаунтом Google данные одинаковые на работе и дома.':ACC.email+(ACC.expired?'. '+T('Вход устарел, войди снова'):'');
 $('acin').hidden=in1&&!ACC.expired;$('acsw').hidden=$('acso').hidden=!in1;
 const t=get('synced',0);$('syt').textContent=!in1?'Нужен вход в аккаунт':ACC.expired?'Вход устарел, войди снова':syncing?'Синхронизация…':syncErr||(t?'Последняя: '+fmt(new Date(t),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Ещё не было');
 const v=$('cal').value;$('cal').innerHTML=calOpt(v);$('cal').hidden=cals.length<2;
 $('gcals').innerHTML=cals.map((c,i)=>`<li><span class="tag ${CC[i%6]}"></span><span class="nm"><span translate="no">${esc(c.email)}</span><small>${c.expired?'Вход устарел, войди снова':c.error?errT(c):c.main?'Главный: календарь и синхронизация':'Только календарь'}</small></span>${c.expired?`<button class="soft" data-grel="${i}">Войти снова</button>`:''}${c.main?'':`<button class="x" data-grem="${i}" aria-label="Отключить аккаунт">✕</button>`}</li>`).join('')||'<li class="dim">Аккаунтов пока нет</li>';
 $('gcb').hidden=!cals.length}
async function signIn(other=false){const was=ACC.email;if(signing)say('Продолжи вход в браузере');signing=true;say('Открываю вход Google в браузере');
 let r;try{r=await call('google_login',T('Готово!'),T('Вход выполнен. Закрой это окно и вернись в Yupi.'),false,'',other)}catch{r={error:'off'}}signing=false;if(r.error)return say(errT(r));
 takeCals((await call('google_status')).accounts);if(was!=ACC.email){gev=gev.filter(x=>cals.some(c=>c.email==x.a));syncErr='';put('synced',0);cal()}drawAcc();say('Вход выполнен');if($('wiz').open&&ws==1){ws++;wiz()}await calSync();await syncNow()}

/* календарь: события с пометкой Google лежат в mine, пока не уйдут на сервер */
async function calSync(){if(!cals.some(c=>!c.expired)||calBusy)return;calBusy=true;calErr='';
 const bad=new Set;let r;
 try{for(const e of mine.filter(e=>e.c=='g')){const a=e.a||cals.find(c=>c.main)?.email;if(!a||bad.has(a))continue;
   /* аккаунт события здесь не подключён: оно остаётся в Yupi, пока его не подключат */
   if(!cals.some(c=>c.email==a)||cals.find(c=>c.email==a).expired)continue;
   r=await call('event_save',{...e,a},null);if(r.error){bad.add(a);calErr=errT(r);continue}mine=mine.filter(x=>x!==e);gev.push({...e,a,id:'g…'});put('events',mine)}
  r=await call('google_events');gev=r.events;takeCals(r.accounts)}catch{calErr='Нет связи с Google'}
 calBusy=false;calErr=calErr||cals.filter(c=>c.error).map(errT)[0]||'';if(!$('dlg').open)cal();drawAcc()}
function takeCals(L){cals=L;const m=L.find(c=>c.main);ACC={email:m?.email||'',expired:!!m?.expired}}
const gDo=async(name,...a)=>{let r;try{r=await call(name,...a)}catch{r={error:'off'}}if(r.error)say(errT(r));calSync()};
function gEdit(old,now){gev=gev.filter(x=>x!==old);gev.push(now);gDo('event_save',now,old)}
function gDelete(e){gev=gev.filter(x=>x.id!=e.id);gDo('event_delete',e.id,e.a||'')}
/* дополнительный аккаунт: первый вход всегда главный */
async function addAcc(email=''){if(!ACC.email)return signIn();say('Открываю вход Google в браузере');let r;
 try{r=await call('google_login',T('Готово!'),T('Вход выполнен. Закрой это окно и вернись в Yupi.'),true,email)}catch{r={error:'off'}}if(r.error)return say(errT(r));
 takeCals((await call('google_status')).accounts);drawAcc();say(email?'Вход выполнен':'Аккаунт добавлен');calSync()}
$('gadd').onclick=()=>addAcc();$('gcb').onclick=()=>calSync().then(()=>say(calErr||'Календарь обновлён'));
$('gcals').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.grel){const c=cals[d.grel];c.main?signIn():addAcc(c.email)}
 if(d.grem){const c=cals[d.grem];modal('Отключить аккаунт?',`<p class="wide" translate="no">${esc(c.email)}</p><p class="wide">Его события исчезнут из Yupi, а в Google Календаре останутся.</p>`,()=>{(async()=>{try{await call('google_remove',c.email)}catch{return say('Не удалось отключить аккаунт')}gev=gev.filter(x=>x.a!=c.email);takeCals((await call('google_status')).accounts);cal();drawAcc();say('Аккаунт отключён');calSync()})()},'Отключить')}};

/* применяет раздел, который пришёл с другого компьютера */
const TAKE={radio:v=>{stations=v;drawM()},sites:v=>{sites=v;drawS()},sets:v=>{sets=v;drawSets()},todos:v=>{todos=v;drawT()},events:v=>{mine=v;cal()},trash:v=>{trash=v;drawBin()},tpls:v=>{tpls=v;drawC()},
 notes:v=>{const id=notes[ni]?.[2];notes=v;no(Math.max(0,notes.findIndex(n=>n[2]==id)))},nmy:v=>{nmy=v;news();netN()},noff:v=>{noff=v;news()},nhide:v=>{nhide=v;news()},favs:v=>{favN=v;drawFav()},off:v=>{off=v;all('[data-blk]').forEach(b=>b.checked=!off.includes(b.dataset.blk));blk()},
 theme:v=>{if(v)document.documentElement.dataset.theme=v;else delete document.documentElement.dataset.theme;th(v)},tone:setTone,lang:v=>setLang(v),city:v=>{$('city').value=v;city();netW()},mbtn:v=>{mb=v;drawM()},
 hosts:v=>{hosts=v.map(h=>[...h]);drawA();recheck()},conns:v=>{conns=v;drawA()},cmds:v=>{cmds=v;drawA()}};
const typing=k=>k=='notes'&&['note','ntitle'].includes(document.activeElement?.id)||k=='sites'&&(!$('fsite').hidden||drag>=0)||$('dlg').open;
async function syncNow(loud){if(!ready2()){if(loud)signIn();return}if(syncing)return;syncing=true;syncErr='';drawAcc();let r;
 try{if(!await flush())throw 0;const was={...cnt};
  r=await call('sync',!!get('asy',true),{sites:DSITES.map(s=>s[1]),sets:['Работа','Монтаж'].flatMap(n=>{const w=DICT.get(n);return w?[w[0],w[1],w[2]]:[n]})});
  if(!r.error){const took=[];for(const[k,v]of Object.entries(r.ok)){if(!TAKE[k]||cnt[k]!=was[k]||typing(k))continue;MEM[k]=JSON.stringify(v);TAKE[k](v);took.push(k)}
   await call('sync_done',took);put('synced',Date.now());if(took.length<Object.keys(r.ok).length)later()}}catch{r={error:'off'}}
 syncing=false;if(r.error){syncErr=errT(r);fail(r)}drawAcc();if(loud)say(syncErr||'Данные синхронизированы')}
const LOCAL=new Set(['synced','clips','dev','scat','tool','atab','bak','d.quick','d.todo','gone','asy','updseen','trayed','rbase']);
const later=()=>{clearTimeout(dirtyT);dirtyT=setTimeout(syncNow,20000)};
function changed(k){if(!LOCAL.has(k))later()}window.changed=changed;
SHOW.sync=()=>syncNow(true);
$('asy').checked=!!get('asy',true);$('asy').onchange=()=>{put('asy',$('asy').checked);syncNow()};
SHOW.exit=()=>{call('quit').catch(()=>{})};
/* данные остаются на компьютере: после входа они объединятся с данными нового аккаунта */
SHOW.swap=()=>modal('Сменить аккаунт?',`<p class="wide" translate="no">${esc(ACC.email)}</p><p class="wide">Данные Yupi с этого компьютера объединятся с данными нового аккаунта. В Google Drive прежнего аккаунта они тоже останутся.</p>`,()=>{(async()=>{await syncNow();await signIn(true)})()},'Выбрать аккаунт');
SHOW.signout=()=>modal('Выйти из аккаунта?',`<p class="wide" translate="no">${esc(ACC.email)}</p><p class="wide">Синхронизация остановится, события этого аккаунта исчезнут из Yupi. Данные Yupi останутся на компьютере и в Google Drive.</p>`,()=>{(async()=>{await syncNow();
 try{await call('google_logout');takeCals((await call('google_status')).accounts)}catch{return say('Не удалось выйти из аккаунта')}
 gev=gev.filter(x=>cals.some(c=>c.email==x.a));syncErr='';put('synced',0);cal();drawAcc();say('Ты вышел из аккаунта')})()},'Выйти из аккаунта');
(async()=>{const r=await call('google_status');takeCals(r.accounts);if(cals.length){gev=r.events;cal()}drawAcc();await calSync();await syncNow()})();
setInterval(async()=>{await calSync();await syncNow()},3e5);
let lastF=Date.now();addEventListener('focus',()=>{if(Date.now()-lastF>6e4){lastF=Date.now();calSync()}});
