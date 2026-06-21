import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Face Off | Guess their famous person",
  description: "A two-player game of questions, famous faces, and secret identities.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
