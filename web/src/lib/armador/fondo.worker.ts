// Saca el fondo del dibujo en segundo plano (bitácora 63): así la página no se congela mientras tanto, ni en un
// celular lento. Recibe los píxeles, los devuelve sin fondo y dice qué recortar.
import { procesarFondo } from './fondo';

self.onmessage = (e: MessageEvent<{ data: ArrayBuffer; width: number; height: number }>) => {
  const { width, height } = e.data;
  const data = new Uint8ClampedArray(e.data.data);
  const { resultado, caja } = procesarFondo({ data, width, height });
  (self as unknown as Worker).postMessage({ data: data.buffer, resultado, caja }, [data.buffer]);
};
