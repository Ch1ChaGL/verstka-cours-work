/**
 * Уровень 1 — «Сортировка частей речи».
 * Drag & Drop через mousedown / mousemove / mouseup.
 * Всплывашки (баллы, штраф времени) — в game.js (общие).
 */

let level1Dragging = null;
let level1DragOffsetX = 0;
let level1DragOffsetY = 0;
let level1OrigLeft = "";
let level1OrigTop = "";

function startLevel1() {
  const data = LEVEL1_DATA;
  const field = document.getElementById("gameField");

  // 1. Случайные категории
  const cats = [...data.categories].sort(() => Math.random() - 0.5);
  const chosenCats = cats.slice(0, data.level.categoriesCount);

  // 2. Слова для каждой категории
  const chosenWords = [];
  chosenCats.forEach((cat) => {
    const words = data.words[cat.id] || [];
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    shuffled.slice(0, data.level.wordsPerCategory).forEach((word) => {
      chosenWords.push({ word, category: cat.id });
    });
  });

  // 3. Перемешиваем
  chosenWords.sort(() => Math.random() - 0.5);

  // 4. Состояние
  gameState.levelData = {
    categories: chosenCats,
    words: chosenWords,
    total: chosenWords.length,
    done: 0,
    basketsDone: {},
  };
  chosenCats.forEach((c) => (gameState.levelData.basketsDone[c.id] = 0));

  // 5. Корзины
  const basketsWrap = document.createElement("div");
  basketsWrap.className = "level1-baskets";

  chosenCats.forEach((cat) => {
    const el = document.createElement("div");
    el.className = "level1-basket";
    el.dataset.type = cat.id;
    el.innerHTML = `
      <span class="basket-label">${cat.label}</span>
      <span class="basket-count">0 / ${data.level.wordsPerCategory}</span>
    `;
    basketsWrap.appendChild(el);
  });

  field.appendChild(basketsWrap);

  // 6. Слова
  const wordsWrap = document.createElement("div");
  wordsWrap.className = "level1-words";

  chosenWords.forEach((w, index) => {
    const el = document.createElement("div");
    el.className = "level1-word";
    el.textContent = w.word;
    el.dataset.type = w.category;
    el.dataset.index = index;

    el.style.left = 5 + Math.random() * 75 + "%";
    el.style.top = 5 + Math.random() * 55 + "%";
    el.style.animationDelay = index * 0.06 + "s";

    wordsWrap.appendChild(el);
  });

  field.appendChild(wordsWrap);

  // 7. Drag & Drop
  initLevel1Drag();
}

// ===== Drag & Drop =====
function initLevel1Drag() {
  const words = document.querySelectorAll(".level1-word");
  const baskets = document.querySelectorAll(".level1-basket");

  words.forEach((word) => {
    word.addEventListener("mousedown", onLevel1MouseDown);
  });

  baskets.forEach((basket) => {
    basket.addEventListener("mouseover", () => {
      if (level1Dragging) basket.classList.add("hover");
    });
    basket.addEventListener("mouseout", () => {
      basket.classList.remove("hover");
    });
  });
}

function onLevel1MouseDown(e) {
  const word = e.currentTarget;
  if (word.classList.contains("placed")) return;

  // Снимаем анимацию появления — чтобы при возврате не прыгало
  word.style.animation = "none";

  level1Dragging = word;
  word.classList.add("dragging");

  // Запоминаем исходные позиции
  level1OrigLeft = word.style.left;
  level1OrigTop = word.style.top;

  const rect = word.getBoundingClientRect();
  level1DragOffsetX = e.clientX - rect.left;
  level1DragOffsetY = e.clientY - rect.top;

  document.addEventListener("mousemove", onLevel1MouseMove);
  document.addEventListener("mouseup", onLevel1MouseUp);

  e.preventDefault();
}

function onLevel1MouseMove(e) {
  if (!level1Dragging) return;

  const field = document.getElementById("gameField");
  const fieldRect = field.getBoundingClientRect();

  level1Dragging.style.position = "absolute";
  level1Dragging.style.left =
    e.clientX - fieldRect.left - level1DragOffsetX + "px";
  level1Dragging.style.top =
    e.clientY - fieldRect.top - level1DragOffsetY + "px";
}

function onLevel1MouseUp(e) {
  if (!level1Dragging) return;

  const word = level1Dragging;
  word.classList.remove("dragging");

  // Ищем корзину по координатам вручную
  let basket = null;
  const baskets = document.querySelectorAll(".level1-basket");

  baskets.forEach((b) => {
    const rect = b.getBoundingClientRect();
    if (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom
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
      word.classList.add("placed");
      setTimeout(() => word.remove(), 300);

      gameState.score += points.correctDrop;
      showScoreChange(points.correctDrop);

      const done = gameState.levelData.basketsDone;
      done[basketType]++;

      const countEl = basket.querySelector(".basket-count");
      if (countEl) {
        countEl.textContent = `${done[basketType]} / ${LEVEL1_DATA.level.wordsPerCategory}`;
      }

      basket.classList.add("basket-flash");
      setTimeout(() => basket.classList.remove("basket-flash"), 300);

      if (done[basketType] === LEVEL1_DATA.level.wordsPerCategory) {
        gameState.score += points.categoryComplete;
        showScoreChange(points.categoryComplete, 400); // ← задержка 400 мс

        basket.classList.add("basket-complete");
        setTimeout(() => basket.classList.remove("basket-complete"), 700);
      }

      gameState.levelData.done++;
      updateHeader();

      if (gameState.levelData.done >= gameState.levelData.total) {
        onLevelComplete();
      }
    } else {
      // ===== НЕПРАВИЛЬНО =====
      word.classList.add("shake");
      setTimeout(() => word.classList.remove("shake"), 400);

      // Корзина краснеет и трясётся
      basket.classList.add("basket-error");
      setTimeout(() => basket.classList.remove("basket-error"), 500);

      // Всплывашка «−2 сек» над таймером
      showTimerPenalty(points.wrongDropPenaltySec);

      gameState.score += points.wrongDrop;
      showScoreChange(points.wrongDrop);

      gameState.timeLeft += points.wrongDropPenaltySec;
      if (gameState.timeLeft < 0) gameState.timeLeft = 0;

      updateHeader();

      // Возвращаем слово на исходное место
      word.style.position = "";
      word.style.left = level1OrigLeft;
      word.style.top = level1OrigTop;
    }
  } else {
    // Отпустили вне корзины: слово остаётся там, куда его перетащили
    const field = document.getElementById("gameField");
    const baskets = document.querySelector(".level1-baskets");

    // крайние точки, дальше которых слово не пускаем
    const maxLeft = field.clientWidth - word.offsetWidth; // правый край
    const maxTop = baskets.offsetTop - word.offsetHeight; // верх корзин

    const left = parseFloat(word.style.left);
    const top = parseFloat(word.style.top);

    word.style.left = Math.max(0, Math.min(left, maxLeft)) + "px";
    word.style.top = Math.max(0, Math.min(top, maxTop)) + "px";
  }

  // Очистка
  level1Dragging = null;
  document.removeEventListener("mousemove", onLevel1MouseMove);
  document.removeEventListener("mouseup", onLevel1MouseUp);
}
