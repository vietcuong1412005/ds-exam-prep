# CLAUDE.md — DSA Exam Prep

Web app ôn thi môn **Cấu trúc dữ liệu & Giải thuật (Data Structures & Algorithms)** chạy hoàn toàn phía client (không cần backend, lưu tiến độ và lịch sử câu làm sai bằng `localStorage`).

## Tech Stack & Commands
- **Framework**: React 19 + Vite 6 + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react`
- **Dev server**: `npm run dev` (mặc định `http://localhost:5173/`)
- **Typecheck & Build**: `npm run build` (`tsc -b && vite build`) — **luôn chạy lệnh này sau khi sửa code để đảm bảo 0 lỗi TypeScript/Vite.**

## Quy tắc kiến trúc quan trọng
1. **Tách biệt hoàn toàn dữ liệu khỏi UI**:
   - Toàn bộ lý thuyết Big-O, nguyên lý, công thức và code mẫu C/C++ nằm ở `src/data/cheatsheet.json`.
   - Toàn bộ bộ đề & 130 câu hỏi trắc nghiệm (110 câu trích từ thư mục `docs/` + 20 câu mở rộng) nằm ở `src/data/quiz.json`.
   - Schema chi tiết xem tại `src/data/SCHEMA.md` và TypeScript interfaces tại `src/types/dsa.ts`.
   - Không hardcode nội dung lý thuyết hay câu hỏi vào trong component React.
2. **Dark/Light Mode**:
   - Dùng Tailwind v4 class-based dark mode (`@custom-variant dark (&:where(.dark, .dark *));` trong `src/index.css`) quản lý bởi `src/hooks/useTheme.ts`. Khi thêm UI mới, luôn bổ sung class `dark:*` tương ứng.
3. **Lưu trạng thái `localStorage`**:
   - Dùng hook `src/hooks/useLocalStorage.ts`. Các key hiện dùng: `dsa-prep-theme`, `dsa-prep-mastered-topics`, `dsa-prep-quiz-progress`, `dsa-prep-custom-quiz`.

## Cấu trúc mã nguồn chính
- `src/App.tsx`: Gộp dữ liệu JSON mặc định với custom JSON import, quản lý 3 tab chính (`cheatsheet`, `quiz`, `visualizer`).
- `src/components/cheatsheet/`: Bảng tổng hợp Big-O (`CheatSheetTab.tsx`, `ComplexityBadge.tsx`) và thẻ chi tiết kèm nút đánh dấu đã thuộc.
- `src/components/quiz/`: Luyện đề (`QuizTab.tsx`, `QuizCard.tsx`) và sub-tab **Ôn lại các câu làm sai** (`WrongAnswersTab.tsx`).
- `src/components/visualizer/`:
  - `BstVisualizer.tsx` + `src/utils/bstEngine.ts`: Mô phỏng từng bước Insert, Delete (đủ 3 trường hợp gồm In-order Successor), duyệt Pre-order / In-order / Post-order bằng snapshot timeline.
  - `GraphVisualizer.tsx` + `src/utils/graphEngine.ts`: Mô phỏng BFS (Queue) & DFS (Stack) theo từng bước.
  - `StepControls.tsx`: Điều khiển Prev Step / Next Step / Play-Pause / Reset / thanh tua bước.
- `docs/`: Tài liệu gốc (5 file PDF Quiz + 6 ảnh chụp đề 50 câu) — giữ nguyên để đối chiếu.
