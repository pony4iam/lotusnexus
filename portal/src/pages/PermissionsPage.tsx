/**


 */
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import styled from 'styled-components';
import { Spinner, Button } from 'lotus-ui';
import { useTranslation } from 'react-i18next';
import { fetchPermissionTree, addTuples, deleteTuples, checkPermission, initOpenFga } from '../lib/api';
import type { PermissionTree, TupleRequest } from '../lib/api';

const PURPLE = '#512FC9';

// STRIPPED

const Wrapper = styled.div``;

const PageTitle = styled.h2`font-size: 18px; color: ${({ theme }) => theme.textColors.primary}; margin: 0 0 4px;`;
const PageDesc = styled.p`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary}; margin: 0 0 20px;`;

// STRIPPED

const TabBar = styled.div`
  display: flex; gap: 0; margin-bottom: 20px;
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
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

const Section = styled.section`margin-bottom: 28px;`;
const SectionTitle = styled.h3`
  font-size: 15px; color: ${({ theme }) => theme.textColors.primary};
  margin: 0 0 12px; padding-bottom: 6px;
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
`;

// STRIPPED

const TreeWrap = styled.div``;
const TreeNode = styled.div<{ $depth: number }>`margin-left: ${({ $depth }) => $depth * 20}px; margin-bottom: 2px;`;
const NodeHeader = styled.div<{ $clickable: boolean }>`
  display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-radius: 6px;
  cursor: ${({ $clickable }) => ($clickable ? 'pointer' : 'default')};
  font-size: 13px; color: ${({ theme }) => theme.textColors.primary};
  transition: background 100ms ease; &:hover { background: ${({ theme }) => theme.bg.hover}; }
`;
const ExpandArrow = styled.span<{ $expanded: boolean }>`
  display: inline-flex; align-items: center; justify-content: center;
  width: 18px; height: 18px; flex-shrink: 0; font-size: 10px;
  color: ${({ theme }) => theme.textColors.tertiary};
  transform: rotate(${({ $expanded }) => ($expanded ? '90deg' : '0deg')});
  transition: transform 150ms ease;
`;
const NodeIcon = styled.span`font-size: 14px; flex-shrink: 0;`;
const NodeLabel = styled.span`flex: 1; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`;
const NodeCount = styled.span`
  font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};
  background: ${({ theme }) => theme.bg.tertiary}; padding: 1px 6px; border-radius: 8px;
`;
const ChildrenWrap = styled.div<{ $open: boolean }>`
  overflow: hidden;
  max-height: ${({ $open }) => ($open ? '2000px' : '0')};
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  transition: max-height 250ms ease, opacity 200ms ease;
`;
const LeafRelation = styled.div`
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  padding: 6px 10px 6px 0; margin-left: 20px;
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
  &:last-child { border-bottom: none; }
`;
const RelLabel = styled.span`
  font-size: 12px; font-weight: 500; min-width: 60px;
  color: ${({ theme }) => theme.textColors.secondary};
`;
const GroupChip = styled.span`
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 8px; border-radius: 6px; font-size: 11px;
  background: rgba(81,47,201,0.08); border: 1px solid rgba(81,47,201,0.2);
  color: #7C4DFF; cursor: pointer;
  transition: border-color 150ms ease;
  &:hover { border-color: ${PURPLE}; background: rgba(81,47,201,0.15); }
`;

// STRIPPED

const PlCard = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px; padding: 14px; margin-bottom: 12px;
`;
const PlName = styled.div`
  font-size: 14px; font-weight: 600; color: ${({ theme }) => theme.textColors.primary}; margin-bottom: 10px;
`;
const RelList = styled.div`display: flex; flex-wrap: wrap; gap: 6px;`;
const RelTag = styled.div`
  display: flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 6px; font-size: 12px;
  background: ${({ theme }) => theme.bg.primary}; border: 1px solid ${({ theme }) => theme.borders.primary};
  cursor: pointer; transition: border-color 150ms ease;
  &:hover { border-color: ${PURPLE}; }
`;
const RelName = styled.span`color: ${PURPLE}; font-weight: 500;`;
const GroupTag = styled.span`color: ${({ theme }) => theme.textColors.secondary}; &::before { content: ' '; }`;

