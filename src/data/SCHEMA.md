# Hướng dẫn mở rộng dữ liệu (`src/data/`)

Nội dung tách hoàn toàn khỏi giao diện React:
- `cheatsheet.json`: lý thuyết, bảng Big-O, code mẫu.
- `quiz/*.json`: mỗi file là một bộ đề trắc nghiệm, **tự động được nạp**.
- `coding/problems.json` và `coding/solutions/<id>.cpp`: bài lập trình HUSTack.

Sau khi sửa dữ liệu, chạy `npm run check:data` rồi `npm run build`.

**Không đưa dữ liệu cá nhân của sinh viên (họ tên, ngày sinh, MSSV, điểm) vào repo.**

---

## 1. Thêm một bộ trắc nghiệm: `quiz/<tên>.json`

Ví dụ thêm Quiz 7: tạo `src/data/quiz/quiz-7.json`, không cần sửa code.

````json
{
  "deck": {
    "id": "quiz-7",
    "title": "Quiz 7: Sắp xếp và tìm kiếm",
    "group": "quiz",
    "order": 7,
    "sourceFile": "Data_Structures_Quiz_7_EN_MSForms.pdf"
  },
  "questions": [
    {
      "id": "q7-1",
      "deckId": "quiz-7",
      "source": "Quiz 7, câu 1",
      "chapter": 5,
      "level": "medium",
      "topic": "Quick Sort",
      "type": "code",
      "question": "What does F return?\n```\nF(n){\n    return n;\n}\n```",
      "options": [
        { "key": "A", "text": "n" },
        { "key": "B", "text": "0" }
      ],
      "correctKey": "A",
      "explanation": "Giải thích ngắn bằng tiếng Việt.",
      "steps": ["Bước 1", "Bước 2"],
      "reference": "chap5_Sorting_2026.pdf, trang 115"
    }
  ]
}
````

- `deck.group`: `quiz` (quiz của lớp), `slide` (ôn tập từ slide) hoặc `other`. `deck.order` là thứ tự hiển thị.
- `id` câu hỏi phải duy nhất và **không đổi về sau**, vì tiến độ của người học lưu theo id.
- `chapter`: 1 đến 6. Bỏ trống nếu câu nằm ngoài sáu chương (ví dụ Đồ thị); câu đó không vào phần thi thử.
- `level`: `basic`, `medium`, `advanced`. `type`: `theory`, `code`.
- `steps` (lời giải từng bước) và `reference` (vị trí trong slide) không bắt buộc.
- Khối code trong `question`: ` ``` ` cho mã giả, ` ```cpp ` cho C/C++, ` ```text ` cho ma trận hoặc dữ liệu.
- Trong mọi đoạn chữ: `` `code` ``, `10^19`, `2^{n-1}`, `x_n`, `a_{k-1}` được hiển thị thành code, số mũ, chỉ số dưới.
- `topic` phải có trong `knowledge.json`. Chủ đề mới thì thêm `{ "topic", "points": [...] }` vào đó, tab **Cần học** sẽ hiện các ý này.

### Nhập đề ngay trên web

Nút **Nhập đề (.json)** ở **Trắc nghiệm > Theo đề** nhận dạng gộp `{ "version", "decks": [...], "questions": [...] }`, mỗi phần tử giống `deck` và `questions` ở trên. Đề nhập theo cách này chỉ lưu trong trình duyệt. Các trường `code` và `codeLanguage` của dạng cũ vẫn dùng được.

### Quiz lý thuyết

`theory-quiz.json`: mỗi phần tử gồm `topicId` (id trong `cheatsheet.json`, hoặc `overview`), `chapter` (không bắt buộc) và `questions[]`: `id`, `topic`, `question`, `options` (A đến D), `correctKey`, `explanation`. Thêm mục lý thuyết mới thì phải thêm quiz. Không đổi `id` cũ.

### Mục Ôn tập

`review.json`: `topics[]` gồm `id`, `title`, `points[]`, `exercises[]`. Mỗi bài có `title`, `time` (giây trong video), `question`, `answer`, có thể thêm `steps[]` và `note`.

---

## 2. Thêm bài lập trình

1. Thêm một phần tử vào `problems` trong `coding/problems.json`: `id`, `order`, `title`, `group`, `level`, `statement`, `input`, `output`, `constraints[]`, `samples[]`, `hint`, `complexity`, `source`.
2. Tạo `coding/solutions/<id>.cpp` với lời giải C++17.

- `group` là `id` của một phần tử trong `groups`.
- `samples[]`: `{ input, output, note?, selfMade? }`. Đặt `selfMade: true` nếu test không có trong đề gốc.

---

## 3. `cheatsheet.json`

1. `dataStructures`: `id`, `name`, `englishTerm`, `category: "data-structure"`, `tagline`, `complexity`, `summary`, `keyPoints[]`, `examTips[]`, `codeTitle`, `codeCpp`.
2. `sortingAlgorithms`: như trên với `category: "sorting"`, `stable`, `inPlace`, `complexity: { best, average, worst, space }`.
3. `quickFormulas`: `id`, `title`, `englishTerm`, `items: [{ label, detail }]`.

## Viva (`viva.json`)

`topics[].questions[]`: `id` (giữ nguyên, tiến độ lưu theo id), `ask`, `points[]`, `answer`, `follow` (câu hỏi xoáy, không bắt buộc).
`choices`: 4 lựa chọn trắc nghiệm, câu đầu là đáp án đúng, web tự xáo thứ tự khi hiện.
Mỗi `point` có `text` và `keys`: khớp một cụm là đủ, `a&b` là phải có cả hai; so khớp không phân biệt dấu và chữ hoa.
`answer` phải khớp mọi `points`, `npm run check:data` sẽ kiểm tra. 
`topics[].id` và `facts[].id` nằm trong địa chỉ web nên giữ nguyên.
`facts[].cards[]` là số liệu cần thuộc, mỗi thẻ một hình: `title`, `figure` (như dưới, thêm `covers` là chỗ bản vẽ in sẵn số, bị che khi tự nhớ), `numbers[]` (`label`, `value`, `unit?`, `at?` là thứ tự khung trong `marks`, `limit?` là giới hạn), `tip` (mẹo nhớ).
`figure` (bắt buộc): `{sheet, view, marks, hideMarks?}` là vùng cắt và khung chỉ chi tiết, tọa độ theo `SHEETS` trong `VivaFigure.tsx`; hoặc `{sketch}`. Dùng `hideMarks` khi khung làm lộ đáp án.
`data` hiện sau khi trả lời: `figure`, `sketch` (`chain`, `key`, `cycle`, `fit`), `bars` (giá trị so với giới hạn), `rows`.

## Bài học đồ án (`viva-lessons.json`)

`chapters[].lessons[]`: `id` (giữ nguyên, bài đã học lưu theo id), `title`, `question` (câu hỏi dẫn vào bài), `tryIt` (việc cần làm với hình), `takeaways[]`, `calc[]` (`say`, `math`, `result`, hiện từng bước), `source` (mục trong thuyết minh), `checks[]` (id câu hỏi trong `viva.json`).
Hình là một trong hai: `sim` (tên trong `src/components/viva/sims/index.tsx`) hoặc `figure` như trong `viva.json`; với `figure`, `takeaways` đi theo đúng thứ tự khung A, B, C trong `marks`.
