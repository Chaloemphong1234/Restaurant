# Restaurant Review Dashboard (Offline)

## รหัสผ่าน
- ค่าเริ่มต้น: 1234 (แก้ได้ที่ assets/js/auth.js)

## ทำไมบางเครื่อง “ดับเบิลคลิกแล้วข้อมูลไม่ขึ้น”
- การเปิดแบบ file:// มักทำให้ `fetch()` อ่านไฟล์ CSV ไม่ได้
- เวอร์ชันนี้จะแสดงปุ่ม “เลือกไฟล์ CSV” ให้เลือก th_restos_reviews.csv แล้วกราฟ/ตัวกรองจะขึ้นทันที (ได้ผลแน่นอน)

## เปิดผ่านเซิร์ฟเวอร์ (แนะนำ)
Windows: ดับเบิลคลิก start_server_windows.bat
Mac: ดับเบิลคลิก start_server_mac.command
แล้วเปิด: http://localhost:8000/login.html

## หมายเหตุ
- เวอร์ชันนี้ “ไม่ใช้ Chart.js / PapaParse” และวาดกราฟด้วย Canvas โดยตรง เพื่อให้ทำงานได้แม้ไม่มีอินเทอร์เน็ต
