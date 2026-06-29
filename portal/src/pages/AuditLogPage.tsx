/**


 */

import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { Spinner } from 'lotus-ui';
import { fetchAuditLogs } from '../lib/api';
import type { AuditLogItem } from '../lib/api';

// STRIPPED

const Wrapper = styled.div``;

const PageTitle = styled.h2`
  font-size: 18px; color: ${({ theme }) => theme.textColors.primary};
  margin: 0 0 4px;
`;

const PageDesc = styled.p`
  font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};
  margin: 0 0 16px;
`;

const FilterBar = styled.div`
  display: flex; gap: 8px; align-items: center; margin-bottom: 16px; flex-wrap: wrap;
`;

const CategoryBar = styled.div`
  display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px;
`;
const CatPill = styled.span<{ $active: boolean }>`
  padding: 4px 12px; border-radius: 14px; font-size: 12px; cursor: pointer;
  background: ${({ $active, theme }) => $active ? '#512FC9' : theme.bg?.tertiary || '#1e1e3a'};
  color: ${({ $active, theme }) => $active ? '#fff' : theme.textColors?.secondary || '#aaa'};
  border: 1px solid ${({ $active, theme }) => $active ? '#512FC9' : theme.borders?.primary || '#2a2a3e'};
  transition: all 0.15s;
  &:hover { background: ${({ $active }) => $active ? '#512FC9' : 'rgba(81,47,201,0.15)'}; }
`;

const FilterSelect = styled.select`
  padding: 6px 10px; font-size: 12px; border-radius: 6px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.tertiary};
  color: ${({ theme }) => theme.textColors.primary};
  font-family: inherit;
  &:focus { outline: none; border-color: #512FC9; }
`;

const Meta = styled.div`
  font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};
  margin-bottom: 12px;
`;

const Table = styled.table`
  width: 100%; border-collapse: collapse;
  font-size: 12px;
  th {
    text-align: left; padding: 8px 10px;
    color: ${({ theme }) => theme.textColors.secondary};
    border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
    font-weight: 500; white-space: nowrap;
  }
  td {
    padding: 8px 10px;
    color: ${({ theme }) => theme.textColors.primary};
    border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
    vertical-align: top;
  }
  tr:hover td { background: ${({ theme }) => theme.bg.hover}; }
`;

const OpTag = styled.span<{ $type: string }>`
  display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 11px;
  background: ${({ $type, theme }) =>
    $type.includes('read') ? 'rgba(81,47,201,0.12)' :
    $type.includes('write') || $type.includes('create') ? 'rgba(22,163,74,0.12)' :
    $type.includes('delete') || $type.includes('revoke') ? 'rgba(239,68,68,0.12)' :
    $type.includes('search') ? 'rgba(234,179,8,0.12)' : 'rgba(81,47,201,0.08)'};
  color: ${({ $type, theme }) =>
    $type.includes('read') ? '#7c4dff' :
    $type.includes('write') || $type.includes('create') ? '#16a34a' :
    $type.includes('delete') || $type.includes('revoke') ? '#ef4444' :
    $type.includes('search') ? '#eab308' : theme.textColors.secondary};
`;

const StatusBadge = styled.span<{ $success: boolean }>`
  display: inline-block; width: 8px; height: 8px; border-radius: 50%;
  background: ${({ $success }) => $success ? '#16a34a' : '#ef4444'};
`;

const Time = styled.span`font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary}; white-space: nowrap;`;

const DetailBox = styled.div`
  font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};
  max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
`;

const Pagination = styled.div`
  display: flex; gap: 8px; align-items: center; justify-content: center; margin-top: 16px;
`;

const PageBtn = styled.button<{ $disabled?: boolean }>`
  padding: 6px 14px; border-radius: 6px; font-size: 12px; cursor: ${({ $disabled }) => $disabled ? 'default' : 'pointer'};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.tertiary};
  color: ${({ $disabled, theme }) => $disabled ? theme.textColors.tertiary : theme.textColors.primary};
  opacity: ${({ $disabled }) => $disabled ? 0.5 : 1};
  font-family: inherit;
  &:hover:not(:disabled) { border-color: #512FC9; }
`;

