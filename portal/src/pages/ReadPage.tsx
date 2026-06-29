/**


 */

import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { Spinner, showToast } from 'lotus-ui';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { apiGet, resolveAuthorName } from '../lib/api';
import { ShareModal } from '../components/ShareModal';

/* STRIPPED */
function safeFilename(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, '_').replace(/\s+/g, ' ').trim() || 'document';
}

const Layout = styled.div`
  max-width: 900px; margin: 0 auto; display: flex; gap: 20px; padding: 24px;
  @media (max-width: 768px) { padding: 16px; gap: 0; }
`;

const Main = styled.div`flex: 1; max-width: 680px;`;

/* STRIPPED */
const Breadcrumb = styled.div`
  font-size: 12px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
  margin-bottom: 12px; display: flex; gap: 6px; align-items: center;
`;
const CrumbLink = styled.span`
  cursor: pointer; color: ${({ theme }) => (theme as any).textColors?.secondary || '#aaa'};
  &:hover { color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
`;
const CrumbSep = styled.span`color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};`;

const Path = styled.div`
  font-size: 11px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
  font-family: monospace; margin-bottom: 8px;
`;

const Title = styled.h1`
  font-size: 22px; font-weight: 500; margin-bottom: 8px;
  color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'};
`;

const Credit = styled.div`
  font-size: 12px; display: flex; gap: 8px; align-items: center;
  margin-bottom: 20px; padding-bottom: 12px;
  border-bottom: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
`;

const Tag = styled.span<{ $color?: string }>`
  padding: 1px 6px; border-radius: 8px; font-size: 10px;
  background: ${p => p.$color === 'yellow' ? 'rgba(234,179,8,0.12)' : 'rgba(81,47,201,0.12)'};
  color: ${p => p.$color === 'yellow' ? '#eab308' : ((p.theme as any).colors?.purple || '#512FC9')};
`;

const Content = styled.div`
  font-size: 14px; line-height: 1.8;
  color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'};
  h2 { font-size: 18px; margin: 24px 0 12px; font-weight: 600; }
  h3 { font-size: 16px; margin: 20px 0 10px; font-weight: 500; }
  p { margin-bottom: 12px; }
  code {
    background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'};
    padding: 2px 6px; border-radius: 3px;
    font-family: 'JetBrains Mono','SF Mono',monospace; font-size: 12px;
  }
  pre {
    background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'};
    padding: 16px; border-radius: 8px; overflow-x: auto;
    font-family: 'JetBrains Mono','SF Mono',monospace; font-size: 12px;
    border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
    margin: 12px 0;
    code { background: none; padding: 0; }
  }
  table { border-collapse: collapse; width: 100%; margin: 16px 0; }
  th, td { border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'}; padding: 8px 12px; text-align: left; }
  th { background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'}; }
  blockquote {
    border-left: 3px solid ${({ theme }) => (theme as any).colors?.purple || '#512FC9'};
    margin: 16px 0; padding: 8px 16px;
    background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'};
    border-radius: 0 8px 8px 0;
  }
  a { color: ${({ theme }) => (theme as any).textColors?.link || '#512FC9'}; }
  img { max-width: 100%; border-radius: 8px; }
`;

/* ─── TOC Sidebar ─── */
const TocSide = styled.div`
  width: 180px; min-width: 180px; position: sticky; top: 16px; align-self: flex-start;
  @media (max-width: 768px) { display: none; }
`;

const TocTitle = styled.div`
  font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;
  margin-bottom: 8px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
`;

const TocItem = styled.div<{ $level?: number }>`
  font-size: 12px; padding: 3px 8px; border-radius: 3px;
  cursor: pointer; transition: color 150ms ease;
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#aaa'};
  padding-left: ${p => (p.$level || 0) > 1 ? '16px' : '8px'};
  &:hover { color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
`;

/* ─── Footer Actions ─── */
const Footer = styled.div`
  margin-top: 24px; padding-top: 16px;
  border-top: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
`;

const Action = styled.span`
  display: inline-flex; align-items: center; gap: 4px;
  padding: 6px 12px; border-radius: 4px;
  font-size: 12px;
  cursor: pointer; border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'};
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#aaa'};
  transition: all 150ms ease;
  &:hover { border-color: ${({ theme }) => (theme as any).borders?.focus || '#512FC9'}; color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
  &.primary { background: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; color: #fff; border-color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
  &.primary:hover { background: ${({ theme }) => (theme as any).colors?.purpleHover || '#6538e0'}; }
`;

const FBGroup = styled.div`
  display: flex; gap: 6px; margin-left: auto;
`;

