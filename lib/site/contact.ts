export const PRODUCT_NAME = "Quiz Night Drama";
export const OPERATOR_NAME = "Quiz Night Drama";
export const SUPPORT_EMAIL = "quiznightdrama@gmail.com";
export const PRIVACY_EMAIL = SUPPORT_EMAIL;
export const SUPPORT_WHATSAPP = "254707661083";
export const SUPPORT_WHATSAPP_DISPLAY = "+254 707 661 083";

export function whatsAppSupportUrl(): string {
  const greeting = `Hi, I need help with ${PRODUCT_NAME}.`;
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(greeting)}`;
}

export function whatsAppDemoUrl(): string {
  const greeting = `Hi, I'd like a demo of ${PRODUCT_NAME} for my quiz nights.`;
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(greeting)}`;
}
