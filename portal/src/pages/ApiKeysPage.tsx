/**



 */

import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { Spinner, Button } from 'lotus-ui';
import { listApiKeys, createApiKey, revokeApiKey } from '../lib/api';
import type { ApiKeyItem, ApiKeyCreateResult } from '../lib/api';

const PURPLE = 'var(--accent, #512FC9)';
const PAGE_SIZE = 4;

// STRIPPED

const Wrapper = styled.div``;

const PageTitle = styled.h2`
  font-size: 18px; color: ${({ theme }) => theme.textColors.primary};
  margin: 0 0 4px;
`;

const PageDesc = styled.p`
  font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};
  margin: 0 0 20px;
`;

const Section = styled.section`margin-bottom: 24px;`;

const SectionTitle = styled.h3`
  font-size: 15px; color: ${({ theme }) => theme.textColors.primary};
  margin: 0 0 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
`;

// STRIPPED

const FilterBar = styled.div`display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap;`;

const FilterPill = styled.button<{ $active: boolean }>`
  padding: 5px 14px; font-size: 12px; border-radius: 20px;
  border: 1px solid ${({ $active }) => ($active ? PURPLE : 'var(--border, #555)')};
  background: ${({ $active }) => ($active ? 'rgba(81,47,201,0.12)' : 'var(--bg-tertiary, #222)')};
  color: ${({ $active }) => ($active ? PURPLE : 'var(--text-primary, #eee)')};
  cursor: pointer; font-family: inherit; font-weight: ${({ $active }) => ($active ? 500 : 400)};
  &:hover { border-color: ${PURPLE}; }
`;

// STRIPPED

/* STRIPPED */
const FormGrid = styled.div`
  display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; margin-bottom: 8px;
`;

const FormRow = styled.div`
  display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
  margin-bottom: 8px;
`;

const Label = styled.label`
  font-size: 12px; color: ${({ theme }) => theme.textColors.secondary};
  min-width: 60px;
`;

const StyledInput = styled.input`
  padding: 6px 10px; font-size: 13px; border-radius: 6px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.primary};
  color: ${({ theme }) => theme.textColors.primary};
  flex: 1; min-width: 80px;
  &:focus { outline: none; border-color: ${PURPLE}; }
`;

const StyledSelect = styled.select`
  padding: 6px 10px; font-size: 13px; border-radius: 6px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.primary};
  color: ${({ theme }) => theme.textColors.primary};
  &:focus { outline: none; border-color: ${PURPLE}; }
`;

const ActionRow = styled.div`
  display: flex; justify-content: flex-end; gap: 8px;
  margin: 12px 0;
`;

const CreateBtn = styled(Button)`
  padding: 6px 16px; font-size: 13px;
`;

// STRIPPED

const KeyCard = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 8px;
`;

const KeyLine = styled.div`
  display: flex; align-items: center; gap: 8px;
  margin-bottom: 4px; flex-wrap: wrap;
`;

const KeyLabel = styled.span`
  font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};
  min-width: 60px;
`;

const KeyValue = styled.span`
  font-size: 13px; color: ${({ theme }) => theme.textColors.primary};
  font-family: monospace;
`;

const StatusBadge = styled.span<{ $active: boolean }>`
  display: inline-block; padding: 2px 8px; border-radius: 4px;
  font-size: 11px; font-weight: 500;
  background: ${({ $active }) => ($active ? 'rgba(81,47,201,0.15)' : 'rgba(231,76,60,0.15)')};
  color: ${({ $active }) => ($active ? '#512FC9' : '#e74c3c')};
`;

const ScopeTag = styled.span`
  display: inline-block; padding: 1px 6px; border-radius: 3px;
  font-size: 10px; background: rgba(59,130,246,0.15); color: #3b82f6;
  margin-right: 4px;
`;

const RevokeBtn = styled.button<{ $disabled?: boolean }>`
  background: none; border: 1px solid #e74c3c; color: #e74c3c;
  padding: 3px 10px; border-radius: 4px; font-size: 11px; cursor: pointer;
  &:hover { background: rgba(231,76,60,0.1); }
  &:disabled { opacity: 0.3; cursor: not-allowed; }
