import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Strawberry Yogurt Shop | ระบบจัดการร้าน",
    template: "%s | Strawberry Yogurt Shop",
  },
  description: "ระบบหลังบ้านสำหรับจัดการร้านสตรอว์เบอร์รีโยเกิร์ต",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
