// Kaartenstapels: swipe met muis of vinger, de bovenste kaart gaat van de stapel af
// en komt onderaan terug, zodat de stapel nooit leeg raakt.

document.querySelectorAll('.deck').forEach(setupDeck);

function setupDeck(el) {
  const folder = el.dataset.folder;
  const count = Number(el.dataset.count);
  const name = el.dataset.name || 'Stapel';

  // Lijst met foto-adressen, bijvoorbeeld images/stapels/liggend/01.jpg
  let order = Array.from({ length: count }, (_, i) =>
    `${folder}/${String(i + 1).padStart(2, '0')}.jpg`
  );

  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-label', `${name}: veeg om door de foto's te bladeren`);

  // Teller en knop onder de stapel
  const info = document.createElement('div');
  info.className = 'deck-info';
  info.innerHTML = '<span class="counter"></span><br><button type="button">Volgende foto →</button>';
  el.after(info);
  const counter = info.querySelector('.counter');
  info.querySelector('button').addEventListener('click', () => throwTop(1));

  function updateCounter() {
    const m = order[0].match(/(\d+)\.jpg$/);
    counter.textContent = `${m ? Number(m[1]) : 1} / ${count}`;
  }

  // Teken de bovenste 3 kaarten; de bovenste kaart is de laatste in de DOM
  function render() {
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
      const img = document.createElement('img');
      img.src = url;
      img.alt = name;
      img.draggable = false;
      img.loading = depth === 0 ? 'eager' : 'lazy';
      card.appendChild(img);
      el.appendChild(card);
      if (depth === 0) attachDrag(card);
    });
    updateCounter();
  }

  // De bovenste kaart verplaatsen met muis of vinger
  function attachDrag(card) {
    let active = false;
    let startX = 0, startY = 0, dx = 0, dy = 0;
    card.style.touchAction = 'none'; // op de telefoon: slepen in alle richtingen

    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      active = true;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dy = 0;
      card.setPointerCapture(e.pointerId);
      card.classList.add('dragging');
    });

    card.addEventListener('pointermove', (e) => {
      if (!active) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      card.style.transform = `translate(${dx}px, ${dy}px)`; // geen kanteling: foto blijft recht
    });

    // Loslaten: de kaart gaat altijd weg, in de richting waarin je hem sleepte
    const end = () => {
      if (!active) return;
      active = false;
      card.classList.remove('dragging');
      const len = Math.hypot(dx, dy);
      if (len < 10) {
        throwTo(1, 0); // bijna niet bewogen: naar rechts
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
      render();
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
