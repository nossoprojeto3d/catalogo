// Endereço de máquina local ou da rede de casa (teste), nunca um site publicado.
export const ehLocal = (host: string) =>
  host === 'localhost' || host === '[::1]' || /^127\./.test(host) || /^(10|192\.168)\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || /\.(local|localhost|test)$/.test(host);
