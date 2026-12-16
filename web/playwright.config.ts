import { defineConfig, devices } from '@playwright/test';

// Las pruebas usan su propio puerto (4400) y siempre arman el sitio de cero:
// así no se mezclan con el "npm run dev" que tengas prendido en el 4321.
const PORT = 4400;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Bitácora 51: varias pruebas miden tiempos de animación y, con más de 300 corriendo juntas, alguna falla al azar
  // (siempre una distinta; solas pasan). Una que falla se repite una vez: si pasa, el informe la marca "flaky"
  // (inestable) en vez de esconderla.
  retries: 1,
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Ninguna prueba le manda visitas al Google Analytics real: esas direcciones no existen para este navegador.
    launchOptions: { args: ['--host-resolver-rules=MAP www.googletagmanager.com 127.0.0.1, MAP *.google-analytics.com 127.0.0.1, MAP *.analytics.google.com 127.0.0.1'] },
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --force`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /fluidez\.spec/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testIgnore: /fluidez\.spec/ },
    // Fluidez (bitácora 46): mide cuadros por segundo, así que corre al final y de a una prueba por vez (con las demás
    // pruebas en paralelo la compu está ocupada y los números no dicen nada).
    { name: 'fluidez', use: { ...devices['Desktop Chrome'] }, testMatch: /fluidez\.spec/, fullyParallel: false, dependencies: ['desktop', 'mobile'] },
  ],
});
