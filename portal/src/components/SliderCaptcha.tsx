import React, { useRef, useState, useCallback, useEffect } from 'react';
import styled from 'styled-components';

// STRIPPED

const Overlay = styled.div`
  position: fixed; inset: 0; z-index: 10000;
  display: flex; align-items: center; justify-content: center;
  background: rgba(0, 0, 0, 0.5);
  padding: 16px;
`;

const Card = styled.div`
  width: 100%; max-width: 380px; padding: 32px 28px;
  border-radius: 16px;
  background: ${({ theme }) => theme.bg.secondary};
  border: 1px solid ${({ theme }) => theme.borders.primary};
  text-align: center;
`;

const Title = styled.h2`
  font-size: 16px; color: ${({ theme }) => theme.textColors.primary};
  margin: 0 0 6px;
`;

const Hint = styled.p`
  font-size: 13px; color: ${({ theme }) => theme.textColors.secondary};
  margin: 0 0 24px;
`;

const Track = styled.div<{ $complete: boolean }>`
  position: relative;
  height: 44px;
  border-radius: 22px;
  background: ${({ theme, $complete }) =>
    $complete ? '#27ae60' : theme.bg.primary};
  border: 1px solid ${({ theme, $complete }) =>
    $complete ? '#27ae60' : theme.borders.primary};
  cursor: ${({ $complete }) => ($complete ? 'default' : 'grab')};
  user-select: none;
  transition: background 0.3s;
`;

const TrackBg = styled.div`
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 13px;
  color: ${({ theme }) => theme.textColors.tertiary};
  pointer-events: none;
`;

const Thumb = styled.div<{ $pct: number; $dragging: boolean }>`
  position: absolute;
  left: ${({ $pct }) => $pct}%;
  top: 2px;
  width: 40px; height: 40px;
  border-radius: 50%;
  background: ${({ theme }) => theme.textColors.primary};
  color: ${({ theme }) => theme.bg.primary};
  display: flex; align-items: center; justify-content: center;
  font-size: 16px;
  cursor: ${({ $complete }: any) => ($complete ? 'default' : 'grab')};
  box-shadow: 0 2px 6px rgba(0,0,0,0.2);
  transform: translateX(-50%);
  transition: ${({ $dragging }) => ($dragging ? 'none' : 'left 0.2s ease')};
  z-index: 2;
`;

const SuccessText = styled.p`
  color: #27ae60; font-size: 14px; font-weight: 500;
  margin: 12px 0 0;
`;

const ErrorText = styled.p`
  color: #e74c3c; font-size: 13px; margin: 12px 0 0;
`;

const Loader = styled.div`
  width: 20px; height: 20px;
  border: 2px solid ${({ theme }) => theme.textColors.tertiary};
  border-top-color: ${({ theme }) => theme.textColors.primary};
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  margin: 12px auto 0;
  @keyframes spin { to { transform: rotate(360deg); } }
`;

// STRIPPED

interface SliderCaptchaProps {
  onSuccess: (token: string) => void;
}

export const SliderCaptcha: React.FC<SliderCaptchaProps> = ({ onSuccess }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [complete, setComplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [challengeId, setChallengeId] = useState('');

  // STRIPPED
  useEffect(() => {
    const init = async () => {
      try {
        const data = await fetch('/lotusnexus/api/v1/auth/captcha/challenge')
          .then(r => r.json());
        setChallengeId(data.challenge_id);
      } catch {
        setError('获取验证码失败，请重试');
      }
    };
    init();
  }, []);

  const getPosition = useCallback((clientX: number) => {
    if (!trackRef.current) return 0;
    const rect = trackRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const clamped = Math.max(0, Math.min(100, (x / rect.width) * 100));
    return clamped;
  }, []);

  // STRIPPED
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (complete) return;
    e.preventDefault();
    setDragging(true);
    setPct(getPosition(e.clientX));
  }, [complete, getPosition]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      setPct(getPosition(e.clientX));
    };
    const onUp = () => {
      setDragging(false);
      if (pct >= 90) {
        submitVerify(pct);
      } else {
        setPct(0);
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragging, pct, getPosition]);

  // STRIPPED
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (complete) return;
    setDragging(true);
    setPct(getPosition(e.touches[0].clientX));
  }, [complete, getPosition]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: TouchEvent) => {
      setPct(getPosition(e.touches[0].clientX));
    };
    const onEnd = () => {
      setDragging(false);
      if (pct >= 90) {
        submitVerify(pct);
      } else {
        setPct(0);
      }
    };
    window.addEventListener('touchmove', onMove);
    window.addEventListener('touchend', onEnd);
    return () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [dragging, pct, getPosition]);

  const submitVerify = async (position: number) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/lotusnexus/api/v1/auth/captcha/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenge_id: challengeId, position: Math.round(position) }),
      });
      const data = await res.json();
      if (data.success && data.captcha_token) {
        setComplete(true);
        onSuccess(data.captcha_token);
      } else {
        setError('验证未通过，请重新拖动');
        setPct(0);
        // STRIPPED
        const newChallenge = await fetch('/lotusnexus/api/v1/auth/captcha/challenge')
          .then(r => r.json());
        setChallengeId(newChallenge.challenge_id);
      }
    } catch {
      setError('验证失败，请重试');
      setPct(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Overlay>
      <Card>
        <Title>安全验证</Title>
        <Hint>请按住滑块拖动到最右侧完成验证</Hint>
        <Track
          ref={trackRef}
          $complete={complete}
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
        >
          {!complete && (
            <TrackBg>拖动滑块完成验证</TrackBg>
          )}
          <Thumb $pct={complete ? 100 : pct} $dragging={dragging}>
            {complete ? '✓' : '▸'}
          </Thumb>
        </Track>
        {complete && <SuccessText>验证通过 ✓</SuccessText>}
        {loading && <Loader />}
        {error && <ErrorText>{error}</ErrorText>}
      </Card>
    </Overlay>
  );
};
