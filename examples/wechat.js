// All names, messages and photos in this offline interaction study are fictional.
(() => {
  const {esc, value, t, current, go, rerender} = PRD;
  const root = document.querySelector('#prototype');
  const $ = selector => root.querySelector(selector);
  const photos = [
    asset('assets/snow.jpg'), asset('assets/hat.jpg'), asset('assets/tabby.jpg'),
    asset('assets/cafe.jpg'), asset('assets/sea.jpg'), asset('assets/bunny.jpg'),
    asset('assets/cap.jpg'), asset('assets/sunset.jpg'), asset('assets/garden.jpg')
  ];
  const names = ['阿舟','小满','我','柚子','阿蓝','一颗桃','山野','橘子汽水','花花'];
  const icons = {
    back:'<path d="M15 4 7 12l8 8"/>',
    more:'<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></g>',
    plus:'<circle cx="12" cy="12" r="10.6"/><path d="M12 6v12M6 12h12"/>',
    smile:'<circle cx="12" cy="12" r="10.6"/><path d="M8 14a4.3 4.3 0 0 0 8 0M8.3 8.8v1m7.4-1v1"/>',
    voice:'<circle cx="12" cy="12" r="10.6"/><path d="M8.3 10.8q1.2 1.2 0 2.4m2.6-5q3.5 3.8 0 7.6m2.7-10.2q5.6 6.4 0 12.8"/>',
    search:'<circle cx="10" cy="10" r="7.4"/><path d="m15.4 15.4 6.1 6.1"/>',
    mute:'<path d="M10 4a6 6 0 0 1 8 6v3M5 9v5l-2 4h14M10 21h4M3 3l18 18"/>',
    chats:'<path fill="currentColor" d="M15 6a8 8 0 0 0-7-3C3.5 3 0 6 0 10c0 2.4 1.6 4.2 3.4 5.4L3 18l3-1.2 2 .2c-.6-5 2.6-9 8-9z"/><path fill="currentColor" d="M23 15q0-5.5-6.5-5.5C8 9.5 8 21 16.5 21l2-.3L21 22l-.3-2q2.3-1.8 2.3-5z"/>',
    contacts:'<circle cx="10" cy="8" r="4.3"/><path d="M1 21q1-6 9-6t9 6M17 4q5 4 0 8m2 3q4 1 4 5"/>',
    compass:'<circle cx="12" cy="12" r="10.3"/><path d="m17 7-7 3-3 7 7-3zM10 10l4 4"/>',
    person:'<circle cx="12" cy="7" r="4.9"/><path d="M2 21c0-9 20-9 20 0z"/>',
    x:'<path d="m5 5 14 14M5 19 19 5"/>'
  };
  const icon = (id,size=24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg>`;
  const face = i => `<img class="wx-face" src="${photos[i]}" alt="${names[i]}">`;
  const field = key => `<span data-edit="${key}">${t(key)}</span>`;
  const tap = (id,text,body,cls='') => `<button data-act="${id}" aria-label="${esc(text)}" class="${cls}">${body}</button>`;
  const status = `<div class="wx-status"><b>9:41</b><svg width="76" height="15" viewBox="0 0 76 15" fill="currentColor" aria-hidden="true">
    <rect x="0" y="9" rx="1" width="3.5" height="5"/><rect x="5.2" y="7" rx="1" width="3.5" height="7"/><rect x="10.4" y="4" rx="1" width="3.5" height="10"/><rect x="15.6" y="1" rx="1" width="3.5" height="13"/>
    <path d="M25 5Q34 -3 43 5L41 7Q34 1 27 7ZM28 8Q34 3 40 8L38 10Q34 7 30 10ZM31 11.5Q34 9 37 11.5L34 14.5Z"/>
    <rect x="49" y="1.5" rx="3.6" width="24" height="12" fill="none" stroke="currentColor" opacity=".45"/><rect x="50.7" y="3.2" rx="2" width="20.6" height="8.6"/><path d="M74 5.5q3 2 0 4z"/></svg></div>`;
  const bar = (title,left,right='') => `<header class="wx-head">${left || '<span></span>'}<strong>${title}</strong>${right||'<span></span>'}</header>`;
  const screen = (inside,cls='') => `<div class="wx ${cls}">${status}${inside}<div class="wx-home"></div></div>`;
  const group = () => `<div class="wx-group">${[0,1,2,3].map(face).join('')}</div>`;
  const groupTitle = () => field('ui.group')+' (4)';
  const drafts = new Map(), conversations = new Map(), unread = new Map([[1,2],[5,1]]);
  const history = [
    [0,'',''],[1,'我把照片发给你啦','09:38'],[5,'今晚一起吃饭吗？','09:27'],
    [6,'[图片]','08:52'],[3,'收到！那就这么定了','昨天'],[7,'路上的晚霞好漂亮','昨天'],
    [8,'[视频]','昨天'],[4,'周末见 👋','星期二']
  ];
  const base = [
    {id:'a',from:0,key:'ui.msg1'}, {id:'b',from:0,photo:true},
    {id:'c',from:1,key:'ui.msg3'}, {id:'d',from:2,key:'ui.msg4',quote:'c'},
    {id:'e',from:3,key:'ui.msg5'}
  ];
  const counts = () => [...unread.values()].reduce((a,b)=>a+b,0);
  let serial=0, muted=false, pinned=false, lastRoute='', quote=null, failed=false, keyword='', listKey='';
  let exampleDraft='';
  const sent = () => conversations.get(0) || [];
  const all = () => [...base,...sent()];
  const body = m => m.photo?'[图片]':m.key?value(m.key):m.text;
  const scrollEnd = () => { const box=$('.wx-flow'); if(box)box.scrollTop=box.scrollHeight };
  function enter(){
    const {page,state}=current(), next=page+'/'+state;
    if(lastRoute===next)return;
    if((exampleDraft==='quote' && next!=='list/default') ||
       (exampleDraft==='list' && next==='list/default')){
      exampleDraft='';
    }
    if(exampleDraft==='quote' && next==='list/default')exampleDraft='list';
    lastRoute=next;
    if(page==='list'){
      listKey='';
      if(state==='draft'&&!drafts.get(0)?.trim()) exampleDraft='list';
    }
    if(page==='chat'){
      failed=state==='failed';
      quote=state==='quote'?'e':null;
      if(quote&&!drafts.get(0)?.trim())exampleDraft='quote';
      if(failed){
        exampleDraft='';
        conversations.set(0,sent().filter(m=>m.id!=='retry'));
      }
    }
    if(page==='search')keyword=state==='empty'?'野餐垫':'集合';
  }
  function draftText(id){
    if(!id&&exampleDraft)return exampleDraft==='quote'?'我要一杯冰美式':'给我也带一杯冰美式吧';
    return drafts.get(id)||'';
  }
  function rows(){
    const list=history.filter(([id])=>(id?names[id]:value('ui.group')).toLowerCase().includes(listKey.trim().toLowerCase()));
    return list.map(([id,sample,time])=>{
      const latest=(conversations.get(id)||[]).at(-1),draft=draftText(id).trim();
      const preview=draft?'<em>[草稿]</em> '+esc(draft):esc(latest?latest.text:id?sample:names[3]+'：'+body(base[4]));
      return `<button class="wx-thread ${!id&&pinned?'pinned':''}" data-thread="${id}">
        <span class="wx-portrait">${id?face(id):group()}${unread.get(id)?'<b>'+unread.get(id)+'</b>':''}</span>
        <span class="wx-line"><span>${id?names[id]:field('ui.group')}<time>${latest||!id?'09:41':time}</time></span>
        <span>${preview}</span>${!id&&muted?icon('mute',15):''}</span></button>`;
    }).join('')||'<p class="wx-nothing">没有匹配的会话</p>';
  }
  PRD.register('list',()=>{
    enter();
    const badge=counts()?' ('+counts()+')':'';
    return screen(bar(field('ui.title')+badge,'',tap('extra','更多功能',icon('plus',22)))+
    `<label class="wx-list-search">${icon('search',17)}<input type="search" placeholder="${esc(value('ui.listSearch'))}" aria-label="搜索会话" value="${esc(listKey)}"></label>
    <section class="wx-threads">${rows()}</section><footer class="wx-tabs">${['微信','通讯录','发现','我'].map((name,i)=>
    tap(i?'extra':'top',name,icon(['chats','contacts','compass','person'][i])+name+(!i&&counts()?'<b>'+counts()+'</b>':'' ))).join('')}</footer>`,'wx-list');
  });
  const original = id => all().find(m=>m.id===id);
  function message(m){
    const mine=m.from===2, target=original(m.quote);
    const bubble=m.photo?tap('zoom','查看海边照片',`<img src="${photos[4]}" alt="蓝天和通往海边的路">`,'wx-photo'):
      `<button class="wx-bubble" data-msg="${m.id}">${m.key?field(m.key):esc(m.text)}</button>`;
    const reply=m.quote?`<button class="wx-ref" data-jump="${m.quote}">${target?names[target.from]+'：'+esc(body(target)):'未找到原消息'}</button>`:'';
    return `<article data-row="${m.id}" ${m.id==='d'?'data-anchor="quote"':''} class="wx-row ${mine?'wx-mine':''} ${m.photo?'wx-photo-row':''} ${m.failed?'wx-retry-wrap':''}">
      ${face(m.from)}<div class="wx-pack">${mine?'':'<small>'+names[m.from]+'</small>'}<div class="wx-content">${m.failed?tap('retry','发送失败，重试','!','wx-bang'):''}${bubble}</div>${reply}</div></article>`;
  }
  function compose(){
    const draft=draftText(0), source=original(quote);
    return `<footer class="wx-compose"> <div>${tap('extra','语音',icon('voice',29))}
    <input id="wx-input" aria-label="输入消息" autocomplete="off" value="${esc(draft)}">
    ${tap('smile','表情',icon('smile',29))}${tap('extra','更多',icon('plus',29),'wx-plus')}
    ${tap('send','发送',field('ui.send'),'wx-send')}</div>
    ${source?'<div class="wx-quoting"><span>'+names[source.from]+'：'+esc(body(source))+'</span>'+tap('drop','取消引用',icon('x',17))+'</div>':''}</footer>`;
  }
  PRD.register('chat',()=>{
    enter();
    const back=tap('home','返回会话列表',icon('back',23)+(counts()?'<i>'+counts()+'</i>':''),'wx-back');
    // Model an unavailable target without losing the saved quote or editing the source.
    const list=current().state==='missing'?all().filter(m=>m.id!=='c'):all();
    if(failed)list.push({id:'failure',from:2,text:'帮我带一杯冰美式！',failed:true});
    requestAnimationFrame(()=>{
      updateSend();
      if(current().state==='missing'){
        const box=$('.wx-flow'),row=$('[data-anchor="quote"]');
        if(box&&row)box.scrollTop+=row.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight/2;
      }else if(failed||sent().length||quote)scrollEnd();
    });
    return screen(bar(groupTitle(),back,tap('info','聊天信息',icon('more',26)))+
      `<div class="wx-flow"><time>上午 9:36</time>${list.map(message).join('')}</div>${compose()}`,'wx-chat');
  });
  const toggle=(id,key,checked)=>`<button class="wx-setting" role="switch" aria-checked="${checked}" data-act="${id}">${field(key)}<i></i></button>`;
  PRD.register('info',()=>{
    enter();
    return screen(bar(field('ui.members')+' (4)',tap('group','返回群聊',icon('back'))) +
      `<div class="wx-info-body"><div class="wx-members">${[0,1,2,3].map(i=>'<span>'+face(i)+names[i]+'</span>').join('')}</div>
      <div class="wx-setting">群聊名称<small>${field('ui.group')}</small></div>
      ${tap('records','查找聊天记录',field('ui.search')+icon('back',18),'wx-setting')}
      <div class="wx-preferences">${toggle('mute','ui.mute',muted)}${toggle('pin','ui.pin',pinned)}</div></div>`,'wx-info');
  });
  function results(){
    const k=keyword.trim();
    if(!k)return '';
    const matches=all().filter(m=>!m.photo&&body(m).toLowerCase().includes(k.toLowerCase())).reverse();
    if(!matches.length)return '<p class="wx-nothing">没有找到“'+esc(k)+'”相关的聊天记录</p>';
    return matches.map(m=>{
      const text=body(m),at=text.toLowerCase().indexOf(k.toLowerCase());
      return `<button data-hit="${m.id}">${face(m.from)}<span><strong>${names[m.from]}</strong><span>${esc(text.slice(0,at))}<mark>${esc(text.slice(at,at+k.length))}</mark>${esc(text.slice(at+k.length))}</span></span><time>${base.includes(m)?'09:36':'09:41'}</time></button>`;
    }).join('');
  }
  PRD.register('search',()=>{
    enter();
    return screen(`<div class="wx-query"><label>${icon('search',17)}<input id="wx-query" type="search" value="${esc(keyword)}" placeholder="搜索" aria-label="搜索群聊记录"></label>${tap('info','取消',field('ui.cancel'))}</div>
      <div class="wx-results">${results()}</div>`,'wx-search');
  });
  function updateSend(){
    if(!$('#wx-input'))return;
    const ready=Boolean($('#wx-input').value.trim());
    $('.wx-plus').hidden=ready;
    $('.wx-send').hidden=!ready;
  }
  function show(id){
    const row=[...root.querySelectorAll('[data-row]')].find(el=>el.dataset.row===id);
    if(!row){
      const hint=document.createElement('div');
      hint.className='wx-hint';
      hint.setAttribute('role','status');
      hint.textContent=value('ui.missing');
      $('.wx-hint')?.remove();
      $('.wx').append(hint);
      setTimeout(()=>hint.remove(),2200);
      return;
    }
    const box=$('.wx-flow');
    box.scrollTop+=row.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight/3;
    row.animate([{backgroundColor:'#b7b7b7'},{backgroundColor:'#d8d8d8',offset:.6},{backgroundColor:'transparent'}],{duration:1550});
  }
  function focusInput(){ $('#wx-input')?.focus({preventScroll:true}) }
  function send(){
    const text=$('#wx-input')?.value.trim();
    if(!text)return;
    conversations.set(0,[...sent(),{id:'new'+(++serial),text,from:2,quote}]);
    quote=null;exampleDraft='';drafts.delete(0);
    if(!failed)go('chat','default',{replace:true});else rerender();
    scrollEnd();focusInput();
  }
  function layer(content,cls=''){
    $('.wx-layer')?.remove();
    $('.wx').insertAdjacentHTML('beforeend',`<div class="wx-layer ${cls}" data-dismiss>${content}</div>`);
  }
  function quoteMenu(el){
    if(!el||PRD.editing())return;
    const r=el.getBoundingClientRect(),box=$('.wx').getBoundingClientRect();
    const x=Math.max(75,Math.min(r.left-box.left+r.width/2,box.width-75));
    const y=Math.max(45,r.top-box.top-55);
    layer(`<div class="wx-pop" style="top:${y}px;left:${x}px">${tap('quote','引用',field('ui.quote'))}${tap('dismiss','取消','取消')}</div>`,'wx-menu');
    $('.wx-layer').dataset.origin=el.dataset.msg;
  }
  function direct(id){
    unread.delete(id);rerender();
    const original=history.find(item=>item[0]===id)[1];
    const messages=conversations.get(id)||[];
    layer(bar(names[id],tap('dismiss','返回列表',icon('back')))+
      `<div class="wx-flow"><article class="wx-row">${face(id)}<div class="wx-bubble">${original}</div></article>
      ${messages.map(m=>'<article class="wx-row wx-mine">'+face(2)+'<div class="wx-bubble">'+esc(m.text)+'</div></article>').join('')}</div>
      <form data-peer="${id}" class="wx-compose"><div><input aria-label="输入私聊消息" value="${esc(drafts.get(id)||'')}"><button type="submit" class="wx-send">发送</button></div></form>`,'wx-direct');
    scrollEnd();
  }
  root.addEventListener('submit',e=>{
    e.preventDefault();
    if(PRD.editing()||!e.target.matches('[data-peer]'))return;
    const id=Number(e.target.dataset.peer),text=e.target.querySelector('input').value.trim();
    if(!text)return;
    conversations.set(id,[...(conversations.get(id)||[]),{text}]);
    drafts.delete(id);direct(id);
  });
  root.addEventListener('input',e=>{
    if(PRD.editing())return;
    const input=e.target;
    if(input.id==='wx-query'){keyword=input.value;$('.wx-results').innerHTML=results()}
    if(input.closest('.wx-list-search')){listKey=input.value;$('.wx-threads').innerHTML=rows()}
    if(input.id==='wx-input'){exampleDraft='';drafts.set(0,input.value);updateSend()}
    if(input.closest('[data-peer]'))drafts.set(Number(input.closest('[data-peer]').dataset.peer),input.value);
  });
  root.addEventListener('keydown',e=>{
    if(PRD.editing())return;
    if(e.key==='Enter'&&e.target.id==='wx-input'&&!e.isComposing){e.preventDefault();send()}
    if(e.key==='Escape')$('.wx-layer')?.remove();
  });
  let timer;
  root.addEventListener('pointerdown',e=>{
    const button=e.target.closest('[data-msg]');
    if(!button||e.button!==0||PRD.editing())return;
    clearTimeout(timer);timer=setTimeout(()=>{if(button.isConnected)quoteMenu(button)},500);
  });
  for(const event of ['pointerup','pointercancel','pointermove','pointerleave']){
    root.addEventListener(event,()=>clearTimeout(timer));
  }
  root.addEventListener('contextmenu',e=>{
    const button=e.target.closest('[data-msg]');
    if(!button||PRD.editing())return;
    clearTimeout(timer);e.preventDefault();quoteMenu(button);
  });
  root.addEventListener('click',e=>{
    if(PRD.editing())return;
    const el=e.target.closest('button'),data=el?.dataset||{};
    if(e.target.matches('[data-dismiss]')&&!e.target.matches('.wx-direct')){$('.wx-layer')?.remove();return}
    if(data.thread!==undefined){
      const id=Number(data.thread);
      if(id===0)go('chat');else direct(id);
      return;
    }
    if(data.jump)return show(data.jump);
    if(data.hit){go('chat');requestAnimationFrame(()=>show(data.hit));return}
    switch(data.act){
      case 'top': $('.wx-threads').scrollTop=0;break;
      case 'home': go('list');break;
      case 'group': go('chat');break;
      case 'info': go('info');break;
      case 'records': go('search');break;
      case 'mute': muted=!muted;rerender();break;
      case 'pin': pinned=!pinned;rerender();break;
      case 'zoom': layer(tap('dismiss','关闭图片',`<img src="${photos[4]}" alt="海边大图">`),'wx-zoom');break;
      case 'dismiss':
        if($('.wx-direct')){ $('.wx-layer').remove();$('.wx-threads').innerHTML=rows() }
        else $('.wx-layer')?.remove();
        break;
      case 'quote': quote=$('.wx-layer').dataset.origin;rerender();focusInput();break;
      case 'drop': quote=null;rerender();focusInput();break;
      case 'send': send();break;
      case 'smile':
        layer('<div class="wx-emojis">'+['😄','🥰','🌊','☀️','🙌','👍','☕️','❤️','🍉','✨','🤣','🐶'].map(s=>tap('emoji',s,s)).join('')+'</div>','wx-menu');
        break;
      case 'emoji':
        exampleDraft='';$('#wx-input').value+=el.textContent;drafts.set(0,$('#wx-input').value);
        $('.wx-layer').remove();updateSend();focusInput();break;
      case 'retry':
        layer('<section class="wx-confirm"><strong>重新发送这条消息？</strong><div>'+tap('dismiss','取消',field('ui.cancel'))+tap('resend','重新发送',field('ui.retry'))+'</div></section>');
        break;
      case 'resend':
        if(!failed)break;
        failed=false;
        conversations.set(0,[...sent(),{from:2,id:'retry',text:'帮我带一杯冰美式！'}]);
        go('chat','default',{replace:true});scrollEnd();break;
      case 'extra': PRD.notify('本示例演示群聊、引用回复和查找聊天记录');break;
    }
  });
})();
