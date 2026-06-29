/**


 */
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { Spinner } from 'lotus-ui';
import { useTranslation } from 'react-i18next';
import { apiGet } from '../lib/api';

const PURPLE = '#512FC9';

const Wrap = styled.div``;

const PageTitle = styled.h2`font-size: 18px; color: ${({ theme }) => theme.textColors.primary}; margin: 0 0 4px;`;
const PageDesc = styled.p`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary}; margin: 0 0 20px;`;

// STRIPPED

const TabBar = styled.div`
  display: flex; gap: 0; margin-bottom: 20px; border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
`;

const Tab = styled.button<{ $active: boolean }>`
  padding: 8px 18px; font-size: 13px; font-family: inherit; cursor: pointer;
  border: none; background: transparent;
  color: ${({ $active, theme }) => ($active ? PURPLE : theme.textColors.secondary)};
  border-bottom: 2px solid ${({ $active }) => ($active ? PURPLE : 'transparent')};
  font-weight: ${({ $active }) => ($active ? 600 : 400)};
  transition: border-color 150ms ease, color 150ms ease;
  &:hover { color: ${({ theme }) => theme.textColors.primary}; }
`;

// STRIPPED

const StatGrid = styled.div`
  display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px;
  margin-bottom: 24px;
`;

const StatCard = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px; padding: 16px;
`;

const StatValue = styled.div<{ $color?: string }>`
  font-size: 28px; font-weight: 700;
  color: ${({ $color }) => $color || PURPLE}; line-height: 1.1;
`;

const StatLabel = styled.div`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary}; margin-top: 4px;`;

// STRIPPED

const Table = styled.table`width: 100%; border-collapse: collapse; font-size: 13px;`;
const Th = styled.th`
  text-align: left; font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};
  padding: 8px 10px; border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
  font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px;
`;
const Td = styled.td`
  padding: 10px 10px; font-size: 13px; color: ${({ theme }) => theme.textColors.primary};
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
`;
const TdLink = styled(Td)`
  color: ${PURPLE}; cursor: pointer; font-weight: 500;
  &:hover { opacity: 0.8; }
`;

const QualityBar = styled.div<{ $pct: number; $color: string }>`
  height: 8px; border-radius: 4px; background: ${({ theme }) => theme.bg.tertiary};
  position: relative; overflow: hidden;
  &::after {
    content: ''; position: absolute; left: 0; top: 0; height: 100%;
    width: ${({ $pct }) => $pct}%; background: ${({ $color }) => $color};
    border-radius: 4px; transition: width 0.5s ease;
  }
`;

const ScoreBadge = styled.span<{ $v: number }>`
  font-weight: 600;
  color: ${({ $v }) => ($v >= 80 ? '#22c55e' : $v >= 60 ? '#eab308' : '#ef4444')};
`;

const EmptyBox = styled.div`
  text-align: center; padding: 60px 20px;
  color: ${({ theme }) => theme.textColors.tertiary}; font-size: 13px;
`;

// STRIPPED

const StaleTag = styled.span`
  display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px;
  background: rgba(239,68,68,0.12); color: '#ef4444'; font-weight: 500;
