/**

 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const Wrap = styled.div`
  max-width: 720px; margin: 0 auto; padding: 32px 20px;
`;
const Title = styled.h1`
  font-size: 20px; font-weight: 600; margin-bottom: 8px;
  color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'};
`;
const Meta = styled.div`
  font-size: 12px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#888'};
  margin-bottom: 24px; padding-bottom: 16px;
  border-bottom: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
`;
const Content = styled.div`
  line-height: 1.8; font-size: 15px;
  color: ${({ theme }) => (theme as any).textColors?.primary || '#d0d0d0'};
  h1, h2, h3 { margin: 20px 0 10px; }
  p { margin: 10px 0; }
  code { background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'}; padding: 2px 6px; border-radius: 4px; font-size: 13px; }
  pre { background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'}; padding: 16px; border-radius: 8px; overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#333'}; padding: 6px 10px; text-align: left; }
  blockquote { border-left: 3px solid ${({ theme }) => (theme as any).borders?.focus || '#512FC9'}; padding-left: 12px; margin-left: 0; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#888'}; }
`;
const ErrorMsg = styled.div`
  text-align: center; padding: 80px 20px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#888'};
`;

export const SharePage: React.FC = () => {
  const { t } = useTranslation('share');
  const { token } = useParams<{ token: string }>();
  const [doc, setDoc] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    fetch(`/lotusnexus/api/v1/share/${token}`)
      .then(r => r.ok ? r.json() : r.text().then(t => { throw new Error(t); }))
      .then(setDoc)
      .catch(e => setError(e.message || t('load_failed')));
  }, [token]);

  if (error) return <Wrap><ErrorMsg>{error}</ErrorMsg></Wrap>;
  if (!doc) return <Wrap><ErrorMsg>{t('loading')}</ErrorMsg></Wrap>;

  return (
    <Wrap>
      <Title>{doc.title}</Title>
      <Meta>
        <span>{doc.created_by || t('anonymous')}</span>
        {doc.path && <span> · {doc.path}</span>}
      </Meta>
      <Content>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{doc.content || ''}</ReactMarkdown>
      </Content>
    </Wrap>
  );
};
