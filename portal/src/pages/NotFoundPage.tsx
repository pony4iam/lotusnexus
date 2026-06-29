/**

 */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const Wrap = styled.div`
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  height: 60vh; gap: 16px; text-align: center; padding: 24px;
`;

const Code = styled.div`
  font-size: 64px; font-weight: 700; line-height: 1;
  background: linear-gradient(135deg, #512FC9, #7C4DFF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const Title = styled.h2`
  font-size: 18px; font-weight: 600; margin: 0;
  color: ${({ theme }) => theme.textColors.primary};
`;

const Desc = styled.p`
  font-size: 13px; margin: 0; max-width: 320px;
  color: ${({ theme }) => theme.textColors.tertiary};
`;

const BackBtn = styled.button`
  padding: 8px 20px; border-radius: 8px; font-size: 13px; font-family: inherit;
  border: 1px solid #512FC9; background: rgba(81,47,201,0.1);
  color: #512FC9; cursor: pointer; font-weight: 500;
  transition: background 150ms ease;
  &:hover { background: rgba(81,47,201,0.2); }
`;

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <Wrap>
      <Code>404</Code>
      <Title>{t('not_found.title', { ns: 'not_found' })}</Title>
      <Desc>{t('not_found.desc', { ns: 'not_found' })}</Desc>
      <BackBtn onClick={() => navigate('/')}>{t('not_found.back_btn', { ns: 'not_found' })}</BackBtn>
    </Wrap>
  );
};
