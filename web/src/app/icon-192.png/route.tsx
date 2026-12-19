import { art } from "@/lib/icon-art";

export const dynamic = "force-static";

export function GET() {
  return art({ width: 192, height: 192 });
}
