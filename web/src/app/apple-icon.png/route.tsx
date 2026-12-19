import { art } from "@/lib/icon-art";

export const dynamic = "force-static";

export function GET() {
  return art({ width: 180, height: 180 });
}
