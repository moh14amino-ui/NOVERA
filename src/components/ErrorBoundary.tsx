import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-dark-surface text-dark-on-surface flex items-center justify-center p-6"
        >
          <div className="w-full max-w-md rounded-xl bg-dark-surface-container border border-dark-outline-variant p-6 flex flex-col gap-4 text-center">
            <h1 className="text-title-md text-dark-on-surface">حدث خطأ في تحميل الواجهة</h1>
            <p className="text-body-sm text-dark-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-dark-primary text-dark-on-primary py-2.5 px-6 text-label-lg cursor-pointer hover:bg-hover-neutral transition-colors"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
