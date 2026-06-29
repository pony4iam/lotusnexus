/**


 */
import React, { useEffect, useState, useCallback } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { Spinner, showToast } from 'lotus-ui';
import { apiGet, apiPost } from '../lib/api';

const PURPLE = '#512FC9';

const Wrapper = styled.div``;

const PageTitle = styled.h2`font-size: 18px; color: ${({ theme }) => theme.textColors.primary}; margin: 0 0 4px;`;
const PageDesc = styled.p`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary}; margin: 0 0 16px;`;

const StatsRow = styled.div`
  display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; margin-bottom: 20px;
`;
const StatCard = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px; padding: 14px;
`;
const StatNum = styled.div`font-size: 22px; font-weight: 700; color: ${PURPLE}; margin-bottom: 2px;`;
const StatLabel = styled.div`font-size: 11px; color: ${({ theme }) => theme.textColors.secondary};`;

const Toolbar = styled.div`
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;
`;
const TabBar = styled.div`display: flex; gap: 0; border-bottom: 1px solid ${({ theme }) => theme.borders.primary};`;
const Tab = styled.button<{ $active: boolean }>`
  padding: 10px 16px; font-size: 13px; cursor: pointer; border: none; background: transparent;
  color: ${({ $active, theme }) => $active ? theme.textColors.primary : theme.textColors.tertiary};
  border-bottom: 2px solid ${({ $active }) => $active ? PURPLE : 'transparent'};
  font-weight: ${({ $active }) => $active ? 500 : 400};
  &:hover { color: ${({ theme }) => theme.textColors.primary}; }
`;
const NewBtn = styled.button`
  padding: 8px 16px; border-radius: 6px; font-size: 13px; cursor: pointer;
  background: ${PURPLE}; color: #fff; border: none; font-family: inherit; font-weight: 500;
  white-space: nowrap;
  &:hover { opacity: 0.9; }
`;

const Card = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px; padding: 14px 16px; margin-bottom: 8px;
  display: flex; gap: 12px; align-items: flex-start;
  cursor: pointer;
  &:hover { border-color: ${PURPLE}; }
`;
const CardBody = styled.div`flex: 1; min-width: 0;`;
const CardTitle = styled.div`font-size: 14px; font-weight: 500; color: ${({ theme }) => theme.textColors.primary}; margin-bottom: 4px;`;
const CardMeta = styled.div`font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary}; display: flex; gap: 8px; flex-wrap: wrap;`;

const StatusTag = styled.span<{ $status: string }>`
  display: inline-block; padding: 2px 8px; border-radius: 8px; font-size: 11px;
  background: ${({ $status }) =>
    $status === 'published' ? 'rgba(22,163,74,0.12)' :
    $status === 'for_review' ? 'rgba(234,179,8,0.12)' :
    $status === 'rejected' ? 'rgba(239,68,68,0.12)' : 'rgba(108,117,125,0.12)'};
  color: ${({ $status }) =>
    $status === 'published' ? '#16a34a' :
    $status === 'for_review' ? '#eab308' :
    $status === 'rejected' ? '#ef4444' : '#6c757d'};
`;

const CardActions = styled.div`display: flex; gap: 6px; flex-shrink: 0;`;
const ActBtn = styled.button`
  padding: 4px 10px; border-radius: 4px; font-size: 11px; cursor: pointer;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.tertiary};
  color: ${({ theme }) => theme.textColors.primary};
  font-family: inherit;
  &:hover { border-color: ${PURPLE}; }
`;
const PrimaryBtn = styled(ActBtn)`background: ${PURPLE}; color: #fff; border-color: ${PURPLE}; &:hover { opacity: 0.9; }`;

const EmptyBox = styled.div`
  text-align: center; padding: 60px 20px; color: ${({ theme }) => theme.textColors.tertiary}; font-size: 13px;
`;

// ── Modal ──

