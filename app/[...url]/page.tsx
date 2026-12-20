import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getRecordBySlug, findRecordByTargetUrlOrVideo } from '../lib/slugStore';
import TrackView, { PendingTrack } from '../components/track-view/TrackView';
import ResolvingRedirect from '../components/ResolvingRedirect';
import {
  formatSlug,
  parseMusicTitle,
  buildPageTitle,
  buildPageDescription,
  extractVideoId,
} from '../lib/youtube/titleParser';
import { lookupSong, resolveBestMediaMetadata } from '../lib/urlResolver';
import { normalizeSegment, slugify } from '../lib/slugify';

const MUSIC_HOSTS = ['youtube.com', 'youtu.be', 'music.apple.com', 'spotify.com', 'soundcloud.com'];

/** Derive the first paint from the link itself, without waiting for a catalog or database. */
function parseSongPath(segments: string[]) {
  if (segments.length !== 3 || segments[0] === 'album') return null;
  const parts = segments[0] === 'track' ? [segments[1], '', segments[2]] : segments;
  const [artist, album, title] = parts.map(normalizeSegment);
  return { artist, album, title, slugKey: [artist, album, title].join('/') };
}

type SongPath = NonNullable<ReturnType<typeof parseSongPath>>;
type SearchParams = Record<string, string | string[] | undefined>;

async function songNames(path: SongPath, record: ReturnType<typeof getRecordBySlug>) {
  // Deeper fallback searches belong to the Apple button alone. They must
  // never delay the player, other services or a messaging app's preview.
  const song = record ? null : await lookupSong(path.artist, path.album || null, path.title, 'CA', true);
  return {
    artist: record?.artistName || song?.artist || formatSlug(path.artist),
    track: record?.title || song?.title || formatSlug(path.title),
    album: song?.album ? slugify(song.album) : path.album,
    artwork: song?.artwork || null,
  };
}

