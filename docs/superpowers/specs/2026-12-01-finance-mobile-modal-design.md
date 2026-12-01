# Finance Mobile and Modal Design

## Intent

ทำให้หน้า `/finance` ใช้งานบนมือถือได้จริงสำหรับรายรับ รายจ่าย และประวัติ พร้อมย้ายฟอร์มเพิ่ม/แก้ไขรายการเข้า modal เพื่อให้พื้นที่หลักของหน้าคงไว้สำหรับข้อมูลที่ต้องดูบ่อย

## Goals

- ปุ่มเพิ่มรายการเปิด modal ตามประเภทของ view ปัจจุบัน
- ใช้ modal เดียวกันสำหรับเพิ่มและแก้ไขรายการ โดยคง Server Action เดิม
- บน mobile แสดงประวัติเป็นรายการแบบ card ที่อ่านง่ายและไม่ต้องเลื่อนแนวนอน
- บน desktop คง table ที่มีข้อมูลครบและใช้พื้นที่กว้างได้ดี
- ปรับ controls, filter และ category section ให้ wrap/stack ได้โดยไม่ล้นจอ

## Non-goals / Anti-goals

- ไม่เปลี่ยน schema, validation, server actions หรือ business logic
- ไม่เพิ่ม dependency หรือทำ redesign ทั้งหน้า
- ไม่สร้าง pagination ใหม่ เพราะเป็นงานนอกขอบเขต responsive/modal

## Approaches

1. ใช้ state และฟอร์มใน `finance-ui.tsx` ต่อ โดยเพิ่ม modal แบบ native CSS/portal-free และ responsive rendering ของรายการ — เลือกแนวทางนี้เพราะ diff เล็ก ใช้ dependency เดิม และรักษา Server Action ได้ตรงที่สุด
2. แก้เฉพาะ table ให้ scroll บน mobile — ไม่พอ เพราะยังทิ้งปัญหาฟอร์มและ UX การอ่านข้อมูลบนจอแคบ
3. แยก modal/list เป็นหลาย component — ทำได้แต่เพิ่ม abstraction โดยไม่จำเป็นสำหรับขอบเขตเล็กนี้

## Design decisions

- `editing` ยังเป็น source of truth สำหรับโหมดแก้ไข; state ใหม่ใช้เฉพาะเปิด/ปิด modal
- ปุ่ม “เพิ่มรายการ” อยู่ใกล้หัวข้อของ view และเลือก transaction type ตาม `income`/`expense`; ใน `history` ใช้ค่าเริ่มต้นเป็น expense เช่นพฤติกรรมเดิม
- modal ปิดได้ด้วยปุ่มยกเลิกหรือ backdrop/ปุ่ม Escape ตามความสามารถที่ทำได้โดยไม่เพิ่ม library
- รายการจาก POS ยังแก้ไข/ลบไม่ได้เหมือนเดิม
- mobile card ต้องแสดงวันที่, ชื่อ, ประเภท, หมวดหมู่, ช่องทาง, จำนวนเงิน และ action ที่มีอยู่
