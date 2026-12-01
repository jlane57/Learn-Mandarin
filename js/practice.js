import { getPinyinTones } from "./tones.js";

function shuffled(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function createToneQuiz(items, count = 10, random = Math.random) {
  const eligible = items.filter((item) => (
    /^\p{Script=Han}$/u.test(item.word)
    && getPinyinTones(item.pinyin).length === 1
  ));
  return shuffled(eligible, random).slice(0, Math.max(0, count)).map((item) => ({
    id: item.id,
    type: "tone",
    word: item.word,
    prompt: "Listen to the character and choose its tone.",
    answer: String(getPinyinTones(item.pinyin)[0]),
    choices: ["1", "2", "3", "4", "5"],
  }));
}

export function createTonePairQuiz(items, count = 10, random = Math.random) {
  const eligible = items
    .map((item) => ({ item, tones: getPinyinTones(item.pinyin) }))
    .filter(({ item, tones }) => (
      /^\p{Script=Han}{2}$/u.test(item.word) && tones.length === 2
    ));
  const pairs = [...new Set(eligible.map(({ tones }) => tones.join("-")))];
  return shuffled(eligible, random).slice(0, Math.max(0, count)).map(({ item, tones }) => {
    const answer = tones.join("-");
    const distractors = shuffled(pairs.filter((pair) => pair !== answer), random).slice(0, 3);
    return {
      id: item.id,
      type: "tone-pair",
      word: item.word,
      prompt: "Listen and choose the two-tone combination.",
      answer,
      choices: shuffled([answer, ...distractors], random),
    };
  });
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
