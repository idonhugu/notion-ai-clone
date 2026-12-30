/**
 * Uploads a file and returns a permanent public HTTPS URL via the server-side
 * /api/upload endpoint (keeping Supabase secret/service keys strictly server-side).
 * Falls back to a local Data URL if the upload endpoint is unavailable.
 */
export async function uploadFileToStorage(file: File): Promise<{
  url: string;
  name: string;
  size: number;
  type: string;
}> {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    if (res.ok) {
      const data = await res.json();
      if (data.url) {
        return {
          url: data.url,
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
        };
      }
    }
  } catch (err) {
    console.warn('/api/upload failed, falling back to data URL:', err);
  }

  // Fallback to Data URL
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  return {
    url: dataUrl,
    name: file.name,
    size: file.size,
    type: file.type || 'application/octet-stream',
  };
}
