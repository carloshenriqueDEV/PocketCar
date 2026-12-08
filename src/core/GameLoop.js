export class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.last = 0;
    this.frame = this.frame.bind(this);
  }

  start() {
    this.last = 0;
    requestAnimationFrame(this.frame);
  }

  frame(time) {
    const dt = this.last ? Math.min((time - this.last) / 1000, 0.05) : 0;
    this.last = time;
    this.update(dt);
    this.render();
    requestAnimationFrame(this.frame);
  }
}
