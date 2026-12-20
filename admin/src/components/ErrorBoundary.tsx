import { Component, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { HUE, IconTile } from '@/components/ui/glass';
import { useTr } from '@/lib/i18n';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return <Crash error={error} onRetry={() => this.setState({ error: null })} />;
  }
}

function Crash({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const tr = useTr();
  return (
    <div className="grid flex-1 place-items-center p-6">
      <div role="alert" className="panel w-full max-w-md p-8 text-center">
        <IconTile icon={TriangleAlert} color={HUE.red} size="lg" />
        <div className="mt-4 text-[18px] font-semibold tracking-[-0.01em]">{tr('Sahifada xatolik')}</div>
        <div className="mb-5 mt-1 break-words text-[13.5px] text-text2">{error.message}</div>
        <button type="button" onClick={onRetry} className="btn btn-primary">{tr('Qayta urinish')}</button>
      </div>
    </div>
  );
}
