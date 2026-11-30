import { notFound } from "next/navigation";
import { ArrowLeft, CircleDashed } from "lucide-react";
import Link from "next/link";

const sections: Record<string, { title: string; description: string }> = {
  inventory: { title: "คลังวัตถุดิบ", description: "จัดการรายการวัตถุดิบ บรรจุภัณฑ์ และประวัติการเคลื่อนไหว" },
  categories: { title: "หมวดหมู่", description: "จัดกลุ่มวัตถุดิบและรายการในร้าน" },
  products: { title: "สินค้าและราคา", description: "จัดการสินค้าและราคาขายที่ยืนยันแล้ว" },
  recipes: { title: "สูตรสินค้า", description: "บันทึกสูตรเมื่อมีข้อมูลจากเจ้าของร้าน" },
  account: { title: "บัญชีเจ้าของร้าน", description: "ข้อมูลบัญชีที่ใช้เข้าสู่ระบบ" },
};

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const content = sections[section];
  if (!content) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <Link href="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition hover:text-stone-900"><ArrowLeft className="size-4" /> กลับภาพรวม</Link>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">{content.title}</h1>
        <p className="mt-2 text-sm text-stone-500">{content.description}</p>
      </div>
      <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 text-center">
        <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-700"><CircleDashed className="size-6" /></span>
        <h2 className="font-semibold text-stone-800">ส่วนนี้ยังไม่ได้ตั้งค่า</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-stone-500">หน้านี้เตรียมไว้สำหรับ Phase ถัดไป ขณะนี้ยังไม่มีตารางหรือข้อมูลร้านใน Supabase</p>
      </div>
    </div>
  );
}
