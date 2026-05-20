import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SocketProvider } from './context/SocketContext';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import ApisPage from './pages/ApisPage';
import LogsPage from './pages/LogsPage';
import AlertsPage from './pages/AlertsPage';
import AiInsightsPage from './pages/AiInsightsPage';

export default function App() {
  return (
    <SocketProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="apis" element={<ApisPage />} />
            <Route path="logs" element={<LogsPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="ai-insights" element={<AiInsightsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="bottom-right" />
    </SocketProvider>
  );
}
