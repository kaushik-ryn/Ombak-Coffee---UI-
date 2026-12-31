// OMBAK COFFEE® — Interactive UI Application (Zero Backend)
const {
  BRAND_SWATCHES,
  ROASTS,
  CAFE_MENU,
  ORIGINS,
  REGULARS,
  MERCH,
} = window.OMBAK_DATA;

const state = {
  roastFilter: "all",
  menuCategory: "iced",
  activeOrigin: "aceh",
  cart: [],
  promoApplied: false,
  tideIndex: 0,
};

const TIDE_REPORTS = [
  "SLOW TIDE · 28°C",
  "GLASSY SWELL · 27°C",
  "SUNUP HIGH · 26°C",
  "GOLDEN DRIFT · 29°C",
];

// =========================================================================
// Helpers
// =========================================================================
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const fmtMoney = (n) => `$${n.toFixed(2)}`;

function showToast(msg) {
  const wrap = $("#toastContainer");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(10px)";
    el.style.transition = "all 0.25s ease";
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

// Persist bag in localStorage so refreshing keeps items
function loadCart() {
  try {
    const saved = localStorage.getItem("ombak_cart_v1");
    if (saved) state.cart = JSON.parse(saved);
  } catch { /* ignore */ }
}

function saveCart() {
  try {
    localStorage.setItem("ombak_cart_v1", JSON.stringify(state.cart));
  } catch { /* ignore */ }
}

// =========================================================================
// Cart Operations
// =========================================================================
function addToCart(item) {
  const key = `${item.id}::${item.variant || ""}`;
  const existing = state.cart.find((c) => c.key === key);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ ...item, key, qty: 1 });
  }
  saveCart();
  renderCart();
  showToast(`Added ${item.name} to your bag`);
}

function updateQty(key, delta) {
  const idx = state.cart.findIndex((c) => c.key === key);
  if (idx === -1) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  saveCart();
  renderCart();
}

function getTotals() {
  const subtotal = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = state.promoApplied ? subtotal * 0.1 : 0;
  const total = Math.max(0, subtotal - discount);
  const count = state.cart.reduce((sum, i) => sum + i.qty, 0);
  return { subtotal, discount, total, count };
}

function renderCart() {
  const { subtotal, discount, total, count } = getTotals();
  if ($("#cartCount")) $("#cartCount").textContent = String(count);
  if ($("#cartSubtotal")) $("#cartSubtotal").textContent = fmtMoney(subtotal);
  if ($("#cartTotal")) $("#cartTotal").textContent = fmtMoney(total);
  if ($("#receiptTotal")) $("#receiptTotal").textContent = fmtMoney(total);

  const discountRow = $("#discountRow");
  if (discountRow) {
    if (state.promoApplied && subtotal > 0) {
      discountRow.style.display = "flex";
      $("#cartDiscount").textContent = `-${fmtMoney(discount)}`;
    } else {
      discountRow.style.display = "none";
    }
  }

  // Drawer items
  const body = $("#cartItemsContainer");
  if (body) {
  if (body && state.cart.length === 0) {
    body.innerHTML = `
      <div style="text-align:center; padding:3rem 1rem; color:var(--ink-muted);">
        <svg width="90" height="60" viewBox="0 0 120 80" style="margin:0 auto 1rem;"><use href="#ombak-wave-egg"/></svg>
        <p style="font-family:var(--font-serif); font-size:1.15rem; color:var(--ink); margin:0 0 0.3rem;">Your bag is floating empty.</p>
        <p style="font-size:0.86rem; margin:0;">Add a bag of Indonesian beans, an iced latte, or a sticker sheet to get rolling.</p>
      </div>
    `;
  } else if (body) {
    body.innerHTML = state.cart
      .map(
        (item) => `
      <div class="cart-item">
        <div>
          <h4>${item.name}</h4>
          <small>${item.variant || "Standard"}</small>
          <div class="qty-stepper">
            <button data-qty-key="${item.key}" data-delta="-1" aria-label="Decrease quantity">−</button>
            <span style="min-width:18px; text-align:center; font-weight:700; font-size:0.82rem;">${item.qty}</span>
            <button data-qty-key="${item.key}" data-delta="1" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div style="text-align:right; display:flex; flex-direction:column; justify-content:space-between;">
          <strong style="font-family:var(--font-display); font-size:0.96rem;">${fmtMoney(item.price * item.qty)}</strong>
          <button data-remove-key="${item.key}" style="font-size:0.72rem; color:var(--ink-muted); text-decoration:underline;">Remove</button>
        </div>
      </div>`
      )
      .join("");

    $$("[data-qty-key]", body).forEach((btn) =>
      btn.addEventListener("click", () => updateQty(btn.dataset.qtyKey, Number(btn.dataset.delta)))
    );
    $$("[data-remove-key]", body).forEach((btn) =>
      btn.addEventListener("click", () => updateQty(btn.dataset.removeKey, -999))
    );
  }

  // Live thermal receipt sync (guarded for pages without the receipt card)
  // Close brace for `if (body)` guard right above receipt sync
  }
  const receipt = $("#receiptLines");
  if (!receipt) return;
  if (state.cart.length === 0) {
    receipt.innerHTML = `<p class="receipt-empty">Tap any roast, drink, or pastry to stamp it on your ticket.</p>`;
  } else {
    receipt.innerHTML = state.cart
      .slice(0, 6)
      .map(
        (item) => `
      <div class="receipt-row">
        <span>${item.qty}x ${item.name}</span>
        <span>${fmtMoney(item.price * item.qty)}</span>
      </div>`
      )
      .join("") +
      (state.cart.length > 6
        ? `<div class="receipt-row" style="color:#666;"><span>+ ${state.cart.length - 6} more item(s)</span><span>...</span></div>`
        : "");
  }
}

