import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HashRouter } from 'react-router-dom';
import '@fontsource-variable/inter';
import './index.css';
import './admin.css';
import { applyAccent } from '@/lib/accent';
import { LanguageProvider } from '@/lib/i18n';
import { Root } from './Root';
import { isRestarting } from '@/api/client';

applyAccent('#2f5bea');
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: (n, e) => !isRestarting(e) && n < 1 } } });
// While the server restarts, quietly try failed reads again every 5 s until they come back.
setInterval(() => { queryClient.refetchQueries({ type: 'active', predicate: q => q.state.status === 'error' && isRestarting(q.state.error) }); }, 5000);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <HashRouter>
          <Root />
        </HashRouter>
      </LanguageProvider>
    </QueryClientProvider>
  </StrictMode>,
);
