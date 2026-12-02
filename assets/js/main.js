/* ============================================================
   Estúdio Vértice — animações
   1. Intro com tipografia cinética (piscar → contorno → flip 3D)
   2. Revelação do hero
   3. Animações no scroll (ScrollTrigger)
   4. Flip periódico das palavras em destaque (hero + rodapé)
   ============================================================ */

(() => {
  "use strict";

  const INTRO_KEY = "vertice_intro_done";   // a intro roda 1x por sessão
  const FOOTER_PHRASE = ["CRIAMOS O QUE NINGUÉM TINHA", "IMAGINADO"];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- utilitários ---------- */

  // Quebra o texto de um elemento em <span class="letter"> (uma por letra)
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

  /* A sequência-assinatura: pisca → contorno → letras giram 180° → voltam.
     Usada na intro e repetida nas palavras de destaque. */
  function flipSequence(wrapper, letters, t = {}) {
    const o = Object.assign(
      { blink: 0.06, outlineHold: 0.2, flip: 0.14, flipStagger: 0.08, hold: 0.7, unflip: 0.15, unflipStagger: 0.015 },
      t
    );
    const tl = gsap.timeline();
    tl.set(letters, { rotationX: 0, transformOrigin: "50% 50%", force3D: true })
      .to(wrapper, { opacity: 0, duration: o.blink })
      .to(wrapper, { opacity: 1, duration: o.blink })
      .to(wrapper, { opacity: 0, duration: o.blink })
      .to(wrapper, { opacity: 1, duration: o.blink })
      .add(() => wrapper.classList.add("is-outline"))
      .to({}, { duration: o.outlineHold })
      .to(letters, { rotationX: 180, duration: o.flip, ease: "power2.inOut", stagger: o.flipStagger })
      .add(() => wrapper.classList.remove("is-outline"), `+=${o.hold}`)
      .to(letters, { rotationX: 0, duration: o.unflip, ease: "power2.inOut", stagger: o.unflipStagger }, "<");
    return tl;
  }

  /* ---------- 1. INTRO ---------- */

  const intro = document.getElementById("intro");
  const introLines = intro.querySelectorAll(".intro__line");
  const introFlip = document.getElementById("intro-flip");

  function endIntro(instant = false) {
    try { sessionStorage.setItem(INTRO_KEY, "1"); } catch (_) {}
    document.body.classList.remove("is-intro");
    intro.setAttribute("aria-hidden", "true");
    if (instant) {
      intro.remove();
    } else {
      gsap.to(intro, { autoAlpha: 0, duration: 0.5, onComplete: () => intro.remove() });
    }
    revealHero();
  }

  function playIntro() {
    const letters = splitLetters(introFlip);
    gsap.set(introLines, { opacity: 0, y: 40, scale: 0.96 });

    const tl = gsap.timeline({ onComplete: () => endIntro() });

    // linhas entram em cascata
    tl.to(introLines[0], { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: "power3.out" }, 0)
      .to(introLines[1], { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: "power3.out" }, 0.2)
      .to(introLines[2], { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "power3.out" }, 0.4)
      .to(introLines[3], { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "power3.out" }, 0.7)
      // assinatura: pisca, contorna e gira letra por letra
      .add(flipSequence(introFlip, letters), 1.0)
      // tudo sobe e some
      .to(introLines, { opacity: 0, y: -30, scale: 0.95, duration: 0.7, ease: "power2.in", stagger: 0.04 }, "+=0.15");

    document.getElementById("intro-skip").addEventListener("click", () => {
      tl.kill();
      endIntro();
    }, { once: true });
  }

  let introSeen = false;
  try { introSeen = sessionStorage.getItem(INTRO_KEY) === "1"; } catch (_) {}

  /* ---------- 2. HERO ---------- */

  function revealHero() {
    gsap.from(".hero .reveal-up", {
      y: 60, opacity: 0, duration: 1, ease: "power4.out", stagger: 0.12, delay: 0.1,
    });
    gsap.from("#scroll-hint", { opacity: 0, duration: 0.6, delay: 0.8 });
    gsap.from(".nav", { y: -30, opacity: 0, duration: 0.8, ease: "power3.out" });
    startWordFlips();
  }

  // parallax suave no fundo do hero
  gsap.to(".hero__bg, .hero__video", {
    yPercent: 25,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });
  gsap.to(".hero__content", {
    yPercent: -20, opacity: 0.2,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });

  /* ---------- 3. SCROLL ---------- */

  // elementos que sobem ao entrar na tela (fora do hero)
  gsap.utils.toArray(".reveal-up").forEach((el) => {
    if (el.closest(".hero")) return;
    gsap.from(el, {
      y: 50, opacity: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });

  // texto grande: palavras acendem conforme o scroll
  document.querySelectorAll(".split-words").forEach((el) => {
    const words = splitWords(el);
    gsap.fromTo(words, { opacity: 0.12 }, {
      opacity: 1, stagger: 0.05, ease: "none",
      scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true },
    });
  });

  // contadores
  document.querySelectorAll("[data-count]").forEach((el) => {
    const obj = { v: 0 };
    gsap.to(obj, {
      v: +el.dataset.count, duration: 1.8, ease: "power2.out",
      onUpdate: () => (el.textContent = Math.round(obj.v)),
      scrollTrigger: { trigger: el, start: "top 90%" },
    });
  });

  // cards do grid: sobem com leve clip
  ScrollTrigger.batch(".reveal-card", {
    start: "top 90%",
    onEnter: (batch) =>
      gsap.fromTo(batch,
        { y: 80, opacity: 0, clipPath: "inset(20% 0 0 0)" },
        { y: 0, opacity: 1, clipPath: "inset(0% 0 0 0)", duration: 1, ease: "power3.out", stagger: 0.1 }),
  });

  // faixa: acelera/inverte com a velocidade do scroll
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

  /* ---------- 4. FLIP PERIÓDICO ---------- */

  // monta o letreiro do rodapé (2 cópias para loop contínuo)
  const track = document.getElementById("footer-track");
  for (let i = 0; i < 6; i++) {
    const item = document.createElement("span");
    item.className = "footer__item";
    item.setAttribute("aria-hidden", "true");
    item.innerHTML = `${FOOTER_PHRASE[0]} <em class="flip-word" data-flip>${FOOTER_PHRASE[1]}</em> ✦`;
    track.appendChild(item);
  }

  function startWordFlips() {
    if (reduceMotion) return;
    document.querySelectorAll("[data-flip]").forEach((el, i) => {
      const letters = splitLetters(el);
      const loop = gsap.timeline({ repeat: -1, repeatDelay: 3.5, delay: 1.5 + (i % 2) * 0.4 });
      loop.add(flipSequence(el, letters, { flipStagger: 0.06, hold: 0.5 }));
    });
  }

  /* ---------- menu mobile ---------- */
  const toggle = document.getElementById("nav-toggle");
  const links = document.getElementById("nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open);
  });
  links.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      links.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });

  /* ---------- start ---------- */
  if (introSeen || reduceMotion) {
    endIntro(true);
  } else {
    playIntro();
  }
})();
