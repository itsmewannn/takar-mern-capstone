import React, { useState, useEffect } from 'react';
import { User as UserIcon } from 'lucide-react';

export const getInitials = (rawName = '') => {
  const cleaned = String(rawName || '')
    .replace(/^(dr\.?|prof\.?|ir\.?|h\.?|hj\.?)\s+/gi, '')
    .trim();
  if (!cleaned) return '';

  const parts = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);

  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

/**
 * Mengubah & mengompres file gambar di sisi klien menggunakan <canvas>
 * menjadi string Base64 JPEG ringan (maks 300x300px, quality 0.8).
 */
export const compressImageToBase64 = (file, maxDimension = 300, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Pilih file gambar yang valid (JPG, PNG, atau WEBP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'));
      img.onload = () => {
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;

        // Center-crop persegi agar tampilan lingkaran avatar selalu proporsional & tajam
        const side = Math.min(srcW, srcH);
        const sx = Math.floor((srcW - side) / 2);
        const sy = Math.floor((srcH - side) / 2);
        const targetSize = Math.min(maxDimension, side);

        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan kanvas gambar.'));
          return;
        }

        // Latar putih untuk mencegah area transparan PNG berubah menjadi hitam di JPEG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetSize, targetSize);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.src = event.target.result;
    };

    reader.readAsDataURL(file);
  });
};

export default function UserAvatar({
  user,
  src,
  name,
  size = 40,
  border = '2px solid #DCFCE7',
  style = {},
}) {
  const resolvedSrc = src !== undefined ? src : user?.avatar || '';
  const resolvedName = name !== undefined ? name : user?.name || '';
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [resolvedSrc]);

  const initials = getInitials(resolvedName);
  const fontSize = Math.max(11, Math.round(size * 0.37));

  if (resolvedSrc && !imgError) {
    return (
      <img
        src={resolvedSrc}
        alt={resolvedName || 'Foto Profil'}
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          border,
          background: '#F1F5F9',
          display: 'inline-block',
          ...style,
        }}
      />
    );
  }

  return (
    <span
      aria-label={resolvedName || 'Avatar Pengguna'}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #166534 0%, #059669 100%)',
        color: '#FFFFFF',
        fontWeight: 800,
        fontSize,
        letterSpacing: '-0.02em',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border,
        userSelect: 'none',
        ...style,
      }}
    >
      {initials ? initials : <UserIcon size={Math.round(size * 0.48)} />}
    </span>
  );
}
