# Ebookzitocoffee

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ebookzitocoffee.lovable.app

## Checkout InfinitePay

A página vende o ebook "Café Bom e Barato" por R$ 9,90 com o Checkout Integrado da InfinitePay. O botão de compra chama `POST /api/checkout/create`, o servidor cria o link na InfinitePay e o navegador vai para a página de pagamento, onde a pessoa paga com Pix ou cartão. Depois do pagamento, ela volta para `/obrigado`, que confirma com o `payment_check`, e só então libera o download do PDF.

Configuração e teste: ver `docs/infinitepay-checkout.md`. As variáveis `INFINITEPAY_API_KEY` e `INFINITEPAY_HANDLE` vão em Secrets no Lovable ou nas variáveis de ambiente da hospedagem. Nunca vão para o repositório.

Falta subir o PDF do ebook para `public/Cafe-Bom-e-Barato-Zito.pdf`. Sem ele, o download devolve 503.

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/222c1697-21e6-40fb-9c5a-36f6713a27cf).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
