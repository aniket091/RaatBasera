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
          background: "linear-gradient(160deg, #18223d 0%, #0a0f1f 70%)",
        }}
      >
        <div
          style={{
            width: 300 * k,
            height: 300 * k,
            borderRadius: 999,
            background: "radial-gradient(circle, #ffb27a 0%, #ff8a3d 45%, rgba(255,138,61,0) 72%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 190 * k,
          }}
        >
          🏠
        </div>
      </div>
    ),
    box,
  );
};

export default function Icon() {
  return art(size);
}
