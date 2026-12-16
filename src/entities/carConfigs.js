/**
 * Parâmetros dos 7 carros selecionáveis.
 *
 * `bars` são valores normalizados (0 a 1) usados para desenhar as barras de
 * atributo na tela inicial (Velocidade, Aceleração, Curva, Off-Road, Consumo).
 * `physics` traz os multiplicadores já aplicados à física do carro, incluindo
 * `offRoad` (mesma escala 0 a 1 de `bars.offRoad`), que reduz a perda de
 * velocidade máxima fora da pista. O atributo `fuel` ainda não tem efeito na
 * corrida: será ligado quando o sistema de combustível for implementado.
 * `profile` descreve o estilo de pilotagem da IA quando o carro é um
 * oponente: 'aggressive' (arrisca mais nas curvas), 'balanced' (precisão
 * constante) ou 'economic' (conduz de forma mais comedida).
 */
export const carConfigs = [
  {
    id: 'blue', name: 'Azul', specialty: 'Equilibrado',
    advantage: 'Bom balanço geral entre velocidade, curva e consumo.',
    disadvantage: 'Não lidera nenhum atributo isolado.',
    idealTrack: 'Pistas mistas e urbanas.',
    color: '#218ddd', profile: 'balanced', lane: 0,
    bars: { speed: 0.5, accel: 0.5, curve: 0.5, offRoad: 0.5, fuel: 0.5 },
    physics: { speed: 1, accel: 1, handling: 1, offRoad: 0.5 }
  },
  {
    id: 'red', name: 'Vermelho', specialty: 'Velocidade Final',
    advantage: 'Maior velocidade máxima nas retas longas.',
    disadvantage: 'Curvas mais pesadas e maior consumo de combustível.',
    idealTrack: 'Circuitos rápidos de retas longas.',
    color: '#eb5951', profile: 'aggressive', lane: -15,
    bars: { speed: 1, accel: 0.55, curve: 0.35, offRoad: 0.3, fuel: 0.3 },
    physics: { speed: 1.15, accel: 1.02, handling: 0.9, offRoad: 0.3 }
  },
  {
    id: 'yellow', name: 'Amarelo', specialty: 'Aderência e Curvas',
    advantage: 'Faz curvas fechadas sem perder velocidade (pouco drift).',
    disadvantage: 'Velocidade final menor nas retas.',
    idealTrack: 'Pistas travadas com grampos.',
    color: '#f4c34d', profile: 'balanced', lane: 15,
    bars: { speed: 0.4, accel: 0.5, curve: 1, offRoad: 0.45, fuel: 0.55 },
    physics: { speed: 0.97, accel: 1, handling: 1.3, offRoad: 0.45 }
  },
  {
    id: 'black', name: 'Preto', specialty: 'Tração Off-Road',
    advantage: 'Perde muito menos velocidade na terra, cascalho ou fora da pista.',
    disadvantage: 'Arranque um pouco mais lento no asfalto liso.',
    idealTrack: 'Pistas de terra e deserto.',
    color: '#2b2f33', profile: 'economic', lane: -25,
    bars: { speed: 0.5, accel: 0.4, curve: 0.45, offRoad: 1, fuel: 0.5 },
    physics: { speed: 1, accel: 0.94, handling: 0.97, offRoad: 1 }
  },
  {
    id: 'purple', name: 'Roxo', specialty: 'Aceleração Rápida',
    advantage: 'Arranque explosivo na largada e saída de curvas/pit-stop.',
    disadvantage: 'Velocidade máxima moderada.',
    idealTrack: 'Pistas curtas com muitas curvas de 90°.',
    color: '#8b6fe0', profile: 'aggressive', lane: 25,
    bars: { speed: 0.5, accel: 1, curve: 0.5, offRoad: 0.35, fuel: 0.45 },
    physics: { speed: 1, accel: 1.25, handling: 1, offRoad: 0.35 }
  },
  {
    id: 'orange', name: 'Laranja', specialty: 'Econômico',
    advantage: 'Menor consumo de combustível por volta (menos paradas).',
    disadvantage: 'Menor aceleração com o tanque cheio.',
    idealTrack: 'Pistas longas com muitas voltas.',
    color: '#ea7745', profile: 'economic', lane: -8,
    bars: { speed: 0.45, accel: 0.35, curve: 0.5, offRoad: 0.4, fuel: 1 },
    physics: { speed: 0.985, accel: 0.93, handling: 1, offRoad: 0.4 }
  },
  {
    id: 'white', name: 'Branco', specialty: 'Drift Controlado',
    advantage: 'Desliza nas curvas mantendo o embalo sem perder controle.',
    disadvantage: 'Difícil de controlar em pistas molhadas.',
    idealTrack: 'Pistas largas de asfalto com curvas abertas.',
    color: '#e7ebe4', profile: 'aggressive', lane: 8,
    bars: { speed: 0.55, accel: 0.5, curve: 0.25, offRoad: 0.35, fuel: 0.5 },
    physics: { speed: 1.02, accel: 1, handling: 0.85, offRoad: 0.35 }
  }
];
