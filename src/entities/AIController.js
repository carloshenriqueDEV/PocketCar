import { nearestPoint, pointAt } from '../tracks/trackData.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const angleDifference = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const STUCK_SPEED = 15;
const STUCK_DELAY = 1.5;
const UNSTUCK_DURATION = 0.8;

export class AIController {
  constructor(car, aggressive = false, lane = aggressive ? 0 : 19) {
    this.car = car;
    this.aggressive = aggressive;
    this.lane = lane;
    this.stuckTime = 0;
    this.unstuckTime = 0;
  }

  controls(track, dt = 0) {
    const car = this.car;
    const speed = Math.hypot(car.vx, car.vy);

    if (this.unstuckTime > 0) {
      this.unstuckTime = Math.max(0, this.unstuckTime - dt);
      const nearest = nearestPoint(track, car.x, car.y);
      const desired = Math.atan2(nearest.y - car.y, nearest.x - car.x);
      return { steer: clamp(angleDifference(desired, car.angle) * 2.3, -1, 1), throttle: -1 };
    }

    this.stuckTime = speed < STUCK_SPEED ? this.stuckTime + dt : 0;
    if (this.stuckTime > STUCK_DELAY) {
      this.stuckTime = 0;
      this.unstuckTime = UNSTUCK_DURATION;
      return this.controls(track, 0);
    }

    const nearest = nearestPoint(track, car.x, car.y);
    const lookahead = 85 + speed * 0.36;
    const target = pointAt(track, nearest.distance + lookahead);
    const targetX = target.x - target.dy * this.lane;
    const targetY = target.y + target.dx * this.lane;
    const desired = Math.atan2(targetY - car.y, targetX - car.x);
    const difference = angleDifference(desired, car.angle);
    const future = pointAt(track, nearest.distance + lookahead + 100);
    const bend = Math.abs(angleDifference(Math.atan2(future.dy, future.dx), Math.atan2(target.dy, target.dx)));
    const safeSpeed = car.maxSpeed * clamp(1 - bend * (this.aggressive ? 0.35 : 0.7), this.aggressive ? 0.62 : 0.48, 1);
    return {
      steer: clamp(difference * 2.3, -1, 1),
      throttle: speed > safeSpeed ? -0.5 : 1
    };
  }
}
