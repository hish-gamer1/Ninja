import type { ActiveEntity, FruitKind, SlicedHalf } from '../types/game';

export interface FruitPalette {
  juice: string;
  outer: string;
  inner: string;
  radius: number;
  points: number;
}

export const FRUIT_CONFIG: Record<FruitKind, FruitPalette> = {
  watermelon: {
    juice: '#FB3758',
    outer: '#16A34A',
    inner: '#EF4444',
    radius: 48,
    points: 2,
  },
  pineapple: {
    juice: '#FACC15',
    outer: '#D97706',
    inner: '#FEF08A',
    radius: 46,
    points: 2,
  },
  orange: {
    juice: '#FB923C',
    outer: '#F97316',
    inner: '#FDBA74',
    radius: 38,
    points: 1,
  },
  apple: {
    juice: '#FDE68A',
    outer: '#DC2626',
    inner: '#FEF3C7',
    radius: 37,
    points: 1,
  },
  dragonfruit: {
    juice: '#F43F5E',
    outer: '#DB2777',
    inner: '#F8FAFC',
    radius: 42,
    points: 2,
  },
  kiwi: {
    juice: '#84CC16',
    outer: '#78350F',
    inner: '#84CC16',
    radius: 34,
    points: 1,
  },
  lemon: {
    juice: '#FDE047',
    outer: '#EAB308',
    inner: '#FEF9C3',
    radius: 35,
    points: 1,
  },
};

function drawGlossHighlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle = -0.55
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, Math.max(rx, ry));
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFruitArtwork(
  ctx: CanvasRenderingContext2D,
  kind: FruitKind,
  r: number,
  isInterior: boolean
) {
  switch (kind) {
    case 'watermelon': {
      // Outer shell
      const rindGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      rindGrad.addColorStop(0, '#4ADE80');
      rindGrad.addColorStop(0.65, '#16A34A');
      rindGrad.addColorStop(1, '#14532D');
      ctx.fillStyle = rindGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      if (!isInterior) {
        // Dark green wavy stripes
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = '#064E3B';
        ctx.lineWidth = r * 0.14;
        ctx.lineCap = 'round';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          const ox = i * r * 0.38;
          ctx.moveTo(ox, -r);
          ctx.bezierCurveTo(ox + r * 0.16, -r * 0.3, ox - r * 0.16, r * 0.3, ox, r);
          ctx.stroke();
        }
        ctx.restore();
        drawGlossHighlight(ctx, -r * 0.32, -r * 0.34, r * 0.34, r * 0.16);
      } else {
        // Pale pith + juicy crimson flesh
        ctx.fillStyle = '#BBF7D0';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
        ctx.fill();

        const fleshGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.83);
        fleshGrad.addColorStop(0, '#FF4D6D');
        fleshGrad.addColorStop(1, '#E11D48');
        ctx.fillStyle = fleshGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.83, 0, Math.PI * 2);
        ctx.fill();

        // Black teardrop seeds
        ctx.fillStyle = '#1E1B18';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.3;
          const dist = r * 0.48;
          ctx.save();
          ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist);
          ctx.rotate(a + Math.PI / 2);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.045, r * 0.085, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      break;
    }

    case 'orange': {
      const skinGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      skinGrad.addColorStop(0, '#FDBA74');
      skinGrad.addColorStop(0.55, '#F97316');
      skinGrad.addColorStop(1, '#C2410C');
      ctx.fillStyle = skinGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      if (!isInterior) {
        // Subtle dimples & leaf
        ctx.fillStyle = 'rgba(154, 52, 18, 0.25)';
        for (let i = 0; i < 10; i++) {
          const a = i * 2.4;
          const d = (0.3 + (i % 3) * 0.2) * r;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Leaf
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.ellipse(r * 0.18, -r * 0.92, r * 0.26, r * 0.12, -0.45, 0, Math.PI * 2);
        ctx.fill();
        drawGlossHighlight(ctx, -r * 0.3, -r * 0.32, r * 0.3, r * 0.15);
      } else {
        // White pith
        ctx.fillStyle = '#FFF7ED';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.89, 0, Math.PI * 2);
        ctx.fill();

        // Citrus wedges
        const segments = 8;
        for (let i = 0; i < segments; i++) {
          const a0 = (i / segments) * Math.PI * 2 + 0.07;
          const a1 = ((i + 1) / segments) * Math.PI * 2 - 0.07;
          ctx.fillStyle = '#FB923C';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, r * 0.8, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#FFF7ED';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'apple': {
      const applePath = () => {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.78);
        ctx.bezierCurveTo(r * 0.75, -r * 1.08, r * 1.15, -r * 0.1, r * 0.72, r * 0.76);
        ctx.bezierCurveTo(r * 0.36, r * 1.05, r * 0.08, r * 0.88, 0, r * 0.82);
        ctx.bezierCurveTo(-r * 0.08, r * 0.88, -r * 0.36, r * 1.05, -r * 0.72, r * 0.76);
        ctx.bezierCurveTo(-r * 1.15, -r * 0.1, -r * 0.75, -r * 1.08, 0, -r * 0.78);
        ctx.closePath();
      };

      const skinGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.05);
      skinGrad.addColorStop(0, '#FCA5A5');
      skinGrad.addColorStop(0.38, '#EF4444');
      skinGrad.addColorStop(1, '#991B1B');
      ctx.fillStyle = skinGrad;
      applePath();
      ctx.fill();

      if (!isInterior) {
        // Stem + leaf
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = r * 0.11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.75);
        ctx.quadraticCurveTo(r * 0.08, -r * 1.08, r * 0.18, -r * 1.14);
        ctx.stroke();

        ctx.fillStyle = '#4ADE80';
        ctx.beginPath();
        ctx.ellipse(r * 0.28, -r * 0.96, r * 0.25, r * 0.12, -0.5, 0, Math.PI * 2);
        ctx.fill();
        drawGlossHighlight(ctx, -r * 0.32, -r * 0.28, r * 0.26, r * 0.14);
      } else {
        ctx.save();
        ctx.scale(0.88, 0.88);
        ctx.fillStyle = '#FEF3C7';
        applePath();
        ctx.fill();
        ctx.restore();

        // Core seeds
        ctx.fillStyle = '#451A03';
        ctx.beginPath();
        ctx.ellipse(-r * 0.12, 0, r * 0.05, r * 0.1, -0.25, 0, Math.PI * 2);
        ctx.ellipse(r * 0.12, 0, r * 0.05, r * 0.1, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'lemon': {
      const drawLemonShape = (scale = 1) => {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.1 * scale, r * 0.8 * scale, 0, 0, Math.PI * 2);
      };
      const lemonGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.1);
      lemonGrad.addColorStop(0, '#FEF08A');
      lemonGrad.addColorStop(0.55, '#FACC15');
      lemonGrad.addColorStop(1, '#CA8A04');
      ctx.fillStyle = lemonGrad;
      drawLemonShape(1);
      ctx.fill();

      // Nibs
      ctx.beginPath();
      ctx.arc(-r * 1.06, 0, r * 0.14, 0, Math.PI * 2);
      ctx.arc(r * 1.06, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fill();

      if (!isInterior) {
        drawGlossHighlight(ctx, -r * 0.28, -r * 0.25, r * 0.35, r * 0.14, -0.2);
      } else {
        ctx.fillStyle = '#FEFCE8';
        drawLemonShape(0.88);
        ctx.fill();

        const segs = 8;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2 + 0.08;
          const a1 = ((i + 1) / segs) * Math.PI * 2 - 0.08;
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.ellipse(0, 0, r * 0.86, r * 0.62, 0, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    case 'dragonfruit': {
      // Flame fins
      ctx.fillStyle = '#84CC16';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(r * 0.78, -r * 0.14);
        ctx.quadraticCurveTo(r * 1.24, -r * 0.22, r * 1.15, r * 0.06);
        ctx.quadraticCurveTo(r * 0.92, r * 0.18, r * 0.78, r * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const pitayaGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
      pitayaGrad.addColorStop(0, '#F472B6');
      pitayaGrad.addColorStop(0.55, '#EC4899');
      pitayaGrad.addColorStop(1, '#9D174D');
      ctx.fillStyle = pitayaGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.92, r * 1.0, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!isInterior) {
        drawGlossHighlight(ctx, -r * 0.28, -r * 0.3, r * 0.28, r * 0.14);
      } else {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.78, r * 0.86, 0, 0, Math.PI * 2);
        ctx.fill();

        // Speckled black seeds
        ctx.fillStyle = '#0F172A';
        for (let i = 0; i < 18; i++) {
          const a = i * 1.9;
          const dist = ((i % 4) + 1) * r * 0.16;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, r * 0.035, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'kiwi': {
      const kiwiGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      kiwiGrad.addColorStop(0, '#A16207');
      kiwiGrad.addColorStop(0.65, '#78350F');
      kiwiGrad.addColorStop(1, '#451A03');
      ctx.fillStyle = kiwiGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.02, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!isInterior) {
        // Fuzzy specks
        ctx.fillStyle = 'rgba(254, 243, 199, 0.2)';
        for (let i = 0; i < 12; i++) {
          const a = i * 1.7;
          const d = (0.25 + (i % 3) * 0.22) * r;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.8, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const emeraldGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.84);
        emeraldGrad.addColorStop(0, '#ECFCCB');
        emeraldGrad.addColorStop(0.32, '#A3E635');
        emeraldGrad.addColorStop(1, '#65A30D');
        ctx.fillStyle = emeraldGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.9, r * 0.76, 0, 0, Math.PI * 2);
        ctx.fill();

        // Seed ring
        ctx.fillStyle = '#1C1917';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.35, r * 0.04, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'pineapple': {
      // Spiky green crown
      ctx.fillStyle = '#16A34A';
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * r * 0.14, -r * 0.82);
        ctx.rotate(i * 0.24);
        ctx.beginPath();
        ctx.moveTo(-r * 0.14, r * 0.1);
        ctx.lineTo(0, -r * 0.56 + Math.abs(i) * r * 0.08);
        ctx.lineTo(r * 0.14, r * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.2, r * 0.1, 0, 0, r);
      bodyGrad.addColorStop(0, '#FBBF24');
      bodyGrad.addColorStop(0.65, '#D97706');
      bodyGrad.addColorStop(1, '#92400E');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.78, r * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!isInterior) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.78, r * 0.96, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
        ctx.lineWidth = 2;
        for (let i = -r * 1.5; i <= r * 1.5; i += r * 0.34) {
          ctx.beginPath();
          ctx.moveTo(i, -r);
          ctx.lineTo(i + r * 1.2, r);
          ctx.moveTo(i + r * 1.2, -r);
          ctx.lineTo(i, r);
          ctx.stroke();
        }
        ctx.restore();
        drawGlossHighlight(ctx, -r * 0.24, -r * 0.28, r * 0.24, r * 0.14);
      } else {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.65, r * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.22, r * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
}

export function drawBomb(
  ctx: CanvasRenderingContext2D,
  entity: ActiveEntity,
  timeMs: number
) {
  const { x, y, radius: r, rotation } = entity;
  const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.012);

  ctx.save();
  ctx.translate(x, y);

  // Subtle crimson danger aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.5);
  aura.addColorStop(0, `rgba(244, 63, 94, ${0.22 + pulse * 0.22})`);
  aura.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rotation);

  // Fuse cap & burning rope
  ctx.fillStyle = '#334155';
  ctx.fillRect(-r * 0.18, -r * 1.08, r * 0.36, r * 0.2);

  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.08);
  ctx.quadraticCurveTo(r * 0.25, -r * 1.38, r * 0.48, -r * 1.24);
  ctx.stroke();

  // Animated spark at fuse tip
  const sparkX = r * 0.48;
  const sparkY = -r * 1.24;
  ctx.fillStyle = pulse > 0.5 ? '#FEF08A' : '#FB923C';
  ctx.beginPath();
  ctx.arc(sparkX, sparkY, 5 + pulse * 3, 0, Math.PI * 2);
  ctx.fill();

  // Metallic dark sphere
  const sphereGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  sphereGrad.addColorStop(0, '#475569');
  sphereGrad.addColorStop(0.5, '#1E1B2E');
  sphereGrad.addColorStop(1, '#090514');
  ctx.fillStyle = sphereGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Hazard outline & X emblem
  ctx.strokeStyle = `rgba(244, 63, 94, ${0.65 + pulse * 0.35})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  const cross = r * 0.32;
  ctx.beginPath();
  ctx.moveTo(-cross, -cross);
  ctx.lineTo(cross, cross);
  ctx.moveTo(cross, -cross);
  ctx.lineTo(-cross, cross);
  ctx.stroke();

  drawGlossHighlight(ctx, -r * 0.32, -r * 0.32, r * 0.28, r * 0.13);
  ctx.restore();
}

export function drawWholeEntity(
  ctx: CanvasRenderingContext2D,
  entity: ActiveEntity,
  timeMs: number
) {
  if (entity.kind === 'bomb') {
    drawBomb(ctx, entity, timeMs);
    return;
  }

  ctx.save();
  ctx.translate(entity.x, entity.y);
  ctx.rotate(entity.rotation);

  // Subtle neon rim glow matching fruit juice color
  ctx.shadowColor = FRUIT_CONFIG[entity.kind].juice;
  ctx.shadowBlur = 16;

  drawFruitArtwork(ctx, entity.kind, entity.radius, false);
  ctx.restore();
}

export function drawSlicedHalf(ctx: CanvasRenderingContext2D, half: SlicedHalf) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, half.alpha);
  ctx.translate(half.x, half.y);
  ctx.rotate(half.rotation);

  // Clip to half-plane along the slice angle
  ctx.save();
  ctx.rotate(half.sliceAngle);
  ctx.beginPath();
  const clipSize = half.radius * 1.8;
  if (half.side === -1) {
    ctx.rect(-clipSize, -clipSize, clipSize * 2, clipSize);
  } else {
    ctx.rect(-clipSize, 0, clipSize * 2, clipSize);
  }
  ctx.clip();
  ctx.rotate(-half.sliceAngle);

  drawFruitArtwork(ctx, half.kind, half.radius, true);

  // Crisp bright cut edge line
  ctx.rotate(half.sliceAngle);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-half.radius * 0.95, 0);
  ctx.lineTo(half.radius * 0.95, 0);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}