// STRIPPED

const UserCardGrid = styled.div`
  display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px;
`;
const UserCard = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 10px; padding: 14px;
`;
const UserCardName = styled.div`
  font-size: 14px; font-weight: 600; color: ${PURPLE}; margin-bottom: 8px;
  display: flex; align-items: center; gap: 6px;
`;
const UserRelRow = styled.div`
  display: flex; align-items: center; gap: 6px; margin-bottom: 4px; font-size: 12px;
`;
const UserRel = styled.span`
  display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: 500;
  background: rgba(81,47,201,0.08); color: ${PURPLE};
`;
const UserObj = styled.span`
  color: ${({ theme }) => theme.textColors.primary};
`;

// STRIPPED

const FormRow = styled.div`display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 8px;`;
const Label = styled.label`font-size: 12px; color: ${({ theme }) => theme.textColors.secondary}; min-width: 70px;`;
const StyledInput = styled.input`
  padding: 6px 10px; font-size: 13px; border-radius: 6px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.primary};
  color: ${({ theme }) => theme.textColors.primary};
  flex: 1; min-width: 100px;
  &:focus { outline: none; border-color: ${PURPLE}; }
`;
const StyledSelect = styled.select`
  padding: 6px 10px; font-size: 13px; border-radius: 6px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${({ theme }) => theme.bg.primary};
  color: ${({ theme }) => theme.textColors.primary};
  &:focus { outline: none; border-color: ${PURPLE}; }
`;
const ActionBtn = styled.button<{ $danger?: boolean }>`
  padding: 6px 14px; font-size: 13px; border-radius: 6px;
  border: 1px solid ${({ $danger }) => ($danger ? '#e74c3c' : PURPLE)};
  background: ${({ $danger }) => ($danger ? 'rgba(231,76,60,0.1)' : 'rgba(81,47,201,0.1)')};
  color: ${({ $danger }) => ($danger ? '#e74c3c' : PURPLE)};
  cursor: pointer; white-space: nowrap;
  &:hover { background: ${({ $danger }) => ($danger ? 'rgba(231,76,60,0.2)' : 'rgba(81,47,201,0.2)')}; }
  &:disabled { opacity: 0.4; cursor: not-allowed; }
`;
const FlexEnd = styled.div`display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px;`;
const InitBtn = styled(Button)`padding: 6px 16px; font-size: 13px; margin-right: 8px;`;
const InitStatus = styled.span<{ $ok: boolean }>`font-size: 12px; color: ${({ $ok }) => ($ok ? '#27ae60' : '#e74c3c')}; margin-left: 8px;`;
const CheckResult = styled.div<{ $allowed?: boolean }>`
  font-size: 13px; padding: 8px 12px; border-radius: 6px;
  background: ${({ $allowed }) => ($allowed ? 'rgba(39,174,96,0.1)' : 'rgba(231,76,60,0.1)')};
  color: ${({ $allowed }) => ($allowed ? '#27ae60' : '#e74c3c')};
  margin-top: 4px; border: 1px solid ${({ $allowed }) => ($allowed ? 'rgba(39,174,96,0.3)' : 'rgba(231,76,60,0.3)')};
`;
const Toast = styled.div<{ $show: boolean; $error?: boolean }>`
  position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
  padding: 10px 24px; border-radius: 8px; font-size: 14px; z-index: 9999;
  background: ${({ $error }) => ($error ? '#e74c3c' : '#27ae60')}; color: white;
  opacity: ${({ $show }) => ($show ? 1 : 0)};
  transition: opacity 0.3s; pointer-events: none;
