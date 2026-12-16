  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const html = document.documentElement;
  const stage = $('#stage'), hero = $('#hero'), demo = $('#demo'), showcase = $('#showcase');
  const sheet = $('#sheet'), dock = $('#dock'), video = $('#film'), bed = $('#seabed');
  const lowMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const vertical = matchMedia('(max-aspect-ratio:9/10),(max-width:700px) and (orientation:portrait)');
  const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(x, high));
  const ease = (a,b,t) => {
    const x = clamp((t-a)/(b-a));
    return x*x*(3-2*x);
  };
  const stops={surface:0,memory:.44,recall:.72,download:1};
  const preferences={float:true,light:true,quiet:false,quotes:true};
  const panes={memory:$('#memory'),recall:$('#recall')};
  const copies={memory:$('#memory-copy'),recall:$('#recall-copy')};
  let quiet=lowMotion.matches,active='memory',visible=false;
  let rowCount=7,pageLength=1,size=1,at=0;
  let journey=null,flightFrame=0,videoReady=false,videoFailed=false;
  let lastWheel=-Infinity,blockTail=false,swipe=null;
  const frameRate=30;
  const travelRate=1.6;
  if ('scrollRestoration' in history) history.scrollRestoration='manual';

  // Keep the decoded video visible from its first frame to its last. The
  // WebPs serve as sampling textures and as a no-decoder/loading fallback.
  function installVideo() {
    const data=$('#ocean-mp4');
    function fallback() {
      videoFailed=true;
      videoReady=false;
      video.classList.remove('decoded');
      if (journey) arrive(journey.to);
      else bed.style.opacity=visible?1:0;
    }
    // A QR visit goes straight to the APK. Avoid fetching the entire movie
    // on a phone that is only here for the download.
    if (location.hash==='#download' || navigator.connection?.saveData ||
        !video.canPlayType('video/mp4; codecs="avc1.640028"')) {
      data.remove();fallback();return;
    }
    video.addEventListener('loadeddata',()=>{
      videoReady=true;
      if (!journey && visible && video.currentTime<video.duration-.05) {
        video.currentTime=video.duration-.5/frameRate;
      }
      revealVideo();
    });
    video.addEventListener('seeked',revealVideo);
    video.addEventListener('ended',()=>{
      if (journey?.down && !journey.seeking) arrive(journey.to);
    });
    video.addEventListener('error',fallback);
    try {
      if (data.dataset.src) {
        video.src=data.dataset.src;
        return;
      }
      const raw=data.textContent.trim();
      const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(raw):(()=>{
        const binary=atob(raw),copy=new Uint8Array(binary.length);
        for(let i=0;i<binary.length;i++) copy[i]=binary.charCodeAt(i);
        return copy;
      })();
      video.muted=true;
      const url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
      video.src=url;
      window.addEventListener('pagehide',e=>{if(!e.persisted)URL.revokeObjectURL(url);});
    } catch {fallback();}
    finally {data.remove();}
  }
  function revealVideo() {
    if (!videoReady || video.seeking || videoFailed) return;
    video.classList.add('decoded');
  }
  function moveScroll(p) {
    at=p;
    const y=Math.round(p*pageLength);
    if (Math.abs(scrollY-y)>.65) scrollTo(0,y);
  }
  function showAir(alpha) {
    hero.style.opacity=alpha;
    hero.classList.toggle('resting',alpha===0);
    hero.style.visibility=alpha?'visible':'hidden';
    hero.style.transform=alpha>0 && alpha<1?`translateY(${(alpha-1)*10}vh) scale(${1+(1-alpha)*.07})`:'';
    hero.inert=alpha<.98 || !!journey;
  }
  function showFloor(show) {
    visible=show;
    showcase.classList.toggle('visible',show);
    showcase.inert=!show;
    $('#rays').classList.toggle('lit',show);
    if (show) {
      landInWater();
      animateWater();
      scheduleGlass();
    } else {
      cancelTransition();
      if (sheet.open) sheet.close();
    }
  }
  function arrive(to) {
    const bottom=to!=='surface';
    cancelAnimationFrame(flightFrame);
    flightFrame=0;
    journey=null;
    stage.classList.remove('in-transit');
    markScene(to);
    video.pause();
    bed.style.opacity=bottom?1:0;
    // Only a skipped transition needs an explicit seek. A completed film
    // remains on its own final frame, without decoding or fading another layer.
    if (videoReady && ((bottom && video.currentTime<video.duration-.035) || (!bottom && video.currentTime>.001))) {
      video.classList.remove('decoded');
      video.currentTime=bottom?video.duration-.5/frameRate:0;
    }
    moveScroll(stops[to]);
    showAir(bottom?0:1);
    if (bottom) {
      changeView(to,true);
      showFloor(true);
    } else {
      showFloor(false);
      changeView('memory',true);
    }
    blockTail=performance.now()-lastWheel<170;
  }
  function startJourney(to) {
    const down=to!=='surface';
    if (journey) return;
    if (quiet || videoFailed) {arrive(to);return;}
    const trip=journey={down,to,from:at,seeking:!down,elapsed:0,lastTime:0,frame:-1};
    stage.classList.add('in-transit');
    hero.inert=showcase.inert=true;
    if (down) {
      if (video.currentTime>.001) video.currentTime=0;
      playForward(trip);
    } else {
      video.pause();
      showFloor(false);
    }
    flightFrame=requestAnimationFrame(advance);
  }
  function playForward(trip) {
    // A browser may block play() in a file or low-power WebView. Use the
    // independent seekable frames on that path, just as for reverse playback.
    video.playbackRate=travelRate;
    video.play()?.catch(()=>{
      if (journey!==trip || document.hidden) return;
      trip.seeking=true;
      trip.elapsed=video.currentTime;
      trip.lastTime=0;
    });
  }
  function advance(time) {
    const trip=journey;
    if (!trip) return;
    if (document.hidden) {trip.lastTime=0;flightFrame=0;return;}
    // Leave a usable page even if the media server stops sending frames.
    if (trip.sample!==video.currentTime || !trip.progressAt) {
      trip.sample=video.currentTime;
      trip.progressAt=time;
    } else if (time-trip.progressAt>2600) {
      arrive(trip.to);
      return;
    }
    const duration=video.duration;
    if (videoReady && Number.isFinite(duration) && duration>0) {
      if (trip.seeking) {
        if (trip.lastTime) trip.elapsed+=travelRate*clamp((time-trip.lastTime)*.001,0,.10);
        trip.lastTime=time;
        const end=Math.round(duration*frameRate)-1;
        const n=clamp(Math.floor(trip.elapsed*frameRate),0,end);
        const wanted=trip.down?n:end-n;
        if (!video.seeking && wanted!==trip.frame) {
          trip.frame=wanted;
          video.currentTime=wanted===0?0:(wanted+.25)/frameRate;
        }
        if (trip.elapsed>=duration && trip.frame===(trip.down?end:0) && !video.seeking) {
          arrive(trip.to);
          return;
        }
      }
      const progress=clamp(video.currentTime/duration);
      showAir(1-ease(.006,.165,progress));
      moveScroll(trip.down?stops.memory*progress:trip.from*progress);
    }
    flightFrame=requestAnimationFrame(advance);
  }
  function go(place) {
    if (sheet.open) sheet.close();
    if (journey) return;
    if (place==='download') {
      if (!visible) arrive('recall');
      switchDownload(true);
      moveScroll(1);
      return;
    }
    if (downloading) switchDownload(false);
    markScene(place);
    if (place==='surface') {
      if (visible) startJourney('surface');
    } else if (!visible) startJourney(place);
    else {
      moveScroll(stops[place]);
      changeView(place);
    }
  }
  function applyPreferences() {
    quiet=lowMotion.matches||preferences.quiet;
    html.classList.toggle('quiet',quiet);
    html.classList.toggle('still',!preferences.float||quiet);
    html.classList.toggle('no-light',!preferences.light||quiet);
    resetGlassMotion();
    if (quiet) {
      if (journey) arrive(journey.to);
      cancelTransition();
      moveDock(true);
    }
    animateWater();
  }
  function onScroll() {
    if (journey || sheet.open || chatMenu.open) return;
    // A shorter viewport can clamp scrollY before the resize pass has
    // measured the new travel distance. Keep the selected view in place.
    if (Math.abs($('#voyage').offsetHeight-innerHeight-pageLength)>1) return;
    const p=clamp(scrollY/pageLength);
    if (!visible) {
      if (scrollY>0) startJourney('memory');
      return;
    }
    if (downloading) {
      if (p<.89) go('recall');
      return;
    }
    if (p<stops.memory-2/pageLength) {
      if (active==='recall') go('memory');
      else startJourney('surface');
      return;
    }
    at=p;
    if (p>.87 && active==='recall') go('download');
    else if (p>.58 && active==='memory') go('recall');
    else if (p<.55 && active==='recall') go('memory');
  }
  function initialDirection(delta) {
    if (!visible && delta>0) return 'memory';
    if (visible && active==='memory' && at<=stops.memory+.003 && delta<0) return 'surface';
    return '';
  }
  function cameraListeners() {
    // One wheel gesture advances one scene. Keep nested text scrollable.
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('wheel',e=>{
      if (sheet.open || chatMenu.open || e.ctrlKey || e.metaKey || !e.deltaY || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
      const now=performance.now();
      if (now-lastWheel>170) blockTail=false;
      lastWheel=now;
      if (journey || blockTail) {if(e.cancelable)e.preventDefault();return;}
      const excerpt=e.target.closest?.('.excerpt,.answer-text');
      if (excerpt && excerpt.scrollHeight>excerpt.clientHeight) return;
      const place=initialDirection(e.deltaY);
      if (e.cancelable) e.preventDefault();
      if (place) return startJourney(place);
      if (visible) {
        blockTail=true;
        stepScene(e.deltaY>0);
      }
    },{passive:false});
    window.addEventListener('touchstart',e=>{
      const first=e.touches[0];
      const inner=e.target.closest?.('.excerpt,.answer-text');
      swipe=e.touches.length===1 && !sheet.open && !chatMenu.open && !(inner && inner.scrollHeight>inner.clientHeight) ?
        {x:first.clientX,y:first.clientY,consumed:!!journey}:null;
    },{passive:true});
    window.addEventListener('touchmove',e=>{
      if (!swipe || e.touches.length!==1 || sheet.open || chatMenu.open) return;
      if (swipe.consumed || journey) {
        swipe.consumed=true;
        if (e.cancelable) e.preventDefault();
        return;
      }
      const dx=swipe.x-e.touches[0].clientX,dy=swipe.y-e.touches[0].clientY;
      if (Math.abs(dy)<9 || Math.abs(dx)>=Math.abs(dy)) return;
      if (e.cancelable) e.preventDefault();
      if (Math.abs(dy)<24) return;
      swipe.consumed=true;
      stepScene(dy>0);
    },{passive:false});
    for (const type of ['touchend','touchcancel']) window.addEventListener(type,()=>{swipe=null;},{passive:true});
    window.addEventListener('keydown',e=>{
      if (e.defaultPrevented || sheet.open || chatMenu.open || e.target.matches('input,textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key===' ' && e.target.closest('button,a')) return;
      if (!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' ','Escape'].includes(e.key)) return;
      e.preventDefault();
      if (journey) {
        if (e.key==='Escape') arrive(journey.down?'surface':'memory');
        return;
      }
      if (e.repeat) return;
      if (e.key==='Home'||e.key==='Escape') go('surface');
      else if (e.key==='End') go('download');
      else if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
        if (!visible) return;
        const name=e.key==='ArrowLeft'?'recall':'memory';
        go(name);
        if (dock.contains(document.activeElement)) $(`[data-tab=${name}]`,dock).focus({preventScroll:true});
      } else stepScene(!(e.key==='PageUp'||e.key==='ArrowUp'||e.shiftKey));
    });
    let layoutFrame=0;
    window.addEventListener('resize',()=>{
      cancelAnimationFrame(layoutFrame);
      layoutFrame=requestAnimationFrame(()=>{
        measure();
        if (!sheet.open) moveScroll(at);
        if (chatMenu.open) placeMenu();
      });
    });
    window.addEventListener('pageshow',e=>{
      measure();
      if (!e.persisted && !journey && !visible) moveScroll(0);
    });
    lowMotion.addEventListener('change',applyPreferences);
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden) {
        if (journey) {
          video.pause();
          journey.lastTime=journey.progressAt=0;
          cancelAnimationFrame(flightFrame);
          flightFrame=0;
        }
        return;
      }
      if (journey) {
        if (journey.down && !journey.seeking) playForward(journey);
        if (!flightFrame) flightFrame=requestAnimationFrame(advance);
      }
      animateWater();
    });
  }

  function measure() {
    const width = stage.clientWidth, height = stage.clientHeight;
    const portrait = vertical.matches;
    const available = height * (portrait ? .75 : .83);
    const w = width * (portrait ? .872 : width < height * 1.12 ? .397 : .344);
    const count = portrait
      ? (height < 570 ? 3 : height < 675 ? 4 : height < 785 ? 5 : height < 900 ? 6 : 7)
      : (height < 375 ? 3 : height < 475 ? 4 : height < 590 ? 5 : height < 680 ? 6 : 7);
    const h = 730 - (7-count)*70;
    size = Math.min(available / h, w / 360, 1.95);
    demo.style.setProperty('--scale',size);
    demo.style.setProperty('--h',h+'px');
    demo.classList.toggle('compact',count <= 6);
    demo.classList.toggle('small',count <= 4);
    demo.classList.toggle('tiny',count === 3);
    if (rowCount !== count) {
      rowCount = count;
      drawLibrary();
    }
    pageLength = Math.max(1,$('#voyage').offsetHeight - window.innerHeight);
    resizeWater(width,height);
    scheduleGlass();
  }
  function setDrift(node,i) {
    node.style.setProperty('--phase',`${-((i*5.9)%9.7)}s`);
    node.style.setProperty('--period',`${7.2+((i*3.44)%4.3)}s`);
    node.style.setProperty('--dx',`${(i%2?-1:1)*(1.3+i%4*.61)}px`);
  }
  function listen() {
    cameraListeners();
    let hoverTime = 0;
    stage.addEventListener('pointermove',e=>{
      if (quiet || !visible || e.pointerType !== 'mouse' || !preferences.float || e.buttons) return;
      const clock = performance.now();
      if (clock - hoverTime < 45) return;
      hoverTime = clock;
      const rx = clamp((e.clientX-innerWidth*.28)/(innerWidth*.5),-1,1);
      const ry = e.clientY/innerHeight-.5;
      demo.style.setProperty('--floatX',`${rx*-2.8}deg`);
      demo.style.setProperty('--floatY',`${ry*3.4}deg`);
    });
    stage.addEventListener('pointerleave',()=>{
      if (chatMenu.open) return;
      demo.style.setProperty('--floatX','0deg');
      demo.style.setProperty('--floatY','0deg');
    });
    stage.addEventListener('pointerdown',e=>{
      const bead = e.target.closest('.record');
      if (!bead) return;
      const r=bead.getBoundingClientRect();
      bead.style.setProperty('--px',`${(e.clientX-r.left)/r.width*100}%`);
      bead.style.setProperty('--py',`${(e.clientY-r.top)/r.height*100}%`);
    });
  }
