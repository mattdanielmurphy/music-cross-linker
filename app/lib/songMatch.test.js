import { expect, test } from 'bun:test';
import { matchesSongTitle, slugify } from './slugify';

test('Muzak shares keep subtitles and reject a different named version', () => {
  const title = 'Sugar Rum Cherry (Dance of the Sugar-Plum Fairy)';
  const slug = 'sugar-rum-cherry-dance-of-the-sugar-plum-fairy';
  expect(matchesSongTitle(title, slug)).toBe(true);
  expect(matchesSongTitle('Sugar Rum Cherry (Live)', slug)).toBe(false);
  expect(matchesSongTitle('Sugar Rum Cherry', slug)).toBe(false);
  expect(matchesSongTitle(title, 'sugar-rum-cherry')).toBe(true);
  expect(matchesSongTitle('(I Can’t Get No) Satisfaction', 'i-cant-get-no-satisfaction')).toBe(true);
  expect(matchesSongTitle('Get Lucky (feat. Pharrell Williams)', 'get-lucky')).toBe(true);
  expect(matchesSongTitle('Song (Live)', slugify('Song (Acoustic)'))).toBe(false);
});

test('expanded edition wins the first search and preview misses stop after one request', async () => {
  const { mock, spyOn } = await import('bun:test');
  mock.module('./db', () => ({ default: () => { throw Error('unexpected database query'); } }));
  const { lookupSong } = await import('./urlResolver');
  const title = 'Sugar Rum Cherry (Dance of the Sugar-Plum Fairy)';
  const song = { artistName: 'Duke Ellington', trackName: title, kind: 'song', trackViewUrl: 'https://music.apple.com/ca/song/1655984535' };
  const fetcher = spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ results: [
    { ...song, collectionName: 'Three Suites' },
    { ...song, collectionName: 'The Nutcracker Suite (Expanded Edition)' },
  ] })).mockResolvedValueOnce(Response.json({ results: [] }));
  try {
    const lookup = () => lookupSong('duke-ellington', 'the-nutcracker-suite-expanded-edition', slugify(title), 'CA', true);
    expect(await lookup()).toMatchObject({ title, artist: 'Duke Ellington', album: 'The Nutcracker Suite (Expanded Edition)' });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(await lookup()).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(2);
  } finally {
    fetcher.mockRestore();
    mock.restore();
  }
});
