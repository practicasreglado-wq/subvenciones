import nodemailer from "nodemailer";

/**
 * Envío de emails por SMTP. Configuración por variables de entorno:
 *   SMTP_HOST, SMTP_PORT (465 = SSL, 587 = STARTTLS), SMTP_USER, SMTP_PASS, MAIL_FROM
 * Sin SMTP_HOST en desarrollo, el email se escribe en la consola del servidor.
 */

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
}

export async function enviarEmail(email: Email): Promise<void> {
  const t = getTransporter();
  if (!t) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP no configurado (falta SMTP_HOST)");
    }
    console.log(
      `\n[email · modo desarrollo, no enviado]\nPara: ${email.to}\nAsunto: ${email.subject}\n\n${email.text}\n`
    );
    return;
  }
  await t.sendMail({
    from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
    ...email,
  });
}
