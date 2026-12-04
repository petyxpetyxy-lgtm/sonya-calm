(() => {
  const navButtons = [...document.querySelectorAll('.nav-button')];
  const particleScreen = document.querySelector('#particlesScreen');
  const drawingScreen = document.querySelector('#drawingScreen');
  const particleCanvas = document.querySelector('#particleCanvas');
  const pctx = particleCanvas.getContext('2d');
  const stage = document.querySelector('#particleStage');
  const gatherButton = document.querySelector('#gatherButton');
  const gatherLabel = document.querySelector('#gatherLabel');
  const particleHint = document.querySelector('#particleHint');
  let particles = [];
  let pWidth = 0, pHeight = 0, dpr = 1;
  let pointer = { x: 0, y: 0, active: false };
  let gather = true;
  let frame = 0;

  function resizeParticles() {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pWidth = rect.width; pHeight = rect.height; dpr = Math.min(devicePixelRatio || 1, 2);
    particleCanvas.width = Math.round(pWidth * dpr); particleCanvas.height = Math.round(pHeight * dpr);
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const total = Math.min(520, Math.max(240, Math.round(pWidth * pHeight / 430)));
    document.querySelector('#particleCount').textContent = total;
    particles = Array.from({ length: total }, (_, i) => ({
      x: Math.random() * pWidth, y: Math.random() * pHeight,
      vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
      r: Math.random() * 1.55 + .45, hue: (i * 137.5 + Math.random() * 30) % 360,
      phase: Math.random() * Math.PI * 2, speed: Math.random() * .018 + .005
    }));
  }
  const particleObserver = new ResizeObserver(resizeParticles);
  particleObserver.observe(stage);
  resizeParticles();

  function animate() {
    frame++;
    pctx.fillStyle = 'rgba(5,8,18,.24)'; pctx.fillRect(0, 0, pWidth, pHeight);
    const cx = pWidth / 2, cy = pHeight / 2;
    for (const p of particles) {
      p.phase += p.speed;
      p.vx += Math.cos(p.phase) * .004 + (cx - p.x) * .000012;
      p.vy += Math.sin(p.phase * .83) * .004 + (cy - p.y) * .000012;
      if (pointer.active) {
        const dx = pointer.x - p.x, dy = pointer.y - p.y, dist = Math.hypot(dx, dy) || 1;
        const reach = 185;
        if (dist < reach) {
          const force = (1 - dist / reach) * (gather ? .082 : -.11);
          p.vx += dx / dist * force; p.vy += dy / dist * force;
        }
      }
      p.vx *= .986; p.vy *= .986;
      const max = gather ? 3.8 : 4.5;
      const velocity = Math.hypot(p.vx, p.vy);
      if (velocity > max) { p.vx = p.vx / velocity * max; p.vy = p.vy / velocity * max; }
      p.x += p.vx; p.y += p.vy;
      if (p.x < -5) p.x = pWidth + 5; else if (p.x > pWidth + 5) p.x = -5;
      if (p.y < -5) p.y = pHeight + 5; else if (p.y > pHeight + 5) p.y = -5;
      const glow = .38 + (Math.sin(p.phase * 2) + 1) * .26;
      pctx.beginPath(); pctx.fillStyle = `hsla(${p.hue},88%,${68 + glow * 13}%,${glow})`;
      pctx.shadowBlur = p.r > 1.35 ? 10 : 5; pctx.shadowColor = `hsla(${p.hue},100%,70%,.8)`;
      pctx.arc(p.x, p.y, p.r * (1 + glow * .25), 0, Math.PI * 2); pctx.fill();
      if (p.r > 1.5 && frame % 2 === 0) {
        pctx.beginPath(); pctx.fillStyle = `hsla(${p.hue},95%,83%,${glow * .28})`;
        pctx.arc(p.x - p.vx * 2, p.y - p.vy * 2, p.r * 2, 0, Math.PI * 2); pctx.fill();
      }
    }
    pctx.shadowBlur = 0;
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  function pointFrom(event) { const r = particleCanvas.getBoundingClientRect(); pointer.x = event.clientX - r.left; pointer.y = event.clientY - r.top; }
  particleCanvas.addEventListener('pointerdown', event => { particleCanvas.setPointerCapture(event.pointerId); pointFrom(event); pointer.active = true; });
  particleCanvas.addEventListener('pointermove', event => { pointFrom(event); pointer.active = event.pointerType === 'mouse' || event.buttons > 0; });
  particleCanvas.addEventListener('pointerup', () => { pointer.active = false; });
  particleCanvas.addEventListener('pointercancel', () => { pointer.active = false; });
  particleCanvas.addEventListener('pointerleave', () => { pointer.active = false; });
  gatherButton.addEventListener('click', () => {
    gather = !gather; gatherButton.setAttribute('aria-pressed', String(gather));
    gatherLabel.textContent = gather ? 'Собирать частицы' : 'Разгонять частицы';
    particleHint.textContent = gather ? 'Зажми и веди пальцем' : 'Раздвигай свет ладонью';
  });
  document.querySelector('#shuffleButton').addEventListener('click', () => {
    const cx = pWidth / 2, cy = pHeight / 2;
    particles.forEach(p => { const a = Math.random() * Math.PI * 2, speed = Math.random() * 4 + 1.2; p.vx += Math.cos(a) * speed; p.vy += Math.sin(a) * speed; p.x = cx + (Math.random() - .5) * pWidth * .42; p.y = cy + (Math.random() - .5) * pHeight * .42; });
  });

  const breathButton = document.querySelector('#breathButton');
  const breathOrbit = document.querySelector('#breathOrbit');
  const breathPhase = document.querySelector('#breathPhase');
  const breathCount = document.querySelector('#breathCount');
  const breathSteps = [{ name: 'Вдохни', seconds: 4, cls: 'inhale' }, { name: 'Мягкая пауза', seconds: 2, cls: 'hold' }, { name: 'Выдохни', seconds: 6, cls: 'exhale' }];
  let breathTimer = 0, breathRunning = false;
  let breathIndex = 0, breathRemaining = 4;
  function breathTick() {
    const step = breathSteps[breathIndex]; breathPhase.textContent = step.name; breathCount.textContent = `${breathRemaining} сек.`;
    breathOrbit.className = `breath-orbit ${step.cls}`;
    if (breathRemaining <= 1) { breathIndex = (breathIndex + 1) % breathSteps.length; breathRemaining = breathSteps[breathIndex].seconds; }
    else breathRemaining--;
  }
  breathButton.addEventListener('click', () => {
    breathRunning = !breathRunning;
    if (breathRunning) { breathButton.textContent = 'Завершить'; breathIndex = 0; breathRemaining = breathSteps[0].seconds; breathTick(); breathTimer = setInterval(breathTick, 1000); }
    else { clearInterval(breathTimer); breathButton.textContent = 'Начать'; breathOrbit.className = 'breath-orbit'; breathPhase.textContent = 'Сделай паузу'; breathCount.textContent = 'в своём темпе'; }
  });

  navButtons.forEach(button => button.addEventListener('click', () => {
    const drawing = button.dataset.screen === 'drawing';
    navButtons.forEach(item => { item.classList.toggle('active', item === button); item.setAttribute('aria-selected', String(item === button)); });
    particleScreen.hidden = drawing; particleScreen.classList.toggle('active', !drawing);
    drawingScreen.hidden = !drawing; drawingScreen.classList.toggle('active', drawing);
    if (drawing) resizeDrawing(); else resizeParticles();
  }));

  const drawingCanvas = document.querySelector('#drawingCanvas');
  const dctx = drawingCanvas.getContext('2d');
  let brushColor = '#f5a6c8', drawing = false, erasing = false;
  const brushSize = document.querySelector('#brushSize');
  function resizeDrawing() {
    const rect = drawingCanvas.getBoundingClientRect(); if (!rect.width || !rect.height) return;
    const old = document.createElement('canvas'); old.width = drawingCanvas.width; old.height = drawingCanvas.height;
    if (old.width && old.height) old.getContext('2d').drawImage(drawingCanvas, 0, 0);
    const ratio = Math.min(devicePixelRatio || 1, 2);
    drawingCanvas.width = Math.round(rect.width * ratio); drawingCanvas.height = Math.round(rect.height * ratio);
    dctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (old.width) dctx.drawImage(old, 0, 0, old.width, old.height, 0, 0, rect.width, rect.height);
  }
  const drawingObserver = new ResizeObserver(resizeDrawing); drawingObserver.observe(document.querySelector('.drawing-paper'));
  function drawPoint(event) { const rect = drawingCanvas.getBoundingClientRect(); return { x: event.clientX - rect.left, y: event.clientY - rect.top }; }
  drawingCanvas.addEventListener('pointerdown', event => { drawingCanvas.setPointerCapture(event.pointerId); const p = drawPoint(event); drawing = true; dctx.beginPath(); dctx.moveTo(p.x, p.y); dctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over'; dctx.strokeStyle = brushColor; dctx.lineWidth = Number(brushSize.value); dctx.lineCap = 'round'; dctx.lineJoin = 'round'; dctx.globalAlpha = .84; dctx.lineTo(p.x + .01, p.y + .01); dctx.stroke(); document.querySelector('#paperHint').style.opacity = '0'; });
  drawingCanvas.addEventListener('pointermove', event => { if (!drawing) return; const p = drawPoint(event); dctx.lineTo(p.x, p.y); dctx.stroke(); });
  const stopDrawing = () => { drawing = false; dctx.beginPath(); dctx.globalAlpha = 1; dctx.globalCompositeOperation = 'source-over'; };
  drawingCanvas.addEventListener('pointerup', stopDrawing); drawingCanvas.addEventListener('pointercancel', stopDrawing);
  document.querySelectorAll('.draw-color').forEach(button => button.addEventListener('click', () => { brushColor = button.dataset.color; erasing = false; document.querySelector('#eraserButton').setAttribute('aria-pressed','false'); document.querySelectorAll('.draw-color').forEach(x => x.classList.toggle('selected', x === button)); }));
  document.querySelector('#drawColorPicker').addEventListener('input', event => { brushColor = event.target.value; erasing = false; document.querySelector('#eraserButton').setAttribute('aria-pressed','false'); document.querySelectorAll('.draw-color').forEach(x => x.classList.remove('selected')); });
  document.querySelector('#eraserButton').addEventListener('click', event => { erasing = !erasing; event.currentTarget.setAttribute('aria-pressed', String(erasing)); });
  brushSize.addEventListener('input', () => { document.querySelector('#brushSizeValue').textContent = brushSize.value; });
  document.querySelector('#clearDrawingButton').addEventListener('click', () => { if (confirm('Очистить рисунок и начать заново?')) { dctx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height); document.querySelector('#paperHint').style.opacity = ''; } });
  document.querySelector('#downloadDrawingButton').addEventListener('click', () => { const link = document.createElement('a'); link.download = 'рисунок-для-сони.png'; link.href = drawingCanvas.toDataURL('image/png'); link.click(); });
  window.addEventListener('resize', () => { resizeParticles(); if (!drawingScreen.hidden) resizeDrawing(); });

  const compliments = [
    'Соня, ты самая красивая — и внутри, и снаружи.',
    'Соня, рядом с тобой даже обычный день становится светлее.',
    'Соня, ты очень любимая. Просто помни об этом.',
    'Соня, у тебя удивительно доброе сердце.',
    'Соня, ты справляешься лучше, чем тебе кажется.',
    'Соня, не торопись. Тебе можно отдохнуть и выдохнуть.',
    'Соня, твоя улыбка — настоящее маленькое чудо.',
    'Соня, ты достойна самого бережного отношения — и от себя тоже.',
    'Соня, в тебе столько красоты, силы и нежности.',
    'Соня, продолжай в своём темпе. Я верю в тебя.'
  ];
  let complimentIndex = 0, toastTimer = 0;
  const toast = document.querySelector('#complimentToast');
  function showCompliment() { document.querySelector('#complimentText').textContent = compliments[complimentIndex++ % compliments.length]; toast.classList.add('visible'); toast.setAttribute('aria-hidden','false'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.classList.remove('visible'); toast.setAttribute('aria-hidden','true'); }, 9000); }
  document.querySelector('#closeToast').addEventListener('click', () => { toast.classList.remove('visible'); toast.setAttribute('aria-hidden','true'); clearTimeout(toastTimer); });
  setInterval(showCompliment, 60000);
})();
