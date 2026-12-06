export interface PreparedImageAttachment {
  fileName: string;
  mimeType: string;
  dataBase64: string;
  previewUrl: string;
  sizeBytes: number;
}

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_BYTES = 2 * 1024 * 1024;

export async function prepareImageFile(file: File): Promise<PreparedImageAttachment> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Formato não suportado. Selecione uma imagem PNG, JPEG ou WebP.');
  }

  if (file.size === 0 || file.size > MAX_BYTES) {
    throw new Error('A imagem deve ter no máximo 2 MB.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Não foi possível ler a imagem selecionada.'));
      }
    };
    reader.onerror = () => reject(new Error('Erro ao ler o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });

  return {
    fileName: file.name,
    mimeType: file.type,
    dataBase64: dataUrl,
    previewUrl: dataUrl,
    sizeBytes: file.size,
  };
}
