// Captura screenshots de alta resolución para la galería de Devpost.
// Todo el UI del juego vive dentro del canvas Phaser → interacción por coordenadas.
// Requiere el juego servido en http://localhost:4173 (npx serve dist/client -l 4173).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const EXE = 'C:/Users/DavidDiazMerino/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe';
const OUT = 'marketing/gallery/raw';
mkdirSync(OUT, { recursive: true });

const W = 390, H = 844;
// Coordenadas de referencia tomadas de la sesión de Chrome (columna 539x945) → escaladas
const X = (cx) => Math.round((cx * W) / 539);
const Y = (cy) => Math.round((cy * H) / 945);

const browser = await chromium.launch({
  executablePath: EXE,
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const page = await browser.newPage({
  viewport: { width: W, height: H },
  deviceScaleFactor: 3,
});

const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const click = async (cx, cy) => {
  await page.mouse.click(X(cx), Y(cy));
};

await page.goto('http://localhost:4173/game', { waitUntil: 'networkidle' });
await sleep(3000);
await shot('01-match');

await click(384, 619); // Shoot for Spain
await sleep(1500);
await shot('02-scouting');

await click(267, 614); // Let's roll
await sleep(2000);
await shot('03-tutorial'); // HOW TO SHOOT (primer tiro)
await page.mouse.click(195, 517); // Got it! (centro del botón medido en el screenshot 3x)
await sleep(800);
await shot('04-track');

// Drag back estilo tirachinas (proporcional al tiro bueno de la sesión Chrome)
const sx = X(266), sy = Y(620), ex = X(356), ey = Y(881);
await page.mouse.move(sx, sy);
await page.mouse.down();
for (let i = 1; i <= 14; i++) {
  await page.mouse.move(sx + ((ex - sx) * i) / 14, sy + ((ey - sy) * i) / 14);
  await sleep(28);
}
await sleep(250);
await shot('04b-aiming'); // flecha de apuntado a tope de potencia
await page.mouse.up();
await sleep(300);
// En headless el pointerup no dispara el handler de Phaser: lanzar directamente.
await page.evaluate(() => {
  const g = window.__plcGame;
  const s = g.scene.scenes.find((sc) => sc.scene && sc.scene.key === 'Shot');
  if (s && s.power >= 5 && !s.locked) {
    s.aiming = false;
    s.aimAnchorG.clear();
    void s.fire();
  }
});

// Ráfaga durante la animación (tiempo real en headless)
const times = [700, 1400, 2200, 3000, 3800, 4600, 5400, 6400, 7600, 9000, 10500];
let prev = 0;
for (let i = 0; i < times.length; i++) {
  await sleep(times[i] - prev);
  prev = times[i];
  await shot(`05-anim-${String(i).padStart(2, '0')}`);
}
await sleep(2500);
await shot('06-result');

await page.mouse.click(196, 753); // Standings & bracket (centro medido en 06-result)
await sleep(1200);
await shot('07-bracket');

await browser.close();
console.log('done');
