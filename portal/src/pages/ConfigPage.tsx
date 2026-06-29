/**


 */

import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { Spinner, Button } from 'lotus-ui';
import { apiGet, apiPost } from '../lib/api';
import { PermissionsPage } from './PermissionsPage';
import { UserManagePage } from './UserManagePage';
import { ApiKeysPage } from './ApiKeysPage';
import { AuditLogPage } from './AuditLogPage';
import { GapMapPage } from './GapMapPage';
import { DraftPage } from './DraftPage';
import { MyKnowledgePage } from './MyKnowledgePage';
import { HeatmapPage } from './HeatmapPage';

// STRIPPED

const AdminWrap = styled.div`padding: 24px;`;

const AdminHeader = styled.div`
  margin-bottom: 24px;
  h2 { font-size: 18px; font-weight: 600; margin: 0 0 4px; color: ${({ theme }) => theme.textColors.primary}; }
  p { font-size: 12px; margin: 0; color: ${({ theme }) => theme.textColors.tertiary}; }
`;

// STRIPPED

const GroupSection = styled.div`margin-bottom: 28px;`;

const GroupHeader = styled.div`
  margin-bottom: 10px;
  h3 { font-size: 14px; font-weight: 600; margin: 0 0 2px; color: ${({ theme }) => theme.textColors.primary}; }
  p { font-size: 11px; margin: 0; color: ${({ theme }) => theme.textColors.tertiary}; }
`;

const Grid = styled.div`
  display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 12px;
  @media (max-width: 600px) { grid-template-columns: 1fr; }
`;

const Card = styled.div`
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: var(--radius, 8px); padding: 16px;
  cursor: pointer; transition: border-color 150ms ease;
  &:hover { border-color: ${({ theme }) => theme.colors?.purple || '#512FC9'}; }
`;

const CardInner = styled.div`display: flex; gap: 14px; align-items: flex-start;`;

const CardIcon = styled.div`font-size: 28px; line-height: 1; flex-shrink: 0;`;

const CardBody = styled.div`
  h4 { font-size: 14px; font-weight: 600; margin: 0 0 2px; color: ${({ theme }) => theme.textColors.primary}; }
  p { font-size: 12px; margin: 0; line-height: 1.5; color: ${({ theme }) => theme.textColors.tertiary}; }
  code { background: ${({ theme }) => theme.bg.tertiary}; padding: 0 4px; border-radius: 3px; font-size: 11px; }
`;

const CardFooter = styled.div`
  margin-top: 12px; font-size: 12px; color: ${({ theme }) => theme.colors?.purple || '#512FC9'};
  font-weight: 500; display: flex; align-items: center; gap: 8px;
`;

/* STRIPPED */
const CardMeta = styled.span`
  font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};
  font-weight: 400;
`;

// STRIPPED

const DrillWrap = styled.div``;

const BreadcrumbBar = styled.div`
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
`;

const BreadcrumbNav = styled.div`
  display: flex; align-items: center; gap: 6px;
  font-size: 13px;
  color: ${({ theme }) => theme.textColors.tertiary};
`;

const BreadcrumbLink = styled.span`
  color: ${({ theme }) => theme.colors?.purple || '#512FC9'};
  cursor: pointer;
  &:hover { opacity: 0.8; }
`;

const BreadcrumbSep = styled.span`color: ${({ theme }) => theme.textColors.tertiary}; opacity: 0.5;`;

const BreadcrumbCurrent = styled.span`
  color: ${({ theme }) => theme.textColors.primary};
  font-weight: 500;
`;

// STRIPPED

const SwitcherWrap = styled.div`position: relative;`;

const SwitcherBtn = styled.button`
  display: flex; align-items: center; gap: 6px;
  padding: 6px 12px; font-size: 12px;
  background: ${({ theme }) => theme.bg.tertiary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 6px;
  color: ${({ theme }) => theme.textColors.primary};
  cursor: pointer; font-family: inherit;
  &:hover { border-color: ${({ theme }) => theme.colors?.purple || '#512FC9'}; }
`;

