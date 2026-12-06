/**
 * Analytics for SkillSync.
 *
 * Google Analytics 4 is loaded only when VITE_GA_MEASUREMENT_ID is present and
 * the visitor has granted analytics consent (Consent Mode v2 defaults to denied).
 * Events are pushed to the data layer so they can also be consumed by any other
 * tag manager the site adopts later.
 */

type ConsentState = "granted" | "denied";

const CONSENT_KEY = "skillsync.analytics-consent";
const measurementId = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim();

export const analyticsConfigured = Boolean(measurementId);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initialised = false;

export function getStoredConsent(): ConsentState | null {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function push(...args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(args);
}

function consentPayload(state: ConsentState) {
  return {
    analytics_storage: state,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  };
}

export function initAnalytics() {
  if (!measurementId || initialised) return;

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = (...args: unknown[]) => push(...args);
  }

  push("consent", "default", consentPayload(getStoredConsent() ?? "denied"));
  push("js", new Date());
  push("config", measurementId, {
    send_page_view: false,
    anonymize_ip: true,
    cookie_flags: "SameSite=None;Secure",
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);

  initialised = true;
}

export function setAnalyticsConsent(state: ConsentState) {
  try {
    window.localStorage.setItem(CONSENT_KEY, state);
  } catch {
    // Storage can be unavailable in private modes; consent still applies this session.
  }
  if (window.gtag) {
    window.gtag("consent", "update", consentPayload(state));
  }
}

type EventParams = Record<string, string | number | boolean | undefined>;

export function trackEvent(name: string, params: EventParams = {}) {
  if (!analyticsConfigured) return;
  if (import.meta.env.DEV) {
    console.debug(`[analytics] ${name}`, params);
  }
  push("event", name, params);
}

export function trackPageView(path: string, title: string) {
  if (!analyticsConfigured) return;
  push("event", "page_view", {
    page_path: path,
    page_title: title,
    page_location: window.location.href,
  });
}
