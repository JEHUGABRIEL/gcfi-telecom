import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/shared/lib/supabase-server';

// Signature d'upload Cloudinary.
//
// Le preset non signé laissait le nom du preset dans le bundle : n'importe qui
// pouvait poster des images dans le compte. La signature, elle, exige le secret
// API côté serveur, donc une session valide ne suffit plus — il faut aussi
// passer par cette route.
//
// Le dossier est signé avec l'horodatage : Cloudinary refuse un envoi dont un
// paramètre signé a changé.

const FOLDER_PATTERN = /^gcfi(\/[a-z0-9_-]{1,40}){0,3}$/;

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  let body: { folder?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    // Corps absent ou illisible : on retombe sur le dossier par défaut.
  }

  const requested = typeof body.folder === 'string' ? body.folder.trim() : '';
  const folder = FOLDER_PATTERN.test(requested) ? requested : 'gcfi';

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret || apiSecret.startsWith('your_')) {
    console.error('[upload] Configuration Cloudinary incomplète');
    return NextResponse.json({ error: 'Configuration serveur invalide' }, { status: 500 });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex');

  return NextResponse.json({ cloudName, apiKey, timestamp, signature, folder });
}
