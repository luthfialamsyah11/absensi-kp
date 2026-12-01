import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'Terjadi kesalahan tidak terduga.';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        readable = `Operasi database (${parsed.operationType || 'akses'}) gagal: ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F6F3] dark:bg-[#10100F] text-[#141413] dark:text-[#F2F1EC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-700 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-base font-semibold text-[#141413] dark:text-[#F2F1EC]">
                Terjadi Gangguan Aplikasi
              </h1>
            </div>
            <p className="text-sm text-[#5C5953] dark:text-[#A6A29A] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 h-10 text-xs sm:text-sm font-medium rounded-xl bg-[#141413] hover:bg-[#2A2926] dark:bg-[#F2F1EC] dark:hover:bg-[#E2E0D8] text-[#F7F6F3] dark:text-[#141413] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
