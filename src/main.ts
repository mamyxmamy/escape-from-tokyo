import './styles/base.css';
import './styles/pwa.css';
import './styles/title.css';
import './styles/base-menu.css';
import './styles/tokyo-map.css';
import './styles/hud.css';
import './styles/result.css';
import { AppController } from './core/AppController';
import { viewportManager } from './core/ViewportManager';
import { pwaInstallPrompt } from './ui/PwaInstallPrompt';

function preventTouchQuirks(): void {
  document.addEventListener(
    'gesturestart',
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );
  document.addEventListener(
    'contextmenu',
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );
}

preventTouchQuirks();
viewportManager.init();
pwaInstallPrompt.init();

if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let swReloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !swReloaded) {
      swReloaded = true;
      window.location.reload();
    }
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {
        // Ignore SW registration failure in restricted sandboxes
      });
  });
}

const stageRoot = document.getElementById('stage-root');
if (!stageRoot) throw new Error('#stage-root missing');

const app = new AppController(stageRoot);
app.start();
