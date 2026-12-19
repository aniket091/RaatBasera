import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export const art = (box: { width: number; height: number }) => {
  const k = box.width / 512;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#101114",
        }}
      >
        <svg width={320 * k} height={320 * k} viewBox="0 0 32 32">
          <path d="M16 4 2 16h4v12h7v-8h6v8h7V16h4z" fill="#e8833a" />
        </svg>
      </div>
    ),
    box,
  );
};

export default function Icon() {
  return art(size);
}
