let cellSize = 10;
let columnCount;
let rowCount;

let currentCells = [];
let nextCells = [];

const dna = ["a", "t", "c", "g"];
let letters = [];
let trail = [];

const traits = {
  a: { stability: 0.01, fade: 0.95, boldBias: 0.6 },  // stable, holds form
  t: { stability: 0.06, fade: 0.75, boldBias: 0.2 },  // fragile, disappears quickly
  c: { stability: 0.12, fade: 0.85, boldBias: 0.5 },  // adaptive, mutates easily
  g: { stability: 0.02, fade: 0.97, boldBias: 0.4 }   // persistent in decay
};

let time = 0;

// Click parameters
const CLICK_SEED_LIMIT = 5;
const CLICK_COOLDOWN = 100; // ms
let lastClickTime = 0;

function setup() {
  frameRate(15);
  createCanvas(370, 370);

  columnCount = floor(width / cellSize);
  rowCount = floor(height / cellSize);

  for (let c = 0; c < columnCount; c++) {
    currentCells[c] = [];
    nextCells[c] = [];
    letters[c] = [];
    trail[c] = [];
    for (let r = 0; r < rowCount; r++) {
      currentCells[c][r] = 0; // start empty
      nextCells[c][r] = 0;
      letters[c][r] = "-";
      trail[c][r] = [];
    }
  }

  noLoop(); // wait for first click
}

function draw() {
  time += 0.05;
  generate();

  background(255);
  textSize(cellSize);
  textAlign(CENTER, CENTER);

  for (let c = 0; c < columnCount; c++) {
    for (let r = 0; r < rowCount; r++) {
      let x = c * cellSize + cellSize / 2;
      let y = r * cellSize + cellSize / 2;

      // Draw fading trail
      if (trail[c][r]) {
        for (let i = trail[c][r].length - 1; i >= 0; i--) {
          let s = trail[c][r][i];
          fill(0, s.alpha);
          text(s.letter, x, y);
          s.alpha *= traits[s.letter]?.fade || 0.9;
          if (s.alpha < 1) trail[c][r].splice(i, 1);
        }
      }

      // Wave factor for boldness
      let wave =
        sin(c * 0.15 + time) +
        cos(r * 0.15 + time * 0.5) +
        sin((c + r) * 0.05 + time * 0.8);

      if (currentCells[c][r] === 1) {
        let letter = letters[c][r];
        let trait = traits[letter] || { boldBias: 0.4 };
        let isBold = wave + random() > 1 - trait.boldBias;

        textStyle(isBold ? BOLD : NORMAL);
        let jitter = random(-cellSize*0.3, cellSize*0.3);
        fill(constrain(0 + jitter, 0, 255));
        text(letter, x, y);

        trail[c][r].push({ letter: letter, alpha: 120 });
      } else if (!trail[c][r] || trail[c][r].length === 0) {
        textStyle(NORMAL);
        fill(180);
        text("-", x, y);
      }
    }
  }
}

// Continuous seeding while mouse is held down
function mouseDragged() {
  seedMouse();
}

function mousePressed() {
  seedMouse();
}

// Seed cells at mouse position with mirrored Rorschach effect
function seedMouse() {
  if (millis() - lastClickTime < CLICK_COOLDOWN) return;
  lastClickTime = millis();

  let col = floor(mouseX / cellSize);
  let row = floor(mouseY / cellSize);

  for (let i = 0; i < CLICK_SEED_LIMIT; i++) {
    let offsetC = col + floor(random(-1,2)); // small random spread
    let offsetR = row + floor(random(-1,2));

    offsetC = constrain(offsetC, 0, columnCount - 1);
    offsetR = constrain(offsetR, 0, rowCount - 1);

    currentCells[offsetC][offsetR] = 1;
    letters[offsetC][offsetR] = random(dna);

    // Mirror horizontally and vertically
    let mirroredCols = [offsetC, columnCount - 1 - offsetC];
    let mirroredRows = [offsetR, rowCount - 1 - offsetR];
    for (let mc of mirroredCols) {
      for (let mr of mirroredRows) {
        currentCells[mc][mr] = 1;
        letters[mc][mr] = letters[offsetC][offsetR];
      }
    }
  }

  loop(); // start drawing after first click
}

// Game of Life rules with mirroring
function generate() {
  let nextLetters = [];

  for (let c = 0; c < columnCount; c++) {
    nextLetters[c] = [];
    for (let r = 0; r < rowCount; r++) {
      let left = (c - 1 + columnCount) % columnCount;
      let right = (c + 1) % columnCount;
      let above = (r - 1 + rowCount) % rowCount;
      let below = (r + 1) % rowCount;

      let neighbours =
        currentCells[left][above] +
        currentCells[c][above] +
        currentCells[right][above] +
        currentCells[left][r] +
        currentCells[right][r] +
        currentCells[left][below] +
        currentCells[c][below] +
        currentCells[right][below];

      let currentState = currentCells[c][r];
      let currentLetter = letters[c][r];

      nextCells[c][r] = 0;
      nextLetters[c][r] = "-";

      if (currentState === 0 && neighbours === 3) {
        nextCells[c][r] = 1;
        let neighborLetters = [];
        let positions = [
          [left, above], [c, above], [right, above],
          [left, r],                 [right, r],
          [left, below], [c, below], [right, below]
        ];
        for (let [cx, ry] of positions) {
          if (currentCells[cx][ry] === 1) neighborLetters.push(letters[cx][ry]);
        }
        let inherited = neighborLetters.length > 0 ? random(neighborLetters) : random(dna);
        if (random() < traits[inherited].stability) inherited = random(dna);
        nextLetters[c][r] = inherited;
      } else if (currentState === 1 && (neighbours === 2 || neighbours === 3)) {
        nextCells[c][r] = 1;
        let letter = currentLetter;
        if (random() < traits[letter].stability) letter = random(dna);
        nextLetters[c][r] = letter;
      }
    }
  }

  // Apply mirroring
  for (let c = 0; c < columnCount; c++) {
    for (let r = 0; r < rowCount; r++) {
      let mirroredCols = [c, columnCount - 1 - c];
      let mirroredRows = [r, rowCount - 1 - r];
      for (let mc of mirroredCols) {
        for (let mr of mirroredRows) {
          currentCells[mc][mr] = nextCells[c][r];
          letters[mc][mr] = nextLetters[c][r];
        }
      }
    }
  }
}


