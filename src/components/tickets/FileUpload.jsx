import React, { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Upload, X, FileText, Image as ImageIcon, FileSpreadsheet, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';

const FILE_ICONS = {
  image: ImageIcon,
  pdf: FileText,
  spreadsheet: FileSpreadsheet,
  geo: MapPin,
  default: FileText,
};

function getFileCategory(name) {
  const ext = name.split('.').pop().toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'image';
  if (ext === 'pdf') return 'pdf';
  if (['xlsx', 'xls', 'csv'].includes(ext)) return 'spreadsheet';
  if (['geojson', 'kml', 'shp', 'gpkg'].includes(ext)) return 'geo';
  return 'default';
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' o';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko';
  return (bytes / (1024 * 1024)).toFixed(1) + ' Mo';
}

export default function FileUpload({ files = [], onChange, maxSize = 20 * 1024 * 1024 }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = async (fileList) => {
    setUploading(true);
    const newFiles = [...files];
    for (const file of fileList) {
      if (file.size > maxSize) {
        alert(`${file.name} dépasse la taille maximale de 20 Mo`);
        continue;
      }
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      newFiles.push({
        name: file.name,
        url: file_url,
        size: file.size,
        type: file.type,
        uploaded_at: new Date().toISOString(),
      });
    }
    onChange(newFiles);
    setUploading(false);
  };

  const removeFile = (index) => {
    onChange(files.filter((_, i) => i !== index));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div className="space-y-3">
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
          dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">
          {uploading ? 'Upload en cours...' : 'Glissez-déposez ou cliquez pour ajouter des fichiers'}
        </p>
        <p className="text-xs text-muted-foreground/60 mt-1">Max. 20 Mo par fichier</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(Array.from(e.target.files))}
        />
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, i) => {
            const category = getFileCategory(file.name);
            const Icon = FILE_ICONS[category];
            const isImage = category === 'image';

            return (
              <div key={i} className="flex items-center gap-3 p-2.5 bg-muted/50 rounded-lg">
                {isImage && file.url ? (
                  <img src={file.url} alt={file.name} className="w-10 h-10 rounded object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                    <Icon className="w-5 h-5 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeFile(i)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}