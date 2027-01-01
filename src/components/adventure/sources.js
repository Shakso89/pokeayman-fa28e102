// Freeze class questions per assignment. The server removes answer keys for delivery.
export function classSources(lists, decks, quizzes) {
  const groups = [[], [], []];
  function add(type, label, rows) {
    for (let i = 0; i < rows.length; i += 3)
      groups[type].push({
        title: label + (rows.length > 3 ? " · " + (1 + i / 3) : ""),
        questions: rows.slice(i, i + 3),
      });
  }
  function question(row) {
    const answer = String(row.quiz_answer ?? "").trim();
    const options = Array.isArray(row.quiz_options)
      ? row.quiz_options
      : String(row.quiz_options || "").split(",");
    const choices = [
      ...new Set([answer, ...options.map((x) => String(x).trim())].filter(Boolean)),
    ].slice(0, 3);
    if (!answer || !row.quiz_question || choices.length < 2) return null;
    return ["", row.quiz_question, choices, ""];
  }
  for (const list of lists) {
    const words = [
      ...new Map(
        (list.words || [])
          .filter((w) => w.vocab_word?.trim())
          .map((w) => [w.vocab_word.trim().toLowerCase(), w]),
      ).values(),
    ];
    if (!words.length) continue;
    groups[0].push({
      title: list.vocab_list_name || "Vocabulary",
      questions: words.map((w, i) => {
        const word = w.vocab_word.trim();
        const media =
          w.vocab_image && w.vocab_media_type !== "video" && !w.vocab_image.startsWith("data:")
            ? w.vocab_image
            : null;
        const opts = Array.from({ length: Math.min(3, words.length) }, (_, k) =>
          words[(i + k) % words.length].vocab_word.trim(),
        );
        if (opts.length === 1) opts.push(word + "s");
        return [
          "",
          media
            ? "What is it?"
            : "Complete: " + word.replace(/[^ ]/gu, (c, j) => (j % 2 ? c : "_")),
          opts,
          "",
          media,
        ];
      }),
    });
  }
  for (const deck of decks)
    add(
      1,
      deck.title || deck.grammar_deck_name || deck.name || "Grammar",
      [
        ...(Array.isArray(deck.rules) ? deck.rules : []),
        ...(deck.studio_lesson?.items || [])
          .filter((item) => Array.isArray(item.choices))
          .map((item) => ({
            quiz_question: item.prompt,
            quiz_options: item.choices,
            quiz_answer: item.choices[item.answer],
          })),
      ]
        .map(question)
        .filter(Boolean),
    );
  add(2, "Class questions", quizzes.map(question).filter(Boolean));
  return groups;
}
