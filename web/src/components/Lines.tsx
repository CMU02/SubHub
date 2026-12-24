// \n으로 나눈 문구를 그림. "wide"면 넓은 화면에서만 줄을 나누고 좁은 화면에서는 이어 붙임
import { Fragment } from "react";
import type { Locale } from "@/content/locales";

export default function Lines({
  text,
  locale,
  only,
}: {
  text: string;
  locale: Locale;
  only?: "wide";
}) {
  // 일본어는 띄어쓰기를 하지 않음
  const space = locale === "ja" ? "" : " ";
  let offset = 0;
  return text.split("\n").map((line) => {
    const key = offset;
    offset += line.length + 1;
    return (
      <Fragment key={key}>
        {key > 0 && (
          <>
            {space}
            <br className={only === "wide" ? "max-xl:hidden" : undefined} />
          </>
        )}
        {line}
      </Fragment>
    );
  });
}
