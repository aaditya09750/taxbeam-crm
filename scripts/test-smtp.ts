import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import tls from "node:tls";

function loadEnvFile(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}

function extractEmailAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return (match?.[1] ?? value).trim();
}

function buildMimePayload(cfg: SmtpConfig): string {
  const boundary = `tb_${Date.now().toString(36)}`;
  const textFallback = cfg.html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return [
    `From: ${cfg.from}`,
    `To: <${cfg.to}>`,
    `Subject: ${cfg.subject}`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 7bit",
    "",
    textFallback,
    "",
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: 7bit",
    "",
    cfg.html,
    "",
    `--${boundary}--`,
  ].join("\r\n");
}

function sendViaSmtp(cfg: SmtpConfig): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let step = 0;
    let buffer = "";
    let serverConfirmation = "";
    let activeSocket: net.Socket | tls.TLSSocket;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      activeSocket?.destroy();
      reject(err);
    };

    const writeLine = (cmd: string, masked = false) => {
      console.log(`[SMTP] >> ${masked ? "AUTH PLAIN ***" : cmd}`);
      activeSocket.write(`${cmd}\r\n`);
    };

    const onChunk = (chunk: string) => {
      buffer += chunk;
      const lines = buffer.split("\r\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line) continue;
        console.log(`[SMTP] << ${line}`);
        const code = Number.parseInt(line.slice(0, 3), 10);

        if (code >= 400) {
          return fail(new Error(`SMTP error ${line}`));
        }
        if (line[3] === "-") continue;

        if (step === 0 && code === 220) {
          step = 1;
          writeLine(`EHLO ${cfg.host}`);
        } else if (step === 1 && code === 250) {
          if (!cfg.secure) {
            step = 2;
            writeLine("STARTTLS");
          } else {
            step = 3;
            const auth = Buffer.from(`\0${cfg.user}\0${cfg.pass}`).toString("base64");
            writeLine(`AUTH PLAIN ${auth}`, true);
          }
        } else if (step === 2 && code === 220) {
          const plainSocket = activeSocket as net.Socket;
          plainSocket.removeAllListeners("data");
          const tlsSock = tls.connect({ socket: plainSocket, host: cfg.host, servername: cfg.host }, () => {
            step = 21;
            writeLine(`EHLO ${cfg.host}`);
          });
          tlsSock.setEncoding("utf8");
          tlsSock.on("data", onChunk);
          tlsSock.on("error", (err) => fail(err));
          activeSocket = tlsSock;
          return;
        } else if (step === 21 && code === 250) {
          step = 3;
          const auth = Buffer.from(`\0${cfg.user}\0${cfg.pass}`).toString("base64");
          writeLine(`AUTH PLAIN ${auth}`, true);
        } else if (step === 3 && code === 235) {
          step = 4;
          writeLine(`MAIL FROM:<${extractEmailAddress(cfg.from)}>`);
        } else if (step === 4 && code === 250) {
          step = 5;
          writeLine(`RCPT TO:<${cfg.to}>`);
        } else if (step === 5 && code === 250) {
          step = 6;
          writeLine("DATA");
        } else if (step === 6 && code === 354) {
          step = 7;
          const mime = buildMimePayload(cfg).replace(/^\./gm, "..");
          activeSocket.write(`${mime}\r\n.\r\n`);
          console.log("[SMTP] >> <MIME payload + CRLF.CRLF>");
        } else if (step === 7 && code === 250) {
          serverConfirmation = line;
          step = 8;
          writeLine("QUIT");
        } else if (step === 8) {
          settled = true;
          activeSocket.destroy();
          resolve(serverConfirmation);
          return;
        }
      }
    };

    if (cfg.secure) {
      const sock = tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host }, () => {
        console.log(`[SMTP] Connected via TLS to ${cfg.host}:${cfg.port}`);
      });
      sock.setEncoding("utf8");
      sock.on("data", onChunk);
      sock.on("error", (err) => fail(err));
      activeSocket = sock;
    } else {
      const sock = net.connect({ host: cfg.host, port: cfg.port }, () => {
        console.log(`[SMTP] Connected via TCP (STARTTLS) to ${cfg.host}:${cfg.port}`);
      });
      sock.setEncoding("utf8");
      sock.on("data", onChunk);
      sock.on("error", (err) => fail(err));
      activeSocket = sock;
    }

    setTimeout(() => fail(new Error("SMTP connection timed out after 15s")), 15_000);
  });
}

async function main(): Promise<void> {
  loadEnvFile();
  const host = (process.env.SMTP_HOST ?? "smtp.gmail.com").trim();
  const port = Number.parseInt(process.env.SMTP_PORT ?? "465", 10) || 465;
  const user = (process.env.SMTP_USER ?? "").trim();
  const pass = (process.env.SMTP_PASS ?? "").replace(/\s+/g, "");
  const from = (process.env.SMTP_FROM ?? (user ? `Tax Beam CRM <${user}>` : "")).trim();
  const to = (process.argv[2] ?? "aadigunjal0975@gmail.com").trim();

  if (!host || !user || !pass || !from) {
    throw new Error("Missing SMTP_HOST, SMTP_USER, SMTP_PASS, or SMTP_FROM in environment/.env.");
  }

  console.log(`Testing SMTP: host=${host}, port=${port}, secure=${port === 465}, user=${user}, to=${to}`);
  const confirmation = await sendViaSmtp({
    host,
    port,
    secure: port === 465,
    user,
    pass,
    from,
    to,
    subject: "Tax Beam CRM — Live SMTP Test Message",
    html: [
      "<div style='font-family:Inter,Arial,sans-serif;padding:20px;color:#15180b;'>",
      "<h2 style='margin:0 0 8px;color:#1b3b2b;'>Tax Beam CRM SMTP Verification</h2>",
      "<p style='margin:0 0 12px;'>This is a live test email sent from <strong>TaxBEAM</strong> using your configured SMTP account.</p>",
      `<p style='margin:0;font-size:12px;color:#5f6653;'>Sent at: ${new Date().toISOString()} • Host: ${host}:${port}</p>`,
      "</div>",
    ].join(""),
  });

  console.log(`SUCCESS: Test email accepted by server (${confirmation}).`);
}

main().catch((err) => {
  console.error("SMTP TEST FAILED:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
