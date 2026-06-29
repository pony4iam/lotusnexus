/**

 *






 */
import React from 'react';
import styled from 'styled-components';

const Overlay = styled.div`
  position: fixed; inset: 0; z-index: 9999;
  background: rgba(0, 0, 0, 0.6);
  display: flex; align-items: center; justify-content: center;
  animation: fadeIn .2s ease;
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
`;

const ModalBox = styled.div`
  width: 420px; max-width: 90vw;
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  animation: slideIn .25s ease;
  @keyframes slideIn { from { opacity: 0; transform: translateY(-16px); } to { opacity: 1; transform: translateY(0); } }
`;

const Header = styled.div`
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid ${({ theme }) => theme.borders.primary};
  font-size: 15px; font-weight: 600;
`;

const CloseBtn = styled.span`
  font-size: 16px; color: ${({ theme }) => theme.textColors.tertiary};
  cursor: pointer; padding: 4px;
  &:hover { color: ${({ theme }) => theme.textColors.primary}; }
`;

const Body = styled.div`
  padding: 20px;
  font-size: 14px;
  color: ${({ theme }) => theme.textColors.secondary};
  line-height: 1.6;
`;

const Footer = styled.div`
  padding: 12px 20px;
  border-top: 1px solid ${({ theme }) => theme.borders.primary};
  display: flex; gap: 8px; justify-content: flex-end;
`;

const ActionBtn = styled.button`
  padding: 8px 16px; font-size: 12px;
  border-radius: 4px; cursor: pointer; font-family: inherit;
  background: ${({ theme }) => theme.colors?.purple || '#512FC9'};
  color: #fff; border: none;
  transition: opacity .15s;
  &:hover { opacity: 0.9; }
`;

interface SessionTimeoutModalProps {
  onLogout: () => void;
}

export const SessionTimeoutModal: React.FC<SessionTimeoutModalProps> = ({ onLogout }) => {
  const handleLogout = () => {
    onLogout();
  };

  return (
    <Overlay onClick={(e) => { if (e.target === e.currentTarget) handleLogout(); }}>
      <ModalBox>
        <Header>
          <span>⏰ 会话已过期</span>
          <CloseBtn onClick={handleLogout}>×</CloseBtn>
        </Header>
        <Body>
          由于长时间未操作，你的会话已过期。请重新登录。
        </Body>
        <Footer>
          <ActionBtn onClick={handleLogout}>重新登录</ActionBtn>
        </Footer>
      </ModalBox>
    </Overlay>
  );
};
