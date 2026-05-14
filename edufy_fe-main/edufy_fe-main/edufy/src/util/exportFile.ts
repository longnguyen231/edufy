import { authenticatedApi } from "@/src/service/api";
import { toast } from "sonner";

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g;

const sanitizeFilename = (name: string) => name.replace(INVALID_FILENAME_CHARS, "_");

export const buildTimestampedName = (prefix: string) => {
  const now = new Date();
  const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate(),
  ).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(
    now.getMinutes(),
  ).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
  return `${prefix}_${ts}.xlsx`;
};

export async function exportFile(
  url: string,
  params?: Record<string, unknown> | URLSearchParams,
  filename?: string,
): Promise<void> {
  try {
    let requestUrl = url;
    let requestParams: Record<string, unknown> | undefined;

    if (params instanceof URLSearchParams) {
      const qs = params.toString();
      requestUrl = qs ? `${url}${url.includes("?") ? "&" : "?"}${qs}` : url;
    } else {
      requestParams = params ?? {};
    }

    const response = await authenticatedApi.get<Blob>(requestUrl, {
      params: requestParams,
      paramsSerializer: requestParams ? { indexes: false } : undefined,
      responseType: "blob",
    });
    const contentType = response.headers["content-type"] || "application/octet-stream";

    // handle error JSON inside blob
    if (contentType.includes("application/json")) {
      const text = await (response.data as any).text?.();
      try {
        const json = JSON.parse(text || "{}");
        throw new Error(json.message || "Xuất file thất bại");
      } catch (err) {
        throw new Error((err as Error).message || "Xuất file thất bại");
      }
    }

    const blob = new Blob([response.data], { type: contentType });
    const objectUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = sanitizeFilename(filename || "export.xlsx");
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(objectUrl);
    toast.success("Đã xuất file.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể xuất file.";
    toast.error(message);
    throw error;
  }
}
