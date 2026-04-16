/*
Simulación en metros y segundos:
Dos autos A y B con velocidades en m/s y posiciones en metros.
Modo: mismo sentido u opuestos. Se calcula dAB en metros y el tiempo en segundos.
*/

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d', { alpha: false });

let w = canvas.width;
let h = canvas.height;

 // UI elements
const vaEl = document.getElementById('va');
const vbEl = document.getElementById('vb');

const zeroEl = document.getElementById('zero');

const posAEl = document.getElementById('posA');
const posBEl = document.getElementById('posB');

const modeEl = document.getElementById('mode');
const scaleStepEl = document.getElementById('scaleStep');

const startBtn = document.getElementById('start');

const resetBtn = document.getElementById('reset');

const dABEl = document.getElementById('dAB');
const dAEl = document.getElementById('dA');
const dBEl = document.getElementById('dB');
const timeEl = document.getElementById('time');
const timeInput = document.getElementById('timeInput');
// new dAB input (distance between cities) row
const dABInput = document.getElementById('dABInput');
const dABRow = document.getElementById('dABRow');

let state = {
  Va: Number(vaEl.value), // m/s
  Vb: Number(vbEl.value),
  zeroM: 0, // meters for origin shift (fixed at 0)
  // initial positions at start (we will start simulation from the city reference)
  posA0: 0, // start at city (0 m)
  posB0: 0, // start at city (0 m)
  posA: 0,
  posB: 0,
  mode: modeEl.value,
  scaleStep: Number(scaleStepEl ? scaleStepEl.value : 200), // meters between ticks
  running: false,
  // countdown: initialT is the starting countdown (seconds), t is remaining seconds
  initialT: Number(timeInput ? timeInput.value : 0.0),
  t: Number(timeInput ? timeInput.value : 0.0)
};

// initialize current positions from initial positions
state.posA = state.posA0;
state.posB = state.posB0;

 // Scaling: pixels per meter
let pxPerM = 0.06; // will be adjusted to fit (approx 6 px per 100 m)
let marginLeft = 8; // smaller left margin to give more room to the right
// remove right margin so the drawing area reaches the canvas edge
let marginRight = 0;
function fitScale(){
  // Reduce left gutter and show a wider stretch so the scene displays ~5000 m
  marginLeft = 60; // move city origin a bit to the right so the city marker is more visible
  marginRight = 0;
  const visibleMeters = 5000; // show ~5000 meters across the canvas -> smaller px per meter
  pxPerM = (w - marginLeft - marginRight) / visibleMeters;
}
fitScale();

// Update outputs
function updateDisplays(){
  const dAB = Math.abs(state.posA - state.posB);
  let dA_display, dB_display;
  // In "meet" mode show distances traveled from their starting cities (dA and dB as traveled distances)
  if(state.mode === 'meet'){
    const traveledA = Math.abs((state.posA0 !== undefined ? state.posA0 : state.posA) - state.posA);
    const traveledB = Math.abs((state.posB0 !== undefined ? state.posB0 : state.posB) - state.posB);
    dA_display = traveledA;
    dB_display = traveledB;
    // reflect the separación values in the Posición A/B inputs (show traveled distances rather than absolute coords)
    if(posAEl) posAEl.value = dA_display.toFixed(2);
    if(posBEl) posBEl.value = dB_display.toFixed(2);
  } else {
    // default: distances from origin (zeroM)
    dA_display = Math.abs(state.posA - state.zeroM);
    dB_display = Math.abs(state.posB - state.zeroM);
    if(posAEl) posAEl.value = state.posA.toFixed(2);
    if(posBEl) posBEl.value = state.posB.toFixed(2);
  }
  dABEl.textContent = dAB.toFixed(2);
  dAEl.textContent = dA_display.toFixed(2);
  dBEl.textContent = dB_display.toFixed(2);
  timeEl.textContent = state.t.toFixed(1);
}

updateDisplays();

 // Event listeners
vaEl.addEventListener('input', e => {
  state.Va = Number(e.target.value);
  updateDisplays();
});
vbEl.addEventListener('input', e => {
  state.Vb = Number(e.target.value);
  updateDisplays();
});



