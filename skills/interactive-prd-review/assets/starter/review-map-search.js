// Review-only numbering, connectors and effective-text search. Never changes product fields.
let searchQuery='',searchResults=[],activeNote='',searchTarget=null,currentNotes=[],mapFrame=0,mapObserver=null;
const plain=text=>String(text??'').replace(/\*\*|\[\[\/?red\]\]/g,''),tokens=()=>searchQuery.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
const matches=(text,words)=>words.every(word=>plain(text).toLocaleLowerCase().includes(word));
const noteNumber=note=>pageDef().notes.indexOf(note)+1;
function matchingNotes(){return pageDef().notes.filter(n=>(!n.states||n.states.includes(route.state))&&(!n.contexts||n.contexts.includes(route.context)))}
function noteAnchor(note){return $('#prototype').querySelector(note.selector)||(note.fallbackSelector?$('#prototype').querySelector(note.fallbackSelector):null)}
function anchorMeasure(note){
 const anchor=noteAnchor(note),root=$('#prototype');if(!anchor)return null;
 const b=anchor.getBoundingClientRect(),r=root.getBoundingClientRect();let top=r.top,bottom=r.bottom,left=r.left,right=r.right;
 for(let parent=anchor.parentElement;parent&&parent!==root;parent=parent.parentElement){const style=getComputedStyle(parent),p=parent.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(style.overflowY)){top=Math.max(top,p.top);bottom=Math.min(bottom,p.bottom)}if(/auto|scroll|hidden|clip/.test(style.overflowX)){left=Math.max(left,p.left);right=Math.min(right,p.right)}}
 const visible={left:Math.max(left,b.left),right:Math.min(right,b.right),top:Math.max(top,b.top),bottom:Math.min(bottom,b.bottom)};
 if(b.width<=0||b.height<=0||visible.right-visible.left<2||visible.bottom-visible.top<4)return null;
 return {...visible,anchor};
}
function scheduleMap(){cancelAnimationFrame(mapFrame);mapFrame=requestAnimationFrame(layoutMap)}
function pinMarkup(note){return `<button class="review-pin" data-focus-note="${esc(note.id)}" aria-label="查看批注${noteNumber(note)}：${esc(plain(value(note.titleKey)))}">${noteNumber(note)}</button>`}
function renderPins(){const layer=$('#review-pins');layer.innerHTML=currentNotes.map(pinMarkup).join('');scheduleMap()}
function syncSelection(){
 document.querySelectorAll('#review-stage [data-note],#review-pins [data-focus-note],#review-wires [data-wire]').forEach(el=>el.classList.toggle('is-selected',(el.dataset.note||el.dataset.focusNote||el.dataset.wire)===activeNote));
}
function layoutMap(){
 if(viewChanges||isGuide())return;const stage=$('#review-stage'),device=$('#prototype'),wide=matchMedia('(min-width:1001px)').matches;
 const svg=$('#review-wires'),pins=$('#review-pins');if(!wide&&document.body.dataset.reviewView==='notes'){svg.innerHTML='';pins.hidden=true;return}pins.hidden=false;
 const origin=stage.getBoundingClientRect(),rootRect=device.getBoundingClientRect(),lanes={left:[],right:[]};
 for(const note of currentNotes){const card=[...stage.querySelectorAll('.callout')].find(x=>x.dataset.note===note.id),pin=[...pins.children].find(x=>x.dataset.focusNote===note.id),m=anchorMeasure(note);if(!card||!pin)continue;pin.hidden=!m;if(!m)continue;
  const side=note.side==='left'?'left':'right',y=(m.top+m.bottom)/2-origin.top,x=(side==='left'?m.left-12:m.right+12)-origin.left;
  Object.assign(pin.style,{left:(Math.max(rootRect.left-origin.left-13,Math.min(rootRect.right-origin.left+13,x))-11)+'px',top:(y-11)+'px'});lanes[side].push({note,card,pin,y});
 }
 let canvasBottom=rootRect.bottom-origin.top;
 for(const side of ['left','right']){const lane=$('#notes-'+side),list=lanes[side].sort((a,b)=>a.y-b.y);let cursor=18;
  for(const item of list){const {card,y}=item;if(wide){card.style.maxHeight=Math.max(170,Math.min(innerHeight-190,(rootRect.height-32-(list.length-1)*16)/Math.max(1,list.length)))+'px';const top=Math.max(cursor,Math.min(y-card.offsetHeight/2,rootRect.height-card.offsetHeight));card.style.top=Math.max(10,top)+'px';cursor=top+card.offsetHeight+16;canvasBottom=Math.max(canvasBottom,cursor)}else{card.style.top='';card.style.maxHeight=''}
  }if(wide)lane.style.height=Math.max(rootRect.height,cursor)+'px';else lane.style.height='';
 }
 if(wide){stage.style.minHeight=Math.max(rootRect.height,canvasBottom)+'px';svg.hidden=false;svg.setAttribute('viewBox',`0 0 ${stage.clientWidth} ${stage.clientHeight}`);svg.innerHTML=Object.values(lanes).flat().map(({note,card,pin})=>{const c=card.getBoundingClientRect(),p=pin.getBoundingClientRect(),left=note.side==='left',startX=(left?c.right:c.left)-origin.left,startY=c.top-origin.top+24,endX=p.left+p.width/2-origin.left,endY=p.top+p.height/2-origin.top,elbow=left?startX+12:startX-12;return `<path data-wire="${esc(note.id)}" d="M${startX},${startY} H${elbow} V${endY} H${endX}"/>`}).join('')}else{stage.style.minHeight='';svg.innerHTML='';svg.hidden=true}
 syncSelection();if(searchTarget?.pageId===route.page){const card=[...stage.querySelectorAll('.callout')].find(x=>x.dataset.note===searchTarget.noteId);if(card)scrollNoteToMatch(card)}
}
function revealHorizontal(el){const canvas=$('#review-canvas');if(!el||!canvas)return;const a=canvas.getBoundingClientRect(),b=el.getBoundingClientRect();if(b.left<a.left+12)canvas.scrollLeft+=b.left-a.left-12;else if(b.right>a.right-12)canvas.scrollLeft+=b.right-a.right+12}
function scrollPageTo(el){if(!el)return;const r=el.getBoundingClientRect();if(r.top<115||r.bottom>innerHeight-20)window.scrollTo({top:Math.max(0,scrollY+r.top-130),behavior:'auto'})}
function scrollPrototypeTo(anchor){
 const root=$('#prototype');if(!anchor)return;const path=[];for(let parent=anchor.parentElement;parent;parent=parent.parentElement){if(parent===root||/auto|scroll/.test(getComputedStyle(parent).overflowY))path.push(parent);if(parent===root)break}
 for(const parent of path){const a=anchor.getBoundingClientRect(),r=parent.getBoundingClientRect();if(a.top<r.top+10||a.bottom>r.bottom-10)parent.scrollTop+=a.top-r.top-70}route.scroll=root.scrollTop;
}
function setReviewView(view){document.body.dataset.reviewView=view;document.querySelectorAll('[data-review-view]').forEach(button=>button.classList.toggle('active',button.dataset.reviewView===view));requestAnimationFrame(()=>{updateNotes();scheduleMap()})}
function focusNote(id,from='note'){
 const note=matchingNotes().find(n=>n.id===id);if(!note)return;activeNote=id;
 const narrow=matchMedia('(max-width:1000px)').matches;if(narrow)setReviewView(from==='pin'||from==='search'||from==='change'?'notes':'prototype');
 if(from!=='pin')scrollPrototypeTo(noteAnchor(note));updateNotes(true);
 const card=[...document.querySelectorAll('.callout')].find(x=>x.dataset.note===id),anchor=noteAnchor(note);
 document.querySelectorAll('.module-focus').forEach(x=>x.classList.remove('module-focus'));if(anchor)anchor.classList.add('module-focus');
 if(card&&from==='change'){card.querySelectorAll('details').forEach(x=>x.open=true)}
 if(card&&from==='search'){card.querySelectorAll('details').forEach(x=>x.open=true);highlightSearch(card);requestAnimationFrame(()=>scrollNoteToMatch(card))}
 syncSelection();requestAnimationFrame(()=>{layoutMap();if(from==='pin'||from==='search'||from==='change'){revealHorizontal(card);scrollPageTo(card)}else{revealHorizontal(anchor);scrollPageTo($('#prototype'))}});
}
function searchHighlightHTML(text,words){
 const raw=String(text),lower=raw.toLocaleLowerCase(),ranges=[];for(const word of words){let at=0;while(word&&(at=lower.indexOf(word,at))>=0){ranges.push([at,at+word.length]);at+=word.length}}
 const cuts=[...new Set([0,raw.length,...ranges.flat()])].sort((a,b)=>a-b);return cuts.slice(0,-1).map((a,i)=>{const b=cuts[i+1],part=esc(raw.slice(a,b));return ranges.some(([x,y])=>x<b&&y>a)?'<mark class="search-match">'+part+'</mark>':part}).join('');
}
function highlightSearch(root){
 root.querySelectorAll('mark.search-match').forEach(x=>x.replaceWith(document.createTextNode(x.textContent)));root.normalize();
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let node,offset=0;
 while(node=walker.nextNode()){nodes.push({node,start:offset});offset+=node.textContent.length}
 const text=root.textContent.toLocaleLowerCase(),ranges=[];for(const word of tokens()){let at=0;while(word&&(at=text.indexOf(word,at))>=0){ranges.push([at,at+word.length]);at+=word.length}}
 for(const {node,start}of nodes){if(node.parentElement.closest('button:not(.change-page,.guide-target),summary'))continue;const raw=node.textContent,end=start+raw.length,cuts=new Set([0,raw.length]);for(const[a,b]of ranges)if(a<end&&b>start){cuts.add(Math.max(0,a-start));cuts.add(Math.min(raw.length,b-start))}const points=[...cuts].sort((a,b)=>a-b),out=document.createDocumentFragment();for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];if(ranges.some(([x,y])=>x<start+b&&y>start+a)){const mark=document.createElement('mark');mark.className='search-match';mark.textContent=raw.slice(a,b);out.append(mark)}else out.append(document.createTextNode(raw.slice(a,b)))}node.replaceWith(out)}
}
function scrollNoteToMatch(card){
 const marks=[...card.querySelectorAll('mark.search-match')],best=tokens().map(word=>marks.filter(x=>x.textContent.toLocaleLowerCase()===word)).filter(x=>x.length).sort((a,b)=>a.length-b.length)[0]?.[0];if(!best)return;
 const r=card.getBoundingClientRect(),m=best.getBoundingClientRect();if(m.top<r.top+35||m.bottom>r.bottom-12)card.scrollTop+=m.top-r.top-card.clientHeight*.4;
}
function snippet(text,words){const clean=plain(text).replace(/\s+/g,' '),lower=clean.toLocaleLowerCase(),phrase=lower.indexOf(words.join(' ')),at=phrase>=0?phrase:Math.min(...words.map(w=>lower.indexOf(w)).filter(x=>x>=0)),start=Math.max(0,(Number.isFinite(at)?at:0)-20);return (start?'…':'')+clean.slice(start,start+105)+(start+105<clean.length?'…':'')}
function collectSearch(){
 const words=tokens(),results=[];if(!words.length)return results;
 for(const page of source.pages){
  const title=plain(value(page.titleKey));if(matches(page.module+' '+title,words))results.push({kind:'page',pageId:page.id,title,location:page.module,snippet:'打开页面'});
  for(const state of page.states)if(matches(value(state.labelKey),words))results.push({kind:'state',pageId:page.id,stateId:state.id,title:plain(value(state.labelKey)),location:page.module+' / '+title,snippet:'页面状态'});
  if(page.kind==='guide')results.push(...searchGuides(page,words));
  page.notes.forEach((note,index)=>{const fields=[{key:note.titleKey,label:'标题'},...note.sections.map(x=>({key:x.key,label:x.label})),...(note.detailsKey?[{key:note.detailsKey,label:'完整规则'}]:[])],all=fields.map(x=>value(x.key)).join('\n');if(!matches(all,words))return;
   const field=fields.find(x=>matches(value(x.key),words))||fields.find(x=>words.some(w=>plain(value(x.key)).toLocaleLowerCase().includes(w)))||fields[0],stateId=note.states?.includes(route.state)&&page.id===route.page?route.state:note.states?.[0]||page.states[0].id,context=note.contexts?.includes(route.context)&&page.id===route.page?route.context:note.contexts?.[0]||page.initialContext||'active';
   const state=page.states.find(x=>x.id===stateId),loc=title+' / '+plain(value(state.labelKey))+(note.contexts?' / '+(note.contextLabels?.[context]||context):'');results.push({kind:'note',pageId:page.id,stateId,context,noteId:note.id,fieldKey:field.key,title:plain(value(note.titleKey)),number:index+1,location:loc,snippet:snippet(value(field.key),words)});
  });
 }
 results.push(...searchChanges(words));
 return results;
}
function renderDirectory(){
 $('#search-clear').hidden=!searchQuery;$('#search-count').hidden=!searchQuery;
 if(searchQuery){searchResults=collectSearch();$('#search-count').textContent='找到 '+searchResults.length+' 项';$('#navigation').innerHTML=searchResults.length?searchResults.map((result,index)=>`<button class="search-result" data-search-result="${index}"><small>${esc(result.kind==='note'?'批注 '+result.number:result.kind==='state'?'状态':result.kind==='change'?'变更记录':result.kind==='guide'?'流程与规则':'页面')} · ${esc(result.location)}</small><b>${searchHighlightHTML(result.title,tokens())}</b><span>${searchHighlightHTML(result.snippet,tokens())}</span></button>`).join(''):'<p class="search-empty">没有找到相关页面或批注，试试其他关键词。</p>';return}
 const groups=[...new Set(source.pages.map(p=>p.module))];$('#navigation').innerHTML=groups.map(group=>`<section class="nav-group"><h2>${esc(group)}</h2>${source.pages.filter(p=>p.module===group).map(p=>`<button data-review-page="${esc(p.id)}" class="${!viewChanges&&p.id===route.page?'active':''}">${t(p.titleKey)}</button>`).join('')}</section>`).join('');
}
function openSearchResult(index){const result=searchResults[index];if(!result)return;if(result.kind==='change')return openChanges(result);if(result.kind==='guide')return go(result.pageId,result.stateId,{fieldKey:result.fieldKey,replace:true});go(result.pageId,result.stateId||'default',{context:result.context||'active'});if(result.noteId){searchTarget=copy(result);requestAnimationFrame(()=>focusNote(result.noteId,'search'))}else setReviewView('prototype')}
function clearSearch(){searchQuery='';searchResults=[];searchTarget=null;$('#review-search').value='';if(viewChanges)renderChanges();if(isGuide()&&guideMatch){guideMatch="";renderGuide()}updateNotes(true);renderDirectory();$('#review-search').focus()}
function wireReviewMap(){
 $('#review-search').addEventListener('input',e=>{searchQuery=e.target.value.trim();searchTarget=null;if(viewChanges)renderChanges();if(isGuide()&&guideMatch){guideMatch="";renderGuide()}updateNotes(true);renderDirectory()});$('#search-clear').onclick=clearSearch;
 $('#review-search').addEventListener('keydown',e=>{if(e.key==='Enter'&&searchResults.length){e.preventDefault();openSearchResult(0)}if(e.key==='Escape'){e.preventDefault();clearSearch()}});
 $('#review-stage').addEventListener('toggle',scheduleMap,true);document.addEventListener('scroll',e=>{if($('#prototype').contains(e.target))updateNotes();scheduleMap()},true);window.addEventListener('resize',()=>{updateNotes(true);scheduleMap()});
 const resize=new ResizeObserver(scheduleMap);resize.observe($('#review-stage'));resize.observe($('#prototype'));resize.observe($('#notes-left'));resize.observe($('#notes-right'));
 mapObserver=new MutationObserver(()=>{updateNotes();scheduleMap()});mapObserver.observe($('#prototype'),{childList:true,subtree:true});
 const frameObserver=new MutationObserver(()=>{updateNotes();scheduleMap()});for(const node of [document.documentElement,document.querySelector('.device')])frameObserver.observe(node,{attributes:true,attributeFilter:['style','class']});
}
