// Pirate demo cast in the Play-Doh look (2D rig cards, castFor {genre:false}) + an eye patch that can flip up.
import { castFor } from "../rig/library.js";

const F = (n) => (Math.round(n * 10) / 10).toString();
// patch over the screen-right eye; up = flipped onto the forehead (eye open underneath)
function patch(P, up) {
  const prev = P.faceExtra;
  return (c) => {
    const { W, H, hx, hy, INK } = c; const E = P.eyes; const top = hy - H / 2; const eyeY = top + (E.y ?? 0.53) * H;
    const ex = hx + (P.faceShift ?? 0) * W + (E.sp ?? 0.15) * W; const py = up ? eyeY - 0.17 * W : eyeY;
    const rx = 0.095 * W, ry = 0.085 * W; const lw = 0.02 * W;
    let s = prev ? prev(c) : "";
    s += `<path d="M${F(hx - 0.5 * W)},${F(py - 0.2 * W)} L${F(ex - rx * 0.8)},${F(py - ry * 0.5)} M${F(ex + rx * 0.8)},${F(py - ry * 0.5)} L${F(hx + 0.5 * W)},${F(py + 0.02 * W)}" stroke="#1d1a1e" stroke-width="${F(0.026 * W)}" stroke-linecap="round"/>`;
    s += `<ellipse cx="${F(ex)}" cy="${F(py)}" rx="${F(rx)}" ry="${F(ry)}" fill="#1d1a1e" stroke="${INK}" stroke-width="${F(lw)}"/>`;
    s += `<path d="M${F(ex - rx * 0.5)},${F(py - ry * 0.45)} Q${F(ex)},${F(py - ry * 0.75)} ${F(ex + rx * 0.45)},${F(py - ry * 0.4)}" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="${F(lw * 0.8)}" stroke-linecap="round"/>`;
    return s;
  };
}

const C = castFor("pirate-pd", [
  { name: "Pip", wear: { hat: "tricorn", outfit: "coat", outfitCol: "#b8283a", shirt: "#f4efe6", tie: "#f4efe6" }, colors: { skin: "#f1c9a5", cloth: "#b8283a", hair: "#3a2416", shoe: "#2a1a12" }, glasses: null },
  { name: "Barnaby", wear: { hat: "bandana", outfit: "sailor" }, colors: { skin: "#e0a77e", cloth: "#26386a", hair: "#5a3a22", shoe: "#2a1a12" }, glasses: null },
], { genre: false });

export const PIP_DOWN = { ...C.pip, faceExtra: patch(C.pip, false) };
export const PIP_UP = { ...C.pip, faceExtra: patch(C.pip, true) };
export const BARNABY = C.barnaby;