const FBBtn = styled.button<{ $active?: boolean }>`
  font-size: 12px; padding: 6px 12px; border-radius: 4px;
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  background: ${p => p.$active ? ((p.theme as any).colors?.purple || '#512FC9') : 'transparent'};
  color: ${p => p.$active ? '#fff' : ((p.theme as any).textColors?.tertiary || '#888')};
  cursor: pointer; transition: all 150ms ease;
  &:hover { border-color: ${({ theme }) => (theme as any).borders?.focus || '#512FC9'}; }
`;

const Center = styled.div`
  display: flex; align-items: center; justify-content: center;
  min-height: 300px;
`;

const RelatedSection = styled.div`
  max-width: 700px; margin: 32px auto; width: 100%;
  padding-top: 24px; border-top: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
`;
const RelatedTitle = styled.div`
  font-size: 15px; font-weight: 600; margin-bottom: 12px;
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#aaa'};
`;
const RelatedItem = styled.div`
  padding: 10px 14px; margin-bottom: 6px; cursor: pointer; border-radius: 8px;
  background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'};
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  transition: all 0.15s;
  &:hover { background: rgba(81,47,201,0.1); border-color: #512FC9; }
  .title { font-size: 14px; color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'}; }
  .path { font-size: 11px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#888'}; margin-top: 4px; }
`;

interface HeadingItem { level: number; text: string; id: string; }

