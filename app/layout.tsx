import "@fontsource-variable/bodoni-moda/wght.css";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "@fontsource-variable/source-serif-4/wght.css";
import "@fontsource-variable/source-sans-3/wght.css";
import "@fontsource/noto-serif-jp/700.css";
import "@fontsource/noto-sans-jp/400.css";
import "./style.css";
const title = "ATLAS — A world of words.";
const description =
  "Learn five languages through 15 illustrated conversations, with audio, vocabulary practice and beginner quizzes.";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const origin = process.env.ATLAS_ORIGIN || "http://127.0.0.1:4173";
const url = new URL(base + "/", origin);
const image = new URL("atlas-social.png", url).href;
export const metadata = {
  title,
  description,
  metadataBase: url,
  icons: { icon: base + "/favicon.svg" },
  openGraph: {
    type: "website",
    title,
    description,
    url: url.href,
    siteName: "ATLAS",
    images: [
      {
        url: image,
        width: 1200,
        height: 630,
        alt: "Five illustrated ATLAS language books",
      },
    ],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
