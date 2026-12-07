'use client';

import { useEffect } from 'react';
import { MSG, editorOrigin } from '@/lib/cms-bridge';

const EDIT_CSS = `
[data-cms]{cursor:text;transition:outline-color .12s}
[data-cms]:hover{outline:1.5px solid #0099ff;outline-offset:3px;border-radius:3px}
[data-cms-block]{position:relative}
[data-cms-block].cms-hover{box-shadow:inset 0 0 0 1.5px rgba(0,153,255,.55)}
[data-cms-block].cms-selected{box-shadow:inset 0 0 0 2px #0099ff}
[data-cms].cms-selected{outline:2px solid #0099ff;outline-offset:3px;border-radius:3px}
[data-cms][contenteditable]{outline:2px solid #0099ff;outline-offset:3px;background:rgba(0,153,255,.08);border-radius:3px;cursor:text}
`;

/** Makes the page clickable and editable in place when the CMS visual editor shows it. Inert otherwise. */
export function CmsEditBridge() {
  useEffect(() => {
    const origin = editorOrigin(window.location.search, window.parent !== window);
    if (!origin) return;

    const style = document.createElement('style');
    style.textContent = EDIT_CSS;
    document.head.appendChild(style);
    document.documentElement.setAttribute('data-cms-editing', '');
    const post = (msg: Record<string, unknown>) => window.parent.postMessage(msg, origin);

    let selected: Element | null = null;
    let hovered: Element | null = null;
    const mark = (el: Element | null, cls: string, on: boolean) => el?.classList.toggle(cls, on);
    const select = (el: Element | null) => {
      mark(selected, 'cms-selected', false);
      selected = el;
      mark(selected, 'cms-selected', true);
    };

    const target = (e: Event) => (e.target as Element | null)?.closest?.('[data-cms]') ?? null;
    const blockOf = (e: Event) => (e.target as Element | null)?.closest?.('[data-cms-block]') ?? null;

    const onOver = (e: MouseEvent) => {
      const b = blockOf(e);
      if (b === hovered) return;
      mark(hovered, 'cms-hover', false);
      hovered = b;
      mark(hovered, 'cms-hover', true);
    };

    const onClick = (e: MouseEvent) => {
      const field = target(e);
      const block = blockOf(e);
      if (!field && !block) return;
      // Links and buttons must not navigate while editing.
      e.preventDefault();
      e.stopPropagation();
      if ((field as HTMLElement | null)?.isContentEditable) return;
      const el = field ?? block;
      select(el);
      post({ type: MSG.select, path: field?.getAttribute('data-cms') ?? null, block: block?.getAttribute('data-cms-block') ?? null });
    };

    const startEdit = (el: HTMLElement) => {
      const before = el.textContent ?? '';
      el.setAttribute('contenteditable', 'plaintext-only');
      el.focus();
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      const finish = (commit: boolean) => {
        el.removeAttribute('contenteditable');
        el.removeEventListener('blur', onBlur);
        el.removeEventListener('keydown', onKey);
        const after = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
        el.textContent = before; // React owns the text; the editor sends the new value back as a draft
        if (commit && after !== before) post({ type: MSG.edit, path: el.getAttribute('data-cms'), value: after });
      };
      const onBlur = () => finish(true);
      const onKey = (k: KeyboardEvent) => {
        if (k.key === 'Enter') { k.preventDefault(); el.blur(); }
        if (k.key === 'Escape') { k.preventDefault(); el.removeEventListener('blur', onBlur); finish(false); el.blur(); }
      };
      el.addEventListener('blur', onBlur);
      el.addEventListener('keydown', onKey);
    };

    const onDbl = (e: MouseEvent) => {
      const field = target(e) as HTMLElement | null;
      if (!field || field.isContentEditable) return;
      e.preventDefault();
      startEdit(field);
    };

    // The editor can ask us to highlight a block or field (clicked in its layers/inspector).
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.data?.type !== MSG.highlight) return;
      const { path, block } = e.data as { path?: string; block?: string };
      const el = path
        ? document.querySelector(`[data-cms="${CSS_escape(path)}"]`)
        : block ? document.querySelector(`[data-cms-block="${CSS_escape(block)}"]`) : null;
      select(el);
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight / 3, behavior: 'smooth' }); // not scrollIntoView: that would scroll the editor too
    };

    document.addEventListener('mouseover', onOver, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('dblclick', onDbl, true);
    window.addEventListener('message', onMessage);
    post({ type: MSG.ready });

    return () => {
      document.removeEventListener('mouseover', onOver, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('dblclick', onDbl, true);
      window.removeEventListener('message', onMessage);
      style.remove();
      document.documentElement.removeAttribute('data-cms-editing');
    };
  }, []);

  return null;
}

const CSS_escape = (v: string) => v.replace(/["\\]/g, '\\$&');
