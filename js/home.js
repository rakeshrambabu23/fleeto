const CONTACT_EMAIL = (window.FLEETO_CONFIG && window.FLEETO_CONFIG.contactEmail) || 'you@example.com';

(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileStory = window.matchMedia('(max-width: 760px)');
  const header = document.querySelector('#header');
  const navigation = document.querySelector('#navigation');
  const menuToggle = document.querySelector('.menu-toggle');
  const hero = document.querySelector('.hero');
  const heroArt = document.querySelector('.hero-art');
  const story = document.querySelector('#story');
  const visual = document.querySelector('#story-visual');
  const storyStage = document.querySelector('.story-stage');
  const beats = [...document.querySelectorAll('.story-beat')];
  const workflow = document.querySelector('.workflow-steps');
  let currentBeat = -1;
  let transcriptTimer;
  let transcriptIndex = 0;
  let approved = false;
  let storyVisible = false;
  let manualStory = false;
  let frameRequested = false;
  const receptionistLine = 'I can help with that, Maya. Let me check today’s appointments. There’s a visit available at 10:30.';

  function closeMenu() {
    navigation?.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }
  menuToggle?.addEventListener('click', () => {
    const opened = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(opened));
    navigation.classList.toggle('open', opened);
  });
  navigation?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuToggle?.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menuToggle.focus();
    }
  });
  document.addEventListener('click', event => { if (header && !header.contains(event.target)) closeMenu(); });
  mobileStory.addEventListener('change', () => { closeMenu(); manualStory = false; requestFrame(); });

  function waveform() {
    return '<div class="waveform" aria-hidden="true">' + Array.from({length: 38}, (_, index) => `<i style="--i:${index};height:${8 + (index * 17 % 33)}px"></i>`).join('') + '</div>';
  }
  const panes = [
    () => `<div class="visual-pane"><div class="ui-card"><div class="call-heading"><span class="avatar">MR</span><div><strong>Maya R.</strong><small>Incoming service call</small></div><span class="tag">● Connected</span></div>${waveform()}<p class="transcript-line"><span>MAYA</span>“Hi, my water heater is leaking. Is there someone who can come today?”</p><p class="transcript-line ai"><span>FLEETO · AI RECEPTIONIST</span><span id="typed-transcript" class="typed-copy" style="font:inherit;color:inherit;letter-spacing:0">${reducedMotion.matches ? receptionistLine : ''}</span></p></div><p class="activity-note"><span class="status-dot"></span> Checking availability for today</p></div>`,
    () => `<div class="visual-pane"><div class="ui-card"><div class="record-heading"><span class="equipment-icon" aria-hidden="true">▤</span><div><strong>A familiar address.</strong><small>Customer record matched · Maya R.</small></div></div><div class="data-row"><span>Equipment</span><strong>Water heater</strong></div><div class="data-row"><span>Installation</span><strong>About 11 years ago</strong></div><div class="data-row"><span>Reported issue</span><strong>Leak at base</strong></div><div class="equipment-warning"><strong>Over 10 years · Replacement likely</strong>Confirm condition during the visit.</div></div><p class="activity-note"><span class="status-dot"></span> Equipment history added to the job brief</p></div>`,
    () => `<div class="visual-pane"><div class="candidate selected"><span class="avatar">JL</span><div><strong>Jordan Lee</strong><small>Water heaters · 2.4 km · 1 job today</small></div><span class="tag">Best match</span></div><div class="candidate"><span class="avatar pale">SK</span><div><strong>Sam Kim</strong><small>Plumbing · 5.8 km · 3 jobs today</small></div></div><div class="whatsapp"><span class="mono">WHATSAPP · TO MAYA</span>Jordan can visit today at 10:30. Does that work for you?<button class="approve-button" type="button" ${approved ? 'disabled' : ''}>${approved ? '✓ Scheduled · Today, 10:30' : 'Approve sample visit'}</button><p class="approved-note" role="status">${approved ? 'Maya approved. Jordan has the service brief.' : 'Try Maya’s approval below.'}</p></div><p class="activity-note"><span class="status-dot"></span> Matched on skill, proximity and a lighter day</p></div>`,
    () => `<div class="visual-pane"><div class="ui-card"><div class="row-between"><span class="mono">TEAM REMINDER</span><span class="tag gold">Follow-up</span></div><div class="reminder-top">Tomorrow, 9:00<small>Check in with Maya about her quote.</small></div><div class="quote-note">“Thanks for explaining it. I’d like a little time to decide.”</div><div class="data-row"><span>Assigned to</span><strong>Front office</strong></div><div class="data-row"><span>Attached</span><strong>Visit notes + quote</strong></div></div><p class="activity-note"><span class="status-dot"></span> A next step, already on the team’s list</p></div>`,
    () => `<div class="visual-pane"><div class="ui-card"><div class="complete-icon" aria-hidden="true">✓</div><h3 class="complete-title">All taken care of.</h3><div class="complete-list"><div><span>✓</span> Water heater replaced · Job done</div><div><span>✓</span> Review request sent to Maya</div><div><span>✓</span> Equipment and visit notes saved</div></div><div class="quote-note">The next conversation starts with the full picture.</div></div><p class="activity-note"><span class="status-dot"></span> Customer record up to date</p></div>`
  ];

  function stopTyping() { clearTimeout(transcriptTimer); }
  function typeTranscript() {
    stopTyping();
    const target = document.querySelector('#typed-transcript');
    if (!target || !storyVisible || document.hidden) return;
    if (reducedMotion.matches) {
      target.textContent = receptionistLine;
      return;
    }
    if (transcriptIndex < receptionistLine.length) {
      transcriptIndex += 1;
      target.textContent = receptionistLine.slice(0, transcriptIndex);
      transcriptTimer = setTimeout(typeTranscript, 29);
    }
  }
  function renderStory(index) {
    if (!visual || currentBeat === index) return;
    currentBeat = index;
    stopTyping();
    visual.innerHTML = panes[index]();
    document.querySelector('#story-counter').textContent = `0${index + 1} / 05`;
    beats.forEach((beat, position) => beat.classList.toggle('is-active', index === position));
    document.querySelectorAll('[data-stage]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.stage) === index)));
    if (index === 0) { transcriptIndex = 0; typeTranscript(); }
  }
  function chooseStory(index) {
    manualStory = true;
    renderStory(index);
    if (mobileStory.matches) storyStage.scrollIntoView({behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start'});
  }
  document.querySelectorAll('[data-stage]').forEach(button => button.addEventListener('click', () => chooseStory(Number(button.dataset.stage))));
  document.querySelectorAll('[data-show-beat]').forEach(button => button.addEventListener('click', () => chooseStory(Number(button.dataset.showBeat))));
  visual?.addEventListener('click', event => {
    const button = event.target.closest('.approve-button');
    if (!button) return;
    approved = true;
    button.textContent = '✓ Scheduled · Today, 10:30';
    button.disabled = true;
    visual.querySelector('.approved-note').textContent = 'Maya approved. Jordan has the service brief.';
  });

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('in-view');
      if (entry.target.classList.contains('feature-card')) entry.target.classList.toggle('is-running', entry.isIntersecting);
    });
  }, {threshold: 0.12});
  document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));
  const stageObserver = new IntersectionObserver(entries => {
    storyVisible = entries[0].isIntersecting;
    storyStage.classList.toggle('is-running', storyVisible);
    if (storyVisible) typeTranscript(); else stopTyping();
  }, {threshold: .15});
  if (storyStage) stageObserver.observe(storyStage);
  const heroObserver = new IntersectionObserver(entries => { hero.classList.toggle('is-running', entries[0].isIntersecting); });
  if (hero) heroObserver.observe(hero);
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('page-paused', document.hidden);
    if (document.hidden) stopTyping(); else typeTranscript();
  });

  function updateScroll() {
    frameRequested = false;
    header?.classList.toggle('scrolled', window.scrollY > 12);
    if (heroArt && !reducedMotion.matches && hero.getBoundingClientRect().bottom > 0) heroArt.style.transform = `translateY(${Math.min(window.scrollY * .16, 110)}px) scale(1.02)`;
    if (story && !mobileStory.matches && !manualStory && !storyStage.contains(document.activeElement)) {
      const focus = window.innerHeight * .43;
      let nearestIndex = 0;
      let nearestDistance = Infinity;
      beats.forEach((beat, index) => {
        const rect = beat.getBoundingClientRect();
        const distance = Math.abs(rect.top + Math.min(rect.height / 2, 140) - focus);
        if (distance < nearestDistance) { nearestDistance = distance; nearestIndex = index; }
      });
      renderStory(nearestIndex);
    }
    if (workflow) {
      const rect = workflow.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight * .9 - rect.top) / (rect.height + window.innerHeight * .25)));
      workflow.style.setProperty('--progress', reducedMotion.matches ? '1' : progress.toFixed(3));
    }
    const ids = ['platform', 'how-it-works', 'faq'];
    let active = '';
    ids.forEach(id => {
      const element = document.getElementById(id);
      if (element) { const rect = element.getBoundingClientRect(); if (rect.top < window.innerHeight * .45 && rect.bottom > 100) active = id; }
    });
    navigation?.querySelectorAll('a[href^="#"]').forEach(link => {
      const isActive = link.getAttribute('href') === `#${active}`;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
  }
  function requestFrame() { if (!frameRequested) { frameRequested = true; requestAnimationFrame(updateScroll); } }
  window.addEventListener('scroll', requestFrame, {passive: true});
  window.addEventListener('resize', requestFrame, {passive: true});
  window.addEventListener('wheel', () => { manualStory = false; }, {passive: true});
  window.addEventListener('touchmove', () => { if (!mobileStory.matches) manualStory = false; }, {passive: true});
  window.addEventListener('keydown', event => { if (['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', ' '].includes(event.key) && !event.target.matches('input,select,textarea,button')) manualStory = false; });
  reducedMotion.addEventListener('change', () => { requestFrame(); typeTranscript(); });

  const technicians = [
    {id:'jordan',name:'Jordan Lee',initials:'JL',role:'Plumbing specialist',skills:['plumbing'],distance:{north:2.4,central:6.1,south:9.2},jobs:1},
    {id:'sam',name:'Sam Kim',initials:'SK',role:'HVAC & plumbing',skills:['hvac','plumbing'],distance:{north:5.8,central:1.6,south:7.3},jobs:3},
    {id:'riley',name:'Riley Chen',initials:'RC',role:'Electrical specialist',skills:['electrical'],distance:{north:8.2,central:4.3,south:1.8},jobs:2},
    {id:'alex',name:'Alex Patel',initials:'AP',role:'HVAC & electrical',skills:['hvac','electrical'],distance:{north:4.2,central:5.1,south:3.1},jobs:1}
  ];
  const technicianList = document.querySelector('#technician-list');
  function rankTechnicians() {
    if (!technicianList) return;
    const service = document.querySelector('#service-type').value;
    const area = document.querySelector('#service-area').value;
    const oldPositions = new Map([...technicianList.children].map(element => [element.dataset.tech, element.getBoundingClientRect().top]));
    const ranked = technicians.map(technician => ({...technician,match:technician.skills.includes(service),score:(technician.skills.includes(service) ? 100 : 0) - technician.distance[area] * 4 - technician.jobs * 5})).sort((a,b) => b.score - a.score);
    const nodes = new Map([...technicianList.children].map(element => [element.dataset.tech,element]));
    ranked.forEach((technician,index) => {
      let card = nodes.get(technician.id);
      if (!card) { card = document.createElement('article'); card.dataset.tech = technician.id; }
      card.className = `technician${index === 0 ? ' best' : ''}`;
      card.innerHTML = `<div class="tech-top"><span class="avatar${index % 2 ? ' pale' : ''}">${technician.initials}</span><div><h3 class="tech-name">${technician.name}</h3><span class="tech-role">${technician.role}</span></div>${index === 0 ? '<span class="tag gold">↗ Best match</span>' : ''}</div><div class="tech-metrics"><div><span>SKILL MATCH</span><strong>${technician.match ? '✓ Specialist' : 'Different trade'}</strong></div><div><span>DISTANCE</span><strong>${technician.distance[area].toFixed(1)} km</strong></div><div><span>WORKLOAD</span><strong>${technician.jobs} ${technician.jobs === 1 ? 'job' : 'jobs'} today</strong></div></div>`;
      technicianList.appendChild(card);
    });
    if (!reducedMotion.matches) [...technicianList.children].forEach(card => {
      const before = oldPositions.get(card.dataset.tech);
      if (before !== undefined) {
        const delta = before - card.getBoundingClientRect().top;
        if (delta) card.animate([{transform:`translateY(${delta}px)`},{transform:'translateY(0)'}], {duration:460,easing:'cubic-bezier(.2,.7,.2,1)'});
      }
    });
    const best = ranked[0];
    document.querySelector('#ranking-note').textContent = `${best.name} leads: relevant skills, ${best.distance[area].toFixed(1)} km away and ${best.jobs} ${best.jobs === 1 ? 'job' : 'jobs'} already on the schedule.`;
  }
  document.querySelector('#service-type')?.addEventListener('change', rankTechnicians);
  document.querySelector('#service-area')?.addEventListener('change', rankTechnicians);

  document.querySelectorAll('.faq-list details').forEach(details => {
    const summary = details.querySelector('summary');
    summary.setAttribute('aria-expanded', String(details.open));
    details.addEventListener('toggle', () => summary.setAttribute('aria-expanded', String(details.open)));
  });
  document.querySelectorAll('[data-contact]').forEach(link => { link.href = `mailto:${CONTACT_EMAIL}`; link.textContent = CONTACT_EMAIL; });
  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();
  const form = document.querySelector('#demo-form');
  function validateField(input) {
    const value = input.value.trim();
    let message = '';
    if (!value) message = input.name === 'name' ? 'Please enter your name.' : input.name === 'company' ? 'Please enter your company name.' : 'Please enter your phone number.';
    else if (input.name === 'phone' && (!/^[+\d\s().-]+$/.test(value) || value.replace(/\D/g,'').length < 7 || value.replace(/\D/g,'').length > 15)) message = 'Enter a phone number with 7–15 digits.';
    input.setAttribute('aria-invalid', String(Boolean(message)));
    document.querySelector(`#${input.id}-error`).textContent = message;
    return !message;
  }
  form?.querySelectorAll('input').forEach(input => {
    input.addEventListener('blur', () => { if (input.value || input.hasAttribute('aria-invalid')) validateField(input); });
    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') validateField(input); document.querySelector('#form-success').hidden = true; });
  });
  form?.addEventListener('submit', event => {
    event.preventDefault();
    const fields = [...form.querySelectorAll('input')];
    const results = fields.map(validateField);
    if (results.some(valid => !valid)) { fields[results.indexOf(false)].focus(); return; }
    const name = form.elements.name.value.trim();
    const company = form.elements.company.value.trim();
    const phone = form.elements.phone.value.trim();
    const subject = `Fleeto demo request — ${company}`;
    const body = `Hello Fleeto,\n\nI’d like to learn more about Fleeto for our team.\n\nName: ${name}\nCompany: ${company}\nPhone: ${phone}\n\nPlease get in touch to arrange a demo.\n`;
    const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const success = document.querySelector('#form-success');
    success.replaceChildren(document.createTextNode('Your email draft is ready. Send it from your email app to request a demo. '));
    const fallback = document.createElement('a');
    fallback.href = mailto;
    fallback.textContent = 'Open the draft again';
    success.appendChild(fallback);
    success.hidden = false;
    window.location.href = mailto;
  });

  renderStory(0);
  rankTechnicians();
  requestFrame();
})();
