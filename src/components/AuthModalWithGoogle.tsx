import React from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthModal } from './AuthModal';
import { GOOGLE_CLIENT_ID } from './GoogleOneTapManager';
import { UserProfile } from '../types';

interface AuthModalWithGoogleProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserProfile) => void;
}

export const AuthModalWithGoogle: React.FC<AuthModalWithGoogleProps> = (props) => (
  <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
    <AuthModal {...props} />
  </GoogleOAuthProvider>
);
