// Mật khẩu chỉ gồm ký tự ASCII in được (không dấu tiếng Việt, không khoảng trắng)
export const PASSWORD_ALLOWED = /^[\x21-\x7E]+$/;
export const stripNonAscii = (s: string) => s.replace(/[^\x21-\x7E]/g, "");
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 6;
