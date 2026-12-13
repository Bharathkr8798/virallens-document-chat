import type { UserRow } from "../repositories/users.js";

declare global {
  namespace Express {
    interface Request {
      user?: UserRow;
      sessionId?: string;
    }
  }
}

export {};
