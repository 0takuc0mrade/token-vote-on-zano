import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ZanoAuthProvider } from './context/MockAuthContext';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ZanoAuthProvider>
        <App />
      </ZanoAuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
