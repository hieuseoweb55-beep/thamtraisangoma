import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { startStock } from './lib/useStock';
import './index.css';

// Website cũ từng đăng ký service worker; gỡ nó khỏi trình duyệt của khách cũ.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => undefined);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </StrictMode>,
);

// Tải ngầm số tồn ngay khi khách vào web.
startStock();
