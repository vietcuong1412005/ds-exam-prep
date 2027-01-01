import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Trang chung của Study Hub, nằm ngoài các môn */
export type HubPage = 'time' | 'settings';

const HASH: Record<HubPage, string> = { time: '#thoi-gian-hoc', settings: '#cai-dat' };

function readPage(): HubPage | null {
  const { hash } = window.location;
  return hash === HASH.time ? 'time' : hash === HASH.settings ? 'settings' : null;
}

/** Trang đang mở nằm trên địa chỉ web, nên nút hoặc thao tác vuốt quay lại của trình duyệt dùng được. */
export function useHubPage() {
  const [page, setPage] = useState(readPage);
  // Chỗ đang đọc dở trong môn học, để quay lại đúng vị trí
  const scrollRef = useRef(0);
  const firstRender = useRef(true);

  useEffect(() => {
    const sync = () => setPage(readPage());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: page ? 0 : scrollRef.current, behavior: 'instant' });
  }, [page]);

  const openPage = (next: HubPage) => {
    if (next === page) return;
    if (!page) scrollRef.current = window.scrollY;
    window.history.pushState(null, '', HASH[next]);
    setPage(next);
  };

  const closePage = () => {
    if (!page) return;
    window.history.pushState(null, '', window.location.pathname + window.location.search);
    setPage(null);
  };

  return { page, openPage, closePage };
}
