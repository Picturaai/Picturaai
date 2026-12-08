import { NextResponse } from 'next/server'

const WIDGET_SCRIPT = `(function(){
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var TOKEN_TTL_MS = 5 * 60 * 1000;
  var INSTANCES = new WeakMap();

  function base64Encode(obj){
    try { return btoa(JSON.stringify(obj)); } catch(e){ return ''; }
  }

  function uniqueNumericOptions(answer){
    var set = [answer];
    var deltas = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
    deltas.sort(function(){ return Math.random() - 0.5; });
    for (var i = 0; i < deltas.length && set.length < 4; i++) {
      var candidate = answer + deltas[i];
      if (candidate > 0 && set.indexOf(candidate) === -1) set.push(candidate);
    }
    var fallback = answer + 1;
    while (set.length < 4) {
      if (set.indexOf(fallback) === -1) set.push(fallback);
      fallback += 1;
    }
    set.sort(function(){ return Math.random() - 0.5; });
    return set.map(String);
  }

  var PATTERNS = [
    { q: '2, 4, 6, 8, ?', next: 10 },
    { q: '1, 3, 5, 7, ?', next: 9 },
    { q: '3, 6, 9, 12, ?', next: 15 },
    { q: '1, 4, 9, 16, ?', next: 25 },
    { q: '2, 4, 8, 16, ?', next: 32 },
    { q: '10, 20, 30, 40, ?', next: 50 }
  ];

  var WORDS = [
    { scrambled: 'UEBL', answer: 'BLUE' },
    { scrambled: 'ETRE', answer: 'TREE' },
    { scrambled: 'PLAPE', answer: 'APPLE' },
    { scrambled: 'ATWER', answer: 'WATER' },
    { scrambled: 'DOLUC', answer: 'CLOUD' },
    { scrambled: 'ENERG', answer: 'GREEN' }
  ];

  var SEQUENCES = [
    { q: 'Monday, Tuesday, Wednesday, ?', options: ['Friday', 'Thursday', 'Sunday', 'Saturday'], answer: 'Thursday' },
    { q: 'January, February, March, ?', options: ['May', 'April', 'June', 'December'], answer: 'April' },
    { q: 'A, B, C, D, ?', options: ['F', 'E', 'G', 'Z'], answer: 'E' },
    { q: 'Spring, Summer, Fall, ?', options: ['Spring', 'Winter', 'Autumn', 'Rain'], answer: 'Winter' }
  ];

  var TYPES = ['math', 'pattern', 'word', 'sequence', 'slider', 'hold'];

  function makeChallenge(excludeType){
    var pool = excludeType ? TYPES.filter(function(t){ return t !== excludeType; }) : TYPES;
    var type = pool[Math.floor(Math.random() * pool.length)];

    if (type === 'math') {
      var mode = Math.floor(Math.random() * 3);
      var a, b, ans, q;
      if (mode === 0) {
        a = Math.floor(Math.random() * 11) + 4;
        b = Math.floor(Math.random() * 10) + 3;
        ans = a + b;
        q = 'What is ' + a + ' + ' + b + '?';
      } else if (mode === 1) {
        a = Math.floor(Math.random() * 14) + 12;
        b = Math.floor(Math.random() * 8) + 2;
        ans = a - b;
        q = 'What is ' + a + ' - ' + b + '?';
      } else {
        a = Math.floor(Math.random() * 6) + 2;
        b = Math.floor(Math.random() * 6) + 2;
        ans = a * b;
        q = 'What is ' + a + ' × ' + b + '?';
      }
      return { type: 'math', label: 'Quick Math', question: q, answer: String(ans), options: uniqueNumericOptions(ans) };
    }

    if (type === 'pattern') {
      var p = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
      return { type: 'pattern', label: 'Number Pattern', question: 'Next in sequence: ' + p.q, answer: String(p.next), options: uniqueNumericOptions(p.next) };
    }

    if (type === 'word') {
      var w = WORDS[Math.floor(Math.random() * WORDS.length)];
      var distractors = WORDS.filter(function(x){ return x.answer !== w.answer; })
        .sort(function(){ return Math.random() - 0.5; })
        .slice(0, 3)
        .map(function(x){ return x.answer; });
      var opts = [w.answer].concat(distractors).sort(function(){ return Math.random() - 0.5; });
      return { type: 'word', label: 'Word Unscramble', question: 'Unscramble: ' + w.scrambled, answer: w.answer, options: opts };
    }

    if (type === 'sequence') {
      var s = SEQUENCES[Math.floor(Math.random() * SEQUENCES.length)];
      return { type: 'sequence', label: 'Next in Order', question: s.q, answer: s.answer, options: s.options.slice().sort(function(){ return Math.random() - 0.5; }) };
    }

    if (type === 'slider') {
      var target = Math.floor(Math.random() * 60) + 20;
      return { type: 'slider', label: 'Precision Slider', question: 'Slide to ' + target, answer: String(target), target: target };
    }

    return { type: 'hold', label: 'Human Hold', question: 'Press and hold to verify', answer: 'verified' };
  }

  function resolveTheme(themeAttr){
    if (themeAttr === 'dark') return 'dark';
    if (themeAttr === 'light') return 'light';
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    return 'light';
  }

  function getPalette(theme){
    if (theme === 'dark') {
      return {
        cardBg: '#191614',
        panelBg: '#12100E',
        btnBg: '#221E1B',
        border: '#2E2823',
        text: '#F7F3EE',
        muted: '#A3988E',
        accent: '#C87941',
        accentSoft: 'rgba(200,121,65,0.16)',
        danger: '#F87171'
      };
    }
    return {
      cardBg: '#FCF9F5',
      panelBg: '#FAF6F0',
      btnBg: '#FFFFFF',
      border: '#E2D9CE',
      text: '#1B1613',
      muted: '#786B5E',
      accent: '#C87941',
      accentSoft: 'rgba(200,121,65,0.12)',
      danger: '#B91C1C'
    };
  }

  function invokeGlobal(name, arg){
    if (name && typeof window[name] === 'function') {
      try { window[name](arg); } catch(e) { console.error('[PicturaCaptcha] callback error:', e); }
    }
  }

  function createLogoSvg(){
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<rect x="2" y="2" width="20" height="20" rx="6" fill="#C87941" fill-opacity="0.14" stroke="#C87941" stroke-width="1.6"/>' +
      '<circle cx="12" cy="12" r="4.2" stroke="#C87941" stroke-width="1.8"/>' +
      '<circle cx="16.8" cy="7.2" r="1.2" fill="#C87941"/>' +
      '</svg>';
  }

  function render(target){
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return null;

    var sitekey = el.getAttribute('data-sitekey') || 'demo';
    var callbackName = el.getAttribute('data-callback');
    var expiredCallback = el.getAttribute('data-expired-callback');
    var errorCallback = el.getAttribute('data-error-callback');
    var compact = el.getAttribute('data-size') === 'compact';
    var theme = resolveTheme(el.getAttribute('data-theme') || 'light');
    var c = getPalette(theme);

    var state = {
      token: '',
      attempts: 0,
      interactions: 1,
      status: 'idle',
      challenge: null,
      expiryTimer: null,
      cooldownTimer: null,
      holdTimer: null
    };

    var trackInteraction = function(){ state.interactions += 1; };
    document.addEventListener('pointermove', trackInteraction, { passive: true, once: false });

    el.innerHTML = '';
    el.style.display = 'block';
    el.style.width = '100%';
    el.style.maxWidth = compact ? '304px' : '372px';

    var wrapper = document.createElement('div');
    wrapper.style.border = '1px solid ' + c.border;
    wrapper.style.borderRadius = '12px';
    wrapper.style.overflow = 'hidden';
    wrapper.style.background = c.cardBg;
    wrapper.style.fontFamily = 'DM Sans, system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    wrapper.style.color = c.text;
    wrapper.style.boxSizing = 'border-box';

    var topBar = document.createElement('div');
    topBar.style.display = 'flex';
    topBar.style.alignItems = 'center';
    topBar.style.justifyContent = 'space-between';
    topBar.style.gap = '12px';
    topBar.style.padding = compact ? '12px 14px' : '14px 16px';

    var leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.setAttribute('aria-label', 'Verify you are human');
    leftBtn.style.display = 'flex';
    leftBtn.style.alignItems = 'center';
    leftBtn.style.gap = '11px';
    leftBtn.style.flex = '1';
    leftBtn.style.border = 'none';
    leftBtn.style.background = 'transparent';
    leftBtn.style.padding = '0';
    leftBtn.style.cursor = 'pointer';
    leftBtn.style.color = c.text;
    leftBtn.style.textAlign = 'left';

    var box = document.createElement('span');
    box.style.width = '26px';
    box.style.height = '26px';
    box.style.flexShrink = '0';
    box.style.borderRadius = '6px';
    box.style.border = '2px solid ' + c.border;
    box.style.background = c.btnBg;
    box.style.display = 'inline-flex';
    box.style.alignItems = 'center';
    box.style.justifyContent = 'center';
    box.style.fontWeight = '700';
    box.style.fontSize = '14px';

    var labelWrap = document.createElement('span');
    labelWrap.style.display = 'flex';
    labelWrap.style.flexDirection = 'column';

    var labelText = document.createElement('span');
    labelText.textContent = 'I am human';
    labelText.style.fontSize = '14px';
    labelText.style.fontWeight = '600';
    labelText.style.lineHeight = '1.2';

    var subText = document.createElement('span');
    subText.style.fontSize = '11px';
    subText.style.color = c.muted;
    subText.style.marginTop = '2px';
    subText.style.display = 'none';

    labelWrap.appendChild(labelText);
    labelWrap.appendChild(subText);
    leftBtn.appendChild(box);
    leftBtn.appendChild(labelWrap);

    var brand = document.createElement('div');
    brand.style.display = 'flex';
    brand.style.flexDirection = 'column';
    brand.style.alignItems = 'center';
    brand.style.flexShrink = '0';
    brand.style.borderLeft = '1px solid ' + c.border;
    brand.style.paddingLeft = '12px';
    brand.style.lineHeight = '1';
    brand.innerHTML = createLogoSvg() +
      '<span style="margin-top:4px;font-size:11px;font-weight:700;letter-spacing:-0.01em;">' +
        '<span style="color:' + c.accent + ';">Pictura</span><span>CAPTCHA</span>' +
      '</span>' +
      '<span style="margin-top:4px;font-size:9px;color:' + c.muted + ';">' +
        '<a href="https://picturaai.sbs/captcha/privacy" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;">Privacy</a>' +
        ' · ' +
        '<a href="https://picturaai.sbs/legal" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;">Terms</a>' +
      '</span>';

    topBar.appendChild(leftBtn);
    topBar.appendChild(brand);

    var panel = document.createElement('div');
    panel.style.display = 'none';
    panel.style.borderTop = '1px solid ' + c.border;
    panel.style.background = c.panelBg;
    panel.style.padding = compact ? '12px 14px' : '14px 16px';

    var hiddenPrimary = document.createElement('input');
    hiddenPrimary.type = 'hidden';
    hiddenPrimary.name = 'captchaToken';

    var hiddenAlt = document.createElement('input');
    hiddenAlt.type = 'hidden';
    hiddenAlt.name = 'pictura-captcha-response';

    wrapper.appendChild(topBar);
    wrapper.appendChild(panel);
    wrapper.appendChild(hiddenPrimary);
    wrapper.appendChild(hiddenAlt);
    el.appendChild(wrapper);

    function clearTimers(){
      if (state.expiryTimer) clearTimeout(state.expiryTimer);
      if (state.cooldownTimer) clearInterval(state.cooldownTimer);
      if (state.holdTimer) clearInterval(state.holdTimer);
    }

    function setToken(token){
      state.token = token;
      hiddenPrimary.value = token;
      hiddenAlt.value = token;
      invokeGlobal(callbackName, token);
      el.dispatchEvent(new CustomEvent('pictura-captcha-verified', { detail: { token: token, sitekey: sitekey } }));

      if (state.expiryTimer) clearTimeout(state.expiryTimer);
      state.expiryTimer = setTimeout(function(){
        state.token = '';
        state.status = 'idle';
        hiddenPrimary.value = '';
        hiddenAlt.value = '';
        leftBtn.disabled = false;
        box.textContent = '';
        box.style.background = c.btnBg;
        box.style.borderColor = c.border;
        box.style.color = c.text;
        labelText.textContent = 'I am human';
        subText.textContent = 'Session expired — verify again';
        subText.style.color = c.accent;
        subText.style.display = 'block';
        invokeGlobal(expiredCallback);
        el.dispatchEvent(new CustomEvent('pictura-captcha-expired', { detail: { sitekey: sitekey } }));
      }, TOKEN_TTL_MS);
    }

    function completeVerification(){
      clearTimers();
      state.status = 'verified';
      panel.style.display = 'none';
      leftBtn.disabled = true;
      box.textContent = '✓';
      box.style.background = c.accent;
      box.style.borderColor = c.accent;
      box.style.color = '#FFFFFF';
      labelText.textContent = 'You are human';
      subText.style.display = 'none';

      var token = base64Encode({
        t: Date.now(),
        s: sitekey,
        v: true,
        i: Math.max(1, state.interactions),
        steps: 1,
        r: Math.random().toString(36).slice(2, 11)
      });
      setToken(token);
    }

    function failAttempt(){
      state.attempts += 1;
      if (state.attempts >= 4) {
        state.status = 'cooldown';
        panel.style.display = 'none';
        var secs = 30;
        leftBtn.disabled = true;
        labelText.textContent = 'Wait ' + secs + 's';
        subText.textContent = 'Too many failed attempts';
        subText.style.color = c.danger;
        subText.style.display = 'block';
        invokeGlobal(errorCallback, 'cooldown');
        state.cooldownTimer = setInterval(function(){
          secs -= 1;
          if (secs <= 0) {
            clearInterval(state.cooldownTimer);
            reset();
          } else {
            labelText.textContent = 'Wait ' + secs + 's';
          }
        }, 1000);
        return;
      }
      subText.textContent = 'Incorrect — try this new check';
      subText.style.color = c.danger;
      subText.style.display = 'block';
      openChallenge(state.challenge ? state.challenge.type : undefined);
    }

    function openChallenge(excludeType){
      if (state.holdTimer) clearInterval(state.holdTimer);
      var ch = makeChallenge(excludeType);
      state.challenge = ch;
      state.status = 'challenge';

      box.innerHTML = '<span style="width:9px;height:9px;border-radius:999px;background:' + c.accent + ';display:block;"></span>';
      box.style.borderColor = c.accent;
      box.style.background = c.accentSoft;
      labelText.textContent = 'Complete check';
      if (!subText.textContent || subText.style.color !== c.danger) {
        subText.textContent = ch.label;
        subText.style.color = c.muted;
        subText.style.display = 'block';
      }

      panel.innerHTML = '';
      panel.style.display = 'block';

      var header = document.createElement('div');
      header.style.display = 'flex';
      header.style.alignItems = 'center';
      header.style.justifyContent = 'space-between';
      header.style.gap = '8px';
      header.style.marginBottom = '10px';

      var qEl = document.createElement('div');
      qEl.textContent = ch.question;
      qEl.style.fontSize = '13px';
      qEl.style.fontWeight = '600';
      qEl.style.color = c.text;

      var refreshBtn = document.createElement('button');
      refreshBtn.type = 'button';
      refreshBtn.textContent = '↻';
      refreshBtn.title = 'Load a different challenge';
      refreshBtn.setAttribute('aria-label', 'Load a different challenge');
      refreshBtn.style.width = '28px';
      refreshBtn.style.height = '28px';
      refreshBtn.style.flexShrink = '0';
      refreshBtn.style.borderRadius = '8px';
      refreshBtn.style.border = '1px solid ' + c.border;
      refreshBtn.style.background = c.btnBg;
      refreshBtn.style.color = c.muted;
      refreshBtn.style.cursor = 'pointer';
      refreshBtn.style.fontSize = '14px';
      refreshBtn.addEventListener('click', function(){
        subText.textContent = '';
        openChallenge(ch.type);
      });

      header.appendChild(qEl);
      header.appendChild(refreshBtn);
      panel.appendChild(header);

      if (ch.options) {
        var grid = document.createElement('div');
        grid.style.display = 'grid';
        grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
        grid.style.gap = '8px';
        ch.options.forEach(function(opt){
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = opt;
          btn.style.padding = '9px 8px';
          btn.style.borderRadius = '10px';
          btn.style.border = '1px solid ' + c.border;
          btn.style.background = c.btnBg;
          btn.style.color = c.text;
          btn.style.fontSize = '13px';
          btn.style.fontWeight = '600';
          btn.style.cursor = 'pointer';
          btn.addEventListener('click', function(){
            if (String(opt).toUpperCase() === String(ch.answer).toUpperCase()) {
              completeVerification();
            } else {
              failAttempt();
            }
          });
          grid.appendChild(btn);
        });
        panel.appendChild(grid);
        return;
      }

      if (ch.type === 'slider') {
        var slider = document.createElement('input');
        slider.type = 'range';
        slider.min = '0';
        slider.max = '100';
        slider.value = '50';
        slider.style.width = '100%';
        slider.style.accentColor = c.accent;
        slider.style.cursor = 'pointer';

        var foot = document.createElement('div');
        foot.style.display = 'flex';
        foot.style.alignItems = 'center';
        foot.style.justifyContent = 'space-between';
        foot.style.marginTop = '8px';

        var readout = document.createElement('span');
        readout.textContent = 'Current: 50 (target ' + ch.target + ')';
        readout.style.fontSize = '11px';
        readout.style.color = c.muted;

        var verifyBtn = document.createElement('button');
        verifyBtn.type = 'button';
        verifyBtn.textContent = 'Verify';
        verifyBtn.style.padding = '5px 12px';
        verifyBtn.style.borderRadius = '8px';
        verifyBtn.style.border = 'none';
        verifyBtn.style.background = c.accent;
        verifyBtn.style.color = '#FFFFFF';
        verifyBtn.style.fontSize = '12px';
        verifyBtn.style.fontWeight = '600';
        verifyBtn.style.cursor = 'pointer';

        var checkSlider = function(){
          var val = parseInt(slider.value, 10);
          if (Math.abs(val - ch.target) <= 4) completeVerification();
          else failAttempt();
        };

        slider.addEventListener('input', function(){
          readout.textContent = 'Current: ' + slider.value + ' (target ' + ch.target + ')';
        });
        verifyBtn.addEventListener('click', checkSlider);

        foot.appendChild(readout);
        foot.appendChild(verifyBtn);
        panel.appendChild(slider);
        panel.appendChild(foot);
        return;
      }

      // Press and hold biometric verification
      var holdBtn = document.createElement('button');
      holdBtn.type = 'button';
      holdBtn.textContent = 'Hold to verify (0%)';
      holdBtn.style.width = '100%';
      holdBtn.style.padding = '12px 14px';
      holdBtn.style.borderRadius = '10px';
      holdBtn.style.border = '1px solid ' + c.accent;
      holdBtn.style.background = c.btnBg;
      holdBtn.style.color = c.text;
      holdBtn.style.fontSize = '13px';
      holdBtn.style.fontWeight = '600';
      holdBtn.style.cursor = 'pointer';
      holdBtn.style.userSelect = 'none';
      holdBtn.style.touchAction = 'none';

      var progressTrack = document.createElement('div');
      progressTrack.style.height = '6px';
      progressTrack.style.marginTop = '8px';
      progressTrack.style.borderRadius = '999px';
      progressTrack.style.background = c.border;
      progressTrack.style.overflow = 'hidden';

      var progressFill = document.createElement('div');
      progressFill.style.height = '100%';
      progressFill.style.width = '0%';
      progressFill.style.background = c.accent;
      progressTrack.appendChild(progressFill);

      var startHold = function(e){
        e.preventDefault();
        if (state.holdTimer) clearInterval(state.holdTimer);
        var startedAt = Date.now();
        state.holdTimer = setInterval(function(){
          var pct = Math.min(100, Math.round(((Date.now() - startedAt) / 1200) * 100));
          progressFill.style.width = pct + '%';
          holdBtn.textContent = 'Holding... ' + pct + '%';
          if (pct >= 100) {
            clearInterval(state.holdTimer);
            completeVerification();
          }
        }, 40);
      };

      var cancelHold = function(){
        if (state.holdTimer) clearInterval(state.holdTimer);
        if (state.status === 'challenge') {
          progressFill.style.width = '0%';
          holdBtn.textContent = 'Hold to verify (0%)';
        }
      };

      holdBtn.addEventListener('pointerdown', startHold);
      holdBtn.addEventListener('pointerup', cancelHold);
      holdBtn.addEventListener('pointerleave', cancelHold);
      holdBtn.addEventListener('pointercancel', cancelHold);

      panel.appendChild(holdBtn);
      panel.appendChild(progressTrack);
    }

    function reset(){
      clearTimers();
      state.token = '';
      state.attempts = 0;
      state.status = 'idle';
      state.challenge = null;
      hiddenPrimary.value = '';
      hiddenAlt.value = '';
      panel.style.display = 'none';
      leftBtn.disabled = false;
      box.textContent = '';
      box.style.background = c.btnBg;
      box.style.borderColor = c.border;
      box.style.color = c.text;
      labelText.textContent = 'I am human';
      subText.style.display = 'none';
      subText.textContent = '';
    }

    leftBtn.addEventListener('click', function(){
      if (state.status !== 'idle') return;
      subText.textContent = '';
      openChallenge();
    });

    var api = {
      reset: reset,
      getResponse: function(){ return state.token; }
    };
    INSTANCES.set(el, api);
    return api;
  }

  function init(){
    var targets = document.querySelectorAll('#pictura-captcha, .pictura-captcha');
    for (var i = 0; i < targets.length; i++) {
      if (!INSTANCES.has(targets[i])) render(targets[i]);
    }
  }

  function getInstance(target){
    var el = target ? (typeof target === 'string' ? document.querySelector(target) : target) : document.querySelector('#pictura-captcha, .pictura-captcha');
    return el ? INSTANCES.get(el) : null;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.PicturaCaptcha = {
    render: render,
    init: init,
    reset: function(target){ var inst = getInstance(target); if (inst) inst.reset(); },
    getResponse: function(target){ var inst = getInstance(target); return inst ? inst.getResponse() : ''; }
  };
})();`

export async function GET() {
  return new NextResponse(WIDGET_SCRIPT, {
    headers: {
      'content-type': 'application/javascript; charset=utf-8',
      'cache-control': 'public, max-age=300',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
    },
  })
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
    },
  })
}
