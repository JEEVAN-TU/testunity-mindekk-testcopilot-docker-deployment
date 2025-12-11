'use client';

import { useEffect, useState } from 'react';

export function useNonce() {
  const [nonce, setNonce] = useState('');

  useEffect(() => {
    // This will be set by the middleware
    const meta = document.querySelector(
      'meta[property="csp-nonce"]'
    ) as HTMLMetaElement;
    if (meta) {
      setNonce(meta.content);
    }
  }, []);

  return nonce;
}
