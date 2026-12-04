'use client';
import { useEffect, useRef, useState } from 'react';
import { IconLibraryPlus } from '@tabler/icons-react';
import { parseAppleLibraryUrl } from '../../lib/appleLibrary';
import { loadMusicKit } from '../../lib/musicKitClient';

export default function AppleLibraryButton({ url, muzak, canAdd }: { url: string; muzak: boolean; canAdd: boolean }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { setStatus(''); return () => clearTimeout(timer.current); }, [url, muzak]);
  const item = parseAppleLibraryUrl(url);
  if (!item || (!muzak && !canAdd)) return null;
  const label = busy ? 'Adding…' : status || 'Add to library';
  const sent = () => {
    setBusy(true); setStatus('');
    timer.current = setTimeout(() => { setBusy(false); setStatus('Sent to Muzak'); }, 800);
  };
  const add = async () => {
    setBusy(true); setStatus('');
    try {
      const [response, kit] = await Promise.all([fetch('/api/musickit-token'), loadMusicKit()]);
      if (!response.ok) throw new Error('Apple Music library access is unavailable.');
      const { developerToken } = await response.json();
      const music = await kit.configure({ developerToken, app: { name: 'Slub Music', build: '1' } });
      await music.authorize();
      await music.api.music('/v1/me/library', { [`ids[${item.kind}]`]: item.id }, { fetchOptions: { method: 'POST' } });
      setStatus('Added to your library ✓');
    } catch {
      setStatus('Couldn’t add to Apple Music. Sign-in may have been canceled.');
    } finally { setBusy(false); }
  };
  return <div className="apple-library" aria-live="polite">
    {muzak ? <a className="library-button" href={`muzak://add?url=${encodeURIComponent(url)}`} onClick={(event) => { if (event.defaultPrevented) return; if (busy) { event.preventDefault(); return; } sent(); }}><IconLibraryPlus size={18} />{label}</a>
      : <button className="library-button" type="button" disabled={busy} onClick={add}><IconLibraryPlus size={18} />{busy || !status || status.startsWith('Added') ? label : 'Add to library'}</button>}
    {status.startsWith('Couldn') && <p className="apple-action-status">{status}</p>}
  </div>;
}
