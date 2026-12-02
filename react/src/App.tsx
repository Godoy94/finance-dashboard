import { RouterProvider, type RouterProviderProps } from 'react-router-dom';
import { router } from './router';
import { FinanceProvider } from './state/FinanceContext';

export default function App({ router: instance = router }: { router?: RouterProviderProps['router'] }) {
  return (
    <FinanceProvider>
      <RouterProvider router={instance} />
    </FinanceProvider>
  );
}
