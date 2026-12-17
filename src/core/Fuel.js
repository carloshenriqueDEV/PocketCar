import { nearestPoint } from '../tracks/trackData.js';

export const PIT_START = 180;
export const PIT_END = 420;
export const PIT_SPEED = 20;

export function inPit(track, x, y) {
  const point = nearestPoint(track, x, y);
  return point.distance >= PIT_START && point.distance <= PIT_END &&
    point.distanceSquared <= (track.width / 2) ** 2;
}

export function updateFuel(car, controls, track, dt) {
  const trackFactor = track.laps === 3 ? 0.8 : track.number === '04' ? 1.45 : 1;
  const rate = 200 / (track.length * 1.7) * trackFactor;
  car.fuel = Math.max(0, car.fuel - Math.max(0, controls.throttle) * car.fuelConsumption * rate * dt);
  if (inPit(track, car.x, car.y) && Math.hypot(car.vx, car.vy) <= PIT_SPEED) {
    car.fuel = Math.min(1, car.fuel + 0.25 * dt);
  }
}