`;

// STRIPPED

const Overlay = styled.div`position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 999; display: flex; align-items: center; justify-content: center;`;
const Modal = styled.div`background: ${({ theme }) => theme.bg.primary}; border: 1px solid ${({ theme }) => theme.borders.primary}; border-radius: 12px; padding: 24px; width: 420px; max-width: 90vw;`;
const ModalTitle = styled.h3`font-size: 16px; margin: 0 0 16px; color: ${({ theme }) => theme.textColors.primary};`;
const ModalField = styled.div`margin-bottom: 12px;`;
const ModalLabel = styled.div`font-size: 12px; color: ${({ theme }) => theme.textColors.secondary}; margin-bottom: 4px;`;
const ModalActions = styled.div`display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px;`;
const ModalBtn = styled.button<{ $primary?: boolean; $danger?: boolean }>`
  padding: 8px 18px; font-size: 13px; border-radius: 8px;
  border: 1px solid ${({ $danger }) => ($danger ? '#e74c3c' : PURPLE)};
  background: ${({ $primary, $danger }) => ($primary ? PURPLE : $danger ? 'rgba(231,76,60,0.1)' : 'transparent')};
  color: ${({ $primary, $danger }) => ($primary ? '#fff' : $danger ? '#e74c3c' : PURPLE)};
  cursor: pointer; font-family: inherit; font-weight: 500;
  &:hover { opacity: 0.85; }
