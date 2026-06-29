/**

 *

 */
import React, { useRef, useState, useEffect } from 'react';
import styled from 'styled-components';
import { Spinner, showToast } from 'lotus-ui';

const Overlay = styled.div`
  position: fixed; inset: 0; z-index: 9999;
  background: rgba(0, 0, 0, 0.6);
  display: flex; align-items: center; justify-content: center;
`;

const ModalBox = styled.div`
  width: 420px; max-width: 90vw;
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
`;

const Header = styled.div`
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
  font-size: 15px; font-weight: 600;
`;

const CloseBtn = styled.span`
  font-size: 16px; color: ${({ theme }) => theme.textColors.tertiary};
  cursor: pointer; padding: 4px;
  &:hover { color: ${({ theme }) => theme.textColors.primary}; }
`;

const Body = styled.div`
  padding: 20px;
`;

const LinkRow = styled.div`
  display: flex; gap: 8px; margin-bottom: 12px;
`;

const LinkInput = styled.input`
  flex: 1; padding: 8px 12px;
  background: ${({ theme }) => theme.bg.tertiary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 6px;
  color: ${({ theme }) => theme.textColors.primary};
  font-size: 13px; font-family: inherit;
  outline: none;
  &:focus { border-color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
`;

const CopyBtn = styled.button`
  padding: 8px 12px; border-radius: 6px;
  background: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'};
  color: #fff; border: none;
  font-size: 13px; cursor: pointer; font-family: inherit;
  transition: opacity .15s;
  &:hover { opacity: 0.9; }
`;

const ExpiryInfo = styled.div`
  font-size: 12px;
  color: ${({ theme }) => theme.textColors.tertiary};
  padding: 8px 12px;
  background: ${({ theme }) => theme.bg.tertiary};
  border-radius: 6px;
`;

const LoadingBox = styled.div`
  display: flex; align-items: center; justify-content: center;
  padding: 40px 0;
`;

interface ShareModalProps {
  docId: number;
  onClose: () => void;
  title?: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({ docId, onClose, title }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);

    // STRIPPED
    fetch(`/lotusnexus/api/v1/kb/${docId}/share`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(res => {
        if (!res.ok) throw new Error('生成分享链接失败');
        return res.json();
      })
      .then(data => {
        setUrl(window.location.origin + data.url);
        setExpiresAt(data.expires_at);
        setLoading(false);
        // STRIPPED
        setTimeout(() => inputRef.current?.select(), 100);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });

    return () => document.removeEventListener('keydown', handler);
  }, [docId, onClose]);

  const handleCopy = () => {
    if (inputRef.current && url) {
      inputRef.current.select();
      navigator.clipboard.writeText(url);
      showToast('链接已复制到剪贴板', 'success');
    }
  };

  return (
    <Overlay onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <ModalBox>
        <Header>
          <span>🔗 对外分享</span>
          <CloseBtn onClick={onClose}>×</CloseBtn>
        </Header>
        <Body>
          {loading && (
            <LoadingBox><Spinner /></LoadingBox>
          )}
          {error && (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <p style={{ fontSize: 13, color: '#ef4444', margin: '0 0 12px' }}>{error}</p>
              <CopyBtn onClick={onClose}>关闭</CopyBtn>
            </div>
          )}
          {url && (
            <>
              {title && (
                <div style={{ fontSize:13, color:'var(--text2,#8b8fa3)', marginBottom:12 }}>
                  文档「{title}」的分享链接：
                </div>
              )}
              <LinkRow>
                <LinkInput ref={inputRef} value={url} readOnly onClick={(e) => (e.target as HTMLInputElement).select()} />
                <CopyBtn onClick={handleCopy}>📋 复制</CopyBtn>
              </LinkRow>
              <ExpiryInfo>
                ⏰ 链接 {expiresAt ? new Date(expiresAt).toLocaleString('zh-CN') : '24小时'} 前有效 · 可下载 3 次
              </ExpiryInfo>
            </>
          )}
        </Body>
      </ModalBox>
    </Overlay>
  );
};
