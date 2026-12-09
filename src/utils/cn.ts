/** 样式类名合并工具。 */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * 合并 Tailwind 类名并去除冲突项。
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
