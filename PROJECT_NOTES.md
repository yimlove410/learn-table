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
- ไฟล์ที่กันไม่ให้ขึ้น GitHub: `.DS_Store`, `.env`, `.env.local`, `node_modules/`, `dist/`, `tsconfig.tsbuildinfo`, `github.md`, `firebase.md`
- **ข้อตกลงสำคัญ**: ห้ามเก็บ Password, Token (`ghp_...`), API Key หรือไฟล์ Config ที่มีคีย์ไว้ในไฟล์ที่จะ commit ขึ้น GitHub (ค่า Firebase เก็บใน `.env` ในเครื่องเท่านั้น)

## 4. กฎการทำงาน (Workflow Rule)
- **ทุกครั้งที่มีการแก้ไขโค้ด** ต้องตรวจสอบ `npm run build` ให้ผ่าน แล้ว `git commit` และ `git push origin main` ส่งโค้ดล่าสุดขึ้น GitHub ทุกครั้ง (ใช้ชื่อผู้ Commit: `learn-table`)

## 5. สถานะล่าสุด
- พัฒนา Web App (`React + Vite + Tailwind CSS + Firebase + CSP Scheduler`) และ Push ขึ้น GitHub (`main`) เรียบร้อยแล้ว

