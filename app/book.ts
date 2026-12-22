import chapters from "./chapters.json";
export { chapters };
export const editions = [
  {
    title: "English",
    name: "English",
    lang: "en",
    place: "London",
    country: "England",
    ink: "#132E55",
    shape: "ellipse(90% 85% at 40% 85%)",
  },
  {
    title: "Français",
    name: "French",
    lang: "fr",
    place: "Montréal",
    country: "Canada",
    ink: "#831636",
    shape: "inset(35% 42% 35% 42%)",
  },
  {
    title: "Español",
    name: "Spanish",
    lang: "es",
    place: "Mexico City",
    country: "Mexico",
    ink: "#B4301C",
    shape: "polygon(0 90%,100% 40%,100% 100%,0 100%)",
  },
  {
    title: "Deutsch",
    name: "German",
    lang: "de",
    place: "Berlin",
    country: "Germany",
    ink: "#074D44",
    shape: "circle(15% at 95% 60%)",
  },
  {
    title: "日本語",
    name: "Japanese",
    lang: "ja",
    place: "Tokyo",
    country: "Japan",
    ink: "#492340",
    shape: "polygon(80% 25%,80% 25%,50% 95%,0 90%)",
  },
];
export const src = (p: string) =>
  (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/" + p;
export const art = (type: string, id: number) =>
  src("art/" + type + id + ".webp");
export const sound = (id: number | string) => src("audio/" + id + ".mp3");
export const pad = (i: number) => String(i).padStart(2, "0");
export const reading = [
  [
    "このほんはいくらですか。",
    "ごひゃくえんです。",
    "このほんをください。",
    "ありがとうございます。",
    "ほん",
    "ごひゃくえん",
  ],
  [
    "ごちゅうもんは？",
    "ラーメンをひとつください。",
    "たまごはつけますか。",
    "はい、おねがいします。",
    "ラーメン",
    "たまご",
  ],
  [
    "ポストはどこですか。",
    "えきのまえです。",
    "このてがみをだしたいです。",
    "あのあかいポストですよ。",
    "てがみ",
    "えき",
  ],
];
export type RecordPage = {
  step: number;
  done: boolean;
  assisted: boolean;
  card?: number;
};
export type Memory = {
  edition: number;
  latest: number | null;
  place: Record<number, number>;
  pages: Record<number, RecordPage>;
  saved: string[];
  reviews: Record<string, number>;
};
export const initial: Memory = {
  edition: 0,
  latest: null,
  place: {},
  pages: {},
  saved: [],
  reviews: {},
};
export const key = "atlas.reader.v1";
export const label = [
  "Conversation",
  "Listening",
  "Recall",
  "Build a reply",
  "Grammar",
  "Comprehension",
  "Chapter complete",
];
export function nextChapters(e: number) {
  return [e * 3, e * 3 + 1, e * 3 + 2];
}
export function checkOrder(id: number, order: number[]) {
  const t = chapters[id].tiles;
  return t.length === order.length && order.every((x, i) => t[x] === t[i]);
}