const SwitcherDropdown = styled.div<{ $show: boolean }>`
  position: absolute; top: 100%; right: 0; margin-top: 4px;
  min-width: 180px;
  background: ${({ theme }) => theme.bg.primary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  display: ${({ $show }) => ($show ? 'block' : 'none')};
  z-index: 100;
`;

const SwitcherItem = styled.div<{ $active: boolean }>`
  padding: 8px 14px; font-size: 13px;
  cursor: pointer;
  color: ${({ $active, theme }) => ($active ? (theme.colors?.purple || '#512FC9') : theme.textColors.primary)};
  background: ${({ $active }) => ($active ? 'rgba(81,47,201,0.08)' : 'transparent')};
  font-weight: ${({ $active }) => ($active ? 500 : 400)};
  &:first-child { border-radius: 8px 8px 0 0; }
  &:last-child { border-radius: 0 0 8px 8px; }
  &:hover { background: ${({ theme }) => theme.bg.tertiary}; }
`;

// STRIPPED

const SubPageWrapper = styled.div`
  max-width: 1000px; margin: 0 auto; padding: 24px;
`;

// STRIPPED

interface AdminTool {
  key: string;
  icon: string;
  label: string;
  desc: string;
  detail: string;
  cli: string;        /* STRIPPED */
  meta?: string;      /* STRIPPED */
}

const getAdminGroups = (t: (k: string, opts?: any) => string): { title: string; desc: string; tools: AdminTool[] }[] => [
  {
    title: t('groups.security.title'),
    desc: t('groups.security.desc'),
    tools: [
      { key: 'users', icon: '👤', label: t('tools.users.label'), desc: t('tools.users.desc'), detail: t('tools.users.detail'), cli: t('tools.users.cli') },
      { key: 'permissions', icon: '🔑', label: t('tools.permissions.label'), desc: t('tools.permissions.desc'), detail: t('tools.permissions.detail'), cli: t('tools.permissions.cli') },
      { key: 'apikeys', icon: '🔐', label: t('tools.apikeys.label'), desc: t('tools.apikeys.desc'), detail: t('tools.apikeys.detail'), cli: t('tools.apikeys.cli') },
    ],
  },
  {
    title: t('groups.ops.title'),
    desc: t('groups.ops.desc'),
    tools: [
      { key: 'mykb', icon: '🏛️', label: t('tools.my_knowledge.label'), desc: t('tools.my_knowledge.desc'), detail: t('tools.my_knowledge.detail'), cli: t('tools.my_knowledge.cli') },
      { key: 'gaps', icon: '🗺️', label: t('tools.gaps.label'), desc: t('tools.gaps.desc'), detail: t('tools.gaps.detail'), cli: t('tools.gaps.cli') },
      { key: 'drafts', icon: '📝', label: t('tools.drafts.label'), desc: t('tools.drafts.desc'), detail: t('tools.drafts.detail'), cli: t('tools.drafts.cli') },
    ],
  },
  {
    title: t('groups.system.title'),
    desc: t('groups.system.desc'),
    tools: [
      { key: 'system', icon: '⚙️', label: t('tools.config.label'), desc: t('tools.config.desc'), detail: t('tools.config.detail'), cli: t('tools.config.cli') },
      { key: 'audit', icon: '📋', label: t('tools.audit.label'), desc: t('tools.audit.desc'), detail: t('tools.audit.detail'), cli: t('tools.audit.cli') },
      { key: 'heatmap', icon: '🔥', label: t('tools.heatmap.label'), desc: t('tools.heatmap.desc'), detail: t('tools.heatmap.detail'), cli: t('tools.heatmap.cli') },
    ],
  },
];

// STRIPPED

