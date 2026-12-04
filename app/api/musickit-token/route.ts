import { canAddToAppleLibrary, signMusicKitToken } from '../../lib/musickitToken';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
let cached: ReturnType<typeof signMusicKitToken> | undefined;

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  if (!canAddToAppleLibrary()) return Response.json({ error: 'Apple Music library access is unavailable.' }, { status: 503, headers });
  try {
    if (!cached || cached.exp < Date.now() / 1000 + 86400) {
      cached = signMusicKitToken(process.env.MUSICKIT_TEAM_ID!, process.env.MUSICKIT_KEY_ID!, process.env.MUSICKIT_PRIVATE_KEY!);
    }
    return Response.json({ developerToken: cached.token }, { headers });
  } catch {
    return Response.json({ error: 'Apple Music library access is unavailable.' }, { status: 503, headers });
  }
}
