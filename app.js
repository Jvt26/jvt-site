// Kaartenstapels: swipe met muis of vinger, de bovenste kaart gaat van de stapel af
// en komt onderaan terug, zodat de stapel nooit leeg raakt.

document.querySelectorAll('.deck').forEach(setupDeck);

function setupDeck(el) {
  const folder = el.dataset.folder;
  const count = Number(el.dataset.count);
  const name = el.dataset.name || 'Stapel';

  // Lijst met foto-adressen, bijvoorbeeld images/stapels/liggend/01.jpg
  const isVideo = el.dataset.type === 'video';
  const ext = isVideo ? 'mp4' : 'jpg';
  let order = Array.from({ length: count }, (_, i) =>
    `${folder}/${String(i + 1).padStart(2, '0')}.${ext}`
  );

  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-label', `${name}: veeg om door de foto's te bladeren`);

  // Teken de bovenste 3 kaarten; de bovenste kaart is de laatste in de DOM
  function render(animateIn = false) {
    el.innerHTML = '';
    const top = order.slice(0, 3);
    top.slice().reverse().forEach((url, i, arr) => {
      const depth = arr.length - 1 - i; // 0 = bovenste kaart
      const card = document.createElement('div');
      card.className = 'card';
      card.style.zIndex = String(10 - depth);
      if (depth > 0) {
        card.style.transform = `translateY(${depth * 10}px) scale(${1 - depth * 0.04})`;
        card.style.transition = 'none';
      }
      if (isVideo) {
        // Filmpje: start gedempt en speelt af zolang het bovenop ligt
        const v = document.createElement('video');
        v.src = url;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.preload = depth === 0 ? 'auto' : 'metadata';
        v.controls = false;
        v.setAttribute('aria-label', name);
        card.appendChild(v);
        if (depth === 0) v.play().catch(() => {});
      } else {
        const img = document.createElement('img');
        img.src = url;
        img.alt = name;
        img.draggable = false;
        img.loading = depth === 0 ? 'eager' : 'lazy';
        card.appendChild(img);
      }
      el.appendChild(card);
      if (depth === 0) attachDrag(card);
      // De volgende foto schuift vanuit de stapel naar voren, zonder te springen
      if (depth === 0 && animateIn) {
        card.style.transform = 'translateY(10px) scale(0.96)';
        requestAnimationFrame(() => requestAnimationFrame(() => {
          card.style.transform = '';
        }));
      }
    });
  }

  // De bovenste kaart verplaatsen met muis of vinger
  function attachDrag(card) {
    let active = false;
    let startX = 0, startY = 0, dx = 0, dy = 0;
    card.style.touchAction = 'none'; // op de telefoon: slepen in alle richtingen

    let zoom = 1, zoomStart = 0, zoomRaf = 0;
    const applyTransform = () => {
      card.style.transform = `translate(${dx}px, ${dy}px) scale(${zoom})`; // geen kanteling: foto blijft recht
    };
    // Zolang je vasthoudt wordt de foto groter, tot maximaal 2,5 keer
    const MAX_ZOOM = 2.5;
    const growLoop = () => {
      zoom = Math.min(MAX_ZOOM, Math.exp(((performance.now() - zoomStart) / 1000) * 0.8));
      applyTransform();
      zoomRaf = requestAnimationFrame(growLoop);
    };

    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      active = true;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dy = 0;
      card.setPointerCapture(e.pointerId);
      card.classList.add('dragging');
      zoom = 1;
      zoomStart = performance.now();
      cancelAnimationFrame(zoomRaf);
      growLoop();
    });

    card.addEventListener('pointermove', (e) => {
      if (!active) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      applyTransform();
    });

    // Loslaten: de kaart gaat altijd weg, in de richting waarin je hem sleepte
    const end = () => {
      if (!active) return;
      active = false;
      cancelAnimationFrame(zoomRaf);
      card.classList.remove('dragging');
      const len = Math.hypot(dx, dy);
      if (len < 10) {
        const v = card.querySelector('video');
        if (v) {
          // Tik op een filmpje: eerst geluid aan, daarna afspelen / pauzeren
          if (v.muted) { v.muted = false; v.play().catch(() => {}); }
          else if (v.paused) { v.play().catch(() => {}); }
          else { v.pause(); }
          card.style.transform = '';
        } else {
          throwTo(1, 0); // bijna niet bewogen: naar rechts
        }
      } else {
        throwTo(dx / len, dy / len);
      }
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
  }

  // De bovenste kaart van de stapel af gooien in richting (vx, vy)
  function throwTo(vx, vy) {
    const card = el.querySelector('.card:last-child');
    if (!card || card.classList.contains('gone')) return;
    const far = Math.max(window.innerWidth, window.innerHeight) * 1.5;
    card.classList.add('gone');
    card.style.transition = 'transform 0.35s ease, opacity 0.35s ease';
    card.style.transform = `translate(${vx * far}px, ${vy * far}px)`; // geen kanteling: foto blijft recht
    setTimeout(() => {
      order.push(order.shift()); // kaart gaat onderaan terug
      render(true);
    }, 320);
  }

  // Knop en pijltjestoetsen: naar rechts / links
  function throwTop(dir) {
    throwTo(dir, 0);
  }

  // Toetsenbord: pijltjestoetsen als de stapel is geselecteerd
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') throwTop(1);
    if (e.key === 'ArrowLeft') throwTop(-1);
  });

  render();
}