const SystemContentWrapper = styled.div``;
const PageTitle = styled.h1`font-size: 22px; color: ${({ theme }) => theme.textColors.primary}; margin: 0 0 8px;`;
const PageDesc = styled.p`font-size: 13px; color: ${({ theme }) => theme.textColors.secondary}; margin: 0 0 32px;`;
const ConfigGroupSection = styled.section`margin-bottom: 32px;`;
const ConfigGroupTitle = styled.h2`font-size: 16px; color: ${({ theme }) => theme.textColors.primary}; margin: 0 0 4px; padding-bottom: 8px; border-bottom: 1px solid ${({ theme }) => theme.borders.primary};`;
const ConfigGroupDesc = styled.p`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary}; margin: 4px 0 16px;`;
const ConfigCard = styled.div`display: flex; align-items: flex-start; gap: 16px; padding: 16px; border-radius: 10px; background: ${({ theme }) => theme.bg.secondary}; border: 1px solid ${({ theme }) => theme.borders.primary}; margin-bottom: 8px; @media (max-width: 600px) { flex-direction: column; gap: 8px; }`;
const ConfigInfo = styled.div`flex: 1; min-width: 0;`;
const ConfigLabel = styled.div`font-size: 14px; color: ${({ theme }) => theme.textColors.primary}; font-weight: 500; margin-bottom: 2px;`;
const ConfigDesc = styled.div`font-size: 12px; color: ${({ theme }) => theme.textColors.tertiary};`;
const StyledInput = styled.input`width: 100px; padding: 8px 12px; font-size: 14px; border-radius: 8px; border: 1px solid ${({ theme }) => theme.borders.primary}; background: ${({ theme }) => theme.bg.primary}; color: ${({ theme }) => theme.textColors.primary}; text-align: center; flex-shrink: 0; &:focus { outline: none; border-color: ${({ theme }) => theme.colors?.purple || '#512FC9'}; }`;
const Toggle = styled.label<{ $active: boolean }>`position: relative; display: inline-block; width: 44px; height: 24px; flex-shrink: 0; margin-top: 4px; cursor: pointer; input { opacity: 0; width: 0; height: 0; } span { position: absolute; inset: 0; border-radius: 24px; transition: 0.3s; background: ${({ $active }) => ($active ? '#512FC9' : '#555')}; } span::before { content: ''; position: absolute; width: 18px; height: 18px; left: 3px; bottom: 3px; border-radius: 50%; background: white; transition: 0.3s; transform: ${({ $active }) => ($active ? 'translateX(20px)' : 'translateX(0)')}; }`;
const SaveBtn = styled(Button)`flex-shrink: 0; padding: 6px 14px; font-size: 13px; min-width: 60px;`;
const Toast = styled.div<{ $show: boolean; $error?: boolean }>`position: fixed; top: 20px; left: 50%; transform: translateX(-50%); padding: 10px 24px; border-radius: 8px; font-size: 14px; z-index: 9999; background: ${({ $error }) => ($error ? '#e74c3c' : '#27ae60')}; color: white; opacity: ${({ $show }) => ($show ? 1 : 0)}; transition: opacity 0.3s; pointer-events: none;`;
const ResetBtn = styled.button`background: none; border: 1px solid #555; color: #e74c3c; padding: 8px 16px; border-radius: 8px; font-size: 13px; cursor: pointer; &:hover { background: rgba(231, 76, 60, 0.1); }`;
const ActionRow = styled.div`display: flex; gap: 12px; justify-content: flex-end; margin-top: 24px;`;

interface ConfigItem { key: string; value: any; value_type: string; group: string; label: string; description: string | null; }
interface ConfigGroup { group: string; items: ConfigItem[]; }

