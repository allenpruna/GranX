import { Router } from 'express';
import { z } from 'zod';
import { DatabaseSync } from 'node:sqlite';
import { requireAuth } from '../auth';

const router = Router();

const ticketSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().trim().min(1, 'Contact number is required'),
  category: z.enum([
    'Repair Request',
    'Warranty Inquiry',
    'Service Center Inquiry',
    'Product Technical Support',
    'Order Assistance',
    'Other Concerns',
  ]),
  model: z.string().optional(),
  orderNumber: z.string().optional(),
  subject: z.string().trim().min(1, 'Subject is required'),
  description: z.string().trim().min(10, 'Please provide a detailed description'),
});

function generateTicketNo() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `TK-${date}-${random}`;
}

function toTicketRow(row: any) {
  return {
    id: row.id,
    ticketNo: row.ticket_no,
    userId: row.user_id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    category: row.category,
    model: row.model,
    orderNumber: row.order_number,
    subject: row.subject,
    description: row.description,
    status: row.status,
    adminResponse: row.admin_response,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export default function supportRoutes(db: DatabaseSync, faqsOnly = false) {
  if (faqsOnly) {
    router.get('/', (_req, res) => {
      const rows = (db as any).prepare(
        `SELECT * FROM faqs WHERE active = 1 ORDER BY sort_order ASC, id ASC`
      ).all() as any[];
      return res.json({ faqs: rows.map((r) => ({ id: r.id, question: r.question, answer: r.answer, sortOrder: r.sort_order, active: Boolean(r.active) })) });
    });
    return router;
  }

  router.post('/', (req, res) => {
    const parsed = ticketSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors, status: 400 });
    }
    const user = (req as any).user;
    const ticketNo = generateTicketNo();
    const now = new Date().toISOString();
    (db as any).prepare(
      `INSERT INTO support_tickets (id, ticket_no, user_id, name, email, phone, category, model, order_number, subject, description, status, admin_response, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', NULL, ?, ?)`
    ).run(
      crypto.randomUUID(), ticketNo, user?.id ?? null,
      parsed.data.name, parsed.data.email, parsed.data.phone, parsed.data.category,
      parsed.data.model ?? null, parsed.data.orderNumber ?? null, parsed.data.subject,
      parsed.data.description, now, now
    );
    return res.status(201).json({ ticketNo, status: 'open', message: 'Support request submitted successfully' });
  });

  router.get('/', requireAuth(db), (req, res) => {
    const userId = (req as any).user.id;
    const rows = (db as any).prepare(
      `SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC`
    ).all(userId) as any[];
    return res.json({ tickets: rows.map(toTicketRow) });
  });

  return router;
}

