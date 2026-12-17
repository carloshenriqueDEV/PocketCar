import './style.css';
import { GameLoop } from './core/GameLoop.js';
import { InputTouch } from './core/InputTouch.js';
import { Renderer } from './core/Renderer.js';
import { GameAudio } from './core/Audio.js';
import { PwaUpdater } from './core/PwaUpdater.js';
import { createRace, difficulties, vehicles } from './core/RaceSetup.js';
import { collideCars, MAX_SPEED } from './entities/Car.js';
import { tracks, nearestPoint } from './tracks/trackData.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#game');
const input = new InputTouch(canvas);
const renderer = new Renderer(canvas, $('#minimap'));
const menu = $('#menu');
const raceUI = $('#race-ui');
const pauseScreen = $('#pause-screen');
const resultScreen = $('#result-screen');
let selected = 0;
let selectedVehicle = 'blue';
let selectedDifficulty = 'medium';
let state = 'menu';
let race;
let audio;

const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const rest = (Math.floor((seconds % 60) * 10) / 10).toFixed(1).padStart(4, '0');
  return `${minutes}:${rest}`;
};

const trackIcons = ['▦', '☼', '✦', '➤', '⛰', '☔', '🏁'];

function renderTrackSelection() {
  $('#tracks').innerHTML = tracks.map((track, i) => `
    <button class="track-card ${i === selected ? 'selected' : ''}" data-track="${i}" aria-pressed="${i === selected}">
      <span class="track-index">${track.number}</span>
      <span class="track-icon track-icon-${i}">${trackIcons[i] ?? '✦'}</span>
      <span class="track-info"><strong>${track.name.toUpperCase()}</strong><small>${track.subtitle} · ${track.laps} VOLTAS · ${track.difficulty}</small></span>
      <span class="track-check">${i === selected ? '✓' : '↗'}</span>
    </button>`).join('');
  $('.tracks-count').textContent = `${String(selected + 1).padStart(2, '0')} / ${String(tracks.length).padStart(2, '0')}`;
}

$('#tracks').addEventListener('click', (event) => {
  const card = event.target.closest('[data-track]');
  if (!card) return;
  selected = Number(card.dataset.track);
  renderTrackSelection();
});

const statLabels = [
  ['speed', 'VEL'],
  ['accel', 'ACE'],
  ['curve', 'CUR'],
  ['offRoad', 'OFF'],
  ['fuel', 'CON']
];

function renderOptions() {
  $('#vehicles').innerHTML = vehicles.map((vehicle) => `
    <button class="vehicle-card ${vehicle.id === selectedVehicle ? 'selected' : ''}" data-vehicle="${vehicle.id}" aria-pressed="${vehicle.id === selectedVehicle}" title="${vehicle.advantage} ${vehicle.disadvantage} Ideal: ${vehicle.idealTrack}">
      <span class="vehicle-card-head">
        <span class="vehicle-swatch" style="--vehicle-color:${vehicle.color}" aria-hidden="true"></span>
        <span class="vehicle-card-name"><strong>${vehicle.name.toUpperCase()}</strong><small>${vehicle.specialty.toUpperCase()}</small></span>
      </span>
      <span class="vehicle-stats">
        ${statLabels.map(([key, label]) => `
          <span class="vehicle-stat"><label>${label}</label><span class="vehicle-stat-bar"><i style="width:${Math.round(vehicle.bars[key] * 100)}%"></i></span></span>`).join('')}
      </span>
    </button>`).join('');
  $('#difficulties').innerHTML = difficulties.map((difficulty) => `
    <button class="option-button difficulty-option ${difficulty.id === selectedDifficulty ? 'selected' : ''}" data-difficulty="${difficulty.id}" aria-pressed="${difficulty.id === selectedDifficulty}">${difficulty.label.toUpperCase()}</button>`).join('');
}

$('#vehicles').addEventListener('click', (event) => {
  const button = event.target.closest('[data-vehicle]');
  if (!button) return;
  selectedVehicle = button.dataset.vehicle;
  renderOptions();
});

$('#difficulties').addEventListener('click', (event) => {
  const button = event.target.closest('[data-difficulty]');
  if (!button) return;
  selectedDifficulty = button.dataset.difficulty;
  renderOptions();
});

function audioError(error) {
  console.warn('Não foi possível reproduzir o áudio:', error);
  $('#audio-status').textContent = 'Áudio indisponível neste dispositivo.';
  $('#audio-status').classList.remove('hidden');
}

$('#volume').addEventListener('input', (event) => {
  const volume = Number(event.target.value);
  $('#volume-value').textContent = `${volume}%`;
  if (audio) audio.setVolume(volume / 100);
});

function startRace() {
  const track = tracks[selected];
  race = createRace(track, selectedVehicle, selectedDifficulty);
  renderer.reset(race.cars[0]);
  input.reset();
  state = 'racing';
  menu.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  raceUI.classList.remove('hidden');
  $('#race-track').textContent = track.name.toUpperCase();
  $('#touch-hint').classList.remove('fade');
  $('#audio-status').classList.add('hidden');
  try {
    if (!audio) audio = new GameAudio(Number($('#volume').value) / 100);
    audio.start(selected).catch(audioError);
  } catch (error) {
    audioError(error);
  }
  updateHud();
}

