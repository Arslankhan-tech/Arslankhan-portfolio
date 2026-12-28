import { useEffect, useState } from 'react';
import { portfolio } from '../data/portfolio';

/**
 * Resolves the resume link.
 *  1. If `portfolio.resumeUrl` is set, it is used as-is (external URL or local path).
 *  2. Otherwise `/resume.pdf` (public/resume.pdf) is auto-detected with a HEAD request.
 * Returns null when no resume has been added yet.
 */
export function useResumeUrl(): string | null {
  const [url, setUrl] = useState<string | null>(portfolio.resumeUrl || null);

  useEffect(() => {
    if (portfolio.resumeUrl) {
      setUrl(portfolio.resumeUrl);
      return;
    }
    let cancelled = false;
    const detect = async () => {
      try {
        const res = await fetch('/resume.pdf', { method: 'HEAD', cache: 'no-store' });
        const type = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && type.includes('pdf') && !cancelled) setUrl('/resume.pdf');
      } catch {
        /* resume not added yet */
      }
    };
    void detect();
    return () => {
      cancelled = true;
    };
  }, []);

  return url;
}
