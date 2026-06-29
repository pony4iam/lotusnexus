/**


 */
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { Spinner } from 'lotus-ui';
import { apiGet } from '../lib/api';

const PURPLE = '#512FC9';

interface ProductLineStat {
  name: string;
  pct: number;
  docs: number;
}

interface TypeStat {
  type: string;
  pct: number;
}

interface RecentDoc {
  title: string;
  dir: string;
  updated_at: string;
  type: string;
}

interface PersonalStats {
  my_docs: number;
  my_edits: number;
  daily_streak: number;
  total_docs: number;
  product_lines: ProductLineStat[];
  type_distribution: TypeStat[];
  recent_docs: RecentDoc[];
}

const Wrap = styled.div``;

const PageTitle = styled.h2`font-size: 18px; color: ${({ theme }) => theme.textColors.primary}; margin: 0 0 4px;`;
const PageDesc = styled.p`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary}; margin: 0 0 20px;`;

const Grid = styled.div`
  display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; margin-bottom: 24px;
`;

const Card = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px; padding: 20px;
`;

const CardIcon = styled.div`font-size: 24px; margin-bottom: 8px;`;
const CardTitle = styled.div`font-size: 14px; font-weight: 600; color: ${({ theme }) => theme.textColors.primary}; margin-bottom: 2px;`;
const CardValue = styled.div`font-size: 28px; font-weight: 700; color: ${PURPLE}; margin-bottom: 2px;`;
const CardSub = styled.div`font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};`;

const SectionTitle = styled.h3`
  font-size: 15px; font-weight: 600; color: ${({ theme }) => theme.textColors.primary};
  margin: 0 0 12px; padding-bottom: 8px;
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
`;

const CoverageGrid = styled.div`
  display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px;
  margin-bottom: 24px;
`;

const CoverageCard = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px; padding: 16px;
`;

const CoverageHeader = styled.div`
  display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;
`;

const CoverageName = styled.div`
  font-size: 13px; font-weight: 600; color: ${({ theme }) => theme.textColors.primary};
`;

const CoveragePct = styled.div`
  font-size: 18px; font-weight: 700; color: ${PURPLE};
`;

const CoverageBar = styled.div<{ $pct: number }>`
  height: 6px; border-radius: 3px; background: ${({ theme }) => theme.bg.tertiary};
  position: relative; overflow: hidden;
  &::after {
    content: ''; position: absolute; left: 0; top: 0; height: 100%;
    width: ${({ $pct }) => $pct}%;
    background: ${PURPLE};
    border-radius: 3px;
    transition: width 0.5s ease;
  }
`;

const CoverageMeta = styled.div`
  display: flex; justify-content: space-between; margin-top: 6px;
  font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};
`;
const CoverageGoal = styled.span`
  font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};
`;

const TagBar = styled.div`display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 24px;`;

const TYPE_COLORS: Record<string, string> = {
  howto: PURPLE, troubleshoot: '#ef4444', reference: '#16a34a',
  config_template: '#eab308', integration_case: '#0ea5e9',
};

const Tag = styled.span<{ $pct: number; $color: string }>`
  display: flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 8px; font-size: 12px;
  background: ${({ $color }) => $color}18;
  color: ${({ $color }) => $color};
  &::after { content: '${({ $pct }) => $pct}%'; font-size: 11px; opacity: 0.7; }
`;

const ItemList = styled.div`display: flex; flex-direction: column; gap: 6px;`;

const Item = styled.div`
  display: flex; align-items: center; gap: 12px; padding: 10px 12px;
  border-radius: 8px; cursor: pointer;
  &:hover { background: ${({ theme }) => theme.bg.hover}; }
`;

const ItemDot = styled.span<{ $color: string }>`
  width: 4px; height: 32px; border-radius: 2px; background: ${({ $color }) => $color}; flex-shrink: 0;
`;

const ItemInfo = styled.div`flex: 1; min-width: 0;`;
const ItemTitle = styled.div`font-size: 13px; color: ${({ theme }) => theme.textColors.primary}; margin-bottom: 2px;`;
const ItemMeta = styled.div`font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};`;

const EmptyBox = styled.div`
  text-align: center; padding: 60px 20px; color: ${({ theme }) => theme.textColors.tertiary}; font-size: 13px;
`;

const PROD_COLORS: Record<string, string> = {
  sso: PURPLE, network: '#6366f1', infra: '#8b5cf6',
  kb: '#a855f7', agent: '#d946ef', bridge: '#ec4899',
};

