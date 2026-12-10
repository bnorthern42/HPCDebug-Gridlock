import * as React from 'react';

import {copyText} from '../lib/copy-text.js';

export default function CodeCopyEnhancer() {
  React.useEffect(() => {
    const blocks = [...document.querySelectorAll('.docs-article pre')];
    const cleanups = [];

    for (const pre of blocks) {
      if (pre.querySelector('.docs-copy-button') ||
          pre.classList.contains('mermaid-source-pre')) {
        continue;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'docs-copy-button';
      button.textContent = 'Copy';
      button.setAttribute('aria-label', 'Copy code block');

      let timer = null;
      function handleClick() {
        const code = pre.querySelector('code');
        const text = (code ? code.textContent : pre.textContent) ?? '';
        copyText(text).then(() => {
          button.textContent = 'Copied';
          button.dataset.copied = 'true';
          if (timer) {
            window.clearTimeout(timer);
          }
          timer = window.setTimeout(() => {
            button.textContent = 'Copy';
            delete button.dataset.copied;
          }, 1800);
        }).catch(() => {
          button.textContent = 'Failed';
        });
      }

      button.addEventListener('click', handleClick);
      pre.appendChild(button);
      cleanups.push(() => {
        if (timer) {
          window.clearTimeout(timer);
        }
        button.removeEventListener('click', handleClick);
        button.remove();
      });
    }

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, []);

  return null;
}
