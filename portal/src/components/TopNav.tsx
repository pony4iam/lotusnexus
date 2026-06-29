/**

 *



 */

import React, { useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useTheme } from 'lotus-ui';
import { useTranslation } from 'react-i18next';

// STRIPPED
const DOT_COLOR = '#512FC9';
// STRIPPED
const ACCENT = '#512FC9';
const ACCENT_HOVER = '#6538e0';
const ACCENT_LIGHT = 'rgba(81, 47, 201, 0.15)';

// STRIPPED

const Nav = styled.div`
  display: flex; align-items: center; gap: 12px;
  height: 48px; padding: 0 16px;
  border-bottom: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#333'};
  background: ${({ theme }) => (theme as any).bg?.secondary || '#1a1a1a'};
  flex-shrink: 0;
`;

/* STRIPPED */
const MenuBtn = styled.button`
  display: none;
  @media (max-width: 768px) {
    display: flex; align-items: center; justify-content: center;
    width: 30px; height: 30px;
    background: ${({ theme }) => (theme as any).bg?.tertiary || '#242424'};
    border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#333'};
    border-radius: 4px;
    color: ${({ theme }) => (theme as any).textColors?.secondary || '#bdbdbd'};
    font-size: 14px; cursor: pointer; flex-shrink: 0;
    transition: border-color .15s, color .15s;
    &:hover { border-color: ${ACCENT}; color: ${({ theme }) => (theme as any).textColors?.primary || '#fff'}; }
  }
`;

/* STRIPPED */
const Dot = styled.span`
  width: 8px; height: 8px; border-radius: 50%;
  background: ${DOT_COLOR}; flex-shrink: 0;
`;

const Title = styled.span`
  font-size: 13px; font-weight: 600;
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#bdbdbd'};
  flex-shrink: 0; cursor: pointer;
  transition: color .15s;
  &:hover { color: ${({ theme }) => (theme as any).textColors?.primary || '#fff'}; }
`;

const Breadcrumb = styled.span`
  font-size: 12px;
  color: ${({ theme }) => (theme as any).textColors?.tertiary || '#757575'};
  flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
`;

const Sep = styled.span`color: ${({ theme }) => (theme as any).borders?.primary || '#333'}; margin: 0 4px;`;
const Cur = styled.span`color: ${({ theme }) => (theme as any).textColors?.secondary || '#bdbdbd'}; font-weight: 500;`;

const Spacer = styled.div`flex: 1;`;

const Actions = styled.div`
  display: flex; align-items: center; gap: 6px; flex-shrink: 0;
`;

/* STRIPPED */
const ThemeBtn = styled.button`
  width: 30px; height: 30px; display: flex; align-items: center; justify-content: center;
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#333'};
  border-radius: 4px;
  background: ${({ theme }) => (theme as any).bg?.tertiary || '#242424'};
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#bdbdbd'};
  cursor: pointer; font-size: 14px; flex-shrink: 0;
  transition: border-color .15s, color .15s;
  &:hover { border-color: ${ACCENT}; color: ${({ theme }) => (theme as any).textColors?.primary || '#fff'}; }
`;

/* STRIPPED */
const TbBtn = styled.button`
  padding: 6px 12px; border-radius: 4px;
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#333'};
  background: ${({ theme }) => (theme as any).bg?.tertiary || '#242424'};
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#bdbdbd'};
  cursor: pointer; font-size: 12px; font-family: inherit;
  transition: border-color .15s, color .15s;
  &:hover { border-color: ${ACCENT}; color: ${({ theme }) => (theme as any).textColors?.primary || '#fff'}; }
`;

/* STRIPPED */
const AdminBtn = styled(TbBtn)`
  background: ${DOT_COLOR}; color: #fff; border-color: ${DOT_COLOR};
  &:hover { background: ${ACCENT_HOVER}; color: #fff; border-color: ${ACCENT_HOVER}; }
`;

