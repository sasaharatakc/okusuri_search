import "./globals.css";

export const metadata = {
  title: "Price Monitor",
  description: "Personal import medicine catalog prototype powered by Next.js and PostgreSQL."
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
