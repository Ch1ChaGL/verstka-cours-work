/**
 * Уровень 1 — «Сортировка частей речи».
 * Drag & Drop через mousedown / mousemove / mouseup.
 * Всплывашки (баллы, штраф времени) — в game.js (общие).
 */

// Всё состояние уровня в одном объекте. null — уровень не запущен
let level1 = null;

function startLevel1() {
  const data = LEVEL1_DATA;
  const field = document.getElementById('gameField');

  // 1. Случайные категории
  const cats = [...data.categories].sort(() => Math.random() - 0.5);
  const chosenCats = cats.slice(0, data.level.categoriesCount);

  // 2. Слова для каждой категории
  const chosenWords = [];
  chosenCats.forEach(cat => {
    const words = data.words[cat.id] || [];
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    shuffled.slice(0, data.level.wordsPerCategory).forEach(word => {
      chosenWords.push({ word, category: cat.id });
    });
  });

  // 3. Перемешиваем
  chosenWords.sort(() => Math.random() - 0.5);

  // 4. Состояние
  level1 = {
    total: chosenWords.length, // сколько слов нужно разложить
    done: 0, // сколько уже разложено
    basketsDone: {}, // сколько слов в каждой корзине
    dragging: null, // слово, которое сейчас тащим
    offsetX: 0, // где внутри слова зажали мышь
    offsetY: 0,
    origLeft: '', // откуда взяли слово
    origTop: ''
  };
  chosenCats.forEach(c => level1.basketsDone[c.id] = 0);

  // 5. Корзины
  const basketsWrap = document.createElement('div');
  basketsWrap.className = 'level1-baskets';

  chosenCats.forEach(cat => {
    const el = document.createElement('div');
    el.className = 'level1-basket';
    el.dataset.type = cat.id;
    el.innerHTML = `
      <span class="basket-label">${cat.label}</span>
      <span class="basket-count">0 / ${data.level.wordsPerCategory}</span>
    `;
    basketsWrap.appendChild(el);
  });

  field.appendChild(basketsWrap);

  // 6. Слова
  const wordsWrap = document.createElement('div');
  wordsWrap.className = 'level1-words';

  chosenWords.forEach((w, index) => {
    const el = document.createElement('div');
    el.className = 'level1-word';
    el.textContent = w.word;
    el.dataset.type = w.category;
    el.dataset.index = index;

    el.style.left = (5 + Math.random() * 75) + '%';
    el.style.top = (5 + Math.random() * 55) + '%';
    el.style.animationDelay = (index * 0.06) + 's';

    wordsWrap.appendChild(el);
  });

  field.appendChild(wordsWrap);

  // 7. Drag & Drop
  initLevel1Drag();
}

// Остановка: снимает обработчики мыши и очищает состояние
function stopLevel1() {
  if (!level1) return;
  document.removeEventListener('mousemove', onLevel1MouseMove);
  document.removeEventListener('mouseup', onLevel1MouseUp);
  level1 = null;
}

// ===== Drag & Drop =====
function initLevel1Drag() {
  const words = document.querySelectorAll('.level1-word');
  const baskets = document.querySelectorAll('.level1-basket');

  words.forEach(word => {
    word.addEventListener('mousedown', onLevel1MouseDown);
  });

  baskets.forEach(basket => {
    basket.addEventListener('mouseover', () => {
      if (level1?.dragging) basket.classList.add('hover');
    });
    basket.addEventListener('mouseout', () => {
      basket.classList.remove('hover');
    });
  });
}

function onLevel1MouseDown(e) {
  const word = e.currentTarget;
  if (word.classList.contains('placed')) return;

  // Снимаем анимацию появления — чтобы при возврате не прыгало
  word.style.animation = 'none';

  level1.dragging = word;
  word.classList.add('dragging');

  // Запоминаем исходные позиции
  level1.origLeft = word.style.left;
  level1.origTop = word.style.top;

  const rect = word.getBoundingClientRect();
  level1.offsetX = e.clientX - rect.left;
  level1.offsetY = e.clientY - rect.top;

  document.addEventListener('mousemove', onLevel1MouseMove);
  document.addEventListener('mouseup', onLevel1MouseUp);

  e.preventDefault();
}

