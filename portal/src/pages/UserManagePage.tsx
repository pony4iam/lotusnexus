/**


 */
import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { Spinner, showToast } from 'lotus-ui';
import { apiGet, apiPost } from '../lib/api';

interface UserItem {
  id: number;
  login_name: string;
  display_name: string;
  group: string;
  is_active: boolean;
  created_at: string | null;
  last_login_at: string | null;
}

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

const ActionBar = styled.div`
  display: flex; justify-content: flex-end; margin-bottom: 16px;
`;

const CreateBtn = styled.button`
  padding: 7px 16px; font-size: 13px; border-radius: 8px;
  border: 1px solid ${PURPLE}; background: ${PURPLE}; color: #fff;
  cursor: pointer; font-family: inherit; font-weight: 500;
  &:hover { opacity: 0.9; }
`;

const Table = styled.table`
  width: 100%; border-collapse: collapse; font-size: 13px;
  th { text-align: left; padding: 10px 12px; color: ${({ theme }) => theme.textColors.secondary};
       border-bottom: 1px solid ${({ theme }) => theme.borders.primary}; font-weight: 500;
       white-space: nowrap; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
  td { padding: 10px 12px; color: ${({ theme }) => theme.textColors.primary};
       border-bottom: 1px solid ${({ theme }) => theme.borders.primary}; }
  tr:hover td { background: ${({ theme }) => theme.bg.hover}; }
`;

const RoleTag = styled.span<{ $role: string }>`
  display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 500;
  background: ${({ $role }) =>
    $role === 'admin' ? 'rgba(81,47,201,0.12)' : $role === 'pm' ? 'rgba(22,163,74,0.12)' : $role === 'deploy' ? 'rgba(59,130,246,0.12)' : $role === 'dev' ? 'rgba(234,179,8,0.12)' : 'rgba(108,117,125,0.12)'};
  color: ${({ $role }) =>
    $role === 'admin' ? '#7c4dff' : $role === 'pm' ? '#16a34a' : $role === 'deploy' ? '#3b82f6' : $role === 'dev' ? '#eab308' : '#6c757d'};
`;

const StatusDot = styled.span<{ $active: boolean }>`
  display: inline-block; width: 8px; height: 8px; border-radius: 50%;
  background: ${({ $active }) => ($active ? '#22c55e' : '#ef4444')};
  margin-right: 6px;
`;

const ActBtn = styled.button<{ $danger?: boolean }>`
  padding: 4px 10px; border-radius: 4px; font-size: 11px; cursor: pointer;
  border: 1px solid ${({ $danger }) => ($danger ? '#ef4444' : PURPLE)};
  background: ${({ $danger }) => ($danger ? 'rgba(239,68,68,0.08)' : 'rgba(81,47,201,0.08)')};
  color: ${({ $danger }) => ($danger ? '#ef4444' : PURPLE)};
  font-family: inherit; margin-right: 4px;
  &:hover { opacity: 0.8; }
`;

const SearchInput = styled.input`
  width: 240px; padding: 7px 12px; font-size: 13px; border-radius: 8px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.primary};
  color: ${({ theme }) => theme.textColors.primary};
  &:focus { outline: none; border-color: ${PURPLE}; }
`;

// STRIPPED

const Overlay = styled.div`
  position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 999;
  display: flex; align-items: center; justify-content: center;
`;

const Modal = styled.div`
  background: ${({ theme }) => theme.bg.primary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 12px; padding: 24px;
  width: 400px; max-width: 90vw;
`;

const ModalTitle = styled.h3`
  font-size: 16px; margin: 0 0 16px;
  color: ${({ theme }) => theme.textColors.primary};
`;

const Field = styled.div`margin-bottom: 12px;`;

const Label = styled.div`
  font-size: 12px; color: ${({ theme }) => theme.textColors.secondary};
  margin-bottom: 4px;
`;

