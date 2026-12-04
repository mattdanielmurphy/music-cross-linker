type MusicKitInstance = {
  authorize(): Promise<string>;
  api: { music(path: string, parameters: Record<string, string>, options: { fetchOptions: { method: string } }): Promise<unknown> };
};
type MusicKitGlobal = { configure(options: { developerToken: string; app: { name: string; build: string } }): Promise<MusicKitInstance> | MusicKitInstance };
declare global { interface Window { MusicKit?: MusicKitGlobal } }
let loading: Promise<MusicKitGlobal> | undefined;

export function loadMusicKit() {
  if (window.MusicKit) return Promise.resolve(window.MusicKit);
  if (!loading) loading = new Promise<MusicKitGlobal>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js';
    script.async = true;
    const timeout = window.setTimeout(() => failed(), 15000);
    const cleanup = () => {
      clearTimeout(timeout);
      document.removeEventListener('musickitloaded', ready);
    };
    const ready = () => { if (window.MusicKit) { cleanup(); resolve(window.MusicKit); } };
    const failed = () => { cleanup(); script.remove(); loading = undefined; reject(new Error('MusicKit could not load. Please try again.')); };
    document.addEventListener('musickitloaded', ready);
    script.onload = ready;
    script.onerror = failed;
    document.head.appendChild(script);
  });
  return loading;
}
