/**
 * Google OAuth 2.0 & Identity Services Configuration
 * Configured with Google Cloud Console Web Client Credentials:
 * Client ID: 1045554836987-p8k8ks2vk0j7qq3r7uhb8fveausjq7v6.apps.googleusercontent.com
 * Project: endless-mariner-508512-i5
 */

export const GOOGLE_AUTH_CONFIG = {
  clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '1045554836987-p8k8ks2vk0j7qq3r7uhb8fveausjq7v6.apps.googleusercontent.com',
  projectId: 'endless-mariner-508512-i5',
  authUri: 'https://accounts.google.com/o/oauth2/auth',
  tokenUri: 'https://oauth2.googleapis.com/token',
  allowedOrigins: ['http://localhost:5173'],
  adminEmails: ['sbms2106@gmail.com', 'admin@ashram.local']
};

export default GOOGLE_AUTH_CONFIG;
