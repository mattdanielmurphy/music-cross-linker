'use client';
import { SiSpotify } from 'react-icons/si';
import { useMuzak } from '../MuzakProvider';

/**
 * Loading placeholder shown in place of a PlatformButton while its match is
 * still being resolved. Renders in the same shape/styling as the real button
 * (icon + platform color) so the button appears instantly and just shows a
 * spinner where the match info will go, instead of popping in late.
 */
export default function LoadingChip({ platform }: { platform?: 'spotify' | 'apple_music' }) {
  const { muzak } = useMuzak();
  const spotify = platform === 'spotify';
  const showMuzak = platform === 'apple_music' && muzak;
  const className = spotify ? 'spotify' : showMuzak ? 'muzak' : '';

  return (
    <div
      className={`btn-link ${className}`}
      style={{ opacity: 0.7, cursor: 'default' }}
    >
      {showMuzak ? <img src="/muzak-icon.png" alt="Muzak" width={28} height={28} /> :
        spotify ? <SiSpotify size={28} style={{ flexShrink: 0 }} /> : <span className="spinner" aria-hidden="true" />}
      <span>Searching{platform ? '…' : ' for a match…'}</span>
    </div>
  );
}
