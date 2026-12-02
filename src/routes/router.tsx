import { createBrowserRouter } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout';
import { AboutYouPage } from '../pages/AboutYouPage';
import { DogPage } from '../pages/DogPage';
import { DogsPage } from '../pages/DogsPage';
import { MemoryEchoPage } from '../pages/MemoryEchoPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { PromisePage } from '../pages/PromisePage';
import { SourcesPage } from '../pages/SourcesPage';
import { WelcomePage } from '../pages/WelcomePage';
import { paths } from './paths';

export const router = createBrowserRouter([
  {
    path: paths.welcome,
    element: <AppLayout />,
    children: [
      { index: true, element: <WelcomePage /> },
      { path: paths.dogs, element: <DogsPage /> },
      { path: '/dogs/:id', element: <DogPage /> },
      { path: paths.aboutYou, element: <AboutYouPage /> },
      { path: paths.memoryEcho, element: <MemoryEchoPage /> },
      { path: paths.promise, element: <PromisePage /> },
      { path: paths.sources, element: <SourcesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