posAEl.addEventListener('input', e => {
  // while in "meet" mode the Posición fields show separación (dA/dB) and are not used to set city coords
  if(state.mode === 'meet') { 
    // ignore manual edits in meet mode (values are driven by the simulation)
    updateDisplays();
    return;
  }
  // modify the initial offset for A when not using the default city start
  state.posA0 = Number(e.target.value);
  // recompute current position based on elapsed from initial countdown
  const elapsed = state.initialT - state.t;
  const dirA = +1;
  state.posA = state.posA0 + dirA * state.Va * Math.max(0, elapsed);
  updateDisplays();
});
posBEl.addEventListener('input', e => {
  // while in "meet" mode the Posición fields show separación (dA/dB) and are not used to set city coords
  if(state.mode === 'meet') {
    // ignore manual edits in meet mode (values are driven by the simulation)
    updateDisplays();
    return;
  }
  state.posB0 = Number(e.target.value);
  const elapsed = state.initialT - state.t;
  const dirB = state.mode === 'same' ? +1 : -1;
  state.posB = state.posB0 + dirB * state.Vb * Math.max(0, elapsed);
  updateDisplays();
});

// time input: set the countdown initial time (seconds). This is the starting time for the regresiva.
if(timeInput){
  timeInput.addEventListener('input', e => {
    const v = Number(e.target.value);
    if(!isNaN(v) && v >= 0){
      state.initialT = v;
      state.t = v; // remaining time initialized to the chosen countdown
      // recompute current positions accordingly (if paused/showing)
      const elapsed = state.initialT - state.t; // initially zero
      const dirA = +1;
      const dirB = state.mode === 'same' ? +1 : -1;
      state.posA = state.posA0 + dirA * state.Va * Math.max(0, elapsed);
      state.posB = state.posB0 + dirB * state.Vb * Math.max(0, elapsed);
      // sync position inputs and displays
      posAEl.value = state.posA.toFixed(2);
      posBEl.value = state.posB.toFixed(2);
      updateDisplays();
      draw();
    }
  });
}



modeEl.addEventListener('change', e => {
  state.mode = e.target.value;
  // show/hide the dAB input row when in meet mode
  if (dABRow) {
    dABRow.style.display = (state.mode === 'meet') ? 'block' : 'none';
  }
});

// scale step control (meters between ticks)
if(scaleStepEl){
  scaleStepEl.addEventListener('input', e => {
    state.scaleStep = Number(e.target.value);
    draw();
  });
}

// Controls
startBtn.addEventListener('click', () => {
  // toggle running state: act as Start / Pause button
  if (state.running) {
    // pause
    state.running = false;
    startBtn.textContent = 'Iniciar';
    return;
  }

  // start: configure origin and initial positions based on selected mode
  state.zeroM = 0;
  if (zeroEl) zeroEl.value = '0';

  // parse current inputs for positions and speeds
  state.Va = Number(vaEl.value);
  state.Vb = Number(vbEl.value);

  // When marching to meet, interpret posA and posB as the cities' coordinates (dAB = |posB-posA|)
  if(state.mode === 'meet'){
    // if user provided a dAB value, use it to place the two city coordinates (A at 0, B at +dAB)
    const providedD = dABInput ? Number(dABInput.value) : NaN;
    if(!isNaN(providedD) && providedD >= 0){
      state.posA0 = 0;
      state.posB0 = state.posA0 + providedD;
    } else {
      // fallback to user inputs for cities
      state.posA0 = Number(posAEl.value);
      state.posB0 = Number(posBEl.value);
    }
    state.posA = state.posA0;
    state.posB = state.posB0;
    // ensure the visible dAB readout matches the chosen value
    if (dABEl) dABEl.textContent = Math.abs(state.posB0 - state.posA0).toFixed(2);
    const distance = Math.abs(state.posB0 - state.posA0);
    const relativeSpeed = state.Va + state.Vb;
    // compute meeting time; guard divide-by-zero
    const meetTime = relativeSpeed > 0 ? distance / relativeSpeed : 0;
    state.initialT = meetTime;
    state.t = meetTime;
    if(timeInput) timeInput.value = state.t.toFixed(2);
  } else {
    // default behavior: start both at city reference (pos 0) unless user configured otherwise
    state.posA0 = Number(posAEl.value) || 0;
    state.posB0 = Number(posBEl.value) || 0;
    state.posA = state.posA0;
    state.posB = state.posB0;
    state.t = Math.max(0, Number(state.initialT || 0));
    if(timeInput) timeInput.value = state.t.toFixed(2);
  }

  // sync inputs and displays
  posAEl.value = state.posA.toFixed(2);
  posBEl.value = state.posB.toFixed(2);
  // if in meet mode and we used dAB, reflect that in the pos inputs and the visible dAB input
  if(state.mode === 'meet' && dABInput){
    dABInput.value = Math.abs(state.posB0 - state.posA0).toFixed(2);
  }

  updateDisplays();
  draw();

  state.running = true;
  startBtn.textContent = 'Pausar';
  lastTime = performance.now();
});

