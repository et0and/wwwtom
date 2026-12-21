import { vi } from "vitest";

vi.mock("takumi-js", () => ({
  render: () => Promise.resolve(new Uint8Array([0x89, 0x50, 0x4e, 0x47])),
}));

vi.mock("@cf-wasm/photon", () => {
  const framePixels = 240 * 135;
  const rgba = Uint8Array.from({ length: framePixels * 4 }, (_, index) =>
    index % 4 === 0 || index % 4 === 3 ? 255 : 0,
  );
  class PhotonImage {
    static new_from_byteslice(): PhotonImage {
      return new PhotonImage();
    }
    get_width(): number {
      return 240;
    }
    get_height(): number {
      return 135;
    }
    get_raw_pixels(): Uint8Array {
      return rgba;
    }
    free(): void {}
  }
  return {
    PhotonImage,
    crop: (image: PhotonImage) => image,
    resize: (image: PhotonImage) => image,
    SamplingFilter: { Nearest: 0, Triangle: 1, CatmullRom: 2, Gaussian: 3, Lanczos3: 4 },
  };
});
