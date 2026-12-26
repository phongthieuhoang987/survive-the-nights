import { Check, Sparkles, X } from 'lucide-react';
import {
  getActivePowerUp,
  getSkillLevel,
  getUnlockedPowerUps,
  SKILL_BRANCHES,
  SKILL_UPGRADES_PER_LEVEL,
  type PowerUpChoice,
  type SkillBranchId,
  type SkillTreeState,
} from '../house/skillTree';

interface SkillTreeModalProps {
  tree: SkillTreeState;
  onUpgrade: (branch: SkillBranchId) => void;
  onSelectPowerUp: (choice: Exclude<PowerUpChoice, null>) => void;
  onClose: () => void;
}

const POWER_UP_LABELS: Record<Exclude<PowerUpChoice, null>, { name: string; key: string; desc: string }> = {
  dash: { name: 'Dash', key: 'Ctrl', desc: 'Lướt nhanh (2s hồi chiêu)' },
  medkit: { name: 'Medkit', key: 'M', desc: 'Hồi đầy máu (60s hồi chiêu)' },
  instant_build: { name: 'Instant Build', key: 'B', desc: 'Đóng ván ngay lập tức (20s hồi)' },
};

export function SkillTreeModal({
  tree,
  onUpgrade,
  onSelectPowerUp,
  onClose,
}: SkillTreeModalProps) {
  const unlockedPowers = getUnlockedPowerUps(tree);
  const activePower = getActivePowerUp(tree);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-xl border border-amber-400/40 bg-zinc-950/95 p-5 text-zinc-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-black tracking-wider text-amber-300 uppercase">
              <Sparkles className="h-4 w-4" />
              Cây kỹ năng (Skill Tree)
            </div>
            <div className="mt-0.5 text-xs text-zinc-400">
              1 đêm = 3 điểm · 5 lần nâng = +1 cấp · Tối đa Lv 5
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-md border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-sm font-black text-amber-200">
              {tree.points} điểm
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Single Tier-2 Power-Up Selector */}
        {unlockedPowers.length > 0 && (
          <div className="mb-4 rounded-lg border border-sky-400/35 bg-sky-950/35 p-3">
            <div className="mb-2 text-[11px] font-bold tracking-wider text-sky-300 uppercase">
              Chọn 1 Power-up cấp 2 duy nhất
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {unlockedPowers.map((pid) => {
                const meta = POWER_UP_LABELS[pid];
                const selected = activePower === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onSelectPowerUp(pid)}
                    className={`rounded-lg border p-2 text-left transition ${
                      selected
                        ? 'border-sky-300 bg-sky-500/25 text-white'
                        : 'border-zinc-700 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{meta.name} [{meta.key}]</span>
                      {selected && <Check className="h-3.5 w-3.5 text-sky-300" />}
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-400">{meta.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid max-h-[58vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1">
          {SKILL_BRANCHES.map((branch) => {
            const up = tree.upgrades[branch.id];
            const lvl = getSkillLevel(up);
            const isMax = up >= branch.maxUpgrades;
            const canBuy = tree.points > 0 && !isMax;
            const progressInLevel = isMax ? SKILL_UPGRADES_PER_LEVEL : up % SKILL_UPGRADES_PER_LEVEL;

            return (
              <div
                key={branch.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/70 p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-zinc-100">{branch.name}</span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      Lv {lvl}/{Math.round(branch.maxUpgrades / SKILL_UPGRADES_PER_LEVEL)}
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      ({up}/{branch.maxUpgrades})
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-400">{branch.shortDesc}</div>
                  {branch.lv2Perk && (
                    <div className={`mt-1 text-[10px] ${lvl >= 2 ? 'text-emerald-300' : 'text-zinc-500'}`}>
                      • Lv 2: {branch.lv2Perk}
                    </div>
                  )}
                  {branch.lv5Perk && (
                    <div className={`text-[10px] ${lvl >= 5 ? 'text-yellow-300' : 'text-zinc-500'}`}>
                      • Lv 5: {branch.lv5Perk}
                    </div>
                  )}
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${(progressInLevel / SKILL_UPGRADES_PER_LEVEL) * 100}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onUpgrade(branch.id)}
                  className={`shrink-0 rounded-lg border px-4 py-2 text-xs font-extrabold transition ${
                    isMax
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : canBuy
                      ? 'border-amber-400/70 bg-amber-500/25 text-amber-100 hover:bg-amber-500/40'
                      : 'cursor-not-allowed border-zinc-800 bg-zinc-900 text-zinc-600'
                  }`}
                >
                  {isMax ? 'MAX' : '+1 Nâng (1đ)'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