`;

interface EditTuple { user: string; relation: string; object: string; productLine: string; }

// STRIPPED

export const PermissionsPage: React.FC = () => {
  const { t } = useTranslation('permissions');
  const [view, setView] = useState<'tree' | 'pl' | 'user'>('pl');
  const [tree, setTree] = useState<PermissionTree | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);
  const [initState, setInitState] = useState<string | null>(null);
  const [initOk, setInitOk] = useState(false);
  const [tupleUser, setTupleUser] = useState('group:admin#member');
  const [tupleRelation, setTupleRelation] = useState('reader');
  const [tupleObject, setTupleObject] = useState('product_line:sso');
  const [tupleBatch, setTupleBatch] = useState('');
  const [checkUser, setCheckUser] = useState('');
  const [checkRelation, setCheckRelation] = useState('reader');
  const [checkObject, setCheckObject] = useState('');
  const [checkResult, setCheckResult] = useState<{ allowed: boolean } | null>(null);
  const [editTuple, setEditTuple] = useState<EditTuple | null>(null);
  const [editUser, setEditUser] = useState('');
  const [editRelation, setEditRelation] = useState('');
  const [editObject, setEditObject] = useState('');

  const showToast = useCallback((msg: string, error?: boolean) => {
    setToast({ msg, error });
    setTimeout(() => setToast(null), 2500);
  }, []);

  const loadTree = useCallback(async () => {
    try {
      const data = await fetchPermissionTree();
      setTree(data);
    } catch (e: any) {
      showToast(t('load_fail', { msg: e.message }), true);
    }
  }, [showToast]);

  useEffect(() => {
    setLoading(true);
    loadTree().finally(() => setLoading(false));
  }, [loadTree]);

  // STRIPPED
  const userView = useMemo(() => {
    if (!tree?.tree) return [];
    const groups: Record<string, Record<string, string[]>> = {};
    for (const [pl, relations] of Object.entries(tree.tree)) {
      for (const [rel, groupList] of Object.entries(relations || {})) {
        for (const g of groupList || []) {
          if (!groups[g]) groups[g] = {};
          if (!groups[g][rel]) groups[g][rel] = [];
          groups[g][rel].push(pl);
        }
      }
    }
    return Object.entries(groups).sort();
  }, [tree]);

  // STRIPPED
  const handleInit = async () => {
    setInitState(t('init.in_progress'));
    try {
      const result = await initOpenFga();
      setInitOk(true);
      setInitState(t('init.done', { count: result.seed_tuples_created }));
      showToast(t('init.success'));
      await loadTree();
    } catch (e: any) {
      setInitOk(false);
      setInitState(t('init.error', { msg: e.message }));
      showToast(t('init.fail'), true);
    }
  };

  const openEdit = (productLine: string, relation: string, group: string) => {
    const user = `group:${group}#member`;
    const object = `product_line:${productLine}`;
    setEditTuple({ user, relation, object, productLine });
    setEditUser(user); setEditRelation(relation); setEditObject(object);
  };

  const handleEditSave = async () => {
    if (!editTuple) return;
    try {
      await deleteTuples([{ user: editTuple.user, relation: editTuple.relation, object: editTuple.object }]);
      await addTuples([{ user: editUser, relation: editRelation, object: editObject }]);
      showToast(t('modal.updated')); setEditTuple(null); await loadTree();
    } catch (e: any) { showToast(t('modal.update_fail', { msg: e.message }), true); }
  };

  const handleEditDelete = async () => {
    if (!editTuple) return;
    if (!window.confirm(t('modal.confirm_delete', { user: editTuple.user, relation: editTuple.relation, object: editTuple.object }))) return;
    try {
      await deleteTuples([{ user: editTuple.user, relation: editTuple.relation, object: editTuple.object }]);
      showToast(t('modal.deleted')); setEditTuple(null); await loadTree();
    } catch (e: any) { showToast(t('tuple.delete_fail', { msg: e.message }), true); }
  };

  const handleAddTuples = async () => {
    const tuples: TupleRequest[] = tupleBatch
      ? tupleBatch.split('\n').filter(Boolean).map(line => { const [u, r, o] = line.split(',').map(s => s.trim()); return { user: u, relation: r, object: o }; })
      : [{ user: tupleUser, relation: tupleRelation, object: tupleObject }];
    try { const r = await addTuples(tuples); showToast(t('tuple.added', { count: r.count })); await loadTree(); }
    catch (e: any) { showToast(t('tuple.add_fail', { msg: e.message }), true); }
  };

  const handleDeleteTuples = async () => {
    const tuples: TupleRequest[] = tupleBatch
      ? tupleBatch.split('\n').filter(Boolean).map(line => { const [u, r, o] = line.split(',').map(s => s.trim()); return { user: u, relation: r, object: o }; })
      : [{ user: tupleUser, relation: tupleRelation, object: tupleObject }];
    try { const r = await deleteTuples(tuples); showToast(t('tuple.deleted', { count: r.count })); await loadTree(); }
    catch (e: any) { showToast(t('tuple.delete_fail', { msg: e.message }), true); }
  };

  const handleCheck = async () => {
    try { const r = await checkPermission(checkUser, checkRelation, checkObject); setCheckResult(r); }
    catch (e: any) { showToast(t('check.fail', { msg: e.message }), true); }
  };

  if (loading) return <Wrapper style={{ textAlign: 'center', paddingTop: 40 }}><Spinner /></Wrapper>;

  return (
    <Wrapper>
      <PageTitle>{t('page.title')}</PageTitle>
      <PageDesc>{t('page.desc')}</PageDesc>

      {/* STRIPPED */}
      <TabBar>
        <Tab $active={view === 'pl'} onClick={() => setView('pl')}>{t('tab.by_pl')}</Tab>
        <Tab $active={view === 'user'} onClick={() => setView('user')}>{t('tab.by_user')}</Tab>
        <Tab $active={view === 'tree'} onClick={() => setView('tree')}>{t('tab.tree')}</Tab>
      </TabBar>

      {/* STRIPPED */}
      {view === 'pl' && tree?.tree && (
        <Section>
          {Object.entries(tree.tree).map(([pl, relations]) => {
            const relKeys = Object.keys(relations || {});
            return (
              <PlCard key={pl}>
                <PlName>📁 {pl} ({t('tuple.rel_count', { n: relKeys.length })})</PlName>
                <RelList>
                  {relKeys.map(rel => (
                    <RelTag key={rel} onClick={() => {}}>
                      <RelName>{rel}</RelName>
                      {(relations[rel] || []).map(g => (
                        <GroupTag key={g} onClick={(e) => { e.stopPropagation(); openEdit(pl, rel, g); }}>
                          group:{g}#member
                        </GroupTag>
                      ))}
                    </RelTag>
                  ))}
                </RelList>
              </PlCard>
            );
          })}
        </Section>
      )}

      {/* STRIPPED */}
      {view === 'user' && (
        <Section>
          {userView.length === 0 ? (
            <p style={{ fontSize: 13, color: '#888', textAlign: 'center', padding: '20px 0' }}>{t('empty.no_data')}</p>
          ) : (
            <UserCardGrid>
              {userView.map(([group, rels]) => {
                const totalObj = Object.values(rels).reduce((s, v) => s + v.length, 0);
                return (
                  <UserCard key={group}>
                    <UserCardName>
                      👤 {group}
                      <span style={{ fontSize: 11, color: '#888', fontWeight: 400 }}>{t('tuple.rel_count', { n: totalObj })}</span>
                    </UserCardName>
                    {Object.entries(rels).map(([rel, objects]) => (
                      <UserRelRow key={rel}>
                        <UserRel>{rel}</UserRel>
                        <span style={{ color: '#888' }}>→</span>
                        <UserObj>{objects.join(' · ')}</UserObj>
                      </UserRelRow>
                    ))}
                  </UserCard>
                );
              })}
            </UserCardGrid>
          )}
        </Section>
      )}

      {/* STRIPPED */}
      {view === 'tree' && tree?.tree && (
        <Section>
          <SectionTitle>{t('view.tree.title')}</SectionTitle>
          <PermissionTreeInner tree={tree.tree} onEdit={openEdit} />
        </Section>
      )}

      {/* STRIPPED */}
      <Section>
        <SectionTitle>{t('section.init')}</SectionTitle>
        <div style={{ marginBottom: 8 }}>
          <InitBtn onClick={handleInit} disabled={initState === t('init.in_progress')}>
            {initState === t('init.in_progress') ? t('init.in_progress') : t('init.btn')}
          </InitBtn>
          {initState && <InitStatus $ok={initOk}>{initState}</InitStatus>}
        </div>
      </Section>

      {/* STRIPPED */}
      <Section>
        <SectionTitle>{t('section.tuples')}</SectionTitle>
        <FormRow>
          <Label>{t("tuple.label_user")}</Label><StyledInput value={tupleUser} onChange={e => setTupleUser(e.target.value)} placeholder="group:admin#member" />
          <Label>{t("tuple.label_relation")}</Label>
          <StyledSelect value={tupleRelation} onChange={e => setTupleRelation(e.target.value)}>
            <option value="browser">{t("tuple.option_browser")}</option><option value="reader">{t("tuple.option_reader")}</option>
            <option value="editor">{t("tuple.option_editor")}</option><option value="owner">{t("tuple.option_owner")}</option>
          </StyledSelect>
          <Label>{t("tuple.label_object")}</Label><StyledInput value={tupleObject} onChange={e => setTupleObject(e.target.value)} placeholder="product_line:sso" />
        </FormRow>
        <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>{t("tuple.batch_hint")}</div>
        <StyledInput as="textarea" value={tupleBatch} onChange={e => setTupleBatch(e.target.value)}
          placeholder={t('tuple.batch_placeholder')} style={{ width: '100%', minHeight: 60, resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }} />
        <FlexEnd><ActionBtn $danger onClick={handleDeleteTuples}>{t('tuple.btn_delete')}</ActionBtn><ActionBtn onClick={handleAddTuples}>{t('tuple.btn_add')}</ActionBtn></FlexEnd>
      </Section>

      {/* STRIPPED */}
      <Section>
        <SectionTitle>{t('section.check')}</SectionTitle>
        <FormRow>
          <Label>{t("tuple.label_user")}</Label><StyledInput value={checkUser} onChange={e => setCheckUser(e.target.value)} placeholder="group:admin#member" />
          <Label>{t("tuple.label_relation")}</Label>
          <StyledSelect value={checkRelation} onChange={e => setCheckRelation(e.target.value)}>
            <option value="browser">{t("tuple.option_browser")}</option><option value="reader">{t("tuple.option_reader")}</option>
            <option value="editor">{t("tuple.option_editor")}</option><option value="owner">{t("tuple.option_owner")}</option>
          </StyledSelect>
          <Label>{t("tuple.label_object")}</Label><StyledInput value={checkObject} onChange={e => setCheckObject(e.target.value)} placeholder="product_line:sso" />
        </FormRow>
        <FlexEnd><ActionBtn onClick={handleCheck}>{t('check.btn')}</ActionBtn></FlexEnd>
        {checkResult !== null && <CheckResult $allowed={checkResult.allowed}>{checkResult.allowed ? t('check.allowed') : t('check.denied')}</CheckResult>}
      </Section>

      {/* STRIPPED */}
      {editTuple && (
        <Overlay onClick={() => setEditTuple(null)}>
          <Modal onClick={e => e.stopPropagation()}>
            <ModalTitle>{t('modal.edit_title')}</ModalTitle>
            <ModalField><ModalLabel>{t('tuple.label_user')}</ModalLabel><StyledInput value={editUser} onChange={e => setEditUser(e.target.value)} /></ModalField>
            <ModalField>
              <ModalLabel>{t('tuple.label_relation')}</ModalLabel>
              <StyledSelect value={editRelation} onChange={e => setEditRelation(e.target.value)} style={{ width: '100%' }}>
                <option value="browser">{t("tuple.option_browser")}</option><option value="reader">{t("tuple.option_reader")}</option>
                <option value="editor">{t("tuple.option_editor")}</option><option value="owner">{t("tuple.option_owner")}</option>
              </StyledSelect>
            </ModalField>
            <ModalField><ModalLabel>{t('tuple.label_object')}</ModalLabel><StyledInput value={editObject} onChange={e => setEditObject(e.target.value)} /></ModalField>
            <ModalActions>
              <ModalBtn $danger onClick={handleEditDelete}>{t('modal.btn_delete')}</ModalBtn>
              <ModalBtn onClick={() => setEditTuple(null)}>{t('modal.btn_cancel')}</ModalBtn>
              <ModalBtn $primary onClick={handleEditSave}>{t('modal.btn_save')}</ModalBtn>
            </ModalActions>
          </Modal>
        </Overlay>
      )}

      <Toast $show={!!toast} $error={toast?.error}>{toast?.msg || ''}</Toast>
    </Wrapper>
  );
};

