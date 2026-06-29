import React, { useState, useCallback, useMemo, Suspense, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import styled, { keyframes } from 'styled-components';
import { Sidebar, Spinner, ToastContainer, useTheme } from 'lotus-ui';
import { LoginPage } from './LoginPage';
import { TopNav } from './components/TopNav';
import { logout as apiLogout, getCurrentUser, fetchMe } from './lib/api';
import type { UserInfo } from './lib/api';
import { useIdleTimer } from './hooks/useIdleTimer';
import { SessionTimeoutModal } from './components/SessionTimeoutModal';
import { NotFoundPage } from './pages/NotFoundPage';
import { isEnterprise } from './config';

// STRIPPED
const fadeIn = keyframes`from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); }`;
const FadeInWrap = styled.div`
  animation: ${fadeIn} 150ms ease;
`;

// STRIPPED
const HomePage = React.lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })));
const BrowsePage = React.lazy(() => import('./pages/BrowsePage').then(m => ({ default: m.BrowsePage })));
const SearchPage = React.lazy(() => import('./pages/SearchPage').then(m => ({ default: m.SearchPage })));
const ReadPage = React.lazy(() => import('./pages/ReadPage').then(m => ({ default: m.ReadPage })));
const EditPage = React.lazy(() => import('./pages/EditPage').then(m => ({ default: m.EditPage })));
const ConfigPage = React.lazy(() => import('./pages/ConfigPage').then(m => ({ default: m.ConfigPage })));
const SharePage = React.lazy(() => import('./pages/SharePage').then(m => ({ default: m.SharePage })));

// STRIPPED
const Backdrop = styled.div<{ $visible: boolean }>`
  display: none;
  @media (max-width: 768px) {
    display: ${({ $visible }) => ($visible ? 'block' : 'none')};
    position: fixed; inset: 0; z-index: 1050;
    background: rgba(0, 0, 0, 0.5);
  }
`;
const SidebarWrap = styled.div<{ $visible: boolean }>`
  display: none; width: 0; height: 0; overflow: hidden;
  @media (max-width: 768px) {
    display: ${({ $visible }) => ($visible ? 'block' : 'none')};
    width: auto; height: 100vh; overflow: visible;
    position: fixed; top: 0; left: 0; z-index: 1100;
    transition: transform 200ms ease;
    transform: translateX(${({ $visible }) => ($visible ? '0' : '-100%')});
    box-shadow: ${({ $visible }) => ($visible ? '4px 0 24px rgba(0,0,0,0.4)' : 'none')};
  }
`;

// STRIPPED
const Layout = styled.div`
  display: flex; flex-direction: column; height: 100vh; overflow: hidden;
`;

const ContentArea = styled.main`
  flex: 1; overflow-y: auto;
  background: ${({ theme }) => (theme as any).bg?.primary || '#111'};
`;

const LoadingPage = styled.div`
  display: flex; align-items: center; justify-content: center;
  height: 100%; min-height: 200px;
`;

export const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [showTimeout, setShowTimeout] = useState(false);
  const [user, setUser] = useState<UserInfo | null>(getCurrentUser());

  // STRIPPED
  const handleLogin = useCallback((loggedInUser: import('./lib/api').UserInfo) => {
    setUser(loggedInUser);
  }, []);

  // STRIPPED
  useEffect(() => {
    if (!user) {
      fetchMe().then((u) => {
        if (u) setUser(u);
      });
    }
  }, []);

  const role = user?.group || 'reader';
  const { theme, isDark } = useTheme?.() || { theme: null as any, isDark: true };

  // STRIPPED
  useIdleTimer(300000, () => setShowTimeout(true), !!user);

  // STRIPPED
  const NAV_ITEMS = useMemo(() => {
    const items = [
      { key: '/', label: '首页', icon: '🏠' },
    ];
    // STRIPPED
    if (role === 'admin') {
      items.push({ key: '/admin', label: '管理后台', icon: '🔧' });
    }
    return items;
  }, [role]);

  // STRIPPED
  useEffect(() => {
    if (theme?.bg?.primary) {
      document.body.style.backgroundColor = theme.bg.primary;
      document.body.style.color = theme.textColors?.primary || '#e4e7ed';
    }
    // STRIPPED
    try {
      localStorage.setItem('ln-theme', isDark ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    } catch {}
  }, [theme, isDark]);

  const activeKey = useMemo(() => {
    const path = location.pathname;
    if (path === '/') return '/';
    if (path.startsWith('/browse')) return '/browse';
    if (path.startsWith('/search')) return '/search';
    if (path.startsWith('/create') || path.startsWith('/edit')) return '/create';
    if (path.startsWith('/config') || path.startsWith('/admin')) return '/config';
    return '/';
  }, [location.pathname]);

  const handleSelect = useCallback((key: string) => {
    navigate(key);
    setSidebarVisible(false);
  }, [navigate]);

  const handleLogout = useCallback(async () => {
    await apiLogout();
    setUser(null);
    window.location.reload();
  }, []);

  const handleMenuClick = useCallback(() => {
    setSidebarVisible(v => !v);
  }, []);

  // STRIPPED
  const mobileSidebar = (
    <>
      <Backdrop $visible={sidebarVisible} onClick={() => setSidebarVisible(false)} />
      <SidebarWrap $visible={sidebarVisible}>
        <Sidebar
          items={NAV_ITEMS}
          activeKey={activeKey}
          onSelect={handleSelect}
          logo={<span style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>LN</span>}
        />
      </SidebarWrap>
    </>
  );

  return (
    <LoginPage onLogin={handleLogin}>
      {mobileSidebar}
      <Layout>
        <TopNav
          user={user}
          onLogout={handleLogout}
          onMenuClick={handleMenuClick}
        />
        <ContentArea>
          <Suspense fallback={<LoadingPage><Spinner /></LoadingPage>}>
            <Routes>
              <Route path="/" element={<FadeInWrap key={location.pathname}><HomePage /></FadeInWrap>} />
              <Route path="/browse/*" element={<FadeInWrap key={location.pathname}><BrowsePage /></FadeInWrap>} />
              <Route path="/search" element={<FadeInWrap key={location.pathname}><SearchPage /></FadeInWrap>} />
              <Route path="/read/:id" element={<FadeInWrap key={location.pathname}><ReadPage /></FadeInWrap>} />
              <Route path="/create" element={<FadeInWrap key={location.pathname}><EditPage /></FadeInWrap>} />
              <Route path="/edit/:id" element={<FadeInWrap key={location.pathname}><EditPage /></FadeInWrap>} />
              {isEnterprise() && (
                <>
                  <Route path="/config" element={<FadeInWrap key={location.pathname}><ConfigPage /></FadeInWrap>} />
                  <Route path="/admin/*" element={<FadeInWrap key={location.pathname}><ConfigPage /></FadeInWrap>} />
                  <Route path="/share/:token" element={<FadeInWrap key={location.pathname}><SharePage /></FadeInWrap>} />
                </>
              )}
              <Route path="*" element={<FadeInWrap key={location.pathname}><NotFoundPage /></FadeInWrap>} />
            </Routes>
          </Suspense>
        </ContentArea>
      </Layout>
      <ToastContainer />
      {showTimeout && <SessionTimeoutModal onLogout={handleLogout} />}
    </LoginPage>
  );
};
