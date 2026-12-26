/**
 * Smaller copies of a sample photo for smaller screens. A phone asks for a photo about 1,000 pixels wide
 * instead of 2,000, which is most of what makes a photo-led page slow on a phone. Only the sample photo
 * service can resize by address; any other picture is left as it is.
 */
export const srcSet = (url?: string | null): string | undefined =>
  url && /^https:\/\/images\.unsplash\.com\//.test(url) && /[?&]w=\d+/.test(url)
    ? [640, 960, 1280, 1600, 2000].map((w) => `${url.replace(/([?&]w=)\d+/, `$1${w}`)} ${w}w`).join(', ')
    : undefined