// STRIPPED

const PermissionTreeInner: React.FC<{ tree: Record<string, Record<string, string[]>>; onEdit: (pl: string, rel: string, g: string) => void }> = ({ tree, onEdit }) => {
  const { t } = useTranslation('permissions');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggle = (key: string) => setExpanded(p => ({ ...p, [key]: !p[key] }));
  const keys = Object.keys(tree);
  if (keys.length === 0) return <p style={{ fontSize: 13, color: '#888', textAlign: 'center', padding: '20px 0' }}>{t('empty.no_config')}</p>;
  if (Object.keys(expanded).length === 0 && keys.length > 0) setTimeout(() => setExpanded({ [keys[0]]: true }), 0);
  return (
    <TreeWrap>
      {keys.map(pl => {
        const relations = tree[pl] || {};
        const relKeys = Object.keys(relations);
        const isOpen = expanded[pl] || false;
        return (
          <TreeNode key={pl} $depth={0}>
            <NodeHeader $clickable={relKeys.length > 0} onClick={() => relKeys.length > 0 && toggle(pl)}>
              <ExpandArrow $expanded={isOpen}>▶</ExpandArrow>
              <NodeIcon>📂</NodeIcon>
              <NodeLabel>{pl}</NodeLabel>
              <NodeCount>{t('tuple.rel_count', { n: relKeys.length })}</NodeCount>
            </NodeHeader>
            <ChildrenWrap $open={isOpen}>
              {relKeys.map(rel => (
                <LeafRelation key={rel}>
                  <RelLabel>{rel}</RelLabel>
                  {(relations[rel] || []).map(g => (
                    <GroupChip key={g} onClick={() => onEdit(pl, rel, g)}>group:{g}#member</GroupChip>
                  ))}
                </LeafRelation>
              ))}
            </ChildrenWrap>
          </TreeNode>
        );
      })}
    </TreeWrap>
  );
};
