/* Языки. Исходный текст интерфейса русский, перевод берётся из words.js.
   Содержимое, которое ввёл пользователь, помечено translate="no" и не переводится. */
const LANGS={ru:'Русский',sr:'Srpski',en:'English'},LOC={ru:'ru-RU',sr:'sr-Latn-ME',en:'en-GB'};
let lang=get('lang','ru');
if(!LANGS[lang])lang='ru';
const DICT=new Map(WORDS.map(w=>[w[0],w])),capF=s=>s[0].toUpperCase()+s.slice(1),lowF=s=>s[0].toLowerCase()+s.slice(1);
function T(s){if(lang=='ru'||!s||!/[А-Яа-яЁё]/.test(s))return s;const i=lang=='sr'?1:2,k=s.trim(),w=DICT.get(k);if(w)return s.replace(k,()=>w[i]);
 const l=DICT.get(lowF(k)),u=DICT.get(capF(k));if(l)return s.replace(k,()=>capF(l[i]));if(u)return s.replace(k,()=>lowF(u[i]));
 for(const r of RULES){const m=k.match(r[0]);if(m)return r[i].replace(/\$(\d)/g,(_,n)=>T(m[n]))}
 for(const p of [': ',', '])if(k.includes(p))return k.split(p).map(T).join(p);return s}
const seen=new WeakMap,ATT=['placeholder','title','aria-label','label'];
const free1=n=>!(n.nodeType==1?n:n.parentElement)?.closest('[translate=no]:not(input),script,style');
function tx(n,again){const r=seen.get(n);if(r&&r.out===n.data&&!again)return;const src=r&&r.out===n.data?r.src:n.data;const out=free1(n)?T(src):src;seen.set(n,{src,out});if(out!==n.data)n.data=out}
function ta(e,a,again){const v=e.getAttribute(a);if(v===null)return;const m=seen.get(e)||{},r=m[a];if(r&&r.out===v&&!again)return;const src=r&&r.out===v?r.src:v,out=T(src);m[a]={src,out};seen.set(e,m);if(out!==v)e.setAttribute(a,out)}
function walk(n,again){if(n.nodeType==3)return tx(n,again);if(n.nodeType!=1)return;ATT.forEach(a=>ta(n,a,again));n.childNodes.forEach(c=>walk(c,again))}
function relabel(){document.documentElement.lang=lang=='sr'?'sr-Latn':lang;walk(document.body,true)}
new MutationObserver(ms=>{if(lang=='ru')return;for(const m of ms){if(m.type=='childList')m.addedNodes.forEach(n=>walk(n));else if(m.type=='characterData')tx(m.target);else ta(m.target,m.attributeName)}}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATT});
