# VSCLAB 匿名願望交換所

GitHub Pages 前端，Supabase Auth 與 PostgreSQL 後端。第一次使用需要在 Supabase 設定：

1. Authentication 開啟 anonymous sign-ins，並確認管理員 andyXXXXXX@gmail.com 為已驗證帳戶。
2. SQL Editor 貼上 schema.sql 執行一次（執行前請確認是新專案）。這個腳本建立 private schema、表與授權受限的 RPC。
3. GitHub 儲存庫 Settings → Pages，Source 選 Deploy from a branch，選 main / root。
4. 使用兩個獨立瀏覽器或無痕視窗測試填寫；管理員登入並抽籤，檢查結果、編號、不可重抽與不可編輯。確認後另建新專案或人工清除測試資料再正式使用；本版本沒有重置功能。

參加者使用匿名登入，清除瀏覽器資料、登出或更換裝置會失去結果，沒有帳戶找回功能。暱稱不會驗證身分，沒有邀請碼或防重複報名；公開網站上的任何人都能新增參加者，因此應先補上邀請控制及機器人防護，才能安全用於正式活動。Supabase 管理員與資料庫擁有者可查看資料，不保證對管理員保密。參加者僅提供注音，系統不保存完整品名，也沒有自動注音轉換。RLS/存取隔離基於私有 schema 與 security-definer 函數，必須在實際專案測試。