export const MyKnowledgePage: React.FC = () => {
  const { t } = useTranslation();
  const [stats, setStats] = useState<PersonalStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet('/api/v1/kb/stats/personal')
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <Wrap style={{ textAlign: 'center', paddingTop: 40 }}><Spinner /></Wrap>;
  }

  const s = stats;
  const statCards = s ? [
    { icon: '📄', value: String(s.my_docs), titleKey: 'stat.docs_created', subKey: 'stat.docs_created_sub', subVars: { total: s.total_docs } },
    { icon: '✏️', value: String(s.my_edits), titleKey: 'stat.edits', subKey: 'stat.edits_sub' },
    { icon: '📊', value: s.product_lines.length + ' ' + t('product_lines_unit', { ns: 'my_knowledge' }), titleKey: 'stat.coverage', subKey: 'stat.coverage_sub' },
    { icon: '🔥', value: s.daily_streak + ' ' + t('days_unit', { ns: 'my_knowledge' }), titleKey: 'stat.active_days', subKey: 'stat.active_days_sub' },
  ] : [];

  return (
    <Wrap>
      <PageTitle>{t('page_title', { ns: 'my_knowledge' })}</PageTitle>
      <PageDesc>{t('page_desc', { ns: 'my_knowledge' })}</PageDesc>

      {/* STRIPPED */}
      <Grid>
        {statCards.map((c, i) => (
          <Card key={i}>
            <CardIcon>{c.icon}</CardIcon>
            <CardValue>{c.value}</CardValue>
            <CardTitle>{t(c.titleKey, { ns: 'my_knowledge' })}</CardTitle>
            <CardSub>{t(c.subKey, { ns: 'my_knowledge', ...(c.subVars || {}) })}</CardSub>
          </Card>
        ))}
      </Grid>

      {/* STRIPPED */}
      {s && s.product_lines.length > 0 && (
        <>
          <SectionTitle>{t('section.coverage', { ns: 'my_knowledge' })}</SectionTitle>
          <CoverageGrid>
            {s.product_lines.map(pl => (
              <CoverageCard key={pl.name}>
                <CoverageHeader>
                  <CoverageName>{pl.name}</CoverageName>
                  <CoveragePct>{pl.pct}%</CoveragePct>
                </CoverageHeader>
                <CoverageBar $pct={pl.pct} />
                <CoverageMeta>
                  <span>{pl.docs} {t('docs_unit', { ns: 'my_knowledge' })}</span>
                  <CoverageGoal>{pl.pct >= 80 ? t('coverage.sufficient', { ns: 'my_knowledge' }) : pl.pct >= 60 ? t('coverage.needs_supplement', { ns: 'my_knowledge' }) : t('coverage.gap', { ns: 'my_knowledge' })}</CoverageGoal>
                </CoverageMeta>
              </CoverageCard>
            ))}
          </CoverageGrid>
        </>
      )}

      {/* STRIPPED */}
      {s && s.type_distribution.length > 0 && (
        <>
          <SectionTitle>{t('section.type_distribution', { ns: 'my_knowledge' })}</SectionTitle>
          <TagBar>
            {s.type_distribution.map(td => (
              <Tag key={td.type} $color={TYPE_COLORS[td.type] || '#888'} $pct={td.pct}>
                {t('type.' + td.type, { ns: 'my_knowledge' }) || td.type}
              </Tag>
            ))}
          </TagBar>
        </>
      )}

      {/* STRIPPED */}
      {s && (
        <>
          <SectionTitle>{t('section.recent_updates', { ns: 'my_knowledge' })}</SectionTitle>
          {s.recent_docs.length === 0 ? (
            <EmptyBox>{t('empty.recent_docs', { ns: 'my_knowledge' })}</EmptyBox>
          ) : (
            <ItemList>
              {s.recent_docs.map((doc, i) => (
                <Item key={i}>
                  <ItemDot $color={TYPE_COLORS[doc.type] || '#888'} />
                  <ItemInfo>
                    <ItemTitle>{doc.title}</ItemTitle>
                    <ItemMeta>{doc.dir} · {doc.updated_at}</ItemMeta>
                  </ItemInfo>
                </Item>
              ))}
            </ItemList>
          )}
        </>
      )}

      {!s && (
        <EmptyBox>{t('error.load_failed', { ns: 'my_knowledge' })}</EmptyBox>
      )}
    </Wrap>
  );
};
