"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  ChartNoAxesCombined,
  Cherry,
  ChefHat,
  CircleUserRound,
  LayoutDashboard,
  Tags,
  ShoppingCart,
  History,
  WalletCards,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const items: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "ภาพรวม", icon: LayoutDashboard },
  { href: "/pos", label: "ขายหน้าร้าน", icon: ShoppingCart },
  { href: "/sales", label: "ประวัติการขาย", icon: History },
  { href: "/finance", label: "การเงิน", icon: WalletCards },
  { href: "/inventory", label: "คลังวัตถุดิบ", icon: Boxes },
  { href: "/categories", label: "หมวดหมู่", icon: Tags },
  { href: "/products", label: "สินค้าและราคา", icon: ChartNoAxesCombined },
  { href: "/recipes", label: "สูตรสินค้า", icon: ChefHat },
];

function NavLink({ href, label, icon: Icon }: (typeof items)[number]) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex shrink-0 items-center gap-3 rounded-full px-3 py-2.5 text-sm font-medium transition-colors",
        active
          ? "bg-[#eff6ff] text-[#2563eb]"
          : "text-[#838383] hover:bg-[#f0f0f0] hover:text-[#202020]",
      )}
    >
      <Icon className={cn("size-[18px]", active ? "text-[#2563eb]" : "text-[#c2c2c2] group-hover:text-[#646464]")} />
      {label}
    </Link>
  );
}

export function Sidebar() {
  return (
    <>
      <aside className="hidden w-[252px] shrink-0 border-r border-[#e0e0e0] bg-[#fcfcfc] px-4 py-6 md:flex md:flex-col">
        <Link href="/dashboard" className="mb-10 flex items-center gap-3 px-2">
          <span className="grid size-10 place-items-center rounded-full bg-[#e0ecfc] text-[#2563eb]"><Cherry className="size-5" /></span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-[#202020]">Strawberry Yogurt</span>
            <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-[#838383]">Shop management</span>
          </span>
        </Link>
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#838383]">เมนูหลัก</p>
        <nav aria-label="เมนูหลัก" className="flex flex-col gap-1">
          {items.map((item) => <NavLink key={item.href} {...item} />)}
        </nav>
        <div className="mt-auto border-t border-[#e0e0e0] pt-4">
          <NavLink href="/account" label="บัญชีเจ้าของร้าน" icon={CircleUserRound} />
          <div className="mt-4 rounded-xl border border-[#e0e0e0] bg-[#fcfcfc] p-4">
            <p className="text-xs font-semibold text-[#202020]">จัดการร้านอย่างสบายใจ</p>
            <p className="mt-1 text-xs leading-5 text-[#838383]">ข้อมูลของร้านจะอยู่ในพื้นที่ส่วนตัวของคุณ</p>
          </div>
        </div>
      </aside>
      <div className="border-b border-stone-200/80 bg-white px-4 py-3 md:hidden">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-900"><span className="grid size-8 place-items-center rounded-xl bg-rose-100 text-rose-700"><Cherry className="size-4" /></span> Strawberry Yogurt</div>
        <nav aria-label="เมนูหลัก" className="flex gap-1 overflow-x-auto pb-1">
          {items.map((item) => <NavLink key={item.href} {...item} />)}
          <NavLink href="/account" label="บัญชี" icon={CircleUserRound} />
        </nav>
      </div>
    </>
  );
}
