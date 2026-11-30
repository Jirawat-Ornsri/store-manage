export default function SectionLoading() {
  return <div role="status" className="mx-auto max-w-5xl animate-pulse space-y-4"><div className="h-8 w-56 rounded bg-stone-200" /><div className="h-4 w-80 rounded bg-stone-100" /><div className="h-48 rounded-2xl bg-white" /><span className="sr-only">กำลังโหลดข้อมูล...</span></div>;
}
