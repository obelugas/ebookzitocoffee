import { useEffect, useState } from "react";
import logo from "../assets/logo-zito.png.asset.json";
import cover from "../assets/capa-ebook-01.png.asset.json";
import melitta from "../assets/melitta.png.asset.json";
import pano from "../assets/pano.png.asset.json";
import v60 from "../assets/v60.png.asset.json";
import prensa from "../assets/prensa.png.asset.json";
import moka from "../assets/moka.png.asset.json";
import cold from "../assets/coldbrew.png.asset.json";
import espressos from "../assets/espressos.jpg.asset.json";
import moagem from "../assets/moagem.jpg.asset.json";
import cerejas from "../assets/cerejas.jpg.asset.json";
import { MotionLayer } from "./motion-layer";

const chapters = [
  "Por que o seu café não fica bom",
  "O mínimo sobre café",
  "Como escolher um café",
  "Moer na hora",
  "Água",
  "Proporção",
  "O kit básico",
  "Métodos passo a passo",
  "Diagnóstico",
  "Aprendendo a provar",
  "Como guardar",
  "A conta da xícara",
  "Receitas bônus",
  "Mitos",
  "Plano de 7 dias",
  "Glossário",
  "Fichas de receita",
];
const lessons = [
  "Por que o café em casa não fica bom",
  "A diferença entre tradicional, gourmet e especial",
  "Como ler um rótulo e escolher melhor",
  "Por que moer na hora faz tanta diferença",
  "Proporção, temperatura e moagem, sem mistério",
  "O passo a passo dos 6 métodos",
  "Como corrigir café amargo, azedo ou fraco",
  "Quanto custa uma xícara feita em casa",
];
const methods = [
  {
    name: "Melitta",
    image: melitta,
    description: "O clássico, feito direito, limpo e equilibrado.",
  },
  {
    name: "Coador de pano",
    image: pano,
    description: "Mais corpo, tradicional, e quase sem custo.",
  },
  { name: "V60", image: v60, description: "Limpo e aromático, destaca a doçura e a acidez." },
  {
    name: "Prensa francesa",
    image: prensa,
    description: "Encorpado e intenso, o mais fácil de todos.",
  },
  {
    name: "Cafeteira italiana, moka",
    image: moka,
    description: "Forte e concentrado, ótimo com leite.",
  },
  { name: "Cold brew", image: cold, description: "Gelado, doce e suave, pronto na geladeira." },
];
const included = [
  "Ebook completo em PDF, com 57 páginas",
  "Plano de 7 dias para aprender na prática",
  "Fichas de receita para anotar e repetir o seu café favorito",
  "Tabelas de proporção e diagnóstico para consulta rápida",
];
const questions = [
  [
    "Preciso de uma máquina cara?",
    "Não. Um suporte Melitta, café fresco e técnica já fazem um café melhor que muita máquina cara com café velho.",
  ],
  [
    "Preciso de moedor?",
    "É o melhor investimento do kit, mas dá para começar pedindo para a torrefação moer na hora, para o seu método.",
  ],
  [
    "Serve para quem toma café com açúcar?",
    "Sim. O guia tem o teste do açúcar, para você provar primeiro sem nada e descobrir o que muda na sua xícara.",
  ],
  [
    "Como recebo o ebook?",
    "Você recebe acesso digital imediato após a compra, para ler no celular ou no computador.",
  ],
];
function BuyLink({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  async function startCheckout() {
    if (state === "loading") return;
    setState("loading");
    try {
      const response = await fetch("/api/checkout/create", { method: "POST" });
      if (!response.ok) throw new Error("checkout indisponivel");
      const data = (await response.json()) as { url?: unknown };
      if (typeof data.url !== "string" || data.url.length === 0) {
        throw new Error("checkout sem url");
      }
      window.location.assign(data.url);
    } catch {
      setState("error");
    }
  }
  const label =
    state === "loading"
      ? "A abrir o checkout..."
      : state === "error"
        ? "Checkout indisponível. Tenta de novo."
        : compact
          ? "Quero o guia por R$ 9,90"
          : "Quero meu guia por R$ 9,90";
  return (
    <button
      type="button"
      className={`buy-link ${className}`}
      onClick={startCheckout}
      disabled={state === "loading"}
      aria-live="polite"
    >
      {label}
      <span aria-hidden="true">↗</span>
    </button>
  );
}
function Label({ children }: { children: React.ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}
function Hero() {
  return (
    <>
      <section className="hero wrap" aria-labelledby="hero-title">
        <div className="hero-copy">
          <Label>
            <span className="small-dot" /> Guia prático, Zito Specialty Coffee
          </Label>
          <h1 id="hero-title">
            Café bom
            <br />
            não precisa
            <br />
            ser <span className="marker-emphasis">caro.</span>
          </h1>
          <p className="hero-description">
            Como fazer café de cafeteria em casa,
            <br className="desktop-break" /> gastando pouco e sem frescura.
          </p>
          <BuyLink />
          <p className="purchase-note">Ebook digital, 57 páginas, leitura no celular.</p>
        </div>
        <div className="book-scene">
          <span className="scene-caption">UM CAFÉ MELHOR COMEÇA AQUI.</span>
          <div className="book-orbit" />
          <img
            className="hero-book"
            src={cover.url}
            alt="Capa do ebook Café Bom e Barato, da Zito Specialty Coffee"
            width={1166}
            height={1654}
            fetchPriority="high"
          />
          <div className="price-seal">
            <span>SEU GUIA POR</span>
            <strong>R$ 9,90</strong>
            <span>PAGAMENTO ÚNICO</span>
          </div>
          <p className="book-caption">Pouco investimento. Muito café bom.</p>
        </div>
      </section>
      <div className="guide-strip">
        <div className="wrap strip-inner">
          <span>
            <b>57</b> páginas, direto ao ponto
          </span>
          <span>
            <b>17</b> capítulos, sem frescura
          </span>
          <span>
            <b>6</b> métodos para o dia a dia
          </span>
          <span>
            <b>1</b> café melhor na sua casa
          </span>
        </div>
      </div>
    </>
  );
}
function Problem() {
  const villains = [
    "Café ruim desde a origem",
    "Café velho",
    "Proporção no olho",
    "Água na temperatura errada",
    "Moagem errada para o método",
  ];
  return (
    <section className="section wrap problem" aria-labelledby="problem-title">
      <Label>O problema não é você</Label>
      <h2 id="problem-title">
        Se o seu café em casa nunca fica bom,
        <br className="desktop-break" /> não é falta de talento.
      </h2>
      <p className="section-intro">
        Antes de trocar a cafeteira, vale olhar para o que vai na xícara.
        <br className="desktop-break" /> Nós te mostramos como resolver os cinco vilões do café em
        casa.
      </p>
      <div className="villain-grid">
        {villains.map((v, i) => (
          <article className="villain-card" key={v}>
            <span className="card-number">0{i + 1}</span>
            <h3>{v}</h3>
            <span className="card-rule" />
          </article>
        ))}
      </div>
    </section>
  );
}
function Learning() {
  return (
    <section className="learning-section">
      <div className="wrap learning-grid">
        <div className="learning-photo">
          <video
            className="zito-loop"
            src="/videos/cerejas.mp4"
            poster={cerejas.url}
            aria-label="Cerejas de café maduras secando na origem"
            width={900}
            height={1186}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
          <span>DO GRÃO À SUA XÍCARA.</span>
        </div>
        <div>
          <Label>O que você vai aprender</Label>
          <h2>
            Menos tentativa.
            <br />
            Mais café bom.
          </h2>
          <p className="section-intro">
            O que faz diferença de verdade, explicado de um jeito que cabe na sua rotina.
          </p>
          <ul className="lesson-list">
            {lessons.map((l) => (
              <li key={l}>
                <span className="list-check" aria-hidden="true">
                  ✓
                </span>
                {l}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
function Inside() {
  return (
    <section className="section wrap" id="dentro-do-guia">
      <div className="section-heading">
        <div>
          <Label>Uma espiada por dentro</Label>
          <h2>
            Da primeira dúvida
            <br />à sua receita favorita.
          </h2>
        </div>
        <p>
          17 capítulos para entender, preparar
          <br />e repetir um café que vale a pausa.
        </p>
      </div>
      <div className="chapter-grid">
        {chapters.map((c, i) => (
          <div className="chapter" key={c}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <h3>{c}</h3>
          </div>
        ))}
        <div className="chapter chapter-end">
          <span>57</span>
          <p>páginas para sair do comum.</p>
        </div>
      </div>
    </section>
  );
}
function Methods() {
  return (
    <section className="methods-section">
      <div className="wrap section">
        <div className="center-heading">
          <Label>Um guia, seis caminhos</Label>
          <h2>O seu método está aqui.</h2>
          <p>Não precisa de uma máquina cara. Comece com o que você tem.</p>
        </div>
        <div className="method-grid">
          {methods.map((m) => (
            <article className="method-card" key={m.name}>
              <img src={m.image.url} alt="" width={1060} height={1293} loading="lazy" />
              <div>
                <h3>{m.name}</h3>
                <p>{m.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
function CupCost() {
  return (
    <section className="wrap section cost-section">
      <div className="cost-copy">
        <Label>A conta da xícara</Label>
        <h2>
          Café especial.
          <br />
          Preço de todo dia.
        </h2>
        <div className="cost-numbers">
          <div>
            <span>FEITO EM CASA</span>
            <strong>
              <small>R$</small> 3
            </strong>
            <p>por xícara, aproximadamente</p>
          </div>
          <div>
            <span>NA CAFETERIA</span>
            <strong>
              <small>R$</small> 10 <small>a</small> 18
            </strong>
            <p>por um café coado</p>
          </div>
        </div>
        <p className="cost-bottom">
          A diferença paga o kit básico
          <br />
          já no primeiro mês.
        </p>
        <p className="fine-print">Valores aproximados, usados como referência no guia.</p>
      </div>
      <div className="cost-photo">
        <img
          src={espressos.url}
          alt="Duas xícaras de café espresso preparadas na cafeteria"
          width={900}
          height={1200}
          loading="lazy"
        />
        <span>
          O sabor pode ser especial.
          <br />A conta não precisa ser.
        </span>
      </div>
    </section>
  );
}
function Audience() {
  return (
    <section className="audience-section">
      <div className="wrap section">
        <Label>É para você?</Label>
        <h2>
          Sem complicar o seu café.
          <br />
          Sem complicar a sua vida.
        </h2>
        <div className="audience-grid">
          <div>
            <h3>Esse guia é para quem...</h3>
            <ul>
              {[
                "Toma café em casa todo dia",
                "Quer melhorar sem gastar muito",
                "Está começando no café especial",
              ].map((t) => (
                <li key={t}>
                  <span aria-hidden="true">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="not-for">
            <h3>Não é para quem...</h3>
            <ul>
              {[
                "Quer uma máquina de espresso cara",
                "Quer virar barista profissional em uma semana",
              ].map((t) => (
                <li key={t}>
                  <span aria-hidden="true">×</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
function Receives() {
  return (
    <section className="section wrap receives">
      <Label>O que você recebe</Label>
      <h2>
        Não é só para ler.
        <br />É para colocar a água no fogo.
      </h2>
      <div className="receive-grid">
        {included.map((t, i) => (
          <article key={t}>
            <span className="receive-number">0{i + 1}</span>
            <h3>{t}</h3>
            <p>
              {
                [
                  "Seu guia completo, para consultar no celular ou no computador.",
                  "Uma coisa de cada vez, uma xícara melhor a cada dia.",
                  "Seu café deu certo? Registre a receita e faça de novo.",
                  "As respostas que você precisa, bem na hora de preparar.",
                ][i]
              }
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
function About() {
  return (
    <section className="about-section">
      <div className="wrap about-grid">
        <video
          className="about-photo zito-loop"
          src="/videos/moagem.mp4"
          poster={moagem.url}
          aria-label="Preparo de café com moagem fresca no moedor"
          width={900}
          height={1600}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
        <div>
          <Label>Sobre a Zito</Label>
          <h2>
            Café para sair
            <br />
            do comum.
          </h2>
          <p>
            A Zito é a nossa marca de café especial, sem frescura. Café para sair do comum. O
            primeiro café da Zito é o CarameloZito.
          </p>
          <p>
            Nós acreditamos que café bom não precisa ser complicado. E esse guia é um convite para
            começar, na sua casa e do seu jeito.
          </p>
          <div className="founder">
            <strong>Gabriel Borges</strong>
            <span>Barista e fundador da Zito</span>
            <a href="https://www.instagram.com/zitocoffee/" target="_blank" rel="noreferrer">
              @zitocoffee ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
function Offer() {
  return (
    <section className="section wrap offer-section" id="guia">
      <div className="offer-card">
        <div className="offer-cover">
          <img
            src={cover.url}
            alt="Ebook Café Bom e Barato"
            width={1166}
            height={1654}
            loading="lazy"
          />
        </div>
        <div className="offer-copy">
          <Label>Seu próximo café começa aqui</Label>
          <h2>Café Bom e Barato</h2>
          <p>
            Um guia prático. Um investimento pequeno.
            <br />
            Um novo jeito de preparar o seu café.
          </p>
          <ul>
            {included.map((t) => (
              <li key={t}>
                <span aria-hidden="true">✓</span>
                {t}
              </li>
            ))}
          </ul>
          <div className="offer-price">
            <strong>R$ 9,90</strong>
            <span>pagamento único</span>
          </div>
          <BuyLink />
          <p className="purchase-note">Ebook digital. Para ler e consultar quando quiser.</p>
        </div>
      </div>
    </section>
  );
}
function FAQ() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="wrap section faq">
      <div>
        <Label>Antes de passar o café</Label>
        <h2>Ficou alguma dúvida?</h2>
        <p>
          Sem mistério. Nem no café,
          <br />
          nem nas respostas.
        </p>
      </div>
      <div className="faq-list">
        {questions.map(([q, a], i) => (
          <div className="faq-item" key={q}>
            <h3>
              <button
                aria-expanded={open === i}
                aria-controls={`faq-answer-${i}`}
                onClick={() => setOpen(open === i ? null : i)}
              >
                {q}
                <span aria-hidden="true">{open === i ? "−" : "+"}</span>
              </button>
            </h3>
            <div id={`faq-answer-${i}`} hidden={open !== i}>
              <p>{a}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
export function ZitoPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div className="zito-page" data-testid={ready ? "page-ready" : "page-loading"}>
      <MotionLayer />
      <header className="site-header wrap">
        <a href="#" aria-label="Zito Specialty Coffee, início">
          <img src={logo.url} alt="Zito Specialty Coffee" width={484} height={470} />
        </a>
        <BuyLink compact className="header-buy" />
      </header>
      <main>
        <Hero />
        <Problem />
        <Learning />
        <Inside />
        <Methods />
        <CupCost />
        <Audience />
        <Receives />
        <About />
        <Offer />
        <FAQ />
        <section className="final-call">
          <div className="wrap">
            <Label>Sua rotina merece esse café</Label>
            <h2>
              O seu café da manhã pode ser
              <br className="desktop-break" /> o melhor momento do dia.
            </h2>
            <BuyLink />
            <p>@zitocoffee, Café para sair do comum.</p>
          </div>
        </section>
      </main>
      <footer className="wrap site-footer">
        <img src={logo.url} alt="Zito Specialty Coffee" width={484} height={470} />
        <div>
          <a href="https://www.instagram.com/zitocoffee/" target="_blank" rel="noreferrer">
            @zitocoffee ↗
          </a>
          <p>Café Bom e Barato, Zito Specialty Coffee</p>
          <small>Os valores do guia são aproximados e servem como referência.</small>
        </div>
        <a href="#" className="back-top">
          Voltar ao topo ↑
        </a>
      </footer>
      <div className="mobile-buy">
        <BuyLink />
      </div>
    </div>
  );
}
