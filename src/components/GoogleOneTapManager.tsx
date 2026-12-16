import React from 'react';
import { GoogleOAuthProvider, useGoogleOneTapLogin } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';

export const GOOGLE_CLIENT_ID =
  '1002488832719-mkmp4n48l15f0rbsqdec95phfj6h7apm.apps.googleusercontent.com';

const OneTapRunner: React.FC<{ disabled: boolean }> = ({ disabled }) => {
  useGoogleOneTapLogin({
    onSuccess: async (credentialResponse) => {
      try {
        const token = credentialResponse.credential;
        if (!token) return;

        const decoded: any = jwtDecode(token);
        const user = {
          name: decoded.name || '',
          email: decoded.email || '',
          picture:
            decoded.picture ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
          provider: 'google',
        };

        localStorage.setItem('clay_oven_google_user', JSON.stringify(user));

        try {
          const response = await fetch('/api/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: token }),
          });
          if (response.ok) {
            const dbUser = await response.json();
            if (dbUser.userToken) {
              localStorage.setItem('clay_oven_user_token', dbUser.userToken);
            }
            if (dbUser.adminToken) {
              localStorage.setItem('clay_oven_admin_token', dbUser.adminToken);
              window.dispatchEvent(new Event('admin_session_updated'));
            }
            const mergedUser = {
              ...user,
              name: dbUser.name || user.name,
              picture: dbUser.picture || user.picture,
              phone: dbUser.phone || undefined,
              address: dbUser.address || undefined,
              eircode: dbUser.eircode || undefined,
              dietaryPreferences: dbUser.dietaryPreferences || undefined,
            };
            localStorage.setItem('clay_oven_google_user', JSON.stringify(mergedUser));
          }
        } catch (err) {
          console.error('Failed to sync google auto-login profile with database:', err);
        }

        window.dispatchEvent(new Event('profile_updated'));
      } catch (err) {
        console.error('Failed to parse Google One Tap credentials:', err);
      }
    },
    onError: () => {
      // Graceful silence for dev/localhost or dismissed prompts
    },
    disabled,
    auto_select: true,
    use_fedcm_for_prompt: true,
  });

  return null;
};

export const GoogleOneTapManager: React.FC<{ disabled: boolean }> = ({ disabled }) => (
  <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
    <OneTapRunner disabled={disabled} />
  </GoogleOAuthProvider>
);
