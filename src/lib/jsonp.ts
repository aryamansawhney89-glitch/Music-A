export function jsonp<T>(url: string, callbackParam = "callback", timeoutMs = 12000): Promise<T> {
  return new Promise((resolve, reject) => {
    const name = `musica_cb_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement("script");
    const join = url.includes("?") ? "&" : "?";
    let done = false;

    const cleanup = () => {
      window.clearTimeout(timer);
      script.remove();
      try {
        delete (window as unknown as Record<string, unknown>)[name];
      } catch {
        (window as unknown as Record<string, unknown>)[name] = undefined;
      }
    };

    const timer = window.setTimeout(() => {
      if (done) return;
      done = true;
      cleanup();
      reject(new Error("timeout"));
    }, timeoutMs);

    (window as unknown as Record<string, unknown>)[name] = (data: T) => {
      if (done) return;
      done = true;
      cleanup();
      resolve(data);
    };

    script.src = `${url}${join}${callbackParam}=${name}`;
    script.onerror = () => {
      if (done) return;
      done = true;
      cleanup();
      reject(new Error("jsonp failed"));
    };
    document.head.appendChild(script);
  });
}
