export interface Mail {
    subject: string
    html: string
    text: string
}

interface LayoutOptions {
    title: string
    preview: string
    content: string
    button: { label: string; url: string }
    reason: string
}

const font = 'font-family: Montserrat, Roboto, Helvetica, Arial, sans-serif;'
const textFont = 'font-family: Roboto, Helvetica, Arial, sans-serif;'

const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
}

export const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (character) => entities[character])

export const paragraph = (html: string) =>
    `<p style="margin: 0 0 20px; font-size: 16px; line-height: 24px;">${html}</p>`

export const details = (rows: [label: string, value: string][]) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 20px; background-color: #fbf7ef; border: 1px solid #eadfcb; border-radius: 12px;">
    <tr><td style="padding: 10px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            ${rows
                .map(
                    ([label, value]) => `
            <tr>
                <td width="40%" valign="top" style="${textFont} padding: 6px 12px 6px 0; font-size: 16px; line-height: 24px; color: #6b5f4e;">${escapeHtml(label)}</td>
                <td valign="top" style="${textFont} padding: 6px 0; font-size: 16px; line-height: 24px; font-weight: 500; color: #1f1a14; word-break: break-word;">${escapeHtml(value)}</td>
            </tr>`
                )
                .join('')}
        </table>
    </td></tr>
</table>`

export const note = (html: string) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 20px;">
    <tr><td style="${textFont} padding: 16px; background-color: #f9e3c4; border-left: 4px solid #da983d; border-radius: 0 12px 12px 0; font-size: 16px; line-height: 24px; color: #1f1a14;">${html}</td></tr>
</table>`

// Mise en page commune à tous les e-mails. Les messageries ne lisent ni les
// feuilles de style ni le SVG : tout est en tableaux, styles en ligne et PNG.
export const mailLayout = ({
    title,
    preview,
    content,
    button,
    reason,
}: LayoutOptions) => `<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>${escapeHtml(title)}</title>
    <style>
        @media (max-width: 600px) {
            .content { padding: 24px !important; }
            .button { display: block !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #fbf7ef;">
    <div style="display: none; max-height: 0; overflow: hidden;">${escapeHtml(preview)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fbf7ef;">
        <tr><td align="center" style="padding: 24px 16px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border: 1px solid #eadfcb; border-radius: 16px; border-collapse: separate; overflow: hidden;">
                <tr><td align="center" style="padding: 24px; background-color: #e3ca9e;">
                    <img src="cid:logo-horizontal" width="211" height="48" alt="Méli Mélo" style="display: block; border: 0;">
                </td></tr>
                <tr><td class="content" style="${textFont} padding: 40px; color: #1f1a14;">
                    <h1 style="${font} margin: 0 0 20px; font-size: 28px; line-height: 34px; font-weight: 700;">${escapeHtml(title)}</h1>
                    ${content}
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                        <tr><td align="center" style="padding: 0 0 20px;">
                            <a class="button" href="${escapeHtml(button.url)}" style="${textFont} display: inline-block; padding: 16px 32px; background-color: #1f1a14; border-radius: 100px; font-size: 16px; line-height: 24px; font-weight: 500; color: #ffffff; text-align: center; text-decoration: none;">${escapeHtml(button.label)}</a>
                        </td></tr>
                    </table>
                    <p style="margin: 0; padding-top: 20px; border-top: 1px solid #eadfcb; font-size: 14px; line-height: 20px; color: #6b5f4e;">${escapeHtml(reason)}</p>
                </td></tr>
                <tr><td align="center" style="${textFont} padding: 24px; background-color: #fbf7ef; font-size: 12px; line-height: 16px; color: #6b5f4e;">
                    <img src="cid:logo" width="56" height="38" alt="" style="display: block; margin: 0 auto 8px; border: 0;">
                    Cet e-mail a été envoyé automatiquement, merci de ne pas y répondre.
                </td></tr>
            </table>
        </td></tr>
    </table>
</body>
</html>`
