// Browser Extension/sidebar.js
// This module should be injected by content.js

class FMP_Sidebar {
  constructor() {
    this.isOpen = false;
    this.init();
  }

  async init() {
    const sidebarUrl = chrome.runtime.getURL('sidebar.html');
    const response = await fetch(sidebarUrl);
    const html = await response.text();
    document.body.insertAdjacentHTML('beforeend', html);

    this.el = document.getElementById('fmp-sidebar');
    this.overlay = document.getElementById('fmp-sidebar-overlay');
    this.scoreValueEl = document.getElementById('fmp-sb-score-value');
    this.gaugeFgEl = document.getElementById('fmp-sb-gauge-fg');
    this.goodListEl = document.getElementById('fmp-sb-good-list');
    this.badListEl = document.getElementById('fmp-sb-bad-list');
    this.rewriteBtn = document.getElementById('fmp-sb-rewrite-btn');
    this.editBtn = document.getElementById('fmp-sb-edit-btn');
    this.logoEl = this.el.querySelector('.fmp-sb-logo');
    this.logoEl.src = chrome.runtime.getURL('logo.png');

    this.bindEvents();
    this.listenForUpdates();
  }

  bindEvents() {
    this.el.querySelector('.fmp-sb-close').addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', () => this.close());
    this.editBtn.addEventListener('click', () => this.close());
    
    document.addEventListener('fmp-open-sidebar', () => this.open());
    
    // Placeholder insertion
    this.badListEl.addEventListener('click', (e) => {
      const target = e.target.closest('li[data-placeholder]');
      if (target) {
        const placeholder = target.getAttribute('data-placeholder');
        document.dispatchEvent(new CustomEvent('fmp-insert-placeholder', { detail: placeholder }));
        this.close();
      }
    });

    // Rewrite
    this.rewriteBtn.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('fmp-rewrite-prompt'));
        this.close();
    });
  }

  listenForUpdates() {
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'local' && changes.fmpCurrentPromptData && this.isOpen) {
        this.populate(changes.fmpCurrentPromptData.newValue);
      }
    });
  }

  open() {
    this.isOpen = true;
    this.el.classList.add('visible');
    this.overlay.classList.add('visible');
    chrome.storage.local.get('fmpCurrentPromptData', (data) => {
      if (data.fmpCurrentPromptData) {
        this.populate(data.fmpCurrentPromptData);
      }
    });
  }

  close() {
    this.isOpen = false;
    this.el.classList.remove('visible');
    this.overlay.classList.remove('visible');
  }
  
  populate(data) {
    if (!data) return;
    const { score, fails, breakdown, reasons, prompt } = data;

    // Update gauge
    this.scoreValueEl.textContent = score;
    this.updateGauge(score);

    // Populate lists
    this.goodListEl.innerHTML = '';
    this.badListEl.innerHTML = '';
    
    // Clear existing reasons to avoid duplication
    const reasonsContainer = document.getElementById('fmp-sb-reasons-container');
    if (reasonsContainer) reasonsContainer.remove();

    // New compact grading: use fails array if present
    const failTips = {
      LEN: 'Length',
      CLR: 'Clarity',
      SPC: 'Specificity',
      VAG: 'Vagueness',
      DUP: 'Duplication',
      VAR: 'Variety'
    };
    const passExplainers = {
      LEN: 'Prompt has a suitable length without unnecessary filler',
      CLR: 'Prompt has a clear instruction or question',
      SPC: 'Prompt gives enough context and relevant details',
      VAG: 'Prompt uses precise and concrete language',
      DUP: 'Prompt is clean with no repetition or contradictions',
      VAR: 'Prompt uses varied wording and structure'
    };
    const failExplainers = {
      LEN: {
        subtitle: 'Prompt is too long or filled with fluff',
        badExample: 'Write a detailed, comprehensive guide covering this, that, and everything else under the sun.',
        goodExample: 'Outline key steps to bake a cake.'
      },
      CLR: {
        subtitle: 'Prompt is unclear or lacks a directive',
        badExample: 'Help me with Python code.',
        goodExample: 'Review this Python function for memory optimization.'
      },
      SPC: {
        subtitle: 'Prompt is too vague or missing context',
        badExample: 'Give me marketing tips.',
        goodExample: 'List 5 growth marketing tactics for a B2B SaaS startup.'
      },
      VAG: {
        subtitle: 'Prompt uses ambiguous terms',
        badExample: 'Make it cool.',
        goodExample: 'Adopt a formal and persuasive tone.'
      },
      DUP: {
        subtitle: 'Prompt repeats or contradicts itself',
        badExample: 'Explain AI, then describe AI again.',
        goodExample: 'Explain AI and its key use cases.'
      },
      VAR: {
        subtitle: 'Prompt is overly repetitive',
        badExample: 'Translate text. Translate text.',
        goodExample: 'Translate this paragraph into French.'
      }
    };
    const allCodes = ['LEN','CLR','SPC','VAG','DUP','VAR'];
    if (Array.isArray(fails)) {
      const needsAttention = fails;
      const lookingGood = allCodes.filter(code => !fails.includes(code));
      lookingGood.forEach(code => {
        this.goodListEl.innerHTML += `
          <li>
            <div class="fmp-item-title fmp-pass-title">✓ ${failTips[code]}</div>
            <div class="fmp-item-explainer fmp-pass-explainer">${passExplainers[code]}</div>
          </li>`;
      });
      needsAttention.forEach(code => {
        const expl = failExplainers[code];
        this.badListEl.innerHTML += `
          <li class="fmp-fail-card">
            <div class="fmp-item-title fmp-fail-title"><span class="fmp-fail-icon">❌</span> ${failTips[code].toUpperCase()}</div>
            <div class="fmp-item-explainer fmp-fail-subtitle">${expl.subtitle}</div>
            <div class="fmp-bad-label">Bad Example</div>
            <div class="fmp-bad-bg fmp-bad-example">“${expl.badExample}”</div>
            <div class="fmp-good-label">Improved Prompt</div>
            <div class="fmp-good-example">“${expl.goodExample}”</div>
          </li>`;
      });
    } else if (breakdown) {
      // Old breakdown-based logic for backward compatibility
      const dimensionMap = {
        length:   { title: "Length" },
        clarity:  { title: "Clear action" },
        specific: { title: "Audience & format" },
        vague:    { title: "Avoid vagueness" },
        dup:      { title: "No repetition" },
        variety:  { title: "Word variety" }
      };
      // Separate passed and failed criteria
      const passed = [];
      const failed = [];
      for (const key in breakdown) {
        if (breakdown[key] === 'pass') {
          passed.push(dimensionMap[key].title);
        } else {
          failed.push(dimensionMap[key].title);
        }
      }
      // Populate "Looking good"
      passed.forEach(title => {
        this.goodListEl.innerHTML += `<li><div class="fmp-item-title">✓ ${title}</div></li>`;
      });
      // Populate "Needs attention"
      failed.forEach(title => {
        this.badListEl.innerHTML += `<li><div class="fmp-item-title">❌ ${title}</div></li>`;
      });
    }
    // Add the "Reasons" section if there are any
    if (reasons && reasons.length > 0) {
      const reasonsHtml = `
        <div id="fmp-sb-reasons-container">
          <h3 class="fmp-sb-list-header">Key Reasons 💡</h3>
          <ul id="fmp-sb-reasons-list" class="fmp-sb-list">
            ${reasons.map(reason => `<li>${reason}</li>`).join('')}
          </ul>
        </div>
      `;
      this.badListEl.closest('#fmp-sb-bad-list-container').insertAdjacentHTML('afterend', reasonsHtml);
    }

    // Update buttons
    if (score >= 90) {
      this.rewriteBtn.disabled = true;
      this.rewriteBtn.textContent = '✅ Solid prompt';
      this.editBtn.textContent = 'Close';
    } else {
      this.rewriteBtn.disabled = false;
      this.rewriteBtn.textContent = '⚡ One-click rewrite';
      this.editBtn.textContent = '✍ I’ll edit';
    }
  }

  updateGauge(score) {
    const radius = this.gaugeFgEl.r.baseVal.value;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    this.gaugeFgEl.style.strokeDasharray = `${circumference}`;
    this.gaugeFgEl.style.strokeDashoffset = offset;

    let colorVar;
    if (score > 75) {
      colorVar = '--fmp-sb-accent-green';
    } else if (score > 40) {
      colorVar = '--fmp-sb-accent-amber';
    } else {
      colorVar = '--fmp-sb-accent-red';
    }
    this.gaugeFgEl.style.stroke = `var(${colorVar})`;
  }
}

// Ensure it only runs once
if (typeof window.fmpSidebarInstance === 'undefined') {
  window.fmpSidebarInstance = new FMP_Sidebar();
} 