import { describe, expect, test } from 'bun:test';
import { generateKeyPairSync, verify } from 'node:crypto';
import { parseAppleLibraryUrl } from './appleLibrary';
import { signMusicKitToken } from './musickitToken';

describe('Apple library URL parsing', () => {
  test('song query takes precedence over the album path', () => {
    expect(parseAppleLibraryUrl('https://music.apple.com/ca/album/test/123?i=456')).toEqual({ kind: 'songs', id: '456' });
  });
  test('albums, songs, and playlists', () => {
    expect(parseAppleLibraryUrl('https://music.apple.com/us/album/test/123/')).toEqual({ kind: 'albums', id: '123' });
    expect(parseAppleLibraryUrl('https://music.apple.com/us/song/test/456')).toEqual({ kind: 'songs', id: '456' });
    expect(parseAppleLibraryUrl('https://music.apple.com/us/playlist/test/pl.abc-123')).toEqual({ kind: 'playlists', id: 'pl.abc-123' });
  });
  test('search, invalid IDs, and other hosts cannot be added', () => {
    for (const url of ['invalid', 'https://evil.com/album/a/123', 'https://music.apple.com/search?term=test', 'https://music.apple.com/us/album/a/nope']) expect(parseAppleLibraryUrl(url)).toBeNull();
  });
});

test('developer JWT has the Apple claims and a valid P-256 signature, including escaped PEM', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  for (const key of [pem, pem.replace(/\n/g, '\\n')]) {
    const { token, exp } = signMusicKitToken('test-team', 'test-key', key, 1700000000);
    const [header, payload, signature] = token.split('.');
    expect(JSON.parse(Buffer.from(header, 'base64url'))).toEqual({ alg: 'ES256', kid: 'test-key' });
    expect(JSON.parse(Buffer.from(payload, 'base64url'))).toEqual({ iss: 'test-team', iat: 1700000000, exp });
    expect(exp - 1700000000).toBeLessThanOrEqual(180 * 86400);
    expect(Buffer.from(signature, 'base64url').length).toBe(64);
    expect(verify('sha256', Buffer.from(`${header}.${payload}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))).toBe(true);
  }
});
