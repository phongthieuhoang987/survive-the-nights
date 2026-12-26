import { Check, ShoppingBag, X } from 'lucide-react';
import { SHOP_ITEMS, type ShopItemId } from '../house/gameConfig';

interface ShopModalProps {
  money: number;
  infiniteMoney: boolean;
  ownedNightVision: boolean;
  ownedCamera: boolean;
  ownedRadar: boolean;
  onBuy: (itemId: ShopItemId) => void;
  onClose: () => void;
}

export function ShopModal({
  money,
  infiniteMoney,
  ownedNightVision,
  ownedCamera,
  ownedRadar,
  onBuy,
  onClose,
}: ShopModalProps) {
  const isOwned = (id: ShopItemId) => {
    if (id === 'night_vision') return ownedNightVision;
    if (id === 'camera') return ownedCamera;
    if (id === 'radar') return ownedRadar;
    return false;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-amber-300/35 bg-zinc-950/95 p-5 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-sm font-black tracking-[0.18em] text-amber-200 uppercase">
                Cửa hàng buổi sáng
              </h2>
              <p className="text-[11px] text-zinc-400">
                Người bán sẽ rời đi khi màn đêm buông xuống.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-md border border-emerald-400/40 bg-emerald-950/55 px-3 py-1 font-mono text-sm font-black text-emerald-300">
              {infiniteMoney ? '$∞' : `$${money.toLocaleString('en-US')}`}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa hàng"
              className="cursor-pointer rounded p-1 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid max-h-[62vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {SHOP_ITEMS.map((item) => {
            const owned = isOwned(item.id);
            const canAfford = infiniteMoney || money >= item.price;
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-lg border p-3 transition ${
                  owned
                    ? 'border-emerald-400/40 bg-emerald-950/20'
                    : 'border-white/12 bg-zinc-900/75 hover:border-amber-300/45'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xs font-extrabold text-zinc-100">{item.name}</h3>
                    {item.stackLabel && (
                      <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                        {item.stackLabel}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-400">{item.desc}</p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-black text-amber-300">
                    ${item.price.toLocaleString('en-US')}
                  </span>
                  {owned ? (
                    <span className="flex items-center gap-1 rounded bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                      <Check className="h-3 w-3" />
                      Đã sở hữu
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuy(item.id)}
                      className={`cursor-pointer rounded px-3 py-1 text-[10px] font-black tracking-wider uppercase transition ${
                        canAfford
                          ? 'bg-amber-400 text-zinc-950 hover:bg-amber-300'
                          : 'cursor-not-allowed bg-zinc-800 text-zinc-500'
                      }`}
                    >
                      Mua
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
