import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/** Nếu dữ liệu nhập vào / một màn hình lỗi bất ngờ, đừng để cả app trắng trang. */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { hasError: true, message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('DuDu × UTH render error', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="crash-screen">
          <div className="crash-card">
            <span className="page-eyebrow">DuDu × UTH</span>
            <h1>Ơ, giao diện gặp lỗi rồi.</h1>
            <p>
              Dữ liệu của bạn vẫn nằm trên máy, không mất đâu. Thử tải lại trang; nếu vẫn lỗi, hãy kiểm tra
              file JSON vừa nhập hoặc khôi phục dữ liệu mẫu.
            </p>
            <pre>{this.state.message}</pre>
            <div className="crash-actions">
              <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
                Tải lại giao diện
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  try {
          window.localStorage.removeItem('dudu.snapshot.v1');
          window.localStorage.removeItem('dudu.planner.v1');
          window.localStorage.removeItem('dudu.notified.v1');
          window.localStorage.setItem('dudu.demoPinned.v1', '1');
                  } catch {
                    // Bỏ qua nếu localStorage không truy cập được.
                  }
                  window.location.reload();
                }}
              >
                Khôi phục dữ liệu mẫu
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
