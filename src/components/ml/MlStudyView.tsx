import { useEffect, useRef } from 'react';
import type { Theme } from '../../hooks/useTheme';

interface MlStudyViewProps {
  theme: Theme;
  onThemeSyncFromChild: (theme: Theme) => void;
}

export function MlStudyView({ theme, onThemeSyncFromChild }: MlStudyViewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const postThemeToIframe = (nextTheme: Theme) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: 'STUDY_HUB_THEME', theme: nextTheme }, window.location.origin);
  };

  useEffect(() => {
    postThemeToIframe(theme);
  }, [theme]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data && event.data.type === 'ML_HUB_THEME_CHANGED') {
        const nextTheme: Theme = event.data.theme === 'dark' ? 'dark' : 'light';
        onThemeSyncFromChild(nextTheme);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onThemeSyncFromChild]);

  return (
    <div className="h-[calc(100vh-61px)] w-full overflow-hidden bg-slate-50 dark:bg-slate-950">
      <iframe
        ref={iframeRef}
        src="./ml-study/index.html"
        title="ML Milk Research — Tự Học & Đánh Giá Năng Lực Machine Learning"
        onLoad={() => postThemeToIframe(theme)}
        className="h-full w-full border-0"
      />
    </div>
  );
}