async function SongPage({ path, record, videoId, searchParams }: {
  path: SongPath;
  record: ReturnType<typeof getRecordBySlug>;
  videoId?: string;
  searchParams: SearchParams;
}) {
  const { artist, track, album } = await songNames(path, record);
  return <TrackView artist={artist} track={track} album={album} videoId={videoId} sourceUrl={record?.targetUrl}
    searchParams={{ ...searchParams, type: 'track' }} />;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ url: string[] }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const urlSegments = resolvedParams.url || [];

  const rawJoined = urlSegments.join('/');
  const isExternalUrl =
    urlSegments[0] === 'https:' ||
    urlSegments[0] === 'http:' ||
    MUSIC_HOSTS.some((h) => rawJoined.includes(h));

  if (isExternalUrl) {
    const videoIdFromParams = typeof resolvedSearchParams.v === 'string' ? resolvedSearchParams.v : null;
    const videoIdFromPath = extractVideoId(decodeURIComponent(rawJoined));
    const videoId = videoIdFromParams || videoIdFromPath;

    let canonicalUrl: string | null = null;
    try {
      let cleaned = decodeURIComponent(rawJoined).replace(/^(https?:\/*)+/i, 'https://');
      if (!cleaned.startsWith('http')) cleaned = 'https://' + cleaned;
      const u = new URL(cleaned);
      if (resolvedSearchParams) {
        for (const [k, v] of Object.entries(resolvedSearchParams)) {
          if (v !== undefined && k !== 'muzak') {
            u.searchParams.append(k, Array.isArray(v) ? v[0] : (v as string));
          }
        }
      }
      canonicalUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : u.toString();
    } catch {
      if (videoId) canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    }

    const record = findRecordByTargetUrlOrVideo(canonicalUrl, videoId);
    let artist = record?.artistName || null;
    let track = record?.title || null;
    const pageTitle = buildPageTitle(artist, track);
    const pageDescription = buildPageDescription(artist, track);

    const { imageUrl, imageWidth, imageHeight, videoId: resolvedVideoId } =
      await resolveBestMediaMetadata(artist, track, videoId || record?.videoId, canonicalUrl);

    return buildMeta(pageTitle, pageDescription, imageUrl, imageWidth, imageHeight, resolvedVideoId);
  }

  const songPath = parseSongPath(urlSegments);
  const slugKey = songPath?.slugKey || urlSegments.join('/');
  const record = getRecordBySlug(slugKey);

  let artist: string | null = null;
  let track: string | null = null;
  const fallbackVideoId = record?.videoId || null;
  let artwork: string | null | undefined;

  if (record) {
    artist = record.artistName;
    track = record.title;
  } else if (songPath) {
    ({ artist, track, artwork } = await songNames(songPath, record));
  } else if (urlSegments.length === 3 && urlSegments[0] === 'album') {
    artist = formatSlug(urlSegments[1]);
    track = formatSlug(urlSegments[2]);
  } else if (urlSegments.length === 2) {
    artist = formatSlug(urlSegments[0]);
    track = formatSlug(urlSegments[1]);
  } else if (urlSegments.length === 1) {
    const raw = urlSegments[0];
    const parsed = parseMusicTitle(raw);
    if (parsed) {
      artist = parsed.primary;
      track = parsed.secondary;
    } else {
      const isSlugLike = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(raw);
      track = isSlugLike ? formatSlug(raw) : raw;
    }
  }

  const pageTitle = buildPageTitle(artist, track);
  const pageDescription = buildPageDescription(artist, track);

  const { imageUrl, imageWidth, imageHeight, videoId: resolvedVideoId } =
    await resolveBestMediaMetadata(artist, track, fallbackVideoId, record?.targetUrl, artwork);

  return buildMeta(pageTitle, pageDescription, imageUrl, imageWidth, imageHeight, resolvedVideoId);
}

export default async function Page({ 
  params, 
  searchParams 
}: { 
  params: Promise<{ url: string[] }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const urlSegments = resolvedParams.url || [];

  const rawJoined = urlSegments.join('/');
  const isExternalUrl = urlSegments[0] === 'https:' || urlSegments[0] === 'http:' ||
    MUSIC_HOSTS.some(h => rawJoined.includes(h));

  if (isExternalUrl) {
    const videoIdFromParams = typeof resolvedSearchParams.v === 'string' ? resolvedSearchParams.v : null;
    const videoIdFromPath = extractVideoId(decodeURIComponent(rawJoined));
    const videoId = videoIdFromParams || videoIdFromPath;

    let canonicalUrl: string | null = null;
    try {
      let cleaned = decodeURIComponent(rawJoined).replace(/^(https?:\/*)+/i, 'https://');
      if (!cleaned.startsWith('http')) cleaned = 'https://' + cleaned;
      const u = new URL(cleaned);
      
      // Re-attach Next.js parsed search parameters (essential for Apple Music 'i' param)
      if (resolvedSearchParams) {
        for (const [k, v] of Object.entries(resolvedSearchParams)) {
          if (v !== undefined && k !== 'muzak') {
            u.searchParams.append(k, Array.isArray(v) ? v[0] : (v as string));
          }
        }
      }

      if (videoId) {
        canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
      } else {
        canonicalUrl = u.toString();
      }
    } catch {
      if (videoId) {
        canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
      }
    }

    if (!canonicalUrl && !videoId) {
      redirect('/');
    }

    const lookupUrl = canonicalUrl || `https://www.youtube.com/watch?v=${videoId}`;

    // Render instantly and resolve the slow lookups (Odesli, oEmbed) client-side
    // via /api/resolve-link, then redirect once resolved — this is what keeps
    // the initial load fast for links the app hasn't seen before.
    return <ResolvingRedirect lookupUrl={lookupUrl} videoId={videoId} />;
  }

  const songPath = parseSongPath(urlSegments);
  const slugKey = songPath?.slugKey || urlSegments.join('/');
  const record = getRecordBySlug(slugKey);

  const videoIdFromQuery = typeof resolvedSearchParams.v === 'string' ? resolvedSearchParams.v : null;

  if (songPath) {
    const videoId = videoIdFromQuery || record?.videoId;
    return (
      <Suspense fallback={<PendingTrack artist={record?.artistName || formatSlug(songPath.artist)}
        title={record?.title || formatSlug(songPath.title)} videoId={videoId} />}>
        <SongPage path={songPath} record={record} videoId={videoId} searchParams={resolvedSearchParams} />
      </Suspense>
    );
  }

  if (record) {
    return (
      <TrackView 
        artist={record.artistName} 
        track={record.title} 
        videoId={videoIdFromQuery || record.videoId} 
        sourceUrl={record.targetUrl} 
        searchParams={resolvedSearchParams} 
      />
    );
  }

  if (urlSegments.length === 1) {
    return <TrackView artist="" track={urlSegments[0]} searchParams={resolvedSearchParams} />;
  } else if (urlSegments.length === 2) {
    return <TrackView artist={urlSegments[0]} track={urlSegments[1]} searchParams={resolvedSearchParams} />;
  } else if (urlSegments.length === 3 && urlSegments[0] === 'album') {
    const typeHint = 'album';
    return (
      <TrackView 
        artist={urlSegments[1]} 
        track={urlSegments[2]} 
        searchParams={{ ...resolvedSearchParams, type: typeHint }} 
      />
    );
  }

  redirect('/');
}

// iMessage plays a link inline only when the page looks like a video page:
// og:type video.other + og:video embed + a Twitter "player" card, same as YouTube's own tags.
function buildMeta(
  pageTitle: string,
  pageDescription: string,
  imageUrl: string | null,
  imageWidth: number,
  imageHeight: number,
  videoId: string | null
): Metadata {
  const embed = videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  return {
    title: { absolute: pageTitle },
    description: pageDescription,
    openGraph: {
      title: pageTitle,
      description: pageDescription,
      siteName: 'Slub Music',
      type: embed ? 'video.other' : 'music.song',
      images: imageUrl
        ? [{ url: imageUrl, width: imageWidth, height: imageHeight, alt: pageTitle }]
        : undefined,
      videos: embed
        ? [{ url: embed, secureUrl: embed, type: 'text/html', width: 1280, height: 720 }]
        : undefined,
    },
    twitter: embed
      ? {
          card: 'player',
          title: pageTitle,
          description: pageDescription,
          images: imageUrl ? [imageUrl] : undefined,
          players: [{ playerUrl: embed, streamUrl: embed, width: 1280, height: 720 }],
        }
      : {
          card: 'summary_large_image',
          title: pageTitle,
          description: pageDescription,
          images: imageUrl ? [imageUrl] : undefined,
        },
  };
}
