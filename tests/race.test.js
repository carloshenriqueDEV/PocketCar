import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, pointAt } from '../src/tracks/trackData.js';
import { Car, collideCars, MAX_SPEED } from '../src/entities/Car.js';
import { AIController } from '../src/entities/AIController.js';

function crossing(car, gate, direction = 1, offset = 0) {
  const previous = { x: gate.x - gate.dx * direction * 5 - gate.dy * offset, y: gate.y - gate.dy * direction * 5 + gate.dx * offset };
  car.x = gate.x + gate.dx * direction * 5 - gate.dy * offset;
  car.y = gate.y + gate.dy * direction * 5 + gate.dx * offset;
  return previous;
}

test('checkpoints must be crossed in order, forward and within the track', () => {
  const track = tracks[0];
  const car = new Car(0, 0, 0, 'blue');
  car.updateCheckpoint(crossing(car, track.gates[0], -1), track);
  assert.equal(car.started, false);
  car.updateCheckpoint(crossing(car, track.gates[0], 1, track.width), track);
  assert.equal(car.started, false);
  car.updateCheckpoint(crossing(car, track.gates[0]), track);
  assert.equal(car.started, true);
  car.updateCheckpoint(crossing(car, track.gates[0]), track);
  assert.equal(car.laps, 0);
  for (let lap = 0; lap < 3; lap++) {
    for (let gate = 1; gate < track.gates.length; gate++) {
      car.updateCheckpoint(crossing(car, track.gates[gate]), track);
    }
    car.updateCheckpoint(crossing(car, track.gates[0]), track);
    assert.equal(car.laps, lap + 1);
  }
  assert.equal(car.finished, true);
});

test('both rivals complete three laps together on every track', () => {
  for (const track of tracks) {
    const cars = [true, false].map((aggressive) => {
      const start = pointAt(track, -65);
      const lane = aggressive ? -38 : 38;
      return new Car(start.x - start.dy * lane, start.y + start.dx * lane, Math.atan2(start.dy, start.dx), 'rival', MAX_SPEED * (aggressive ? 1 : 0.95));
    });
    const controllers = cars.map((car, index) => new AIController(car, index === 0));
    for (let frame = 0; frame < 60 * 150 && cars.some((car) => !car.finished); frame++) {
      for (let i = 0; i < cars.length; i++) cars[i].update(1 / 60, controllers[i].controls(track), track);
      if (cars.every((car) => !car.finished)) collideCars(cars[0], cars[1]);
    }
    for (const car of cars) assert.equal(car.laps, 3, `${track.name}: rival did not finish`);
  }
});

test('braking stops the car before reverse engages, capped at 35% of top speed', () => {
  const track = tracks[0];
  const p = pointAt(track, 0);
  const car = new Car(p.x, p.y, Math.atan2(p.dy, p.dx), 'blue');
  for (let i = 0; i < 120; i++) car.update(1 / 60, { steer: 0, throttle: 1 }, track);
  assert.ok(Math.hypot(car.vx, car.vy) > 0, 'car should be moving forward');
  let sawStandstillBeforeReverse = false;
  let speedAlong = Infinity;
  for (let i = 0; i < 300; i++) {
    car.update(1 / 60, { steer: 0, throttle: -1 }, track);
    speedAlong = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
    if (Math.abs(speedAlong) < 1) sawStandstillBeforeReverse = true;
    if (car.reversing) break;
  }
  assert.ok(sawStandstillBeforeReverse, 'car must pass through a near-zero speed before reversing');
  assert.ok(car.reversing, 'reverse gear should engage after braking to a stop');
  for (let i = 0; i < 180; i++) car.update(1 / 60, { steer: 0, throttle: -1 }, track);
  const reverseSpeed = Math.abs(car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle));
  assert.ok(reverseSpeed <= MAX_SPEED * 0.35 + 1, 'reverse speed must stay capped at 35% of top speed');
});

test('steering at rest does not rotate the car and off-road limits speed', () => {
  const track = tracks[0];
  const p = pointAt(track, 200);
  const car = new Car(p.x - p.dy * (track.width / 2 + 25), p.y + p.dx * (track.width / 2 + 25), Math.atan2(p.dy, p.dx), 'blue');
  const initialAngle = car.angle;
  car.update(1 / 60, { steer: 1, throttle: 0 }, track);
  assert.equal(car.angle, initialAngle);
  for (let i = 0; i < 600; i++) car.update(1 / 60, { steer: 0, throttle: 1 }, track);
  assert.ok(Math.hypot(car.vx, car.vy) <= MAX_SPEED * 0.6 + 2);
});

test('car collision separates overlapping cars and transfers momentum', () => {
  const a = new Car(0, 0, 0, 'blue');
  const b = new Car(25, 0, 0, 'red');
  a.vx = 100;
  collideCars(a, b);
  assert.ok(Math.hypot(b.x - a.x, b.y - a.y) >= 32);
  assert.ok(b.vx > 0);
  assert.ok(a.vx < 100);
});
