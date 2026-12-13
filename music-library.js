/* Persistent named arrangements, draft recovery, exact-engine WAV export and chapter closure. */
(() => {
  'use strict';
  const LIB_KEY='creation_melody_library_v1', DRAFT_KEY='creation_melody_draft_v1';
  const clone=x=>JSON.parse(JSON.stringify(x));
  let pending=null, editingId=null, editingKind='custom', libraryPlaying=null, autosaveTimer=0, exporting=false;
  const read=key=> {try {return JSON.parse(localStorage.getItem(key)||'null');} catch (_) {return null;} };
  let items=gameState.melodyLibrary?.length ? clone(gameState.melodyLibrary) : (read(LIB_KEY)||[]);
  if (!Array.isArray(items)) items=[];
  const unlocked=()=> (gameState.completedDays || []).includes(7);
  // Keep the pre-update single custom save visible in the new library.
  if (!items.length && unlocked() && savedCustom?.notes?.length) {
    const old={id:crypto.randomUUID(),title:'Сохранённая мелодия',kind:'custom',notes:clone(savedCustom.notes),motif:clone(savedCustom.notes),instrument:savedCustom.instrument || createInstrument,tempo:tempoMult,reverb:reverbMix,mood:songMood,createdAt:savedCustom.updatedAt || Date.now(),updatedAt:savedCustom.updatedAt || Date.now(),version:1};
    items.push(old);gameState.melodyLibrary=clone(items);
    try {localStorage.setItem(LIB_KEY,JSON.stringify(items));} catch (_) {}
    sendBridge({type:'GAME_MELODY_LIBRARY_UPSERT',item:old});
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const signature=()=>JSON.stringify([customDraft,createInstrument,tempoMult,reverbMix,songMood]);
  const draft=gameState.customMusicDraft || read(DRAFT_KEY);
  if (draft?.notes?.length) {
    customDraft=clone(draft.notes); editingId=draft.editingId || null; editingKind=draft.kind || 'custom';
    if (INSTRUMENT_CONFIG[draft.instrument]) createInstrument=draft.instrument;
    if (Number.isFinite(draft.tempo)) tempoMult=draft.tempo;
    if (Number.isFinite(draft.reverb)) reverbMix=draft.reverb;
    songMood=draft.mood || 'tender'; pending=draft.pending || null;
  }
  const host=phoneFrame;
  function panel(id,body) {
    const el=document.createElement('div'); el.id=id; el.className='melody-overlay';
    el.innerHTML=`<section class="melody-card" role="dialog" aria-modal="true">${body}</section>`;
    host.appendChild(el); return el;
  }
  const library=panel('my-melodies','<div class="melody-head"><h2>Мои мелодии</h2><button class="melody-close" aria-label="Закрыть">×</button></div><div id="melody-list"></div>');
  const savePanel=panel('save-melody','<div class="melody-head"><h2>Сохранить мелодию</h2><button class="melody-close" aria-label="Закрыть">×</button></div><p id="save-melody-info"></p><input id="melody-title" maxlength="80" aria-label="Название мелодии" placeholder="Название мелодии"><div class="melody-actions"><button id="commit-melody">Сохранить</button><button id="copy-melody">Сохранить копию</button></div>');
  const chapter=panel('chapter-complete','<div class="chapter-ornament"></div><div class="chapter-eyebrow">Сотворение мира</div><h2>Первая глава<br>завершена</h2><p>Семь дней сложились в Мелодию Творения.<br>Теперь свои мелодии можно сохранять, изменять и скачивать.</p><button class="melody-main" id="continue-chapter">Продолжить игру</button><div class="melody-actions" style="justify-content:center"><button id="chapter-create">Создать мелодию</button><button id="chapter-menu">Главное меню</button></div>');
  library.querySelector('.melody-close').onclick=()=> {stopPlayback();libraryPlaying=null;library.classList.remove('open');};
  savePanel.querySelector('.melody-close').onclick=()=>savePanel.classList.remove('open');
  const menu=document.createElement('button'); menu.className='dd-mini-btn'; menu.textContent='Мои мелодии';
  menu.onclick=openLibrary; document.getElementById('phone-settings-dd').appendChild(menu);
  function mergeLocal(patch) {
    const latest=read(SAVE_KEY_GAME)||gameState;
    try {localStorage.setItem(SAVE_KEY_GAME,JSON.stringify({...latest,...patch})); return true;} catch (_) {return false;}
  }
  function persistDraft() {
    clearTimeout(autosaveTimer);
    const d={notes:clone(customDraft),instrument:createInstrument,tempo:tempoMult,reverb:reverbMix,mood:songMood,pending,editingId,kind:editingKind};
    gameState.customMusicDraft=d;
    try {localStorage.setItem(DRAFT_KEY,JSON.stringify(d));} catch (_) {}
    mergeLocal({customMusicDraft:d}); sendBridge({type:'GAME_MUSIC_DRAFT',draft:d});
  }
  const originalUI=updateAllUI;
  updateAllUI=function(...args) { const r=originalUI(...args); menu.textContent=unlocked()?'Мои мелодии':'Мои мелодии — после Дня 7'; if(mode==='create') {clearTimeout(autosaveTimer);autosaveTimer=setTimeout(persistDraft,160);} return r; };
  const originalBudget=getCustomNoteBudget;
  getCustomNoteBudget=function() {return editingKind==='generated' ? Math.max(originalBudget(),customDraft.length+24) : originalBudget();};
  const originalReset=resetCreateBuffer;
  resetCreateBuffer=function() {pending=null;editingId=null;editingKind='custom'; const r=originalReset();persistDraft();return r;};
  function captureGenerated(events,motif) {
    pending={notes:events.map(e=>({note:e.note,timeMs:e.timeMs,holdMs:e.holdSec*1000})),motif:clone(motif),signature:signature(),instrument:createInstrument,tempo:tempoMult,reverb:reverbMix,mood:songMood};
    persistDraft();
  }
  function snapshot() {
    if (pending && pending.signature===signature()) return {...clone(pending),kind:'generated'};
    return {notes:clone(customDraft),motif:editingKind==='generated' ? (items.find(it=>it.id===editingId)?.motif || clone(customDraft)) : clone(customDraft),kind:editingKind,instrument:createInstrument,tempo:tempoMult,reverb:reverbMix,mood:songMood};
  }
  saveCustomMelody=function() {
    if (!unlocked()) {setStatus('Сохранение и библиотека откроются после завершения Дня 7. Черновик уже сохранён автоматически.','tut');persistDraft();return;}
    if (!customDraft.length && !pending?.notes?.length) {setStatus('Сначала наиграй мелодию.','warn');return;}
    stopPlayback(); const snap=snapshot();
    document.getElementById('save-melody-info').textContent=snap.kind==='generated' ? `Будет сохранено всё продление: ${snap.notes.length} нот, включая развитие темы.` : `Будут сохранены ${snap.notes.length} нот, длительности и выбранный инструмент.`;
    document.getElementById('melody-title').value=items.find(it=>it.id===editingId)?.title || (snap.kind==='generated'?'Продление моей темы':'Моя мелодия');
    savePanel.classList.add('open'); document.getElementById('melody-title').focus();
  };
  function commit(copy=false) {
    if (!unlocked()) return;
    const snap=snapshot(), title=document.getElementById('melody-title').value.trim() || 'Без названия';
    const old=copy?null:items.find(it=>it.id===editingId);
    const item={...snap,id:old?.id || crypto.randomUUID(),title,createdAt:old?.createdAt || Date.now(),updatedAt:Date.now(),version:1};
    delete item.signature;
    const next=items.filter(it=>it.id!==item.id); next.push(item);
    try {localStorage.setItem(LIB_KEY,JSON.stringify(next));} catch (_) {setStatus('Не удалось сохранить: хранилище браузера заполнено. Скачай файл мелодии.','warn');return;}
    items=next; editingId=item.id; editingKind=item.kind;
    gameState.melodyLibrary=clone(items);
    savedCustom={notes:clone(item.motif || item.notes),instrument:item.instrument,updatedAt:item.updatedAt};
    gameState.savedCustomMelody=savedCustom;
    mergeLocal({melodyLibrary:items,savedCustomMelody:savedCustom});
    try {localStorage.setItem(SAVE_KEY_CUSTOM,JSON.stringify(savedCustom));} catch (_) {}
    sendBridge({type:'GAME_MELODY_LIBRARY_UPSERT',item}); sendBridge({type:'GAME_SAVE_CUSTOM_MELODY',savedCustom});
    persistDraft(); savePanel.classList.remove('open'); playWinChime(); updateAllUI(); setStatus(`Сохранено: «${title}». Мелодия доступна в меню «Мои мелодии».`,'good');
  }
  document.getElementById('commit-melody').onclick=()=>commit(); document.getElementById('copy-melody').onclick=()=>commit(true);
  function openLibrary() {
    closePhoneSettings();
    if (!unlocked()) {setStatus('Мои мелодии откроются после завершения Дня 7.','tut');return;}
    stopPlayback();libraryPlaying=null;renderLibrary();library.classList.add('open');
  }
  function renderLibrary() {
    const list=document.getElementById('melody-list');
    list.innerHTML=items.length ? items.slice().reverse().map(it=>`<article class="melody-entry"><h3>${esc(it.title)}</h3><div class="melody-meta">${esc(it.kind==='generated'?'Продлённая композиция':'Своя мелодия')} · ${it.notes.length} нот · ${esc(getInstDisplayName(it.instrument))}<br>${esc(new Date(it.updatedAt).toLocaleString('ru-RU'))}</div><div class="melody-actions"><button data-play="${esc(it.id)}">${libraryPlaying===it.id?'■ Стоп':'▶ Играть'}</button><button data-edit="${esc(it.id)}">Изменить</button><button data-wav="${esc(it.id)}">Скачать WAV</button><button data-json="${esc(it.id)}">Файл мелодии</button></div></article>`).join('') : '<p>Здесь будут твои мелодии. Наиграй мотив в режиме «Создать», при желании продли его и нажми «Сохранить».</p>';
    list.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>playItem(b.dataset.play));
    list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editItem(b.dataset.edit));
    list.querySelectorAll('[data-json]').forEach(b=>b.onclick=()=> {const it=items.find(it=>it.id===b.dataset.json);download(new Blob([JSON.stringify(it,null,2)],{type:'application/json'}),it.title+'.json');});
    list.querySelectorAll('[data-wav]').forEach(b=>b.onclick=async()=> {if(exporting)return;exporting=true;b.disabled=true;b.textContent='Подготовка…';try {const it=items.find(it=>it.id===b.dataset.wav);download(await renderWav(it),it.title+'.wav');b.textContent='Скачать WAV';} catch(e) {b.textContent='Скачать WAV';setStatus('Не удалось создать WAV: '+e.message,'warn');} finally {exporting=false;b.disabled=false;}});
  }
  let libraryMix=null;
  const originalStop=stopPlayback;
  stopPlayback=function(...args) {
    const result=originalStop(...args);
    if (libraryMix!==null) {reverbMix=libraryMix;libraryMix=null;updateReverbMix();}
    libraryPlaying=null;return result;
  };
  async function playItem(id) {
    const stop=libraryPlaying===id;stopPlayback();libraryPlaying=stop?null:id;renderLibrary();if(stop)return;
    const it=items.find(it=>it.id===id);initAudio();isBusyPlaying=true;
    const sb=INSTRUMENT_CONFIG[it.instrument];
    if (!sb.buffer && (sb.dataUrl || sb.filePath)) {
      setStatus('Загружается звук инструмента…','tut');
      try {const res=await fetch(sb.dataUrl || sb.filePath);if(!res.ok)throw new Error('Не загружен звук');sb.buffer=await ctx.decodeAudioData(await res.arrayBuffer());}
      catch (_) {stopPlayback();renderLibrary();setStatus('Звук инструмента ещё не загружен. Попробуй снова.','warn');return;}
      if (libraryPlaying!==id) return;
    }
    if (ctx.state!=='running') {
      ctx.resume().then(()=> {if(libraryPlaying===id) scheduleItem(it);}).catch(()=> {stopPlayback();libraryPlaying=null;renderLibrary();setStatus('Нажми «Играть» ещё раз, чтобы включить звук.','warn');});
      return;
    }
    scheduleItem(it);
  }
  function scheduleItem(it) {
    libraryMix=reverbMix;reverbMix=it.reverb ?? .64;updateReverbMix();
    setStatus(`Играет «${it.title}»`,'good');
    const base=ctx.currentTime+.08;
    it.notes.forEach(n=>startHoldVoice(n.note,.36,it.instrument,Math.max(.02,(n.holdMs || 320)/1000),base+n.timeMs/1000));
    const end=Math.max(...it.notes.map(n=>n.timeMs+(n.holdMs||320)));
    timers.push(setTimeout(()=> {stopPlayback();libraryPlaying=null;renderLibrary();},end+1600));
  }
  function editItem(id) {
    stopPlayback();libraryPlaying=null;persistDraft();
    const it=items.find(it=>it.id===id);editingId=id;editingKind=it.kind;pending=null;
    customDraft=clone(it.notes);createInstrument=it.instrument;tempoMult=it.tempo || 1;reverbMix=it.reverb ?? .64;songMood=it.mood || 'tender';
    pushSettingPatch({createInstrument});
    library.classList.remove('open');enterCreateMode();buildInstrumentKeys();updateReverbMix();updateAllUI();persistDraft();
    setStatus(`Редактирование «${it.title}». «Сохранить» обновит мелодию; «Сохранить копию» оставит обе версии.`,'tut');
  }
  function download(blob,name) {
    const url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,'_');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  async function renderWav(it) {
    // Build the graph synchronously using the SAME voices and samples as in the game.
    initAudio(); const cfg=INSTRUMENT_CONFIG[it.instrument];
    if (!cfg.buffer && (cfg.dataUrl || cfg.filePath)) {
      const res=await fetch(cfg.dataUrl || cfg.filePath);if(!res.ok)throw new Error('Не загружен звук инструмента');cfg.buffer=await ctx.decodeAudioData(await res.arrayBuffer());
    }
    const dur=Math.max(...it.notes.map(n=>n.timeMs+(n.holdMs||320)))/1000+3.4;
    if (!Number.isFinite(dur) || dur>600) throw new Error('Композиция слишком длинная');
    const offline=new OfflineAudioContext(2,Math.ceil(dur*44100),44100);
    const live={ctx,masterGain,dryGain,wetGain,reverbNode,noiseBuf,sfxEnabled,reverbMix};
    try {
      ctx=offline;sfxEnabled=true;reverbMix=it.reverb ?? .64;
      const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
      masterGain=ctx.createGain();masterGain.gain.value=.88;dryGain=ctx.createGain();wetGain=ctx.createGain();updateReverbMix();
      reverbNode=ctx.createConvolver();reverbNode.buffer=buildSanctuaryImpulse(2.9,2.5);noiseBuf=makeNoiseBuffer(2);
      dryGain.connect(comp);wetGain.connect(reverbNode);reverbNode.connect(comp);comp.connect(masterGain);masterGain.connect(ctx.destination);
      it.notes.forEach(n=>startHoldVoice(n.note,.36,it.instrument,Math.max(.02,(n.holdMs||320)/1000),.08+n.timeMs/1000));
    } finally {ctx=live.ctx;masterGain=live.masterGain;dryGain=live.dryGain;wetGain=live.wetGain;reverbNode=live.reverbNode;noiseBuf=live.noiseBuf;sfxEnabled=live.sfxEnabled;reverbMix=live.reverbMix;}
    const buf=await offline.startRendering(), size=buf.length*4, bytes=new ArrayBuffer(44+size), view=new DataView(bytes);
    const text=(at,s)=>[...s].forEach((c,i)=>view.setUint8(at+i,c.charCodeAt(0)));
    text(0,'RIFF');view.setUint32(4,36+size,true);text(8,'WAVE');text(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,44100,true);view.setUint32(28,176400,true);view.setUint16(32,4,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,size,true);
    const l=buf.getChannelData(0),r=buf.getChannelData(1);
    for(let i=0;i<buf.length;i++) {view.setInt16(44+i*4,Math.round(Math.max(-1,Math.min(1,l[i]))*32767),true);view.setInt16(46+i*4,Math.round(Math.max(-1,Math.min(1,r[i]))*32767),true);}
    return new Blob([bytes],{type:'audio/wav'});
  }
  function showChapterComplete() {
    if (navContext.replay || !unlocked() || !(gameState.completedMusicDays || []).includes(7)) return;
    stopPlayback();persistDraft();gameState.chapterOneCompleted=true;mergeLocal({chapterOneCompleted:true});sendBridge({type:'GAME_COMPLETE_CHAPTER_ONE'});chapter.classList.add('open');
  }
  document.getElementById('continue-chapter').onclick=()=> {persistDraft();chapter.classList.remove('open');if(isEmbedded)sendBridge({type:'GAME_NAVIGATE',target:'chapter2'});else location.href='../../chapter2.html';};
  document.getElementById('chapter-create').onclick=()=> {chapter.classList.remove('open');enterCreateMode();};
  document.getElementById('chapter-menu').onclick=()=> {chapter.classList.remove('open');goMainMenu();};
  window.addEventListener('message',e=> {if(e.data?.type==='GAME_STATE_SYNC') {if(Array.isArray(e.data.state?.melodyLibrary))items=clone(e.data.state.melodyLibrary);menu.textContent=unlocked()?'Мои мелодии':'Мои мелодии — после Дня 7';}});
  window.addEventListener('pagehide',persistDraft);
  document.addEventListener('visibilitychange',()=> {if(document.hidden)persistDraft();});
  window.BibleMelodies={captureGenerated,showChapterComplete,openLibrary,renderWav,persistDraft,get items(){return clone(items);},get pending(){return pending;}};
  updateAllUI();
})();
