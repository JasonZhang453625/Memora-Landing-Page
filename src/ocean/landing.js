  const finale=$('#download');
  let downloading=false;
  function stepScene(forward) {
    if (downloading) {if(!forward) go('recall');return;}
    if (!visible) {if(forward) go('memory');return;}
    if (active==='memory') go(forward?'recall':'surface');
    else go(forward?'download':'memory');
  }
  function markScene(scene) {
    for (const btn of $$('.depth-nav button')) {
      if (btn.dataset.go===scene) btn.setAttribute('aria-current','step');
      else btn.removeAttribute('aria-current');
    }
  }
  function switchDownload(open) {
    downloading=open;
    if (open) cancelTransition();
    demo.inert=open;
    showcase.inert=open;
    showcase.classList.toggle('visible',!open);
    finale.inert=!open;
    finale.classList.toggle('visible',open);
    if (open) {
      markScene('download');
      $('#server-download').focus({preventScroll:true});
    } else {
      if (location.hash==='#download') history.replaceState(null,'',location.pathname+location.search);
      scheduleGlass();
    }
  }
  function openGuide() {
    openSheet('guide','使用指南',`<div class="guide-steps">
      <details open><summary>怎么保存第一条记忆？</summary><p>在浏览器或其他应用里点「分享」，选择记忆海。也可以打开「记忆」，点「添加」写笔记、粘贴链接或导入文件。</p></details>
      <details><summary>怎么找回以前收藏的内容？</summary><p>在「记忆」里搜索标题、标签或关键词。只记得大概内容时，去「回忆」问一句，点回答里的引用查看对应记忆。</p></details>
      <details><summary>换手机后怎么同步？</summary><p>在两台设备上登录同一账号，在设置中开启云同步。换机前，请先确认旧设备已完成同步。</p></details>
      <details><summary>如何安装安卓版？</summary><p>下载 APK 后，在安卓手机上打开文件，按系统提示安装。若下载不畅，可使用 GitHub 备用下载。</p></details>
      </div><small>网页使用示例问答。试写的笔记和对话仅保留到刷新。</small>
      <button class="primary" data-go="download">${icon('download-icon')}获取安卓版</button>`);
  }
  async function releaseInfo() {
    if (location.protocol==='file:' || !/^https?:$/.test(location.protocol)) return;
    const primary=$('#server-download'),backup=$('#github-download');
    const meta=$('.release-meta');
    try {
      const response=await fetch(finale.dataset.releaseManifestUrl,{cache:'no-store',signal:AbortSignal.timeout(5500)});
      if (!response.ok) throw Error('manifest');
      const r=await response.json();
      if (!/^\d+\.\d+\.\d+$/.test(r.version)) throw Error('version');
      if (
        r.serverUrl?.startsWith('https://dl.memora.wang/downloads/android/releases/') ||
        r.serverUrl?.startsWith('https://api.memora.wang/downloads/android/releases/')
      ) primary.href = r.serverUrl;
      if (r.githubUrl?.startsWith('https://github.com/JasonZhang453625/memora/releases/')) backup.href=r.githubUrl;
      meta.textContent='Android · v'+r.version+(Number.isFinite(r.size)?' · '+(r.size/1048576).toFixed(1)+' MB':'');
    } catch {
      meta.textContent='Android · v'+primary.dataset.fallbackVersion+' · APK';
    }
  }
  function setupLanding() {
    markScene('surface');
    for (const el of $$('[data-install]')) el.addEventListener('click',event=>{
      if (event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
      event.preventDefault();
      go('download');
    });
    const deepLink=()=>{
      const scene=({'#download':'download','#library':'memory','#chat':'recall','#top':'surface'})[location.hash];
      if (scene) go(scene);
    };
    window.addEventListener('hashchange',deepLink);
    deepLink();
    releaseInfo();
  }
