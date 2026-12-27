/**
 * Страница рейтинга: читает результаты из localStorage и рисует карточки.
 * По умолчанию — только первые 10, кнопка «Показать все» открывает остальные.
 */

const RATING_LIMIT = 10;

function renderRating(showAll = false) {
  const rating = Storage.getRating();
  const list = document.getElementById('ratingList');
  const empty = document.getElementById('ratingEmpty');
  const showAllBtn = document.getElementById('showAllBtn');

  list.innerHTML = '';

  if (!rating.length) {
    list.style.display = 'none';
    empty.style.display = 'block';
    showAllBtn.style.display = 'none';
    return;
  }

  list.style.display = 'flex';
  empty.style.display = 'none';

  const visible = showAll ? rating : rating.slice(0, RATING_LIMIT);

  visible.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'rating-card';
    if (index === 0) card.classList.add('top-1');
    if (index === 1) card.classList.add('top-2');
    if (index === 2) card.classList.add('top-3');

    let place = (index + 1).toString();
    if (index === 0) place = '🥇';
    else if (index === 1) place = '🥈';
    else if (index === 2) place = '🥉';

    const date = item.date ? formatDate(item.date) : '—';
    const level = item.level || '—';

    card.innerHTML = `
      <div class="rating-place">${place}</div>
      <div class="rating-info">
        <div class="rating-name">${escapeHtml(item.nickname || 'Игрок')}</div>
        <div class="rating-meta">Уровень ${level} · ${date}</div>
      </div>
      <div class="rating-score">${item.score}</div>
    `;

    list.appendChild(card);
  });

  // Кнопка «Показать все» — только если записей больше лимита и ещё не показаны все
  if (!showAll && rating.length > RATING_LIMIT) {
    showAllBtn.style.display = 'inline-block';
    showAllBtn.textContent = `Показать все (${rating.length})`;
  } else {
    showAllBtn.style.display = 'none';
  }
}

// ===== Форматирование даты =====
function formatDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '—';

  const pad = n => n.toString().padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ===== Защита от HTML-инъекций =====
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== Старт =====
document.addEventListener('DOMContentLoaded', () => {
  renderRating(false);

  document.getElementById('showAllBtn').addEventListener('click', () => {
    renderRating(true);
  });
});



// ===== Кнопка «Наверх» =====
function initBtnUp() {
  const btnUp = document.getElementById('btnUp');
  if (!btnUp) return;

  // Показывать кнопку при прокрутке > 200px
  window.addEventListener('scroll', () => {
    if (window.scrollY > 200) {
      btnUp.classList.add('visible');
    } else {
      btnUp.classList.remove('visible');
    }
  });

  // Клик — наверх
  btnUp.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// Вызвать после загрузки
document.addEventListener('DOMContentLoaded', initBtnUp);