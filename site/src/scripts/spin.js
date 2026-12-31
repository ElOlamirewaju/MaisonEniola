/* The spin game (views/Spin.astro, data/spin.js).

   Progressive enhancement: the page ships the whole destination list as plain HTML. This script
   reveals the spinner, hides the list behind a closed <details>, and settles the reel on one place.
   If it never runs, the visitor still gets every destination and a link to enquire about each.

   Nothing here fetches, stores or sends anything: the list is already in the page. */
import { SPIN } from '../data/spin.js';
import { COPY } from '../data/site.js';
import { t, href } from '../lib/i18n.js';

const REEL_TICKS = 18;      // how many names flash past before it settles
const TICK_MS = 70;         // ...and how fast, slowing towards the end

export function startSpin() {
  const root = document.querySelector('[data-spin]');
  if (!root) return;

  const lang = root.dataset.lang === 'es' ? 'es' : 'en';
  const S = COPY.spin;
  const stage = root.querySelector('[data-spin-stage]');
  const filters = root.querySelector('[data-spin-filters]');
  const reel = root.querySelector('[data-spin-reel]');
  const go = root.querySelector('[data-spin-go]');
  const count = root.querySelector('[data-spin-count]');
  const result = root.querySelector('[data-spin-result]');
  const list = root.querySelector('[data-spin-list]');
  if (!stage || !go || !reel) return;

  // Scripts are running, so show the game and fold the long list away.
  stage.hidden = false;
  if (filters) filters.hidden = false;
  if (list) list.open = false;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tag = '';
  let busy = false;
  let last = null;

  const pool = () => SPIN.filter(d => !tag || d.tag === tag);

  const setCount = () => {
    const n = pool().length;
    if (count) count.textContent = t(S.count, lang, { n });
    // Keep the printed list in step with the filter, so both views agree.
    if (list) list.querySelectorAll('li[data-tag]').forEach(li => { li.hidden = !!tag && li.dataset.tag !== tag; });
  };

  const show = d => {
    reel.textContent = t(d.name, lang);
    root.querySelector('[data-spin-name]').textContent = t(d.name, lang);
    root.querySelector('[data-spin-where]').textContent = t(d.where, lang);
    root.querySelector('[data-spin-why]').textContent = t(d.why, lang);
    root.querySelector('[data-spin-season]').textContent = t(d.season, lang);
    // The enquiry opens on the travel service with the destination already filled in.
    const cta = root.querySelector('[data-spin-cta]');
    if (cta) cta.href = `${href(lang, 'enquire')}?s=2&dest=${encodeURIComponent(t(d.name, lang))}`;
    result.hidden = false;
    go.textContent = go.dataset.labelAgain;
  };

  const pick = () => {
    const options = pool();
    if (!options.length) return null;
    if (options.length === 1) { last = options[0]; return options[0]; }
    // Don't hand back the same place twice running: it reads as broken.
    let d;
    do { d = options[Math.floor(Math.random() * options.length)]; } while (last && d.id === last.id);
    last = d;
    return d;
  };

  const spin = () => {
    if (busy) return;
    const landing = pick();
    if (!landing) return;

    if (reduce) { show(landing); return; }

    busy = true;
    go.disabled = true;
    go.textContent = go.dataset.labelBusy;
    result.hidden = true;

    const names = pool();
    let i = 0;
    const step = () => {
      if (i >= REEL_TICKS) {
        reel.classList.remove('is-rolling');
        busy = false;
        go.disabled = false;
        show(landing);
        return;
      }
      reel.textContent = t(names[Math.floor(Math.random() * names.length)].name, lang);
      i += 1;
      // Ease out: the last few ticks are noticeably slower than the first.
      setTimeout(step, TICK_MS + Math.pow(i / REEL_TICKS, 3) * 420);
    };
    reel.classList.add('is-rolling');
    step();
  };

  go.addEventListener('click', spin);
  if (filters) filters.addEventListener('change', e => {
    if (e.target.name !== 'spin-tag') return;
    tag = e.target.value || '';
    last = null;
    setCount();
  });

  setCount();
  reel.textContent = '…';
}