const SystemConfigTab: React.FC = () => {
  const { t } = useTranslation('admin');
  const [groups, setGroups] = useState<ConfigGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);
  const showToast = useCallback((msg: string, error?: boolean) => { setToast({ msg, error }); setTimeout(() => setToast(null), 2500); }, []);

  useEffect(() => { apiGet('/api/v1/admin/configs').then(setGroups).catch((e) => showToast(t('system.toast.load_failed', { msg: e.message }), true)).finally(() => setLoading(false)); }, []);
  const updateValue = (gi: number, ii: number, v: any) => setGroups(prev => { const c = [...prev]; c[gi] = { ...c[gi], items: [...c[gi].items] }; c[gi].items[ii] = { ...c[gi].items[ii], value: v }; return c; });
  const saveConfig = async (key: string, gi: number, ii: number) => { setSaving(key); try { await apiPost('/api/v1/admin/configs', { key, value: groups[gi].items[ii].value }); showToast(t('system.toast.saved')); } catch (e: any) { showToast(t('system.toast.save_failed', { msg: e.message }), true); } finally { setSaving(null); } };
  const handleReset = async () => { if (!window.confirm(t('system.reset_confirm'))) return; setLoading(true); try { await fetch('/lotusnexus/api/v1/admin/configs/reset', { method: 'POST', credentials: 'include' }); setGroups(await apiGet('/api/v1/admin/configs')); showToast(t('system.toast.reset_done')); } catch (e: any) { showToast(t('system.toast.reset_failed', { msg: e.message }), true); } finally { setLoading(false); } };

  if (loading) return <SystemContentWrapper style={{ textAlign: 'center', paddingTop: 80 }}><Spinner /></SystemContentWrapper>;
  return (
    <SystemContentWrapper>
      <PageTitle>{t('system.title')}</PageTitle><PageDesc>{t('system.desc')}</PageDesc>
      {groups.map((group, gi) => (
        <ConfigGroupSection key={group.group}>
          <ConfigGroupTitle>{t(`system.groups.${group.group}`)}</ConfigGroupTitle><ConfigGroupDesc>{t(`system.group_descs.${group.group}`)}</ConfigGroupDesc>
          {group.items.map((item, ii) => (
            <ConfigCard key={item.key}>
              <ConfigInfo><ConfigLabel>{item.label}</ConfigLabel><ConfigDesc>{item.description}</ConfigDesc></ConfigInfo>
              {item.value_type === 'bool' ? (
                <Toggle $active={!!item.value}><input type="checkbox" checked={!!item.value} onChange={() => { const nv = !item.value; updateValue(gi, ii, nv); saveConfig(item.key, gi, ii); }} /><span /></Toggle>
              ) : (
                <><StyledInput type={item.value_type === 'int' ? 'number' : 'text'} value={item.value} onChange={(e) => { const v = item.value_type === 'int' ? parseInt(e.target.value) || 0 : e.target.value; updateValue(gi, ii, v); }} onKeyDown={(e) => { if (e.key === 'Enter') saveConfig(item.key, gi, ii); }} /><SaveBtn disabled={saving === item.key} onClick={() => saveConfig(item.key, gi, ii)}>{saving === item.key ? '...' : t('system.save')}</SaveBtn></>
              )}
            </ConfigCard>
          ))}
        </ConfigGroupSection>
      ))}
      <ActionRow><ResetBtn onClick={handleReset}>{t('system.reset')}</ResetBtn></ActionRow>
      <Toast $show={!!toast} $error={toast?.error}>{toast?.msg || ''}</Toast>
    </SystemContentWrapper>
  );
};

// STRIPPED

type ToolKey = 'system' | 'users' | 'permissions' | 'apikeys' | 'audit' | 'gaps' | 'drafts' | 'mykb' | 'heatmap';

