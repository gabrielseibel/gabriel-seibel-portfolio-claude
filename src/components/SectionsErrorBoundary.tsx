import { Component, type ReactNode } from 'react';

/**
 * Se o restante da página não carregar (rede instável), mantém o Hero no ar e
 * oferece recarregar, em vez de deixar a tela em branco.
 */
export default class SectionsErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex flex-col items-center gap-5 px-5 py-28 text-center">
        <p className="text-sm text-(--text-secondary)">
          Não foi possível carregar o restante da página. Verifique sua conexão e tente de novo.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="cursor-interactive rounded-full bg-(--text-primary) px-6 py-3.5 text-sm font-semibold text-(--bg)"
        >
          Recarregar página
        </button>
      </div>
    );
  }
}
