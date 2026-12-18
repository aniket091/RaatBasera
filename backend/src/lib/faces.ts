import { DetectFacesCommand, RekognitionClient, type FaceDetail } from "@aws-sdk/client-rekognition";
import type { Face } from "./types";

const rekognition = new RekognitionClient({});
const PAD = 0.2;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export const toFaces = (details: FaceDetail[] = []): Face[] =>
  details
    .map((d) => d.BoundingBox)
    .filter((b) => b?.Width && b.Height)
    .map((b) => {
      const left = clamp(b!.Left! - b!.Width! * PAD);
      const top = clamp(b!.Top! - b!.Height! * PAD);
      return {
        left,
        top,
        width: clamp(b!.Left! + b!.Width! * (1 + PAD)) - left,
        height: clamp(b!.Top! + b!.Height! * (1 + PAD)) - top,
      };
    });

export const detectFaces = async (key: string) => {
  try {
    const res = await rekognition.send(new DetectFacesCommand({ Image: { S3Object: { Bucket: process.env.PHOTOS_BUCKET, Name: key } } }));
    return toFaces(res.FaceDetails);
  } catch (err) {
    console.error("detectFaces failed", err);
    return [];
  }
};
