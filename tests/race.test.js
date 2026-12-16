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
  for (let lap = 0; lap < track.laps; lap++) {
    for (let gate = 1; gate < track.gates.length; gate++) {
      car.updateCheckpoint(crossing(car, track.gates[gate]), track);
    }
    car.updateCheckpoint(crossing(car, track.gates[0]), track);
    assert.equal(car.laps, lap + 1);
  }
  assert.equal(car.finished, true);
});

test('a stuck AI car engages reverse automatically to return to the track', () => {
  const track = tracks[0];
  const p = pointAt(track, 300);
  const car = new Car(p.x, p.y, Math.atan2(p.dy, p.dx), 'rival');
  const controller = new AIController(car, 'balanced');
  const dt = 1 / 60;
  let frame = 0;
  let triggeredAt = null;
  while (frame < 200 && triggeredAt === null) {
    const controls = controller.controls(track, dt);
    frame++;
    if (controls.throttle === -1) {
      triggeredAt = frame;
    } else {
      assert.equal(controls.throttle, 1, 'should keep accelerating before the stuck threshold');
    }
  }
  assert.ok(triggeredAt !== null, 'controller must force reverse once stuck long enough');
  assert.ok(Math.abs(triggeredAt * dt - 1.5) < dt + 1e-9, 'reverse should trigger right after 1.5s stuck');
  assert.ok(controller.unstuckTime > 0);
  let reverseFrames = 0;
  while (controller.unstuckTime > 0 && reverseFrames < 200) {
    assert.equal(controller.controls(track, dt).throttle, -1, 'reverse boost should hold while unstuckTime is active');
    reverseFrames++;
  }
  assert.ok(Math.abs(reverseFrames * dt - 0.8) < dt + 1e-9, 'reverse boost should last about 0.8s');
});

test('AI profiles cruise at different throttle and apply a lateral wobble to avoid single file', () => {
  const track = tracks[0];
  const p = pointAt(track, 500);
  const economic = new AIController(new Car(p.x, p.y, Math.atan2(p.dy, p.dx), 'rival'), 'economic', 10);
  const aggressive = new AIController(new Car(p.x, p.y, Math.atan2(p.dy, p.dx), 'rival'), 'aggressive', 10);
  assert.equal(economic.controls(track, 0).throttle, 0.8, 'economic profile should cruise below full throttle to save fuel');
  assert.equal(aggressive.controls(track, 0).throttle, 1, 'aggressive profile should cruise at full throttle');

  const steerAt = (distance) => {
    const point = pointAt(track, distance);
    const car = new Car(point.x, point.y, Math.atan2(point.dy, point.dx), 'rival');
    return new AIController(car, 'balanced', 19).controls(track, 0).steer;
  };
  const steers = new Set([steerAt(0), steerAt(250), steerAt(500), steerAt(750)]);
  assert.ok(steers.size > 1, 'lateral wobble should vary the steering target along the track');
});

test('both rivals complete every lap on every track', () => {
  for (const track of tracks) {
    const cars = ['aggressive', 'balanced'].map((profile) => {
      const start = pointAt(track, -65);
      const lane = profile === 'aggressive' ? -38 : 38;
      return new Car(start.x - start.dy * lane, start.y + start.dx * lane, Math.atan2(start.dy, start.dx), 'rival', MAX_SPEED * (profile === 'aggressive' ? 1 : 0.95));
    });
    const controllers = cars.map((car, index) => new AIController(car, index === 0 ? 'aggressive' : 'balanced'));
    const frameCap = 60 * 90 * track.laps;
    for (let frame = 0; frame < frameCap && cars.some((car) => !car.finished); frame++) {
      for (let i = 0; i < cars.length; i++) cars[i].update(1 / 60, controllers[i].controls(track, 1 / 60), track);
      if (cars.every((car) => !car.finished)) collideCars(cars[0], cars[1]);
    }
    for (const car of cars) assert.equal(car.laps, track.laps, `${track.name}: rival did not finish`);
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

test('a car with a better off-road attribute loses less top speed off the track', () => {
  const track = tracks[0];
  const p = pointAt(track, 200);
  const offset = track.width / 2 + 25;
  const makeCar = (offRoad) => new Car(p.x - p.dy * offset, p.y + p.dx * offset, Math.atan2(p.dy, p.dx), 'rival', MAX_SPEED, { offRoad });
  const weak = makeCar(0);
  const strong = makeCar(1);
  for (let i = 0; i < 70; i++) {
    weak.update(1 / 60, { steer: 0, throttle: 1 }, track);
    strong.update(1 / 60, { steer: 0, throttle: 1 }, track);
  }
  const weakSpeed = Math.hypot(weak.vx, weak.vy);
  const strongSpeed = Math.hypot(strong.vx, strong.vy);
  assert.ok(weakSpeed <= MAX_SPEED * 0.6 + 2, 'offRoad 0 keeps the original 40% penalty ceiling');
  assert.ok(strongSpeed > MAX_SPEED * 0.75, 'offRoad 1 should retain most of its top speed off the track');
  assert.ok(strongSpeed > weakSpeed + 40, 'better off-road traction should clearly outrun worse traction off the track');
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
