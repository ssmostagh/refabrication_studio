export interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  base64: string;
  mimeType?: string;
  width?: number;
  height?: number;
}

export interface Swatch {
  id: string;
  name: string;
  category: string;
  fiber_content: string;
  percentage: string;
  color_hex: string;
  associated_file?: string;
  desc: string;
  status?: string;
}
