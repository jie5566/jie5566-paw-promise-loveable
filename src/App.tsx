import { RouterProvider } from 'react-router';
import { LocaleProvider } from './i18n/LocaleProvider';
import { router } from './routes/router';
import { JourneyProvider } from './state/JourneyProvider';

export function App() {
  return (
    <LocaleProvider>
      <JourneyProvider>
        <RouterProvider router={router} />
      </JourneyProvider>
    </LocaleProvider>
  );
}
