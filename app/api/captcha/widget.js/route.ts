import { NextResponse } from 'next/server'

const WIDGET_SCRIPT = `(function(){
  function base64Encode(obj){
    try { return btoa(JSON.stringify(obj)); } catch(e){ console.error('[PicturaCaptcha] Could not encode token:', e); return ''; }
  }

  function makeMathChallenge(){
    var a = Math.floor(Math.random() * 9) + 3;
    var b = Math.floor(Math.random() * 9) + 2;
    var answer = a + b;
    var set = [answer];
    var deltas = [-3, -2, -1, 1, 2, 3, 4];
    while (set.length < 4) {
      var candidate = answer + deltas[Math.floor(Math.random() * deltas.length)];
      if (candidate > 0 && set.indexOf(candidate) === -1) set.push(candidate);
    }
    set.sort(function(){ return Math.random() - 0.5; });
    return { question: 'What is ' + a + ' + ' + b + '?', answer: answer, options: set };
  }

  function render(el){
    var sitekey = el.getAttribute('data-sitekey') || 'demo';
    var callbackName = el.getAttribute('data-callback');
    var compact = el.getAttribute('data-size') === 'compact';

    el.innerHTML = '';
    el.style.display = 'inline-block';

    var wrapper = document.createElement('div');
    wrapper.style.border = '1px solid #E2D9CE';
    wrapper.style.borderRadius = '14px';
    wrapper.style.padding = compact ? '10px 12px' : '12px 14px';
    wrapper.style.background = '#FCF9F5';
    wrapper.style.fontFamily = 'DM Sans, system-ui, -apple-system, sans-serif';
    wrapper.style.minWidth = compact ? '230px' : '290px';
    wrapper.style.color = '#241D18';

    var row = document.createElement('div');
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.justifyContent = 'space-between';
    row.style.gap = '10px';

    var left = document.createElement('div');
    left.style.display = 'flex';
    left.style.alignItems = 'center';
    left.style.gap = '9px';

    var checkbox = document.createElement('button');
    checkbox.type = 'button';
    checkbox.setAttribute('aria-label', 'Verify you are human');
    checkbox.style.width = '22px';
    checkbox.style.height = '22px';
    checkbox.style.border = '2px solid #D5C8B9';
    checkbox.style.borderRadius = '6px';
    checkbox.style.background = '#FFFFFF';
    checkbox.style.cursor = 'pointer';
    checkbox.style.display = 'inline-flex';
    checkbox.style.alignItems = 'center';
    checkbox.style.justifyContent = 'center';
    checkbox.style.fontWeight = '700';

    var label = document.createElement('span');
    label.textContent = 'I am human';
    label.style.fontSize = '13px';
    label.style.fontWeight = '500';

    var badge = document.createElement('span');
    badge.textContent = 'PicturaCAPTCHA';
    badge.style.fontSize = '11px';
    badge.style.fontWeight = '600';
    badge.style.color = '#C87941';

    var challengeBox = document.createElement('div');
    challengeBox.style.display = 'none';
    challengeBox.style.marginTop = '10px';
    challengeBox.style.paddingTop = '10px';
    challengeBox.style.borderTop = '1px solid #EAE1D6';

    var status = document.createElement('div');
    status.style.fontSize = '11px';
    status.style.color = '#7C6D5F';
    status.style.marginTop = '6px';
    status.textContent = 'Click to verify';

    left.appendChild(checkbox);
    left.appendChild(label);
    row.appendChild(left);
    row.appendChild(badge);
    wrapper.appendChild(row);
    wrapper.appendChild(challengeBox);
    wrapper.appendChild(status);

    var hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = 'captchaToken';
    wrapper.appendChild(hidden);

    function setToken(token){
      hidden.value = token;
      if (callbackName && typeof window[callbackName] === 'function') {
        try { window[callbackName](token); } catch(e) { console.error('[PicturaCaptcha] data-callback threw:', e); }
      }
      var evt = new CustomEvent('pictura-captcha-verified', { detail: { token: token } });
      el.dispatchEvent(evt);
    }

    function openChallenge(){
      var ch = makeMathChallenge();
      challengeBox.innerHTML = '';
      challengeBox.style.display = 'block';

      var q = document.createElement('div');
      q.textContent = ch.question;
      q.style.fontSize = '12px';
      q.style.fontWeight = '600';
      q.style.marginBottom = '8px';
      challengeBox.appendChild(q);

      var grid = document.createElement('div');
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns = 'repeat(4, 1fr)';
      grid.style.gap = '6px';

      ch.options.forEach(function(opt){
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = String(opt);
        btn.style.padding = '6px 0';
        btn.style.borderRadius = '8px';
        btn.style.border = '1px solid #DDD2C5';
        btn.style.background = '#FFFFFF';
        btn.style.color = '#241D18';
        btn.style.fontSize = '12px';
        btn.style.fontWeight = '600';
        btn.style.cursor = 'pointer';
        btn.addEventListener('click', function(){
          if (opt === ch.answer) {
            challengeBox.style.display = 'none';
            var token = base64Encode({
              t: Date.now(),
              s: sitekey,
              v: true,
              i: 12,
              steps: 1,
              r: Math.random().toString(36).slice(2, 10)
            });
            checkbox.disabled = true;
            checkbox.textContent = '✓';
            checkbox.style.background = '#C87941';
            checkbox.style.color = '#FFFFFF';
            checkbox.style.borderColor = '#C87941';
            status.textContent = 'Verified';
            status.style.color = '#C87941';
            setToken(token);
          } else {
            status.textContent = 'Incorrect — try a new question';
            status.style.color = '#B91C1C';
            openChallenge();
          }
        });
        grid.appendChild(btn);
      });

      challengeBox.appendChild(grid);
    }

    checkbox.addEventListener('click', function(){
      status.textContent = 'Solve the quick check above';
      openChallenge();
    });

    el.appendChild(wrapper);
  }

  function init(){
    var targets = document.querySelectorAll('#pictura-captcha, .pictura-captcha');
    for (var i = 0; i < targets.length; i++) render(targets[i]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.PicturaCaptcha = { render: render, init: init };
})();`

export async function GET() {
  return new NextResponse(WIDGET_SCRIPT, {
    headers: {
      'content-type': 'application/javascript; charset=utf-8',
      'cache-control': 'public, max-age=3600',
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
