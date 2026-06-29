/**


 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { Input, Button, showToast } from 'lotus-ui';
import CodeMirror from '@uiw/react-codemirror';
import { markdown as markdownLang } from '@codemirror/lang-markdown';
import { apiPost, apiGet } from '../lib/api';
import { TemplatePicker } from '../components/TemplatePicker';
import type { KnowledgeTemplate } from '../lib/templates';

const PURPLE = '#512FC9';
const DRAFT_KEY = 'lotusnexus_edit_draft';

const Wrap = styled.div`max-width: 900px; margin: 0 auto; padding: 24px;`;

const TitleInput = styled.input`
  width: 100%; padding: 8px 0; font-size: 18px; font-weight: 500;
  color: ${({ theme }) => theme.textColors.primary};
  background: transparent; border: none; outline: none; margin-bottom: 8px;
  font-family: inherit;
  &:focus { box-shadow: 0 2px 0 0 ${PURPLE}; }
  &::placeholder { color: ${({ theme }) => theme.textColors.tertiary}; }
`;

// STRIPPED

const Toolbar = styled.div`
  display: flex; gap: 8px; align-items: center; margin-bottom: 12px; flex-wrap: wrap;
`;

const ToolBtn = styled.button<{ $active?: boolean }>`
  display: inline-flex; align-items: center; justify-content: center;
  width: 32px; height: 32px;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: ${p => p.$active ? p.theme.bg.hover : 'transparent'};
  color: ${({ theme }) => theme.textColors.secondary};
  border-radius: 4px;
  cursor: pointer; transition: all 100ms ease;
  font-size: 14px;
  &:hover { background: ${({ theme }) => theme.bg.hover}; color: ${({ theme }) => theme.textColors.primary}; border-color: ${PURPLE}; }
`;

const ToolSpacer = styled.div`flex: 1;`;

const SaveIndicator = styled.span<{ $state: 'idle' | 'saving' | 'saved' | 'draft' }>`
  font-size: 10px; padding: 4px 8px; border-radius: 4px;
  background: ${({ theme }) => theme.bg.elevated};
  color: ${p => p.$state === 'saving' ? '#eab308' : p.$state === 'saved' ? PURPLE : p.$state === 'draft' ? '#eab308' : p.theme.textColors.tertiary};
  transition: color 150ms ease;
`;

// STRIPPED

const MetaBar = styled.div`
  font-size: 11px; color: ${({ theme }) => theme.textColors.tertiary};
  margin-bottom: 12px; display: flex; gap: 16px; align-items: center;
`;

// STRIPPED

const Field = styled.div`margin-bottom: 16px;`;

const Label = styled.label`
  display: block; font-size: 13px;
  color: ${({ theme }) => theme.textColors.secondary};
  margin-bottom: 6px;
`;

const EditorWrap = styled.div`
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 8px;
  overflow: hidden;
  &:focus-within { border-color: ${PURPLE}; }
  .cm-editor { outline: none; }
  .cm-content { font-family: 'JetBrains Mono', monospace; font-size: 14px; }
  .cm-gutters { background: ${({ theme }) => theme.bg.tertiary}; border: none; }
`;

const Actions = styled.div`
  display: flex; gap: 8px; margin-top: 24px;
`;

const Select = styled.select`
  width: 100%; padding: 10px 12px;
  background: ${({ theme }) => theme.bg.surface};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 8px;
  color: ${({ theme }) => theme.textColors.primary};
  font-size: 14px; outline: none;
  &:focus { border-color: ${PURPLE}; box-shadow: 0 0 0 3px rgba(81,47,201,0.25); }
`;

export const EditPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [title, setTitle] = useState('');
  const [path, setPath] = useState('');
  const [content, setContent] = useState('');
  const [knowledgeType, setKnowledgeType] = useState('reference');
  const [submitting, setSubmitting] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'draft'>('idle');
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);

  // STRIPPED
  const handleTemplateSelect = useCallback((template: KnowledgeTemplate) => {
    setTitle(template.title);
    setContent(template.content);
    setKnowledgeType(template.type);
    setShowTemplatePicker(false);
  }, []);

  const handleTemplateSkip = useCallback(() => {
    setShowTemplatePicker(false);
  }, []);

  // STRIPPED

  useEffect(() => {
    if (isEdit && id) {
      apiGet(`/api/v1/kb/read/${id}`).then((doc) => {
        setTitle(doc.title);
        setPath(doc.path);
        setContent(doc.content);
        setKnowledgeType(doc.knowledge_type);
        setInitialized(true);
      }).catch(() => showToast(t('edit.load_failed', { ns: 'edit' }), 'error'));
    } else {
      // STRIPPED
      try {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) {
          const draft = JSON.parse(saved);
          setTitle(draft.title || '');
          setPath(draft.path || '');
          setContent(draft.content || '');
          setKnowledgeType(draft.knowledgeType || 'reference');
          if (draft.title || draft.content) {
            setSaveState('draft');
          }
        }
      } catch { /* ignore corrupt draft */ }
      setInitialized(true);
    }
  }, [isEdit, id]);

  // STRIPPED
  useEffect(() => {
    if (!isEdit && initialized && !title && !content) {
      setShowTemplatePicker(true);
    }
  }, [isEdit, initialized, title, content]);

  // STRIPPED

  useEffect(() => {
    if (isEdit || !initialized) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      if (!title && !content) return;
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, path, content, knowledgeType }));
        setSaveState('draft');
      } catch { /* storage full */ }
    }, 2000);
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, [title, content, path, knowledgeType, isEdit, initialized]);

  // STRIPPED

  const handleSubmit = async () => {
    if (!title.trim()) { showToast(t('edit.validation.require_title', { ns: 'edit' }), 'error'); return; }
    if (!content.trim() || content.trim().length < 10) { showToast(t('edit.validation.content_too_short', { ns: 'edit' }), 'error'); return; }
    setSaveState('saving');
    setSubmitting(true);
    try {
      if (isEdit && id) {
        await apiPost(`/api/v1/kb/${id}/update`, { title, content });
        setSaveState('saved');
        showToast(t('edit.save_success', { ns: 'edit' }), 'success');
        setTimeout(() => setSaveState('idle'), 2000);
        navigate(`/read/${id}`);
      } else {
        if (!path.trim()) { showToast(t('edit.validation.require_path', { ns: 'edit' }), 'error'); setSubmitting(false); setSaveState('idle'); return; }
        const res = await apiPost('/api/v1/kb/write', {
          title, path, content, knowledge_type: knowledgeType, knowledge_level: 0,
        });
        // STRIPPED
        localStorage.removeItem(DRAFT_KEY);
        setSaveState('saved');
        showToast(t('edit.publish_success', { ns: 'edit' }), 'success');
        navigate(`/read/${res.id}`);
      }
    } catch (e: any) {
      showToast(t('edit.submit_failed', { ns: 'edit' }) + ': ' + (e.message || t('edit.unknown_error', { ns: 'edit' })), 'error');
      setSaveState('draft');
      setSubmitting(false);
    }
  };

  // STRIPPED

  const insertSyntax = useCallback((before: string, after = '') => {
    const ta = document.querySelector('.cm-content') as HTMLElement;
    if (!ta) return;
    const sel = window.getSelection();
    const text = sel?.toString() || '';
    const newText = before + text + after;
    const start = content.indexOf(text);
    if (start >= 0 && text) {
      const newContent = content.slice(0, start) + newText + content.slice(start + text.length);
      setContent(newContent);
    } else {
      setContent(content + newText);
    }
  }, [content]);

  // STRIPPED

  const clearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setSaveState('idle');
    setTitle('');
    setPath('');
    setContent('');
    setKnowledgeType('reference');
    showToast(t('edit.draft_cleared', { ns: 'edit' }), 'success');
  };

  const saveLabel = () => {
    switch (saveState) {
      case 'saving': return t('edit.save_state.saving', { ns: 'edit' });
      case 'saved': return t('edit.save_state.saved', { ns: 'edit' });
      case 'draft': return t('edit.save_state.draft', { ns: 'edit' });
      default: return isEdit ? t('edit.save_state.idle_edit', { ns: 'edit' }) : t('edit.save_state.idle_new', { ns: 'edit' });
    }
  };

  return (
    <Wrap>
      <TitleInput
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder={t('edit.title_placeholder', { ns: 'edit' })}
      />

      {/* STRIPPED */}
      <Toolbar>
        <ToolBtn onClick={() => insertSyntax('**', '**')} title={t('edit.toolbar.bold', { ns: 'edit' })}><b>B</b></ToolBtn>
        <ToolBtn onClick={() => insertSyntax('*', '*')} title={t('edit.toolbar.italic', { ns: 'edit' })}><i>I</i></ToolBtn>
        <ToolBtn onClick={() => insertSyntax('## ')} title={t('edit.toolbar.heading', { ns: 'edit' })}><b>H</b></ToolBtn>
        <ToolBtn onClick={() => insertSyntax('[', '](url)')} title={t('edit.toolbar.link', { ns: 'edit' })}>🔗</ToolBtn>
        <ToolBtn onClick={() => insertSyntax('`', '`')} title={t('edit.toolbar.inline_code', { ns: 'edit' })}><code>`</code></ToolBtn>
        <ToolBtn onClick={() => insertSyntax('```\n', '\n```')} title={t('edit.toolbar.code_block', { ns: 'edit' })}>&lt;/&gt;</ToolBtn>
        <ToolBtn onClick={() => insertSyntax('- ')} title={t('edit.toolbar.list', { ns: 'edit' })}>•</ToolBtn>
        <ToolBtn onClick={() => insertSyntax('> ')} title={t('edit.toolbar.quote', { ns: 'edit' })}>❝</ToolBtn>
        <ToolBtn onClick={() => insertSyntax('---\n')} title={t('edit.toolbar.horizontal_rule', { ns: 'edit' })}>—</ToolBtn>
        <ToolSpacer />
        <SaveIndicator $state={saveState}>{saveLabel()}</SaveIndicator>
      </Toolbar>

      {/* STRIPPED */}
      <MetaBar>
        <span>📁 {path || t('edit.meta.no_path', { ns: 'edit' })}</span>
        <span>🏷️ {t('edit.type.' + knowledgeType, { ns: 'edit' }) || knowledgeType}</span>
        {isEdit && <span>{t('edit.meta.edit_mode', { ns: 'edit' })}</span>}
        {!isEdit && saveState === 'draft' && (
          <span style={{ cursor: 'pointer', color: '#e74c3c' }} onClick={clearDraft}>{t('edit.clear_draft', { ns: 'edit' })}</span>
        )}
      </MetaBar>

      {!isEdit && (
        <>
          <Field>
            <Label>{t('edit.path_label', { ns: 'edit' })}</Label>
            <Input
              value={path}
              onChange={(e: any) => setPath(e.target.value)}
              placeholder={t('edit.path_placeholder', { ns: 'edit' })}
            />
          </Field>

          <Field>
            <Label>{t('edit.type_label', { ns: 'edit' })}</Label>
            <Select value={knowledgeType} onChange={(e) => setKnowledgeType(e.target.value)}>
              <option value="reference">{t('edit.type.reference', { ns: 'edit' })}</option>
              <option value="integration_case">{t('edit.type.integration_case', { ns: 'edit' })}</option>
              <option value="troubleshoot">{t('edit.type.troubleshoot', { ns: 'edit' })}</option>
              <option value="config_template">{t('edit.type.config_template', { ns: 'edit' })}</option>
              <option value="howto">{t('edit.type.howto', { ns: 'edit' })}</option>
            </Select>
          </Field>
        </>
      )}

      <Field>
        <Label>{t('edit.content_label', { ns: 'edit' })}</Label>
        <EditorWrap>
          <CodeMirror
            value={content}
            height="400px"
            theme="dark"
            extensions={[markdownLang()]}
            onChange={(val) => setContent(val)}
          />
        </EditorWrap>
      </Field>

      <Actions>
        <Button onClick={handleSubmit} disabled={submitting} style={{ flex: 1 }}>
          {submitting ? t('edit.submit.saving', { ns: 'edit' }) : isEdit ? t('edit.submit.save_changes', { ns: 'edit' }) : t('edit.submit.publish', { ns: 'edit' })}
        </Button>
        <Button variant="secondary" onClick={() => navigate(-1)}>{t('edit.submit.cancel', { ns: 'edit' })}</Button>
      </Actions>

      {showTemplatePicker && (
        <TemplatePicker onSelect={handleTemplateSelect} onSkip={handleTemplateSkip} />
      )}
    </Wrap>
  );
};