`;

// STRIPPED

const KeyReveal = styled.div`
  background: rgba(39,174,96,0.1);
  border: 1px solid rgba(39,174,96,0.3);
  border-radius: 8px;
  padding: 16px;
  margin: 12px 0;
`;

const KeyRevealValue = styled.div`
  font-family: monospace; font-size: 14px; color: #27ae60;
  background: rgba(0,0,0,0.2); padding: 10px; border-radius: 6px;
  word-break: break-all; margin: 8px 0;
  user-select: all;
`;

const CopyHint = styled.div`
  font-size: 11px; color: #888; margin-top: 4px;
`;

// STRIPPED

const PaginationBar = styled.div`
  display: flex; align-items: center; justify-content: center; gap: 12px;
  padding: 12px 0;
`;

const PageBtn = styled.button<{ $disabled?: boolean }>`
  padding: 6px 14px; font-size: 12px; border-radius: 6px;
  border: 1px solid ${({ $disabled }) => ($disabled ? 'var(--border, #555)' : PURPLE)};
  background: ${({ $disabled }) => ($disabled ? 'transparent' : 'rgba(81,47,201,0.1)')};
  color: ${({ $disabled }) => ($disabled ? 'var(--text-tertiary, #888)' : PURPLE)};
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ $disabled }) => ($disabled ? 0.5 : 1)};
  font-family: inherit;
  &:hover:not(:disabled) { background: rgba(81,47,201,0.2); }
`;

const PageInfo = styled.span`
  font-size: 12px; color: ${({ theme }) => theme.textColors.secondary};
`;

const Toast = styled.div<{ $show: boolean; $error?: boolean }>`
  position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
  padding: 10px 24px; border-radius: 8px; font-size: 14px; z-index: 9999;
  background: ${({ $error }) => ($error ? '#e74c3c' : '#27ae60')};
  color: white; opacity: ${({ $show }) => ($show ? 1 : 0)};
  transition: opacity 0.3s; pointer-events: none;
