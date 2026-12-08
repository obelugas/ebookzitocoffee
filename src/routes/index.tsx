import { createFileRoute } from "@tanstack/react-router";
import { ZitoPage } from "../components/zito-page";
const title = "Café Bom e Barato, Zito Specialty Coffee";
const description =
  "Aprenda a fazer café de cafeteria em casa, gastando pouco e sem frescura. Guia prático da Zito, com 6 métodos, proporções e plano de 7 dias.";
export const Route = createFileRoute("/")({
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
  component: ZitoPage,
});