// =========================================================================
// Drawer & Modal Controls
// =========================================================================
function openCart() {
  closeModal();
  $("#backdrop").classList.add("open");
  $("#cartDrawer").classList.add("open");
}

function closeCart() {
  $("#cartDrawer").classList.remove("open");
  if (!$("#detailModal").classList.contains("open")) {
    $("#backdrop").classList.remove("open");
  }
}

function openModal({ eyebrow, title, html }) {
  closeCart();
  $("#modalEyebrow").textContent = eyebrow;
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML = html;
  $("#backdrop").classList.add("open");
  $("#detailModal").classList.add("open");
}

function closeModal() {
  $("#detailModal").classList.remove("open");
  if (!$("#cartDrawer").classList.contains("open")) {
    $("#backdrop").classList.remove("open");
  }
}

// =========================================================================
// Render Roasts (Signature Packaging Mockups)
// =========================================================================
function renderRoasts() {
  const grid = $("#roastsGrid");
  if (!grid) return;
  const filtered =
    state.roastFilter === "all"
      ? ROASTS
      : ROASTS.filter((r) => r.roastKey === state.roastFilter);

  grid.innerHTML = filtered
    .map((r) => {
      const dots = [1, 2, 3, 4, 5]
        .map((n) => `<i class="${n <= r.strength ? "on" : ""}"></i>`)
        .join("");

      return `
      <article class="roast-card" data-roast-id="${r.id}">
        <div class="bag-showcase">
          <div class="bag-floating-seal">
            <span>SEA<br/>EXPLORER</span>
            <svg width="26" height="17" viewBox="0 0 120 80" style="margin-top:2px;"><use href="#ombak-wave-egg"/></svg>
          </div>
          <div class="coffee-bag" style="--bag-bg:${r.bagBg}; --bag-wordmark:${r.bagWordmark}; --bag-ink:${r.bagInk}; --origin-bg:${r.originBg};">
            <span class="bag-giant-word" aria-hidden="true">OMBAK</span>
            <div class="bag-shine-seal" title="Indonesian Shine Product">✦</div>
            <h3 class="bag-title">${r.shortName}</h3>
            <svg class="bag-wave-stamp" viewBox="0 0 120 80" aria-hidden="true"><use href="#ombak-wave-egg"/></svg>
            <img class="bag-mascot-img" src="${r.mascot}" alt="${r.mascotAlt}" />
            <span class="bag-origin-pill">ORIGIN<br/>${r.originPill}</span>
            <div class="bag-spec-bar">
              <div class="bag-spec-row">
                <span>Strength</span>
                <span class="bag-strength-dots">${dots}</span>
                <span>${r.roastLevel.replace(" Roast", "")}</span>
              </div>
              <div class="bag-spec-row">
                <span>Process</span>
                <span>${r.process}</span>
              </div>
            </div>
            <div class="bag-bottom-num">
              <span>(${r.number})</span>
              <small>${r.region.split("—")[0].trim()}</small>
            </div>
          </div>
        </div>

        <div class="roast-body">
          <div class="roast-meta-top">
            <span class="roast-num-tag">${r.number} · ${r.roastLevel}</span>
            <span class="roast-price" data-price-for="${r.id}">${fmtMoney(r.price250)}</span>
          </div>
          <h3 class="roast-name">${r.name}</h3>
          <p class="roast-region">${r.region} · ${r.altitude}</p>
          <div class="note-chips">
            ${r.notes.map((n) => `<span class="note-chip">${n}</span>`).join("")}
          </div>
          <p class="roast-desc">${r.summary}</p>
          <div class="roast-controls">
            <select class="roast-select" data-grind="${r.id}" aria-label="Select grind for ${r.name}">
              <option value="Whole Bean">Whole Bean</option>
              <option value="Pour Over">Pour Over</option>
              <option value="Espresso">Espresso</option>
              <option value="French Press">French Press</option>
            </select>
            <select class="roast-select" data-weight="${r.id}" aria-label="Select bag size for ${r.name}">
              <option value="250g" data-mult="1">250g Bag</option>
              <option value="500g" data-mult="1.85">500g Bag</option>
              <option value="1kg" data-mult="3.4">1kg Crew Bag</option>
            </select>
          </div>
          <div class="roast-action-row">
            <button class="btn-add" data-add-roast="${r.id}">Add to Bag</button>
            <button class="btn-spec" data-spec-roast="${r.id}">Brew Guide</button>
          </div>
        </div>
      </article>`;
    })
    .join("");

  // Dynamic price update on bag size change
  $$("[data-weight]", grid).forEach((sel) => {
    sel.addEventListener("change", () => {
      const r = ROASTS.find((item) => item.id === sel.dataset.weight);
      const mult = Number(sel.selectedOptions[0].dataset.mult);
      $(`[data-price-for="${r.id}"]`).textContent = fmtMoney(r.price250 * mult);
    });
  });

  $$("[data-add-roast]", grid).forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = ROASTS.find((item) => item.id === btn.dataset.addRoast);
      const grind = $(`[data-grind="${r.id}"]`).value;
      const weightSel = $(`[data-weight="${r.id}"]`);
      const weight = weightSel.value;
      const mult = Number(weightSel.selectedOptions[0].dataset.mult);
      addToCart({
        id: r.id,
        name: `${r.name} (${weight})`,
        variant: `${r.roastLevel} · ${grind}`,
        price: Number((r.price250 * mult).toFixed(2)),
      });
    });
  });

  $$("[data-spec-roast]", grid).forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = ROASTS.find((item) => item.id === btn.dataset.specRoast);
      openRoastModal(r);
    });
  });
}

