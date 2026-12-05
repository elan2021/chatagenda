export const maxPhotoBytes = 2 * 1024 * 1024;

export function detectPhotoType(photo) {
  if (photo.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (photo[0] === 255 && photo[1] === 216 && photo[2] === 255) return "image/jpeg";
  if (photo.toString("ascii", 0, 4) === "RIFF" && photo.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}
