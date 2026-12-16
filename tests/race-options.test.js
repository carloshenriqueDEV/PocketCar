import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, difficulties, vehicles } from '../src/core/RaceSetup.js';
import { Renderer } from '../src/core/Renderer.js';
import { collideCars, MAX_SPEED } from '../src/entities/Car.js';
import { tracks } from '../src/tracks/trackData.js';

test('every car can be selected and difficulty changes only the rivals', () => {
  for (const vehicle of vehicles) {
    const races = difficulties.map((difficulty) => createRace(tracks[0], vehicle.id, difficulty.id));
    for (const race of races) {
      assert.equal(race.cars[0].color, vehicle.color);
      assert.equal(race.cars[0].maxSpeed, MAX_SPEED * vehicle.physics.speed);
      assert.deepEqual(new Set(race.cars.map((car) => car.color)), new Set(vehicles.map((car) => car.color)));
    }
    for (let i = 1; i < races[0].cars.length; i++) {
      assert.ok(races[0].cars[i].maxSpeed < races[1].cars[i].maxSpeed);
      assert.ok(races[1].cars[i].maxSpeed < races[2].cars[i].maxSpeed);
    }
  }
});

test('rivals finish all tracks across car and difficulty selections', () => {
  // Amostra 2 veiculos como jogador (suficiente para cobrir os 7 carros como IA em algum momento) para manter o teste rapido com o grid de 7 carros.
  const playerSample = [vehicles[0], vehicles.at(-1)];
  for (const track of tracks) for (const difficulty of difficulties) for (const vehicle of playerSample) {
    const race = createRace(track, vehicle.id, difficulty.id);
    const frameCap = 60 * 90 * track.laps;
    for (let frame = 0; frame < frameCap && race.cars.slice(1).some((car) => !car.finished); frame++) {
      for (let i = 0; i < race.ai.length; i++) race.cars[i + 1].update(1 / 60, race.ai[i].controls(track, 1 / 60), track);
      for (let i = 1; i < race.cars.length; i++) {
        for (let j = i + 1; j < race.cars.length; j++) {
          if (!race.cars[i].finished && !race.cars[j].finished) collideCars(race.cars[i], race.cars[j]);
        }
      }
    }
    for (const car of race.cars.slice(1)) {
      assert.equal(car.laps, track.laps, `${track.name}, ${difficulty.id}, ${vehicle.id}: rival did not finish`);
    }
  }
});

test('minimap markers track all cars and highlight the selected car', () => {
  const arcs = [];
  const context = {
    setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {}, scale() {},
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() {},
    arc(x, y, radius) { arcs.push({ x, y, radius }); }
  };
  const minimap = { width: 240, height: 240, getContext: () => context };
  const renderer = new Renderer({ getContext: () => ({}) }, minimap);
  const race = createRace(tracks[0], 'red', 'medium');
  renderer.drawMinimap(race.track, race.cars);
  assert.equal(arcs.length, race.cars.length);
  assert.equal(arcs.at(-1).radius, 9);
  const initial = arcs.at(-1);
  race.cars[0].x += 100;
  arcs.length = 0;
  renderer.drawMinimap(race.track, race.cars);
  assert.ok(arcs.at(-1).x > initial.x);
  assert.equal(arcs.at(-1).y, initial.y);
});
