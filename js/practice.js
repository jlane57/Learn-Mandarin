function shuffled(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function createQuiz(items, count = 10, random = Math.random) {
  const eligible = items.filter((item) => item.word && item.meanings?.length);
  const selected = shuffled(eligible, random).slice(0, Math.max(0, count));

  return selected.map((item) => {
    const toChinese = random() >= 0.5;
    const answer = toChinese ? item.word : item.meanings[0];
    const distractors = eligible
      .filter((candidate) => candidate.id !== item.id)
      .map((candidate) => toChinese ? candidate.word : candidate.meanings[0])
      .filter((choice, index, choices) => choice !== answer && choices.indexOf(choice) === index);
    const choices = shuffled([answer, ...shuffled(distractors, random).slice(0, 3)], random);

    return {
      id: item.id,
      prompt: toChinese ? item.meanings[0] : item.word,
      answer,
      choices,
      direction: toChinese ? "english-to-chinese" : "chinese-to-english",
    };
  });
}
