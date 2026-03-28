export interface Task {
  id: string;
  link: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  amount: number;
  whatsapp: string;
  status: "pending" | "approved" | "rejected";
  createdAt: Date;
}

export interface UserData {
  coins: number;
  completedTasks: string[];
  skippedTasks: string[];
  currentTaskIndex: number;
  language: "bn" | "en";
  whatsapp?: string;
}

const tasks: Task[] = [
  {
    id: "task_001",
    link: "https://example.com/task1",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
  },
  {
    id: "task_002",
    link: "https://example.com/task2",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
  },
  {
    id: "task_003",
    link: "https://example.com/task3",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
  },
];

const users: Record<string, UserData> = {};
const withdrawals: WithdrawalRequest[] = [];
const pendingWithdrawInput: Record<string, { step: "amount" | "whatsapp"; amount?: number }> = {};
const pendingTaskInput: Record<string, boolean> = {};

export function getUser(userId: string): UserData {
  if (!users[userId]) {
    users[userId] = {
      coins: 0,
      completedTasks: [],
      skippedTasks: [],
      currentTaskIndex: 0,
      language: "bn",
    };
  }
  return users[userId];
}

export function updateUser(userId: string, data: Partial<UserData>): void {
  const user = getUser(userId);
  users[userId] = { ...user, ...data };
}

export function getActiveTasks(): Task[] {
  const now = new Date();
  return tasks.filter((t) => t.expiresAt > now);
}

export function getTaskById(taskId: string): Task | undefined {
  return tasks.find((t) => t.id === taskId);
}

export function addTask(link: string): Task {
  const newTask: Task = {
    id: `task_${Date.now()}`,
    link,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
  };
  tasks.push(newTask);
  return newTask;
}

export function deleteTask(taskId: string): boolean {
  const idx = tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return false;
  tasks.splice(idx, 1);
  return true;
}

export function getCurrentTaskForUser(userId: string): Task | null {
  const user = getUser(userId);
  const activeTasks = getActiveTasks();
  const available = activeTasks.filter(
    (t) => !user.completedTasks.includes(t.id) && !user.skippedTasks.includes(t.id)
  );
  if (available.length === 0) return null;
  const idx = user.currentTaskIndex % available.length;
  return available[idx] || available[0];
}

export function getAllUsers(): Record<string, UserData> {
  return users;
}

export function addWithdrawal(userId: string, amount: number, whatsapp: string): WithdrawalRequest {
  const wr: WithdrawalRequest = {
    id: `wd_${Date.now()}`,
    userId,
    amount,
    whatsapp,
    status: "pending",
    createdAt: new Date(),
  };
  withdrawals.push(wr);
  return wr;
}

export function getWithdrawals(status?: WithdrawalRequest["status"]): WithdrawalRequest[] {
  if (status) return withdrawals.filter((w) => w.status === status);
  return [...withdrawals];
}

export function updateWithdrawal(id: string, status: WithdrawalRequest["status"]): WithdrawalRequest | null {
  const w = withdrawals.find((x) => x.id === id);
  if (!w) return null;
  w.status = status;
  return w;
}

export function getWithdrawalById(id: string): WithdrawalRequest | undefined {
  return withdrawals.find((w) => w.id === id);
}

export function setPendingWithdraw(userId: string, step: "amount" | "whatsapp", amount?: number): void {
  pendingWithdrawInput[userId] = { step, amount };
}

export function getPendingWithdraw(userId: string): { step: "amount" | "whatsapp"; amount?: number } | undefined {
  return pendingWithdrawInput[userId];
}

export function clearPendingWithdraw(userId: string): void {
  delete pendingWithdrawInput[userId];
}

export function setPendingTaskInput(userId: string): void {
  pendingTaskInput[userId] = true;
}

export function clearPendingTaskInput(userId: string): void {
  delete pendingTaskInput[userId];
}

export function isPendingTaskInput(userId: string): boolean {
  return !!pendingTaskInput[userId];
}

export { tasks, users, withdrawals };
