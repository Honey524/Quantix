import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AUTH_TOKEN_STORAGE_KEY } from '../api/axios';
import { getCurrentUser, loginUser, loginWithGoogle, logoutUser, registerUser } from '../api/authApi';

const GOOGLE_SCRIPT_ID = 'google-identity-services';

const AuthContext = createContext(undefined);

const loadGoogleScript = () =>
  new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve(window.google);
      return;
    }

    const existingScript = document.getElementById(GOOGLE_SCRIPT_ID);

    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.google), { once: true });
      existingScript.addEventListener('error', reject, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = GOOGLE_SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = reject;
    document.head.appendChild(script);
  });

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isGoogleReady, setIsGoogleReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  const persistAuth = (payload) => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, payload.token);
    setUser(payload.user);
    setAuthError('');
  };

  const clearAuth = () => {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    setUser(null);
  };

  useEffect(() => {
    let isMounted = true;

    const bootstrapAuth = async () => {
      const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);

      if (!token) {
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const response = await getCurrentUser();
        if (isMounted) {
          setUser(response.user);
        }
      } catch {
        clearAuth();
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    bootstrapAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const clientId = googleClientId;

    if (!clientId) {
      return undefined;
    }

    loadGoogleScript()
      .then((google) => {
        if (!isMounted || !google?.accounts?.id) {
          return;
        }

        google.accounts.id.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            if (!credential) {
              return;
            }

            try {
              const payload = await loginWithGoogle(credential);
              persistAuth(payload);
            } catch (error) {
              const message = error?.response?.data?.error || 'Google sign-in failed.';
              setAuthError(message);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        setIsGoogleReady(true);
      })
      .catch(() => {
        setAuthError('Failed to load Google sign-in.');
      });

    return () => {
      isMounted = false;
    };
  }, [googleClientId]);

  const register = async (formData) => {
    const payload = await registerUser(formData);
    persistAuth(payload);
    return payload;
  };

  const login = async (formData) => {
    const payload = await loginUser(formData);
    persistAuth(payload);
    return payload;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      // The token is stateless, so local cleanup is enough if the request fails.
    }

    if (window.google?.accounts?.id) {
      window.google.accounts.id.disableAutoSelect();
    }

    clearAuth();
  };

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isGoogleReady,
      isGoogleConfigured: Boolean(googleClientId),
      isLoading,
      authError,
      setAuthError,
      register,
      login,
      logout,
    }),
    [authError, googleClientId, isGoogleReady, isLoading, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
