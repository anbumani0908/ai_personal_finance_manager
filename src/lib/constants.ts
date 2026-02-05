// Transaction categories with display labels and colors
export const TRANSACTION_CATEGORIES = {
  food: { label: "Food", color: "hsl(var(--chart-1))" },
  travel: { label: "Travel", color: "hsl(var(--chart-2))" },
  rent: { label: "Rent", color: "hsl(var(--chart-3))" },
  emi: { label: "EMI", color: "hsl(var(--chart-4))" },
  shopping: { label: "Shopping", color: "hsl(var(--chart-5))" },
  utilities: { label: "Utilities", color: "hsl(var(--chart-6))" },
  medical: { label: "Medical", color: "hsl(var(--chart-7))" },
  entertainment: { label: "Entertainment", color: "hsl(var(--chart-8))" },
  others: { label: "Others", color: "hsl(var(--chart-9))" },
} as const;

export type TransactionCategory = keyof typeof TRANSACTION_CATEGORIES;

export const TRANSACTION_TYPES = {
  income: { label: "Income", color: "hsl(var(--income))" },
  expense: { label: "Expense", color: "hsl(var(--expense))" },
} as const;

export type TransactionType = keyof typeof TRANSACTION_TYPES;

// Currency formatter for INR
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Date formatter
export const formatDate = (date: string | Date): string => {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// Month names
export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
