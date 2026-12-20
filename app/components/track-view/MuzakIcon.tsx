/** Muzak's small-size master (AppIcon.icns, icon_32x32@2x). Version the URL for cached shares. */
export default function MuzakIcon({ alt = '' }: { alt?: string }) {
  return <img src="/muzak-icon.png?v=stamp" alt={alt} width={28} height={28} style={{ flexShrink: 0 }} />;
}
