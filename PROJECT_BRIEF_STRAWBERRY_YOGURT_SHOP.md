# Strawberry Yogurt Shop Management System

## Project Brief & Development Guide

> เอกสาร Requirement หลักสำหรับเริ่มสร้างโปรเจกต์ใหม่ด้วย Codex\
> เวอร์ชัน 2.0 --- Clean Start

## 1. ภาพรวม

สร้างเว็บแอปบริหารร้านสตรอว์เบอร์รีโยเกิร์ตที่ขายหน้าร้าน/ตลาด
เจ้าของร้านเป็นผู้ใช้งานหลักเพียงคนเดียวในเวอร์ชันแรก ระบบเป็น Back Office
ไม่ใช่ระบบให้ลูกค้าสั่งออนไลน์

เป้าหมาย: - จัดการวัตถุดิบ ท็อปปิ้ง บรรจุภัณฑ์ และสต็อก - จัดการสินค้า ราคา และสูตร -
คำนวณต้นทุนต่อแก้วจากสูตรจริง - เพิ่มระบบขาย รายรับ รายจ่าย และปิดยอดใน Phase ถัดไป

## 2. ข้อมูลร้านที่ยืนยันแล้ว

### รูปแบบการขาย

-   ลูกค้าสั่งกับเจ้าของร้านด้วยวาจา
-   ไม่ต้องมี Online Ordering หรือ QR Order
-   เจ้าของร้านเตรียมวัตถุดิบ/สินค้าไว้ แล้วตักหรือจัดเสิร์ฟ
-   เมื่อมี POS เจ้าของร้านจะเป็นผู้บันทึกจำนวนสินค้าที่ขายเอง

### สินค้าและราคาขาย

  SKU      สินค้า                         ราคา
  -------- ------------------------ --------
  `SY-S`   สตรอว์เบอร์รีโยเกิร์ตแก้วเล็ก     25 บาท
  `SY-L`   สตรอว์เบอร์รีโยเกิร์ตแก้วใหญ่     35 บาท

### วัตถุดิบหลัก

-   โยเกิร์ต
-   ไอติมสตรอว์เบอร์รี (ผู้ใช้ระบุว่าอาจเรียกสมูตตี้ได้ตามลักษณะ/การเรียกของร้าน)
-   นมข้น

### ท็อปปิ้ง

-   คอนเฟลก
-   เยลลี่แดง
-   ซีเรียล
-   ฟรุตสลัด
-   เกล็ดช็อกโกแลต

### บรรจุภัณฑ์/อุปกรณ์สิ้นเปลือง

-   แก้วเล็ก
-   แก้วใหญ่
-   ฝาแก้ว
-   ช้อน
-   หลอด
-   ถุงใส่แก้ว

รวม 14 รายการ: วัตถุดิบหลัก 3 + ท็อปปิ้ง 5 + บรรจุภัณฑ์ 6

### หน่วยสต็อก

หน่วยหลักที่ต้องรองรับ: กิโลกรัม (kg), ลิตร (L), แพ็ก (pack)

ข้อกำหนด: - รองรับหน่วยย่อยในสูตร เช่น กรัม (g) และมิลลิลิตร (ml)
โดยแปลงเป็นหน่วยฐานก่อนคำนวณ - รองรับหน่วยนับ เช่น ชิ้น (piece) สำหรับบรรจุภัณฑ์ และ
conversion จากแพ็กเป็นชิ้นเมื่อทราบจำนวนต่อแพ็ก -
ห้ามคำนวณข้ามหน่วยน้ำหนัก/ปริมาตร/จำนวนชิ้นโดยไม่มี conversion ที่ถูกต้อง -
ต้องยืนยันหน่วยซื้อจริงของแต่ละรายการก่อนเปิดใช้การตัดสต็อกจริง

## 3. Architecture และ Technology Stack

**ตัดสินใจใช้ Supabase เป็น Backend Platform หลัก และไม่ใช้ Prisma**

