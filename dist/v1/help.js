/* Shared, accessible help bubbles. The content stays out of the primary reading flow. */
(function () {
  'use strict';
  const defaults = {en:'More information',zh:'说明',he:'מידע נוסף'};
  const selector = 'button.atlas-help-trigger[data-help]';
  const popupId = 'atlas-help-popover';
  let active = null, popup = null, pinned = false, overPopup = false;
  let showTimer = null, hideTimer = null, frame = null, mutation = null, resize = null;
  let savedDescription = null, dismissed = null;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const language = () => window.AtlasI18n?.getLanguage?.() || document.documentElement.lang.split('-')[0] || 'en';
  const translate = value => window.AtlasI18n?.translate?.(String(value ?? '')) ?? String(value ?? '');
  const labelFor = value => value ? translate(value) : (defaults[language()] || defaults.en);
  const triggerFrom = node => node instanceof Element ? node.closest(selector) : null;

  function button(text, label = '') {
    return `<button type="button" class="atlas-help-trigger" data-help="${esc(text)}" data-help-label="${esc(label)}" aria-label="${esc(labelFor(label))}" aria-expanded="false"><span aria-hidden="true">i</span></button>`;
  }

  function clearTimers() {
    clearTimeout(showTimer); clearTimeout(hideTimer);
    showTimer = hideTimer = null;
  }

  function close() {
    clearTimers();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    mutation?.disconnect(); resize?.disconnect();
    mutation = resize = null;
    if (active) {
      active.setAttribute('aria-expanded', 'false');
      if (savedDescription === null) active.removeAttribute('aria-describedby');
      else active.setAttribute('aria-describedby', savedDescription);
    }
    if (popup) {
      try { if (popup.matches(':popover-open')) popup.hidePopover(); } catch (_) { /* Older browser fallback. */ }
      popup.remove();
    }
    active = popup = null;
    pinned = overPopup = false;
    savedDescription = null;
  }

  function position() {
    frame = null;
    if (!active?.isConnected || !popup?.isConnected) { close(); return; }
    const a = active.getBoundingClientRect();
    const viewport = window.visualViewport;
    const leftEdge = viewport?.offsetLeft || 0, topEdge = viewport?.offsetTop || 0;
    const width = viewport?.width || window.innerWidth;
    const height = viewport?.height || window.innerHeight;
    const bottomEdge = topEdge + height, rightEdge = leftEdge + width;
    if (a.bottom < topEdge || a.top > bottomEdge || a.right < leftEdge || a.left > rightEdge || !a.width || !a.height) { close(); return; }
    popup.style.maxWidth = Math.max(120, Math.min(340, width - 24)) + 'px';
    popup.style.maxHeight = Math.max(80, Math.min(400, height - 32)) + 'px';
    const b = popup.getBoundingClientRect();
    const below = a.bottom + 9, above = a.top - b.height - 9;
    const preferBelow = below + b.height <= bottomEdge - 12 || above < topEdge + 12;
    const top = Math.min(bottomEdge - b.height - 12, Math.max(topEdge + 12, preferBelow ? below : above));
    const left = Math.min(rightEdge - b.width - 12, Math.max(leftEdge + 12, a.left + a.width / 2 - b.width / 2));
    popup.style.left = Math.round(left) + 'px';
    popup.style.top = Math.round(top) + 'px';
    popup.style.setProperty('--help-arrow-x', Math.max(14, Math.min(b.width - 14, a.left + a.width / 2 - left)) + 'px');
    popup.dataset.placement = preferBelow ? 'bottom' : 'top';
    popup.style.visibility = 'visible';
  }

  function reposition() {
    if (popup && frame === null) frame = requestAnimationFrame(position);
  }

  function open(trigger, pin = false) {
    if (!trigger?.isConnected || !trigger.dataset.help?.trim()) return;
    clearTimers();
    if (active === trigger && popup) { pinned = pinned || pin; return; }
    close();
    dismissed = null;
    active = trigger; pinned = pin;
    popup = document.createElement('div');
    popup.id = popupId;
    popup.className = 'atlas-help-popover';
    popup.dataset.i18nIgnore = '';
    popup.setAttribute('role', 'tooltip');
    popup.setAttribute('popover', 'manual');
    popup.dir = language() === 'he' ? 'rtl' : 'ltr';
    popup.textContent = translate(trigger.dataset.help);
    popup.style.visibility = 'hidden';
    // A popover inside the current modal stays available to its focus/accessibility tree.
    (trigger.closest('dialog[open]') || document.body).append(popup);
    savedDescription = trigger.getAttribute('aria-describedby');
    trigger.setAttribute('aria-describedby', [savedDescription, popupId].filter(Boolean).join(' '));
    trigger.setAttribute('aria-expanded', 'true');
    if (typeof popup.showPopover === 'function') {
      try { popup.showPopover(); } catch (_) { popup.removeAttribute('popover'); }
    } else popup.removeAttribute('popover');
    popup.addEventListener('pointerenter', () => { overPopup = true; clearTimeout(hideTimer); });
    popup.addEventListener('pointerleave', () => { overPopup = false; scheduleClose(); });
    mutation = new MutationObserver(() => { if (!active?.isConnected || !popup?.isConnected) close(); });
    mutation.observe(document.body, {childList:true,subtree:true});
    if (typeof ResizeObserver !== 'undefined') {
      resize = new ResizeObserver(reposition);
      resize.observe(trigger); resize.observe(popup);
    }
    position();
  }

  function scheduleClose() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!pinned && !overPopup && document.activeElement !== active) close();
    }, 220);
  }

  function refreshLabels() {
    document.querySelectorAll(selector).forEach(el => {
      el.setAttribute('aria-label', labelFor(el.dataset.helpLabel));
    });
  }

  function start() {
    document.addEventListener('pointerover', event => {
      if (event.pointerType === 'touch') return;
      const trigger = triggerFrom(event.target);
      if (!trigger || trigger.contains(event.relatedTarget)) return;
      if (dismissed === trigger) return;
      clearTimeout(hideTimer);
      if (active === trigger) return;
      clearTimeout(showTimer);
      showTimer = setTimeout(() => open(trigger), 160);
    });
    document.addEventListener('pointerout', event => {
      const trigger = triggerFrom(event.target);
      if (!trigger || trigger.contains(event.relatedTarget)) return;
      if (dismissed === trigger) dismissed = null;
      clearTimeout(showTimer);
      if (popup?.contains(event.relatedTarget)) return;
      if (active === trigger) scheduleClose();
    });
    document.addEventListener('focusin', event => {
      const trigger = triggerFrom(event.target);
      if (trigger && dismissed !== trigger) open(trigger);
    });
    document.addEventListener('focusout', event => {
      if (triggerFrom(event.target) === active && !popup?.contains(event.relatedTarget)) {
        pinned = false;
        scheduleClose();
      }
      if (triggerFrom(event.target) === dismissed) dismissed = null;
    });
    document.addEventListener('click', event => {
      const trigger = triggerFrom(event.target);
      if (trigger) {
        // Avoid activating a surrounding label or application-level action handler.
        event.preventDefault(); event.stopPropagation();
        if (active === trigger && pinned) { dismissed = trigger; close(); }
        else open(trigger, true);
      } else if (popup?.contains(event.target)) {
        event.stopPropagation();
      } else if (active) close();
    }, true);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && popup) {
        event.preventDefault(); event.stopPropagation();
        dismissed = active; close();
      }
    }, true);
    document.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    window.visualViewport?.addEventListener('resize', reposition);
    window.visualViewport?.addEventListener('scroll', reposition);
    document.addEventListener('atlas-language-change', () => { close(); dismissed = null; refreshLabels(); });
    refreshLabels();
  }

  window.AtlasHelp = {button, close};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
