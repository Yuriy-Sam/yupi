/* Радио: станции пользователя играют прямо в Yupi. */
let stations=get('radio',[['Elmag Radio','https://radio.elmag.me/elmag.mp3']]),rad=null,radN=0,radW=0;
const air=new Audio;air.preload='none';
/* что показать в плеере: станцию, если она играет или больше играть нечему */
const radT=()=>rad&&(rad.on||quiet)?{t:rad.n,s:T(rad.on?rad.ok?'Прямой эфир':'Подключение…':'Радио остановлено')}:null;
const radIs=t=>!!rad&&t?.title==rad.n;
function radStop(bad){clearTimeout(radW);radN++;if(rad)rad.on=rad.ok=false;air.pause();air.removeAttribute('src');air.load();if(navigator.mediaSession)navigator.mediaSession.playbackState='none';drawM();if(bad)say('Станция не отвечает: '+bad)}
/* n: какой это запуск; старый запуск ничего не меняет после нового */
function radOpen(n){clearTimeout(radW);rad.ok=false;drawM();air.src=rad.u;air.play().catch(()=>{});radW=setTimeout(()=>{if(n==radN&&!rad.ok)radFail(n)},12000)}
function radFail(n){if(n!=radN||!rad?.on)return;clearTimeout(radW);if(++rad.k>3)return radStop(rad.n);rad.ok=false;drawM();radW=setTimeout(()=>{if(n==radN&&rad.on)radOpen(n)},1500*rad.k)}
async function radPlay(i){const s=stations[i];if(!s)return;const was=rad?.on,n=++radN;rad={n:s[0],u:s[1],on:true,ok:false,k:0};drawM();
 /* другая музыка ставится на паузу, чтобы не играли вместе */
 if(LIVE&&!was)try{await call('media','pause')}catch{}
 if(n!=radN)return;
 if(navigator.mediaSession){navigator.mediaSession.metadata=new MediaMetadata({title:s[0],artist:'Yupi'});navigator.mediaSession.playbackState='playing'}radOpen(n)}
air.onplaying=()=>{if(!rad?.on)return;rad.ok=true;rad.k=0;clearTimeout(radW);drawM()};
air.onerror=air.onended=()=>{if(rad?.on&&air.getAttribute('src'))radFail(radN)};
air.onwaiting=()=>{if(!rad?.on||!rad.ok)return;rad.ok=false;drawM();const n=radN;clearTimeout(radW);radW=setTimeout(()=>{if(n==radN&&!rad.ok)radFail(n)},12000)};
const radI=()=>stations.findIndex(s=>s[1]==rad?.u);
const radKey=d=>{const L=stations.length,i=radI();if(d=='0')return rad.on?radStop():radPlay(Math.max(0,i));if(L)radPlay(((i<0?0:i+ +d)%L+L)%L)};
if(navigator.mediaSession)for(const[k,f]of[['play',()=>rad&&!rad.on&&radKey('0')],['pause',()=>rad?.on&&radStop()],['stop',()=>rad?.on&&radStop()],['previoustrack',()=>rad&&radKey('-1')],['nexttrack',()=>rad&&radKey('1')]])try{navigator.mediaSession.setActionHandler(k,f)}catch{}
/* нажатие на станцию: включить, а на играющую выключить */
const radTap=i=>rad?.on&&rad.u==stations[i]?.[1]?radStop():radPlay(i);
const chips=small=>`<div class="mbs ${small?'sm':''}">${stations.map((s,i)=>`<button class="soft" data-rs="${i}" aria-pressed="${!!rad?.on&&rad.u==s[1]}" title="${esc(s[0])}"><span class="ic">${ico(rad?.on&&rad.u==s[1]?'pause':'play')}</span><span translate="no">${esc(s[0])}</span></button>`).join('')}<button class="soft dim" data-rn="1" title="Радиостанции">+ Станция</button>${mb.map(b=>`<a class="soft" href="${esc(b[1])}" target="_blank" rel="noopener">${mic(b[0])}<span translate="no">${esc(T(b[0]))}</span></a>`).join('')}<button class="soft dim" data-mbe="1">Кнопки</button></div>`;

const radSave=()=>{put('radio',stations);drawM()};
function radDlg(){let busy=false;modal('Радиостанции','<ul class="li wide tall" id="rl"></ul><label class="wide">Ссылка на станцию<input id="ru" autocomplete="off" placeholder="https://radio.elmag.me/elmag.mp3"></label><label class="wide">Название<input id="rnm" autocomplete="off" placeholder="Можно не писать: Yupi узнает сам"></label><div class="wide"><button type="button" class="soft" id="radd">Добавить станцию</button></div><p class="dim wide">Нужна прямая ссылка на поток. Подойдут MP3, AAC, OGG и файлы M3U или PLS.</p>',()=>{if($('ru').value.trim()){add();return false}},'Готово');
 const dr=()=>{$('rl').innerHTML=stations.map((s,i)=>`<li><input class="nm" data-rname="${i}" value="${esc(s[0])}" title="${esc(s[1])}" aria-label="Название станции"><button type="button" class="x" data-rup="${i}" aria-label="Выше" ${i?'':'disabled'}>↑</button><button type="button" class="x" data-rdel="${i}" aria-label="Удалить станцию">✕</button></li>`).join('')||'<li class="dim">Добавь первую станцию</li>'};dr();
 const add=async()=>{if(busy)return;let u=$('ru').value.trim(),n=$('rnm').value.trim();if(!u)return $('ru').focus();if(!/^[a-z]+:\/\//i.test(u))u='https://'+u;
  busy=true;$('radd').disabled=true;say('Проверяю станцию…');let r={url:u,name:''};if(LIVE)try{r=await call('radio_info',u)}catch{r={error:'Станция не отвечает. Проверь ссылку'}}busy=false;if(!$('radd'))return;$('radd').disabled=false;
  if(r.error)return say(r.error);if(r.hls&&!air.canPlayType('application/vnd.apple.mpegurl'))return say('Такой поток Yupi не играет. Нужна ссылка на MP3 или AAC');
  if(stations.some(s=>s[1]==r.url))return say('Такая станция уже есть');stations.push([n||r.name||host(r.url)||r.url,r.url]);radSave();dr();$('ru').value=$('rnm').value='';say('Станция добавлена')};
 $('radd').onclick=add;
 $('rl').onchange=e=>{const i=e.target.dataset.rname,v=e.target.value.trim();if(i===undefined)return;if(!v)return dr();if(rad?.u==stations[i][1])rad.n=v;stations[i]=[v,stations[i][1]];radSave()};
 $('rl').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.rup)stations.splice(d.rup-1,0,stations.splice(d.rup,1)[0]);if(d.rdel){const s=stations.splice(d.rdel,1)[0];if(rad?.u==s[1]){radStop();rad=null}}radSave();dr()}}
