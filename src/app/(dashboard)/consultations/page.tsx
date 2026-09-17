import { consultationStore } from "@/lib/store";
import { PageTitle, Card, Table, Badge } from "@/components/ui";

export default async function ConsultationsPage() {
  const consultations = await consultationStore.list();

  return (
    <div>
      <PageTitle title="相談予約" subtitle="20分2,000円のオンライン相談サービスの予約状況" />

      <Card>
        <Table headers={["お客様", "日付", "時間", "状況", "メモ"]}>
          {consultations.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-2.5 font-medium text-slate-700">{c.customerName}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">{c.date}</td>
              <td className="px-4 py-2.5 whitespace-nowrap">{c.time}</td>
              <td className="px-4 py-2.5">
                <Badge color={c.status === "完了" ? "green" : c.status === "キャンセル" ? "gray" : "blue"}>
                  {c.status}
                </Badge>
              </td>
              <td className="px-4 py-2.5 text-slate-500">{c.memo}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
