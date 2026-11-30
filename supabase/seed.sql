-- Safe to rerun: inserts only missing stable keys and never updates existing rows.
insert into public.categories(name) values
  ('วัตถุดิบหลัก'), ('ท็อปปิ้ง'), ('บรรจุภัณฑ์')
on conflict (name) do nothing;

insert into public.products(sku, name, price, unit) values
  ('SY-S', 'สตรอว์เบอร์รีโยเกิร์ตแก้วเล็ก', 25.00, 'แก้ว'),
  ('SY-L', 'สตรอว์เบอร์รีโยเกิร์ตแก้วใหญ่', 35.00, 'แก้ว')
on conflict (sku) do nothing;

insert into public.inventory_items(name, category_id)
select items.name, categories.id
from (values
  ('โยเกิร์ต', 'วัตถุดิบหลัก'),
  ('ไอติมสตรอว์เบอร์รี', 'วัตถุดิบหลัก'),
  ('นมข้น', 'วัตถุดิบหลัก'),
  ('คอนเฟลก', 'ท็อปปิ้ง'),
  ('เยลลี่แดง', 'ท็อปปิ้ง'),
  ('ซีเรียล', 'ท็อปปิ้ง'),
  ('ฟรุตสลัด', 'ท็อปปิ้ง'),
  ('เกล็ดช็อกโกแลต', 'ท็อปปิ้ง'),
  ('แก้วเล็ก', 'บรรจุภัณฑ์'),
  ('แก้วใหญ่', 'บรรจุภัณฑ์'),
  ('ฝาแก้ว', 'บรรจุภัณฑ์'),
  ('ช้อน', 'บรรจุภัณฑ์'),
  ('หลอด', 'บรรจุภัณฑ์'),
  ('ถุงใส่แก้ว', 'บรรจุภัณฑ์')
) as items(name, category_name)
join public.categories categories on categories.name = items.category_name
on conflict (category_id, name) do nothing;