const Overlay = styled.div`
  position: fixed; inset: 0; z-index: 1000;
  background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center;
`;
const ModalBox = styled.div`
  background: ${({ theme }) => theme.bg.primary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 12px; width: 520px; max-width: 90vw; max-height: 80vh;
  display: flex; flex-direction: column;
`;
const ModalHeader = styled.div`
  padding: 16px 20px; font-size: 15px; font-weight: 600;
  color: ${({ theme }) => theme.textColors.primary};
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
  display: flex; justify-content: space-between; align-items: center;
`;
const ModalClose = styled.span`
  font-size: 18px; cursor: pointer; color: ${({ theme }) => theme.textColors.tertiary};
  &:hover { color: ${({ theme }) => theme.textColors.primary}; }
`;
const ModalBody = styled.div`padding: 20px; overflow-y: auto; flex: 1;`;
const ModalFooter = styled.div`
  padding: 14px 20px; border-top: 1px solid ${({ theme }) => theme.borders.primary};
  display: flex; gap: 8px; justify-content: flex-end;
`;
const FormLabel = styled.label`font-size: 12px; color: ${({ theme }) => theme.textColors.secondary}; display: block; margin-bottom: 4px;`;
const FormInput = styled.input`
  width: 100%; padding: 8px 12px; border-radius: 6px; font-size: 13px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.tertiary};
  color: ${({ theme }) => theme.textColors.primary};
  font-family: inherit; margin-bottom: 14px; box-sizing: border-box;
  &:focus { outline: none; border-color: ${PURPLE}; }
`;

const ReviewBanner = styled.div`
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 10px 14px; border-radius: 8px; margin-bottom: 16px;
  background: rgba(234,179,8,0.08); border: 1px solid rgba(234,179,8,0.2);
`;
const ReviewBadge = styled.span`
  padding: 2px 10px; border-radius: 8px; font-size: 11px; font-weight: 500;
  background: rgba(234,179,8,0.15); color: #eab308;
`;
const ReviewMeta = styled.span`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};`;
const ReviewTitle = styled.div`font-size: 20px; font-weight: 600; color: ${({ theme }) => theme.textColors.primary}; margin-bottom: 8px;`;
const ReviewMetaLine = styled.div`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary}; margin-bottom: 20px; display: flex; gap: 12px; flex-wrap: wrap;`;
const ReviewBody = styled.div`
  font-size: 14px; line-height: 1.7; color: ${({ theme }) => theme.textColors.primary};
  white-space: pre-wrap; background: ${({ theme }) => theme.bg.tertiary};
  padding: 16px; border-radius: 8px; min-height: 160px;
`;

const ReasonGrid = styled.div`display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;`;
const ReasonPill = styled.span<{ $selected: boolean }>`
  padding: 4px 12px; border-radius: 14px; font-size: 11px; cursor: pointer;
  border: 1px solid ${({ $selected }) => $selected ? PURPLE : ({ theme }) => theme.borders.primary};
  background: ${({ $selected }) => $selected ? 'rgba(81,47,201,0.12)' : 'transparent'};
  color: ${({ $selected }) => $selected ? PURPLE : ({ theme }) => theme.textColors.secondary};
`;
const ReasonTextarea = styled.textarea`
  width: 100%; min-height: 64px; padding: 8px 10px; border-radius: 6px; font-size: 13px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.tertiary};
  color: ${({ theme }) => theme.textColors.primary};
  font-family: inherit; box-sizing: border-box; resize: vertical;
  &:focus { outline: none; border-color: ${PURPLE}; }
`;

interface DraftItem {
  id: number;
  title: string;
  content?: string;
  status: string;
  source: string;
  target_dir: string;
  created_by: string;
  created_at: string | null;
  updated_at: string | null;
}

interface DraftStats {
  total: number;
  for_review: number;
  placeholder: number;
  rejected: number;
}

// ── Review Modal ──

