// Настройки уровня 3 «Кодовый замок». # — пропущенная буква
const LEVEL3_DATA = {
  level: {
    timeLimit: 90,
    goal: 6,
    speedBonus: [
      { threshold: 20, points: 30 },
      { threshold: 10, points: 15 },
    ],
  },
  points: {
    hit: 10,
    wrong: -5,
    wrongPenaltySec: -3,
    skip: -10,
    skipPenaltySec: -15,
  },
  words: [
    { mask: "к#р#ва", word: "корова", clue: "Даёт молоко" },
    { mask: "с#б#ка", word: "собака", clue: "Лучший друг человека" },
    { mask: "м#л#ко", word: "молоко", clue: "Белый напиток" },
    { mask: "ж#р#ф", word: "жираф", clue: "У него очень длинная шея" },
    { mask: "м#ш#на", word: "машина", clue: "Ездит по дороге" },
    { mask: "в#кз#л", word: "вокзал", clue: "Отсюда уходят поезда" },
    { mask: "л#с#нка", word: "лесенка", clue: "По ней поднимаются" },
    { mask: "п#ртф#ль", word: "портфель", clue: "Носят в школу" },
  ],
};
