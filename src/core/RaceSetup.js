import { Car, MAX_SPEED } from '../entities/Car.js';
import { AIController } from '../entities/AIController.js';
import { pointAt } from '../tracks/trackData.js';

export const vehicles = [
  { id: 'blue', name: 'Azul', color: '#218ddd', speed: 1, aggressive: false, lane: -19 },
  { id: 'red', name: 'Vermelho', color: '#eb5951', speed: 1, aggressive: true, lane: 0 },
  { id: 'yellow', name: 'Amarelo', color: '#f4c34d', speed: 0.95, aggressive: false, lane: 19 }
];

export const difficulties = [
  { id: 'easy', label: 'Easy', speed: 0.8 },
  { id: 'medium', label: 'Medium', speed: 1 },
  { id: 'hard', label: 'Hard', speed: 1.1 }
];

export function createRace(track, vehicleId, difficultyId) {
  const playerVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId);
  const difficulty = difficulties.find((level) => level.id === difficultyId);
  if (!playerVehicle || !difficulty) throw new Error('Carro ou dificuldade inválida.');
  const rivals = vehicles.filter((vehicle) => vehicle !== playerVehicle);
  const createCar = (distance, lane, vehicle, speed) => {
    const p = pointAt(track, distance);
    return new Car(p.x - p.dy * lane, p.y + p.dx * lane, Math.atan2(p.dy, p.dx), vehicle.color, speed);
  };
  const cars = [
    createCar(-125, 0, playerVehicle, MAX_SPEED),
    ...rivals.map((vehicle, index) => createCar(-65, index === 0 ? -38 : 38, vehicle, MAX_SPEED * vehicle.speed * difficulty.speed))
  ];
  const ai = rivals.map((vehicle, index) => new AIController(cars[index + 1], vehicle.aggressive, vehicle.lane));
  return { track, cars, ai, countdown: 3.8, time: 0 };
}