function openRoastModal(r) {
  const firstBrew = Object.keys(r.brewGuides)[0];
  const bars = Object.entries(r.flavorScores)
    .map(
      ([label, val]) => `
      <div class="flavor-bar-row">
        <strong>${label}</strong>
        <div class="flavor-bar-track"><div class="flavor-bar-fill" style="width:${val}%; background:${r.bagBg === "#F4F197" ? "#9D7856" : r.bagBg};"></div></div>
        <span>${val}</span>
      </div>`
    )
    .join("");

  const brewTabs = Object.keys(r.brewGuides)
    .map((m, i) => `<button class="brew-tab ${i === 0 ? "active" : ""}" data-brew="${m}">${m}</button>`)
    .join("");

  openModal({
    eyebrow: `Roast (${r.number}) · ${r.originPill}`,
    title: `${r.name} — ${r.region}`,
    html: `
      <p style="color:var(--ink-muted); margin-top:0;">${r.summary}</p>
      <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:0.6rem; margin-bottom:1.1rem;">
        <div class="origin-stat-box"><small>Process</small><strong>${r.process}</strong></div>
        <div class="origin-stat-box"><small>Altitude</small><strong>${r.altitude}</strong></div>
        <div class="origin-stat-box"><small>Harvest</small><strong>${r.harvest}</strong></div>
      </div>
      <h4 style="font-family:var(--font-serif); margin:0 0 0.5rem;">Cup Balance</h4>
      ${bars}
      <h4 style="font-family:var(--font-serif); margin:1.15rem 0 0.25rem;">Coastal Brew Recipe</h4>
      <div class="brew-tabs" id="brewTabs">${brewTabs}</div>
      <div id="brewContent" style="background:var(--sand-bg); padding:0.95rem 1.1rem; border-radius:14px; font-size:0.88rem;"></div>
      <div style="margin-top:1.25rem; display:flex; justify-content:flex-end;">
        <button class="btn btn-sunrise" id="modalAddRoastBtn">Add 250g Whole Bean — ${fmtMoney(r.price250)}</button>
      </div>
    `,
  });

  const renderBrew = (method) => {
    const b = r.brewGuides[method];
    $("#brewContent").innerHTML = `
      <div style="display:flex; gap:1.2rem; flex-wrap:wrap; font-weight:700; margin-bottom:0.35rem; color:var(--deep-sea);">
        <span>Ratio: ${b.ratio}</span>
        <span>Temp: ${b.temp}</span>
        <span>Time: ${b.time}</span>
      </div>
      <p style="margin:0; color:var(--ink);">${b.tip}</p>
    `;
  };
  renderBrew(firstBrew);

  $$("#brewTabs .brew-tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      $$("#brewTabs .brew-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      renderBrew(tab.dataset.brew);
    })
  );

  $("#modalAddRoastBtn").addEventListener("click", () => {
    addToCart({
      id: r.id,
      name: `${r.name} (250g)`,
      variant: `${r.roastLevel} · Whole Bean`,
      price: r.price250,
    });
    closeModal();
  });
}

