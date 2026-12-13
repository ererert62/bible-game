/* Shared action-scoped lesson controller; the puzzle owns all rules and sound cues. */
(() => {
  'use strict';
  const day = Number(location.pathname.match(/\/(\d)day\//)?.[1]);
  if (!day || typeof stageEl === 'undefined') return;
  const veil = document.createElement('canvas');
  veil.id = 'lesson-light'; veil.width = 1080; veil.height = 2400;
  const arrow = document.createElement('canvas');
  arrow.id = 'lesson-arrow'; arrow.width = 1080; arrow.height = 2400;
  const nameTag = document.createElement('div');
  nameTag.className = 'stone-name-tag';
  stageEl.append(veil, arrow, nameTag);
  // The book lives in one editable file; no per-day HTML changes are needed.
  const bookScript = document.createElement('script');
  bookScript.src = new URL('../../book-config.js', location.href).href;
  document.head.appendChild(bookScript);
  const v = veil.getContext('2d'), a = arrow.getContext('2d');
  let focus = null, raf = 0, firstDragDone = false, firesSeen = false, fireRun = 0;
  let fireAnimations = [], pointer = null, moved = false, nameRaf = 0;
  function placeNameTag() {
    if (!pointer?.el || !moved) return;
    const r = rect(pointer.el);
    nameTag.style.left = (r.x + r.w/2).toFixed(1) + 'px';
    nameTag.style.top = (r.y - 12).toFixed(1) + 'px';
  }
  function showNameTag(stone) {
    if (!stone) return;
    nameTag.textContent = stone.name || '';
    nameTag.classList.add('show');
    placeNameTag();
    if (!nameRaf) {
      const follow = () => {
        nameRaf = 0;
        if (!pointer?.el || !moved) return;
        placeNameTag(); nameRaf = requestAnimationFrame(follow);
      };
      nameRaf = requestAnimationFrame(follow);
    }
  }
  function hideNameTag() {
    nameTag.classList.remove('show');
    cancelAnimationFrame(nameRaf); nameRaf = 0;
  }
  let checkHintSeen = false, checkHintOpen = false, checkHintTimer = 0;
  function dismissCheckHint() {
    checkHintOpen = false; clearTimeout(checkHintTimer); checkHintTimer = 0;
    if (focus?.key === 'check') stopLight();
  }
  // The same gentle tactile cue on every day; special chimes and original audio remain untouched.
  playStoneClack = function(pitch = 165) {
    try {
      const ctx = ensureAudio(); if (!ctx) return;
      const t=ctx.currentTime, o=ctx.createOscillator(), g=ctx.createGain();
      o.type='triangle'; o.frequency.setValueAtTime(Math.max(95,Math.min(240,pitch)),t);
      o.frequency.exponentialRampToValueAtTime(65,t+.11);
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.14,t+.006);
      g.gain.exponentialRampToValueAtTime(.001,t+.14);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t+.15);
      o.onended=()=> { o.disconnect(); g.disconnect(); };
      if (gameState.settings.vibrationEnabled !== false && navigator.vibrate) navigator.vibrate(8);
    } catch (_) {}
  };
  const originalUpdate = updateUIState;
  const originalMove = moveStoneToSlot;
  const originalReset = resetLevel;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rect(el) {
    const st = stageEl.getBoundingClientRect(), r = el.getBoundingClientRect();
    const sc = st.width / 1080;
    return { x:(r.left-st.left)/sc, y:(r.top-st.top)/sc, w:r.width/sc, h:r.height/sc };
  }
  function stopLight() {
    focus = null;
    cancelAnimationFrame(raf); raf = 0;
    veil.classList.remove('active'); stageEl.classList.remove('lesson-active','lesson-key','lesson-hint');
    document.querySelectorAll('.lesson-target').forEach(el => el.classList.remove('lesson-target'));
    a.clearRect(0,0,1080,2400);
  }
  function setFocus(next) {
    if (!next) { stopLight(); return; }
    const changed = !focus || focus.key !== next.key;
    focus = next;
    if (changed) {
      document.querySelectorAll('.lesson-target').forEach(el => el.classList.remove('lesson-target'));
      next.targets.forEach(el => el.classList.add('lesson-target'));
    }
    const quiet = next.mode === 'hint';
    stageEl.classList.toggle('lesson-active', !quiet);
    stageEl.classList.toggle('lesson-key', next.key === 'key');
    stageEl.classList.toggle('lesson-hint', next.mode === 'hint');
    veil.classList.toggle('active', !quiet);
    if (quiet) {
      cancelAnimationFrame(raf); raf = 0;
      v.clearRect(0,0,1080,2400); a.clearRect(0,0,1080,2400);
    } else if (!raf) paint(performance.now());
  }
  function paint(now) {
    raf = 0;
    if (!focus) return;
    if (!tutEnabled || isWon || stageEl.classList.contains('ui-hidden')) { stopLight(); return; }
    v.clearRect(0,0,1080,2400); v.globalCompositeOperation = 'source-over';
    v.fillStyle = 'rgba(3,8,17,.62)'; v.fillRect(0,0,1080,2400);
    v.globalCompositeOperation = 'destination-out';
    // The required key breathes: a wide feathered halo instead of a hard circle.
    const keyGlow = focus.key === 'key';
    // Day 1 highlights the stone and its cell with a soft-edged square, not a round hole.
    const softSquare = day === 1 && focus.mode === 'drag';
    const pulse = keyGlow ? (reduced ? .5 : (Math.sin(now/440)+1)/2) : 0;
    focus.targets.forEach(el => {
      if (!el.isConnected) return;
      const r = rect(el);
      if (softSquare) {
        v.save();
        v.fillStyle = 'rgba(0,0,0,1)';
        // Rounded-square light following the sprite, blurred softly into the dimmed scene.
        v.shadowColor = 'rgba(0,0,0,1)'; v.shadowBlur = 38;
        v.beginPath(); v.roundRect(r.x, r.y, r.w, r.h, 26); v.fill();
        v.restore();
        return;
      }
      const feather = 100 + pulse*32;
      const rx = keyGlow ? r.w/2+feather : r.w/2+24, ry = keyGlow ? r.h/2+feather : r.h/2+24;
      v.save(); v.translate(r.x+r.w/2,r.y+r.h/2); v.scale(rx,ry);
      const g = v.createRadialGradient(0,0,0,0,0,1);
      if (keyGlow) {
        g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(.24,'rgba(0,0,0,.97)');
        g.addColorStop(.48,'rgba(0,0,0,.72)'); g.addColorStop(.72,'rgba(0,0,0,.32)');
        g.addColorStop(1,'rgba(0,0,0,0)');
      } else {
        g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(.79,'rgba(0,0,0,1)');
        g.addColorStop(1,'rgba(0,0,0,0)');
      }
      v.fillStyle = g; v.beginPath(); v.arc(0,0,1,0,Math.PI*2); v.fill();
      v.restore();
    });
    v.globalCompositeOperation = 'source-over';
    if (keyGlow) {
      const r = rect(focus.targets[0]), cx=r.x+r.w/2, cy=r.y+r.h/2, rad=120+pulse*40;
      const wg = v.createRadialGradient(cx,cy,0,cx,cy,rad);
      wg.addColorStop(0,`rgba(255,226,169,${(.12+pulse*.09).toFixed(3)})`);
      wg.addColorStop(.55,`rgba(255,219,155,${(.05+pulse*.04).toFixed(3)})`);
      wg.addColorStop(1,'rgba(255,219,155,0)');
      v.fillStyle=wg; v.beginPath(); v.arc(cx,cy,rad,0,Math.PI*2); v.fill();
    }
    a.clearRect(0,0,1080,2400);
    if (focus.mode === 'drag' && !moved) {
      const r = rect(focus.stone.el), q = rect(focus.slot.el);
      const x0=r.x+r.w/2, y0=r.y+r.h/2, x1=q.x+q.w/2, y1=q.y+q.h/2;
      const k = reduced ? .65 : (now%2100)/2100;
      a.lineWidth=5; a.lineCap='round'; a.setLineDash([9,17]); a.strokeStyle='rgba(255,225,169,.45)';
      a.beginPath(); a.moveTo(x0,y0); a.quadraticCurveTo((x0+x1)/2+65,(y0+y1)/2,x1,y1); a.stroke(); a.setLineDash([]);
      const u=1-k, x=u*u*x0+2*u*k*((x0+x1)/2+65)+k*k*x1, y=u*u*y0+2*u*k*((y0+y1)/2)+k*k*y1;
      const g=a.createRadialGradient(x,y,0,x,y,23); g.addColorStop(0,'rgba(255,249,214,.95)'); g.addColorStop(.3,'rgba(255,216,141,.7)'); g.addColorStop(1,'rgba(255,216,141,0)');
      a.fillStyle=g; a.beginPath(); a.arc(x,y,23,0,Math.PI*2); a.fill();
      const angle=Math.atan2(y1-y0,x1-x0); a.strokeStyle='rgba(255,238,194,.85)';
      a.beginPath(); a.moveTo(x1-20*Math.cos(angle-.5),y1-20*Math.sin(angle-.5)); a.lineTo(x1,y1); a.lineTo(x1-20*Math.cos(angle+.5),y1-20*Math.sin(angle+.5)); a.stroke();
    }
    raf = requestAnimationFrame(paint);
  }
  function dragFocus(stone, slot, key) {
    return { key, mode:'drag', stone, slot, targets:[stone.el,slot.el] };
  }
  function decide() {
    if (!tutEnabled || isWon || document.querySelector('.modal-overlay.open') || (typeof isKeyOpen !== 'undefined' && isKeyOpen)) return null;
    if (day === 1 && !firstDragDone) {
      const st = getStone('stone3'), sl = getSlot('slot2');
      if (st.slotId === sl.id) firstDragDone = true;
      else return dragFocus(st,sl,'first-drag');
    }
    if (day === 3 && !lampIntroduced && hintsLeft > 0) return {key:'lamp',mode:'click',targets:[btnLamp]};
    if (day === 4 && !firesSeen) return {key:'fires',mode:'intro',targets:fires.map(f=>f.el)};
    if (day >= 5 && !keyReadOnce) return {key:'key',mode:'click',targets:[btnKey]};
    if (day === 6 && isWrongDemoStepActive()) {
      const st = getStone(demoTargetStoneId);
      if (!st || st.destroyed) return null;
      if (st.slotId) return {key:'demo-check',mode:'click',targets:[btnCheck]};
      const sl = slots.find(sl=>!sl.stoneId);
      if (sl) return dragFocus(st,sl,'demo-drag');
    }
    const ready = slots.every(sl=>sl.stoneId) && !stones.some(st=>st.el.classList.contains('state-blue'));
    if (!ready) dismissCheckHint();
    if (ready && !checkHintSeen) {
      checkHintSeen = true; checkHintOpen = true;
      checkHintTimer = setTimeout(()=> { dismissCheckHint(); refresh(); }, 4500);
    }
    // A one-time invitation, never an input gate or an obligation to spend attempts.
    if (ready && checkHintOpen) return {key:'check',mode:'hint',targets:[btnCheck]};
    return null;
  }
  function refresh() {
    document.querySelectorAll('.tut-target,.tut-focus').forEach(el=>el.classList.remove('tut-target','tut-focus'));
    if (typeof tutHand !== 'undefined') tutHand.classList.remove('active');
    btnCheck.classList.remove('tut-pulse');
    if (typeof btnKey !== 'undefined') btnKey.classList.remove('tut-pulse');
    setFocus(decide());
    if (tutEnabled && !isWon && (!focus || focus.mode === 'hint') && slots.every(sl=>sl.stoneId) && !stones.some(st=>st.el.classList.contains('state-blue')) && !(typeof isKeyOpen !== 'undefined' && isKeyOpen) && !document.querySelector('.modal-overlay.open')) {
      setTutorial(true, '✦', 'Все ячейки заполнены. Можно менять камни местами — нажми <b>«ПРОВЕРИТЬ»</b>, когда будешь готов.');
    }
  }
  updateUIState = function(...args) { const result=originalUpdate(...args); refresh(); return result; };
  moveStoneToSlot = function(stone, slot, ...args) {
    if (focus?.mode === 'drag' && (stone !== focus.stone || slot !== focus.slot || !moved)) {
      if (stone.slotId) placeStoneVisuallyInSlot(stone,getSlot(stone.slotId)); else returnStoneHomeVisually(stone);
      showToast('Перетащи подсвеченный камень по светящейся стрелке.'); return;
    }
    const result = originalMove(stone,slot,...args);
    if (day===1 && stone.id==='stone3' && stone.slotId==='slot2') firstDragDone=true;
    refresh(); return result;
  };
  function fireIntro() {
    const token=++fireRun;
    if (day!==4 || !tutEnabled || firesSeen) return;
    setTutorial(true,'','Три огонька — твои попытки. За ошибку гаснет один. Когда они погаснут, останется последний шанс.');
    fires.forEach((f,i)=> {
      const r=rect(f.el), dx=370+i*170-(r.x+r.w/2), dy=1560-(r.y+r.h/2);
      fireAnimations.push(f.el.animate([
        {translate:`${dx}px ${dy}px`,scale:'2.7',offset:0},
        {translate:`${dx}px ${dy}px`,scale:'2.9',offset:.52},
        {translate:'0px 0px',scale:'1',offset:1}
      ],{duration:reduced?200:2400,easing:'cubic-bezier(.22,1,.36,1)'}));
    });
    refresh();
    Promise.all(fireAnimations.map(anim=>anim.finished.catch(()=>{}))).then(()=> {
      if (token!==fireRun) return;
      fireAnimations=[]; firesSeen=true; stopLight(); updateUIState();
    });
  }
  resetLevel=function(...args) {
    ++fireRun; fireAnimations.forEach(anim=>anim.cancel()); fireAnimations=[];
    dismissCheckHint(); checkHintSeen=false;
    document.querySelectorAll('.stone-pressed').forEach(el=>el.classList.remove('stone-pressed'));
    firstDragDone=false; firesSeen=false; pointer=null; moved=false; hideNameTag(); stopLight();
    const result=originalReset(...args); refresh(); fireIntro(); return result;
  };
  function allowed(target) { return !focus || focus.mode === 'hint' || focus.targets.some(el=>el===target || el.contains(target)); }
  function block(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  document.addEventListener('pointerdown',e=> {
    if (focus?.mode === 'hint') { dismissCheckHint(); refresh(); }
    if (!allowed(e.target) || focus?.mode==='intro' || pointer) { if (focus || e.target.closest('.stone')) block(e); return; }
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,el:null}; moved=false;
    const el = e.target.closest('.stone'), st = el && getStone(el.id);
    if (st && !st.locked && !st.destroyed && !isWon) {
      // Pick up the currently painted position, not the destination of a running transition.
      const cs = getComputedStyle(el), x = parseFloat(cs.left), y = parseFloat(cs.top);
      el.classList.add('stone-pressed');
      el.style.left = x+'px'; el.style.top = y+'px';
      void el.offsetWidth;
      pointer.el = el;
    }
  },true);
  document.addEventListener('pointermove',e=> {
    if (pointer?.id===e.pointerId && !moved && Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y) > 8) {
      moved=true;
      if (pointer.el) showNameTag(getStone(pointer.el.id));
    }
  },true);
  document.addEventListener('pointerup',e=> {
    if (focus && !pointer && !allowed(e.target)) block(e);
    if (pointer?.id===e.pointerId) { pointer.el?.classList.remove('stone-pressed'); hideNameTag(); }
  },true);
  ['click','dblclick','contextmenu'].forEach(type=>document.addEventListener(type,e=> { if (!allowed(e.target) || focus?.mode==='intro') block(e); },true));
  document.addEventListener('keydown',e=> { if (focus && focus.mode !== 'hint' && (e.key==='Tab' || !allowed(e.target))) block(e); },true);
  // Click actions (lamp/check/key) change puzzle state after pointerup. Release synchronously, not on the next frame.
  btnCheck.addEventListener('click',()=> { checkHintSeen=true; dismissCheckHint(); },true);
  document.addEventListener('click',refresh);
  document.addEventListener('pointercancel',e=> { if (pointer?.id===e.pointerId) { pointer.el?.classList.remove('stone-pressed'); hideNameTag(); } moved=false; },true);
  ['pointerup','pointercancel'].forEach(type=>document.addEventListener(type,e=> {
    if (pointer?.id===e.pointerId) { pointer=null; moved=false; }
    refresh();
  }));
  document.getElementById('set-tut')?.addEventListener('change',()=> { if (!tutEnabled) { ++fireRun; fireAnimations.forEach(anim=>anim.cancel()); fireAnimations=[]; firesSeen=true; } refresh(); });
  window.addEventListener('message',()=> { refresh(); if (!tutEnabled) { ++fireRun; fireAnimations.forEach(anim=>anim.cancel()); fireAnimations=[]; firesSeen=true; } });
  document.addEventListener('visibilitychange',()=> { if (document.hidden) a.clearRect(0,0,1080,2400); });
  window.addEventListener('pagehide',()=> { ++fireRun; stopLight(); fireAnimations.forEach(anim=>anim.cancel()); });
  window.BibleLesson={get active(){return focus?.key || null;}, get checkHintSeen(){return checkHintSeen;}, refresh};
  refresh(); fireIntro();
})();
