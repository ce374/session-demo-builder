import "./globals.css";

export const metadata = {
  title: "Session Demo Builder",
  description: "Build and export session-demo-backup chat zips",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
