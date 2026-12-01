# Vocabulary data attribution and licenses

`vocab.json` is a normalized, combined vocabulary dataset based on
[marpalo/hsk-vocabulary-dataset](https://github.com/marpalo/hsk-vocabulary-dataset).
It includes the HSK 3.0 (2025 outline) and HSK 2.0 (2009 standard) lists. The
source dataset transcription and cross-reference layer are licensed
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The upstream
attribution is:

> Data: [chinese-typing-practice.com/data](https://chinese-typing-practice.com/data/)
> License: CC BY 4.0

The dataset was combined and normalized for this application; fields were
selected for word, pinyin, HSK level, part of speech, and English meaning.
The standards are published by the Center for Language Education and
Cooperation; HSK information is available from the
[Chinese Testing International HSK page](https://www.chinesetest.cn/HSK).

## CC-CEDICT notice

English dictionary meanings derived from
[CC-CEDICT](https://cc-cedict.org) are licensed
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Credit:

> CC-CEDICT (https://cc-cedict.org), licensed CC BY-SA 4.0.

The derived vocabulary data in `vocab.json` is made available under CC BY-SA
4.0. If you redistribute it or an adaptation, retain this notice, credit
CC-CEDICT, and share adaptations under CC BY-SA 4.0.

## Character-frequency data

`characters.json` contains the first 3,000 rank/character pairs from
[ruddfawcett/hanziDB.csv](https://github.com/ruddfawcett/hanziDB.csv), which
describes its list as based on Jun Da's Modern Chinese Character Frequency
List. The rank and simplified character values were retained; pinyin and
meanings were not inferred or copied into this file.

The source repository's `hanzi_db.csv` is provided under the MIT license
(copyright 2017 Rudd Fawcett). The source list is subject to Jun Da's separate
copyright notice: it is provided for research and teaching/learning purposes;
commercial use requires prior written permission. The underlying source texts
may carry separate copyrights. See the
[Jun Da copyright notice](https://lingua.mtsu.edu/chinese-computing/copyright.html)
and the [source repository license](https://github.com/ruddfawcett/hanziDB.csv/blob/master/LICENSE).

The source repository's MIT license notice:

> Copyright (c) 2017 Rudd Fawcett
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
