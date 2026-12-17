import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ANIMORA — Discover Anime",
  description: "A premium anime discovery experience powered by AniList.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
