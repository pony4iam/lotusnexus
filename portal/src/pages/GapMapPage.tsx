/**


 */
import React, { useEffect, useState, useCallback } from 'react';
import styled from 'styled-components';
import { Spinner } from 'lotus-ui';
import { useTranslation } from 'react-i18next';
import { apiGet } from '../lib/api';

const PURPLE = '#512FC9';

const Wrap = styled.div``;

const PageTitle = styled.h2`
  font-size: 18px; color: ${({ theme }) => theme.textColors.primary};
  margin: 0 0 4px;
`;
const PageDesc = styled.p`
  font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};
  margin: 0 0 20px;
`;

// STRIPPED

const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px; margin-bottom: 24px;
`;

const StatCard = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px; padding: 16px;
`;

const StatNum = styled.div`
  font-size: 28px; font-weight: 700;
  color: ${PURPLE}; margin-bottom: 2px;
`;

const StatLabel = styled.div`
  font-size: 12px; color: ${({ theme }) => theme.textColors.secondary};
`;

// STRIPPED

const BreadcrumbBar = styled.div`
  display: flex; align-items: center; gap: 6px; margin-bottom: 16px; font-size: 13px;
`;

const CrumbLink = styled.span`
  color: ${PURPLE}; cursor: pointer;
  &:hover { opacity: 0.8; }
`;

const CrumbSep = styled.span`
  color: ${({ theme }) => theme.textColors.tertiary};
`;

const CrumbCur = styled.span`
  color: ${({ theme }) => theme.textColors.primary}; font-weight: 500;
`;

// STRIPPED

const LevelTitle = styled.h3`
  font-size: 14px; font-weight: 600;
  color: ${({ theme }) => theme.textColors.primary};
  margin: 0 0 12px;
`;

// STRIPPED

const CardGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
`;

const Card = styled.div<{ $clickable: boolean }>`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px;
  padding: 16px;
  cursor: ${({ $clickable }) => ($clickable ? 'pointer' : 'default')};
  transition: border-color 150ms ease;
  &:hover {
    border-color: ${({ $clickable, theme }) => ($clickable ? PURPLE : theme.borders.primary)};
  }
`;

const CardHeader = styled.div`
  display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;
`;

const CardName = styled.div`
  font-size: 15px; font-weight: 600;
  color: ${({ theme }) => theme.textColors.primary};
`;

const CardBadge = styled.span`
  display: inline-block; padding: 2px 8px; border-radius: 10px;
  font-size: 11px; font-weight: 500;
  background: ${PURPLE}18; color: ${PURPLE};
`;

const CardStat = styled.div`
  font-size: 12px;
  color: ${({ theme }) => theme.textColors.tertiary};
  margin-bottom: 2px;
`;

const CardHint = styled.div`
  font-size: 11px; color: ${PURPLE}; margin-top: 8px; font-weight: 500;
`;

// STRIPPED

const Table = styled.table`
  width: 100%; border-collapse: collapse; font-size: 13px;
  th {
    text-align: left; padding: 10px 12px;
    color: ${({ theme }) => theme.textColors.secondary};
    border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
    font-weight: 500; white-space: nowrap;
    font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;
  }
  td {
    padding: 10px 12px;
    color: ${({ theme }) => theme.textColors.primary};
    border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
  }
  tr:hover td { background: ${({ theme }) => theme.bg.hover}; }
`;

const StatusBadge = styled.span<{ $status: string }>`
  display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 500;
  background: ${({ $status }) =>
    $status === '已补' ? 'rgba(22,163,74,0.12)' : $status === '处理中' ? 'rgba(234,179,8,0.12)' : 'rgba(108,117,125,0.12)'};
  color: ${({ $status }) =>
    $status === '已补' ? '#16a34a' : $status === '处理中' ? '#eab308' : '#6c757d'};
`;

const FreqBar = styled.div<{ $pct: number }>`
  height: 6px; background: ${({ theme }) => theme.bg.tertiary};
  border-radius: 3px; overflow: hidden; width: 80px;
  &::after {
    content: ''; display: block; height: 100%;
    width: ${({ $pct }) => $pct}%; background: ${PURPLE};
    border-radius: 3px;
  }
`;

const ActBtn = styled.button`
  padding: 4px 10px; border-radius: 4px; font-size: 11px; cursor: pointer;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.tertiary};
  color: ${({ theme }) => theme.textColors.primary};
  font-family: inherit;
  &:hover { border-color: ${PURPLE}; }
`;

const EmptyBox = styled.div`
  text-align: center; padding: 60px 20px;
  color: ${({ theme }) => theme.textColors.tertiary}; font-size: 13px;
