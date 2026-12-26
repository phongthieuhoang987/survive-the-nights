import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let displayMsg = 'Đã xảy ra lỗi không mong muốn. Vui lòng tải lại trang.';
    if (error.message.includes('Quota exceeded')) {
      displayMsg = 'Hệ thống tạm thời đạt giới hạn lưu trữ hôm nay. Vui lòng thử lại vào ngày mai.';
    } else if (error.message.includes('permission-denied') || error.message.includes('PERMISSION_DENIED')) {
      displayMsg = 'Không đủ quyền truy cập dữ liệu tài khoản. Hãy đăng nhập lại.';
    }
    return { hasError: true, message: displayMsg };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info.componentStack);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <main className="flex h-screen w-screen items-center justify-center bg-[#06090c] p-6 text-zinc-100">
          <div className="max-w-md rounded-xl border border-red-500/35 bg-zinc-950/95 p-7 text-center shadow-2xl">
            <h1 className="text-lg font-extrabold tracking-wide text-red-400 uppercase">
              Sự cố ứng dụng
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-md border border-amber-300/70 bg-amber-500/90 px-5 py-2 text-xs font-extrabold tracking-wider text-zinc-950 uppercase transition hover:bg-amber-400"
            >
              Tải lại trang
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
