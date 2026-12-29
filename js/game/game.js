/**
 * Общая логика игры: состояние, шапка, таймер, переключение уровней,
 * общие всплывашки (штраф таймера, изменение баллов).
 */

const gameState = {
  nickname: "",
  score: 0,
  currentLevel: 0,
  timeLeft: 0,
  timeLimit: 0,
  timerId: null,
  levelData: null,
  adminMode: false, // режим проверки: результат не сохраняется
  paused: false,
};

// Реестр уровней
const LEVELS = {
  1: LEVEL1_DATA,
  2: LEVEL2_DATA,
  3: LEVEL3_DATA,
};

// ===== Инициализация =====
function initGame() {
  const player = Storage.getCurrentPlayer();
  gameState.nickname = player ? player.nickname : "Игрок";
  document.getElementById("playerName").textContent = gameState.nickname;

  document.getElementById("finishBtn").addEventListener("click", finishLevel);

  // game.html?level=2 — быстрый запуск нужного уровня для проверки
  const asked = Number(new URLSearchParams(location.search).get("level"));
  gameState.adminMode = Boolean(LEVELS[asked]);
  if (gameState.adminMode) {
    document.getElementById("playerName").textContent =
      "🛠 Режим проверки - Админ";
  }
  startLevel(gameState.adminMode ? asked : 1);
}

// ===== Запуск уровня =====
function startLevel(levelNumber) {
  const levelData = LEVELS[levelNumber];

  if (!levelData) {
    console.error("Уровень", levelNumber, "не найден");
    return;
  }

  if (gameState.timerId) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }

  stopLevel2();
  stopLevel3();

  gameState.currentLevel = levelNumber;
  gameState.timeLeft = levelData.level.timeLimit;
  gameState.timeLimit = levelData.level.timeLimit;
  gameState.levelData = null;

  const field = document.getElementById("gameField");
  field.innerHTML = "";

  updateHeader();
  startTimer();

  if (levelNumber === 1) {
    startLevel1();
  } else if (levelNumber === 2) {
    startLevel2();
  } else if (levelNumber === 3) {
    startLevel3();
  }
}

// Единственное место, где результат сохраняется
function saveResult() {
  if (gameState.adminMode) return;
  Storage.saveResult({
    nickname: gameState.nickname,
    score: gameState.score,
    level: gameState.currentLevel,
  });
}

// Приписка для окон
function savedText() {
  return gameState.adminMode
    ? "Админ-режим: результат не сохранён."
    : "Результат сохранён.";
}

// ===== Шапка =====
function updateHeader() {
  document.getElementById("levelNum").textContent = gameState.currentLevel;
  document.getElementById("score").textContent = gameState.score;
  updateTimerUI();
}

// ===== Таймер =====
function startTimer() {
  gameState.timerId = setInterval(() => {
    gameState.timeLeft--;
    updateTimerUI();

    if (gameState.timeLeft <= 0) {
      clearInterval(gameState.timerId);
      gameState.timerId = null;
      onTimeOut();
    }
  }, 1000);
}

function updateTimerUI() {
  const timerEl = document.getElementById("timer");
  const barEl = document.getElementById("timerBar");

  if (!timerEl || !barEl) return;

  timerEl.textContent = gameState.timeLeft;

  const percent = (gameState.timeLeft / gameState.timeLimit) * 100;
  barEl.style.width = percent + "%";

  timerEl.classList.remove("green", "yellow", "red");
  barEl.classList.remove("green", "yellow", "red");

  if (percent > 50) {
    timerEl.classList.add("green");
    barEl.classList.add("green");
  } else if (percent > 25) {
    timerEl.classList.add("yellow");
    barEl.classList.add("yellow");
  } else {
    timerEl.classList.add("red");
    barEl.classList.add("red");
  }
}

function onTimeOut() {
  stopLevel2();
  stopLevel3();

  saveResult();

  gameState.timerId = null;
  showModal(
    `⏰ Время вышло! Уровень провален. ${savedText()}`,
    () => (window.location.href = "rating.html"),
  );
}

// ===== Бонус за скорость =====
function getSpeedBonus(timeLeft, speedBonus) {
  if (!speedBonus || !speedBonus.length) return 0;

  for (const item of speedBonus) {
    if (timeLeft >= item.threshold) {
      return item.points;
    }
  }
  return 0;
}

// ===== Завершение игры досрочно =====
function finishLevel() {
  if (!gameState.timerId) return; // уровень уже закончился

  // пауза, пока открыто окно
  gameState.paused = true;
  // clearInterval(gameState.timerId);
  // gameState.timerId = null;

  const question = gameState.adminMode
    ? "Завершить игру? Админ-режим: результат не сохранится."
    : "Завершить игру? Результат будет сохранён.";
  showModal(question, endGame, () => {
    // gameState.paused = false;
    // startTimer();
  });
}

function endGame() {
  gameState.paused = false;
  stopLevel2();
  stopLevel3();

  if (gameState.timerId) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }

  // Сохраняем результат
  saveResult();

  showModal(
    `Игра завершена. ${savedText()}`,
    () => (window.location.href = "index.html"),
  );
}

// ===== Успешное прохождение уровня =====
function onLevelComplete() {
  if (gameState.timerId) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
  gameState.paused = false;

  const level = LEVELS[gameState.currentLevel].level;
  const bonus = getSpeedBonus(gameState.timeLeft, level.speedBonus);

  let text = "🎉 Уровень пройден!";
  if (bonus > 0) {
    gameState.score += bonus;
    updateHeader();
    showScoreChange(bonus);
    text += ` Бонус за скорость: +${bonus} баллов.`;
  }

  // следующий уровень начнётся только после нажатия «ОК»
  showModal(text, () => {
    if (LEVELS[gameState.currentLevel + 1]) {
      startLevel(gameState.currentLevel + 1);
    } else {
      onGameComplete();
    }
  });
}

function onGameComplete() {
  saveResult();
  showModal(
    `🏆 Игра завершена! ${savedText()}`,
    () => (window.location.href = "rating.html"),
  );
}

// ===== Общие всплывашки =====

/**
 * Показывает всплывашку штрафа/бонуса времени над таймером.
 * @param {number} seconds — например, -2
 */
function showTimerPenalty(seconds) {
  const timerBlock = document.querySelector(".timer-block");
  if (!timerBlock) return;

  const penalty = document.createElement("span");
  penalty.className = "timer-penalty";
  penalty.textContent = `${seconds} сек`;

  timerBlock.appendChild(penalty);
  setTimeout(() => penalty.remove(), 1000);
}

/**
 * Показывает всплывашку изменения баллов рядом с плашкой «Баллы».
 * @param {number} delta — например, +10 или -5
 * @param {number} delay — задержка в мс (по умолчанию 0)
 */
function showScoreChange(delta, delay = 0) {
  setTimeout(() => {
    const scoreEl = document.querySelector(".score");
    if (!scoreEl) return;

    const popup = document.createElement("span");
    popup.className = "score-popup " + (delta > 0 ? "positive" : "negative");
    popup.textContent = (delta > 0 ? "+" : "") + delta;

    scoreEl.appendChild(popup);
    setTimeout(() => popup.remove(), 1000);
  }, delay);
}

// ===== Старт =====
document.addEventListener("DOMContentLoaded", initGame);