`;

// STRIPPED

export const ApiKeysPage: React.FC = () => {
  const { t } = useTranslation('api_keys');
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);

  // STRIPPED
  const [showCreate, setShowCreate] = useState(false);
  const [newUserId, setNewUserId] = useState('');
  const [newType, setNewType] = useState('agent');
  const [newScope, setNewScope] = useState('kb:read,kb:write');
  const [newDesc, setNewDesc] = useState('');
  const [newExpiry, setNewExpiry] = useState(365);
  const [creating, setCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState<ApiKeyCreateResult | null>(null);

  // STRIPPED
  const [showBatchCreate, setShowBatchCreate] = useState(false);
  const [batchUsers, setBatchUsers] = useState('');

  // STRIPPED
  const [filter, setFilter] = useState<'all' | 'active' | 'revoked'>('all');
  const [page, setPage] = useState(1);

  const showToast = useCallback((msg: string, error?: boolean) => {
    setToast({ msg, error });
    setTimeout(() => setToast(null), 2500);
  }, []);

  const loadKeys = useCallback(async () => {
    try {
      const data = await listApiKeys();
      setKeys(data);
    } catch (e: any) {
      showToast(t('load_failed', { msg: e.message }), true);
    }
  }, [showToast, t]);

  useEffect(() => {
    setLoading(true);
    loadKeys().finally(() => setLoading(false));
  }, [loadKeys]);

  // STRIPPED

  const filteredKeys = keys.filter(k => {
    if (filter === 'active') return k.is_active;
    if (filter === 'revoked') return !k.is_active;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredKeys.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageKeys = filteredKeys.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleFilter = (f: 'all' | 'active' | 'revoked') => {
    setFilter(f);
    setPage(1);
  };

  // STRIPPED

  const handleCreate = async () => {
    if (!newUserId) { showToast(t('create.required_user_id'), true); return; }
    setCreating(true);
    try {
      const result = await createApiKey({
        user_id: newUserId,
        key_type: newType,
        scope: newScope.split(',').map(s => s.trim()).filter(Boolean),
        description: newDesc || undefined,
        expires_in_days: newExpiry,
      });
      setCreatedKey(result);
      setNewUserId('');
      setNewScope('kb:read,kb:write');
      setNewDesc('');
      showToast(t('create.success'));
      await loadKeys();
    } catch (e: any) {
      showToast(t('create.failed', { msg: e.message }), true);
    } finally {
      setCreating(false);
    }
  };

  const handleBatchCreate = async () => {
    const users = batchUsers.split('\n').map(s => s.trim()).filter(Boolean);
    if (users.length === 0) { showToast(t('batch.required_users'), true); return; }
    setCreating(true);
    let success = 0;
    for (const userId of users) {
      try {
        await createApiKey({
          user_id: userId,
          key_type: 'agent',
          scope: ['kb:read', 'kb:write'],
          description: t('batch.desc'),
        });
        success++;
      } catch (e: any) {
        showToast(t('create.failed', { msg: `${userId}: ${e.message}` }), true);
      }
    }
    setCreating(false);
    setBatchUsers('');
    showToast(t('batch.result', { success, total: users.length }));
    await loadKeys();
  };

  const handleRevoke = async (keyId: number) => {
    if (!window.confirm(t('revoke.confirm'))) return;
    try {
      await revokeApiKey(keyId);
      showToast(t('revoke.success'));
      await loadKeys();
    } catch (e: any) {
      showToast(t('revoke.failed', { msg: e.message }), true);
    }
  };

  const formatDate = (d: string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return <Wrapper style={{ textAlign: 'center', paddingTop: 40 }}><Spinner /></Wrapper>;
  }

  return (
    <Wrapper>
      <PageTitle>{t('page.title')}</PageTitle>
      <PageDesc>{t('page.desc')}</PageDesc>

      {/* STRIPPED */}
      <ActionRow style={{ marginTop: 0 }}>
        <CreateBtn onClick={() => { setShowCreate(!showCreate); setShowBatchCreate(false); setCreatedKey(null); }}>
          {showCreate ? t('create.cancel') : t('create.button')}
        </CreateBtn>
        <CreateBtn onClick={() => { setShowBatchCreate(!showBatchCreate); setShowCreate(false); setCreatedKey(null); }}>
          {showBatchCreate ? t('batch.cancel') : t('batch.button')}
        </CreateBtn>
      </ActionRow>

      {/* STRIPPED */}
      {showCreate && (
        <Section>
          <SectionTitle>{t('create.form.title')}</SectionTitle>
          <FormGrid>
            <div>
              <Label>{t('create.form.user_id')}</Label>
              <StyledInput value={newUserId} onChange={e => setNewUserId(e.target.value)} placeholder="user-id" />
            </div>
            <div>
              <Label>{t('create.form.type')}</Label>
              <StyledSelect value={newType} onChange={e => setNewType(e.target.value)} style={{ width: '100%' }}>
                <option value="personal">personal</option>
                <option value="agent">agent</option>
                <option value="integration">integration</option>
              </StyledSelect>
            </div>
            <div>
              <Label>{t('create.form.scope')}</Label>
              <StyledInput value={newScope} onChange={e => setNewScope(e.target.value)} placeholder="kb:read,kb:write" />
            </div>
            <div>
              <Label>{t('create.form.expiry')}</Label>
              <StyledInput type="number" value={newExpiry} onChange={e => setNewExpiry(parseInt(e.target.value) || 365)} style={{ width: '100%' }} />
            </div>
          </FormGrid>
          <FormRow>
            <Label>{t('create.form.desc')}</Label>
            <StyledInput value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder={t('create.form.desc_placeholder')} />
          </FormRow>
          <ActionRow>
            <CreateBtn onClick={handleCreate} disabled={creating}>
              {creating ? t('create.submitting') : t('create.submit')}
            </CreateBtn>
          </ActionRow>

          {createdKey && (
            <KeyReveal>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>{t('create.reveal_warning')}</div>
              <KeyRevealValue>{createdKey.key}</KeyRevealValue>
              <CopyHint>{t('create.reveal_hint')}</CopyHint>
            </KeyReveal>
          )}
        </Section>
      )}

      {/* STRIPPED */}
      {showBatchCreate && (
        <Section>
          <SectionTitle>{t('batch.title')}</SectionTitle>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>
            {t('batch.hint')}
          </div>
          <StyledInput
            as="textarea"
            value={batchUsers}
            onChange={e => setBatchUsers(e.target.value)}
            placeholder={t('batch.placeholder')}
            style={{ width: '100%', minHeight: 80, resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }}
          />
          <ActionRow>
            <CreateBtn onClick={handleBatchCreate} disabled={creating}>
              {creating ? t('batch.submitting') : t('batch.submit')}
            </CreateBtn>
          </ActionRow>
        </Section>
      )}

      {/* STRIPPED */}
      <Section>
        <SectionTitle>{t('list.title', { count: filteredKeys.length })}</SectionTitle>
        <FilterBar>
          <FilterPill $active={filter === 'all'} onClick={() => handleFilter('all')}>{t('filter.all')}</FilterPill>
          <FilterPill $active={filter === 'active'} onClick={() => handleFilter('active')}>{t('filter.active')}</FilterPill>
          <FilterPill $active={filter === 'revoked'} onClick={() => handleFilter('revoked')}>{t('filter.revoked')}</FilterPill>
        </FilterBar>

        {pageKeys.length === 0 ? (
          <div style={{ fontSize: 13, color: '#888', padding: 16 }}>{t('list.empty')}</div>
        ) : (
          pageKeys.map(key => (
            <KeyCard key={key.id}>
              <KeyLine>
                <KeyLabel>{t('key.label_prefix')}</KeyLabel>
                <KeyValue>{key.key_prefix}</KeyValue>
                <StatusBadge $active={key.is_active}>
                  {key.is_active ? t('key.status_active') : t('key.status_revoked')}
                </StatusBadge>
                <KeyLabel style={{ marginLeft: 16 }}>{t('key.label_user')}</KeyLabel>
                <KeyValue>{key.user_id}</KeyValue>
                <KeyLabel style={{ marginLeft: 16 }}>{t('key.label_type')}</KeyLabel>
                <KeyValue>{key.key_type}</KeyValue>
              </KeyLine>
              <KeyLine>
                <KeyLabel>{t('key.label_scope')}</KeyLabel>
                <span>
                  {key.scope.map(s => <ScopeTag key={s}>{s}</ScopeTag>)}
                </span>
              </KeyLine>
              <KeyLine>
                <KeyLabel>{t('key.label_desc')}</KeyLabel>
                <KeyValue>{key.description || '-'}</KeyValue>
              </KeyLine>
              <KeyLine>
                <KeyLabel>{t('key.label_created_at')}</KeyLabel>
                <KeyValue>{formatDate(key.created_at)}</KeyValue>
                <KeyLabel style={{ marginLeft: 16 }}>{t('key.label_expires_at')}</KeyLabel>
                <KeyValue>{formatDate(key.expires_at)}</KeyValue>
                <KeyLabel style={{ marginLeft: 16 }}>{t('key.label_last_used_at')}</KeyLabel>
                <KeyValue>{formatDate(key.last_used_at)}</KeyValue>
              </KeyLine>
              {key.is_active && (
                <KeyLine style={{ marginTop: 8, justifyContent: 'flex-end' }}>
                  <RevokeBtn onClick={() => handleRevoke(key.id)}>{t('key.revoke_button')}</RevokeBtn>
                </KeyLine>
              )}
            </KeyCard>
          ))
        )}

        {/* STRIPPED */}
        {totalPages > 1 && (
          <PaginationBar>
            <PageBtn $disabled={safePage <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
              {t('pagination.prev')}
            </PageBtn>
            <PageInfo>{t('pagination.info', { page: safePage, total: totalPages })}</PageInfo>
            <PageBtn $disabled={safePage >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
              {t('pagination.next')}
            </PageBtn>
          </PaginationBar>
        )}
      </Section>

      <Toast $show={!!toast} $error={toast?.error}>{toast?.msg || ''}</Toast>
    </Wrapper>
  );
};
