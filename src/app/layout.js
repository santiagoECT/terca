import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata = {
  title: "Terca Café | Seu Assistente Especialista em Café",
  description: "Explore grãos de café, tipos de torra, moagens e métodos de preparo. Tire suas dúvidas em tempo real com nosso chatbot de inteligência artificial inspirado no ChatGPT e Gemini.",
  keywords: ["café", "grãos de café", "arábica", "robusta", "métodos de preparo", "chatbot café", "inteligência artificial"],
  authors: [{ name: "Terca Café" }],
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={outfit.variable}>
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
