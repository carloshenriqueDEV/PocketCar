import test from 'node:test';
import assert from 'node:assert/strict';
import { InputTouch } from '../src/core/InputTouch.js';
import { Renderer } from '../src/core/Renderer.js';
import { tracks } from '../src/tracks/trackData.js';

test('holding accelerates and horizontal drag steers until release or cancellation', () => {
  const previousWindow = globalThis.window;
  globalThis.window = new EventTarget();
  try {
    const element = new EventTarget();
    element.setPointerCapture = () => {};
    const input = new InputTouch(element);
    const send = (type, x, y = 100, id = 1) => {
      const event = new Event(type, { cancelable: true });
      Object.assign(event, { pointerId: id, clientX: x, clientY: y });
      element.dispatchEvent(event);
    };
    send('pointerdown', 100);
    assert.deepEqual(input.controls, { steer: 0, throttle: 1 });
    send('pointermove', 140, 100);
    assert.deepEqual(input.controls, { steer: 0.5, throttle: 1 });
    send('pointermove', -100, 100);
    assert.deepEqual(input.controls, { steer: -1, throttle: 1 });
    send('pointerup', -100, 100);
    assert.deepEqual(input.controls, { steer: 0, throttle: 0 });
    send('pointerdown', 100);
    send('pointercancel', 100);
    assert.deepEqual(input.controls, { steer: 0, throttle: 0 });
  } finally {
    globalThis.window = previousWindow;
  }
});

test('dragging down past the 15px deadzone brakes, staying released cancels the brake', () => {
  const previousWindow = globalThis.window;
  globalThis.window = new EventTarget();
  try {
    const element = new EventTarget();
    element.setPointerCapture = () => {};
    const input = new InputTouch(element);
    const send = (type, x, y, id = 1) => {
      const event = new Event(type, { cancelable: true });
      Object.assign(event, { pointerId: id, clientX: x, clientY: y });
      element.dispatchEvent(event);
    };
    send('pointerdown', 100, 100);
    send('pointermove', 100, 112);
    assert.deepEqual(input.controls, { steer: 0, throttle: 1 }, 'within the deadzone still accelerates');
    send('pointermove', 100, 120);
    assert.deepEqual(input.controls, { steer: 0, throttle: -1 }, 'past the deadzone requests brake/reverse');
    send('pointermove', 100, 100);
    assert.deepEqual(input.controls, { steer: 0, throttle: 1 }, 'moving back up releases the brake');
    send('pointerup', 100, 100);
    assert.deepEqual(input.controls, { steer: 0, throttle: 0 });
  } finally {
    globalThis.window = previousWindow;
  }
});

test('camera points the car forward toward the top of the portrait viewport', () => {
  const previousWindow = globalThis.window;
  globalThis.window = { devicePixelRatio: 1 };
  try {
    const calls = [];
    const context = new Proxy({}, {
      get(target, key) {
        if (!(key in target)) target[key] = (...args) => calls.push([key, ...args]);
        return target[key];
      }
    });
    const canvas = { clientWidth: 390, clientHeight: 844, getContext: () => context };
    const renderer = new Renderer(canvas);
    const car = { x: 120, y: -30, angle: Math.PI / 3 };
    renderer.reset(car);
    renderer.draw(tracks[0], [car]);
    assert.deepEqual(calls.find(([name]) => name === 'translate'), ['translate', 195, 844 * 0.65]);
    assert.equal(calls.find(([name]) => name === 'rotate')[1], -car.angle - Math.PI / 2);
  } finally {
    globalThis.window = previousWindow;
  }
});
