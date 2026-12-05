# Project Notes: `learn-table`

สรุปการตั้งค่าและข้อตกลงของโปรเจกต์จากการคุยกันไว้ (อัปเดตล่าสุด: 2026-12-05)

## 1. Git & GitHub
- **Repository**: `learn-table` (Private)
- **Branch หลัก**: `main`
- **Authentication**: บันทึก GitHub Personal Access Token ไว้ใน **macOS Keychain** (`osxkeychain`) เรียบร้อยแล้ว

## 2. Firebase
- **Project ID**: `learn-table-ec6f1`
- **Auth Domain**: `learn-table-ec6f1.firebaseapp.com`
- ดูรายละเอียด Client Config ได้ในไฟล์ `firebase.md`

## 3. ความปลอดภัย & `.gitignore`
- ไฟล์ที่กันไม่ให้ขึ้น GitHub: `.DS_Store`, `.env`, `.env.local`, `node_modules/`, `github.md`
- **ข้อตกลงสำคัญ**: ห้ามเก็บ Password, Token (`ghp_...`) หรือ Private Key ตัวจริงไว้ในไฟล์ที่จะ commit ขึ้น GitHub

## 4. สถานะล่าสุด
- เชื่อมต่อ Git และ Push initial commit (`main`) ขึ้น GitHub สำเร็จแล้ว
- พร้อมเริ่มพัฒนาโปรเจกต์ `learn-table`

