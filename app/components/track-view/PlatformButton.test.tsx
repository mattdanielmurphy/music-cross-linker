import { expect, mock, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

const player = { ready: true, appleDevice: true, muzak: true, preference: 'yes', remember() {} };
mock.module('../MuzakProvider', () => ({ useMuzak: () => player }));
mock.module('next/navigation', () => ({ useRouter: () => ({}) }));
const { default: PlatformButton } = await import('./PlatformButton');
const { default: LoadingChip } = await import('./LoadingChip');

const url = 'https://music.apple.com/ca/album/sugar-rum-cherry-dance-of-the-sugar-plum-fairy/1655984531?i=1655984535';
const search = 'https://music.apple.com/ca/search?term=Sugar';
function button(matched: boolean) {
  const candidate = {
    candidate_url: matched ? url : search,
    source: matched ? 'itunes_api' : 'apple_fallback',
    title: 'Sugar Rum Cherry',
    artist: 'Duke Ellington',
  };
  return renderToStaticMarkup(
    <PlatformButton platform="apple_music" className="apple" noMatchLabel="Search Apple Music"
      url={candidate.candidate_url} candidates={[candidate]} matchedBy={matched ? 'auto' : null}
      entityId="track" isExplicitSource={false} canAddToLibrary />
  );
}

test('Muzak preferences apply to playback, add, pending and missing matches', () => {
  const match = button(true);
  const missing = button(false);
  const pending = renderToStaticMarkup(<LoadingChip platform="apple_music" />);
  for (const html of [match, missing, pending]) {
    expect(html).toContain('/muzak-icon.png?v=stamp');
    expect(html).not.toMatch(/Apple Music|href="https:\/\/music.apple.com|btn-link apple/);
  }
  expect(match).toContain('muzak://open?url=' + encodeURIComponent(url));
  expect(match).toContain('muzak://add?url=' + encodeURIComponent(url));
  expect(missing).toContain('Find a match for Muzak');
  expect(missing).not.toContain('muzak://');
});

test('no competing player flashes before hydration and other listeners keep their link', () => {
  try {
    player.ready = false;
    player.muzak = false;
    expect(button(true)).not.toContain('btn-link apple');
    player.ready = true;
    expect(button(true)).toContain('href="' + url + '"');
    expect(button(false)).toContain('Search Apple Music');
  } finally {
    player.ready = player.muzak = true;
  }
});
