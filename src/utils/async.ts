/** 异步操作辅助函数。 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

/** Simulate a little network latency so loading states behave like the real API. */
export function mockLatency(): Promise<void> {
  return sleep(120 + Math.random() * 160)
}

export function clone<T>(value: T): T {
  // JSON 序列化还会去除 Vue 代理对象，structuredClone 无法处理这些对象。
  return JSON.parse(JSON.stringify(value)) as T
}
