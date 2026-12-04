import { sign } from 'node:crypto';

export function signMusicKitToken(teamId: string, keyId: string, privateKey: string, now = Math.floor(Date.now() / 1000)) {
  const exp = now + 60 * 60 * 24 * 179;
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const input = `${encode({ alg: 'ES256', kid: keyId })}.${encode({ iss: teamId, iat: now, exp })}`;
  const signature = sign('sha256', Buffer.from(input), {
    key: privateKey.replace(/\\n/g, '\n'), dsaEncoding: 'ieee-p1363',
  }).toString('base64url');
  return { token: `${input}.${signature}`, exp };
}

export function canAddToAppleLibrary() {
  return !!(process.env.MUSICKIT_TEAM_ID && process.env.MUSICKIT_KEY_ID && process.env.MUSICKIT_PRIVATE_KEY);
}
