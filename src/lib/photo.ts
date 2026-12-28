/** Browser only. Shrinks a photo before it is sent: phone pictures are far bigger than is needed. */
export async function shrinkPhoto(file: File, max = 1024): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]; // drawing also drops the photo's location data
  } catch {
    throw new Error('That file is not a photo this phone can open.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
