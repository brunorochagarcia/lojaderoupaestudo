import { prisma } from "@/lib/prisma";
import { sendLowStockAlert } from "@/lib/resend";

const THROTTLE_HOURS = 24;

interface VariantInfo {
  id: string;
  size: string;
  color: string;
  quantity: number;
  lastAlertSentAt: Date | null;
}

/**
 * Para cada variante com quantity ≤ 5, verifica o throttle por variantId.
 * Dispara alerta e atualiza lastAlertSentAt somente se passaram 24h desde o último envio.
 */
export async function checkAndSendLowStockAlerts(
  variants: VariantInfo[],
  productId: string,
  productName: string
) {
  const now = new Date();
  const throttleMs = THROTTLE_HOURS * 60 * 60 * 1000;

  for (const variant of variants) {
    if (variant.quantity > 5) continue;

    const lastAlert = variant.lastAlertSentAt;
    const shouldSend = !lastAlert || now.getTime() - lastAlert.getTime() > throttleMs;

    if (!shouldSend) continue;

    const productUrl = `${process.env.NEXTAUTH_URL}/products/${productId}`;

    await sendLowStockAlert({
      productName,
      size: variant.size,
      color: variant.color,
      quantity: variant.quantity,
      productUrl,
    });

    // Atualizar lastAlertSentAt desta variante específica
    await prisma.productVariant.update({
      where: { id: variant.id },
      data: { lastAlertSentAt: now },
    });
  }
}
