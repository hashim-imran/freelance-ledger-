import { z } from "zod";

export const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  businessName: z.string().trim().min(2, "Business name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address").max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const LoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254),
  password: z.string().min(1, "Password is required").max(128),
});

export const ClientSchema = z.object({
  name: z.string().trim().min(2, "Client name is required").max(100),
  company: z.string().trim().max(120).optional().default(""),
  email: z.string().trim().email("Enter a valid client email").max(254),
  phone: z.string().trim().max(40).optional().default(""),
  address: z.string().trim().max(240).optional().default(""),
});

export const InvoiceItemInputSchema = z.object({
  description: z.string().trim().min(1, "Item description is required").max(200),
  quantity: z.coerce.number().int().min(1).max(10000),
  unitPriceDollars: z.coerce.number().min(0).max(10_000_000),
});

export const CreateInvoiceSchema = z.object({
  clientId: z.string().trim().min(1, "Select a client"),
  invoiceNumber: z.string().trim().min(2, "Invoice number is required").max(40),
  issueDate: z.string().trim().min(4),
  dueDate: z.string().trim().min(4),
  taxRatePct: z.coerce.number().min(0).max(100).default(0),
  notes: z.string().trim().max(500).optional().default(""),
  items: z.array(InvoiceItemInputSchema).min(1, "Add at least one line item").max(50),
});

export const UpdateInvoiceStatusSchema = z.object({
  status: z.enum(["DRAFT", "SENT", "PAID", "OVERDUE"]),
});

export const CreateExpenseSchema = z.object({
  title: z.string().trim().min(2, "Expense title is required").max(120),
  category: z.enum([
    "SOFTWARE",
    "HARDWARE",
    "TRAVEL",
    "OFFICE",
    "MARKETING",
    "CONTRACTOR",
    "OTHER",
  ]),
  amountDollars: z.coerce.number().positive("Amount must be greater than 0").max(10_000_000),
  expenseDate: z.string().trim().min(4),
  notes: z.string().trim().max(400).optional().default(""),
});
