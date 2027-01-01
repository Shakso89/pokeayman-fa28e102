// Freeze three class questions per assignment. The server removes answer keys for delivery.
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
          .filter(
            (w) =>
              w.vocab_word?.trim() &&
              w.vocab_image &&
              w.vocab_media_type !== "video" &&
              !w.vocab_image.startsWith("data:"),
          )
          .map((w) => [w.vocab_word.trim(), w.vocab_image]),
      ).entries(),
    ];
    if (words.length < 3) continue;
    add(
      0,
      list.vocab_list_name || "Vocabulary",
      words.map(([word, url], i) => [
        "",
        "What is it?",
        [word, words[(i + 1) % words.length][0], words[(i + 2) % words.length][0]],
        "",
        url,
      ]),
    );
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
