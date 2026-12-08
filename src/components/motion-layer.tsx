import { useEffect } from "react";

/*
 * Camada visual de movimento. Só adiciona classes de animação depois da hidratação.
 * Não altera texto, estrutura, links nem o checkout. Sem JS, ou com
 * prefers-reduced-motion, a página fica exatamente como antes.
 */
const REVEAL_GROUPS = [
  ".problem .eyebrow, .problem h2, .problem .section-intro",
  ".villain-card",
  ".learning-grid .eyebrow, .learning-grid h2, .learning-grid .section-intro",
  ".lesson-list li",
  ".section-heading > div, .section-heading > p",
  ".chapter",
  ".center-heading > *",
  ".method-card",
  ".cost-copy > *",
  ".audience-section h2, .audience-section .eyebrow, .audience-grid > div",
  ".receives > .eyebrow, .receives > h2, .receive-grid article",
  ".about-grid > div > *",
  ".offer-card",
  ".faq > div:first-child > *, .faq-item",
  ".final-call .wrap > *",
];
const CURTAIN = ".learning-photo img, .learning-photo video, .cost-photo img, .about-photo";

export function MotionLayer() {
  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Vídeos em loop ficam parados no pôster para quem pediu menos movimento.
      document.querySelectorAll<HTMLVideoElement>("video.zito-loop").forEach((v) => {
        v.autoplay = false;
        v.pause();
      });
      return;
    }

    const root = document.documentElement;
    const viewport = window.innerHeight;
    const targets: Element[] = [];
    // Elemento observado -> elemento animado. A cortina observa o bloco em volta,
    // porque o recorte da própria imagem a esconderia do IntersectionObserver.
    const watched = new Map<Element, HTMLElement>();
    const timers: number[] = [];

    const prepare = (el: Element, cls: string, delay: number) => {
      // O que já está na tela ao carregar não some e reaparece.
      if (el.getBoundingClientRect().top < viewport * 0.92) return;
      el.classList.add(cls);
      (el as HTMLElement).style.setProperty("--zito-delay", `${delay}ms`);
      targets.push(el);
      watched.set(cls === "zito-curtain" ? (el.parentElement ?? el) : el, el as HTMLElement);
    };

    REVEAL_GROUPS.forEach((selector) => {
      document.querySelectorAll(selector).forEach((el, i) => {
        prepare(el, "zito-reveal", Math.min(i, 8) * 70);
      });
    });
    document.querySelectorAll(CURTAIN).forEach((el) => prepare(el, "zito-curtain", 0));

    root.classList.add("zito-motion");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = watched.get(entry.target);
          observer.unobserve(entry.target);
          if (!el) return;
          el.classList.add("is-in");
          // Depois de aparecer, devolve o elemento aos estilos originais (hover etc.).
          const delay = parseInt(el.style.getPropertyValue("--zito-delay") || "0", 10);
          timers.push(
            window.setTimeout(() => {
              el.classList.remove("zito-reveal", "zito-curtain", "is-in");
              el.style.removeProperty("--zito-delay");
            }, 1300 + delay),
          );
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    watched.forEach((_, node) => observer.observe(node));

    return () => {
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      root.classList.remove("zito-motion");
      targets.forEach((el) => {
        el.classList.remove("zito-reveal", "zito-curtain", "is-in");
        (el as HTMLElement).style.removeProperty("--zito-delay");
      });
    };
  }, []);

  return null;
}
