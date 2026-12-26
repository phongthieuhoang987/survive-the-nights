import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { Eye, EyeOff, Lock, User as UserIcon } from 'lucide-react';
import {
  auth,
  ensureUserProfile,
  sanitizeUsername,
  type UserProfile,
} from '../firebase';

interface AuthGateProps {
  onAuthenticated: (user: User, profile: UserProfile) => void;
  onBusyChange?: (busy: boolean) => void;
}

type AuthMode = 'login' | 'signup';

const LOGIN_NAME_MIN = 3;
const LOGIN_NAME_MAX = 20;
const LOGIN_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;
const INTERNAL_AUTH_DOMAIN = 'player.survivethenights.app';

function toInternalAuthEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${INTERNAL_AUTH_DOMAIN}`;
}

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Tính năng đăng nhập mật khẩu chưa được bật trong Firebase Console (Authentication → Sign-in method → Email/Password → Bật).';
    case 'auth/email-already-in-use':
      return 'Tên này đã có người dùng. Hãy chọn tên khác hoặc chuyển sang Đăng nhập.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Tên đăng nhập hoặc mật khẩu không chính xác.';
    case 'auth/weak-password':
      return 'Mật khẩu cần tối thiểu 6 ký tự.';
    case 'auth/invalid-email':
      return 'Tên chỉ gồm chữ không dấu, số, dấu _ hoặc - (3–20 ký tự).';
    case 'auth/too-many-requests':
      return 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.';
    case 'auth/network-request-failed':
      return 'Không thể kết nối mạng. Vui lòng kiểm tra internet và thử lại.';
    default:
      return 'Không thể xác thực tài khoản lúc này. Vui lòng thử lại.';
  }
}

export function AuthGate({ onAuthenticated, onBusyChange }: AuthGateProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = username.trim();
    if (trimmedName.length < LOGIN_NAME_MIN || trimmedName.length > LOGIN_NAME_MAX) {
      setErrorMsg(`Tên đăng nhập cần từ ${LOGIN_NAME_MIN} đến ${LOGIN_NAME_MAX} ký tự.`);
      return;
    }
    if (!LOGIN_NAME_PATTERN.test(trimmedName)) {
      setErrorMsg('Tên đăng nhập chỉ gồm chữ không dấu, số, dấu _ hoặc - (không có khoảng trắng).');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setErrorMsg('Mật khẩu nhập lại không khớp.');
      return;
    }

    const internalEmail = toInternalAuthEmail(trimmedName);
    const cleanDisplayName = sanitizeUsername(trimmedName, internalEmail);

    setSubmitting(true);
    onBusyChange?.(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, internalEmail, password);
        await updateProfile(cred.user, { displayName: cleanDisplayName });
        const profile = await ensureUserProfile(cred.user, cleanDisplayName);
        onAuthenticated(cred.user, profile);
      } else {
        const cred = await signInWithEmailAndPassword(auth, internalEmail, password);
        const profile = await ensureUserProfile(cred.user, cleanDisplayName);
        onAuthenticated(cred.user, profile);
      }
    } catch (err) {
      onBusyChange?.(false);
      const msg = mapAuthError(err);
      if (
        err instanceof Error &&
        (err.message.includes('permission-denied') || err.message.includes('PERMISSION_DENIED'))
      ) {
        setErrorMsg('Không thể sao lưu hồ sơ tài khoản lúc này. Vui lòng thử đăng nhập lại.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen w-screen items-center justify-center overflow-hidden bg-[#06090c] p-4 text-zinc-100 select-none">
      {/* Subtle moonlit forest ambience */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(251,191,36,0.08), transparent 44%), radial-gradient(circle at 20% 85%, rgba(22,34,16,0.55), transparent 50%), radial-gradient(circle at 82% 78%, rgba(15,23,42,0.7), transparent 52%)',
        }}
      />

      <section className="relative z-10 w-full max-w-[390px] rounded-xl border border-white/15 bg-zinc-950/88 p-7 shadow-2xl backdrop-blur-md">
        <header className="mb-6 text-center">
          <h1 className="text-3xl font-black tracking-tight text-amber-200 uppercase drop-shadow-[0_2px_12px_rgba(251,191,36,0.22)]">
            Survive the nights
          </h1>
          <p className="mt-1.5 text-xs tracking-wide text-zinc-400">
            Đăng nhập hoặc tạo tài khoản bằng tên của bạn
          </p>
        </header>

        {/* Mode buttons */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-lg border border-white/10 bg-zinc-900/90 p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`cursor-pointer rounded-md py-2 text-xs font-extrabold tracking-wider uppercase transition ${
              mode === 'login'
                ? 'bg-amber-400 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`cursor-pointer rounded-md py-2 text-xs font-extrabold tracking-wider uppercase transition ${
              mode === 'signup'
                ? 'bg-amber-400 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Tạo tài khoản
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Tên đăng nhập
            </span>
            <div className="flex items-center gap-2 rounded-md border border-white/15 bg-zinc-900/80 px-3 py-2 focus-within:border-amber-300/80">
              <UserIcon className="h-4 w-4 shrink-0 text-zinc-500" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={LOGIN_NAME_MAX}
                autoComplete="username"
                placeholder="Ví dụ: minh_99"
                className="w-full bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
              />
            </div>
            {mode === 'signup' && (
              <span className="text-[10.5px] text-zinc-500">
                3–20 ký tự, gồm chữ không dấu, số, dấu _ hoặc -
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
              Mật khẩu
            </span>
            <div className="flex items-center gap-2 rounded-md border border-white/15 bg-zinc-900/80 px-3 py-2 focus-within:border-amber-300/80">
              <Lock className="h-4 w-4 shrink-0 text-zinc-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="cursor-pointer text-zinc-500 transition hover:text-zinc-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {mode === 'signup' && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">
                Nhập lại mật khẩu
              </span>
              <div className="flex items-center gap-2 rounded-md border border-white/15 bg-zinc-900/80 px-3 py-2 focus-within:border-amber-300/80">
                <Lock className="h-4 w-4 shrink-0 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu"
                  className="w-full bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
                />
              </div>
            </label>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-950/60 px-3 py-2 text-xs leading-snug text-red-200"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 w-full cursor-pointer rounded-md border border-amber-300/80 bg-amber-400 py-2.5 text-sm font-black tracking-wider text-zinc-950 uppercase shadow-lg transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? mode === 'signup'
                ? 'Đang tạo tài khoản...'
                : 'Đang đăng nhập...'
              : mode === 'signup'
              ? 'Tạo tài khoản & Vào game'
              : 'Đăng nhập & Chơi'}
          </button>
        </form>
      </section>
    </main>
  );
}
