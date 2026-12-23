(()=>{
'use strict';
const $=s=>document.querySelector(s),copy=x=>JSON.parse(JSON.stringify(x)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const source=JSON.parse($('#review-source').textContent),seed=JSON.parse($('#editor-seed').textContent),storeKey='prd-review.'+source.documentId;
let state=copy(seed),pending=copy(seed.pending||{}),recovery=[],recoveryQueues=[],editing=false,selectedKey=null,selectedBaseRevision=0,selectedPendingId=null,online=false,saving=false,editTimer=null,conflicts=[],buildError='',notesSignature='',route={page:source.initialPage,state:'default',context:'active',scroll:0},stack=[],renderers=new Map(),viewChanges=false;
let client;try{client=sessionStorage.getItem(storeKey+'.client')||crypto.randomUUID();sessionStorage.setItem(storeKey+'.client',client)}catch(_){client=String(Date.now())+Math.random()}
delete state.pending;
const queueKey=storeKey+'.queue.'+client;
try{const cached=JSON.parse(localStorage.getItem(storeKey+'.snapshot')||'null');if(cached?.documentId===source.documentId&&cached.revision>state.revision)state=cached;const own=localStorage.getItem(queueKey);if(own!==null)pending=JSON.parse(own);else {for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith(storeKey+'.queue.'))continue;const entries=JSON.parse(localStorage.getItem(k)||'{}');if(!Object.keys(entries).length)continue;recoveryQueues.push(k);for(const [key,op]of Object.entries(entries)){if(!(key in source.fields)||op.value===state.entries[key]?.value)continue;if(!pending[key])pending[key]=op;else if(pending[key].value!==op.value)recovery.push({key,alternative:op})}}}for(const key of Object.keys(pending))if(!(key in source.fields))delete pending[key]}catch(_){}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=s=>esc(s).replace(/\*\*([\s\S]+?)\*\*/g,'<strong>$1</strong>').replace(/\[\[red\]\]([\s\S]+?)\[\[\/red\]\]/g,'<span class="changed">$1</span>').replace(/\n/g,'<br>');
const value=k=>pending[k]?.value??state.entries[k]?.value??source.fields[k]??'',t=k=>rich(value(k));
const pageDef=()=>source.pages.find(p=>p.id===route.page),current=()=>copy(route);
const api=name=>new URL('__review__/'+name,location.href).href;
function status(){const text=(conflicts.length||recovery.length)?'有冲突，正在等你选择':saving?'正在同步…':buildError?'修改已保存，HTML生成失败':Object.keys(pending).length?(online?'等待同步…':'仅本机暂存，待同步'):online?'已同步到文件':'仅本机暂存，可导出HTML';$('#save-status').textContent=text;$('#save-status').classList.toggle('attention',!!conflicts.length||!!recovery.length||!!buildError)}
function persist(){try{localStorage.setItem(storeKey+'.snapshot',JSON.stringify(state));localStorage.setItem(queueKey,JSON.stringify(pending))}catch(_){$('#save-status').textContent='浏览器暂存失败，请导出HTML'}}
function finishRecovery(){if(recovery.length)return;persist();try{for(const k of recoveryQueues)localStorage.removeItem(k)}catch(_){}recoveryQueues=[]}
function notify(text){const el=$('#review-toast');el.textContent=text;el.hidden=false;clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.hidden=true,2400)}
__REVIEW_MAP_SEARCH__
function navigation(){
 renderDirectory();
 document.body.classList.toggle('is-changes',viewChanges);
 $('#doc-title').textContent=source.title;document.title=source.title;$('#module-name').textContent=viewChanges?'版本与范围':pageDef().module;$('#page-title').innerHTML=viewChanges?'变更记录':t(pageDef().titleKey);$('#page-title').dataset.edit=viewChanges?'':pageDef().titleKey;
 $('#open-changes').classList.toggle('active',viewChanges);
 $('#states').innerHTML=viewChanges?'':pageDef().states.map(s=>`<button data-review-state="${esc(s.id)}" class="${route.state===s.id?'active':''}" data-edit="${esc(s.labelKey)}">${t(s.labelKey)}</button>`).join('');
}
function noteMarkup(note,index){return `<article class="callout" data-note="${esc(note.id)}" tabindex="0" role="group" aria-label="批注${index+1}：${esc(plain(value(note.titleKey)))}"><header><button class="note-number" data-focus-module="${esc(note.id)}" aria-label="定位界面区域${index+1}">${index+1}</button><h2 data-edit="${esc(note.titleKey)}">${t(note.titleKey)}</h2><button data-focus-module="${esc(note.id)}" aria-label="定位界面区域${index+1}">↗</button></header>${note.sections.map(s=>`<section class="note-section"><h3>${esc(s.label)}</h3><p data-edit="${esc(s.key)}">${t(s.key)}</p></section>`).join('')}${note.detailsKey?`<details><summary>展开完整规则</summary><p data-edit="${esc(note.detailsKey)}">${t(note.detailsKey)}</p></details>`:''}</article>`}
function updateNotes(force=false){
 if(viewChanges)return;
 const notes=matchingNotes().filter(n=>anchorMeasure(n));
 const signature=route.page+'|'+route.state+'|'+route.context+'|'+notes.map(n=>n.id).join(',');if(!force&&signature===notesSignature){scheduleMap();return}notesSignature=signature;currentNotes=notes;
 const left=notes.filter(n=>n.side==='left'),right=notes.filter(n=>n.side!=='left');
 $('#notes-left').innerHTML=left.map(n=>noteMarkup(n,pageDef().notes.indexOf(n))).join('');$('#notes-right').innerHTML=right.map(n=>noteMarkup(n,pageDef().notes.indexOf(n))).join('');
 if(searchTarget?.pageId===route.page){const card=[...document.querySelectorAll('.callout')].find(x=>x.dataset.note===searchTarget.noteId);if(card){card.querySelectorAll('details').forEach(x=>x.open=true);highlightSearch(card);requestAnimationFrame(()=>scrollNoteToMatch(card))}}
 renderPins();syncSelection();
}
function renderPrototype(){
 const renderer=renderers.get(route.page),scroll=route.scroll||0;
 $('#prototype').innerHTML=renderer?renderer():`<div class="app-empty">请为此页面补充原型。</div>`;$('#prototype').scrollTop=scroll;
 matchingNotes().forEach(n=>{const anchor=noteAnchor(n);if(anchor){anchor.dataset.reviewNumber=String(noteNumber(n));anchor.classList.add('review-module')}});
 requestAnimationFrame(()=>updateNotes(true));
}
function updateURL(){const url=new URL(location);url.searchParams.set('page',viewChanges?'changes':route.page);url.searchParams.set('state',route.state);history.replaceState(null,'',url)}
function refresh({prototype=false}={}){navigation();if(viewChanges)renderChanges();else{if(prototype)renderPrototype();else updateNotes(true)}status()}
function go(id,stateId='default',options={}){
 const def=source.pages.find(p=>p.id===id);if(!def){notify('目标页面不存在');return}activeNote='';searchTarget=null;
 route.scroll=$('#prototype').scrollTop;
 if(!options.replace)stack.push(copy(route));
 viewChanges=false;$('#changes-view').hidden=true;$('#review-stage').hidden=false;
 route={page:id,state:def.states.some(s=>s.id===stateId)?stateId:def.states[0].id,context:options.context||def.initialContext||'active',scroll:0};
 renderPrototype();navigation();updateURL();
}
function back(){if(!stack.length)return go(source.initialPage,'default',{replace:true});route=stack.pop();viewChanges=false;$('#changes-view').hidden=true;$('#review-stage').hidden=false;renderPrototype();navigation();updateURL()}
function root(id){const origin=[...stack].reverse().find(r=>r.page===id);stack=[];if(origin){route=origin;viewChanges=false;$('#changes-view').hidden=true;$('#review-stage').hidden=false;renderPrototype();navigation();updateURL()}else go(id,'default',{replace:true})}
function setContext(context){activeNote='';searchTarget=null;route.context=context;route.scroll=$('#prototype').scrollTop;renderPrototype();updateNotes(true)}
__REVIEW_CHANGES__
function showEditor(key){if(!(key in source.fields))return;selectedKey=key;selectedBaseRevision=pending[key]?.baseRevision??state.entries[key]?.revision??0;selectedPendingId=pending[key]?.id??null;$('#editor-label').textContent='修改这处文字；不改变已定布局和跳转。';$('#editor-value').value=value(key);$('#editor-dialog').showModal();$('#editor-value').focus()}
function setEdit(key,text){const previous=pending[key],current=state.entries[key];pending[key]={key,value:text,baseRevision:previous?.baseRevision??selectedBaseRevision,id:client+'-'+Date.now()+'-'+Math.random(),at:Date.now()};if(current?.value===text)delete pending[key];persist();refresh({prototype:key.startsWith('ui.')});clearTimeout(editTimer);editTimer=setTimeout(flush,350)}
function mergeRemote(remote){
 if(remote.documentId!==source.documentId)throw Error('文档不匹配');
 for(const [key,entry] of Object.entries(remote.entries)){
  const prior=state.entries[key];if(!prior||entry.revision>=prior.revision)state.entries[key]=entry;
  const op=pending[key];if(op&&op.value===entry.value)delete pending[key];
 }
 state.revision=Math.max(state.revision,remote.revision);persist();
}
async function pull(){
 if(!/^https?:$/.test(location.protocol))return status();
 try{const response=await fetch(api('state'),{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!response.ok)throw Error();const data=await response.json(),before=JSON.stringify(state.entries);mergeRemote(data.state);online=true;buildError=data.buildError||'';if(before!==JSON.stringify(state.entries))refresh({prototype:true});if(Object.keys(pending).length&&!saving&&!conflicts.length&&!recovery.length)flush()}
 catch(_){online=false}status();
}
function showConflict(){
 const draft=recovery[0],key=draft?.key||conflicts[0];if(!key){$('#conflict-dialog').close();status();return}
 $('#conflict-dialog h2').textContent=draft?'发现不同的未同步修改':'这处内容有新修改';$('#conflict-dialog .conflict-columns section:last-child b').textContent=draft?'另一份未同步修改':'文件中的修改';$('#keep-remote').textContent=draft?'保留另一份':'保留文件版本';$('#conflict-local').textContent=pending[key]?.value||'';$('#conflict-remote').textContent=draft?draft.alternative.value:(state.entries[key]?.value??source.fields[key]??'');
 if(!$('#conflict-dialog').open)$('#conflict-dialog').showModal();status();
}
async function flush(){
 clearTimeout(editTimer);if(saving||conflicts.length||recovery.length||!Object.keys(pending).length)return;
 persist();if(!/^https?:$/.test(location.protocol)){online=false;return status()}
 saving=true;status();const sent=Object.values(pending).slice(0,100).map(op=>copy(op));
 try{
  const response=await fetch(api('save'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({documentId:source.documentId,client,operations:sent}),signal:AbortSignal.timeout(10000)});
  const data=await response.json();if(!response.ok&&response.status!==409)throw Error();
  for(const op of sent){const entry=data.state.entries[op.key];if(!entry||entry.value!==op.value||(data.conflicts||[]).includes(op.key))continue;const next=pending[op.key];if(next&&next.id!==op.id&&next.baseRevision===op.baseRevision)next.baseRevision=entry.revision;if(selectedKey===op.key&&selectedPendingId===op.id){selectedBaseRevision=entry.revision;selectedPendingId=null}}
  mergeRemote(data.state);online=true;buildError=data.buildError||'';conflicts=(data.conflicts||[]).filter(k=>pending[k]);refresh({prototype:true});if(conflicts.length||recovery.length)showConflict();
 }catch(_){online=false}finally{saving=false;status();if(Object.keys(pending).length&&online&&!conflicts.length&&!recovery.length&&!buildError)editTimer=setTimeout(flush,300)}
}
function resolveConflict(keepLocal){if(recovery.length){const draft=recovery.shift();if(!keepLocal)pending[draft.key]=draft.alternative;persist();finishRecovery();refresh({prototype:true});showConflict();if(!recovery.length)flush();return}const key=conflicts.shift();if(keepLocal&&pending[key])pending[key].baseRevision=state.entries[key]?.revision??0;else delete pending[key];persist();refresh({prototype:true});showConflict();if(!conflicts.length)flush()}
function exportHTML(){
 const outputState=copy(state);outputState.pending=copy(pending);
 const doc=document.documentElement.cloneNode(true);doc.querySelector('#editor-seed').textContent=JSON.stringify(outputState).replace(/</g,'\\u003c');
 const config=copy(source);doc.querySelector('#review-source').textContent=JSON.stringify(config).replace(/</g,'\\u003c');
 doc.querySelectorAll('dialog[open]').forEach(el=>el.removeAttribute('open'));doc.classList.remove('is-editing');
 const blob=new Blob(['<!doctype html>\n'+doc.outerHTML],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=source.title.replace(/[<>:"/\\|?*]/g,'-')+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('已导出包含当前修改的HTML');
}
function start(){
 $('#toggle-edit').textContent='编辑模式';document.documentElement.classList.remove('is-editing');
 document.documentElement.style.setProperty('--device-width',source.device.width+'px');document.documentElement.style.setProperty('--device-height',source.device.height+'px');$('#review-notice').textContent=source.reviewNotice||'';
 wireReviewMap();
 const params=new URLSearchParams(location.search),id=params.get('page');if(id==='changes')openChanges();else go(source.pages.some(p=>p.id===id)?id:source.initialPage,params.get('state')||'default',{replace:true});
 if(recovery.length)showConflict();else finishRecovery();pull();setInterval(pull,3500);status();
}
// Capture editing before any prototype event can fire. Only stable text fields are editable.
window.addEventListener('click',e=>{if(!editing)return;const target=e.target.closest('[data-edit]');if(target?.dataset.edit){e.preventDefault();e.stopImmediatePropagation();showEditor(target.dataset.edit);return}if(e.target.closest('#prototype')){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('click',e=>{
 const p=e.target.closest('[data-review-page]');if(p)return go(p.dataset.reviewPage);
 const s=e.target.closest('[data-review-state]');if(s)return go(route.page,s.dataset.reviewState,{replace:true,context:route.context});
 const result=e.target.closest('[data-search-result]');if(result)return openSearchResult(+result.dataset.searchResult);
 const pin=e.target.closest('[data-focus-note]');if(pin)return focusNote(pin.dataset.focusNote,'pin');
 const focus=e.target.closest('[data-focus-module]');if(focus)return focusNote(focus.dataset.focusModule);
 const card=e.target.closest('.callout');if(card&&!e.target.closest('details,button,a,input,textarea'))return focusNote(card.dataset.note);
 const mobile=e.target.closest('[data-review-view]');if(mobile)setReviewView(mobile.dataset.reviewView);
});
document.addEventListener('keydown',e=>{const card=e.target.closest('.callout');if(card&&e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();focusNote(card.dataset.note)}});
$('#toggle-edit').onclick=()=>{editing=!editing;document.documentElement.classList.toggle('is-editing',editing);$('#toggle-edit').textContent=editing?'完成编辑':'编辑模式'};
$('#editor-save').onclick=()=>{setEdit(selectedKey,$('#editor-value').value);$('#editor-dialog').close()};
$('#open-changes').onclick=()=>openChanges();$('#export-html').onclick=exportHTML;
$('#keep-local').onclick=()=>resolveConflict(true);$('#keep-remote').onclick=()=>resolveConflict(false);
$('#conflict-dialog').addEventListener('cancel',e=>e.preventDefault());
$('#prototype').addEventListener('scroll',()=>{route.scroll=$('#prototype').scrollTop;requestAnimationFrame(()=>updateNotes())},{passive:true});
window.addEventListener('storage',e=>{if(e.key===storeKey+'.snapshot')pull()});
window.addEventListener('beforeunload',persist);
window.PRD={register:(id,renderer)=>renderers.set(id,renderer),current,go,back,root,setContext,t,esc,value,notify,editing:()=>editing,start,rerender:()=>renderPrototype()};
})();