resetBtn.addEventListener('click', () => {
  // sensible defaults in m and m/s (60 km/h ≈ 16.6667 m/s, 40 km/h ≈ 11.1111 m/s)
  state.Va = Number(vaEl.value = 16.67);
  state.Vb = Number(vbEl.value = 11.11);

  if(zeroEl) { state.zeroM = Number(zeroEl.value = 0); }

  // reset initial positions to start at city
  state.posA0 = Number(posAEl.value = 0);
  state.posB0 = Number(posBEl.value = 0);

  state.mode = modeEl.value = 'same';

  // reset countdown to the time input value (or 0)
  state.initialT = Number(timeInput ? timeInput.value : 0.0);
  state.t = state.initialT;

  // recompute current positions from initial positions and t (no elapsed yet)
  state.posA = state.posA0;
  state.posB = state.posB0;

  // sync time input
  if(timeInput) { timeInput.value = state.t.toFixed(2); }

  // ensure start button shows 'Iniciar' after reset
  if (startBtn) startBtn.textContent = 'Iniciar';

  updateDisplays();
});

// Resize handling
function resizeCanvas(){
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  w = Math.round(rect.width * dpr);
  h = Math.round(rect.height * dpr);
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = rect.width + 'px';
  canvas.style.height = rect.height + 'px';
  ctx.setTransform(dpr,0,0,dpr,0,0);
  fitScale();
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Drawing utilities
function toX(meters){
  // map state.zeroM to marginLeft; positive meters go right
  return marginLeft + (meters - state.zeroM) * pxPerM;
}

function draw(){
  // Ensure both cars remain visible by adjusting state.zeroM if needed
  const leftPadPx = 24;   // minimum pixels from left edge
  const rightPadPx = 24;  // minimum pixels from right edge
  const leftBound = marginLeft + leftPadPx;
  const rightBound = canvas.clientWidth - rightPadPx;

  // compute desired zeroM interval so minPos maps >= leftBound and maxPos maps <= rightBound
  const minPos = Math.min(state.posA, state.posB);
  const maxPos = Math.max(state.posA, state.posB);

  // if both cars are at same point, still center them slightly right to show both
  const desiredMinZero = maxPos - (rightBound - marginLeft) / pxPerM; // zeroM must be >= this
  const desiredMaxZero = minPos - (leftBound - marginLeft) / pxPerM;  // zeroM must be <= this

  if (desiredMinZero <= desiredMaxZero) {
    // if there's a valid interval, clamp current zero into it
    state.zeroM = Math.max(desiredMinZero, Math.min(state.zeroM, desiredMaxZero));
  } else {
    // interval invalid (cars too far to fit at current pxPerM) -> pick center that fits best
    const centerPos = (minPos + maxPos) / 2;
    // place centerPos in the middle of visible area
    const midVisibleMeters = (rightBound - leftBound) / pxPerM;
    state.zeroM = centerPos - (leftBound - marginLeft) / pxPerM - midVisibleMeters/2 + midVisibleMeters/2;
  }

  // clear
  ctx.fillStyle = '#f8fbff';
  ctx.fillRect(0,0,canvas.clientWidth, canvas.clientHeight);

  // horizontal road line
  const midY = canvas.clientHeight * 0.55;
  ctx.strokeStyle = '#d7e2f7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(marginLeft - 8, midY);
  ctx.lineTo(canvas.clientWidth - marginRight, midY);
  ctx.stroke();

  // ticks and scale using configurable step (state.scaleStep)
  ctx.fillStyle = '#6b6b6b';
  ctx.font = '12px Inter, Arial';
  ctx.textAlign = 'center';
  const stepM = Math.max(10, Math.round(state.scaleStep)); // meters between ticks
  const visibleMeters = Math.round((canvas.clientWidth - marginLeft - marginRight) / pxPerM);
  // start from nearest lower multiple of stepM relative to zero
  const startM = Math.floor((state.zeroM) / stepM) * stepM;
  for(let m = startM; m <= startM + visibleMeters + stepM; m += stepM){
    const x = toX(m);
    ctx.strokeStyle = '#e3eaf8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, midY-8);
    ctx.lineTo(x, midY+8);
    ctx.stroke();
    // only label every Nth tick to avoid clutter (label every 5 ticks or when step >= 500)
    const labelEvery = (stepM >= 500) ? 1 : 5;
    if ((Math.round(m / stepM) % labelEvery) === 0) {
      ctx.fillText(`${m} m`, x, midY+26);
    }
  }

  // city markers:
  // - In "meet" mode draw two reference points Ca and Cb at the starting city coordinates (posA0, posB0)
  // - Otherwise draw single city marker "C" at origin (0)
  function drawCityMarker(xMeters, label, fillColor='#222', textColor='#fff'){
    const x = toX(xMeters);
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.arc(x, midY - 20, 10, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = textColor;
    ctx.font = '12px Inter, Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, midY - 20);
    ctx.textBaseline = 'alphabetic';
  }

  if(state.mode === 'meet'){
    // Use distinct colors for the two city points for visibility
    const caColor = getComputedStyle(document.documentElement).getPropertyValue('--accentA') || '#ff3b30';
    const cbColor = getComputedStyle(document.documentElement).getPropertyValue('--accentB') || '#007aff';
    // draw Ca at posA0 and Cb at posB0 (if undefined, fallback to current positions)
    const caPos = (typeof state.posA0 === 'number') ? state.posA0 : state.posA;
    const cbPos = (typeof state.posB0 === 'number') ? state.posB0 : state.posB;
    drawCityMarker(caPos, 'Ca', caColor);
    drawCityMarker(cbPos, 'Cb', cbColor);
  } else {
    const cityX = toX(0);
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(cityX, midY - 20, 10, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '12px Inter, Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('C', cityX, midY - 20);
    ctx.textBaseline = 'alphabetic';
  }

  // cars
  const carA_x = toX(state.posA);
  const carB_x = toX(state.posB);

  // line showing dAB
  ctx.strokeStyle = '#999';
  ctx.setLineDash([6,4]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(carA_x, midY - 40);
  ctx.lineTo(carB_x, midY - 40);
  ctx.stroke();
  ctx.setLineDash([]);

  // arrows for velocities
  function drawCar(x, color, label, vel, dir){
    // body
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x - 18, midY - 36, 36, 20, 4);
    } else {
      ctx.rect(x - 18, midY - 36, 36, 20);
    }
    ctx.fill();

    // wheels
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.ellipse(x - 10, midY - 16, 4,4,0,0,Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 10, midY - 16, 4,4,0,0,Math.PI*2);
    ctx.fill();

    // label
    ctx.fillStyle = '#111';
    ctx.font = '12px Inter, Arial';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, midY - 42);

    // velocity arrow drawn inside the car and filled white
    const arrowLen = Math.min(28, Math.max(8, vel * 0.9)); // scaled to fit inside car
    const arrowY = midY - 26; // vertically centered inside car body
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    if (dir >= 0) {
      // arrow pointing right: shaft then triangular head
      ctx.moveTo(x - arrowLen/2, arrowY - 3);
      ctx.lineTo(x + arrowLen/2 - 6, arrowY - 3);
      ctx.lineTo(x + arrowLen/2 - 6, arrowY - 8);
      ctx.lineTo(x + arrowLen/2 + 4, arrowY);
      ctx.lineTo(x + arrowLen/2 - 6, arrowY + 8);
      ctx.lineTo(x + arrowLen/2 - 6, arrowY + 3);
      ctx.lineTo(x - arrowLen/2, arrowY + 3);
      ctx.closePath();
      ctx.fill();
    } else {
      // arrow pointing left
      ctx.moveTo(x + arrowLen/2, arrowY - 3);
      ctx.lineTo(x - arrowLen/2 + 6, arrowY - 3);
      ctx.lineTo(x - arrowLen/2 + 6, arrowY - 8);
      ctx.lineTo(x - arrowLen/2 - 4, arrowY);
      ctx.lineTo(x - arrowLen/2 + 6, arrowY + 8);
      ctx.lineTo(x - arrowLen/2 + 6, arrowY + 3);
      ctx.lineTo(x + arrowLen/2, arrowY + 3);
      ctx.closePath();
      ctx.fill();
    }

    // subtle inner outline to keep arrow visible on light bodies
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const dirA = +1;
  const dirB = state.mode === 'same' ? +1 : -1;

  drawCar(carA_x, getComputedStyle(document.documentElement).getPropertyValue('--accentA') || '#2a7de1', `A`, state.Va, dirA);
  drawCar(carB_x, getComputedStyle(document.documentElement).getPropertyValue('--accentB') || '#e14a4a', `B`, state.Vb, dirB);

  // distance label in middle of dashed line (moved higher and slightly larger for visibility)
  const midX = (carA_x + carB_x) / 2;
  ctx.fillStyle = '#222';
  ctx.font = '15px Inter, Arial';
  ctx.textAlign = 'center';
  const dAB = Math.abs(state.posA - state.posB);
  ctx.fillText(`dAB = ${dAB.toFixed(2)} m`, midX, midY - 60);
}

 // Animation loop (with time scaling to slow simulation)
let lastTime = performance.now();
const timeScale = 0.25; // 1.0 = real-time, lower values slow the simulation (0.25 = 4× slower)

function lerp(a, b, t){ return a + (b - a) * t; }

function step(ts){
  requestAnimationFrame(step);
  if(!state.running){ draw(); return; }

  const dt = (ts - lastTime) / 1000; // seconds elapsed (real)
  lastTime = ts;

  // apply time scaling so the simulation advances slower/faster than real time
  const dtScaled = dt * timeScale;

  // countdown: subtract scaled elapsed time from remaining t
  state.t = Math.max(0, state.t - dtScaled);

  // elapsed since start = initialT - remaining (based on scaled time)
  const elapsed = Math.max(0, state.initialT - state.t);

  // update positions from initial positions using d = v * elapsed (respecting direction)
  if(state.mode === 'meet'){
    // A and B march towards each other from posA0 and posB0; both share the same elapsed time
    const dirA_meet = Math.sign(state.posB0 - state.posA0) || 1; // direction for A toward B
    const dirB_meet = -dirA_meet;
    // positions move toward meeting point
    state.posA = state.posA0 + dirA_meet * state.Va * elapsed;
    state.posB = state.posB0 + dirB_meet * state.Vb * elapsed;
  } else {
    const dirA = +1;
    const dirB = state.mode === 'same' ? +1 : -1;
    state.posA = state.posA0 + dirA * state.Va * elapsed;
    state.posB = state.posB0 + dirB * state.Vb * elapsed;
  }

  // clamp very large values
  const limit = 1e7;
  if(Math.abs(state.posA) > limit || Math.abs(state.posB) > limit){
    state.posA = Math.sign(state.posA) * (Math.abs(state.posA) % limit);
    state.posB = Math.sign(state.posB) * (Math.abs(state.posB) % limit);
  }

  // Keep origin fixed at 0 (no auto-pan)
  state.zeroM = 0;

  // update UI readouts
  posAEl.value = state.posA.toFixed(2);
  posBEl.value = state.posB.toFixed(2);
  // sync time input while running (show remaining time)
  if(timeInput){ timeInput.value = state.t.toFixed(2); }
  updateDisplays();

  // if countdown finished: stop running and restore remaining time to the configured total
  if(state.t <= 0 && state.running){
    state.running = false;
    // restore remaining time to the initial total so the UI shows the total again
    state.t = Number(state.initialT || 0);
    if(timeInput){ timeInput.value = state.t.toFixed(2); }
    updateDisplays();
    // ensure start button text reflects paused state
    if (startBtn) startBtn.textContent = 'Iniciar';
  }

  draw();
}

requestAnimationFrame(step);

// Initial draw
draw();

// Accessibility: enable keyboard space to start/pause
window.addEventListener('keydown', e=>{
  if(e.code === 'Space'){ e.preventDefault(); state.running = !state.running; lastTime = performance.now(); }
});