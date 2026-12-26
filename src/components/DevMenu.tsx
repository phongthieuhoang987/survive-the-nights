import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  Copy,
  Crosshair,
  EyeOff,
  FastForward,
  MapPin,
  Package,
  Shield,
  SkipForward,
  Snowflake,
  Users,
  Volume2,
  Wrench,
} from 'lucide-react';
import { TELEPORT_TARGETS, WEATHER_OPTIONS, type WeatherType } from '../house/gameConfig';
import type { FloorId, InventoryItemKind } from '../house/types';

export interface DevMenuProps {
  locateWolf: boolean;
  freezeWolf: boolean;
  fastForward: boolean;
  clockPaused: boolean;
  infiniteMoney: boolean;
  noclip: boolean;
  infiniteAmmo: boolean;
  godMode: boolean;
  invisible: boolean;
  wolfSpeedMult: number;
  selfSpeedMult: number;
  weather: WeatherType;
  dayPhase: 'morning' | 'night';
  teammates: Array<{ id: string; username: string; floor: FloorId; alive: boolean }>;
  onToggleLocateWolf: () => void;
  onToggleFreezeWolf: () => void;
  onToggleFastForward: () => void;
  onToggleClockPaused: () => void;
  onToggleInfiniteMoney: () => void;
  onToggleNoclip: () => void;
  onToggleInfiniteAmmo: () => void;
  onToggleGodMode: () => void;
  onToggleInvisible: () => void;
  onWolfSpeedChange: (val: number) => void;
  onSelfSpeedChange: (val: number) => void;
  onDuplicateWolf: () => void;
  onSkipPhaseOrAdvance: () => void;
  onSetWeather: (w: WeatherType) => void;
  onGiveItem: (kind: InventoryItemKind, qty?: number) => void;
  onSpawnPortal: (floor: FloorId, x: number, y: number, label: string) => void;
  onTeleport: (floor: FloorId, x: number, y: number, label: string) => void;
  onTeleportToWolf: () => void;
  onTeleportToPlayer: (playerId: string) => void;
  onBringPlayer: (playerId: string) => void;
  onForceWhistle: (playerId: string) => void;
  onSpawnRoulette: () => void;
}

type DevTab = 'item' | 'wolf' | 'self' | 'others' | 'game';

const DEV_ITEMS: Array<{ kind: InventoryItemKind; label: string; qty?: number }> = [
  { kind: 'freeze_gun', label: 'Súng băng (3s băng + 5s chậm)', qty: 5 },
  { kind: 'gun', label: 'Súng thường', qty: 6 },
  { kind: 'taser_gun', label: 'Súng điện (5s stun)', qty: 5 },
  { kind: 'teleporter', label: 'Teleporter (Cổng Rick)', qty: 3 },
  { kind: 'battery', label: 'Pin đèn pin', qty: 2 },
  { kind: 'energy_drink', label: 'Nước tăng lực', qty: 3 },
  { kind: 'bear_trap', label: 'Bẫy gấu', qty: 2 },
  { kind: 'bell', label: 'Chuông dụ sói', qty: 2 },
  { kind: 'medkit', label: 'Medkit', qty: 2 },
  { kind: 'basketball', label: 'Bóng rổ', qty: 1 },
  { kind: 'snowball', label: 'Bóng tuyết', qty: 3 },
];

