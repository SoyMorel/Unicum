import { prefersReducedMotion } from './setup';

// Videos cortos de Trabajos (<video data-inview muted playsinline loop preload="none" poster>): se reproducen solo
// mientras se ven y se pausan al salir de pantalla. Con "reducir movimiento" no se reproducen (queda el póster).
// Devuelve una función para dejar de observarlos.
export function observeVideos(root: ParentNode = document): () => void {
  const videos = [...root.querySelectorAll<HTMLVideoElement>('video[data-inview]')];
  if (!videos.length || prefersReducedMotion()) return () => {};

  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const video = target as HTMLVideoElement;
      if (isIntersecting) {
        if (video.preload === 'none') video.preload = 'auto';
        // play() puede fallar si el navegador lo bloquea (ahorro de batería): queda el póster, sin error visible.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
  }, { rootMargin: '10% 0px' });

  videos.forEach((v) => io.observe(v));
  return () => io.disconnect();
}
