// A guide is a full-width review page. The SVG, Mermaid and tables use the same field values.
const guideView = $('#guide-view');
const isGuide = () => !viewChanges && pageDef().kind==='guide';
const guideState = () => pageDef().states.find(s=>s.id===route.state);
const guideText = key => plain(value(key));
let guideOrigin=null, guideMatch='', guideFocus=null;
function guideNoteLink(note){
  if(!note.guide)return '';
  return `<button class="guide-link" data-guide-note="${esc(note.id)}">流程图与规则表 <span>↗</span></button>`;
}
function guideLines(text, limit){
  const result=[];
  for(const para of text.split('\n')){
    let line='',width=0;
    for(const char of para){
      const w=char.codePointAt(0)>255?1:.56;
      if(width+w>limit&&line){result.push(line);line='';width=0}
      line+=char;width+=w;
    }
    result.push(line);
  }
  return result;
}
function guideRichText(key,lines,x,y,colour,size){
  // Line breaks are computed from plain text. Preserve the exact emphasis spans in SVG.
  let bold=false,red=false;
  const glyphs=[];
  for(const part of value(key).split(/(\*\*|\[\[\/?red\]\])/g)){
    if(part==='**'){bold=!bold;continue}
    if(part==='[[red]]'||part==='[[/red]]'){red=part==='[[red]]';continue}
    for(const c of part)if(c!=='\n')glyphs.push({c,bold,red});
  }
  let offset=0;
  return lines.map((line,i)=>{
    const runs=[];
    for(const c of line){
      const style=glyphs[offset++];
      if(!runs.length||runs.at(-1).bold!==style.bold||runs.at(-1).red!==style.red)
        runs.push({bold:style.bold,red:style.red,text:''});
      runs.at(-1).text+=c;
    }
    const content=runs.map(r=>`<tspan fill="${r.red?'#c63434':colour}" font-weight="${r.bold?750:550}">${esc(r.text)}</tspan>`).join('');
    return `<tspan x="${x}" y="${y+(i-(lines.length-1)/2)*(size+4)+size*.34}">${content}</tspan>`;
  }).join('');
}
function drawDiagram(d,standalone=false){
  const palette={
    step:['#ffffff','#c2d1df','#203246'],start:['#eaf2ff','#8aace0','#214f8c'],
    decision:['#fff4d6','#dfaf45','#754907'],end:['#dff6eb','#64b995','#116748'],
    exception:['#fff0eb','#e7a58d','#933e26']
  };
  const items=d.nodes.map(n=>{
    const diamond=n.kind==='decision';
    const lines=guideLines(guideText(n.key),diamond?7:9);
    const h=Math.max(diamond?86:56,lines.length*(diamond?31:20)+20);
    return {...n,lines,h,w:diamond?154:144};
  });
  const gap=Math.max(...items.map(n=>n.h))+44;
  const edges=d.edges.map(e=>({...e,lines:e.labelKey?guideLines(guideText(e.labelKey),5):[]}));
  const maxX=Math.max(...items.map(n=>n.x)),maxY=Math.max(...items.map(n=>n.y));
  const labelSize=Math.max(0,...edges.map(e=>e.lines.length));
  const firstY=gap/2, row=gap+Math.max(0,labelSize-1)*14;
  const longLabel=edges.some(e=>e.lines.some(l=>Array.from(l).length>=5));
  const dx=longLabel?266:244,width=204+maxX*dx;
  for(const n of items){n.cx=102+n.x*dx;n.cy=firstY+n.y*row}
  const get=id=>items.find(n=>n.id===id);
  let bottom=firstY+row*maxY+gap/2;
  const label=(lines,x,y,key,colour,size)=>{
    const ink=!standalone&&guideMatch===key?'#8b4900':colour;
    return `<text font-size="${size}" text-anchor="middle">${guideRichText(key,lines,x,y,ink,size)}</text>`;
  };
  const keyAttr=key=>standalone?'':`data-edit="${esc(key)}"`;
  const paths=edges.map(e=>{
    const a=get(e.from),b=get(e.to);
    const sx=a.cx+a.w/2,tx=b.cx-b.w/2;
    let line,x=(sx+tx)/2,y=b.cy;
    if(b.x<=a.x){
      y=bottom+11;
      x=(a.cx+b.cx)/2;
      line=`M${a.cx} ${a.cy+a.h/2} V${y} H${b.cx} V${b.cy+b.h/2+4}`;
      bottom=y+22+9*e.lines.length;
    }else if(a.y!==b.y){
      const elbow=sx+13;
      line=`M${sx} ${a.cy} H${elbow} V${b.cy} H${tx-4}`;
      x=(elbow+tx)/2-5;
    }else line=`M${sx} ${a.cy} H${tx-4}`;
    const h=e.lines.length*16+4;
    const w=Math.min(b.x<=a.x?136:72, Math.max(31, 8+12*Math.max(0,...e.lines.map(l=>Array.from(l).length))));
    return `<path d="${line}" stroke="#8095a7" fill="none" stroke-linejoin="round" stroke-width="1.7" marker-end="url(#guide-arrow)"/>${e.labelKey?`<g ${keyAttr(e.labelKey)}><rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="5" fill="${!standalone&&guideMatch===e.labelKey?'#ffed98':'#fff'}"/>${label(e.lines,x,y,e.labelKey,'#486175',12)}</g>`:''}`;
  }).join('');
  const shapes=items.map((n,i)=>{
    let [fill,stroke,ink]=palette[n.kind];
    if(!standalone&&guideMatch===n.key){fill='#ffe99b';stroke='#bb7807'}
    const x=n.cx,y=n.cy,a=n.w/2,b=n.h/2;
    const shape=n.kind==='decision'?`<polygon points="${x-a},${y} ${x},${y-b} ${x+a},${y} ${x},${y+b}"/>`:
      `<rect x="${x-a}" y="${y-b}" width="${2*a}" height="${2*b}" rx="${['start','end'].includes(n.kind)?b:12}"/>`;
    const link=!standalone&&n.target?`data-guide-node="${i}" role="button" tabindex="0" aria-label="查看原型，${esc(guideText(n.key))}"`:'';
    return `<g ${keyAttr(n.key)} ${link}><g fill="${fill}" stroke="${stroke}" stroke-width="1.4">${shape}</g>${label(n.lines,x,y,n.key,ink,14.5)}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${bottom}" width="${width}" height="${bottom}" font-family="PingFang SC,Microsoft YaHei,sans-serif" aria-label="${esc(guideText(d.titleKey))}"><defs><marker id="guide-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#8095a7"/></marker></defs>${paths}${shapes}</svg>`;
}
function guideMermaid(d){
  const text=key=>guideText(key).replace(/[\r\n]+/g,' ').replace(/"/g,'#quot;').replace(/\|/g,'#124;');
  const ref=id=>'N'+d.nodes.findIndex(n=>n.id===id);
  return ['graph LR',...d.nodes.map(n=>{
    const l='"'+text(n.key)+'"';
    return '    '+ref(n.id)+(n.kind==='decision'?'{'+l+'}':'['+l+']');
  }),...d.edges.map(e=>'    '+ref(e.from)+' -->'+(e.labelKey?'|'+text(e.labelKey)+'|':'')+' '+ref(e.to))].join('\n')+'\n';
}
function saveDiagram(format){
  const d=guideState().diagram,svg=format==='svg';
  const blob=new Blob([svg?drawDiagram(d,true):guideMermaid(d)],{type:svg?'image/svg+xml;charset=utf-8':'text/plain;charset=utf-8'});
  const a=document.createElement('a');
  a.download=guideText(guideState().labelKey).replace(/[<>:"/\\|?*]/g,'-')+'.'+format;
  a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function guideTable(table,index){
  const heading=table.columns.map(col=>`<th scope="col" data-edit="${esc(col.key)}">${t(col.key)}</th>`).join('');
  const rows=table.rows.map((row,j)=>`<tr>${row.cells.map((key,i)=>{
    const attr=`data-edit="${esc(key)}"`;
    if(i===0&&row.target)return `<th scope="row"><button class="guide-target" data-guide-row="${index}/${j}" ${attr}>${t(key)} ↗</button></th>`;
    const tag=i?'td':'th scope="row"';
    return `<${tag} ${attr}>${t(key)}</${i?'td':'th'}>`;
  }).join('')}</tr>`).join('');
  return `<section class="guide-box" data-guide-block="${esc(table.titleKey)}"><header><h2 data-edit="${esc(table.titleKey)}">${t(table.titleKey)}</h2><small>${table.rows.length} 项</small></header>
    <div class="guide-scroll"><table aria-label="${esc(guideText(table.titleKey))}" style="min-width:${Math.max(620,table.columns.length*173)}px"><thead><tr>${heading}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
function renderGuide(){
  if(!isGuide())return;
  const s=guideState(),d=s.diagram;
  const id=JSON.stringify([route.page,route.state]);
  const same=guideView.dataset.route===id;
  const large=same&&guideView.querySelector('.guide-large');
  const scroll=same?[...guideView.querySelectorAll('.guide-scroll')].map(el=>el.scrollLeft):[];
  guideView.dataset.route=id;
  const graph=d?`<section class="guide-box" data-guide-block="${esc(d.titleKey)}"><header><h2 data-edit="${esc(d.titleKey)}">${t(d.titleKey)}</h2>
    <div class="guide-tools"><button data-guide-scale>${large?"适应宽度":"放大"}</button><button data-guide-file="svg">下载 SVG</button><button data-guide-file="mmd">下载 Mermaid</button></div></header>
    <div class="guide-scroll guide-graphic${large?" guide-large":""}">${drawDiagram(d)}</div></section>`:'';
  guideView.innerHTML=`<div class="guide-caption">${guideOrigin?'<button data-guide-origin>← 返回原批注</button>':''} <span>${d?"菱形表示判断条件。":""}${d?.nodes.some(n=>n.target)?"点击步骤查看对应原型。":""}${s.tables.some(t=>t.rows.some(r=>r.target))?"表格中带 ↗ 的场景可直接跳转。":""}</span></div>${graph}${s.tables.map(guideTable).join('')}`;
  guideView.querySelectorAll('.guide-scroll').forEach((el,i)=>el.scrollLeft=scroll[i]||0);
  if(guideMatch){
    const el=[...guideView.querySelectorAll('[data-edit]')].find(e=>e.dataset.edit===guideMatch);
    if(el){
      if(!el.ownerSVGElement){(el.closest('tr')||el).classList.add('guide-match');highlightSearch(el)}
      requestAnimationFrame(()=>el.scrollIntoView({block:'center',inline:'center'}));
    }
  }
}
function searchGuides(page,words){
  const found=[];
  for(const s of page.states){
    const location=guideText(page.titleKey)+' / '+guideText(s.labelKey);
    const collect=(block,keys)=>{
      const heading=guideText(block.titleKey);
      for(const key of [block.titleKey,...keys]){
        const body=guideText(key);
        if(!matches(body,words)&&!(words.some(w=>body.toLocaleLowerCase().includes(w))&&matches(location+' '+heading+' '+body,words)))continue;
        found.push({kind:'guide',location,pageId:page.id,stateId:s.id,title:heading,fieldKey:key,snippet:snippet(body,words)});
      }
    };
    if(s.diagram)collect(s.diagram,[...s.diagram.nodes.map(n=>n.key),...s.diagram.edges.map(e=>e.labelKey).filter(Boolean)]);
    for(const table of s.tables)collect(table,[...table.columns.map(c=>c.key),...table.rows.flatMap(r=>r.cells)]);
  }
  return found;
}
function guideToolbar(){
  document.body.classList.toggle('is-guide',isGuide());
  guideView.hidden=!isGuide();
  const control=$('#back-to-guide');
  control.hidden=viewChanges||isGuide()||!guideFocus||guideFocus.target!==route.page;
}
function jumpFromGuide(target,focus){
  if(!target)return;
  const saved={page:route.page,state:route.state,scroll:window.scrollY,target:target.pageId,focus,origin:guideOrigin};
  openChangePage(target);
  guideFocus=saved;guideToolbar();
}
$('#back-to-guide').onclick=()=>{
  if(!guideFocus)return;
  const saved=guideFocus;
  go(saved.page,saved.state,{replace:true});
  guideOrigin=saved.origin;renderGuide();
  requestAnimationFrame(()=>{
    window.scrollTo(0,saved.scroll);
    guideView.querySelector(saved.focus)?.focus({preventScroll:true});
  });
};
guideView.addEventListener('click',e=>{
  const button=e.target.closest('button,[data-guide-node]');
  if(!button)return;
  const data=button.dataset;
  if(data.guideFile)return saveDiagram(data.guideFile);
  if(data.guideScale!==undefined){
    const large=guideView.querySelector('.guide-graphic').classList.toggle('guide-large');
    button.textContent=large?'适应宽度':'放大';return;
  }
  if(data.guideOrigin!==undefined&&guideOrigin){
    const origin=guideOrigin;guideOrigin=null;
    openChangePage(origin);
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,origin.scroll)));return;
  }
  if(data.guideNode!==undefined)return jumpFromGuide(guideState().diagram.nodes[+data.guideNode].target,'[data-guide-node="'+data.guideNode+'"]');
  if(data.guideRow){
    const [i,j]=data.guideRow.split('/').map(Number);
    jumpFromGuide(guideState().tables[i].rows[j].target,'[data-guide-row="'+data.guideRow+'"]');
  }
});
guideView.addEventListener('keydown',e=>{
  if(!e.target.matches('[data-guide-node]')||!['Enter',' '].includes(e.key))return;
  e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
$('#review-stage').addEventListener('click',e=>{
  const button=e.target.closest('[data-guide-note]');
  if(!button)return;
  const note=pageDef().notes.find(n=>n.id===button.dataset.guideNote);
  const origin={pageId:route.page,stateId:route.state,context:route.context,noteId:note.id,scroll:window.scrollY};
  go(note.guide.pageId,note.guide.stateId,{replace:true});
  guideOrigin=origin;renderGuide();
});
