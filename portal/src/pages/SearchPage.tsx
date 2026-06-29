/**


 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import styled, { keyframes } from 'styled-components';
import { Input, EmptyState, showToast } from 'lotus-ui';
import { useTranslation } from 'react-i18next';
import { apiPost, resolveAuthorName } from '../lib/api';
import { ShareModal } from '../components/ShareModal';

const pulse = keyframes`
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.7; }
`;

const Wrap = styled.div`padding: 24px;
  @media (max-width: 768px) { padding: 16px 12px; }
`;

const Header = styled.div`
  max-width: 700px; margin: 0 auto; width: 100%; margin-bottom: 12px;
`;

const Swrap = styled.div`
  position: relative;
  .icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'}; }
`;

const SearchInput = styled.input<{ $focused?: boolean }>`
  width: 100%; padding: 10px 14px 10px 38px; box-sizing: border-box;
  background: ${({ theme }) => (theme as any).bg?.elevated || '#1a1a2e'};
  border: 1px solid ${({ theme, $focused }) => $focused ? ((theme as any).borders?.focus || '#512FC9') : ((theme as any).borders?.primary || '#2a2a3e')};
  border-radius: 8px;
  color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'};
  font-size: 15px; outline: none;
  &:focus { border-color: ${({ theme }) => (theme as any).borders?.focus || '#512FC9'}; box-shadow: 0 0 0 3px rgba(81,47,201,0.25); }
`;

const Results = styled.div`max-width: 700px; margin: 0 auto; width: 100%; position: relative;`;

const Meta = styled.div`
  font-size: 12px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
  margin-bottom: 12px;
`;

/* ═══ Skeleton Card ═══ */
const SkeletonCard = styled.div`
  background: ${({ theme }) => (theme as any).bg?.surface || '#1a1a2e'};
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  border-radius: 8px; padding: 16px; margin-bottom: 10px;
`;
const SkeletonLine = styled.div<{ $w?: string }>`
  height: 12px; border-radius: 4px; margin-bottom: 8px;
  background: ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  animation: ${pulse} 1.5s ease-in-out infinite;
  width: ${({ $w }) => $w || '60%'};
`;

const Card = styled.div<{ $active?: boolean }>`
  background: ${({ theme }) => (theme as any).bg?.surface || '#1a1a2e'};
  border: 1px solid ${({ $active, theme }) => $active ? ((theme as any).colors?.purple || '#512FC9') : ((theme as any).borders?.primary || '#2a2a3e')};
  border-radius: 8px;
  padding: 16px; margin-bottom: 10px;
  cursor: pointer; transition: border-color 150ms ease;
  &:hover { border-color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
`;

const Title = styled.div`
  font-size: 15px; font-weight: 500; margin-bottom: 6px;
  color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'};
`;

const Snippet = styled.div`
  font-size: 13px; line-height: 1.6; margin-bottom: 8px;
  color: ${({ theme }) => (theme as any).textColors?.secondary || '#aaa'};
  em { color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; font-style: normal; }
`;

const Credit = styled.div`
  font-size: 11px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 8px;
  color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'};
`;

const Tag = styled.span`
  font-size: 10px; padding: 1px 6px; border-radius: 8px;
  background: ${({ theme }) => (theme as any).bg?.tag || 'rgba(81,47,201,0.12)'};
  color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'};
`;

const Actions = styled.div`
  display: flex; gap: 8px; align-items: center; padding-top: 8px;
  border-top: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
`;

const ActBtn = styled.span`
  font-size: 11px; padding: 4px 8px; border-radius: 4px;
  cursor: pointer; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#888'};
  border: 1px solid transparent; transition: all 150ms ease;
  &:hover { background: ${({ theme }) => (theme as any).bg?.hover || '#252538'}; color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'}; }
`;

const FBGroup = styled.div`
  display: flex; gap: 4px; margin-left: auto;
`;

const FBBtn = styled.button<{ $active?: boolean }>`
  font-size: 12px; padding: 2px 8px; border-radius: 4px;
  border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
  background: ${p => p.$active ? ((p.theme as any).colors?.purple || '#512FC9') : 'transparent'};
  color: ${p => p.$active ? '#fff' : ((p.theme as any).textColors?.tertiary || '#888')};
  cursor: pointer; transition: all 150ms ease;
  &:hover { border-color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
`;

