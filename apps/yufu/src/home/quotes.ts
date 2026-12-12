export type QuoteSize = "four" | "short" | "medium";

export interface Quote {
  readonly text: string;
  readonly size: QuoteSize;
}

export const QUOTES = [
  { text: "為せば成る", size: "short" },
  { text: "積小為大", size: "four" },
  { text: "千日の稽古を\n鍛とし", size: "short" },
  { text: "初心忘るべからず", size: "medium" },
  { text: "石の上にも\n三年", size: "short" },
  { text: "継続は力なり", size: "short" },
  { text: "七転び八起き", size: "short" },
  { text: "塵も積もれば\n山となる", size: "short" },
  { text: "急がば回れ", size: "short" },
  { text: "雨ニモマケズ", size: "short" },
  { text: "商いは牛の涎", size: "short" },
  { text: "好きこそ物の\n上手なれ", size: "short" },
  { text: "恋は盲目", size: "four" },
  { text: "恋に上下の\n隔てなし", size: "short" },
  { text: "恋は思案の外", size: "short" },
  { text: "恋の山には\n孔子の教えもなし", size: "medium" },
  { text: "君死にたまふ\nことなかれ", size: "short" },
  { text: "会うは別れの\n始め", size: "short" },
  { text: "一期一会", size: "four" },
  { text: "諸行無常", size: "four" },
  { text: "花の色は\n移りにけりな", size: "short" },
  { text: "散る桜\n残る桜も散る桜", size: "medium" },
  { text: "さよならだけが\n人生だ", size: "medium" },
  { text: "汚れつちまつた\n悲しみに", size: "medium" },
] as const satisfies ReadonlyArray<Quote>;
