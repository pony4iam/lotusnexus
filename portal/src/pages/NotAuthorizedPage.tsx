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

const Icon = styled.div`font-size: 48px; line-height: 1;`;

const Title = styled.h2`
  font-size: 18px; font-weight: 600; margin: 0;
  color: ${({ theme }) => theme.textColors.primary};
`;

const Desc = styled.p`
  font-size: 13px; margin: 0; max-width: 400px; line-height: 1.5;
  color: ${({ theme }) => theme.textColors.tertiary};
`;

const BackBtn = styled.button`
  padding: 8px 20px; border-radius: 8px; font-size: 13px; font-family: inherit;
  border: 1px solid #512FC9; background: rgba(81,47,201,0.1);
  color: #512FC9; cursor: pointer; font-weight: 500;
  transition: background 150ms ease;
  &:hover { background: rgba(81,47,201,0.2); }
`;

export const NotAuthorizedPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <Wrap>
      <Icon>🔒</Icon>
      <Title>{t('not_authorized.title', { ns: 'not_found' })}</Title>
      <Desc>{t('not_authorized.desc', { ns: 'not_found' })}</Desc>
      <BackBtn onClick={() => navigate('/')}>{t('not_authorized.back_btn', { ns: 'not_found' })}</BackBtn>
    </Wrap>
  );
};
