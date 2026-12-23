import BooksTabs from "@/components/books/BooksTabs";

export default function AccountingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BooksTabs />
      {children}
    </>
  );
}
