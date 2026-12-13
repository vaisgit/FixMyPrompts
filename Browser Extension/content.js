// content.js
// This script injects a floating score card on supported AI chat sites.
// It is designed to be resilient to dynamic page updates.

(function () {
  // Prevent the script from being injected multiple times.
  if (window.__fixMyPromptsInjected) {
    return;
  }
  window.__fixMyPromptsInjected = true;

  let promptTextarea = null;
  let scoreCard = null;
  let scoreGaugeFg = null;
  let scoreValueText = null;
  let actionBar = null;
  let observer = null;
  let lastGradeRequestTime = 0;

  /**
   * Programmatically sets the value of an input/textarea and dispatches the
   * events necessary to notify frameworks like React that the value has changed.
   * @param {HTMLElement} element The textarea or input element.
   * @param {string} value The value to set.
   */
  function setNativeValueAndDispatchEvents(element, value) {
    // Perplexity/Lexical compatibility: contenteditable div with span[data-lexical-text="true"]
    if (element.isContentEditable) {
      const lexicalSpan = element.querySelector('span[data-lexical-text="true"]');
      if (lexicalSpan) {
        lexicalSpan.textContent = value;
        // Dispatch input event on the outer div
        const inputEvent = new Event('input', { bubbles: true, cancelable: true });
        element.dispatchEvent(inputEvent);
        return;
      }
    }
    // Get the property descriptor for 'value' to check for a native setter.
    const valueDescriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value');

    if (valueDescriptor && typeof valueDescriptor.set === 'function') {
      // This is a standard input/textarea. Use the native setter trick for framework compatibility.
      valueDescriptor.set.call(element, value);
    } else {
      // This is likely a contenteditable div. Fall back to setting textContent.
      element.textContent = value;
    }

    // Dispatch a series of events to ensure the framework is notified of the change.
    const events = [
      new Event('input', { bubbles: true, cancelable: true }),
      new Event('change', { bubbles: true, cancelable: true }),
    ];
    
    events.forEach(event => element.dispatchEvent(event));
  }

  // Debounce utility to limit how often a function is called.
  function debounce(func, wait) {
    let timeout;
    return function (...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  }

  // Find the most likely main prompt input on the page.
  function findPromptTextarea() {
    const selectors = [
      'div[contenteditable="true"][id="prompt-textarea"]', // New ChatGPT contenteditable div
      'div[contenteditable="true"][class*="ProseMirror"]', // ChatGPT ProseMirror editor
      'textarea[name="prompt-textarea"]', // Old ChatGPT textarea (now hidden)
      'textarea[data-id="root"]',          // Very old ChatGPT
      'textarea[placeholder*="Message"]',  // Common pattern
      'div[contenteditable="true"][aria-label*="prompt"]',
      'div[contenteditable="true"][aria-label*="message"]',
      'textarea',                          // Fallback
      'div[contenteditable="true"]',        // Fallback
    ];
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (el) {
        // For contenteditable divs, check if they're actually visible and usable
        if (el.isContentEditable) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 50 && rect.height > 20 && window.getComputedStyle(el).display !== 'none') {
            console.log('[FMP] findPromptTextarea: found contenteditable div:', selector);
            return el;
          }
        } else if (isElementVisible(el)) {
          console.log('[FMP] findPromptTextarea: found textarea:', selector);
          return el;
        }
      }
    }
    console.log('[FMP] findPromptTextarea: no suitable input found');
    return null;
  }
  
  // Check if an element is sufficiently visible to be considered a target.
  function isElementVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const isVisible = (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
    // Also check that it has a reasonable size and is not hidden.
    return isVisible && rect.width > 50 && rect.height > 20 && window.getComputedStyle(el).display !== 'none';
  }

  // This function is called when the user types in the prompt textarea.
  const onPromptInput = debounce(() => {
    console.log('[FMP] onPromptInput triggered');
    requestPromptGrade();
  }, 1000);

  function requestPromptGrade() {
    const now = Date.now();
    if (now - lastGradeRequestTime < 5000) {
      // Throttled: it's been less than 5 seconds since the last request.
      console.log('[FMP] requestPromptGrade: throttled, skipping');
      return;
    }
    lastGradeRequestTime = now;

    // Always get the latest input node
    const latestInput = findPromptTextarea();
    if (!latestInput) {
      console.log('[FMP] requestPromptGrade: no promptTextarea found (latest)');
      updateScoreCard(null);
      return;
    }
    promptTextarea = latestInput;

    let text = '';
    if (promptTextarea.isContentEditable) {
      const pTags = promptTextarea.querySelectorAll('p');
      if (pTags.length > 0) {
        text = Array.from(pTags).map(p => p.textContent).join('\n');
      } else {
        text = promptTextarea.textContent || '';
      }
      console.log('[FMP] requestPromptGrade: contenteditable text extraction, length =', text.length);
    } else {
      text = promptTextarea.value || promptTextarea.textContent || '';
      console.log('[FMP] requestPromptGrade: textarea text extraction, length =', text.length);
    }
    console.log('[FMP] requestPromptGrade: text preview =', text.substring(0, 50));
    if (text.trim() === '') {
      console.log('[FMP] requestPromptGrade: empty text, updating to null');
      updateScoreCard(null);
      return;
    }
    if (scoreCard) scoreCard.classList.add('is-loading');
    console.log('[FMP] requestPromptGrade: sending GRADE_PROMPT message');
    try {
      chrome.runtime.sendMessage({
        type: 'GRADE_PROMPT',
        prompt: text
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('[FMP] requestPromptGrade: chrome.runtime.lastError =', chrome.runtime.lastError);
        }
      });
    } catch (err) {
      console.error('[FMP] requestPromptGrade: Extension context invalidated or messaging failed:', err);
      updateScoreCard(null);
    }
  }

  // Listen for score updates from the background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('[FMP] onMessage received:', request.type);
    if (request.type === 'PROMPT_SCORE') {
      if (scoreCard) scoreCard.classList.remove('is-loading');
      console.log('[FMP] PROMPT_SCORE received:', request);
      updateScoreCard(request);
      // Also save the full data packet for the sidebar
      chrome.storage.local.set({ fmpCurrentPromptData: request });
    } else if (request.type === 'PROMPT_SCORE_ERROR') {
      if (scoreCard) scoreCard.classList.remove('is-loading');
      console.error('[FMP] PROMPT_SCORE_ERROR received:', request.error);
    }
  });

  // Updates the entire score card UI based on the new score.
  function updateScoreCard(data) {
    if (!scoreCard) return;
    const score = (data && typeof data.score === 'number') ? data.score : null;
    if (score === null) {
      scoreValueText.textContent = '-';
      scoreValueText.className = '';
      actionBar.className = 'fmp-action-bar is-waiting';
      actionBar.innerHTML = 'Waiting for prompt...';
      actionBar.disabled = true;
      setGauge(0, 'var(--fmp-score-color-base)');
      return;
    }
    actionBar.disabled = false;
    scoreValueText.textContent = score;
    const percentage = score / 100;
    let gaugeColorVar;
    let scoreClass;
    if (score < 50) {
      gaugeColorVar = 'var(--fmp-score-color-bad)';
      scoreClass = 'is-bad';
    } else if (score < 90) {
      gaugeColorVar = 'var(--fmp-score-color-ok)';
      scoreClass = 'is-ok';
    } else {
      gaugeColorVar = 'var(--fmp-score-color-good)';
      scoreClass = 'is-good';
    }
    if (score === 100) {
      scoreClass += ' is-triple-digit';
    }
    scoreValueText.className = scoreClass;
    setGauge(percentage, gaugeColorVar);
    if (score < 90) {
      actionBar.className = 'fmp-action-bar is-warning';
      actionBar.textContent = 'Fix issues';
    } else {
      actionBar.className = 'fmp-action-bar is-success';
      actionBar.textContent = 'Solid prompt';
    }
  }

  // Helper to update the SVG gauge.
  function setGauge(percentage, color) {
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage * circumference);
    scoreGaugeFg.style.strokeDasharray = `${circumference}`;
    scoreGaugeFg.style.strokeDashoffset = offset;
    scoreGaugeFg.style.stroke = color;
  }

  // Attach event listeners to the identified prompt textarea.
  function attachToTextarea(textarea) {
    if (!textarea) {
      console.log('[FMP] attachToTextarea: no textarea provided');
      return;
    }
    if (promptTextarea === textarea) {
      // Already attached
      return;
    }
    console.log('[FMP] attachToTextarea: attaching to textarea', textarea);
    promptTextarea = textarea;
    textarea.removeEventListener('input', onPromptInput);
    textarea.removeEventListener('change', onPromptInput);
    textarea.removeEventListener('blur', onPromptInput);
    textarea.addEventListener('input', onPromptInput);
    textarea.addEventListener('change', onPromptInput);
    textarea.addEventListener('blur', onPromptInput);
    console.log('[FMP] attachToTextarea: listeners attached');
    setTimeout(() => {
      onPromptInput({ target: textarea });
    }, 100);
  }

  // Main initialization function for the content script.
  function initialize() {
    console.log('[FMP] initialize: starting');
    createScoreCard();
    const textarea = findPromptTextarea();
    if (textarea) {
      console.log('[FMP] initialize: textarea found, attaching');
      attachToTextarea(textarea);
      showScoreCard();
    } else {
      console.log('[FMP] initialize: no textarea found initially');
    }
    startObserver();
  }

  // Use MutationObserver to detect when the textarea is added or removed.
  function startObserver() {
    if (observer) observer.disconnect();
    observer = new MutationObserver((mutations) => {
      const newTextarea = findPromptTextarea();
      if (newTextarea && newTextarea !== promptTextarea) {
        console.log('[FMP] Observer: new textarea found, reattaching');
        attachToTextarea(newTextarea);
        // Only restore if previously visible and not minimized by user or rewrite
        if (!isMinimised || (minimisationReason !== 'user' && minimisationReason !== 'rewrite')) {
          showScoreCard();
          console.log('[FMP] Observer: textarea found, scoreCard shown');
        }
      } else if (!newTextarea && promptTextarea) {
        console.log('[FMP] Observer: textarea lost, but keeping widget visible');
        promptTextarea = null;
        // Do NOT minimize here. Just leave the widget as is.
        console.log('[FMP] Observer: textarea missing, no minimization');
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    console.log('[FMP] Observer started');
  }
  
  // At the top of the script, after the IIFE check:
  if (window.__fixMyPromptsWidget) {
    console.log('[FMP] Widget already present, skipping creation.');
    return;
  }
  window.__fixMyPromptsWidget = true;

  // Create the floating score card element.
  function createScoreCard() {
    // Only remove/recreate widget on full page reload, not on every DOM mutation
    const existingCard = document.getElementById('fixmyprompts-score-card');
    if (existingCard) {
      existingCard.remove();
      console.log('[FMP] createScoreCard: removed existing score card');
    }
    const existingMinBtn = document.getElementById('fmp-minimised-btn');
    if (existingMinBtn) {
      existingMinBtn.remove();
      console.log('[FMP] createScoreCard: removed existing minimized button');
    }
    scoreCard = document.createElement('div');
    scoreCard.id = 'fixmyprompts-score-card';
    scoreCard.style.position = 'fixed';
    scoreCard.style.bottom = '32px';
    scoreCard.style.right = '32px';
    scoreCard.style.zIndex = '999999';
    const logoUrl = chrome.runtime.getURL('logo.png');
    scoreCard.innerHTML = `
      <div class="fmp-card-header">
        <div class="fmp-score-label">
          <img src="${logoUrl}" alt="FixMyPrompts" class="fmp-logo-img">
          <span>PROMPT SCORE</span>
        </div>
        <div class="fmp-gauge">
          <svg class="fmp-gauge-svg" viewBox="0 0 100 100">
            <circle class="fmp-gauge-bg" cx="50" cy="50" r="40"></circle>
            <circle class="fmp-gauge-fg" id="fmp-gauge-fg" cx="50" cy="50" r="40"></circle>
          </svg>
          <div class="fmp-spinner"></div>
          <div class="fmp-gauge-text">
            <span id="fmp-score-value">-</span>
            <span id="fmp-score-total">/100</span>
          </div>
        </div>
      </div>
      <div class="fmp-bottom-row" style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:8px;">
        <button class="fmp-action-bar" id="fmp-action-bar" style="flex:1;max-width:180px;">Waiting for prompt...</button>
        <button class="fmp-minimise-icon" title="Minimize this window" style="width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:none;border:none;padding:0;cursor:pointer;transition:box-shadow 0.15s, border 0.15s;"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#2563eb"><path d="M80-520v-80h144L52-772l56-56 172 172v-144h80v280H80Zm80 360q-33 0-56.5-23.5T80-240v-200h80v200h320v80H160Zm640-280v-280H440v-80h360q33 0 56.5 23.5T880-720v280h-80ZM560-160v-200h320v200H560Z"/></svg></button>
      </div>
    `;
    document.body.appendChild(scoreCard);
    // Reset donut animation if needed
    const donut = scoreCard.querySelector('.fmp-gauge-fg');
    if (donut) {
      donut.style.animation = 'none';
      donut.offsetHeight; // trigger reflow
      donut.style.animation = '';
      console.log('[FMP] createScoreCard: donut animation reset');
    }
    // Cache elements
    scoreGaugeFg = scoreCard.querySelector('#fmp-gauge-fg');
    scoreValueText = scoreCard.querySelector('#fmp-score-value');
    actionBar = scoreCard.querySelector('#fmp-action-bar');
    actionBar.addEventListener('click', () => {
      requestPromptGrade();
      document.dispatchEvent(new CustomEvent('fmp-open-sidebar'));
    });
    // Minimise icon logic
    const minIcon = scoreCard.querySelector('.fmp-minimise-icon');
    minIcon.title = 'Minimize this window';
    minIcon.onmouseenter = () => {
      minIcon.style.background = '#fff';
      minIcon.style.border = '2px solid #2563eb';
      minIcon.style.boxShadow = '0 2px 8px rgba(37,99,235,0.08)';
    };
    minIcon.onmouseleave = () => {
      minIcon.style.background = 'none';
      minIcon.style.border = 'none';
      minIcon.style.boxShadow = 'none';
    };
    minIcon.onclick = () => minimiseScoreCard('user');
    // Set initial gauge state
    setGauge(0, 'var(--fmp-score-color-base)');
  }

  // --- Minimize logic state ---
  let isMinimised = false;
  let minimisedBtn = null;
  let minimisationReason = null; // 'user', 'rewrite', or null

  function showScoreCard() {
    if (scoreCard) {
      scoreCard.classList.add('visible');
      if (minimisedBtn) minimisedBtn.style.display = 'none';
      isMinimised = false;
      minimisationReason = null;
      console.log('[FMP] showScoreCard: scoreCard visible, minimisedBtn hidden');
    }
  }
  function minimiseScoreCard(reason) {
    if (scoreCard) scoreCard.classList.remove('visible');
    if (!minimisedBtn) {
      minimisedBtn = document.createElement('button');
      minimisedBtn.id = 'fmp-minimised-btn';
      minimisedBtn.style.position = 'fixed';
      minimisedBtn.style.bottom = '32px';
      minimisedBtn.style.right = '32px';
      minimisedBtn.style.width = '48px';
      minimisedBtn.style.height = '48px';
      minimisedBtn.style.borderRadius = '50%';
      minimisedBtn.style.background = '#fff';
      minimisedBtn.style.border = '2.5px solid #2563eb';
      minimisedBtn.style.boxShadow = '0 2px 8px rgba(37,99,235,0.08)';
      minimisedBtn.style.display = 'flex';
      minimisedBtn.style.alignItems = 'center';
      minimisedBtn.style.justifyContent = 'center';
      minimisedBtn.style.zIndex = '999999';
      minimisedBtn.innerHTML = `<img src="${chrome.runtime.getURL('icon48.png')}" alt="FixMyPrompts" style="width:28px;height:28px;">`;
      minimisedBtn.onclick = () => showScoreCard();
      document.body.appendChild(minimisedBtn);
      console.log('[FMP] minimiseScoreCard: minimisedBtn created and appended');
    } else {
      minimisedBtn.style.display = 'flex';
      console.log('[FMP] minimiseScoreCard: minimisedBtn shown');
    }
    isMinimised = true;
    minimisationReason = reason || null;
  }

  // Patch: Always ensure minimisedBtn is visible if both widgets are missing after DOM changes
  function ensureMinimisedBtnVisible() {
    if (!document.getElementById('fixmyprompts-score-card') && (!minimisedBtn || !document.body.contains(minimisedBtn))) {
      minimiseScoreCard();
      console.log('[FMP] ensureMinimisedBtnVisible: fallback triggered');
    }
  }

  // Add minimise icon to the score card
  function addMinimiseIcon() {
    if (!scoreCard) return;
    if (scoreCard.querySelector('.fmp-minimise-icon')) return;
    const minIcon = document.createElement('button');
    minIcon.className = 'fmp-minimise-icon';
    minIcon.title = 'Minimise';
    minIcon.style.position = 'absolute';
    minIcon.style.top = '12px';
    minIcon.style.left = '12px';
    minIcon.style.background = 'none';
    minIcon.style.border = 'none';
    minIcon.style.padding = '0';
    minIcon.style.width = '32px';
    minIcon.style.height = '32px';
    minIcon.style.borderRadius = '50%';
    minIcon.style.display = 'flex';
    minIcon.style.alignItems = 'center';
    minIcon.style.justifyContent = 'center';
    minIcon.style.cursor = 'pointer';
    minIcon.style.transition = 'box-shadow 0.15s, border 0.15s';
    minIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#2563eb"><path d="M80-520v-80h144L52-772l56-56 172 172v-144h80v280H80Zm80 360q-33 0-56.5-23.5T80-240v-200h80v200h320v80H160Zm640-280v-280H440v-80h360q33 0 56.5 23.5T880-720v280h-80ZM560-160v-200h320v200H560Z"/></svg>`;
    minIcon.onmouseenter = () => {
      minIcon.style.background = '#fff';
      minIcon.style.border = '2px solid #2563eb';
      minIcon.style.boxShadow = '0 2px 8px rgba(37,99,235,0.08)';
    };
    minIcon.onmouseleave = () => {
      minIcon.style.background = 'none';
      minIcon.style.border = 'none';
      minIcon.style.boxShadow = 'none';
    };
    minIcon.onclick = () => minimiseScoreCard('user');
    scoreCard.appendChild(minIcon);
  }

  // --- Popup/overlay logic remains the same below ---

  // Show the overlay for improving the prompt.
  function onFabClick() {
    // When the FAB is clicked, it should open the overlay as before.
    // The scoring is separate from the click action.
    let prefill = '';
    if (promptTextarea) {
        const value = promptTextarea.value || promptTextarea.textContent;
        if (promptTextarea.selectionStart !== undefined && promptTextarea.selectionEnd !== undefined && promptTextarea.selectionStart !== promptTextarea.selectionEnd) {
            prefill = value.substring(promptTextarea.selectionStart, promptTextarea.selectionEnd);
        } else {
            prefill = value;
        }
    }
    showOverlay(prefill);
  }

  let overlay = null;
  function showOverlay(prefillText) {
    if (overlay) return;
    const logoUrl = chrome.runtime.getURL('logo.png');
    overlay = document.createElement('div');
    overlay.id = 'fixmyprompts-overlay';
    overlay.innerHTML = `
      <div class="fixmyprompts-modal">
        <img src="${logoUrl}" alt="FixMyPrompts Logo" style="display:block;margin:0 auto 10px auto;height:40px;">
        <h2 class="fixmyprompts-title">FixMyPrompts Helper</h2>
        <textarea class="fixmyprompts-textarea" rows="5" placeholder="Paste or type your prompt here...">${prefillText || ''}</textarea>
        <div class="fixmyprompts-categories" role="radiogroup" aria-label="Prompt category">
          <button type="button" class="fixmyprompts-pill selected" data-value="General" aria-checked="true">General</button>
          <button type="button" class="fixmyprompts-pill" data-value="Creative Writing" aria-checked="false">Creative Writing</button>
          <button type="button" class="fixmyprompts-pill" data-value="Research" aria-checked="false">Research</button>
          <button type="button" class="fixmyprompts-pill" data-value="Problem Solving" aria-checked="false">Problem Solving</button>
          <button type="button" class="fixmyprompts-pill" data-value="Image Generation" aria-checked="false">Image Generation</button>
        </div>
        <button class="fixmyprompts-action">Fix my prompt</button>
        <button class="fixmyprompts-close" title="Close">&times;</button>
      </div>
    `;
    document.body.appendChild(overlay);

    // Pill selection logic
    const pills = overlay.querySelectorAll('.fixmyprompts-pill');
    pills.forEach(pill => {
      pill.onclick = () => {
        pills.forEach(p => {
          p.classList.remove('selected');
          p.setAttribute('aria-checked', 'false');
        });
        pill.classList.add('selected');
        pill.setAttribute('aria-checked', 'true');
      };
    });

    // Close overlay
    overlay.querySelector('.fixmyprompts-close').onclick = closeOverlay;
    overlay.onclick = (e) => { if (e.target === overlay) closeOverlay(); };

    // Action button
    overlay.querySelector('.fixmyprompts-action').onclick = async function () {
      const textarea = overlay.querySelector('.fixmyprompts-textarea');
      const selectedPill = overlay.querySelector('.fixmyprompts-pill.selected');
      const category = selectedPill ? selectedPill.getAttribute('data-value') : 'General';
      const originalPrompt = textarea.value.trim();
      if (!originalPrompt) {
        alert('Please enter a prompt.');
        return;
      }
      this.disabled = true;
      this.textContent = 'Improving...';
      try {
        const resp = await fetch('https://fixmyprompts.com/api/rewrite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ originalPrompt, category })
        });
        if (!resp.ok) throw new Error();
        const data = await resp.json();
        if (!data.improvedPrompt) throw new Error();
        showImprovedPromptUI(data.improvedPrompt, originalPrompt);
      } catch (e) {
        alert('Try again later');
        this.disabled = false;
        this.textContent = 'Fix my prompt';
      }
    };
  }

  // Close overlay
  function closeOverlay() {
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
  }

  // Add a function to render the improved prompt UI
  function showImprovedPromptUI(improvedPrompt, originalPrefill) {
    if (!overlay) return;
    overlay.innerHTML = `
      <div class="fixmyprompts-modal" style="background:#f6fef9;border:1px solid #d1fae5;box-shadow:0 2px 8px rgba(16,185,129,0.08);">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
          <span style="color:#10b981;font-size:1.3em;">✨</span>
          <span style="font-weight:600;font-size:1.1em;color:#111;">Your Improved Prompt</span>
        </div>
        <div id="fixmyprompts-improved-box" style="background:#fff;border-radius:8px;padding:16px 12px;margin-bottom:18px;font-size:1.05em;border:1px solid #e5e7eb;word-break:break-word;color:#111;">${(improvedPrompt || '').replace(/</g,'&lt;')}</div>
        <div style="display:flex;gap:10px;justify-content:flex-start;margin-bottom:10px;">
          <button id="fixmyprompts-back-btn" style="background:#f3f4f6;border:none;color:#374151;padding:8px 18px;border-radius:8px;font-weight:500;cursor:pointer;display:flex;align-items:center;gap:6px;">
            <span style='font-size:1.1em;'>&larr;</span> Go back
          </button>
          <button id="fixmyprompts-copy-btn" style="background:#fff;border:1.5px solid #10b981;color:#10b981;padding:8px 18px;border-radius:8px;font-weight:500;cursor:pointer;display:flex;align-items:center;gap:6px;">
            Copy <span style='font-size:1.1em;'>&#128203;</span>
          </button>
        </div>
      </div>
    `;
    overlay.querySelector('#fixmyprompts-copy-btn').onclick = () => {
      navigator.clipboard.writeText(improvedPrompt || '');
      overlay.querySelector('#fixmyprompts-copy-btn').innerHTML = "Copied! <span style='font-size:1.1em;'>&#128203;</span>";
      setTimeout(()=>{
        overlay.querySelector('#fixmyprompts-copy-btn').innerHTML = "Copy <span style='font-size:1.1em;'>&#128203;</span>";
      }, 1200);
    };
    overlay.querySelector('#fixmyprompts-back-btn').onclick = () => {
      closeOverlay();
      showOverlay(originalPrefill);
    };
    // Automatically minimize the score card after prompt is improved
    minimiseScoreCard('rewrite');
  }

  // Clean up on navigation (for SPA sites)
  window.addEventListener('popstate', closeOverlay);
  window.addEventListener('hashchange', closeOverlay);

  // Wait for the page to be fully loaded before running.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }

  document.addEventListener('fmp-insert-placeholder', (e) => {
    if (promptTextarea) {
        const { selectionStart, selectionEnd } = promptTextarea;
        const text = promptTextarea.value || promptTextarea.textContent;
        const newText = text.slice(0, selectionStart) + e.detail + text.slice(selectionEnd);
        promptTextarea.value = newText;
        promptTextarea.focus();
        promptTextarea.selectionStart = promptTextarea.selectionEnd = selectionStart + e.detail.length;
    }
  });

  document.addEventListener('fmp-rewrite-prompt', async () => {
    if (promptTextarea) {
        const originalPrompt = promptTextarea.value || promptTextarea.textContent || '';

        // 1. GUARD CLAUSE: Prevent API call if the prompt is empty.
        if (originalPrompt.trim() === '') {
            alert('Please enter a prompt before asking for a rewrite.');
            return;
        }

        const rewriteBtn = document.getElementById('fmp-sb-rewrite-btn');
        if (rewriteBtn) {
          rewriteBtn.disabled = true;
          rewriteBtn.textContent = 'Rewriting...';
        }
        
        try {
            const resp = await fetch('https://fixmyprompts.com/api/rewrite', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ originalPrompt, category: 'General' })
            });
            
            if (!resp.ok) {
              // Throw a more informative error to be caught below
              throw new Error(`API returned status ${resp.status}: ${resp.statusText}`);
            }
            
            const data = await resp.json();
            if (!data.improvedPrompt) {
              throw new Error('API response did not contain an improvedPrompt.');
            }
            setNativeValueAndDispatchEvents(promptTextarea, data.improvedPrompt);
            
            // After a rewrite, immediately re-evaluate the new prompt.
            requestPromptGrade();
            
            // Instead of re-scoring, hide the score card and show a success toast.
            if (scoreCard) {
              minimiseScoreCard('rewrite');
            }
            showToast('✅ Your prompt is improved and ready to go!');

        } catch(e) {
            // 2. IMPROVED LOGGING: Provide detailed info in the console for debugging.
            console.error("FMP Rewrite failed. Details logged below.");
            console.error("Error object:", e);
            console.error("Prompt that was sent:", originalPrompt);
            alert("Sorry, the rewrite failed. Please check the browser console for more details.");
        } finally {
          if (rewriteBtn) {
            rewriteBtn.disabled = false;
            rewriteBtn.textContent = '⚡ One-click rewrite';
          }
        }
    }
  });

  /**
   * Creates and shows a temporary toast notification.
   * @param {string} message The message to display in the toast.
   */
  function showToast(message) {
    let toast = document.getElementById('fmp-toast');
    if (toast) {
      toast.remove(); // Remove existing toast to reset animation
    }
    
    toast = document.createElement('div');
    toast.id = 'fmp-toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    // The animation is handled by CSS, but we need to remove the element after.
    setTimeout(() => {
      toast.remove();
    }, 3000); // Duration of the animation
  }
})(); 