function racePosition() {
  const progress = (car) => {
    if (car.finished) return 1e9 - car.finishTime;
    if (!car.started) return -1000 + nearestPoint(race.track, car.x, car.y).distance / race.track.length;
    const completed = car.nextGate === 0 ? race.track.gates.length : car.nextGate;
    const gateDistance = race.track.length / race.track.gates.length;
    const nearest = nearestPoint(race.track, car.x, car.y).distance;
    const lastGateDistance = (completed - 1) * gateDistance;
    const fraction = Math.max(0, Math.min(1, (nearest - lastGateDistance) / gateDistance));
    return car.laps * race.track.gates.length + completed + fraction;
  };
  const ordered = [...race.cars].sort((a, b) => progress(b) - progress(a));
  return ordered.indexOf(race.cars[0]) + 1;
}

function updateHud() {
  $('#lap').innerHTML = `${Math.min(race.cars[0].laps + 1, race.track.laps)}<span>/${race.track.laps}</span>`;
  $('#position').innerHTML = `${racePosition()}º<span>/${race.cars.length}</span>`;
  const fuel = Math.ceil(race.cars[0].fuel * 100);
  $('#fuel').value = fuel;
  $('#fuel').textContent = `${fuel}%`;
  $('#fuel').classList.toggle('low', fuel <= 20);
  $('#fuel-value').textContent = `${fuel}%`;
  $('#timer').textContent = formatTime(race.time);
  const countdown = $('#countdown');
  const value = race.countdown;
  countdown.textContent = value > 0.8 ? Math.ceil(value - 0.8) : value > 0 ? 'VAI!' : '';
  countdown.classList.toggle('go', value > 0 && value <= 0.8);
}

function finishRace() {
  state = 'result';
  input.reset();
  if (audio) audio.stop().catch(audioError);
  const position = racePosition();
  $('#result-title').innerHTML = position === 1 ? 'VITÓRIA<span class="period">.</span>' : 'CHEGADA<span class="period">.</span>';
  $('#result-message').textContent = position === 1 ? 'Você dominou a pista. Que corrida!' : 'Boa corrida! A próxima vitória está logo ali.';
  $('#result-position').textContent = `${position}º / ${race.cars.length}`;
  $('#result-time').textContent = formatTime(race.time);
  $('#next-track').classList.toggle('hidden', selected === tracks.length - 1);
  resultScreen.classList.remove('hidden');
}

function update(dt) {
  if (state !== 'racing') {
    return;
  }
  if (race.countdown > 0) {
    race.countdown = Math.max(0, race.countdown - dt);
  } else {
    race.time += dt;
    race.cars[0].update(dt, input.controls, race.track);
    for (let i = 0; i < race.ai.length; i++) {
      const car = race.cars[i + 1];
      car.update(dt, race.ai[i].controls(race.track, dt), race.track);
    }
    for (const car of race.cars) {
      if (car.finished && car.finishTime === null) car.finishTime = race.time;
    }
    for (let i = 0; i < race.cars.length; i++) {
      for (let j = i + 1; j < race.cars.length; j++) {
        if (!race.cars[i].finished && !race.cars[j].finished) collideCars(race.cars[i], race.cars[j]);
      }
    }
    if (input.pointer !== null || input.keys.size) $('#touch-hint').classList.add('fade');
    renderer.update(dt, race.cars);
    if (race.cars[0].finished) finishRace();
  }
  updateHud();
  if (audio) audio.updateEngine(Math.hypot(race.cars[0].vx, race.cars[0].vy) / MAX_SPEED);
}

function render() {
  if (race && state !== 'menu') renderer.draw(race.track, race.cars);
}

function goMenu() {
  state = 'menu';
  input.reset();
  if (audio) audio.stop().catch(audioError);
  raceUI.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  menu.classList.remove('hidden');
  renderTrackSelection();
}

function pauseForInterruption() {
  if (state !== 'racing') return;
  state = 'paused';
  input.reset();
  if (audio) audio.pause().catch(audioError);
  pauseScreen.classList.remove('hidden');
}

$('#play').addEventListener('click', startRace);
$('#pause').addEventListener('click', pauseForInterruption);
$('#resume').addEventListener('click', () => {
  state = 'racing';
  pauseScreen.classList.add('hidden');
  if (audio) audio.resume().catch(audioError);
});
$('#restart-pause').addEventListener('click', startRace);
$('#restart-result').addEventListener('click', startRace);
$('#menu-pause').addEventListener('click', goMenu);
$('#menu-result').addEventListener('click', goMenu);
$('#next-track').addEventListener('click', () => {
  selected++;
  startRace();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseForInterruption();
});

function lockPortraitOrientation() {
  screen.orientation?.lock?.('portrait')?.catch(() => {});
}
lockPortraitOrientation();
document.addEventListener('fullscreenchange', lockPortraitOrientation);
const landscapeQuery = window.matchMedia('(orientation: landscape)');
landscapeQuery.addEventListener('change', (event) => {
  if (event.matches) pauseForInterruption();
});

$('#app-version').textContent = `V ${__APP_VERSION__}`;
const pwaUpdater = new PwaUpdater(() => $('#update-banner').classList.remove('hidden'));
$('#update-now').addEventListener('click', () => pwaUpdater.apply());

renderTrackSelection();
renderOptions();
new GameLoop(update, render).start();
