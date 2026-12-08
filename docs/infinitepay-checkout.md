# Checkout InfinitePay, ebook Café Bom e Barato

## Como funciona

1. A pessoa clica em comprar na página. O botão chama `POST /api/checkout/create`.
2. O servidor cria um `order_nsu` único e chama a InfinitePay, `POST https://api.checkout.infinitepay.io/links`, com o item do ebook por 990 centavos.
3. A InfinitePay devolve a URL do checkout. O navegador vai para lá.
4. A pessoa paga com Pix ou cartão na página da InfinitePay e volta para `/obrigado`.
5. A página `/obrigado` chama `GET /api/checkout/status`, que confirma o pagamento com `POST https://api.checkout.infinitepay.io/payment_check`.
6. Com o pagamento confirmado, a página mostra o botão de download, que chama `GET /api/ebook/download`. O download confirma o pagamento de novo e só então serve o PDF.

## Aviso importante

O pagamento acontece na página da InfinitePay. Não é checkout transparente, não há iframe e não dá para embutir o formulário de Pix ou cartão na nossa página. O webhook da InfinitePay sozinho nunca libera o ebook. Só o `payment_check` confirma, e o download confirma de novo antes de servir o ficheiro.

## Variáveis de ambiente

Nunca coloques valores reais no repositório. Só os nomes das variáveis.

| Variável | O que é | Obrigatória |
| --- | --- | --- |
| `INFINITEPAY_API_KEY` | Chave da API do Checkout Integrado, começa por `inchk_`. Aparece uma única vez quando é criada. | Sim |
| `INFINITEPAY_HANDLE` | A tua InfiniteTag, com o `$`, por exemplo `$zitocoffee`. Confirma o valor exato na conta. | Sim |
| `INFINITEPAY_WEBHOOK_URL` | URL HTTPS que recebe os eventos da InfinitePay. Opcional. | Não |

## Onde colocar

### No Lovable, em Secrets

No projeto do Lovable, abre Secrets e cria as três variáveis com os valores da tua conta InfinitePay. O Lovable injeta as variáveis no servidor na publicação. Não escrevas os valores em nenhum ficheiro do repo.

### Na hospedagem, Cloudflare ou outra

Se a hospedagem não for o Lovable, coloca as mesmas variáveis como segredos ou variáveis de ambiente do Worker ou do serviço que serve o site. A API key só existe no servidor. Nunca vai para o código do navegador.

## Antes de vender, na InfinitePay

1. Na conta InfinitePay, abre Checkout e depois Configurações.
2. Liga a opção Habilitar Checkout Integrado.
3. Cria uma API Key e guarda o valor num lugar seguro. Ele só aparece uma vez.
4. Confirma a tua InfiniteTag, o handle com `$`.
5. Se quiseres receber avisos, configura o webhook com a URL `https://o-teu-dominio/api/checkout/webhook`.

## Como testar

Não há sandbox na InfinitePay. O teste é uma compra real.

1. Configura as variáveis no ambiente de teste ou de produção.
2. Abre a página, clica em comprar e confirma que o navegador vai para a página da InfinitePay, com o ebook por R$ 9,90.
3. Paga R$ 1,00 no Pix? Não. O valor do teste é o valor real do produto, R$ 9,90. Para testar sem vender, faz uma compra real de R$ 9,90 com a tua própria conta e depois estorna no app da InfinitePay, se quiseres. Não há forma oficial de testar com R$ 1,00 neste fluxo, porque o preço do item está fixo em 990 centavos no servidor.
4. Depois de pagar, confirma que voltas para `/obrigado` e que a página mostra pagamento confirmado.
5. Clica em baixar e confirma que o PDF abre. Se o PDF ainda não estiver em `public/`, o download devolve 503 com a mensagem para falar com @zitocoffee.
6. Testa também o caminho sem pagar: abre `/obrigado` sem `order_nsu` e confirma que aparece a mensagem de erro, sem liberar nada.
7. Testa o botão com o checkout por configurar: sem as variáveis, o botão mostra a mensagem de erro em pt-BR e não simula compra nenhuma.

## O que ainda falta para vender de ponta a ponta

1. Configurar `INFINITEPAY_API_KEY` e `INFINITEPAY_HANDLE` no Lovable ou na hospedagem.
2. Subir o PDF do ebook para `public/Cafe-Bom-e-Barato-Zito.pdf`. O ficheiro binário não pode ser enviado pelo conector do GitHub, por isso tem de ser subido pela interface do Lovable ou pela interface web do GitHub, ou por um clone local com git. Sem ele, o download devolve 503.
3. Confirmar na prática os parâmetros que a InfinitePay devolve na `redirect_url`. O código lê `order_nsu`, `transaction_nsu` e `slug` da URL e envia os que existirem para o `payment_check`. Se a InfinitePay só devolver o `order_nsu`, o fluxo continua a funcionar com ele sozinho, mas vale confirmar no primeiro teste real.
4. Confirmar que o binding de assets (`env.ASSETS`) está disponível na hospedagem. Se não estiver, o download devolve 503 e é preciso outra forma de servir o PDF, por exemplo uma URL assinada ou um ficheiro servido pela hospedagem.

## Ficheiros envolvidos

- `src/lib/infinitepay.ts`: cliente da API, só no servidor.
- `src/server.ts`: rotas `/api/checkout/create`, `/api/checkout/status`, `/api/checkout/webhook` e `/api/ebook/download`, antes do SSR.
- `src/components/zito-page.tsx`: botão de compra, que chama a API e redireciona.
- `src/routes/obrigado.tsx`: página de confirmação.
- `src/routeTree.gen.ts`: registo da rota `/obrigado`. Este ficheiro é gerado pelo TanStack Router, o build volta a gerá-lo. A edição manual segue o padrão que já lá estava.
