/**
 * Модальное окно вместо alert и confirm.
 * alert останавливал всю игру сам, а модалка нет, поэтому действие
 * «что делать дальше» передаём функцией onOk.
 */
function showModal(text, onOk, onCancel) {
  document.querySelector('.modal-overlay')?.remove(); // одно окно за раз

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <p class="modal-text"></p>
      <button class="modal-ok">ОК</button>
      ${onCancel ? '<button class="modal-cancel">Отмена</button>' : ''}
    </div>`;
  overlay.querySelector('.modal-text').textContent = text;

  const close = action => () => { overlay.remove(); action(); };
  overlay.querySelector('.modal-ok').addEventListener('click', close(onOk));
  overlay.querySelector('.modal-cancel')?.addEventListener('click', close(onCancel));

  document.body.appendChild(overlay);
  overlay.querySelector('.modal-ok').focus();
}