// =========================================================================
// Render Cafe Menu
// =========================================================================
function renderMenu() {
  const grid = $("#menuItemsGrid");
  if (!grid) return;
  const items = CAFE_MENU.filter((m) => m.category === state.menuCategory);
  grid.innerHTML = items
    .map(
      (m) => `
    <div class="menu-item-card">
      <div class="menu-item-top">
        <span class="menu-item-badge">${m.badge}</span>
        <span class="menu-item-price">${fmtMoney(m.price)}</span>
      </div>
      <h4>${m.name}</h4>
      <p>${m.desc}</p>
      <div class="menu-item-foot">
        <span class="menu-temp">● ${m.temp}</span>
        <button class="btn-mini-add" data-add-menu="${m.id}">+ Add to Ticket</button>
      </div>
    </div>`
    )
    .join("");

  $$("[data-add-menu]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = CAFE_MENU.find((item) => item.id === btn.dataset.addMenu);
      addToCart({
        id: m.id,
        name: m.name,
        variant: `Café Bar · ${m.temp}`,
        price: m.price,
      });
    });
  });
}

// =========================================================================
// Render Interactive Indonesian Origin Map & Tabs
// =========================================================================
function renderOrigins() {
  const pins = $("#mapPins");
  if (!pins) return;
  pins.innerHTML = ORIGINS.map((o) => {
    const isActive = o.id === state.activeOrigin;
    return `
      <g class="map-pin ${isActive ? "active" : ""}" data-origin="${o.id}" tabindex="0" role="button" aria-label="${o.name}">
        <circle cx="${o.x}" cy="${o.y}" r="${isActive ? 17 : 12}" fill="rgba(255,175,99,0.28)" />
        <circle cx="${o.x}" cy="${o.y}" r="${isActive ? 9 : 7}" fill="${isActive ? "#FFAF63" : "#FCFCFC"}" stroke="#111518" stroke-width="2.5"/>
        <text x="${o.x}" y="${o.y - 16}" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="11.5" font-weight="800" fill="${isActive ? "#F4F197" : "#FCFCFC"}">${o.id.toUpperCase()}</text>
      </g>`;
  }).join("");

  $("#originTabs").innerHTML = ORIGINS.map(
    (o) => `<button class="origin-tab ${o.id === state.activeOrigin ? "active" : ""}" data-origin="${o.id}">${o.id[0].toUpperCase() + o.id.slice(1)}</button>`
  ).join("");

  const current = ORIGINS.find((o) => o.id === state.activeOrigin);
  $("#originDetailCard").innerHTML = `
    <span class="section-eyebrow sunrise" style="margin-bottom:0.2rem;">${current.island} · ${current.tag}</span>
    <h3>${current.name}</h3>
    <p style="margin:0; color:var(--ink-muted); font-size:0.93rem;">${current.story}</p>
    <div class="origin-detail-stats">
      <div class="origin-stat-box"><small>Elevation</small><strong>${current.altitude}</strong></div>
      <div class="origin-stat-box"><small>Process</small><strong>${current.process}</strong></div>
      <div class="origin-stat-box" style="grid-column:span 2;"><small>Tasting Profile</small><strong>${current.notes}</strong></div>
    </div>
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
      <span style="font-size:0.8rem; color:var(--ink-muted);">Featured in <strong>${current.roastName}</strong></span>
      <button class="btn btn-deep" id="originJumpRoastBtn" style="padding:0.55rem 1.05rem; font-size:0.82rem;">Inspect Roast →</button>
    </div>
  `;

  $$("[data-origin]").forEach((el) => {
    el.addEventListener("click", () => {
      state.activeOrigin = el.dataset.origin;
      renderOrigins();
    });
  });

  $("#originJumpRoastBtn").addEventListener("click", () => {
    const r = ROASTS.find((item) => item.id === current.roastLink);
    if (r) openRoastModal(r);
  });
}

