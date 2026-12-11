import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import '@fontsource-variable/schibsted-grotesk';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster position="bottom-center" toastOptions={{ className: 'toast', duration: 3000 }} />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
