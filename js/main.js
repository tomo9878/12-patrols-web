document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-new-game').addEventListener('click', startNewGame);
  document.getElementById('board').addEventListener('click', onBoardClick);
  document.getElementById('hand').addEventListener('click', onHandClick);
  document.getElementById('pool-dice').addEventListener('click', onPoolClick);
  document.getElementById('pool-cubes').addEventListener('click', onPoolClick);

  // Card preview on hover
  const preview = document.getElementById('card-preview');
  const previewImg = document.getElementById('card-preview-img');
  const previewName = document.getElementById('card-preview-name');

  document.getElementById('hand').addEventListener('mouseover', e => {
    const card = e.target.closest('.hand-card');
    if (!card) return;
    const cardId = card.dataset.cardId;
    const cardData = CARDS[cardId];
    previewImg.src = cardData.image;
    previewName.textContent = cardData.name;

    // Position preview next to the hovered card
    const rect = card.getBoundingClientRect();
    const previewH = 330; // approx height of preview
    let top = rect.top + rect.height / 2 - previewH / 2;
    top = Math.max(60, Math.min(top, window.innerHeight - previewH - 10));
    preview.style.top = top + 'px';
    preview.style.transform = 'none';

    preview.classList.remove('hidden');
  });

  document.getElementById('hand').addEventListener('mouseleave', () => {
    preview.classList.add('hidden');
  });

  startNewGame();
});

function startNewGame() {
  newGame();
  renderAll();
}

// ── Hand click ────────────────────────────────────────────────
function onHandClick(e) {
  if (state.phase !== 'playing') return;
  const cardEl = e.target.closest('.hand-card');
  if (!cardEl) return;

  const cardId = cardEl.dataset.cardId;

  if (state.mandatorySlots.size > 0) {
    showMessage('先に必須スロットを埋めてください');
    return;
  }

  if (state.selection?.data?.id === cardId) {
    state.selection = null; // deselect
  } else {
    state.selection = { from: 'hand', data: { id: cardId } };
  }
  renderAll();
}

// ── Pool click ────────────────────────────────────────────────
function onPoolClick(e) {
  if (state.phase !== 'playing') return;
  const itemEl = e.target.closest('.item.clickable');
  if (!itemEl) return;

  const itemId = itemEl.dataset.itemId;
  const itemType = itemEl.dataset.itemType;
  const pool = itemType === 'die' ? state.pool.dice : state.pool.cubes;
  const item = pool.find(i => i.id === itemId);
  if (!item || item.used) return;

  if (state.selection?.data?.id === itemId) {
    state.selection = null;
  } else {
    state.selection = { from: 'pool', data: item };
  }
  renderAll();
}

// ── Board click ───────────────────────────────────────────────
function onBoardClick(e) {
  if (state.phase !== 'playing') return;

  // Click on card cell → place selected hand card
  const cardCell = e.target.closest('.card-cell.drop-target');
  if (cardCell && state.selection?.from === 'hand') {
    const row = parseInt(cardCell.dataset.row);
    const col = parseInt(cardCell.dataset.col);
    placeCard(state.selection.data.id, row, col);
    state.selection = null;
    checkGameEnd();
    renderAll();
    return;
  }

  // Click on patrol slot → place selected pool item
  const patrolCell = e.target.closest('.patrol-cell.drop-target');
  if (patrolCell && state.selection?.from === 'pool') {
    const slotId = patrolCell.dataset.slot;
    placeItemInSlot(slotId, state.selection.data);
    state.selection = null;
    checkGameEnd();
    renderAll();
    return;
  }

  // Click on placed item in patrol → open change-die modal
  const itemEl = e.target.closest('.item.die');
  if (itemEl && !itemEl.closest('.pool-area')) {
    openChangeDieModal(itemEl);
    return;
  }

  // Deselect on empty click
  if (!e.target.closest('.hand-card') && !e.target.closest('.item')) {
    state.selection = null;
    renderAll();
  }
}

// ── Change die value ──────────────────────────────────────────
let pendingDieChange = null; // { slotId, itemIndex }

function openChangeDieModal(itemEl) {
  const patrolCell = itemEl.closest('.patrol-cell');
  if (!patrolCell) return;
  const slotId = patrolCell.dataset.slot;
  const patrol = state.patrols[slotId];
  const dieItems = patrol.map((item, i) => ({ item, i })).filter(x => x.item.type === 'die');

  const available = getAvailableDice().length + getAvailableCubes().length;
  if (available === 0) {
    showMessage('消費できるアイテムがありません');
    return;
  }

  // Find which die in the patrol was clicked (simplified: pick first die)
  const dieIndex = dieItems[0]?.i;
  if (dieIndex === undefined) return;

  pendingDieChange = { slotId, itemIndex: dieIndex };

  const modal = document.getElementById('modal');
  const currentVal = patrol[dieIndex].value;
  modal.innerHTML = `
    <div class="modal-box">
      <h3>ダイス目を変更</h3>
      <p>未使用アイテム1個を消費して、ダイスの目を変更できます</p>
      <p>現在の値: <strong>${currentVal}</strong></p>
      <div class="die-picker">
        ${[1,2,3,4,5,6].map(v =>
          `<button class="die-val-btn${v===currentVal?' current':''}" data-val="${v}">${v}</button>`
        ).join('')}
      </div>
      <button id="modal-cancel">キャンセル</button>
    </div>
  `;
  modal.classList.remove('hidden');

  modal.querySelectorAll('.die-val-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      applyDieChange(parseInt(btn.dataset.val));
    });
  });
  document.getElementById('modal-cancel').addEventListener('click', closeModal);
}

function applyDieChange(newValue) {
  if (!pendingDieChange) return;
  const { slotId, itemIndex } = pendingDieChange;
  const item = state.patrols[slotId][itemIndex];

  // Spend one unused item
  const spendable = [...state.pool.cubes, ...state.pool.dice].find(i => !i.used);
  if (!spendable) { closeModal(); return; }
  spendable.used = true;
  item.value = newValue;

  pendingDieChange = null;
  closeModal();
  renderAll();
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  pendingDieChange = null;
}

function onChangeDie() {
  // Triggered by button if needed
}

function checkGameEnd() {
  if (checkWin()) {
    state.phase = 'won';
  } else if (checkLoss()) {
    state.phase = 'lost';
  }
}

function showMessage(msg) {
  const el = document.getElementById('message');
  if (el) el.innerHTML = `<span class="msg-warn">${msg}</span>`;
  setTimeout(() => renderStatus(), 2000);
}
