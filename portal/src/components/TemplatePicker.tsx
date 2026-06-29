/**


 */
import React from 'react';
import styled from 'styled-components';
import templates, { type KnowledgeTemplate } from '../lib/templates';

const Overlay = styled.div`
  position: fixed; inset: 0; z-index: 1000;
  background: rgba(0,0,0,0.5);
  display: flex; align-items: center; justify-content: center;
  padding: 20px;
  animation: fadeIn 150ms ease;
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
`;

const Modal = styled.div`
  background: ${({ theme }) => theme.bg.primary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 14px;
  padding: 28px;
  width: 600px; max-width: 100%;
  max-height: 80vh; overflow-y: auto;
`;

const Title = styled.h2`
  font-size: 18px; font-weight: 600; margin: 0 0 4px;
  color: ${({ theme }) => theme.textColors.primary};
`;

const Desc = styled.p`
  font-size: 12px; margin: 0 0 20px;
  color: ${({ theme }) => theme.textColors.tertiary};
`;

const Grid = styled.div`
  display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
  @media (max-width: 480px) { grid-template-columns: 1fr; }
`;

const Card = styled.button`
  display: flex; flex-direction: column; gap: 6px;
  padding: 14px; border-radius: 10px; text-align: left;
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  cursor: pointer; font-family: inherit;
  transition: border-color 150ms ease;
  &:hover { border-color: #512FC9; }
  &:focus-visible { outline: 2px solid #512FC9; outline-offset: 2px; }
`;

const CardIcon = styled.div`font-size: 24px; line-height: 1;`;

const CardLabel = styled.div`
  font-size: 14px; font-weight: 600;
  color: ${({ theme }) => theme.textColors.primary};
`;

const CardDesc = styled.div`
  font-size: 11px; line-height: 1.4;
  color: ${({ theme }) => theme.textColors.tertiary};
`;

const Actions = styled.div`
  display: flex; justify-content: flex-end; margin-top: 16px;
`;

const SkipBtn = styled.button`
  padding: 8px 18px; border-radius: 8px; font-size: 13px; font-family: inherit;
  border: 1px solid ${({ theme }) => theme.borders.primary};
  background: transparent;
  color: ${({ theme }) => theme.textColors.secondary};
  cursor: pointer;
  &:hover { color: ${({ theme }) => theme.textColors.primary}; }
`;

interface Props {
  onSelect: (template: KnowledgeTemplate) => void;
  onSkip: () => void;
}

export const TemplatePicker: React.FC<Props> = ({ onSelect, onSkip }) => {
  return (
    <Overlay onClick={onSkip}>
      <Modal onClick={e => e.stopPropagation()}>
        <Title>📝 选择知识模板</Title>
        <Desc>选择一个模板快速开始编写文档，模板内容可自由修改</Desc>
        <Grid>
          {templates.map(t => (
            <Card key={t.id} onClick={() => onSelect(t)}>
              <CardIcon>{t.icon}</CardIcon>
              <CardLabel>{t.label}</CardLabel>
              <CardDesc>{t.description}</CardDesc>
            </Card>
          ))}
        </Grid>
        <Actions>
          <SkipBtn onClick={onSkip}>跳过，使用空白文档</SkipBtn>
        </Actions>
      </Modal>
    </Overlay>
  );
};
