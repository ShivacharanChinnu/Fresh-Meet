// Delivers one-time codes. Development logs them to the server terminal.
// Production fails closed until a DLT-registered SMS or WhatsApp provider is wired in here.
export async function sendOtpSms(phone: string, code: string): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    console.info(`\n[Taaza dev] OTP for ${phone}: ${code}\n`);
    return;
  }
  throw new Error("No SMS provider is configured for production");
}
