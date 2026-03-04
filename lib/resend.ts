import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface LowStockAlertParams {
  productName: string;
  size: string;
  color: string;
  quantity: number;
  productUrl: string;
}

export async function sendLowStockAlert(params: LowStockAlertParams) {
  const { productName, size, color, quantity, productUrl } = params;

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    console.warn("ADMIN_EMAIL not set — skipping low stock alert");
    return;
  }

  // Skip if using placeholder API key
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY === "re_placeholder") {
    console.log(`[Low Stock Alert] ${productName} — ${size}/${color} — qty: ${quantity}`);
    return;
  }

  await resend.emails.send({
    from: "Estoque <onboarding@resend.dev>",
    to: adminEmail,
    subject: `⚠️ Estoque Baixo: ${productName} (${size} / ${color})`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #dc2626;">⚠️ Alerta de Estoque Baixo</h2>
        <p>O seguinte produto está com estoque crítico:</p>
        <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: bold;">Produto</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${productName}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: bold;">Tamanho</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${size}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: bold;">Cor</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb;">${color}</td>
          </tr>
          <tr style="background: #fef2f2;">
            <td style="padding: 8px; border: 1px solid #e5e7eb; font-weight: bold;">Quantidade Atual</td>
            <td style="padding: 8px; border: 1px solid #e5e7eb; color: #dc2626; font-weight: bold;">${quantity} unidade(s)</td>
          </tr>
        </table>
        <a href="${productUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">
          Ver Produto
        </a>
        <p style="color: #6b7280; font-size: 12px; margin-top: 24px;">
          Este alerta foi enviado automaticamente pelo sistema de controle de estoque.
          Um novo alerta para esta variante só será enviado após 24 horas.
        </p>
      </div>
    `,
  });
}
