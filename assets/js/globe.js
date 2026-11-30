/* NG Environnement — globe interactif de l'équipe.
   Pour ajouter un pays : compléter window.NGE_COUNTRIES dans globe-data.js
   (id, name, lat, lon, tag, txt) et ajouter un bouton data-id dans index.html. */
(function () {
  var C = window.NGE_COUNTRIES, B = window.NGE_LAND;
  var cv = document.getElementById('globe');
  if (!cv || !C) return;
  var ctx = cv.getContext('2d');
  var rad = Math.PI / 180;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sel = C[0].id, view = { lon: C[0].lon, lat: 20 }, target = null, idleUntil = 0;
  var DEFAULT_TXT = "Des membres de l'équipe agissent depuis ce pays. Leur présentation est à compléter : nom, rôle et projet suivi.";

  // Points des terres émergées (grille de 2°, encodée en bits).
  var dots = [], raw = atob(B), i = 0;
  for (var lat = -56; lat <= 78; lat += 2) {
    var n = Math.round(360 * Math.cos(lat * rad) / 2);
    for (var k = 0; k < n; k++, i++) {
      if ((raw.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1) dots.push([lat, -180 + k * 360 / n]);
    }
  }

  var buttons = document.querySelectorAll('.c-item');
  function pick(id) {
    var c = C.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    sel = id;
    target = { lon: c.lon, lat: Math.max(-30, Math.min(40, c.lat)) };
    idleUntil = Date.now() + 9000;
    document.getElementById('sel-name').textContent = c.name;
    document.getElementById('sel-tag').textContent = c.tag;
    document.getElementById('sel-txt').textContent = c.txt || DEFAULT_TXT;
    buttons.forEach(function (b) {
      var on = b.getAttribute('data-id') === id;
      b.style.background = on ? '#12392d' : 'transparent';
      b.style.borderColor = on ? '#ffa800' : '#24493c';
      b.querySelector('.dot').style.background = on ? '#ffa800' : '#c8f53a';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  buttons.forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-id')); }); });

  var W = 0, dpr = 1;
  function size() { dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.clientWidth; cv.width = W * dpr; cv.height = W * dpr; }
  size();
  if (window.ResizeObserver) new ResizeObserver(size).observe(cv); else window.addEventListener('resize', size);

  function vec(la, lo) { return [Math.cos(la * rad) * Math.cos(lo * rad), Math.cos(la * rad) * Math.sin(lo * rad), Math.sin(la * rad)]; }
  function proj(la, lo, h) {
    var l0 = view.lon * rad, p0 = view.lat * rad, a = la * rad, dl = lo * rad - l0;
    var x = Math.cos(a) * Math.sin(dl);
    var y = Math.cos(p0) * Math.sin(a) - Math.sin(p0) * Math.cos(a) * Math.cos(dl);
    var z = Math.sin(p0) * Math.sin(a) + Math.cos(p0) * Math.cos(a) * Math.cos(dl);
    var R = W * 0.4 * dpr * (h || 1), c = W * dpr / 2;
    return { x: c + R * x, y: c - R * y, z: z };
  }
  function slerp(a, b, t) {
    var d = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    var s = Math.sin(d) || 1, f1 = Math.sin((1 - t) * d) / s, f2 = Math.sin(t * d) / s;
    var v = [a[0] * f1 + b[0] * f2, a[1] * f1 + b[1] * f2, a[2] * f1 + b[2] * f2];
    return [Math.asin(v[2]) / rad, Math.atan2(v[1], v[0]) / rad, d];
  }

  var drag = null, hover = null;
  function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function hit(p) {
    var best = null, bd = 22 * dpr;
    C.forEach(function (c) { var q = proj(c.lat, c.lon), dd = Math.hypot(q.x - p[0] * dpr, q.y - p[1] * dpr); if (q.z > 0 && dd < bd) { bd = dd; best = c; } });
    return best;
  }
  cv.addEventListener('pointerdown', function (e) { drag = { p: pos(e), v: { lon: view.lon, lat: view.lat }, moved: 0 }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; target = null; idleUntil = Date.now() + 6000; });
  cv.addEventListener('pointermove', function (e) {
    var p = pos(e);
    if (drag) {
      var dx = p[0] - drag.p[0], dy = p[1] - drag.p[1], kk = 180 / (W * 0.4 * Math.PI);
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
      view.lon = drag.v.lon - dx * kk;
      view.lat = Math.max(-60, Math.min(60, drag.v.lat + dy * kk));
    } else { hover = hit(p); cv.style.cursor = hover ? 'pointer' : 'grab'; }
  });
  cv.addEventListener('pointerup', function (e) { if (drag && drag.moved < 5) { var c = hit(pos(e)); if (c) pick(c.id); } drag = null; cv.style.cursor = 'grab'; idleUntil = Date.now() + 6000; });
  cv.addEventListener('pointerleave', function () { hover = null; });

  function frame(ts) {
    var now = Date.now();
    if (target) {
      var dl = ((target.lon - view.lon + 540) % 360) - 180;
      view.lon += dl * 0.08; view.lat += (target.lat - view.lat) * 0.08;
      if (Math.abs(dl) < 0.05 && Math.abs(target.lat - view.lat) < 0.05) target = null;
    } else if (!drag && !reduce && now > idleUntil) {
      view.lon += 0.12; view.lat += (18 - view.lat) * 0.01;
    }
    var S = W * dpr, c = S / 2, R = W * 0.4 * dpr;
    ctx.clearRect(0, 0, S, S);
    var g = ctx.createRadialGradient(c, c, R * 0.9, c, c, R * 1.35);
    g.addColorStop(0, 'rgba(24,224,200,0.28)'); g.addColorStop(1, 'rgba(24,224,200,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R * 1.35, 0, 7); ctx.fill();
    var sg = ctx.createRadialGradient(c - R * 0.35, c - R * 0.4, R * 0.1, c, c, R);
    sg.addColorStop(0, '#174a3a'); sg.addColorStop(1, '#0e3329');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(c, c, R, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(24,224,200,0.55)'; ctx.lineWidth = 1.2 * dpr; ctx.stroke();
    var ds = 1.5 * dpr;
    for (var j = 0; j < dots.length; j++) {
      var q = proj(dots[j][0], dots[j][1]);
      if (q.z <= 0) continue;
      ctx.fillStyle = 'rgba(244,250,246,' + (0.18 + q.z * 0.55).toFixed(2) + ')';
      ctx.fillRect(q.x - ds / 2, q.y - ds / 2, ds, ds);
    }
    var A = vec(C[0].lat, C[0].lon), off = (ts / 60) % 20;
    ctx.lineWidth = 1.6 * dpr; ctx.setLineDash([6 * dpr, 6 * dpr]); ctx.lineDashOffset = -off * dpr;
    C.slice(1).forEach(function (m) {
      var Bv = vec(m.lat, m.lon), started = false;
      ctx.beginPath();
      for (var t = 0; t <= 1.0001; t += 0.04) {
        var s = slerp(A, Bv, t), q0 = proj(s[0], s[1]);
        var qq = proj(s[0], s[1], 1 + Math.sin(Math.PI * t) * Math.min(0.28, s[2] * 0.35));
        if (q0.z < -0.05) { started = false; continue; }
        if (!started) { ctx.moveTo(qq.x, qq.y); started = true; } else ctx.lineTo(qq.x, qq.y);
      }
      ctx.strokeStyle = m.id === sel ? 'rgba(255,232,26,0.95)' : 'rgba(0,217,163,0.6)';
      ctx.stroke();
    });
    ctx.setLineDash([]);
    var pulse = (ts / 1200) % 1;
    C.forEach(function (m) {
      var q = proj(m.lat, m.lon);
      if (q.z <= 0.02) return;
      var on = m.id === sel;
      if (on && !reduce) { ctx.strokeStyle = 'rgba(255,168,0,' + (1 - pulse).toFixed(2) + ')'; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(q.x, q.y, (6 + pulse * 18) * dpr, 0, 7); ctx.stroke(); }
      ctx.fillStyle = on ? '#ffa800' : '#c8f53a';
      ctx.beginPath(); ctx.arc(q.x, q.y, (on ? 6.5 : 4.5) * dpr, 0, 7); ctx.fill();
      ctx.strokeStyle = '#0b2b22'; ctx.lineWidth = 1.5 * dpr; ctx.stroke();
      if (on || hover === m) {
        ctx.font = '600 ' + 13 * dpr + 'px Poppins, sans-serif';
        var tw = ctx.measureText(m.name).width, px = q.x + 12 * dpr, py = q.y - 26 * dpr;
        ctx.fillStyle = '#0b2b22'; ctx.strokeStyle = on ? '#ffa800' : '#00d9a3'; ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(px, py, tw + 20 * dpr, 24 * dpr, 12 * dpr); else ctx.rect(px, py, tw + 20 * dpr, 24 * dpr);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f4faf6'; ctx.fillText(m.name, px + 10 * dpr, py + 16.5 * dpr);
      }
    });
    requestAnimationFrame(frame);
  }
  pick(sel);
  requestAnimationFrame(frame);
})();
