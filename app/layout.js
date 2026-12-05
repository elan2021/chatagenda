import "./globals.css";

export const metadata = {
  title: "Chat Agenda",
  description: "Agendamento online para negócios que atendem com hora marcada.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
