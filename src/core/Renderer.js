import { pointAt } from '../tracks/trackData.js';
import { PIT_START, PIT_END } from './Fuel.js';

function roadPath(ctx, track) {
  ctx.beginPath();
  ctx.moveTo(track.points[0].x, track.points[0].y);
  for (const point of track.points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas, minimap = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimap = minimap;
    this.mapTrack = null;
    this.camera = null;
    this.marks = [];
  }

  reset(player) {
    this.camera = { x: player.x, y: player.y };
    this.marks = [];
  }

  update(dt, cars) {
    const player = cars[0];
    const smoothing = 1 - Math.exp(-dt * 5);
    this.camera.x += (player.x - this.camera.x) * smoothing;
    this.camera.y += (player.y - this.camera.y) * smoothing;
    for (const car of cars) {
      car.skidTimer -= dt;
      if (car.drifting && car.skidTimer <= 0) {
        const sideX = -Math.sin(car.angle) * 9;
        const sideY = Math.cos(car.angle) * 9;
        this.marks.push({ x: car.x - Math.cos(car.angle) * 16, y: car.y - Math.sin(car.angle) * 16, sideX, sideY, angle: car.angle, life: 3 });
        car.skidTimer = 0.07;
      }
    }
    for (const mark of this.marks) mark.life -= dt;
    this.marks = this.marks.filter((mark) => mark.life > 0);
  }

  draw(track, cars) {
    const ctx = this.ctx;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.round(width * pixelRatio) || this.canvas.height !== Math.round(height * pixelRatio)) {
      this.canvas.width = Math.round(width * pixelRatio);
      this.canvas.height = Math.round(height * pixelRatio);
    }
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.fillStyle = track.ground;
    ctx.fillRect(0, 0, width, height);
    const zoom = Math.max(0.75, Math.min(1.05, width / 390));
    ctx.translate(width / 2, height * 0.65);
    ctx.scale(zoom, zoom);
    ctx.rotate(-cars[0].angle - Math.PI / 2);
    ctx.translate(-this.camera.x, -this.camera.y);
    this.drawScenery(ctx, track);
    roadPath(ctx, track);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = track.border;
    ctx.lineWidth = track.width + 20;
    ctx.stroke();
    ctx.strokeStyle = track.road;
    ctx.lineWidth = track.width;
    ctx.stroke();
    ctx.strokeStyle = track.line;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 22]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    this.drawPit(ctx, track);
    this.drawFinish(ctx, track);
    for (const mark of this.marks) {
      ctx.save();
      ctx.globalAlpha = mark.life / 3 * 0.35;
      ctx.strokeStyle = '#202629';
      ctx.lineWidth = 3;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(mark.x + mark.sideX * sign, mark.y + mark.sideY * sign);
        ctx.lineTo(mark.x + mark.sideX * sign - Math.cos(mark.angle) * 10, mark.y + mark.sideY * sign - Math.sin(mark.angle) * 10);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const car of cars) this.drawCar(ctx, car);
    if (this.minimap) this.drawMinimap(track, cars);
  }

  drawPit(ctx, track) {
    ctx.save();
    ctx.beginPath();
    for (let distance = PIT_START; distance <= PIT_END; distance += 20) {
      const point = pointAt(track, distance);
      if (distance === PIT_START) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.strokeStyle = 'rgba(255, 202, 80, 0.3)';
    ctx.lineWidth = track.width;
    ctx.stroke();
    const point = pointAt(track, (PIT_START + PIT_END) / 2);
    ctx.translate(point.x, point.y);
    ctx.rotate(Math.atan2(point.dy, point.dx));
    ctx.fillStyle = '#fff4c2';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PIT • COMBUSTÍVEL', 0, 0);
    ctx.restore();
  }

  drawMinimap(track, cars) {
    const canvas = this.minimap;
    const ctx = canvas.getContext('2d');
    if (this.mapTrack !== track) {
      const xs = track.points.map((point) => point.x);
      const ys = track.points.map((point) => point.y);
      const margin = track.width / 2 + 72;
      const minX = Math.min(...xs) - margin;
      const maxX = Math.max(...xs) + margin;
      const minY = Math.min(...ys) - margin;
      const maxY = Math.max(...ys) + margin;
      const scale = Math.min((canvas.width - 24) / (maxX - minX), (canvas.height - 24) / (maxY - minY));
      this.mapTransform = {
        scale,
        x: (canvas.width - (maxX - minX) * scale) / 2 - minX * scale,
        y: (canvas.height - (maxY - minY) * scale) / 2 - minY * scale
      };
      this.mapTrack = track;
    }
    const { scale, x, y } = this.mapTransform;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    roadPath(ctx, track);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = track.width;
    ctx.strokeStyle = '#b2c4bc';
    ctx.stroke();
    ctx.restore();
    for (const car of [...cars.slice(1), cars[0]]) {
      ctx.beginPath();
      ctx.arc(x + car.x * scale, y + car.y * scale, car === cars[0] ? 9 : 7, 0, Math.PI * 2);
      ctx.fillStyle = car.color;
      ctx.fill();
      ctx.lineWidth = car === cars[0] ? 4 : 2;
      ctx.strokeStyle = car === cars[0] ? '#fff' : '#26393b';
      ctx.stroke();
    }
  }

  drawScenery(ctx, track) {
    for (let x = -1100; x <= 1100; x += 150) {
      for (let y = -1100; y <= 1100; y += 150) {
        const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const v = seed - Math.floor(seed);
        const px = x + v * 50;
        const py = y + v * 40;
        ctx.save();
        ctx.translate(px, py);
        if (track.label === 'DESERTO') {
          if (v > 0.48) {
            ctx.fillStyle = '#57805a';
            ctx.fillRect(-3, -13, 6, 25);
            ctx.fillRect(-9, -8, 6, 5);
            ctx.fillRect(-9, -13, 4, 9);
            ctx.fillRect(3, -5, 6, 5);
            ctx.fillRect(6, -10, 4, 9);
          } else {
            ctx.fillStyle = '#ad8059';
            ctx.beginPath();
            ctx.ellipse(0, 0, 7 + v * 8, 5 + v * 5, 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (track.label === 'URBANO') {
          ctx.fillStyle = '#577c4b';
          ctx.beginPath();
          ctx.arc(0, 0, 8 + v * 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#73945a';
          ctx.beginPath();
          ctx.arc(-3, -3, 5 + v * 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = v > 0.5 ? '#85e3dd' : '#b5a0e9';
          ctx.fillRect(-2, -2, 4, 4);
        }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawFinish(ctx, track) {
    const start = pointAt(track, 0);
    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(Math.atan2(start.dy, start.dx));
    const size = track.width / 12;
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 12; y++) {
        ctx.fillStyle = (x + y) % 2 ? '#20272b' : '#f8f6e8';
        ctx.fillRect((x - 1) * size, -track.width / 2 + y * size, size, size);
      }
    }
    ctx.restore();
  }

  drawCar(ctx, car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle + Math.PI / 2);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath();
    ctx.roundRect(-15, -25, 34, 57, 8);
    ctx.fill();
    ctx.fillStyle = '#1e2426';
    for (const x of [-18, 14]) for (const y of [-17, 12]) ctx.fillRect(x, y, 5, 12);
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-16, -29, 32, 58, 9);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.fillRect(-12, -22, 24, 3);
    ctx.fillStyle = '#a8d1d1';
    ctx.beginPath();
    ctx.roundRect(-12, -13, 24, 13, 4);
    ctx.fill();
    ctx.fillStyle = '#27414c';
    ctx.beginPath();
    ctx.roundRect(-12, 4, 24, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#f9e9ae';
    ctx.fillRect(-12, -28, 7, 3);
    ctx.fillRect(5, -28, 7, 3);
    ctx.fillStyle = car.reversing ? '#f5f7f2' : '#e87462';
    ctx.fillRect(-12, 25, 7, 3);
    ctx.fillRect(5, 25, 7, 3);
    ctx.restore();
  }
}
