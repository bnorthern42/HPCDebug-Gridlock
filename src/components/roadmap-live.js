/* global document, window */
import * as React from 'react';

import {normalizeClassification, summarize} from '../../integrations/google-apps-script/normalization.js';

const period = 60_000;
const limit = 750_000;
const featureFields = ['name', 'description', 'execution', 'status', 'classification', 'notes', 'id'];
const idPattern = /^[a-z0-9-]{1,170}$/;

function textFields(record, fields) {
  return Object.fromEntries(fields.map((field) => {
    const value = record?.[field];
    if (typeof value !== 'string' || value.length > 12_000 || /\p{Cc}/u.test(value)) {
      throw new Error('Invalid roadmap field.');
    }
    return [field, value];
  }));
}

export async function validateLiveRoadmap(payload) {
  const retrieved = Date.parse(payload?.retrievedAt);
  const source = payload?.content?.domains;
  if (payload?.schemaVersion !== 1 || !/^[a-f0-9]{64}$/.test(payload.hash) ||
      !Number.isFinite(retrieved) || retrieved > Date.now() + period ||
      !Array.isArray(source) || source.length < 1 || source.length > 100) {
    throw new Error('Invalid roadmap response.');
  }

  const ids = new Set();
  function checkId(id) {
    if (!idPattern.test(id) || ids.has(id)) {
      throw new Error('Invalid or duplicate roadmap identifier.');
    }
    ids.add(id);
  }

  const domains = source.map((record) => {
    const domain = textFields(record, ['id', 'sheet', 'title', 'description', 'category']);
    checkId(domain.id);
    if (!domain.title.trim() || !Array.isArray(record.features) ||
        record.features.length > 1000) {
      throw new Error('Invalid roadmap domain.');
    }
    const features = record.features.map((entry) => {
      const feature = textFields(entry, featureFields);
      checkId(feature.id);
      if (!feature.name.trim() || !feature.description.trim() || !feature.status.trim()) {
        throw new Error('Invalid roadmap capability.');
      }
      if (feature.classification !== normalizeClassification(feature.classification)) {
        throw new Error('Invalid roadmap feature classification.');
      }
      return feature;
    });
    return {...domain, features, summary: summarize(features)};
  });
  const summary = summarize(domains.flatMap(({features}) => features));
  if (summary.total < 1) {
    throw new Error('Empty roadmap response.');
  }
  const content = {domains, summary};
  const configured = payload.content.configuredStatuses;
  if (configured !== undefined) {
    if (!Array.isArray(configured) || configured.length > 1000 ||
        configured.some((label) => typeof label !== 'string' ||
          !label.trim() || label.length > 255 || /\p{Cc}/u.test(label))) {
      throw new Error('Invalid configured roadmap status.');
    }
    content.configuredStatuses = configured;
  }
  const bytes = new TextEncoder().encode(JSON.stringify(content));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0')).join('');
  if (hash !== payload.hash) {
    throw new Error('Roadmap content hash mismatch.');
  }
  return {content, hash, retrievedAt: new Date(retrieved).toISOString()};
}

async function readResponse(response) {
  if (!response.ok || !response.body ||
      !/^application\/json\b/i.test(response.headers.get('content-type') || '')) {
    throw new Error('Roadmap endpoint did not return JSON.');
  }
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let size = 0;
  let json = '';
  const reader = response.body.getReader();
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) {
        return JSON.parse(json + decoder.decode());
      }
      size += value.byteLength;
      if (size > limit) {
        throw new Error('Roadmap response exceeds the size limit.');
      }
      json += decoder.decode(value, {stream: true});
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function useLiveRoadmap(endpoint, initial, beforeChange) {
  const [snapshot, setSnapshot] = React.useState(initial);
  const [state, setState] = React.useState('Snapshot');
  const current = React.useRef(initial);
  const manual = React.useRef(null);

  React.useEffect(() => {
    if (!endpoint) {
      return;
    }

    let timer;
    let request;
    let failures = 0;
    let retryAt = 0;
    let lastStarted = 0;
    let disposed = false;

    function schedule(delay) {
      clearTimeout(timer);
      if (!disposed && !document.hidden) {
        timer = setTimeout(refresh, delay);
      }
    }

    async function refresh() {
      if (disposed || document.hidden || request) {
        return;
      }
      if (retryAt > Date.now()) {
        schedule(retryAt - Date.now());
        return;
      }

      clearTimeout(timer);
      request = new AbortController();
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]);
      lastStarted = Date.now();
      if (!failures) {
        setState('Synchronizing');
      }

      try {
        const response = await fetch(endpoint, {
          credentials: 'omit', redirect: 'follow', cache: 'no-store', signal,
        });
        const next = await validateLiveRoadmap(await readResponse(response));
        if (disposed || request.signal.aborted || document.hidden) {
          return;
        }
        if (Date.parse(next.retrievedAt) < Date.parse(current.current.retrievedAt) &&
            next.hash !== current.current.hash) {
          throw new Error('Roadmap endpoint returned an older snapshot.');
        }

        if (next.hash !== current.current.hash) {
          beforeChange();
        } else {
          next.content = current.current.content;
          if (Date.parse(next.retrievedAt) < Date.parse(current.current.retrievedAt)) {
            next.retrievedAt = current.current.retrievedAt;
          }
        }
        current.current = next;
        setSnapshot(next);
        setState('Live');
        failures = 0;
        retryAt = 0;
      } catch {
        if (!disposed && !request.signal.aborted) {
          failures++;
          retryAt = Date.now() + Math.min(period * 2 ** (failures - 1), 10 * period);
          setState('Temporarily offline');
        }
      } finally {
        request = undefined;
        schedule(retryAt ? Math.max(0, retryAt - Date.now()) : period);
      }
    }

    function wake() {
      if (document.hidden) {
        clearTimeout(timer);
        return;
      }
      // Focus and visibility events often arrive together.
      if (Date.now() - lastStarted >= 1000) {
        void refresh();
      } else if (!request) {
        schedule(period);
      }
    }

    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    manual.current = () => {
      if (Date.now() - lastStarted >= 10_000) {
        void refresh();
      }
    };
    void refresh();
    return () => {
      disposed = true;
      manual.current = null;
      clearTimeout(timer);
      request?.abort();
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('focus', wake);
    };
  }, [endpoint, beforeChange]);

  return {snapshot, state, refresh: () => manual.current?.()};
}
