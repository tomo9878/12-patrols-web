// ── Board layout mapping ──────────────────────────────────────
// CSS grid: 5 cols × 5 rows
// Cards at odd positions (1,3,5), patrols at even (2,4)
//
//  col:   1      2      3      4      5
// row1: [0,0]  [h0]  [0,1]  [h1]  [0,2]
// row2: [v0]         [v1]         [v2]
// row3: [1,0]  [h2]  [1,1]  [h3]  [1,2]
// row4: [v3]         [v4]         [v5]
// row5: [2,0]  [h4]  [2,1]  [h5]  [2,2]

function cellToGrid(row, col) {
  return { gridRow: row * 2 + 1, gridCol: col * 2 + 1 };
}

function renderBoard() {
  const board = document.getElementById('board');
  board.innerHTML = '';

  // Card cells
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const el = document.createElement('div');
      el.className = 'cell card-cell';
      el.dataset.row = r;
      el.dataset.col = c;
      const { gridRow, gridCol } = cellToGrid(r, c);
      el.style.gridRow = gridRow;
      el.style.gridColumn = gridCol;

      const cardId = state.grid[r][c];
      if (cardId) {
        el.innerHTML = `<img src="${CARDS[cardId].image}" alt="${CARDS[cardId].name}" draggable="false">`;
        el.classList.add('has-card');
      } else {
        el.classList.add('empty-card');
        el.innerHTML = `<span class="empty-label">?</span>`;
        el.classList.toggle('drop-target',
          state.selection?.from === 'hand' && canPlaceCardAt(r, c));
      }
      board.appendChild(el);
    }
  }

  // Patrol slots
  for (const slot of PATROL_SLOTS) {
    const el = document.createElement('div');
    el.className = 'cell patrol-cell';
    el.dataset.slot = slot.id;
    el.classList.add(slot.type === 'h' ? 'patrol-h' : 'patrol-v');

    const [[r0, c0], [r1, c1]] = slot.cells;
    if (slot.type === 'h') {
      el.style.gridRow = r0 * 2 + 1;
      el.style.gridColumn = c0 * 2 + 2;
    } else {
      el.style.gridRow = r0 * 2 + 2;
      el.style.gridColumn = c0 * 2 + 1;
    }

    const items = state.patrols[slot.id];
    const active = slotIsActive(slot, state.grid);
    const mandatory = state.mandatorySlots.has(slot.id);
    const valid = active && items.length > 0 && validateSlot(slot, items, state.grid);
    const invalid = active && items.length > 0 && !validateSlot(slot, items, state.grid);

    el.classList.toggle('slot-active', active);
    el.classList.toggle('slot-mandatory', mandatory);
    el.classList.toggle('slot-valid', valid);
    el.classList.toggle('slot-invalid', invalid);
    el.classList.toggle('drop-target', state.selection?.from === 'pool' && active);

    el.innerHTML = renderPatrolContents(slot, items);
    board.appendChild(el);
  }
}

function renderPatrolContents(slot, items) {
  const { reqA, reqB } = getSlotReqs(slot, state.grid);
  const reqs = [reqA, reqB].filter(Boolean);
  const active = slotIsActive(slot, state.grid);

  let html = '<div class="patrol-inner">';

  // Placed items
  if (items.length > 0) {
    const satisfied = validateSlot(slot, items, state.grid);
    if (satisfied) html += '<div class="slot-check">✓</div>';
    html += '<div class="patrol-items">';
    for (const item of items) {
      if (item.type === 'die') {
        html += `<div class="item die color-${item.color}" title="${item.color} ダイス(${item.value})">${item.value}</div>`;
      } else {
        html += `<div class="item cube color-${item.color}" title="${item.color} キューブ"></div>`;
      }
    }
    html += '</div>';
  } else if (active) {
    html += '<div class="patrol-empty-hint">+</div>';
  }

  // Requirements (shown below items)
  if (active) {
    html += '<div class="patrol-reqs">';
    if (reqs.length > 0) {
      for (const req of reqs) html += reqIcon(req);
    } else if (slotIsMandatory(slot, state.grid)) {
      // No explicit requirements but still needs ≥1 item
      html += '<span class="req-icon items">≥1</span>';
    }
    html += '</div>';
  }

  html += '</div>';
  return html;
}

