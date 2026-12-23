import Trial from "@/components/books/Trial";
import { loadBooks, readNav, type Query } from "@/lib/loadBooks";

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, b] = await Promise.all([searchParams, loadBooks()]);
  return <Trial key={JSON.stringify(q)} b={b} nav={readNav(q)} />;
}
