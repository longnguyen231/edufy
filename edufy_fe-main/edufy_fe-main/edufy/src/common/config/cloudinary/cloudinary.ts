import { v2 as cloudinary } from "cloudinary";

const fromEnv = (value?: string, name?: string) => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed && name) {
    throw new Error(`${name} is set but empty after trimming.`);
  }
  return trimmed;
};

const cloudinaryUrl = process.env.CLOUDINARY_URL;

if (cloudinaryUrl) {
  cloudinary.config(cloudinaryUrl);
} else {
  const cloudName = fromEnv(process.env.CLOUDINARY_CLOUD_NAME, "CLOUDINARY_CLOUD_NAME");
  const apiKey = fromEnv(process.env.CLOUDINARY_API_KEY, "CLOUDINARY_API_KEY");
  const apiSecret = fromEnv(process.env.CLOUDINARY_API_SECRET, "CLOUDINARY_API_SECRET");

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary configuration is incomplete. Please set CLOUDINARY_URL or individual CLOUDINARY_* variables."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export default cloudinary;
