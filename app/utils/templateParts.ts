// 번역 문장 안의 {{값}} 자리를 따로 꾸밀 수 있도록 조각으로 나눔
// 예: "연간 {{amount}} · 다음 결제까지 {{days}}" → [연간 ][₩980,160][ · 다음 결제까지 ][2일]
export interface TemplatePart {
  text: string;
  /** 값 자리였으면 그 이름 */
  param?: string;
}

export const templateParts = (template: string, params: Record<string, string>): TemplatePart[] =>
  template
    .split(/(\{\{\w+\}\})/)
    .filter((piece) => piece !== "")
    .map((piece) => {
      const name = /^\{\{(\w+)\}\}$/.exec(piece)?.[1];
      return name != null && name in params ? { text: params[name], param: name } : { text: piece };
    });
