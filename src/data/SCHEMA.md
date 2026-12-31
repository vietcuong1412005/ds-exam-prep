# Hướng dẫn mở rộng dữ liệu (`src/data/`)

Toàn bộ nội dung lý thuyết và ngân hàng câu hỏi của ứng dụng được tách biệt hoàn toàn khỏi giao diện React và lưu trong 2 file JSON:
- `src/data/cheatsheet.json`: Bảng độ phức tạp Big-O, tóm tắt nguyên lý, mẹo thi và code C/C++.
- `src/data/quiz.json`: Danh sách bộ đề (`decks`) và ngân hàng câu hỏi (`questions`).

Bạn có thể thêm slide lý thuyết hoặc đề thi mới bằng cách chỉnh sửa trực tiếp 2 file JSON này (hoặc dùng nút **Import JSON** ngay trong tab **Quiz & Ôn tập** để nạp nhanh vào trình duyệt).

---

## 1. Cấu trúc `src/data/quiz.json`

```json
{
  "version": "1.0.0",
  "decks": [
    {
      "id": "quiz-7",
      "title": "Quiz 7 — Sorting & Searching",
      "description": "Các câu hỏi về thuật toán sắp xếp và tìm kiếm",
      "sourceFile": "Data_Structures_Quiz_7.pdf"
    }
  ],
  "questions": [
    {
      "id": "q7-1",
      "deckId": "quiz-7",
      "source": "Quiz 7 - Q1",
      "topic": "Sorting",
      "type": "code",
      "question": "Nội dung câu hỏi...",
      "code": "// Tùy chọn: đoạn code C/C++ hoặc pseudocode",
      "codeLanguage": "cpp",
      "options": [
        { "key": "A", "text": "Đáp án A" },
        { "key": "B", "text": "Đáp án B" },
        { "key": "C", "text": "Đáp án C" },
        { "key": "D", "text": "Đáp án D" }
      ],
      "correctKey": "B",
      "explanation": "Giải thích chi tiết vì sao B đúng và phân tích các phương án còn lại."
    }
  ]
}
```

### Quy tắc bắt buộc
- `id` của mỗi câu hỏi phải **duy nhất**.
- `deckId` phải trùng với `id` của một phần tử trong mảng `decks`.
- `type` nhận một trong hai giá trị: `"theory"` hoặc `"code"`.
- `correctKey` phải trùng khớp với `key` của một phương án trong `options`.

---

## 2. Cấu trúc `src/data/cheatsheet.json`

Gồm 3 mảng chính:
1. `dataStructures`: mỗi phần tử có `id`, `name`, `englishTerm`, `category: "data-structure"`, `tagline`, `complexity`, `summary`, `keyPoints[]`, `examTips[]`, `codeTitle`, `codeCpp`.
2. `sortingAlgorithms`: mỗi phần tử có `id`, `name`, `englishTerm`, `category: "sorting"`, `tagline`, `stable`, `inPlace`, `complexity: { best, average, worst, space }`, `summary`, `keyPoints[]`, `examTips[]`, `codeTitle`, `codeCpp`.
3. `quickFormulas`: các thẻ công thức ôn nhanh (`id`, `title`, `englishTerm`, `items: [{ label, detail }]`).
