import { X } from 'lucide-react';
import type { RouletteTableState } from '../house/types';

interface RouletteModalProps {
  table: RouletteTableState;
  isDev: boolean;
  onPickCup: (cupIdx: number) => void;
  onClose: () => void;
}

export function RouletteModal({ table, isDev, onPickCup, onClose }: RouletteModalProps) {
  const canPick =
    (table.turn === 'guest' && !isDev) || (table.turn === 'dev' && isDev);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-amber-400/45 bg-zinc-950/95 p-5 text-zinc-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <div className="text-sm font-black tracking-wider text-amber-300 uppercase">
              Drunken Roulette · 3 Ly
            </div>
            <div className="mt-0.5 text-xs text-zinc-400">
              1 ly chứa rượu mạnh — uống trúng sẽ bị mờ màn hình hết đêm!
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 text-center text-xs font-bold">
          {table.turn === 'guest' ? (
            <span className="text-sky-300">
              {isDev ? 'Chờ người chơi khác chọn ly trước...' : 'Lượt của bạn! Chọn 1 trong 3 ly'}
            </span>
          ) : table.turn === 'dev' ? (
            <span className="text-fuchsia-300">
              {isDev ? 'Lượt của phongfemboi! Chọn ly còn lại' : 'Chờ phongfemboi chọn ly...'}
            </span>
          ) : (
            <span className="text-emerald-300">Đã kết thúc ván Roulette!</span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((cupIdx) => {
            const picked = table.pickedCups.find((p) => p.cup === cupIdx);
            return (
              <button
                key={cupIdx}
                type="button"
                disabled={Boolean(picked) || !canPick}
                onClick={() => onPickCup(cupIdx)}
                className={`flex h-28 flex-col items-center justify-center rounded-xl border-2 text-center transition ${
                  picked
                    ? picked.hitPoison
                      ? 'border-red-500 bg-red-500/25 text-red-100'
                      : 'border-emerald-500 bg-emerald-500/20 text-emerald-100'
                    : canPick
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-100 hover:scale-105 hover:bg-amber-500/30'
                    : 'cursor-not-allowed border-zinc-800 bg-zinc-900 text-zinc-500'
                }`}
              >
                <div className="text-3xl font-black">
                  {picked ? (picked.hitPoison ? '🍷' : '💧') : '🥛'}
                </div>
                <div className="mt-1 text-[11px] font-bold">Ly {cupIdx + 1}</div>
                {picked && (
                  <div className="mt-0.5 text-[9px] font-semibold opacity-90">
                    {picked.byName}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
