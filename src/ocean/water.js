  const water=$('#bubbles'),ctx=water.getContext('2d');
  let W=0,H=0,waveFrame=0,lastPaint=0;
  let plankton=[],foam=[],flips=[],oldPane=null;
  const random=(low,high)=>low+Math.random()*(high-low);
  const lifetime=665;

  // A single erosion field supplies both alpha coverage and the exact release
  // time of the air trapped inside a card. The dock lies outside this mask.
  const erosion={w:256,h:448,field:null,gate:null,began:0};
  function prepareErosion() {
    if (erosion.field || !CSS.supports('filter','url(#sea-foam)')) return;
    const {w,h}=erosion;
    const data=erosion.field=new Float32Array(w*h);
    let state=168082;
    const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    // Layered, stationary noise. A few high-frequency cellular holes let
    // fragments of the lettering break away before the last patch disappears.
    const grid=Float32Array.from({length:256*256},rng);
    const hash=(x,y)=>grid[(x&255)+(y&255)*256];
    function noise(x,y) {
      const i=Math.floor(x),j=Math.floor(y);
      const ax=ease(0,1,x-i),ay=ease(0,1,y-j);
      return mix(mix(hash(i,j),hash(i+1,j),ax),mix(hash(i,j+1),hash(i+1,j+1),ax),ay)-.5;
    }
    function pore(x,y) {
      const i=Math.floor(x),j=Math.floor(y);
      let d=2;
      for (let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++) {
        const dx=x-a-hash(a,b),dy=y-b-hash(a+31,b-13);
        d=Math.min(d,dx*dx+dy*dy);
      }
      return Math.sqrt(d)-.43;
    }
    for(let iy=0;iy<h;iy++) for(let ix=0;ix<w;ix++){
      const u=ix/(w-1),v=iy/(h-1);
      const x=u*24+.19*noise(12*u,14*v),y=v*42+.22*noise(10*u,18*v);
      const ripple=.22*noise(x*.24,y*.24)+.105*noise(x*.6,y*.6)+.235*pore(x,y)+.075*pore(x*2.27,y*2.27);
      const front=.50+.39*(.5-u)+.27*(v-.5)+.039*Math.sin(v*22+u*8);
      data[iy*w+ix]=clamp(front+ripple,.072,.928);
    }
    // The browser composites one small threshold texture. All frames read
    // this same alpha field so no animation step needs an image decode.
    const sheet=document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    const g=sheet.getContext('2d'),map=g.createImageData(w,h);
    for (let k=0;k<data.length;k++) map.data[k*4+3]=Math.round(255*data[k]);
    g.putImageData(map,0,0);
    const texture=$('#dissolve-map');
    const uri=sheet.toDataURL('image/png');
    texture.setAttribute('href',uri);
    texture.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',uri);
    const image=new Image();
    image.onload=()=>{
      erosion.gate=$('#dissolve-cut');
      erosion.image=image;
    };
    image.src=uri;
  }
  // On the first landing, composite the intact pane with the fully open
  // filter so creating the GPU pipeline never interrupts the first dissolve.
  function landInWater() {
    if (quiet || !preferences.light || !erosion.gate || erosion.ready) return;
    erosion.ready=true;
    erosion.gate.setAttribute('intercept','.5');
    showcase.classList.add('landing');
    const done=()=>showcase.classList.remove('landing');
    const focus=copies[active].animate([{filter:'blur(3px)'},{filter:'blur(0px)'}],{
      duration:420,easing:'ease-out'
    });
    focus.onfinish=focus.oncancel=done;
  }
  // Warm the mask before the first trip finishes. There is no texture
  // creation or readback on an actual tab change.
  if (!quiet) {
    if ('requestIdleCallback' in window) requestIdleCallback(prepareErosion,{timeout:1350});
    else window.addEventListener('load',()=>setTimeout(prepareErosion,180),{once:true});
  }

  const pearl=document.createElement('canvas');
  pearl.width=pearl.height=64;
  {
    const g=pearl.getContext('2d');
    g.translate(32,32);
    const rind=g.createRadialGradient(0,-2,4,0,0,29);
    for (const [t,color] of [[0,'#a3f5ff18'],[.42,'#6dd9ff25'],[.66,'#00609738'],
      [.78,'#78dfea77'],[.9,'#c8fbffbb'],[.95,'#dcffff9c'],[1,'#d8ffff00']]) rind.addColorStop(t,color);
    g.fillStyle=rind;g.fillRect(-32,-32,64,64);
    const glint=g.createRadialGradient(-11,-16,2,-9,-14,16);
    glint.addColorStop(0,'#ffffff');glint.addColorStop(.42,'#f3ffffa6');glint.addColorStop(1,'#e5fcff00');
    g.fillStyle=glint;g.fillRect(-31,-31,42,42);
    g.lineCap='round';
    g.lineWidth=3.3;g.strokeStyle='#ffffffee';g.beginPath();g.arc(0,0,23,3.72,4.79);g.stroke();
    g.lineWidth=3.5;g.strokeStyle='#b9ffffa6';g.beginPath();g.arc(0,0,22,.71,1.55);g.stroke();
    g.fillStyle='#ffffffed';g.beginPath();g.arc(11,16,2.9,0,Math.PI*2);g.fill();
  }
  function resizeWater(w,h) {
    if (W===w && H===h) return;
    W=w;H=h;
    const density=Math.min(devicePixelRatio,2,2560/Math.max(w,h));
    water.width=Math.round(w*density);
    water.height=Math.round(h*density);
    ctx.setTransform(density,0,0,density,0,0);
    plankton=Array.from({length:clamp(Math.round(W*H/13400),26,160)},(_,i)=>({
      x:random(0,W),y:random(0,H+42),seed:random(0,10),v:random(4,17),
      radius:i%15===0?random(2.5,4.3):random(.45,1.55),light:random(.19,.5)
    }));
  }
  function drop(x,y,r,alpha,ratio=1) {
    if (r<.18 || alpha<.008) return;
    ctx.globalAlpha=alpha;
    if (r<1.35) {
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
    } else ctx.drawImage(pearl,x-r,y-r*ratio,r*2,r*2*ratio);
  }

  // Locate the true projected corners of the tilted app view. Emission
  // follows the controls' silhouettes, including their individual drift.
  function projection(pane) {
    const markers=['0;top:0','100%;top:0','0;top:100%','100%;top:100%'].map(place=>{
      const m=document.createElement('i');
      m.style.cssText=`width:0;height:0;position:absolute;pointer-events:none;left:${place}`;
      pane.append(m);
      return m;
    });
    const [a,b,c,d]=markers.map(m=>m.getBoundingClientRect());
    markers.forEach(m=>m.remove());
    const h1=c.y-a.y,h2=d.y-b.y,w1=b.x-a.x,w2=d.x-c.x;
    return (u,v)=>{
      const x=u*h1/mix(h2,h1,u), y=v*w1/mix(w2,w1,v);
      return [mix(mix(a.x,b.x,x),mix(c.x,d.x,x),y),mix(mix(a.y,b.y,x),mix(c.y,d.y,x),y)];
    };
  }
  function emitFoam(pane,now) {
    if (!preferences.light) return;
    const project=projection(pane);
    const width=pane.offsetWidth,height=pane.offsetHeight;
    const {w:mw,h:mh,field}=erosion;
    const amountScale=clamp(size,.75,1.45);
    for (const bead of $$('.bead',pane)) {
      const w=bead.offsetWidth,h=bead.offsetHeight;
      if (!w || !h) continue;
      let left=0,top=0;
      for (let node=bead;node&&node!==pane;node=node.offsetParent) {
        left+=node.offsetLeft;
        top+=node.offsetTop;
      }
      const edge=Math.min(w*.5,h*.5,parseFloat(getComputedStyle(bead).borderRadius)||0);
      const count=clamp(Math.round(w*h/387),7,222);
      for(let i=0;i<count;i++){
        const x=random(2,w-2),y=random(2,h-2);
        const cx=Math.max(0,Math.abs(x-w*.5)-w*.5+edge);
        const cy=Math.max(0,Math.abs(y-h*.5)-h*.5+edge);
        if (cx*cx+cy*cy>edge*edge) continue;
        const u=clamp((left+x)/width),v=clamp((top+y)/height);
        const release=field?field[Math.round(v*(mh-1))*mw+Math.round(u*(mw-1))]:random(.15,.85);
        const [px,py]=project(u,v);
        const radius=(.84+Math.pow(Math.random(),2.25)*6.9)*amountScale;
        const life=random(450,905);
        const birth=now+release*lifetime+random(-24,12);
        const wind=amountScale*(random(-46,46)+82*(u-.5)+16*Math.sin(17*v));
        const rise=amountScale*random(49,134);
        const phase=random(0,6.28);
        foam.push({x:px,y:py,birth,life,radius,wind,rise,phase,alpha:random(.72,1)});
        if (radius>3.5) {
          for (let j=0;j<2;j++) foam.push({
            x:px+random(-4,4),y:py+random(-3,3),birth:birth+random(-8,36),
            life:life*random(.5,.86),radius:radius*random(.17,.4),
            wind:wind+random(-25,25),rise:rise*random(.54,1.1),phase:phase+j+1,alpha:random(.54,.93)
          });
        }
      }
    }
    animateWater();
  }
  function animateWater() {
    if (!waveFrame) waveFrame=requestAnimationFrame(paintWater);
  }
  function paintWater(now) {
    waveFrame=0;
    if (!visible || quiet || !preferences.light || document.hidden) {
      ctx.clearRect(0,0,W,H);
      foam=[];
      return;
    }
    animateWater();
    if (oldPane && erosion.gate) {
      const t=clamp((now-erosion.began)/lifetime);
      erosion.gate.setAttribute('intercept',.5-7.5*t);
    }
    driftGlass(now);
    if (!foam.length && now-lastPaint<32) return;
    lastPaint=now;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#efffff';
    const t=now*.001;
    for(const p of plankton) {
      const x=p.x+Math.sin(p.seed+t*.47)*13+Math.sin(t*.22)*8;
      const y=H+21-(p.y+t*p.v)%(H+42);
      drop(x,y,p.radius,(.55+.4*Math.sin(t*.64+p.seed))*p.light*ease(.01,.25,y/H));
    }
    let live=0;
    for(const p of foam) {
      const k=(now-p.birth)/p.life;
      if (k>=1) continue;
      foam[live++]=p;
      if (k<0) continue;
      const spread=1-Math.pow(1-k,2.5);
      const x=p.x+p.wind*spread+6*Math.sin(8*k+p.phase)*Math.sin(k*Math.PI);
      const y=p.y-p.rise*(.68*k+.32*spread);
      const radius=p.radius*(1-.35*k-.63*ease(.23,1,k));
      const alpha=p.alpha*ease(0,.045,k)*(1-ease(.13,.96,k));
      drop(x,y,radius,alpha,1+.075*Math.sin(p.phase+10*k));
    }
    foam.length=live;
    ctx.globalAlpha=1;
  }
  function clearExit() {
    if (!oldPane) return;
    oldPane.classList.remove('leaving');
    oldPane.style.filter='';
    oldPane=null;
  }
  function cancelTransition() {
    showcase.classList.remove('landing');
    for (const animation of flips) animation.cancel();
    flips=[];
    clearExit();
    foam=[];
    ctx.clearRect(0,0,W,H);
  }
  function changeView(next,silent=false) {
    if (next===active) return;
    cancelTransition();
    const from=panes[active],to=panes[next];
    const reFocus=from.contains(document.activeElement)||copies[active].contains(document.activeElement);
    active=next;
    for(const name of ['memory','recall']) {
      const current=name===next;
      for(const node of [panes[name],copies[name]]) {
        node.classList.toggle('current',current);
        node.inert=!current;
        node.setAttribute('aria-hidden',String(!current));
      }
    }
    moveDock(silent);
    if (reFocus) $(`[data-tab="${next}"]`,tabs).focus({preventScroll:true});
    if (!visible || silent || quiet) return;
    oldPane=from;
    from.classList.add('leaving');
    const now=performance.now();
    const fading=!!(erosion.gate && preferences.light);
    if (fading) {
      erosion.began=now;
      erosion.gate.setAttribute('intercept','.5');
      from.style.filter='url(#sea-foam)';
      emitFoam(from,now);
    }
    const exit=from.animate([{opacity:1},{opacity:fading?.75:.54,offset:.48},{opacity:0}],
      {duration:fading?lifetime:275,easing:'linear',fill:'both'});
    flips.push(exit);
    exit.onfinish=()=>{if (flips.includes(exit)) clearExit();};
    let last;
    const incoming=$$('.bead',to).filter(node=>!node.closest('[hidden]'));
    for (const [i,el] of incoming.entries()) {
      last=el.animate([
        {opacity:0,transform:'translateY(14px)',filter:'blur(4px)'},
        {opacity:1,transform:'translateY(0)',filter:'blur(0px)'}
      ],{duration:485,delay:(fading?518:180)+i*105/incoming.length,
        fill:'backwards',easing:'cubic-bezier(.2,.73,.21,1)'});
      flips.push(last);
    }
    last.onfinish=()=>{
      if (!flips.includes(last)) return;
      clearExit();
      for(const animation of flips) animation.cancel();
      flips=[];
    };
  }
