/**
 * Логика заставки: ввод никнейма, сохранение в localStorage, переход на игру.
 * Секретный вход в админку — тройной клик по букве «В».
 */

const authForm = document.getElementById('authForm');
const nicknameInput = document.getElementById('nickname');
const errorMsg = document.getElementById('errorMsg');

// Подставить сохранённый никнейм при повторном заходе
const savedPlayer = Storage.getCurrentPlayer();
if (savedPlayer && savedPlayer.nickname) {
  nicknameInput.value = savedPlayer.nickname;
}

// Отправка формы
authForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const nickname = nicknameInput.value.trim();

  if (nickname.length < 5) {
    errorMsg.textContent = 'Введи никнейм (минимум 5 символа)';
    return;
  }

  Storage.setCurrentPlayer({ nickname });
  window.location.href = 'game.html';
});

// ===== Секретный вход в админку: тройной клик по «В» =====
const secretLetter = document.getElementById('secretLetter');
const adminBlock = document.getElementById('adminBlock');

let clickCount = 0;
let clickTimer = null;

secretLetter.addEventListener('click', () => {
  clickCount++;

  // Сбрасываем счётчик, если пауза между кликами > 600 мс
  clearTimeout(clickTimer);
  clickTimer = setTimeout(() => {
    clickCount = 0;
  }, 600);

  // Три клика подряд → показать/скрыть админку
  if (clickCount === 3) {
    clickCount = 0;
    clearTimeout(clickTimer);
    adminBlock.classList.toggle('visible');
  }
});