import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const GoogleSignInButton = ({ theme = 'filled_black', size = 'large', text = 'signin_with', width = 360 }) => {
  const buttonRef = useRef(null);
  const wrapperRef = useRef(null);
  const [resolvedWidth, setResolvedWidth] = useState(320);
  const { isGoogleReady, isGoogleConfigured } = useAuth();

  useEffect(() => {
    if (!wrapperRef.current) {
      return undefined;
    }

    const updateWidth = () => {
      if (!wrapperRef.current) {
        return;
      }

      const containerWidth = Math.floor(wrapperRef.current.getBoundingClientRect().width);
      const nextWidth =
        typeof width === 'number'
          ? Math.min(width, containerWidth)
          : Math.max(220, containerWidth);

      setResolvedWidth(nextWidth);
    };

    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(wrapperRef.current);

    return () => observer.disconnect();
  }, [width]);

  useEffect(() => {
    if (!isGoogleConfigured || !isGoogleReady || !buttonRef.current || !window.google?.accounts?.id) {
      return;
    }

    buttonRef.current.innerHTML = '';

    window.google.accounts.id.renderButton(buttonRef.current, {
      theme,
      size,
      text,
      shape: 'rectangular',
      width: resolvedWidth,
      logo_alignment: 'center',
    });
  }, [isGoogleConfigured, isGoogleReady, resolvedWidth, size, text, theme]);

  if (!isGoogleConfigured) {
    return (
      <div className="rounded-2xl border border-violet-500/20 bg-black/40 px-4 py-3 text-sm text-violet-100/80">
        Add `VITE_GOOGLE_CLIENT_ID` to the frontend environment to enable Google sign-in.
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="flex w-full justify-center">
      <div ref={buttonRef} className="min-h-11" />
    </div>
  );
};

export default GoogleSignInButton;
