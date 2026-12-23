// This sidebar edits one field at a time. Capture the revision when the field opens.
const panel = $('#editor-panel'), input = $('#editor-value');
let initialText = '', previousField = null;
const hasDraft = () => !panel.hidden && input.value !== initialText;
function editorPreview(){
  $('#editor-preview').innerHTML = rich(input.value) || '<span>暂无内容</span>';
  $('#editor-warning').hidden = true;
}
function warnEditor(message){
  const warning = $('#editor-warning');
  warning.textContent = message;
  warning.hidden = false;
  warning.scrollIntoView({block:'nearest'});
  input.focus({preventScroll:true});
}
function closeEditor(){
  panel.hidden = true;
  document.documentElement.classList.remove('has-editor');
  document.querySelectorAll('.editing-field').forEach(el=>el.classList.remove('editing-field'));
  selectedKey = selectedPendingId = null;
  initialText = input.value = '';
  for(const id of ['editor-path','editor-subject','editor-preview','editor-warning']){
    document.getElementById(id).textContent = '';
  }
  $('#editor-warning').hidden = true;
  if(previousField?.isConnected) previousField.focus({preventScroll:true});
  previousField = null;
  scheduleMap();
}
function mayLeaveEditor(){
  if(!hasDraft())return true;
  warnEditor('这处文字还没保存。请先保存修改，或点「取消」放弃本次编辑。');
  return false;
}
function showEditor(target){
  const key = target.dataset.edit;
  if(!(key in source.fields))return;
  if(!panel.hidden && key===selectedKey){input.focus({preventScroll:true});return}
  if(!mayLeaveEditor())return;
  previousField?.classList.remove('editing-field');
  previousField = target;
  selectedKey = key;
  selectedBaseRevision = pending[key]?.baseRevision ?? state.entries[key]?.revision ?? 0;
  selectedPendingId = pending[key]?.id ?? null;
  const card = target.closest('.callout'), row = target.closest('[data-change-index]');
  let path = plain(value(pageDef().titleKey)) + ' / ' + ($('#states .active')?.textContent || '');
  let subject = target.closest('#prototype')?'界面文案':target.closest('#states')?'页面状态':'页面标题';
  let label = '编辑文字';
  if(card){
    activeNote = card.dataset.note;
    syncSelection();
    subject = '批注 ' + card.querySelector('.note-number').textContent + ' · ' + card.querySelector('h2').textContent;
    label = target.closest('.note-section')?.querySelector('h3')?.textContent || (target.closest('details')?'完整规则':'批注标题');
  }else if(target.closest('[data-guide-block]')){
    const section=target.closest('[data-guide-block]');
    subject=guideText(section.dataset.guideBlock);
    const cell=target.closest('td,th');
    label=cell?section.querySelectorAll('thead th')[cell.cellIndex].textContent:
          target.closest('svg')?'流程节点或分支':'标题';
  }else if(row){
    const version = row.closest('.change-version');
    path = '变更记录 / ' + version.querySelector('h2').firstChild.textContent;
    subject = row.querySelector('.change-page').textContent;
    label = version.querySelectorAll('th')[target.closest('td').cellIndex].textContent;
  }
  $('#editor-path').textContent = path;
  $('#editor-subject').textContent = subject;
  $('#editor-label').textContent = label;
  $('#editor-preview').classList.toggle('change-current',target.classList.contains('change-current'));
  $('#editor-preview').classList.toggle('editor-history',!!target.closest('.change-version.historical'));
  initialText = input.value = value(key);
  editorPreview();
  panel.hidden = false;
  document.documentElement.classList.add('has-editor');
  target.classList.add('editing-field');
  panel.querySelector('.editor-body').scrollTop = 0;
  input.focus({preventScroll:true});
  requestAnimationFrame(()=>{
    if(panel.hidden)return;
    layoutMap();
    if(row||target.closest('#guide-view'))target.scrollIntoView({block:'nearest',inline:'nearest'});
    else {
      revealHorizontal(card || target.closest('#prototype'));
      if(card && innerWidth>=780)target.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  });
}
function handleEditingClick(e){
  if(!editing || panel.contains(e.target) || e.target.closest('#conflict-dialog'))return;
  const field = e.target.closest('[data-edit]');
  if(field?.dataset.edit){
    e.preventDefault();e.stopImmediatePropagation();showEditor(field);return;
  }
  if(e.target.closest('#prototype')){e.preventDefault();e.stopImmediatePropagation();return}
  if(panel.hidden)return;
  if(!mayLeaveEditor()){e.preventDefault();e.stopImmediatePropagation();return}
  closeEditor();
}
function saveEditor(){
  if(panel.hidden)return;
  if(hasDraft() && isGuide()){
    const d=guideState().diagram;
    for(const n of d?.nodes||[]){
      if(n.kind!=='decision')continue;
      const keys=d.edges.filter(e=>e.from===n.id).map(e=>e.labelKey);
      if(!keys.includes(selectedKey))continue;
      const labels=keys.map(k=>plain(k===selectedKey?input.value:value(k)).trim());
      if(labels.includes('')||new Set(labels).size!==keys.length){
        warnEditor('同一个判断的每条分支都要写明条件，且不能重复。');return;
      }
    }
  }
  if(hasDraft())setEdit(selectedKey,input.value);
  closeEditor();
}
function formatSelection(kind){
  const [left,right] = kind==='bold'?['**','**']:['[[red]]','[[/red]]'];
  const text = input.value;
  let a = input.selectionStart, b = input.selectionEnd;
  if(a===b){warnEditor('请先在编辑框里选中要设置格式的文字。');return}
  let chunk = text.slice(a,b);
  if(chunk.startsWith(left) && chunk.endsWith(right) && chunk.length>=left.length+right.length){
    chunk = chunk.slice(left.length,chunk.length-right.length);
  }else if(text.slice(0,a).endsWith(left) && text.slice(b).startsWith(right)){
    a-=left.length;b+=right.length;
  }else chunk = left+chunk+right;
  input.setRangeText(chunk,a,b,'select');
  input.focus({preventScroll:true});editorPreview();
}
input.addEventListener('input',editorPreview);
panel.querySelectorAll('[data-format]').forEach(button=>{
  button.onclick=()=>formatSelection(button.dataset.format);
});
$('#editor-save').onclick=saveEditor;
$('#editor-cancel').onclick=closeEditor;
$('#editor-close').onclick=()=>{if(mayLeaveEditor())closeEditor()};
window.addEventListener('keydown',e=>{
  if(panel.hidden || e.isComposing || $('#conflict-dialog').open)return;
  if(!panel.contains(e.target) && e.key==='Enter'){
    if(!mayLeaveEditor()){e.preventDefault();e.stopImmediatePropagation();return}
    closeEditor();
  }
  if(e.key==='Escape'){
    e.preventDefault();e.stopImmediatePropagation();
    if(mayLeaveEditor())closeEditor();
  }else if(e.key==='Enter' && (e.ctrlKey || e.metaKey)){
    e.preventDefault();e.stopImmediatePropagation();saveEditor();
  }
},true);
window.addEventListener('beforeunload',e=>{
  if(hasDraft()){e.preventDefault();e.returnValue=''}
});