Supabase ให้บริการ PostgreSQL เป็นฐานข้อมูลอยู่เบื้องหลัง เราใช้ Supabase
เป็นผู้ให้บริการและใช้ Supabase Client ติดต่อฐานข้อมูล ไม่จำเป็นต้องติดตั้ง PostgreSQL
ในเครื่องเพื่อใช้ Cloud Database

  ส่วน                        เทคโนโลยี
  -------------------------- -------------------------
  Framework                  Next.js App Router
  Language                   TypeScript Strict
  Styling                    Tailwind CSS
  UI                         shadcn/ui
  Backend Platform           Supabase
  Database                   Supabase PostgreSQL
  Database Client            `@supabase/supabase-js`
  Next.js Auth Integration   `@supabase/ssr`
  Authentication             Supabase Auth
  Validation                 Zod
  Charts                     Recharts
  Schema/Migrations          Supabase SQL Migrations
  Hosting (เสนอ)             Vercel

ไม่ใช้: - Prisma ORM หรือ ORM อื่น - Auth.js (ใช้ Supabase Auth) -
`DATABASE_URL` สำหรับ Prisma - PostgreSQL ที่ติดตั้งในเครื่องเป็นเงื่อนไขบังคับ

### Environment Variables

`.env.local`:

``` env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

หมายเหตุ: - ใช้ URL และ Publishable Key จาก Supabase Dashboard - ห้าม
commit `.env.local` หรือ secrets เข้า Git - ห้ามนำ Service Role/Secret Key
ไปไว้ใน `NEXT_PUBLIC_*` - งานที่ต้องใช้สิทธิ์สูงให้ใช้ secret ฝั่ง Server เท่านั้น
พร้อมตรวจสอบสิทธิ์ - เมื่อไม่ใช้ Prisma ไม่ต้องตั้ง `DATABASE_URL` เพื่อ Prisma

## 4. ขอบเขตระบบและ Roadmap

### Phase 1 --- Core System

-   สร้าง Next.js project ใหม่
-   ตั้งค่า TypeScript, Tailwind และ shadcn/ui
-   ตั้ง Supabase Browser Client และ Server Client
-   จัดการ Auth Session ตาม Next.js Version ที่ใช้
-   หน้า Login เจ้าของร้าน
-   SQL Migrations, ตาราง, constraints, indexes
-   Row Level Security (RLS)
-   Seed Data ที่รันซ้ำได้
-   Dashboard เบื้องต้น
-   CRUD Categories
-   CRUD Inventory และ Stock Movements
-   CRUD Products และราคา
-   Recipe Management

### Phase 2 --- Sales & Finance

-   POS ที่เจ้าของร้านบันทึกยอดขายเอง
-   บันทึกสินค้าและจำนวนที่ขาย
-   บันทึกการซื้อ/เติมสต็อก
-   รายรับและรายจ่าย
-   สรุปยอดขาย ต้นทุน และกำไร

**หลักการบัญชี:** เงินที่จ่ายซื้อวัตถุดิบเป็นกระแสเงินสดออก
แต่ต้นทุนขายต้องคำนวณจากวัตถุดิบที่ใช้จริง ไม่ควรนับยอดซื้อทั้งหมดเป็นต้นทุนขายซ้ำอีกครั้ง

### Phase 3 --- Operations

-   บันทึกของเสีย (Waste)
-   Daily Closing
-   ตรวจสอบยอดขาย เงินสด และรายการรับจ่าย
-   ปรับสต็อกจากการตรวจนับจริง

### Phase 4 --- Reports & Polish

-   รายงานยอดขาย ต้นทุน กำไร การใช้วัตถุดิบ และของเสีย
-   Export ข้อมูล
-   Responsive Polish
-   Testing และ Deploy

### ไม่ทำใน V1

-   Online/QR Ordering
-   Membership / Loyalty
-   CRM
-   Multi-branch
-   AI Forecasting
-   Delivery Management

## 5. Data Model เบื้องต้น

สร้าง Schema ด้วย Supabase SQL Migrations ไม่ใช้ Prisma Schema

### `profiles`

โปรไฟล์ผู้ใช้ที่เชื่อมกับ `auth.users` ของ Supabase Auth - `id` UUID อ้างอิง
`auth.users.id` - `display_name` - `created_at` - `updated_at`

ไม่เก็บรหัสผ่านเอง

### `categories`

-   `id`
-   `name` (unique)
-   `created_at`

### `inventory_items`

-   `id`
-   `name`
-   `unit`
-   `current_stock`
-   `min_stock`
-   `cost_per_unit`
-   `category_id`
-   `is_active`
-   `created_at`
-   `updated_at`

ใช้ `numeric` สำหรับจำนวนและเงินที่ต้องการความแม่นยำ
กำหนดหน่วยฐานต่อรายการให้ชัดเจน และเก็บ conversion ระหว่าง pack/piece
เมื่อทราบข้อมูลจริง

### `products`

-   `id`
-   `name`
-   `sku` (unique)
-   `price` (numeric)
-   `unit` (เช่น แก้ว)
-   `is_active`
-   `created_at`
-   `updated_at`

### `recipe_items`

-   `id`
-   `product_id`
-   `inventory_item_id`
-   `quantity` (numeric)
-   `unit` หรือเก็บเป็นหน่วยฐานอย่างชัดเจน
-   `is_optional`

ห้ามใส่ปริมาณสูตรที่คาดเดาเอง รอสูตรจริงของแก้วเล็กและแก้วใหญ่ ควรวางแผนเก็บ snapshot
สูตร/ต้นทุนเมื่อมีการขาย เพื่อไม่ให้การแก้สูตรภายหลังเปลี่ยนประวัติเดิม

### `stock_movements`

-   `id`
-   `inventory_item_id`
-   `quantity_delta`
-   `type`
-   `note`
-   `reference_id`
-   `created_at`

แนวทาง: - รับเข้า: `quantity_delta` เป็นบวก - เบิกใช้/ขาย/ของเสีย: เป็นลบ -
ปรับยอด: บันทึก movement พร้อมเหตุผล - ใช้ enum หรือ CHECK constraint
จำกัดประเภท movement

### Atomic Stock Adjustment

การเปลี่ยน `current_stock` และเพิ่ม `stock_movements` ต้องอยู่ใน Database
Transaction เดียวกัน แนะนำให้สร้าง PostgreSQL Function/RPC
สำหรับตรวจสอบรายการ ปรับยอด และบันทึก movement พร้อมกัน โดยไม่ให้ยอดติดลบ
เว้นแต่มีการอนุญาตอย่างชัดเจน

## 6. Seed Data

### Categories

1.  วัตถุดิบหลัก
2.  ท็อปปิ้ง
3.  บรรจุภัณฑ์

### Inventory Items --- 14 รายการ

  รายการ           หมวดหมู่     หน่วยที่ต้องยืนยันตามการซื้อ/ใช้จริง
  ---------------- ---------- -----------------------------
  โยเกิร์ต           วัตถุดิบหลัก   kg หรือ L
  ไอติมสตรอว์เบอร์รี   วัตถุดิบหลัก   kg หรือ L
  นมข้น             วัตถุดิบหลัก   kg หรือ L
  คอนเฟลก          ท็อปปิ้ง      kg
  เยลลี่แดง          ท็อปปิ้ง      kg
  ซีเรียล            ท็อปปิ้ง      kg
  ฟรุตสลัด           ท็อปปิ้ง      kg
  เกล็ดช็อกโกแลต     ท็อปปิ้ง      kg
  แก้วเล็ก           บรรจุภัณฑ์    piece หรือ pack + conversion
  แก้วใหญ่           บรรจุภัณฑ์    piece หรือ pack + conversion
  ฝาแก้ว            บรรจุภัณฑ์    piece หรือ pack + conversion
  ช้อน              บรรจุภัณฑ์    piece หรือ pack + conversion
  หลอด             บรรจุภัณฑ์    piece หรือ pack + conversion
  ถุงใส่แก้ว          บรรจุภัณฑ์    piece หรือ pack + conversion

ผู้ใช้ระบุหน่วยหลัก kg/L/pack แต่บรรจุภัณฑ์ควรรองรับ piece เพื่อให้ตัดสต็อกต่อแก้วได้
ต้องยืนยันจำนวนชิ้นต่อแพ็กก่อนตั้ง conversion

### Products

  SKU      ชื่อ                              ราคา
  -------- ------------------------ -----------
  `SY-S`   สตรอว์เบอร์รีโยเกิร์ตแก้วเล็ก     25.00 บาท
  `SY-L`   สตรอว์เบอร์รีโยเกิร์ตแก้วใหญ่     35.00 บาท

### Recipe Seed

ยังไม่สร้าง Recipe Items เพราะยังไม่ได้รับสูตรจริง ต้องเก็บ: - ปริมาณโยเกิร์ต -
ปริมาณไอติมสตรอว์เบอร์รี - ปริมาณนมข้น - ปริมาณท็อปปิ้งแต่ละชนิด - จำนวนแก้ว ฝา ช้อน
หลอด และถุง - รายการที่เป็น optional

### Seed Requirements

-   รันซ้ำได้โดยไม่สร้างข้อมูลซ้ำ
-   ใช้ unique keys เช่น SKU และชื่อหมวดหมู่เพื่อ upsert
-   ไม่เดาสต็อกเริ่มต้นหรือต้นทุน
-   ไม่สร้าง Recipe Items จนกว่าจะได้รับสูตรจริง
-   ไม่ลบข้อมูลเดิมอัตโนมัติ

## 7. Authentication และ Security

-   ใช้ Supabase Auth
-   เวอร์ชันแรกเป็นระบบเจ้าของร้านคนเดียว
-   ปิด Public Sign-up หากไม่ต้องการให้คนทั่วไปสมัคร
-   เปิด RLS กับทุกตารางที่ client เข้าถึง
-   จำกัดสิทธิ์เฉพาะบัญชีเจ้าของร้านที่ได้รับอนุญาต
-   ต้องบังคับสิทธิ์ที่ฐานข้อมูลด้วย RLS ไม่ใช่แค่ซ่อนปุ่ม/หน้าเว็บ
-   ใช้ Supabase Server Client และ Browser Client ให้ถูกบริบท
-   ใช้ `@supabase/ssr` สำหรับ Auth Session ตามแนวทางของ Next.js Version
    ที่ติดตั้ง
-   ห้ามเปิดเผย Service Role/Secret Key ใน Browser หรือ `NEXT_PUBLIC_*`
-   ตรวจสิทธิ์ใน Server Actions/Route Handlers สำหรับงานสำคัญด้วย

## 8. หน้าจอและ Navigation

Sidebar: 1. Dashboard 2. Inventory --- จัดการสต็อก 3. Categories ---
จัดการหมวดหมู่ 4. Products --- จัดการสินค้าและราคา 5. Recipes --- จัดการสูตร 6.
Owner Account --- บัญชีเจ้าของร้าน

Dashboard Phase 1: - จำนวนรายการวัตถุดิบ - จำนวนรายการสต็อกต่ำกว่าขั้นต่ำ -
จำนวนสินค้าที่เปิดขาย - ประวัติ Stock Movement ล่าสุด

ยังไม่แสดงยอดขาย/กำไรจริงจนกว่าจะมีข้อมูล Sales และต้นทุนใน Phase 2

## 9. โครงสร้างโฟลเดอร์ที่เสนอ

``` text
strawberry-yogurt-shop/
├── public/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── src/
│   ├── app/
│   │   ├── (auth)/login/
│   │   ├── (dashboard)/
│   │   │   ├── dashboard/
│   │   │   ├── inventory/
│   │   │   ├── categories/
│   │   │   ├── products/
│   │   │   └── recipes/
│   │   ├── auth/
│   │   └── api/
│   ├── components/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── inventory/
│   │   ├── products/
│   │   └── ui/
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   └── server.ts
│   │   └── utils.ts
│   ├── services/
│   └── types/
├── .env.local
├── .env.example
├── .gitignore
├── package.json
└── PROJECT_BRIEF.md
```

ปรับตาม Next.js Version ได้ ไม่ต้องสร้าง abstraction มากเกินจำเป็น

## 10. ลำดับพัฒนา Phase 1

1.  สร้าง Next.js project ใหม่ใน Workspace ใหม่
2.  ติดตั้ง TypeScript, Tailwind และ shadcn/ui
3.  ติดตั้ง `@supabase/supabase-js` และ `@supabase/ssr`
4.  สร้าง Supabase Browser Client และ Server Client
5.  ตั้งค่า `.env.local` และ `.env.example`
6.  ทดสอบ Supabase Connection
7.  ออกแบบและ Review SQL Schema
8.  สร้าง SQL Migrations, constraints และ indexes
9.  ตั้ง RLS และ PostgreSQL Function สำหรับ stock adjustment
10. สร้าง Seed Data
11. ทำ Supabase Auth และ Login
12. ทำ Layout และ Sidebar
13. ทำ CRUD Categories
14. ทำ CRUD Inventory และ Stock Movement
15. ทำ CRUD Products
16. ทำ Recipe Management เมื่อได้รับสูตรจริง
17. ทำ Dashboard
18. ทดสอบ TypeScript, Lint, Build, Auth, RLS และ CRUD

## 11. Prompt เริ่มต้นสำหรับ Codex

วางไฟล์นี้ชื่อ `PROJECT_BRIEF.md` ไว้ที่ Root ของ Workspace ใหม่ แล้วส่ง Prompt:

``` text
คุณคือ Senior Full-stack Developer ที่ช่วยสร้างระบบบริหารร้านสตรอว์เบอร์รีโยเกิร์ต

