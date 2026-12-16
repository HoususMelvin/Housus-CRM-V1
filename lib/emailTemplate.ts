import { escapeHtml, stripHeaderBreaks } from "@/lib/mail";
import { AGENCY } from "@/lib/utils";

export type EmailAction = {
  label: string;
  href: string;
  primary?: boolean;
  external?: boolean;
};

export type EmailHighlight = {
  label: string;
  value: string;
};

export type EmailRow = {
  label: string;
  value: string;
  href?: string;
  badge?: boolean;
  mono?: boolean;
};

export type HoususEmailOptions = {
  documentTitle: string;
  eyebrow: string;
  heading: string;
  submittedLabel: string;
  applicantEyebrow: string;
  applicantName: string;
  applicantSubtitle?: string;
  actions: EmailAction[];
  highlights?: [EmailHighlight, EmailHighlight];
  rows: EmailRow[];
  summaryLabel?: string;
  footerNote: string;
  logoSrc?: string;
};

export function renderHoususEmail(opts: HoususEmailOptions): { text: string; html: string } {
  const logoSrc = opts.logoSrc ?? "cid:housus-logo";

  const text = [
    opts.documentTitle,
    "",
    ...opts.rows.map((r) => `${r.label}: ${r.value}`),
    ...(opts.actions.length > 0 ? ["", ...opts.actions.map((a) => `${a.label}: ${a.href}`)] : []),
  ].join("\n");

  const actionsHtml = opts.actions
    .map((action, idx) => {
      const padRight = idx === opts.actions.length - 1 ? "0" : "8px";
      const attrs = action.external ? ' target="_blank" rel="noopener noreferrer"' : "";
      const style = action.primary
        ? "display:inline-block;background-color:#2E0F10;color:#EFE6DA;font-size:13px;font-weight:600;text-decoration:none;padding:10px 18px;border-radius:6px;"
        : "display:inline-block;background-color:#FFFFFF;color:#2E0F10;border:1px solid #C9BCA9;font-size:13px;font-weight:600;text-decoration:none;padding:9px 16px;border-radius:6px;";
      return `<td style="padding:0 ${padRight} 8px 0;"><a href="${escapeHtml(action.href)}"${attrs} style="${style}">${escapeHtml(action.label)}</a></td>`;
    })
    .join("");

  const highlightsHtml = opts.highlights
    ? `
          <tr>
            <td style="background-color:#FAF6F0;padding:18px 28px;border-bottom:1px solid #ECE3D7;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="50%" style="padding-right:12px;vertical-align:top;border-right:1px solid #E4D9CC;">
                    <p style="margin:0;font-size:10px;letter-spacing:1.8px;text-transform:uppercase;color:#786E66;font-weight:600;">
                      ${escapeHtml(opts.highlights[0].label)}
                    </p>
                    <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.3;color:#2E0F10;font-weight:400;">
                      ${escapeHtml(opts.highlights[0].value)}
                    </p>
                  </td>
                  <td width="50%" style="padding-left:18px;vertical-align:top;">
                    <p style="margin:0;font-size:10px;letter-spacing:1.8px;text-transform:uppercase;color:#786E66;font-weight:600;">
                      ${escapeHtml(opts.highlights[1].label)}
                    </p>
                    <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.3;color:#2E0F10;font-weight:400;">
                      ${escapeHtml(opts.highlights[1].value)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>`
    : "";

  const htmlRows = opts.rows
    .map((row, idx) => {
      const border = idx === opts.rows.length - 1 ? "none" : "1px solid #ECE3D7";
      const safeLabel = escapeHtml(row.label);
      const safeValue = escapeHtml(row.value);

      let valueHtml = safeValue;
      if (row.href) {
        valueHtml = `<a href="${escapeHtml(row.href)}" style="color:#2E0F10;text-decoration:underline;text-underline-offset:3px;">${safeValue}</a>`;
      } else if (row.badge) {
        valueHtml = `<span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#EEF5F0;border:1px solid #C8DEC9;color:#1F5132;font-size:12px;font-weight:600;letter-spacing:0.2px;">${safeValue}</span>`;
      } else if (row.mono) {
        valueHtml = `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;color:#6E655E;">${safeValue}</span>`;
      }

      return `
        <tr>
          <td style="padding:12px 0;border-bottom:${border};color:#786E66;font-size:13px;width:38%;vertical-align:top;">${safeLabel}</td>
          <td style="padding:12px 0;border-bottom:${border};color:#0B0909;font-size:14px;font-weight:500;text-align:right;vertical-align:top;">${valueHtml}</td>
        </tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(stripHeaderBreaks(opts.documentTitle))}</title>
</head>
<body style="margin:0;padding:0;background-color:#EFE6DA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0B0909;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#EFE6DA;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #DCD0C1;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#2E0F10;padding:24px 28px;border-bottom:3px solid #B8A897;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  ${
                    logoSrc
                      ? `<td width="82" valign="middle" style="width:82px;padding-right:18px;vertical-align:middle;">
                          <img src="${escapeHtml(logoSrc)}" alt="Housus Real Estate" width="68" style="display:block;width:68px;height:auto;border:0;" />
                        </td>`
                      : ""
                  }
                  <td valign="middle" style="vertical-align:middle;text-align:left;">
                    <p style="margin:0;font-size:11px;line-height:1.4;letter-spacing:2.2px;text-transform:uppercase;color:#B8A897;font-weight:600;">
                      ${escapeHtml(opts.eyebrow)}
                    </p>
                    <h1 style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.2;font-weight:400;color:#EFE6DA;">
                      ${escapeHtml(opts.heading)}
                    </h1>
                    <p style="margin:5px 0 0;font-size:12px;line-height:1.5;color:#D8CBBB;">
                      ${escapeHtml(opts.submittedLabel)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 28px 16px;background-color:#FFFFFF;border-bottom:1px solid #ECE3D7;">
              <p style="margin:0;font-size:10px;letter-spacing:1.8px;text-transform:uppercase;color:#8C8077;font-weight:600;">
                ${escapeHtml(opts.applicantEyebrow)}
              </p>
              <h2 style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;font-weight:400;color:#2E0F10;">
                ${escapeHtml(opts.applicantName)}
              </h2>
              ${
                opts.applicantSubtitle
                  ? `<p style="margin:4px 0 18px;font-size:13px;line-height:1.5;color:#786E66;">${escapeHtml(opts.applicantSubtitle)}</p>`
                  : `<div style="height:16px;"></div>`
              }
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  ${actionsHtml}
                </tr>
              </table>
            </td>
          </tr>

          ${highlightsHtml}

          <tr>
            <td style="padding:20px 28px 26px;background-color:#FFFFFF;">
              <p style="margin:0 0 8px;font-size:10px;letter-spacing:1.8px;text-transform:uppercase;color:#8C8077;font-weight:600;">
                ${escapeHtml(opts.summaryLabel ?? "Summary")}
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #ECE3D7;">
                ${htmlRows}
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#F6EFE6;padding:18px 28px;border-top:1px solid #DCD0C1;">
              <p style="margin:0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#2E0F10;font-weight:600;">
                ${escapeHtml(AGENCY.name)}
              </p>
              <p style="margin:4px 0 0;font-size:12px;line-height:1.5;color:#786E66;">
                ${escapeHtml(AGENCY.address)} &nbsp;&middot;&nbsp; ${escapeHtml(opts.footerNote)}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { text, html };
}
