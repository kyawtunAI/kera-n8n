import { getSession } from "@/lib/auth";
import Landing from "@/components/Landing";

export default async function Home() {
  const session = await getSession();
  return <Landing authed={!!session} />;
}