ให้อ่าน PROJECT_BRIEF.md ทั้งหมดก่อนเริ่ม และใช้เป็น Source of Truth

เรากำลังสร้างโปรเจกต์ใหม่ ไม่ใช้โค้ดจากโปรเจกต์เก่า

Technology Stack:
- Next.js App Router
- TypeScript Strict
- Tailwind CSS
- shadcn/ui
- Supabase PostgreSQL
- @supabase/supabase-js
- @supabase/ssr
- Supabase Auth
- Zod
- Recharts

Architecture:
- ห้ามใช้ Prisma หรือ ORM
- ใช้ Supabase Client ติดต่อ Database
- ใช้ Supabase SQL Migrations จัดการ Schema
- ใช้ PostgreSQL Function/RPC สำหรับการเปลี่ยนสต็อกที่ต้อง atomic
- ใช้ RLS บังคับสิทธิ์ที่ฐานข้อมูล

งานรอบแรก:
1. ตรวจสอบ Workspace
2. สร้าง Next.js project ในโฟลเดอร์ปัจจุบัน
3. ติดตั้ง Dependencies ที่จำเป็น
4. ตั้งค่า Tailwind และ shadcn/ui
5. สร้าง Supabase Browser Client และ Server Client
6. ตั้งค่า Auth Session ตาม Next.js Version ที่ติดตั้ง
7. สร้าง .env.example
8. สร้าง README.md
9. สร้างหน้า Login และ Dashboard UI เบื้องต้น
10. ตรวจ TypeScript, Lint และ Build