const ReviewModal: React.FC<{ draft: DraftItem; onClose: () => void; onRefresh: () => void }> = ({ draft, onClose, onRefresh }) => {
  const { t } = useTranslation();
  const [showReject, setShowReject] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleApprove = async () => {
    setSubmitting(true);
    try {
      await fetch(`/lotusnexus/api/v1/admin/drafts/${draft.id}/review`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      showToast(t('draft.approve_success', { ns: 'draft' }));
      onRefresh(); onClose();
    } catch (e: any) { showToast(t('draft.review_failed', { ns: 'draft' }), 'error'); }
    finally { setSubmitting(false); }
  };

  const handleEditAndPublish = () => {
    window.open(`/lotusnexus/edit/${draft.id}`, '_blank');
    onClose();
  };

  if (showReject) {
    return <RejectModal draft={draft} onClose={onClose} onRefresh={onRefresh} onBack={() => setShowReject(false)} />;
  }

  return (
    <Overlay onClick={(e) => e.target === e.currentTarget && onClose()}>
      <ModalBox onClick={(e) => e.stopPropagation()} style={{ width: 680 }}>
        <ModalHeader>
          {t('draft.review_modal.title', { ns: 'draft', title: draft.title })}
          <ModalClose onClick={onClose}>×</ModalClose>
        </ModalHeader>
        <ModalBody>
          <ReviewBanner>
            <ReviewBadge>{t('draft.review_modal.badge', { ns: 'draft' })}</ReviewBadge>
            <ReviewMeta>{t('draft.review_modal.from', { ns: 'draft', source: draft.source })}</ReviewMeta>
            <ReviewMeta>📁 {draft.target_dir}</ReviewMeta>
          </ReviewBanner>
          <ReviewTitle>{draft.title}</ReviewTitle>
          <ReviewMetaLine>
            <span>✍️ {draft.source}</span>
            <span>{draft.created_at ? new Date(draft.created_at).toLocaleDateString('zh-CN') : '-'}</span>
          </ReviewMetaLine>
          <ReviewBody>{draft.content || t('draft.review_modal.no_content', { ns: 'draft' })}</ReviewBody>
        </ModalBody>
        <ModalFooter>
          <PrimaryBtn onClick={handleApprove} disabled={submitting}>{t('draft.review_modal.approve', { ns: 'draft' })}</PrimaryBtn>
          <ActBtn style={{ color: '#ef4444', borderColor: '#ef4444' }} onClick={() => setShowReject(true)}>{t('draft.review_modal.reject', { ns: 'draft' })}</ActBtn>
          <ActBtn onClick={handleEditAndPublish}>{t('draft.review_modal.edit_and_publish', { ns: 'draft' })}</ActBtn>
        </ModalFooter>
      </ModalBox>
    </Overlay>
  );
};

const RejectModal: React.FC<{ draft: DraftItem; onClose: () => void; onRefresh: () => void; onBack: () => void }> = ({ draft, onClose, onRefresh, onBack }) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');

  const rejectPresets = [
    t('draft.reject_preset.incomplete', { ns: 'draft' }),
    t('draft.reject_preset.format', { ns: 'draft' }),
    t('draft.reject_preset.outdated', { ns: 'draft' }),
    t('draft.reject_preset.duplicate', { ns: 'draft' }),
  ];

  const [submitting, setSubmitting] = useState(false);

  const handleReject = async () => {
    if (!reason.trim()) return;
    setSubmitting(true);
    try {
      await fetch(`/lotusnexus/api/v1/admin/drafts/${draft.id}/review`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', reason: reason.trim() }),
      });
      showToast(t('draft.reject_success', { ns: 'draft' }));
      onRefresh(); onClose();
    } catch (e: any) { showToast(t('draft.reject_failed', { ns: 'draft' }), 'error'); }
    finally { setSubmitting(false); }
  };

  return (
    <Overlay onClick={(e) => e.target === e.currentTarget && onClose()}>
      <ModalBox onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          {t('draft.reject_modal.title', { ns: 'draft' })}
          <ModalClose onClick={onClose}>×</ModalClose>
        </ModalHeader>
        <ModalBody>
          <div style={{ fontSize: 13, marginBottom: 12 }}>{t('draft.reject_modal.confirm_text', { ns: 'draft', title: draft.title })}</div>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>{t('draft.reject_modal.reason_label', { ns: 'draft' })}</div>
          <ReasonGrid>
            {rejectPresets.map(p => (
              <ReasonPill key={p} $selected={reason === p} onClick={() => setReason(reason === p ? '' : p)}>
                {p}
              </ReasonPill>
            ))}
          </ReasonGrid>
          <ReasonTextarea placeholder={t('draft.reject_modal.reason_placeholder', { ns: 'draft' })} value={reason} onChange={e => setReason(e.target.value)} />
        </ModalBody>
        <ModalFooter>
          <ActBtn onClick={onBack}>{t('draft.reject_modal.back', { ns: 'draft' })}</ActBtn>
          <PrimaryBtn onClick={handleReject} disabled={!reason.trim() || submitting}
            style={{ background: '#ef4444', borderColor: '#ef4444' }}>
            {submitting ? t('draft.reject_modal.submitting', { ns: 'draft' }) : t('draft.reject_modal.confirm_reject', { ns: 'draft' })}
          </PrimaryBtn>
        </ModalFooter>
      </ModalBox>
    </Overlay>
  );
};

