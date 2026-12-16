  // One WebGL context runs the same fragment shader as GlassSurface. Each
  // control owns just a small transparent bitmap and a native HTML hit target.
  const WHITE=[1,1,1], INK=[16/255,39/255,63/255], BLUE=[0,174/255,239/255];
  const MIST=[244/255,248/255,251/255], BLACK=[0,0,0];
  const cover=$('#surface');
  const mix=(a,b,k)=>a+(b-a)*k;
  const registry=new Map();
  let graphics;
  function createRenderer() {
    const buffer=document.createElement('canvas');
    buffer.width=1024;
    buffer.height=350;
    const gl=buffer.getContext('webgl2',{alpha:true,depth:false,stencil:false,
      antialias:false,premultipliedAlpha:true,powerPreference:'low-power'});
    if (!gl) return null;
    const program=gl.createProgram();
    function compile(type,source) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,`#version 300 es
      void main(){
        vec2 xy = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
        gl_Position = vec4(xy*2.0-1.0,0.0,1.0);
      }`);
    compile(gl.FRAGMENT_SHADER,$('#glass-shader').textContent.trim());
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      console.warn('Glass surface unavailable',gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    gl.disable(gl.DITHER);
    const uniforms={};
    for (let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++) {
      const {name}=gl.getActiveUniform(program,i);
      uniforms[name]=gl.getUniformLocation(program,name);
    }
    const textures=new Map();
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    function bind(source) {
      const previous=textures.get(source);
      const tex=previous||gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      if (!previous) {
        textures.set(source,tex);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      }
      if (!previous || source===navSnapshot) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      }
    }
    buffer.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      graphics=null;
      scheduleGlass();
    });
    buffer.addEventListener('webglcontextrestored',()=>{
      graphics=undefined;
      scheduleGlass();
    });
    return (ctx,source,props)=>{
      const {width:w,height:h}=ctx.canvas;
      if (w>buffer.width || h>buffer.height || gl.isContextLost()) return false;
      bind(source);
      gl.viewport(0,0,w,h);
      gl.uniform2f(uniforms.uPixels,w,h);
      for (const name in props) {
        const v=props[name], u=uniforms[name];
        if (typeof v==='number') gl.uniform1f(u,v);
        else if (v.length===2) gl.uniform2fv(u,v);
        else gl.uniform4fv(u,v);
      }
      gl.drawArrays(gl.TRIANGLES,0,3);
      ctx.globalCompositeOperation='copy';
      ctx.drawImage(buffer,0,buffer.height-h,w,h,0,0,w,h);
      return true;
    };
  }

  // Mirrors the light theme's GlassOptics factories. Distances in each
  // profile are expressed in the app's 120-unit reference coordinate space.
  function opticalProfile(kind,p) {
    const tinted=['ink','blue','selected'].includes(kind);
    const profile={
      uColor:[...WHITE,.24],uSurface:[...MIST,tinted?0:1],
      uOptics:[mix(54,60,p),mix(37,35,p),.12,1.25],
      uLighting:[.55,0,0,.08],uShadow:[.09*mix(.55,1,p),34*mix(.6,1,p),16*mix(.5,1,p),1],
      uOutline:[85/255,118/255,148/255,.13],outline:.75,
      uExtra:[0,1.6,.66,1.17],uCenterFrost:[1.55,.40]
    };
    if (tinted) {
      const color=kind==='ink'?INK:kind==='blue'?BLUE:WHITE;
      profile.uColor=[...color,1];
      profile.uOptics=[mix(54,60,p),0,0,.20];
      profile.uLighting=[.56,0,0,.08];
      profile.uOutline=[...BLACK,0];
      profile.uCenterFrost=[.66,1];
      profile.outline=0;
    } else if (kind==='input' || kind==='search') {
      const field=kind==='search', blur=field?3.5:4;
      profile.uColor=[...WHITE,.74];
      profile.uOptics=[50.4,36,field?.08:0,1.6];
      profile.uLighting=[.42,.075,.025,.02];
      profile.uShadow=[.09,field?24:44,field?7:16,1];
      profile.uOutline=[...BLACK,.13];profile.outline=.85;
      profile.uExtra=[0,1.6,blur,1];
      profile.uCenterFrost=[blur,.74];
    } else if (kind==='dock') {
      profile.uColor=[...WHITE,.60];
      profile.uOptics=[54,44,0,1.45];
      profile.uLighting=[.62,.18,.06,.06];
      profile.uShadow=[0,0,0,1];
      profile.uOutline=[...BLACK,.10];profile.outline=.85;
      profile.uExtra=[0,1.6,2.6,1.25];
      profile.uCenterFrost=[2.6,.60];
    } else if (kind==='lens') {
      profile.uColor=[...WHITE,.02*p];
      profile.uSurface=[243/255,246/255,249/255,1];
      profile.uOptics=[mix(38,60,p),30*p,0,1];
      profile.uLighting=[mix(.56,.78,p),mix(.16,.30,p),mix(.06,.11,p),mix(.05,.10,p)];
      profile.uShadow=[.13*mix(.55,1,p),32*mix(.65,1,p),16*mix(.45,1,p),0];
      profile.uOutline=[...BLACK,mix(.10,.09,p)];profile.outline=.8;
      profile.uExtra=[.135*p,1.45,.72*p,mix(.80,1.05,p)];
      profile.uCenterFrost=[.72*p,.02*p];
    } else if (kind==='filter') {
      // Inactive source chips use the app's soft neutral fill. Lighten the
      // water directly behind each chip since there is no opaque scaffold.
      profile.uColor=[...MIST,.45];profile.uCenterFrost=[1.5,.62];
      profile.uOptics=[38,13,.04,1.02];profile.uLighting=[.16,0,0,0];
      profile.uShadow=[.025,22,9,1];
      profile.uOutline=[...BLACK,.06];
    } else if (kind==='inline') {
      // A citation or sheet button sits over an already frosted parent.
      profile.uSurface=[...MIST,2];profile.uShadow=[.04,18,6,1];
    }
    return profile;
  }
  function makeBitmap(node,padding) {
    const canvas=document.createElement('canvas');
    canvas.className='material';
    canvas.setAttribute('aria-hidden','true');
    canvas.style.setProperty('--margin',padding+'px');
    node.prepend(canvas);
    return canvas.getContext('2d');
  }
  function sizeBitmap(context,width,height) {
    const scale=Math.min(2.5,Math.max(2,devicePixelRatio),1024/width,350/height);
    const w=Math.round(width*scale),h=Math.round(height*scale);
    if (context.canvas.width!==w) context.canvas.width=w;
    if (context.canvas.height!==h) context.canvas.height=h;
  }
  function geometry(entry) {
    const {el,pad,points}=entry;
    const w=el.offsetWidth,h=el.offsetHeight;
    if (!w || !h) return;
    const [o,a,b]=points.map(node=>node.getBoundingClientRect());
    const ax=(a.x-o.x)/w,ay=(a.y-o.y)/w,bx=(b.x-o.x)/h,by=(b.y-o.y)/h;
    const source=entry.hero?cover:bed;
    if (!source.naturalWidth) return;
    const vw=stage.clientWidth,vh=stage.clientHeight;
    const scale=Math.max(vw/source.naturalWidth,vh/source.naturalHeight);
    const sw=source.naturalWidth*scale,sh=source.naturalHeight*scale;
    return {w,h,source,left:o.x,top:o.y,
      uSceneMap:[o.x-pad*(ax+bx)+(sw-vw)/2,o.y-pad*(ay+by)+(sh-vh)/2,sw,sh],
      uSceneAxis:[ax,ay,bx,by]};
  }
  function renderSurface(entry) {
    const {ctx,box,el,pad,motion:m}=entry;
    if (!box) return;
    const {w,h,source,uSceneMap,uSceneAxis}=box;
    const kind=entry.kind==='filter' && el.getAttribute('aria-pressed')==='true' ? 'selected' : entry.kind;
    const profile=opticalProfile(kind,clamp(m.press.x));
    const {outline,...uniforms}=profile;
    const unit=h/120, radius=h/2;
    const pull=kind==='search'?Math.min(58*clamp(m.drop.x,0,1.06),Math.max(0,w-110)):0;
    const bridge=h*.34*ease(0,.15,m.drop.x)*(1-ease(.78,1,m.drop.x));
    const dip=Math.sqrt(radius*radius+pull*pull*.25)-radius;
    const dx=m.x.x, dy=m.y.x;
    const scale=clamp(m.scale.x,.85,1.15);
    const gx=h*.08*m.hoverX.x+(scale-1)*radius;
    const gy=h*.08*m.hoverY.x+(scale-1)*radius;
    const cap=Math.max(w,h)<=72?.18:.11;
    const strain=(v,l)=>clamp(Math.abs(v.x)*.5/Math.max(l,24)+Math.abs(v.v)*6e-5,0,cap);
    const sx=1+strain(m.x,w),sy=1+strain(m.y,h);
    const hx=(w/2+gx-pull*.5)*sx/Math.sqrt(sy);
    const hy=(radius+gy)*sy/Math.sqrt(sx);
    entry.shape={hx,hy,dx,dy};
    const surface={
      ...uniforms,uSize:[w+2*pad,h+2*pad],uCenter:[pad+w/2+dx-pull*.5,pad+h/2+dy],
      uHalf:[hx,hy],uUnit:unit,uRadius:Math.min(hx,hy),
      uDrop:pull>.1?[w/2-radius+pull/2,0,radius,m.hasText?bridge:Math.min(bridge,4*dip)]:[0,0,0,0],
      uGlow:[m.lightX/unit,m.lightY/unit,Math.max(12,m.reach.x)/unit,clamp(m.glow.x,0,10)],
      uLight:[m.lightX/unit,m.lightY/unit,m.lightRadius/unit,.30*clamp(m.light.x)],
      uLightDir:[m.lx,m.ly,m.lean,outline],uSceneMap,uSceneAxis
    };
    sizeBitmap(ctx,...surface.uSize);
    if (!(graphics && graphics(ctx,source,surface))) paintFallback(ctx,source,surface);
    if (entry.face) entry.face.style.transform=`translate(${dx}px,${dy}px) scale(${scale})`;
    if (kind==='search') {
      const t=clamp((m.drop.x-.35)/.55);
      el.style.setProperty('--apart',pull+'px');
      const cross=$('#clear');
      cross.style.opacity=t;
      cross.style.transform=`scale(${.45+.55*t})`;
      cross.hidden=!m.hasText && t<.01;
      cross.disabled=!m.hasText;
    }
    el.classList.add('painted');
  }

  // Canvas fallback keeps the same silhouette and spring state if WebGL is
  // unavailable, e.g. after a GPU reset or on a restricted mobile WebView.
  function paintFallback(ctx,source,u) {
    const [w,h]=u.uSize,[x,y]=u.uCenter,[a,b]=u.uHalf,[dx,dy,r]=u.uDrop;
    const [ox,oy,sw,sh]=u.uSceneMap,[xx,xy,yx,yy]=u.uSceneAxis;
    const tinted=u.uSurface[3]<.5;
    const rgb=u.uColor.slice(0,3).map(v=>Math.round(v*255)).join(',');
    ctx.save();
    ctx.globalCompositeOperation='source-over';
    ctx.setTransform(ctx.canvas.width/w,0,0,ctx.canvas.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.beginPath();
    ctx.roundRect(x-a,y-b,2*a,2*b,Math.min(a,b));
    if (r>0) {ctx.moveTo(x+dx+r,y+dy);ctx.arc(x+dx,y+dy,r,0,2*Math.PI);}
    ctx.shadowColor='rgba(0,33,60,.17)';ctx.shadowBlur=14;ctx.shadowOffsetY=6;
    ctx.fillStyle=`rgba(${rgb},.45)`;ctx.fill();
    ctx.shadowColor='transparent';
    ctx.clip();
    if (!tinted) {
      ctx.filter=`blur(${u.uCenterFrost[0]*2}px)`;
      const xs=source.naturalWidth/sw,ys=source.naturalHeight/sh;
      ctx.drawImage(source,ox*xs,oy*ys,(w*xx+h*yx)*xs,(h*yy+w*xy)*ys,0,0,w,h);
      ctx.filter='none';
    }
    ctx.fillStyle=`rgba(${rgb},${u.uCenterFrost[1]})`;ctx.fill();
    const g=ctx.createLinearGradient(0,y-b,0,y+b);
    for(const [p,c] of [[0,'#ffffff9c'],[.07,'#ffffff3d'],[.24,'#ffffff00'],[.78,'#00182a00'],[.96,'#0a28482b'],[1,'#ffffff91']]) g.addColorStop(p,c);
    ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#ffffff8a';ctx.lineWidth=2;ctx.stroke();
    if (u.uGlow[3]+u.uLight[3]>.001) {
      const cx=x+u.uLight[0]*u.uUnit, cy=y+u.uLight[1]*u.uUnit;
      const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,u.uGlow[2]*u.uUnit);
      glow.addColorStop(0,`rgba(255,255,255,${clamp(u.uLight[3]+.11*u.uGlow[3])})`);
      glow.addColorStop(1,'#ffffff00');
      ctx.fillStyle=glow;ctx.fill();
    }
    ctx.restore();
  }
  // The traveling lens magnifies BOTH the current dock texture and its labels.
  // At rest only the original DOM labels are displayed.
  const navSnapshot=document.createElement('canvas');
  const navCtx=navSnapshot.getContext('2d');
  const lensBitmap=makeBitmap(lens,18);
  navSnapshot.width=800;
  navSnapshot.height=208;
  const shapeCache=new Map();
  function drawTabIcon(id,x,y) {
    if (!shapeCache.has(id)) {
      const paths=[...document.getElementById(id).children].map(node=>{
        const n=a=>Number(node.getAttribute(a));
        const p=new Path2D(node.getAttribute('d')||'');
        if (node.localName==='circle') p.arc(n('cx'),n('cy'),n('r'),0,2*Math.PI);
        if (node.localName==='rect') p.roundRect(n('x'),n('y'),n('width'),n('height'),n('rx'));
        return {p,fill:node.getAttribute('fill')==='currentColor',stroke:node.getAttribute('stroke')!=='none'};
      });
      shapeCache.set(id,paths);
    }
    navCtx.save();
    navCtx.translate(x-11,y-11);
    navCtx.scale(22/24,22/24);
    navCtx.lineWidth=2;
    navCtx.lineCap=navCtx.lineJoin='round';
    for (const {p,fill,stroke} of shapeCache.get(id)) {
      if (fill) navCtx.fill(p);
      if (stroke) navCtx.stroke(p);
    }
    navCtx.restore();
  }
  function renderDockLens(x,y,w,h,p) {
    const well=registry.get($('.well',dock));
    if (!graphics || !well?.box || p<.01) {
      lens.classList.remove('painted');
      return;
    }
    const i=tabTarget(),g=navCtx;
    g.setTransform(2,0,0,2,40,40);
    g.clearRect(-20,-20,400,104);
    g.drawImage(well.ctx.canvas,0,0,360,64);
    const opacity=Number(pill.style.opacity);
    if (opacity>.001) {
      g.fillStyle=`rgba(255,255,255,${opacity})`;
      g.beginPath();g.roundRect(5+i*slot,5,slot,54,27);g.fill();
    }
    g.fillStyle=g.strokeStyle='#1b2027';
    g.textAlign='center';
    g.textBaseline='middle';
    ['chat','book','gear'].forEach((id,index)=>{
      const cx=center(index);
      const chosen=i===index;
      drawTabIcon(id+(chosen&&id!=='gear'?'-fill':''),cx,24.2);
      g.font=`${chosen?700:600} 11.5px "Memora Sans","PingFang SC","Microsoft YaHei",sans-serif`;
      g.fillText(tabs.children[index].textContent.trim(),cx,44.6);
    });
    const {outline,...profile}=opticalProfile('lens',p);
    const params={...profile,uSize:[w+36,h+36],uCenter:[w/2+18,h/2+18],uHalf:[w/2,h/2],
      uUnit:54/120,uRadius:h/2,uDrop:[0,0,0,0],uGlow:[0,0,0,0],uLight:[0,0,0,0],
      uLightDir:[.7,-.7,0,outline],uSceneMap:[x+2,y+2,400,104],uSceneAxis:[1,0,0,1]};
    sizeBitmap(lensBitmap,...params.uSize);
    lens.classList.toggle('painted',graphics(lensBitmap,navSnapshot,params));
  }