export const ConfigPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation('admin');
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [statsMeta, setStatsMeta] = useState<string | null>(null);

  // STRIPPED
  useEffect(() => {
    apiGet('/api/v1/kb/stats').then((data) => {
      if (data && data.total_docs !== undefined) {
        setStatsMeta(t('stats_meta', { days: data.days_running, n: data.total_docs }));
      }
    }).catch(() => {}); // STRIPPED
  }, [t]);

  // Read selected tool from URL: /admin/permissions → 'permissions', /admin → null
  const selected = (() => {
    const match = location.pathname.match(/^\/admin\/(\w+)$/);
    return match ? (match[1] as ToolKey) : null;
  })();

  const adminGroups = getAdminGroups(t);
  const allTools = adminGroups.flatMap(g => g.tools);
  const activeTool = allTools.find(tool => tool.key === selected);
  const toolLabel = activeTool?.label || t('breadcrumb.manage');

  const handleSelect = (key: ToolKey) => {
    navigate('/admin/' + key);
    setShowSwitcher(false);
  };

  const renderTool = () => {
    const content = (() => {
      switch (selected) {
        case 'system': return <SystemConfigTab />;
        case 'permissions': return <PermissionsPage />;
        case 'users': return <UserManagePage />;
        case 'apikeys': return <ApiKeysPage />;
        case 'audit': return <AuditLogPage />;
        case 'gaps': return <GapMapPage />;
        case 'drafts': return <DraftPage />;
        case 'mykb': return <MyKnowledgePage />;
        case 'heatmap': return <HeatmapPage />;
        default: return null;
      }
    })();
    // Wrap each sub-page content in consistent 1000px container
    return <SubPageWrapper>{content}</SubPageWrapper>;
  };

  // STRIPPED
  if (!selected) {
    return (
      <AdminWrap>
        <AdminHeader>
          <h2>{t('header.title')}</h2>
          <p>{t('header.desc')}</p>
        </AdminHeader>
        {adminGroups.map(group => (
          <GroupSection key={group.title}>
            <GroupHeader>
              <h3>{group.title}</h3>
              <p>{group.desc}</p>
            </GroupHeader>
            <Grid>
              {group.tools.map(tool => (
                <Card key={tool.key} onClick={() => handleSelect(tool.key as ToolKey)}>
                  <CardInner>
                    <CardIcon>{tool.icon}</CardIcon>
                    <CardBody>
                      <h4>{tool.label}</h4>
                      <p>{tool.desc}</p>
                      <code>{tool.cli}</code>
                    </CardBody>
                  </CardInner>
                  <CardFooter>
                    {(tool.key === 'mykb' ? statsMeta : tool.meta) && <CardMeta>{tool.key === 'mykb' ? statsMeta : tool.meta}</CardMeta>}
                    {tool.detail}
                  </CardFooter>
                </Card>
              ))}
            </Grid>
          </GroupSection>
        ))}
      </AdminWrap>
    );
  }

  // STRIPPED
  return (
    <DrillWrap>
      <BreadcrumbBar>
        <BreadcrumbNav>
          <BreadcrumbLink onClick={() => navigate('/admin')}>{t('breadcrumb.manage')}</BreadcrumbLink>
          {activeTool && (
            <>
              <BreadcrumbSep>›</BreadcrumbSep>
              <BreadcrumbCurrent>{toolLabel}</BreadcrumbCurrent>
            </>
          )}
        </BreadcrumbNav>
        <SwitcherWrap>
          <SwitcherBtn onClick={() => setShowSwitcher(v => !v)}>
            {activeTool?.icon} {activeTool?.label || t('switcher.switch')} ▾
          </SwitcherBtn>
          <SwitcherDropdown $show={showSwitcher} onMouseLeave={() => setShowSwitcher(false)}>
            {allTools.map(tool => (
              <SwitcherItem
                key={tool.key}
                $active={tool.key === selected}
                onClick={() => handleSelect(tool.key as ToolKey)}
              >
                {tool.icon} {tool.label}
              </SwitcherItem>
            ))}
          </SwitcherDropdown>
        </SwitcherWrap>
      </BreadcrumbBar>
      {renderTool()}
    </DrillWrap>
  );
};