// =========================================================================
// Render The Regulars / Crew Sticker Cards
// =========================================================================
function renderRegulars() {
  const grid = $("#regularsGrid");
  if (!grid) return;
  grid.innerHTML = REGULARS.map(
    (reg) => `
    <button class="regular-card" data-regular="${reg.id}" style="--badge-bg:${reg.badgeColor};">
      <div class="regular-sticker-stage">
        <img src="${reg.image}" alt="${reg.name}" />
      </div>
      <h4>${reg.name}</h4>
      <span class="regular-role">${reg.role}</span>
      <span class="regular-order">☕ ${reg.order}</span>
    </button>`
  ).join("");

  $$("[data-regular]").forEach((card) => {
    card.addEventListener("click", () => {
      const reg = REGULARS.find((item) => item.id === card.dataset.regular);
      openModal({
        eyebrow: `Ombak Regular · ${reg.time}`,
        title: reg.name,
        html: `
          <div style="display:flex; gap:1.25rem; align-items:center; flex-wrap:wrap;">
            <div style="width:140px; height:140px; border-radius:24px; background:${reg.badgeColor}; border:2px solid var(--ink); display:flex; align-items:center; justify-content:center; padding:12px; flex-shrink:0;">
              <img src="${reg.image}" alt="${reg.name}" style="width:100%; height:100%; object-fit:contain; filter:drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff);"/>
            </div>
            <div style="flex:1; min-width:210px;">
              <p style="font-size:0.78rem; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:var(--deep-sea); margin:0 0 0.35rem;">${reg.role}</p>
              <p style="margin:0 0 0.85rem; color:var(--ink); font-size:0.96rem;">${reg.bio}</p>
              <div class="origin-stat-box">
                <small>Usual Order</small>
                <strong>${reg.order}</strong>
              </div>
            </div>
          </div>
        `,
      });
    });
  });
}