`;

// STRIPPED

interface ProductLineQuality {
  name: string; coverage: number; freshness: number;
  staleCount: number; docs: number; color: string;
}

interface OverviewData {
  total_docs: number; freshness_pct: number; stale_count: number;
  product_lines: ProductLineQuality[];
}

interface StaleDoc {
  id: number; title: string; path: string;
  updated_at: string | null; created_by: string;
}

interface FeedbackItem {
  id: number; title: string; path: string;
  positive_pct: number; total_feedback: number; updated_days_ago: number;
}

// STRIPPED

export const HeatmapPage: React.FC = () => {
  const { t } = useTranslation('heatmap');
  const [view, setView] = useState<'overview' | 'stale' | 'feedback'>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [staleDocs, setStaleDocs] = useState<StaleDoc[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiGet('/api/v1/quality/overview').then(setOverview).catch(() => {}),
      apiGet('/api/v1/quality/stale-docs').then(setStaleDocs).catch(() => {}),
      apiGet('/api/v1/quality/feedback').then(setFeedback).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <Wrap style={{ textAlign: 'center', paddingTop: 40 }}><Spinner /></Wrap>;

  return (
    <Wrap>
      <PageTitle>{t('page.title')}</PageTitle>
      <PageDesc>{t('page.desc')}</PageDesc>

      {/* STRIPPED */}
      {overview && (
        <StatGrid>
          <StatCard><StatValue>{overview.freshness_pct}%</StatValue><StatLabel>{t('stat.freshness')}</StatLabel></StatCard>
          <StatCard><StatValue $color="#22c55e">{Math.round((overview.product_lines.reduce((s,p) => s + (p.coverage > 50 ? 1 : 0), 0) / Math.max(overview.product_lines.length, 1)) * 100)}%</StatValue><StatLabel>{t('stat.coverage')}</StatLabel></StatCard>
          <StatCard><StatValue $color="#eab308">{overview.stale_count}</StatValue><StatLabel>{t('stat.stale')}</StatLabel></StatCard>
          <StatCard><StatValue $color="#22c55e">{overview.product_lines.length}</StatValue><StatLabel>{t('stat.pl_coverage')}</StatLabel></StatCard>
        </StatGrid>
      )}

      <TabBar>
        <Tab $active={view === 'overview'} onClick={() => setView('overview')}>{t('tab.overview')}</Tab>
        <Tab $active={view === 'stale'} onClick={() => setView('stale')}>{t('tab.stale', { n: staleDocs.length })}</Tab>
        <Tab $active={view === 'feedback'} onClick={() => setView('feedback')}>{t('tab.feedback', { n: feedback.length })}</Tab>
      </TabBar>

      {/* STRIPPED */}
      {view === 'overview' && overview && (
        <>
          <Table>
            <thead>
              <tr>
                <Th>{t('overview.col_pl')}</Th>
                <Th>{t('overview.col_docs')}</Th>
                <Th>{t('overview.col_coverage')}</Th>
                <Th>{t('overview.col_freshness')}</Th>
                <Th>{t('overview.col_stale')}</Th>
              </tr>
            </thead>
            <tbody>
              {overview.product_lines.map(p => (
                <tr key={p.name}>
                  <Td><strong>{p.name}</strong></Td>
                  <Td style={{ color: '#888' }}>{p.docs}</Td>
                  <Td>
                    <QualityBar $pct={p.coverage} $color={p.color} />
                    <span style={{ fontSize: 11, color: '#888', marginLeft: 6 }}>{p.coverage}%</span>
                  </Td>
                  <Td><ScoreBadge $v={p.freshness}>{p.freshness}%</ScoreBadge></Td>
                  <Td>
                    <span style={{ color: p.staleCount >= 3 ? '#ef4444' : p.staleCount > 0 ? '#eab308' : '#22c55e' }}>
                      {p.staleCount}
                    </span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {overview.product_lines.length === 0 && <EmptyBox>{t('overview.empty')}</EmptyBox>}
        </>
      )}

      {/* STRIPPED */}
      {view === 'stale' && (
        <>
          <Table>
            <thead>
              <tr>
                <Th>{t('stale.col_title')}</Th>
                <Th>{t('stale.col_path')}</Th>
                <Th>{t('stale.col_updated')}</Th>
              </tr>
            </thead>
            <tbody>
              {staleDocs.map(d => (
                <tr key={d.id}>
                  <TdLink onClick={() => window.open(`/lotusnexus/read/${d.id}`, '_blank')}>{d.title}</TdLink>
                  <Td style={{ color: '#888', fontSize: 12 }}>{d.path}</Td>
                  <Td style={{ color: '#888', fontSize: 12 }}>
                    {d.updated_at ? new Date(d.updated_at).toLocaleDateString('zh-CN') : '-'}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {staleDocs.length === 0 && <EmptyBox>{t('stale.empty')}</EmptyBox>}
        </>
      )}

      {/* STRIPPED */}
      {view === 'feedback' && (
        <>
          <Table>
            <thead>
              <tr>
                <Th>{t('feedback.col_title')}</Th>
                <Th>{t('feedback.col_positive')}</Th>
                <Th>{t('feedback.col_total')}</Th>
                <Th>{t('feedback.col_updated')}</Th>
              </tr>
            </thead>
            <tbody>
              {feedback.map(f => (
                <tr key={f.id}>
                  <TdLink onClick={() => window.open(`/lotusnexus/read/${f.id}`, '_blank')}>{f.title}</TdLink>
                  <Td><ScoreBadge $v={f.positive_pct}>{f.positive_pct}%</ScoreBadge></Td>
                  <Td style={{ color: '#888' }}>{f.total_feedback}</Td>
                  <Td style={{ color: '#888', fontSize: 12 }}>{t('feedback.days_ago', { n: f.updated_days_ago })}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {feedback.length === 0 && <EmptyBox>{t('feedback.empty')}</EmptyBox>}
        </>
      )}
    </Wrap>
  );
};
