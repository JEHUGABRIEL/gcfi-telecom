import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── Mock Supabase ─────────────────────────────────────────────
const mockSingle   = vi.fn();
const mockSelect   = vi.fn(() => ({ eq: mockEq }));
const mockEq       = vi.fn(() => ({ single: mockSingle, maybeSingle: mockSingle }));
const mockUpsert   = vi.fn().mockResolvedValue({ error: null });
const mockUpdate   = vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null }) }));

vi.mock('@/shared/lib/supabase', () => ({
  supabase: {
    from: vi.fn((table: string) => {
      if (table === 'user_mfa_settings') {
        return { select: mockSelect, upsert: mockUpsert, update: mockUpdate };
      }
      return { select: mockSelect, upsert: mockUpsert, update: mockUpdate };
    }),
  },
}));

import { verifyTOTPCode, setupTOTP, isMFAEnabled } from '@/shared/lib/mfa-service';

describe('mfa-service (TOTP)', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('verifyTOTPCode', () => {
    // La vérification est désormais déléguée à /api/auth/verify-mfa (clé
    // service, jamais exposée au client) — le secret ne transite plus
    // jamais côté navigateur. On mock donc fetch plutôt que Supabase.
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    it('retourne true quand le serveur valide le code', async () => {
      global.fetch = vi.fn().mockResolvedValueOnce({ ok: true }) as unknown as typeof fetch;

      const result = await verifyTOTPCode('user-123', '123456');
      expect(result).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith('/api/auth/verify-mfa', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ userId: 'user-123', token: '123456' }),
      }));
    });

    it('retourne false quand le serveur rejette le code', async () => {
      global.fetch = vi.fn().mockResolvedValueOnce({ ok: false }) as unknown as typeof fetch;

      const result = await verifyTOTPCode('user-123', '000000');
      expect(result).toBe(false);
    });

    it('retourne false si la requête échoue', async () => {
      global.fetch = vi.fn().mockRejectedValueOnce(new Error('network error')) as unknown as typeof fetch;

      const result = await verifyTOTPCode('user-123', '123456');
      expect(result).toBe(false);
    });
  });

  describe('isMFAEnabled', () => {
    it('retourne true si MFA activé', async () => {
      mockSingle.mockResolvedValueOnce({ data: { enabled: true, secret: 'abc' } });
      expect(await isMFAEnabled('user-123')).toBe(true);
    });

    it('retourne false si MFA désactivé', async () => {
      mockSingle.mockResolvedValueOnce({ data: { enabled: false, secret: 'abc' } });
      expect(await isMFAEnabled('user-123')).toBe(false);
    });

    it('retourne false si pas de données', async () => {
      mockSingle.mockResolvedValueOnce({ data: null });
      expect(await isMFAEnabled('user-123')).toBe(false);
    });
  });

  describe('setupTOTP', () => {
    // Le secret est généré côté serveur : le client appelle la route et
    // relaie la réponse telle quelle.
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    it('renvoie le secret, l’URI et le QR code fournis par le serveur', async () => {
      const payload = {
        secret: 'JBSWY3DPEHPK3PXP',
        uri: 'otpauth://totp/GCFI%20Telecom:test@gcfi-rca.com',
        qrCode: 'data:image/png;base64,AAAA',
      };
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => payload,
      }) as unknown as typeof fetch;

      const result = await setupTOTP();

      expect(result).toEqual(payload);
      expect(global.fetch).toHaveBeenCalledWith('/api/auth/mfa/setup', { method: 'POST' });
    });

    it('lève une erreur quand le serveur refuse', async () => {
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Le MFA est déjà activé' }),
      }) as unknown as typeof fetch;

      await expect(setupTOTP()).rejects.toThrow('Le MFA est déjà activé');
    });
  });
});
