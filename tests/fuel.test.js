import test from 'node:test';
import assert from 'node:assert/strict';
import { Car, MAX_SPEED } from '../src/entities/Car.js';
import { AIController } from '../src/entities/AIController.js';
import { inPit, updateFuel } from '../src/core/Fuel.js';
import { tracks, pointAt } from '../src/tracks/trackData.js';
import { createRace } from '../src/core/RaceSetup.js';

test('fuel consumption follows acceleration and car efficiency', () => {
  const track = tracks[0];
  const car = new Car(0, 0, 0, 'blue', MAX_SPEED, { fuelConsumption: 1 });
  const economical = new Car(0, 0, 0, 'orange', MAX_SPEED, { fuelConsumption: 0.75 });
  updateFuel(car, { throttle: 0 }, track, 10);
  assert.equal(car.fuel, 1);
  updateFuel(car, { throttle: 1 }, track, 10);
  updateFuel(economical, { throttle: 1 }, track, 10);
  assert.ok(car.fuel < economical.fuel && economical.fuel < 1);
});

test('pit refuels only at low speed and does not exceed full tank', () => {
  const track = tracks[0];
  const p = pointAt(track, 250);
  const car = new Car(p.x, p.y, Math.atan2(p.dy, p.dx), 'blue', MAX_SPEED, { fuelConsumption: 1 });
  assert.equal(inPit(track, car.x, car.y), true);
  car.fuel = 0.25;
  car.vx = 30;
  updateFuel(car, { throttle: 0 }, track, 1);
  assert.equal(car.fuel, 0.25);
  car.vx = 0;
  updateFuel(car, { throttle: 0 }, track, 1);
  assert.equal(car.fuel, 0.5);
  updateFuel(car, { throttle: 0 }, track, 10);
  assert.equal(car.fuel, 1);
});

test('empty tank reduces maximum speed and AI refuels instead of getting unstuck', () => {
  const track = tracks[0];
  const p = pointAt(track, 250);
  const car = new Car(p.x, p.y, Math.atan2(p.dy, p.dx), 'blue', MAX_SPEED, { fuelConsumption: 1 });
  car.fuel = 0.1;
  const ai = new AIController(car);
  for (let i = 0; i < 120; i++) car.update(1 / 60, ai.controls(track, 1 / 60), track);
  assert.ok(car.fuel > 0.5);
  assert.equal(ai.unstuckTime, 0);

  const other = pointAt(track, 1000);
  const empty = new Car(other.x, other.y, Math.atan2(other.dy, other.dx), 'blue', MAX_SPEED, { fuelConsumption: 1 });
  empty.fuel = 0;
  for (let i = 0; i < 60; i++) empty.update(1 / 60, { throttle: 1, steer: 0 }, track);
  assert.ok(Math.hypot(empty.vx, empty.vy) <= MAX_SPEED * 0.35 + 1);
});

test('race fuel balance requires the intended pit strategy', () => {
  for (const [index, expectedBlue, expectedOrange] of [
    [0, 0, 0], [1, 0, 0], [2, 1, 1], [3, 1, 1], [4, 2, 1], [5, 2, 1], [6, 2, 1]
  ]) {
    const track = tracks[index];
    const race = createRace(track, 'red', 'medium');
    const drivers = [0, 4].map((index) => ({
      car: race.cars[index + 1],
      ai: race.ai[index],
      stops: 0,
      wasRefuelling: false
    }));
    for (let frame = 0; frame < 60 * 90 * track.laps && drivers.some(({ car }) => !car.finished); frame++) {
      for (const driver of drivers) {
        if (driver.car.finished) continue;
        const before = driver.car.fuel;
        driver.car.update(1 / 60, driver.ai.controls(track, 1 / 60), track);
        const refuelling = driver.car.fuel > before;
        if (refuelling && !driver.wasRefuelling) driver.stops++;
        driver.wasRefuelling = refuelling;
        assert.ok(driver.car.fuel > 0, `${track.name}: pane seca`);
      }
    }
    assert.deepEqual(drivers.map(({ stops }) => stops), [expectedBlue, expectedOrange], track.name);
    assert.ok(drivers.every(({ car }) => car.finished), track.name);
  }
});
