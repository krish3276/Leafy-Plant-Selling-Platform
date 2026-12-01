import nodemailer from 'nodemailer';

let transporter = null;

const getClientUrl = () => {
  return (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
};

const isSmtpConfigured = () => {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
};

const getTransporter = () => {
  if (!isSmtpConfigured()) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  return transporter;
};

const sendViaResend = async ({ to, subject, html, text }) => {
  const fromAddress =
    process.env.EMAIL_FROM || 'Leafy Plants <onboarding@resend.dev>';

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromAddress,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || `Resend API error (${response.status})`);
  }

  return { success: true, provider: 'resend', messageId: data.id };
};

const sendViaBrevo = async ({ to, subject, html, text }) => {
  const senderEmail = process.env.EMAIL_USER || process.env.EMAIL_FROM;
  if (!senderEmail) {
    throw new Error('EMAIL_USER or EMAIL_FROM is required for Brevo');
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Leafy Plants', email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || `Brevo API error (${response.status})`);
  }

  return { success: true, provider: 'brevo', messageId: data.messageId };
};

const formatINR = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
};

const wrapEmailLayout = (title, bodyHtml) => `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f6f8f6; padding: 32px 16px; color: #1f2937;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb;">
      <div style="background: #134e35; padding: 24px 28px; text-align: center;">
        <h1 style="margin: 0; color: #ffffff; font-size: 24px; letter-spacing: -0.02em;">🌿 Leafy</h1>
        <p style="margin: 6px 0 0; color: #d1fae5; font-size: 13px;">${title}</p>
      </div>
      <div style="padding: 28px;">
        ${bodyHtml}
      </div>
      <div style="background: #f9fafb; padding: 16px 28px; text-align: center; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280;">
        Thank you for growing with Leafy! If you have any questions, reply to this email or visit our Help Center.
      </div>
    </div>
  </div>
`;

