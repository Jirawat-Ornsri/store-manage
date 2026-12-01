# Finance Mobile and Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** ทำให้หน้า Finance รองรับ mobile สำหรับรายรับ รายจ่าย และประวัติ พร้อมใช้ modal สำหรับเพิ่ม/แก้ไขรายการ

**Architecture:** แก้เฉพาะ `FinanceUI` โดยใช้ state ที่มีอยู่และเพิ่ม state เปิด/ปิด modal ฟอร์มยัง submit ไปยัง Server Action เดิม รายการจะแสดงเป็น table บน desktop และ card บน mobile ด้วย responsive utility classes

**Tech Stack:** Next.js 16.4.6 App Router, React 19, TypeScript, Tailwind CSS 4, Server Actions ที่มีอยู่

**Spec:** `docs/superpowers/specs/2026-12-01-finance-mobile-modal-design.md`

## Global Constraints

- ไม่เปลี่ยน schema, validation, server actions หรือ business logic
- ไม่เพิ่ม dependency
- ไม่ redesign ส่วน dashboard/chart ที่ไม่เกี่ยวข้อง
- ใช้คู่มือ Next.js 16.4.6 ใน `node_modules/next/dist/docs/` เป็นแหล่งอ้างอิง

## Review Focus

- เปิดเพิ่มจาก `income`, `expense`, `history` แล้วได้ transaction type ที่ถูกต้อง — ตรวจด้วย typecheck และทดสอบ UI flow ใน browser
- แก้ไขรายการ manual แล้ว modal แสดงค่าปัจจุบันและยังส่ง id เดิม — ตรวจด้วย code review และ UI flow
- รายการ POS ไม่มีปุ่มแก้ไข/ลบทั้ง table และ card — ตรวจด้วย UI flow
- viewport แคบไม่มี horizontal overflow จาก filters/form/list — ตรวจด้วย responsive browser view และ build
- modal ปิด/ยกเลิกแล้วไม่ทิ้งค่า editing หรือเปิดค้าง — ตรวจด้วย UI flow

### Task 1: Responsive finance controls and transaction modal

**Files:**
- Modify: `src/components/finance/finance-ui.tsx`
- Test: `npm run typecheck`, `npm run lint`, manual responsive check at `/finance`

**Interfaces:**
- Consumes: existing `transactions`, `categories`, `sales`, `view`, `editing`, and Server Actions
- Produces: modal form for create/edit and responsive finance page markup

- [ ] **Step 1: Add modal state and view-aware create action**

Add a boolean open state, an `openCreate` helper that clears `editing` and opens the modal, and update the existing edit action to open the same modal. Render an “เพิ่มรายการ” button in non-dashboard views.

- [ ] **Step 2: Move the existing transaction form into the modal**

Keep all existing field names, hidden fields, defaults, validation, and `action={saveFinancialTransaction}` unchanged. Add a compact modal shell with accessible title, close/cancel controls, responsive width, and a scrollable body for short screens.

- [ ] **Step 3: Make view navigation, date filters, category form, and search controls wrap on narrow screens**

Use responsive flex/grid classes and full-width mobile controls where needed; keep desktop spacing and visual language consistent.

- [ ] **Step 4: Add mobile transaction cards while retaining the desktop table**

Render the same filtered rows as stacked cards below the mobile breakpoint, including the same fields and manual-only actions. Hide the table on mobile and preserve the current table on desktop.

- [ ] **Step 5: Run verification**

Run `npm run typecheck`, `npm run lint`, and `npm run build`. Confirm all pass; if browser tooling is available, verify `/finance` at a narrow and desktop viewport and check modal open/cancel/edit behavior.
