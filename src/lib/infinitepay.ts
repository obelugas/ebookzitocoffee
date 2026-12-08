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

// Erro do payment_check. Guarda o ultimo status HTTP para o log do
// servidor, sem expor a API key nem detalhes internos ao utilizador.
export class PaymentCheckError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "PaymentCheckError";
    this.status = status;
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
  // Alias do slug. O redirect da InfinitePay pode devolver o slug como
  // invoice_slug, e o payment_check pode exigi-lo com esse nome.
  invoiceSlug?: string;
  env?: unknown;
};

type PaymentCheckResponse = {
  paid?: unknown;
  amount?: unknown;
  paid_amount?: unknown;
  installments?: unknown;
  capture_method?: unknown;
  order_nsu?: unknown;
  transaction_nsu?: unknown;
  slug?: unknown;
};

function parsePaymentStatus(data: PaymentCheckResponse): PaymentStatus {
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

// Confirma o pagamento na InfinitePay. Esta e a unica confirmacao que
// libera o ebook. O webhook sozinho nao libera nada.
//
// Os nomes dos parametros do redirect nao sao garantidos: a documentacao
// oficial descreve o retorno ora com order_nsu, transaction_nsu e slug,
// ora com receipt_url, order_nsu e o metodo de pagamento, e o slug pode
// chegar como invoice_slug. Por isso o payment_check tenta as variantes
// por ordem, primeiro order_nsu com transaction_nsu e slug, depois
// order_nsu com transaction_nsu, depois so order_nsu. Se uma variante
// devolver JSON valido, essa resposta vale, mesmo que paid seja false.
// So lanca erro depois de todas as variantes falharem.
export async function checkPayment(input: CheckPaymentInput): Promise<PaymentStatus> {
  const config = getInfinitePayConfig(input.env);
  if (!config) throw new InfinitePayNotConfiguredError();
  const slug = input.slug ?? input.invoiceSlug;
  const withTransaction: Record<string, string> = { order_nsu: input.orderNsu };
  if (input.transactionNsu) withTransaction.transaction_nsu = input.transactionNsu;
  const withSlug: Record<string, string> = { ...withTransaction };
  if (slug) withSlug.slug = slug;
  const variants: Record<string, string>[] = [];
  if (slug) variants.push(withSlug);
  variants.push(withTransaction);
  variants.push({ order_nsu: input.orderNsu });
  const seen = new Set<string>();
  const uniqueVariants = variants.filter((body) => {
    const key = JSON.stringify(body);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  let lastStatus: number | undefined;
  for (const body of uniqueVariants) {
    const response = await fetch(PAYMENT_CHECK_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-Api-Key": config.apiKey,
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      lastStatus = response.status;
      continue;
    }
    let data: unknown;
    try {
      data = await response.json();
    } catch {
      lastStatus = response.status;
      continue;
    }
    if (data == null || typeof data !== "object") {
      lastStatus = response.status;
      continue;
    }
    return parsePaymentStatus(data as PaymentCheckResponse);
  }
  throw new PaymentCheckError(
    `Nao foi possivel confirmar o pagamento${lastStatus ? ` (status ${lastStatus})` : ""}.`,
    lastStatus,
  );
}
