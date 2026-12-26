import { BASKETBALL_COURT } from './gameConfig';
import { getObjectivePickupLabel, type ObjectivePickup } from './objectives';
import { drawSimpleWorldPrompt } from './extrasRenderer';
import type { Corpse, PortalState, RouletteTableState, Turret } from './types';

export function drawBasketballCourt(ctx: CanvasRenderingContext2D): void {
  const { x, y, w, h, hoopX, hoopY } = BASKETBALL_COURT;
  ctx.save();

  // Court concrete pad
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  // Inner painted wood/clay court markings
  ctx.fillStyle = '#b45309';
  ctx.globalAlpha = 0.32;
  ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);

  // Center line & circle
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, y + 12);
  ctx.lineTo(cx, y + h - 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.stroke();

  // 3-pt arcs & paint boxes on both ends
  ctx.strokeRect(x + 12, cy - 32, 52, 64);
  ctx.strokeRect(x + w - 64, cy - 32, 52, 64);

  // Hoops (both ends, primary at hoopX)
  for (const hx of [x + 18, hoopX]) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx === hoopX ? hx + 6 : hx - 6, hoopY - 18);
    ctx.lineTo(hx === hoopX ? hx + 6 : hx - 6, hoopY + 18);
    ctx.stroke();

    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(hx, hoopY, 9, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.fillText('SÂN BÓNG RỔ', cx, y + 26);

  ctx.restore();
}

export function drawBasketball(ctx: CanvasRenderingContext2D, x: number, y: number, r = 9): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(2, 4, r, r * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ea580c';
  ctx.strokeStyle = '#431407';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.stroke();
  ctx.restore();
}

