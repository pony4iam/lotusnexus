/**


 */

import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { Button, Input, Spinner, useTheme } from 'lotus-ui';
import { useTranslation } from 'react-i18next';
import { login, loginWithCaptcha } from './lib/api';
import { SliderCaptcha } from './components/SliderCaptcha';

// STRIPPED

const Overlay = styled.div`
  position: fixed; inset: 0; z-index: 9999;
  display: flex; align-items: center; justify-content: center;
  background: ${({ theme }) => theme.bg.primary};
  padding: 16px;
`;

const GateBox = styled.div`
  width: 400px; padding: 36px;
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 16px; text-align: center;
  box-shadow: 0 4px 40px rgba(0,0,0,.4);
  @media (max-width: 480px) { width: 100%; padding: 28px 20px; }
`;

const BrandRow = styled.div`
  display: flex; align-items: center; gap: 12px; margin-bottom: 12px;
`;

/* STRIPPED */
const BrandBlock = styled.div`
  width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
  background: linear-gradient(135deg, #512FC9, #3b1f9e);
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 700; color: #fff;
`;

const BrandText = styled.div`text-align: left;`;
const BrandName = styled.div`
  font-size: 20px; font-weight: 600;
  color: ${({ theme }) => theme.textColors.primary};
`;
const BrandSub = styled.div`
  font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};
`;

const GateDesc = styled.div`
  font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};
  text-align: left; margin: 0 0 16px;
`;

/* STRIPPED */
const ThemeToggleBtn = styled.button`
  position: fixed; top: 20px; right: 20px;
  width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 4px; background: ${({ theme }) => theme.bg.tertiary};
  color: ${({ theme }) => theme.textColors.secondary};
  cursor: pointer; font-size: 16px; flex-shrink: 0;
  transition: border-color .15s; z-index: 10000;
  &:hover { border-color: ${({ theme }) => theme.colors?.purple || '#512FC9'}; }
`;

const GateLabel = styled.div`
  font-size: 12px; color: ${({ theme }) => theme.textColors.secondary};
  margin-bottom: 8px; text-align: left;
`;

const GateInput = styled.input`
  width: 100%; padding: 12px 14px; box-sizing: border-box;
  background: ${({ theme }) => theme.bg.tertiary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: var(--radius, 8px);
  color: ${({ theme }) => theme.textColors.primary};
  font-size: 14px; font-family: inherit; outline: none;
  transition: border-color .15s;
  &:focus { border-color: ${({ theme }) => theme.colors?.purple || '#512FC9'}; box-shadow: 0 0 0 3px rgba(81,47,201,0.12); }
  &::placeholder { color: ${({ theme }) => theme.textColors.tertiary}; }
`;

const ErrorMsg = styled.p<{ $show: boolean }>`
  font-size: 12px; color: #ef4444; min-height: 18px;
  margin: 0 0 10px; display: ${({ $show }) => $show ? 'block' : 'none'};
`;

/* STRIPPED */
const LoginBtn = styled.button`
  display: inline-flex; align-items: center; gap: 6px;
  padding: 12px 32px; width: 100%; justify-content: center;
  background: linear-gradient(135deg, ${({ theme }) => theme.colors?.purple || '#512FC9'}, #3b1f9e);
  color: #fff; border: none; border-radius: var(--radius, 8px);
  font-size: 14px; font-weight: 500; cursor: pointer; font-family: inherit;
  transition: opacity .15s;
  &:hover { opacity: 0.9; }
  &:disabled { opacity: 0.5; cursor: default; }
`;

const VersionText = styled.div`
  font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};
  margin-top: 16px; opacity: 0.6;
`;

