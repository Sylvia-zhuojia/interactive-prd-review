// Work on display copies. The user's source order and stable field keys stay intact.
function orderedChanges(){
  const pageRank = new Map(source.pages.map((p,i)=>[p.id,i]));
  const typeRank = r => plain(value(r.typeKey)).trim()==='新增' ? 0 : 1;
  return source.changes.filter(v=>v.approved===true).slice().reverse()
    .sort((a,b)=>b.date.localeCompare(a.date) || (b.order??0)-(a.order??0))
    .map(v=>({...v,rows:v.rows.slice().sort((a,b)=>
      pageRank.get(a.pageId)-pageRank.get(b.pageId) || typeRank(a)-typeRank(b))}));
}
function changeRow(row,index,latest){
  const isNew=plain(value(row.typeKey)).trim()==='新增';
  return `<tr data-change-index="${index}">
    <td><span class="change-type ${isNew?'addition':''}" data-edit="${esc(row.typeKey)}">${t(row.typeKey)}</span></td>
    <td><button class="change-page" data-jump-change="${index}" data-edit="${esc(row.pageKey)}">${t(row.pageKey)}</button></td>
    <td class="${latest && row.highlight!==false?'change-current':''}" data-edit="${esc(row.summaryKey)}">${t(row.summaryKey)}</td>
  </tr>`;
}
let changeRows=[];
function renderChanges(){
  const versions=orderedChanges(), view=$('#changes-view');
  changeRows=[];
  if(!versions.length){view.innerHTML='<p class="changes-empty">尚无已确认的变更记录。</p>';return}
  const dates=versions.map((v,i)=>`<button data-version-jump="${i}">${esc(v.title)} · ${esc(v.date.slice(5).replace('-','/'))}</button>`).join('');
  const sections=versions.map((v,i)=>{
    const rows=v.rows.map(row=>changeRow(row,changeRows.push(row)-1,i===0)).join('');
    const table=rows?`<div class="change-scroll"><table aria-label="${esc(v.title)}变更"><thead><tr>
      <th scope="col">类型</th><th scope="col">所属页面</th><th scope="col">调整内容</th>
    </tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="first-review">初版评审稿</p>';
    return `<section class="change-version ${i?'historical':'current'}" id="review-version-${i}">
      <header><h2>${esc(v.title)}${i?'':'<small>最新</small>'}</h2><time datetime="${esc(v.date)}">${esc(v.date)}</time></header>${table}</section>`;
  }).join('');
  view.innerHTML=`<div class="change-intro"><p>点击所属页面，查看对应的原型和批注。</p><nav aria-label="跳到版本">${dates}</nav></div>`+sections;
}
function openChanges(match){
  viewChanges=true;
  $('#changes-view').hidden=false;
  $('#review-stage').hidden=true;
  navigation();renderChanges();updateURL();
  const index=changeRows.indexOf(match?.row);
  const target=index>=0?document.querySelector('[data-change-index="'+index+'"]'):
    match?.versionIndex!=null?document.getElementById('review-version-'+match.versionIndex):null;
  if(!target){window.scrollTo(0,0);return}
  target.classList.add('change-match');
  highlightSearch(target);
  target.scrollIntoView({block:'center',inline:'nearest'});
}
function searchChanges(words){
  const found=[];
  orderedChanges().forEach((v,versionIndex)=>{
    const version=v.title+' '+v.date;
    if(matches(version,words)||(!v.rows.length&&matches(version+' 初版评审稿',words))){
      found.push({kind:'change',versionIndex,title:v.title,location:v.date,snippet:v.rows.length?'查看该版本':'初版评审稿'});
      return;
    }
    for(const row of v.rows){
      const title=plain(value(row.pageKey)), summary=value(row.summaryKey);
      if(matches([version,value(row.typeKey),title,summary].join(' '),words))
        found.push({kind:'change',row,versionIndex,title,location:v.title+' · '+v.date,snippet:snippet(summary,words)});
    }
  });
  return found;
}
function openChangePage(row){
  const page=source.pages.find(p=>p.id===row.pageId);
  const note=page.notes.find(n=>n.id===row.noteId);
  const context=row.context??note?.contexts?.[0]??page.initialContext;
  go(row.pageId,row.stateId??note?.states?.[0]??page.states[0].id,{context,replace:true});
  window.scrollTo(0,0);
  setReviewView('prototype');
  if(note)requestAnimationFrame(()=>focusNote(note.id,'change'));
}
$('#changes-view').addEventListener('click',e=>{
  const jump=e.target.closest('[data-jump-change]'), version=e.target.closest('[data-version-jump]');
  if(jump)openChangePage(changeRows[Number(jump.dataset.jumpChange)]);
  if(version)document.getElementById('review-version-'+version.dataset.versionJump)?.scrollIntoView({block:'start'});
});
