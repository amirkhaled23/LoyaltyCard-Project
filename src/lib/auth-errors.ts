export type AuthLang = "ar" | "en";

export function isEmailNotConfirmedError(message: string): boolean {
  return /email not confirmed/i.test(message);
}

export function isRateLimitError(message: string): boolean {
  return /rate limit|too many requests|over_email_send_rate_limit|security purposes/i.test(
    message
  );
}

export function mapAuthError(rawMessage: string | undefined, lang: AuthLang): string {
  const msg = (rawMessage || "").toLowerCase();

  if (!msg) {
    return lang === "ar"
      ? "حصلت مشكلة غير متوقعة، جرّب تاني"
      : "Something went wrong, please try again";
  }

  if (msg.includes("invalid login credentials") || msg.includes("invalid_credentials")) {
    return lang === "ar"
      ? "البريد الإلكتروني أو كلمة السر غير صحيحة"
      : "Invalid email or password";
  }

  if (msg.includes("email not confirmed")) {
    return lang === "ar"
      ? "الحساب لسه مش مفعّل — افتح رسالة التأكيد على بريدك الإلكتروني أو اطلب إعادة إرسالها"
      : "Please confirm your email address first, or request a new confirmation email";
  }

  if (msg.includes("error sending confirmation email") || msg.includes("error sending recovery email") || msg.includes("error sending email")) {
    return lang === "ar"
      ? "تعذّر إرسال رسالة التأكيد حاليًا — تأكد من إعداد خادم البريد (SMTP) أو جرّب بعد شوية"
      : "Could not send the confirmation email right now. Please check SMTP settings or try again later";
  }

  if (
    msg.includes("user already registered") ||
    msg.includes("already been registered") ||
    msg.includes("email address is already")
  ) {
    return lang === "ar"
      ? "البريد الإلكتروني ده مسجل بالفعل — جرّب تسجيل الدخول"
      : "This email is already registered — try signing in instead";
  }

  if (isRateLimitError(msg)) {
    return lang === "ar"
      ? "تم إرسال عدة محاولات — استنى دقيقة وجرّب تاني"
      : "Too many requests — please wait a minute and try again";
  }

  if (msg.includes("password should be at least") || msg.includes("weak_password") || msg.includes("password is too short")) {
    return lang === "ar"
      ? "كلمة السر لازم تكون 8 حروف على الأقل"
      : "Password must be at least 8 characters";
  }

  if (msg.includes("new password should be different")) {
    return lang === "ar"
      ? "كلمة السر الجديدة لازم تكون مختلفة عن القديمة"
      : "New password must be different from your current password";
  }

  if (msg.includes("unable to validate email") || msg.includes("invalid email") || msg.includes("email address") && msg.includes("invalid")) {
    return lang === "ar"
      ? "صيغة البريد الإلكتروني غير صحيحة"
      : "Please enter a valid email address";
  }

  if (msg.includes("auth session missing") || msg.includes("token has expired") || msg.includes("otp_expired") || msg.includes("invalid or expired")) {
    return lang === "ar"
      ? "الرابط انتهت صلاحيته — اطلب رابط جديد"
      : "This link has expired — please request a new one";
  }

  if (msg.includes("provider is not enabled") || msg.includes("unsupported provider")) {
    return lang === "ar"
      ? "تسجيل الدخول بهذا المزوّد غير مفعّل حاليًا"
      : "This sign-in method is not enabled yet";
  }

  if (msg.includes("failed to fetch") || msg.includes("network")) {
    return lang === "ar"
      ? "في مشكلة في الإنترنت، جرّب تاني"
      : "Network error, please try again";
  }

  return lang === "ar"
    ? "تعذّر إتمام الطلب، راجع البيانات وجرّب تاني"
    : "Could not complete the request. Please check your details and try again";
}
