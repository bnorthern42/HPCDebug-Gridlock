import * as React from 'react';
import {createPortal} from 'react-dom';
import * as Icons from 'lucide-react';

import styles from './YouTubeEmbed.module.css';

function buildEmbedUrl(videoId, playlistId) {
  if (videoId) {
    const params = new URLSearchParams({autoplay: '1', rel: '0'});
    if (playlistId) {
      params.set('list', playlistId);
    }
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
  }
  if (playlistId) {
    const params = new URLSearchParams({
      list: playlistId,
      autoplay: '1',
      rel: '0',
    });
    return `https://www.youtube-nocookie.com/embed/videoseries?${params.toString()}`;
  }
  return null;
}

export function YouTubeEmbed({
  videoId = null,
  playlistId = null,
  title = 'YouTube Video',
  author = null,
  url,
}) {
  const [activated, setActivated] = React.useState(false);
  const [thumbFailed, setThumbFailed] = React.useState(false);
  const embedSrc = buildEmbedUrl(videoId, playlistId);
  const thumbUrl = videoId && !thumbFailed ?
    `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg` : null;

  if (!embedSrc) {
    return (
      <div className={styles.fallbackBox}>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.fallbackLink}
        >
          <Icons.ExternalLink size={16} aria-hidden="true" />
          <span>Watch {title} on YouTube</span>
        </a>
      </div>
    );
  }

  return (
    <div className={styles.frame} data-youtube-activated={activated ? 'true' : 'false'}>
      {activated ? (
        <iframe
          className={styles.iframe}
          src={embedSrc}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          className={styles.facade}
          aria-label={`Play video: ${title}${author ? ` by ${author}` : ''}`}
          onClick={() => setActivated(true)}
        >
          {thumbUrl ? (
            <img
              className={styles.thumb}
              src={thumbUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              onError={() => setThumbFailed(true)}
            />
          ) : (
            <span className={styles.thumbPlaceholder} aria-hidden="true">
              <Icons.Video size={28} />
            </span>
          )}
          <span className={styles.scrim} aria-hidden="true" />
          <span className={styles.playBadge} aria-hidden="true">
            <Icons.Play size={20} fill="currentColor" />
          </span>
          <span className={styles.privacyHint}>
            Click to load YouTube (privacy-enhanced)
          </span>
        </button>
      )}
    </div>
  );
}

/**
 * Progressively enhances all [data-youtube-embed="true"] containers in
 * static Markdown output using React portals so zero iframes load before click.
 */
export default function YouTubeEnhancer() {
  const [targets, setTargets] = React.useState([]);

  React.useEffect(() => {
    const cards = [...document.querySelectorAll('[data-youtube-embed="true"]')];
    const mounted = [];
    for (const card of cards) {
      const stage = card.querySelector('[data-youtube-stage="true"]');
      if (!stage) {
        continue;
      }
      stage.innerHTML = '';
      mounted.push({
        stage,
        videoId: card.dataset.youtubeId || null,
        playlistId: card.dataset.youtubePlaylist || null,
        title: card.dataset.youtubeTitle || 'YouTube Video',
        author: card.dataset.youtubeAuthor || null,
        url: card.dataset.youtubeUrl || 'https://www.youtube.com/',
      });
    }
    setTargets(mounted);
  }, []);

  return targets.map((item, index) => createPortal(
      <YouTubeEmbed
        videoId={item.videoId}
        playlistId={item.playlistId}
        title={item.title}
        author={item.author}
        url={item.url}
      />,
      item.stage,
      `yt-${item.videoId || item.playlistId || index}`,
  ));
}
