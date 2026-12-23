// Easteregg: das Faultier mit seiner Hantel, freigestellt (ohne Grund, Strahlen und Funken), als Bild fuer das Geraet
import { slothArt } from '../components/sloth.js';

const art = slothArt('lift').replace(/<path[^>]*fill="#F2AD45"\/>/g, '');
export const FAULTIER = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-49 -9 98 98">${art}</svg>`)}`;