export const ReadPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [doc, setDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liked, setLiked] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [related, setRelated] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    apiGet(`/api/v1/kb/read/${id}`)
      .then(setDoc)
      .catch((e: any) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  // STRIPPED
  useEffect(() => {
    if (!id) return;
    fetch(`/lotusnexus/api/v1/kb/${id}/related?limit=5`, { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(d => setRelated(d?.results || []))
      .catch(() => {});
  }, [id]);

  // STRIPPED
  const headings = useMemo(() => {
    if (!doc?.content) return [];
    const lines = doc.content.split('\n');
    const items: HeadingItem[] = [];
    lines.forEach((line: string) => {
      const m = line.match(/^(#{2,4})\s+(.+)/);
      if (m) {
        const level = m[1].length;
        const text = m[2].replace(/[`*_]/g, '');
        const id = text.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
        items.push({ level, text, id });
      }
    });
    return items;
  }, [doc]);

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  /* STRIPPED */
  const buildExportContent = () => {
    if (!doc?.content) return '';
    const header = `# ${doc.title}\n\n`;
    const footer = `\n\n— ${resolveAuthorName(doc.created_by)} · ${doc.role || ''} · ${doc.updated_at ? new Date(doc.updated_at).toLocaleDateString('zh-CN') : ''}`;
    return header + doc.content + footer;
  };

  const handleCopy = () => {
    if (!doc?.content) return;
    navigator.clipboard.writeText(buildExportContent());
    showToast(t('read.copied_to_clipboard', { ns: 'read' }), 'success');
  };

  /* STRIPPED */
  const handleDownload = () => {
    if (!doc?.content) return;
    const blob = new Blob([buildExportContent()], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${safeFilename(doc.title)}.md`;
    a.click(); URL.revokeObjectURL(url);
    showToast(t('read.downloaded', { ns: 'read' }), 'success');
  };

  const handleShare = () => {
    setShowShare(true);
  };

  // STRIPPED
  const isStale = useMemo(() => {
    if (!doc?.updated_at) return false;
    const updated = new Date(doc.updated_at);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    return updated < sixMonthsAgo;
  }, [doc]);

  const TYPE_LABELS: Record<string, string> = {
    integration_case: t('read.type_integration_case', { ns: 'read' }),
    reference: t('read.type_reference', { ns: 'read' }),
    troubleshoot: t('read.type_troubleshoot', { ns: 'read' }),
    config_template: t('read.type_config_template', { ns: 'read' }),
    howto: t('read.type_howto', { ns: 'read' }),
  };

  if (loading) return <Center><Spinner /></Center>;
  if (error) return <Center style={{ color: '#ef4444' }}>{t('read.loading_failed', { ns: 'read' })}: {error}</Center>;
  if (!doc) return <Center>{t('read.doc_not_found', { ns: 'read' })}</Center>;

  return (
    <Layout>
      <Main>
        {/* STRIPPED */}
        <Breadcrumb>
          <CrumbLink onClick={() => navigate('/')}>{t('nav.home', { ns: 'common' })}</CrumbLink>
          <CrumbSep>/</CrumbSep>
          <span style={{ color: 'var(--text2, #aaa)' }}>{doc.title}</span>
        </Breadcrumb>

        {/* STRIPPED */}
        {doc.path && <Path>📁 {doc.path}</Path>}
        <Title>{doc.title}</Title>
        <Credit>
          <span>{resolveAuthorName(doc.created_by)}</span>
          {doc.role && <><span>·</span><span>{doc.role}</span></>}
          <span>·</span>
          <span>{doc.updated_at ? new Date(doc.updated_at).toLocaleDateString('zh-CN') + ' ' + t('read.updated_suffix', { ns: 'read' }) : ''}</span>
          {doc.used_count !== undefined && <><span>·</span><span>{t('read.times_used', { ns: 'read', count: doc.used_count })}</span></>}
          {doc.knowledge_type && <Tag>{TYPE_LABELS[doc.knowledge_type] || doc.knowledge_type}</Tag>}
          {doc.level !== undefined && <Tag $color="yellow">L{doc.level}</Tag>}
          {doc.trust_level && <span>· {t('read.trust_level', { ns: 'read' })} {doc.trust_level}</span>}
        </Credit>

        {isStale && (
          <span style={{fontSize:10,padding:'1px 6px',borderRadius:8,background:'rgba(234,179,8,0.12)',color:'#eab308',marginRight:4}}>⚠️ {t('read.maybe_stale', { ns: 'read' })}</span>
        )}
        <Content>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h2: ({ children, ...props }) => {
                const text = String(children);
                const id = text.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
                return <h2 id={id} {...props}>{children}</h2>;
              },
              h3: ({ children, ...props }) => {
                const text = String(children);
                const id = text.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
                return <h3 id={id} {...props}>{children}</h3>;
              },
            }}
          >
            {doc.content}
          </ReactMarkdown>
        </Content>
        <Footer>
          <Action className="primary" onClick={() => navigate(`/edit/${doc.id}`)}>✏️ {t('read.edit', { ns: 'read' })}</Action>
          <Action onClick={handleShare}>🔗 {t('read.share', { ns: 'read' })}</Action>
          <Action onClick={handleCopy}>📋 {t('read.copy_full', { ns: 'read' })}</Action>
          <Action onClick={handleDownload}>⬇️ {t('read.download', { ns: 'read' })}</Action>
          <FBGroup>
            <FBBtn $active={liked} onClick={async () => {
              setLiked(true);
              try {
                await fetch('/lotusnexus/api/v1/kb/' + doc.id + '/feedback', {
                  method: 'POST', credentials: 'include',
                  headers: {'Content-Type':'application/json'},
                  body: JSON.stringify({helpful: 1}),
                });
                showToast(t('read.feedback_recorded', { ns: 'read' }), 'success');
              } catch {
                showToast(t('read.feedback_submit_failed', { ns: 'read' }), 'error');
              }
            }}>
              👍 {liked ? t('read.feedback_marked', { ns: 'read' }) : t('read.feedback_helpful_short', { ns: 'read' })}
            </FBBtn>
            <FBBtn onClick={async () => {
              try {
                await fetch('/lotusnexus/api/v1/kb/' + doc.id + '/feedback', {
                  method: 'POST', credentials: 'include',
                  headers: {'Content-Type':'application/json'},
                  body: JSON.stringify({helpful: 0}),
                });
                showToast(t('read.feedback_recorded', { ns: 'read' }), 'success');
              } catch {
                showToast(t('read.feedback_submit_failed', { ns: 'read' }), 'error');
              }
            }}>👎 {t('read.feedback_not_helpful', { ns: 'read' })}</FBBtn>
            {doc.feedback_percent !== undefined && (
              <span style={{ fontSize: 11, color: 'var(--text3, #888)', marginLeft: 4 }}>{t('read.feedback_percent', { ns: 'read', percent: doc.feedback_percent })}</span>
            )}
          </FBGroup>
        </Footer>
      </Main>

      {related.length > 0 && (
        <RelatedSection>
          <RelatedTitle>{t('read.related', { ns: 'read' })}</RelatedTitle>
          {related.map((r: any) => (
            <RelatedItem key={r.id} onClick={() => window.location.href = `/lotusnexus/read/${r.id}`}>
              <div className="title">{r.title}</div>
              <div className="path">{r.path}</div>
            </RelatedItem>
          ))}
        </RelatedSection>
      )}

      {showShare && doc && (
        <ShareModal docId={doc.id} title={doc.title} onClose={() => setShowShare(false)} />
      )}

      {headings.length > 0 && (
        <TocSide>
          <TocTitle>{t('read.toc', { ns: 'read' })}</TocTitle>
          {headings.map((h, i) => (
            <TocItem key={i} $level={h.level} onClick={() => scrollToHeading(h.id)}>
              {h.text}
            </TocItem>
          ))}
        </TocSide>
      )}
    </Layout>
  );
};
