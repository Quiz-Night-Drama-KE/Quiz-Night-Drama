/**
 * Who runs the app and how to reach them, used by the legal pages and the footer.
 * Change these in one place when the business domain and mailboxes exist.
 */
export const PRODUCT_NAME = "Quiz Night Drama";
export const OPERATOR_NAME = "Kevin Kihumba";
export const SUPPORT_EMAIL = "mugurukiwan@gmail.com";
export const PRIVACY_EMAIL = SUPPORT_EMAIL;
/** Support WhatsApp number, digits only in international format (no + or spaces), as wa.me expects. */
export const SUPPORT_WHATSAPP = "254710515773";
/** The number as people read it. */
export const SUPPORT_WHATSAPP_DISPLAY = "+254 710 515 773";

/** Opens a WhatsApp chat with support, with a greeting already typed. */
export function whatsAppSupportUrl(): string {
  const greeting = `Hi, I need help with ${PRODUCT_NAME}.`;
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(greeting)}`;
}

/** Opens a WhatsApp chat to book a demo, with the request already typed. Access is by demo and invitation for now. */
export function whatsAppDemoUrl(): string {
  const greeting = `Hi, I'd like a demo of ${PRODUCT_NAME} for my quiz nights.`;
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(greeting)}`;
}