function renderHand() {
  const el = document.getElementById('hand');
  el.innerHTML = '';
  for (const cardId of state.hand) {
    const card = CARDS[cardId];
    const div = document.createElement('div');
    div.className = 'hand-card';
    div.dataset.cardId = cardId;
    div.classList.toggle('selected', state.selection?.data?.id === cardId);
    div.innerHTML = `<img src="${card.image}" alt="${card.name}"><span class="card-name">${card.name}</span>`;
    el.appendChild(div);
  }

  const remaining = document.getElementById('deck-count');
  if (remaining) remaining.textContent = `デッキ残り: ${state.deck.length}枚`;
}

function renderPool() {
  const diceEl  = document.getElementById('pool-dice');
  const cubesEl = document.getElementById('pool-cubes');
  diceEl.innerHTML = '';
  cubesEl.innerHTML = '';

  for (const die of state.pool.dice) {
    const div = document.createElement('div');
    div.className = `item die color-${die.color}${die.used ? ' used' : ''}`;
    div.dataset.itemId = die.id;
    div.dataset.itemType = 'die';
    div.textContent = die.value;
    div.title = `${die.color} ダイス (${die.value})`;
    div.classList.toggle('selected', state.selection?.data?.id === die.id);
    if (!die.used) div.classList.add('clickable');
    diceEl.appendChild(div);
  }

  for (const cube of state.pool.cubes) {
    const div = document.createElement('div');
    div.className = `item cube color-${cube.color}${cube.used ? ' used' : ''}`;
    div.dataset.itemId = cube.id;
    div.dataset.itemType = 'cube';
    div.title = `${cube.color} キューブ`;
    div.classList.toggle('selected', state.selection?.data?.id === cube.id);
    if (!cube.used) div.classList.add('clickable');
    cubesEl.appendChild(div);
  }
}

function renderStatus() {
  const msgEl = document.getElementById('message');
  if (!msgEl) return;
  const hasSelection = !!state.selection;
  const hasMandatory = state.mandatorySlots.size > 0;

  if (state.phase === 'won') {
    msgEl.innerHTML = '<span class="msg-win">🎉 勝利！全12巡回を配置成功！</span>';
  } else if (state.phase === 'lost') {
    msgEl.innerHTML = '<span class="msg-lose">💀 敗北。要件を満たせません。</span>';
  } else if (hasMandatory) {
    msgEl.innerHTML = `<span class="msg-warn">⚠️ 強制: 黄色スロットを埋めてください (${state.mandatorySlots.size}箇所)</span>`;
  } else if (state.selection?.from === 'hand') {
    msgEl.innerHTML = `<span class="msg-info">📍 カードを配置する場所をクリック</span>`;
  } else if (state.selection?.from === 'pool') {
    msgEl.innerHTML = `<span class="msg-info">📍 アイテムを置くスロットをクリック</span>`;
  } else if (state.cardsPlaced >= 9) {
    msgEl.innerHTML = `<span class="msg-info">全カード配置済み — 残りのスロットを埋めて勝利を目指せ！</span>`;
  } else {
    msgEl.innerHTML = `<span class="msg-info">カード配置: ${state.cardsPlaced}/9 | 巡回: ${Object.values(state.patrols).filter(p=>p.length>0).length}/12</span>`;
  }
}

function renderAll() {
  renderBoard();
  renderHand();
  renderPool();
  renderStatus();
}

function canPlaceCardAt(row, col) {
  if (state.grid[row][col] !== null) return false;
  if (state.cardsPlaced === 0) return true;
  // Must be adjacent to an existing card
  const neighbors = [[row-1,col],[row+1,col],[row,col-1],[row,col+1]];
  return neighbors.some(([r,c]) =>
    r >= 0 && r < 3 && c >= 0 && c < 3 && state.grid[r][c] !== null);
}
