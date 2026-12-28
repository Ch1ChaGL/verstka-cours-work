/**
 * Уровень 2 — «Словопад». Слова падают, их нужно набрать с клавиатуры.
 * Первая буква выбирает слово, дальше печатаем его до конца.
 */
// Всё состояние уровня в одном объекте. null — уровень сейчас не идёт
// «Блокнот» уровня. null значит «пусто»: уровень не запущен
let level2 = null;

// Запуск уровня: рисует поле, обнуляет состояние, включает клавиатуру и анимацию.
// words — слова на экране, target — набираемое слово, done — сколько набрано,
// sinceSpawn — секунд с появления прошлого слова (99, чтобы первое появилось сразу),
// last — время прошлого кадра, frame — номер кадра для его отмены
function startLevel2() {
  // Находим на странице игровое поле
  const field = document.getElementById("gameField");
  // Кладём внутрь счётчик, подсказку и красную полоску «пол»
  field.innerHTML = `
    <div class="level2-progress"></div>
    <div class="level2-hint">Печатайте падающие слова</div>
    <div class="level2-floor"></div>`;

  // Заполняем блокнот начальными значениями
  level2 = {
    words: [],
    target: null,
    done: 0,
    sinceSpawn: 99,
    last: performance.now(),
    frame: 0,
  };
  // С этого момента каждое нажатие клавиши вызывает onLevel2Key
  document.addEventListener("keydown", onLevel2Key);
  // Пишем «Набрано 0 из 20»
  updateLevel2Progress();
  // Просим браузер нарисовать первый кадр
  level2.frame = requestAnimationFrame(level2Tick);
}

// Остановка: отменяет анимацию и отключает клавиатуру
function stopLevel2() {
  // Если уровень и так не идёт, выходим
  if (!level2) return;
  // Отменяем следующий кадр, слова замирают
  cancelAnimationFrame(level2.frame);
  // Перестаём слушать клавиатуру
  document.removeEventListener("keydown", onLevel2Key);
  // Очищаем блокнот
  level2 = null;
}

// Плавный разгон: чем больше слов набрано, тем быстрее
function level2Lerp(from, to) {
  // начало + разница * доля пройденного (от 0 до 1)
  return from + (to - from) * (level2.done / LEVEL2_DATA.level.goal);
}

// Приводит букву к нижнему регистру и считает «ё» за «е»
const level2Norm = (s) => s.toLowerCase().replace(/ё/g, "е");

// Создаёт новое слово в случайном месте сверху
function spawnLevel2Word() {
  // Первые буквы на экране не повторяются, чтобы было ясно, какое слово набираем
  // Первые буквы слов, которые уже на экране
  const busy = level2.words.map((w) => level2Norm(w.text[0]));
  // Слова из списка, которые начинаются на другие буквы
  const pool = LEVEL2_DATA.words.filter(
    (w) => !busy.includes(level2Norm(w[0])),
  );
  // Подходящих слов нет, ничего не создаём
  if (!pool.length) return;

  // Берём случайное слово
  const text = pool[Math.floor(Math.random() * pool.length)];
  // Создаём новый блок <div>
  const el = document.createElement("div");
  // Даём ему класс, чтобы сработало оформление из level2.css
  el.className = "level2-word";
  // Пишем в блок само слово
  el.textContent = text;
  const field = document.getElementById("gameField");
  // Добавляем блок на поле, теперь его видно
  field.appendChild(el);
  // Случайное место по ширине, чтобы не вылезало за край
  el.style.left =
    Math.random() * (field.clientWidth - el.offsetWidth - 20) + 10 + "px";
  // Записываем слово в блокнот: набрано 0 букв, высота 0
  level2.words.push({ text, el, typed: 0, y: 0 });
}

// Главный цикл, выполняется каждый кадр: добавляет слова и двигает их вниз.
// dt — секунды с прошлого кадра, step — на сколько пикселей сдвинуть слово
function level2Tick(now) {
  // Уровень остановлен, кадр не нужен
  if (!level2) return;
  // ограничение шага: после alert/confirm или смены вкладки слова не «прыгают»
  // Сколько секунд прошло с прошлого кадра (не больше 0.05)
  const dt = Math.min((now - level2.last) / 1000, 0.05);
  level2.last = now;
  const speed = LEVEL2_DATA.speed;
  const field = document.getElementById("gameField");

  // Копим время с появления последнего слова
  level2.sinceSpawn += dt;
  // Пора, или экран пуст: создаём слово и обнуляем счётчик
  if (
    level2.sinceSpawn >= level2Lerp(speed.spawnStart, speed.spawnEnd) ||
    !level2.words.length
  ) {
    spawnLevel2Word();
    level2.sinceSpawn = 0;
  }

  // Высота, на которой слово считается упавшим
  const bottom = field.clientHeight - 40;
  // На сколько пикселей сдвинуть слово за этот кадр
  const step = (bottom / level2Lerp(speed.fallStart, speed.fallEnd)) * dt;

  // Проходим по каждому слову на экране
  for (const word of [...level2.words]) {
    // Опускаем слово
    word.y += step;
    word.el.style.top = word.y + "px";
    // Ниже 70% пути слово становится красным
    word.el.classList.toggle("danger", word.y > bottom * 0.7);
    // Долетело до пола: штраф
    if (word.y >= bottom) missLevel2Word(word);
    if (!level2) return; // время кончилось из-за штрафа
  }
  // Заказываем следующий кадр, так цикл и повторяется
  level2.frame = requestAnimationFrame(level2Tick);
}