const EmptyWrap = styled.div`
  text-align: center; padding: 64px 24px;
  .icon-wrap {
    width: 72px; height: 72px; margin: 0 auto 16px;
    border: 2px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
    border-radius: 16px; display: flex; align-items: center; justify-content: center;
    font-size: 28px;
  }
  .msg { font-size: 15px; color: ${({ theme }) => (theme as any).textColors?.primary || '#e0e0e0'}; margin-bottom: 16px; }
  .hint { font-size: 12px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#666'}; }
  .guide-section { margin-top: 20px; }
  .guide-label { font-size: 13px; font-weight: 600; color: ${({ theme }) => (theme as any).textColors?.secondary || '#aaa'}; margin-bottom: 8px; }
  .guide-tags { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
  .guide-tag {
    display: inline-block; padding: 4px 12px; border-radius: 16px;
    background: ${({ theme }) => (theme as any).bg?.elevated || '#1e1e3a'};
    border: 1px solid ${({ theme }) => (theme as any).borders?.primary || '#2a2a3e'};
    color: ${({ theme }) => (theme as any).textColors?.primary || '#512FC9'};
    font-size: 13px; cursor: pointer; transition: all 0.15s;
    &:hover { background: rgba(81,47,201,0.15); border-color: #512FC9; }
  }
  .guide-hint { font-size: 12px; color: ${({ theme }) => (theme as any).textColors?.tertiary || '#888'}; margin-top: 4px; }
`;

/* STRIPPED */
const FilterBar = styled.div`
  display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px;
  @media (max-width: 640px) { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 4px; }
`;
const FilterPill = styled.span<{ $active: boolean }>`
  padding: 4px 12px; border-radius: 14px; font-size: 11px; cursor: pointer;
  border: 1px solid ${({ $active, theme }) => $active ? ((theme as any).colors?.purple || '#512FC9') : ((theme as any).borders?.primary || '#2a2a3e')};
  background: ${({ $active }) => $active ? 'rgba(81,47,201,0.12)' : 'transparent'};
  color: ${({ $active, theme }) => $active ? ((theme as any).colors?.purple || '#512FC9') : ((theme as any).textColors?.secondary || '#aaa')};
  transition: all 150ms ease;
  &:hover { border-color: ${({ theme }) => (theme as any).colors?.purple || '#512FC9'}; }
`;

