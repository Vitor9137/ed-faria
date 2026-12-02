/* ============================================================
   Kriya Studio — animações e interações
   1. Intro com tipografia cinética (piscar → contorno → flip 3D → logo)
   2. Revelação do hero
   3. Animações no scroll (ScrollTrigger)
   4. Galeria do portfólio (filtros + lightbox)
   5. Flip periódico das palavras em destaque (hero + rodapé)
   ============================================================ */

(() => {
  "use strict";

  /* ---------- CONFIGURAÇÃO (edite aqui) ---------- */

  const INTRO_KEY = "kriya_intro_done";   // usado só se INTRO_ONCE_PER_SESSION = true
  const FOOTER_PHRASE = ["A GENTE REGISTRA O QUE FAZ O SEU EVENTO SER", "LEMBRADO"];

  // Fotos do portfólio: [arquivo, categoria, largura, altura]
  // Para adicionar uma foto, coloque o arquivo em assets/img/portfolio/ e inclua uma linha aqui.
  const CATEGORIES = {
    palco: "Palco principal",
    minipalestras: "Minipalestras",
    estande: "Estande e marcas",
    podcast: "Podcast e retratos",
  };
  const PHOTOS = [
    ["palco-1.jpg", "palco", 1209, 699],
    ["minipalestras-3.jpg", "minipalestras", 1443, 812],
    ["estande-1.jpg", "estande", 1219, 699],
    ["podcast-3.jpg", "podcast", 536, 1417],
    ["palco-2.jpg", "palco", 1209, 699],
    ["minipalestras-1.jpg", "minipalestras", 975, 699],
    ["estande-4.jpg", "estande", 590, 699],
    ["podcast-1.jpg", "podcast", 1072, 699],
    ["palco-3.jpg", "palco", 1209, 699],
    ["minipalestras-4.jpg", "minipalestras", 468, 585],
    ["estande-3.jpg", "estande", 1199, 699],
    ["podcast-4.jpg", "podcast", 790, 699],
    ["palco-4.jpg", "palco", 1209, 699],
    ["minipalestras-2.jpg", "minipalestras", 975, 699],
    ["estande-2.jpg", "estande", 1219, 699],
    ["podcast-2.jpg", "podcast", 1072, 699],
    ["minipalestras-5.jpg", "minipalestras", 468, 585],
    ["estande-5.jpg", "estande", 590, 699],
    ["podcast-5.jpg", "podcast", 790, 699],
    ["minipalestras-6.jpg", "minipalestras", 468, 585],
    ["retratos-1.jpg", "podcast", 799, 479],
    ["retratos-2.jpg", "podcast", 799, 479],
    ["retratos-3.jpg", "podcast", 799, 479],
  ];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- utilitários ---------- */

  // Quebra o texto em <span class="letter">
  function splitLetters(el) {
    if (el.dataset.split) return [...el.querySelectorAll(".letter")];
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.textContent = "";
    const letters = [...text].map((ch) => {
      const s = document.createElement("span");
      s.className = "letter";
      s.setAttribute("aria-hidden", "true");
      s.textContent = ch === " " ? " " : ch;
      el.appendChild(s);
      return s;
    });
    el.dataset.split = "1";
    return letters;
  }

  // Quebra em palavras (preserva <strong> etc.)
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(" "));
            const w = document.createElement("span");
            w.className = "w";
            w.textContent = part;
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
    return el.querySelectorAll(".w");
  }

  /* Sequência-assinatura: pisca → contorno → letras giram 180° → voltam */
  function flipSequence(wrapper, letters, t = {}) {
    const o = Object.assign(
      { blink: 0.06, outlineHold: 0.2, flip: 0.14, flipStagger: 0.08, hold: 0.7, unflip: 0.15, unflipStagger: 0.015 },
      t
    );
    const tl = gsap.timeline()
      .set(letters, { rotationX: 0, transformOrigin: "50% 50%", force3D: true });
    // o pisca-pisca rápido é omitido para quem pediu menos movimento no sistema
    if (!reduceMotion) {
      tl.to(wrapper, { opacity: 0, duration: o.blink })
        .to(wrapper, { opacity: 1, duration: o.blink })
        .to(wrapper, { opacity: 0, duration: o.blink })
        .to(wrapper, { opacity: 1, duration: o.blink });
    } else {
      tl.to({}, { duration: o.blink * 4 });
    }
    return tl
      .add(() => wrapper.classList.add("is-outline"))
      .to({}, { duration: o.outlineHold })
      .to(letters, { rotationX: 180, duration: o.flip, ease: "power2.inOut", stagger: o.flipStagger })
      .add(() => wrapper.classList.remove("is-outline"), `+=${o.hold}`)
      .to(letters, { rotationX: 0, duration: o.unflip, ease: "power2.inOut", stagger: o.unflipStagger }, "<");
  }

  /* ---------- 1. INTRO ---------- */

  const intro = document.getElementById("intro");
  const introLines = intro.querySelectorAll(".intro__line");
  const introFlip = document.getElementById("intro-flip");
  const introLogo = document.getElementById("intro-logo");
  let introEnded = false;

  function endIntro(instant = false) {
    if (introEnded) return;
    introEnded = true;
    try { sessionStorage.setItem(INTRO_KEY, "1"); } catch (_) {}
    document.body.classList.remove("is-intro");
    if (instant) {
      intro.remove();
    } else {
      gsap.to(intro, { autoAlpha: 0, duration: 0.6, ease: "power2.inOut", onComplete: () => intro.remove() });
    }
    revealHero();
  }

  function playIntro() {
    const letters = splitLetters(introFlip);
    gsap.set(introLines, { opacity: 0, y: 40, scale: 0.96 });

    const tl = gsap.timeline({ onComplete: () => endIntro() });

    tl.to(introLines[0], { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: "power3.out" }, 0)
      .to(introLines[1], { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: "power3.out" }, 0.2)
      .to(introLines[2], { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "power3.out" }, 0.4)
      .to(introLines[3], { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "power3.out" }, 0.7)
      .add(flipSequence(introFlip, letters), 1.0)
      .to(introLines, { opacity: 0, y: -30, scale: 0.95, duration: 0.6, ease: "power2.in", stagger: 0.04 }, "+=0.15")
      // assinatura final: logo da Kriya
      .fromTo(introLogo, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power3.out" }, "-=0.1")
      .to(introLogo, { opacity: 0, scale: 1.05, duration: 0.4, ease: "power2.in" }, "+=0.5");

    document.getElementById("intro-skip").addEventListener("click", () => {
      tl.kill();
      endIntro();
    }, { once: true });
  }

  // A intro roda em toda visita. Para rodar só 1x por sessão, troque para true.
  const INTRO_ONCE_PER_SESSION = false;
  let introSeen = false;
  if (INTRO_ONCE_PER_SESSION) {
    try { introSeen = sessionStorage.getItem(INTRO_KEY) === "1"; } catch (_) {}
  }
  if (new URLSearchParams(location.search).has("nointro")) introSeen = true;

  /* ---------- 2. HERO ---------- */

  function revealHero() {
    gsap.from(".hero .reveal-up", { y: 60, opacity: 0, duration: 1, ease: "power4.out", stagger: 0.12, delay: 0.15 });
    gsap.from("#scroll-hint", { opacity: 0, duration: 0.6, delay: 0.9 });
    // clearProps: um transform sobrando no .nav prenderia o menu mobile dentro da barra
    gsap.from(".nav", { y: -30, opacity: 0, duration: 0.8, ease: "power3.out", clearProps: "transform,opacity" });
    startWordFlips();
  }

  gsap.to(".hero__bg", {
    yPercent: 18, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });
  gsap.to(".hero__content", {
    yPercent: -20, opacity: 0.15, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });

  // nav ganha fundo depois do hero
  const nav = document.getElementById("nav");
  ScrollTrigger.create({
    start: () => window.innerHeight * 0.6,
    onToggle: (self) => nav.classList.toggle("is-scrolled", self.isActive),
  });

  /* ---------- 3. SCROLL ---------- */

  gsap.utils.toArray(".reveal-up").forEach((el) => {
    if (el.closest(".hero")) return;
    gsap.from(el, {
      y: 50, opacity: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });

  // imagens grandes: abrem com cortina + parallax interno
  gsap.utils.toArray(".reveal-img").forEach((fig) => {
    const img = fig.querySelector("img");
    gsap.fromTo(fig, { clipPath: "inset(18% 8% 18% 8% round 18px)" }, {
      clipPath: "inset(0% 0% 0% 0% round 18px)", duration: 1.3, ease: "power3.inOut",
      scrollTrigger: { trigger: fig, start: "top 85%" },
    });
    gsap.fromTo(img, { yPercent: -8 }, {
      yPercent: 4, ease: "none",
      scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true },
    });
  });

  // texto grande: palavras acendem conforme o scroll
  document.querySelectorAll(".split-words").forEach((el) => {
    const words = splitWords(el);
    gsap.fromTo(words, { opacity: 0.15 }, {
      opacity: 1, stagger: 0.05, ease: "none",
      scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 50%", scrub: true },
    });
  });

  // contadores
  document.querySelectorAll("[data-count]").forEach((el) => {
    const obj = { v: 0 };
    const suffix = el.dataset.suffix || "";
    gsap.to(obj, {
      v: +el.dataset.count, duration: 1.8, ease: "power2.out",
      onUpdate: () => (el.textContent = Math.round(obj.v) + suffix),
      scrollTrigger: { trigger: el, start: "top 92%" },
    });
  });

  // faixa vermelha acelera com a velocidade do scroll
  const band = document.querySelector(".band__track");
  ScrollTrigger.create({
    onUpdate: (self) => {
      const v = gsap.utils.clamp(-4, 4, self.getVelocity() / 400);
      band.getAnimations().forEach((a) => (a.playbackRate = 1 + Math.abs(v)));
    },
  });
  ScrollTrigger.addEventListener("scrollEnd", () =>
    band.getAnimations().forEach((a) => (a.playbackRate = 1))
  );

  /* ---------- 4. GALERIA ---------- */

  const gallery = document.getElementById("gallery");
  PHOTOS.forEach(([file, cat, w, h], i) => {
    const fig = document.createElement("figure");
    fig.className = "gallery__item";
    fig.dataset.cat = cat;
    fig.dataset.label = CATEGORIES[cat];
    fig.dataset.index = i;
    fig.innerHTML = `<img src="assets/img/portfolio/${file}" alt="ENA 2026 — ${CATEGORIES[cat]}" loading="lazy" width="${w}" height="${h}" />`;
    gallery.appendChild(fig);
  });
  const items = [...gallery.children];
  gsap.set(items, { opacity: 0 });

  ScrollTrigger.batch(items, {
    start: "top 92%",
    onEnter: (batch) =>
      gsap.fromTo(batch, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.08 }),
  });

  // filtros
  const filters = document.querySelectorAll(".filter");
  filters.forEach((btn) =>
    btn.addEventListener("click", () => {
      filters.forEach((b) => b.classList.toggle("is-active", b === btn));
      const f = btn.dataset.filter;
      gsap.to(gallery, {
        opacity: 0, y: 20, duration: 0.25, ease: "power2.in",
        onComplete: () => {
          items.forEach((it) => it.classList.toggle("is-hidden", f !== "todos" && it.dataset.cat !== f));
          gsap.set(items, { opacity: 1, y: 0 });
          ScrollTrigger.refresh();
          gsap.to(gallery, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" });
        },
      });
    })
  );

  // lightbox
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbCap = document.getElementById("lb-cap");
  let current = 0;
  const visible = () => items.filter((it) => !it.classList.contains("is-hidden"));

  function showPhoto(idx) {
    const list = visible();
    current = (idx + list.length) % list.length;
    const it = list[current];
    lbImg.src = it.querySelector("img").src;
    lbImg.alt = it.querySelector("img").alt;
    lbCap.textContent = `${it.dataset.label} · ${current + 1}/${list.length}`;
    gsap.fromTo(lbImg, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out" });
  }
  function openLb(item) {
    lb.hidden = false;
    document.body.classList.add("is-locked");
    gsap.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    showPhoto(visible().indexOf(item));
  }
  function closeLb() {
    gsap.to(lb, { opacity: 0, duration: 0.25, onComplete: () => { lb.hidden = true; } });
    document.body.classList.remove("is-locked");
  }
  gallery.addEventListener("click", (e) => {
    const item = e.target.closest(".gallery__item");
    if (item) openLb(item);
  });
  document.getElementById("lb-close").addEventListener("click", closeLb);
  document.getElementById("lb-prev").addEventListener("click", () => showPhoto(current - 1));
  document.getElementById("lb-next").addEventListener("click", () => showPhoto(current + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") showPhoto(current - 1);
    if (e.key === "ArrowRight") showPhoto(current + 1);
  });
  // swipe no celular
  let touchX = null;
  lb.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) showPhoto(current + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  /* ---------- 5. FLIP PERIÓDICO ---------- */

  const track = document.getElementById("footer-track");
  for (let i = 0; i < 4; i++) {
    const item = document.createElement("span");
    item.className = "footer__item";
    item.setAttribute("aria-hidden", "true");
    item.innerHTML = `${FOOTER_PHRASE[0]} <em class="flip-word" data-flip>${FOOTER_PHRASE[1]}</em> <span class="sep">✦</span>`;
    track.appendChild(item);
  }

  function startWordFlips() {
    if (reduceMotion) return;
    document.querySelectorAll("[data-flip]").forEach((el, i) => {
      const letters = splitLetters(el);
      gsap.timeline({ repeat: -1, repeatDelay: 3.5, delay: 1.5 + (i % 2) * 0.4 })
        .add(flipSequence(el, letters, { flipStagger: 0.06, hold: 0.5 }));
    });
  }

  /* ---------- menu mobile ---------- */
  const toggle = document.getElementById("nav-toggle");
  const links = document.getElementById("nav-links");
  function setMenu(open) {
    links.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    document.body.classList.toggle("is-locked", open);
    if (open) {
      gsap.fromTo(links.children, { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: "power3.out", stagger: 0.06, delay: 0.15 });
    }
  }
  toggle.addEventListener("click", () => setMenu(!links.classList.contains("is-open")));
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && links.classList.contains("is-open")) setMenu(false);
  });
  // se girar/aumentar a tela para desktop com o menu aberto, fecha
  window.matchMedia("(min-width: 761px)").addEventListener("change", (e) => {
    if (e.matches) {
      setMenu(false);
      gsap.set(links.children, { clearProps: "all" });
    }
  });

  /* ---------- start ---------- */
  // a intro roda mesmo com "reduzir movimento" ativo (só sem o pisca-pisca)
  if (introSeen) {
    endIntro(true);
  } else {
    playIntro();
  }
})();
