# Quick POS design

## Intent

ปรับหน้า POS เดิมให้ผู้ขายทำรายการขายหน้าร้านได้ในหน้าเดียวและแตะน้อยลง: เลือกแก้ว, เลือกท็อปปิ้งตามจำนวน, เลือกวิธีชำระเงิน แล้วส่งรายการครั้งเดียว

## Goals

- ใช้ `/pos` และ `record_sale_with_cost` เดิม ไม่สร้างระบบขายแยก
- แสดงสินค้า, ท็อปปิ้ง, รายการขาย และการชำระเงินในหน้าเดียวแบบ mobile-first
- เก็บ topping selections ต่อรายการจริง และให้ RPC เดิมเป็นผู้ตรวจสอบ/คำนวณต้นทุน/ตัดสต็อกแบบ atomic
- กันการแตะชำระเงินซ้ำด้วย client token และสถานะ pending
- เพิ่ม Favorite Sets ที่บันทึกในฐานข้อมูลและแก้ไขได้จากหน้า POS

## Non-goals

- ไม่เปลี่ยนสูตรสินค้า, ราคาสินค้า, วิธีคำนวณต้นทุน หรือโครงสร้างรายรับเดิม
- ไม่สร้างตาราง sales, sale_items, stock movements หรือ financial transactions ซ้ำ
- ไม่เพิ่มข้อมูลลูกค้า หรือขั้นตอนยืนยันด้วย modal

## Approach

ใช้ UI เดิมและ server action/RPC เดิมเป็นแกน แล้วเปลี่ยน picker จาก modal เป็นแถบเลือกท็อปปิ้งแบบ inline โดยมี active cup ที่กำลังจัดรายการอยู่, รวม line ที่มี signature เดียวกัน, และแสดงรายการขายแบบแก้ไข/ลบได้ในคอลัมน์เดียวกัน บันทึก Favorite Sets ด้วยตารางใหม่ขนาดเล็ก (`favorite_topping_sets` + รายการ topping ใน JSONB) เพราะเป็นข้อมูลตั้งค่าที่ไม่ควรปะปนกับ sale snapshot

## Data and failure behavior

- migration เพิ่มตาราง favorite sets พร้อม RLS เจ้าของร้านเท่านั้น
- `record_sale_with_cost` ยังคงเป็นจุดเดียวที่บันทึก sale, sale items, financial trigger, stock movements และ cost snapshot ใน transaction เดียว
- UI แสดง stock status ตามผล RPC; กรณี stock/recipe ไม่พร้อมให้ RPC rollback เมื่อเป็น validation failure หรือใช้สถานะเดิมของระบบเมื่อสูตรยังไม่พร้อม
- การกดซ้ำใช้ token เดิมและ unique constraint เดิม; client ปิดปุ่มระหว่าง pending

## Open implementation calls

- ชุดโปรดใช้ JSONB ที่อ้างอิง `inventory_item_id` และ `portions`; ตอนโหลดจะกรองเฉพาะ topping ที่ยัง active
- ใช้ชื่อ topping จาก inventory ปัจจุบัน ไม่ snapshot ชื่อในชุดโปรด
- ตั้งชุดโปรดเริ่มต้นจาก 3 ชุดตัวอย่างใน UI ได้ต่อเมื่อมีข้อมูล topping ครบ แต่ไม่ seed รายการขายหรือสต็อก
