import { redirect } from "next/navigation";

// 旧「月次収支」は決算書ページに統合
export default function SummaryPage() {
  redirect("/accounting/statements");
}
