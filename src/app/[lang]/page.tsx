import { Landing } from "@/components/landing/Landing";
import { getDictionary } from "@/i18n";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  return <Landing lang={lang} t={await getDictionary(lang)} />;
}
