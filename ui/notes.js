/* Заметки в формате Markdown: показ, кнопки оформления, отметка пунктов. Рядом вкладка с делами. */
/* строчное оформление; s уже без HTML, весь текст экранируется здесь */
function mdLine(s){const keep=[],put1=h=>`\u0000${keep.push(h)-1}\u0000`;
 s=esc(s.replace(/\u0000/g,'')).replace(/`([^`]+)`/g,(_,c)=>put1(`<code>${c}</code>`));
 const link=(t,u)=>put1(`<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
 s=s.replace(/!?\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g,(_,t,u)=>link(t,u)).replace(/https?:\/\/[^\s<\u0000]+[^\s<\u0000.,;:!?)»]/g,u=>link(u,u));
 s=s.replace(/\*\*(?=\S)(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^\wа-яё])__(?=\S)(.+?)__(?![\wа-яё])/gi,'$1<b>$2</b>').replace(/~~(?=\S)(.+?)~~/g,'<s>$1</s>')
  .replace(/(^|[^*\wа-яё])\*(?=[^\s*])(.+?)\*(?![*\wа-яё])/gi,'$1<em>$2</em>').replace(/(^|[^_\wа-яё])_(?=[^\s_])(.+?)_(?![_\wа-яё])/gi,'$1<em>$2</em>');
 for(let i=0;i<3;i++)s=s.replace(/\u0000(\d+)\u0000/g,(_,n)=>keep[n]);return s}
const LI=/^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/,HR=/^\s*([-*_])(\s*\1){2,}\s*$/,FENCE=/^\s*(```|~~~)/,HEAD=/^(#{1,6})\s+(.+?)\s*#*$/,TROW=/^\s*\|.*\|\s*$/,TSEP=/^\s*\|(\s*:?-+:?\s*\|)+\s*$/;
const deep=s=>s.replace(/\t/g,'    ').length;
/* off: номер первой строки в заметке, по нему отмечаются пункты */
function md(L,off=0){let h='',i=0;const cells=r=>r.trim().slice(1,-1).split('|').map(c=>mdLine(c.trim()));
 while(i<L.length){const l=L[i];let m;
  if(!l.trim()){i++;continue}
  if(m=l.match(FENCE)){const a=[];i++;while(i<L.length&&!L[i].trim().startsWith(m[1]))a.push(L[i++]);i++;h+=`<pre>${esc(a.join('\n'))}</pre>`;continue}
  if(m=l.match(HEAD)){h+=`<div class="mh mh${m[1].length}" role="heading" aria-level="${Math.min(6,m[1].length+2)}">${mdLine(m[2])}</div>`;i++;continue}
  if(HR.test(l)){h+='<hr>';i++;continue}
  if(/^\s*>/.test(l)){const s=i,a=[];while(i<L.length&&/^\s*>/.test(L[i]))a.push(L[i++].replace(/^\s*> ?/,''));h+=`<blockquote>${md(a,off+s)}</blockquote>`;continue}
  if(TROW.test(l)&&TSEP.test(L[i+1]||'')){h+=`<div class="mt"><table><tr>${cells(l).map(c=>`<th>${c}</th>`).join('')}</tr>`;i+=2;while(i<L.length&&TROW.test(L[i]))h+=`<tr>${cells(L[i++]).map(c=>`<td>${c}</td>`).join('')}</tr>`;h+='</table></div>';continue}
  if(LI.test(l)){[m,i]=list(L,i,off);h+=m;continue}
  const a=[l];i++;while(i<L.length&&L[i].trim()&&![LI,HR,FENCE,HEAD,TROW].some(r=>r.test(L[i]))&&!/^\s*>/.test(L[i]))a.push(L[i++]);h+=`<p>${a.map(mdLine).join('<br>')}</p>`}
 return h}
function list(L,i,off){const f=L[i].match(LI),d=deep(f[1]),num=/\d/.test(f[2]);let h=num?`<ol start="${parseInt(f[2])}">`:'<ul>';
 while(i<L.length){let m=L[i].match(LI);if(!m){if(L[i].trim()&&/^\s{2,}/.test(L[i])){h=h.replace(/<\/li>$/,'')+'<br>'+mdLine(L[i++].trim())+'</li>';continue}
   if(!L[i].trim()&&LI.test(L[i+1]||'')&&deep(L[i+1].match(LI)[1])>=d){i++;continue}break}
  const k=deep(m[1]);if(k<d)break;if(k>d+1){const[x,n]=list(L,i,off);h=h.replace(/<\/li>$/,'')+x+'</li>';i=n;continue}
  if(/\d/.test(m[2])!=num||HR.test(L[i]))break;
  const c=m[3].match(/^\[([ xX])\](?:\s+(.*))?$/);h+=c?`<li class="mc ${c[1]==' '?'':'on'}"><label><input type="checkbox" data-ml="${off+i}" ${c[1]==' '?'':'checked'}><span>${mdLine(c[2]||'')}</span></label></li>`:`<li>${mdLine(m[3])}</li>`;i++}
 return[h+(num?'</ol>':'</ul>'),i]}
/* первая строка для списка заметок, без значков */
const plain=s=>(s.split('\n').find(l=>l.trim())||'').replace(/^\s*(#{1,6}|>|[-*+](\s+\[[ xX]\])?|\d+[.)])\s+/,'').replace(/\*\*|~~|`/g,'').trim();

