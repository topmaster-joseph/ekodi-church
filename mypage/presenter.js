// Shared by the church console and the mission prep iframe. No private text leaves this dialog.
(() => {
  const list = document.getElementById('reviewList');
  if (!list) return;
  function attach() {
    for (const row of list.querySelectorAll('.review-row[data-date]')) {
      const bar = row.querySelector('.review-actions');
      if (!bar || bar.querySelector('[data-present]')) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.present = row.dataset.date;
      b.textContent = '원고 · PPT 동시 진행';
      b.onclick = () => {
        if (!accessReady || !sb.ready || row.hidden || !meetingWeeks().includes(row.dataset.date)) return;
        start(row.dataset.date, sheetCtx.rows?.[row.dataset.date] || {});
      };
      bar.prepend(b);
    }
  }
  new MutationObserver(attach).observe(list,{childList:true,subtree:true});
  attach();

  async function start(date, record) {
    const dialog = document.createElement('dialog');
    dialog.style.cssText = 'width:min(94vw,940px);max-height:94dvh;overflow:auto;background:#092e33;color:#fff;border:0;border-radius:16px;padding:16px';
    dialog.innerHTML = `
      <header style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <strong></strong><button id="quit">닫기</button>
      </header>
      <p role="status">자료 확인 중…</p>
      <section hidden>
        <nav style="display:flex;gap:6px;flex-wrap:wrap">
          <button id="back">이전</button><select aria-label="순서 선택" style="max-width:55%"></select>
          <button id="next">다음</button><button id="air">송출 창 열기</button>
          <button id="black">화면 가리기</button>
        </nav>
        <p>방송 프로그램에서는 ‘에코디 송출’ 창만 캡처하세요. ← → 또는 PageUp / PageDown으로 이동합니다.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px">
          <div>설교자 전용 원고
            <textarea id="notes" aria-label="비공개 원고" style="display:block;width:100%;height:40vh;font:24px/1.6 system-ui;color:#fff;background:#103e44;padding:12px;box-sizing:border-box" placeholder="이 장에서 읽을 원고를 입력하세요"></textarea>
            <button id="read">읽기 모드</button>
          </div>
          <div>공개 화면 미리보기<div id="preview" style="aspect-ratio:16/9;background:black;overflow:hidden"></div>
            <p id="coming"></p>
            <details><summary>공개 문구 편집</summary>
              <textarea id="caption" aria-label="공개 문구" style="width:100%;height:100px"></textarea>
              <button id="apply">이미지 대신 문구 적용</button>
            </details>
          </div>
        </div>
        <hr>
        <button id="add">다음 장 추가</button>
        <button id="save">비공개 사본 저장</button>
        <details><summary>원고 · 슬라이드 불러오기</summary>
          <p>현재 장부터 원고를 넣으려면 TXT에서 장 사이에 --- 한 줄을 넣으세요. 사본은 같은 날짜와 모임에서만 열립니다.</p>
          <label>원고 TXT 또는 사본 JSON <input id="file" type="file" accept=".txt,.json"></label>
          <p><label>슬라이드 전체 교체 · 번호순 PNG/JPG/WebP <input id="images" type="file" multiple accept="image/png,image/jpeg,image/webp"></label></p>
        </details>
        <p>수정은 이 창에만 유지됩니다. 저장한 사본에는 원고가 포함됩니다. Google 원본은 변경되지 않습니다.</p>
      </section>`;
    const q = s => dialog.querySelector(s);
    const say = message => q('p').textContent = message;
    q('strong').textContent = SITE_INFO.meeting+' · '+date;
    document.body.append(dialog);
    dialog.showModal();
    let slides = [], index = 0, screenWindow, stage, dirty = false, blank = false;
    const notes = q('#notes'), select = q('select');
    const base = '/ekodichurch/worship/'+date+'/';
    const safeImage = s => typeof s==='string' && (/^\.\/slides\/[\w-]+\.(webp|jpg|png)$/i.test(s) && SITE==='church' || /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(s));
    const closeStage = () => { if (screenWindow && !screenWindow.closed) screenWindow.close(); };
    const warn = e => { if (dirty) { e.preventDefault(); e.returnValue=''; } };
    window.addEventListener('beforeunload',warn);
    window.addEventListener('pagehide',closeStage);
    dialog.oncancel = e => { e.preventDefault(); q('#quit').click(); };
    q('#quit').onclick = () => {
      if (dirty && !confirm('저장하지 않은 원고와 편집 내용을 닫을까요?')) return;
      window.removeEventListener('beforeunload',warn);
      window.removeEventListener('pagehide',closeStage);
      closeStage();
      dialog.close();
      dialog.remove();
    };
    const bitmaps = new Map();
    function bitmap(path) {
      if (path.startsWith('data:')) return Promise.resolve(path);
      if (!bitmaps.has(path)) {
        const pending = fetch(base+path.slice(2),{credentials:'omit'})
          .then(r=>{ if (!r.ok) throw Error(); return r.blob(); })
          .then(blob=>new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result);
            reader.onerror=reject;
            reader.readAsDataURL(blob);
          })).catch(()=>{bitmaps.delete(path);return '';});
        if (bitmaps.size>=5) bitmaps.delete(bitmaps.keys().next().value);
        bitmaps.set(path,pending);
      }
      return bitmaps.get(path);
    }
    function paint(box, slide) {
      box.replaceChildren();
      if (!slide) return;
      const label = document.createElement('div');
      label.style.cssText='width:100%;height:100%;display:grid;place-items:center;white-space:pre-wrap;overflow-wrap:anywhere;text-align:center;color:white;font:bold 1px/1.4 system-ui;background:#103940';
      label.textContent = slide.text;
      box.append(label);
      let size = Math.floor(Math.min(box.clientWidth/14,box.clientHeight/6));
      do { label.style.fontSize = size--+'px'; }
      while(size>1 && (label.scrollHeight>box.clientHeight || label.scrollWidth>box.clientWidth));
      if (safeImage(slide.image)) {
        label.style.visibility='hidden';
        const fallback=()=>{label.style.visibility='visible';};
        setTimeout(fallback,1200);
        const img = box.ownerDocument.createElement('img');
        img.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
        img.alt='';img.onerror=fallback;
        img.onload=()=>label.replaceWith(img);
        bitmap(slide.image).then(src=>{ if (label.isConnected && safeImage(src)) img.src=src; else fallback(); });
      }
    }
    function sync() {
      paint(q('#preview'),slides[index]);
      if (screenWindow && !screenWindow.closed) paint(stage,blank ? null : slides[index]);
      else if (screenWindow) say('송출 창이 닫혔습니다. 다시 열어 주세요.');
    }
    function show(n) {
      index=Math.max(0,Math.min(n,slides.length-1));
      select.replaceChildren(...slides.map((s,i)=>new Option((i+1)+' / '+slides.length+' · '+s.text.split('\n')[0].slice(0,32),i)));
      select.selectedIndex=index;
      notes.value=slides[index].note;
      notes.scrollTop=0;
      q('#caption').value=slides[index].text;
      q('#coming').textContent=slides[index+1]?'다음 · '+slides[index+1].text.split('\n')[0]:'마지막 장';
      q('#back').disabled=index===0;
      q('#next').disabled=index===slides.length-1;
      sync();
    }
    q('#air').onclick=()=>{
      if (!screenWindow || screenWindow.closed) {
        screenWindow=window.open('','_blank','popup,width=1280,height=720');
        if (!screenWindow) return say('팝업 허용 후 다시 열어 주세요.');
        screenWindow.opener=null;
        try { screenWindow.sessionStorage.clear(); } catch {}
        const doc=screenWindow.document;
        doc.title='에코디 송출';
        doc.body.style.cssText='margin:0;background:black;display:grid;place-items:center;height:100vh;overflow:hidden';
        stage=doc.createElement('main');
        stage.style.cssText='width:min(100vw,177.7778vh);height:min(100vh,56.25vw);overflow:hidden';
        doc.body.append(stage);
        doc.ondblclick=()=>doc.fullscreenElement?doc.exitFullscreen():doc.documentElement.requestFullscreen();
        screenWindow.onresize=sync;
      }
      sync();
      say('송출 창 연결 · 송출 화면을 두 번 클릭하면 전체 화면으로 전환됩니다.');
    };
    q('#black').onclick=e=>{blank=!blank;e.target.textContent=blank?'송출 재개':'화면 가리기';sync();};
    q('#read').onclick=e=>{notes.readOnly=!notes.readOnly;e.target.textContent=notes.readOnly?'원고 편집':'읽기 모드';notes.focus();};
    notes.oninput=()=>{slides[index].note=notes.value;dirty=true;};
    q('#apply').onclick=()=>{slides[index].text=q('#caption').value;slides[index].image='';dirty=true;show(index);};
    q('#add').onclick=()=>{slides.splice(index+1,0,{text:'',note:''});dirty=true;show(index+1);};
    select.onchange=()=>show(select.selectedIndex);
    q('#back').onclick=()=>show(index-1);
    q('#next').onclick=()=>show(index+1);
    dialog.onkeydown=e=>{
      if (!slides.length || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('textarea:not([readonly]),input,select')) return;
      const d={PageDown:1,ArrowRight:1,PageUp:-1,ArrowLeft:-1}[e.key];
      if (d) { e.preventDefault(); show(index+d); }
    };
    q('#save').onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify({site:SITE,date,slides})],{type:'application/json'}));
      a.download=SITE+'-'+date+'-private.json';
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      say('비공개 사본 다운로드를 요청했습니다. 파일을 확인하세요.');
    };
    for (const input of dialog.querySelectorAll('input')) input.onchange=async()=>{
      const files=Array.from(input.files);
      input.value='';
      if (!files.length) return;
      const from=index;
      try {
        if (files.length>150 || files.reduce((sum,f)=>sum+f.size,0)> (input.id==='images'?50000000:80000000)) throw Error();
        let next;
        if (input.id==='images') {
          files.sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true}));
          next=await Promise.all(files.map(async f=>{
            const image=await new Promise((resolve,reject)=>{
              const reader=new FileReader();
              reader.onload=()=>resolve(reader.result);
              reader.onerror=reject;
              reader.readAsDataURL(f);
            });
            if (!safeImage(image)) throw Error();
            return {image,text:'',note:''};
          }));
          next.forEach((s,i)=>s.text='슬라이드 '+(i+1));
        } else if (/\.json$/i.test(files[0].name)) {
          const data=JSON.parse(await files[0].text());
          if (data.site!==SITE || data.date!==date || !Array.isArray(data.slides) || !data.slides.length || data.slides.length>500) throw Error();
          next=data.slides.map(({image,text,note})=>{
            if (typeof text!=='string'||typeof note!=='string'||(image&&!safeImage(image))) throw Error();
            return {image,text,note};
          });
        } else {
          const parts=(await files[0].text()).split(/^---[ \t]*\r?$/m);
          if (parts.length+from>slides.length) return say('원고 구간이 남은 슬라이드보다 많습니다. 시작 장을 확인하세요.');
          if (!confirm((from+1)+'장부터 '+parts.length+'장의 비공개 원고를 교체할까요?')) return;
          parts.forEach((part,i)=>slides[from+i].note=part.trim());
          dirty=true; show(from); return;
        }
        if (!confirm('슬라이드와 원고 전체를 교체할까요? 송출 창은 닫힙니다.')) return;
        closeStage();screenWindow=null;slides=next;dirty=true;show(0);say('자료를 확인한 뒤 송출 창을 여세요.');
      } catch {say('파일의 날짜·모임·형식·크기를 확인하세요. 기존 자료를 유지합니다.');}
    };
    if (SITE==='church') try {
      const r=await fetch(base+'materials.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});
      const m=await r.json();
      if (r.ok && m.site==='ekodichurch' && m.date===date && m.broadcastSafe===true && m.schema==='ekodi.worship.materials.v1' && Array.isArray(m.slides) && m.slides.length<=120) {
        slides=m.slides.map(s=>({image:safeImage(s.image)?s.image:'',text:[s.title,...(s.lines||[])].join('\n'),note:''}));
      }
    } catch {}
    if (!dialog.isConnected) return;
    if (slides.length) say('주일 PPT 연결 · 설교 시작 장을 선택한 후 원고를 넣으세요.');
    else {
      const titles=SITE==='mission'?['토요모임','말씀 읽기','말씀 나눔','하브루타 1','하브루타 2','하브루타 3','기도']:['주일모임','말씀 봉독','설교','기도'];
      slides=titles.map((t,i)=>({text:[t,i===0?date:i===1?record.scripture:i===2?record.title:''].filter(Boolean).join('\n'),note:''}));
      say('기본 순서 초안 · 공개 문구를 확인하거나 PPT에서 내보낸 이미지를 불러오세요.');
    }
    q('section').hidden=false;
    show(0);
  }
})();
