// Error reporting starts before anything else
import './sentry';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter as Router } from "react-router-dom";

import App from './App.jsx';
import AuthProvider from './providers/auth-provider.jsx';
import './index.css'
import QuizIdProvider from './providers/quiz-id-provider.jsx';
import LanguageProvider from './i18n/language-provider.jsx';
import ServerStatusProvider from './providers/server-status-provider.jsx';
import AntdProvider from './providers/antd-provider.jsx';
import ServerStatusBanner from './components/common/server-status-banner.jsx';
import GlobalLoader from './components/common/global-loader.jsx';


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <AntdProvider>
      <ServerStatusProvider>
      <AuthProvider>
        <QuizIdProvider>
          {/* startTransition: keep the current page on screen while the next one loads */}
          <Router future={{ v7_startTransition: true }}>
            <App />
          </Router>
        </QuizIdProvider>
      </AuthProvider>
      <ServerStatusBanner />
      <GlobalLoader />
      </ServerStatusProvider>
      </AntdProvider>
    </LanguageProvider>
  </StrictMode>,
)
