const BRAKE_DEADZONE = 15;

export class InputTouch {
  constructor(element) {
    this.element = element;
    this.pointer = null;
    this.steer = 0;
    this.braking = false;
    this.keys = new Set();
    element.addEventListener('pointerdown', (event) => {
      if (this.pointer !== null) return;
      event.preventDefault();
      this.pointer = event.pointerId;
      this.origin = { x: event.clientX, y: event.clientY };
      element.setPointerCapture(event.pointerId);
    });
    element.addEventListener('pointermove', (event) => {
      if (event.pointerId !== this.pointer) return;
      event.preventDefault();
      this.steer = Math.max(-1, Math.min(1, (event.clientX - this.origin.x) / 80));
      this.braking = event.clientY - this.origin.y > BRAKE_DEADZONE;
    });
    const release = (event) => {
      if (event.pointerId === this.pointer) {
        this.pointer = null;
        this.steer = 0;
        this.braking = false;
      }
    };
    element.addEventListener('pointerup', release);
    element.addEventListener('pointercancel', release);
    element.addEventListener('lostpointercapture', release);
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(event.key)) {
        event.preventDefault();
        this.keys.add(event.key);
      }
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key));
    window.addEventListener('blur', () => this.reset());
  }

  reset() {
    this.pointer = null;
    this.steer = 0;
    this.braking = false;
    this.keys.clear();
  }

  get controls() {
    const forward = (this.pointer !== null && !this.braking) || this.keys.has('ArrowUp') || this.keys.has('w') ? 1 : 0;
    const brake = (this.pointer !== null && this.braking) || this.keys.has('ArrowDown') || this.keys.has('s') ? 1 : 0;
    return {
      steer: Math.max(-1, Math.min(1, this.steer + (this.keys.has('ArrowRight') || this.keys.has('d') ? 1 : 0) - (this.keys.has('ArrowLeft') || this.keys.has('a') ? 1 : 0))),
      throttle: Math.max(-1, Math.min(1, forward - brake))
    };
  }
}
