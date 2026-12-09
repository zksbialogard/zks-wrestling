import Hero from "@/components/hero/Hero";
import News from "@/components/home/News";
import Contact from "@/components/home/Contact";
import Footer from "@/components/home/Footer";
import OrganizationJsonLd from "@/components/seo/OrganizationJsonLd";
import { getNews } from "@/lib/news";
import { createPageMetadata } from "@/lib/site-config";

export const metadata = createPageMetadata({
  title: "ZKS Białogard — klub zapaśniczy, zawody i treningi",
  description:
    "ZKS Białogard — zapasy dla dzieci i młodzieży. Aktualności klubu, nadchodzące zawody, zapisy i panel rodzica w oficjalnej aplikacji.",
  path: "/",
});

export const dynamic = "force-dynamic";

async function getAktualnosci() {
  const news = await getNews({ fresh: true });
  return news.slice(0, 6);
}

export default async function Home() {
  const aktualnosci = await getAktualnosci();

  return (
    <main className="min-h-screen w-full bg-black text-white">
      <OrganizationJsonLd />
      <Hero />

      <News aktualnosci={aktualnosci} />

      <Contact />

      <Footer />
    </main>
  );
}
