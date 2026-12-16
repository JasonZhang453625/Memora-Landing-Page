  // GlassButton: the shader body may stretch and travel, but layout and
  // pointer hit targets never do. Only the face translates and scales.
  const profileSelectors=[
    ['.brand, .send','blue'],
    ['.add, .download, #sheet .primary, .history-new','ink'],
    ['.circle:not(.send), .plunge, .more-arrow, .surface-link','clear'],
    ['.find','search'], ['.ask','input'], ['.chips button','filter'],
    ['.source-chip, #sheet header button, .history-close','inline'], ['.well','dock']
  ];
  const surfacesInMotion=new Set();
  const pointers=new Map();
  let glassFrame=0,previousGlassFrame=0,scrollLightTime=0;
  function motionState() {
    return {
      scale:new Spring(1),press:new Spring(0),hoverX:new Spring(0),hoverY:new Spring(0),
      x:new Spring(0),y:new Spring(0),light:new Spring(0),glow:new Spring(0),
      reach:new Spring(64),drop:new Spring(0),hasText:false,
      lightX:0,lightY:0,lightRadius:72,life:0,amount:0,spread:0,
      lx:.7,ly:-.7,lean:0,tx:0,ty:0,held:false,hovered:false,dragged:false
    };
  }
  function resetGlassMotion() {
    if (!quiet) return;
    pointers.clear();
    for (const entry of registry.values()) {
      entry.motion=motionState();
      if (entry.kind==='search') {
        entry.motion.hasText=!!search.value;
        entry.motion.drop.snap(search.value?1:0);
      }
      renderSurface(entry);
    }
    surfacesInMotion.clear();
  }
  function wakeSurface(entry) {
    surfacesInMotion.add(entry);
    if (!glassFrame) {
      previousGlassFrame=0;
      glassFrame=requestAnimationFrame(tickSurfaces);
    }
  }
  function stepMotion(entry,dt) {
    const {motion:m,box:{w,h}}=entry;
    const max=Math.max(w,h),hover=m.hovered?1:0;
    let moving=false;
    function step(spring,target,omega,zeta) {
      if (spring.step(target,omega,zeta,dt)) moving=true;
    }
    const push=m.held && entry.swell;
    step(m.press,push?1:0,16,.6);
    step(m.hoverX,hover,17,.42);
    step(m.hoverY,hover,12,.34);
    step(m.scale,Math.min(1+12/w,push?1.08:hover?1.04:1),16,.6);
    const response=m.held?.18+.0005*max:.5;
    step(m.x,m.tx,2*Math.PI/response,m.held?1:.58);
    step(m.y,m.ty,2*Math.PI/response,m.held?1:.58);
    if (m.life>0) {
      m.life=Math.max(0,m.life-dt);
      step(m.glow,m.amount,60,1);
      moving=true;
    } else {
      step(m.glow,0,5.5,1);
      if (m.glow.x>.005) step(m.reach,m.spread,5,1);
    }
    step(m.light,m.held?1:0,2*Math.PI/(m.held?.24:.42),m.held?.8:1);
    if (entry.kind==='search') step(m.drop,m.hasText?1:0,m.hasText?5:13,m.hasText?.72:.7);
    return moving;
  }
  function tickSurfaces(now) {
    const dt=previousGlassFrame?clamp((now-previousGlassFrame)/1000,0,.075):1/60;
    previousGlassFrame=now;
    glassFrame=0;
    const paint=[];
    for (const entry of surfacesInMotion) {
      if (!entry.el.isConnected || !entry.box || (entry.el.closest('#sheet') && !sheet.open)) {
        entry.motion=motionState();
        surfacesInMotion.delete(entry);
        continue;
      }
      const alive=stepMotion(entry,dt);
      if (!alive) surfacesInMotion.delete(entry);
      if (entry.el.closest('.pane:not(.current)') || (entry.hero && hero.inert)) {
        if (!alive) renderSurface(entry);
        continue;
      }
      if (entry.kind==='clear' || entry.kind==='input') entry.box=geometry(entry);
      paint.push(entry);
    }
    for (const entry of paint) renderSurface(entry);
    if (surfacesInMotion.size) glassFrame=requestAnimationFrame(tickSurfaces);
  }
  function syncDroplet() {
    const entry=registry.get($('.find')), has=!!search.value;
    if (!entry) {$('#clear').hidden=!has;return;}
    const m=entry.motion;
    if (m.hasText===has) return;
    m.hasText=has;
    if (quiet) {m.drop.snap(has?1:0);renderSurface(entry);}
    else wakeSurface(entry);
  }
  function pointOn(entry,event,lean) {
    const rect=entry.el.getBoundingClientRect();
    const {w,h,uSceneAxis:[ax,ay,bx,by]}=entry.box;
    const dx=event.clientX-rect.left-rect.width*.5,dy=event.clientY-rect.top-rect.height*.5;
    const det=ax*by-bx*ay || 1;
    const x=clamp((dx*by-dy*bx)/det,-w/2,w/2);
    const y=clamp((dy*ax-dx*ay)/det,-h/2,h/2);
    const n=Math.hypot(x,y);
    const m=entry.motion;
    if (n>1) {m.lx=x/n;m.ly=y/n;m.lean=lean;}
    return [x,y];
  }
  function illuminate(entry,event) {
    const {box:{w,h},motion:m}=entry;
    const shorter=Math.max(24,Math.min(w,h)),longer=Math.max(24,w,h);
    const small=longer<=2.1*shorter;
    [m.lightX,m.lightY]=event?pointOn(entry,event,.35):[0,0];
    m.lightRadius=clamp(longer*.9,36,180);
    if(entry.swell){
      const base=shorter*(small?.7:1.65);
      m.reach.snap(base);
      m.spread=base+shorter*(small?.7:3);
      m.amount=Math.min(m.glow.x+2.8,3.55*2.2);
      m.life=.20;
    }
    wakeSurface(entry);
  }
  function addControl(el,kind) {
    const pad=kind==='dock'?0:kind==='input'||kind==='search'?16:kind==='inline'?12:el.matches('.history-new')?14:el.closest('#sheet')?20:28;
    const swell=!['search','input','dock'].includes(kind);
    const handle=el.closest('button,a')||el;
    let face=null;
    if (swell) {
      handle.classList.add('pullable');
      face=document.createElement('span');
      face.className='touch-face';
      face.append(...el.childNodes);
      el.append(face);
    }
    const ctx=makeBitmap(el,pad);
    const points=['0,0','100%,0','0,100%'].map(at=>{
      const node=document.createElement('i');
      const [left,top]=at.split(',');
      node.style.cssText=`position:absolute;pointer-events:none;width:0;height:0;left:${left};top:${top}`;
      node.setAttribute('aria-hidden','true');
      el.append(node);
      return node;
    });
    const entry={el,pad,face,ctx,points,swell,kind,hero:!!el.closest('#hero'),motion:motionState()};
    registry.set(el,entry);
    if (kind==='dock') return;
    handle.addEventListener('pointerenter',e=>{
      if (quiet || !swell || e.pointerType==='touch' || !entry.box) return;
      entry.motion.hovered=true;
      pointOn(entry,e,.36);
      wakeSurface(entry);
    });
    handle.addEventListener('pointermove',e=>{
      if (quiet || !swell || !entry.box || !entry.motion.hovered || e.buttons) return;
      pointOn(entry,e,.36);
      wakeSurface(entry);
    });
    handle.addEventListener('pointerleave',()=>{
      if (!entry.motion.hovered) return;
      entry.motion.hovered=false;
      entry.motion.lean=0;
      wakeSurface(entry);
    });
    handle.addEventListener('pointerdown',e=>{
      if (e.button!==0 || !e.isPrimary || !entry.box) return;
      const m=entry.motion;
      m.dragged=false;
      if (quiet) return;
      m.held=true;
      m.startX=e.clientX;m.startY=e.clientY;
      pointers.set(e.pointerId,entry);
      illuminate(entry,e);
    });
    handle.addEventListener('click',e=>{
      if (e.detail && entry.motion.dragged) {
        e.preventDefault();e.stopImmediatePropagation();entry.motion.dragged=false;
      } else if (!e.detail && !quiet && swell && entry.box) {
        illuminate(entry,null);
      }
    },true);
  }
  window.addEventListener('pointermove',event=>{
    const entry=pointers.get(event.pointerId);
    if (!entry || !entry.swell) return;
    const {motion:m,box:{uSceneAxis:[ax,ay,bx,by],w,h}}=entry;
    const dx=event.clientX-m.startX,dy=event.clientY-m.startY;
    if (Math.hypot(dx,dy)>(event.pointerType==='mouse'?8:15)) m.dragged=true;
    if (entry.kind==='filter') return;
    const det=ax*by-ay*bx||1;
    const dim=Math.max(w,h);
    const limit=dim<=72?4+.15*dim:Math.min(10,3+.04*dim);
    const rubber=n=>Math.sign(n)*limit*(1-1/(1+.55*Math.abs(n)/limit));
    m.tx=rubber((dx*by-dy*bx)/det);
    m.ty=rubber((dy*ax-dx*ay)/det);
    wakeSurface(entry);
  },{passive:true});
  function releaseSurface(event) {
    const entry=pointers.get(event.pointerId);
    if (!entry) return;
    pointers.delete(event.pointerId);
    const m=entry.motion;
    m.held=false;m.tx=0;m.ty=0;
    if (!m.hovered) m.lean=0;
    wakeSurface(entry);
  }
  window.addEventListener('pointerup',releaseSurface,true);
  window.addEventListener('pointercancel',releaseSurface,true);
  window.addEventListener('blur',()=>{
    for (const pointerId of pointers.keys()) releaseSurface({pointerId});
  });
  function refreshSurfaces() {
    if (graphics===undefined) graphics=createRenderer();
    for (const [el,entry] of registry) {
      if (!el.isConnected) {
        surfacesInMotion.delete(entry);
        registry.delete(el);
      }
    }
    for (const [selector,kind] of profileSelectors) {
      for (const el of $$(selector)) if (!registry.has(el)) addControl(el,kind);
    }
    for (const entry of registry.values()) entry.box=geometry(entry);
    for (const entry of registry.values()) renderSurface(entry);
  }
  // Reproject the exposed glass as it drifts over the seabed. An optical
  // pass is only necessary after the sample point has actually moved.
  function driftGlass(time) {
    if (time-scrollLightTime<100 || quiet || !visible || !preferences.float || sheet.open || chatMenu.open || flips.length) return;
    scrollLightTime=time;
    const pending=[];
    for (const entry of registry.values()) {
      if (entry.hero || !['clear','input','dock','search'].includes(entry.kind) ||
          entry.el.closest('.pane:not(.current)') || surfacesInMotion.has(entry)) continue;
      const box=geometry(entry);
      if (!box) continue;
      if (!entry.box || Math.hypot(entry.box.left-box.left,entry.box.top-box.top)>.7) {
        entry.box=box;
        pending.push(entry);
      }
    }
    pending.forEach(renderSurface);
  }
