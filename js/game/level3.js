/**
 * Уровень 3, «Кодовый замок»: в слове пропущены буквы.
 * Крутим колёсиком мыши барабаны и нажимаем «Открыть».
 */
let level3 = null;
const ALPHABET = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя";

function startLevel3() {
  // queue — перемешанная очередь слов, done — сколько замков открыто
  const queue = [...LEVEL3_DATA.words].sort(() => Math.random() - 0.5);
  level3 = { queue, done: 0, current: null };
  document.getElementById("gameField").innerHTML = `
    <div class="lock">
      <p class="lock-progress"></p>
      <div class="lock-icon"></div>
      <p class="lock-clue"></p>
      <div class="lock-word"></div>
      <button class="lock-open">Открыть</button>
      <button class="lock-skip">Пропустить (${LEVEL3_DATA.points.skip} баллов, ${LEVEL3_DATA.points.skipPenaltySec} сек)</button>
      <p>Крутите колёсико мыши над буквой (или кликайте по ней)</p>
    </div>`;
  document.querySelector(".lock-open").addEventListener("click", checkLock);
  document.querySelector(".lock-skip").addEventListener("click", skipLock);
  nextLock();
}

function stopLevel3() {
  level3 = null;
}

// Показывает следующее слово
function nextLock() {
  level3.current = level3.queue[level3.done];
  level3.busy = false; // пока идёт анимация, кнопка не реагирует
  document.querySelector(".lock-icon").textContent = "🔒";
  const box = document.querySelector(".lock-word");
  box.className = "lock-word"; // убираем классы прошлой анимации
  box.innerHTML = "";

  for (const char of level3.current.mask) {
    const el = document.createElement("span");
    el.className = "lock-letter";
    el.textContent = char;
    if (char === "#") {
      // пропуск превращаем в барабан
      el.classList.add("drum");
      el.textContent = "а";
      el.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault(); // чтобы не прокручивалась страница
          turnDrum(el, e.deltaY > 0 ? 1 : -1);
        },
        { passive: false },
      );
      el.addEventListener("click", () => turnDrum(el, 1));
    }
    box.appendChild(el);
  }
  document.querySelector(".lock-clue").textContent = level3.current.clue;
  document.querySelector(".lock-progress").textContent =
    `Открыто замков: ${level3.done} из ${LEVEL3_DATA.level.goal}`;
}

// Сдвигает букву по алфавиту по кругу: step = 1 вперёд, -1 назад
function turnDrum(el, step) {
  if (level3.busy) return;
  el.parentElement.classList.remove("wrong");
  const i = ALPHABET.indexOf(el.textContent);
  el.textContent = ALPHABET[(i + step + ALPHABET.length) % ALPHABET.length];
}

// Проверка слова по кнопке
function checkLock() {
  if (!level3 || level3.busy) return;
  const points = LEVEL3_DATA.points;
  const typed = [...document.querySelectorAll(".lock-letter")]
    .map((el) => el.textContent)
    .join("");
  const right = typed === level3.current.word;
  const delta = right ? points.hit : points.wrong;

  gameState.score += delta;
  showScoreChange(delta);
  if (!right) {
    gameState.timeLeft = Math.max(
      0,
      gameState.timeLeft + points.wrongPenaltySec,
    );
    showTimerPenalty(points.wrongPenaltySec);
  }
  updateHeader();

  // Анимация: добавляем класс, а само движение описано в level3.css
  const box = document.querySelector(".lock-word");
  box.classList.remove("wrong");
  void box.offsetWidth; // чтобы тряска запускалась и при второй ошибке подряд
  box.classList.add(right ? "opened" : "wrong");

  if (right) {
    openLock();
  } else if (gameState.timeLeft === 0) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
    onTimeOut();
  }
}

// Замок открыт (угадали или пропустили)
function openLock() {
  level3.done++;
  level3.busy = true;
  document.querySelector(".lock-word").classList.add("opened");
  document.querySelector(".lock-icon").textContent = "🔓";
  const last = level3.done >= LEVEL3_DATA.level.goal;
  if (last) {
    // победа: таймер больше не идёт
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }

  const current = level3;
  setTimeout(() => {
    // даём анимации проиграться
    if (level3 !== current) return;
    if (last) {
      stopLevel3();
      onLevelComplete();
    } else nextLock();
  }, 900);
}

// Пропуск: показывает ответ и открывает замок за штраф
function skipLock() {
  if (!level3 || level3.busy || gameState.paused) return;
  gameState.score += LEVEL3_DATA.points.skip;
  gameState.timeLeft = Math.max(
    0,
    gameState.timeLeft + LEVEL3_DATA.points.skipPenaltySec,
  );
  showScoreChange(LEVEL3_DATA.points.skip);
  showTimerPenalty(LEVEL3_DATA.points.skipPenaltySec);
  updateHeader();

  if (gameState.timeLeft === 0) {
    // штраф съел всё время
    clearInterval(gameState.timerId);
    gameState.timerId = null;
    onTimeOut();
    return;
  }
  const letters = document.querySelectorAll(".lock-letter");
  letters.forEach((el, i) => (el.textContent = level3.current.word[i]));
  document.querySelector(".lock-word").classList.remove("wrong");
  openLock();
}