const FieldInput = styled.input`
  width: 100%; padding: 8px 12px; font-size: 13px; border-radius: 8px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.primary};
  color: ${({ theme }) => theme.textColors.primary};
  &:focus { outline: none; border-color: ${PURPLE}; }
`;

const FieldSelect = styled.select`
  width: 100%; padding: 8px 12px; font-size: 13px; border-radius: 8px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.primary};
  color: ${({ theme }) => theme.textColors.primary};
  &:focus { outline: none; border-color: ${PURPLE}; }
`;

const ModalActions = styled.div`
  display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px;
`;

const ModalBtn = styled.button<{ $primary?: boolean; $danger?: boolean }>`
  padding: 8px 18px; font-size: 13px; border-radius: 8px;
  border: 1px solid ${({ $danger }) => ($danger ? '#ef4444' : PURPLE)};
  background: ${({ $primary, $danger }) => ($primary ? PURPLE : $danger ? 'rgba(239,68,68,0.08)' : 'transparent')};
  color: ${({ $primary, $danger }) => ($primary ? '#fff' : $danger ? '#ef4444' : PURPLE)};
  cursor: pointer; font-family: inherit; font-weight: 500;
  &:hover { opacity: 0.85; }
`;

// STRIPPED

export const UserManagePage: React.FC = () => {
  const { t } = useTranslation('user_manage');
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<'create' | 'edit' | 'reset' | null>(null);
  const [editUser, setEditUser] = useState<UserItem | null>(null);
  const [newLogin, setNewLogin] = useState('');
  const [newDisplay, setNewDisplay] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newGroup, setNewGroup] = useState('support');
  const [resetResult, setResetResult] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const data = await apiGet('/api/v1/admin/users');
      setUsers(data);
    } catch (e: any) {
      showToast(t('load_failed', { msg: e.message }), 'error');
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const filtered = search
    ? users.filter(u => u.login_name.includes(search) || u.display_name.includes(search))
    : users;

  // STRIPPED

  const openCreate = () => {
    setNewLogin(''); setNewDisplay(''); setNewPassword(''); setNewGroup('support');
    setModal('create');
  };

  const handleCreate = async () => {
    if (!newLogin.trim() || !newDisplay.trim() || !newPassword) {
      showToast(t('create.required_hint'), 'error'); return;
    }
    setSubmitting(true);
    try {
      await apiPost('/api/v1/admin/users', {
        login_name: newLogin.trim(), display_name: newDisplay.trim(),
        password: newPassword, group: newGroup,
      });
      showToast(t('create.success'));
      setModal(null);
      await loadUsers();
    } catch (e: any) {
      showToast(t('create.failed', { msg: e.message }), 'error');
    } finally { setSubmitting(false); }
  };

  // STRIPPED

  const openEdit = (u: UserItem) => {
    setEditUser(u);
    setNewDisplay(u.display_name);
    setNewGroup(u.group);
    setModal('edit');
  };

  const handleEdit = async () => {
    if (!editUser || !newDisplay.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/lotusnexus/api/v1/admin/users/${editUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ display_name: newDisplay.trim(), group: newGroup }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || t('edit.failed', { msg: '' }));
      showToast(t('edit.success'));
      setModal(null);
      await loadUsers();
    } catch (e: any) {
      showToast(t('edit.failed', { msg: e.message }), 'error');
    } finally { setSubmitting(false); }
  };

  // STRIPPED

  const handleToggleActive = async (u: UserItem) => {
    const action = u.is_active ? t('actions.disable') : t('actions.enable');
    if (!window.confirm(t('actions.confirm_toggle', { action, name: u.display_name }))) return;
    try {
      await fetch(`/lotusnexus/api/v1/admin/users/${u.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      showToast(t('actions.toggle_success', { action }));
      await loadUsers();
    } catch (e: any) {
      showToast(t('actions.toggle_failed', { action, msg: e.message }), 'error');
    }
  };

  // STRIPPED

  const openReset = (u: UserItem) => {
    setEditUser(u);
    setResetResult(null);
    setModal('reset');
  };

  const handleReset = async () => {
    if (!editUser) return;
    setSubmitting(true);
    try {
      const result = await apiPost(`/api/v1/admin/users/${editUser.id}/reset-password`);
      setResetResult(result.new_password);
    } catch (e: any) {
      showToast(t('modal.reset.submit') + ': ' + e.message, 'error');
    } finally { setSubmitting(false); }
  };

  if (loading) {
    return <Wrap style={{ textAlign: 'center', paddingTop: 40 }}><Spinner /></Wrap>;
  }

  return (
    <Wrap>
      <PageTitle>{t('page.title')}</PageTitle>
      <PageDesc>{t('page.desc')}</PageDesc>

      <ActionBar>
        <SearchInput
          placeholder={t('search.placeholder')}
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ marginRight: 'auto' }}
        />
        <CreateBtn onClick={openCreate}>{t('create.button')}</CreateBtn>
      </ActionBar>

      <Table>
        <thead>
          <tr>
            <th>{t('table.login_name')}</th>
            <th>{t('table.display_name')}</th>
            <th>{t('table.role')}</th>
            <th>{t('table.status')}</th>
            <th>{t('table.last_login')}</th>
            <th>{t('table.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(u => (
            <tr key={u.id}>
              <td>{u.login_name}</td>
              <td>{u.display_name}</td>
              <td><RoleTag $role={u.group}>{u.group}</RoleTag></td>
              <td><StatusDot $active={u.is_active} />{u.is_active ? t('table.status_active') : t('table.status_disabled')}</td>
              <td style={{ color: '#888', fontSize: 12 }}>
                {u.last_login_at ? new Date(u.last_login_at).toLocaleString('zh-CN') : '-'}
              </td>
              <td>
                <ActBtn onClick={() => openEdit(u)}>{t('actions.edit')}</ActBtn>
                <ActBtn onClick={() => openReset(u)}>{t('actions.reset_password')}</ActBtn>
                <ActBtn $danger onClick={() => handleToggleActive(u)}>
                  {u.is_active ? t('actions.disable') : t('actions.enable')}
                </ActBtn>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      {filtered.length === 0 && (
        <p style={{ textAlign: 'center', color: '#888', padding: '40px 0' }}>
          {search ? t('table.empty_search') : t('table.empty')}
        </p>
      )}

      {/* STRIPPED */}
      {modal === 'create' && (
        <Overlay onClick={() => setModal(null)}>
          <Modal onClick={e => e.stopPropagation()}>
            <ModalTitle>{t('modal.create.title')}</ModalTitle>
            <Field>
              <Label>{t('modal.create.field_login')}</Label>
              <FieldInput value={newLogin} onChange={e => setNewLogin(e.target.value)} placeholder={t('modal.create.placeholder_login')} />
            </Field>
            <Field>
              <Label>{t('modal.create.field_display')}</Label>
              <FieldInput value={newDisplay} onChange={e => setNewDisplay(e.target.value)} placeholder={t('modal.create.placeholder_display')} />
            </Field>
            <Field>
              <Label>{t('modal.create.field_password')}</Label>
              <FieldInput type="text" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder={t('modal.create.placeholder_password')} />
              <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{t('modal.create.password_hint')}</div>
            </Field>
            <Field>
              <Label>{t('modal.create.field_role')}</Label>
              <FieldSelect value={newGroup} onChange={e => setNewGroup(e.target.value)}>
                <option value="admin">admin</option>
                <option value="pm">pm</option>
                <option value="deploy">deploy</option>
                <option value="support">support</option>
                <option value="dev">dev</option>
              </FieldSelect>
            </Field>
            <ModalActions style={{ flexDirection: 'column', gap: 4 }}>
              {(!newLogin.trim() || !newDisplay.trim() || !newPassword) && (
                <div style={{ fontSize: 11, color: '#ef4444', textAlign: 'right' }}>
                  {!newLogin.trim() && t('modal.create.error_required_login')}
                  {!newDisplay.trim() && t('modal.create.error_required_display')}
                  {!newPassword && t('modal.create.error_required_password')}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <ModalBtn onClick={() => setModal(null)}>{t('modal.cancel')}</ModalBtn>
                <ModalBtn $primary onClick={handleCreate}
                  disabled={submitting || !newLogin.trim() || !newDisplay.trim() || !newPassword}>
                  {submitting ? t('modal.create.submitting') : t('modal.create.submit')}
                </ModalBtn>
              </div>
            </ModalActions>
          </Modal>
        </Overlay>
      )}

      {/* STRIPPED */}
      {modal === 'edit' && editUser && (
        <Overlay onClick={() => setModal(null)}>
          <Modal onClick={e => e.stopPropagation()}>
            <ModalTitle>{t('modal.edit.title', { login_name: editUser.login_name })}</ModalTitle>
            <Field>
              <Label>{t('modal.edit.field_display')}</Label>
              <FieldInput value={newDisplay} onChange={e => setNewDisplay(e.target.value)} />
            </Field>
            <Field>
              <Label>{t('modal.edit.field_role')}</Label>
              <FieldSelect value={newGroup} onChange={e => setNewGroup(e.target.value)}>
                <option value="admin">admin</option>
                <option value="pm">pm</option>
                <option value="deploy">deploy</option>
                <option value="support">support</option>
                <option value="dev">dev</option>
              </FieldSelect>
            </Field>
            <ModalActions style={{ flexDirection: 'column', gap: 4 }}>
              {!newDisplay.trim() && (
                <div style={{ fontSize: 11, color: '#ef4444', textAlign: 'right' }}>{t('modal.edit.error_required_display')}</div>
              )}
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <ModalBtn onClick={() => setModal(null)}>{t('modal.cancel')}</ModalBtn>
                <ModalBtn $primary onClick={handleEdit} disabled={submitting || !newDisplay.trim()}>
                  {submitting ? t('modal.edit.submitting') : t('modal.edit.submit')}
                </ModalBtn>
              </div>
            </ModalActions>
          </Modal>
        </Overlay>
      )}

      {/* STRIPPED */}
      {modal === 'reset' && editUser && (
        <Overlay onClick={() => setModal(null)}>
          <Modal onClick={e => e.stopPropagation()}>
            <ModalTitle>{t('modal.reset.title', { name: editUser.display_name })}</ModalTitle>
            {!resetResult ? (
              <>
                <p style={{ fontSize: 13, color: '#888', margin: '0 0 16px' }}>
                  {t('modal.reset.desc', { name: editUser.display_name })}
                </p>
                <ModalActions>
                  <ModalBtn onClick={() => setModal(null)}>{t('modal.cancel')}</ModalBtn>
                  <ModalBtn $primary onClick={handleReset} disabled={submitting}>
                    {submitting ? t('modal.reset.submitting') : t('modal.reset.submit')}
                  </ModalBtn>
                </ModalActions>
              </>
            ) : (
              <>
                <Field>
                  <Label>{t('modal.reset.result_label')}</Label>
                  <FieldInput type="text" value={resetResult} readOnly style={{ fontWeight: 700, fontSize: 15 }} />
                  <div style={{ fontSize: 11, color: '#eab308', marginTop: 4 }}>
                    {t('modal.reset.warning')}
                  </div>
                </Field>
                <ModalActions>
                  <ModalBtn $primary onClick={() => {
                    navigator.clipboard.writeText(resetResult);
                    showToast(t('modal.reset.copied'));
                  }}>{t('modal.reset.copy')}</ModalBtn>
                  <ModalBtn onClick={() => { setModal(null); setResetResult(null); }}>{t('modal.close')}</ModalBtn>
                </ModalActions>
              </>
            )}
          </Modal>
        </Overlay>
      )}
    </Wrap>
  );
};