// ── New Draft Modal ──

const NewDraftModal: React.FC<{ onClose: () => void; onRefresh: () => void }> = ({ onClose, onRefresh }) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [targetDir, setTargetDir] = useState('');
  const [source, setSource] = useState(t('draft.source.manual', { ns: 'draft' }));
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await fetch('/lotusnexus/api/v1/admin/drafts', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), path: targetDir.trim(), source }),
      });
      showToast(t('draft.create_success', { ns: 'draft' }));
      onRefresh(); onClose();
    } catch (e: any) { showToast(t('draft.create_failed', { ns: 'draft' }), 'error'); }
    finally { setSubmitting(false); }
  };

  return (
    <Overlay onClick={(e) => e.target === e.currentTarget && onClose()}>
      <ModalBox onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          {t('draft.new_modal.title', { ns: 'draft' })}
          <ModalClose onClick={onClose}>×</ModalClose>
        </ModalHeader>
        <ModalBody>
          <FormLabel>{t('draft.new_modal.title_label', { ns: 'draft' })}</FormLabel>
          <FormInput placeholder={t('draft.new_modal.title_placeholder', { ns: 'draft' })} value={title} onChange={e => setTitle(e.target.value)} />
          <FormLabel>{t('draft.new_modal.path_label', { ns: 'draft' })}</FormLabel>
          <FormInput placeholder={t('draft.new_modal.path_placeholder', { ns: 'draft' })} value={targetDir} onChange={e => setTargetDir(e.target.value)} />
          <FormLabel>{t('draft.new_modal.source_label', { ns: 'draft' })}</FormLabel>
          <select style={{ width:'100%', padding:'8px 12px', borderRadius:6, fontSize:13, border:'1px solid var(--border,#333)', background:'var(--bg3,#222)', color:'var(--text,#eee)', marginBottom:14, fontFamily:'inherit' }}
            value={source} onChange={e => setSource(e.target.value)}>
            <option>{t('draft.source.manual', { ns: 'draft' })}</option>
            <option>{t('draft.source.gap_auto', { ns: 'draft' })}</option>
            <option>{t('draft.source.agent_write', { ns: 'draft' })}</option>
          </select>
        </ModalBody>
        <ModalFooter>
          <ActBtn onClick={onClose}>{t('draft.new_modal.cancel', { ns: 'draft' })}</ActBtn>
          <PrimaryBtn onClick={handleCreate} disabled={!title.trim() || submitting}>
            {submitting ? t('draft.new_modal.creating', { ns: 'draft' }) : t('draft.new_modal.create', { ns: 'draft' })}
          </PrimaryBtn>
        </ModalFooter>
      </ModalBox>
    </Overlay>
  );
};

