# Strawberry Yogurt Shop Management

ระบบหลังบ้านสำหรับร้านสตรอว์เบอร์รีโยเกิร์ต สร้างด้วย Next.js App Router, TypeScript strict, Tailwind CSS, shadcn/ui และ Supabase Auth

> Source of Truth: อ่าน [PROJECT_BRIEF_STRAWBERRY_YOGURT_SHOP.md](./PROJECT_BRIEF_STRAWBERRY_YOGURT_SHOP.md) ก่อนเปลี่ยนแปลงขอบเขตหรือกติกาทางธุรกิจ

## ความสามารถใน Phase 1 รอบแรก

- หน้า Login สำหรับบัญชีเจ้าของร้าน ใช้ Supabase Auth แบบอีเมลและรหัสผ่าน
- ป้องกันหน้า Back Office ด้วยการตรวจสอบ Supabase Auth claims ฝั่ง Server
- Supabase Browser Client, Server Client และ `proxy.ts` สำหรับ refresh session ตาม Next.js 16
- Dashboard และ Sidebar สำหรับ Dashboard, Inventory, Categories, Products, Recipes และ Owner Account
- หน้าหลักยังไม่แสดงตัวเลขธุรกิจ เพราะยังไม่มีข้อมูลจริงหรือตารางในฐานข้อมูล

มี migration สำหรับ Core/Recipe และ POS แล้ว แต่ยังไม่มีข้อมูลสูตรจริง สต็อกเริ่มต้น หรือต้นทุนที่เดาเอง และไม่มี Prisma/ORM ในโปรเจกต์

## สิ่งที่ต้องมี

- Node.js 20.9 ขึ้นไป
- npm
- Supabase Project สำหรับเปิดใช้งาน Login

ตรวจสอบ Next.js version ใน `package.json` ปัจจุบันใช้ Next.js `16.4.6` และ Node.js ที่แนะนำในเอกสาร Next.js ต้องเป็น 20.9 ขึ้นไป

## ติดตั้งและรัน

1. ติดตั้ง dependencies:

   ```bash
   npm install
   ```

2. สร้างไฟล์ environment สำหรับเครื่องของคุณ:

   ```bash
   cp .env.example .env.local
   ```

   บน PowerShell ใช้ `Copy-Item .env.example .env.local` ได้เช่นกัน

3. เปิด Supabase Dashboard แล้วนำ Project URL และ Publishable Key มาใส่ใน `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

   ใช้ Publishable Key (`sb_publishable_...`) หรือ anon key เดิมที่ยังใช้งานได้ ห้ามใส่ Service Role/Secret Key ในตัวแปร `NEXT_PUBLIC_*` และห้าม commit `.env.local`

4. ใน Supabase Authentication ให้เปิด Email provider และสร้าง/เชิญบัญชีเจ้าของร้านจาก Dashboard โดยปิด Public Sign-ups หากไม่ต้องการให้บุคคลทั่วไปสมัคร หน้านี้ไม่มีการสมัครสมาชิก

5. เริ่ม development server:

   ```bash
   npm run dev
   ```

6. เปิด [http://localhost:3000](http://localhost:3000) ระบบจะพาไปหน้า Dashboard และขอเข้าสู่ระบบก่อนใช้งาน

หลังแก้ `.env.local` ให้ปิดและเริ่ม dev server ใหม่

## คำสั่งตรวจสอบ

```bash
npm run typecheck
npm run lint
npm run build
```

## โครงสร้างที่เกี่ยวข้อง

```text
src/
  app/
    (auth)/login/       หน้า Login และ Server Action
    (dashboard)/        Dashboard, Layout และหน้าส่วนงานที่เตรียมไว้
  components/
    layout/             Sidebar
    ui/                 shadcn/ui components
  lib/supabase/         Browser Client, Server Client และ session proxy
proxy.ts                Next.js 16 request proxy
```

## ขั้นตอนถัดไป

1. ตั้งค่า Supabase URL และ Publishable Key ใน `.env.local` และสร้างบัญชีเจ้าของร้าน
2. ตรวจ project ref ให้ถูกต้อง แล้วรัน migrations `202611300001_core_inventory_products.sql`, `202611300002_recipe_items.sql`, `202611300004_recipe_toppings_packaging.sql`, `202611300003_sales_pos.sql`, `202611300005_pos_toppings_packaging.sql` และ `202611300006_sales_cost_snapshot.sql` ตามลำดับ จากนั้นรัน `supabase/seed.sql`
3. เพิ่ม UUID บัญชีเจ้าของร้านใน `authorized_users` และตรวจ RLS ตาม `supabase/README.md`
4. ยืนยันหน่วยซื้อจริง, จำนวนชิ้นต่อแพ็ก, สูตร, ราคาซื้อ, สต็อกเริ่มต้น และระดับเตือนขั้นต่ำก่อนเปิดคำนวณหรือตัดสต็อก

การ Login จะใช้ได้เมื่อ Supabase Project และบัญชีเจ้าของร้านพร้อม ส่วน Dashboard ในรอบนี้เป็น UI scaffold และจะไม่แสดงตัวเลขยอดขาย กำไร ต้นทุน หรือสต็อกที่ยังไม่มีแหล่งข้อมูลจริง
