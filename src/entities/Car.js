import { nearestPoint } from '../tracks/trackData.js';
import { updateFuel } from '../core/Fuel.js';

export const MAX_SPEED = 250;
const REVERSE_RATIO = 0.35;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class Car {
  constructor(x, y, angle, color, maxSpeed = MAX_SPEED, attributes = {}) {
    const { accel = 1, handling = 1, offRoad = 0, fuelConsumption = null } = attributes;
    Object.assign(this, { x, y, angle, color, maxSpeed, accel, handling, offRoad });
    this.fuelConsumption = fuelConsumption;
    this.fuel = fuelConsumption === null ? null : 1;
    this.vx = 0;
    this.vy = 0;
    this.nextGate = 0;
    this.laps = 0;
    this.started = false;
    this.finished = false;
    this.finishTime = null;
    this.skidTimer = 0;
    this.reversing = false;
  }

  update(dt, controls, track) {
    if (this.finished) return;
    if (this.fuel !== null) updateFuel(this, controls, track, dt);
    const previous = { x: this.x, y: this.y };
    const surface = nearestPoint(track, this.x, this.y);
    const offTrack = Math.sqrt(surface.distanceSquared) > track.width / 2;
    // Fora da pista a velocidade maxima cai ate 40%; o atributo de tracao
    // (offRoad, 0 a 1) reduz essa perda para carros com melhor aderencia fora
    // do asfalto, chegando a apenas 10% de perda no carro mais off-road.
    const offRoadMultiplier = 0.6 + 0.3 * this.offRoad;
    const limit = this.maxSpeed * (offTrack ? offRoadMultiplier : 1) * (this.fuel === 0 ? 0.35 : 1);
    const reverseLimit = -this.maxSpeed * REVERSE_RATIO;
    const speedAlong = this.vx * Math.cos(this.angle) + this.vy * Math.sin(this.angle);
    const steeringSpeed = clamp(Math.abs(speedAlong) / 85, 0, 1);
    this.angle += controls.steer * 2.45 * steeringSpeed * (speedAlong < -5 ? -1 : 1) * dt;
    const newX = Math.cos(this.angle);
    const newY = Math.sin(this.angle);
    let forward = this.vx * newX + this.vy * newY;
    let lateral = -this.vx * newY + this.vy * newX;
    if (controls.throttle > 0) {
      forward += controls.throttle * 190 * this.accel * dt;
      forward *= Math.exp(-0.12 * dt);
    } else if (controls.throttle < 0) {
      if (forward > 0) {
        // Freio forte: reduz a velocidade frontal ate zerar antes de permitir a re.
        forward = Math.max(0, forward + controls.throttle * 420 * dt);
      } else {
        // Carro parado: mantendo o arrasto para baixo, engata a marcha re automaticamente.
        forward = Math.max(reverseLimit, forward + controls.throttle * 130 * dt);
      }
    } else {
      forward *= Math.exp(-0.8 * dt);
    }
    if (forward > limit) forward = Math.max(limit, forward - 210 * dt);
    forward = clamp(forward, reverseLimit, this.maxSpeed);
    this.reversing = controls.throttle < 0 && forward < -1;
    lateral *= Math.exp(-track.grip * this.handling * dt);
    this.vx = forward * newX - lateral * newY;
    this.vy = forward * newY + lateral * newX;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const nearest = nearestPoint(track, this.x, this.y);
    const distance = Math.sqrt(nearest.distanceSquared);
    const wall = track.width / 2 + 72;
    if (distance > wall) {
      const nx = (this.x - nearest.x) / distance;
      const ny = (this.y - nearest.y) / distance;
      this.x = nearest.x + nx * wall;
      this.y = nearest.y + ny * wall;
      const outward = Math.max(0, this.vx * nx + this.vy * ny);
      this.vx = (this.vx - outward * nx) * 0.7;
      this.vy = (this.vy - outward * ny) * 0.7;
    }

    this.updateCheckpoint(previous, track);
    this.drifting = Math.abs(lateral) > 24 && Math.abs(forward) > 90 && !offTrack;
  }

  updateCheckpoint(previous, track) {
    const gate = track.gates[this.nextGate];
    const before = (previous.x - gate.x) * gate.dx + (previous.y - gate.y) * gate.dy;
    const after = (this.x - gate.x) * gate.dx + (this.y - gate.y) * gate.dy;
    if (before >= 0 || after < 0) return;
    const t = -before / (after - before);
    const x = previous.x + (this.x - previous.x) * t - gate.x;
    const y = previous.y + (this.y - previous.y) * t - gate.y;
    if (Math.abs(-x * gate.dy + y * gate.dx) > track.width / 2 + 65) return;
    if (this.nextGate === 0) {
      if (this.started) {
        this.laps++;
        if (this.laps === (track.laps ?? 3)) this.finished = true;
      } else {
        this.started = true;
      }
    }
    this.nextGate = (this.nextGate + 1) % track.gates.length;
  }
}

export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const minDistance = 32;
  if (distance >= minDistance) return;
  const nx = distance > 0 ? dx / distance : 1;
  const ny = distance > 0 ? dy / distance : 0;
  const overlap = (minDistance - distance) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (relative < 0) {
    const impulse = -relative * 0.8;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
  }
}
