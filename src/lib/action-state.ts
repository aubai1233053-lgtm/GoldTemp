/** Result of an admin server action, shared by server actions and client forms. */
export type ActionState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  /** Changes on every submission so the UI can re-announce identical messages. */
  ts?: number;
} | null;