let nedit=false;
const nshow=()=>{press($('nmode'),b=>(b.dataset.nm=='edit')==nedit);$('note').hidden=$('mdbar').hidden=!nedit;$('nview').hidden=nedit;if(!nedit)$('nview').innerHTML=md($('note').value.split('\n'))||`<p class="dim">${T('Пустая заметка. Нажми «Правка», чтобы написать.')}</p>`;else grow()};
/* поле растёт вместе с текстом, чтобы не было второй прокрутки */
const grow=()=>{const t=$('note'),y=document.querySelector('main').scrollTop;t.style.height='auto';t.style.height=Math.max(420,t.scrollHeight+4)+'px';document.querySelector('main').scrollTop=y};
const nset=(on,focus)=>{nedit=on;nshow();if(on&&focus)$('note').focus()};
$('nmode').onclick=e=>{const b=e.target.closest('button');if(b)nset(b.dataset.nm=='edit',true)};
$('nview').onclick=e=>{const n=e.target.dataset.ml;if(n===undefined)return;const L=$('note').value.split('\n');L[n]=L[n].replace(/\[([ xX])\]/,(_,c)=>c==' '?'[x]':'[ ]');$('note').value=L.join('\n');$('note').oninput();nshow()};
$('nview').ondblclick=e=>{if(!e.target.closest('a,label'))nset(true,true)};
$('note').addEventListener('input',grow);

/* вставка через браузер, чтобы работала отмена Ctrl+Z */
const typeIn=(a,b,s)=>{const t=$('note');t.focus();t.setSelectionRange(a,b);if(s)document.execCommand('insertText',false,s);else if(a!=b)document.execCommand('delete')};
const MK={b:['**','**'],i:['*','*'],s:['~~','~~'],c:['`','`']},PRE={h:'## ',l:'- ',n:'1. ',t:'- [ ] ',q:'> '},ANY=/^(#{1,6} |> |[-*+] \[[ xX]\] |[-*+] |\d+[.)] )/;
function mdMark(k){const t=$('note'),v=t.value;let a=t.selectionStart,b=t.selectionEnd;const sel=v.slice(a,b);
 if(MK[k]){const[x,y]=MK[k];if(sel&&v.slice(a-x.length,a)==x&&v.slice(b,b+y.length)==y){typeIn(a-x.length,b+y.length,sel);return t.setSelectionRange(a-x.length,b-x.length)}
  typeIn(a,b,x+sel+y);return t.setSelectionRange(a+x.length,a+x.length+sel.length)}
 if(k=='a'){const u=/^https?:\/\/\S+$/.test(sel),s=u?`[](${sel})`:`[${sel}](https://)`;typeIn(a,b,s);return u?t.setSelectionRange(a+1,a+1):t.setSelectionRange(a+sel.length+3,a+s.length-1)}
 a=v.lastIndexOf('\n',a-1)+1;b=v.indexOf('\n',Math.max(b-(sel.endsWith('\n')?1:0),a));if(b<0)b=v.length;const L=v.slice(a,b).split('\n'),p=PRE[k],all1=L.every(l=>k=='n'?/^\d+[.)] /.test(l):l.startsWith(p)&&!(k=='l'&&/^- \[[ xX]\] /.test(l)));
 const s=L.map((l,i)=>{const c=l.replace(ANY,'');return all1?c:(k=='n'?i+1+'. ':p)+c}).join('\n');typeIn(a,b,s);L.length>1?t.setSelectionRange(a,a+s.length):t.setSelectionRange(a+s.length,a+s.length)}
$('mdbar').onmousedown=e=>e.preventDefault();
$('mdbar').onclick=e=>{const b=e.target.closest('[data-mk]');if(b)mdMark(b.dataset.mk)};
$('note').onkeydown=e=>{const t=e.target,ctrl=(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey;
 if(ctrl&&(e.code=='KeyB'||e.code=='KeyI')){e.preventDefault();return mdMark(e.code=='KeyB'?'b':'i')}
 /* Enter продолжает список, а на пустом пункте заканчивает его */
 if(e.key=='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.isComposing&&t.selectionStart==t.selectionEnd){const a=t.selectionStart,s=t.value.lastIndexOf('\n',a-1)+1,m=t.value.slice(s,a).match(/^(\s*)([-*+] \[[ xX]\] |[-*+] |(\d+)([.)]) |> )(.*)$/);if(!m)return;e.preventDefault();
  if(!m[5].trim())return typeIn(s,a,'');typeIn(a,a,'\n'+m[1]+(m[3]?+m[3]+1+m[4]+' ':m[2].replace(/\[[xX]\]/,'[ ]')));grow()}};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.code=='KeyE'&&!$('v-notes').hidden&&!$('npane').hidden){e.preventDefault();nset(!nedit,true)}});

/* вкладки: заметки и дела */
const ntab=k=>{press($('ntabs'),b=>b.dataset.nt==k);$('npane').hidden=$('nadd').hidden=k!='notes';$('tpane').hidden=k!='todo'};ntab('notes');
$('ntabs').onclick=e=>{const b=e.target.closest('button');if(b){ntab(b.dataset.nt);if(b.dataset.nt=='todo')$('todo2').focus()}};

/* другая заметка открывается готовой, пустая сразу для записи */
const nopen=other=>nset(other?!$('note').value.trim():nedit);no(0);
