import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Co-op Resequencing Tool | UAlberta Engineering",
  description: "Plan and validate work term resequencing for University of Alberta Engineering Co-op students",
  keywords: ["UAlberta", "Engineering", "Co-op", "Resequencing", "Work Term"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link 
          href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap" 
          rel="stylesheet" 
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
