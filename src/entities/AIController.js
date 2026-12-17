import { nearestPoint, pointAt } from '../tracks/trackData.js';
import { inPit, PIT_START, PIT_END, PIT_SPEED } from '../core/Fuel.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const angleDifference = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const STUCK_SPEED = 15;
const STUCK_DELAY = 1.5;
const UNSTUCK_DURATION = 0.8;
const WOBBLE_AMPLITUDE = 6;

// Ajustes por perfil de pilotagem: o quanto a curva reduz a velocidade segura
// (bendFactor), o piso dessa reducao (speedFloor) e o throttle maximo em
// retas (cruiseThrottle), usado pelo perfil economico para poupar combustivel.
const PROFILE_TUNING = {
  aggressive: { bendFactor: 0.35, speedFloor: 0.62, cruiseThrottle: 1 },
  balanced: { bendFactor: 0.6, speedFloor: 0.55, cruiseThrottle: 1 },
  economic: { bendFactor: 0.78, speedFloor: 0.5, cruiseThrottle: 0.8 }
};

export class AIController {
  constructor(car, profile = 'balanced', lane = 19) {
    this.car = car;
    this.profile = PROFILE_TUNING[profile] ? profile : 'balanced';
    this.lane = lane;
    // Fase propria por carro para que o pequeno desvio lateral de cada IA
    // nao fique sincronizado, evitando que todas sigam em fila indiana.
    this.wobblePhase = lane * 0.3;
    this.stuckTime = 0;
    this.unstuckTime = 0;
    this.pitting = false;
  }

  controls(track, dt = 0) {
    const car = this.car;
    const speed = Math.hypot(car.vx, car.vy);
    const nearest = nearestPoint(track, car.x, car.y);
    const atPit = inPit(track, car.x, car.y);
    if (car.fuel !== null && car.fuel < 0.35) this.pitting = true;
    if (this.pitting && car.fuel >= 0.99) this.pitting = false;
    if (this.pitting && atPit) {
      this.stuckTime = 0;
      this.unstuckTime = 0;
      return { steer: 0, throttle: speed > PIT_SPEED ? -1 : 0 };
    }

    if (this.unstuckTime > 0) {
      this.unstuckTime = Math.max(0, this.unstuckTime - dt);
      const desired = Math.atan2(nearest.y - car.y, nearest.x - car.x);
      return { steer: clamp(angleDifference(desired, car.angle) * 2.3, -1, 1), throttle: -1 };
    }

    this.stuckTime = !atPit && speed < STUCK_SPEED ? this.stuckTime + dt : 0;
    if (this.stuckTime > STUCK_DELAY) {
      this.stuckTime = 0;
      this.unstuckTime = UNSTUCK_DURATION;
      return this.controls(track, 0);
    }

    const tuning = PROFILE_TUNING[this.profile];
    const lookahead = 85 + speed * 0.36;
    const target = pointAt(track, nearest.distance + lookahead);
    const wobble = Math.sin(nearest.distance * 0.012 + this.wobblePhase) * WOBBLE_AMPLITUDE;
    const targetLane = this.lane + wobble;
    const targetX = target.x - target.dy * targetLane;
    const targetY = target.y + target.dx * targetLane;
    const desired = Math.atan2(targetY - car.y, targetX - car.x);
    const difference = angleDifference(desired, car.angle);
    const future = pointAt(track, nearest.distance + lookahead + 100);
    const bend = Math.abs(angleDifference(Math.atan2(future.dy, future.dx), Math.atan2(target.dy, target.dx)));
    const safeSpeed = car.maxSpeed * clamp(1 - bend * tuning.bendFactor, tuning.speedFloor, 1);
    const toPit = (PIT_START - nearest.distance + track.length) % track.length;
    if (this.pitting && toPit < Math.max(100, speed * 0.6) && nearest.distance > PIT_END) {
      return { steer: clamp(difference * 2.3, -1, 1), throttle: speed > 120 ? -0.5 : tuning.cruiseThrottle };
    }
    return {
      steer: clamp(difference * 2.3, -1, 1),
      throttle: speed > safeSpeed ? -0.5 : tuning.cruiseThrottle
    };
  }
}
