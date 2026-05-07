// ── State ──
const WORK_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;
const LONG_BREAK_TIME = 15 * 60;

let currentMode = 'work';
let timeLeft = WORK_TIME;
let totalTime = WORK_TIME;
let timerId = null;
let isRunning = false;
let completedCount = 0;

// ── DOM ──
const timerEl = document.getElementById('timer');
const labelEl = document.getElementById('timer-label');
const btnToggle = document.getElementById('btn-toggle');
const btnReset = document.getElementById('btn-reset');
const progressCircle = document.getElementById('progress-circle');
const countEl = document.getElementById('count');
const modeTabs = document.querySelectorAll('.mode-tab');

const CIRCUMFERENCE = 553; // 2 * π * 88 ≈ 553
progressCircle.style.strokeDasharray = CIRCUMFERENCE;
progressCircle.style.strokeDashoffset = '0';

// ── Audio ──
function playAlarm() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const notes = [523, 659, 784, 1047, 784, 1047];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.3);
    osc.start(ctx.currentTime + i * 0.15);
    osc.stop(ctx.currentTime + i * 0.15 + 0.3);
  });
}

// ── Format ──
function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ── Progress ──
function updateProgress() {
  const progress = timeLeft / totalTime;
  progressCircle.style.strokeDashoffset = CIRCUMFERENCE * (1 - progress);
}

// ── Update UI ──
function updateUI() {
  timerEl.textContent = formatTime(timeLeft);
  updateProgress();
  document.title = `${formatTime(timeLeft)} - 番茄钟`;
}

// ── Switch Mode ──
function switchMode(mode) {
  currentMode = mode;
  isRunning = false;
  clearInterval(timerId);
  timerId = null;

  if (mode === 'work') {
    timeLeft = WORK_TIME;
    labelEl.textContent = '专注工作';
    document.body.className = '';
  } else if (mode === 'break') {
    timeLeft = BREAK_TIME;
    labelEl.textContent = '短暂休息';
    document.body.className = 'break';
  } else {
    timeLeft = LONG_BREAK_TIME;
    labelEl.textContent = '深度休息';
    document.body.className = 'break';
  }

  totalTime = timeLeft;
  btnToggle.textContent = '▶ 开始';
  updateUI();

  modeTabs.forEach(t => t.classList.remove('active'));
  document.querySelector(`[data-mode="${mode}"]`).classList.add('active');
}

// ── Timer Complete ──
function onComplete() {
  isRunning = false;
  clearInterval(timerId);
  timerId = null;
  btnToggle.textContent = '▶ 开始';

  playAlarm();

  if (currentMode === 'work') {
    completedCount++;
    countEl.textContent = completedCount;
    try { window.pomodoroAPI.notify('🍅 番茄钟', '工作时间结束！休息一下吧～'); } catch (_) {}
    switchMode('break');
  } else {
    try { window.pomodoroAPI.notify('休息结束', '休息时间到，继续新的番茄吧！'); } catch (_) {}
    switchMode('work');
  }
}

// ── Toggle ──
function toggleTimer() {
  if (isRunning) {
    isRunning = false;
    clearInterval(timerId);
    timerId = null;
    btnToggle.textContent = '▶ 继续';
    return;
  }

  isRunning = true;
  btnToggle.textContent = '⏸ 暂停';

  timerId = setInterval(() => {
    timeLeft--;
    updateUI();
    if (timeLeft <= 0) onComplete();
  }, 1000);
}

// ── Reset ──
function resetTimer() {
  isRunning = false;
  clearInterval(timerId);
  timerId = null;
  timeLeft = totalTime;
  btnToggle.textContent = '▶ 开始';
  updateUI();
}

// ── Events ──
btnToggle.addEventListener('click', toggleTimer);
btnReset.addEventListener('click', resetTimer);

modeTabs.forEach(tab => {
  tab.addEventListener('click', () => switchMode(tab.dataset.mode));
});

// ── Titlebar buttons ──
document.getElementById('btn-min').addEventListener('click', () => {
  try { window.pomodoroAPI.minimize(); } catch (_) {}
});
document.getElementById('btn-close').addEventListener('click', () => {
  try { window.pomodoroAPI.close(); } catch (_) { window.close(); }
});

// ── Init ──
updateUI();
