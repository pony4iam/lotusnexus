/**


 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import { Spinner } from 'lotus-ui';
import { apiGet } from '../lib/api';

const Wrap = styled.div`
  max-width: 560px; margin: 0 auto; padding: 40px 24px;
  text-align: center;
`;

const Logo = styled.div`
  font-size: 20px; font-weight: 600;
  color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'};
  margin-bottom: 4px;
`;

const Tagline = styled.div`
  font-size: 14px; color: ${({ theme }) => (theme as any).textColors?.tertiary || 'var(--text3)'};
  margin-bottom: 24px;
`;

const SearchWrap = styled.div`
  position: relative; margin: 0 auto 20px;
`;

const SearchInput = styled.input`
  width: 100%; padding: 14px 16px 14px 42px;
  background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'};
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  border-radius: 8px;
  color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'};
  font-size: 14px; outline: none; box-sizing: border-box;
  &:focus { border-color: ${({ theme }) => (theme as any).borders?.focus || '#512FC9'}; box-shadow: 0 0 0 3px rgba(81,47,201,0.25); }
`;

const SearchIcon = styled.span`
  position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
  font-size: 14px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
`;

const Kbd = styled.span`
  position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
  font-size: 10px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
  padding: 2px 6px; border-radius: 4px;
  background: ${({ theme }) => (theme as any).bg?.hover || '#1a1a2e'};
  font-family: monospace;
`;

const HotTags = styled.div`
  display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; margin-bottom: 20px;
  min-height: 30px;
`;

const HotTag = styled.button`
  font-size: 12px; padding: 4px 10px; border-radius: 12px;
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  color: ${({ theme }) => (theme as any).textColors?.tertiary || '#888'};
  cursor: pointer; transition: all 150ms ease; font-family: inherit; background: none;
  &:hover { border-color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
`;

const RecentSection = styled.div`text-align: center;`;

const RecentLabel = styled.div`
  font-size: 10px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
  margin-bottom: 6px;
`;

const RecentItems = styled.div`
  display: flex; flex-direction: column; gap: 4px;
`;

const RecentItem = styled.button`
  font-size: 12px; color: ${({ theme }) => (theme as any).textColors?.secondary || '#aaa'};
  cursor: pointer; transition: color 150ms ease; font-family: inherit; background: none; border: none; text-align: inherit; padding: 0;
  &:hover { color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
  .t { color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'}; font-size: 11px; }
`;

const EmptyText = styled.div`
  font-size: 12px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
  padding: 10px 0;
`;

interface ChangeItem {
  id: number;
  doc_id: number;
  title: string;
  path: string;
  updated_at?: string;
  created_at: string;
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return i18n.t('time.minutes_ago', { ns: 'common', n: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return i18n.t('time.hours_ago', { ns: 'common', n: hours });
  const days = Math.floor(hours / 24);
  if (days < 30) return i18n.t('time.days_ago', { ns: 'common', n: days });
  return i18n.t('time.months_ago', { ns: 'common', n: Math.floor(days / 30) });
}

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [changes, setChanges] = useState<ChangeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet('/api/v1/kb/changes')
      .then((data: any) => {
        const list: ChangeItem[] = (data?.changes || []).filter((c: any) => c.title);
        setChanges(list);
      })
      .catch(() => {
        setChanges([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (q?: string) => {
    const term = q || query;
    if (!term.trim()) return;
    navigate(`/search?q=${encodeURIComponent(term.trim())}`);
  };

  const handleHotSearch = (title: string) => {
    navigate(`/search?q=${encodeURIComponent(title)}`);
  };

  // STRIPPED
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('homeSearchInput')?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const hotTags = changes.slice(0, 4);
  const recentDocs = changes.slice(4, 10);

  return (
    <Wrap>
      <Logo>LotusNexus</Logo>
      <Tagline>{t('welcome.tagline', { ns: 'home' })}</Tagline>

      <SearchWrap>
        <SearchIcon>🔍</SearchIcon>
        <SearchInput
          id="homeSearchInput"
          placeholder={t('search.placeholder', { ns: 'common' })}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          autoFocus
        />
        <Kbd>⌘K</Kbd>
      </SearchWrap>

      {loading ? (
        <EmptyText>{t('loading', { ns: 'common' })}</EmptyText>
      ) : (
        <>
          <HotTags>
            {hotTags.length > 0 ? (
              hotTags.map((doc, i) => (
                <HotTag key={i} onClick={() => handleHotSearch(doc.title)}>
                  {doc.title.length > 18 ? doc.title.slice(0, 18) + '…' : doc.title}
                </HotTag>
              ))
            ) : (
              <EmptyText>{t('empty_recent', { ns: 'home' })}</EmptyText>
            )}
          </HotTags>

          {recentDocs.length > 0 && (
            <RecentSection>
              <RecentLabel>{t('recent.title', { ns: 'home' })}</RecentLabel>
              <RecentItems>
                {recentDocs.map((doc, i) => (
                  <RecentItem key={i} onClick={() => handleHotSearch(doc.title)}>
                    {doc.title.length > 30 ? doc.title.slice(0, 30) + '…' : doc.title}
                    {' '}<span className="t">{timeAgo(doc.updated_at || doc.created_at)}</span>
                  </RecentItem>
                ))}
              </RecentItems>
            </RecentSection>
          )}
        </>
      )}
    </Wrap>
  );
};