interface LoginPageProps {
  children: React.ReactNode;
  onLogin?: (user: import('./lib/api').UserInfo) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ children, onLogin }) => {
  const { t } = useTranslation();
  const { isDark, toggleTheme } = useTheme?.() || { isDark: true, toggleTheme: () => {} };
  const [checking, setChecking] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loginName, setLoginName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCaptcha, setShowCaptcha] = useState(false);

  useEffect(() => {
    import('./lib/api').then(({ fetchMe }) => {
      fetchMe().then((user) => {
        setLoggedIn(!!user);
        if (user && onLogin) onLogin(user);
        setChecking(false);
      });
    });
  }, []);

  if (checking) {
    return (
      <Overlay>
        <Spinner />
      </Overlay>
    );
  }

  if (loggedIn) return <>{children}</>;

  const handleSubmit = async () => {
    const name = loginName.trim();
    if (!name || !password) {
      setError(t('login.empty', { ns: 'auth' }));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await login(name, password);
      if (result.success) {
        if (onLogin && result.user) onLogin(result.user);
        setLoggedIn(true);
      } else if (result.captchaRequired) {
        setShowCaptcha(true);
        setError(result.error || '');
      } else {
        setError(result.error || t('login.failed', { ns: 'auth' }));
        setPassword('');
      }
    } catch (e: any) {
      setError(e.message || t('login.failed', { ns: 'auth' }));
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  const handleCaptchaSuccess = async (captchaToken: string) => {
    setShowCaptcha(false);
    setLoading(true);
    setError('');
    try {
      const result = await loginWithCaptcha(loginName, password, captchaToken);
      if (result.success) {
        if (onLogin && result.user) onLogin(result.user);
        setLoggedIn(true);
      } else {
        setError(result.error || t('login.failed_retry', { ns: 'auth' }));
        setPassword('');
      }
    } catch (e: any) {
      setError(e.message || t('login.failed', { ns: 'auth' }));
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ThemeToggleBtn onClick={toggleTheme} title={isDark ? t('theme.light', { ns: 'auth' }) : t('theme.dark', { ns: 'auth' })}>
        {isDark ? '☀️' : '🌙'}
      </ThemeToggleBtn>

      <Overlay>
        <GateBox>
          {/* STRIPPED */}
          <BrandRow>
            <BrandBlock>LN</BrandBlock>
            <BrandText>
              <BrandName>LotusNexus</BrandName>
              <BrandSub>{t('brand.subtitle', { ns: 'auth' })}</BrandSub>
            </BrandText>
          </BrandRow>

          {/* STRIPPED */}
          <GateDesc>{t('brand.desc', { ns: 'auth' })}</GateDesc>

          <ErrorMsg $show={!!error}>{error}</ErrorMsg>

          <div style={{ marginBottom: 12, textAlign: 'left' }}>
            <GateLabel>{t('label.username', { ns: 'auth' })}</GateLabel>
            <GateInput
              value={loginName}
              onChange={(e: any) => { setLoginName(e.target.value); setError(''); }}
              onKeyDown={(e: any) => e.key === 'Enter' && !loading && !showCaptcha && handleSubmit()}
              placeholder={t('placeholder.username', { ns: 'auth' })}
              autoComplete="username"
              disabled={loading}
            />
          </div>

          <div style={{ marginBottom: 20, textAlign: 'left' }}>
            <GateLabel>{t('label.password', { ns: 'auth' })}</GateLabel>
            <GateInput
              type="password"
              value={password}
              onChange={(e: any) => { setPassword(e.target.value); setError(''); }}
              onKeyDown={(e: any) => e.key === 'Enter' && !loading && !showCaptcha && handleSubmit()}
              placeholder={t('placeholder.password', { ns: 'auth' })}
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          <LoginBtn onClick={handleSubmit} disabled={loading}>
            {loading ? t('login.loading', { ns: 'auth' }) : t('login.submit', { ns: 'auth' })}
          </LoginBtn>

          <VersionText>{t('version.label', { ns: 'auth' })}</VersionText>
        </GateBox>
      </Overlay>

      {showCaptcha && (
        <SliderCaptcha onSuccess={handleCaptchaSuccess} />
      )}
    </>
  );
};
