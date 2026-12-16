  // Liquid Glass · GlassPopup opening="grow", default tempo.
  // Bundle the actual motion code from GlassPopup and engine.ts.
  // The five oscillators keep their velocity if the user reverses.
  const {MENU}=MenuMotion;
  const menuGlass=$('#menu-glass').getContext('2d'),scrim=$('.menu-shadow');
  let menuState=null;
  function growth() {
    return {springs:Array.from({length:5},()=>new Spring(0)),goal:1,out:0,last:0,frame:0};
  }
  function stepGrowth(m,now) {
    const dt=clamp((now-m.last)/1000,0,1/30);
    m.last=now;
    return MenuMotion.advance(m,dt,quiet);
  }
  function getAnchor(el) {
    const rect=el.getBoundingClientRect(),entry=registry.get(el);
    const box={cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,hx:rect.width/2,hy:rect.height/2};
    if (entry?.shape && entry.box) {
      const {hx,hy,dx,dy}=entry.shape;
      const [x,y,u,v]=entry.box.uSceneAxis;
      box.hx=hx*Math.hypot(x,y);
      box.hy=hy*Math.hypot(u,v);
      box.cx+=dx*x+dy*u;
      box.cy+=dx*y+dy*v;
    }
    return box;
  }
  function growShape(state) {
    return MenuMotion.geometry(state,getAnchor(state.trigger),state.trigger.getBoundingClientRect());
  }
  // Refract the seabed through the travelling silhouette, using the
  // trigger's material, then let the live frosted backdrop take over.
  function paintMovingGlass(shape,amount) {
    const {w,h,x,y,r}=shape;
    const canvas=menuGlass.canvas;
    canvas.hidden=!amount;
    if (!amount) return;
    const entry=registry.get(menuState.trigger);
    const {outline,...profile}=opticalProfile(entry?.kind||'clear',clamp(entry?.motion.press.x||0));
    const sw=stage.clientWidth,sh=stage.clientHeight;
    const f=Math.max(sw/bed.naturalWidth,sh/bed.naturalHeight);
    const tw=bed.naturalWidth*f,th=bed.naturalHeight*f;
    const props={...profile,uSize:[w,h],uCenter:[w/2,h/2],uHalf:[w/2,h/2],
      uUnit:clamp(r/60,.22,.8),uRadius:r,uDrop:[0,0,0,0],
      uGlow:[0,0,72,0],uLight:[0,0,72,0],uLightDir:[.7,-.7,0,outline],
      uSceneMap:[x+(tw-sw)/2,y+(th-sh)/2,tw,th],uSceneAxis:[1,0,0,1]};
    sizeBitmap(menuGlass,w,h);
    if (graphics && bed.naturalWidth && graphics(menuGlass,bed,props)) {
      canvas.style.opacity=amount;
    } else {
      canvas.hidden=true;
    }
  }
  function drawGrowth(state,shape) {
    const {x,y,w,h,r,t}=shape,{target:c,out,box,list}=state;
    const {frost,away,zoom}=MenuMotion.ink(t,out);
    Object.assign(box.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',borderRadius:r+'px'});
    box.style.setProperty('--frost',frost);
    Object.assign(list.style,{left:c.x-x-c.w*(zoom-1)/2+'px',top:c.y-y-(state.up?c.h*(zoom-1):0)+'px',opacity:out,
      transform:`scale(${zoom*state.scale})`,
      filter:out>0 && out<1?`blur(${MENU.contentBlur*(1-out)}px)`:'none',
      pointerEvents:state.goal && out>.75?'auto':'none'});
    state.trigger.style.setProperty('--label',1-away);
    state.trigger.style.setProperty('--label-blur',MENU.labelBlur*away+'px');
    if (state.label) {
      state.label.style.opacity=1-away;
      state.label.style.filter=`blur(${MENU.labelBlur*away}px)`;
    }
    if (state===menuState) {
      scrim.style.opacity=frost;
      if (state.name==='sources') box.style.opacity=away;
      else paintMovingGlass(shape,1-frost);
    }
  }
  function animateGrowth(state,onRest) {
    if (state.frame) cancelAnimationFrame(state.frame);
    state.last=performance.now();
    const tick=now=>{
      state.frame=0;
      const moving=stepGrowth(state,now);
      drawGrowth(state,growShape(state));
      if (moving) state.frame=requestAnimationFrame(tick);
      else onRest();
    };
    tick(state.last);
  }
  function placeMenu() {
    if (!menuState) return;
    const {name,trigger}=menuState;
    const anchor=trigger.getBoundingClientRect();
    const vw=chatMenu.clientWidth,vh=chatMenu.clientHeight;
    const inset=Math.min(14,vw*.035);
    const fromEnd=name==='tune'||name==='send';
    const middle=name==='ask'||name==='sources';
    const gap=8;
    const scale=menuState.scale=clamp(size,1,1.72);
    menuState.radius=scale*(name==='history'?28:24);
    const limit=vertical.matches?vw-inset:Math.min(vw-inset,Math.max(236+inset,$('.message').getBoundingClientRect().left-10));
    const width=Math.min(limit-inset,name==='tune'?clamp(295*size,236,296*scale):clamp(337*size,304,337*scale));
    const x=clamp(fromEnd?anchor.right-width:middle?anchor.left+(anchor.width-width)/2:anchor.left,inset,limit-width);
    const base=name==='history'?Math.max(anchor.bottom,$('[data-act=tune]').getBoundingClientRect().bottom):anchor.bottom;
    const above=anchor.top-gap-inset,below=vh-base-gap-inset;
    menuList.style.width=width/scale+'px';
    menuList.style.maxHeight='none';
    const natural=menuList.offsetHeight*scale;
    const preferUp=!!trigger.closest('.composer');
    const up=preferUp?(above>=natural||above>=below):(below<natural&&above>below);
    const space=up?above:below;
    const historyRoom=Math.max(vh<470?176:204,dock.getBoundingClientRect().top-base-gap-10);
    const ceiling=Math.min(Math.max(146,space),vh-2*inset,name==='history'?Math.min(historyRoom,vh*.82):vh*.68);
    menuList.style.maxHeight=Math.floor(ceiling/scale)+'px';
    const h=menuList.offsetHeight*scale;
    const y=clamp(up?anchor.top-h-gap:base+gap,inset,vh-inset-h);
    menuState.target={x,y,w:width,h};
    menuState.up=up;
    for (const group of [dock,$('#recall .toolbar'),$('#recall .composer')]) {
      const bounds=group.getBoundingClientRect();
      group.classList.toggle('beneath-menu',!group.contains(trigger) && bounds.bottom>y+5 && bounds.top<y+h-5);
    }
    if (menuState.label) {
      const source=$('svg, .ask-copy',trigger);
      const rect=source.getBoundingClientRect();
      const font=source.matches('.ask-copy')?parseFloat(getComputedStyle(source).fontSize)*size:16;
      Object.assign(menuState.label.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',
        fontSize:font+'px',color:getComputedStyle(trigger).color});
    }
    drawGrowth(menuState,growShape(menuState));
    if (optionsFor) hideOptions(true,true);
  }
  function restoreTrigger(el) {
    el.classList.remove('growing');
    el.style.removeProperty('--label');
    el.style.removeProperty('--label-blur');
    el.setAttribute('aria-expanded','false');
  }
  function copyLabel(trigger) {
    // The actual button remains in its original focus order behind the native
    // dialog. Echo only its ink above the travelling glass until it softens.
    const source=$('svg, .ask-copy',trigger);
    const label=document.createElement('span');
    label.className='travelling-label';
    label.setAttribute('aria-hidden','true');
    label.append(source.cloneNode(true));
    chatMenu.append(label);
    return label;
  }
  function finishMenu() {
    const state=menuState;
    if (state.goal) return;
    stopHold();
    hideOptions(false,true);
    restoreTrigger(state.trigger);
    state.label?.remove();
    panes.recall.classList.remove('menu-active');
    for (const el of $$('.beneath-menu',demo)) el.classList.remove('beneath-menu');
    chatMenu.close();
    menuState=null;
    menuList.replaceChildren();
    threadMore.replaceChildren();
    state.trigger.focus({preventScroll:true});
    state.after?.();
    for (const [el,entry] of registry) if (!el.isConnected) {
      surfacesInMotion.delete(entry);
      registry.delete(el);
    }
  }
  function closeGlassMenu(after) {
    const s=menuState;
    if (!s?.goal) return;
    s.goal=0;s.after=after;
    stopHold();hideOptions(false,true);
    animateGrowth(s,finishMenu);
  }
  function openGlassMenu(name,focusLast=false) {
    if (active!=='recall' || sheet.open || !visible) return;
    if (menuState) {
      if (menuState.name===name && !menuState.goal) {
        menuState.goal=1;
        menuState.after=null;
        animateGrowth(menuState,finishMenu);
      }
      return;
    }
    const trigger=$(`#recall [data-act="${name}"]`);
    menuState={...growth(),trigger,name,box:menuBody,list:menuList};
    menuBody.style.opacity=1;
    if (name!=='sources') {
      menuState.label=copyLabel(trigger);
      panes.recall.classList.add('menu-active');
    } else menuGlass.canvas.hidden=true;
    chatMenu.dataset.menu=name;
    chatMenu.setAttribute('aria-label',chatTitles[name]);
    menuList.setAttribute('aria-label',chatTitles[name]);
    menuList.innerHTML=chatMarkup(name);
    if (name==='tune') connectSwitch($('.web-row',menuList));
    trigger.classList.add('growing');
    trigger.setAttribute('aria-expanded','true');
    chatMenu.showModal();
    menuList.scrollTop=0;
    placeMenu();
    if (name==='history') {
      for (const [sel,kind] of [['.history-close','inline'],['.history-new','ink']]) {
        const el=$(sel,menuList);
        addControl(el,kind);
        const entry=registry.get(el);
        entry.box=geometry(entry);
        renderSurface(entry);
      }
    }
    animateGrowth(menuState,finishMenu);
    const buttons=$$('button',menuList);
    const first=$('.history-new',menuList)||$('button[aria-checked=true]',menuList)||buttons[0];
    (focusLast?buttons.at(-1):first)?.focus({preventScroll:true});
    if (focusLast) menuList.scrollTop=menuList.scrollHeight;
  }

  for (const el of $$('#recall [data-act]')) {
    el.setAttribute('aria-haspopup','menu');
    el.setAttribute('aria-controls','menu-list');
    el.setAttribute('aria-expanded','false');
    el.addEventListener('keydown',e=>{
      if (e.key!=='ArrowDown' && e.key!=='ArrowUp') return;
      e.preventDefault();
      openGlassMenu(el.dataset.act,e.key==='ArrowUp');
    });
  }
  chatMenu.addEventListener('cancel',e=>{
    e.preventDefault();
    if (optionsFor) hideOptions();
    else closeGlassMenu();
  });
  const containsPoint=(el,e)=>{
    const rect=el.getBoundingClientRect();
    return e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom;
  };
  let downTarget=null;
  chatMenu.addEventListener('pointerdown',e=>{downTarget=e.target;},true);
  chatMenu.addEventListener('click',e=>{
    e.stopPropagation();
    const s=menuState;
    if (!s) return;
    if (!s.goal) {
      if (e.detail && containsPoint(s.trigger,e)) openGlassMenu(s.name);
      return;
    }
    if (optionsFor && !threadMore.contains(e.target)) {
      if (!downTarget?.closest('.thread-row')) hideOptions();
      return;
    }
    const btn=e.target.closest('button');
    if (btn) {handleChoice(btn);return;}
    if (e.detail && containsPoint(s.trigger,e)) {closeGlassMenu();return;}
    if (menuBody.contains(e.target) || threadMore.contains(e.target)) return;
    if (e.detail && downTarget && (menuBody.contains(downTarget) || threadMore.contains(downTarget))) return;
    // A second visible toolbar button can be chosen without an extra click.
    const next=$$('#recall .toolbar button, #recall .composer button').find(el=>el!==s.trigger && containsPoint(el,e));
    closeGlassMenu(next?()=>showPanel(next.dataset.act):null);
  });
  let typeKeys='',typedAt=0;
  chatMenu.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const focus=document.activeElement,row=focus?.closest('.thread-row');
    if (e.key==='Escape' || e.key==='ArrowLeft' && optionsFor) {
      e.preventDefault();
      if (optionsFor) hideOptions();
      else closeGlassMenu();
      return;
    }
    if (row && (['ArrowRight','ContextMenu'].includes(e.key) || e.key==='F10' && e.shiftKey)) {
      e.preventDefault();showOptions(row);return;
    }
    const scope=optionsFor?threadMore:menuList;
    const keys=$$('button:not(:disabled)',scope);
    const i=keys.indexOf(focus),count=keys.length;
    if (!count) return;
    let target;
    if (e.key==='ArrowUp'||e.key==='ArrowDown'||e.key==='Tab') {
      const back=e.key==='ArrowUp'||e.key==='Tab'&&e.shiftKey;
      target=keys[(i+(back?-1:1)+count)%count];
    } else if (e.key==='Home'||e.key==='End') target=keys[e.key==='Home'?0:count-1];
    else if (e.key.length===1 && e.key!==' ') {
      const now=performance.now();
      typeKeys=(now-typedAt>600?'':typeKeys)+e.key.toLowerCase();
      typedAt=now;
      target=[...keys.slice(i+1),...keys.slice(0,i+1)].find(el=>el.textContent.trim().toLowerCase().startsWith(typeKeys));
    }
    if (target) {
      e.preventDefault();
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    }
  });
