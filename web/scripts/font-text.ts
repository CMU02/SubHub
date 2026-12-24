// 글꼴을 나눌 때 쓰는 글자를 JSON으로 출력함 (build-fonts.py가 실행)
import en from "../../app/locales/en.json";
import ja from "../../app/locales/ja.json";
import ko from "../../app/locales/ko.json";
import { LANDING } from "../src/content/landing";
import { LANGUAGE_NAMES, LOCALES } from "../src/content/locales";
import { SERVICES } from "../src/content/services";
import { pieceViews, receiptDate } from "../src/lib/view";

const APP = { ko, en, ja };

const text = (value: unknown): string =>
  typeof value === "object" && value !== null
    ? Object.values(value).map(text).join("")
    : String(value);

console.log(
  JSON.stringify({
    // 어느 언어의 페이지에나 나오는 글자: 언어 메뉴와 바닥글의 방침 링크
    shared: [
      ...Object.values(LANGUAGE_NAMES),
      ...LOCALES.map((l) => APP[l].settings.privacyPolicy),
    ].join(""),
    landing: Object.fromEntries(
      LOCALES.map((l) => [
        l,
        text(LANDING[l]) + text(pieceViews(l)) + receiptDate(l, SERVICES[l][0].date),
      ]),
    ),
    privacy: Object.fromEntries(LOCALES.map((l) => [l, text(APP[l].privacyPolicy)])),
  }),
);
