// Card requirement types:
//   items    – total items (cubes + dice) >= value
//   cubes    – cube count >= value
//   dice     – die count >= value
//   diceSum  – sum of all die faces >= value
//   colors   – number of distinct colors >= value

const CARDS = {
  lost_canyon: {
    name: "Lost Canyon",
    image: "images/cards/lost_canyon.png",
    sides: {
      N: { type: 'cubes',   value: 3 },
      E: null,
      S: { type: 'colors',  value: 3 },
      W: { type: 'diceSum', value: 6 },
    }
  },
  green_valley: {
    name: "Green Valley",
    image: "images/cards/green_valley.png",
    sides: {
      N: null,
      E: { type: 'colors', value: 2 },
      S: { type: 'dice',   value: 1 },
      W: { type: 'items',  value: 1 },
    }
  },
  keepers_bastion: {
    name: "Keeper's Bastion",
    image: "images/cards/keepers_bastion.png",
    sides: {
      N: { type: 'colors', value: 3 },
      E: null,
      S: { type: 'colors', value: 2 },
      W: { type: 'items',  value: 2 },
    }
  },
  hilltop_ruins: {
    name: "Hilltop Ruins",
    image: "images/cards/hilltop_ruins.png",
    sides: {
      N: { type: 'colors', value: 2 },
      E: null,
      S: { type: 'cubes',  value: 3 },
      W: { type: 'items',  value: 3 },
    }
  },
  dark_marshes: {
    name: "Dark Marshes",
    image: "images/cards/dark_marshes.png",
    sides: {
      N: { type: 'cubes',   value: 1 },
      E: null,
      S: { type: 'diceSum', value: 4 },
      W: { type: 'colors',  value: 2 },
    }
  },
  wolven_forest: {
    name: "Wolven Forest",
    image: "images/cards/wolven_forest.png",
    sides: {
      N: { type: 'cubes',  value: 2 },
      E: { type: 'colors', value: 1 },
      S: null,
      W: { type: 'items',  value: 2 },
    }
  },
  wild_plains: {
    name: "Wild Plains",
    image: "images/cards/wild_plains.png",
    sides: {
      N: { type: 'diceSum', value: 3 },
      E: { type: 'items',   value: 3 },
      S: { type: 'colors',  value: 3 },
      W: null,
    }
  },
  storm_fjords: {
    name: "Storm Fjords",
    image: "images/cards/storm_fjords.png",
    sides: {
      N: null,
      E: { type: 'items',  value: 2 },
      S: { type: 'cubes',  value: 2 },
      W: { type: 'colors', value: 3 },
    }
  },
  merchants_cove: {
    name: "Merchant's Cove",
    image: "images/cards/merchants_cove.png",
    sides: {
      N: { type: 'cubes',   value: 3 },
      E: { type: 'diceSum', value: 2 },
      S: null,
      W: { type: 'colors',  value: 1 },
    }
  },
  town_square: {
    name: "Town Square",
    image: "images/cards/town_square.png",
    sides: {
      N: { type: 'colors', value: 3 },
      E: { type: 'items',  value: 2 },
      S: { type: 'colors', value: 2 },
      W: null,
    }
  },
  shepherds_green: {
    name: "Shepherd's Green",
    image: "images/cards/shepherds_green.png",
    sides: {
      N: { type: 'diceSum', value: 7 },
      E: { type: 'items',   value: 2 },
      S: { type: 'dice',    value: 1 },
      W: { type: 'items',   value: 3 },
    }
  },
  rocky_shoals: {
    name: "Rocky Shoals",
    image: "images/cards/rocky_shoals.png",
    sides: {
      N: null,
      E: { type: 'items',   value: 1 },
      S: { type: 'colors',  value: 3 },
      W: { type: 'diceSum', value: 5 },
    }
  },
};

// Patrol slot geometry
// Grid: 3x3 cards at positions [row][col]
// 12 patrol slots:
//   Horizontal h0-h5: between (r,c)-(r,c+1)
//     h0=(0,0)-(0,1), h1=(0,1)-(0,2)
//     h2=(1,0)-(1,1), h3=(1,1)-(1,2)
//     h4=(2,0)-(2,1), h5=(2,1)-(2,2)
//   Vertical v0-v5: between (r,c)-(r+1,c)
//     v0=(0,0)-(1,0), v1=(0,1)-(1,1), v2=(0,2)-(1,2)
//     v3=(1,0)-(2,0), v4=(1,1)-(2,1), v5=(1,2)-(2,2)

const PATROL_SLOTS = [
  { id: 'h0', type: 'h', cells: [[0,0],[0,1]], sideA: 'E', sideB: 'W' },
  { id: 'h1', type: 'h', cells: [[0,1],[0,2]], sideA: 'E', sideB: 'W' },
  { id: 'h2', type: 'h', cells: [[1,0],[1,1]], sideA: 'E', sideB: 'W' },
  { id: 'h3', type: 'h', cells: [[1,1],[1,2]], sideA: 'E', sideB: 'W' },
  { id: 'h4', type: 'h', cells: [[2,0],[2,1]], sideA: 'E', sideB: 'W' },
  { id: 'h5', type: 'h', cells: [[2,1],[2,2]], sideA: 'E', sideB: 'W' },
  { id: 'v0', type: 'v', cells: [[0,0],[1,0]], sideA: 'S', sideB: 'N' },
  { id: 'v1', type: 'v', cells: [[0,1],[1,1]], sideA: 'S', sideB: 'N' },
  { id: 'v2', type: 'v', cells: [[0,2],[1,2]], sideA: 'S', sideB: 'N' },
  { id: 'v3', type: 'v', cells: [[1,0],[2,0]], sideA: 'S', sideB: 'N' },
  { id: 'v4', type: 'v', cells: [[1,1],[2,1]], sideA: 'S', sideB: 'N' },
  { id: 'v5', type: 'v', cells: [[1,2],[2,2]], sideA: 'S', sideB: 'N' },
];
