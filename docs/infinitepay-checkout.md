# Checkout InfinitePay, ebook Café Bom e Barato

## Como funciona

1. A pessoa clica em comprar na página. O botão chama `POST /api/checkout/create`.
2. O servidor cria um `order_nsu` único e chama a InfinitePay, `POST https://api.checkout.infinitepay.io/links`, com o item do ebook por 990 centavos.
3. A InfinitePay devolve a URL do checkout. O navegador vai para lá.
4. A pessoa paga com Pix ou cartão na página da InfinitePay e volta para `/obrigado`.
5. A página `/obrigado` chama `GET /api/checkout/status`, que confirma o pagamento com `POST https://api.checkout.infinitepay.io/payment_check`.
6. Com o pagamento confirmado, a página mostra o botão de download, que chama `GET /api/ebook/download`. O download confirma o pagamento de novo e só então serve o PDF. Se o binding de assets da hospedagem falhar, o download redireciona para o URL público do PDF em `/Cafe-Bom-e-Barato-Zito.pdf`, que é o mesmo ficheiro em `public/`.

## Aviso importante

O pagamento acontece na página da InfinitePay. Não é checkout transparente, não há iframe e não dá para embutir o formulário de Pix ou cartão na nossa página. O webhook da InfinitePay sozinho nunca libera o ebook. Só o `payment_check` confirma, e o download confirma de novo antes de servir o ficheiro.

Atenção a um ponto honesto: o ficheiro do ebook em `public/` é público. Qualquer pessoa com o URL `/Cafe-Bom-e-Barato-Zito.pdf` consegue abri-lo, com ou sem pagamento. O `payment_check` no download é a porta de entrada do botão de baixar, mas não é uma proteção do ficheiro em si. Se um dia for preciso proteger o PDF de verdade, é preciso outra forma de entrega, por exemplo uma URL assinada ou um ficheiro servido só depois da confirmação, e não um ficheiro em `public/`.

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

## Resolução de problemas: pagamento caiu mas a confirmação falhou

O caso visto num teste real: o pagamento de R$ 9,90 caiu na InfinitePay e a página `/obrigado` mostrou "Pagamento confirmado", tudo certo, mas ao clicar em baixar o ebook apareceu o erro 502 com a mensagem "Não foi possível confirmar o pagamento agora. Tenta de novo em instantes." em `/api/ebook/download`.

A primeira hipótese era que o `payment_check` tinha falhado. Mas como a página `/obrigado` já tinha confirmado o mesmo pagamento com o mesmo `order_nsu`, o `payment_check` funcionou na primeira chamada, em `/api/checkout/status`. Isso deixou duas hipóteses para o 502 no download: ou o `payment_check` falhou na segunda chamada, no download, ou a confirmação passou no download e o que falhou foi a etapa seguinte, servir o PDF pelo binding de assets (`env.ASSETS`).

O problema é que o código antigo tinha um só `catch` para as duas etapas e devolvia a mesma mensagem genérica de pagamento para qualquer erro. Um pagamento confirmado parecia uma confirmação falhada, e não dava para distinguir os dois casos.

O que verificar, por ordem:

1. Confirma que o pagamento está mesmo como pago no app ou no painel da InfinitePay, com o mesmo `order_nsu` da URL.
2. Confirma que as secrets `INFINITEPAY_API_KEY` e `INFINITEPAY_HANDLE` estão no Lovable e que a publicação mais recente já as tem. Uma publicação antiga pode não ter as variáveis.
3. Espera alguns segundos e tenta de novo. O Pix pode demorar a confirmar, e a página `/obrigado` e o download tentam a confirmação uma segunda vez sozinhos.
4. Repara nos parâmetros da URL de retorno. A documentação oficial não é consistente sobre os nomes: nuns sítios o redirect traz `order_nsu`, `transaction_nsu` e `slug`, noutros traz `receipt_url`, `order_nsu` e o método de pagamento. O `slug` pode vir como `invoice_slug`.
5. Se o erro continuar depois de tentar de novo, vê o log do servidor na hospedagem. O download agora regista em que etapa falhou, sem expor a API key. Se o log disser que o `payment_check` falhou no download, o problema é a confirmação. Se disser que o binding de assets não devolveu o PDF, o problema é servir o ficheiro.

