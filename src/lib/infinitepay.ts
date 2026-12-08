// Checkout da InfinitePay, so no servidor.
// A API key nunca sai do servidor e nunca vai para log.
// O pagamento acontece na pagina da InfinitePay, nao e checkout
// transparente e nao ha iframe. O site so cria o link e redireciona.

export const EBOOK_PRICE_CENTS = 990;
export const EBOOK_DESCRIPTION =
  "Ebook Café Bom e Barato, Zito Specialty Coffee";
export const EBOOK_FILE_NAME = "Cafe-Bom-e-Barato-Zito.pdf";

const LINKS_URL = "https://api.checkout.infinitepay.io/links";
const PAYMENT_CHECK_URL = "https://api.checkout.infinitepay.io/payment_check";

export type InfinitePayEnv = Record<string, string | undefined>;

export class InfinitePayNotConfiguredError extends Error {
  constructor() {
    super("Checkout da InfinitePay ainda nao configurado.");
    this.name = "InfinitePayNotConfiguredError";
  }
}

export type InfinitePayConfig = {
  apiKey: string;
  handle: string;
  webhookUrl?: string;
};

function readEnvValue(env: unknown, key: string): string | undefined {
  if (env != null && typeof env === "object") {
    const value = (env as Record<string, unknown>)[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  if (typeof process !== "undefined" && process.env) {
    const value = process.env[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return undefined;
}

// Le a configuracao so de variaveis de ambiente. No Cloudflare, as
// variaveis chegam no objeto env do Worker. Em desenvolvimento, vale
// o process.env. Sem apiKey ou handle, devolve null.
export function getInfinitePayConfig(env?: unknown): InfinitePayConfig | null {
  const apiKey = readEnvValue(env, "INFINITEPAY_API_KEY");
  const handle = readEnvValue(env, "INFINITEPAY_HANDLE");
  if (!apiKey || !handle) return null;
  return { apiKey, handle, webhookUrl: readEnvValue(env, "INFINITEPAY_WEBHOOK_URL") };
}

export function createOrderNsu(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `zito-${Date.now().toString(36)}-${random}`;
}

export type CreateCheckoutLinkInput = {
  orderNsu: string;
  origin: string;
  env?: unknown;
};

// Cria o link de pagamento na InfinitePay e devolve a URL do checkout.
// O preco e fixo, 990 centavos, e o item e sempre o ebook da Zito.
export async function createCheckoutLink(input: CreateCheckoutLinkInput): Promise<string> {
  const config = getInfinitePayConfig(input.env);
  if (!config) throw new InfinitePayNotConfiguredError();
  const body: Record<string, unknown> = {
    handle: config.handle,
    order_nsu: input.orderNsu,
    redirect_url: `${input.origin}/obrigado`,
    items: [
      {
        quantity: 1,
        price: EBOOK_PRICE_CENTS,
        description: EBOOK_DESCRIPTION,
      },
    ],
  };
  if (config.webhookUrl) body.webhook_url = config.webhookUrl;
  const response = await fetch(LINKS_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-Api-Key": config.apiKey,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(
      `InfinitePay recusou a criacao do link de pagamento (status ${response.status}).`,
    );
  }
  const data = (await response.json()) as { url?: unknown };
  if (typeof data.url !== "string" || data.url.length === 0) {
    throw new Error("InfinitePay nao devolveu a URL do checkout.");
  }
  return data.url;
}

export type PaymentStatus = {
  paid: boolean;
  amount?: number;
  paidAmount?: number;
  installments?: number;
  captureMethod?: string;
  orderNsu?: string;
  transactionNsu?: string;
  slug?: string;
};

export type CheckPaymentInput = {
  orderNsu: string;
  transactionNsu?: string;
  slug?: string;
  env?: unknown;
};

// Confirma o pagamento na InfinitePay. Esta e a unica confirmacao que
// libera o ebook. O webhook sozinho nao libera nada.
export async function checkPayment(input: CheckPaymentInput): Promise<PaymentStatus> {
  const config = getInfinitePayConfig(input.env);
  if (!config) throw new InfinitePayNotConfiguredError();
  const body: Record<string, string> = { order_nsu: input.orderNsu };
  if (input.transactionNsu) body.transaction_nsu = input.transactionNsu;
  if (input.slug) body.slug = input.slug;
  const response = await fetch(PAYMENT_CHECK_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-Api-Key": config.apiKey,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(
      `Nao foi possivel confirmar o pagamento (status ${response.status}).`,
    );
  }
  const data = (await response.json()) as {
    paid?: unknown;
    amount?: unknown;
    paid_amount?: unknown;
    installments?: unknown;
    capture_method?: unknown;
    order_nsu?: unknown;
    transaction_nsu?: unknown;
    slug?: unknown;
  };
  return {
    paid: data.paid === true,
    amount: typeof data.amount === "number" ? data.amount : undefined,
    paidAmount: typeof data.paid_amount === "number" ? data.paid_amount : undefined,
    installments: typeof data.installments === "number" ? data.installments : undefined,
    captureMethod: typeof data.capture_method === "string" ? data.capture_method : undefined,
    orderNsu: typeof data.order_nsu === "string" ? data.order_nsu : undefined,
    transactionNsu:
      typeof data.transaction_nsu === "string" ? data.transaction_nsu : undefined,
    slug: typeof data.slug === "string" ? data.slug : undefined,
  };
}
