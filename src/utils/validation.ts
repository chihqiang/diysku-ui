/** 表单校验辅助工具。 */
import type { ZodError } from 'zod'

/**
 * 把校验异常整理为字段错误信息。
 */
export function fieldErrors(error: ZodError): Record<string, string> {
  const result: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && !result[key]) {
      result[key] = issue.message
    }
  }
  return result
}