// =========================================================================
// Render Merch Drop
// =========================================================================
function getMerchVisual(style) {
  if (style === "tee") {
    return `
      <div class="mockup-tee">
        <strong>OMBAK</strong>
        <svg width="32" height="22" viewBox="0 0 120 80" style="margin:2px 0;"><use href="#ombak-wave-egg"/></svg>
        <span>Crew — Staff</span>
      </div>`;
  }
  if (style === "cap") {
    return `
      <div class="mockup-cap">
        <svg width="56" height="38" viewBox="0 0 120 80"><use href="#ombak-wave-egg"/></svg>
      </div>`;
  }
  if (style === "stickers") {
    return `
      <div class="mockup-stickers">
        <img src="assets/images/mascot-octopus.png" alt="Octopus sticker" style="top:0; left:0; transform:rotate(-12deg);" />
        <img src="assets/images/mascot-surfer-dog.png" alt="Surfer dog sticker" style="bottom:0; right:0; transform:rotate(10deg);" />
        <img src="assets/images/mascot-shrimp.svg" alt="Shrimp sticker" style="top:24px; right:26px; width:64px; transform:rotate(-6deg);" />
      </div>`;
  }
  return `
    <div class="mockup-tote">
      <strong>OMBAK</strong>
      <img src="assets/images/mascot-surfer-dog.png" alt="Surfer dog tote print" style="width:76px; height:76px; object-fit:contain;" />
      <span style="font-size:0.62rem; font-weight:700; letter-spacing:0.06em;">BREWED BY THE SHORE</span>
    </div>`;
}

function renderMerch() {
  const grid = $("#merchGrid");
  if (!grid) return;
  grid.innerHTML = MERCH.map(
    (m) => `
    <article class="merch-card">
      <div class="merch-visual ${m.style}">${getMerchVisual(m.style)}</div>
      <div class="merch-body">
        <small>${m.category} · ${m.variant}</small>
        <h4>${m.name}</h4>
        <p>${m.desc}</p>
        <div class="merch-foot">
          <span class="merch-price">${fmtMoney(m.price)}</span>
          <button class="btn-mini-add" data-add-merch="${m.id}">+ Add to Bag</button>
        </div>
      </div>
    </article>`
  ).join("");

  $$("[data-add-merch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = MERCH.find((item) => item.id === btn.dataset.addMerch);
      addToCart({
        id: m.id,
        name: m.name,
        variant: m.variant,
        price: m.price,
      });
    });
  });
}

// =========================================================================
// Render Brand Color Swatches (Click to Copy Hex)
// =========================================================================
function renderSwatches() {
  const grid = $("#swatchGrid");
  if (!grid) return;
  grid.innerHTML = BRAND_SWATCHES.map(
    (s) => `
    <button class="swatch-tile" data-copy-hex="${s.hex}" style="background:${s.hex}; color:${s.text}; ${s.border ? "border:1.5px solid rgba(17,21,24,0.16);" : ""}">
      <span class="swatch-tile-name">${s.name}</span>
      <span class="swatch-tile-meta">
        ${s.hex} · RGB ${s.rgb}<br/>
        Click to copy
      </span>
    </button>`
  ).join("");

  $$("[data-copy-hex]").forEach((tile) => {
    tile.addEventListener("click", async () => {
      const hex = tile.dataset.copyHex;
      try {
        await navigator.clipboard.writeText(hex);
      } catch { /* fallback toast still shows */ }
      showToast(`Copied ${hex} to clipboard`);
    });
  });
}

// =========================================================================
// Scroll Reveal Observer (Progressive enhancement — never hides visible/jumped sections)
// =========================================================================
function revealVisibleSections() {
  const vh = window.innerHeight || 800;
  $$(".reveal").forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.96 || el.classList.contains("visible")) {
      el.classList.remove("reveal-hidden");
      el.classList.add("visible");
    }
  });
}

