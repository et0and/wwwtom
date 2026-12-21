const CAPTURE_WIDTH = 640;

const CAPTURE_TIMEOUT_MS = 10_000;

const thumbnails = new Map<string, Promise<string | null>>();

const captureFrame = (video: HTMLVideoElement): string | null => {
  const scale = video.videoHeight / video.videoWidth;
  if (!Number.isFinite(scale) || scale <= 0) return null;
  const canvas = document.createElement("canvas");
  canvas.width = CAPTURE_WIDTH;
  canvas.height = Math.round(CAPTURE_WIDTH * scale);
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  try {
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
};

const loadFrame = (url: string): Promise<string | null> =>
  new Promise((resolve) => {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    const finish = (frame: string | null): void => {
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      resolve(frame);
    };

    const timer = setTimeout(() => finish(null), CAPTURE_TIMEOUT_MS);

    video.addEventListener("error", () => finish(null), { once: true });
    video.addEventListener(
      "loadedmetadata",
      () => {
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        video.currentTime = Math.max(Math.min(duration * 0.1, 2), 0.1);
      },
      { once: true },
    );
    video.addEventListener("seeked", () => finish(captureFrame(video)), { once: true });

    video.src = url;
  });

export const videoThumbnail = (url: string): Promise<string | null> => {
  const cached = thumbnails.get(url);
  if (cached) return cached;
  const pending = loadFrame(url).then((frame) => {
    if (frame === null) thumbnails.delete(url);
    return frame;
  });
  thumbnails.set(url, pending);
  return pending;
};
