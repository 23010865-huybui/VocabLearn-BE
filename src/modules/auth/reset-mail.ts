import { ServiceUnavailableException } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { createTransport } from 'nodemailer';

export function resetFrontend() {
  const url = new URL(process.env.FRONTEND_URL || 'http://localhost:5173');
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (
    (process.env.NODE_ENV === 'production' && local) ||
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
  )
    throw new ServiceUnavailableException();
  return url.origin;
}

export function resetLink(token: string) {
  const frontend = new URL(resetFrontend());
  const local = ['localhost', '127.0.0.1'].includes(frontend.hostname);
  const origin = local
    ? 'http://127.0.0.1:' + (process.env.PORT || 3000)
    : frontend.origin;
  return origin + '/api/auth/reset-password#reset=' + token;
}

export function resetDelivery() {
  const {
    SMTP_HOST,
    SMTP_USER,
    SMTP_PASS,
    SMTP_FROM,
    SMTP_PORT,
    FRONTEND_URL,
    NODE_ENV,
  } = process.env;
  const port = Number(SMTP_PORT || 587);
  const production = NODE_ENV === 'production';
  const base = new URL(resetFrontend());
  const local = ['localhost', '127.0.0.1'].includes(base.hostname);
  if (
    (production && (!SMTP_HOST || !FRONTEND_URL || local)) ||
    (!SMTP_HOST && !local) ||
    ((!local || production) && base.protocol !== 'https:') ||
    (SMTP_HOST &&
      (!SMTP_USER || !SMTP_PASS || !SMTP_FROM || !Number.isInteger(port)))
  ) {
    throw new ServiceUnavailableException();
  }
  return async (email: string, token: string) => {
    const link = resetLink(token);
    if (!SMTP_HOST) {
      await mkdir('.local-mail', { recursive: true, mode: 0o700 });
      await writeFile('.local-mail/reset.txt', link, { mode: 0o600 });
      return;
    }
    const client = createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: true,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    await client.sendMail({
      from: SMTP_FROM,
      to: { address: email, name: '' },
      subject: 'Đặt lại mật khẩu VocabLearn',
      text:
        'Mở liên kết sau trong 15 phút để đặt lại mật khẩu VocabLearn. Nếu bạn không yêu cầu, hãy bỏ qua thư này.\n' +
        link,
    });
  };
}