// Убирает слово из списка и с экрана (cls задаёт анимацию исчезновения)
function removeLevel2Word(word, cls) {
  // Оставляем в списке все слова, кроме этого
  level2.words = level2.words.filter((w) => w !== word);
  // Если именно его печатали, снимаем выбор
  if (level2.target === word) level2.target = null;
  // Включаем анимацию исчезновения
  word.el.classList.add(cls);
  // Через 0.3 секунды удаляем блок со страницы
  setTimeout(() => word.el.remove(), 300);
}

// Слово упало: штраф по баллам и времени; если время кончилось, конец игры
function missLevel2Word(word) {
  const points = LEVEL2_DATA.points;
  removeLevel2Word(word, "missed");

  // Отнимаем баллы (miss отрицательный)
  gameState.score += points.miss;
  // Отнимаем секунды, но не опускаемся ниже нуля
  gameState.timeLeft = Math.max(0, gameState.timeLeft + points.missPenaltySec);
  // Всплывашки «-5» и «-3 сек», функции лежат в game.js
  showScoreChange(points.miss);
  showTimerPenalty(points.missPenaltySec);
  // Обновляем баллы и таймер в шапке
  updateHeader();

  // Время кончилось: останавливаем таймер и уровень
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
  // Ctrl, Alt, Shift, стрелки и т. п. не обрабатываем
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    (e.key.length > 1 && e.key !== "Escape" && e.key !== "Backspace")
  )
    return;
  // Отменяем обычное действие браузера на эту клавишу
  e.preventDefault();
  const hint = document.querySelector(".level2-hint");

  // Esc или Backspace — отменить выбранное слово
  // Отмена выбора: сбрасываем набранные буквы
  if (e.key === "Escape" || e.key === "Backspace") {
    const t = level2.target;
    if (t) {
      t.typed = 0;
      paintLevel2Word(t);
      level2.target = null;
    }
    return;
  }
  // Нажата латинская буква: значит, не та раскладка
  if (/[a-z]/i.test(e.key)) {
    hint.textContent = "Переключите раскладку на русскую";
    return;
  }
  hint.textContent = "Печатайте падающие слова";

  // Нажатая буква в «одинаковом» виде
  const key = level2Norm(e.key);
  // Берём выбранное слово, а если его нет, ищем по первой букве
  const word =
    level2.target || level2.words.find((w) => level2Norm(w.text[0]) === key);
  // Такого слова нет, ничего не делаем
  if (!word) return;

  // Буква не та: трясём слово и выходим
  if (level2Norm(word.text[word.typed]) !== key) {
    word.el.classList.add("shake");
    setTimeout(() => word.el.classList.remove("shake"), 300);
    return;
  }
  // Буква верная: запоминаем, что печатаем это слово
  level2.target = word;
  // Набрано на одну букву больше
  word.typed++;
  // Перекрашиваем
  paintLevel2Word(word);
  // Набраны все буквы: слово поймано
  if (word.typed === word.text.length) completeLevel2Word(word);
}

// Красит набранную часть слова (тег <b>) и выделяет выбранное слово
function paintLevel2Word(word) {
  // slice режет слово: набранная часть в <b> (зелёная), остальное как есть
  word.el.innerHTML = `<b>${word.text.slice(0, word.typed)}</b>${word.text.slice(word.typed)}`;
  // Синяя рамка у выбранного слова
  word.el.classList.toggle("target", word.typed > 0);
}

// Слово набрано: +баллы, обновление счётчика, проверка победы
function completeLevel2Word(word) {
  // Убираем пойманное слово
  removeLevel2Word(word, "caught");
  // Набрано на одно слово больше
  level2.done++;
  // Начисляем баллы
  gameState.score += LEVEL2_DATA.points.perWord;
  showScoreChange(LEVEL2_DATA.points.perWord);
  updateHeader();
  updateLevel2Progress();

  // Набрали нужное количество: уровень пройден
  if (level2.done >= LEVEL2_DATA.level.goal) {
    stopLevel2();
    onLevelComplete();
  }
}

// Обновляет надпись «Набрано N из M»
function updateLevel2Progress() {
  // Находим счётчик и пишем в него новый текст
  document.querySelector(".level2-progress").textContent =
    `Набрано ${level2.done} из ${LEVEL2_DATA.level.goal}`;
}