function initReveal() {
  const sections = $$(".reveal");
  const vh = window.innerHeight || 800;

  // Only hide sections strictly below the fold on initial load
  sections.forEach((el) => {
    if (el.getBoundingClientRect().top > vh * 0.98) {
      el.classList.add("reveal-hidden");
    } else {
      el.classList.add("visible");
    }
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("reveal-hidden");
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px 120px 0px" }
    );
    sections.forEach((el) => io.observe(el));
  } else {
    sections.forEach((el) => {
      el.classList.remove("reveal-hidden");
      el.classList.add("visible");
    });
  }

  window.addEventListener("scroll", revealVisibleSections, { passive: true });
  window.addEventListener("resize", revealVisibleSections, { passive: true });
  window.addEventListener("hashchange", () => {
    sections.forEach((el) => {
      el.classList.remove("reveal-hidden");
      el.classList.add("visible");
    });
  });

  // Safety net: ensure nothing stays hidden after anchor jump or slow paint
  setTimeout(() => {
    if (location.hash) {
      sections.forEach((el) => {
        el.classList.remove("reveal-hidden");
        el.classList.add("visible");
      });
    } else {
      revealVisibleSections();
    }
  }, 250);
}

// =========================================================================
// Wire Events & Init
// =========================================================================
function safeRun(label, fn) {
  try {
    fn();
  } catch (err) {
    console.error(`[OMBAK] Error in ${label}:`, err);
  }
}

