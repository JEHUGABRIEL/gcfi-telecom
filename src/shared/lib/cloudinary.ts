// ================================================================
// GCFI — Intégration Cloudinary
// Cloud name UNIQUEMENT depuis les variables d'env
// Ne jamais mettre de valeurs en dur ici
//
// L'envoi est signé par `/api/upload/signature`. Un preset non signé laissait
// le nom du preset dans le bundle : n'importe qui pouvait remplir le compte
// d'images. La signature exige le secret API, qui reste côté serveur.
// ================================================================

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? '';

if (!CLOUD_NAME) {
  console.warn('[Cloudinary] Variable NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME manquante.');
}

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
}

/** Demande une signature au serveur. Refus si la session est absente. */
async function getUploadSignature(folder: string): Promise<UploadSignature> {
  const response = await fetch('/api/upload/signature', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder }),
  });

  if (!response.ok) {
    let message = `Envoi refusé (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.error === 'string') message = data.error;
    } catch {
      // Réponse sans JSON : le message générique suffit.
    }
    throw new Error(message);
  }

  return response.json();
}

// ✅ Types MIME autorisés — bloque tout fichier non-image
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
// ✅ Taille max : 5 Mo
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export interface CloudinaryResult {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
}

export async function uploadToCloudinary(
  file: File,
  folder = 'gcfi',
  onProgress?: (pct: number) => void
): Promise<CloudinaryResult> {
  // ✅ Validation type MIME
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(`Type de fichier non autorisé : ${file.type}. Utilisez JPEG, PNG, WebP ou GIF.`);
  }
  // ✅ Validation taille
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error(`Fichier trop volumineux (${(file.size / 1024 / 1024).toFixed(1)} Mo). Maximum : 5 Mo.`);
  }

  const signature = await getUploadSignature(folder);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signature.apiKey);
  formData.append('timestamp', String(signature.timestamp));
  formData.append('signature', signature.signature);
  formData.append('folder', signature.folder);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`);

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
    }

    xhr.onload = () => {
      if (xhr.status === 200) resolve(JSON.parse(xhr.responseText));
      else reject(new Error(`Cloudinary error ${xhr.status}: ${xhr.responseText}`));
    };
    xhr.onerror = () => {
      // Un XHR qui échoue sans statut HTTP vient presque toujours d'un blocage
      // navigateur (CSP connect-src) ou d'une coupure réseau : donner une piste
      // actionnable au lieu d'un message « réseau » générique.
      const cspHint = typeof window !== 'undefined' && window.location.protocol.startsWith('http')
        ? " — vérifiez votre connexion ; si l'erreur persiste, le CSP (connect-src) doit autoriser api.cloudinary.com"
        : '';
      reject(new Error(`Erreur réseau Cloudinary${cspHint}`));
    };
    xhr.send(formData);
  });
}

export function getOptimizedUrl(
  publicId: string,
  options: { width?: number; height?: number; quality?: number; format?: string } = {}
): string {
  const { width = 800, height, quality = 'auto', format = 'auto' } = options;
  const transforms = [
    `q_${quality}`, `f_${format}`, `w_${width}`,
    height ? `h_${height}` : '', 'c_fill',
  ].filter(Boolean).join(',');
  // Lecture à l'appel : la valeur peut être définie après le chargement du module
  // (tests, configuration chargée à chaud).
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || CLOUD_NAME;
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transforms}/${publicId}`;
}


