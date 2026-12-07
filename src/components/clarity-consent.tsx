"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type ConsentChoice = "granted" | "denied";
type ConsentSnapshot = ConsentChoice | "unset" | "unresolved" | "storage-error";
type ClarityApi = ((...args: [string, ...unknown[]]) => void) & {
  q?: unknown[][];
};
type ClarityWindow = Window & { clarity?: ClarityApi };

const consentStorageKey = "envi-speak-clarity-consent-v1";
const consentChangeEvent = "envi-speak:clarity-consent-change";
const projectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim() ?? "";

function getConsentSnapshot(): ConsentSnapshot {
  try {
    const saved = window.localStorage.getItem(consentStorageKey);
    return saved === "granted" || saved === "denied" ? saved : "unset";
  } catch {
    return "storage-error";
  }
}

function subscribeToConsent(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(consentChangeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(consentChangeEvent, onChange);
  };
}

export function ClarityConsent() {
  const preference = useSyncExternalStore(
    subscribeToConsent,
    getConsentSnapshot,
    () => "unresolved",
  );
  const [editing, setEditing] = useState(false);
  const [writeError, setWriteError] = useState("");
  const [scriptError, setScriptError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const choice = preference === "granted" || preference === "denied" ? preference : null;

  useEffect(() => {
    if (!projectId || process.env.NODE_ENV !== "production" || !choice) return;

    const clarityWindow = window as ClarityWindow;
    if (choice === "denied") {
      clarityWindow.clarity?.("consentv2", {
        ad_Storage: "denied",
        analytics_Storage: "denied",
      });
      clarityWindow.clarity?.("consent", false);
      return;
    }

    if (!/^[A-Za-z0-9_-]+$/.test(projectId)) {
      return;
    }

    if (!clarityWindow.clarity) {
      const queue: ClarityApi = (...args) => {
        queue.q = queue.q ?? [];
        queue.q.push(args);
      };
      clarityWindow.clarity = queue;
    }

    clarityWindow.clarity("consentv2", {
      ad_Storage: "denied",
      analytics_Storage: "granted",
    });

    if (document.querySelector("script[data-envi-clarity]")) return;

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(projectId)}`;
    script.dataset.enviClarity = "true";
    script.addEventListener("load", () => setScriptError(""), { once: true });
    script.addEventListener("error", () => {
      script.remove();
      setScriptError("Không tải được Microsoft Clarity. Hãy kiểm tra mạng rồi thử lại.");
      setEditing(true);
    }, { once: true });
    document.head.appendChild(script);
  }, [choice, retryCount]);

  if (!projectId || process.env.NODE_ENV !== "production" || preference === "unresolved") return null;

  function saveChoice(nextChoice: ConsentChoice) {
    try {
      window.localStorage.setItem(consentStorageKey, nextChoice);
      setWriteError("");
      setScriptError("");
      window.dispatchEvent(new Event(consentChangeEvent));
      setEditing(false);
    } catch {
      setWriteError("Không lưu được lựa chọn; Clarity vẫn chưa được bật.");
    }
  }

  const showChoices = choice === null || editing;
  const invalidProjectId = !/^[A-Za-z0-9_-]+$/.test(projectId);

  return (
    <>
      {showChoices ? (
        <section className="clarity-preferences" aria-label="Quyền riêng tư">
          <h2>Quyền riêng tư</h2>
          <p>
            Microsoft Clarity giúp chủ ứng dụng xem lại thao tác trên trang để cải thiện giao diện.
            Clarity chỉ được tải khi bạn đồng ý; bạn có thể đổi lựa chọn bất cứ lúc nào.
            Trường nhập và transcript cá nhân được đánh dấu che.
          </p>
          {preference === "storage-error" && (
            <p className="clarity-preferences-error" role="alert">
              Không đọc được lựa chọn quyền riêng tư từ trình duyệt.
            </p>
          )}
          {writeError && <p className="clarity-preferences-error" role="alert">{writeError}</p>}
          {invalidProjectId && (
            <p className="clarity-preferences-error" role="alert">
              Clarity Project ID không hợp lệ; hãy kiểm tra cấu hình.
            </p>
          )}
          {scriptError && <p className="clarity-preferences-error" role="alert">{scriptError}</p>}
          <div className="clarity-preferences-actions">
            {scriptError && choice === "granted" && (
              <button
                className="button button-outline"
                type="button"
                onClick={() => {
                  setScriptError("");
                  setRetryCount((count) => count + 1);
                }}
              >
                Thử lại
              </button>
            )}
            <button className="button button-outline" type="button" onClick={() => saveChoice("denied")}>
              Không cho phép
            </button>
            <button className="button button-primary" type="button" onClick={() => saveChoice("granted")}>
              Cho phép
            </button>
          </div>
        </section>
      ) : (
        <button
          className="clarity-preferences-trigger"
          type="button"
          onClick={() => setEditing(true)}
        >
          Quyền riêng tư
        </button>
      )}
    </>
  );
}