// ── Main Component ──

export const DraftPage: React.FC = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<string>('all');
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [stats, setStats] = useState<DraftStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [reviewDraft, setReviewDraft] = useState<DraftItem | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [d, s] = await Promise.all([
        apiGet('/api/v1/admin/drafts'),
        apiGet('/api/v1/admin/drafts/stats'),
      ]);
      setDrafts(d || []);
      setStats(s);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = tab === 'all' ? drafts : drafts.filter(d => d.status === tab);
  const s = stats;

  if (loading) return <Wrapper style={{ textAlign: 'center', paddingTop: 40 }}><Spinner /></Wrapper>;

  return (
    <Wrapper>
      <PageTitle>{t('draft.page_title', { ns: 'draft' })}</PageTitle>
      <PageDesc>{t('draft.page_desc', { ns: 'draft' })}</PageDesc>

      <StatsRow>
        <StatCard><StatNum>{s?.total || 0}</StatNum><StatLabel>{t('draft.stat.total', { ns: 'draft' })}</StatLabel></StatCard>
        <StatCard><StatNum>{s?.for_review || 0}</StatNum><StatLabel>{t('draft.stat.for_review', { ns: 'draft' })}</StatLabel></StatCard>
        <StatCard><StatNum>{s?.placeholder || 0}</StatNum><StatLabel>{t('draft.stat.placeholder', { ns: 'draft' })}</StatLabel></StatCard>
        <StatCard><StatNum>{s?.rejected || 0}</StatNum><StatLabel>{t('draft.stat.rejected', { ns: 'draft' })}</StatLabel></StatCard>
      </StatsRow>

      <Toolbar>
        <TabBar>
          <Tab $active={tab === 'all'} onClick={() => setTab('all')}>{t('draft.tab.all', { ns: 'draft', count: drafts.length })}</Tab>
          <Tab $active={tab === 'for_review'} onClick={() => setTab('for_review')}>{t('draft.tab.for_review', { ns: 'draft', count: stats?.for_review || 0 })}</Tab>
          <Tab $active={tab === 'placeholder'} onClick={() => setTab('placeholder')}>{t('draft.tab.placeholder', { ns: 'draft', count: stats?.placeholder || 0 })}</Tab>
          <Tab $active={tab === 'rejected'} onClick={() => setTab('rejected')}>{t('draft.tab.rejected', { ns: 'draft', count: stats?.rejected || 0 })}</Tab>
        </TabBar>
        <NewBtn onClick={() => setShowNewModal(true)}>{t('draft.new_draft', { ns: 'draft' })}</NewBtn>
      </Toolbar>

      {filtered.length === 0 ? (
        <EmptyBox>{t('draft.empty', { ns: 'draft' })}</EmptyBox>
      ) : filtered.map(draft => (
        <Card key={draft.id} onClick={() => setReviewDraft(draft)}>
          <CardBody>
            <CardTitle>{draft.title}</CardTitle>
            <CardMeta>
              <span>{draft.source}</span>
              <StatusTag $status={draft.status}>
                {t('draft.status.' + draft.status, { ns: 'draft' }) || draft.status}
              </StatusTag>
              <span>{draft.target_dir}</span>
              <span>{draft.created_at ? new Date(draft.created_at).toLocaleDateString('zh-CN') : '-'}</span>
            </CardMeta>
          </CardBody>
          <CardActions>
            {draft.status === 'for_review' && <PrimaryBtn onClick={(e) => { e.stopPropagation(); setReviewDraft(draft); }}>{t('draft.review', { ns: 'draft' })}</PrimaryBtn>}
          </CardActions>
        </Card>
      ))}

      {showNewModal && <NewDraftModal onClose={() => setShowNewModal(false)} onRefresh={loadData} />}
      {reviewDraft && <ReviewModal draft={reviewDraft} onClose={() => setReviewDraft(null)} onRefresh={loadData} />}
    </Wrapper>
  );
};
