// ¿El navegador dibuja el 3D sin placa de video? (bitácora 62). Se pregunta acá, en segundo plano: crear un lienzo 3D
// en la página trababa hasta 0,7 s justo cuando la persona empieza a usarla. Responde true solo si el 3D lo hace el
// procesador (por ejemplo, con la "aceleración por hardware" apagada); si no se puede saber, responde false.
try {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl');
  let sinPlaca = false;
  if (gl) {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const nombre = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    sinPlaca = /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i.test(nombre);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  postMessage(sinPlaca);
} catch {
  postMessage(false);
}