`;

// STRIPPED

interface GapItem {
  query: string;
  freq: number;
  status: string;
  suggest: string;
}

interface CapabilityNode {
  name: string;
  total: number;
  pending: number;
  gaps: GapItem[];
}

interface ProductLineNode {
  name: string;
  total: number;
  pending: number;
  capabilities: CapabilityNode[];
}

interface GapsTreeResponse {
  tree: ProductLineNode[];
}

// STRIPPED

export const GapMapPage: React.FC = () => {
  const { t } = useTranslation('gap_map');
  const [data, setData] = useState<GapsTreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPL, setSelectedPL] = useState<string | null>(null);
  const [selectedCap, setSelectedCap] = useState<string | null>(null);

  useEffect(() => {
    apiGet('/api/v1/gaps/tree')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const selectedPlNode = data?.tree.find(p => p.name === selectedPL) || null;
  const selectedCapNode = selectedPlNode?.capabilities.find(c => c.name === selectedCap) || null;

  const totalGaps = data?.tree.reduce((s, p) => s + p.total, 0) || 0;
  const totalPending = data?.tree.reduce((s, p) => s + p.pending, 0) || 0;
  const totalWip = data?.tree.reduce((s, p) => s + (p.total - p.pending - p.capabilities.reduce((s2, c) => s2 + c.gaps.filter(g => g.status === '已补').length, 0)), 0) || 0;
  const totalDone = totalGaps - totalPending - totalWip;

  if (loading) {
    return <Wrap style={{ textAlign: 'center', paddingTop: 40 }}><Spinner /></Wrap>;
  }

  return (
    <Wrap>
      <PageTitle>{t('page.title')}</PageTitle>
      <PageDesc>
        {selectedPL && selectedCap
          ? t('page.desc.pl_cap', { pl: selectedPL, cap: selectedCap })
          : selectedPL
            ? t('page.desc.pl', { pl: selectedPL })
            : t('page.desc.drill')}
      </PageDesc>

      {/* STRIPPED */}
      <StatsRow>
        <StatCard><StatNum>{totalGaps}</StatNum><StatLabel>{t('stats.total')}</StatLabel></StatCard>
        <StatCard><StatNum>{totalPending}</StatNum><StatLabel>{t('stats.pending')}</StatLabel></StatCard>
        <StatCard><StatNum>{totalWip}</StatNum><StatLabel>{t('stats.wip')}</StatLabel></StatCard>
        <StatCard><StatNum>{totalDone}</StatNum><StatLabel>{t('stats.done')}</StatLabel></StatCard>
      </StatsRow>

      {/* STRIPPED */}
      {!selectedPL && (
        <>
          <LevelTitle>{t('level.pl')}</LevelTitle>
          {(data?.tree || []).length === 0 ? (
            <EmptyBox>{t('empty.no_data')}</EmptyBox>
          ) : (
            <CardGrid>
              {(data?.tree || []).map(pl => (
                <Card key={pl.name} $clickable onClick={() => setSelectedPL(pl.name)}>
                  <CardHeader>
                    <CardName>{pl.name}</CardName>
                    <CardBadge>{t('card.badge', { n: pl.total })}</CardBadge>
                  </CardHeader>
                  <CardStat>{t('card.cap_count', { n: pl.capabilities.length })}</CardStat>
                  <CardStat style={{ color: pl.pending > 0 ? '#eab308' : undefined }}>
                    {pl.pending > 0 ? t('card.pending', { n: pl.pending }) : t('card.all_done')}
                  </CardStat>
                  <CardHint>{t('card.hint_click')}</CardHint>
                </Card>
              ))}
            </CardGrid>
          )}
        </>
      )}

      {/* STRIPPED */}
      {selectedPL && !selectedCap && selectedPlNode && (
        <>
          <BreadcrumbBar>
            <CrumbLink onClick={() => { setSelectedPL(null); setSelectedCap(null); }}>{t('breadcrumb.all')}</CrumbLink>
            <CrumbSep>›</CrumbSep>
            <CrumbCur>{selectedPL}</CrumbCur>
          </BreadcrumbBar>
          <LevelTitle>{t('level.cap')}</LevelTitle>
          <CardGrid>
            {selectedPlNode.capabilities.map(cap => (
              <Card key={cap.name} $clickable onClick={() => setSelectedCap(cap.name)}>
                <CardHeader>
                  <CardName>{cap.name}</CardName>
                  <CardBadge>{t('card.badge', { n: cap.total })}</CardBadge>
                </CardHeader>
                <CardStat>{t('card.pending', { n: cap.pending })}</CardStat>
                <CardHint>{t('card.hint_view')}</CardHint>
              </Card>
            ))}
          </CardGrid>
        </>
      )}

      {/* STRIPPED */}
      {selectedPL && selectedCap && selectedCapNode && (
        <>
          <BreadcrumbBar>
            <CrumbLink onClick={() => { setSelectedPL(null); setSelectedCap(null); }}>{t('breadcrumb.all')}</CrumbLink>
            <CrumbSep>›</CrumbSep>
            <CrumbLink onClick={() => setSelectedCap(null)}>{selectedPL}</CrumbLink>
            <CrumbSep>›</CrumbSep>
            <CrumbCur>{selectedCap}</CrumbCur>
          </BreadcrumbBar>

          <Table>
            <thead>
              <tr>
                <th style={{ width: '50%' }}>{t('table.col_query')}</th>
                <th>{t('table.col_freq')}</th>
                <th>{t('table.col_status')}</th>
                <th style={{ width: 80 }}></th>
              </tr>
            </thead>
            <tbody>
              {selectedCapNode.gaps.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 40, color: '#888' }}>{t('empty.no_gaps')}</td></tr>
              ) : (
                selectedCapNode.gaps.map((gap, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{gap.query}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FreqBar $pct={Math.min(100, Math.round((gap.freq / 12) * 100))} />
                        <span style={{ fontSize: 11, color: '#888' }}>{gap.freq}</span>
                      </div>
                    </td>
                    <td><StatusBadge $status={gap.status}>{t('status.' + ({'未处理':'pending','处理中':'in_progress','已补':'done'})[gap.status], { defaultValue: gap.status })}</StatusBadge></td>
                    <td>
                      <ActBtn onClick={() => alert(gap.suggest ? t('suggest.create', { suggest: gap.suggest }) : t('suggest.none'))}>
                        {t('act.suggest')}
                      </ActBtn>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </>
      )}

      {!data && (
        <EmptyBox>{t('empty.error')}</EmptyBox>
      )}
    </Wrap>
  );
};
