import { notFound } from "next/navigation";
import { docStore, sealStore, settingsStore } from "@/lib/store";
import { DOC_LABEL } from "@/lib/templates";
import PrintView from "./PrintView";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const doc = (await docStore.list()).find((d) => d.id === id);
  return { title: doc ? `${DOC_LABEL[doc.type]}_${doc.no}_${doc.customerName}` : "帳票" };
}

export default async function PrintPage({ params }: Props) {
  const { id } = await params;
  const [list, s, seal] = await Promise.all([docStore.list(), settingsStore.get(), sealStore.get()]);
  const doc = list.find((d) => d.id === id);
  if (!doc) notFound();
  const note = { quote: s.docs.noteQuote, invoice: s.docs.noteInvoice, receipt: s.docs.noteReceipt }[doc.type];
  return <PrintView doc={doc} docs={s.docs} company={s.company} note={note} seal={seal} />;
}