function onLevel1MouseMove(e) {
  if (!level1?.dragging) return;

  const field = document.getElementById('gameField');
  const fieldRect = field.getBoundingClientRect();

  level1.dragging.style.position = 'absolute';
  level1.dragging.style.left = (e.clientX - fieldRect.left - level1.offsetX) + 'px';
  level1.dragging.style.top = (e.clientY - fieldRect.top - level1.offsetY) + 'px';
}

function onLevel1MouseUp(e) {
  if (!level1?.dragging) return;

  const word = level1.dragging;
  // перетаскивание закончилось: убираем обработчики
  level1.dragging = null;
  document.removeEventListener('mousemove', onLevel1MouseMove);
  document.removeEventListener('mouseup', onLevel1MouseUp);
  word.classList.remove('dragging');

  // Ищем корзину по координатам вручную
  let basket = null;
  const baskets = document.querySelectorAll('.level1-basket');

  baskets.forEach(b => {
    const rect = b.getBoundingClientRect();
    if (
      e.clientX >= rect.left && e.clientX <= rect.right &&
      e.clientY >= rect.top && e.clientY <= rect.bottom
    ) {
      basket = b;
    }
  });

  const points = LEVEL1_DATA.points;

  if (basket) {
    const wordType = word.dataset.type;
    const basketType = basket.dataset.type;

    if (wordType === basketType) {
      // ===== ПРАВИЛЬНО =====
      word.classList.add('placed');
      setTimeout(() => word.remove(), 300);

      gameState.score += points.correctDrop;
      showScoreChange(points.correctDrop);

      const done = level1.basketsDone;
      done[basketType]++;

      const countEl = basket.querySelector('.basket-count');
      if (countEl) {
        countEl.textContent = `${done[basketType]} / ${LEVEL1_DATA.level.wordsPerCategory}`;
      }

      basket.classList.add('basket-flash');
      setTimeout(() => basket.classList.remove('basket-flash'), 300);

      if (done[basketType] === LEVEL1_DATA.level.wordsPerCategory) {
        gameState.score += points.categoryComplete;
        showScoreChange(points.categoryComplete, 400);   // ← задержка 400 мс

        basket.classList.add('basket-complete');
        setTimeout(() => basket.classList.remove('basket-complete'), 700);
      }

      level1.done++;
      updateHeader();

      if (level1.done >= level1.total) {
        stopLevel1();
        onLevelComplete();
      }

    } else {
      // ===== НЕПРАВИЛЬНО =====
      word.classList.add('shake');
      setTimeout(() => word.classList.remove('shake'), 400);

      // Корзина краснеет и трясётся
      basket.classList.add('basket-error');
      setTimeout(() => basket.classList.remove('basket-error'), 500);

      // Всплывашка «−2 сек» над таймером
      showTimerPenalty(points.wrongDropPenaltySec);

      gameState.score += points.wrongDrop;
      showScoreChange(points.wrongDrop);

      gameState.timeLeft += points.wrongDropPenaltySec;
      if (gameState.timeLeft < 0) gameState.timeLeft = 0;

      updateHeader();

      // Возвращаем слово на исходное место
      word.style.position = '';
      word.style.left = level1.origLeft;
      word.style.top = level1.origTop;
    }
  } else {
    // Отпустили вне корзины: слово остаётся там, куда его перетащили.
    // Но не даём вынести его за края поля и спрятать среди корзин
    const field = document.getElementById('gameField');
    const baskets = document.querySelector('.level1-baskets');
    const maxLeft = field.clientWidth - word.offsetWidth;
    const maxTop = baskets.offsetTop - word.offsetHeight;

    word.style.left = Math.max(0, Math.min(parseFloat(word.style.left), maxLeft)) + 'px';
    word.style.top = Math.max(0, Math.min(parseFloat(word.style.top), maxTop)) + 'px';
  }
}
