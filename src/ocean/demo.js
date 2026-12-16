  // A small, local, illustrative collection. No account or model calls.
  const memories=[
    {id:'coast',src:'web',title:'沿着海岸，去看白色灯塔',age:'8 分钟前',image:0,folder:'旅行',tags:'海边 散步',
     text:'顺着旧港口往北走，经过一片矮矮的草坡，就能看见那座红顶白塔。想留半天给这段小路，慢慢走到灯亮起来。'},
    {id:'shoot',src:'local',icon:'note',title:'海边拍摄清单',age:'1 小时前',folder:'摄影',tags:'笔记 光影 拍照',
     text:'清晨，拍逆光下飞溅的浪花。\n午后，拍浅水里游动的光纹。\n日落前，等一艘帆船驶进画面。'},
    {id:'film',src:'x',title:'用一卷胶片，记录整个夏天',age:'3 小时前',folder:'摄影',tags:'胶片 相机',
     text:'把这卷胶片留给夏天。一天最多一张，不着急拍完。贝壳、窗台上的光，还有码头告别时的背影。'},
    {id:'camera',src:'wechat',title:'去旅行，只带一台相机',age:'昨天',image:1,folder:'摄影',tags:'微信 拍照 镜头',
     text:'这次只带一台胶片相机和一支 35mm 定焦镜头。把变焦交给脚步，把多出来的时间留给散步。'},
    {id:'guide',src:'local',icon:'pdf',title:'小岛漫游手册.pdf',age:'2 天前',folder:'旅行',tags:'海边 文件 灯塔 码头',
     text:'从旧港口出发，沿着北边的步道去灯塔。傍晚回到码头，等日落和归航的帆船。记得带好水和备用胶卷。'},
    {id:'sun',src:'web',title:'把日落装进取景框',age:'3 天前',image:2,folder:'摄影',tags:'夕阳 剪影 帆船',
     text:'落日离海面还有一小段距离时，留意远处经过的船。让船帆与夕阳重叠，剪影就成了画面里最安静的部分。'},
    {id:'sketch',src:'local',icon:'note',title:'手绘练习 · 浪花的形状',age:'5 天前',image:3,folder:'灵感',tags:'海边 笔记 速写',
     text:'在纸上只画海浪的暗面，白色留给浪花。用同一种蓝，试着画出早上和傍晚的海。'}
  ];
  const examples=[
    {q:'我想在海边拍什么来着？',refs:['shoot','sun'],
      lines:[['','你想拍下海边一天里的三种光。',0],
             ['清晨','逆光里飞溅的浪花。'],
             ['午后','浅水里游动的光纹。'],
             ['日落','帆船驶过夕阳的剪影。',1]]},
    {q:'那座白色灯塔怎么走？',refs:['coast','guide'],
      lines:[['','从旧港口出发。',0],
             ['去程','沿北边的海岸步道走，过了草坡就是红顶白塔。',0],
             ['回程','傍晚回到码头，正好等帆船归航。',1]]},
    {q:'这趟旅行准备带哪些摄影器材？',refs:['camera','film'],
      lines:[['','你打算轻装出发。',0],
             ['相机','一台胶片相机，配一支 35mm 定焦镜头。',0],
             ['胶卷','用一卷胶片记录这个夏天，每天最多拍一张。',1]]}
  ];
  const sourceNames={web:'Web',x:'X',wechat:'微信',note:'笔记',pdf:'文件'};
  const library=$('#library'), search=$('#search'), body=$('#sheet-body');
  let filter='all', folder='', currentQuestion=examples[0], pending=null, customId=0;
  let announcement;
  function notify(text) {
    const status=$('#status');
    status.textContent=text;
    status.classList.add('visible');
    clearTimeout(announcement);
    announcement=setTimeout(()=>status.classList.remove('visible'),1800);
  }
  function icon(name) {
    return `<svg aria-hidden="true"><use href="#${name}"></use></svg>`;
  }
  function escapeText(text) {
    const span=document.createElement('span');
    span.textContent=text;
    return span.innerHTML;
  }
  const byId=id=>memories.find(item=>item.id===id);
  function sourceIcon(item) {
    return `<span class="source ${item.src}">${icon(item.icon||item.src)}</span>`;
  }
  function drawLibrary() {
    const q=search.value.trim().toLocaleLowerCase();
    syncDroplet();
    const found=memories.filter(m=>
      (!folder || m.folder===folder) && (filter==='all' || m.src===filter) &&
      [m.title,m.tags,m.text,m.folder,sourceNames[m.icon||m.src]].join(' ').toLocaleLowerCase().includes(q)
    );
    for (const option of $$('[data-filter]')) {
      option.setAttribute('aria-pressed',String(option.dataset.filter===filter && !folder));
    }
    const folders=$('[data-act=folders]');
    folders.setAttribute('aria-label',folder?`文件夹，已选择${folder}`:'文件夹');
    folders.style.setProperty('--tint',folder?'#fff':'');
    library.innerHTML=found.slice(0,rowCount).map(m=>
      `<button class="glass bead record" data-open="${m.id}">
        ${sourceIcon(m)}<span class="title-block"><b>${escapeText(m.title)}</b><small>${m.age}</small></span>
        ${m.image===undefined?'':`<span class="thumb photo-${m.image}" aria-hidden="true"></span>`}
      </button>`
    ).join('') || `<div class="glass bead empty-results">没有找到相关记忆<button data-act="reset">显示全部记忆</button></div>`;
    $$('.bead',library).forEach((el,i)=>setDrift(el,i+9));
    scheduleGlass();
  }
  function chooseFilter(src='all',group='') {
    filter=src;
    folder=group;
    search.value='';
    drawLibrary();
    if (!quiet) $$('.record',library).forEach((node,i)=>node.animate(
      [{opacity:.12,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
      {duration:270,delay:32*i,easing:'cubic-bezier(.17,.77,.23,1)',fill:'backwards'}
    ));
  }
  function setPending(example) {
    pending=example;
    conversation.draft=example;
    $('#ask .ask-copy').textContent=example?.q||'问问 Memora';
    $('#ask').classList.toggle('filled',!!example);
    $('#ask').setAttribute('aria-label',example ? example.q+'，更换示例问题' : '问问 Memora，选择示例问题');
    $('[data-act=send]').setAttribute('aria-label',example?'发送所选问题':'选择要发送的示例问题');
  }
  function drawAnswer(example,animate=false) {
    currentQuestion=example;
    setPending(conversation.draft);
    $('#thread').hidden=!example;
    $('#chat-empty').hidden=!!example;
    if (!example) {
      $('#answer').replaceChildren();
      $('#question').textContent='';
      scheduleGlass();
      return;
    }
    $('#question').textContent=example.q;
    $('#calls').textContent=example.refs.length+' 次调用';
    const refs=example.refs.map(byId);
    const text=example.lines.map(([label,sentence,cite])=>{
      const marker=cite===undefined||!preferences.quotes ? '' :
        `<button class="cite" data-open="${refs[cite].id}" aria-label="查看来源 ${cite+1}">[${cite+1}]</button>`;
      return `<p${example.excerpt?' class="excerpt"':''}>${label?`<b>${label}</b>　`:''}${escapeText(sentence)}${marker}</p>`;
    }).join('');
    $('#answer').innerHTML = '<div class="answer-text">'+text+'</div>' + (preferences.quotes ?
      `<footer>${refs.map(m=>`<button class="source-chip ${m.src}" data-open="${m.id}">${icon(m.icon||m.src)}<span>${escapeText(m.title)}</span></button>`).join('')}</footer>` : '');
    if (animate && !quiet) {
      $$('.bead',$('#thread')).forEach((el,i)=>{
        el.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
          {duration:410,delay:i*110,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
      });
    }
    scheduleGlass();
  }
  function excerptFor(item) {
    const name=[...item.title].slice(0,14).join('');
    return {q:`回顾一下「${name}」`,refs:[item.id],excerpt:true,lines:[['',item.text,0]]};
  }
  function openSheet(name,title,content) {
    $('#sheet-name').textContent=title;
    body.innerHTML=content;
    sheet.dataset.name=name;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop=0;
    scheduleGlass();
    moveDock();
  }
  const choice=(props,label,left='',tag='')=>
    `<button class="choice" ${props}>${left}<span>${escapeText(label)}</span>${tag?`<small>${escapeText(tag)}</small>`:''}${icon('next')}</button>`;
  const setting=(key,title)=>`<label class="option">${title}<input type="checkbox" data-setting="${key}" ${preferences[key]?'checked':''}></label>`;
  const recordOption=(m,attr='open')=>choice(`data-${attr}="${m.id}"`,m.title,sourceIcon(m));
  function detail(id) {
    const data=byId(id);
    openSheet('detail',data.title,`
      <small>${sourceNames[data.icon||data.src]}　·　${data.folder}　·　${data.age}</small>
      ${data.image===undefined?'':`<div class="print"><span class="thumb photo-${data.image}"></span></div>`}
      <p>${escapeText(data.text)}</p>
      <button class="primary" data-review="${id}">${icon('chat')}在回忆中查看</button>`);
  }
  function showPanel(name) {
    switch(name) {
      case 'settings':
        openSheet(name,'演示设置',
          setting('float','组件漂浮')+setting('light','光晕与气泡')+setting('quotes','显示引用和来源')+
          (lowMotion.matches?'<small>已跟随系统减少动态效果</small>':setting('quiet','减少动态效果'))+
          choice('data-go="surface"','回到海面',icon('up'))+
          '<small>这里的示例和新笔记只在本页展示。刷新页面即可还原。</small>');
        break;
      case 'guide':
        openGuide();break;
      case 'about':
        openSheet(name,'记忆海 Memora',`<p>把网页、文件和笔记放在一起。需要时，问问 Memora。</p>
          <small>互动演示使用示例数据，不会读取你的资料。</small>
          <a class="primary" href="https://api.memora.wang/downloads/android/latest.apk">${icon('download-icon')}下载安卓版</a>`);
        break;
      case 'folders':
        openSheet(name,'文件夹',choice('data-group=""','全部记忆',icon('grid'),String(memories.length))+
          [...new Set(memories.map(m=>m.folder))].map(g=>choice(`data-group="${g}"`,g,icon('folder'),String(memories.filter(m=>m.folder===g).length))).join(''));
        break;
      case 'add':
        openSheet(name,'添加记忆',`<form id="new-note"><textarea name="thought" aria-label="笔记" placeholder="写下此刻的想法…" rows="4" maxlength="480" required></textarea>
          <small>演示笔记仅保留到本页刷新。</small><button class="primary" type="submit">保存记忆</button></form>`);
        $('textarea',body).focus({preventScroll:true});
        break;
      case 'send':
        if (pending) { sendExample(pending); break; }
      case 'sources':
      case 'ask':
      case 'history':
      case 'tune':
      case 'attach':
        openGlassMenu(name);
        break;
      case 'reset':
        chooseFilter();
        break;
      case 'dismiss':
        sheet.close();
        break;
    }
  }
  sheet.addEventListener('close',()=>moveDock());
  sheet.addEventListener('click',e=>{
    if (e.target!==sheet) return;
    const r=sheet.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) sheet.close();
  });
  sheet.addEventListener('change',e=>{
    const key=e.target.dataset.setting;
    if (!key) return;
    preferences[key]=e.target.checked;
    if (key==='quotes') drawAnswer(currentQuestion);
    else applyPreferences();
  });
  sheet.addEventListener('submit',e=>{
    e.preventDefault();
    const field=$('textarea',body), text=field.value.trim();
    if (!text) {
      field.value='';
      field.reportValidity();
      return;
    }
    const first=text.split('\n')[0].trim();
    memories.unshift({id:'mine'+(++customId),src:'local',icon:'note',title:[...first].slice(0,32).join(''),text,age:'刚刚',folder:'随手记',tags:'笔记'});
    sheet.close();
    chooseFilter();
    notify('已添加到演示记忆');
  });
  search.addEventListener('input',drawLibrary);
  search.addEventListener('keydown',e=>{
    if (e.key==='Enter' && !e.isComposing) search.blur();
  });
  $('.find').addEventListener('click',e=>{
    if (!e.target.closest('button')) search.focus({preventScroll:true});
  });
  $('#clear').addEventListener('click',()=>{
    search.value='';
    search.focus({preventScroll:true});
    drawLibrary();
  });
  document.addEventListener('click',event=>{
    const el=event.target.closest('button');
    if (!el) return;
    const d=el.dataset;
    if (d.go) go(d.go);
    else if (d.filter) chooseFilter(d.filter);
    else if (d.act) showPanel(d.act);
    else if (d.open) detail(d.open);
    else if ('group' in d) {
      sheet.close();
      chooseFilter('all',d.group);
      if (d.group) notify(`文件夹 · ${d.group}`);
    } else if (d.review) {
      sheet.close();
      sendExample(excerptFor(byId(d.review)),true);
      go('recall');
    }
  });