export function DevMenu(props: DevMenuProps) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<DevTab>('item');

  const tabs: Array<{ id: DevTab; label: string; icon: typeof Package }> = [
    { id: 'item', label: 'Item', icon: Package },
    { id: 'wolf', label: 'Sói', icon: Snowflake },
    { id: 'self', label: 'Bản thân', icon: Shield },
    { id: 'others', label: 'Khác', icon: Users },
    { id: 'game', label: 'Game', icon: CloudRain },
  ];

  const toggleBtn = (active: boolean, label: string, onClick: () => void, Icon?: typeof Shield) => (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition ${
        active
          ? 'border-fuchsia-400/70 bg-fuchsia-500/25 text-fuchsia-100'
          : 'border-zinc-700/80 bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800'
      }`}
    >
      <span className="flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </span>
      <span className="text-[10px] font-black">{active ? 'ON' : 'OFF'}</span>
    </button>
  );

  return (
    <div className="fixed bottom-24 left-3 z-40 w-[268px] select-none">
      <div className="overflow-hidden rounded-xl border border-fuchsia-400/50 bg-zinc-950/92 shadow-2xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-black tracking-wider text-fuchsia-300 uppercase hover:bg-fuchsia-500/10"
        >
          <span className="flex items-center gap-1.5">
            <Wrench className="h-3.5 w-3.5" />
            Dev Menu (phongfemboi)
          </span>
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>

        {expanded && (
          <div className="border-t border-fuchsia-500/25 p-2">
            {/* 5 Clickable Tabs */}
            <div className="mb-2 grid grid-cols-5 gap-1">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`flex flex-col items-center justify-center rounded border py-1 text-[9px] font-extrabold transition ${
                      active
                        ? 'border-fuchsia-400 bg-fuchsia-500/30 text-fuchsia-100'
                        : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="mb-0.5 h-3 w-3" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="max-h-[42vh] space-y-1.5 overflow-y-auto pr-0.5">
              {tab === 'item' && (
                <>
                  <div className="text-[9px] font-bold tracking-wider text-zinc-400 uppercase">
                    Nhận vật phẩm (trừ Camera / NV)
                  </div>
                  {DEV_ITEMS.map((it) => (
                    <button
                      key={it.kind}
                      type="button"
                      onClick={() => props.onGiveItem(it.kind, it.qty ?? 1)}
                      className="flex w-full items-center justify-between rounded border border-zinc-700/80 bg-zinc-900/80 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-emerald-400/50 hover:bg-emerald-500/15"
                    >
                      <span>{it.label}</span>
                      <span className="text-[10px] text-emerald-300">+{it.qty ?? 1}</span>
                    </button>
                  ))}
                  {toggleBtn(props.infiniteAmmo, 'Súng vô hạn đạn', props.onToggleInfiniteAmmo)}
                  {toggleBtn(props.infiniteMoney, 'Vô hạn tiền', props.onToggleInfiniteMoney)}
                  <div className="pt-1 text-[9px] font-bold tracking-wider text-emerald-300 uppercase">
                    Mở cổng xanh Rick tới:
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {TELEPORT_TARGETS.map((tp) => (
                      <button
                        key={`p_${tp.id}`}
                        type="button"
                        onClick={() => props.onSpawnPortal(tp.floor, tp.x, tp.y, tp.label)}
                        className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-1 text-[9px] font-bold text-emerald-200 hover:bg-emerald-500/30"
                      >
                        {tp.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {tab === 'wolf' && (
                <>
                  {toggleBtn(props.freezeWolf, 'Đóng băng sói', props.onToggleFreezeWolf, Snowflake)}
                  {toggleBtn(props.locateWolf, 'Định vị sói', props.onToggleLocateWolf, Crosshair)}
                  <div className="rounded border border-zinc-800 bg-zinc-900/70 p-2">
                    <div className="mb-1 flex justify-between text-[10px] font-bold text-zinc-300">
                      <span>Tốc độ sói</span>
                      <span className="text-fuchsia-300">{props.wolfSpeedMult.toFixed(1)}×</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={3.0}
                      step={0.1}
                      value={props.wolfSpeedMult}
                      onChange={(e) => props.onWolfSpeedChange(Number(e.target.value))}
                      className="w-full accent-fuchsia-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={props.onDuplicateWolf}
                    className="flex w-full items-center justify-center gap-1.5 rounded border border-red-400/50 bg-red-500/20 px-2.5 py-1.5 text-[11px] font-bold text-red-200 hover:bg-red-500/35"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Nhân bản sói (Duplicate)
                  </button>
                </>
              )}

              {tab === 'self' && (
                <>
                  {toggleBtn(props.godMode, 'Bất tử (God Mode)', props.onToggleGodMode, Shield)}
                  {toggleBtn(props.invisible, 'Tàng hình', props.onToggleInvisible, EyeOff)}
                  {toggleBtn(props.noclip, 'Đi xuyên tường (Noclip)', props.onToggleNoclip)}
                  <div className="rounded border border-zinc-800 bg-zinc-900/70 p-2">
                    <div className="mb-1 flex justify-between text-[10px] font-bold text-zinc-300">
                      <span>Tốc độ bản thân</span>
                      <span className="text-fuchsia-300">{props.selfSpeedMult.toFixed(1)}×</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={3.0}
                      step={0.1}
                      value={props.selfSpeedMult}
                      onChange={(e) => props.onSelfSpeedChange(Number(e.target.value))}
                      className="w-full accent-fuchsia-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={props.onSpawnRoulette}
                    className="w-full rounded border border-amber-400/50 bg-amber-500/20 px-2 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/35"
                  >
                    Triệu hồi bàn Roulette 3 ly [-]
                  </button>
                  <button
                    type="button"
                    onClick={props.onTeleportToWolf}
                    className="flex w-full items-center justify-center gap-1 rounded border border-fuchsia-400/40 bg-fuchsia-500/15 px-2 py-1.5 text-[10px] font-bold text-fuchsia-200 hover:bg-fuchsia-500/30"
                  >
                    <MapPin className="h-3 w-3" />
                    Dịch chuyển tới gần Sói
                  </button>
                  <div className="grid grid-cols-2 gap-1">
                    {TELEPORT_TARGETS.map((tp) => (
                      <button
                        key={tp.id}
                        type="button"
                        onClick={() => props.onTeleport(tp.floor, tp.x, tp.y, tp.label)}
                        className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-[9px] font-bold text-zinc-300 hover:bg-zinc-800"
                      >
                        {tp.label}
                      </button>
                    ))}
                  </div>
                  {props.teammates.length > 0 && (
                    <>
                      <div className="pt-1 text-[9px] font-bold text-zinc-400 uppercase">
                        Tới người chơi:
                      </div>
                      {props.teammates.map((p) => (
                        <button
                          key={`tp_${p.id}`}
                          type="button"
                          onClick={() => props.onTeleportToPlayer(p.id)}
                          className="w-full rounded border border-sky-400/40 bg-sky-500/15 px-2 py-1 text-left text-[10px] font-bold text-sky-200 hover:bg-sky-500/30"
                        >
                          TP tới {p.username}
                        </button>
                      ))}
                    </>
                  )}
                </>
              )}

              {tab === 'others' && (
                <>
                  {props.teammates.length === 0 ? (
                    <div className="rounded border border-zinc-800 bg-zinc-900/60 p-3 text-center text-[11px] text-zinc-400">
                      Chưa có người chơi khác trong phòng
                    </div>
                  ) : (
                    props.teammates.map((p) => (
                      <div
                        key={p.id}
                        className="rounded border border-zinc-800 bg-zinc-900/75 p-2"
                      >
                        <div className="mb-1.5 text-[11px] font-bold text-zinc-100">
                          {p.username} {!p.alive && '(Đã chết)'}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => props.onBringPlayer(p.id)}
                            className="rounded border border-emerald-400/50 bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/35"
                          >
                            Bring về đây
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onForceWhistle(p.id)}
                            className="flex items-center justify-center gap-1 rounded border border-amber-400/50 bg-amber-500/20 px-2 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500/35"
                          >
                            <Volume2 className="h-3 w-3" />
                            Ép huýt sáo
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}

              {tab === 'game' && (
                <>
                  <button
                    type="button"
                    onClick={props.onSkipPhaseOrAdvance}
                    className="flex w-full items-center justify-center gap-1.5 rounded border border-amber-400/60 bg-amber-500/25 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 hover:bg-amber-500/40"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    {props.dayPhase === 'morning' ? 'Skip buổi sáng -> Đêm' : 'Tua nhanh +60s'}
                  </button>
                  {toggleBtn(props.fastForward, 'Tăng tốc thời gian (5×)', props.onToggleFastForward, FastForward)}
                  {toggleBtn(props.clockPaused, 'Dừng đồng hồ', props.onToggleClockPaused)}
                  <div className="pt-1 text-[9px] font-bold tracking-wider text-zinc-400 uppercase">
                    Chỉnh thời tiết:
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {WEATHER_OPTIONS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => props.onSetWeather(w.id)}
                        className={`rounded border px-2 py-1.5 text-[10px] font-bold transition ${
                          props.weather === w.id
                            ? 'border-sky-400 bg-sky-500/30 text-sky-100'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