export function drawDucCopNpc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  timeSec: number,
  armedWithKnife: boolean,
  laughing: boolean
): void {
  const bob = Math.sin(timeSec * 8) * 1.5;
  ctx.save();
  ctx.translate(x, y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(2, 3, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(angle);
  if (armedWithKnife) {
    // Glowing menacing knife blade on Night 7
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(12, 6);
    ctx.lineTo(30, 3);
    ctx.lineTo(14, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(8, 5, 6, 6);
  }

  // Body (green/yellow erratic hoodie)
  ctx.fillStyle = armedWithKnife ? '#7f1d1d' : '#0f766e';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, bob * 0.4, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Goofy eyes
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(6, -4, 3, 0, Math.PI * 2);
  ctx.arc(6, 4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = armedWithKnife ? '#ef4444' : '#0f172a';
  ctx.beginPath();
  ctx.arc(7, -4, 1.3, 0, Math.PI * 2);
  ctx.arc(7, 4, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Name tag
  const label = laughing ? 'Đức Cớp · haha!' : armedWithKnife ? 'Đức Cớp (DAO!)' : 'Đức Cớp';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const tw = ctx.measureText(label).width + 12;
  ctx.fillStyle = armedWithKnife ? 'rgba(127, 29, 29, 0.92)' : 'rgba(17, 24, 39, 0.85)';
  ctx.strokeStyle = laughing ? '#fde047' : armedWithKnife ? '#f87171' : '#2dd4bf';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -33, tw, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = laughing ? '#fef08a' : '#f1f5f9';
  ctx.fillText(label, 0, -20.5);

  ctx.restore();
}

export function drawCorpseAndBlood(ctx: CanvasRenderingContext2D, corpse: Corpse): void {
  if (corpse.revived) return;
  ctx.save();
  ctx.translate(corpse.x, corpse.y);

  // Large crimson blood pool
  ctx.fillStyle = 'rgba(127, 29, 29, 0.82)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 30, 22, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(185, 28, 28, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-8, -4, 14, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(16, 11, 7, 0, Math.PI * 2);
  ctx.fill();

  // Fallen corpse silhouette
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-16, -7, 26, 14, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(12, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // X eyes
  ctx.strokeStyle = '#fef2f2';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(11, -4);
  ctx.lineTo(15, -1);
  ctx.moveTo(15, -4);
  ctx.lineTo(11, -1);
  ctx.moveTo(11, 1);
  ctx.lineTo(15, 4);
  ctx.moveTo(15, 1);
  ctx.lineTo(11, 4);
  ctx.stroke();

  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fecaca';
  ctx.fillText(`Xác · ${corpse.username}`, 0, -24);
  ctx.restore();
}

export function drawTurret(ctx: CanvasRenderingContext2D, t: Turret): void {
  ctx.save();
  ctx.translate(t.x, t.y);

  // Tripod base
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Barrel
  ctx.save();
  ctx.rotate(t.angle);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, -4, 22, 8);
  ctx.strokeStyle = '#1c1917';
  ctx.strokeRect(0, -4, 22, 8);
  ctx.restore();

  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(`Turret (${t.ammo})`, 0, -20);
  ctx.restore();
}

export function drawGreenPortal(
  ctx: CanvasRenderingContext2D,
  p: PortalState,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  const pulse = 1 + Math.sin(timeSec * 8) * 0.08;
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 34 * pulse);
  g.addColorStop(0, '#bbf7d0');
  g.addColorStop(0.35, '#22c55e');
  g.addColorStop(0.75, 'rgba(21, 128, 61, 0.72)');
  g.addColorStop(1, 'rgba(21, 128, 61, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26 * pulse, 34 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#dcfce7';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = timeSec * 4 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, 12 + i * 5, a, a + 1.5);
    ctx.stroke();
  }

  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dcfce7';
  ctx.fillText('E · Cổng dịch chuyển', 0, -40);
  ctx.restore();
}

export function drawRouletteTable(
  ctx: CanvasRenderingContext2D,
  table: RouletteTableState,
  timeSec: number
): void {
  if (!table.active) return;
  ctx.save();
  ctx.translate(table.x, table.y);

  // Wooden round card table
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 34, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5c2d16';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3 cups
  const xs = [-14, 0, 14];
  for (let i = 0; i < 3; i++) {
    const picked = table.pickedCups.find((p) => p.cup === i);
    ctx.fillStyle = picked
      ? picked.hitPoison
        ? '#dc2626'
        : '#22c55e'
      : '#e2e8f0';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(xs[i], -2, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const pulse = 0.7 + 0.3 * Math.sin(timeSec * 5);
  ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 28, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  const msg =
    table.turn === 'guest'
      ? 'E · Roulette 3 ly (Khách chọn trước)'
      : table.turn === 'dev'
      ? 'E · Roulette (phongfemboi chọn)'
      : 'Roulette hoàn tất!';
  ctx.fillText(msg, 0, -32);
  ctx.restore();
}

export function drawMiniBreaker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isOn: boolean,
  isHighlighted: boolean,
  progressRatio: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = isOn ? '#15803d' : '#7f1d1d';
  ctx.strokeStyle = isHighlighted ? '#fde68a' : '#0f172a';
  ctx.lineWidth = isHighlighted ? 2.6 : 2;
  ctx.beginPath();
  ctx.roundRect(-14, -14, 28, 28, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isOn ? '#4ade80' : '#f87171';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (progressRatio > 0) {
    drawSimpleWorldPrompt(
      ctx,
      x,
      y - 26,
      `Đang bật ${Math.round(progressRatio * 100)}%`,
      '#fef3c7',
      'rgba(251,191,36,0.9)'
    );
  } else if (isHighlighted && !isOn) {
    drawSimpleWorldPrompt(ctx, x, y - 26, 'Giữ E (3s) · Bật cầu dao phụ', '#fef3c7', 'rgba(248,113,113,0.9)');
  }
}

export function drawGenerator(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isOn: boolean,
  isHighlighted: boolean,
  fuses: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(-34, -20, 70, 44, 6);
  ctx.fill();

  ctx.fillStyle = isOn ? '#ca8a04' : '#78350f';
  ctx.strokeStyle = isHighlighted ? '#fde68a' : '#1c1917';
  ctx.lineWidth = isHighlighted ? 3 : 2.2;
  ctx.beginPath();
  ctx.roundRect(-32, -18, 64, 38, 6);
  ctx.fill();
  ctx.stroke();

  // Engine coils & indicator
  ctx.fillStyle = '#334155';
  ctx.fillRect(-24, -12, 32, 26);
  ctx.fillStyle = isOn ? '#4ade80' : '#ef4444';
  ctx.beginPath();
  ctx.arc(19, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (isHighlighted && !isOn) {
    drawSimpleWorldPrompt(
      ctx,
      x,
      y - 30,
      fuses >= 3 ? 'E · Khởi động máy phát điện' : `Cần 3 cầu chì (${fuses}/3)`,
      '#fef08a',
      'rgba(250,204,21,0.9)'
    );
  }
}

export function drawObjectivePickup(
  ctx: CanvasRenderingContext2D,
  it: ObjectivePickup,
  timeSec: number,
  isHighlighted: boolean
): void {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.2);
  ctx.save();
  ctx.translate(it.x, it.y);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, (isHighlighted ? 26 : 19) + pulse * 4);
  g.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  const colorMap: Record<ObjectivePickup['kind'], string> = {
    nails: '#94a3b8',
    hammer: '#d97706',
    cassette: '#a855f7',
    fuse: '#facc15',
    attic_key_obj: '#fbbf24',
    blueprint: '#38bdf8',
    cargo: '#b45309',
    radio_part: '#10b981',
  };
  ctx.fillStyle = colorMap[it.kind];
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (it.kind === 'cargo') {
    ctx.roundRect(-14, -12, 28, 24, 4);
  } else {
    ctx.roundRect(-9, -9, 18, 18, 4);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(it.kind.slice(0, 2).toUpperCase(), 0, 0.5);
  ctx.restore();

  if (isHighlighted) {
    drawSimpleWorldPrompt(
      ctx,
      it.x,
      it.y - 24,
      `E · Nhặt ${getObjectivePickupLabel(it.kind)}`,
      '#e0f2fe',
      'rgba(56,189,248,0.95)'
    );
  }
}

export function drawMysteriousVan(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  questDone: boolean,
  isHighlighted: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.roundRect(-48, -22, 96, 48, 10);
  ctx.fill();

  // Dark mysterious van body
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = isHighlighted ? '#fde047' : '#64748b';
  ctx.lineWidth = isHighlighted ? 2.8 : 2;
  ctx.beginPath();
  ctx.roundRect(-46, -24, 92, 46, 9);
  ctx.fill();
  ctx.stroke();

  // Windshield
  ctx.fillStyle = '#38bdf8';
  ctx.globalAlpha = 0.55;
  ctx.fillRect(22, -18, 16, 34);
  ctx.globalAlpha = 1;

  // Headlight glow
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(46, -14, 4, 0, Math.PI * 2);
  ctx.arc(46, 14, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = questDone ? '#86efac' : '#fde047';
  ctx.fillText(questDone ? 'Xe van (Đã xong)' : 'Xe van bí ẩn', 0, -32);
  ctx.restore();

  if (isHighlighted && !questDone) {
    drawSimpleWorldPrompt(
      ctx,
      x,
      y - 46,
      'E · Nhận nhiệm vụ hang động Đêm 7',
      '#fef08a',
      'rgba(250,204,21,0.95)'
    );
  }
}

export function drawWolfIceOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  ratio: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = `rgba(125, 211, 252, ${0.42 * ratio + 0.12})`;
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const pts = 6;
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const r = radius + 8 + (i % 2 === 0 ? 4 : -2);
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cracking lines when almost breaking free
  if (ratio < 0.45) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-radius, -4);
    ctx.lineTo(2, 3);
    ctx.lineTo(radius, -8);
    ctx.moveTo(2, 3);
    ctx.lineTo(-4, radius);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSpeedForceTrail(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle + Math.PI);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.6;
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 12;
  for (let i = 0; i < 3; i++) {
    const offset = (i - 1) * 9;
    const jitter = Math.sin(timeSec * 45 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.moveTo(10, offset);
    ctx.lineTo(26, offset + jitter);
    ctx.lineTo(42, offset - jitter * 0.7);
    ctx.lineTo(58, offset + jitter * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}
