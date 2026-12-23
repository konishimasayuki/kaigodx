import { notFound } from "next/navigation";
import Entry from "@/components/books/Entry";
import { loadBooks, readNav, type Query } from "@/lib/loadBooks";

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, b] = await Promise.all([searchParams, loadBooks()]);
  const { id } = readNav(q);
  const entry = id ? b.journals.find((j) => j.id === id) : undefined;
  if (id && !entry) notFound();
  return <Entry key={id ?? "new"} b={b} entry={entry} />;
}
