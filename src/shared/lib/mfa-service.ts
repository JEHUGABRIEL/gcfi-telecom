'use client';
// ================================================================
// GCFI — MFA via TOTP (Google Authenticator / Authy)
//
// Le secret TOTP ne touche jamais le navigateur :
//   • génération et stockage : /api/auth/mfa/setup
//   • activation / désactivation : /api/auth/mfa/state (code vérifié serveur)
//   • vérification à la connexion : /api/auth/verify-mfa
//
// Le navigateur ne reçoit que le QR code et le secret au moment de
// l'enrôlement, pour que l'utilisateur puisse scanner.
// ================================================================

import { supabase } from './supabase';

export interface MFASetup {
  secret: string;
  uri: string;
  qrCode: string;
}

// ----------------------------------------------------------------
// Démarre l'enrôlement : le serveur génère le secret et renvoie le QR code
// ----------------------------------------------------------------
export async function setupTOTP(): Promise<MFASetup> {
  const res = await fetch('/api/auth/mfa/setup', { method: 'POST' });
  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(payload?.error ?? "Activation impossible pour le moment.");
  }

  return payload as MFASetup;
}

// ----------------------------------------------------------------
// Vérifie un code à 6 chiffres lors de la connexion
// ----------------------------------------------------------------
export async function verifyTOTPCode(userId: string, token: string): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/verify-mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, token }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ----------------------------------------------------------------
// Active ou désactive le MFA, après vérification du code côté serveur
// ----------------------------------------------------------------
async function setMFAEnabled(enabled: boolean, token: string): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/mfa/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled, token }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function enableMFAForUser(token: string): Promise<boolean> {
  return setMFAEnabled(true, token);
}

export async function disableMFAForUser(token: string): Promise<boolean> {
  return setMFAEnabled(false, token);
}

// ----------------------------------------------------------------
// Récupère les paramètres MFA de l'utilisateur (état public : `enabled`)
// ----------------------------------------------------------------
export async function getUserMFASettings(userId: string) {
  // maybeSingle et non single : un compte sans MFA configuré n'a tout
  // simplement pas de ligne ici.
  const { data } = await supabase
    .from('user_mfa_settings')
    .select('enabled')
    .eq('user_id', userId)
    .maybeSingle();
  return data;
}

// ----------------------------------------------------------------
// Vérifie si le MFA est activé pour un utilisateur
// ----------------------------------------------------------------
export async function isMFAEnabled(userId: string): Promise<boolean> {
  const settings = await getUserMFASettings(userId);
  return settings?.enabled === true;
}