function init() {
  safeRun("loadCart", loadCart);
  safeRun("renderRoasts", renderRoasts);
  safeRun("renderMenu", renderMenu);
  safeRun("renderOrigins", renderOrigins);
  safeRun("renderRegulars", renderRegulars);
  safeRun("renderMerch", renderMerch);
  safeRun("renderSwatches", renderSwatches);
  safeRun("renderCart", renderCart);
  safeRun("initReveal", initReveal);

  // Header scroll shadow
  window.addEventListener("scroll", () => {
    $("#siteHeader").classList.toggle("scrolled", window.scrollY > 12);
  });

  // Live Tide cycle pill
  $("#tideToggleBtn").addEventListener("click", () => {
    state.tideIndex = (state.tideIndex + 1) % TIDE_REPORTS.length;
    $("#tideLabel").textContent = TIDE_REPORTS[state.tideIndex];
    showToast(`Pantai Biru report: ${TIDE_REPORTS[state.tideIndex]}`);
  });

  // Mobile nav
  $("#mobileMenuBtn").addEventListener("click", () => {
    $("#mobileDrawer").classList.toggle("open");
  });
  $$("#mobileDrawer a").forEach((a) =>
    a.addEventListener("click", () => $("#mobileDrawer").classList.remove("open"))
  );

  // Roast filter pills
  $$("#roastFilters .filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      $$("#roastFilters .filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.roastFilter = pill.dataset.filter;
      renderRoasts();
    });
  });

  // Menu category tabs
  $$("#menuTabs .menu-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$("#menuTabs .menu-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      state.menuCategory = tab.dataset.cat;
      renderMenu();
    });
  });

  // Bag / Modal open & close
  const openCartBtn = $("#openCartBtn");
  if (openCartBtn) openCartBtn.addEventListener("click", openCart);
  const receiptOpenBagBtn = $("#receiptOpenBagBtn");
  if (receiptOpenBagBtn) receiptOpenBagBtn.addEventListener("click", openCart);
  const closeCartBtn = $("#closeCartBtn");
  if (closeCartBtn) closeCartBtn.addEventListener("click", closeCart);
  const closeModalBtn = $("#closeModalBtn");
  if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
  const backdrop = $("#backdrop");
  if (backdrop) {
    backdrop.addEventListener("click", () => {
      closeCart();
      closeModal();
    });
  }

  // Escape key closes modal & cart
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeCart();
      closeModal();
    }
  });

  // Promo code
  const applyPromoBtn = $("#applyPromoBtn");
  if (applyPromoBtn) {
    applyPromoBtn.addEventListener("click", () => {
      const code = $("#promoInput").value.trim().toUpperCase();
      if (code === "HIGHSWELL") {
        state.promoApplied = true;
        renderCart();
        showToast("HIGHSWELL applied — 10% off your order!");
      } else {
        showToast("Try code HIGHSWELL for 10% off");
      }
    });
  }

  // Mock checkout
  const checkoutBtn = $("#checkoutBtn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      if (state.cart.length === 0) {
        showToast("Your bag is empty — grab a coffee first!");
        return;
      }
      const { total, count } = getTotals();
      const orderNum = `OBK-${Math.floor(1000 + Math.random() * 9000)}`;
      state.cart = [];
      state.promoApplied = false;
      $("#promoInput").value = "";
      saveCart();
      renderCart();
      closeCart();

      openModal({
        eyebrow: "UI Demo Confirmation",
        title: `Sea you soon! Order ${orderNum}`,
        html: `
          <div style="text-align:center; padding:0.75rem 0;">
            <svg width="108" height="72" viewBox="0 0 120 80" style="margin:0 auto 0.75rem;"><use href="#ombak-wave-egg"/></svg>
            <p style="font-family:var(--font-serif); font-size:1.25rem; margin:0 0 0.45rem;">Prawny is already running with your tray.</p>
            <p style="color:var(--ink-muted); font-size:0.9rem; margin:0 0 1.2rem;">
              ${count} item(s) · Mock Total <strong>${fmtMoney(total)}</strong><br/>
              No payment was processed — this is a frontend-only UI showcase.
            </p>
            <button class="btn btn-deep" id="doneOrderBtn">Back to the Shore</button>
          </div>
        `,
      });
      $("#doneOrderBtn").addEventListener("click", closeModal);
    });
  }

  // Journal field notes modal
  const readJournalBtn = $("#readJournalBtn");
  if (readJournalBtn) {
    readJournalBtn.addEventListener("click", () => {
      openModal({
        eyebrow: "Le Compass · Issue #91",
        title: "New Brew Rises at Pantai Biru",
        html: `
          <p style="font-family:var(--font-serif); font-style:italic; font-size:1.08rem; color:var(--deep-sea); margin-top:0;">
            “We built Ombak so that even an 8am espresso feels like the first morning of a long holiday.”
          </p>
          <p style="color:var(--ink-muted); font-size:0.92rem;">
            Every sack starts in the cool volcanic ridges of Sumatra, Sulawesi, Flores, and East Java. From full-washed Aceh lots roasted dark for a bold sea-salt finish, to honey-processed Bajawa beans that sparkle over ice, we keep the sourcing serious and the patio atmosphere completely unhurried.
          </p>
          <p style="color:var(--ink-muted); font-size:0.92rem;">
            Look for the blue inverted triangle sign facing the surf — if the gull is perched on top, the croissants just came out of the oven.
          </p>
        `,
      });
    });
  }

  // Newsletter form (UI only)
  const newsletterForm = $("#newsletterForm");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = $("#newsletterEmail").value.trim();
      if (!email) return;
      $("#newsletterEmail").value = "";
      showToast(`Welcome aboard! Tide notes headed to ${email}`);
    });
  }

  // Daily Combo Quick Add Buttons (menu.html)
  $$("[data-add-combo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      addToCart({
        id: btn.dataset.comboId,
        name: btn.dataset.comboName,
        variant: btn.dataset.comboVariant || "Daily Shore Combo",
        price: Number(btn.dataset.comboPrice),
      });
    });
  });

  // FAQ Accordion (visit.html)
  $$(".faq-question").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const isOpen = item.classList.contains("open");
      $$(".faq-item").forEach((el) => el.classList.remove("open"));
      if (!isOpen) item.classList.add("open");
    });
  });

  // Contact Form (visit.html — UI only)
  const contactForm = $("#contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#contactName").value.trim() || "Friend";
      const topic = $("#contactTopic").value;
      contactForm.reset();
      openModal({
        eyebrow: "Message Bottled & Sent",
        title: `Thanks for waving, ${name}!`,
        html: `
          <div style="text-align:center; padding:0.65rem 0;">
            <svg width="96" height="64" viewBox="0 0 120 80" style="margin:0 auto 0.75rem;"><use href="#ombak-wave-egg"/></svg>
            <p style="margin:0 0 0.5rem; color:var(--ink);">We received your note about <strong>${topic}</strong>.</p>
            <p style="margin:0 0 1.2rem; color:var(--ink-muted); font-size:0.88rem;">
              UI-only demo — no backend email was sent, though Barnaby the Heron definitely saw you wave.
            </p>
            <button class="btn btn-deep" id="closeContactOk">Back to Visit Page</button>
          </div>
        `,
      });
      $("#closeContactOk").addEventListener("click", closeModal);
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
