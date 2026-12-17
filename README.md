# Pocket Car

Jogo de corrida arcade para celular em modo retrato, com três pistas, dois rivais e três voltas. Gratuito, sem anúncios ou compras.

## Executar

Requer Node.js 20.19+ ou 22.12+.

```sh
npm install
npm run dev
```

Abra o endereço mostrado pelo Vite. No celular em pé, toque e mantenha pressionado em qualquer ponto da pista para acelerar; arraste para a esquerda ou direita para fazer curvas. Soltar reduz a velocidade gradualmente. A câmera acompanha o carro, mantendo a direção da corrida voltada para cima. No computador também é possível usar as setas ou WASD (baixo/S freia ou dá ré).

As três pistas estão liberadas para teste. Use o botão de pausa para continuar, reiniciar ou voltar ao menu. O jogo pausa automaticamente quando perde visibilidade.

Antes de jogar, escolha o carrinho azul, vermelho ou amarelo e a dificuldade **Easy**, **Medium** ou **Hard**. O carrinho escolhido tem a mesma velocidade máxima; os outros dois são controlados pelo computador. A dificuldade altera a velocidade máxima dos rivais: Easy usa 80%, Medium 100% e Hard 110% de suas velocidades habituais. O vermelho mantém o comportamento agressivo, o amarelo usa uma linha deslocada e é 5% mais lento, e o azul usa outra linha deslocada quando controlado pela IA. Reiniciar ou avançar de pista mantém as escolhas.

Durante a corrida, o mapa no canto superior direito mostra os três carros nas respectivas cores; o marcador com contorno branco é o seu. O mapa mostra o traçado inteiro com orientação fixa, enquanto a câmera principal acompanha a direção do veículo.

O combustível diminui ao acelerar e varia conforme o carro. Na área amarela
marcada como PIT, reduza a velocidade para abastecer; é possível sair antes
de completar o tanque. Sem combustível, a velocidade máxima cai 65%.

O volume inicial da música e do motor é baixo e pode ser ajustado no menu, inclusive para zero. A música muda com a pista; o motor acompanha a velocidade. Ambos pausam junto com a corrida. A reprodução começa após tocar em Jogar, conforme as regras de áudio do navegador.

## Produção e instalação

```sh
npm test
npm run build
npm run preview
```

Publique o conteúdo de `dist` em um servidor HTTPS (ou use localhost para desenvolvimento). Abra o jogo online ao menos uma vez para instalar o cache; depois adicione-o à tela inicial pelo navegador. O modo offline depende da instalação bem-sucedida do service worker. No iOS, use Compartilhar → Adicionar à Tela de Início; a apresentação em tela cheia e a orientação dependem do suporte do navegador/sistema.

O jogo usa Canvas 2D, Web Audio e gráficos vetoriais, sem recursos externos em tempo de execução. Os arquivos de áudio são incluídos no cache offline. Os portões sequenciais e direcionais impedem que a linha de chegada conte voltas sem percorrer os checkpoints.

## Créditos de áudio

- Motor: [Car Engine Loop 96kHz, 4s](https://opengameart.org/content/car-engine-loop-96khz-4s), por qubodup, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Arquivo normalizado original; velocidade de reprodução e volume são alterados durante o jogo.
- Circuito Urbano: [Pure Raceway](https://opengameart.org/content/pure-raceway), por MintoDog, [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Deserto Poeirento: [Desert Run](https://opengameart.org/content/2-midi-songs-desert-run-drum-theme), por tapatilorenzo, CC0.
- GP Noturno: [Neon sign Circuit [Remake]](https://opengameart.org/content/neon-sign-circuit-remake), por MintoDog, CC0.
