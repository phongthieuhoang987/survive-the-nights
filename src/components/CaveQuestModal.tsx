import { useEffect, useRef, useState } from 'react';
import { Flashlight, Shield, X } from 'lucide-react';

interface CaveQuestModalProps {
  onComplete: () => void;
  onCancel: () => void;
}

const CAVE_SURVIVE_SEC = 60;

export function CaveQuestModal({ onComplete, onCancel }: CaveQuestModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stage, setStage] = useState<'trail' | 'cave' | 'done'>('trail');
  const [timeLeft, setTimeLeft] = useState(CAVE_SURVIVE_SEC);
  const [exitOpen, setExitOpen] = useState(false);

  useEffect(() => {
    if (stage !== 'cave') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 640;
    const H = 400;
    const keys = new Set<string>();
    const player = { x: W / 2, y: H - 64, angle: -Math.PI / 2, flashlightOn: true };
    const wolf = { x: W / 2, y: 74, speed: 68 };
    let elapsed = 0;
    let finished = false;
    let lastT = performance.now();
    let rafId = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.code);
      if (e.code === 'KeyF') player.flashlightOn = !player.flashlightOn;
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * W;
      const my = ((e.clientY - rect.top) / rect.height) * H;
      player.angle = Math.atan2(my - player.y, mx - player.x);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);

    const tick = (now: number) => {
      if (finished) return;
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      elapsed += dt;
      const rem = Math.max(0, CAVE_SURVIVE_SEC - elapsed);
      setTimeLeft(Math.ceil(rem));
      const open = rem <= 0;
      if (open) setExitOpen(true);

      let mx = 0;
      let my = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        player.x = Math.max(36, Math.min(W - 36, player.x + (mx / len) * 145 * dt));
        player.y = Math.max(36, Math.min(H - 36, player.y + (my / len) * 145 * dt));
      }

      // Wolf stalks player slowly inside dark cave
      const wx = player.x - wolf.x;
      const wy = player.y - wolf.y;
      const wd = Math.hypot(wx, wy);
      if (wd > 1) {
        wolf.x += (wx / wd) * wolf.speed * dt;
        wolf.y += (wy / wd) * wolf.speed * dt;
      }

      // Knock back if wolf gets too close (keep quest fair & tense)
      if (wd < 28) {
        player.x = Math.max(40, Math.min(W - 40, player.x - (wx / Math.max(1, wd)) * 42));
        player.y = Math.max(40, Math.min(H - 40, player.y - (wy / Math.max(1, wd)) * 42));
        wolf.x = Math.max(40, Math.min(W - 40, wolf.x + (wx / Math.max(1, wd)) * 68));
        wolf.y = Math.max(40, Math.min(H - 40, wolf.y + (wy / Math.max(1, wd)) * 68));
      }

      // Exit door at top center once 60s elapsed
      if (open && Math.hypot(player.x - W / 2, player.y - 44) < 42) {
        finished = true;
        setStage('done');
        window.setTimeout(() => onComplete(), 1100);
        return;
      }

      // Draw cave rock floor
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, W - 14, H - 14);

      // Exit glow once 60s done
      if (open) {
        const eg = ctx.createRadialGradient(W / 2, 34, 4, W / 2, 34, 68);
        eg.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        eg.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(W / 2, 34, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('LỐI RA!', W / 2, 56);
      }

      // Wolf inside cave
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(wolf.x, wolf.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(wolf.x - 5, wolf.y - 3, 2.8, 0, Math.PI * 2);
      ctx.arc(wolf.x + 5, wolf.y - 3, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Player
      ctx.fillStyle = '#f8c574';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dark cave mask with flashlight cone
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.93)';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(player.x, player.y, 38, 0, Math.PI * 2, true);
      if (player.flashlightOn) {
        ctx.moveTo(player.x, player.y);
        ctx.arc(player.x, player.y, 240, player.angle - 0.45, player.angle + 0.45, false);
        ctx.closePath();
      }
      ctx.fill('evenodd');
      ctx.restore();

      // Keep lit exit visible even through cave darkness!
      if (open) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(W / 2, 34, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
    };
  }, [stage, onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[680px] rounded-xl border border-amber-400/45 bg-zinc-950 p-4 text-zinc-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-black tracking-wider text-amber-300 uppercase">
              Nhiệm vụ Xe Van Bí Ẩn · Đêm 7
            </div>
            <div className="text-xs text-zinc-400">
              {stage === 'trail'
                ? 'Con đường mòn vào rừng dẫn tới hang tối...'
                : stage === 'cave'
                ? exitOpen
                  ? 'Lối ra đã sáng lên ở phía trên! Chạy ra ngay!'
                  : `Sống sót trong hang tối với con sói (${timeLeft}s) · [WASD] di chuyển · [F] đèn pin`
                : 'Người chờ sẵn đang đưa bạn về nhà với Súng (15 đạn) & Giáp (+100% HP)!'}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {stage === 'trail' && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/75 p-8 text-center">
            <Flashlight className="mb-3 h-10 w-10 text-amber-300" />
            <p className="mb-4 max-w-md text-sm text-zinc-200">
              Chiếc xe van chở bạn theo con đường mòn sâu trong rừng. Trước mặt là một hang động tối đen — bạn cần bật đèn pin sống sót <strong>1 phút</strong> với con sói bên trong để nhận trang bị tiêu diệt sói đêm 7!
            </p>
            <button
              type="button"
              onClick={() => setStage('cave')}
              className="rounded-lg border border-amber-400/70 bg-amber-500/25 px-5 py-2.5 text-sm font-black text-amber-100 hover:bg-amber-500/40"
            >
              Bước vào hang tối
            </button>
          </div>
        )}

        {stage === 'cave' && (
          <div className="relative overflow-hidden rounded-lg border border-zinc-700">
            <canvas ref={canvasRef} width={640} height={400} className="block w-full bg-black" />
            <div className="pointer-events-none absolute top-2 left-2 rounded bg-black/75 px-2.5 py-1 text-xs font-black text-amber-300">
              {exitOpen ? 'CHẠY RA LỐI RA!' : `Còn ${timeLeft}s`}
            </div>
          </div>
        )}

        {stage === 'done' && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-950/35 p-8 text-center">
            <Shield className="mb-3 h-10 w-10 text-emerald-300" />
            <div className="text-base font-black text-emerald-200">Hoàn thành nhiệm vụ hang động!</div>
            <div className="mt-1 text-xs text-zinc-300">
              Nhận Súng (15 viên đạn) + Giáp (+100% HP, đẩy sói & stun 2s khi bị đánh)
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
