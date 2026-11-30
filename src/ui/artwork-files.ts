export type ArtworkFileRole = 'background' | 'cutout' | 'mask';
export type ArtworkIssueCode = 'ratio' | 'unreadable' | 'empty' | 'background-alpha' | 'cutout-alpha' | 'mask-opacity' | 'opaque-grayscale-mask';
export type ArtworkIssue = { code: ArtworkIssueCode; message: string; canConvert?: boolean };

export function inspectArtwork(image: HTMLImageElement) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const sample = document.createElement('canvas');
  sample.width = 160;
  sample.height = Math.max(1, Math.min(224, Math.round(160 * height / width)));
  const context = sample.getContext('2d', { willReadFrequently: true });
  if (!context) return { width, height, pixels: null };
  try {
    context.drawImage(image, 0, 0, sample.width, sample.height);
    const rgba = context.getImageData(0, 0, sample.width, sample.height).data;
    let alpha = false;
    let empty = true;
    let grayscale = true;
    let darkest = 255;
    let lightest = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      const red = rgba[i]!, green = rgba[i + 1]!, blue = rgba[i + 2]!;
      const opacity = rgba[i + 3]!;
      alpha ||= opacity < 255;
      empty &&= opacity === 0;
      grayscale &&= Math.max(red, green, blue) - Math.min(red, green, blue) <= 4;
      darkest = Math.min(darkest, red);
      lightest = Math.max(lightest, red);
    }
    return { width, height, pixels: { alpha, empty, grayscaleWithContrast: grayscale && lightest - darkest >= 12 } };
  } catch {
    return { width, height, pixels: null };
  }
}

export function checkArtwork(image: HTMLImageElement, role: ArtworkFileRole): ArtworkIssue | null {
  const { width, height, pixels } = inspectArtwork(image);
  if (width * 7 !== height * 5) return {
    code: 'ratio',
    message: `This file is ${width} × ${height}. Export it on a 5:7 canvas, such as 1000 × 1400, to keep the planes aligned.`,
  };
  if (!pixels) return { code: 'unreadable', message: 'The browser could not check transparency. Re-export as PNG and try again.' };
  if (pixels.empty) return { code: 'empty', message: 'The file is entirely transparent. Export the visible shape and try again.' };
  if (role === 'background' && pixels.alpha) return { code: 'background-alpha', message: 'Fill the transparent areas of the background so it covers the full scene.' };
  if (role === 'cutout' && !pixels.alpha) return { code: 'cutout-alpha', message: 'Remove the background and export the cutout with transparency, so the planes behind it stay visible.' };
  if (role === 'mask' && !pixels.alpha) return pixels.grayscaleWithContrast
    ? { code: 'opaque-grayscale-mask', message: 'This is an opaque grayscale image. Convert its brightness to transparency first. White reveals the effect and black hides it.', canConvert: true }
    : { code: 'mask-opacity', message: 'This mask is opaque. Export white over the target and transparent pixels everywhere else.' };
  return null;
}

export async function loadSelectedArtwork(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => { throw new Error('This file could not be read. Choose a valid PNG, JPEG, or WebP.'); });
  return image;
}

export async function convertGrayscaleMask(image: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The browser could not convert this mask.');
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const rgba = pixels.data;
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i + 3] = Math.round(rgba[i]! * .2126 + rgba[i + 1]! * .7152 + rgba[i + 2]! * .0722);
    rgba[i] = rgba[i + 1] = rgba[i + 2] = 255;
  }
  context.putImageData(pixels, 0, 0);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('The browser could not prepare the PNG mask.')), 'image/png',
  ));
}
