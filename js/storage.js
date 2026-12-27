/**
 * Класс для работы с localStorage.
 * Хранит:
 *  - текущего игрока (currentPlayer) — { nickname }
 *  - список результатов (players) — [{ nickname, score, level, date }]
 */
class Storage {
  // Ключи в localStorage
  static KEY_CURRENT = 'currentPlayer';
  static KEY_PLAYERS = 'players';

  // ----- Текущий игрок -----
  static getCurrentPlayer() {
    try {
      const raw = localStorage.getItem(Storage.KEY_CURRENT);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.error('Ошибка чтения currentPlayer:', e);
      return null;
    }
  }

  static setCurrentPlayer(player) {
    localStorage.setItem(Storage.KEY_CURRENT, JSON.stringify(player));
  }

  static clearCurrentPlayer() {
    localStorage.removeItem(Storage.KEY_CURRENT);
  }

  // ----- Результаты / рейтинг -----
  static getPlayers() {
    try {
      const raw = localStorage.getItem(Storage.KEY_PLAYERS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Ошибка чтения players:', e);
      return [];
    }
  }

  static savePlayers(players) {
    localStorage.setItem(Storage.KEY_PLAYERS, JSON.stringify(players));
  }

  /**
   * Добавить результат игрока.
   * @param {Object} result { nickname, score, level }
   */
  static saveResult(result) {
    const players = Storage.getPlayers();
    players.push({
      ...result,
      date: new Date().toISOString()
    });
    Storage.savePlayers(players);
  }

  /**
   * Рейтинг (по убыванию баллов).
   */
  static getRating() {
    return Storage.getPlayers().sort((a, b) => b.score - a.score);
  }
}