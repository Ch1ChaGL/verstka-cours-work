/**
 * Логика заставки: ввод никнейма, сохранение в localStorage, переход на игру.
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

  // Сохраняем текущего игрока
  Storage.setCurrentPlayer({ nickname });

  // Переход на игру
  window.location.href = 'game.html';
});