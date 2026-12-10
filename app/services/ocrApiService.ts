// 사진 분석 요청: 리사이즈 → FormData → 서버 OCR API(/api/ocr). 요청·응답 분류는 ocrApi.ts
import { resizeImageForOCR } from "../utils/imageUtils";
import { type OcrOutcome, requestOcr } from "./ocrApi";
import { xhrFetch } from "./xhrFetch";

/**
 * React Native FormData 파일 객체 타입
 */
interface FormDataFile {
  uri: string;
  type: string;
  name: string;
}

/**
 * 사진을 리사이즈해 OCR API(/api/ocr)로 분석함
 * @param imageUri 분석할 이미지 URI
 * @param signal 화면을 닫을 때 업로드를 끊는 신호
 */
export const analyzeImage = async (imageUri: string, signal?: AbortSignal): Promise<OcrOutcome> => {
  // 재시도를 기다리는 사이 화면을 닫았으면 사진 변환(네이티브)도 하지 않음
  if (signal?.aborted) return { kind: "error" };
  const resizedImageUri = await resizeImageForOCR(imageUri);
  const formData = new FormData();
  const fileObject: FormDataFile = { uri: resizedImageUri, type: "image/jpeg", name: "image.jpg" };
  formData.append("image", fileObject as unknown as Blob);
  // 파일 항목({ uri })은 expo/fetch가 보내지 못하므로 XMLHttpRequest로 보냄 (services/xhrFetch.ts)
  return requestOcr(formData, { fetchImpl: xhrFetch, signal });
};
