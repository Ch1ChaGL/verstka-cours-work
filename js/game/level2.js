/**
 * Уровень 2 — «Словопад». Слова падают, их нужно набрать с клавиатуры.
 * Первая буква выбирает слово, дальше печатаем его до конца.
 */
// Всё состояние уровня в одном объекте. null — уровень сейчас не идёт
let level2 = null;

// Запуск уровня: рисует поле, обнуляет состояние, включает клавиатуру и анимацию.
// words — слова на экране, target — набираемое слово, done — сколько набрано,
// sinceSpawn — секунд с появления прошлого слова (99, чтобы первое появилось сразу),
// last — время прошлого кадра, frame — номер кадра для его отмены
function startLevel2() {
  const field = document.getElementById('gameField');
  field.innerHTML = `
    <div class="level2-progress"></div>
    <div class="level2-hint">Печатайте падающие слова</div>
    <div class="level2-floor"></div>`;

  level2 = { words: [], target: null, done: 0, sinceSpawn: 99, last: performance.now(), frame: 0 };
  document.addEventListener('keydown', onLevel2Key);
  updateLevel2Progress();
  level2.frame = requestAnimationFrame(level2Tick);
}

// Остановка: отменяет анимацию и отключает клавиатуру
function stopLevel2() {
  if (!level2) return;
  cancelAnimationFrame(level2.frame);
  document.removeEventListener('keydown', onLevel2Key);
  level2 = null;
}

// Плавный разгон: чем больше слов набрано, тем быстрее
function level2Lerp(from, to) {
  return from + (to - from) * (level2.done / LEVEL2_DATA.level.goal);
}

// Приводит букву к нижнему регистру и считает «ё» за «е»
const level2Norm = s => s.toLowerCase().replace(/ё/g, 'е');

// Создаёт новое слово в случайном месте сверху
function spawnLevel2Word() {
  // Первые буквы на экране не повторяются, чтобы было ясно, какое слово набираем
  const busy = level2.words.map(w => level2Norm(w.text[0]));
  const pool = LEVEL2_DATA.words.filter(w => !busy.includes(level2Norm(w[0])));
  if (!pool.length) return;

  const text = pool[Math.floor(Math.random() * pool.length)];
  const el = document.createElement('div');
  el.className = 'level2-word';
  el.textContent = text;
  const field = document.getElementById('gameField');
  field.appendChild(el);
  el.style.left = Math.random() * (field.clientWidth - el.offsetWidth - 20) + 10 + 'px';
  level2.words.push({ text, el, typed: 0, y: 0 });
}

// Главный цикл, выполняется каждый кадр: добавляет слова и двигает их вниз.
// dt — секунды с прошлого кадра, step — на сколько пикселей сдвинуть слово
function level2Tick(now) {
  if (!level2) return;
  // ограничение шага: после alert/confirm или смены вкладки слова не «прыгают»
  const dt = Math.min((now - level2.last) / 1000, 0.05);
  level2.last = now;
  if (gameState.paused) { // открыто окно: слова стоят на месте
    level2.frame = requestAnimationFrame(level2Tick);
    return;
  }
  const speed = LEVEL2_DATA.speed;
  const field = document.getElementById('gameField');

  level2.sinceSpawn += dt;
  if (level2.sinceSpawn >= level2Lerp(speed.spawnStart, speed.spawnEnd) || !level2.words.length) {
    spawnLevel2Word();
    level2.sinceSpawn = 0;
  }

  const bottom = field.clientHeight - 40;
  const step = bottom / level2Lerp(speed.fallStart, speed.fallEnd) * dt;

  for (const word of [...level2.words]) {
    word.y += step;
    word.el.style.top = word.y + 'px';
    word.el.classList.toggle('danger', word.y > bottom * 0.7);
    if (word.y >= bottom) missLevel2Word(word);
    if (!level2) return; // время кончилось из-за штрафа
  }
  level2.frame = requestAnimationFrame(level2Tick);
}

// Убирает слово из списка и с экрана (cls задаёт анимацию исчезновения)
function removeLevel2Word(word, cls) {
  level2.words = level2.words.filter(w => w !== word);
  if (level2.target === word) level2.target = null;
  word.el.classList.add(cls);
  setTimeout(() => word.el.remove(), 300);
}

// Слово упало: штраф по баллам и времени; если время кончилось, конец игры
function missLevel2Word(word) {
  const points = LEVEL2_DATA.points;
  removeLevel2Word(word, 'missed');

  gameState.score += points.miss;
  gameState.timeLeft = Math.max(0, gameState.timeLeft + points.missPenaltySec);
  showScoreChange(points.miss);
  showTimerPenalty(points.missPenaltySec);
  updateHeader();

  if (gameState.timeLeft === 0) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
    stopLevel2();
    onTimeOut();
  }
}

// Нажатие клавиши: выбирает слово по первой букве и проверяет следующую.
// Служебные клавиши и сочетания с Ctrl/Alt пропускаются
function onLevel2Key(e) {
  if (gameState.paused) return;
  if (e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1 && e.key !== 'Escape' && e.key !== 'Backspace') return;
  e.preventDefault();
  const hint = document.querySelector('.level2-hint');

  // Esc или Backspace — отменить выбранное слово
  if (e.key === 'Escape' || e.key === 'Backspace') {
    const t = level2.target;
    if (t) { t.typed = 0; paintLevel2Word(t); level2.target = null; }
    return;
  }
  if (/[a-z]/i.test(e.key)) { hint.textContent = 'Переключите раскладку на русскую'; return; }
  hint.textContent = 'Печатайте падающие слова';

  const key = level2Norm(e.key);
  const word = level2.target || level2.words.find(w => level2Norm(w.text[0]) === key);
  if (!word) return;

  if (level2Norm(word.text[word.typed]) !== key) {
    word.el.classList.add('shake');
    setTimeout(() => word.el.classList.remove('shake'), 300);
    return;
  }
  level2.target = word;
  word.typed++;
  paintLevel2Word(word);
  if (word.typed === word.text.length) completeLevel2Word(word);
}

// Красит набранную часть слова (тег <b>) и выделяет выбранное слово
function paintLevel2Word(word) {
  word.el.innerHTML = `<b>${word.text.slice(0, word.typed)}</b>${word.text.slice(word.typed)}`;
  word.el.classList.toggle('target', word.typed > 0);
}

// Слово набрано: +баллы, обновление счётчика, проверка победы
function completeLevel2Word(word) {
  removeLevel2Word(word, 'caught');
  level2.done++;
  gameState.score += LEVEL2_DATA.points.perWord;
  showScoreChange(LEVEL2_DATA.points.perWord);
  updateHeader();
  updateLevel2Progress();

  if (level2.done >= LEVEL2_DATA.level.goal) {
    stopLevel2();
    onLevelComplete();
  }
}

// Обновляет надпись «Набрано N из M»
function updateLevel2Progress() {
  document.querySelector('.level2-progress').textContent =
    `Набрано ${level2.done} из ${LEVEL2_DATA.level.goal}`;
}