/* ═══ 200ms Debounce Hook ═══ */
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [suggestions, setSuggestions] = useState<any>(null);
  const [quota, setQuota] = useState<{remaining:number;max_requests:number}|null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [likedDocs, setLikedDocs] = useState<Set<string>>(new Set());
  const [activeIdx, setActiveIdx] = useState(-1);
  const [shareDoc, setShareDoc] = useState<any>(null);
  const [focused, setFocused] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('all');  /* M1 */
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const FILTER_TYPES = [
    t('search.filter_all', { ns: 'search' }),
    t('search.filter_reference', { ns: 'search' }),
    t('search.filter_howto', { ns: 'search' }),
    t('search.filter_troubleshoot', { ns: 'search' }),
    t('search.filter_config_template', { ns: 'search' }),
    t('search.filter_integration_case', { ns: 'search' }),
  ];

  const debouncedQuery = useDebounce(query, 200);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setTotal(0);
      setSearched(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    setActiveIdx(-1);
    setSuggestions(null);
    try {
      const res = await apiPost('/api/v1/kb/search', { query: q.trim(), limit: 20 });
      setResults(res.results || res.hits || []);
      setTotal(res.total || 0);
      setSuggestions(res.suggestions || null);
      // STRIPPED
      try {
        const qr = await fetch('/api/v1/me/quota', { credentials: 'include' });
        if (qr.ok) setQuota(await qr.json());
      } catch {}
    } catch {
      setResults([]);
      setTotal(0);
    }
    setLoading(false);
  }, []);

  // STRIPPED
  useEffect(() => {
    if (debouncedQuery !== (searchParams.get('q') || '')) {
      doSearch(debouncedQuery);
    }
  }, [debouncedQuery, doSearch, searchParams]);

  // STRIPPED
  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setQuery(q);
      doSearch(q);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFeedback = async (docId: number, type: 'like' | 'dislike') => {
    setLikedDocs(prev => new Set(prev).add(`${docId}-${type}`));
    try {
      const res = await fetch('/lotusnexus/api/v1/kb/' + docId + '/feedback', {
        method: 'POST', credentials: 'include',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({helpful: type === 'like' ? 1 : 0}),
      });
      if (res.status === 402) {
        showToast(t('search.feedback_enterprise', { ns: 'search' }), 'error');
        return;
      }
      if (!res.ok) throw new Error(res.statusText);
      showToast(type === 'like' ? t('search.feedback_recorded', { ns: 'search' }) : t('search.feedback_recorded_short', { ns: 'search' }), 'success');
    } catch {
      showToast(t('search.feedback_failed', { ns: 'search' }), 'error');
      setLikedDocs(prev => { const next = new Set(prev); next.delete(`${docId}-${type}`); return next; });
    }
  };

  // STRIPPED
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && activeIdx >= 0 && results[activeIdx]) {
      navigate(`/read/${results[activeIdx].id}`);
    } else if (e.key === 'Escape') {
      if (inputRef.current) {
        inputRef.current.blur();
        setFocused(false);
      }
    }
  };

  // STRIPPED
  useEffect(() => {
    if (activeIdx >= 0 && resultsRef.current) {
      const cards = resultsRef.current.querySelectorAll('[data-result-idx]');
      const el = cards[activeIdx] as HTMLElement;
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeIdx]);

  const handleShare = (doc: any) => {
    setShareDoc({ docId: doc.id, title: doc.title });
  };

  return (
    <Wrap>
      <Header>
        <Swrap>
          <span className="icon">🔍</span>
          <SearchInput
            ref={inputRef}
            $focused={focused}
            placeholder={t('search.input_placeholder', { ns: 'search' })}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoFocus
          />
        </Swrap>
      </Header>

      <Results ref={resultsRef} aria-live="polite" aria-atomic="true">
        {/* STRIPPED */}
        {searched && (
          <FilterBar>
            {FILTER_TYPES.map(t => (
              <FilterPill key={t} $active={typeFilter === t} onClick={() => setTypeFilter(typeFilter === t ? 'all' : t)}>
                {t}
              </FilterPill>
            ))}
          </FilterBar>
        )}

        {searched && !loading && (
          <Meta>{total > 0 ? t('search.hits', { ns: 'search', count: total }) : t('search.no_results', { ns: 'search' })}</Meta>
        )}

        {/* STRIPPED */}
        {loading && Array.from({ length: 3 }).map((_, i) => (
          <SkeletonCard key={i}>
            <SkeletonLine $w="45%" />
            <SkeletonLine $w="90%" />
            <SkeletonLine $w="75%" />
            <div style={{ height: 8 }} />
            <SkeletonLine $w="30%" />
          </SkeletonCard>
        ))}

        {!loading && results.map((doc: any, idx: number) => (
          <Card
            key={doc.id}
            $active={activeIdx === idx}
            data-result-idx={idx}
            onClick={() => navigate(`/read/${doc.id}`)}
            onMouseEnter={() => setActiveIdx(idx)}
          >
            <Title>{doc.title}</Title>
            <Snippet dangerouslySetInnerHTML={{ __html: doc.snippet || (doc.content || '').slice(0, 200) }} />
            <Credit>
              <span>{resolveAuthorName(doc.created_by)}</span>
              {doc.role && <><span>·</span><span>{doc.role}</span></>}
              <span>·</span>
              <span>{doc.updated_at ? new Date(doc.updated_at).toLocaleDateString('zh-CN') : ''}</span>
              {(doc.used !== undefined || doc.usage_count !== undefined) && <><span>·</span><span>{t('read.times_used', { ns: 'read', count: doc.used ?? doc.usage_count })}</span></>}
              {doc.knowledge_type && <Tag>{doc.knowledge_type}</Tag>}
              {doc.level !== undefined && <Tag>L{doc.level}</Tag>}
            </Credit>
            <Actions onClick={e => e.stopPropagation()}>
              {/* STRIPPED */}
              <ActBtn onClick={() => handleShare(doc)}>
                🔗 {t('search.share', { ns: 'search' })}
              </ActBtn>
              <ActBtn onClick={() => navigate(`/edit/${doc.id}`)}>
                ✏️ {t('search.view.edit', { ns: 'search' })}
              </ActBtn>
              <FBGroup>
                <FBBtn
                  $active={likedDocs.has(`${doc.id}-like`)}
                  onClick={() => handleFeedback(doc.id, 'like')}
                >
                  👍
                </FBBtn>
                <FBBtn
                  $active={likedDocs.has(`${doc.id}-dislike`)}
                  onClick={() => handleFeedback(doc.id, 'dislike')}
                >
                  👎
                </FBBtn>
              </FBGroup>
            </Actions>
          </Card>
        ))}

        {searched && !loading && results.length === 0 && (
          <EmptyWrap>
            <div className="icon-wrap">🔍</div>
            <div className="msg">{t('search.no_results_for', { ns: 'search', query })}</div>

            {suggestions?.alternatives?.length > 0 && (
              <div className="guide-section">
                <div className="guide-label">{t('search.try', { ns: 'search' })}</div>
                <div className="guide-tags">
                  {suggestions.alternatives.map((alt: string, i: number) => (
                    <span key={i} className="guide-tag" onClick={() => { setQuery(alt); doSearch(alt); }}>
                      {alt}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {suggestions?.paths?.length > 0 && (
              <div className="guide-section">
                <div className="guide-label">{t('search.browse_categories', { ns: 'search' })}</div>
                <div className="guide-tags">
                  {suggestions.paths.map((p: string, i: number) => (
                    <span key={i} className="guide-tag" onClick={() => navigate(`/browse?path=${p}`)}>
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="guide-section">
              <div className="guide-label">{t('search.not_found_what_you_want', { ns: 'search' })}</div>
              <div className="guide-hint">{t('search.tell_us', { ns: 'search' })}</div>
            </div>
          </EmptyWrap>
        )}
      </Results>

      {quota && (
        <Meta style={{textAlign:'center',marginTop:8,fontSize:11}}>
          {t('search.quota_today', { ns: 'search', used: quota.max_requests - quota.remaining, max: quota.max_requests })}
        </Meta>
      )}

      {shareDoc && (
        <ShareModal
          docId={shareDoc.docId}
          title={shareDoc.title}
          onClose={() => setShareDoc(null)}
        />
      )}
    </Wrap>
  );
};