const InfoRow = styled.div`
  display: flex; gap: 4px; flex-wrap: wrap; align-items: center;
`;

// STRIPPED
function buildOpLabels(t: (k: string) => string): Record<string, string> {
  return {
    'document.read': t('op.read'),
    'document.write': t('op.write'),
    'document.create': t('op.create'),
    'document.update': t('op.update'),
    'document.delete': t('op.delete'),
    'document.search': t('op.search'),
    'document.share': t('op.share'),
    'document.share_revoke': t('op.share_revoke'),
    'document.share_access': t('op.share_access'),
    'auth.login': t('op.login'),
    'auth.logout': t('op.logout'),
    'auth.key.create': t('op.key_create'),
    'auth.key.revoke': t('op.key_revoke'),
    'admin.config': t('op.config_update'),
  };
}

const OP_OPTIONS = [
  '', 'document.read', 'document.search', 'document.create',
  'document.write', 'document.update', 'document.delete',
  'document.share', 'document.share_revoke', 'document.share_access',
  'auth.login', 'auth.logout', 'auth.key.create', 'auth.key.revoke', 'admin.config',
];

function formatOp(op: string): string {
  return op; // overridden inside component via closure
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function buildCategories(t: (k: string) => string): Record<string, string[]> {
  return {
    [t('category.all')]: [],
    [t('category.search')]: ['document.search'],
    [t('category.read')]: ['document.read'],
    [t('category.write')]: ['document.create', 'document.update', 'document.delete', 'document.write'],
    [t('category.share')]: ['document.share', 'document.share_access', 'document.share_revoke'],
    [t('category.auth')]: ['auth.login', 'auth.logout'],
  };
}

export const AuditLogPage: React.FC = () => {
  const { t } = useTranslation('audit_log');
  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState<number | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorStack, setCursorStack] = useState<number[]>([]);
  const [filterOp, setFilterOp] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [expandedDetail, setExpandedDetail] = useState<number | null>(null);

  const opLabels = buildOpLabels(t);
  const categories = buildCategories(t);

  const fmtOp = useCallback((op: string): string => {
    return opLabels[op] || op;
  }, [opLabels]);

  const load = useCallback(async (cursorVal?: number) => {
    setLoading(true);
    try {
      const categoryKeys = Object.keys(categories);
      const catEntry = categoryKeys.find(k => k === filterCategory);
      const ops = catEntry ? categories[catEntry] : [];
      const effectiveOp = ops.length === 1 ? ops[0] : (filterOp || undefined);
      const res = await fetchAuditLogs({
        operation: effectiveOp,
        limit: 30,
        cursor: cursorVal,
      });
      setItems(res.items);
      setNextCursor(res.next_cursor);
      if (res.total !== undefined) setTotal(res.total);
      setCursor(cursorVal ?? null);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filterCategory, filterOp, categories]);

  useEffect(() => { load(); }, [load]);

  const handleNext = () => {
    if (nextCursor) {
      setCursorStack(prev => cursor !== null ? [...prev, cursor] : prev);
      load(Number(nextCursor));
    }
  };

  const handlePrev = () => {
    const prev = cursorStack.pop();
    setCursorStack([...cursorStack]);
    if (prev !== undefined) {
      load(prev);
    }
  };

  const categoryKeys = Object.keys(categories);
  const defaultCategory = categoryKeys[0] || '';
  const effectiveCategory = filterCategory || defaultCategory;

  return (
    <Wrapper>
      <PageTitle>{t('page.title')}</PageTitle>
      <PageDesc>{t('page.desc')}</PageDesc>

      <CategoryBar>
        {categoryKeys.map(cat => (
          <CatPill key={cat} $active={effectiveCategory === cat} onClick={() => setFilterCategory(cat === defaultCategory ? '' : cat)}>
            {cat}
          </CatPill>
        ))}
      </CategoryBar>

      <FilterBar>
        <FilterSelect value={filterOp} onChange={e => { setFilterOp(e.target.value); }}>
          <option value="">{t('filter.all_ops')}</option>
          {OP_OPTIONS.filter(Boolean).map(op => (
            <option key={op} value={op}>{fmtOp(op)}</option>
          ))}
        </FilterSelect>
        <Meta>{total > 0 ? t('pagination.total', { count: total }) : ''}</Meta>
      </FilterBar>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}><Spinner /></div>
      ) : items.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-tertiary)', fontSize: 13 }}>{t('empty')}</div>
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>{t('table.time')}</th>
                <th>{t('table.operation')}</th>
                <th>{t('table.user')}</th>
                <th>{t('table.target')}</th>
                <th>{t('table.source')}</th>
                <th>{t('table.status')}</th>
                <th>{t('table.detail')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td><Time>{formatTime(item.created_at)}</Time></td>
                  <td><OpTag $type={item.operation}>{fmtOp(item.operation)}</OpTag></td>
                  <td>
                    <InfoRow>
                      <span>{item.user_id}</span>
                      {item.agent_id && <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>@{item.agent_id}</span>}
                    </InfoRow>
                  </td>
                  <td>
                    {item.target_type
                      ? `${item.target_type}:${item.target_id}`
                      : '-'}
                  </td>
                  <td>
                    {item.channel ? (
                      <span style={{
                        fontSize: 11, padding: '2px 6px', borderRadius: 4,
                        background: item.channel === 'mcp' ? 'rgba(81,47,201,0.1)' :
                                   item.channel === 'portal' ? 'rgba(22,163,74,0.1)' :
                                   item.channel === 'share' ? 'rgba(234,179,8,0.1)' :
                                   'rgba(128,128,128,0.1)',
                        color: item.channel === 'mcp' ? '#7c4dff' :
                               item.channel === 'portal' ? '#16a34a' :
                               item.channel === 'share' ? '#eab308' :
                               '#888',
                      }}>
                        {item.channel === 'mcp' ? t('channel.mcp') :
                         item.channel === 'portal' ? t('channel.portal') :
                         item.channel === 'share' ? t('channel.share') :
                         item.channel === 'api_key' ? t('channel.api') : item.channel}
                      </span>
                    ) : '-'}
                  </td>
                  <td><StatusBadge $success={item.success} title={item.success ? t('status.success') : t('status.fail')} /></td>
                  <td>
                    {item.details ? (
                      <DetailBox
                        title={expandedDetail === item.id ? undefined : t('detail.click_to_expand')}
                        onClick={() => setExpandedDetail(expandedDetail === item.id ? null : item.id)}
                        style={{ cursor: 'pointer', maxWidth: expandedDetail === item.id ? 400 : 200, whiteSpace: expandedDetail === item.id ? 'normal' : 'nowrap' }}
                      >
                        {expandedDetail === item.id ? JSON.stringify(item.details, null, 1) : JSON.stringify(item.details).slice(0, 60) + '…'}
                      </DetailBox>
                    ) : item.error_message ? (
                      <span style={{ color: '#ef4444', fontSize: 11 }}>{item.error_message}</span>
                    ) : (
                      <span style={{ color: 'var(--text-tertiary)' }}>-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          <Pagination>
            <PageBtn $disabled={cursorStack.length === 0} onClick={handlePrev}>{t('pagination.prev')}</PageBtn>
            <PageBtn $disabled={!nextCursor} onClick={handleNext}>{t('pagination.next')}</PageBtn>
            <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
              {total > 0 ? t('pagination.total', { count: total }) : ''}
            </span>
          </Pagination>
        </>
      )}
    </Wrapper>
  );
};
