// FFB-HUB website. Every part runs only on the pages that have its elements.
(() => {
  const root = document.documentElement;
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];

  // Words that this script writes into translated pages.
  // Made by scripts/make_website_pages.py from the texts of each language
  const said = {"fr": {"This page is also in English.": "Cette page existe aussi en français.", "Lighter": "Plus léger", "Heavier": "Plus lourd", "In between": "Entre les deux", "Switch to light": "Passer au thème clair", "Switch to dark": "Passer au thème sombre", "Ask": "Demander", "Copied": "Copié", "Not copied": "Non copié", "Copy question and open": "Copier la question et ouvrir", "Copy question": "Copier la question", "(at)": "(arobase)", "(dot)": "(point)", "Copy address": "Copier l’adresse", "Write an email": "Écrire un e-mail", "Copy failed": "Échec de la copie", "found": "résultat(s)", "Nothing found.": "Aucun résultat.", "Ask us": "Posez-nous la question"}, "es": {"This page is also in English.": "Esta página también está en español.", "Lighter": "Más ligero", "Heavier": "Más pesado", "In between": "Intermedio", "Switch to light": "Cambiar al tema claro", "Switch to dark": "Cambiar al tema oscuro", "Ask": "Preguntar", "Copied": "Copiado", "Not copied": "No se ha copiado", "Copy question and open": "Copiar la pregunta y abrir", "Copy question": "Copiar la pregunta", "(at)": "(arroba)", "(dot)": "(punto)", "Copy address": "Copiar la dirección", "Write an email": "Escribir un correo", "Copy failed": "No se ha podido copiar", "found": "resultado(s)", "Nothing found.": "No se ha encontrado nada.", "Ask us": "Pregúntanos"}};
  const T = (s, code = root.lang) => said[code]?.[s] || s;

  // Each part runs on its own: if one fails in some browser or on some page, the others still work
  const part = f => { try { f(); } catch (e) { console.error(e); } };
  const toClipboard = async text => navigator.clipboard.writeText(text);

  // The language list closes with a click elsewhere or with Escape. A choice is kept in the browser, for the English pages
  part(() => {
    const lang = $('.lang');
    if (lang) {
      addEventListener('click', e => { if (!lang.contains(e.target)) lang.open = false; });
      lang.addEventListener('keydown', e => { if (e.key === 'Escape') { lang.open = false; $('summary', lang).focus(); } });
      const keep = e => { try { localStorage.setItem('ffbhub-language', e.currentTarget.lang); } catch {} };
      $$('a', lang).forEach(a => { a.addEventListener('click', keep); a.addEventListener('chosen', keep); });
    }
  });

  // A page in another language than the visitor's: one line offers it in theirs. A choice from the list counts more than the browser
  part(() => {
    const lang = $('.lang'); if (!lang) return;
    let wanted = navigator.languages; try { const kept = localStorage.getItem('ffbhub-language'); if (kept) wanted = [kept]; } catch {}
    const has = code => code === root.lang || $$('link[rel=alternate]').some(l => l.hreflang === code);
    const code = [...wanted].map(name => name.toLowerCase().split('-')[0]).find(has); if (!code || code === root.lang) return;
    const there = $(`a[lang="${code}"]`, lang);
    const line = document.createElement('p'), link = document.createElement('a');
    line.className = 'own'; line.lang = link.lang = code; link.href = there.getAttribute('href') + location.search + location.hash;
    link.textContent = T('This page is also in English.', code); link.addEventListener('click', () => there.dispatchEvent(new Event('chosen')));
    line.append(link); $('.top').after(line);
  });

  // Theme: light, unless the visitor chose dark before. Stored only after a choice.
  part(() => {
    const themes = $$('.theme');
    const showTheme = () => { const dark = root.hasAttribute('data-dark'); themes.forEach(b => { b.setAttribute('aria-pressed', dark); b.title = T(dark ? 'Switch to light' : 'Switch to dark'); }); };
    themes.forEach(b => b.addEventListener('click', () => {
      const dark = root.toggleAttribute('data-dark'); showTheme();
      try { localStorage.setItem('ffbhub-theme', dark ? 'dark' : 'light'); } catch {}
    }));
    showTheme();
  });

  // The donation bar gets lower after scrolling
  part(() => {
    const band = $('.band');
    const lower = () => band.classList.toggle('down', scrollY > 24);
    if (band) { addEventListener('scroll', lower, { passive: true }); lower(); }
  });

  // Download: the newest zip straight from GitHub, asked for at the click, and a message below the button. When GitHub does
  // not answer or the release holds no single zip, the download page opens instead, as it does without this script.
  part(() => {
    const buttons = $$('[data-get]'), app = /^https:\/\/github\.com\/coasting-nc\/LMUFFB\/releases\/download\/[^/]+\/FFBHUB-[\d.]+\.zip$/;  // never GitHub's source code zip
    let zip = '', busy = false;
    const show = b => { $$('.got').forEach(m => { m.hidden = m !== b.parentElement.nextElementSibling; }); };
    buttons.forEach(b => b.addEventListener('click', async e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || b.href === zip) return;  // a new tab shows the download page
      e.preventDefault(); if (busy) return; busy = true;
      const page = b.href, stop = new AbortController(), late = setTimeout(() => stop.abort(), 5000);
      try {
        const answer = await fetch('https://api.github.com/repos/coasting-nc/LMUFFB/releases/latest', { signal: stop.signal });
        const zips = (await answer.json()).assets.map(a => a.browser_download_url).filter(u => app.test(u));
        if (zips.length !== 1) throw new Error('no single zip');
        zip = b.href = zips[0]; b.click(); show(b);
      } catch { zip = page; b.click(); }
      clearTimeout(late); b.href = page; zip = ''; busy = false;
    }));
  });

  // The game buttons move together
  part(() => {
    const picks = $$('button[data-pick]');
    picks.forEach(b => b.addEventListener('click', () => {
      picks.forEach(x => x.setAttribute('aria-pressed', x.dataset.pick === b.dataset.pick));
      $$('[data-game]').forEach(e => { e.hidden = e.dataset.game !== b.dataset.pick; });
    }));
  });

  // The big name fills the width of its box, up to data-max pixels
  part(() => {
    const names = $$('.name1');
    const fit = () => names.forEach(el => {
      el.style.fontSize = '100px'; el.style.width = 'max-content';
      const w = el.getBoundingClientRect().width; el.style.width = '';
      el.style.fontSize = Math.min(+el.dataset.max, 100 * el.parentElement.clientWidth / w * .985) + 'px';
    });
    if (names.length) { addEventListener('resize', fit); document.fonts.addEventListener('loadingdone', fit); fit(); }
  });

  // The ring around a drawn wheel, filled from 0 to 1
  const ring = (arc, part, colour) => { arc.style.strokeDasharray = `${part * 283 || .01} 400`; arc.style.stroke = colour; };

  // "Set Master Gain to taste": no number is shown
  part(() => {
    $$('[data-gain]').forEach(box => {
      const input = $('input', box), arc = $('.arc', box);
      $('.rim', box).style.transform = 'rotate(-24deg)';
      const go = () => { const v = +input.value; ring(arc, .1 + v * .009, 'var(--gauge)'); input.setAttribute('aria-valuetext', T(v < 34 ? 'Lighter' : v < 67 ? 'In between' : 'Heavier')); };
      input.addEventListener('input', go); go();
    });
  });

  // "Press while you drive": the two buttons change Master Gain, and the message says so
  part(() => {
    const bind = $('[data-bind]');
    if (bind) {
      const arc = $('.grip .arc', bind), now = $('.toast span', bind); let gain = 42;
      const show = () => ring(arc, gain / 100, 'var(--gauge)');
      $$('[data-step]', bind).forEach(b => b.addEventListener('click', () => {
        const step = +b.dataset.step, next = Math.min(100, Math.max(0, gain + step)); if (next === gain) return;
        gain = next; show(); now.innerHTML = `${gain}% <i>(${step > 0 ? '+' : ''}${step})</i>`;
      }));
      show();
    }
  });

  // "Overlay confirmations": a still picture of a road at night
  part(() => {
    const screen = $('.screen');
    if (screen) {
      const cv = $('canvas', screen), g = cv.getContext('2d'), t = 2.2, bend = Math.sin(t * .42) * .8 + Math.sin(t * .17 + 1) * .35;
      const draw = () => {
        const r = Math.min(devicePixelRatio || 1, 2), W = screen.clientWidth, H = screen.clientHeight, hor = H * .36;
        cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
        const sky = g.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, '#05070c'); sky.addColorStop(1, '#15224a');
        g.fillStyle = sky; g.fillRect(0, 0, W, hor + 1);
        g.fillStyle = '#090d18'; g.beginPath(); g.moveTo(0, hor + 1);
        for (let x = 0; x <= W; x += 8) { const u = x / W * 6 + t * .1 * bend + bend; g.lineTo(x, hor - 16 - 11 * Math.sin(u * 1.3) - 7 * Math.sin(u * 3.1)); }
        g.lineTo(W, hor + 1); g.fill();
        for (let y = Math.floor(hor); y < H; y++) {
          const p = (y - hor) / (H - hor), s = t * 9 + 7 / (p + .035), far = (1 - p) ** 2.4;
          const mid = W / 2 + bend * far * W * .4, half = W * (.012 + .6 * p), kerb = half * .11;
          g.fillStyle = Math.floor(s / 3) & 1 ? '#0a101c' : '#0c1322'; g.fillRect(0, y, W, 1);
          g.fillStyle = Math.floor(s) & 1 ? '#3f62f0' : '#dfe6fb'; g.fillRect(mid - half - kerb, y, 2 * (half + kerb), 1);
          g.fillStyle = '#1b2232'; g.fillRect(mid - half, y, 2 * half, 1);
          g.fillStyle = '#c9d2ea'; g.fillRect(mid - half * .96, y, half * .022, 1); g.fillRect(mid + half * .938, y, half * .022, 1);
        }
        const lamp = g.createRadialGradient(W / 2, H * .72, 10, W / 2, H * .72, W * .42); lamp.addColorStop(0, '#fff2d838'); lamp.addColorStop(1, '#fff2d800');
        g.fillStyle = lamp; g.fillRect(0, hor, W, H - hor);
      };
      addEventListener('resize', draw); draw();
    }
  });

  // Videos: the arrows slide by one screen; swiping and the Tab key work too
  part(() => {
    const slide = $('.slide');
    if (slide) {
      const back = $('.go-on.back'), next = $('.go-on.next');
      const mark = () => { back.hidden = slide.scrollLeft < 8; next.hidden = slide.scrollLeft > slide.scrollWidth - slide.clientWidth - 8; };
      const go = by => slide.scrollBy({ left: by * (slide.clientWidth + 30) });
      back.addEventListener('click', () => { go(-1); next.hidden = false; next.focus({ preventScroll: true }); });
      next.addEventListener('click', () => { go(1); back.hidden = false; back.focus({ preventScroll: true }); });
      slide.addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark();
    }
  });

  // Guides: copy the address of a guide
  part(() => {
    $$('[data-copy]').forEach(b => {
      const words = b.lastElementChild, before = words.textContent; let timer = 0;
      const say = t => { words.textContent = t; clearTimeout(timer); timer = setTimeout(() => { words.textContent = before; }, 2000); };
      b.addEventListener('click', () => toClipboard(b.dataset.copy).then(() => say(T('Copied')), () => say(T('Not copied'))));
    });
  });

  // Guides: ask a chatbot. The link holds the question; where a link cannot carry it, the question is copied
  part(() => {
    const ask = $('.ask');
    if (ask) {
      const pick = $('select', ask), go = $('a', ask), question = new URL(go.href).searchParams.get('q');
      const copies = () => !pick.value.endsWith('q=');
      const show = () => {
        go.textContent = T(!copies() ? 'Ask' : pick.value ? 'Copy question and open' : 'Copy question');
        go.href = copies() ? pick.value || '#' : pick.value + encodeURIComponent(question);
      };
      const copy = () => {
        const box = document.createElement('textarea'); box.value = question; box.style.cssText = 'position:fixed;top:0;opacity:0';
        ask.append(box); box.select(); let done = false; try { done = document.execCommand('copy'); } catch {}
        box.remove(); go.focus({ preventScroll: true }); return done;
      };
      pick.addEventListener('change', show); show();
      go.addEventListener('click', e => {
        if (!copies()) return;
        const done = copy(); if (!pick.value || !done) e.preventDefault();
        go.textContent = T(done ? 'Copied' : 'Not copied'); setTimeout(show, 2000);
      });
    }
  });

  // Guides: a link to an answer opens it
  part(() => {
    const doc = $('.doc');
    if (doc) {
      const open = () => {
        let e = null; try { e = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch {}
        const qa = e && e.closest('.qa'); if (!qa) return;
        qa.open = true; e.scrollIntoView({ behavior: 'instant' });
      };
      addEventListener('hashchange', open); open();
      doc.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) open(); });
      const small = $('details.toc'); small.addEventListener('click', e => { if (e.target.closest('a')) small.open = false; });

      // The menu shows which part is being read
      const parts = $$('.doc h2'), links = $$('nav.toc a');
      const mark = () => {
        const now = parts.filter(h => h.offsetParent && h.getBoundingClientRect().top < 140).pop();
        links.forEach(a => a.toggleAttribute('aria-current', !!now && a.hash === '#' + now.id));
      };
      addEventListener('scroll', mark, { passive: true }); mark();

      // Search: first in the questions and names; in the full text when that finds less than three
      const find = $('#find');
      if (find) {
        const none = $('.find .none'), low = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ');
        const items = $$('.qa, .doc tbody tr', doc).filter(e => !e.parentElement.closest('.qa')).map(e => ({ e, name: low($('summary, td', e).textContent), all: low(e.textContent) }));
        const search = () => {
          const words = low(find.value).split(' ').filter(Boolean), on = words.length > 0;
          let hits = items.filter(i => words.every(w => i.name.includes(w)));
          if (hits.length < 3) hits = items.filter(i => words.every(w => i.all.includes(w)));
          items.forEach(i => { i.e.hidden = on && !hits.includes(i); });
          $('.read').classList.toggle('finding', on);
          $$('.doc section, .doc .tab').forEach(b => { b.hidden = on && !items.some(i => !i.e.hidden && b.contains(i.e)); });
          if (!on) none.textContent = '';
          else if (hits.length) none.textContent = hits.length + ' ' + T('found');
          else none.innerHTML = `${T('Nothing found.')} <a href="contact.html">${T('Ask us')}</a>`;
          mark();
        };
        find.addEventListener('input', search); if (find.value) search();
      }
    }
  });

  // Contact address: scrambled in the page, put together only after a click, and then shown in words
  part(() => {
    $$('[data-reach]').forEach(b => b.addEventListener('click', () => {
      const clear = s => [...s].reverse().map(c => c === ' ' ? c : String.fromCharCode((c.charCodeAt(0) - 97 + 19) % 26 + 97)).join('');
      const [who, site, end] = clear(b.dataset.reach).split(' '), real = () => who + String.fromCharCode(64) + site + '.' + end;
      const box = document.createElement('div'), say = document.createElement('span'), copy = b.cloneNode(false), mail = b.cloneNode(false);
      box.className = 'reach'; say.className = 'addr'; say.tabIndex = -1; say.textContent = `${who} ${T('(at)')} ${site} ${T('(dot)')} ${end}`;
      copy.removeAttribute('data-reach'); mail.removeAttribute('data-reach'); copy.textContent = T('Copy address'); mail.textContent = T('Write an email');
      copy.addEventListener('click', () => toClipboard(real()).then(() => { copy.textContent = T('Copied'); }, () => { copy.textContent = T('Copy failed'); }));
      mail.addEventListener('click', () => { location.href = 'mail' + 'to:' + real(); });
      box.append(say, copy, mail); b.replaceWith(box); say.focus();
    }));
  });

  // Contact form: shows only the fields that fit the choice. Nothing is loaded or sent before "Send"; the text stays if sending fails.
  part(() => {
    const form = $('[data-form]');
    if (form) {
      const done = $('.done'), fail = $('.unsent', form), read = $('.read input', form), miss = $('.miss', form), start = Date.now(), says = () => $('[name=kind]:checked', form);
      const show = () => {
        const kind = says().value;
        $$('[data-for]', form).forEach(e => { e.hidden = !e.dataset.for.split(' ').includes(kind); });
        $$('[data-must]', form).forEach(e => { e.required = e.dataset.must === kind; });
        $$('.row input', form).forEach(e => { e.disabled = !!e.closest('[data-for][hidden]'); });
      };
      const asked = new URLSearchParams(location.search).get('about');
      $$('[name=kind]', form).forEach(e => { if (e.value === asked) e.checked = true; });
      form.addEventListener('change', show); show(); form.hidden = false;
      // A forgotten tick: said on the page in its own language, not by the browser in the browser's language
      read.addEventListener('invalid', e => { e.preventDefault(); miss.hidden = false; if ($('textarea:invalid, input:invalid', form) === read) read.focus(); });
      read.addEventListener('change', () => { if (read.checked) miss.hidden = true; });
      form.addEventListener('submit', async e => {
        e.preventDefault(); if (form.ariaBusy === 'true') return;
        // The subject and the names of the fields stay English in every language
        const about = { advice: 'Improve my FFB', problem: 'Something doesn’t work', thanks: 'I like it', other: 'Something else' }[says().value], data = { access_key: form.dataset.form, from_name: 'FFB-HUB website', About: about };
        for (const [k, v] of new FormData(form)) if (k !== 'kind' && v.trim()) data[k] = v.trim();
        if (root.lang !== 'en') data['Language of the page'] = root.lang;
        const words = (data.message || '').replace(/\s+/g, ' '), mark = Math.random().toString(36).slice(2, 6).toUpperCase();
        data.subject = `[Website Form] ${about}: ${words.length > 50 ? words.slice(0, 50) + '…' : words} (${mark})`;
        form.ariaBusy = 'true'; fail.hidden = true; let sent = false;
        if (data.message && !data.botcheck && Date.now() - start > 3000) try {
          const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(20000) });
          sent = r.ok && (await r.json()).success === true;
        } catch {}
        form.ariaBusy = 'false'; form.hidden = sent; fail.hidden = sent; done.hidden = !sent; if (sent) done.focus();
      });
    }
  });
})();
