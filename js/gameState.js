const COLORS = ['light', 'medium', 'dark'];

const state = {
  grid: [[null,null,null],[null,null,null],[null,null,null]], // grid[row][col] = cardId | null
  patrols: {},        // slotId -> [{type, color, value?}]
  hand: [],           // up to 3 cardIds
  deck: [],           // remaining cardIds
  unusedCards: [],    // 3 cards not used this game
  pool: {
    dice: [],         // {id, color, value}
    cubes: [],        // {id, color}
  },
  selection: null,    // {from:'hand'|'pool', data} — what is currently selected
  cardsPlaced: 0,
  phase: 'setup',    // 'setup' | 'playing' | 'won' | 'lost'
  mandatorySlots: new Set(), // slots that must be filled before next card
};

function initPool() {
  state.pool.dice  = [];
  state.pool.cubes = [];
  let id = 0;
  for (const color of COLORS) {
    for (let i = 0; i < 3; i++) {
      const value = Math.ceil(Math.random() * 6);
      state.pool.dice.push({ id: `d${id++}`, type: 'die', color, value, used: false });
    }
  }
  id = 0;
  for (const color of COLORS) {
    for (let i = 0; i < 3; i++) {
      state.pool.cubes.push({ id: `c${id++}`, type: 'cube', color, used: false });
    }
  }
}

function initPatrols() {
  state.patrols = {};
  for (const slot of PATROL_SLOTS) state.patrols[slot.id] = [];
}

function newGame() {
  const allIds = Object.keys(CARDS);
  const shuffled = allIds.sort(() => Math.random() - 0.5);
  state.unusedCards = shuffled.slice(9);
  state.deck = shuffled.slice(0, 9);

  state.grid = [[null,null,null],[null,null,null],[null,null,null]];
  state.hand = [];
  state.selection = null;
  state.cardsPlaced = 0;
  state.phase = 'playing';
  state.mandatorySlots = new Set();

  initPool();
  initPatrols();
  dealToHand(3);
}

function dealToHand(n) {
  for (let i = 0; i < n && state.deck.length > 0; i++) {
    state.hand.push(state.deck.shift());
  }
}

function placeCard(cardId, row, col) {
  state.grid[row][col] = cardId;
  state.hand.splice(state.hand.indexOf(cardId), 1);
  state.cardsPlaced++;
  dealToHand(1);
  updateMandatorySlots();
}

function updateMandatorySlots() {
  state.mandatorySlots = new Set();
  for (const slot of PATROL_SLOTS) {
    if (slotIsMandatory(slot, state.grid) && state.patrols[slot.id].length === 0) {
      state.mandatorySlots.add(slot.id);
    }
  }
}

function placeItemInSlot(slotId, item) {
  const patrol = state.patrols[slotId];
  patrol.push({ type: item.type, color: item.color, value: item.value ?? null });
  item.used = true;
  state.mandatorySlots.delete(slotId);
  // Re-check if any mandatory remain
  updateMandatorySlots();
}

function spendItemToChangeDie(targetDie, newValue) {
  // Find one unused item (cube or die, not targetDie) to spend
  const spendable = [...state.pool.cubes, ...state.pool.dice]
    .find(i => !i.used && i.id !== targetDie.id);
  if (!spendable) return false;
  spendable.used = true;
  targetDie.value = newValue;
  return true;
}

function getAvailableDice()  { return state.pool.dice.filter(d => !d.used); }
function getAvailableCubes() { return state.pool.cubes.filter(c => !c.used); }

function checkWin() {
  if (state.cardsPlaced < 9) return false;
  for (const slot of PATROL_SLOTS) {
    const items = state.patrols[slot.id];
    if (items.length === 0) return false;
    if (!validateSlot(slot, items, state.grid)) return false;
  }
  return true;
}

function checkLoss() {
  // Loss: mandatory slots exist but no items remain to fill them
  if (state.mandatorySlots.size > 0) {
    const hasItems = getAvailableDice().length > 0 || getAvailableCubes().length > 0;
    if (!hasItems) return true;
  }
  return false;
}
