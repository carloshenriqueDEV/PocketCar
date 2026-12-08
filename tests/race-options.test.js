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
      assert.equal(race.cars[0].maxSpeed, MAX_SPEED);
      assert.deepEqual(new Set(race.cars.map((car) => car.color)), new Set(vehicles.map((car) => car.color)));
    }
    for (let i = 1; i < 3; i++) {
      assert.ok(races[0].cars[i].maxSpeed < races[1].cars[i].maxSpeed);
      assert.ok(races[1].cars[i].maxSpeed < races[2].cars[i].maxSpeed);
    }
  }
});

test('rivals finish all tracks across car and difficulty selections', () => {
  for (const track of tracks) for (const difficulty of difficulties) for (const vehicle of vehicles) {
    const race = createRace(track, vehicle.id, difficulty.id);
    for (let frame = 0; frame < 60 * 180 && race.cars.slice(1).some((car) => !car.finished); frame++) {
      for (let i = 0; i < race.ai.length; i++) race.cars[i + 1].update(1 / 60, race.ai[i].controls(track), track);
      if (!race.cars[1].finished && !race.cars[2].finished) collideCars(race.cars[1], race.cars[2]);
    }
    for (const car of race.cars.slice(1)) {
      assert.equal(car.laps, 3, `${track.name}, ${difficulty.id}, ${vehicle.id}: rival did not finish`);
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
  assert.equal(arcs.length, 3);
  assert.equal(arcs[2].radius, 9);
  const initial = arcs[2];
  race.cars[0].x += 100;
  arcs.length = 0;
  renderer.drawMinimap(race.track, race.cars);
  assert.ok(arcs[2].x > initial.x);
  assert.equal(arcs[2].y, initial.y);
});
