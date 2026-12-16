  // The history and choices are private to this page. Sending an example
  // replaces the displayed reply, without reformatting saved replies.
  const chatMenu=$('#chat-popover'),menuBody=$('#menu-body'),menuList=$('#menu-list');
  const threadMore=$('#thread-more'),editDialog=$('#thread-edit');
  const chatTitles={history:'对话历史',tune:'对话设置',ask:'选择示例问题',send:'选择示例问题',
    attach:'选择要回顾的记忆',sources:'引用的记忆'};
  const chatPrefs={length:0,source:0};
  const newConversation=()=>({id:0,title:'',answer:null,draft:null,web:false,pin:false});
  let nextId=0;
  const conversations=examples.map((answer,i)=>({
    ...newConversation(),id:++nextId,answer,title:['海边拍摄清单','去白色灯塔的路','旅行摄影器材'][i]
  }));
  let conversation=conversations[0];
  const materialIcon=name=>icon('mi-'+name);
  function selectConversation(next) {
    if (next===conversation) return;
    conversation=next;
    drawAnswer(next.answer);
    const area=$(next.answer?'#thread':'#chat-empty');
    if (!quiet && active==='recall') area.animate(
      [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
      {duration:320,easing:'cubic-bezier(.22,.74,.2,1)'});
  }
  function sendExample(example,separate=false) {
    const answer={...example,lines:[...example.lines]};
    const n=examples.indexOf(example);
    if (n!==-1) {
      if (chatPrefs.length) {
        const more=['日落前就到码头，等船帆和夕阳重叠。','你还想给这段路留半天，慢慢走到灯亮起来。','贝壳、窗台上的光和码头的背影，都在你的清单里。'];
        answer.lines.push(['',more[n],n===1?0:1]);
      }
      if (chatPrefs.source)
        answer.lines.push(['小建议',['试试低机位，让浪花贴近镜头。','沿途记下路标，方便原路返回。','带个密封袋，给相机挡住海风里的细沙。'][n]]);
    }
    if (separate) conversation=newConversation();
    if (!conversation.id) {
      conversation.id=++nextId;
      conversation.title=example.q;
    } else conversations.splice(conversations.indexOf(conversation),1);
    conversations.unshift(conversation);
    conversation.answer=answer;
    conversation.draft=null;
    drawAnswer(answer,active==='recall');
  }
  function historyRows() {
    return conversations.slice().sort((a,b)=>Number(b.pin)-Number(a.pin)).map(c=>{
      const current=conversation===c;
      const preview=c.answer.lines[0][1];
      return `<div class="thread-row${current?' selected':''}" data-thread="${c.id}">
        <button class="thread-main" role="menuitem" data-chat="select" ${current?'aria-current="true"':''}>
          ${materialIcon(current?'chat_rounded':'chat_bubble_outline_rounded')}
          <span><b>${escapeText(c.title)}</b><small>${escapeText(preview)}</small></span>
        </button>
        <button class="thread-options" role="menuitem" aria-label="管理对话" aria-haspopup="menu" aria-expanded="false" data-chat="options">
          ${c.pin?materialIcon('push_pin_rounded'):''}${materialIcon('more_horiz_rounded')}
        </button>
      </div>`;
    }).join('')||'<p class="no-history">暂无已保存的对话</p>';
  }
  function radioGroup(key,heading,items) {
    return `<div role="group" aria-label="${heading}">
      <div class="menu-caption" aria-hidden="true">${heading}</div>`+
      items.map(([glyph,label],n)=>`<button role="menuitemradio" class="menu-row" data-pref="${key}" data-val="${n}" aria-checked="${chatPrefs[key]===n}">
        ${materialIcon(glyph)}${label}<span class="menu-dot" aria-hidden="true"></span>
      </button>`).join('')+'</div>';
  }
  function chatMarkup(name) {
    if (name==='history') return `
      <header><h2>对话历史</h2>
        <button class="history-close" data-chat="close" role="menuitem" aria-label="关闭对话历史">${materialIcon('close_rounded')}</button>
      </header>
      <button class="history-new" data-chat="new" role="menuitem">${materialIcon('add_comment_outlined')}新建对话</button>
      <div class="history-list">${historyRows()}</div>`;
    if (name==='tune') return radioGroup('length','回答长度',[['short_text_rounded','简洁'],['notes_rounded','详细']])+
      '<hr>'+radioGroup('source','知识来源',[['library_books_rounded','仅知识库'],['public_rounded','知识库 + 通用']])+
      `<hr><button class="menu-row web-row" data-chat="web" role="menuitemcheckbox" aria-checked="${conversation.web}" aria-description="仅演示开关，不会联网">
       ${materialIcon('travel_explore_rounded')}<span>联网搜索<small>仅演示，不会联网</small></span>
       <span class="web-switch" aria-hidden="true"><i></i></span>
      </button>`;
    const isQuestion=name==='ask'||name==='send';
    const items=isQuestion?examples:name==='attach'?memories:currentQuestion.refs.map(byId);
    return `<div class="menu-caption">${chatTitles[name]}</div>`+items.map((item,i)=>
      `<button role="menuitem" class="menu-row picker-row" data-chat="pick" data-n="${i}">
        ${isQuestion?materialIcon('chat_bubble_outline_rounded'):sourceIcon(item)}
        <span>${escapeText(isQuestion?item.q:item.title)}</span>${icon('next')}</button>`).join('');
  }

  // An independent drag and press spring keeps the switch under the finger.
  function connectSwitch(row) {
    const track=$('.web-switch',row);
    const pos=new Spring(+conversation.web),held=new Spring(0);
    let drag=null,raf=0,last=0,skipClick=false;
    function paint() {
      track.style.setProperty('--on',clamp(pos.x));
      track.style.setProperty('--knob',pos.x*20+'px');
      track.style.setProperty('--press',1+.46*held.x);
    }
    function tick(now) {
      raf=0;
      if (!track.isConnected) return;
      const dt=last?Math.min((now-last)/1000,1/30):1/60;
      last=now;
      if (quiet) {pos.snap(+conversation.web);held.snap(0);}
      const a=!drag?.moving && pos.step(+conversation.web,15,.7,dt);
      const b=held.step(+(!!drag && !quiet),16,.6,dt);
      paint();
      if (a||b) raf=requestAnimationFrame(tick);
    }
    function run() {if(!raf) {last=0;raf=requestAnimationFrame(tick);}}
    function set(value) {
      conversation.web=value;
      row.setAttribute('aria-checked',String(value));
      run();
    }
    row.addEventListener('click',e=>{
      if (skipClick && e.detail) {skipClick=false;return;}
      set(!conversation.web);
    });
    row.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || e.button!==0) return;
      skipClick=false;
      drag={id:e.pointerId,x:e.clientX,start:pos.x,moving:false};
      row.setPointerCapture(e.pointerId);
      run();
    });
    row.addEventListener('pointermove',e=>{
      if (drag?.id!==e.pointerId) return;
      const delta=e.clientX-drag.x;
      if (!drag.moving && Math.abs(delta)<4) return;
      drag.moving=true;
      pos.snap(clamp(drag.start+delta/(track.getBoundingClientRect().width/3)));
      paint();
    });
    function release(e) {
      if (drag?.id!==e.pointerId) return;
      if (drag.moving && e.type==='pointerup') {skipClick=true;set(pos.x>.5);}
      drag=null;run();
    }
    row.addEventListener('pointerup',release);
    row.addEventListener('pointercancel',release);
    row.addEventListener('lostpointercapture',release);
    paint();
  }

  let optionsFor=null,subMenu=null,editing=null,touchHold=null;
  function rebuildHistory(id) {
    const list=$('.history-list',menuList);
    const offset=list.scrollTop;
    list.innerHTML=historyRows();
    list.scrollTop=offset;
    placeMenu();
    const target=$(`[data-thread="${id}"] .thread-main`,list) || $('.thread-main',list) || $('.history-new',menuList);
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest'});
  }
  function hideOptions(restore=true,instant=false,after) {
    if (!optionsFor) return;
    const state=subMenu;
    if (!state.goal && !instant) return;
    const finish=()=>{
      optionsFor=subMenu=null;
      restoreTrigger(state.trigger);
      threadMore.hidden=true;
      threadMore.replaceChildren();
      menuList.inert=false;
      if (restore) state.trigger.focus({preventScroll:true});
      after?.();
    };
    cancelAnimationFrame(state.frame);
    state.goal=0;
    if (instant) finish();
    else animateGrowth(state,finish);
  }
  function showOptions(row) {
    if (optionsFor || !row || !menuState?.goal) return;
    const id=Number(row.dataset.thread);
    const item=optionsFor=conversations.find(c=>c.id===id);
    const btn=$('.thread-options',row);
    btn.setAttribute('aria-expanded','true');
    threadMore.innerHTML=`<div class="more-items" data-glass-list>
      <button class="menu-row" role="menuitem" data-chat="rename">${materialIcon('edit_outlined')}重命名</button>
      <button class="menu-row" role="menuitem" data-chat="pin">${materialIcon(item.pin?'push_pin_rounded':'push_pin_outlined')}${item.pin?'取消置顶':'置顶'}</button>
      <hr><button class="menu-row" role="menuitem" data-chat="delete">${materialIcon('delete_outline_rounded')}删除对话</button></div>`;
    threadMore.hidden=false;
    menuList.inert=true;
    const rect=btn.getBoundingClientRect(),list=threadMore.firstElementChild;
    const scale=menuState.scale;
    const w=list.offsetWidth*scale,h=list.offsetHeight*scale;
    const up=rect.bottom+h+18>chatMenu.clientHeight && rect.top>chatMenu.clientHeight-rect.bottom;
    const x=clamp(rect.right-w+5,10,chatMenu.clientWidth-w-10);
    const y=clamp(up?rect.top-h-8:rect.bottom+8,10,chatMenu.clientHeight-h-10);
    subMenu={...growth(),box:threadMore,list,scale,up,trigger:btn,target:{x,y,w,h},radius:22*scale};
    btn.classList.add('growing');
    animateGrowth(subMenu,()=>{});
    $('button',threadMore).focus({preventScroll:true});
  }
  function startEditor(deleteMode,item) {
    editing=item;
    editDialog.dataset.mode=deleteMode?'delete':'rename';
    const field=$('input',editDialog),action=$('[type=submit]',editDialog);
    field.disabled=field.hidden=deleteMode;
    field.value=item.title;
    $('p',editDialog).hidden=!deleteMode;
    $('#edit-title').textContent=deleteMode?'删除对话':'重命名对话';
    action.textContent=deleteMode?'删除':'重命名';
    editDialog.showModal();
    if (deleteMode) $('button',editDialog).focus();
    else {field.focus();field.select();}
  }
  $('button[type=button]',editDialog).addEventListener('click',()=>editDialog.close());
  editDialog.addEventListener('submit',e=>{
    e.preventDefault();
    const item=editing;
    if (editDialog.dataset.mode==='delete') {
      conversations.splice(conversations.indexOf(item),1);
      if (conversation===item) selectConversation(conversations.find(c=>c.pin)||conversations[0]||newConversation());
    } else {
      const input=$('input',editDialog);
      if (!input.value.trim()) {input.value='';input.reportValidity();return;}
      item.title=input.value.trim();
    }
    editDialog.close();
    rebuildHistory(item.id);
  });
  editDialog.addEventListener('close',()=>{editing=null;});
  menuList.addEventListener('contextmenu',e=>{
    const row=e.target.closest('.thread-row');
    if (row) {e.preventDefault();showOptions(row);}
  });
  function stopHold() {clearTimeout(touchHold?.timer);touchHold=null;}
  menuList.addEventListener('pointerdown',e=>{
    const row=e.target.closest('.thread-row');
    if (!row || !e.isPrimary || e.button!==0) return;
    stopHold();
    touchHold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{stopHold();showOptions(row);},500)};
  });
  menuList.addEventListener('pointermove',e=>{
    if (touchHold && Math.hypot(e.clientX-touchHold.x,e.clientY-touchHold.y)>8) stopHold();
  });
  for (const type of ['pointerup','pointercancel']) chatMenu.addEventListener(type,stopHold,true);

  function handleChoice(btn) {
    const {chat,pref,val,n}=btn.dataset;
    if (pref) {
      chatPrefs[pref]=Number(val);
      $$('[data-pref]',btn.parentNode).forEach(el=>el.setAttribute('aria-checked',String(el===btn)));
      return;
    }
    if (chat==='web') return;
    if (chat==='options') {showOptions(btn.closest('.thread-row'));return;}
    if (optionsFor) {
      const item=optionsFor;
      hideOptions(true,false,()=>{
        if (chat==='pin') {
          item.pin=!item.pin;
          rebuildHistory(item.id);
        } else startEditor(chat==='delete',item);
      });
      return;
    }
    if (chat==='close') closeGlassMenu();
    if (chat==='new') closeGlassMenu(()=>selectConversation(newConversation()));
    if (chat==='select') {
      const item=conversations.find(c=>c.id===Number(btn.closest('.thread-row').dataset.thread));
      closeGlassMenu(()=>selectConversation(item));
    }
    if (chat==='pick') {
      const {name}=menuState;
      if (name==='sources') closeGlassMenu(()=>detail(currentQuestion.refs[n]));
      else {
        const question=name==='attach'?excerptFor(memories[n]):examples[n];
        closeGlassMenu(()=>setPending(question));
      }
    }
  }
