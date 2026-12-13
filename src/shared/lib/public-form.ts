import type { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SITE_URL } from './site-url';
import { callerIp, ipKey, emailKey, consumeRateLimit } from './auth-rate-limit';

// ---------------------------------------------------------------------------
// Écriture des formulaires publics
// ---------------------------------------------------------------------------
// Les formulaires (devis, newsletter, témoignages) n'écrivent plus directement
// en base depuis le navigateur : la clé publique et les policies RLS laissaient
// n'importe qui remplir les tables sans limite. Ils passent par des routes API
// qui valident les champs, imposent les valeurs sensibles (`status`, `lang`) et
// appliquent un quota par IP et par email.
// ---------------------------------------------------------------------------

// Valeurs acceptées par la contrainte CHECK de `quotes.service_type`.
// Les libellés anglais du site sont ramenés sur la valeur française stockée.
const SERVICE_TYPES = [
  'Réseau LAN/WAN',
  'Fibre Optique',
  'Vidéosurveillance',
  'WiFi / Hotspot',
  'Starlink',
  'Cybersécurité',
  'Développement App',
  'Formation',
  'Business Or',
  'Autre',
] as const;

const SERVICE_TYPE_ALIASES: Record<string, (typeof SERVICE_TYPES)[number]> = {
  'LAN/WAN Network': 'Réseau LAN/WAN',
  'Fiber Optics': 'Fibre Optique',
  CCTV: 'Vidéosurveillance',
  Cybersecurity: 'Cybersécurité',
  'App Development': 'Développement App',
  Training: 'Formation',
  Other: 'Autre',
};

/** Ramène un libellé de service sur une valeur acceptée par la base, ou null. */
export function normalizeServiceType(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if ((SERVICE_TYPES as readonly string[]).includes(trimmed)) return trimmed;
  return SERVICE_TYPE_ALIASES[trimmed] ?? null;
}

/** Adresses de confiance : les liens envoyés ne doivent pas sortir du site. */
const ALLOWED_ORIGINS = [
  SITE_URL,
  'http://localhost:3000', 'http://127.0.0.1:3000',
  'http://localhost:3001', 'http://127.0.0.1:3001',
];

/**
 * Refuse une origine étrangère. Une requête sans en-tête Origin (script,
 * curl) passe : ce contrôle vise le navigateur d'un site tiers, pas les bots —
 * ceux-là sont arrêtés par le quota.
 */
export function isAllowedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  return ALLOWED_ORIGINS.includes(origin);
}

/**
 * Client d'écriture.
 *
 * La clé service est préférée : elle permet d'écrire alors que les policies
 * d'insertion publiques ont été retirées (voir la migration). Si elle manque —
 * cas du poste local avec des valeurs d'exemple — on retombe sur la clé
 * publique pour ne pas rendre les formulaires inutilisables.
 */
export function createWriteClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const usableServiceKey = serviceKey && !serviceKey.startsWith('your_') ? serviceKey : null;

  if (!url || !(usableServiceKey || anonKey)) return null;

  if (!usableServiceKey) {
    console.warn('[public-form] SUPABASE_SERVICE_ROLE_KEY absent — écriture avec la clé publique, quota désactivé.');
  }

  return createClient(url, usableServiceKey ?? anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface LimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/** Quota par adresse IP, pour un préfixe de compteur donné. */
export async function limitByIp(
  prefix: string,
  request: NextRequest,
  limit: number,
  windowSeconds: number
): Promise<LimitResult> {
  return consumeRateLimit(ipKey(prefix, callerIp(request)), limit, windowSeconds);
}

/** Quota par destinataire. L'email est haché avant de servir de clé. */
export async function limitByEmail(
  prefix: string,
  email: string,
  limit: number,
  windowSeconds: number
): Promise<LimitResult> {
  return consumeRateLimit(emailKey(prefix, email), limit, windowSeconds);
}

/** Lecture du corps JSON, ou null s'il est absent ou mal formé. */
export async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Réponse 429 homogène avec les autres routes publiques. */
export function rateLimited(retryAfterSeconds: number): Response {
  return new Response(
    JSON.stringify({ error: 'Trop de demandes. Réessayez plus tard.' }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(Math.max(1, retryAfterSeconds)),
      },
    }
  );
}

/** Réponse JSON courte. */
export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
