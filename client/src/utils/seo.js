import { useEffect } from 'react';

export function useDocumentMeta({ title, description }) {
  useEffect(() => {
    document.title = title ? `${title} | AAVRÉ` : 'AAVRÉ — Contemporary Indian Wardrobe';
    if (description) {
      let tag = document.querySelector('meta[name="description"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', 'description');
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', description);
    }
  }, [title, description]);
}
