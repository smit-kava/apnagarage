import { useRef, useState } from 'react';
import { DeleteOutline, PhotoCamera } from '@mui/icons-material';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { useLanguage } from '../../i18n/LanguageProvider';

const MAX_IMAGE_WIDTH = 720;

async function compressImageToDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image file'));
    image.src = dataUrl;
  });

  const scale = img.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / img.width : 1;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

export function BikeImagePicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (nextValue: string | null) => void;
}) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState(false);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(false);

    try {
      const compressed = await compressImageToDataUrl(file);
      onChange(compressed);
    } catch {
      setError(true);
    }
  };

  return (
    <Stack spacing={1.25}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={handleFileChange}
      />

      <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
        <Button
          type="button"
          variant="outlined"
          startIcon={<PhotoCamera />}
          onClick={() => inputRef.current?.click()}
        >
          {t('addBikePhoto')}
        </Button>

        {value && (
          <Button
            type="button"
            variant="outlined"
            color="error"
            startIcon={<DeleteOutline />}
            onClick={() => onChange(null)}
          >
            {t('removePhoto')}
          </Button>
        )}
      </Stack>

      <Typography variant="caption" color="text.secondary">
        {t('bikePhotoHint')}
      </Typography>

      {error && <Alert severity="error">{t('error')}</Alert>}

      {value && (
        <Box
          component="img"
          src={value}
          alt={t('bikePhoto')}
          sx={{
            width: '100%',
            maxWidth: 260,
            maxHeight: 190,
            objectFit: 'cover',
            borderRadius: 2,
            border: 1,
            borderColor: 'divider',
          }}
        />
      )}
    </Stack>
  );
}
