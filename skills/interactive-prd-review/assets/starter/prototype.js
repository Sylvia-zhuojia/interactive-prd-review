// Replace this sample with the target product. t(key) applies saved text edits.
// Local image files can be embedded through the asset helper at build time.
(()=>{
const {t,esc}=PRD,model={name:'',note:'',busy:false};
PRD.register('list',()=>{
 const c=PRD.current(),past=c.context==='past',empty=c.state==='empty'||past,error=c.state==='error'&&!past;
 return `<div class="sample-app"><header class="app-header"><span class="app-wordmark" data-edit="ui.brand">${t('ui.brand')}</span><span class="app-avatar" aria-hidden="true">✳</span></header><section class="app-intro"><span class="eyebrow">MAKE SOME TIME</span><h2 data-edit="ui.greeting">${t('ui.greeting')}</h2><p data-edit="ui.description">${t('ui.description')}</p></section><nav class="app-tabs" data-module="tabs"><button data-proto-tab="active" class="${past?'':'active'}" data-edit="ui.activeTab">${t('ui.activeTab')}</button><button data-proto-tab="past" class="${past?'active':''}" data-edit="ui.pastTab">${t('ui.pastTab')}</button></nav><section data-module="list" class="app-list">${error?'<div class="app-empty"><b>暂时没加载出来</b><p>可以重试，或切换查看其他分类。</p><button data-proto-retry>重试</button></div>':empty?'<div class="app-empty"><span class="empty-symbol">◌</span><b>这里还没有项目</b><p>晚些再来看看。</p></div>':`<article class="app-event" data-proto-go="form"><div class="event-art" aria-hidden="true"><span>studio<br><i>afternoon.</i></span><div class="art-shape"></div></div><div class="event-copy"><small data-edit="ui.cardMeta">${t('ui.cardMeta')}</small><h3 data-edit="ui.cardTitle">${t('ui.cardTitle')}</h3><p data-edit="ui.cardDescription">${t('ui.cardDescription')}</p><button class="app-button" data-proto-go="form" data-edit="ui.cta">${t('ui.cta')} <span>↗</span></button></div></article>`}</section><footer class="app-footer">A little space for something new.</footer></div>`;
});
PRD.register('form',()=>`<div class="sample-app"><header class="app-header"><button data-proto-back aria-label="返回上一级" class="app-back">‹</button><span data-edit="ui.brand">${t('ui.brand')}</span><span></span></header><section class="app-form" data-module="form"><span class="eyebrow">ONE MORE STEP</span><h2 data-edit="ui.formTitle">${t('ui.formTitle')}</h2><label><span data-edit="ui.name">${t('ui.name')}</span><input data-name value="${esc(model.name)}" placeholder="${esc(PRD.value('ui.namePlaceholder'))}" autocomplete="name"></label><label><span data-edit="ui.note">${t('ui.note')}</span><textarea data-proto-note rows="4">${esc(model.note)}</textarea></label><button data-proto-submit class="app-button" ${model.name.trim()&&!model.busy?'':'disabled'} data-edit="ui.submit">${model.busy?'提交中…':t('ui.submit')}</button></section></div>`);
PRD.register('success',()=>`<div class="sample-app"><header class="app-header"><span data-edit="ui.brand">${t('ui.brand')}</span></header><section class="app-result" data-module="result"><div class="success-symbol">✓</div><span class="eyebrow">ALL SET</span><h2 data-edit="ui.successTitle">${t('ui.successTitle')}</h2><p data-edit="ui.successCopy">${t('ui.successCopy')}</p><button class="app-button" data-proto-root="list" data-edit="ui.successBack">${t('ui.successBack')}</button></section></div>`);
document.addEventListener('input',e=>{if(PRD.editing())return;if(e.target.matches('[data-name]')){model.name=e.target.value;const b=document.querySelector('[data-proto-submit]');if(b)b.disabled=!model.name.trim()||model.busy}if(e.target.matches('[data-proto-note]'))model.note=e.target.value});
document.addEventListener('click',e=>{
 if(PRD.editing())return;
 const target=e.target.closest('[data-proto-go],[data-proto-back],[data-proto-tab],[data-proto-retry],[data-proto-submit],[data-proto-root]');if(!target)return;
 if(target.dataset.protoGo)return PRD.go(target.dataset.protoGo);
 if(target.hasAttribute('data-proto-back'))return PRD.back();
 if(target.dataset.protoTab)return PRD.setContext(target.dataset.protoTab);
 if(target.hasAttribute('data-proto-retry'))return PRD.go('list','default',{replace:true});
 if(target.dataset.protoRoot)return PRD.root(target.dataset.protoRoot);
 if(target.hasAttribute('data-proto-submit')&&model.name.trim()&&!model.busy){model.busy=true;target.disabled=true;target.textContent='提交中…';setTimeout(()=>{model.busy=false;PRD.go('success','default',{replace:true})},450)}
});
})();
