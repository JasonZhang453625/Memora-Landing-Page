  // A thin optical bevel from the same scene as the background. The broad center
  // is live backdrop blur. Only the rim, where refraction changes rapidly, is cached.
  let environment, opticsTicket;
  function scheduleGlass() {
    cancelAnimationFrame(opticsTicket);
    opticsTicket = requestAnimationFrame(paintGlass);
  }
  function paintGlass() {
    refreshSurfaces();
    if (!bed.naturalWidth) return;
    const W=960, H=540;
    if (!environment) {
      const canvas=document.createElement('canvas');
      canvas.width=W;
      canvas.height=H;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      c.drawImage(bed,0,0,W,H);
      environment=c.getImageData(0,0,W,H).data;
    }
    const sw=stage.clientWidth, sh=stage.clientHeight;
    const fit = Math.max(sw/W,sh/H);
    const surfaces = $$('.record, .question, .answer',demo).map(element=>{
      const w = element.offsetWidth, h = element.offsetHeight, pos=element.getBoundingClientRect();
      const r = Math.min(w/2,h/2,parseFloat(getComputedStyle(element).borderTopLeftRadius));
      const tinted = element.matches('.question');
      return {element,w,h,r,pos,tinted};
    });
    for (const {element,w,h,r,pos,tinted} of surfaces) {
      if (!w || !h || !r) continue;
      let canvas=$(':scope > .optics',element);
      if (!canvas) {
        canvas=document.createElement('canvas');
        canvas.className='optics';
        canvas.ariaHidden='true';
        element.prepend(canvas);
      }
      const key=`${w},${h},${sw},${sh},${Math.round(pos.top/42)}`;
      if (canvas.dataset.bevel===key) continue;
      canvas.dataset.bevel=key;
      const density = 2, width = canvas.width = w*density, height=canvas.height=h*density;
      const ctx=canvas.getContext('2d');
      const rim=ctx.createImageData(width,height);
      const bevel=7, tail=element.classList.contains('question');
      for (let iy=0; iy<height; iy++) {
        const y=(iy+.5)/density-h*.5, dy = Math.abs(y)-h*.5+r;
        for (let ix=0;ix<width;ix++) {
          if (ix===Math.ceil((r+bevel)*density) && dy < r-bevel && w>2*(r+bevel)) ix=width-ix-1;
          const x=(ix+.5)/density-w*.5, dx = Math.abs(x)-w*.5+r;
          const cut=tail && y>0 && x>0 ? r-6 : 0;
          const xx=Math.max(0,dx-cut), yy=Math.max(0,dy-cut), d=Math.sqrt(xx*xx+yy*yy);
          const depth = r-cut-d;
          if (depth<0 || depth>=bevel || d===0) continue;
          const nx=Math.sign(x)*xx/d, ny=Math.sign(y)*yy/d;
          const bend = 26*Math.pow(1-depth/bevel,2.35);
          const sampleX = pos.left+pos.width*((x-nx*bend)/w+.5);
          const sampleY = pos.top+pos.height*((y-ny*bend)/h+.5);
          const sx=clamp(Math.round((sampleX-sw/2)/fit+W/2),2,W-3);
          const sy=clamp(Math.round((sampleY-sh/2)/fit+H/2),2,H-3);
          const off=(sy*W+sx)*4, split=Math.round((-nx+ny*W)*bend*.049)*4;
          const facing=-.58*nx-.81*ny;
          const speck=Math.exp(-Math.pow((depth-1.38)*1.4,2));
          const fresnel=(1-ease(.05,.85,depth));
          const focus=fresnel*.79+speck*(.20+.76*facing*facing);
          const idx=(iy*width+ix)*4;
          for (let ch=0;ch<3;ch++) {
            const c=environment[off+(1-ch)*split+ch];
            rim.data[idx+ch]=c*.85+33+focus*217;
          }
          rim.data[idx+3]=255*clamp(.44*ease(bevel,1.2,depth)*(tinted?.51:1)+focus*.54);
        }
      }
      ctx.putImageData(rim,0,0);
    }
  }
  bed.addEventListener('load',scheduleGlass);
  $('#surface').addEventListener('load',scheduleGlass);

  // GlassBottomNavigation and GlassSpring use the same damped oscillator.
  class Spring {
    constructor(x) { this.snap(x); }
    snap(x) { this.x=x; this.v=0; }
    step(target,omega,zeta,seconds) {
      const dt=clamp(seconds,0,1/30);
      const d=this.x-target, e=Math.exp(-zeta*omega*dt);
      if (zeta>.9995) {
        const b=this.v+omega*d;
        this.x=target+(d+b*dt)*e;
        this.v=(this.v-omega*b*dt)*e;
      } else {
        const w=omega*Math.sqrt(1-zeta*zeta), b=(this.v+zeta*omega*d)/w;
        const cos=Math.cos(w*dt), sin=Math.sin(w*dt);
        const offset=(d*cos+b*sin)*e;
        this.x=target+offset;
        this.v=e*w*(b*cos-d*sin)-zeta*omega*offset;
      }
      const scale=Math.max(1,Math.abs(target));
      if (Math.abs(this.x-target)<.0005*scale && Math.abs(this.v)<.005*scale) {
        this.snap(target);
        return false;
      }
      return true;
    }
  }
  const tabs=$('.tabs',dock), lens=$('.lens',dock), pill=$('.pill',dock);
  const slot=350/3, center=i=>5+(i+.5)*slot;
  const slide=new Spring(center(1)), swell=new Spring(0);
  let pressed=null, dragged=null, dockFrame=0, lastDock=0, suppressClick=false;
  const glassLabels=tabs.cloneNode(true);
  $$('button',glassLabels).forEach(b=>{
    if (b.dataset.tab!=='settings') b.removeAttribute('data-tab');
    b.removeAttribute('aria-controls');
    b.tabIndex=-1;
  });
  lens.append(glassLabels);
  function tabTarget() {
    return sheet.open && sheet.dataset.name==='settings' ? 2 : active==='memory'?1:0;
  }
  function moveDock(snap=false) {
    const current=tabTarget();
    for (const row of [tabs,glassLabels]) {
      [...row.children].forEach((node,i)=>{
        if (current===i) node.setAttribute('aria-current','page');
        else node.removeAttribute('aria-current');
      });
    }
    if (quiet || snap) {
      slide.snap(center(current));
      swell.snap(0);
      paintDock();
    } else if (!dockFrame) {
      lastDock=0;
      dockFrame=requestAnimationFrame(tickDock);
    }
  }
  function tickDock(time) {
    const dt=lastDock ? (time-lastDock)/1000 : 1/60;
    lastDock=time;
    dockFrame=0;
    if (quiet) { moveDock(true); return; }
    const target=dragged ?? center(tabTarget());
    const moving=dragged===null ? slide.step(target,14,.75,dt) : slide.step(target,40,.999,dt);
    const open=pressed!==null || Math.abs(slide.x-target)>slot*.04;
    const morph=swell.step(open ? 1:0,16,.6,dt);
    paintDock();
    if (moving || morph) dockFrame=requestAnimationFrame(tickDock);
  }
  function paintDock() {
    const p=clamp(swell.x,-.12,1.15);
    const w=slot*(1+.12*p), h=54*(1+.35*p);
    const x=slide.x-w/2, y=(64-h)/2;
    pill.style.transform=`translateX(${slot*tabTarget()}px)`;
    pill.style.opacity=.96*Math.pow(1-clamp(p/.46),2);
    lens.style.opacity=clamp(p*2.2);
    lens.style.width=w+'px';
    lens.style.height=h+'px';
    lens.style.transform=`translate(${x}px,${y}px)`;
    renderDockLens(x,y,w,h,clamp(p));
    const zoom=1+clamp(p)*.135;
    glassLabels.style.transform=`translate(${w/2-(slide.x-5)*zoom}px,${h/2-27*zoom}px) scale(${zoom})`;
  }
  function chooseTab(index) {
    if (index===2) showPanel('settings');
    else go(index===0 ? 'recall' : 'memory');
    moveDock();
  }
  function dockPoint(event) {
    const r=dock.getBoundingClientRect();
    return clamp((event.clientX-r.left)*360/r.width,center(0),center(2));
  }
  dock.addEventListener('pointerdown',e=>{
    if (e.button!==0 || !e.isPrimary) return;
    pressed={id:e.pointerId,x:e.clientX};
    suppressClick=false;
    dragged=null;
    moveDock();
  });
  window.addEventListener('pointermove',e=>{
    if (pressed?.id!==e.pointerId) return;
    if (dragged===null && Math.abs(e.clientX-pressed.x)<5) return;
    if (dragged===null && dock.hasPointerCapture(e.pointerId)===false) dock.setPointerCapture(e.pointerId);
    dragged=dockPoint(e);
    if (quiet) { slide.snap(dragged); pill.style.transform=`translateX(${dragged-center(0)}px)`; }
    else if (!dockFrame) moveDock();
  });
  function finishDrag(e) {
    if (!pressed || (e.pointerId!==undefined && e.pointerId!==pressed.id)) return;
    const x=dragged;
    pressed=dragged=null;
    if (x!==null && e.type==='pointerup') {
      suppressClick=true;
      chooseTab(clamp(Math.floor((x-5)/slot),0,2));
    } else moveDock();
  }
  window.addEventListener('pointerup',finishDrag);
  window.addEventListener('pointercancel',finishDrag);
  window.addEventListener('blur',finishDrag);
  dock.addEventListener('click',e=>{
    if (suppressClick && e.detail) { suppressClick=false; return; }
    const b = e.target.closest('[data-tab]');
    if (b) chooseTab([...tabs.children].indexOf(b));
  });