O que o código faz agora neste caso:

- O download separa as duas etapas. Se o `payment_check` falhar, devolve 502 com a mensagem de confirmação. Se o pagamento não estiver pago, devolve 403 como antes. Se a etapa de servir o PDF falhar, devolve uma mensagem diferente, a dizer que o pagamento foi confirmado mas o download não está disponível, para falar com @zitocoffee.
- O `payment_check` tenta as variantes por ordem: `order_nsu` com `transaction_nsu` e `slug`, depois `order_nsu` com `transaction_nsu`, depois só `order_nsu`. Se uma variante devolver JSON válido, essa resposta vale, mesmo que `paid` seja false. Só lança erro depois de todas falharem. O erro lançado guarda o último status HTTP para o log.
- O `slug` e o `invoice_slug` são tratados como o mesmo valor, nos dois sentidos.
- A página `/obrigado` lê todos os parâmetros do redirect e tenta a confirmação uma segunda vez depois de 2 segundos se a primeira falhar. O download tenta o `payment_check` uma segunda vez depois de uma pausa curta se a primeira tentativa lançar erro.
- A mensagem para quem compra continua genérica, sem detalhes internos.
- Se o binding de assets falhar, o download redireciona para o URL público do PDF em `/Cafe-Bom-e-Barato-Zito.pdf`, em vez de devolver erro. O ficheiro em `public/` já é público, por isso o redirecionamento não tira proteção nenhuma que existisse, e o pagamento continua confirmado antes do redirecionamento.

## O que ainda falta para vender de ponta a ponta

1. Configurar `INFINITEPAY_API_KEY` e `INFINITEPAY_HANDLE` no Lovable ou na hospedagem.
2. Subir o PDF do ebook para `public/Cafe-Bom-e-Barato-Zito.pdf`. O ficheiro binário não pode ser enviado pelo conector do GitHub, por isso tem de ser subido pela interface do Lovable ou pela interface web do GitHub, ou por um clone local com git. Sem ele, o download devolve 503.
3. Confirmar na prática os parâmetros que a InfinitePay devolve na `redirect_url`. O código lê `order_nsu`, `transaction_nsu`, `slug`, `invoice_slug`, `receipt_url`, `capture_method` e `payment_method` da URL e envia os que existirem para o `payment_check`, que tenta as variantes por ordem. No primeiro teste real, confirma na URL de retorno quais parâmetros chegaram de facto.
4. Confirmar que o binding de assets (`env.ASSETS`) está disponível na hospedagem. Não há ficheiro de configuração do Worker no repo que declare esse binding, e a hospedagem é gerida pelo Lovable, por isso não dá para confirmar aqui. Se o binding não estiver disponível, o download agora redireciona para o URL público do PDF, mas vale confirmar no log do servidor se o `ASSETS` funcionou ou se foi o redirecionamento que entregou o ficheiro.

## Ficheiros envolvidos

- `src/lib/infinitepay.ts`: cliente da API, só no servidor.
- `src/server.ts`: rotas `/api/checkout/create`, `/api/checkout/status`, `/api/checkout/webhook` e `/api/ebook/download`, antes do SSR.
- `src/components/zito-page.tsx`: botão de compra, que chama a API e redireciona.
- `src/routes/obrigado.tsx`: página de confirmação.
- `src/routeTree.gen.ts`: registo da rota `/obrigado`. Este ficheiro é gerado pelo TanStack Router, o build volta a gerá-lo. A edição manual segue o padrão que já lá estava.
