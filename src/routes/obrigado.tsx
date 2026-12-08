import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const title = "Obrigado, Zito Specialty Coffee";
const description =
  "Confirmação do pagamento do ebook Café Bom e Barato, da Zito Specialty Coffee.";

export const Route = createFileRoute("/obrigado")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ObrigadoPage,
});

type Status = "checking" | "paid" | "not-paid" | "error";

type PaymentParams = {
  orderNsu: string;
  transactionNsu: string;
  slug: string;
};

function ObrigadoPage() {
  const [status, setStatus] = useState<Status>("checking");
  const [params, setParams] = useState<PaymentParams | null>(null);

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const orderNsu = search.get("order_nsu") ?? "";
    const transactionNsu = search.get("transaction_nsu") ?? "";
    const slug = search.get("slug") ?? "";
    if (!orderNsu) {
      setStatus("error");
      return;
    }
    setParams({ orderNsu, transactionNsu, slug });
    const query = new URLSearchParams({
      order_nsu: orderNsu,
      transaction_nsu: transactionNsu,
      slug,
    });
    fetch(`/api/checkout/status?${query.toString()}`)
      .then(async (response) => {
        if (!response.ok) {
          setStatus("error");
          return;
        }
        const data = (await response.json()) as { paid?: unknown };
        setStatus(data.paid === true ? "paid" : "not-paid");
      })
      .catch(() => setStatus("error"));
  }, []);

  const downloadHref = params
    ? `/api/ebook/download?order_nsu=${encodeURIComponent(params.orderNsu)}&transaction_nsu=${encodeURIComponent(params.transactionNsu)}&slug=${encodeURIComponent(params.slug)}`
    : "#";

  return (
    <div className="zito-page">
      <main className="wrap section">
        {status === "checking" && (
          <>
            <h2>A confirmar o seu pagamento...</h2>
            <p className="section-intro">
              Estamos a confirmar com a InfinitePay. Não fecha esta página.
            </p>
          </>
        )}
        {status === "paid" && (
          <>
            <h2>Pagamento confirmado. Bom café.</h2>
            <p className="section-intro">
              O seu guia já está pronto para baixar. O download só abre depois
              da confirmação do pagamento, e é isso que acabou de acontecer.
            </p>
            <p>
              <a className="buy-link" href={downloadHref}>
                Baixar o ebook (PDF)
                <span aria-hidden="true">↗</span>
              </a>
            </p>
            <p className="purchase-note">
              Guarda o PDF no celular ou no computador, para consultar quando
              quiser.
            </p>
            <p>
              <a href="/">Voltar à página inicial</a>
            </p>
          </>
        )}
        {status === "not-paid" && (
          <>
            <h2>Pagamento ainda não confirmado.</h2>
            <p className="section-intro">
              Se pagou por Pix, espera alguns instantes e verifica de novo. Se
              pagou por cartão, confirma se a compra foi aprovada no app do
              banco. O ebook só é liberado depois da confirmação.
            </p>
            <p>
              <button
                type="button"
                className="buy-link"
                onClick={() => window.location.reload()}
              >
                Verificar de novo
                <span aria-hidden="true">↗</span>
              </button>
            </p>
            <p>
              <a href="/">Voltar à página inicial</a>
            </p>
          </>
        )}
        {status === "error" && (
          <>
            <h2>Não conseguimos confirmar o pagamento.</h2>
            <p className="section-intro">
              O link de confirmação está incompleto, ou o checkout ainda não
              está configurado. Volta à página inicial e tenta de novo, ou fala
              com @zitocoffee.
            </p>
            <p>
              <a className="buy-link" href="/">
                Voltar à página inicial
                <span aria-hidden="true">↗</span>
              </a>
            </p>
          </>
        )}
      </main>
    </div>
  );
}
