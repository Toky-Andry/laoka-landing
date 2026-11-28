import { getPool } from './db';

// Un téléchargement = un clic sur « Télécharger » depuis la page /merci/.
export type DownloadInput = { platform: string; version: string };

export type DownloadRow = {
  id: number;
  platform: string;
  version: string;
  created_at: Date;
};

export const PLATFORMS = ['android'] as const;

// Renvoie l’entrée nettoyée, ou null si elle est invalide.
export function parseDownload(body: unknown): DownloadInput | null {
  if (!body || typeof body !== 'object') return null;
  const { platform, version } = body as Record<string, unknown>;
  const p = typeof platform === 'string' ? platform.trim().toLowerCase() : '';
  const v = typeof version === 'string' ? version.trim() : '';
  if (!PLATFORMS.includes(p as (typeof PLATFORMS)[number])) return null;
  if (!v || v.length > 32) return null;
  return { platform: p, version: v };
}

export async function recordDownload(input: DownloadInput): Promise<DownloadRow> {
  const { rows } = await getPool().query<DownloadRow>(
    'insert into downloads (platform, version) values ($1, $2) returning id, platform, version, created_at',
    [input.platform, input.version],
  );
  return rows[0];
}

export async function listDownloads(limit = 20): Promise<DownloadRow[]> {
  const { rows } = await getPool().query<DownloadRow>(
    'select id, platform, version, created_at from downloads order by created_at desc, id desc limit $1',
    [limit],
  );
  return rows;
}

export async function countDownloads(): Promise<number> {
  const { rows } = await getPool().query<{ total: number }>(
    'select count(*)::int as total from downloads',
  );
  return rows[0]?.total ?? 0;
}