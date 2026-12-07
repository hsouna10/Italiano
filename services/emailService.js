const nodemailer = require("nodemailer");

let transporter;

exports.isConfigured = () =>
  Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASSWORD &&
    process.env.EMAIL_FROM
  );

const getTransporter = () => {
  if (!exports.isConfigured()) {
    const error = new Error("L’envoi d’e-mails n’est pas configuré. Renseignez les paramètres SMTP dans backend/.env.");
    error.statusCode = 503;
    throw error;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }
  return transporter;
};

exports.sendPasswordResetLink = async ({ email, name, token }) => {
  const url = new URL("/", process.env.CLIENT_URL || "http://localhost:5173");
  url.searchParams.set("resetToken", token);
  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Réinitialiser votre mot de passe Parla",
    text: `Bonjour ${name},\n\nPour réinitialiser votre mot de passe (lien valable 1 heure), ouvrez :\n${url.href}\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.`,
  });
};

exports.sendVerificationCode = async ({ email, name, code }) => {
  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Code de vérification Parla",
    text: `Bonjour ${name},\n\nVotre code de vérification est : ${code}\n\nCe code expire dans 10 minutes. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.`,
  });
};