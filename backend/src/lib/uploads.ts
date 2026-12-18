import { randomUUID } from "node:crypto";
import { S3Client } from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { z } from "zod";

const s3 = new S3Client({});
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export const Upload = z.object({ contentType: z.enum(["image/jpeg", "image/png", "image/webp"], "Only JPEG, PNG or WebP photos") });

export const createUpload = async ({ contentType }: z.infer<typeof Upload>) => {
  const key = `reports/${randomUUID()}.${EXT[contentType]}`;
  const post = await createPresignedPost(s3, {
    Bucket: process.env.PHOTOS_BUCKET!,
    Key: key,
    Conditions: [["content-length-range", 1, 8 * 1024 * 1024], ["eq", "$Content-Type", contentType]],
    Fields: { "Content-Type": contentType },
    Expires: 300,
  });
  return { key, ...post };
};
