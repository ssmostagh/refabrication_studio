import React, { useCallback, useState } from 'react';
import { Upload } from 'lucide-react';
import { UploadedImage } from '../types';

interface FileDropzoneProps {
  onFileUpload: (files: UploadedImage[]) => void;
  preview?: string;
  icon?: React.ReactNode;
  title: string;
  isMini?: boolean;
  multiple?: boolean;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
        const result = reader.result as string;
        if (result.includes(',')) {
            resolve(result.split(',')[1]);
        } else {
            resolve(result);
        }
    };
    reader.onerror = (error) => reject(error);
  });

export default function FileDropzone({ onFileUpload, preview, icon, title, isMini = false, multiple = false }: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = useCallback(async (fileList: FileList | null) => {
    if (fileList && fileList.length > 0) {
      const files = Array.from(fileList);

      const processedFiles = await Promise.all(files.map(async (file) => {
        if (!file.type.startsWith('image/')) {
          return null;
        }
        const base64 = await fileToBase64(file);
        const previewUrl = URL.createObjectURL(file);

        return new Promise<UploadedImage>((resolve) => {
          const img = new Image();
          img.onload = () => {
            resolve({
              id: `${file.name}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              file,
              preview: previewUrl,
              base64,
              mimeType: file.type,
              width: img.width,
              height: img.height,
            });
          };
          img.src = previewUrl;
        });
      }));

      const validFiles = processedFiles.filter((f): f is UploadedImage => f !== null);

      if (validFiles.length > 0) {
        onFileUpload(validFiles);
      } else {
        alert('Please upload valid image files.');
      }
    }
  }, [onFileUpload]);

  const handleDrop = useCallback((event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    handleFileChange(event.dataTransfer.files);
  }, [handleFileChange]);

  const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDragEnter = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  if (preview && !isMini) {
    return (
      <div className="relative w-full rounded-2xl overflow-hidden group border border-gray-200 dark:border-slate-800 shadow-sm bg-slate-50 dark:bg-slate-900/40 p-2">
        <img src={preview} alt="Preview" className="w-full h-auto max-h-[500px] object-contain mx-auto rounded-xl" />
        <label className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer">
          <span className="text-white font-bold flex items-center gap-2.5 text-xs tracking-wide">
            <Upload className="w-4 h-4 text-blue-400"/> Replace {title}
          </span>
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={(e) => handleFileChange(e.target.files)}
          />
        </label>
      </div>
    );
  }

  const baseClasses = "flex flex-col items-center justify-center w-full rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 shadow-sm overflow-hidden";
  const sizeClasses = isMini ? "h-36 py-4" : "h-64 py-8";
  const stateClasses = isDragging 
    ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20 scale-[1.01]" 
    : "border-gray-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-850 hover:border-blue-400 dark:hover:border-blue-500";

  return (
    <label
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      className={`${baseClasses} ${sizeClasses} ${stateClasses}`}
    >
      <div className="flex flex-col items-center justify-center text-center px-4 w-full h-full">
        {icon || <Upload className={`mb-3 text-blue-500 dark:text-blue-400 transition-transform group-hover:scale-110 ${isMini ? 'w-8 h-8' : 'w-12 h-12'}`} />}
        <p className={`mb-1.5 ${isMini ? 'text-xs' : 'text-sm'} text-gray-600 dark:text-gray-300 font-medium`}>
          <span className="font-bold text-blue-600 dark:text-blue-400">Click to upload</span> or drag and drop
        </p>
        <p className="text-[11px] text-gray-400 dark:text-gray-500 tracking-wide font-mono uppercase">
          {isMini ? `Upload Custom Swatch Photo` : `Drop ${title} image here`}
        </p>
      </div>
      <input
        type="file"
        className="hidden"
        accept="image/*"
        multiple={multiple}
        onChange={(e) => handleFileChange(e.target.files)}
      />
    </label>
  );
}
