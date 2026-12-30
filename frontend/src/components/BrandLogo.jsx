import { useEffect, useRef, useState } from "react";
import { IconPredictions } from "./Icons";

// Remember URLs that already failed so we never repeatedly attempt to load them
const failedLogoUrls = new Set();

export default function BrandLogo({
  src = "/sports-odds-logo.svg",
  alt = "AI Pulse — Sports Odds Intelligence Platform Logo",
  size = 42,
  showWordmark = true,
  subtitle = "See the game through intelligence",
}) {
  const initialFailed = !src || failedLogoUrls.has(src);
  const [status, setStatus] = useState(initialFailed ? "error" : "loading");
  const imgRef = useRef(null);

  useEffect(() => {
    if (!src || failedLogoUrls.has(src)) {
      setStatus("error");
      return;
    }

    setStatus("loading");
    // Handle case where browser resolved cached image before onLoad fired
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete) {
      if (imgEl.naturalWidth > 0) {
        setStatus("loaded");
      } else {
        failedLogoUrls.add(src);
        setStatus("error");
      }
    }
  }, [src]);

  function handleLoad() {
    setStatus("loaded");
  }

  function handleError() {
    if (src) {
      failedLogoUrls.add(src);
    }
    setStatus("error");
  }

  if (status === "error") {
    return (
      <div className="brand-logo-wrap" aria-label="SPORTS ODDS fallback logo">
        <div
          className="brand-fallback-badge"
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <IconPredictions />
        </div>
        <div className="brand-text-col">
          <div className="brand-fallback-title">SPORTS ODDS</div>
          {showWordmark && subtitle && (
            <div className="brand-subtitle">{subtitle}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="brand-logo-wrap">
      <div
        className="brand-logo-frame"
        style={{ width: size, height: size }}
      >
        {status === "loading" && (
          <div
            className="brand-logo-placeholder"
            aria-label="Loading brand logo"
          />
        )}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          width={size}
          height={size}
          onLoad={handleLoad}
          onError={handleError}
          className={`brand-logo-img ${
            status === "loaded" ? "is-loaded" : "is-loading"
          }`}
        />
      </div>

      {showWordmark && (
        <div className="brand-text-col">
          <div className="brand-title">AI Pulse</div>
          {subtitle && <div className="brand-subtitle">{subtitle}</div>}
        </div>
      )}
    </div>
  );
}
