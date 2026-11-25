import { expect, test } from "bun:test";
import { templateParts } from "../templateParts";

test("값 자리를 조각으로 나눔", () => {
  expect(
    templateParts("연간 {{amount}} · 다음 결제까지 {{days}}", { amount: "₩980,160", days: "2일" }),
  ).toEqual([
    { text: "연간 " },
    { text: "₩980,160", param: "amount" },
    { text: " · 다음 결제까지 " },
    { text: "2일", param: "days" },
  ]);
});

test("값이 없는 자리는 그대로 둠", () => {
  expect(templateParts("{{a}}{{b}}", { a: "1" })).toEqual([
    { text: "1", param: "a" },
    { text: "{{b}}" },
  ]);
});
