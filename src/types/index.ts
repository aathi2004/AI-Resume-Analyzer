export * from "./analysis";

export interface UsageInfo {
  used: number;
  limit: number;
  resetAt: Date;
}
