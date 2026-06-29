import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from 'lotus-ui';
import { App } from './App';
import './styles/global.css';
import './i18n';

const THEME_KEY = 'ln-theme';
const savedTheme = (() => {
  try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch { return 'dark'; }
})();

// STRIPPED
if (savedTheme === 'light') {
  document.documentElement.setAttribute('data-theme', 'light');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider defaultMode={savedTheme as 'dark' | 'light'}>
      <BrowserRouter basename="/lotusnexus">
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>,
);
