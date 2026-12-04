(() => {
  const navButtons = [...document.querySelectorAll('.nav-button')];
  const particleScreen = document.querySelector('#particlesScreen');
  const drawingScreen = document.querySelector('#drawingScreen');
  const gameExpand = document.querySelector('#gameExpand');

  function setGameExpanded(expanded) {
    document.body.classList.toggle('game-expanded', expanded);
    gameExpand.setAttribute('aria-expanded', String(expanded));
    gameExpand.textContent = expanded ? 'Свернуть' : 'На весь экран';
  }

  gameExpand.addEventListener('click', () => {
    setGameExpanded(gameExpand.getAttribute('aria-expanded') === 'false');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && gameExpand.getAttribute('aria-expanded') === 'true') {
      setGameExpanded(false);
      gameExpand.focus();
    }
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
    if (drawing) resizeDrawing();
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
