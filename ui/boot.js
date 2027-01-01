/* Запуск. В программе данные лежат в базе yupi.db и загружаются до остальных скриптов;
   в макете (обычный браузер) вместо базы работает localStorage. */
const LIVE=location.hostname=='127.0.0.1'&&/^4782\d$/.test(location.port),MEM={};
const call=(n,...a)=>window.pywebview.api[n](...a);
const get=(k,d)=>{try{return JSON.parse(LIVE?MEM[k]??null:localStorage.getItem('yupi.'+k))??d}catch{return d}};
let queue={},busySave=null,holdSave=false,saveT=0;
let cnt={};
const put=(k,v)=>{if(LIVE&&k=='hosts')v=v.map(h=>[h[0],h[1],h[2],3,0]);const s=JSON.stringify(v);if(!LIVE){try{localStorage.setItem('yupi.'+k,s)}catch{}return}
 if(MEM[k]===s)return;MEM[k]=s;queue[k]=s;cnt[k]=(cnt[k]||0)+1;window.changed?.(k);
 /* заметки пишутся в файлы, поэтому ждём паузу в наборе */
 if(k=='notes'){clearTimeout(saveT);saveT=setTimeout(flush,700)}else flush()};
/* отправляет накопленное; true, когда всё сохранено */
async function flush(){if(busySave)await busySave;if(holdSave||!Object.keys(queue).length)return!holdSave;
 const q=queue;queue={};let ok=true;busySave=(async()=>{try{await call('save_data',q)}catch{ok=false;queue={...q,...queue};window.say?.('Не удалось сохранить данные. Попробую ещё раз');clearTimeout(saveT);saveT=setTimeout(flush,5000)}})();
 await busySave;busySave=null;return ok&&(Object.keys(queue).length?flush():true)}
/* первый запуск с базой: забираем то, что раньше хранилось в окне, без записей-примеров из макета */
const DEMO=/^(Оплатить интернет|Продлить страховку|Забрать посылку|Platiti internet|Produžiti osiguranje|Preuzeti paket|Pay the internet bill|Renew insurance|Pick up a parcel)$/;
function adopt(){const o={};for(const p of['pult.','yupi.'])for(const k of Object.keys(localStorage))if(k.startsWith(p)){try{o[k.slice(5)]=JSON.parse(localStorage.getItem(k))}catch{}}
 if(Array.isArray(o.todos))o.todos=o.todos.filter(t=>!DEMO.test(t[0]));
 if(Array.isArray(o.notes))o.notes=o.notes.filter(n=>(n[0]||n[1])&&!['USB-C\nHDMI\nNAS','AA, AAA\nUSB-C'].includes(n[1])).map((n,i)=>[n[0],n[1],n[2]||'n'+Date.now().toString(36)+i]);
 return o}
let CACHED=[],FIRST=false;
(async()=>{if(LIVE){document.body.classList.add('live');
  if(!window.pywebview?.api?.load_data)await new Promise(r=>addEventListener('pywebviewready',r,{once:true}));
  const r=await call('load_data');CACHED=r.apps;Object.assign(MEM,r.data);
  if(r.fresh){const o=adopt();FIRST=!Object.keys(o).length;for(const k in o)put(k,o[k]);await flush()}}
 for(const f of['i18n','weather','app','notes','radio','news','screens',...(LIVE?['desk','live','cloud']:[])])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=f+'.js';s.onload=ok;s.onerror=no;document.body.append(s)});
 document.body.classList.add('ready')})();
