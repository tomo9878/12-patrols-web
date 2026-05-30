function checkReq(req, items) {
  if (!req) return true;
  const dice  = items.filter(i => i.type === 'die');
  const cubes = items.filter(i => i.type === 'cube');
  switch (req.type) {
    case 'items':   return items.length >= req.value;
    case 'cubes':   return cubes.length >= req.value;
    case 'dice':    return dice.length  >= req.value;
    case 'diceSum': return dice.reduce((s, i) => s + i.value, 0) >= req.value;
    case 'colors':  return new Set(items.map(i => i.color)).size >= req.value;
  }
  return true;
}

function getSlotReqs(slot, grid) {
  const [a, b] = slot.cells;
  const cardA = grid[a[0]][a[1]] ? CARDS[grid[a[0]][a[1]]] : null;
  const cardB = grid[b[0]][b[1]] ? CARDS[grid[b[0]][b[1]]] : null;
  return {
    reqA: cardA ? cardA.sides[slot.sideA] : null,
    reqB: cardB ? cardB.sides[slot.sideB] : null,
  };
}

function validateSlot(slot, items, grid) {
  if (items.length === 0) return false; // base rule: every patrol needs at least 1 item
  const { reqA, reqB } = getSlotReqs(slot, grid);
  return checkReq(reqA, items) && checkReq(reqB, items);
}

// Returns true if slot is adjacent to at least one placed card
function slotIsActive(slot, grid) {
  return slot.cells.some(([r, c]) => grid[r][c] !== null);
}

// Returns true if both cards adjacent to slot are placed
function slotIsMandatory(slot, grid) {
  return slot.cells.every(([r, c]) => grid[r][c] !== null);
}

function reqLabel(req) {
  if (!req) return null;
  switch (req.type) {
    case 'items':   return `アイテム≥${req.value}`;
    case 'cubes':   return `歩兵≥${req.value}`;
    case 'dice':    return `騎士≥${req.value}`;
    case 'diceSum': return `ダイス合計≥${req.value}`;
    case 'colors':  return `${req.value}色以上`;
  }
}

function reqIcon(req) {
  if (!req) return '';
  switch (req.type) {
    case 'items':   return `<span class="req-icon items">📦${req.value}</span>`;
    case 'cubes':   return `<span class="req-icon cubes">🧱${req.value}</span>`;
    case 'dice':    return `<span class="req-icon dice">🎲${req.value}</span>`;
    case 'diceSum': return `<span class="req-icon dicesum">Σ${req.value}</span>`;
    case 'colors':  return `<span class="req-icon colors">🎨${req.value}</span>`;
  }
  return '';
}