export const sendEmail = async ({ to, subject, html, text }) => {
  if (process.env.RESEND_API_KEY) {
    return sendViaResend({ to, subject, html, text });
  }

  if (process.env.BREVO_API_KEY) {
    return sendViaBrevo({ to, subject, html, text });
  }

  const client = getTransporter();
  if (!client) {
    console.warn(
      '[EmailService] No email provider configured (RESEND_API_KEY, BREVO_API_KEY, or EMAIL_USER/EMAIL_PASS) — skipping:',
      subject
    );
    return { skipped: true };
  }

  const info = await client.sendMail({
    from: `"Leafy Plants 🌿" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });

  return { success: true, provider: 'smtp', messageId: info.messageId };
};

export const sendWelcomeEmail = async (user) => {
  if (!user?.email) return;

  const clientUrl = getClientUrl();
  const firstName = user.firstName || 'Plant Lover';
  const subject = 'Welcome to Leafy 🌿 Let’s grow together!';

  const html = wrapEmailLayout(
    'Welcome to the Leafy Family',
    `
      <h2 style="margin: 0 0 12px; color: #111827; font-size: 20px;">Hi ${firstName},</h2>
      <p style="margin: 0 0 16px; line-height: 1.6; color: #374151;">
        Welcome to <strong>Leafy</strong>! Your account is ready, and you can now explore our curated collection of indoor plants, outdoor greens, succulents, and plant care tools.
      </p>
      <p style="margin: 0 0 24px; line-height: 1.6; color: #374151;">
        Need help picking a plant or diagnosing a leaf issue? Try our AI Plant Care Assistant anytime.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${clientUrl}/shop" style="display: inline-block; background: #134e35; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 999px; font-weight: 600; font-size: 15px;">
          Explore Plants
        </a>
      </div>
    `
  );

  const text = `Hi ${firstName}, welcome to Leafy! Explore our plants at ${clientUrl}/shop`;
  return sendEmail({ to: user.email, subject, html, text });
};

export const sendOrderConfirmationEmail = async (user, order) => {
  if (!user?.email || !order) return;

  const clientUrl = getClientUrl();
  const firstName = user.firstName || order.shippingAddress?.fullName || 'Customer';
  const subject = `Order Confirmed: ${order.orderNumber} 🌿`;

  const itemsRows = (order.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-size: 14px; color: #111827;">
          ${item.name} <span style="color: #6b7280;">× ${item.quantity}</span>
        </td>
        <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-size: 14px; color: #111827; text-align: right; font-weight: 600;">
          ${formatINR(item.price * item.quantity)}
        </td>
      </tr>
    `
    )
    .join('');

  const addr = order.shippingAddress || {};
  const html = wrapEmailLayout(
    `Order Confirmation • ${order.orderNumber}`,
    `
      <h2 style="margin: 0 0 10px; color: #111827; font-size: 20px;">Thank you for your order, ${firstName}!</h2>
      <p style="margin: 0 0 18px; line-height: 1.6; color: #374151;">
        We’ve received your order <strong>${order.orderNumber}</strong> and are preparing your plants with care.
      </p>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px;">
        <thead>
          <tr>
            <th style="text-align: left; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb; font-size: 12px; text-transform: uppercase; color: #6b7280;">Item</th>
            <th style="text-align: right; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb; font-size: 12px; text-transform: uppercase; color: #6b7280;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>

      <div style="background: #f9fafb; border-radius: 10px; padding: 14px 16px; margin-bottom: 18px; font-size: 14px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
          <span style="color: #6b7280;">Subtotal:</span>
          <span>${formatINR(order.subtotal)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
          <span style="color: #6b7280;">Tax:</span>
          <span>${formatINR(order.tax)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="color: #6b7280;">Shipping:</span>
          <span>${Number(order.shippingCost) === 0 ? 'Free' : formatINR(order.shippingCost)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; border-top: 1px solid #e5e7eb; padding-top: 8px; font-weight: 700; font-size: 16px; color: #134e35;">
          <span>Total (${String(order.paymentMethod || 'cod').toUpperCase()}):</span>
          <span>${formatINR(order.total)}</span>
        </div>
      </div>

      <p style="margin: 0 0 20px; font-size: 13px; color: #4b5563; line-height: 1.5;">
        <strong>Shipping to:</strong> ${addr.fullName || ''}, ${addr.address || ''}, ${addr.city || ''}, ${addr.state || ''} ${addr.zipCode || ''}
      </p>

      <div style="text-align: center;">
        <a href="${clientUrl}/account" style="display: inline-block; background: #134e35; color: #ffffff; text-decoration: none; padding: 12px 26px; border-radius: 999px; font-weight: 600; font-size: 14px;">
          Track Your Order
        </a>
      </div>
    `
  );

  const text = `Thank you ${firstName}! Your Leafy order ${order.orderNumber} (${formatINR(order.total)}) is confirmed. Track it at ${clientUrl}/account`;
  return sendEmail({ to: user.email, subject, html, text });
};

export const sendOrderStatusEmail = async (user, order) => {
  if (!user?.email || !order) return;

  const clientUrl = getClientUrl();
  const firstName = user.firstName || order.shippingAddress?.fullName || 'Customer';
  const statusLabel = String(order.orderStatus || 'updated').toUpperCase();
  const isDelivered = order.orderStatus === 'delivered';
  const firstProductId = order.items?.[0]?.product?._id || order.items?.[0]?.product;

  const subject = isDelivered
    ? `Your Leafy Order ${order.orderNumber} Was Delivered! 🌱`
    : `Order ${order.orderNumber} Status Update: ${statusLabel}`;

  const statusMessages = {
    confirmed: 'Your order is confirmed and being prepared.',
    processing: 'Your plants are being carefully packed at our nursery.',
    shipped: 'Great news! Your Leafy order is on the way.',
    delivered: 'Your plants have arrived! We hope they bring fresh life to your space.',
    cancelled: 'Your order has been cancelled. If you have questions, please contact support.',
  };

  const statusDescription =
    statusMessages[order.orderStatus] || `Your order status is now ${order.orderStatus}.`;

  const reviewCta =
    isDelivered && firstProductId
      ? `
        <div style="margin-top: 22px; padding: 16px; background: #edf6f0; border-radius: 12px; text-align: center;">
          <p style="margin: 0 0 12px; font-size: 14px; color: #134e35; font-weight: 600;">
            How did your plants arrive? Share a quick review!
          </p>
          <a href="${clientUrl}/product/${firstProductId}#reviews" style="display: inline-block; background: #134e35; color: #ffffff; text-decoration: none; padding: 10px 24px; border-radius: 999px; font-weight: 600; font-size: 14px;">
            Write a Review
          </a>
        </div>
      `
      : '';

  const html = wrapEmailLayout(
    `Order Update • ${order.orderNumber}`,
    `
      <h2 style="margin: 0 0 10px; color: #111827; font-size: 20px;">Hi ${firstName},</h2>
      <p style="margin: 0 0 14px; line-height: 1.6; color: #374151;">
        ${statusDescription}
      </p>
      <p style="margin: 0 0 20px; font-size: 14px; color: #4b5563;">
        <strong>Order Number:</strong> ${order.orderNumber}<br />
        <strong>Current Status:</strong> <span style="color: #134e35; font-weight: 700;">${statusLabel}</span>
      </p>
      ${reviewCta}
      <div style="text-align: center; margin-top: 22px;">
        <a href="${clientUrl}/account" style="display: inline-block; border: 1.5px solid #134e35; color: #134e35; text-decoration: none; padding: 10px 24px; border-radius: 999px; font-weight: 600; font-size: 14px;">
          View Order Details
        </a>
      </div>
    `
  );

  const text = `Hi ${firstName}, your Leafy order ${order.orderNumber} is now ${statusLabel}. ${statusDescription}`;
  return sendEmail({ to: user.email, subject, html, text });
};
