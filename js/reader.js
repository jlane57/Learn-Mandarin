export function segmentChineseText(text) {
  if (typeof Intl.Segmenter !== "function") {
    throw new Error("Chinese text segmentation is not available in this browser.");
  }
  const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
  return [...segmenter.segment(String(text))].map(({ segment, isWordLike }) => ({
    text: segment,
    isWordLike: Boolean(isWordLike),
  }));
}
