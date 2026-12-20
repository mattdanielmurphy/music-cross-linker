'use client';
import { useState, useEffect, useRef, type MouseEvent } from 'react';
import { useMuzak } from '../MuzakProvider';
import LoadingChip from './LoadingChip';
import { isAlbumUrl } from '../../lib/slugify';
import { parseAppleLibraryUrl } from '../../lib/appleLibrary';
import AppleLibraryButton from './AppleLibraryButton';
import { IconAlertTriangle, IconCheck } from '@tabler/icons-react';
import CandidateList from './CandidateList';

import { cleanYouTubeTitle } from '../../lib/youtube/titleParser';
import { SiSpotify, SiApple } from 'react-icons/si';
import { useDynamicTheme } from './DynamicThemeProvider';

const ICONS: Record<string, any> = {
  spotify: SiSpotify,
  apple_music: SiApple,
};

const cleanTitle = (title: string | null | undefined) => (title ? cleanYouTubeTitle(title) : '');
const isNoMatch = (c: any) => !c || (typeof c.source === 'string' && c.source.endsWith('_fallback'));
const isLowConfidence = (c: any) => c && c.confidence != null && Number(c.confidence) < 1 && !isNoMatch(c);

export default function PlatformButton({
  platform,
  className,
  noMatchLabel,
  url,
  candidates,
  matchedBy,
  entityId,
  isExplicitSource,
  initialQuery,
  uncertain,
  canAddToLibrary = false,
}: {
  platform: 'spotify' | 'apple_music';
  className: string;
  noMatchLabel: string;
  url: string;
  candidates: any[];
  matchedBy: string | null;
  entityId: string;
  isExplicitSource: boolean;
  initialQuery?: string;
  uncertain?: boolean;
  canAddToLibrary?: boolean;
}) {
  const { preference, appleDevice, ready, muzak: prefersMuzak, remember } = useMuzak();
  const [probing, setProbing] = useState(false);
  const probeCleanup = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => probeCleanup.current?.(), []);
  const [currentUrl, setCurrentUrl] = useState(url);
  const [currentMatchedBy, setCurrentMatchedBy] = useState(matchedBy);
  const [currentUncertain, setCurrentUncertain] = useState(!!uncertain);
  // Tracks a freshly-picked candidate (from the "Not Right?" list) directly,
  // since it may not exist in the `candidates` prop below — that's just a
  // stale snapshot taken at the initial server render and never refetched.
  const [pickedCandidate, setPickedCandidate] = useState<any>(null);
  const { loadPaletteFromArtwork, reportPlatformMatch } = useDynamicTheme();

  const handleUpdateMatch = (_platform: string, newUrl: string, manual: boolean, candidate?: any, isUncertain?: boolean) => {
    setCurrentUrl(newUrl);
    setCurrentMatchedBy(manual ? 'manual' : null);
    setPickedCandidate(candidate || null);
    setCurrentUncertain(!!isUncertain);
    if (candidate?.thumbnail_url) {
      loadPaletteFromArtwork(candidate.thumbnail_url);
    }
    if (candidate) {
      const isAlbum = isAlbumUrl(newUrl);
      reportPlatformMatch({
        platform,
        url: newUrl,
        entityType: isAlbum ? 'album' : 'track',
        artworkUrl: candidate.thumbnail_url || null,
        confidence: candidate.confidence,
      });
    }
  };

  const active = pickedCandidate || candidates.find((c: any) => c.candidate_url === currentUrl) || candidates[0];

  useEffect(() => {
    if (active) {
      const isAlbum = isAlbumUrl(active.candidate_url);
      reportPlatformMatch({
        platform,
        url: active.candidate_url || currentUrl,
        entityType: isAlbum ? 'album' : 'track',
        artworkUrl: active.thumbnail_url || null,
        confidence: active.confidence,
      });
    }
  }, [active, platform, currentUrl, reportPlatformMatch]);
  const Icon = ICONS[platform];
  const apple = platform === 'apple_music';
  const appleMatch = apple && !isNoMatch(active) && !!parseAppleLibraryUrl(currentUrl);
  const muzak = apple && prefersMuzak;
  const muzakSearch = muzak && !appleMatch;
  const openUrl = `muzak://open?url=${encodeURIComponent(currentUrl)}`;
  const probe = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!appleMatch || !appleDevice || preference !== null) return;
    event.preventDefault();
    if (probing) return;
    setProbing(true);
    let left = false;
    const gone = () => { left = true; };
    const hidden = () => { if (document.visibilityState === 'hidden') gone(); };
    window.addEventListener('blur', gone);
    window.addEventListener('pagehide', gone);
    document.addEventListener('visibilitychange', hidden);
    const frame = document.createElement('iframe');
    frame.style.display = 'none';
    frame.src = openUrl;
    document.documentElement.appendChild(frame);
    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('blur', gone);
      window.removeEventListener('pagehide', gone);
      document.removeEventListener('visibilitychange', hidden);
      frame.remove();
    };
    const timer = setTimeout(() => {
      cleanup(); setProbing(false);
      remember(left ? 'yes' : 'no');
      if (!left) window.location.href = currentUrl;
    }, 1000);
    probeCleanup.current = cleanup;
  };

  // A remembered player is local to this browser. Don't flash another app during hydration.
  if (apple && !ready) return <LoadingChip platform={platform} />;

  return (
    <div>
      {!muzakSearch && <a href={muzak ? openUrl : currentUrl} onClick={probe} aria-busy={probing} aria-label={muzak ? 'Open in Muzak' : undefined} className={`btn-link ${muzak ? 'muzak' : className}`} target={muzak ? undefined : '_blank'} rel="noopener noreferrer">
        {muzak ? <img src="/muzak-icon.png" alt="" width={28} height={28} style={{ flexShrink: 0 }} /> : <Icon size={28} style={{ flexShrink: 0 }} />}
        {isNoMatch(active) ? (
          <span>{noMatchLabel}</span>
        ) : (
          <>
            {active.thumbnail_url && <img src={active.thumbnail_url} alt="" style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'cover', flexShrink: 0 }} />}
            <div style={{ flex: 1, minWidth: 0, textAlign: 'left', overflow: 'hidden' }}>
              {(muzak || probing) && <div className="apple-open-label" role="status">{probing ? 'Opening…' : 'Open in Muzak'}</div>}
              <div style={{ fontWeight: 'bold', fontSize: '0.9rem', overflowWrap: 'anywhere' }}>{cleanTitle(active.title)}</div>
              <div style={{ fontWeight: 'normal', fontSize: '0.8rem', opacity: 0.8, overflowWrap: 'anywhere' }}>{active.artist}</div>
            </div>
          </>
        )}
      </a>}
      {appleMatch && <AppleLibraryButton url={currentUrl} muzak={muzak} canAdd={canAddToLibrary} />}
      {currentMatchedBy === 'manual' && (
        <div style={{ fontSize: '0.8em', color: 'green', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <IconCheck size={14} /> Matched by a human
        </div>
      )}
      {currentMatchedBy === 'manual' && currentUncertain && (
        <div style={{ fontSize: '0.8em', color: '#b8860b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <IconAlertTriangle size={14} /> Not quite right — closest available match
        </div>
      )}
      {currentMatchedBy !== 'manual' && isLowConfidence(active) && (
        <div style={{ fontSize: '0.8em', color: '#b8860b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <IconAlertTriangle size={14} /> Uncertain match — might be wrong
        </div>
      )}
      {entityId && (!isExplicitSource || muzakSearch) && (
        <CandidateList platform={platform} candidates={candidates} entityId={entityId} currentUrl={currentUrl} onUpdateMatch={handleUpdateMatch} initialQuery={initialQuery} isNoMatch={isNoMatch(active) || muzakSearch} muzakSearch={muzakSearch} />
      )}
      {apple && appleDevice && !probing && (
        <div className="apple-alternatives">
          {muzak ? <button type="button" onClick={() => remember('no')}>Not using Muzak?</button>
            : <button type="button" onClick={() => remember('yes')}>Use Muzak</button>}
        </div>
      )}
    </div>
  );
}
