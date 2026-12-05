import "./globals.css";

export const metadata = {
  title: "Cadastro | Chat Agenda",
  description: "Cadastre seu estabelecimento no Chat Agenda.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
