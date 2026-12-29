import './styles/base.css';
import './styles/title.css';
import './styles/tokyo-map.css';
import './styles/hud.css';
import './styles/result.css';
import { AppController } from './core/AppController';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './shared/constants';

function updateStageScale(): void {
  const viewport = document.getElementById('stage-viewport');
  if (!viewport) return;
  const vw = viewport.clientWidth || window.innerWidth;
  const vh = viewport.clientHeight || window.innerHeight;
  const scale = Math.min(vw / LOGICAL_WIDTH, vh / LOGICAL_HEIGHT);
  document.documentElement.style.setProperty('--stage-scale', String(scale));
}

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

window.addEventListener('resize', updateStageScale);
window.addEventListener('orientationchange', () => setTimeout(updateStageScale, 80));

preventTouchQuirks();
updateStageScale();

const stageRoot = document.getElementById('stage-root');
if (!stageRoot) throw new Error('#stage-root missing');

const app = new AppController(stageRoot);
app.start();
