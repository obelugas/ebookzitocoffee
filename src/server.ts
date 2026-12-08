import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import {
  EBOOK_FILE_NAME,
  InfinitePayNotConfiguredError,
  checkPayment,
  createCheckoutLink,
  createOrderNsu,
  getInfinitePayConfig,
} from "./lib/infinitepay";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function checkoutNotConfiguredResponse(): Response {
  return jsonResponse(
    { error: "Checkout ainda não configurado. Fala com @zitocoffee para concluir a compra." },
    503,
  );
}

// POST /api/checkout/create: cria o link de pagamento na InfinitePay e
// devolve a URL para onde o navegador deve ir. O pagamento acontece na
// pagina da InfinitePay, nunca nesta pagina.
async function handleCheckoutCreate(request: Request, url: URL, env: unknown): Promise<Response> {
  if (request.method !== "POST") return jsonResponse({ error: "Método não permitido." }, 405);
  try {
    if (!getInfinitePayConfig(env)) return checkoutNotConfiguredResponse();
    const orderNsu = createOrderNsu();
    const checkoutUrl = await createCheckoutLink({ orderNsu, origin: url.origin, env });
    return jsonResponse({ url: checkoutUrl, order_nsu: orderNsu });
  } catch (error) {
    if (error instanceof InfinitePayNotConfiguredError) return checkoutNotConfiguredResponse();
    console.error(error);
    return jsonResponse(
      { error: "Não foi possível abrir o checkout agora. Tenta de novo em instantes." },
      502,
    );
  }
}

// GET /api/checkout/status: confirma o pagamento com o payment_check da
// InfinitePay. E a unica confirmacao que libera o ebook.
async function handleCheckoutStatus(request: Request, url: URL, env: unknown): Promise<Response> {
  if (request.method !== "GET") return jsonResponse({ error: "Método não permitido." }, 405);
  const orderNsu = url.searchParams.get("order_nsu") ?? "";
  if (!orderNsu) return jsonResponse({ error: "Falta o número do pedido." }, 400);
  try {
    if (!getInfinitePayConfig(env)) return checkoutNotConfiguredResponse();
    const status = await checkPayment({
      orderNsu,
      transactionNsu: url.searchParams.get("transaction_nsu") ?? undefined,
      slug: url.searchParams.get("slug") ?? undefined,
      env,
    });
    return jsonResponse({
      paid: status.paid,
      amount: status.amount,
      paid_amount: status.paidAmount,
      installments: status.installments,
      capture_method: status.captureMethod,
      order_nsu: status.orderNsu ?? orderNsu,
      transaction_nsu: status.transactionNsu,
      slug: status.slug,
    });
  } catch (error) {
    if (error instanceof InfinitePayNotConfiguredError) return checkoutNotConfiguredResponse();
    console.error(error);
    return jsonResponse(
      { error: "Não foi possível confirmar o pagamento agora. Tenta de novo em instantes." },
      502,
    );
  }
}

// POST /api/checkout/webhook: recebe eventos da InfinitePay e responde 200.
// O webhook sozinho NUNCA libera o ebook. Ele so avisa que algo mudou.
// A liberacao depende sempre do payment_check em /api/checkout/status
// ou em /api/ebook/download. Regista so o numero do pedido e o estado.
async function handleCheckoutWebhook(request: Request): Promise<Response> {
  if (request.method !== "POST") return jsonResponse({ error: "Método não permitido." }, 405);
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const orderNsu = body.order_nsu ?? body.invoice_slug ?? undefined;
    const event = body.event ?? body.status ?? undefined;
    console.log("InfinitePay webhook recebido", { order_nsu: orderNsu, event });
  } catch {
    console.log("InfinitePay webhook recebido sem corpo JSON.");
  }
  return jsonResponse({ received: true });
}

// GET /api/ebook/download: serve o PDF so depois de confirmar o pagamento
// com o payment_check. Exige order_nsu. O PDF tem de estar em public/,
// com o nome Cafe-Bom-e-Barato-Zito.pdf, e e servido pelo binding de
// assets da hospedagem. Sem o PDF no repo, devolve 503 e nao inventa
// nenhum link de download. TODO: subir o PDF para public/ (o ficheiro
// binario nao pode ser enviado pelo conector do GitHub, ver docs).
async function handleEbookDownload(request: Request, url: URL, env: unknown): Promise<Response> {
  if (request.method !== "GET") return jsonResponse({ error: "Método não permitido." }, 405);
  const orderNsu = url.searchParams.get("order_nsu") ?? "";
  if (!orderNsu) return jsonResponse({ error: "Falta o número do pedido." }, 400);
  try {
    if (!getInfinitePayConfig(env)) return checkoutNotConfiguredResponse();
    const status = await checkPayment({
      orderNsu,
      transactionNsu: url.searchParams.get("transaction_nsu") ?? undefined,
      slug: url.searchParams.get("slug") ?? undefined,
      env,
    });
    if (!status.paid) {
      return jsonResponse(
        { error: "Pagamento ainda não confirmado. Conclui o pagamento e tenta de novo." },
        403,
      );
    }
    const assets = (env as { ASSETS?: { fetch: (req: Request) => Promise<Response> } }).ASSETS;
    if (!assets) {
      return jsonResponse(
        { error: "Ebook ainda não disponível para download automático. Fala com @zitocoffee." },
        503,
      );
    }
    const assetResponse = await assets.fetch(new Request(`${url.origin}/${EBOOK_FILE_NAME}`));
    if (!assetResponse.ok) {
      return jsonResponse(
        { error: "Ebook ainda não disponível para download automático. Fala com @zitocoffee." },
        503,
      );
    }
    return new Response(assetResponse.body, {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${EBOOK_FILE_NAME}"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof InfinitePayNotConfiguredError) return checkoutNotConfiguredResponse();
    console.error(error);
    return jsonResponse(
      { error: "Não foi possível confirmar o pagamento agora. Tenta de novo em instantes." },
      502,
    );
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/api/checkout/create") {
        return await handleCheckoutCreate(request, url, env);
      }
      if (url.pathname === "/api/checkout/status") {
        return await handleCheckoutStatus(request, url, env);
      }
      if (url.pathname === "/api/checkout/webhook") {
        return await handleCheckoutWebhook(request);
      }
      if (url.pathname === "/api/ebook/download") {
        return await handleEbookDownload(request, url, env);
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
