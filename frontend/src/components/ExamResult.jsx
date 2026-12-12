// Hien ket qua 1 luot thi: diem, dat/truot, chi tiet tung cau (dung/sai,
// dap an da chon, dap an dung, giai thich). Dung chung cho trang lam bai
// (sau khi nop) va trang xem lai lich su. Diem LUON lay tu backend, khong
// tu tinh o frontend.
export default function ExamResult({ result }) {
  if (!result) return null
  const score = result.score
  const passed = result.passed ?? (result.score >= (result.pass_score ?? 60))
  const total = result.total ?? result.results?.length ?? 0
  const correct = result.correct ?? result.results?.filter((r) => r.is_correct).length ?? 0
  const results = result.results || []

  return (
    <div>
      <div
        className={`rounded-2xl p-6 text-center ${
          passed ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
        }`}
      >
        <p className="text-5xl font-bold text-gray-900 dark:text-gray-50">{score}</p>
        <p className="text-gray-600 dark:text-gray-300 mt-1">
          Đúng {correct} / {total} câu · Điểm đạt: {result.pass_score ?? 60}
        </p>
        <p className={`mt-2 text-lg font-bold ${passed ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
          {passed ? '🎉 Đạt — chúc mừng bạn!' : '😢 Chưa đạt — ôn lại rồi thi lại nhé!'}
        </p>
        {result.exam_title && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{result.exam_title}</p>}
        {result.submitted_at && (
          <p className="text-sm text-gray-500 dark:text-gray-400">Nộp lúc: {new Date(result.submitted_at).toLocaleString('vi-VN')}</p>
        )}
      </div>

      <h2 className="text-lg font-bold text-gray-900 dark:text-gray-50 mt-6 mb-3">Chi tiết từng câu</h2>
      <div className="space-y-3">
        {results.map((r, i) => (
          <article
            key={r.id || r.question_id}
            className={`bg-white dark:bg-gray-900 border rounded-2xl p-4 ${
              r.is_correct ? 'border-green-200 dark:border-green-800' : 'border-red-200 dark:border-red-800'
            }`}
          >
            <p className="font-bold text-gray-900 dark:text-gray-50">
              Câu {i + 1}. {r.question_text}
              <span className={`ml-2 text-sm ${r.is_correct ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                {r.is_correct ? '✓ Đúng' : '✗ Sai'}
              </span>
            </p>
            <div className="mt-2 text-sm space-y-1">
              {r.options?.map((o) => {
                const isSelected = o.id === r.selected_option_id
                const isAnswer = o.id === r.correct_option_id
                return (
                  <p
                    key={o.id}
                    className={`px-3 py-1.5 rounded-lg ${
                      isAnswer
                        ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 font-medium'
                        : isSelected
                          ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200'
                    }`}
                  >
                    {o.option_text}
                    {isAnswer && ' ✓ Đáp án đúng'}
                    {isSelected && !isAnswer && ' — Bạn đã chọn'}
                    {isSelected && isAnswer && ' — Bạn đã chọn'}
                  </p>
                )
              })}
              {!r.selected_option_id && (
                <p className="text-gray-500 dark:text-gray-400 italic">Bạn chưa trả lời câu này.</p>
              )}
              {r.explanation && (
                <p className="text-gray-600 dark:text-gray-300 bg-amber-50 dark:bg-amber-950 rounded-lg px-3 py-2">
                  <b>Giải thích:</b> {r.explanation}
                </p>
              )}
            </div>
          </article>
        ))}
        {results.length === 0 && <p className="text-gray-500 dark:text-gray-400">Không có chi tiết câu hỏi.</p>}
      </div>
    </div>
  )
}
