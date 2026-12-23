import JournalIO from "@/components/books/JournalIO";
import { loadBooks } from "@/lib/loadBooks";

export default async function Page() {
  return <JournalIO b={await loadBooks()} />;
}
