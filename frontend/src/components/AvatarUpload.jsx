import { useRef } from 'react';
import { Upload, X } from 'lucide-react';

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export default function AvatarUpload({ value, name, onChange, onError }) {
  const inputRef = useRef(null);

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onError?.('Please choose an image file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      onError?.('Image is too large (max 2 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(name, reader.result);
    reader.onerror = () => onError?.('Failed to read the image.');
    reader.readAsDataURL(file);
  }

  function clear() {
    onChange(name, '');
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className="avatar-upload">
      <div className="avatar-upload-preview">
        {value ? <img src={value} alt="Avatar preview" /> : <span>No image</span>}
      </div>
      <div className="avatar-upload-controls">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFile}
          hidden
        />
        <button type="button" className="btn btn-secondary" onClick={() => inputRef.current?.click()}>
          <Upload size={16} /> {value ? 'Change Image' : 'Upload Image'}
        </button>
        {value && (
          <button type="button" className="btn btn-danger" onClick={clear}>
            <X size={16} /> Remove
          </button>
        )}
      </div>
    </div>
  );
}
