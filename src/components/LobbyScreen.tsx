import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  HelpCircle,
  LogOut,
  Play,
  Plus,
  Sparkles,
  Trophy,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../firebase';
import type { LobbyRoomState } from '../house/types';

interface LobbyScreenProps {
  profile: UserProfile;
  userId: string;
  room: LobbyRoomState | null;
  roomError: string | null;
  soloNight: number;
  soloWeather: 'random' | 'normal' | 'rain' | 'snow' | 'thunderstorm';
  unlockedNight: number;
  skillPoints: number;
  onOpenSkillTree: () => void;
  onSoloConfigChange: (night: number, weather: 'random' | 'normal' | 'rain' | 'snow' | 'thunderstorm') => void;
  onRoomConfigChange: (night: number, weather: 'random' | 'normal' | 'rain' | 'snow' | 'thunderstorm') => void;
  onStartSolo: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onStartRoomMatch: () => void;
  onLogout: () => void;
  onClearRoomError: () => void;
}

function formatBestTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

interface MistPuff {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

interface PineSilhouette {
  xRatio: number;
  hRatio: number;
  w: number;
  swayOffset: number;
  layer: 0 | 1;
}

const PINES: PineSilhouette[] = [
  { xRatio: 0.04, hRatio: 0.56, w: 68, swayOffset: 0.2, layer: 1 },
  { xRatio: 0.11, hRatio: 0.44, w: 54, swayOffset: 1.4, layer: 0 },
  { xRatio: 0.17, hRatio: 0.5, w: 62, swayOffset: 2.1, layer: 1 },
  { xRatio: 0.25, hRatio: 0.36, w: 46, swayOffset: 0.8, layer: 0 },
  { xRatio: 0.33, hRatio: 0.31, w: 40, swayOffset: 3.1, layer: 0 },
  { xRatio: 0.67, hRatio: 0.33, w: 42, swayOffset: 2.7, layer: 0 },
  { xRatio: 0.74, hRatio: 0.42, w: 52, swayOffset: 1.1, layer: 0 },
  { xRatio: 0.81, hRatio: 0.51, w: 64, swayOffset: 0.5, layer: 1 },
  { xRatio: 0.89, hRatio: 0.46, w: 56, swayOffset: 2.4, layer: 0 },
  { xRatio: 0.96, hRatio: 0.58, w: 72, swayOffset: 1.9, layer: 1 },
];

const CONTROLS_LIST: Array<{ key: string; action: string }> = [
  { key: 'W A S D', action: 'Di chuyển yên lặng' },
  { key: 'Shift', action: 'Chạy nhanh (gây tiếng động lớn)' },
  { key: 'E', action: 'Mở cửa / nhặt đồ / mua đồ / chặt cây / trốn (tối đa 20s)' },
  { key: 'Giữ E (5s / 1s)', action: 'Sửa cầu dao (ồn 8) / Nặn bóng tuyết ngoài trời' },
  { key: 'Giữ L / Nhấn L', action: 'Giữ: nhìn lỗ khóa · Nhấn: khóa/mở khóa cửa' },
  { key: 'Giữ Q (2.5s)', action: 'Đóng ván gỗ lên cửa ra ngoài / cửa sổ' },
  { key: 'F', action: 'Bật / tắt đèn pin (hoặc kính Night Vision)' },
  { key: 'H', action: 'Huýt sáo (dụ sói với độ ồn 6)' },
  { key: 'Backspace', action: 'Thả vật phẩm đang cầm trên tay xuống đất' },
  { key: 'C', action: 'Mở Camera an ninh (khi đã mua)' },
  { key: 'G / Nhấp ô pin', action: 'Nạp thêm pin đèn (+60%)' },
  { key: 'Nhấp chuột / Súng', action: '1 viên · choáng sói · bắn người gây chảy máu 30s' },
  { key: '/', action: 'Mở ô chat (gửi tin gây tiếng ồn 3)' },
];

const WEATHER_CHOICES: Array<{
  id: 'random' | 'normal' | 'rain' | 'snow' | 'thunderstorm';
  label: string;
}> = [
  { id: 'random', label: 'Ngẫu nhiên' },
  { id: 'normal', label: 'Bình thường' },
  { id: 'rain', label: 'Mưa' },
  { id: 'snow', label: 'Tuyết' },
  { id: 'thunderstorm', label: 'Sấm sét' },
];

export function LobbyScreen({
  profile,
  userId,
  room,
  roomError,
  soloNight,
  soloWeather,
  unlockedNight,
  skillPoints,
  onOpenSkillTree,
  onSoloConfigChange,
  onRoomConfigChange,
  onStartSolo,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onStartRoomMatch,
  onLogout,
  onClearRoomError,
}: LobbyScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = Boolean(room && room.hostId === userId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let rafId = 0;
    const start = performance.now();

    const mist: MistPuff[] = Array.from({ length: 14 }, (_, i) => ({
      x: (i / 14) * 1.3 - 0.15,
      y: 0.58 + (i % 5) * 0.08,
      r: 130 + (i % 4) * 65,
      speed: 0.008 + (i % 3) * 0.004,
      alpha: 0.045 + (i % 3) * 0.018,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawPine = (px: number, groundY: number, height: number, width: number, sway: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(px - 4, groundY - height * 0.25, 8, height * 0.28);
      const tiers = 4;
      for (let t = 0; t < tiers; t++) {
        const ratio = t / tiers;
        const baseY = groundY - height * (0.2 + ratio * 0.62);
        const topY = baseY - height * (0.34 - ratio * 0.05);
        const halfW = width * (1 - ratio * 0.25);
        const shift = sway * (0.35 + ratio * 0.65);
        ctx.beginPath();
        ctx.moveTo(px + shift, topY);
        ctx.lineTo(px - halfW + shift * 0.2, baseY);
        ctx.lineTo(px + halfW + shift * 0.2, baseY);
        ctx.closePath();
        ctx.fill();
      }
    };

    const drawFrame = (now: number) => {
      const t = (now - start) / 1000;
      const groundY = h * 0.78;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#05080d');
      sky.addColorStop(0.55, '#0b1218');
      sky.addColorStop(0.82, '#101914');
      sky.addColorStop(1, '#050706');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      const moonX = w * 0.74;
      const moonY = h * 0.2;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, Math.max(w, h) * 0.34);
      moonGlow.addColorStop(0, 'rgba(235, 240, 220, 0.26)');
      moonGlow.addColorStop(0.18, 'rgba(180, 198, 210, 0.09)');
      moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = moonGlow;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(241, 245, 232, 0.85)';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 24, 0, Math.PI * 2);
      ctx.fill();

      const cabinX = w * 0.5;
      const cabinW = 148;
      const cabinH = 62;
      const flicker = 0.86 + Math.sin(t * 7.2) * 0.07 + Math.sin(t * 17.3) * 0.04;

      const cabinGlow = ctx.createRadialGradient(cabinX, groundY - 26, 10, cabinX, groundY - 26, 175);
      cabinGlow.addColorStop(0, `rgba(251, 191, 36, ${0.2 * flicker})`);
      cabinGlow.addColorStop(0.55, `rgba(217, 119, 6, ${0.06 * flicker})`);
      cabinGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cabinGlow;
      ctx.fillRect(cabinX - 200, groundY - 210, 400, 260);

      ctx.fillStyle = '#090b0c';
      ctx.fillRect(cabinX - cabinW / 2, groundY - cabinH, cabinW, cabinH + 4);
      ctx.beginPath();
      ctx.moveTo(cabinX - cabinW / 2 - 18, groundY - cabinH + 2);
      ctx.lineTo(cabinX, groundY - cabinH - 46);
      ctx.lineTo(cabinX + cabinW / 2 + 18, groundY - cabinH + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(cabinX + 32, groundY - cabinH - 36, 14, 24);

      ctx.fillStyle = `rgba(252, 211, 77, ${0.8 * flicker})`;
      ctx.fillRect(cabinX - 48, groundY - 38, 22, 18);
      ctx.fillRect(cabinX + 26, groundY - 38, 22, 18);
      ctx.fillStyle = '#090b0c';
      ctx.fillRect(cabinX - 38, groundY - 38, 2, 18);
      ctx.fillRect(cabinX - 48, groundY - 30, 22, 2);
      ctx.fillRect(cabinX + 36, groundY - 38, 2, 18);
      ctx.fillRect(cabinX + 26, groundY - 30, 22, 2);

      ctx.fillStyle = '#070b08';
      ctx.fillRect(0, groundY, w, h - groundY);

      for (const p of PINES) {
        if (p.layer !== 0) continue;
        const sway = Math.sin(t * 0.65 + p.swayOffset) * 5;
        drawPine(p.xRatio * w, groundY + 4, p.hRatio * h, p.w, sway, '#09100c');
      }

      const blinkCycle = t % 7.5;
      const eyeAlpha = blinkCycle > 4.2 && blinkCycle < 6.4 ? Math.sin(((blinkCycle - 4.2) / 2.2) * Math.PI) : 0;
      if (eyeAlpha > 0.02) {
        const ex = w * 0.2;
        const ey = groundY - 22;
        ctx.fillStyle = `rgba(248, 113, 113, ${eyeAlpha * 0.85})`;
        ctx.shadowColor = 'rgba(239, 68, 68, 0.9)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(ex - 6, ey, 2.2, 0, Math.PI * 2);
        ctx.arc(ex + 6, ey, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      for (const m of mist) {
        m.x += m.speed * 0.016;
        if (m.x > 1.25) m.x = -0.25;
        const mx = m.x * w;
        const my = m.y * h;
        const mg = ctx.createRadialGradient(mx, my, 10, mx, my, m.r);
        mg.addColorStop(0, `rgba(180, 198, 192, ${m.alpha})`);
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of PINES) {
        if (p.layer !== 1) continue;
        const sway = Math.sin(t * 0.8 + p.swayOffset) * 7;
        drawPine(p.xRatio * w, groundY + 26, p.hRatio * h, p.w, sway, '#050806');
      }

      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        Math.min(w, h) * 0.2,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0.08)');
      vig.addColorStop(1, 'rgba(2, 4, 6, 0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      rafId = requestAnimationFrame(drawFrame);
    };

    resize();
    window.addEventListener('resize', resize);
    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length < 4) return;
    onClearRoomError();
    onJoinRoom(cleaned);
  };

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#06090c] text-zinc-100 select-none">
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" aria-hidden="true" />

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 sm:px-9">
        <div className="flex items-center gap-2.5 text-xs font-black tracking-[0.22em] text-amber-200/90 uppercase">
          <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.75)]" />
          <span>Survive the nights</span>
        </div>

        <div className="flex items-center gap-2.5 rounded-md border border-white/15 bg-zinc-950/75 px-3 py-1.5 backdrop-blur-sm">
          <UserIcon className="h-3.5 w-3.5 text-amber-300" />
          <span className="max-w-[140px] truncate text-xs font-bold text-zinc-100">
            {profile.username}
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <button
            type="button"
            onClick={onLogout}
            className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-zinc-400 transition hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Đăng xuất
          </button>
        </div>
      </header>

      {/* Main Lobby area */}
      <section className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-8 text-center">
        {!room ? (
          <>
            <p className="mb-2 text-[11px] font-bold tracking-[0.34em] text-amber-200/80 uppercase">
              12:00 AM — 06:00 AM · TỐI ĐA 6 NGƯỜI
            </p>
            <h1 className="max-w-2xl text-4xl font-black tracking-tight text-amber-100 uppercase drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)] sm:text-6xl">
              Survive the nights
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-300/90">
              Tìm chìa khóa mở thùng súng trên tầng gác, đóng ván cửa và sống sót đến bình minh.
            </p>

            {/* Primary Solo & Multiplayer actions */}
            <div className="mt-6 flex w-full max-w-md flex-col gap-3 rounded-xl border border-white/15 bg-zinc-950/78 p-5 shadow-2xl backdrop-blur-md">
              {/* Night 1-7 & Weather selector */}
              <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-zinc-900/65 p-2.5 text-left">
                <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                  <span>Chọn đêm</span>
                  <span className="text-amber-300">Đêm {soloNight} / 7</span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                    const locked = n > unlockedNight;
                    return (
                      <button
                        key={n}
                        type="button"
                        disabled={locked}
                        title={locked ? `Hoàn thành Đêm ${n - 1} để mở khóa` : `Đêm ${n}`}
                        onClick={() => onSoloConfigChange(n, soloWeather)}
                        className={`rounded border py-1 font-mono text-xs font-black transition ${
                          locked
                            ? 'cursor-not-allowed border-zinc-800 bg-zinc-950/60 text-zinc-600'
                            : soloNight === n
                            ? 'cursor-pointer border-amber-300 bg-amber-400 text-zinc-950'
                            : 'cursor-pointer border-white/12 bg-zinc-950 text-zinc-300 hover:border-amber-300/50'
                        }`}
                      >
                        {locked ? '🔒' : n}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {WEATHER_CHOICES.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onSoloConfigChange(soloNight, w.id)}
                      className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-bold transition ${
                        soloWeather === w.id
                          ? 'border-sky-300/80 bg-sky-400/20 text-sky-200'
                          : 'border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/25'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onCreateRoom}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-amber-200/80 bg-amber-400 px-4 py-2.5 text-xs font-black tracking-wider text-zinc-950 uppercase shadow-lg transition hover:bg-amber-300"
                >
                  <Plus className="h-4 w-4" />
                  Tạo phòng
                </button>
                <button
                  type="button"
                  onClick={onStartSolo}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-white/20 bg-zinc-900/90 px-4 py-2.5 text-xs font-bold tracking-wider text-zinc-100 uppercase transition hover:border-amber-300/60 hover:text-amber-100"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Chơi 1 mình
                </button>
              </div>

              <div className="flex items-center gap-2 py-0.5">
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-[10px] font-bold tracking-widest text-zinc-500 uppercase">
                  Hoặc nhập mã phòng
                </span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                    if (roomError) onClearRoomError();
                  }}
                  maxLength={6}
                  placeholder="VD: A7K9P2"
                  className="flex-1 rounded-md border border-white/15 bg-zinc-900/85 px-3 py-2 text-center font-mono text-sm font-bold tracking-[0.22em] text-amber-200 uppercase outline-none placeholder:tracking-normal placeholder:text-zinc-500 focus:border-amber-300/80"
                />
                <button
                  type="submit"
                  className="cursor-pointer rounded-md border border-emerald-400/50 bg-emerald-500/85 px-4 py-2 text-xs font-black tracking-wider text-zinc-950 uppercase transition hover:bg-emerald-400"
                >
                  Vào
                </button>
              </form>

              {roomError && (
                <div
                  role="alert"
                  className="rounded-md border border-red-500/40 bg-red-950/60 px-3 py-1.5 text-xs text-red-200"
                >
                  {roomError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={onOpenSkillTree}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-amber-400/50 bg-amber-500/15 py-1.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase transition hover:bg-amber-500/30"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Skill Tree ({skillPoints}đ)
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(true)}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/15 bg-zinc-900/70 py-1.5 text-[11px] font-bold tracking-wider text-zinc-300 uppercase transition hover:text-amber-200"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Điều khiển
                </button>
              </div>
            </div>

            {/* Compact player stats */}
            <div className="mt-7 flex items-center gap-7 border-t border-white/15 pt-4 text-xs">
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[10px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
                  Thắng
                </span>
                <span className="flex items-center gap-1 font-mono text-lg font-black text-amber-300">
                  <Trophy className="h-3.5 w-3.5" />
                  {profile.wins}
                </span>
              </div>
              <span className="h-7 w-px bg-white/15" />
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[10px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
                  Thua
                </span>
                <span className="font-mono text-lg font-black text-red-400">{profile.losses}</span>
              </div>
              <span className="h-7 w-px bg-white/15" />
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[10px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
                  Kỷ lục
                </span>
                <span className="font-mono text-lg font-black text-emerald-400">
                  {formatBestTime(profile.bestSurvivedSec)}
                </span>
              </div>
            </div>
          </>
        ) : (
          /* Inside Multiplayer Waiting Room */
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-zinc-950/88 p-6 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="text-left">
                <span className="block text-[10px] font-bold tracking-[0.22em] text-zinc-400 uppercase">
                  Mã phòng
                </span>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="font-mono text-2xl font-black tracking-[0.22em] text-amber-300">
                    {room.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="flex cursor-pointer items-center gap-1 rounded border border-white/15 bg-zinc-900 px-2 py-1 text-[10px] font-bold text-zinc-300 transition hover:border-amber-300/60 hover:text-amber-200"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Đã sao chép' : 'Sao chép'}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded border border-white/15 bg-zinc-900 px-2.5 py-1 text-xs font-bold text-zinc-200">
                <Users className="h-3.5 w-3.5 text-amber-300" />
                {room.players.length}/{room.maxPlayers}
              </div>
            </div>

            {/* Players list */}
            <ul className="my-4 flex flex-col gap-1.5 text-left">
              {room.players.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between rounded-md border border-white/10 bg-zinc-900/75 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span className={`font-bold ${p.id === userId ? 'text-amber-200' : 'text-zinc-100'}`}>
                      {p.username}
                      {p.id === userId ? ' (bạn)' : ''}
                    </span>
                  </div>
                  {p.isHost && (
                    <span className="flex items-center gap-1 text-[10px] font-extrabold text-amber-300 uppercase">
                      <Crown className="h-3 w-3" />
                      Chủ phòng
                    </span>
                  )}
                </li>
              ))}
              {Array.from({ length: Math.max(0, room.maxPlayers - room.players.length) }).map((_, i) => (
                <li
                  key={`empty-${i}`}
                  className="flex items-center gap-2 rounded-md border border-dashed border-white/10 px-3 py-2 text-xs text-zinc-600 italic"
                >
                  <span className="h-2 w-2 rounded-full bg-zinc-800" />
                  Đang chờ người chơi...
                </li>
              ))}
            </ul>

            {/* Night & Weather selector inside multiplayer room */}
            <div className="mb-3 flex flex-col gap-2 rounded-lg border border-white/10 bg-zinc-900/70 p-2.5 text-left">
              <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                <span>Đêm chơi</span>
                <span className="text-amber-300">Đêm {room.selectedNight ?? 1} / 7</span>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                  const locked = n > unlockedNight;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={!isHost || locked}
                      onClick={() => onRoomConfigChange(n, room.selectedWeather ?? 'random')}
                      className={`rounded border py-1 font-mono text-xs font-black transition ${
                        locked
                          ? 'cursor-not-allowed border-zinc-800 bg-zinc-950/60 text-zinc-600'
                          : (room.selectedNight ?? 1) === n
                          ? 'border-amber-300 bg-amber-400 text-zinc-950'
                          : 'border-white/12 bg-zinc-950 text-zinc-300'
                      } ${isHost && !locked ? 'cursor-pointer hover:border-amber-300/50' : 'cursor-default opacity-80'}`}
                    >
                      {locked ? '🔒' : n}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {WEATHER_CHOICES.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onRoomConfigChange(room.selectedNight ?? 1, w.id)}
                    className={`rounded border px-2 py-0.5 text-[10px] font-bold transition ${
                      (room.selectedWeather ?? 'random') === w.id
                        ? 'border-sky-300/80 bg-sky-400/20 text-sky-200'
                        : 'border-white/10 bg-zinc-950 text-zinc-400'
                    } ${isHost ? 'cursor-pointer hover:border-white/25' : 'cursor-default opacity-80'}`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {isHost ? (
                <button
                  type="button"
                  onClick={onStartRoomMatch}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-amber-200/80 bg-amber-400 py-2.5 text-sm font-black tracking-wider text-zinc-950 uppercase shadow-lg transition hover:bg-amber-300"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Bắt đầu trận
                </button>
              ) : (
                <div className="rounded-md border border-white/10 bg-zinc-900/80 py-2.5 text-xs font-semibold text-zinc-300">
                  Đang chờ chủ phòng bắt đầu trận...
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowGuide(true)}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/15 bg-zinc-900 py-2 text-xs font-bold text-zinc-300 transition hover:border-amber-300/50 hover:text-amber-100"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Hướng dẫn
                </button>
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="cursor-pointer rounded-md border border-white/15 bg-zinc-900 py-2 text-xs font-bold text-zinc-300 transition hover:border-red-400/50 hover:text-red-300"
                >
                  Rời phòng
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Controls guide modal */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-white/15 bg-zinc-950/95 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-sm font-black tracking-[0.18em] text-amber-200 uppercase">
                Hướng dẫn điều khiển
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Đóng hướng dẫn"
                className="cursor-pointer rounded p-1 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="divide-y divide-white/8 text-xs">
              {CONTROLS_LIST.map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-4 py-2">
                  <kbd className="shrink-0 rounded border border-white/20 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200">
                    {item.key}
                  </kbd>
                  <span className="text-right text-zinc-300">{item.action}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full cursor-pointer rounded-md border border-amber-300/75 bg-amber-400 py-2 text-xs font-black tracking-wider text-zinc-950 uppercase transition hover:bg-amber-300"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
