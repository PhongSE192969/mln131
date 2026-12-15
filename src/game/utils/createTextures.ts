import Phaser from 'phaser';
import { createExplorerSpriteSheet } from './characterSprites';

function paintCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, width, height);
  draw(ctx, width, height);
  tex.refresh();
}

function createPlatformTexture(
  scene: Phaser.Scene,
  key: string,
  topColor: string,
  bodyTop: string,
  bodyBot: string,
  trimColor: string,
  accentColor: string,
  motif: 'traditional' | 'lab' | 'neon' | 'eco',
): void {
  paintCanvas(scene, key, 192, 40, (ctx, w, h) => {
    const shadow = ctx.createLinearGradient(0, h - 10, 0, h);
    shadow.addColorStop(0, 'rgba(2, 6, 23, 0.5)');
    shadow.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(4, h - 10, w - 8, 10);

    const bodyGrad = ctx.createLinearGradient(0, 4, 0, h - 4);
    bodyGrad.addColorStop(0, bodyTop);
    bodyGrad.addColorStop(1, bodyBot);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(1, 4, w - 2, h - 8, 6);
    ctx.fill();

    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(1, 4, w - 2, h - 8, 6);
    ctx.stroke();

    const topGrad = ctx.createLinearGradient(0, 4, w, 4);
    topGrad.addColorStop(0, accentColor);
    topGrad.addColorStop(0.5, topColor);
    topGrad.addColorStop(1, accentColor);
    ctx.fillStyle = topGrad;
    ctx.fillRect(6, 4, w - 12, 4);

    if (motif === 'traditional') {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.6;
      for (let x = 24; x < w - 16; x += 48) {
        ctx.beginPath();
        ctx.roundRect(x - 12, 14, 24, 12, 4);
        ctx.stroke();
        ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
        ctx.beginPath();
        ctx.arc(x, 20, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (motif === 'lab') {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
      for (let x = 14; x < w - 20; x += 28) {
        ctx.fillRect(x, 14, 16, 10);
      }
      ctx.fillStyle = '#38bdf8';
      for (let x = 18; x < w - 18; x += 28) {
        ctx.fillRect(x, 17, 8, 3);
      }
    } else if (motif === 'neon') {
      ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
      for (let x = 12; x < w - 18; x += 36) {
        ctx.fillRect(x, 13, 26, 13);
      }
      ctx.fillStyle = '#f472b6';
      for (let x = 25; x < w - 12; x += 36) {
        ctx.beginPath();
        ctx.arc(x, 19.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
      ctx.fillRect(12, 15, w - 24, 9);
      ctx.fillStyle = '#fbbf24';
      for (let x = 20; x < w - 16; x += 40) {
        ctx.beginPath();
        ctx.arc(x, 19.5, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function createMidgroundSilhouettes(scene: Phaser.Scene): void {
  paintCanvas(scene, 'midground-level-1', 1024, 320, (ctx, _w, h) => {
    ctx.fillStyle = 'rgba(7, 22, 38, 0.72)';
    const buildings = [
      [40, 120, 90], [150, 175, 110], [280, 95, 70], [380, 150, 130],
      [540, 110, 85], [650, 185, 120], [800, 130, 95], [920, 160, 80],
    ];
    buildings.forEach(([x, bh, bw], idx) => {
      const y = h - bh;
      ctx.fillRect(x, y, bw, bh);
      if (idx % 2 === 0) {
        ctx.beginPath();
        ctx.moveTo(x - 10, y);
        ctx.quadraticCurveTo(x + bw / 2, y - 28, x + bw + 10, y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(x + bw * 0.45, y - 34, 4, 34);
      }
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(251, 191, 36, 0.28)' : 'rgba(34, 211, 238, 0.25)';
      for (let wy = y + 18; wy < h - 20; wy += 22) {
        for (let wx = x + 12; wx < x + bw - 14; wx += 18) {
          ctx.fillRect(wx, wy, 8, 10);
        }
      }
      ctx.fillStyle = 'rgba(7, 22, 38, 0.72)';
    });
  });

  paintCanvas(scene, 'midground-level-2', 1024, 320, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(6, 18, 38, 0.75)';
    for (let x = 50; x < w; x += 220) {
      ctx.fillRect(x, 40, 48, h - 40);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.fillRect(x + 12, 70, 24, 160);
      ctx.fillStyle = 'rgba(6, 18, 38, 0.75)';
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 95);
    ctx.lineTo(w, 95);
    ctx.moveTo(0, 120);
    ctx.lineTo(w, 120);
    ctx.stroke();
  });

  paintCanvas(scene, 'midground-level-3', 1024, 320, (ctx, _w, h) => {
    const blocks = [[30, 220, 130], [210, 180, 120], [390, 240, 140], [590, 195, 130], [770, 230, 150]];
    blocks.forEach(([x, bh, bw], idx) => {
      const y = h - bh;
      ctx.fillStyle = 'rgba(19, 12, 42, 0.78)';
      ctx.fillRect(x, y, bw, bh);
      if (idx < blocks.length - 1) {
        ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
        ctx.fillRect(x + bw, y + 60, 60, 14);
      }
      for (let wy = y + 20; wy < h - 24; wy += 24) {
        for (let wx = x + 16; wx < x + bw - 18; wx += 24) {
          ctx.fillStyle = (wx + wy) % 3 === 0 ? 'rgba(244, 114, 182, 0.35)' : 'rgba(251, 191, 36, 0.28)';
          ctx.fillRect(wx, wy, 12, 12);
        }
      }
    });
  });

  paintCanvas(scene, 'midground-level-4', 1024, 320, (ctx, _w, h) => {
    const spires = [[60, 210, 90], [240, 160, 110], [450, 250, 130], [680, 180, 110], [870, 220, 100]];
    spires.forEach(([x, bh, bw]) => {
      const y = h - bh;
      ctx.fillStyle = 'rgba(6, 32, 28, 0.7)';
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + bw * 0.2, y, x + bw * 0.5, y);
      ctx.quadraticCurveTo(x + bw * 0.8, y, x + bw, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  });
}

export function createGameTextures(scene: Phaser.Scene): void {
  createExplorerSpriteSheet(scene);
  if (scene.textures.exists('terminal')) return;

  createPlatformTexture(scene, 'platform-level-1', '#fde68a', '#16283d', '#091526', '#d97706', '#22d3ee', 'traditional');
  createPlatformTexture(scene, 'platform-level-2', '#bae6fd', '#0f2544', '#061124', '#0284c7', '#38bdf8', 'lab');
  createPlatformTexture(scene, 'platform-level-3', '#f5d0fe', '#241345', '#110826', '#a855f7', '#ec4899', 'neon');
  createPlatformTexture(scene, 'platform-level-4', '#d1fae5', '#0b382f', '#051e1a', '#10b981', '#fbbf24', 'eco');
  createPlatformTexture(scene, 'platform', '#a5f3fc', '#0f2544', '#061124', '#0891b2', '#22d3ee', 'lab');

  createMidgroundSilhouettes(scene);

  paintCanvas(scene, 'capsule', 48, 64, (ctx) => {
    const aura = ctx.createRadialGradient(24, 32, 4, 24, 32, 24);
    aura.addColorStop(0, 'rgba(34, 211, 238, 0.45)');
    aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 8, 48, 48);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(11, 7, 26, 50, 12);
    ctx.fill();
    ctx.stroke();

    const coreGrad = ctx.createLinearGradient(15, 14, 33, 50);
    coreGrad.addColorStop(0, '#67e8f9');
    coreGrad.addColorStop(0.5, '#0ea5e9');
    coreGrad.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.roundRect(15, 14, 18, 34, 8);
    ctx.fill();

    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.arc(24, 30, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.roundRect(17, 17, 3.5, 22, 2);
    ctx.fill();
  });

  paintCanvas(scene, 'terminal', 124, 164, (ctx) => {
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.roundRect(30, 146, 64, 14, 5);
    ctx.fill();

    const bodyGrad = ctx.createLinearGradient(24, 44, 100, 150);
    bodyGrad.addColorStop(0, '#1e293b');
    bodyGrad.addColorStop(1, '#09111e');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(24, 46, 76, 104, 10);
    ctx.fill();
    ctx.stroke();

    const holoGlow = ctx.createRadialGradient(62, 42, 8, 62, 42, 56);
    holoGlow.addColorStop(0, 'rgba(34, 211, 238, 0.35)');
    holoGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = holoGlow;
    ctx.fillRect(0, 0, 124, 90);

    ctx.fillStyle = 'rgba(6, 44, 66, 0.92)';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(10, 8, 104, 68, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(103, 232, 249, 0.85)';
    ctx.fillRect(22, 22, 64, 4);
    ctx.fillStyle = 'rgba(165, 243, 252, 0.55)';
    ctx.fillRect(22, 34, 80, 4);
    ctx.fillRect(22, 46, 52, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(22, 58, 36, 4);

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(62, 106, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(62, 106, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  paintCanvas(scene, 'checkpoint', 72, 120, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(12, 104, 48, 12, 4);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(29, 28, 14, 78, 5);
    ctx.fill();
    ctx.stroke();

    const orbGlow = ctx.createRadialGradient(36, 28, 3, 36, 28, 28);
    orbGlow.addColorStop(0, 'rgba(56, 189, 248, 0.7)');
    orbGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = orbGlow;
    ctx.beginPath();
    ctx.arc(36, 28, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(36, 28, 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(36, 28, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  paintCanvas(scene, 'portal-locked', 132, 186, (ctx) => {
    ctx.fillStyle = '#09111e';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(66, 95, 48, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(66, 95, 36, 64, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  paintCanvas(scene, 'portal-open', 132, 186, (ctx) => {
    const outerGlow = ctx.createRadialGradient(66, 95, 16, 66, 95, 86);
    outerGlow.addColorStop(0, 'rgba(103, 232, 249, 0.85)');
    outerGlow.addColorStop(0.55, 'rgba(139, 92, 246, 0.45)');
    outerGlow.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = outerGlow;
    ctx.fillRect(0, 0, 132, 186);

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(66, 95, 48, 78, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(66, 95, 36, 64, 0, 0, Math.PI * 2);
    ctx.stroke();

    const inner = ctx.createRadialGradient(66, 95, 4, 66, 95, 52);
    inner.addColorStop(0, '#ecfeff');
    inner.addColorStop(0.45, '#22d3ee');
    inner.addColorStop(1, 'rgba(49, 46, 129, 0.85)');
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.ellipse(66, 95, 32, 58, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  paintCanvas(scene, 'energy-barrier', 46, 120, (ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(6, 2, 34, 14, 4);
    ctx.roundRect(6, 104, 34, 14, 4);
    ctx.fill();
    ctx.stroke();

    const beamGrad = ctx.createLinearGradient(12, 0, 34, 0);
    beamGrad.addColorStop(0, 'rgba(34, 211, 238, 0.1)');
    beamGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.9)');
    beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0.1)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(14, 16, 18, 88);

    ctx.fillStyle = 'rgba(103, 232, 249, 0.75)';
    for (let y = 22; y < 100; y += 12) {
      ctx.fillRect(10, y, 26, 3);
    }
  });

  const drawCore = (key: string, ringColor: string, centerColor: string, glowColor: string) => {
    paintCanvas(scene, key, 76, 76, (ctx) => {
      const glow = ctx.createRadialGradient(38, 38, 4, 38, 38, 36);
      glow.addColorStop(0, glowColor);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 76, 76);

      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(38, 38, 24, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(38, 38, 15, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = centerColor;
      ctx.beginPath();
      ctx.arc(38, 38, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  };
  drawCore('core-off', '#475569', '#334155', 'rgba(15, 23, 42, 0.35)');
  drawCore('core-on', '#34d399', '#fef08a', 'rgba(52, 211, 153, 0.65)');

  paintCanvas(scene, 'spark', 16, 16, (ctx) => {
    const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, 'rgba(165, 243, 252, 0.85)');
    g.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 16);
  });

  paintCanvas(scene, 'dust', 24, 24, (ctx) => {
    const g = ctx.createRadialGradient(12, 12, 2, 12, 12, 12);
    g.addColorStop(0, 'rgba(226, 232, 240, 0.7)');
    g.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 24, 24);
  });

  paintCanvas(scene, 'ring', 64, 64, (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.stroke();
  });

  paintCanvas(scene, 'glow-pool', 160, 160, (ctx) => {
    const g = ctx.createRadialGradient(80, 80, 4, 80, 80, 80);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 160, 160);
  });

  paintCanvas(scene, 'prop-lantern', 36, 56, (ctx) => {
    const g = ctx.createRadialGradient(18, 28, 3, 18, 28, 18);
    g.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 10, 36, 36);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(18, 14);
    ctx.stroke();
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.ellipse(18, 28, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(18, 28, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  paintCanvas(scene, 'prop-holo-dna', 48, 84, (ctx) => {
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
    ctx.lineWidth = 2;
    for (let y = 8; y < 76; y += 10) {
      const dx = Math.sin(y * 0.14) * 12;
      ctx.beginPath();
      ctx.moveTo(24 - dx, y);
      ctx.lineTo(24 + dx, y);
      ctx.stroke();
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(24 - dx, y, 2.4, 0, Math.PI * 2);
      ctx.arc(24 + dx, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
