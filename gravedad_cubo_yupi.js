// ============================================================================
// Motor de gravedad y física — Cubo Saltante Yupi
// Extraído de index.html (función step + constantes de física y portales).
// ============================================================================

const PS = 0.75; // Tamaño del jugador en casillas
let CH = 12;     // Altura del techo en casillas
let HOL = new Set(); // Columnas donde no hay techo sólido (huecos)

const SOLID_TYPES = new Set([0, 1, 2, 4, 5, 6, 7, 30, 31, 32, 33]);
const PORTAL_TYPES = new Set([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);

/*
  Modos de juego (p.m):
    0 = Cubo   (salto + buffer de 0.12s + gravedad ±65)
    1 = Nave   (empuje vertical continuo +44 / -34, límite ±9)
    2 = OVNI   (impulso en cada toque +13, gravedad -50)
    3 = Bola   (invierte gravedad en el suelo con impulso ±45, gravedad ±60)
    4 = Araña  (teletransporte/cambio rápido de gravedad ±6, gravedad ±85)
    5 = Onda   (diagonal constante según input)

  Portales de gravedad:
    16 = Invierte la gravedad hacia el techo (p.gr = -1)
    17 = Restaura la gravedad hacia el suelo (p.gr =  1)

  Portales de modo:
    10..15 -> p.m = t - 10 (al volver a cubo reinicia vy = 0 y gr = 1)

  Portales de velocidad:
    18 = 0.72x | 19 = 1.0x | 20 = 1.28x | 21 = 1.58x
*/

function step(p, dt, j, e, sp, grid) {
  const mode = p.m;
  let speed = sp * (p.speedMul || 1);
  if (p.dash > 0) {
    p.dash = Math.max(0, p.dash - dt);
    speed *= 1.65;
  }

  // Cálculo de velocidad vertical y gravedad según el modo activo
  if (mode == 0) {
    if (e) p.jb = 0.12;
    p.jb = Math.max(0, (p.jb || 0) - dt);
    if ((j || p.jb > 0) && p.g) {
      p.vy = 16.5 * p.gr;
      p.jb = 0;
    }
    p.vy -= 65 * dt * p.gr;
  } else if (mode == 1) {
    p.vy = Math.max(-9, Math.min(9, p.vy + (j ? 44 : -34) * dt * p.gr));
  } else if (mode == 2) {
    if (e) p.vy = 13 * p.gr;
    p.vy -= 50 * dt * p.gr;
  } else if (mode == 5) {
    p.vy = (j ? speed : -speed) * p.gr;
  } else {
    // Bola (mode 3) y Araña (mode 4): invierten gravedad al tocar con el pie/techo
    if (e && p.g) {
      p.gr = -p.gr;
      p.vy = -p.gr * (mode == 3 ? 45 : 6);
    }
    p.vy -= p.gr * (mode == 3 ? 60 : 85) * dt;
  }

  const py = p.y;
  const gr = p.gr;
  p.y += p.vy * dt;
  p.x += speed * dt;
  p.g = 0;

  // Colisión con el suelo (y = 0)
  if (p.y <= 0) {
    p.y = 0;
    if (p.vy < 0) p.vy = 0;
    if (gr > 0) p.g = 1;
  }

  // Colisión con el techo (y = CH) respetando huecos (HOL)
  {
    const hl = HOL.has(Math.floor(p.x)) && HOL.has(Math.floor(p.x + PS));
    if (!hl) {
      if (py >= CH && p.y < CH && p.vy <= 0) {
        p.y = CH;
        p.vy = 0;
        p.g = 1;
      } else if (p.y > CH - PS && p.y < CH) {
        p.y = CH - PS;
        if (p.vy > 0) p.vy = 0;
        if (gr < 0) p.g = 1;
      }
    }
  }

  // Portales de modo, gravedad y velocidad.
  // Incluye la condición espejo para cuando el cubo viaja boca abajo (p.gr < 0).
  L.o.forEach((o, i) => {
    const [t, x, y] = o;
    if (
      !PORTAL_TYPES.has(t) ||
      usedTriggers.has(i) ||
      Math.abs(p.x - x) > 0.34 ||
      (p.m === 0 &&
        (p.y + PS <= y || p.y >= y + 3) &&
        !(p.gr < 0 && !(CH - p.y <= y || CH - PS - p.y >= y + 3)))
    ) {
      return;
    }
    usedTriggers.add(i);

    if (t >= 10 && t <= 15) {
      p.m = t - 10;
      if (p.m === 0) {
        p.vy = 0;
        p.gr = 1;
      } else if (p.m === 3 || p.m === 4) {
        p.vy = 0;
      }
    } else if (t === 16) {
      p.gr = -1;
      p.g = 0;
      p.vy = Math.max(2, Math.abs(p.vy));
    } else if (t === 17) {
      p.gr = 1;
      p.g = 0;
      p.vy = -Math.abs(p.vy);
    } else if (t === 18) {
      p.speedMul = 0.72;
    } else if (t === 19) {
      p.speedMul = 1;
    } else if (t === 20) {
      p.speedMul = 1.28;
    } else if (t === 21) {
      p.speedMul = 1.58;
    }
  });

  if (p.m !== mode) rotX = p.x;
}