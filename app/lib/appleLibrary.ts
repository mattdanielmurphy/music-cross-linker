export function parseAppleLibraryUrl(value: string): { kind: 'songs' | 'albums' | 'playlists'; id: string } | null {
  try {
    const url = new URL(value);
    if (!/^(geo\.)?music\.apple\.com$/i.test(url.hostname) || url.protocol !== 'https:') return null;
    const song = url.searchParams.get('i');
    if (song && /^\d+$/.test(song)) return { kind: 'songs', id: song };
    const parts = url.pathname.split('/').filter(Boolean);
    const id = parts.at(-1) || '';
    if (parts.includes('playlist') && /^pl\.[\w.-]+$/.test(id)) return { kind: 'playlists', id };
    if (parts.includes('album') && /^\d+$/.test(id)) return { kind: 'albums', id };
    if (parts.includes('song') && /^\d+$/.test(id)) return { kind: 'songs', id };
    return null;
  } catch { return null; }
}
