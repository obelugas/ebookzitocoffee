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
  invoiceSlug: string;
  receiptUrl: string;
  captureMethod: string;
  paymentMethod: string;
};

function ObrigadoPage() {
  const [status, setStatus] = useState<Status>("checking");
  const [params, setParams] = useState<PaymentParams | null>(null);

  useEffect(() => {
    // Os nomes dos parametros do redirect nao sao garantidos: a
    // documentacao oficial descreve o retorno ora com order_nsu,
    // transaction_nsu e slug, ora com receipt_url, order_nsu e o metodo
    // de pagamento, e o slug pode chegar como invoice_slug. Por isso
    // lemos todos os parametros e usamos invoice_slug como slug quando
    // o slug nao existir.
    const search = new URLSearchParams(window.location.search);
    const orderNsu = search.get("order_nsu") ?? "";
    const transactionNsu = search.get("transaction_nsu") ?? "";
    const invoiceSlug = search.get("invoice_slug") ?? "";
    const slug = search.get("slug") ?? invoiceSlug;
    const receiptUrl = search.get("receipt_url") ?? "";
    const captureMethod = search.get("capture_method") ?? "";
    const paymentMethod = search.get("payment_method") ?? "";
    if (!orderNsu) {
      setStatus("error");
      return;
    }
    const paymentParams: PaymentParams = {
      orderNsu,
      transactionNsu,
      slug,
      invoiceSlug,
      receiptUrl,
      captureMethod,
      paymentMethod,
    };
    setParams(paymentParams);
    const query = new URLSearchParams();
    query.set("order_nsu", orderNsu);
    if (transactionNsu) query.set("transaction_nsu", transactionNsu);
    if (slug) query.set("slug", slug);
    if (invoiceSlug) query.set("invoice_slug", invoiceSlug);
    if (receiptUrl) query.set("receipt_url", receiptUrl);
    if (captureMethod) query.set("capture_method", captureMethod);
    if (paymentMethod) query.set("payment_method", paymentMethod);
    let cancelled = false;
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    async function checkStatus(attempt: number): Promise<void> {
      try {
        const response = await fetch(`/api/checkout/status?${query.toString()}`);
        if (!response.ok) {
          // A confirmacao do Pix pode demorar. Se a primeira tentativa
          // falhar, tenta uma segunda vez depois de 2 segundos antes de
          // mostrar erro.
          if (attempt === 0) {
            await sleep(2000);
            if (!cancelled) await checkStatus(1);
            return;
          }
          if (!cancelled) setStatus("error");
          return;
        }
        const data = (await response.json()) as { paid?: unknown };
        if (!cancelled) setStatus(data.paid === true ? "paid" : "not-paid");
      } catch {
        if (attempt === 0) {
          await sleep(2000);
          if (!cancelled) await checkStatus(1);
          return;
        }
        if (!cancelled) setStatus("error");
      }
    }
    void checkStatus(0);
    return () => {
      cancelled = true;
    };
  }, []);

  const downloadHref = params
    ? (() => {
        const query = new URLSearchParams();
        query.set("order_nsu", params.orderNsu);
        if (params.transactionNsu) query.set("transaction_nsu", params.transactionNsu);
        if (params.slug) query.set("slug", params.slug);
        if (params.invoiceSlug) query.set("invoice_slug", params.invoiceSlug);
        if (params.receiptUrl) query.set("receipt_url", params.receiptUrl);
        if (params.captureMethod) query.set("capture_method", params.captureMethod);
        if (params.paymentMethod) query.set("payment_method", params.paymentMethod);
        return `/api/ebook/download?${query.toString()}`;
      })()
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
              </a>
            </p>
          </>
        )}
      </main>
    </div>
  );
}
