const definitions = [
  {
    name: 'Circuito Urbano', label: 'URBANO', subtitle: 'ASFALTO · CURVAS ABERTAS', number: '01',
    ground: '#79975d', road: '#707b77', border: '#d8d1b3', line: '#efead0', accent: '#e8a34f', width: 194, grip: 5.2,
    points: [[0, 620], [-460, 620], [-700, 500], [-740, 240], [-740, -380], [-620, -620], [-340, -670], [340, -670], [620, -620], [740, -380], [740, 250], [690, 500], [460, 620]]
  },
  {
    name: 'Deserto Poeirento', label: 'DESERTO', subtitle: 'TERRA · DERRAPAGEM', number: '02',
    ground: '#d4a36a', road: '#b97346', border: '#efc183', line: '#f8dbab', accent: '#ea7745', width: 202, grip: 3.7,
    points: [[0, 660], [-430, 660], [-690, 540], [-730, 300], [-520, 80], [-240, -100], [-430, -300], [-620, -500], [-430, -670], [20, -650], [380, -700], [680, -530], [650, -260], [370, -70], [430, 100], [690, 310], [660, 540], [420, 660]]
  },
  {
    name: 'GP Noturno', label: 'NOTURNO', subtitle: 'NEON · CURVAS FECHADAS', number: '03',
    ground: '#222f38', road: '#414c55', border: '#30b8bd', line: '#d6f5eb', accent: '#a882ef', width: 194, grip: 5,
    points: [[0, 700], [-450, 700], [-700, 580], [-720, 340], [-510, 250], [-270, 250], [-170, 100], [-310, -30], [-600, -30], [-720, -210], [-680, -500], [-470, -690], [0, -690], [460, -690], [700, -530], [690, -300], [460, -210], [220, -210], [120, -50], [260, 100], [550, 100], [710, 270], [700, 520], [480, 700]]
  }
];

function catmull(a, b, c, d, t) {
  return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
}

function createTrack(definition) {
  const control = definition.points;
  const points = [];
  for (let i = 0; i < control.length; i++) {
    const a = control[(i - 1 + control.length) % control.length];
    const b = control[i];
    const c = control[(i + 1) % control.length];
    const d = control[(i + 2) % control.length];
    for (let j = 0; j < 12; j++) {
      const t = j / 12;
      points.push({ x: catmull(a[0], b[0], c[0], d[0], t), y: catmull(a[1], b[1], c[1], d[1], t) });
    }
  }
  const distances = [0];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    distances.push(distances[i] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const length = distances.at(-1);
  const track = { ...definition, points, distances, length };
  const count = Math.ceil(length / 110);
  track.gates = Array.from({ length: count }, (_, i) => pointAt(track, i * length / count));
  return track;
}

export function pointAt(track, distance) {
  const d = ((distance % track.length) + track.length) % track.length;
  let low = 0;
  let high = track.points.length;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if (track.distances[middle] <= d) low = middle;
    else high = middle;
  }
  const a = track.points[low];
  const b = track.points[(low + 1) % track.points.length];
  const segment = track.distances[low + 1] - track.distances[low];
  const t = (d - track.distances[low]) / segment;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / segment, dy: (b.y - a.y) / segment, distance: d };
}

export function nearestPoint(track, x, y) {
  let best = { distanceSquared: Infinity };
  for (let i = 0; i < track.points.length; i++) {
    const a = track.points[i];
    const b = track.points[(i + 1) % track.points.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / lengthSquared));
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const distanceSquared = (x - px) ** 2 + (y - py) ** 2;
    if (distanceSquared < best.distanceSquared) {
      const length = Math.sqrt(lengthSquared);
      best = { x: px, y: py, dx: dx / length, dy: dy / length, distanceSquared, distance: track.distances[i] + t * length };
    }
  }
  return best;
}

export const tracks = definitions.map(createTrack);