/* STRIPPED */
const HomeBtn = styled.button`
  display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px;
  background: ${({ theme }) => (theme as any).bg?.tertiary || '#242424'};
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#333'};
  border-radius: 4px;
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#bdbdbd'};
  cursor: pointer; font-size: 16px; flex-shrink: 0;
  transition: border-color .15s, color .15s;
  &:hover { border-color: ${ACCENT}; color: ${({ theme }) => (theme as any).textColors?.primary || '#fff'}; }
`;

/* STRIPPED */
const UserName = styled.span`
  font-size: 12px;
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#bdbdbd'};
  padding: 0 2px;
`;

/* STRIPPED */
const Badge = styled.span`
  font-size: 10px; padding: 1px 5px; border-radius: 6px;
  background: ${ACCENT_LIGHT}; color: ${ACCENT}; margin-left: 2px;
`;

// STRIPPED

/* STRIPPED */
const BREADCRUMB_PATHS = ['/browse', '/create', '/edit', '/config'];
// STRIPPED
const isBreadcrumbPath = (path: string) =>
  BREADCRUMB_PATHS.some(p => path === p || path.startsWith(p + '/'));

interface TopNavProps {
  user?: { display_name?: string; login_name?: string; is_admin?: boolean; group?: string } | null;
  onLogout?: () => void;
  onMenuClick?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({ user, onLogout, onMenuClick }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { isDark, toggleTheme } = useTheme?.() || { isDark: true, toggleTheme: () => {} };
  const isAdmin = user?.group === 'admin';

  const PAGE_LABELS: Record<string, string> = {
    '/': t('nav.home', { ns: 'common' }),
    '/browse': t('nav.browse', { ns: 'common' }),
    '/search': t('nav.search', { ns: 'common' }),
    '/create': t('nav.create', { ns: 'common' }),
    '/edit': t('nav.create', { ns: 'common' }),
    '/config': t('nav.admin', { ns: 'common' }),
  };

  const pageLabel = useMemo(() => {
    const path = location.pathname;
    for (const [prefix, label] of Object.entries(PAGE_LABELS)) {
      if (path === prefix || path.startsWith(prefix + '/')) {
        if (prefix === '/edit') return path.startsWith('/create') ? t('nav.create', { ns: 'common' }) : label;
        return label;
      }
    }
    return '';
  }, [location.pathname, t]);

  return (
    <Nav>
      <MenuBtn onClick={onMenuClick}>☰</MenuBtn>

      <Dot />
      <Title onClick={() => navigate('/')}>LotusNexus</Title>

      {isBreadcrumbPath(location.pathname) && pageLabel && (
        <Breadcrumb>
          <Sep>/</Sep>
          <Cur>{pageLabel}</Cur>
        </Breadcrumb>
      )}

      <Spacer />

      <Actions>
        {location.pathname !== '/' && (
          <HomeBtn onClick={() => navigate('/')} title={t('nav.home', { ns: 'common' })}>🏠</HomeBtn>
        )}

        <ThemeBtn onClick={toggleTheme} title={isDark ? t('theme.light', { ns: 'auth' }) : t('theme.dark', { ns: 'auth' })}>
          {isDark ? '☀️' : '🌙'}
        </ThemeBtn>

        {isAdmin && !location.pathname.startsWith('/admin') && (
          <AdminBtn onClick={() => navigate('/admin')}>{t('nav.admin', { ns: 'common' })}</AdminBtn>
        )}

        {user && (
          <>
            <UserName>{user.display_name || user.login_name}</UserName>
            {isAdmin && <Badge>admin</Badge>}
            <TbBtn onClick={onLogout}>{t('nav.logout', { ns: 'common' })}</TbBtn>
          </>
        )}
        {!user && (
          <TbBtn onClick={onLogout}>{t('nav.logout', { ns: 'common' })}</TbBtn>
        )}
      </Actions>
    </Nav>
  );
};