ข้อจำกัด:
- รอบแรกยังไม่สร้างหรือแก้ไขตารางใน Supabase
- ยังไม่ทำ POS และ Finance
- ห้ามสร้างข้อมูลธุรกิจปลอมใน Database
- ห้ามเดาสูตร ต้นทุน หรือสต็อกเริ่มต้น
- ห้ามสร้าง Prisma หรือไฟล์ที่เกี่ยวข้อง
- ห้ามเปิดเผย Secrets
- ทำงานใน Workspace ปัจจุบันเท่านั้น

เมื่อเสร็จให้สรุปไฟล์ที่สร้าง Dependencies วิธีรัน และผลการตรวจสอบจริง
```

## 12. ข้อมูลที่ยังต้องขอจากเจ้าของร้าน

ก่อนเปิดใช้การคำนวณต้นทุนและตัดสต็อกจริง: - สูตรแก้วเล็กและแก้วใหญ่ -
หน่วยซื้อจริงของวัตถุดิบแต่ละชนิด - จำนวนชิ้นต่อแพ็กของแก้ว ฝา ช้อน หลอด และถุง -
ราคาซื้อวัตถุดิบ - สต็อกเริ่มต้น ณ วันที่เริ่มใช้ระบบ - ระดับสต็อกขั้นต่ำที่ต้องการแจ้งเตือน

## 13. หลักการพัฒนา

1.  ทำให้เจ้าของร้านคนเดียวใช้งานสะดวกก่อน
2.  ไม่ทำระบบสั่งออนไลน์
3.  ไม่เดาสูตร ต้นทุน หรือสต็อก
4.  ใช้ PostgreSQL `numeric` สำหรับเงินและปริมาณที่ต้องการความแม่นยำ
5.  ตรวจสอบหน่วยก่อนคำนวณทุกครั้ง
6.  ทุกการเปลี่ยนสต็อกต้องมีประวัติ
7.  อัปเดตสต็อกและบันทึก movement แบบ atomic
8.  ใช้ RLS เป็นการบังคับสิทธิ์ที่ฐานข้อมูล
9.  เก็บ snapshot ราคา/สูตรเมื่อเริ่มทำระบบขาย เพื่อรักษาประวัติในอดีต
10. ทำให้เรียบง่ายก่อน เพิ่มความสามารถเมื่อจำเป็น

## 14. สถานะโปรเจกต์

### ยืนยันแล้ว

-   [x] รูปแบบร้านและการขายหน้าร้าน
-   [x] สินค้า 2 ขนาด ราคา 25/35 บาท
-   [x] วัตถุดิบ ท็อปปิ้ง และบรรจุภัณฑ์ 14 รายการ
-   [x] หน่วยหลัก kg / L / pack
-   [x] ไม่ทำ Online Ordering
-   [x] ใช้ Supabase เป็น Backend Platform
-   [x] ใช้ Supabase PostgreSQL เป็นฐานข้อมูล
-   [x] ใช้ Supabase Client แทน Prisma
-   [x] ใช้ Supabase Auth แทน Auth.js
-   [x] Roadmap Phase 1--4

### ยังต้องทำ

-   [ ] สร้าง Workspace และ Next.js Project ใหม่
-   [ ] ตั้งค่า Supabase Environment Variables
-   [ ] ทดสอบ Supabase Connection
-   [ ] ออกแบบและ Review SQL Schema
-   [ ] สร้าง SQL Migrations
-   [ ] ตั้งค่า RLS และ Auth
-   [ ] สร้าง Seed Data
-   [ ] สร้าง CRUD และ Dashboard
-   [ ] รับสูตรจริงและกำหนดหน่วยจริง
-   [ ] กำหนดราคาทุนและสต็อกเริ่มต้น
-   [ ] ทดสอบและ Deploy

> หมายเหตุ: การสร้าง Next.js Project ใหม่ไม่จำเป็นต้องสร้าง Supabase Project
> ใหม่ สามารถใช้ Supabase Project เดิมได้ แต่ก่อนรัน Migration
> ให้ตรวจสอบให้แน่ใจว่าเลือกฐานข้อมูลถูกโปรเจกต์ และไม่มีข้อมูลเดิมที่ต้องรักษา
