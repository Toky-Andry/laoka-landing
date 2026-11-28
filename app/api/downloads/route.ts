import { NextResponse } from 'next/server';
import { countDownloads, listDownloads, parseDownload, recordDownload } from '@/lib/downloads';

// POST /api/downloads/ : note un téléchargement lancé depuis la page /merci/.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'JSON invalide' }, { status: 400 });
  }
  const input = parseDownload(body);
  if (!input) return NextResponse.json({ error: 'platform ou version invalide' }, { status: 400 });
  try {
    return NextResponse.json({ download: await recordDownload(input) }, { status: 201 });
  } catch (error) {
    console.error('downloads: insertion impossible', error);
    return NextResponse.json({ error: 'Base de données indisponible' }, { status: 500 });
  }
}

// GET /api/downloads/ : les derniers téléchargements et le total.
export async function GET() {
  try {
    const [downloads, total] = await Promise.all([listDownloads(), countDownloads()]);
    return NextResponse.json({ downloads, total });
  } catch (error) {
    console.error('downloads: lecture impossible', error);
    return NextResponse.json({ error: 'Base de données indisponible' }, { status: 500 });
  }
}