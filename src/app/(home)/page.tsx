import { Landing } from "@/components/landing/Landing";
import { getDictionary } from "@/i18n";

export default async function Home() {
  return <Landing lang="en" t={await getDictionary("en")} />;
}
