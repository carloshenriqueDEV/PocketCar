import { registerSW } from 'virtual:pwa-register';

/**
 * Escuta atualizações do Service Worker (registerType: 'prompt') e deixa o
 * chamador decidir quando aplicá-las, em vez de recarregar automaticamente.
 */
export class PwaUpdater {
  constructor(onUpdateAvailable) {
    this.updateSW = registerSW({
      onNeedRefresh: () => onUpdateAvailable()
    });
  }

  apply() {
    this.updateSW(true);
  }
}
