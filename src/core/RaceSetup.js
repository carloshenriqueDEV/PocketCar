import { Car, MAX_SPEED } from '../entities/Car.js';
import { AIController } from '../entities/AIController.js';
import { carConfigs } from '../entities/carConfigs.js';
import { pointAt } from '../tracks/trackData.js';

export const vehicles = carConfigs;

export const difficulties = [
  { id: 'easy', label: 'Easy', speed: 0.8 },
  { id: 'medium', label: 'Medium', speed: 1 },
  { id: 'hard', label: 'Hard', speed: 1.1 }
];

const ROW_GAP = 60;
const LANE_OFFSET = 38;

export function createRace(track, vehicleId, difficultyId) {
  const playerVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId);
  const difficulty = difficulties.find((level) => level.id === difficultyId);
  if (!playerVehicle || !difficulty) throw new Error('Carro ou dificuldade inválida.');
  const rivals = vehicles.filter((vehicle) => vehicle !== playerVehicle);
  const createCar = (row, lane, vehicle, speed) => {
    const p = pointAt(track, -65 - row * ROW_GAP);
    const fuelConsumption = 1.25 - vehicle.bars.fuel * 0.65;
    return new Car(p.x - p.dy * lane, p.y + p.dx * lane, Math.atan2(p.dy, p.dx), vehicle.color, speed, { ...vehicle.physics, fuelConsumption });
  };
  const playerRow = Math.ceil(rivals.length / 2);
  const cars = [
    createCar(playerRow, 0, playerVehicle, MAX_SPEED * playerVehicle.physics.speed),
    ...rivals.map((vehicle, index) => createCar(
      Math.floor(index / 2),
      index % 2 === 0 ? -LANE_OFFSET : LANE_OFFSET,
      vehicle,
      MAX_SPEED * vehicle.physics.speed * difficulty.speed
    ))
  ];
  const ai = rivals.map((vehicle, index) => new AIController(cars[index + 1], vehicle.profile, vehicle.lane));
  return { track, cars, ai, countdown: 3.8, time: 0 };
}
