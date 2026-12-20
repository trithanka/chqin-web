(() => {
  // Paste the Formspree form URL here (https://formspree.io/f/xxxxxxxx). Empty = fall back to the visitor's email app.
  const FORM_ENDPOINT = 'https://formspree.io/f/xnpvgpdg';
  const $ = s => document.querySelector(s);
  const dlg = $('#leadModal'), form = $('#leadForm'), body = $('#mBody');
  const input = $('#plIn'), list = $('#plList'), cb = $('#cb');
  const PLACES = ['Hotels','Airports','Stadiums','Campuses','Residences','Places of worship','Defence','Borders','Ports','Immigration','Restricted zones','Critical infrastructure','Other'];
  let active = -1, shown = [], closeTimer = 0;

  /* ---- open / close ---- */
  const open = e => { e.preventDefault(); if (dlg.open) return; window.__lenis && window.__lenis.stop(); dlg.showModal(); $('#fName').focus(); };
  document.querySelectorAll('[data-try]').forEach(a => a.addEventListener('click', open));
  dlg.addEventListener('close', () => window.__lenis && window.__lenis.start());
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });  // backdrop click or X

  /* ---- place combobox ---- */
  const render = q => {
    shown = PLACES.filter(p => p.toLowerCase().includes(q.trim().toLowerCase()));
    list.innerHTML = shown.map((p, i) => `<li role="option" id="pl${i}" data-v="${p}">${p}</li>`).join('') || '<li class="none" aria-disabled="true">No match. Keep typing your place name.</li>';
    active = -1; list.hidden = false; input.setAttribute('aria-expanded', 'true');
  };
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const pick = v => { input.value = v; close(); clearErr('plIn'); };
  const mark = i => {
    const items = [...list.querySelectorAll('[role=option]')]; if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach((li, j) => li.classList.toggle('on', j === active));
    items[active].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', items[active].id);
  };
  input.addEventListener('focus', () => render(input.value === '' ? '' : input.value));
  input.addEventListener('input', () => { render(input.value); clearErr('plIn'); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); list.hidden ? render(input.value) : mark(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(active - 1); }
    else if (e.key === 'Enter' && !list.hidden && active >= 0) { e.preventDefault(); pick(shown[active]); }
    else if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); e.preventDefault(); close(); }
  });
  list.addEventListener('mousedown', e => { const li = e.target.closest('[data-v]'); if (li) { e.preventDefault(); pick(li.dataset.v); } });
  document.addEventListener('click', e => { if (!cb.contains(e.target)) close(); });
  $('#cant').addEventListener('click', () => { input.value = ''; close(); input.placeholder = 'Type your place name'; input.focus(); });

  /* ---- validation + submit ---- */
  function err(id, msg) { const el = document.querySelector(`.er[data-for="${id}"]`); el.textContent = msg; document.getElementById(id).closest('.fl').classList.add('bad'); }
  function clearErr(id) { const el = document.querySelector(`.er[data-for="${id}"]`); if (el) { el.textContent = ''; document.getElementById(id).closest('.fl').classList.remove('bad'); } }
  ['fName', 'fPhone', 'fEmail'].forEach(id => $('#' + id).addEventListener('input', () => { clearErr(id); if (id !== 'fName') { clearErr('fPhone'); clearErr('fEmail'); } }));
  $('#fPhone').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10); });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#fName').value.trim(), phone = $('#fPhone').value.trim(), place = input.value.trim(), email = $('#fEmail').value.trim();
    let first = null;
    if (name.length < 2) { err('fName', 'Please enter your name.'); first = first || 'fName'; }
    if (!phone && !email) { err('fPhone', 'Add a mobile number or an email.'); first = first || 'fPhone'; }
    else {
      if (phone && !/^[6-9]\d{9}$/.test(phone)) { err('fPhone', 'Enter a 10-digit Indian mobile number.'); first = first || 'fPhone'; }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err('fEmail', 'Enter a valid email address.'); first = first || 'fEmail'; }
    }
    if (!place) { err('plIn', 'Choose or type your place.'); first = first || 'plIn'; }
    if (first) return $('#' + first).focus();
    if (form.website && form.website.value) return;                        // honeypot: bots fill the hidden field
    const btn = form.querySelector('.mbtn'), label = btn.innerHTML;
    let sent = false;
    if (FORM_ENDPOINT) {
      btn.disabled = true; btn.firstChild.textContent = 'Sending… ';
      try {
        const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name, mobile: phone ? '+91 ' + phone : '', email, place, _subject: 'Try ChqIn: ' + name, _replyto: email || undefined }) });
        if (!r.ok) throw 0; sent = true;
      } catch (_) { btn.disabled = false; btn.innerHTML = label; return err('plIn', 'Could not send. Check your connection and try again, or write to chqin.in@gmail.com.'); }
    } else {
      // No endpoint yet: the details go into the visitor's own email app, addressed to ChqIn.
      const sub = encodeURIComponent('Try ChqIn'), msg = encodeURIComponent(`Name: ${name}\n${phone ? `Mobile: +91 ${phone}\n` : ''}${email ? `Email: ${email}\n` : ''}Place: ${place}\n\nI'd like to try ChqIn.`);
      location.href = `mailto:chqin.in@gmail.com?subject=${sub}&body=${msg}`;
    }
    btn.disabled = false; btn.innerHTML = label;
    const done = document.createElement('div'); done.className = 'mdone'; done.id = 'mDone'; done.setAttribute('role', 'status');
    done.innerHTML = `<span class="tick"><svg viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><circle class="tc" cx="26" cy="26" r="22"/><path class="tp" d="M15 27l8 8 14-16"/></svg></span><h2></h2><p class="ms">${sent ? 'We will contact you within 24 hours.' : 'Your email app should open with your details ready to send. If it does not, write to <a href="mailto:chqin.in@gmail.com">chqin.in@gmail.com</a>.'}</p>${sent ? '<span class="bar"><i></i></span>' : ''}<button type="button" class="btn mbtn" data-close>Done</button>`;
    done.querySelector('h2').textContent = `Thank you, ${name.split(' ')[0]}.`;   // textContent: no HTML injection from user input
    body.hidden = true; $('.mmain').appendChild(done);
    if (sent) closeTimer = setTimeout(() => { dlg.classList.add('out'); setTimeout(() => dlg.close(), 220); }, 3800);   // closes itself; Done / X / Esc close it sooner
  });
  dlg.addEventListener('close', () => { clearTimeout(closeTimer); dlg.classList.remove('out'); setTimeout(() => { const d = $('#mDone'); if (d) { d.remove(); body.hidden = false; form.reset(); input.placeholder = 'Search for your place'; } }, 200); });
})();
