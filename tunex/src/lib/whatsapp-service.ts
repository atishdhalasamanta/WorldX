export interface WhatsAppConfig {
  phoneNumberId: string | null;
  accessToken: string | null;
  webhookVerifyToken: string | null;
  apiVersion: string;
  appSecret: string | null;
}

export function getWhatsAppConfig(): WhatsAppConfig {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const webhookVerifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  const appSecret = process.env.WHATSAPP_APP_SECRET;

  return {
    phoneNumberId: phoneNumberId || null,
    accessToken: accessToken || null,
    webhookVerifyToken: webhookVerifyToken || null,
    apiVersion: "v18.0",
    appSecret: appSecret || null,
  };
}

export async function sendWhatsAppMessage(
  toNumber: string,
  messageText: string,
  messageType = "text"
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const { phoneNumberId, accessToken, apiVersion } = getWhatsAppConfig();

  if (!phoneNumberId || !accessToken) {
    return { success: false, error: "WhatsApp credentials not configured" };
  }

  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

  const payload: Record<string, unknown> = {
    messaging_product: "whatsapp",
    to: toNumber,
    type: messageType,
  };

  if (messageType === "text") {
    payload[messageType] = { body: messageText, preview_url: false };
  } else if (messageType === "template") {
    payload[messageType] = { name: messageText };
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      return { success: false, error: data.error?.message || "Failed to send WhatsApp message" };
    }

    const messageId = data.messages?.[0]?.id;
    return { success: true, messageId };
  } catch {
    return { success: false, error: "Network error while sending WhatsApp message" };
  }
}
